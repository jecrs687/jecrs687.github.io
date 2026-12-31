//! Reading one small request and writing one small answer. No request has a body: players speak over a WebSocket.

use std::io::{ErrorKind, Read, Write};
use std::net::TcpStream;
use std::time::{Duration, Instant};

use tungstenite::handshake::derive_accept_key;

const MOST_HEAD: usize = 16 * 1024;
const MOST_HEADERS: usize = 64;
/// nginx hands over a request in one piece, so a slow one is not from there.
const PATIENCE: Duration = Duration::from_secs(3);

pub struct Request {
    pub method: String,
    pub path: String,
    pub origin: Option<String>,
    pub address: String,
    /// The key of a proper request for a WebSocket.
    pub key: Option<String>,
}

pub struct Answer {
    pub status: u16,
    pub body: String,
}

impl Answer {
    pub fn new(status: u16, body: impl Into<String>) -> Self {
        Answer { status, body: body.into() }
    }
}

fn parse(bytes: &[u8]) -> Result<Option<Request>, u16> {
    let mut space = [httparse::EMPTY_HEADER; MOST_HEADERS];
    let mut parsed = httparse::Request::new(&mut space);
    match parsed.parse(bytes) {
        Ok(httparse::Status::Complete(_)) => {}
        Ok(httparse::Status::Partial) => return Ok(None),
        Err(_) => return Err(400),
    }
    let header = |name: &str| {
        parsed.headers.iter().find(|header| header.name.eq_ignore_ascii_case(name)).and_then(|header| std::str::from_utf8(header.value).ok())
    };
    if header("Transfer-Encoding").is_some() {
        return Err(411);
    }
    if header("Content-Length").is_some_and(|length| length.trim() != "0") {
        return Err(413);
    }
    let says = |name: &str, word: &str| header(name).is_some_and(|value| value.split(',').any(|part| part.trim().eq_ignore_ascii_case(word)));
    let socket = says("Upgrade", "websocket") && says("Connection", "upgrade") && says("Sec-WebSocket-Version", "13");
    Ok(Some(Request {
        method: parsed.method.unwrap_or_default().to_owned(),
        path: parsed.path.unwrap_or("/").split('?').next().unwrap_or_default().to_owned(),
        origin: header("Origin").map(str::to_owned),
        address: header("X-Real-IP").unwrap_or_default().to_owned(),
        key: header("Sec-WebSocket-Key").filter(|key| socket && key.len() == 24).map(str::to_owned),
    }))
}

/// Err holds the status to answer with, or nothing when the other side is gone.
pub fn read(stream: &mut TcpStream) -> Result<Request, Option<u16>> {
    let end = Instant::now() + PATIENCE;
    let mut bytes = Vec::with_capacity(2048);
    let mut part = [0u8; 2048];
    loop {
        if let Some(request) = parse(&bytes).map_err(Some)? {
            return Ok(request);
        }
        if bytes.len() > MOST_HEAD {
            return Err(Some(431));
        }
        let left = end.saturating_duration_since(Instant::now());
        if left.is_zero() {
            return Err(Some(408));
        }
        stream.set_read_timeout(Some(left)).map_err(|_| None)?;
        match stream.read(&mut part) {
            Ok(0) => return Err(None),
            Ok(size) => bytes.extend_from_slice(&part[..size]),
            Err(problem) if problem.kind() == ErrorKind::Interrupted => {}
            Err(problem) if matches!(problem.kind(), ErrorKind::WouldBlock | ErrorKind::TimedOut) => return Err(Some(408)),
            Err(_) => return Err(None),
        }
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        400 => "Bad Request",
        403 => "Forbidden",
        404 => "Not Found",
        405 => "Method Not Allowed",
        408 => "Request Timeout",
        411 => "Length Required",
        413 => "Content Too Large",
        429 => "Too Many Requests",
        431 => "Request Header Fields Too Large",
        503 => "Service Unavailable",
        _ => "Internal Server Error",
    }
}

/// `origin` is one of the allowed ones, never just what the visitor sent.
pub fn write(stream: &mut TcpStream, answer: &Answer, origin: Option<&str>) -> std::io::Result<()> {
    stream.set_write_timeout(Some(PATIENCE))?;
    let Answer { status, body } = answer;
    let allowed = origin.map(|origin| format!("Access-Control-Allow-Origin: {origin}\r\n")).unwrap_or_default();
    let slower = if *status == 429 { "Retry-After: 2\r\n" } else { "" };
    stream.write_all(
        format!(
            "HTTP/1.1 {status} {}\r\nContent-Type: application/json\r\nCache-Control: no-store, no-transform\r\nVary: Origin\r\n\
             X-Content-Type-Options: nosniff\r\n{allowed}{slower}Connection: close\r\nContent-Length: {}\r\n\r\n{body}",
            reason(*status),
            body.len()
        )
        .as_bytes(),
    )
}

/// From here on both sides speak WebSocket.
pub fn upgrade(stream: &mut TcpStream, key: &str) -> std::io::Result<()> {
    stream.set_write_timeout(Some(PATIENCE))?;
    let accept = derive_accept_key(key.as_bytes());
    stream.write_all(
        format!("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {accept}\r\n\r\n").as_bytes(),
    )
}
