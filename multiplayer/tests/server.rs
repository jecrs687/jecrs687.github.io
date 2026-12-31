//! The whole program, spoken to over the network as nginx would.

use std::io::{BufRead, BufReader, ErrorKind, Read, Write};
use std::net::{Shutdown, TcpStream};
use std::process::{Child, Command, Stdio};
use std::time::{Duration, Instant};

use tungstenite::client::IntoClientRequest;
use tungstenite::protocol::frame::coding::CloseCode;
use tungstenite::{Message, WebSocket};

const SITE: &str = "https://jecrs687.github.io";

struct Server {
    child: Child,
    port: u16,
}

impl Server {
    fn start() -> Self {
        let mut child =
            Command::new(env!("CARGO_BIN_EXE_emma-multiplayer")).env("PORT", "0").stdout(Stdio::piped()).spawn().unwrap();
        let mut line = String::new();
        BufReader::new(child.stdout.take().unwrap()).read_line(&mut line).unwrap();
        let port = line.trim().rsplit(':').next().unwrap().parse().unwrap();
        Server { child, port }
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

    fn ask(&self, address: &str, method: &str, path: &str) -> (u16, String) {
        let answer = self.raw(format!("{method} {path} HTTP/1.1\r\nHost: x\r\nOrigin: {SITE}\r\nX-Real-IP: {address}\r\n\r\n").as_bytes());
        (status(&answer), answer.split_once("\r\n\r\n").map(|(_, body)| body.to_owned()).unwrap_or_default())
    }

    fn players(&self) -> String {
        self.ask("9.9.9.9", "GET", "/players").1
    }

    fn socket(&self, address: &str) -> Player {
        let mut request = format!("ws://127.0.0.1:{}/socket", self.port).into_client_request().unwrap();
        request.headers_mut().insert("Origin", SITE.parse().unwrap());
        request.headers_mut().insert("X-Real-IP", address.parse().unwrap());
        Player { socket: tungstenite::client(request, self.connect()).unwrap().0, token: String::new() }
    }

    fn join(&self, address: &str, wish: &str) -> Player {
        let mut player = self.socket(address);
        player.say(wish);
        let pass: serde_json::Value = serde_json::from_str(&player.wait_for("ok")).unwrap();
        assert_eq!(pass["ok"], true, "{pass}");
        player.token = pass["token"].as_str().unwrap().into();
        player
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

struct Player {
    socket: WebSocket<TcpStream>,
    token: String,
}

impl Player {
    fn say(&mut self, text: &str) {
        self.socket.send(Message::text(text)).unwrap();
    }

    fn step(&mut self, x: f64) {
        self.say(&format!(r#"{{"x":{x},"y":1,"z":22890,"turn":0.5,"mode":4,"hello":"<b>"}}"#));
    }

    /// Reads until a message holds the text.
    fn wait_for(&mut self, text: &str) -> String {
        loop {
            match self.socket.read() {
                Ok(Message::Text(message)) if message.contains(text) => return message.to_string(),
                Ok(Message::Close(why)) => panic!("closed before {text}: {why:?}"),
                Ok(_) => {}
                Err(problem) => panic!("ended before {text}: {problem}"),
            }
        }
    }

    /// Reads until the end and gives the reason, or nothing when the line was simply cut.
    fn end(mut self) -> Option<CloseCode> {
        let mut why = None;
        loop {
            match self.socket.read() {
                Ok(Message::Close(frame)) => why = frame.map(|frame| frame.code),
                Ok(_) => {}
                Err(tungstenite::Error::Io(problem)) if matches!(problem.kind(), ErrorKind::WouldBlock | ErrorKind::TimedOut) => panic!("still open"),
                Err(_) => return why,
            }
        }
    }
}

#[test]
fn two_people_see_each_other() {
    let server = Server::start();
    let mut emma = server.join("1.1.1.1", r#"{"who":"emma"}"#);
    emma.wait_for(r#""here":[[1,"emma"]]"#);
    let mut late = server.socket("2.2.2.2");
    late.say(r#"{"who":"emma"}"#);
    assert_eq!(late.wait_for("ok"), r#"{"ok":false,"taken":true}"#);
    assert_eq!(late.end(), Some(CloseCode::Normal));
    let mut own = server.join("2.2.2.2", r#"{"look":[3,0,17]}"#);
    emma.wait_for(r#""here":[[1,"emma"],[2,[3,0,17]]]"#);
    emma.step(42_100.0);
    own.step(42_103.0);
    let news = emma.wait_for(r#""2":["#);
    assert!(news.contains("[42103.00,1.00,22890.00,0.50,4,0,0,0,0]"), "{news}");
    for secret in [&emma.token, &own.token, "<b>", "2.2.2.2"] {
        assert!(!news.contains(secret));
    }
    assert!(server.players().contains(r#""people":2,"taken":["emma"]"#));
    own.socket.close(None).unwrap(); // goodbye: gone at once
    emma.wait_for(r#""here":[[1,"emma"]]"#);
}

#[test]
fn people_react_and_race_together() {
    let server = Server::start();
    let mut emma = server.join("1.1.1.1", r#"{"who":"emma"}"#);
    let mut dani = server.join("2.2.2.2", r#"{"who":"dani"}"#);
    emma.step(42_100.0);
    dani.step(42_103.0);
    emma.say(r#"{"say":3}"#);
    dani.wait_for(r#""said":[[1,3]]"#);
    for nonsense in [r#"{"say":99}"#, r#"{"play":[9,0]}"#, r#"{"play":[1,200]}"#, r#"{"mark":5}"#, r#"{"go":true}"#, r#"{"quit":true}"#] {
        emma.say(nonsense);
    }
    dani.say(r#"{"play":[1,0]}"#); // the invitation
    emma.wait_for(r#""rounds":[[1,1,0,0,"#);
    emma.say(r#"{"play":[1,0]}"#);
    dani.wait_for("[[2,0,0,0],[1,0,0,0]]");
    dani.say(r#"{"go":true}"#);
    emma.wait_for(r#""rounds":[[1,1,0,1,"#); // after the countdown it runs
    emma.say(r#"{"mark":21,"time":60,"done":true}"#);
    assert!(dani.wait_for("[1,21,").contains(",1]]"), "at the finish");
    dani.say(r#"{"quit":true}"#);
    emma.wait_for(r#""rounds":[[1,1,0,2,"#); // nobody is left on the way: the results
}

#[test]
fn whoever_was_cut_off_comes_back_as_themselves() {
    let server = Server::start();
    let mut dani = server.join("2.2.2.2", r#"{"who":"dani"}"#);
    let mut emma = server.join("1.1.1.1", r#"{"who":"emma"}"#);
    emma.step(42_100.0);
    dani.wait_for("42100.00");
    let token = emma.token.clone();
    drop(emma); // no goodbye
    std::thread::sleep(Duration::from_millis(300));
    assert!(server.players().contains("emma"), "the character waits");
    let mut thief = server.socket("3.3.3.3");
    thief.say(r#"{"who":"emma","token":"00000000000000000000000000000000"}"#);
    assert_eq!(thief.wait_for("ok"), r#"{"ok":false,"taken":true}"#);
    let mut emma = server.join("1.1.1.1", &format!(r#"{{"who":"emma","token":"{token}"}}"#));
    emma.step(42_101.0);
    assert!(!dani.wait_for("42101.00").contains("here"), "the others notice nothing");
    let _changed = server.join("1.1.1.1", &format!(r#"{{"look":[7],"token":"{}"}}"#, emma.token));
    assert!(dani.wait_for("here").contains("[3,[7]]"));
    assert_eq!(emma.end(), Some(CloseCode::Normal));
}

#[test]
fn nonsense_is_refused_and_breaks_nothing() {
    let server = Server::start();
    let mut keith = server.join("1.1.1.1", r#"{"who":"keith"}"#);
    let mut other = server.join("2.2.2.2", r#"{"look":[1]}"#);
    let deep = "[".repeat(900);
    for place in [
        "", "{", "null", "[]", "\u{0}\u{1}", &deep, r#"{"x":1}"#,
        r#"{"x":1e999,"y":0,"z":0,"turn":0}"#,
        r#"{"x":"1","y":0,"z":0,"turn":0}"#,
        r#"{"x":1e9,"y":0,"z":0,"turn":0}"#,
        r#"{"x":1,"y":0,"z":0,"turn":0,"mode":-1}"#,
        r#"{"x":1,"y":0,"z":0,"turn":0,"mode":99}"#,
        r#"{"x":1,"y":0,"z":0,"turn":NaN}"#,
    ] {
        keith.say(place);
        std::thread::sleep(Duration::from_millis(110));
    }
    keith.step(5.0);
    assert!(other.wait_for(r#""at":{"1""#).contains("[5.00,"), "a bad place got through");
    for wish in [r#"{"who":"<script>"}"#, "{}", "x", r#"{"look":[64]}"#, r#"{"look":[]}"#, r#"{"who":"dani","look":[1]}"#] {
        let mut nobody = server.socket("3.3.3.3");
        nobody.say(wish);
        assert_eq!(nobody.wait_for("ok"), r#"{"ok":false}"#, "{wish}");
    }
    // broken or long messages cost only the line that sent them
    let mut long = server.join("4.4.4.4", r#"{"look":[2]}"#);
    let _ = long.socket.send(Message::text("x".repeat(5000)));
    long.end();
    let mut bytes = server.join("4.4.4.4", r#"{"look":[2]}"#);
    bytes.socket.send(Message::binary(vec![1, 2, 3])).unwrap();
    assert_eq!(bytes.end(), Some(CloseCode::Unsupported));
    for frame in [&b"\x81\x02hi"[..], b"\xff\xff\xff\xff\xff\xff", b"\x81\xff\xff\xff\xff\xff\xff\xff\xff\xff\0\0\0\0", b"GET / HTTP/1.1\r\n\r\n"] {
        let mut broken = server.join("5.5.5.5", r#"{"look":[2]}"#);
        broken.socket.get_mut().write_all(&[frame, &[0; 200]].concat()).unwrap();
        broken.end();
    }
    server.healthy();
    keith.step(6.0);
    other.wait_for("[6.00,");
}

#[test]
fn bad_requests_are_refused() {
    let server = Server::start();
    assert_eq!(server.ask("1.1.1.1", "GET", "/socket").0, 400);
    assert_eq!(server.ask("1.1.1.1", "DELETE", "/socket").0, 405);
    assert_eq!(server.ask("1.1.1.1", "GET", "/../../etc/passwd").0, 404);
    for (bytes, expected) in [
        (&b"\x16\x03\x01\x02\x00\x01\x00"[..], 400),
        (b"GET / HTTP/9.9\r\n\r\n", 400),
        (b"POST /players HTTP/1.1\r\nContent-Length: 5\r\n\r\nhello", 413),
        (b"POST /players HTTP/1.1\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\n", 411),
    ] {
        assert_eq!(status(&server.raw(bytes)), expected, "{}", String::from_utf8_lossy(bytes));
    }
    server.raw(format!("GET /{} HTTP/1.1\r\n", "a".repeat(40_000)).as_bytes());
    server.healthy();
}

#[test]
fn other_sites_are_refused() {
    let server = Server::start();
    let upgrade = "Upgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n";
    for origin in ["Origin: https://evil.example\r\n", "Origin: null\r\n", ""] {
        for (path, more) in [("/players", ""), ("/socket", upgrade)] {
            let answer = server.raw(format!("GET {path} HTTP/1.1\r\n{origin}{more}\r\n").as_bytes());
            assert_eq!(status(&answer), 403);
            assert!(!answer.contains("Allow-Origin"));
        }
    }
    let local = server.raw(b"GET /players HTTP/1.1\r\nOrigin: http://localhost:5199\r\n\r\n");
    assert!(local.contains("Access-Control-Allow-Origin: http://localhost:5199"));
}

#[test]
fn a_house_full_of_friends_can_play_from_one_address() {
    let server = Server::start();
    let mut friends: Vec<_> = (0..12).map(|_| server.join("10.0.0.1", r#"{"look":[1,2,3]}"#)).collect();
    // as often as the game sends places: 8 times a second each, for 4 seconds
    for round in 0..32 {
        for friend in &mut friends {
            friend.step(42_000.0 + f64::from(round));
        }
        std::thread::sleep(Duration::from_millis(125));
    }
    for friend in &mut friends {
        friend.wait_for("[42031.00,");
    }
    let mut thirteenth = server.socket("10.0.0.1");
    thirteenth.say(r#"{"look":[1]}"#);
    assert_eq!(thirteenth.wait_for("ok"), r#"{"ok":false,"slowDown":true}"#);
    server.join("10.0.0.2", r#"{"look":[1]}"#);
}

#[test]
fn a_flood_is_slowed_down_and_others_play_on() {
    let server = Server::start();
    let mut olivia = server.join("2.2.2.2", r#"{"who":"olivia"}"#);
    let mut listener = server.join("3.3.3.3", r#"{"look":[1]}"#);
    let mut loud = server.join("6.6.6.6", r#"{"look":[1]}"#);
    let slowed = std::thread::scope(|scope| {
        let floods: Vec<_> =
            (0..8).map(|_| scope.spawn(|| (0..150).filter(|_| server.ask("6.6.6.6", "GET", "/players").0 == 429).count())).collect();
        scope.spawn(move || {
            while loud.socket.send(Message::text(r#"{"x":1,"y":1,"z":1,"turn":1}"#)).is_ok() {}
        });
        for step in 0..10 {
            olivia.step(f64::from(step));
            listener.wait_for(&format!("[{step}.00,1.00,22890.00"));
        }
        floods.into_iter().map(|flood| flood.join().unwrap()).sum::<usize>()
    });
    assert!(slowed > 800, "only {slowed} of 1200 were slowed down");
    server.healthy();
}

/// Frames that never add up to a message, pings and tiny messages, as fast as they go through. Half of the senders never join.
#[test]
fn endless_frames_do_not_hold_up_the_others() {
    let server = Server::start();
    let mut walkers: Vec<_> = (0..6).map(|number| server.join(&format!("2.2.2.{number}"), r#"{"look":[1]}"#)).collect();
    let floods: [(&[u8], &[u8]); 4] = [
        (b"\x01\x80\0\0\0\0", b"\x00\x80\0\0\0\0"),
        (b"", b"\x89\x80\0\0\0\0"),
        (b"", b"\x81\x80\0\0\0\0"),
        (b"", b"\x8a\x80\0\0\0\0"),
    ];
    std::thread::scope(|scope| {
        for (number, (first, again)) in floods.iter().cycle().take(8).enumerate() {
            let address = format!("6.6.6.{number}");
            let mut sender = if number < 4 { server.socket(&address) } else { server.join(&address, r#"{"look":[2]}"#) };
            scope.spawn(move || {
                let socket = sender.socket.get_mut();
                let many = again.repeat(2000);
                let begin = Instant::now();
                let mut open = socket.write_all(first).is_ok();
                while open {
                    open = socket.write_all(&many).is_ok();
                    assert!(begin.elapsed() < Duration::from_secs(4), "flood {number} is still welcome");
                }
            });
        }
        for step in 0..20 {
            for walker in &mut walkers {
                walker.step(f64::from(step));
            }
            let begin = Instant::now();
            walkers[0].wait_for(&format!("[{step}.00,1.00,22890.00"));
            assert!(begin.elapsed() < Duration::from_millis(400), "step {step} took {:?}", begin.elapsed());
        }
    });
    walkers.iter_mut().for_each(|walker| walker.step(99.0));
    for walker in &mut walkers {
        walker.wait_for("[99.00,");
    }
}

#[test]
fn joining_again_and_again_is_slowed_down() {
    let server = Server::start();
    let answers: Vec<_> = (0..30)
        .map(|_| {
            let mut nobody = server.socket("7.7.7.7");
            nobody.say(r#"{"who":"nobody"}"#);
            let answer = nobody.wait_for("ok");
            nobody.end();
            answer
        })
        .collect();
    let refused = answers.iter().filter(|answer| answer.contains("slowDown")).count();
    assert!((4..=6).contains(&refused), "{refused} of 30");
}

#[test]
fn silent_connections_do_not_block_the_door_for_long() {
    let server = Server::start();
    let silent: Vec<_> = (0..40).map(|_| server.connect()).collect();
    drop(silent);
    let _waiting: Vec<_> = (0..5).map(|_| server.connect()).collect();
    server.healthy();
    // sockets that never say who they are: no more than 32 of them, and not for long
    let undecided: Vec<_> = (0..40).map(|number| server.socket(&format!("8.8.8.{number}"))).collect();
    std::thread::sleep(Duration::from_millis(5300));
    let ends: Vec<_> = undecided.into_iter().map(Player::end).collect();
    assert_eq!(ends.iter().filter(|end| **end == Some(CloseCode::Again)).count(), 8);
    assert_eq!(ends.iter().filter(|end| **end == Some(CloseCode::Policy)).count(), 32);
    server.join("1.1.1.1", r#"{"who":"emma"}"#);
}

#[test]
fn a_slow_reader_does_not_hold_up_the_others() {
    let server = Server::start();
    let _slow = server.join("1.1.1.1", r#"{"who":"glenn"}"#); // never reads
    let mut quick = server.join("2.2.2.2", r#"{"who":"camilo"}"#);
    let mut runner = server.join("3.3.3.3", r#"{"who":"dion"}"#);
    for step in 0..30 {
        runner.step(100.0 + f64::from(step));
        std::thread::sleep(Duration::from_millis(100));
    }
    quick.wait_for("[129.00,");
}

#[cfg(unix)]
#[test]
fn it_says_goodbye_when_asked_to_stop() {
    let mut server = Server::start();
    let mut erich = server.join("1.1.1.1", r#"{"who":"erich"}"#);
    erich.wait_for("here");
    // SAFETY: the process is our own child and still running.
    unsafe { libc::kill(server.child.id() as i32, libc::SIGTERM) };
    let begin = Instant::now();
    assert_eq!(erich.end(), Some(CloseCode::Restart));
    let end = loop {
        if let Some(end) = server.child.try_wait().unwrap() {
            break end;
        }
        assert!(begin.elapsed() < Duration::from_secs(2), "still running");
        std::thread::sleep(Duration::from_millis(10));
    };
    assert!(end.success());
}
