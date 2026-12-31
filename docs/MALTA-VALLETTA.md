# Valletta on foot

Open a fresh link with one of the fragments in the [Malta guide](MALTA.md). The model uses the local OpenStreetMap extract to position each site. The reference images informed the geometry and colours. No Street View imagery is included in the game.

Compare the narrow central plume against the [fountain photograph](https://en.wikipedia.org/wiki/Tritons%27_Fountain), the dark flagstones and planting against [Upper Barrakka](https://en.wikipedia.org/wiki/Upper_Barrakka_Gardens), and the pool fence and gable against [Lower Barrakka](https://en.wikipedia.org/wiki/Lower_Barrakka_Gardens). The fountain uses separate streams with varying heights and landing radii. The streams and droplets follow parabolic paths. Still mode freezes the water animation. The garden beds, flagstone pattern and decorative ironwork are approximate.

## Triton Fountain · `#triton`

The mapped fountain outline has a centre near (42316.3, 22686.4) in the game’s east and south grid. The raised outer rim has a 16.52 m radius, with additional steps and a paved apron. Concentric basins hold inset water, a fluted central drum and projecting cornices. The ground blends back to the city slope outside the apron.

[De Feo’s restoration photographs](https://defeorestauri.com/en/portfolio/architectural-restoration/triton-fountain-of-malta/) show the travertine base, three basins and bronze group. [Tritons in the spotlight](https://seanrichardson.com.au/2024/02/08/tritons-in-the-spotlight/) describes the five-metre dish, two sitting figures and a kneeling one. Each figure has a supporting hand, a free arm and a curled tail. The dish rim sits seven metres above the square. The 32 outer jets follow the [reported original arrangement](https://timesofmalta.com/article/project-to-restore-triton-fountain-hits-a-big-snag.607949). Stream heights, secondary water outlets, individual poses and patina are approximations. A second row of outlets discharges beneath the carved lip. The outer basin reflects the scene on supported desktops and approximates sky reflections on phones. The upper streams converge over the dish. Airborne spray fades with distance.

The arrival looks across the southwest edge toward City Gate. The camera lifts and widens briefly to keep the plume below the mobile controls. Paired mosaic lines follow the apron, with visitors seated on the rim. On the gate side, the model includes the garden treetops, limestone scarp, gallery windows and Parliament screen. The bus positions, planting and afternoon lighting approximate the photographs. See the [five panorama comparisons and sculpture detail](TRITON-REVIEW.md) for source links, camera settings and scores.

### Pjazza Tritoni

The square was rebuilt as an open floor of travertine between the fountain and City Gate, and no traffic crosses it. `malta/valletta/triton-square.js` has the rows of trees with benches, the lamps, and the market: two rows of dark wooden kiosks for the hawkers on the side of the ditch. Those are shops, not bus stops. Buses only use the terminus on the Floriana side, with its long bays and shelters. The kiosks follow reports in [Lovin Malta](https://lovinmalta.com/news/local/every-single-person-in-malta-paid-almost-1-for-the-new-wooden-kiosks-outside-valletta) and [MaltaToday](https://www.maltatoday.com.mt/news/national/73087/valletta_kiosks_shut_down_as_work_on_new_triton_square_begins). Their goods and signs are made up. The slabs of the floor are drawn by the ground shader in `engine/materials.js`.

The ground from the lawns of Floriana over the ditch to Upper Barrakka has its own, finer heights: `valletta-ground.bin.gz`, one every two metres from the laser survey of 2018, read by `malta/valletta/ground.js` and made by `tools/malta-survey/valletta_ground.py`. Yards and light shafts that people could fall into are closed there.

## City Gate · `#citygate`

The arrival faces the main bridge from the Floriana side. The mapped bridge line sets the axis through the narrow cut. The [Renzo Piano Building Workshop project](https://www.rpbw.com/project/la-vallete-city-gate) and [Grand Harbour Regeneration Corporation account](https://ghrc.gov.mt/projects/valletta-city-gate) informed the eight-metre opening, recessed steel seams, stone faces, paired masts and stairs. Eight courses of pale stone follow the diagonal cut on each side of the opening. The bridge arches, stairs and ditch use simplified terrain and dimensions. Low stone walls (`ends` in `malta/valletta/valletta.js`) close the drop between the railings and the wall along the ditch, and are solid.

The two stairs inside the gate climb to the streets on top of the bastions: the left one to the gardens of St John's Cavalier, the right one to Castille. Both end on level ground behind a solid parapet, and the walks along the walls can carry people.

## Floriana

One straight line runs from the fountain to the parish church, and `malta/valletta/floriana.js` is written in the measures of that line: `s` along it, `t` across. `at(s,t)` turns them into places on the map.

- **The promenade**: pale paving, four rows of narrow beds with young trees and palms, and the monument to Christ the King by Antonio Sciortino, with the year 1913 of the congress it remembers.
- **The lawns** beside it: beds of red flowers, low red hedges, date palms and the column of the Malta Memorial with its gilded eagle. The half-round opening beside the terminus is the light shaft of the car park. In the game a wall and a grille close it.
- **The Independence Monument** before the two old arches of the garden gate.
- **The Mall** (il-Maglio): two long walks with a dark line down the middle, beds with kerbs of black lava between them, two round basins, and the busts and statues in a row.
- **Pjazza San Publiju**: the field of the granaries, with a round stone on every pit, and worn flagstones from the ground shader.
- **St Publius** (`malta/valletta/st-publius.js`): the front with its columned porch and two bell towers, the dome, the small red cupolas and the convent wing. Its walls follow the laser survey, because the outline on the map lies three metres to one side.
- **Pjazza Papa Ġwanni XXIII** with Grand Master de Vilhena, the palms and the Lion Fountain of Triq Sant'Anna, and the War Memorial on its oval island.

`malta/valletta/statues.js` models every figure from the same few parts. Faces, folds and ornaments are simplified, and some busts are only known by their place and height. `holds()` keeps trees of the survey off the walks, `clear()` keeps the made-up garden walls of other streets away.

Places come from the aerial photo of 2018 and OpenStreetMap. Shapes were compared with open photographs of 2017 to 2026 on Wikimedia Commons, among them [the Lion Fountain in 2026](https://commons.wikimedia.org/wiki/File:Floriana_Lion_Fountain_in_2026.jpg), [the church in 2024](https://commons.wikimedia.org/wiki/File:Floriana_church.jpg), [the garden in 2025](https://commons.wikimedia.org/wiki/File:2025_Floriana_Maglio_Gardens_01.jpg), [the Independence Monument](https://commons.wikimedia.org/wiki/File:Independence_statue_Malta.jpg) and [Christ the King](https://commons.wikimedia.org/wiki/File:Christ_the_King_and_the_Tritons_Fountain,_Floriana.jpg). The photographers are listed in [MALTA-PHOTOS.md](MALTA-PHOTOS.md#photographers).

## The co-cathedral and St Ursula Street · `#valletta` and `#ursula`

Compare the twin belfries, clock group, triangular pediment, ironwork, fanlight and balcony with the [front elevation of St John’s Co-Cathedral](https://commons.wikimedia.org/wiki/File:Facade_of_St._John%27s_Co-Cathedral,_Valletta,_Malta.jpg). Within 170 m of the square the game loads a detailed model of the church with scanned stone and light calculated in advance (`malta/valletta/st-johns.js`, built by `tools/cathedral`). Until then and further away the plain facade of `malta/sights/landmarks.js` stands in, with the planters, café tables, bin and board of the square at the same places. Both use the same solids. The central lunette has a narrower reveal above the balcony. Projecting nosings separate the entry steps. Ornament and clock faces are schematic. The [St Ursula Street crossing](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.897675,14.5156232&heading=232&pitch=12) and [Archbishop Street photograph](https://commons.wikimedia.org/wiki/File:Malta_-_Valletta_-_Archbishop%27s_Street_-_At_St._Ursula_Street.jpg) informed the dark timber and ochre galleries, brackets, louvres and ground-floor openings opposite the church. Neighbouring blocks still use the general façade generator.

## Casa Rocca Piccola · `#rocca`

The mapped palace occupies an L-shaped footprint. The arrival looks along Republic Street at the grey stone doorway and two projecting green timber galleries. The [palace website](https://casaroccapiccola.com/) and [street view](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8999264,14.5152469&heading=142&pitch=20) guided the frontage, patterned grille, upper balustrades and hanging sign. The glazing wraps around the sides of the galleries. Recessed timber panels run below the lights, with arched grilles above. The neighbouring openings, banner lettering and roof parapet are interpretations.

## Barrakka Gardens · `#upper` and `#lower`

Walk to the arches or fly above the terrace to see the [Saluting Battery](https://www.salutingbattery.com/). Its eight guns follow the central row of mapped cannon points. The two tiers of [terraced arches](https://commons.wikimedia.org/wiki/File:Malta_-_Valletta_-_Upper_Barrakka_Gardens_17_Terraced_Arches_1661_-_Saluting_Battery.jpg) have individually built stone joints. The terrace levels are adjusted for the coarse elevation grid. Branches and irregular canopies spread out from the low hedges. The guns are decorative.

At Lower Barrakka, an axial path and pool lead to the [Alexander Ball monument](https://timesofmalta.com/article/one-world-protecting-the-most-significant-buildings-monuments-and.240537). The monument follows the orientation of the mapped four corners. A coursed plinth supports four columns on each side around a square cella with four simplified allegorical figures. The fence, planting, pediment and garden pool have estimated proportions.

## The city beyond the landmarks

- **Bastions** (`malta/valletta/walls.js`): the perimeter walls between the ring road and the streets above, along the `city_wall` lines of OpenStreetMap. Battered masonry, cordon, parapet, wall walk and sentry boxes. `level()` steps the coarse terrain inside the wall walk and flattens the harbour road below Upper Barrakka, which climbs gently past both ends of the wall. `bank()` keeps the streets above that wall level up to its edge. Each line can set how far its walk reaches into the city (`walk`) and where the ground climbs (`step`): the walk on St Barbara Bastion is narrow, because a street runs right behind the parapet. City Gate, Upper and Lower Barrakka and Fort St Elmo have their own models.
- **Stepped streets** (`malta/streets/stairs.js`): the mapped `highway=steps` ways of Valletta, Paceville, St Julian's and Swieqi. Where the number of steps was surveyed it sets their height. Treads reach from house to house in the city and are walkable platforms. A flight is left out where a landmark already placed its own.
- **Skyline** (`malta/valletta/churches.js`): the oval dome of Our Lady of Mount Carmel and the spire of St Paul's Anglican Cathedral with its portico on Independence Square. Both are also drawn from up to 1.9 km away.
- Inside the walls there are no front gardens. Cobbles use their own paving code, `#ff30a8`; rose brick uses `#ff5080`. The extra blue of the cobbles keeps the soft edge between brick and slabs from being read as cobbles.

Outside that finer area, terrain heights come from a coarse map. Triq Sant' Ursola therefore dips where the real street climbs steadily, so it shows fewer than its 142 steps.

## Street View walk

The table gives Google Maps panorama coordinates, compass headings, image capture dates and game X/Z coordinates. The original contributor credits are visible in private screenshots under the ignored `.playwright-mcp/` folder. For each number N, compare `val-reference-N.jpg` against `val-after-N.jpg`. For 35 and 36 use `val-extra-35.jpg` and `val-extra-36.jpg`, which also show the credit panel. Capture dates can precede the month a contributor published an image. The game cameras are level, about 1.65 m above the walkable surface. Maps may serve a newer panorama when a link is reopened.

| View | Latitude, longitude | Heading | Contributor and capture date | Game X, Z |
| --- | --- | --- | --- | --- |
| [32 · Republic](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8972813,14.5110016&heading=53&pitch=0) | 35.8972813, 14.5110016 | 53° | carleton wong, Mar 2023 | 42562.34, 22501.78 |
| [33 · Republic](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8976018,14.5115441&heading=53&pitch=0) | 35.8976018, 14.5115441 | 53° | Sebastian Haut, Dec 2023 | 42611.28, 22466.2 |
| [34 · Republic](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8978,14.5118552&heading=53&pitch=0) | 35.8978, 14.5118552 | 53° | SeeInside-mt.com, Sep 2019 | 42639.34, 22444.2 |
| [35 · Republic](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.898083,14.512333&heading=53&pitch=0) | 35.898083, 14.512333 | 53° | Sebastian Haut, Dec 2023 | 42682.44, 22412.79 |
| [36 · Republic](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8983649,14.5127302&heading=53&pitch=0) | 35.8983649, 14.5127302 | 53° | Sebastian Haut, Dec 2023 | 42718.26, 22381.5 |
| [37 · Republic](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8986117,14.513055&heading=233&pitch=0) | 35.8986117, 14.513055 | 233° | stan360, Mar 2019 | 42750.6, 22358.12 |
| [38 · Strait](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8989447,14.5125396&heading=53&pitch=0) | 35.8989447, 14.5125396 | 53° | c, Apr 2020 | 42701.07, 22317.14 |
| [39 · Strait](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.899167,14.512917&heading=53&pitch=0) | 35.899167, 14.512917 | 53° | Surubaru Robert, Oct 2019 | 42735.11, 22292.46 |
| [40 · Strait](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8992666,14.5129999&heading=53&pitch=0) | 35.8992666, 14.5129999 | 53° | Alex – iMap360, Aug 2023 | 42745.69, 22285.47 |
| [41 · Strait](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8996637,14.5137356&heading=53&pitch=0) | 35.8996637, 14.5137356 | 53° | Sebastian Haut, Dec 2023 | 42808.95, 22237.33 |
| [44 · St Ursula](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8975087,14.5153399&heading=232&pitch=0) | 35.8975087, 14.5153399 | 232° | Malta Streets, Apr 2016 | 42955.54, 22480.14 |
| [45 · St Ursula](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.8973068,14.5148437&heading=52&pitch=0) | 35.8973068, 14.5148437 | 52° | Piotr Klawitter, May 2016 | 42919.4, 22508.5 |

On Republic Street, compare the draped red and gold panels, suspended ornaments, timber galleries and café seating in views 32–33. The kiosk has a segmented green dome, radial posts and a projecting counter. Red phone boxes and freestanding postcard displays punctuate the kerb. Further east the tree canopies, parasols and six stone arches face the shopfronts in the next block. The decorations combine different seasons and years. Individual traders, awnings and people vary.

On Strait Street, look above the high tables for the enclosed timber crossing. Coloured doors, lamps on iron brackets and canvas restaurant awnings follow the mapped building lines. The contributor scene for 39 looks across an open space. The corresponding game position faces the narrow continuation of the street. That sightline remains an uncertain match. Another view about 13 m along the route shows a narrow lane with outdoor seating. For 40 use `val-kr-40.jpg`, shot at dusk. The earlier query landed inside a shop. The game viewpoint moves about 5 m across the lane from the contributor pin to stand in the passage.

St Ursula combines fanlights, painted doors, recessed panels and hanging timber galleries with the existing paving, gratings and wires. The parked cars, shadows and collision boxes follow the church side. The elevation grid smooths the street grade. Several contributor pins project against a wall or inside a building. Views 37 and 44 use nearby pavement or road positions, roughly 5 m and 4 m from those pins. View 45 moves about 14 m to the street. The adjusted shots keep the original heading. Street furniture is decorative and some fittings can overlap generated shop details.
