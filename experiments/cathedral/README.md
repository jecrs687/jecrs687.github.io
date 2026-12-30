# St John's Square, Valletta: realism test

A separate page that tests how real one place of the game can look in a browser. It does not touch the game. `pnpm build` publishes it at `/experiments/cathedral/`; nothing on the site links to it and search engines are asked to skip it.

```bash
pnpm dev      # then open /experiments/cathedral/index.html on the address it prints
```

Add `?phone` to the address to see the lighter phone version on a computer.

## Techniques

| Technique | Where |
| --- | --- |
| Sky light and bounced light, path traced in Blender and stored in a light map or in the corners of small parts | `tools/cathedral/bake.py`, `surfaces.ts` |
| Sun shadows for the whole square stored at 4096 px; only Emma's shadow is live | `bake.py`, `main.ts` |
| Scanned stone, paving, wood and metal, with relief and roughness | `load.ts`, `surfaces.ts` |
| Modelled mouldings, balusters, louvres and rounded edges | `tools/cathedral/model.py` |
| Weathering placed by where rain and dirt collect: crust on cornices, runs under ledges, dirt in joints and at the foot of walls | `surfaces.ts` |
| Rooms behind the windows, worked out per pixel without extra geometry | `room()` in `surfaces.ts` |
| Light passing through leaves and parasols | `surfaces.ts` |
| Reflections taken from the square itself | `main.ts` |
| Soft shading in small gaps, sunlit air, glow, automatic exposure, film colour, slight grain and lens fringing | `post.ts` |
| Stone, sky and shade colours fitted to a photo of the real facade | `grade`, `tone`, `white` in `post.ts` |

## Measured

On an M4 Pro at 2535 x 1656: 120 fps (the display's limit), about 5 ms per frame, 65 draw calls, 414,000 triangles. Download: 11.1 MB on a computer, 6.4 MB on a phone. The phone version was only tried in an emulated phone screen, not on a real phone.

## Rebuilding the assets

Needs Blender, `cwebp` and the original scans in `source/`. That folder is 47 MB and is not in the repository; download the items listed under Credits from Poly Haven into it, one folder per item. The last number is the quality: `0.1` for a quick look, `1` for the final result.

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/cathedral/build.py -- bake 1
```

The game uses the church too. This command bakes it alone, in the light and street plan of the game, and the script keeps the files the game loads (`public/world/malta/stjohns/`, drawn by `public/world/st-johns.js`):

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/cathedral/build.py -- game 1 <folder>
tools/cathedral/pack-game.sh <folder>
```

## Accuracy

The church follows a photo of the real facade. The houses, trees and café furniture are typical of Valletta, not copied from the actual square. The bronze bust in the pediment stands in for the real figure of Christ.

## Credits

All CC0 (public domain). From [Poly Haven](https://polyhaven.com): `sandstone_blocks_08`, `beige_wall_002`, `rectangular_paving`, `dark_paneled_wood`, `green_metal_rust`, `outdoor_table_chair_set_01`, `metal_trash_can`, `water_manhole_cover`, `standing_chalkboard_01`, `marble_bust_01` and the sky `kloofendal_48d_partly_cloudy_puresky`. Colour reference: "Facade of St. John's Co-Cathedral, Valletta, Malta" on Wikimedia Commons.
