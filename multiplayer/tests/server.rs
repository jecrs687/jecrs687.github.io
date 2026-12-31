//! The whole program, spoken to over the network as nginx would.

use std::io::{BufRead, BufReader, Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream};
use std::process::{Child, Command, Stdio};
use std::time::{Duration, Instant};

const SITE: &str = "https://jecrs687.github.io";

struct Server {
    child: Child,
    port: u16,
}

impl Server {
    fn start() -> Self {
        let port = TcpListener::bind("127.0.0.1:0").unwrap().local_addr().unwrap().port();
        let child = Command::new(env!("CARGO_BIN_EXE_emma-multiplayer"))
            .env("PORT", port.to_string())
            .stdout(Stdio::null())
            .spawn()
            .unwrap();
        let server = Server { child, port };
        let end = Instant::now() + Duration::from_secs(5);
        while TcpStream::connect(("127.0.0.1", port)).is_err() {
            assert!(Instant::now() < end, "the server does not start");
            std::thread::sleep(Duration::from_millis(20));
        }
        server
    }

    fn connect(&self) -> TcpStream {
        let socket = TcpStream::connect(("127.0.0.1", self.port)).unwrap();
        socket.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
        socket
    }

    /// Sends the bytes as they are and gives the whole answer.
    fn raw(&self, bytes: &[u8]) -> String {
        let mut socket = self.connect();
        let _ = socket.write_all(bytes);
        let _ = socket.shutdown(Shutdown::Write);
        let mut answer = Vec::new();
        let _ = socket.read_to_end(&mut answer);
        String::from_utf8_lossy(&answer).into_owned()
    }

    fn ask(&self, address: &str, method: &str, path: &str, body: &str) -> (u16, String) {
        let length = body.len();
        let answer = self.raw(
            format!("{method} {path} HTTP/1.1\r\nHost: x\r\nOrigin: {SITE}\r\nX-Real-IP: {address}\r\nContent-Length: {length}\r\n\r\n{body}").as_bytes(),
        );
        (status(&answer), answer.split_once("\r\n\r\n").map(|(_, body)| body.to_owned()).unwrap_or_default())
    }

    fn join(&self, address: &str, who: &str) -> (String, String) {
        let (status, body) = self.ask(address, "POST", "/join", &format!(r#"{{"who":"{who}"}}"#));
        assert_eq!(status, 200, "{body}");
        let pass: serde_json::Value = serde_json::from_str(&body).unwrap();
        (pass["token"].as_str().unwrap().into(), pass["ticket"].as_str().unwrap().into())
    }

    fn step(&self, address: &str, token: &str, x: f64) -> u16 {
        self.ask(address, "POST", "/move", &format!(r#"{{"token":"{token}","x":{x},"y":1,"z":22890,"turn":0.5,"mode":4,"hello":"<b>"}}"#)).0
    }

    fn listen(&self, ticket: &str) -> TcpStream {
        let mut socket = self.connect();
        write!(socket, "GET /events?ticket={ticket} HTTP/1.1\r\nHost: x\r\nOrigin: {SITE}\r\n\r\n").unwrap();
        socket
    }

    fn healthy(&self) {
        let begin = Instant::now();
        assert_eq!(status(&self.raw(b"GET /health HTTP/1.1\r\nHost: x\r\n\r\n")), 200);
        assert!(begin.elapsed() < Duration::from_millis(500));
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn status(answer: &str) -> u16 {
    answer.split(' ').nth(1).and_then(|status| status.parse().ok()).unwrap_or(0)
}

/// Reads until a line of the stream holds the text.
fn wait_for(lines: &mut impl BufRead, text: &str) -> String {
    loop {
        let mut line = String::new();
        assert!(lines.read_line(&mut line).unwrap() > 0, "the stream ended before {text}");
        if line.contains(text) {
            return line;
        }
    }
}

#[test]
fn two_people_see_each_other() {
    let server = Server::start();
    let (emma, ticket) = server.join("1.1.1.1", "emma");
    let mut stream = BufReader::new(server.listen(&ticket));
    assert!(wait_for(&mut stream, "Access-Control-Allow-Origin").contains(SITE));
    wait_for(&mut stream, r#""here":[[1,"emma"]]"#);
    assert_eq!(server.ask("2.2.2.2", "POST", "/join", r#"{"who":"emma"}"#).0, 409);
    let (status, body) = server.ask("2.2.2.2", "POST", "/join", r#"{"look":[3,0,17]}"#);
    assert_eq!(status, 200);
    let pass: serde_json::Value = serde_json::from_str(&body).unwrap();
    let dani = pass["token"].as_str().unwrap().to_owned();
    wait_for(&mut stream, r#""here":[[1,"emma"],[2,[3,0,17]]]"#);
    assert_eq!(server.step("1.1.1.1", &emma, 42_100.0), 200);
    assert_eq!(server.step("2.2.2.2", &dani, 42_103.0), 200);
    let news = wait_for(&mut stream, r#""2":["#);
    assert!(news.contains("[42103.00,1.00,22890.00,0.50,4,0,0,0,0]"), "{news}");
    for secret in [&emma, &dani, "<b>", "2.2.2.2"] {
        assert!(!news.contains(secret));
    }
    assert!(server.ask("3.3.3.3", "GET", "/players", "").1.contains(r#""people":2,"taken":["emma"]"#));
    assert_eq!(server.ask("2.2.2.2", "POST", "/leave", &format!(r#"{{"token":"{dani}"}}"#)).0, 200);
    wait_for(&mut stream, r#""here":[[1,"emma"]]"#);
}

#[test]
fn a_stream_needs_a_fresh_ticket() {
    let server = Server::start();
    let (token, ticket) = server.join("1.1.1.1", "ysr");
    let _open = server.listen(&ticket);
    std::thread::sleep(Duration::from_millis(100));
    assert_eq!(server.ask("1.1.1.1", "GET", &format!("/events?ticket={ticket}"), "").0, 401);
    assert_eq!(server.ask("1.1.1.1", "GET", "/events", "").0, 401);
    assert_eq!(server.ask("1.1.1.1", "GET", &format!("/events?ticket={token}"), "").0, 401);
    assert_eq!(server.ask("1.1.1.1", "POST", "/ticket", &format!(r#"{{"token":"{token}"}}"#)).0, 200);
}

#[test]
fn bad_input_is_refused_and_breaks_nothing() {
    let server = Server::start();
    let (token, _) = server.join("1.1.1.1", "keith");
    let place = |fields: &str| format!(r#"{{"token":"{token}",{fields}}}"#);
    let deep = "[".repeat(1500);
    for body in [
        "", "{", "null", "[]", "\u{0}\u{1}", &deep,
        &place(r#""x":1"#),
        &place(r#""x":1e999,"y":0,"z":0,"turn":0"#),
        &place(r#""x":"1","y":0,"z":0,"turn":0"#),
        &place(r#""x":1e9,"y":0,"z":0,"turn":0"#),
        &place(r#""x":1,"y":0,"z":0,"turn":0,"mode":-1"#),
        &place(r#""x":1,"y":0,"z":0,"turn":0,"mode":99"#),
        &place(r#""x":1,"y":0,"z":0,"turn":NaN"#),
    ] {
        assert_eq!(server.ask("1.1.1.1", "POST", "/move", body).0, 400, "{body}");
    }
    assert_eq!(server.ask("1.1.1.1", "POST", "/move", r#"{"token":"x","x":1,"y":0,"z":0,"turn":0}"#).0, 401);
    assert_eq!(server.ask("1.1.1.1", "POST", "/join", r#"{"who":"<script>"}"#).0, 400);
    assert_eq!(server.ask("1.1.1.1", "POST", "/join", &"x".repeat(5000)).0, 413);
    assert_eq!(server.ask("1.1.1.1", "DELETE", "/join", "").0, 405);
    assert_eq!(server.ask("1.1.1.1", "GET", "/../../etc/passwd", "").0, 404);
    let long = format!("GET /{} HTTP/1.1\r\n", "a".repeat(40_000));
    for (bytes, expected) in [
        (&b"\x16\x03\x01\x02\x00\x01\x00"[..], 400),
        (b"GET / HTTP/9.9\r\n\r\n", 400),
        (b"POST /join HTTP/1.1\r\nContent-Length: -5\r\n\r\n", 400),
        (b"POST /join HTTP/1.1\r\nContent-Length: 99999999999999999999999\r\n\r\n", 400),
        (b"POST /join HTTP/1.1\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\n", 411),
    ] {
        assert_eq!(status(&server.raw(bytes)), expected, "{}", String::from_utf8_lossy(bytes));
    }
    server.raw(long.as_bytes());
    server.healthy();
    assert_eq!(server.step("1.1.1.1", &token, 5.0), 200);
}

#[test]
fn other_sites_are_refused() {
    let server = Server::start();
    for origin in ["https://evil.example", "null"] {
        let answer = server.raw(format!("GET /players HTTP/1.1\r\nOrigin: {origin}\r\n\r\n").as_bytes());
        assert_eq!(status(&answer), 403);
        assert!(!answer.contains("Allow-Origin"));
    }
    assert_eq!(status(&server.raw(b"GET /players HTTP/1.1\r\n\r\n")), 403);
    let local = server.raw(b"GET /players HTTP/1.1\r\nOrigin: http://localhost:5199\r\n\r\n");
    assert!(local.contains("Access-Control-Allow-Origin: http://localhost:5199"));
}

#[test]
fn a_flood_is_slowed_down_and_others_play_on() {
    let server = Server::start();
    let (token, ticket) = server.join("2.2.2.2", "olivia");
    let _stream = server.listen(&ticket);
    let slowed = std::thread::scope(|scope| {
        let floods: Vec<_> = (0..8)
            .map(|_| scope.spawn(|| (0..150).filter(|_| server.ask("6.6.6.6", "GET", "/players", "").0 == 429).count()))
            .collect();
        for step in 0..10 {
            assert_eq!(server.step("2.2.2.2", &token, f64::from(step)), 200);
            std::thread::sleep(Duration::from_millis(100));
        }
        floods.into_iter().map(|flood| flood.join().unwrap()).sum::<usize>()
    });
    assert!(slowed > 800, "only {slowed} of 1200 were slowed down");
    let joins = (0..20).filter(|_| server.ask("7.7.7.7", "POST", "/join", r#"{"who":"nobody"}"#).0 == 400).count();
    assert_eq!(joins, 12);
    server.healthy();
}

#[test]
fn silent_connections_do_not_block_the_door_for_long() {
    let server = Server::start();
    let silent: Vec<_> = (0..40).map(|_| server.connect()).collect();
    drop(silent);
    let _waiting: Vec<_> = (0..5).map(|_| server.connect()).collect();
    server.healthy();
}

#[test]
fn a_slow_reader_does_not_hold_up_the_others() {
    let server = Server::start();
    let (_, slow_ticket) = server.join("1.1.1.1", "glenn");
    let (_, quick_ticket) = server.join("2.2.2.2", "camilo");
    let (runner, runner_ticket) = server.join("3.3.3.3", "dion");
    let _slow = server.listen(&slow_ticket); // never read
    let _runner = server.listen(&runner_ticket);
    let mut quick = BufReader::new(server.listen(&quick_ticket));
    for step in 0..30 {
        assert_eq!(server.step("3.3.3.3", &runner, 100.0 + f64::from(step)), 200);
        std::thread::sleep(Duration::from_millis(100));
    }
    wait_for(&mut quick, "[129.00,");
}

#[cfg(unix)]
#[test]
fn it_stops_when_asked() {
    let mut server = Server::start();
    let (_, ticket) = server.join("1.1.1.1", "erich");
    let mut stream = BufReader::new(server.listen(&ticket));
    wait_for(&mut stream, "here");
    // SAFETY: the process is our own child and still running.
    unsafe { libc::kill(server.child.id() as i32, libc::SIGTERM) };
    let begin = Instant::now();
    let end = loop {
        if let Some(end) = server.child.try_wait().unwrap() {
            break end;
        }
        assert!(begin.elapsed() < Duration::from_secs(2), "still running");
        std::thread::sleep(Duration::from_millis(10));
    };
    assert!(end.success());
}
