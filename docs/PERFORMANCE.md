# Performance Optimization Guide

## Overview
This document outlines the performance optimizations implemented in the portfolio application.

## Code Splitting
- **Lazy Loading**: All page components are lazy-loaded using React.lazy()
- **Route-based Splitting**: Each route loads only necessary code
- **Vendor Chunks**: Third-party libraries split into logical chunks:
  - `react-vendor`: React core libraries
  - `3d-vendor`: Three.js and related 3D libraries
  - `animation-vendor`: Framer Motion and React Spring
  - `charts-vendor`: Recharts library

## Bundle Optimization
- **Terser Minification**: Production builds use Terser for optimal minification
- **Tree Shaking**: Unused code automatically removed
- **Drop Console**: Console statements removed in production
- **Chunk Size Monitoring**: Warning threshold set at 1000kb

## 3D rendering

The [Malta guide](MALTA.md) filters the existing pins and destination buttons in the browser. Custom buildings share the regional geometry buffer. Finer details such as netting, guard rails and roof plumbing are reserved for nearby views. Mercury Tower uses a lower-resolution silhouette in the distance. Regional fog uses horizontal distance so that flying high above a roof preserves detail directly below.


- Vite groups the React graphics and chart libraries by package. Check that `dist/app.html` omits both optional bundles from its preload list. The island builds as a single tree-shaken module. Its vendored Three.js remains a separate classic script.
- The five local landscape maps transfer about 983 KB on desktop or 242 KB on compact devices. The compact atlases and panorama need a quarter as many texels. The street and sea share one reflection target, enabled only on the desktop post-processing path.
- On the island, static prop details merge into scenery batches. Emma's outfit shares her skeleton. Each close friend has one moving bounding sphere for camera culling and rejoins the shared crowd at a distance.
- The React hero draws 72 petals as one instanced mesh, caps pixel ratio at 1 on compact displays and 1.5 elsewhere, and switches to on-demand rendering off screen or with reduced motion.
- See [World rendering](WORLD.md#how-the-picture-is-drawn) for adaptive resolution, near and far mesh quantization, visibility, post-processing, texture compression and the direct-render fallback.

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

The first visit to Malta also loads four local WebP surface maps, roughly 1.1 MB in full resolution or 124 KB on the compact setting. Roof heights and tint share a canvas of 1024 × 1024 pixels, or 512 × 512 on low settings. Its 400 m coverage moves with the paving mask. Both refresh after a 60 m move on either axis. The pavement alpha channel holds vehicle contact shadows. Nearby parked cars use detailed wheels and lamps, with simplified geometry in distant chunks.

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
