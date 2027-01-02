# Emma's world

The home page (`/`) starts in central Paceville on St George’s Road. Fresh destination links open at the requested location. Reloading an address written by in-game travel returns to Paceville. If the Malta atlas cannot load, the game opens the home island. Development loads plain scripts in the order listed in `index.html`. For production, the `islandEntry` plugin in `vite.config.ts` combines those scripts into a single module so Rollup can remove unused code and emit a hashed bundle. Three.js r149 stays separate in `public/world/lib`. The film and playground keep their original entry points.

**The story.** Tonight is Emma's festa and the wind blew every light away. Each of the 24 lights (stars) lights one more part of the festa in the village. Dani welcomes Emma and starts the festa in the village square at 14 lights. Play continues afterwards, with a bigger celebration at 24 lights.

The scripts are in `public/world/`; names below without a folder of their own are relative to it. They are plain scripts that share global names, so their order in `index.html` matters. `vite.config.ts` joins them into one file for the published page.

| File | What it holds |
| --- | --- |
| `index.html` | The page: buttons, place card, map, loader, and the redirect that sends deep links to `/app.html` |
| `engine/textures.js` | Local texture loading, sky projection, terrain mapping and the wave slope texture |
| `engine/terrain.js` | Shared sizes and small maths, and the height of the ground |
| `engine/cells.js`, `engine/models.js`, `engine/builder.js`, `engine/signs.js` | What stands where ([`W3D`](#placing-things)), the models of `world.pack`, the mesh builder and all lettering |
| `engine/materials.js`, `ground-map.js` | The shared materials and the map picture that the ground and the sea read |
| `engine/chunks.js`, `engine/collisions.js` | Chunks built and dropped around Emma, solid things and floors |
| `engine/sea.js` | Sky and sea; the waves and what moves on them and in the wind |
| `island/places.js` | What stands where: island outline, paths, the places, people, cars and actions |
| `engine/hooks.js` | The shared names the scripts use to talk to each other: hooks, buttons, skills, breath, rails, wind |
| `engine/scene.js` | The renderer, the quality levels and the two picture sliders |
| `engine/lights.js` | Sun, sky and lamps, blended from the places nearby |
| `engine/crowd.js`, `engine/movers.js` | People: the shared figure, its walk and its drawings; animals, gulls, the football and other things that move on their own |
| `game/map.js` | The words on top, the map and travelling |
| `island/guests.js` | Close-up clothing, accessories and greeting gestures for all 26 named friends |
| `emma/wardrobe.js` | Emma's island outfit, skinned to his existing bones |
| `engine/fittings.js` | Fittings for packed props, football panels, chest, bounce pad, yuzu and delivery bag |
| `emma/controls.js` | Keys, thumbs, gamepad and the buttons under the right thumb |
| `emma/move.js`, `emma/poses.js`, `emma/camera.js` | How Emma moves, the poses, and the camera behind him |
| `emma/avatars.js`, `emma/bodies.js` | The parts an avatar is made of; Emma’s skeleton dressed as a friend or an avatar |
| `emma/feet.js` | His steps: where each shoe stands, two-bone legs that reach it, and the swing of arms and hips. Runs after the poses |
| `emma/face.js` | His face: blinking, brows and mouth. The pictures are painted by `liveFace` in `public/film/emma.js` |
| `engine/daylight.js` | Heights of roofs and ground around the player in Malta, the light between buildings and the pools of the street lamps |
| `engine/picture.js` | Generated HDR environment and ground detail, bloom, depth of field and final colour |
| `engine/weather.js` | [Weather in Malta](#weather-in-malta): clouds, grey light, rain, wet streets |
| `engine/reflections.js` | Shared street and coastal reflection pass, coastal refraction, screen-space ambient occlusion and light shafts |
| `engine/surfaces.js` | Shared trim sheet, building finishes, glass, bump mapping and baked building shadows |
| `engine/culling.js` | Conservative occlusion culling behind closed tower shells |
| `engine/flora.js` | Seeded tree and shrub models, leaf clusters, grass, flowers and distant billboards |
| `game/guide.js`, `ui/guide.css` | Map layers, grouped pins, directions and temporary destinations |
| `malta/st-julians/mercury-tower.js` | [Mercury Tower](MERCURY.md) from the square to the roof, and what is solid in it |
| `malta/st-julians/mercury.js` | Mercury's two squares, shops, hotel and forecourt, the towers at the roundabout, the Exchange and the VITA hotel |
| `malta/st-julians/spinola.js` | Spinola Bay: quays, slipways, boatyard, the café arches, the houses round the water and the moored boats |
| `malta/st-julians/piazza.js` | The Paceville junction: setts, the evacuated block, the Wilġa corner, Mercury House, palms, barriers and building sites |
| `malta/st-julians/paceville.js` | Street blocks, shopfronts and club signs between Bay Street and the eastern side streets |
| `malta/st-julians/bay-street.js` | [Bay Street](BAY-STREET.md): hotel wings, courtyard, gallery, bridge and café |
| `malta/streets/districts.js`, `malta/streets/swieqi.js` | [Named streets](STREETS.md), venue frontage, palace courtyards, hotel approaches and Swieqi houses |
| `malta/streets/roads.js` | Msida cutting, traffic and Lija cemetery approach |
| `malta/valletta/triton-plaza.js`, `malta/valletta/triton-water.js` | Triton Fountain basins, statuary material, plume and jets |
| `malta/valletta/triton-square.js`, `malta/valletta/ground.js` | [Pjazza Tritoni](MALTA-VALLETTA.md#pjazza-tritoni) with its market kiosks; the finer heights of the ground there |
| `malta/valletta/floriana.js`, `malta/valletta/st-publius.js`, `malta/valletta/statues.js` | [Floriana](MALTA-VALLETTA.md#floriana): promenade, Mall garden, granaries, memorials; the parish church; the figures on all of them |
| `malta/minimap.js` | Cached Malta minimap, heading arrow, walking waypoint and street-scale map detail |
| `game/journeys.js`, `ui/journeys.css` | Region selector, street map, pins, fast travel and return home |
| `malta/atlas.js` | The [map around the player](MALTA.md#how-the-map-is-built): coordinates, terrain, ground picture, houses and their collisions |
| `malta/streets/car-parks.js` | [Car parks](MALTA.md#car-parks): bays, parked cars, lamps, the walled yard at the Westin and the mouths of the underground ones |
| `malta/streets/furniture.js` | Surveyed street furniture, wall segments, planted verges, utility lines, parking, drains and manhole covers |
| `malta/streets/pavements.js` | Kerb lines, raised paving, paint up to the houses, and the height people stand on |
| `malta/streets/carriageways.js` | The width of each road at each spot: it narrows or bends where a house juts out |
| `malta/streets/shops.js` | Which wall each venue gets, shopfronts and their names |
| `malta/streets/canopy.js`, `malta/streets/tree-forms.js` | Malta's trees and palms: where they stand, their limbs, leaves and wind |
| `malta/streets/stairs.js`, `malta/valletta/walls.js` | Mapped staircases; Valletta's bastions |
| `malta/streets/facades.js` | Façades and galleries of the mapped houses, bins, benches and other single pieces of street furniture |
| `malta/sights/landmarks.js` | Mosta Rotunda, the plain front of St John’s, and the floor of every roof (`maltaDeck`) |
| `malta/sights/gardens.js` | The square and palace garden by Portomaso, Independence Garden (the cat park), the cat corner |
| `malta/valletta/st-johns.js`, `malta/valletta/churches.js` | The detailed St John’s Co-Cathedral; the Carmelite dome and the spire of St Paul’s in Valletta |
| `malta/stops.js` | Highlight names, regions, arrivals and camera targets |
| `malta/sights/sites.js`, `malta/sights/heritage.js` | The Point, selected monuments, temple shelters and coastal details |
| `malta/streets/streets.js` | Santa Rita steps and club fronts, Swieqi gardens, Republic Street paving and St John’s Square |
| `malta/st-julians/portomaso.js` | [Portomaso](PORTOMASO.md): marina, flats, tower, Hilton and Laguna on measured ground |
| `malta/st-julians/shopfronts.js` | Named shops and restaurants of Spinola Bay and Portomaso on the houses built by hand |
| `malta/st-julians/beggars.js` | Walkable bar, VIP lounge and neighbouring frontage on Triq Schreiber |
| `malta/valletta/valletta.js`, `malta/sights/harbour.js`, `malta/sights/central.js`, `malta/sights/northern.js` | Regional geometry, terrain, building replacements and site furniture for the 50 highlights |
| `malta/sights/northern-ground.js` | Measured heights of five northern bays, a point every 4 m |
| `malta/traffic.js` | Lanes, moving cars and buses, rights of way and the kerbs where parking is allowed |
| `malta/cars.js`, `malta/vehicle-rig.js` | Car, van and bus bodies; wheels, steering, springs and the ground under each axle |
| `malta/transit/lines.js`, `malta/transit/buses.js`, `malta/transit/bus-body.js` | [Buses](#buses-and-ferries): the real lines and stops, the buses on them, their bodies inside and outside |
| `malta/transit/ships.js`, `malta/transit/ferries.js` | [Ferries](#buses-and-ferries): the ships with their decks, the piers, the routes and the timetable |
| `malta/transit/aboard.js`, `ui/transit.css` | Emma as a passenger: walking, sitting and looking round in a vehicle that moves |
| `malta/streets/shore-roads.js` | Closes the gap between a promenade and the road beside it |
| `malta/far-city.js` | The simple far city beyond the detailed streets: houses, roads, trees, sea and lamps in 1024 m squares |
| `malta/life.js` | Local errands, personalities, conversations, crossings, parking and bus passengers |
| `ui/dance.css` | Arrow dance score, lanes and touch controls |
| `malta/people.js` | Who is where in Malta: visiting friends, residents, routes, conversations and night dancers |
| `italy/vesuvio.js` | Pompei, Vesuvius and Monte Somma |
| `game/start.js` | The frame loop, the pause screen and the settings (`OPT`) |
| `island/hills.js` | Waterfall, treehouses, pier, beach, fort, balloon, islets, animals and the people of the hills |
| `emma/toys.js` | Things to push, topple, kick and throw, with their physics |
| `emma/rides.js` | Skateboard, scooters, karts, jet skis, paper plane and the ramps |
| `emma/effects.js`, `emma/sound.js` | Dust, trails, shake, weather, Emma's reactions; every sound and the music |
| `island/town.js` | City roofs, crane, park, market, Tokyo roofs, neon tower, garden, the train and everything that moves there |
| `game/story.js` | The named people (`FRIENDS`), what they ask and what Emma says (`LIGHTS`), capybara, arrows, football, dance, deliveries, photos, saved progress |
| `game/quests.js` | The reason to play: coins, lights, challenges, rivals, combos, unlocks, hints, the guide and the goals screen |
| `game/together.js`, `ui/together.css` | [Several people in one world](#several-people-in-one-world): the connection, the other players, the choice of who you are, the avatar maker and the list of players |
| `game/rounds.js`, `ui/rounds.css` | [Games for several players](#games-for-several-players): invitation, way to the start, countdown, results, the list of games |
| `game/tour.js`, `ui/tour.css` | [Tutorial and top places](#tutorial-and-top-places): two lessons and the six places that look most like the real ones |
| `game/races.js`, `game/hide.js`, `game/disco.js` | The courses of the three races, hide and seek, and the dance on the Piazza |
| `game/reactions.js` | The five quick reactions: buttons, keys 1 to 5, bubbles and poses |
| `/visits.js`, `game/visits.js` | [Counting visits](#counting-visits), for the game and the website |
| `game/festa.js` | Talking (`TALK`), the opening, Nico's stall, the two music games and the ending |
| `public/world/world.pack` | Emma and only the models the island uses, zipped. Made by `python3 tools/pack-world.py` |
| `public/film/emma.js`, `props.bin`, `emma.bin` | Emma, the poses and the prop models, shared with the film. The island reads its copies from `world.pack` |

## How loading and deleting works

The island is cut into 20 m chunks. Each has up to three layers:

1. **Ground**, out to the full view distance.
2. **Far**: simplified versions of the big things, out to the full view distance.
3. **Near**: everything in full detail, close to Emma. It hides the far layer.

`island/places.js` only notes what goes where. The geometry is made when a chunk comes into range, a few milliseconds per frame, with the way ahead first. It is deleted from memory once Emma has walked away. Everything in one layer is merged, so a whole block is about one draw call. The far layers of all chunks are one mesh (`farShapes` in `engine/chunks.js`), like the ground: each takes a free stretch of its lists. Fog in the horizon colour hides the edge.

Wild plants come from the chunk's own number, so a chunk always grows back the same. Try `/?seed=1234#tokyo` to change facades, window spacing, signs, plaza details and meadow placement. Each address gets the same result regardless of loading order. Missing or invalid seeds default to zero. Terrain, collision volumes, mission targets and save IDs stay fixed.

Each ground chunk samples a jittered 52 × 52 grid for meadow plants. Paths, buildings and clearings mask out shoots. Three reusable buffers draw grass, flowers and distant camera-facing billboards. Only plants in range and in the view frustum enter the buffers. Lower quality levels thin the plants.

For the main view, a static mesh can be hidden if all eight corners of its padded bounds fall behind a single solid tower. Shadow casters and interiors are exempt. The renderer restores visibility after each pass.

Keep small details in the near layer so they disappear with their chunk. `islandDetails.build` generates fittings in the local coordinates of 18 packed models. `Builder.model` merges them into the same geometry as the prop, including for moving vehicles. The coarse scenery still uses the original shapes. The adult capybara and pups share the same body and paw builders. The companion attaches its paws separately for animation.

Trees and shrubs use cached variants selected by species, seed, position and distance. Tapered limbs and the main canopy share the surrounding chunk. A single instanced mesh adds nearby leaf clusters. The clusters shrink right at the lens and open up in front of Emma like the crowns. When a chunk unloads, its leaf data can be collected along with it.

Malta has its own trees. `malta/streets/tree-forms.js` draws one sheet with pictures of leaves, fronds, bark, blossom and grass, and grows holm oak, ficus, carob, olive, oleander, Aleppo pine, cypress, date palm and Washingtonia palm from seeds: a bent, tapering trunk, limbs that end in lumps of leaves, and small leaf cards on every lump. Each form exists in three grades. `malta/streets/canopy.js` lists the trees around Emma and writes them into two meshes that share their arrays: one for trees that can throw a shadow near him and one for those beyond 40 m, which the shadow pass skips. The list is made anew with the streets, the meshes whenever he has walked 7 m, so a tree gets its twigs when he comes close. Use `maltaCanopy.tree` while the surroundings are being built and `maltaCanopy.plant` for a tree that belongs to a landmark; never build a tree inside `W3D.put`. The same meshes hold the sprays of hedges and blades of grass on lawns within 16 m (not on phones). Every lump of leaves is also a ball that the camera keeps out of. When less motion is chosen the trees stand still.

### What loads first

People on a phone leave when nothing happens for some seconds, so the game opens with as little as possible and fetches the rest while they play.

1. The head of `index.html` starts the downloads. Near Paceville, where the game begins, it takes `start.bin.gz`: houses, streets, roof colours and trees of 25 square kilometres. Phones take the smaller `compact/land.webp`. A link to another part of Malta takes the files of the whole map instead. `vite.config.ts` names the game's own script at the top of the page, so that it comes with the first files.
2. `malta.open(x, z)` opens the first part if it is enough for the place, otherwise everything. Landmarks far from Paceville (`maltaLater` in `malta/sights/landmarks.js`) and staircases more than 700 m away are left out.
3. Of the skyline, only the squares within 160 m are drawn before the picture opens.
4. 1.5 s later `malta.gather()` fetches the whole map and builds what was left out, a few milliseconds in each picture. Whoever needs it earlier (a journey, the map, a race) calls `malta.load()`, which does the same with bigger steps. `malta.whole()` tells whether everything is there, `malta.late(i, j)` whether a square kilometre is still missing.

The finished map is the same either way. If the second part fails to load, the first stays playable and the next journey tries again.

The loader shows a picture of the street where the game begins (`first.webp`, taken in the game), only when it does begin there. A tap makes Emma and the capybara jump. The lanterns follow the bytes of all files that are on their way.

### Landscape textures

The files in `public/world/landscape/` are WebP conversions of [Poly Haven CC0 assets](https://polyhaven.com/license). The game serves them locally. The terrain and construction atlases each combine four 1K source images in this order, viewed from the top left.

| Atlas | Top left | Top right | Bottom left | Bottom right |
| --- | --- | --- | --- | --- |
| `diff.webp` and `nor_gl.webp` | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) | [Grass Path 2](https://polyhaven.com/a/grass_path_2) | [Aerial Asphalt 01](https://polyhaven.com/a/aerial_asphalt_01) |
| `building-diff.webp` and `building-nor_gl.webp` | [Red Brick 03](https://polyhaven.com/a/red_brick_03) | [Weathered Planks](https://polyhaven.com/a/weathered_planks) | [Grey Plaster](https://polyhaven.com/a/grey_plaster) | [Rock Face 03](https://polyhaven.com/a/rock_face_03) |

Each atlas is 1024 × 1024. Preserve the quadrant order, normal orientation and aspect ratio when updating it. Every tile must repeat by itself: the terrain and construction shaders wrap it and pass the derivatives from before the wrap. Only WebGL 1 still mirrors the tiles and reverses the corresponding normal components. The sky and reflective glazing sample the same 2048 × 1024 panorama, converted from the tonemapped [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky). Sun position and cloud colour follow the island's current light. The physical materials keep their separate HDR light probe.

Devices in the `LOW` tier load the five files from `compact/` at half width and height. Only one tier downloads. The analytic sky, base terrain colours and generated trim remain available during loading and if a file fails. To test this, block `/world/landscape/*` in the browser and reload the game.

### People

`engine/crowd.js` draws everybody with one figure (`makePeople`) whose arms and legs are bent by the graphics card. Up to 48 people are drawn at a time (`MAXP`); in Malta `PICTURE.people` lowers that number with the quality. `people.batches` holds the drawings, each one draw call per pass:

| Drawing | Who is in it |
| --- | --- |
| `people` | Everybody within 18 m (12 m on phones) and the dancers, with all details |
| `people.plain` | Everybody further away: the same figure with fewer corners |
| `people.ghosts` | Up to six people who stand in front of the camera or between it and Emma and fade out |
| `people.details` | One drawing for each named friend close by. The 13 guests in `GUEST_LOOK` get theirs within 22 m, the other friends within 13 m (7 m on phones) |

- **Shadows.** People have real sun shadows as far as a shadow can reach into the picture (12 m on phones). In each list they come first, so the shadow pass draws only them (`cast`, `show`). A soft spot at the shoes (`footShadow`) is smaller and weaker beside a real shadow.
- **Walk.** The foot is placed first and the knee follows from it, so a shoe on the ground stays where it is. `iWalk.y` says what the legs do: below 0 seated, 0 to 1 dancing on the spot, 1 to 2 from standing to a full walk. Keep `iWalk` at three components: the festa in `island/hills.js` writes into its array.
- **In the way.** Only somebody who really stands between the camera and Emma's body becomes see-through (`visibility` in `engine/crowd.js`): the rule compares the two bodies as the camera sees them, and hidden legs alone don't count. The depth is drawn before the colour, so the picture shows through the whole person at once.
- **Couples.** A couple (`w.mate`) walks side by side. When somebody comes towards them, the second one falls in behind the first.
- **On the way.** `findSpot` gives the place on the route, `walkOn` slows down and turns on the spot at a corner, `giveWay` lets people step aside or wait for each other, and `standOn` tilts the feet to the slope. Routes in Malta bring their own heights (`w.ys`), so stairs and terraces count.
- **Outfits.** A style is `[hair, clothes, glasses]`. The fourth channel of each instance colour carries head turn, blink, breathing or the packed style; the fourth channel of the lamp colour moves the other arm.
- Everybody is placed from `people.origin`, a point near Emma, because 40 km from zero the graphics card would only be exact to 4 mm.
- Less motion stops glances, blinking, breathing and gestures. The talk box and the goals screen draw matching portraits with `faceOf` in `game/festa.js`.

`dressEmma` binds the sleeve trim, wristwear, shoes and waist pack to the loaded skeleton using the cloth mesh's bind matrix and material. The additions share one skinned mesh and only load on the island. The film model stays unchanged.

### Emma’s feet and face

`emma/feet.js` runs after the poses. A shoe that is down keeps its place in the world and the leg is bent to reach it, so nothing slides. `stepRate` sets how fast he steps; the dust and the step sound use the same count (`phase`, one contact at every half turn). A pose that moves the legs itself (`P.legs`) wins over the step, and its lowest shoe is kept on the ground.

`emma/face.js` blinks, lifts the brows and moves the mouth while he talks (`speak`), sings or is out of breath. The eyes and mouths are small pictures painted by `liveFace` in `public/film/emma.js`.

### The numbers on a corner

Every vertex of the scenery has two attributes of four bytes. `col` holds red, green, blue and the **surface number**. `lit` holds the baked light of nearby lamps (red, green, blue) and the **movement byte**. In `Builder` calls the surface number is `glow: n`, or `trim: n` times eight.

| Surface number | What it is |
| --- | --- |
| 0 | Plain colour. In Malta it gets light wear |
| 1, 2 | Vehicle paint and dark glass on flat parts |
| 4, 5 | Shallow pool; falling water and jets |
| 6 | Foliage of the home island |
| 7 | Rough rock |
| 8 | Masonry with joints |
| 9, 10 | Vehicle paint and glass on curved parts. The three lamp bytes hold the direction of the surface |
| 11 | Worn road paint |
| 12 | Flat roof. The movement byte holds the direction of the membrane rolls |
| 13 | Cement render with rain marks (Malta) |
| 14 | Wire mesh (Malta) |
| 16 | Wood |
| 17–20 | Grass blades: the four corners of a cut-out picture |
| 22 | Slatted shutters |
| 24 | Plaster and dressed stone |
| 25, 26, 27 | Carved travertine, polished rim, and pool wall lit by the water (Triton Fountain) |
| 28 | The red setts of the Paceville piazza |
| 29 | Bare rock: beds, hollows, rain streaks and strong relief |
| 30 | Painted iron, bare steel and aluminium. `Builder.metal` gives it to thin grey, black, white and cold-coloured parts in Malta |
| 32 | Roof tiles |
| 33–36 | A spray of leaves: the four corners of a cut-out picture |
| 40–47 | Window by day: four corners, and four more for one with a blind. The movement byte holds the number of the room |
| 48–51 | Blossom: the four corners of a cut-out picture |
| 52–114 | Glows at night (`NIGHT` is 110). 96–103 are the windows with light behind them |
| 115–153 | Always glows softly |
| 154–247 | Blinks (`BLINK` in `island/town.js`) |
| 248–255 | Always bright (`ALWAYS` is 255) |

The shader for all of them is `islandSurfaces.solids` in `engine/surfaces.js`; the glow is `FRAG_GLOW` in `engine/materials.js`. The cut-out numbers cast no shadow and are not drawn from afar (`cutout` in `engine/builder.js`).

| Movement byte | What moves (`MOTION` in `engine/sea.js`) |
| --- | --- |
| 0 | Nothing |
| 1–200 | Leaves and grass; more is further |
| 201–212 | A flag, from the pole to its free end |
| 213–224 | A flag on a boat |
| 225–255 | A boat: the distance from its keel in steps of 10 cm, 240 is the keel |

`Builder.flag` and `Builder.malteseFlag` draw waving cloth. Boats get their byte from the option `afloat` below.

## Placing things

Everything that stands somewhere is noted with `W3D` (`engine/cells.js`). Call it only while places are built, never per frame and never inside a `put` callback: all of it stays for good. (Only what a wild chunk plants goes away with the chunk.) `(x, z)` is the middle, `w` and `d` are the full width and depth in metres, `ry` is the turn, and heights are absolute.

| Call | What it does |
| --- | --- |
| `put(x, z, near, far, { y, ry, hug, afloat })` | Draws. `near` and `far` get a `Builder`; without `far` the thing disappears with the near layer |
| `kit(name, x, z, { ry, s, y, dy, solid, afloat })` | A model of `world.pack`, solid unless you say `solid: false`. In Malta its trees become Maltese trees |
| `block(x, z, w, d, ry, y0, y1, cam)` | A solid box from `y0` to `y1`. `cam: false` lets the camera through |
| `round(x, z, r, h, y)` | A solid cylinder |
| `plat(x, z, w, d, ry, top, thick)` | A floor that carries people and stops a head from below. 0.15 m thick; `Infinity` can be jumped through |
| `ramp(x, z, w, d, ry, top, ku, kv, thick)` | A sloping floor: `top` in the middle, `ku` and `kv` metres of rise per metre along `w` and `d` |
| `mass(x, z, w, d, ry, y0, top)` | A box that is solid over its full height: a step, a plinth, a bench |
| `tread(x, z, w, d, ry, top)` | One step of an open stair. Thin walls under its ends keep people from walking in below it |
| `skin(points, rise)` | Paving laid on the ground inside an outline. Give it the `rise` of the drawn surface |
| `deck(x, z, w, d, ry, top)` | The floor of a raft or a boat. It goes up and down with the water |
| `lamp(x, y, z, r, col, k)`, `streetLamp(x, y, z, { r, col, k, halo })` | [Night light](#night-light) |

- **`hug`** says how a thing meets sloping ground. `0`: every corner follows the slope (stones, flowers, fences). A number: the thing stays level and only its lowest `hug` metres reach down to lower ground (foundations, bench legs, roots). Without it, it stays as drawn. `kit` picks it from the name (`hugOf`).
- **`afloat: "x"` or `"z"`** names the axis of the keel. The thing then rides the waves, and so does its shadow.
- `floorAt(x, z, y)` gives the floor for somebody whose feet are at `y`: the ground with its paving, raised pavements, roofs, then platforms up to 0.42 m above the feet. `pushOut` moves a circle out of everything solid. `blocked` asks whether the camera should not pass a point.
- Draw a thing and make it solid with the same numbers. A step that is drawn but has no `tread`, `mass` or `plat` lets feet sink in; a `skin` with another `rise` than the drawing leaves feet in the air.

## Quality steps

`LEVELS` in `engine/scene.js` sets sharpness, view distances and shadows. Phones start one step down. When frames take longer than 22 ms for a few seconds, the world drops one step. After half a minute of steady frames it tries one step up again, and remembers if that was too much.

### Quality and Distance

The pause screen has two sliders from 0 to 100%. With **Automatic picture** on, the game picks both values itself as above. Moving Quality switches it off.

**Quality** turns techniques on one by one (`TECHNIQUES` in `engine/scene.js`). It also sets the sharpness, the shadow map size, the grass and the number of people and cars.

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

**Distance** sets how far the detailed city reaches: 40 m at 0%, 150 m at 50% and 230 m at 100% (185 m on phones). Above 152 m the regional map covers 600 m instead of 400 m.

In Malta a simple far city goes on where the detailed streets end (`malta/far-city.js`): 450 m at 0%, 2.5 km at 50% and 14 km at 100% (6 km on phones), which is the whole island. It is built from the same map data in squares of 1024 m, a few milliseconds per frame, nearest first. Houses, roads, fields and trees take the colours of the detailed ones, and at night windows and street lamps shine. The two meet in a ring round the player: near things dissolve just before it and far things begin just inside it (`U.uAir`: how far the air is clear, how far the city goes, and the ring). The sea shader leaves out everything that stands on land behind the ring. The far city writes a depth just in front of the sky's, so nearer things always cover it and the final step does not take it for sky. What both draw must look the same at the ring, so they share its rules: the scrub (`SCRUB` in `engine/materials.js`), the tone of walls (`BLEACHED` in `engine/surfaces.js`), the plots of fields and the beaches (`fieldPlots` and `sands` in `malta/atlas.js`), and the plots of long houses (`divide` in `malta/streets/facades.js`). Within 2.6 km (1.3 km on phones) each square also has a picture of what stands on it (`groundPlan`): the ground shader reads from it the shade of houses and trees at any hour and the pools of the street lamps. Near the shore the ground turns into shallow water and mixes with the sea.

The dialog lists the techniques that are on and both distances. Code reads the current choice from the global `PICTURE`. Both values are saved in `emma-options` as `q` and `sight`; `quality` is `auto` or `own`. Earlier saves with Best or Light are converted.

Phones held sideways get a tighter lens and their own layout (`max-height: 500px` in `ui/world.css`).

### How the picture is drawn

- The quality governor caps the drawing buffer at 3.7 million pixels on desktop and 1.6 million on low-power devices. The CSS size and touch coordinates stay unchanged.
- WebGL2 levels 0 and 1 render colour and depth before post-processing. Low-power devices use this path only on Best. Lower levels render directly and release the extra targets.
- A quarter-resolution pass supplies bloom. A half- or third-resolution pass samples depth for ambient occlusion. On desktop it also samples the shadow map at 12 points along the view ray for light shafts. The final pass combines these with colour grading and depth of field focused on Emma.
- Camera motion blur reprojects depth into the previous view and rejects samples at depth edges. Independently moving objects have no separate velocity buffer. Less motion disables both blur effects, pollen drift, plant sway and the movement-driven wake.
- A generated HDR panorama lights physical materials on desktop WebGL2 with floating-point colour buffers. Its contribution to Emma fades at night. Backlit leaves use a thin-surface approximation for subsurface scattering.
- On the desktop post-processing path, one clipped mirror camera renders nearby streets, the coast or the outer basin at Triton Fountain at a third of each dimension. The coast takes priority within 18 m of shore. The sea refracts a copy of the opaque scene and samples the sun shadow map. Other views use analytic sky reflections. The sea, ponds, waterfall and fountain share a periodic wave texture. The island preserves sRGB output for built-in materials both on screen and in render targets.
- `engine/sea.js` holds one description of the waves (`SWELLS`). The water shader, the shadow pass, boats, swimmers, jet skis and floating toys all read it; in JavaScript `seaAt(x, z)` gives the height of the water as it is drawn. `followSea` measures the open water around Emma along 24 directions and sets the height of the swell from it (`uSwell`), so harbours lie calm and open coasts roll.
- The sky is a photograph lit again for the hour (`skyShader` in `engine/textures.js`). Its clouds drift about a degree in twelve seconds, for some minutes one way and then back. What moves in the wind and on the water is marked by the [movement byte](#the-numbers-on-a-corner).
- `GULLS` in `engine/movers.js` is one flock for the whole of Malta (one draw call). It circles over the most open water within 80 m of Emma and flies after him.
- `sands` in `malta/atlas.js` lists the sand beaches. They slope gently into the water and get rolling foam; rock and quays drop off and get a thin line of foam only. `walled()` marks the town harbours from Sliema to Msida: their banks are paved with stone down to the water.
- The ground carries the bridge to Manoel Island (`bridge()` in `malta/st-julians/st-julians.js`), so that cars and people cross it. Its side walls hide the step.
- At load, `bakeContacts` shades solid footprints and `islandSurfaces.bake` projects building shadows onto the ground of the home island beyond the shadow maps. A generated trim sheet stores colour, slopes and roughness for masonry, timber, plaster and roof tiles. Ground paving reuses the masonry strip. Levels 0–2 also use a generated normal and roughness tile, 8 KiB in BC1 on S3TC hardware or 64 KiB in RGBA.
- Both near and far scenery can use signed 16-bit positions. Chunk-local units are powers of two with at least 1024 steps per metre near Emma and 128 in the distance. Oversized and moving geometry retain floating-point positions. Culling uses the scaled bounds.
- Colours stay in linear light until the last pass on the best levels, then follow the AgX film curve. The other levels apply the same curve in the material. The eye adapts to the average brightness of the picture.
- In Malta `engine/daylight.js` builds a height map of the 400 m (600 m at long distances) around the player with every new [map](MALTA.md#how-the-map-is-built). Walls and streets read from it their share of open sky, the shade of distant roofs and the warm light that sunlit stone returns.
- Ground corners carry a slope (`lie`), so hills and shores in Malta and Campania are shaded smoothly. Steep ground adds ledges and hollows in the shader. The home island keeps its faceted ground.
- The materials of the ground and the buildings read 15 pictures each, and many devices allow no more than 16. A new texture has to share a place with an old one.
- `U.uOrigin` is the point from which ground and street patterns count, so that hashes and positions stay exact 40 km from zero. `setOrigin` in `engine/chunks.js` moves it, with the ground mesh, after a journey of more than 6 km. New patterns should use `vQ` in the ground shader and `vSurface` in the solid one, not world coordinates.
- At night in Malta, computers with the mirror also trace the lights on level paving through the finished picture (`gleam` in `engine/reflections.js`), because one mirror plane does not fit a climbing street. Only polished stone does this (`POLISHED` in `engine/picture.js`: Paceville, Valletta and Mdina); asphalt and rough stone in Malta stay dry.
- Haze in Malta follows distance through clear air (about 12% at 200 m, half its maximum near 700 m) instead of the edge of the detailed area. It ends in the colour that the sky has just above the horizon after the final step (`matchHaze` in `engine/picture.js`); otherwise a grey band lies between the far sea and the sky.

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
| 21 | Batching | A chunk merges many small pieces into a few draws. Long meshes are drawn in cells, see below. |
| 22 | Level of detail | Buildings and custom characters switch to simpler geometry at a distance. |
| 23 | Billboards | Distant plants fade into textured rectangles that face the camera. |
| 24 | Light baking | Static street shadows and lamp contributions are calculated in advance and reused. |
| 25 | Object pooling | Particle effects reuse slots in a fixed buffer as older effects expire. |
| 26 | Mesh quantization | Integer coordinates halve position-buffer storage for eligible scenery. Other vertex data has its own cost. |
| 27 | Trim sheet | Four material strips in one texture supply repeatable surface details. |
| 28 | Tree shaking | Rollup removes unreachable code from the production island module. |
| 29 | Audio synthesis | Web Audio generates the island’s sound effects in the browser. |
| 30 | Procedural generation | A URL seed changes the city’s architectural details and planting while preserving gameplay routes. |

**Long meshes in cells.** The streets of Malta, the far city and the far layers of the chunks are long meshes whose triangles are sorted by place. Many small meshes would save triangles but cost the processor a draw call each. So a mesh can carry `geometry.cells`: a box, a first index and a number of indices for every cell. `engine/culling.js` picks the cells a camera sees, for the picture and for both shadow maps, and draws them in one call (`WEBGL_multi_draw`, or a short loop without it). `mesh.userData.ring` leaves out cells that the shaders would dissolve anyway: `"in"` is drawn only inside the detailed city, `"out"` only outside it. A mesh with cells needs its position in metres, no rotation and no scale. Use `hasCellNear(mesh, x, z, r)` to ask whether anything of it stands near a point, because the position of the mesh says little.

## Night light

There are no real point lights, so a hundred lamps cost next to nothing. `W3D.lamp` is for the home island, bars and rooms: its light is baked into the corners of nearby meshes when a chunk is built and faded in by the `uNight` value.

`W3D.streetLamp` is for the streets of Malta. `engine/daylight.js` draws each lamp once as a round pool into the free channels of its light map, less the part hidden by buildings. The ground, walls, trees, cars and St John's read that map after dark, and one mesh shows the glow of all lamps. A lamp with two lanterns takes `twin`, the way from its light to one of them, and glows at both. `malta/atlas.js` sets a lamp every 34 m along roads that have no other light (`lampSpots`); the far city shows points of light at the same places. `lanterns()` in `malta/streets/facades.js` places a cast iron post with its light and its collision at a landmark that no mapped street lights. In Malta, sky and moon light drop at night (`NIGHTFALL` in `engine/lights.js`), so that lamps, windows and signs carry the picture.

While a new map is drawn, its lamps are planned (`planLamps` in `engine/daylight.js`). They take over together with it (`switchLamps`).

## Sun and time of day

The sun has two shadow maps. The sharp one covers 9 to 20 m around Emma and is drawn all the time. The wide one covers 90 m, holds only what never moves (`mesh.userData.still = true`) and is drawn again after 8 m of walking, when the sun moves or when something is built close enough to throw a shadow into it (`STATS.built`). Both move by whole texels, so shadow edges hold still. Beyond the wide map the roof height map answers for the sun.

**Time of day** (17 lights) offers sunrise, midday, sunset and night. In Malta the midday sun has a fixed direction that suits the streets. For the other hours `ownSun` in `engine/lights.js` hands the direction to the mood in `emma/effects.js`, so sunset has a low sun and long shadows.

## Weather in Malta

`engine/weather.js` lets the hours pass: mostly sun, sometimes clouds, a grey hour, and one shower that lasts about two minutes. `KINDS` holds the values of each weather and `DAYS` the order. A visit starts in the sun. The player can also fix the weather in the options (**Weather in Malta**, saved as `OPT.weather`). The home island and Italy always have fair weather.

| What changes | Where |
| --- | --- |
| Shadows of clouds drift over streets, houses and fields | `U.uClouds`, `U.uDrift` in `engine/materials.js` and `engine/daylight.js` |
| Below a closed sky the sun is gone, shadows are soft and the colours are cooler | `WEATHER.dim`, called at the end of `light()` |
| Rain falls around the camera, but not below a roof. It takes one draw call | `rain` in `engine/weather.js` |
| Streets get darker, puddles collect in the hollows of level ground and mirror the sky and the houses | `uWeather.y` in the ground material |
| Everything dries within about two and a half minutes. Puddles shrink to their middle | `WET`, `DRY` |
| A rainbow stands opposite a low sun while the streets are still wet | `maltaBow` in `emma/effects.js` |

All shaders read one value, `U.uWeather`: how closed the sky is, how wet the ground is, the rain, and how dark a cloud shadow is. In the console `WEATHER.set("rain")` changes the weather at once.

## Moving

- After clicking Map or the minimap and closing it, press Space to jump. When you use Tab to focus a button, Space still activates that button.
- `move()` splits each frame into steps of about 1/120 s, so jumps and speeds are the same on slow and fast screens. `MV.mode` says what Emma is doing: ground, slide, air, glide, fly, pound, rail, zip or swim. `MOVES` in `emma/move.js` has one function for each of them; rails and zip lines have `ride1`.
- Speeds in metres a second: walk 5, run 9.4, dash 15, fly 8.5 or 15 (fast), dive 24. They are at the top of `emma/move.js`, like `FLYTOP`: in Malta Emma can fly up to 210 m, 62 m over the roof of Mercury Tower, the highest building. In Italy it is 85 m above the ground. The map knows only the outline of the lower half of the tower: the turned upper half and what stands on its roof are solid through `upper` in `malta/sights/sites.js`.
- Running is a switch, `MV.run`: the Run button, two quick touches of the stick, or a direction key twice; Shift runs while held. It ends when Emma stops. While he runs the same button dashes.
- Flying opens at `FLYAT` stars (`engine/hooks.js`). Then Jump twice, or the Fly button, takes off; until then there is no Fly button.
- Turning bends the speed instead of losing it, and Emma runs along walls. In a corner between two walls (`MV.nookT`) he stops. Toys he pushes slow him down by their weight (`TOYS.load`).
- The page never zooms: `touch-action: none` everywhere except lists, and `emma/controls.js` stops the double-tap and pinch gestures. Two fingers still move the camera closer when Emma stands still. A jump is 1.3 m high, a double jump 2.5 m.
- The top of every solid (`W3D.block`, wide `W3D.round`) and every room holds Emma, so give solids the height that is drawn. Ledges up to 0.97 m above the feet are climbed when he jumps at them, and up to 1.35 m when he jumps out of the water, so a quay can stand 1.1 m above the sea.
- Whatever is laid on the ground needs the same height for the feet: `W3D.skin(points, rise)` for an outline and `W3D.rug(x, z, w, d, ry, rise)` for a rectangle, with the `rise` that is drawn. Without it the soles sink into a painted lane or a shop floor. `W3D.mass` is a solid with a top to stand on, `W3D.tread` a step with closed ends. Steps and decks that stand clear of the ground need one of these, or a `W3D.block` under them, or Emma walks in below.
- `put0` in `game/map.js` places Emma on the paving, step or deck of the arrival point, not on the soil below it.
- The underside of a platform stops the head, unless its thickness is `Infinity` ([Placing things](#placing-things)).
- Bare ground steeper than 55 degrees that rises more than 1.2 m within a metre is a cliff: he cannot walk or hop up it and slides down its face. Paving, steps, roofs and mapped streets hold him as usual (`cliffAt`, `malta.onStreet`).
- A fall of more than 3 m makes him roll while he runs or bend his knees while he stands; above 18 m/s the roll costs speed too. At the end of a run he skids to a stop in about 1.6 m.
- Every vehicle pushes him, also when he stands still. `maltaTraffic.shove` covers the traffic and the cars with their own routes at Msida and Lija.
- Another script can set `speed`, `vy` and `flying`; the next step goes along with it. Upward launches rise `vy * vy / 19.6` metres.
- `RAILS` are drawn and ridden by `emma/move.js`: "rail" points are where the feet go, "zip" points where the wire hangs. `WINDS` lift him while he glides or flies.
- Buttons: `PAD.add({ id, text, key, when, down, up, icon, rank })`. On phones every button has a fixed place and there are never more than five. `act` puts one on the action button. In a crowd the action button picks the person the guide names; from a scooter or the capybara it talks without getting off first.
- The camera (`emma/camera.js`) looks for a free place around Emma ten times a second. `CROWNS` holds the leafy tops it should not enter. `sight` also stops it at the edge of a slope, behind which it would see only grass. If something still hides him, it gets a round opening (`openHole`): the chunks along the line to him and, in Malta, the street things and cars in between.
- `ENERGY` pays for dashes and flying. It refills on the ground, in wind and over coins.
- Stuck inside something or below the ground for 0.7 s: back to the last good spot.
- `/#fly` opens the world with flying unlocked.

### Playing on a phone

A phone keeps its screen for the world. On top are only the place, the players and the pause button, and on the home island the map. In Malta the small map opens the large one. The pause menu holds the goals, the website and, folded, the settings for controls and picture. Coins appear for a moment when there are more of them.

The stick measures movement from the first touch even near a screen edge. Opening a dialog, losing focus, rotating or hiding the page releases held controls. The left-handed setting mirrors the controls. Map pins group nearby targets into selectable lists.

**Map** filters missions, friends, yuzu, lost pups, photo spots and uncollected coins. Select a pin to preview the route, distance and direction. “Show the way” sets the mission or a temporary destination. Reaching the destination or cancelling the detour brings the saved mission back. **Goals** groups missions by area and status, with progress, unlock requirements, medal targets and replay actions. Yuzu, pup and selfie missions open their own map layers directly. The pup card counts those already home, following Emma and still missing.

## Several people in one world

Everybody who opens the page is somebody: Emma (the large first choice), an avatar of their own, or one of nine friends. The choice is kept in the browser (`emma-who`, `emma-look`). Emma and each friend can be only one person at a time; any number of people can have their own avatar, up to 50 players in all and 12 on one internet connection. The server is a small Rust program in [`multiplayer/`](../multiplayer/README.md). It keeps nothing but who is here and where, in memory.

**Without the server** the game is the usual one for a single player. It waits at most 2.5 s for the first answer, while the world loads. When the connection breaks during play the others disappear, play goes on, and it tries again after 2 s, then less and less often up to once a minute. No message mentions any of this; only the list of players says that the others can’t be reached.

| Part | How it works |
| --- | --- |
| Avatars | `AVATAR.PARTS` lists every choice. An avatar is a row of numbers, one per part, in that order. **New options go at the end of their list, new parts at the end of `PARTS`**, or everybody’s avatar changes. The name is picked from a list: nobody can write to other players |
| Figures | `sewFigure` puts a friend’s or an avatar’s clothes on Emma’s bones, so all of his movements fit everybody. The poses take the person they move as an argument: `ME` or one of the others |
| Places | One WebSocket carries everything. My place is sent at most 8 times a second and only when it changed, and every 10 s as a sign of life. The others are drawn 260 ms late, between two known places |
| Maps | The others are dots on the small map and on all large maps, with their names. The switch *Players on the map* is on at first. Off, I see nobody on my maps and nobody sees me on theirs. People nearby still see me in the world |
| Players | The button with the people opens the list: who is here, near which place and how far away, *Go there*, *Change*, and the two switches |
| Crowds | The nearest 14 (6 on phones) move in every picture, the others in every second or third. Names that would cover another one stay away, the nearest first. Only one new figure is sewn in each picture |

To try it on one machine, start the server (`cd multiplayer && cargo run`) and open the local site with `/?play=http://127.0.0.1:8795` in two browsers. `?play=` only works on `localhost` and `127.0.0.1`.

### Games for several players

The button with the people has a second page, *Games*. Whoever starts one invites everybody who is online; all who join within 30 s are brought to the start. Races and the dance also work alone, hide and seek needs two.

| Game | How it works |
| --- | --- |
| Races | Karts through Valletta (about 90 s), jet skis in Spinola Bay (40 s), paper planes from Mercury Tower (55 s). A course is one `course({…})` in `game/races.js`: a start and gates `[x, z]`, for planes `[x, z, y]`. Everybody drives their own vehicle in the colour of their shirt; vehicles pass through each other. *Back to gate* (Z) puts you on the last gate |
| Hide and seek | Around the Piazza or St George’s Square, inside a ring of light. The seeker sees nothing for 30 s. While people hide, their names and dots are gone for everybody (`rounds.secret`); the seeker is only told how warm it is. The server decides who is found |
| Dance | The dance of the island with one song for everybody: same start, same arrows (the number of the round is the seed). The floor gets brighter the better the whole group is. `MOOD.night` makes it evening |

The server knows games and courses only by their numbers, in the order in which they are added. **New courses go at the end**, or players with an older page end up in another game. A new kind of game calls `rounds.add({ game, name, place, stop, grid, begin, step, end, results, title })`; the comment above `add` in `game/rounds.js` lists every field.

During a round `race.on` is set: below 0 `race.t` holds the player still. Flying is off (`rounds.grounded`). Travelling away, Escape or a lost connection means leaving. If the server doesn’t know games yet (no `games` in its answer), the button for reactions and the games are not offered.

## Tutorial and top places

`game/tour.js` shows a small card with three steps: walk and look, run, jump and fly, then six places to visit. A lesson ticks off what the player really does and moves on by itself; *Next* (key N) and *Skip* work at any time. The card never stops the game and isn't a dialog, so `open()` stays false.

- **When:** once, after the question who you are, for people who start in Malta (`localStorage['emma-tour']`). Somebody who has played before gets only the places. Later *Tutorial* and *Top places* are under Pause.
- **Out of the way:** it hides during invitations and games with others, conversations, dances and challenges (`aside`), and comes back afterwards.
- **Places:** Triton Fountain, St John’s, Mercury Tower, Beggars Inn, Santa Rita Steps and Bay Street. They come from the best scores in [TRITON-REVIEW.md](TRITON-REVIEW.md), [MALTA-SCORES.md](MALTA-SCORES.md) and [STREET-SCORES.md](STREET-SCORES.md), plus Beggars Inn by request. To add one, give `SPOTS` the `id` of a stop, a name, a point and the radius in which the place counts as seen, and look at its arrival on a computer and a phone first. Two texts say “six” and the grid on a sideways phone has three columns.
- **Travel** goes through `journeys.go(id)`, the same trip as from the map. Seen places stay in `localStorage['emma-spots']`, also when somebody walks there.
- **Counted** in `did`: `tutorial-start`, `tutorial-done`, `tutorial-skip`, and `spot-<id>` once per page load for each place reached. Opening *Top places* from Pause isn't counted as a tutorial.

## Counting visits

`public/visits.js` counts visits without knowing who comes; the game (`index.html`) and the website (`app.html`) both load it. It sends the whole visit so far to `/visit` on the server of the game: when the page opens, when it can be used, every 30 s while it is visible, and when it is hidden or closed. An error is ignored.

- **What is sent:** a random number that is new for every page load, today's date, the dates of the first and the previous visit in this browser and how many there were, the site somebody came from (only its name), `utm_source` and `utm_campaign`, language, screen size, touch or not, visible time until the game was ready, the step that its opening had reached (`stage`: page, files, coast, people, town or ready), seconds visible, pictures a second, who they play as (`own` for any avatar), the most other players online, seconds at each stop (`journeys.stop`) and how often they did what (`VISITS.did("photo")`).
- **What is not:** names, positions, avatars, cookies, or a number that lasts longer than one page load. `localStorage` holds `visits-game` and `visits-website` with two dates and a count each.
- **Off** when the browser sends Global Privacy Control or Do Not Track, or with the switch in Pause and at the bottom of the website. Switching it off also deletes the dates. Automated browsers are not counted.
- To test on your own machine, name a receiver: `/?visits=http://127.0.0.1:8796`. Without it a local copy sends nothing.

## Things that move on their own

- **Toys** (`emma/toys.js`): crates, balls, barrels and everything else Emma can push, kick, carry or throw. `TOYS.add({ kind, x, z })` places one. Each sleeps until something touches it. Only toys within 35 m exist (groups for challenges within 60 m), at most 160 of them, drawn as one mesh. They run in steps of 1/60 s. In `KINDS` every kind has its shape, weight, bounce, grip, how much of it floats, and whether it can be carried, stood on or broken.
- **The football** (`engine/movers.js`) rolls without slipping in short steps. It bounces, leaves a wall at the angle at which it came with 60% of its speed towards the wall, rolls down slopes and is slowed by the grass. `dribble` is the touch of Emma's foot.
- **Rides** (`emma/rides.js`): each wheel stands on the floor under it, up to 16 cm up into the body and 5 cm down (`wheelTravel`), while the body leans, dives under the brakes and bounces on its spring. The front wheel turns as far as the bend needs.
- **Cars and buses in Malta** (`malta/vehicle-rig.js`): the body and the four wheels are separate parts. `vehicleRig.place` puts both axles on the road, every tyre finds its own height, the front wheels steer, and the body leans on damped springs. All wheels of one kind, all shadows under cars and all lamps are one draw call each.
- **Gulls** (`GULLS` in `engine/movers.js`) are described [above](#how-the-picture-is-drawn). A gull beats its wings a few times and then glides. The home island has gulls and pigeons of its own.

## The game

### Arrow dance

Use arrow keys, WASD or the four pads as each arrow reaches the line. Tokyo and the shared Paceville dance use the same grading. Within 80 ms of the beat earns **Perfect** and 100 points. A correct tap up to 190 ms away earns **OK** and 70 points. A wrong direction in the window or an expired note counts as **Missed** and breaks the combo. Taps outside a window do nothing.

The solo result shows the three counts and best combo. Medals use the percentage of possible points earned. The shared scoreboard still receives marks on the original note-count scale, rounded from points divided by 100. Echo keeps its own rules.

### Guests

The six guest characters host existing lights. Keep the goal IDs stable so saves retain completed lights, medals and records.

| Friend | Where to meet them | Light |
| --- | --- | --- |
| Dion | Village football pitch | Shootout (`football`) |
| Eric | City towers | Rooftop flight (`tower`, available at eight lights) |
| Camilo | Sky steps | Disc jumps (`steps`) |
| Dani | Village square | First light (`first`), lost capybara pups (`pups`) and yuzu (`fruit`) |
| Olivia | City plaza | Coin shower (`plaza`) |
| Yesir (Susu) | Tokyo shopping street | Four postcards (`photos`) |

“Meet the eight” is an optional social objective. The people below, Emma’s dad Alessandro first, offer directions and respond differently after their suggested light is home. Meeting them updates `SAVE.met`. The 24 lights and festa thresholds remain unchanged. Daniela and Dani have separate identities.

| Friend | Where to meet them | Suggested activity |
| --- | --- | --- |
| Alessandro | Village square, beside Dani | Rosa’s coffee for the bus stop |
| Glenn | City café | Yuzu for Dani |
| Keith | Tokyo crossing | Selfies for Susu |
| Daniela | Tokyo crossing | Kenji’s dance stage |
| Diana | Lookout | Climb to Pina’s light |
| Epaminondas | Pond | Befriend the capybara, then find the chest |
| Samuel (Totoro) | Village near the chapel | Bring Dani’s pups home |
| Ryo | Tokyo shops | Karaoke with Hana |

- `GOALS` lists the 24 lights: when each is earned and where its arrow points. `LIGHTS` (`game/story.js`) gives each one the friend who asks for it, the words, and `truth`, a sentence from Emma. **Only use sentences that are already on the website or in the film**: they are about a real person.
- Everything the player does is asked for first by a friend (`askFor`), then guided (`plan`, `aim`, `trip`) along the paths. The guide keeps one light in mind and lets go of it after a loss.
- One message at a time: `later()` queues a card, and cards wait until a challenge or a talk is over.
- `PAR` and `TOP`, at the top of `game/quests.js`, hold every medal time and count and the speeds they are worked out from. Change the numbers there when Emma's speed changes.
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
- All sound is made in the browser with Web Audio, so there are no sound files. The list of effects and their arguments is at the top of `emma/sound.js`.
- Flying challenges take off by themselves. The pins of Big strike are real toys, in the group `tumble`.

## Roofs in the city and Tokyo

- `tower()` and `jp()` make their roofs, awnings and balconies solid by themselves (`townRoof`, `townStack`). `ROOFY(floors)` and `JROOF(floors)` give the height of a roof.
- `TOWN.lids` are floors that only exist while Emma is above them, such as the café roof or the street bridge. Without them, yuzu and arrows meant for the street would land on the roof.
- A `WINDS` entry with a `y` is a fan on that level: it tosses Emma up, and is not felt in the room below.

## Travelling outside the home island

Open Map and select Malta or Pompei & Vesuvio. Select a stop and press Travel. On Malta you can also tap land, zoom in on the selection and pick a street. Use Locate while in Malta to see your position. Return via Emma’s island to resume home missions. Malta has 67 stops. Tap the circular minimap to zoom to your location. Tap a street to place a pin, or choose a named stop and press Set waypoint. The pink line shows the bearing and straight-line distance. It can cross buildings and water. A waypoint clears within four metres of the destination, on travel or via Clear waypoint. The [50 highlights](MALTA.md) have their own area filters and camera targets. Around Paceville adds five local stops, including `/#steps` and `/#piazza`. Other stops contains twelve more locations. Direct links include `/#beggars`, `/#paceville`, `/#swieqi`, `/#mosta`, `/#malta` (Valletta), `/#ursula` and `/#gozo`. Italy has five stops including `/#pompei` and `/#vesuvio`.

Malta uses metre coordinates relative to 14.15° E, 36.1° N with a 10 km eastward game offset. The base map has 36 closed coastline rings, 100,339 footprint polygons and 42,520 road sections. The survey from the air cuts the blocks among them into houses. The game approximates slopes and quays and generates the fronts. The street map uses a simplified coastline. Small offshore rocks can disappear at this resolution.

On the first visit to Malta, the game loads colour and normal maps for [Sandstone Blocks 04](https://polyhaven.com/a/sandstone_blocks_04) and [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02) from the local materials folder. Both are [CC0](https://polyhaven.com/license). The sandstone scan is a visual stand-in for [Maltese limestone](https://iugs-geoheritage.org/publications-dl/IUGS-FIRST-55-STONES-WEB-BOOK.pdf#page=27). The shader adds mortar joints and weathering. Upper floors receive a window allowance before the renderer adds balconies, planters and air conditioning. Nearby roofs can include access rooms, water tanks, aerials, clotheslines and solar panels. Stair houses and water tanks on roofs are solid (`solidOnRoof` in `malta/streets/facades.js`), smaller fittings are only drawn. A local raster of roof and ground heights approximates street shadows and reflections. Nearby street directions guide the placement of enclosed timber balconies, shutters and stone frames.

The St Ursula Street stop uses the [view up St Ursula Street](https://commons.wikimedia.org/wiki/File:Malta_-_Valletta_-_St._Ursula_Street_-_At_Archbishop%27s_Street.jpg) and [view along Archbishop Street](https://commons.wikimedia.org/wiki/File:Malta_-_Valletta_-_Archbishop%27s_Street_-_At_St._Ursula_Street.jpg). The [St Michael sculpture](https://www.komoot.com/highlight/5181471), corner mouldings, blue street plate, lamp, kerbs and nine parking spaces are modelled by hand. The lane follows an estimated uphill grade with a shallow crown.

The [visual review](MALTA-REVIEW.md) records photo references for the 50 named stops and the separate street samples. Each street sample uses the same camera position and direction across revisions. Run `python3 tools/sample-malta-streets.py 84639` to reproduce the first six. The other seeds are 29560, 63174, 618405 and 985191. Each row gives the region, camera X and Z and target X and Z. The camera sits 1.65 m over the ground and looks towards a point 2.05 m above the road six metres ahead. The sample favours built-up areas and excludes short road segments. The [Playwright capture helper](../tools/review-malta.mjs) takes an existing Playwright browser, the Vite development URL, a list of six camera rows or up to 16 guide IDs, and an output path. It opens a fresh context with both volume controls at zero and audio contexts disabled. Street sheets use a first-person perspective. Landmark sheets use the regular arrival camera.

At the Hypogeum, Triton Fountain, Fort Rinella, Gardjola Gardens, Spinola Bay, the Catacombs and the Red Tower the arrival camera sits slightly to one side to leave the main feature visible. The camera checks the line of sight and returns to the usual following position on movement or turning. The fountain view also rises and widens on arrival. See the [Triton comparison](TRITON-REVIEW.md) for camera positions and source photographs. For the cliff and museum reference photos see [central and southern Malta](MALTA-CENTRAL.md).

The street layer uses mapped wall and tree lines, crossings, bus stops, post boxes and traffic control points. It splits long lines into short lengths that follow the ground. Some surveyed points move to the nearest kerb. The small signs are illustrative. Generated shrubs, low edges at garden parcels, painted parking spaces, drains and cables fill in missing detail. These visual details do not define navigable routes. Main street façades receive their doors, balconies and window surrounds before side walls. Smaller homes across northern coastal settlements, village terraces and urban blocks use different fallback heights.

How all of this is drawn around Emma, and what is solid, is in [How the map is built](MALTA.md#how-the-map-is-built).

The street overlay distinguishes paved footways, setts, unpaved tracks and roads without pavements. For residential ways without a width label, the builder samples the gaps to nearby footprints at five points along each section. On farmland it infers narrower lanes where the surface and width are unknown. Red and grey paving, lane markings, drains, fences, guardrails, tree placement and facade finishes are approximations. Field rows follow each parcel’s long axis. Irrigated gardens and scrub use separate ground colours. `maltaPaved()` and `maltaBrick()` in `malta/atlas.js` choose the paving: rose brick for modern villages, stone slabs inside Valletta, Mdina and the Cittadella, trodden earth for a path with no house nearby. Blocks and squares are painted 1.5 to 3.5 m wider than mapped, away from the shore, so that no strip of grass is left between two pavings.

Houses have the height, the roof colour and the solar panels that the official survey of 2018 shows ([Rebuilding the Malta data](#rebuilding-the-malta-data)). Of the 210,091 roofs in `roofs.bin.gz`, 147,838 belong to houses that the older map had only as part of a block. Newer buildings that OpenStreetMap knows keep their mapped height. Hand-made landmarks keep the size they were built with.

Trees stand where the survey shows them: 205,543 crowns with their height, outside of roofs and roads. The renderer leaves out those too close to a wall, a carriageway or the camera of a guide stop. The species is a guess from the place and the height. 10,155 gardens and 4,858 pools come from the photo and from OpenStreetMap.

Elsewhere in Malta the game places cars on selected roads from 4.8 to 8 metres wide and smaller motor scooters on roads down to 4 metres. It checks nearby junctions, building edges, steep gradients and existing spaces. Hatchbacks, saloons, estates, crossovers, vans and coupés share a procedural mesh builder. They have collision bounds, fictional plates, simplified distant models and shadows painted into the local pavement map. Locations and colours are generated scenery. These scenery cars stay parked. Long eligible stretches reserve space for a moving car to pull in, let its driver run an errand and wait for a gap to leave.

Moving traffic follows `malta/traffic.js`. After each map refresh it turns the mapped roads into lanes: on the left, one way where the map says so, and only where a car fits between walls, steps and people. Roads with less than 3.75 m free for two directions get none. Blind ends are removed. Cars follow each other, slow down in bends, give way to main roads and roundabouts, don't enter a junction they can't leave, and stop for the player. The stop line at a junction lies before any curve of another car. Roundabouts that the map leaves two-way are driven clockwise only (`roundabouts`). Where two carriageways would put cars that meet on one line, each lane moves to its left, or the narrower road gets no traffic (`untangle`). Cars appear and disappear out of sight, at most 24 on desktop and 9 on phones. Buses follow their mapped lines and stop for waiting residents where the pole matches the direction of travel.

Every tyre stands on the road or paving under it, and parked cars are fitted to the ground under all four. Whatever lies flat on a road must stay within 2 cm of it: use `layFlat` in `malta/streets/furniture.js` for paint on slopes. Staircases stop at the kerb of a street that they cross. At night the headlamps lay a patch of light on the road (`beamBatch` in `malta/vehicle-rig.js`).

At close range the cars use rounded body sections, separate wheel arches, split spokes and inset headlamps. On smooth paint and glass ([numbers](#the-numbers-on-a-corner) 9 and 10) the three lamp bytes store the direction of the surface, so the lamp pass skips them. The windscreen uses its colour bytes for local coordinates and a front-facing mask. Seats, the dashboard, steering wheel and mirror are shaded silhouettes. They give the impression of depth through glass from outside the car.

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

Every new map looks for walking routes (`refresh` in `malta/people.js`), up to 54. A route is a straight stretch that a person can walk on without meeting a wall, a parked car, a step of more than 38 cm, a carriageway with traffic or somebody who stands there; the heights along it are kept, so people climb stairs and terraces. In streets with cars they use the pavement, and the opposite one if the first is blocked. Lanes for people on foot get walkers on both sides. Routes and people that the next map has as well stay as they are.

Every fourth walker has company, and groups of two or three stand talking near the guide stops and in busy lanes. People also sit on benches, on chairs and on sun beds. After dark most of them are at home, except around Paceville and Spinola Bay, but nobody leaves while Emma stands beside them.

Residents have a walking pace and interests. Repeated conversations rotate their replies. Nearby groups take turns speaking, and a direct greeting takes priority over overheard speech. Customers approach food stalls during the day, order, wait for the vendor and eat. Other routes pass through the Beggars door and into the Bay Street arcade. These use the accessible spaces already modelled.

`malta/life.js` reads crossings and stops from the same map window that draws the poles. Pedestrians check traffic and cars yield. A waiting passenger signals an approaching bus. It stops, exchanges passengers and resumes once the doors are clear. The passenger travels with that vehicle until another eligible stop or until the vehicle leaves the simulation. Drivers can park, walk away and return. These are local activities in the streamed area. Only suitable lanes and clear paths get trips. There is no persistent timetable.

The groups that dance belong to the night in Paceville. Less motion removes their bouncing and arm movements. It also stops the short trips and the traffic. Only when Emma calls a bus or rides in one do the vehicles drive, and then nobody waits for passengers. Who is drawn, and how, is under [People](#people).

Two things in a drawing are for them:

- `W3D.seats(x, z, y, ry, places, sun)` says where somebody can sit: `y` is the top of the seat, and each place is `[x, z, the way they look]` in the frame of the drawing. The benches along the streets have their seats already (`bench` in `malteseStreetSolids`). Whoever sits is only shown while the close-up layer with the bench is there. `sun` marks a sun bed, which is empty after dark.
- `berth` in the options of `W3D.put` says how many metres passers-by keep away from the middle of something that isn't solid, like a clump of thyme. Without it they keep 0.7 m away.

Don't ask for `groundH` in Malta while the scripts are still loading. The map isn't there yet, and the wrong height stays in the table until the end of the loading, so whatever is placed in between sinks.

### Pompeii and Vesuvius

See the [ruins and reference photographs](POMPEI.md) for the Forum, Via dell’Abbondanza and amphitheatre. The Italy region compresses the [Pompeii excavations](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf) and [Vesuvius crater](https://www.parconazionaledelvesuvio.it/en/visit-the-park/the-paths/the-great-cono-of-vesuvius/) into a 4 km square with five stops.

### Buses and ferries

**Lines.** `transit.json.gz` holds 285 routes of 136 bus numbers and 2,043 stops from OpenStreetMap. It is loaded after the start. A bus follows the streets of its line (`follow` in `malta/traffic.js`), keeps to the lanes and rights of way of the traffic, pulls in to the kerb and stops where its line stops. Around Emma drive a few buses of the lines that really pass there; lines with an N only run at night. The one number that OpenStreetMap lacks a usable route for, 24, and a few variants with gaps are left out.

**People in the way.** Somebody who stands in front of a vehicle that has waited for four seconds steps aside (`stepAside` in `engine/crowd.js`).

**Riding.** At a stop "Take a bus" lists what leaves from there, and the chosen bus comes at once. Emma walks in through the open door or presses "Board". On board he walks, sits (Jump), rings for the next stop or uses "Skip ahead". `aboard` is the `DRIVE` of the passenger: all places are in the axes of the vehicle, so the same code serves a bus and a ship of 85 metres.

**Ferries.** `LINES` in `malta/transit/ferries.js` lists eight: Sliema – Valletta, Valletta – Three Cities, Ċirkewwa – Mġarr (Gozo Channel), the Gozo Fast Ferry, three boats to Comino and the dgħajsa between Valletta and Senglea. A ship is where the clock says (`where`). Whoever calls a ferry, boards early or skips ahead moves the timetable of that line (`shift`). Aboard, the game sends the line and how far its round is (`sail`), and the games of players nearby take that timetable over (`follow`), so that friends can board the same ship. “Go there” in the list of players leads onto the ship of a friend (`join`). Crossings are shorter than in life except for the long ones. A new berth needs `at` and `way` on open water and `land` on the quay; keep every `way` a hull's width away from the shore (`malta.distance` is negative at sea).

**Ships.** `malta/transit/ships.js` builds each kind once: floors, walls, seats and the gangway are plain lists that the drawing and the walking share. Their material is `worldMaterial()` with `AFLOAT`, which keeps them in sight beyond the detailed city.

**Several players.** Passengers of a bus are not shown to the others, because everybody has buses of their own. On a ferry they stand on its deck, and are hidden when the ship is somewhere else in the two games: with a server that doesn’t know `sail`, or when both are aboard the same line and one of them skips ahead. The list of players says "On the bus" or "On a ferry".

### Rebuilding the Malta data

The game ships with the generated files. They are made in three steps.

**1. The base map.** Put these files together in a separate directory.

- Save [Geofabrik's Malta OpenStreetMap extract](https://download.geofabrik.de/europe/malta.html) as `malta.pbf`.
- Get the Malta entries from the [Microsoft Global ML Building Footprints catalogue](https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv). Keep the compressed files as `part-122012100.csv.gz` and `part-122012102.csv.gz`. The builder prefers mapped buildings over overlapping satellite detections.
- Download the Mapzen Skadi tiles [N35E014.hgt.gz](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N35/N35E014.hgt.gz) and [N36E014.hgt.gz](https://s3.amazonaws.com/elevation-tiles-prod/skadi/N36/N36E014.hgt.gz).

```sh
python3 -m venv /tmp/malta-tools
/tmp/malta-tools/bin/pip install osmium 'shapely>=2' numpy scipy rasterio pillow
/tmp/malta-tools/bin/python tools/build-malta.py /path/to/inputs
/tmp/malta-tools/bin/python tools/build-malta-streets.py /path/to/inputs
```

**2. The survey from the air.** [`tools/malta-survey`](../tools/malta-survey/README.md) compares every building with the official aerial photo and laser heights of 2018. It cuts blocks into their houses, gives them heights, roof colours and solar panels, moves or removes wrong satellite outlines, and adds missing houses, pools, gardens and trees. Its README has the commands, the times and the file formats. It starts from the map of commit `db20098`, so the numbers of the footprints that hand-made places use stay the same.

**3. The streets.** The mapped centre lines and the outlines of the houses are a metre or two apart in places, so a street could run through a front. The survey calls `tools/fit-malta-streets.py` at its end. The tool moves the centre lines between the houses (at most about 4.5 m, shared junction points together), sets the width that fits, and rewrites `islands.bin.gz`, `streets.bin.gz` and `districts.json.gz`. Run it by itself only after the [street names](STREETS.md#rebuilding-the-layer) were made again. Streets around places built by hand keep their position: they are listed in `HAND_MADE` in `tools/malta-survey/hand_made.py`. Add a circle there when a new place depends on the mapped street, and an edge in `RAMPARTS` for a wall that a street has to pass. `--check` reads and writes the files without a change and compares every byte. A road carries its fitted width in `val` and the width of the map in `wide`.

Google's satellite pictures are not a source: its [terms](https://cloud.google.com/maps-platform/terms/maps-service-terms) forbid tracing or digitising them. No photo and no survey tile is shipped with the game, only the values taken from them.

Keep the [data credits and licence links](../public/world/malta/credits.txt) with the files. Raise the version of each changed file in `MALTA_FILES` at the top of `index.html`. Check each arrival, including the pub doorway and Mosta square, as changed outlines can take up the space.

**Bus lines.** `tools/build-malta-transit.py` writes `transit.json.gz` from two Overpass answers and a list of the numbers that run now; its first lines hold the queries.

**Berths.** The survey of 2018 caught ferries at the quay and turned them into houses. Run `tools/clear-malta-berths.py` after the survey and before `split-malta.py`: it takes them out and gives the berths back to the sea.

**Last: the first part.** After every change of `islands`, `streets`, `roofs`, `canopy` or `land`, run `python tools/split-malta.py` (needs Pillow). It cuts `start.bin.gz` and `compact/land.webp` out of them. Then raise the numbers behind `?v=` in `MALTA_FILES`. The game compares nothing here: with an old first part, houses near Paceville would change after some seconds.

## Adding a place

1. Give it land in `LAND`, a level floor in `FLATS` and a path in `PATHS`.
2. Add an entry to `PLACES`: position, card text and sky colours. The map button appears by itself.
3. Add a function to `BUILDERS` that places things with `W3D.kit`, `put`, `tower`, `hall` (rooms to walk into) and `stand` or `loopOf` (people).
4. Create signs with `sign()` directly in that function, never inside a `put` callback. The sign sheet is uploaded once, so a sign painted later stays black.

`/#city` and the other place ids open the world at that place.

The home island includes hills, city and Tokyo. Malta and Pompei use the separate region selector.

The scripts need no version number: the published page loads one file whose name changes with its content. After changing a style sheet or a data file, raise its `?v=` number where it is loaded. After using a model that was not on the island before, run `python3 tools/pack-world.py` and raise the number of `world.pack` too: a model that is not in the pack is not drawn.

All scripts share one global scope: two files must not declare the same top-level name, or the page does not load.

## Testing without sound

The page makes sound as soon as something is tapped. Every test browser starts silent, with all three of these set before the page loads:

```js
localStorage.setItem('emma-options', JSON.stringify({ music: 0, fx: 0 }))   // both volumes
localStorage.setItem('emma-world', JSON.stringify({ mute: true }))          // the sound button
window.AudioContext = window.webkitAudioContext = undefined                 // no audio at all
```

In Playwright this belongs into `page.addInitScript`, and Chrome also gets the argument `--mute-audio`. `tools/review-malta.mjs` does the same. For a repeatable gameplay check, import `reviewLife` from `tools/review-life.mjs` and call `await reviewLife(browser, devServerURL)` with the muted Playwright browser and Vite development server. It exercises grading, phone layouts and local street activity.

Useful in the console of the development page:

- On a first visit the game asks who you are and waits. Set `localStorage['emma-who'] = 'emma'` before the page loads to skip that, and `['emma-online'] = '0'` to stay alone.
- `ready` is true when the first picture stands. `settle(x, z)` builds everything around a point, `put0({ id, name, at: [x, z, facing] })` moves Emma there.
- `setLevel(n)` sets the quality step (0 is the best); `gl.info.render` has the calls and triangles of the last pass.
- `floorAt(x, z, y)` tells what carries Emma at a point. `farCity.squares`, `farCity.stats`, `maltaCanopy.standing` and `maltaTraffic.lanes` are only there for checks like these.
- `/#fly` unlocks flying, `/?seed=1234#tokyo` changes the generated details, `/#malta/40600/19580` starts at a place by its coordinates.
