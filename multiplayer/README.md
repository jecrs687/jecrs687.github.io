# The server for playing together

A small Rust program that tells the players of [Emma's world](../docs/WORLD.md#several-people-in-one-world) who else is here and where. It has no database and writes no files: everything is in memory and gone when it stops. It stores no names, addresses or positions, and there is no chat. With 24 players it uses about 2.5 MB of memory.

## Build and start

```bash
./build.sh                                # tests and builds for 64-bit ARM Linux in Docker: build/emma-multiplayer
PORT=8795 ./build/emma-multiplayer        # listens on 127.0.0.1:8795

cargo test                                # on your own machine
cargo clippy --all-targets
cargo run --release
```

`GET /health` answers `{"ok":true}`. SIGTERM says goodbye to everybody and stops it; the game joins again by itself. It is meant to run behind nginx, which must set `X-Real-IP` (the limits below count per address) and pass on `Upgrade` and `Connection` for `/socket`.

## What it understands

Requests must come from the site or from a local copy of it (`Origin`), WebSockets too.

| Request | Answer |
| --- | --- |
| `GET /players` | `{"ok":true,"taken":["emma"],"people":3,"full":false}` |
| `GET /socket` | A WebSocket for everything else. All messages are JSON text |

On the WebSocket:

| Message | Meaning |
| --- | --- |
| First, from the player: `{"who":"dani"}` or `{"look":[4,0,12]}` | Who they want to be. A look has 1 to 24 numbers below 64; the server doesn’t know what they mean. With the `token` of an earlier answer they come back as the same person after a broken connection, or change their figure |
| The answer | `{"ok":true,"id":7,"token":"…"}`, or `{"ok":false}` with `"taken":true`, `"full":true` or `"slowDown":true`, and the end |
| Then, from the player: `{"x","y","z","turn","mode","doing","ride","hidden","when"}` | Where they are. `turn` is in radians, `when` is their own clock in ms. Places that make no sense are ignored |
| Then, to the player: `{"here":[[7,"dani"],[8,[4,0,12]]],"at":{"8":[x,y,z,turn,mode,doing,ride,hidden,when]}}` | At most ten times a second. `here` lists everybody and comes only when that changed. `at` holds the places that are new, of people further than 400 m away about once a second |

Closing the WebSocket properly frees the figure at once. After a broken connection it waits 10 s for its player. After 30 s without a place somebody is gone.

## Protection

- At most 24 players, 12 of them from one address, enough for a house full of friends
- Per address 50 requests a second (100 at once) and one new player every 4 s (24 at once); above that 429 or `slowDown`
- 12 messages a second for each player, with room for 60 at once, and 1 KB for each message. More than that, broken frames or anything but text ends that one connection
- At most 8 KB are read from one connection in each tenth of a second, so frames without an end hold up nobody. Whoever sends that much for half a second is cut off
- At most 32 connections of people who have not said who they are, for 5 s each
- Slow senders are cut off, slow readers are dropped, headers end at 16 KB
- A fixed number of threads and a limited queue, so a flood can’t use up the memory

Tested in a container with the limits of the real one (128 MB, half a processor core, read-only disk): with 24 players, 12 of them on one address, and about 35,000 bad requests and connections in 15 seconds, places reached the others after 54 ms (median), nobody was cut off and memory stayed at 2.5 MB. A flood that fills the network connection itself has to be stopped before it reaches this program.
