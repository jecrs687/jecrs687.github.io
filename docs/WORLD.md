# Emma's world

The home page (`/`) is an island visitors walk around. It is built with plain scripts and Three.js r149, with no build step.

| File | What it holds |
| --- | --- |
| `index.html` | The page: buttons, place card, map, loader, and the redirect that sends deep links to `/app.html` |
| `public/world/engine.js` | Terrain, chunks, mesh builder, materials, signs, collisions, sky and sea |
| `public/world/places.js` | What stands where: island outline, paths, the places, people, cars and actions |
| `public/world/kit.js` | The shared names the scripts use to talk to each other: hooks, buttons, skills, breath, rails, wind |
| `public/world/world.js` | Light, moving things, map, quality steps |
| `public/world/move.js` | Input, the buttons under the right thumb, all of Emma's moves, poses and the camera |
| `public/world/start.js` | The frame loop and the opening |
| `public/world/hills2.js` | Waterfall, treehouses, pier, beach, fort, balloon, islets, animals and the people of the hills |
| `public/world/toys.js` | Things to push, topple, kick and throw, with their physics |
| `public/world/rides.js` | Skateboard, scooters, karts, jet skis, paper plane and the ramps |
| `public/world/juice.js`, `sound.js` | Dust, trails, shake, weather, Emma's reactions; every sound and the music |
| `public/world/town2.js` | City roofs, crane, park, market, Tokyo roofs, neon tower, garden, the train and everything that moves there |
| `public/world/game.js` | Capybara friend, first goals, arrows, football, dance, deliveries, photos, saved progress |
| `public/world/quests.js` | The reason to play: coins, stars, challenges, rivals, combos, unlocks, hints and the goals screen |
| `public/film/emma.js`, `props.bin`, `emma.bin` | Emma, the poses and the prop models, shared with the film |

## How loading and deleting works

The island is cut into 20 m chunks. Each has up to three layers:

1. **Ground**, out to the full view distance.
2. **Far**: simplified versions of the big things, out to the full view distance.
3. **Near**: everything in full detail, close to Emma. It hides the far layer.

`places.js` only notes what goes where. The geometry is made when a chunk comes into range, a few milliseconds per frame, with the way ahead first. It is deleted from memory once Emma has walked away. Everything in one layer is merged, so a whole block is about one draw call. Fog in the horizon colour hides the edge.

Wild plants come from the chunk's own number, so a chunk always grows back the same.

## Quality steps

`LEVELS` in `world.js` sets sharpness, view distances and shadows. Phones start one step down. When frames take longer than 22 ms for a few seconds, the world drops one step. After half a minute of steady frames it tries one step up again, and remembers if that was too much.

Phones held sideways get a tighter lens and their own layout (`max-height: 500px` in `world.css`).

## Night light

Lamps are baked into the corners of nearby meshes when a chunk is built and faded in by the `uNight` value. There are no real point lights, so a hundred lamps cost nothing extra to draw.

## Moving

- `move()` splits each frame into steps of about 1/120 s, so jumps and speeds are the same on slow and fast screens. `MV.mode` says what Emma is doing: ground, slide, air, glide, fly, pound, rail, zip or swim.
- Speeds in metres a second: walk 5, run 9.4, dash 15, fly 8.5 or 15 (fast), dive 24. They are at the top of the movement part of `move.js`.
- Running is a switch, `MV.run`: the Run button, two quick touches of the stick, or a direction key twice; Shift runs while held. It ends when Emma stops. While she runs the same button dashes.
- Flying opens at `FLYAT` stars (`kit.js`). Then Jump twice, or the Fly button, takes off; until then the button shows how many stars it needs.
- Turning bends the speed instead of losing it, and Emma runs along walls. In a corner between two walls (`MV.nook`) she stops. Toys she pushes slow her down by their weight (`TOYS.load`).
- The page never zooms: `touch-action: none` everywhere except lists, and `move.js` stops the double-tap and pinch gestures. Two fingers still move the camera closer when Emma stands still. A jump is 1.3 m high, a double jump 2.5 m.
- The top of every solid (`W3D.block`, wide `W3D.round`) and every room holds Emma, so give solids the height that is drawn. Ledges up to 0.97 m above the feet are climbed when she jumps at them.
- Another script can set `speed`, `vy` and `flying`; the next step goes along with it. Upward launches rise `vy * vy / 19.6` metres.
- `RAILS` are drawn and ridden by `move.js`: "rail" points are where the feet go, "zip" points where the wire hangs. `WINDS` lift her while she glides or flies.
- Extra buttons: `PAD.add({ id, text, key, when, down, up, icon, rank })`. On phones they take a free place in the arc around Jump, lowest rank first; Run, Slide, Do and Fly have fixed places.
- `ENERGY` pays for dashes and flying. It refills on the ground, in wind and over coins.
- Stuck inside something or below the ground for 0.7 s: back to the last good spot.
- `/#fly` opens the world with flying unlocked.

## The game

- `GOALS` lists the 30 stars: when each is earned and where its arrow points. `game.js` holds the errands, `quests.js` adds the challenges and the stars that hang in the air. Anything in the list shows up in the goals screen, the guide and the map.
- `PAR` and `TOP`, at the top of `quests.js`, hold every medal time and count and the speeds they are worked out from. Change the numbers there when Emma's speed changes.
- `TRIALS` lists the challenges. Each has a start ring (`at`: x, z, facing) and a `kind`; `KINDS` holds the rules of each kind. Stepping into the ring starts it. Z or Retry starts again, Escape or Leave stops it.
- `UNLOCKS` says what opens at how many stars. The glider opens at 3 and flying at 12, through `SKILL`.
- `COMBO.add(name, points)` adds to the trick chain. `COINS.push([x, y, z])` places a coin; its position is its saved name, so moved coins count as new.
- Coins, rings, hoops, pins and stars are instanced, one draw call for each kind on screen. The three rivals are ordinary `WALKERS`.
- `NAV`, together with `PATHS`, is the net of points the arrows follow. Every new place needs its paths joined to it, or the arrows cut straight across.
- `HOT` entries are the spots with a button. One with `run` does something; one with `pose` makes Emma act; `when` says if it is available.
- `FRUIT`, `LOST`, `BOUNCE` and `PADS` are the yuzu, lost pups, trampolines and boost arrows. A third number on a yuzu is its height.
- Riding lets Emma swim, up to 40 m from land and inside the map's edge.
- Progress is saved in the browser under `emma-world`. Nothing is sent anywhere.
- All sound is made in the browser with Web Audio, so there are no sound files.

- A challenge starts when the player presses Play in its ring or stands still in it. Flying ones take off by themselves. The pins of Big strike are real toys, in the group `tumble`.
- The numbers to tune (`TOP`, `PAR`, `RIVAL`) are at the top of `quests.js`.
- `/#fly` in the address turns flying on, for testing.

## Roofs in the city and Tokyo

- `tower()` and `jp()` make their roofs, awnings and balconies solid by themselves (`townRoof`, `townStack`). `ROOFY(floors)` and `JROOF(floors)` give the height of a roof.
- `TOWN.lids` are floors that only exist while Emma is above them, such as the café roof or the street bridge. Without them, yuzu and arrows meant for the street would land on the roof.
- A `WINDS` entry with a `y` is a fan on that level: it tosses Emma up, and is not felt in the room below.

## Adding a place

1. Give it land in `LAND`, a level floor in `FLATS` and a path in `PATHS`.
2. Add an entry to `PLACES`: position, card text and sky colours. The map button appears by itself.
3. Add a function to `BUILDERS` that places things with `W3D.kit`, `put`, `tower`, `hall` (rooms to walk into) and `stand` or `loopOf` (people).
4. Create signs with `sign()` directly in that function, never inside a `put` callback. The sign sheet is uploaded once, so a sign painted later stays black.

`/#city` and the other place ids open the world at that place.

Open: hills, city, tokyo. Still to build: departures hall, home studio, lab, workshop, park, piano lounge, karaoke box, living room, bookshop, Malta coast, Swieqi by night, festa rooftop.

After changing a file in `public/world/`, raise its `?v=` number in `index.html`.
