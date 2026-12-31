//! Reading one small request and writing one small answer.

use std::io::{ErrorKind, Read, Write};
use std::net::TcpStream;
use std::time::{Duration, Instant};

const MOST_HEAD: usize = 16 * 1024;
const MOST_BODY: usize = 2 * 1024;
const MOST_HEADERS: usize = 64;
/// nginx hands over a request in one piece, so a slow one is not from there.
const PATIENCE: Duration = Duration::from_secs(3);

pub struct Request {
    pub method: String,
    pub path: String,
    pub query: String,
    pub origin: Option<String>,
    pub address: String,
    pub body: Vec<u8>,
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

struct Head {
    request: Request,
    body_at: usize,
    length: usize,
}

fn parse(bytes: &[u8]) -> Result<Option<Head>, u16> {
    let mut space = [httparse::EMPTY_HEADER; MOST_HEADERS];
    let mut parsed = httparse::Request::new(&mut space);
    let body_at = match parsed.parse(bytes) {
        Ok(httparse::Status::Complete(size)) => size,
        Ok(httparse::Status::Partial) => return Ok(None),
        Err(_) => return Err(400),
    };
    let header = |name: &str| {
        parsed.headers.iter().find(|header| header.name.eq_ignore_ascii_case(name)).and_then(|header| std::str::from_utf8(header.value).ok())
    };
    if header("Transfer-Encoding").is_some() {
        return Err(411);
    }
    let length = match header("Content-Length") {
        None => 0,
        Some(text) => text.trim().parse::<usize>().map_err(|_| 400u16)?,
    };
    if length > MOST_BODY {
        return Err(413);
    }
    let (path, query) = parsed.path.unwrap_or("/").split_once('?').unwrap_or((parsed.path.unwrap_or("/"), ""));
    let request = Request {
        method: parsed.method.unwrap_or_default().to_owned(),
        path: path.to_owned(),
        query: query.to_owned(),
        origin: header("Origin").map(str::to_owned),
        address: header("X-Real-IP").unwrap_or_default().to_owned(),
        body: Vec::new(),
    };
    Ok(Some(Head { request, body_at, length }))
}

/// Err holds the status to answer with, or nothing when the other side is gone.
pub fn read(stream: &mut TcpStream) -> Result<Request, Option<u16>> {
    let end = Instant::now() + PATIENCE;
    let mut bytes = Vec::with_capacity(2048);
    let mut part = [0u8; 2048];
    let mut head: Option<Head> = None;
    loop {
        if head.is_none() {
            head = parse(&bytes).map_err(Some)?;
            if head.is_none() && bytes.len() > MOST_HEAD {
                return Err(Some(431));
            }
        }
        if let Some(Head { mut request, body_at, length }) = head.take_if(|head| bytes.len() >= head.body_at + head.length) {
            request.body = bytes[body_at..body_at + length].to_vec();
            return Ok(request);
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
        204 => "No Content",
        400 => "Bad Request",
        401 => "Unauthorized",
        403 => "Forbidden",
        404 => "Not Found",
        405 => "Method Not Allowed",
        408 => "Request Timeout",
        409 => "Conflict",
        411 => "Length Required",
        413 => "Content Too Large",
        429 => "Too Many Requests",
        431 => "Request Header Fields Too Large",
        503 => "Service Unavailable",
        _ => "Internal Server Error",
    }
}

/// The headers of every answer. `origin` is one of the allowed ones, never just what the visitor sent.
pub fn head(status: u16, kind: &str, origin: Option<&str>) -> String {
    let allowed = origin.map(|origin| format!("Access-Control-Allow-Origin: {origin}\r\n")).unwrap_or_default();
    let slower = if status == 429 { "Retry-After: 2\r\n" } else { "" };
    format!(
        "HTTP/1.1 {status} {}\r\nContent-Type: {kind}\r\nCache-Control: no-store, no-transform\r\nVary: Origin\r\n\
         X-Content-Type-Options: nosniff\r\n{allowed}{slower}Connection: close\r\n",
        reason(status)
    )
}

pub fn write(stream: &mut TcpStream, answer: &Answer, origin: Option<&str>) -> std::io::Result<()> {
    stream.set_write_timeout(Some(PATIENCE))?;
    let head = head(answer.status, "application/json", origin);
    let length = if answer.status == 204 {
        "Access-Control-Allow-Methods: GET, POST\r\nAccess-Control-Allow-Headers: Content-Type\r\nAccess-Control-Max-Age: 7200\r\n".into()
    } else {
        format!("Content-Length: {}\r\n", answer.body.len())
    };
    stream.write_all(format!("{head}{length}\r\n{}", answer.body).as_bytes())
}
