use std::io::Write;
use std::net::{Ipv4Addr, TcpListener};
use std::process::ExitCode;
use std::sync::atomic::{AtomicBool, Ordering};

use emma_multiplayer::server;

const USUAL_PORT: u16 = 8795;
static STOP: AtomicBool = AtomicBool::new(false);

extern "C" fn asked_to_stop(_signal: libc::c_int) {
    STOP.store(true, Ordering::Relaxed);
}

/// Unlike println! this goes on when nobody reads the log any more.
fn note(text: std::fmt::Arguments) {
    let _ = writeln!(std::io::stdout(), "{text}");
}

fn main() -> ExitCode {
    let port = match std::env::var("PORT") {
        Err(_) => USUAL_PORT,
        Ok(text) => match text.parse() {
            Ok(port) => port,
            Err(_) => {
                eprintln!("PORT is not a port number");
                return ExitCode::FAILURE;
            }
        },
    };
    // Only this machine may connect: nginx stands in front.
    let listener = match TcpListener::bind((Ipv4Addr::LOCALHOST, port)) {
        Ok(listener) => listener,
        Err(problem) => {
            eprintln!("cannot listen on port {port}: {problem}");
            return ExitCode::FAILURE;
        }
    };
    // SAFETY: the handler only stores a flag, which is allowed inside a signal handler.
    unsafe {
        let handler = asked_to_stop as extern "C" fn(libc::c_int) as libc::sighandler_t;
        libc::signal(libc::SIGTERM, handler);
        libc::signal(libc::SIGINT, handler);
    }
    // With PORT=0 the system picks a free one, which the tests read here.
    match listener.local_addr() {
        Ok(address) => note(format_args!("listening on {address}")),
        Err(problem) => note(format_args!("no address: {problem}")),
    }
    server::run(listener, &STOP);
    note(format_args!("stopped"));
    ExitCode::SUCCESS
}
