# Emma's world

The home page (`/`) is an island visitors walk around. It is built with plain scripts and Three.js r149 (kept in `public/world/lib`, with the two fonts), with no build step.

**The story.** Tonight is Emma's festa and the wind blew every light away. Each of the 24 lights (stars) lights one more part of the festa in the village. From 14 lights Bia can start it: that is the ending, and the game goes on afterwards. All 24 give a bigger one.

| File | What it holds |
| --- | --- |
| `index.html` | The page: buttons, place card, map, loader, and the redirect that sends deep links to `/app.html` |
| `public/world/engine.js` | Terrain, chunks, mesh builder, materials, signs, collisions, sky and sea |
| `public/world/places.js` | What stands where: island outline, paths, the places, people, cars and actions |
| `public/world/kit.js` | The shared names the scripts use to talk to each other: hooks, buttons, skills, breath, rails, wind |
| `public/world/world.js` | Light, moving things, map, quality steps |
| `public/world/move.js` | Input, the buttons under the right thumb, all of Emma's moves, poses and the camera |
| `public/world/lighting.js` | Generated HDR environment and ground detail, bloom, depth of field and final colour |
| `public/world/start.js` | The frame loop, the pause screen and the settings (`OPT`) |
| `public/world/hills2.js` | Waterfall, treehouses, pier, beach, fort, balloon, islets, animals and the people of the hills |
| `public/world/toys.js` | Things to push, topple, kick and throw, with their physics |
| `public/world/rides.js` | Skateboard, scooters, karts, jet skis, paper plane and the ramps |
| `public/world/juice.js`, `sound.js` | Dust, trails, shake, weather, Emma's reactions; every sound and the music |
| `public/world/town2.js` | City roofs, crane, park, market, Tokyo roofs, neon tower, garden, the train and everything that moves there |
| `public/world/game.js` | The named people (`FRIENDS`), what they ask and what Emma says (`LIGHTS`), capybara, arrows, football, dance, deliveries, photos, saved progress |
| `public/world/quests.js` | The reason to play: coins, lights, challenges, rivals, combos, unlocks, hints, the guide and the goals screen |
| `public/world/festa.js` | Talking (`TALK`), the opening, Nico's stall, the two music games and the ending |
| `public/world/world.pack` | Emma and only the models the island uses, zipped. Made by `python3 tools/pack-world.py` |
| `public/film/emma.js`, `props.bin`, `emma.bin` | Emma, the poses and the prop models, shared with the film. The island reads its copies from `world.pack` |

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

### How the picture is drawn

- The quality governor caps the drawing buffer at 3.7 million pixels on desktop and 1.6 million on low-power devices. The CSS size and touch coordinates stay unchanged.
- WebGL2 levels 0 and 1 draw the scene once into a colour and depth target. Low-power devices only do this on Best. A quarter-resolution highlight pass feeds bloom. The final pass grades the colour and softens scenery at least 10 metres beyond Emma. It runs before photo capture. Lower levels render directly and free the targets.
- Less motion disables distance blur, drifting pollen and the movement-driven wake. The existing wave animation slows down.
- Three.js r149 normally encodes built-in materials differently when a render target is active. The island keeps them in sRGB alongside the hand-written sky and water shaders. Check both rendering paths when updating Three.js.
- On desktop WebGL2 with floating-point colour buffers, a generated HDR panorama lights Emma and the physical materials. The panorama stays fixed as the sun moves. Its contribution to Emma fades at night. The ground and sea reflect the current sky analytically. Pavement also uses the local baked lamp colour. These reflections omit nearby geometry.
- At load time, `bakeContacts` approximates ambient occlusion from solid footprints in the terrain map's alpha channel. Levels 0–2 use a seeded normal and roughness tile. The tile occupies 8 KiB in BC1 on S3TC hardware and 64 KiB in RGBA elsewhere.
- Distant chunk meshes use signed 16-bit positions in steps of 1/256 metre when they fit. The mesh scale and culling sphere account for this. Nearby geometry stays full precision.

To check a release, open `/#hills`, `/#city` and `/#tokyo` in the production preview. Switch between Best, Light and Auto in Pause, resize the window and check a photo. Check the console for shader errors on localhost. `gl.info.render.calls` includes all passes for the frame.

## Night light

Lamps are baked into the corners of nearby meshes when a chunk is built and faded in by the `uNight` value. There are no real point lights, so a hundred lamps cost nothing extra to draw.

## Moving

- `move()` splits each frame into steps of about 1/120 s, so jumps and speeds are the same on slow and fast screens. `MV.mode` says what Emma is doing: ground, slide, air, glide, fly, pound, rail, zip or swim.
- Speeds in metres a second: walk 5, run 9.4, dash 15, fly 8.5 or 15 (fast), dive 24. They are at the top of the movement part of `move.js`.
- Running is a switch, `MV.run`: the Run button, two quick touches of the stick, or a direction key twice; Shift runs while held. It ends when Emma stops. While she runs the same button dashes.
- Flying opens at `FLYAT` stars (`kit.js`). Then Jump twice, or the Fly button, takes off; until then there is no Fly button.
- Turning bends the speed instead of losing it, and Emma runs along walls. In a corner between two walls (`MV.nook`) she stops. Toys she pushes slow her down by their weight (`TOYS.load`).
- The page never zooms: `touch-action: none` everywhere except lists, and `move.js` stops the double-tap and pinch gestures. Two fingers still move the camera closer when Emma stands still. A jump is 1.3 m high, a double jump 2.5 m.
- The top of every solid (`W3D.block`, wide `W3D.round`) and every room holds Emma, so give solids the height that is drawn. Ledges up to 0.97 m above the feet are climbed when she jumps at them.
- Another script can set `speed`, `vy` and `flying`; the next step goes along with it. Upward launches rise `vy * vy / 19.6` metres.
- `RAILS` are drawn and ridden by `move.js`: "rail" points are where the feet go, "zip" points where the wire hangs. `WINDS` lift her while she glides or flies.
- Buttons: `PAD.add({ id, text, key, when, down, up, icon, rank })`. On phones every button has a fixed place and there are never more than five. `act` puts one on the action button. In a crowd the action button picks the person the guide names; from a scooter or the capybara it talks without getting off first.
- The camera (end of `move.js`) looks for a free place around Emma ten times a second. `CROWNS` holds the leafy tops it should not enter.
- `ENERGY` pays for dashes and flying. It refills on the ground, in wind and over coins.
- Stuck inside something or below the ground for 0.7 s: back to the last good spot.
- `/#fly` opens the world with flying unlocked.

## The game

- `GOALS` lists the 24 lights: when each is earned and where its arrow points. `LIGHTS` (`game.js`) gives each one the friend who asks for it, the words, and `truth`, a sentence from Emma. **Only use sentences that are already on the website or in the film**: they are about a real person.
- Everything the player does is asked for first by a friend (`askFor`), then guided (`plan`, `aim`, `trip`) along the paths. The guide keeps one light in mind and lets go of it after a loss.
- One message at a time: `later()` queues a card, and cards wait until a challenge or a talk is over.
- `PAR` and `TOP`, at the top of `quests.js`, hold every medal time and count and the speeds they are worked out from. Change the numbers there when Emma's speed changes.
- `TRIALS` lists the challenges. Each has a start ring (`at`: x, z, facing) and a `kind`; `KINDS` holds the rules of each kind. Play in the ring starts it. Z or Retry starts again, Escape or Leave stops it.
- `UNLOCKS` says what opens at how many lights: glider 3, coin magnet 5, flying 8 (`FLYAT`), super jump 11, the festa 14, time of day 17, endless energy 21.
- About 310 coins, each once. `SAVE.purse` pays for hats, coats and trails at Nico's stall.
- `FESTA.set(lit, all)` lights the village, `FESTA.party(true)` turns everything on. `SND.party` plays the samba, `SND.quiet` silences the music for the music games.
- `COMBO.add(name, points)` adds to the trick chain. `COINS.push([x, y, z])` places a coin; its position is its saved name, so moved coins count as new.
- Coins, rings, hoops, pins and stars are instanced, one draw call for each kind on screen. The three rivals are ordinary `WALKERS`.
- `NAV`, together with `PATHS`, is the net of points the arrows follow. Every new place needs its paths joined to it, or the arrows cut straight across.
- `HOT` entries are the spots with a button. One with `run` does something; one with `pose` makes Emma act; `when` says if it is available.
- `FRUIT`, `LOST`, `BOUNCE` and `PADS` are the yuzu, lost pups, trampolines and boost arrows. A third number on a yuzu is its height.
- Riding lets Emma swim, up to 40 m from land and inside the map's edge.
- Progress is saved in the browser under `emma-world`. Nothing is sent anywhere.
- All sound is made in the browser with Web Audio, so there are no sound files. The list of effects and their arguments is at the top of `sound.js`.

- Flying challenges take off by themselves. The pins of Big strike are real toys, in the group `tumble`.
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

After changing a file in `public/world/`, raise its `?v=` number in `index.html`. After using a model that was not on the island before, run `python3 tools/pack-world.py` and raise the number of `world.pack` too: a model that is not in the pack is not drawn.

All scripts share one global scope: two files must not declare the same top-level name, or the page does not load.
