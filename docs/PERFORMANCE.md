# Performance Optimization Guide

## Overview
This document outlines the performance optimizations implemented in the portfolio application.

## Code Splitting
- **Lazy Loading**: All page components are lazy-loaded using React.lazy()
- **Route-based Splitting**: Each route loads only necessary code
- **Vendor Chunks**: Third-party libraries split into logical chunks:
  - `react-vendor`: React core libraries
  - `three-vendor`: Three.js alone, shared with the square test page
  - `3d-vendor`: React Three Fiber
  - `animation-vendor`: Framer Motion and React Spring
  - `charts-vendor`: Recharts library

## Bundle Optimization
- **Terser Minification**: Production builds use Terser for optimal minification
- **Tree Shaking**: Unused code automatically removed
- **Drop Console**: Console statements removed in production
- **Chunk Size Monitoring**: Warning threshold set at 1000kb

## 3D rendering

A local map refresh within 174 m of Triton Fountain creates four drawables for the bronze group, outer basin, streams and spray. Refreshing outside this radius or leaving Malta disposes of them. The streams stop drawing at 108 m. Spray stops at 44 m on low settings and 79 m otherwise. Supported desktops reuse the existing mirror pass within 44 m of the pool. Phones use a sky approximation. The time uniform stays still with reduced motion. The skyline shader suppresses simplified blocks where the regional mesh already draws the full building footprint, so the boxes no longer obscure oblique façades.

The [Malta guide](MALTA.md) filters the existing pins and destination buttons in the browser. Custom buildings share the regional geometry buffer. Finer details such as netting, guard rails and roof plumbing are reserved for nearby views. Mercury Tower uses a lower-resolution silhouette in the distance. Regional fog uses horizontal distance so that flying high above a roof preserves detail directly below.


- Vite groups the React graphics and chart libraries by package. Check that `dist/app.html` omits both optional bundles from its preload list. The island builds as a single tree-shaken module. Its vendored Three.js remains a separate classic script.
- The five local landscape maps transfer about 983 KB on desktop or 242 KB on compact devices. The compact atlases and panorama need a quarter as many texels. The street and sea share one reflection target, enabled only on the desktop post-processing path.
- On the island, static prop details merge into scenery batches. Emma's outfit shares her skeleton. Each close friend has one moving bounding sphere for camera culling and rejoins the shared crowd at a distance.
- The React hero draws 72 petals as one instanced mesh, caps pixel ratio at 1 on compact displays and 1.5 elsewhere, and switches to on-demand rendering off screen or with reduced motion.
- See [World rendering](WORLD.md#how-the-picture-is-drawn) for adaptive resolution, near and far mesh quantization, visibility, post-processing, texture compression and the direct-render fallback.

### Cost of the December 2026 look

Median time for one frame on an Apple M4 Pro, 1512 × 860 window at double pixel density, Chrome, measured with every frame finished before the next one starts:

| Place | Best, before | Best, now | Third step, before | Third step, now |
| --- | --- | --- | --- | --- |
| Valletta | 6.5 ms | 7.7 ms | 3.3 ms | 4.4 ms |
| Paceville | 8.1 ms | 9.2 ms | 4.7 ms | 5.6 ms |
| Swieqi | 7.8 ms | 8.6 ms | 4.0 ms | 5.2 ms |
| Spinola | 6.1 ms | 8.1 ms | 3.3 ms | 4.0 ms |
| Mdina | 6.4 ms | 7.3 ms | 3.0 ms | 4.0 ms |

60 frames a second need 16.7 ms. The larger costs are the half-float picture and its two-sample edge smoothing (about 1.5 ms each). The best step draws at 1.4 pixels per CSS pixel instead of 1.5, and the last pass sharpens. The sea copies the picture for refraction only within 29 m of the shore in Malta. The shore map stops at 30 m there, so the earlier 42 m test copied it everywhere.

Traffic and the rebuilt Spinola Bay were measured against the version before them at 1440 × 900, one pixel per CSS pixel, on the best level (two runs each, median per frame): Spinola 6.2–7.1 ms before and 7.6–7.7 ms after. Paceville, Balluta and Valletta stayed within .5 ms. Moving the cars takes about .6 ms per step at Spinola and less than .1 ms in the other places measured. Building the lanes takes 2–17 ms per map refresh.

The Quality and Distance sliders ([World](WORLD.md#quality-and-distance)) let the player trade picture for speed. At 100% distance the regional map grows from 400 to 600 m.

St John's Square loads `malta/stjohns/` when the player comes near it. Phones take the smaller files.

## Runtime Optimizations
- **React.memo**: Consider wrapping frequently rendered components
- **useCallback**: Memoize callback functions to prevent unnecessary re-renders
- **useMemo**: Memoize expensive computations
- **Debouncing**: Search and filter operations use debouncing

## Asset Optimization
- **Image Optimization**: Use WebP format for images when possible
- **Lazy Loading Images**: Images load as they enter viewport
- **Font Loading**: Fonts loaded asynchronously to prevent render blocking

## API Optimization
- **Request Caching**: API responses cached to reduce network calls
- **Fallback Data**: Offline fallback data for GitHub and Dev.to
- **Parallel Requests**: Multiple API calls executed in parallel
- **Request Timeouts**: 10-second timeout to prevent hanging

## Regional game data

The default Paceville start loads the Malta atlas on entry. The minimap caches a 280 m square in a 560 × 560 canvas, resamples it after a 40 m move on either axis and updates the player overlay at most 15 times per second. Opening the Malta overview uses simplified coastline and main road files. Travel to Malta or zoom to street detail to fetch the 4.82 MB compressed atlas. The browser retains about 20.26 MB of decoded binary data for repeat visits. Only nearby 1,024 m tiles expand into feature arrays. Leaving Malta clears these arrays and disposes of the large building mesh. A moving 400 m canvas combines the local land use, paving and road masks. See [World](WORLD.md#rebuilding-the-malta-data) for the build recipe.

The first visit to Malta also loads four local WebP surface maps, roughly 1.1 MB in full resolution or 124 KB on the compact setting. Roof heights and tint share a canvas of 1024 × 1024 pixels, or 512 × 512 on low settings. Its coverage of 400 m (600 m at long distances) moves with the paving mask. Both refresh after a 60 m move on either axis. The pavement alpha channel holds vehicle contact shadows. Nearby parked cars use detailed wheels and lamps, with simplified geometry in distant chunks.

Four optional layers load in parallel with the base map. `streets.bin.gz` adds about 1.27 MB for land use, road tags and street details. `heights.bin.gz` holds metre estimates keyed by existing footprint offsets. `canopy.bin.gz` adds about 653 KB of tree candidates. The 40 KB `districts.json.gz` layer supplies street names, destinations and venue points. Opening Malta on the map can request this layer separately before street zoom. The game can still start if any of these requests fail. Nearby shop lettering shares one reusable 1024 × 512 texture with up to 18 names on low settings and 36 otherwise. Leaving Malta disposes of the lettering geometry. The ground mesh reserves 280 slots on all devices so the highest draw distance and retention margin fit while moving. Only nearby tiles expand into feature arrays. One batched mesh holds the leaf sprays, with up to 70 survey or mapped trees on low settings or 135 otherwise. Procedural verge planting shares the leaf vertex budget. The previous geometry is disposed of on a regional rebuild or departure. Street furniture shares the large building mesh. Road detailing processes the closest segments first and uses separate vertex allowances for vegetation and surfaces. The terrain-grid cache lives for one rebuild of the 400 m local map. The distant terrain keeps the same 136 intervals per axis, with 7 m spacing in the central 308 m and a gradual increase in spacing across bays. Shared terrain vertices smooth the sunlight across distant headlands. Skyline buildings keep flat faces. The normal buffer uses 12 bytes per vertex for both, about 220 KiB for the terrain alone. The grid refreshes after a 160 m displacement.

The 2048 × 2048 static sign atlas packs signs of similar heights into rows. When another row no longer fits, smaller graphics can use free width in taller rows. The terrain rebuild shares a single clearance test across trees, walls, street objects and nearby shopfronts. The test uses the current room and shop rectangles. It runs during regional rebuilds.

## Monitoring
- Use browser DevTools to:
  - Monitor bundle sizes
  - Check network performance
  - Analyze rendering performance
  - Identify memory leaks

## Best Practices
1. Keep component tree shallow
2. Avoid inline function definitions in JSX
3. Use production builds for deployment
4. Enable HTTP/2 on server
5. Implement service workers for offline support
6. Use CDN for static assets
