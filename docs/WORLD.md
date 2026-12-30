# Emma's world

The home page (`/`) starts in central Paceville on St George’s Road. Fresh destination links open at the requested location. Reloading an address written by in-game travel returns to Paceville. If the Malta atlas cannot load, the game opens the home island. Development loads plain scripts in the order listed in `index.html`. For production, the `islandEntry` plugin in `vite.config.ts` combines those scripts into a single module so Rollup can remove unused code and emit a hashed bundle. Three.js r149 stays separate in `public/world/lib`. The film and playground keep their original entry points.

**The story.** Tonight is Emma's festa and the wind blew every light away. Each of the 24 lights (stars) lights one more part of the festa in the village. Dani welcomes Emma and starts the festa in the village square at 14 lights. Play continues afterwards, with a bigger celebration at 24 lights.

| File | What it holds |
| --- | --- |
| `index.html` | The page: buttons, place card, map, loader, and the redirect that sends deep links to `/app.html` |
| `public/world/landscape.js` | Local texture loading, sky projection, terrain mapping and the wave slope texture |
| `public/world/engine.js` | Terrain, chunks, mesh builder, materials, signs, collisions, sky and sea |
| `public/world/places.js` | What stands where: island outline, paths, the places, people, cars and actions |
| `public/world/kit.js` | The shared names the scripts use to talk to each other: hooks, buttons, skills, breath, rails, wind |
| `public/world/world.js` | Light, moving things, the shared walker rig, map, quality steps |
| `public/world/guests.js` | Close-up clothing, accessories and greeting gestures for all 26 named friends |
| `public/world/wardrobe.js` | Emma's island outfit, skinned to her existing bones |
| `public/world/details.js` | Fittings for packed props, football panels, chest, bounce pad, yuzu and delivery bag |
| `public/world/move.js` | Input, the buttons under the right thumb, all of Emma's moves, poses and the camera |
| `public/world/lighting.js` | Generated HDR environment and ground detail, bloom, depth of field and final colour |
| `public/world/optics.js` | Shared street and coastal reflection pass, coastal refraction, screen-space ambient occlusion and light shafts |
| `public/world/surfaces.js` | Shared trim sheet, building finishes, glass, bump mapping and baked building shadows |
| `public/world/visibility.js` | Conservative occlusion culling behind closed tower shells |
| `public/world/flora.js` | Seeded tree and shrub models, leaf clusters, grass, flowers and distant billboards |
| `public/world/guide.js`, `guide.css` | Map layers, grouped pins, directions and temporary destinations |
| `public/world/mercury.js` | Mercury's two squares, shops and hotel, the towers at the roundabout, the Exchange and the VITA hotel |
| `public/world/spinola.js` | Spinola Bay: quays, slipways, boatyard, the café arches, the houses round the water and the moored boats |
| `public/world/piazza.js` | The Paceville junction: setts, the evacuated block, the Wilġa corner, Mercury House, palms, barriers and building sites |
| `public/world/paceville.js` | Street blocks, shopfronts, club signs and hotel wings between Bay Street and the eastern side streets |
| `public/world/malta-districts.js`, `swieqi.js` | [Named streets](STREETS.md), venue frontage, palace courtyards, hotel approaches and Swieqi houses |
| `public/world/malta-roads.js` | Msida cutting, traffic and Lija cemetery approach |
| `public/world/triton-plaza.js`, `triton-water.js` | Triton Fountain basins, statuary material, plume and jets |
| `public/world/local-map.js` | Cached Malta minimap, heading arrow, walking waypoint and street-scale map detail |
| `public/world/journeys.js`, `journeys.css` | Region selector, street map, pins, fast travel and return home |
| `public/world/malta.js`, `malta/` | Local coordinates, terrain, road and land use masks, building shells and collisions |
| `public/world/streetscape.js` | Surveyed street furniture, wall segments, planted verges, utility lines, parking, drains and kerbs |
| `public/world/maltese.js`, `malta-landmarks.js` | Façades, galleries, street furniture, Mosta Rotunda and Portomaso Tower |
| `public/world/malta-guide.js` | Highlight names, regions, arrivals and camera targets |
| `public/world/malta-sites.js`, `malta-heritage.js` | The Point, Mercury Tower, selected monuments, temple shelters and coastal details |
| `public/world/malta-streets.js` | Santa Rita steps and club fronts, Swieqi gardens, Republic Street paving and St John’s Square |
| `public/world/beggars.js` | Walkable bar, VIP lounge and neighbouring frontage on Triq Schreiber |
| `public/world/valletta-sights.js`, `harbour-sights.js`, `central-sights.js`, `northern-sights.js` | Regional geometry, terrain, building replacements and site furniture for the 50 highlights |
| `public/world/malta-traffic.js` | Lanes, moving cars and buses, rights of way and the kerbs where parking is allowed |
| `public/world/malta-people.js` | Visiting friends, residents, walkable routes, conversations and night dancers |
| `public/world/vesuvio.js` | Pompei, Vesuvius and Monte Somma |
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

Wild plants come from the chunk's own number, so a chunk always grows back the same. Try `/?seed=1234#tokyo` to change facades, window spacing, signs, plaza details and meadow placement. Each address gets the same result regardless of loading order. Missing or invalid seeds default to zero. Terrain, collision volumes, mission targets and save IDs stay fixed.

Each ground chunk samples a jittered 52 × 52 grid for meadow plants. Paths, buildings and clearings mask out shoots. Three reusable buffers draw grass, flowers and distant camera-facing billboards. Only plants in range and in the view frustum enter the buffers. Lower quality levels thin the plants.

For the main view, a static mesh can be hidden if all eight corners of its padded bounds fall behind a single solid tower. Shadow casters and interiors are exempt. The renderer restores visibility after each pass.

Stall fittings, the stage trim, plaza paving, shop displays and lanterns are built into the nearby scenery. Keep small details in the near layer so they disappear with their chunk. `islandDetails.build` generates fittings in the local coordinates of 18 packed models. `Builder.model` merges them into the same geometry as the prop, including for moving vehicles. The coarse scenery still uses the original shapes. The adult capybara and pups share the same body and paw builders. The companion attaches its paws separately for animation.

Trees and shrubs use cached variants selected by species, seed, position and distance. Tapered limbs and the main canopy share the surrounding chunk. A single instanced mesh adds nearby leaf clusters. When a chunk unloads, its leaf data can be collected along with it.

### Landscape textures

The files in `public/world/landscape/` are WebP conversions of [Poly Haven CC0 assets](https://polyhaven.com/license). The game serves them locally. The terrain and construction atlases each combine four 1K source images in this order, viewed from the top left.

| Atlas | Top left | Top right | Bottom left | Bottom right |
| --- | --- | --- | --- | --- |
| `diff.webp` and `nor_gl.webp` | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) | [Grass Path 2](https://polyhaven.com/a/grass_path_2) | [Aerial Asphalt 01](https://polyhaven.com/a/aerial_asphalt_01) |
| `building-diff.webp` and `building-nor_gl.webp` | [Red Brick 03](https://polyhaven.com/a/red_brick_03) | [Weathered Planks](https://polyhaven.com/a/weathered_planks) | [Grey Plaster](https://polyhaven.com/a/grey_plaster) | [Rock Face 03](https://polyhaven.com/a/rock_face_03) |

Each atlas is 1024 × 1024. Preserve the quadrant order, normal orientation and aspect ratio when updating it. The terrain and construction shaders mirror the tiles and reverse the corresponding normal components. The sky and reflective glazing sample the same 2048 × 1024 panorama, converted from the tonemapped [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky). Sun position and cloud colour follow the island's current light. The physical materials keep their separate HDR light probe.

Devices in the `LOW` tier load the five files from `compact/` at half width and height. Only one tier downloads. The analytic sky, base terrain colours and generated trim remain available during loading and if a file fails. To test this, block `/world/landscape/*` in the browser and reload the game.

### People

The shared walker mesh draws up to 48 people in one call. Named friends and performers get priority. A style selects hair, clothes and glasses. The fourth channel of each instance colour carries head turn, blink, breathing or the packed style. The lamp colour's fourth channel controls the other arm. Keep `iWalk` at three components because the stage animation writes directly into its array.

Each named friend switches to an individual mesh at close range. The 13 guests in `GUEST_LOOK` switch at 22 metres. The 13 original residents switch at 13 metres, or 7 on the low setting. Each detailed friend costs one draw per pass and uses the same shader and joints as the shared crowd. Outside that range the friend returns to the crowd batch. Nearby walkers have soft contact shadows. Less motion disables idle glances, blinking, breathing and conversation gestures. The dialogue and goals screens use `faceOf` in `festa.js` for matching portraits.

`dressEmma` binds the sleeve trim, wristwear, shoes and waist pack to the loaded skeleton using the cloth mesh's bind matrix and material. The additions share one skinned mesh and only load on the island. The film model stays unchanged.

## Quality steps

`LEVELS` in `world.js` sets sharpness, view distances and shadows. Phones start one step down. When frames take longer than 22 ms for a few seconds, the world drops one step. After half a minute of steady frames it tries one step up again, and remembers if that was too much.

### Quality and Distance

The pause screen has two sliders from 0 to 100%. With **Automatic picture** on, the game picks both values itself as above. Moving Quality switches it off.

**Quality** turns techniques on one by one (`TECHNIQUES` in `world.js`). It also sets the sharpness, the shadow map size, the grass and the number of people and cars.

| From | Technique |
| --- | --- |
| 10% | Sun shadows |
| 15% | Light between buildings |
| 20% | Traffic |
| 45% | Fine surfaces |
| 48% | Real interiors |
| 55% | Film colour and glow |
| 62% | Contact shadows |
| 68% | Reflections |
| 73% | Sunbeams |
| 76% | Motion blur |
| 85% | Sharp shadows |
| 96% | Extra resolution |

**Distance** sets how far the detailed city reaches: 40 m at 0%, 150 m at 50% and 230 m at 100% (185 m on phones). Above 152 m the regional map covers 600 m instead of 400 m. Farther buildings always keep their simple outline.

The dialog lists the techniques that are on and the distance in metres. Code reads the current choice from the global `PICTURE`. Both values are saved in `emma-options` as `q` and `sight`; `quality` is `auto` or `own`. Earlier saves with Best or Light are converted.

Phones held sideways get a tighter lens and their own layout (`max-height: 500px` in `world.css`).

### How the picture is drawn

- The quality governor caps the drawing buffer at 3.7 million pixels on desktop and 1.6 million on low-power devices. The CSS size and touch coordinates stay unchanged.
- WebGL2 levels 0 and 1 render colour and depth before post-processing. Low-power devices use this path only on Best. Lower levels render directly and release the extra targets.
- A quarter-resolution pass supplies bloom. A half- or third-resolution pass samples depth for ambient occlusion. On desktop it also samples the shadow map at 12 points along the view ray for light shafts. The final pass combines these with colour grading and depth of field focused on Emma.
- Camera motion blur reprojects depth into the previous view and rejects samples at depth edges. Independently moving objects have no separate velocity buffer. Less motion disables both blur effects, pollen drift, plant sway and the movement-driven wake.
- A generated HDR panorama lights physical materials on desktop WebGL2 with floating-point colour buffers. Its contribution to Emma fades at night. Backlit leaves use a thin-surface approximation for subsurface scattering.
- On the desktop post-processing path, one clipped mirror camera renders nearby streets, the coast or the outer basin at Triton Fountain at a third of each dimension. The coast takes priority within 18 m of shore. The sea refracts a copy of the opaque scene and samples the sun shadow map. Other views use analytic sky reflections. The sea, ponds, waterfall and fountain share a periodic wave texture. The island preserves sRGB output for built-in materials both on screen and in render targets.
- At load, `bakeContacts` shades solid footprints and `islandSurfaces.bake` projects building shadows onto the ground beyond the dynamic shadow region. A generated trim sheet stores colour, slopes and roughness for masonry, timber, plaster and roof tiles. Ground paving reuses the masonry strip. Levels 0–2 also use a generated normal and roughness tile, 8 KiB in BC1 on S3TC hardware or 64 KiB in RGBA.
- Both near and far scenery can use signed 16-bit positions. Chunk-local units are powers of two with at least 1024 steps per metre near Emma and 128 in the distance. Oversized and moving geometry retain floating-point positions. Culling uses the scaled bounds.

- Colours stay in linear light until the last pass on the best levels, then follow the AgX film curve. The other levels apply the same curve in the material. The eye adapts to the average brightness of the picture.
- In Malta `daylight.js` builds a height map of the 400 m (600 m at long distances) around the player once per arrival. Walls and streets read from it their share of open sky, the shade of distant roofs and the warm light that sunlit stone returns.
- Ground corners carry a slope (`lie`), so hills and shores in Malta and Campania are shaded smoothly. Steep ground adds ledges and hollows in the shader. The home island keeps its faceted ground.
- Bare rock uses surface tag 29 (`trim: 3.625` or `glow: 29`): beds, hollows, rain streaks and strong relief. Dressed stone keeps tags 8 and 24.
- Haze in Malta follows distance through clear air (about 12% at 200 m, half its maximum near 700 m) instead of the edge of the detailed area.

To check a release, open `/#hills`, `/#city` and `/#tokyo` in the production preview. Move Quality and Distance to 0, 50 and 100% in Pause, switch Automatic picture back on, resize the window and check a photo. Check the console for shader errors on localhost. `gl.info.render.calls` includes all passes for the frame.

### The 30 techniques on the island

| # | Technique | What it does here |
| --- | --- | --- |
| 1 | Procedural noise | Seeded variation breaks up uniform patches of ground and vegetation. |
| 2 | Normal mapping | A texture changes which direction little patches of ground appear to face. Light catches the grain without extra polygons. |
| 3 | Bump mapping | The shader compares neighbouring heights to make joints in paving and walls catch the light. |
| 4 | Roughness | Smooth roads reflect more clearly than coarse ground. |
| 5 | HDR image lighting | A generated high-dynamic-range sky supplies light and reflections to physical materials. |
| 6 | Practical lights | Windows, signs and lamps glow at night. Nearby surfaces receive baked lamp colour. |
| 7 | Soft shadows | Sampling neighbouring shadow texels softens the outline of a cast shadow. |
| 8 | Ambient occlusion | Footprint shading and screen-space depth samples darken sheltered corners and contacts. |
| 9 | Planar reflection | A mirrored camera captures the street, the coast or the Triton Fountain basin. |
| 10 | Water refraction | Wave normals shift where the water samples the scene underneath. |
| 11 | Subsurface scattering | A thin-leaf approximation adds warm transmitted light when the sun is behind foliage. |
| 12 | Particles | Dust, splashes, sparks and leaves react to movement. |
| 13 | Volumetric light | Samples along the view ray measure where sunlight reaches the air. |
| 14 | Instance scattering | Seeded placement reuses a few grass and flower shapes across the island. Density varies by device and view. |
| 15 | Depth of field | Scenery well behind Emma softens while the player stays in focus. |
| 16 | Motion blur | Camera movement spreads colour along the projected direction of travel. |
| 17 | Bloom | A small blurred image of bright highlights adds a glow around signs and lights. |
| 18 | Colour grading | A final colour adjustment brings the scene and effects into the same palette. |
| 19 | Frustum culling | Objects and meadow patches outside the camera’s field of view are skipped. |
| 20 | Occlusion culling | A tower can hide a static mesh entirely, avoiding a draw call even inside the field of view. |
| 21 | Batching | A chunk merges many small pieces into a few draws. |
| 22 | Level of detail | Buildings and custom characters switch to simpler geometry at a distance. |
| 23 | Billboards | Distant plants fade into textured rectangles that face the camera. |
| 24 | Light baking | Static street shadows and lamp contributions are calculated in advance and reused. |
| 25 | Object pooling | Particle effects reuse slots in a fixed buffer as older effects expire. |
| 26 | Mesh quantization | Integer coordinates halve position-buffer storage for eligible scenery. Other vertex data has its own cost. |
| 27 | Trim sheet | Four material strips in one texture supply repeatable surface details. |
| 28 | Tree shaking | Rollup removes unreachable code from the production island module. |
| 29 | Audio synthesis | Web Audio generates the island’s sound effects in the browser. |
| 30 | Procedural generation | A URL seed changes the city’s architectural details and planting while preserving gameplay routes. |

## Night light

Lamps are baked into the corners of nearby meshes when a chunk is built and faded in by the `uNight` value. There are no real point lights, so a hundred lamps cost nothing extra to draw.

## Moving

- After clicking Map or the minimap and closing it, press Space to jump. When you use Tab to focus a button, Space still activates that button.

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

### Playing on a phone

The stick measures movement from the first touch even near a screen edge. Opening a dialog, losing focus, rotating or hiding the page releases held controls. The left-handed setting mirrors the controls. Map pins group nearby targets into selectable lists.

**Map** filters missions, friends, yuzu, lost pups, photo spots and uncollected coins. Select a pin to preview the route, distance and direction. “Show the way” sets the mission or a temporary destination. Reaching the destination or cancelling the detour brings the saved mission back. **Goals** groups missions by area and status, with progress, unlock requirements, medal targets and replay actions. Yuzu, pup and selfie missions open their own map layers directly. The pup card counts those already home, following Emma and still missing.

## The game

The six guest characters host existing lights. Keep the goal IDs stable so saves retain completed lights, medals and records.

| Friend | Where to meet them | Light |
| --- | --- | --- |
| Dion | Village football pitch | Shootout (`football`) |
| Eric | City towers | Rooftop flight (`tower`, available at eight lights) |
| Camilo | Sky steps | Disc jumps (`steps`) |
| Dani | Village square | First light (`first`), lost capybara pups (`pups`) and yuzu (`fruit`) |
| Olivia | City plaza | Coin shower (`plaza`) |
| Yesir (Susu) | Tokyo shopping street | Four postcards (`photos`) |

“Meet the seven” is an optional social objective. The friends below offer directions and respond differently after their suggested light is home. Meeting them updates `SAVE.met`. The 24 lights and festa thresholds remain unchanged. Daniela and Dani have separate identities.

| Friend | Where to meet them | Suggested activity |
| --- | --- | --- |
| Glenn | City café | Yuzu for Dani |
| Keith | Tokyo crossing | Selfies for Susu |
| Daniela | Tokyo crossing | Kenji’s dance stage |
| Diana | Lookout | Climb to Pina’s light |
| Epaminondas | Pond | Befriend the capybara, then find the chest |
| Samuel (Totoro) | Village near the chapel | Bring Dani’s pups home |
| Ryo | Tokyo shops | Karaoke with Hana |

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

## Travelling outside the home island

Open Map and select Malta or Pompei & Vesuvio. Select a stop and press Travel. On Malta you can also tap land, zoom in on the selection and pick a street. Use Locate while in Malta to see your position. Return via Emma’s island to resume home missions. Malta has 65 stops. Tap the circular minimap to zoom to your location. Tap a street to place a pin, or choose a named stop and press Set waypoint. The pink line shows the bearing and straight-line distance. It can cross buildings and water. A waypoint clears within four metres of the destination, on travel or via Clear waypoint. The [50 highlights](MALTA.md) have their own area filters and camera targets. Around Paceville adds five local stops, including `/#steps` and `/#piazza`. Other stops contains ten more locations. Direct links include `/#beggars`, `/#paceville`, `/#swieqi`, `/#mosta`, `/#malta` (Valletta), `/#ursula` and `/#gozo`. Italy has five stops including `/#pompei` and `/#vesuvio`.

Malta uses metre coordinates relative to 14.15° E, 36.1° N with a 10 km eastward game offset. The extract contains 36 closed coastline rings, 100,339 footprint polygons, 42,520 road sections and 2,758 tree points. Some polygons represent whole blocks or fragments. Heights are available or derived from floor counts for 10,801 polygons. The rest use estimates. The game approximates slopes, quays and rooflines and generates exterior detailing. The street map uses a simplified coastline. Small offshore rocks can disappear at this resolution.

On the first visit to Malta, the game loads colour and normal maps for [Sandstone Blocks 04](https://polyhaven.com/a/sandstone_blocks_04) and [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02) from the local materials folder. Both are [CC0](https://polyhaven.com/license). The sandstone scan is a visual stand-in for [Maltese limestone](https://iugs-geoheritage.org/publications-dl/IUGS-FIRST-55-STONES-WEB-BOOK.pdf#page=27). The shader adds mortar joints and weathering. Upper floors receive a window allowance before the renderer adds balconies, planters and air conditioning. Nearby roofs can include access rooms, water tanks, aerials, clotheslines and solar panels. Roof fittings are decorative. A local raster of roof and ground heights approximates street shadows and reflections. Nearby street directions guide the placement of enclosed timber balconies, shutters and stone frames.

The St Ursula Street stop uses the [view up St Ursula Street](https://commons.wikimedia.org/wiki/File:Malta_-_Valletta_-_St._Ursula_Street_-_At_Archbishop%27s_Street.jpg) and [view along Archbishop Street](https://commons.wikimedia.org/wiki/File:Malta_-_Valletta_-_Archbishop%27s_Street_-_At_St._Ursula_Street.jpg). The [St Michael sculpture](https://www.komoot.com/highlight/5181471), corner mouldings, blue street plate, lamp, kerbs and nine parking spaces are modelled by hand. The lane follows an estimated uphill grade with a shallow crown.

The [visual review](MALTA-REVIEW.md) records photo references for the 50 named stops and the separate street samples. Each street sample uses the same camera position and direction across revisions. Run `python3 tools/sample-malta-streets.py 84639` to reproduce the first six. The other seeds are 29560, 63174, 618405 and 985191. Each row gives the region, camera X and Z and target X and Z. The camera sits 1.65 m over the ground and looks towards a point 2.05 m above the road six metres ahead. The sample favours built-up areas and excludes short road segments. The [Playwright capture helper](../tools/review-malta.mjs) takes an existing Playwright browser, the Vite development URL, a list of six camera rows or up to 16 guide IDs, and an output path. It opens a fresh context with both volume controls at zero and audio contexts disabled. Street sheets use a first-person perspective. Landmark sheets use the regular arrival camera.

At the Hypogeum, Triton Fountain, Fort Rinella, Gardjola Gardens, Spinola Bay, the Catacombs and the Red Tower the arrival camera sits slightly to one side to leave the main feature visible. The camera checks the line of sight and returns to the usual following position on movement or turning. The fountain view also rises and widens on arrival. See the [Triton comparison](TRITON-REVIEW.md) for camera positions and source photographs. For the cliff and museum reference photos see [central and southern Malta](MALTA-CENTRAL.md).

The street layer uses mapped wall and tree lines, crossings, bus stops, post boxes and traffic control points. It splits long lines into short lengths that follow the ground. Some surveyed points move to the nearest kerb. The small signs are illustrative. Generated shrubs, low edges at garden parcels, painted parking spaces, drains and cables fill in missing detail. These visual details do not define navigable routes. Only the surveyed walls add collision bounds. Main street façades receive their doors, balconies and window surrounds before side walls. Smaller homes across northern coastal settlements, village terraces and urban blocks use different fallback heights.

The street overlay distinguishes paved footways, setts, unpaved tracks and roads without pavements. For residential ways without a width label, the builder samples the gaps to nearby footprints at five points along each section. On farmland it infers narrower lanes where the surface and width are unknown. Red and grey paving, lane markings, drains, fences, guardrails, tree placement and facade finishes are approximations. Field rows follow each parcel’s long axis. Irrigated gardens and scrub use separate ground colours.

Building heights are estimates where the base map lacks a value. The [Planning Authority's 2018 Digital Surface Model](https://portal.data.gov.mt/dataset/digital-surface-model-2018) includes roofs and vegetation. The height builder compares roof pixels to ten nearby road samples, excludes steep or inconsistent samples, and fits the differences to existing height labels. One fifth of labelled candidates by record offset are reserved for validation. The labels include floor counts converted to metres. With the 29 cached survey tiles, the overlay contains 43,806 new estimates. The fit used 5,904 existing labels. For the 1,510 reserved labels, mean absolute difference was 1.85 m after calibration, 3.24 m for the raw surface difference and 2.34 m for a constant equal to the median training label. This comparison cannot validate present-day physical dimensions. Authored landmarks, explicit heights and the low northern coastal settlement rule take precedence.

The canopy builder uses the same survey to locate 150,617 possible roadside tree crowns. It filters out mapped structures, roads and low vegetation. The renderer rejects candidates close to buildings, carriageways and guide cameras. Some vegetation is generated from the type of verge, and some unmapped structures can look like crowns in the survey. Heights, species and present-day positions remain approximate.

Elsewhere in Malta the game places cars on selected roads from 4.8 to 8 metres wide and smaller motor scooters on roads down to 4 metres. It checks nearby junctions, building edges, steep gradients and existing spaces. Hatchbacks, saloons, estates, crossovers, vans and coupés share a procedural mesh builder. They have collision bounds, fictional plates, simplified distant models and shadows painted into the local pavement map. Locations and colours are generated scenery. These cars are stationary. They never narrow a road below the width that its traffic needs.

Moving traffic follows `malta-traffic.js`. After each map refresh it turns the mapped roads into lanes: on the left, one way where the map says so, and only where a car fits between walls, steps and people. Roads with less than 3.75 m free for two directions get none. Blind ends are removed. Cars follow each other, slow down in bends, give way to main roads and roundabouts, don't enter a junction they can't leave, and stop for the player. They appear and disappear out of sight, at most 24 on desktop and 9 on phones. One bus may use the main roads.

At close range the cars use rounded body sections, separate wheel arches, split spokes and inset headlamps. Material tags 9 and 10 identify smooth paint and glass. The three lamp colour bytes on those vertices store a normal vector, so the lamp pass skips them. The windscreen uses its colour bytes for local coordinates and a front-facing mask. Seats, the dashboard, steering wheel and mirror are shaded silhouettes. They give the impression of depth through glass from outside the car.

St Ursula Street has individually graded pavement slabs and worn yellow lines. The street-facing buildings pair ochre and green timber bays with fanlights, ironwork and panelled doors. The angle of the daylight in Malta is an artistic choice to bring out the relief of the limestone and cast shadows across the street.

The pub's sign, hanging board, tiled canopy and street entrance follow the June 2023 Times of Malta [front](https://cdn-attachments.timesofmalta.com/99a245f17f78f25a5a5b0319c4600ed9a86b235b-1687453310-05dc8f00-960x640.jpg) and [side](https://cdn-attachments.timesofmalta.com/97c26a6b74b52ba06d0f4341d05750872fa3ae48-1687453263-348b9fc0-960x640.jpg) photographs. The venue’s December 2026 posts show the [VIP banquette and tables](https://www.instagram.com/beggars.inn/p/DganXNAiAxh/), [timber framing and mirrors](https://www.instagram.com/beggars.inn/p/DhTOLOXgd7C/), [greenery and neon](https://www.instagram.com/beggars.inn/reel/Dgss5iDlRaP/) and [entrance beside Valentina](https://www.instagram.com/beggars.inn/p/DgqAeW4Drj6/). See also the [Alexandra Hotel exterior](https://www.alexandrahotelmalta.com/wp-content/uploads/2022/06/alexandra-hotel-paceville-1.jpg). The dimensions, table positions and adjoining façades are estimates. The game renders original geometry and lettering.

- [Santa Rita steps](https://commons.wikimedia.org/wiki/File:Paceville_iconic_stairs.jpg) and [nightlife photos](https://www.malta-info.co.uk/malta-nightlife/paceville-bars-clubs.htm) guide the stair flights, shopfronts and projecting signs. Two small satellite detections obstruct the stair in the raw atlas. The game replaces these with terraced buildings placed along the mapped route. Business names follow mapped points and may change.
- The Valletta stop faces [St John’s Co-Cathedral](https://commons.wikimedia.org/wiki/File:Facade_of_St._John%27s_Co-Cathedral,_Valletta,_Malta.jpg). The level forecourt and stairs follow [the square](https://commons.wikimedia.org/wiki/File:Malta_-_Valletta_-_St._John%27s_Square_-_St._John%27s_Co-Cathedral.jpg). The diagonal bands come from [Republic Street at night](https://commons.wikimedia.org/wiki/File:Valletta_Republic_Street_by_night.jpg).
- Swieqi combines the landscaping of [Triq Suffolk](https://commons.wikimedia.org/wiki/File:Malta_-_Is-Swieqi_-_Triq_Suffolk.jpg), stone boundary walls from [Triq L-Gharbiel](https://commons.wikimedia.org/wiki/File:Malta_-_Is-Swieqi_-_Triq_L-Gharbiel.jpg) and contemporary terraces inspired by [Il-Modd](https://merci.mt/projects/il-modd-swieqi). Individual houses remain procedural.

Other references include [Mosta Rotunda](https://timesofmalta.com/article/the-building-of-the-mosta-rotunda.743304) and [Portomaso Tower](https://tumas.com/industry/the-portomaso-business-tower/).

### Street comparisons

The [Paceville Piazza and Schreiber Street notes](PIAZZA.md) describe how the game keeps room approaches clear and how to check both visible geometry and collisions. See [Bay Street and its pedestrian bridge](BAY-STREET.md), the [Santa Rita Steps](ST-JULIANS-PACEVILLE.md), [Spinola Bay and Church Street](ST-JULIANS-BAYS.md) and [Triq il-Mosta](LIJA.md) for camera positions, source dates and remaining differences.

### People in Malta

Glenn and Keith are inside Beggars Inn (`/#beggars`). Walk through the front door and approach Glenn by the bar or Keith opposite him. The action button changes to **Talk to** followed by the person’s name. On a keyboard press **E**. A tap advances the conversation. When two people are close, face the one you want to talk to.

Daniela, Ryo, Camilo, Kenji and Hana are on St George’s Road. The other visiting friends are spread across Malta, Gozo and the beaches. They reuse the island cast’s existing clothing and gestures. Local conversation leaves home missions, shop locations and saved progress unchanged. Resident dialogue is fictional. The name pool includes names from [Malta’s National Statistics Office](https://nso.gov.mt/wp-content/uploads/News2004_89.pdf#page=5).

Each regional refresh tests walking routes against the coastline, grades, walls, parked cars and fixed characters. Where possible, walkers follow a pavement and try the opposite side when the first route is blocked. They avoid the main divided carriageways. The game reuses overlapping routes. Up to 48 people are selected for nearby rendering. The party groups follow the existing Paceville night lighting, which varies with location. Reduced motion removes their bouncing and arm movements. No extra music or effects play with the crowd.

### Pompeii and Vesuvius

See the [ruins and reference photographs](POMPEI.md) for the Forum, Via dell’Abbondanza and amphitheatre. The Italy region compresses the [Pompeii excavations](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf) and [Vesuvius crater](https://www.parconazionaledelvesuvio.it/en/visit-the-park/the-paths/the-great-cono-of-vesuvius/) into a 4 km square with five stops.

### Rebuilding the Malta data

The game ships with the generated files. To refresh them, put these inputs together in a separate directory.

- Save [Geofabrik's Malta OpenStreetMap extract](https://download.geofabrik.de/europe/malta.html) as `malta.pbf`.
- Get the Malta entries from the [Microsoft Global ML Building Footprints catalogue](https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv). Keep the compressed files as `part-122012100.csv.gz` and `part-122012102.csv.gz`. The builder prefers mapped buildings over overlapping satellite detections.
- Download the Mapzen Skadi tiles [N35E014.hgt.gz](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N35/N35E014.hgt.gz) and [N36E014.hgt.gz](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N36/N36E014.hgt.gz).

From the project root run the following with Python 3.10 or newer.

```sh
python3 -m venv /tmp/malta-tools
/tmp/malta-tools/bin/pip install osmium 'shapely>=2' numpy scipy rasterio
/tmp/malta-tools/bin/python tools/build-malta.py /path/to/inputs
/tmp/malta-tools/bin/python tools/build-malta-streets.py /path/to/inputs
/tmp/malta-tools/bin/python tools/build-malta-heights.py /path/to/survey-cache --download
/tmp/malta-tools/bin/python tools/build-malta-canopy.py /path/to/survey-cache
```

Build the street and height overlays after rebuilding the base atlas. The canopy step needs the complete cache of survey tiles selected by the height builder. The height overlay stores metre estimates keyed by footprint offsets and checks the uncompressed atlas length on load. The builder caches reduced two-metre GeoTIFF tiles from the [government WCS](https://malta.coverage.wetransform.eu/dsm_1m_2018/ows?SERVICE=WCS&VERSION=2.1.0&REQUEST=GetCapabilities). Omit `--download` to use an existing cache. Rebuilds with a partial cache will cover fewer areas. Neither the survey tiles nor any reference photographs are shipped with the game.

Keep the [data credits and licence links](../public/world/malta/credits.txt) with the outputs. Bump the data URL version in `malta.js` when refreshing the binary. Check each arrival, including the pub doorway and Mosta square, as updated footprints may change the available space.

## Adding a place

1. Give it land in `LAND`, a level floor in `FLATS` and a path in `PATHS`.
2. Add an entry to `PLACES`: position, card text and sky colours. The map button appears by itself.
3. Add a function to `BUILDERS` that places things with `W3D.kit`, `put`, `tower`, `hall` (rooms to walk into) and `stand` or `loopOf` (people).
4. Create signs with `sign()` directly in that function, never inside a `put` callback. The sign sheet is uploaded once, so a sign painted later stays black.

`/#city` and the other place ids open the world at that place.

The home island includes hills, city and Tokyo. Malta and Pompei use the separate region selector.

After changing a file in `public/world/`, raise its `?v=` number in `index.html`. After using a model that was not on the island before, run `python3 tools/pack-world.py` and raise the number of `world.pack` too: a model that is not in the pack is not drawn.

All scripts share one global scope: two files must not declare the same top-level name, or the page does not load.
