//! The open WebSockets. One thread serves them all, ten times a second: first it reads what everybody says, then it tells
//! everybody the news. Nothing is queued: a listener who is slow to read gets the newest places once the last message is
//! through, and is let go if that takes too long.

use std::io::{self, ErrorKind, Read, Write};
use std::net::TcpStream;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{Receiver, RecvTimeoutError};
use std::time::{Duration, Instant};

use tungstenite::protocol::frame::coding::CloseCode;
use tungstenite::protocol::{CloseFrame, Role, WebSocketConfig};
use tungstenite::{Error, Message, WebSocket};

use crate::limits::{Bucket, Rate};
use crate::room::{Heard, MOST_PLAYERS, PER_VISITOR, Place, Wish};
use crate::server::World;

const TICK: Duration = Duration::from_millis(100);
const FAR_EVERY: u64 = 10;
/// Cloudflare ends a connection that says nothing for 100 seconds.
const HEARTBEAT: Duration = Duration::from_secs(15);
const SLOWEST_READER: Duration = Duration::from_secs(10);
/// So long somebody may be connected without saying who they are.
const UNDECIDED: Duration = Duration::from_secs(5);
/// So long the other side may take to say goodbye as well.
const FAREWELL: Duration = Duration::from_secs(2);
/// The game sends 8 messages a second. The burst is for those that a bad connection held up.
const MESSAGES: Rate = Rate { per_second: 12.0, burst: 60.0 };
/// Reactions, games and points. Whoever wishes more often is not heard.
const WISHES: Rate = Rate { per_second: 3.0, burst: 12.0 };
/// Bytes read from one line before the next has its turn. The game needs about 200 a tick.
const SHARE: usize = 8 * 1024;
/// Whoever uses up the whole share so many times in a row is cut off.
const GREEDY: u32 = 5;
const LONGEST_MESSAGE: usize = 1024;
/// Sockets of people who have not joined yet.
const MOST_WAITING: usize = 32;
pub const MOST_SOCKETS: usize = MOST_PLAYERS + MOST_WAITING + 8;
/// Somebody who comes back or changes their figure has two for a moment.
const MOST_OF_ONE_VISITOR: usize = PER_VISITOR + 4;

pub struct Arrival {
    pub socket: TcpStream,
    pub visitor: u64,
}

/// Gives only a share of what arrives. Frames that never add up to a message would otherwise keep the thread inside one call
/// for as long as they come.
struct Rationed {
    socket: TcpStream,
    left: usize,
}

impl Read for Rationed {
    fn read(&mut self, space: &mut [u8]) -> io::Result<usize> {
        if self.left == 0 {
            return Err(ErrorKind::WouldBlock.into());
        }
        let most = space.len().min(self.left);
        let size = self.socket.read(&mut space[..most])?;
        self.left -= size;
        Ok(size)
    }
}

impl Write for Rationed {
    fn write(&mut self, bytes: &[u8]) -> io::Result<usize> {
        self.socket.write(bytes)
    }

    fn flush(&mut self) -> io::Result<()> {
        self.socket.flush()
    }
}

struct Line {
    socket: WebSocket<Rationed>,
    visitor: u64,
    since: Instant,
    /// The seat in the room and the number of this line there.
    seat: Option<(usize, u64)>,
    ending: Option<Instant>,
    heard: Heard,
    messages: Bucket,
    wishes: Bucket,
    /// Ticks in a row in which the whole share was used up.
    greedy: u32,
    /// Part of the last message is still here.
    held: bool,
    told: Instant,
}

fn blocked(problem: &Error) -> bool {
    matches!(problem, Error::Io(problem) if matches!(problem.kind(), ErrorKind::WouldBlock | ErrorKind::Interrupted))
}

impl Line {
    fn new(arrival: Arrival, now: Instant) -> Option<Self> {
        arrival.socket.set_nonblocking(true).ok()?;
        let config = WebSocketConfig::default()
            .read_buffer_size(4 * 1024)
            .write_buffer_size(0)
            .max_write_buffer_size(64 * 1024)
            .max_message_size(Some(LONGEST_MESSAGE))
            .max_frame_size(Some(LONGEST_MESSAGE));
        Some(Line {
            socket: WebSocket::from_raw_socket(Rationed { socket: arrival.socket, left: 0 }, Role::Server, Some(config)),
            visitor: arrival.visitor,
            since: now,
            seat: None,
            ending: None,
            heard: Heard::default(),
            messages: Bucket::full(MESSAGES, now),
            wishes: Bucket::full(WISHES, now),
            greedy: 0,
            held: false,
            told: now,
        })
    }

    fn send(&mut self, message: Message, now: Instant) -> bool {
        self.told = now;
        match self.socket.send(message) {
            Ok(()) => true,
            Err(problem) => {
                self.held = true;
                blocked(&problem)
            }
        }
    }

    /// Says goodbye. The line stays a moment, so that the last words arrive.
    fn end(&mut self, code: CloseCode, world: &World, now: Instant) {
        self.hang_up(world, now);
        if self.ending.is_none() {
            self.ending = Some(now);
            let _ = self.socket.close(Some(CloseFrame { code, reason: "".into() }));
        }
    }

    /// The character waits a while for its player to come back.
    fn hang_up(&mut self, world: &World, now: Instant) {
        if let Some((who, line)) = self.seat.take() {
            world.room().hung_up(who, line, now);
        }
    }

    fn join(&mut self, wish: &str, world: &World, now: Instant) -> bool {
        match world.join(wish, self.visitor, now) {
            Ok(pass) => {
                self.seat = Some((pass.who, pass.line));
                self.send(Message::text(format!(r#"{{"ok":true,"id":{},"token":"{}","games":1}}"#, pass.id, pass.token)), now)
            }
            Err(no) => {
                let sent = self.send(Message::text(no.text()), now);
                self.end(CloseCode::Normal, world, now);
                sent
            }
        }
    }

    /// False: the line is dead.
    fn hear(&mut self, world: &World, now: Instant) -> bool {
        let mut newest = None;
        self.socket.get_mut().left = SHARE;
        loop {
            let message = match self.socket.read() {
                Ok(message) => message,
                Err(problem) if blocked(&problem) => break,
                Err(_) => return false,
            };
            if self.ending.is_some() {
                continue;
            }
            if let Message::Close(_) = message {
                if let Some((who, line)) = self.seat.take() {
                    world.room().leave(who, line, now);
                }
                self.ending = Some(now);
            } else if !self.messages.take(MESSAGES, now) {
                self.end(CloseCode::Policy, world, now);
            } else if let Message::Text(text) = message {
                if let Some((who, line)) = self.seat {
                    if let Ok(place) = serde_json::from_str::<Place>(&text) {
                        newest = Some(place); // only the last place counts
                    } else if let Ok(wish) = serde_json::from_str::<Wish>(&text)
                        && self.wishes.take(WISHES, now)
                    {
                        world.room().wished(who, line, wish, now);
                    }
                } else if !self.join(&text, world, now) {
                    return false;
                }
            } else if let Message::Binary(_) = message {
                self.end(CloseCode::Unsupported, world, now);
            }
        }
        self.greedy = if self.socket.get_ref().left == 0 { self.greedy + 1 } else { 0 };
        if self.greedy >= GREEDY {
            return false;
        }
        if let (Some((who, line)), Some(place)) = (self.seat, newest)
            && place.fits()
        {
            world.room().moved(who, line, place, now);
        }
        true
    }

    /// False: the line is dead.
    fn tell(&mut self, world: &World, far_too: bool, now: Instant) -> bool {
        if self.held {
            match self.socket.flush() {
                Ok(()) => self.held = false,
                Err(problem) => return blocked(&problem) && now.duration_since(self.told) < SLOWEST_READER,
            }
        }
        if let Some(since) = self.ending {
            return now.duration_since(since) < FAREWELL;
        }
        let Some((who, line)) = self.seat else {
            if now.duration_since(self.since) > UNDECIDED {
                self.end(CloseCode::Policy, world, now);
            }
            return true;
        };
        let room = world.room();
        if !room.holds(who, line) {
            drop(room);
            self.end(CloseCode::Normal, world, now);
            return true;
        }
        let news = room.news(who, &mut self.heard, far_too, now);
        drop(room);
        match news {
            Some(news) => self.send(Message::text(news), now),
            None if now.duration_since(self.told) >= HEARTBEAT => self.send(Message::Ping(Default::default()), now),
            None => true,
        }
    }
}

fn welcome(lines: &mut Vec<Line>, arrival: Arrival, now: Instant) {
    let visitor = arrival.visitor;
    let Some(mut line) = Line::new(arrival, now) else { return };
    let waiting = lines.iter().filter(|line| line.seat.is_none()).count();
    let same = lines.iter().filter(|line| line.visitor == visitor && line.ending.is_none()).count();
    if waiting < MOST_WAITING && same < MOST_OF_ONE_VISITOR && lines.len() < MOST_SOCKETS {
        lines.push(line);
    } else {
        let _ = line.socket.close(Some(CloseFrame { code: CloseCode::Again, reason: "".into() }));
    }
}

pub fn run(world: &World, arrivals: &Receiver<Arrival>, stop: &AtomicBool) {
    let mut lines: Vec<Line> = Vec::new();
    let mut next = Instant::now();
    for tick in 0u64.. {
        next += TICK;
        loop {
            match arrivals.recv_timeout(next.saturating_duration_since(Instant::now())) {
                Ok(arrival) => welcome(&mut lines, arrival, Instant::now()),
                Err(RecvTimeoutError::Timeout) => break,
                Err(RecvTimeoutError::Disconnected) => return,
            }
        }
        if stop.load(Ordering::Relaxed) {
            break;
        }
        let now = Instant::now();
        next = next.max(now - TICK); // after a pause of the machine it goes on from here
        world.sweep(now);
        let keep = |line: &mut Line, stays: bool| {
            if !stays {
                line.hang_up(world, now);
            }
            stays
        };
        lines.retain_mut(|line| {
            let stays = line.hear(world, now);
            keep(line, stays)
        });
        world.room().tick(now);
        lines.retain_mut(|line| {
            let stays = line.tell(world, tick % FAR_EVERY == 0, now);
            keep(line, stays)
        });
    }
    for line in &mut lines {
        let _ = line.socket.close(Some(CloseFrame { code: CloseCode::Restart, reason: "".into() }));
    }
}
