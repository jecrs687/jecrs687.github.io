# Performance

What keeps the site fast, and what to keep in mind when you change it. The game on the home page comes first, the website behind `/app.html` after it.

## The game

### One frame

60 pictures a second leave 16.7 ms for each. The work is spread like this:

- **Quality.** The picture gets simpler by itself when frames take too long, and the player has two sliders ([Quality steps](WORLD.md#quality-steps)). Read `PICTURE` in new code and skip work that the current step does not show.
- **Building the world.** Chunks, the map of Malta and the far city are built a few milliseconds per frame, the nearest or most urgent part first. Journeys build everything at once behind the curtain.
- **No new objects per frame.** Buffers, lists and vectors are kept and reused. Garbage collection shows as a jump of the picture.
- **Drawing.** Everything of one layer and place is one mesh. People, wheels, coins, lamps, trees and toys are drawn as many copies with one call.

`gl.info.render` has the calls and triangles of the last pass. For the whole frame set `gl.info.autoReset = false` and reset it yourself. For the graphics card, time a frame with a `readPixels` at its end, because otherwise the page does not wait for it. Compare two versions on the same machine, in turn, more than once.

### The map of Malta

[How the map is built](MALTA.md#how-the-map-is-built) explains the window, the slices and `show()`.

- Houses, streets and street objects are sorted into cells of 20 m and joined into a few meshes, each with an origin of its own so that positions keep their full precision. The camera and the shadows skip the cells they cannot see, and what is left is one draw call per mesh ([Long meshes in cells](WORLD.md#how-the-picture-is-drawn)).
- The next window lies up to 24 m ahead on a straight walk, so a new one is needed every 60 m rather than every 36 m. Large houses that did not change are copied from the last window instead of being built again.
- The picture of streets and gardens is a canvas of 1024 × 1024 pixels for 400 m, on phones 640 × 640. Roof heights and tint use another one of 1024 × 1024, on phones 512 × 512. At long distances the window is 600 m and both have half as many pixels again in each direction. The fourth channel of the first one holds the soft shadow under parked cars.
- Only tiles of 1024 m around Emma are unfolded from the map data. That happens a few milliseconds per frame while Emma comes nearer (`openAhead` in `malta/atlas.js`), and they stay open until they are 600 m out of reach, because every search with another radius would otherwise unfold them again. Leaving Malta drops them and disposes of the meshes.
- Heights east of the home island come from one table of 512 × 512 samples, two metres apart (`gridH` in `engine/terrain.js`). Nothing else needs a height cache.
- Shop names share one sheet of 1024 × 1024 pixels, half as high on phones. There are two sheets: one for the map in view and one for the next.
- Trees share two meshes and one set of arrays, at most 220 trees (110 on phones). The shadow pass draws only the near ones.
- The minimap keeps a square of 280 m on a canvas of 560 × 560 pixels, draws it again after 40 m and moves the arrow at most 15 times a second.
- The far city is built once per square and sorted into cells of 128 m. It hands its corners to the graphics card and frees the copy in the page; both are made again after a lost graphics context. After a journey the squares in sight are complete before the picture appears.
- Small things such as netting, guard rails and pipes belong into the near layer only.
- Triton Fountain exists within 174 m. Its streams stop at 108 m, the spray at 79 m (44 m on phones).

### Textures and lights

- No material may read more than 16 pictures; ground and houses read 15.
- Street lamps are painted into the light map of the streets. They cost nothing per lamp ([Night light](WORLD.md#night-light)).
- Weather costs next to nothing: one more value in the shaders that exist anyway, and one draw call while it rains (5,200 drops, 1,500 on phones).
- `loadPicture(url)` in `engine/textures.js` decodes large pictures outside the frame and closes the bitmap after the upload.
- `homeGround()` in `engine/ground-map.js` paints the ground of the home island when something first asks for it, so a start in Malta skips it.
- One mirror pass serves streets, coast and fountain, a third of the picture in each direction. The sea copies the picture for refraction only near a shore.

### What is loaded

Sizes as sent, in KB of 1000 bytes:

| Files | Desktop | Phones |
| --- | ---: | ---: |
| `world.pack`: Emma and the models | 615 | 615 |
| Map of Malta: `islands` 5,538, `streets` 1,700, `canopy` 888, `ground` 647, `land` 450, `roofs` 391, `districts` 40 | 9,655 | 9,655 |
| `public/world/landscape/`: ground, buildings, sky | 983 | 242 |
| `malta/materials/`: paving and limestone | 1,167 | 125 |

- When a page starts in Malta, the script at the top of `index.html` asks for the seven map files at once, beside the game's scripts. `MALTA_FILES` in that script holds their names and versions, and `maltaFile(name)` is the only place that downloads them. A link to the home island or Italy leaves them out until the player travels.
- The map files unfold to about 23 MB, which stay in memory for the next visit. The game starts without the smaller ones if they fail.
- St John's Square loads `malta/stjohns/` when the player comes within 170 m. Phones take smaller pictures.
- The overview of Malta uses the small `coasts.json` and `routes.json` (167 KB).
- The published game is one module without the parts that nothing uses. Three.js stays a script of its own.

## The website

- Every page is loaded when it is opened (`React.lazy` in `src/App.tsx`).
- `manualChunks` in `vite.config.ts` keeps libraries apart: `react-vendor`, `three-vendor`, `3d-vendor` (React Three Fiber), and `animation-vendor` (Framer Motion and React Spring). Recharts has no chunk of its own: only the skills page uses it, and it loads with that page. After a change check that `dist/app.html` does not preload `3d-vendor`.
- The build is minified with Terser and drops `console` calls. It warns about files above 1000 KB.
- The flowers on the first page are 72 petals in one draw call. They stand still off screen and with less motion, and use at most 1.5 pixels per CSS pixel (1 on small screens).
- GitHub and Dev.to are asked once per visit, with a limit of ten seconds. If they do not answer, the saved copies in `src/constants` are shown.
- Lists are filtered in `useMemo`; decoration that never changes is wrapped in `memo`.
