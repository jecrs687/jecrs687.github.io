//! The open streams. One thread serves them all, ten times a second. Nothing is queued: a listener who is slow to read gets
//! the newest places once the last message is through, and is let go if that takes too long.

use std::io::{ErrorKind, Read, Write};
use std::net::{Shutdown, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{Receiver, RecvTimeoutError};
use std::time::{Duration, Instant};

use crate::room::{Heard, MOST_PLAYERS};
use crate::server::World;

const TICK: Duration = Duration::from_millis(100);
const FAR_EVERY: u64 = 10;
/// Cloudflare ends a connection that says nothing for 100 seconds.
const HEARTBEAT: Duration = Duration::from_secs(15);
const SLOWEST_READER: Duration = Duration::from_secs(10);
/// One per player, and a few that are just being replaced.
pub const MOST_STREAMS: usize = MOST_PLAYERS + 6;

pub struct Listener {
    pub socket: TcpStream,
    pub who: usize,
    pub stream: u64,
}

struct Line {
    listener: Listener,
    heard: Heard,
    waiting: Vec<u8>,
    /// When the last message went out completely.
    through: Instant,
}

impl Line {
    fn new(listener: Listener, now: Instant) -> Option<Self> {
        listener.socket.set_nonblocking(true).ok()?;
        Some(Line { listener, heard: Heard::default(), waiting: Vec::new(), through: now })
    }

    /// The browser never sends anything here, so the only news is that it went away.
    fn open(&mut self) -> bool {
        match self.listener.socket.read(&mut [0u8; 256]) {
            Ok(size) => size > 0,
            Err(problem) => matches!(problem.kind(), ErrorKind::WouldBlock | ErrorKind::Interrupted),
        }
    }

    fn send(&mut self, now: Instant) -> bool {
        while !self.waiting.is_empty() {
            match self.listener.socket.write(&self.waiting) {
                Ok(0) => return false,
                Ok(size) => {
                    self.waiting.drain(..size);
                    if self.waiting.is_empty() {
                        self.through = now;
                    }
                }
                Err(problem) if problem.kind() == ErrorKind::Interrupted => {}
                Err(problem) if problem.kind() == ErrorKind::WouldBlock => return now.duration_since(self.through) < SLOWEST_READER,
                Err(_) => return false,
            }
        }
        true
    }

    fn serve(&mut self, world: &World, far_too: bool, now: Instant) -> bool {
        if !self.open() {
            return false;
        }
        if self.waiting.is_empty() {
            let room = world.room();
            if !room.holds(self.listener.who, self.listener.stream) {
                return false;
            }
            let news = room.news(self.listener.who, &mut self.heard, far_too);
            drop(room);
            match news {
                Some(news) => self.waiting = format!("data: {news}\n\n").into_bytes(),
                None if now.duration_since(self.through) >= HEARTBEAT => self.waiting = b": still here\n\n".to_vec(),
                None => {}
            }
        }
        self.send(now)
    }
}

pub fn run(world: &World, arrivals: &Receiver<Listener>, stop: &AtomicBool) {
    let mut lines: Vec<Line> = Vec::new();
    let mut next = Instant::now();
    for tick in 0u64.. {
        next += TICK;
        loop {
            match arrivals.recv_timeout(next.saturating_duration_since(Instant::now())) {
                Ok(listener) if lines.len() < MOST_STREAMS => lines.extend(Line::new(listener, Instant::now())),
                Ok(listener) => world.room().hung_up(listener.who, listener.stream, Instant::now()),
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
        lines.retain_mut(|line| {
            let stays = line.serve(world, tick % FAR_EVERY == 0, now);
            if !stays {
                world.room().hung_up(line.listener.who, line.listener.stream, now);
            }
            stays
        });
    }
    for line in &lines {
        let _ = line.listener.socket.shutdown(Shutdown::Both);
    }
}
