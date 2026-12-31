# The server for playing together

A small Rust program that tells the players of [Emma's world](../docs/WORLD.md#several-people-in-one-world) who else is here and where. It has no database and writes no files: everything is in memory and gone when it stops. It stores no names, addresses or positions, and there is no chat. With 24 players it uses about 2.3 MB of memory.

## Build and start

```bash
./build.sh                                # tests and builds for 64-bit ARM Linux in Docker: build/emma-multiplayer
PORT=8795 ./build/emma-multiplayer        # listens on 127.0.0.1:8795

cargo test                                # on your own machine
cargo clippy --all-targets
cargo run --release
```

`GET /health` answers `{"ok":true}`. SIGTERM stops it cleanly. It is meant to run behind nginx, which must set `X-Real-IP`: the limits below count per address.

## What it understands

Requests must come from the site or from a local copy of it (`Origin`). Bodies are JSON sent as plain text.

| Request | Answer |
| --- | --- |
| `GET /players` | `{"ok":true,"taken":["emma"],"people":3,"full":false}` |
| `POST /join` with `{"who":"dani"}` or `{"look":[4,0,12]}` | `{"ok":true,"id":7,"token":"…","ticket":"…"}`, or 409 with `"taken":true` or `"full":true`. A look has 1 to 24 numbers below 64; the server doesn’t know what they mean |
| `GET /events?ticket=…` | A stream of server-sent events. `here` lists everybody (`[number, name or look]`) when that changed. `at` holds places by number: `[x, y, z, turn, mode, doing, ride, hidden, when]`. People further than 400 m away are sent about once a second |
| `POST /move` with `{"token","x","y","z","turn","mode","doing","ride","hidden","when"}` | `{"ok":true}`; 401 when the token is no longer known. `turn` is between −π and π |
| `POST /ticket` with `{"token"}` | A new ticket for the stream, valid once and for 10 s |
| `POST /leave` with `{"token"}` | Frees the figure at once |

Somebody whose stream closed keeps their figure for 10 s. After 30 s without news they are gone.

## Protection

- At most 24 players, 30 streams and 4 players per address
- Per address 12 moves a second and one new player every 4 s, with some room for bursts; above that 429
- Requests over 2 KB (16 KB of headers) and slow senders are cut off, slow readers are dropped
- A fixed number of threads and a limited queue, so a flood can’t use up the memory

Tested in a container with the limits of the real one (128 MB, half a processor core, read-only disk): with 24 players and about 14,000 bad requests in 15 seconds, moves still took 14.5 ms (median) and memory stayed at 2.3 MB. A flood that fills the network connection itself has to be stopped before it reaches this program.
