# Pompei in the island game

The three excavation stops share a walkable, compressed interpretation of Pompeii in `public/world/italy/vesuvio.js`. The [Archaeological Park’s excavation plan](https://pompeiisites.org/wp-content/uploads/PompeiiMAP.pdf#page=1) guides the relative locations of major buildings. The [park’s street guide](https://pompeiisites.org/en/pompeii-map/analysis/along-the-streets-of-pompeii/) explains the Forum, its surrounding civic buildings and the cross streets.

The design combines surviving ruins with selected features that help visitors read the original use of a place. The streets are shorter, several blocks are omitted and the courts, roof fragments, planting and small objects are interpretive. Fresh food vessels, water in basins and decorative figures help distinguish a shop from a wash house or a shrine. The game does not model a single historical date or current visitor access. All geometry is original. The reference photographs and maps are not distributed with the game.

## Walks and references

### Forum, market and Basilica · `/#pompei`

The first view looks along the pavement towards the high podium of the Temple of Jupiter. A partial second order of columns, projecting cornices, a mixture of dark masonry and pale drums, and fallen shafts frame the view. The [Forum photographs](https://www.romeartlover.it/Pompei3.html), [view north to the temple steps](https://www.flickr.com/photos/psulibscollections/5659916086) and [northeast arch archive](https://pompeii.pictures/Arches/Arch%20Forum%20NE.htm) informed these silhouettes.

- Turn east near the temple and pass through the break in the market wall. A ring of low foundations marks the central structure of the Macellum. Shops line its southern side. The paired figures on the east wall interpret the [market and shrine illustrated on page 91 of the park guide](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf#page=91).
- Cross west to the Sanctuary of Apollo for its column court, altar and sundial. Via Marina separates this precinct from the Basilica.
- Enter the Basilica on the southwest side of the Forum. Two rows of brick shafts follow the east–west nave to the raised tribunal. The [park’s photograph and description on page 105](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf#page=105) informed the entrance, nave and fragments of the upper wall.

### Via dell’Abbondanza · `/#via`

Look along the dark lava paving. Three broad stepping stones leave space for paired cart tracks. Raised kerbs break at the side roads. Compare the [crossing photograph on Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3APompeji-Strasse_mit_Zebrastreifen.jpg) and [Mark Williamson’s view down the street](https://sciencephotogallery.com/featured/street-in-pompeii-with-stepping-stones-mark-williamsonscience-photo-library.html). Shallow channels in each affected paving block join up to form the ruts. The stepping stones and kerbs have simplified walking surfaces.

The shops combine several documented building types. Their exact addresses and spacing change in the compressed layout.

| Look for | Reference |
| --- | --- |
| Mosaic-faced food counters with recessed jars, a painted household shrine and timber roof supports | [Thermopolium photograph](https://www.planetpompeii.com/en/map/thermopolium/499-thermopolium.html) and [park guide, page 23](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf#page=23) |
| Dark hourglass millstones on low circular bases | [Park guide bakery photograph, page 98](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf#page=98) |
| Washing tanks flanking an adapted domestic courtyard south of the street | [Fullery of Stephanus, page 16](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf#page=16) |

### Amphitheatre and exercise court · `/#anfiteatro`

The arrival is offset inside the oval to show the arena wall and the entrance passage together. Patches of worn red plaster suggest where decoration survives. The upper banks mix stone and vegetation. See the [park guide on the amphitheatre, page 34](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf#page=34). Gaps at the radial steps preserve access to the stands.

The Palaestra lies west of the arena. A low pool rim and two shaded porticoes distinguish the exercise ground from the smaller residential courts. The [park guide on page 35](https://pompeiisites.org/wp-content/uploads/A-Guide-to-the-Pompeii-Excavations-2.pdf#page=35) describes a much larger courtyard and pool. The trees in the game stand in for the lost planting.

## Implementation and visual checks

The Forum centre is world X 3090, Z 1030, Y 16. Local positive Z runs away from Vesuvius. Use `city(u,v)` for positions and add `axis` to the local yaw. Meshes are batched with the existing chunk builder. The close view adds individual stone courses, chipped drum edges, tiles, railings, pots and weeds. Distant versions retain massing, rooflines, arches and principal columns. The volcanic terrain, summit trail and remote planting functions are independent of these city features.

| View | World X, Z | Yaw in radians | Check |
| --- | --- | --- | --- |
| Forum | 3091.98, 1039.80 | 3.3404 | The mountain remains visible between the porticoes. |
| Basilica | 3073.57, 1059.83 | −1.3720 | Look west along the nave to the tribunal. |
| Macellum | 3114.88, 1011.73 | 1.7696 | The shrine faces the market court. |
| Via dell’Abbondanza | 3120.02, 1037.21 | 1.7696 | Follow the crossings and enter a shop on each side. |
| Amphitheatre | 3232.99, 1046.07 | 2.9804 | Pass beneath the northern arch, then climb a radial stair. |

Run `node --check public/world/italy/vesuvio.js` and `pnpm check`. In the browser, check the three arrivals, compare the tiers and porticoes from ground level and in flight, and verify that the transition to the distant model leaves the street and arena exits visible.
