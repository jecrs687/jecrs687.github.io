# Emma's world

The home page (`/`) is an island visitors walk around. It is built with plain scripts and Three.js r149, with no build step.

| File | What it holds |
| --- | --- |
| `index.html` | The page: buttons, place card, map, loader, and the redirect that sends deep links to `/app.html` |
| `public/world/engine.js` | Terrain, chunks, mesh builder, materials, signs, collisions, sky and sea |
| `public/world/places.js` | What stands where: island outline, paths, the places, people, cars and actions |
| `public/world/game.js` | The game: capybara friend, goals, arrows, football, race, dance, deliveries, photos, sound, saved progress |
| `public/world/world.js` | Walking, camera, light, moving things, map, quality steps and the opening |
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

## The game

- `GOALS` lists the 12 goals: when each is done and where its arrow points. Add one there and it shows up in the list, the guide and the map.
- `NAV`, together with `PATHS`, is the net of points the arrows follow. Every new place needs its paths joined to it, or the arrows cut straight across.
- `HOT` entries are the spots with a button. One with `run` does something; one with `pose` makes Emma act; `when` says if it is available.
- `FRUIT`, `LOST`, `BOUNCE` and `PADS` are the yuzu, lost pups, trampolines and boost arrows. A third number on a yuzu is its height.
- Riding lets Emma swim, up to 40 m from land and inside the map's edge.
- Progress is saved in the browser under `emma-world`. Nothing is sent anywhere.
- All sound is made in the browser with Web Audio, so there are no sound files.

## Adding a place

1. Give it land in `LAND`, a level floor in `FLATS` and a path in `PATHS`.
2. Add an entry to `PLACES`: position, card text and sky colours. The map button appears by itself.
3. Add a function to `BUILDERS` that places things with `W3D.kit`, `put`, `tower`, `hall` (rooms to walk into) and `stand` or `loopOf` (people).
4. Create signs with `sign()` directly in that function, never inside a `put` callback. The sign sheet is uploaded once, so a sign painted later stays black.

`/#city` and the other place ids open the world at that place.

Open: hills, city, tokyo. Still to build: departures hall, home studio, lab, workshop, park, piano lounge, karaoke box, living room, bookshop, Malta coast, Swieqi by night, festa rooftop.

After changing a file in `public/world/`, raise its `?v=` number in `index.html`.
