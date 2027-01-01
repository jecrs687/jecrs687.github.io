# The server for playing together

A small Rust program that tells the players of [Emma's world](../docs/WORLD.md#several-people-in-one-world) who else is here and where, passes on their reactions, and runs the games they play together. It has no database and writes no files: everything is in memory and gone when it stops. It stores no names, addresses or positions, and there is no chat. With 50 players it uses about 3.3 MB of memory.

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
| The answer | `{"ok":true,"id":7,"token":"…","games":1}`, or `{"ok":false}` with `"taken":true`, `"full":true` or `"slowDown":true`, and the end. `games` says that this server knows the messages about reactions and games; without it the game doesn’t offer them |
| Then, from the player: `{"x","y","z","turn","mode","doing","ride","hidden","when","sail"}` | Where they are. `turn` is in radians, `when` is their own clock in ms. `sail` is only sent aboard a ferry: the number of the line, and behind the point how far its round is. Places that make no sense are ignored |
| Then, to the player: `{"here":[[7,"dani"],[8,[4,0,12]]],"at":{"8":[x,y,z,turn,mode,doing,ride,hidden,when]}}` | At most ten times a second. Aboard a ferry `sail` is the tenth number. `here` lists everybody and comes only when that changed. `at` holds the places that are new, of people further than 400 m away about once a second |
| From the player: `{"say":3}` | A reaction, 1 to 5. The others get `"said":[[7,3]]` once |
| `{"play":[game,course]}` | Joins the round of this game and course, or starts one with an invitation to everybody. 1 is a race, 2 hide and seek, 3 a dance; the server doesn’t know what the courses look like |
| `{"go":true}`, `{"quit":true}` | Start now (only from the first person in the round), leave |
| `{"mark":4,"time":21300,"done":false}` | How far they are: gates passed, or arrows hit. Marks only go up. The time counts from the start and is taken only if it is within 3 s of the server’s |
| To the player: `"rounds":[[id,game,course,phase,ms,seeker,[[player,mark,ms,done],…]],…]` | All rounds, whenever something about them changed. `phase` is 0 while people are invited, 1 while it runs, 2 with the results. `ms` counts from the start and is negative before it; with the results it counts from the end |

An invitation lasts 30 s, the countdown after `go` 4 s. A race ends when everybody has arrived, 45 s after the first arrival or after 4 minutes. In hide and seek (`src/rounds.rs`) the server picks the seeker, gives the others 30 s to hide, and decides from the places who is found: within 1.7 m of the seeker. That takes at most 3 more minutes. The results stay for 12 s.

Closing the WebSocket properly frees the figure at once. After a broken connection it waits 10 s for its player. After 30 s without a place somebody is gone.

## Protection

- At most 50 players, 12 of them from one address, enough for a house full of friends
- Per address 50 requests a second (100 at once) and one new player every 4 s (24 at once); above that 429 or `slowDown`
- 12 messages a second for each player, with room for 60 at once, and 1 KB for each message. More than that, broken frames or anything but text ends that one connection
- At most 8 KB are read from one connection in each tenth of a second, so frames without an end hold up nobody. Whoever sends that much for half a second is cut off
- 3 reactions or messages about games a second for each player, 12 at once; more are not heard. At most 6 rounds at a time
- At most 32 connections of people who have not said who they are, for 5 s each
- Slow senders are cut off, slow readers are dropped, headers end at 16 KB
- A fixed number of threads and a limited queue, so a flood can’t use up the memory

Tested in a container with the limits of the real one (128 MB, half a processor core, read-only disk): with 50 players, during a flood, broken frames and nonsense messages, places reached the others after 52 ms (median; 99% within 102 ms), only the attackers were cut off, and it used 3.3 MB and 2.7% of a core. A flood that fills the network connection itself has to be stopped before it reaches this program.
