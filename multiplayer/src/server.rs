//! What each address of the server does.

use std::io::Write;
use std::net::{Shutdown, TcpListener, TcpStream};
use std::panic::{AssertUnwindSafe, catch_unwind};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, Receiver, SyncSender, TrySendError};
use std::sync::{Arc, Mutex, MutexGuard};
use std::thread;
use std::time::{Duration, Instant};

use serde::Deserialize;

use crate::http::{self, Answer, Request};
use crate::limits::{Disguise, Limiter, Rate};
use crate::room::{Figure, MOST_PLAYERS, No, Pass, Room};
use crate::sockets::{self, Arrival};

const SITE: &str = "https://jecrs687.github.io";
const WORKERS: usize = 6;
/// Requests that wait for a worker. Beyond that they are turned away at once.
const QUEUE: usize = 64;
const STACK: usize = 256 * 1024;
const REMEMBERED: usize = 2048;
const REQUESTS: Rate = Rate { per_second: 50.0, burst: 100.0 };
const JOINS: Rate = Rate { per_second: 0.25, burst: 24.0 };
pub const BUSY: &str = r#"{"ok":false,"slowDown":true}"#;

pub struct World {
    room: Mutex<Room>,
    limits: Mutex<Limits>,
    disguise: Disguise,
}

struct Limits {
    requests: Limiter,
    joins: Limiter,
}

/// A request that failed halfway must not lock out all later ones.
fn lock<T>(mutex: &Mutex<T>) -> MutexGuard<'_, T> {
    mutex.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

impl World {
    fn new(now: Instant) -> Self {
        let limits = Limits { requests: Limiter::new(REQUESTS, REMEMBERED, now), joins: Limiter::new(JOINS, REMEMBERED, now) };
        World { room: Mutex::new(Room::new()), limits: Mutex::new(limits), disguise: Disguise::default() }
    }

    pub fn room(&self) -> MutexGuard<'_, Room> {
        lock(&self.room)
    }

    /// `wish` comes as it was sent.
    pub fn join(&self, wish: &str, visitor: u64, now: Instant) -> Result<Pass, No> {
        if !lock(&self.limits).joins.allow(visitor, now) {
            return Err(No::TooMany);
        }
        let mut wish: Join = serde_json::from_str(wish).map_err(|_| No::Nonsense)?;
        let token = wish.token.take();
        self.room().join(wish.figure().ok_or(No::Nonsense)?, visitor, token.as_deref(), now)
    }

    pub fn sweep(&self, now: Instant) {
        self.room().sweep(now);
        let mut limits = lock(&self.limits);
        limits.requests.forget_quiet(now);
        limits.joins.forget_quiet(now);
    }
}

/// Somebody from the cast (who) or a figure of one's own (look). The token belongs to whoever was here before and comes back
/// or changes.
#[derive(Deserialize)]
struct Join {
    who: Option<String>,
    look: Option<Vec<u8>>,
    token: Option<String>,
}

impl Join {
    fn figure(self) -> Option<Figure> {
        match (self.who, self.look) {
            (Some(name), None) => Figure::cast(&name),
            (None, Some(look)) => Figure::own(look),
            _ => None,
        }
    }
}

/// The site itself, and a copy of it on somebody's own machine.
fn allowed(origin: &str) -> bool {
    let local = |rest: &str| {
        rest.is_empty() || rest.strip_prefix(':').is_some_and(|port| (1..=5).contains(&port.len()) && port.bytes().all(|digit| digit.is_ascii_digit()))
    };
    origin == SITE || ["http://localhost", "http://127.0.0.1"].iter().any(|start| origin.strip_prefix(start).is_some_and(local))
}

enum Outcome {
    Answer(Answer),
    Socket(String, u64),
}

fn answer(world: &World, request: Request, now: Instant) -> Outcome {
    let say = |status: u16, body: &str| Outcome::Answer(Answer::new(status, body));
    if (request.method.as_str(), request.path.as_str()) == ("GET", "/health") {
        return say(200, r#"{"ok":true}"#);
    }
    let visitor = world.disguise.of(&request.address);
    if !lock(&world.limits).requests.allow(visitor, now) {
        return say(429, BUSY);
    }
    // For a WebSocket no browser checks this, so it has to happen here.
    if !request.origin.as_deref().is_some_and(allowed) {
        return say(403, r#"{"ok":false}"#);
    }
    match (request.method.as_str(), request.path.as_str()) {
        ("GET", "/players") => {
            let room = world.room();
            let (taken, people) = (room.taken(), room.people());
            say(200, &serde_json::json!({ "ok": true, "taken": taken, "people": people, "full": people >= MOST_PLAYERS }).to_string())
        }
        ("GET", "/socket") => match request.key {
            Some(key) => Outcome::Socket(key, visitor),
            None => say(400, r#"{"ok":false}"#),
        },
        (_, "/health" | "/players" | "/socket") => say(405, r#"{"ok":false}"#),
        _ => say(404, r#"{"ok":false}"#),
    }
}

fn handle(world: &World, arrivals: &SyncSender<Arrival>, mut socket: TcpStream) {
    let _ = socket.set_nodelay(true);
    let request = match http::read(&mut socket) {
        Ok(request) => request,
        Err(status) => {
            if let Some(status) = status {
                let _ = http::write(&mut socket, &Answer::new(status, r#"{"ok":false}"#), None);
            }
            return;
        }
    };
    let origin = request.origin.clone().filter(|origin| allowed(origin));
    let outcome = catch_unwind(AssertUnwindSafe(|| answer(world, request, Instant::now())))
        .unwrap_or_else(|_| Outcome::Answer(Answer::new(500, r#"{"ok":false}"#)));
    match outcome {
        Outcome::Answer(answer) => {
            let _ = http::write(&mut socket, &answer, origin.as_deref());
            let _ = socket.shutdown(Shutdown::Write);
        }
        Outcome::Socket(key, visitor) => {
            if http::upgrade(&mut socket, &key).is_ok() {
                let _ = arrivals.try_send(Arrival { socket, visitor });
            }
        }
    }
}

fn work(world: &World, arrivals: &SyncSender<Arrival>, visitors: &Mutex<Receiver<TcpStream>>) {
    loop {
        let next = lock(visitors).recv();
        let Ok(socket) = next else { return };
        let _ = catch_unwind(AssertUnwindSafe(|| handle(world, arrivals, socket)));
    }
}

/// Serves until `stop` is set.
pub fn run(listener: TcpListener, stop: &AtomicBool) {
    let world = Arc::new(World::new(Instant::now()));
    let (arrive, arrivals) = mpsc::sync_channel::<Arrival>(sockets::MOST_SOCKETS);
    let (enter, visitors) = mpsc::sync_channel::<TcpStream>(QUEUE);
    let visitors = Arc::new(Mutex::new(visitors));
    for number in 0..WORKERS {
        let (world, arrive, visitors) = (world.clone(), arrive.clone(), visitors.clone());
        thread::Builder::new()
            .name(format!("worker {number}"))
            .stack_size(STACK)
            .spawn(move || work(&world, &arrive, &visitors))
            .expect("the system gives no threads");
    }
    thread::Builder::new()
        .name("door".into())
        .stack_size(STACK)
        .spawn(move || {
            for socket in listener.incoming() {
                match socket {
                    Ok(socket) => match enter.try_send(socket) {
                        Ok(()) => {}
                        Err(TrySendError::Full(mut socket)) => {
                            let _ = http::write(&mut socket, &Answer::new(503, BUSY), None);
                        }
                        Err(TrySendError::Disconnected(_)) => return,
                    },
                    Err(_) => thread::sleep(Duration::from_millis(50)), // out of file handles: wait for some to come back
                }
            }
        })
        .expect("the system gives no threads");
    // A mistake in the sockets must not end the program while people play.
    while !stop.load(Ordering::Relaxed) {
        if catch_unwind(AssertUnwindSafe(|| sockets::run(&world, &arrivals, stop))).is_err() {
            let _ = writeln!(std::io::stderr(), "the sockets failed and start again");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_the_site_and_local_copies_are_allowed() {
        for origin in [SITE, "http://localhost", "http://localhost:5199", "http://127.0.0.1:3000"] {
            assert!(allowed(origin), "{origin}");
        }
        for origin in ["https://evil.example", "http://localhost.evil.example", "http://localhost:80@evil.example", "https://jecrs687.github.io.evil.example", "null", ""] {
            assert!(!allowed(origin), "{origin}");
        }
    }
}
