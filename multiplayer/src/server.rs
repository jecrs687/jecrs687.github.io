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
use serde::de::DeserializeOwned;

use crate::http::{self, Answer, Request};
use crate::limits::{Disguise, Limiter, Rate};
use crate::room::{Figure, MOST_PLAYERS, No, Place, Room};
use crate::streams::{self, Listener};

const SITE: &str = "https://jecrs687.github.io";
const WORKERS: usize = 6;
/// Requests that wait for a worker. Beyond that they are turned away at once.
const QUEUE: usize = 64;
const STACK: usize = 256 * 1024;
const REMEMBERED: usize = 2048;
const REQUESTS: Rate = Rate { per_second: 50.0, burst: 100.0 };
const JOINS: Rate = Rate { per_second: 0.25, burst: 12.0 };
const BUSY: &str = r#"{"ok":false,"slowDown":true}"#;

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

    pub fn sweep(&self, now: Instant) {
        self.room().sweep(now);
        let mut limits = lock(&self.limits);
        limits.requests.forget_quiet(now);
        limits.joins.forget_quiet(now);
    }
}

/// Somebody from the cast (who) or a figure of one's own (look).
#[derive(Deserialize)]
struct Join {
    who: Option<String>,
    look: Option<Vec<u8>>,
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

#[derive(Deserialize)]
struct Known {
    token: String,
}

#[derive(Deserialize)]
struct Move {
    token: String,
    #[serde(flatten)]
    place: Place,
}

enum Outcome {
    Answer(Answer),
    Stream(usize, u64),
}

impl From<No> for Answer {
    fn from(no: No) -> Self {
        match no {
            No::Unknown => Answer::new(401, r#"{"ok":false}"#),
            No::Taken => Answer::new(409, r#"{"ok":false,"taken":true}"#),
            No::Full => Answer::new(409, r#"{"ok":false,"full":true}"#),
            No::TooMany | No::TooFast => Answer::new(429, BUSY),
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

fn body<T: DeserializeOwned>(request: &Request) -> Result<T, Answer> {
    serde_json::from_slice(&request.body).map_err(|_| Answer::new(400, r#"{"ok":false}"#))
}

fn yes() -> Answer {
    Answer::new(200, r#"{"ok":true}"#)
}

fn answer(world: &World, request: &Request, now: Instant) -> Result<Outcome, Answer> {
    if (request.method.as_str(), request.path.as_str()) == ("GET", "/health") {
        return Ok(Outcome::Answer(yes()));
    }
    let visitor = world.disguise.of(&request.address);
    if !lock(&world.limits).requests.allow(visitor, now) {
        return Err(Answer::new(429, BUSY));
    }
    if !request.origin.as_deref().is_some_and(allowed) {
        return Err(Answer::new(403, r#"{"ok":false}"#));
    }
    let answer = match (request.method.as_str(), request.path.as_str()) {
        ("OPTIONS", _) => Answer::new(204, ""),
        ("GET", "/players") => {
            let room = world.room();
            let (taken, people) = (room.taken(), room.people());
            Answer::new(200, serde_json::json!({ "ok": true, "taken": taken, "people": people, "full": people >= MOST_PLAYERS }).to_string())
        }
        ("GET", "/events") => {
            let ticket = request.query.strip_prefix("ticket=").unwrap_or_default();
            let (who, stream) = world.room().listen(ticket, now)?;
            return Ok(Outcome::Stream(who, stream));
        }
        ("POST", "/join") => {
            let wish: Join = body(request)?;
            if !lock(&world.limits).joins.allow(visitor, now) {
                return Err(Answer::new(429, BUSY));
            }
            let figure = wish.figure().ok_or_else(|| Answer::new(400, r#"{"ok":false}"#))?;
            let pass = world.room().join(figure, visitor, now)?;
            Answer::new(200, format!(r#"{{"ok":true,"id":{},"token":"{}","ticket":"{}"}}"#, pass.id, pass.token, pass.ticket))
        }
        ("POST", "/ticket") => {
            let Known { token } = body(request)?;
            let ticket = world.room().ticket(&token, now)?;
            Answer::new(200, format!(r#"{{"ok":true,"ticket":"{ticket}"}}"#))
        }
        ("POST", "/move") => {
            let Move { token, place } = body(request)?;
            if !place.fits() {
                return Err(Answer::new(400, r#"{"ok":false}"#));
            }
            world.room().moved(&token, place, now)?;
            yes()
        }
        ("POST", "/leave") => {
            let Known { token } = body(request)?;
            world.room().leave(&token);
            yes()
        }
        (_, "/health" | "/players" | "/events" | "/join" | "/ticket" | "/move" | "/leave") => Answer::new(405, r#"{"ok":false}"#),
        _ => Answer::new(404, r#"{"ok":false}"#),
    };
    Ok(Outcome::Answer(answer))
}

fn handle(world: &World, arrivals: &SyncSender<Listener>, mut socket: TcpStream) {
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
    let origin = request.origin.as_deref().filter(|origin| allowed(origin));
    let outcome = catch_unwind(AssertUnwindSafe(|| answer(world, &request, Instant::now()).unwrap_or_else(Outcome::Answer)))
        .unwrap_or_else(|_| Outcome::Answer(Answer::new(500, r#"{"ok":false}"#)));
    match outcome {
        Outcome::Answer(answer) => {
            let _ = http::write(&mut socket, &answer, origin);
            let _ = socket.shutdown(Shutdown::Write);
        }
        Outcome::Stream(who, stream) => {
            let head = format!("{}X-Accel-Buffering: no\r\n\r\nretry: 5000\n\n", http::head(200, "text/event-stream", origin));
            let started = socket.set_write_timeout(Some(Duration::from_secs(3))).is_ok() && socket.write_all(head.as_bytes()).is_ok();
            if !started || arrivals.try_send(Listener { socket, who, stream }).is_err() {
                world.room().hung_up(who, stream, Instant::now());
            }
        }
    }
}

fn work(world: &World, arrivals: &SyncSender<Listener>, visitors: &Mutex<Receiver<TcpStream>>) {
    loop {
        let next = lock(visitors).recv();
        let Ok(socket) = next else { return };
        let _ = catch_unwind(AssertUnwindSafe(|| handle(world, arrivals, socket)));
    }
}

/// Serves until `stop` is set.
pub fn run(listener: TcpListener, stop: &AtomicBool) {
    let world = Arc::new(World::new(Instant::now()));
    let (arrive, arrivals) = mpsc::sync_channel::<Listener>(streams::MOST_STREAMS);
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
    // A mistake in the streams must not end the program while people play.
    while !stop.load(Ordering::Relaxed) {
        if catch_unwind(AssertUnwindSafe(|| streams::run(&world, &arrivals, stop))).is_err() {
            eprintln!("the streams failed and start again");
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
