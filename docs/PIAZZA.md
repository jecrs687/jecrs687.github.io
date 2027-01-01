# Paceville Piazza and Schreiber Street

## The junction in December 2026

`malta/st-julians/piazza.js` draws the setts, the old Burger King block, the corner between Dragunara and Wilġa, Mercury House, the palms, posts, barriers and building sites. `malta/st-julians/paceville.js` owns the building outlines and calls the façades. The camera rows below show the result; add `['Block',40622,19583,40641,19591,1.65,0,62]` and `['Mercury House',40641,19628,40622,19628,1.65,0,64]` for the two new fronts.

| Part | What it follows |
| --- | --- |
| Setts | The mapped pedestrian area on [OpenStreetMap](https://www.openstreetmap.org/#map=19/35.92364/14.48955). Pattern and dividing courses from the 2017 photograph listed below. |
| Seaview Apartments, over the old Burger King | A 2014 and a 2017 photograph for the façade. [Trident Estates](https://whoswho.mt/en/discussions-under-way-over-future-of-unsafe-paceville-building) and [TVMnews](https://tvmnews.mt/en/news/bca-closes-paceville-road-as-seaview-apartments-faces-collapse/) for its state: restaurant gone, flats evacuated in August 2026, part of Wilġa shut to traffic in October, [concrete blocks](https://newsbook.com.mt/en/bca-moves-to-stabilise-evacuated-paceville-block-after-owners-ignore-warnings/) in front. |
| Grey corner building | The same two photographs. Tenants from OpenStreetMap and current listings. |
| Mercury House | The outline in [Mercury Tower](MERCURY.md) and photographs of 2023 and 2025. The open paving in front follows a September 2024 aerial photograph. |
| Two hoarded sites on St George's Road | [Reports of the collapse of 4 December 2026](https://newsbook.com.mt/en/bca-suspends-works-at-other-sites-linked-to-paceville-collapse/) at the former Funland, opposite Mercury and next to the Estilo site. |

Estimates: the exact plots of the two building sites, the arrangement of the blocks, fence and props, the course of the crack, the bare fascia, the present shopfront colours, and the planters before Mercury House. No report confirms that Wilġa has reopened to cars, so the game keeps it closed. People can walk past the barrier on both sides.

Photographs compared by eye; none is used in the game:

- [Piazza Paceville, October 2017](https://commons.wikimedia.org/wiki/File:Malta_-_St._Julian%27s_-_Piazza_Paceville_-_St._George%27s_Road.jpg), Txllxt TxllxT, CC BY-SA 4.0
- [The Burger King block, about 2014](https://commons.wikimedia.org/w/index.php?curid=35021655), Frank Vincentz, CC BY-SA
- [Mercury House](https://www.flickr.com/photos/91124353@N05/53043023710) and its [north side](https://www.flickr.com/photos/91124353@N05/53042817029), 2023, sky_hlv, CC BY 2.0
- [Mercury Tower from a drone, September 2024](https://commons.wikimedia.org/wiki/File:Mercury_Tower_seen_from_a_drone.jpg), Marco Del Torchio 95, CC0

The sign sheet is full. `piazza.lettering()` runs last, from `malta/atlas.js`, and uses the space left in its final row. A new sign painted earlier can overwrite other lettering; watch the console for "sign sheet is full".

## Reading the photographs

The game arrival at `/#piazza` looks down St George’s Road. To compare the arms of the junction from the same position, use `tools/review-malta.mjs` with these camera rows. The camera is 1.65 m above the road. A 68° vertical field of view includes both corners.

```js
[
  ['Piazza',40630.93,19577.21,40623,19569.28,1.65,0,68],
  ['Wilga',40630.93,19577.21,40641,19577.8,1.65,0,68],
  ['Long Hall',40629,19574,40628.85,19565.8,1.65,12,70],
  ['Smash',40626,19575,40615.3,19576,1.65,12,68]
]
```

The September 2016 panoramas [towards the clubs](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9236287,14.489589&heading=315&pitch=0) and [along Wilġa](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9236287,14.489589&heading=93&pitch=0) show the splayed corners, projecting balcony slabs, small stone setts, curving drain, parking angle and the gap between the palms. The camera and buildings in a panorama can be displaced from their map positions. The game estimates widths and slopes from the mapped street and the available views.

The following later references inform the shopfronts.

- The [2019 piazza view](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9236374,14.4895859&heading=93&pitch=0), [Long Hall photos](https://www.google.com/maps/search/The+Long+Hall+Irish+Pub+Malta/) and [local pub guide](https://www.stgeorgesbay.mt/blog/pubs-in-st-julians-malta) inform the timber pub return, high poster, handrails, lanterns, terrace and planters. The 2016 view still showed PLUSH.
- [Smash Tag](https://smashtagmalta.com/contact) gives its address as Paceville Square. [Exterior photographs](https://www.google.com/maps/search/Smash+Tag+Paceville+Malta/) show a yellow surround and recessed black entrance. The exact limits of the new frontage on the older apartment block are uncertain.
The façade graphics are drawn in code. Shop interiors other than Beggars, window displays, other tenants, parked vehicles and the far end of the street are approximate. Reference photographs stay outside the game.

## Keeping entrances clear

Beggars has its own floor plan. The general building layer leaves a gap along Schreiber Street that the street generator could fill with a boundary wall. A drawn wall without a solid would not show in a movement test.

The street generator reserves room approaches and projects each fitted shop’s width out to the kerb. The hand-built frontage on Schreiber Street also reserves space for its neighbours. Infill walls, mapped wall segments, trees and poles check those areas before placement. Automatic shop signs skip the individually modelled Santa Rita club buildings.

Include `'beggars'` in the guide IDs passed to `reviewMalta`. The check casts six horizontal rays through the entrance at two heights and tests a player-sized collider along three tracks, from 3 m outside to 2.5 m inside. Verify the open door in both directions and talk to Glenn and Keith. The other shopfronts are exterior models. A clear street arrival does not establish that every façade is visible.

## Mercury and St George's Road in 2026

`public/world/malta/st-julians/mercury.js` draws the area south of the junction. It replaces
map footprints that still showed the old houses on the Mercury site. The
file's coordinates are metres from (40600,19500).

| Part | Source |
| --- | --- |
| Lower and Upper Piazza, shopping building, hotel outline | The floor plan and aerial photo described in [Mercury Tower](MERCURY.md) |
| Footpaths, roads | [OpenStreetMap](https://www.openstreetmap.org/relation/21255541), read on 30 December 2026 |
| Steps, broad stair, terrace entrance, stone seats, banded bollards, potted olives, bronze figure | Photograph of April 2024 |
| Curved white panels, glass guards, hotel floors | Photographs of April 2024 and January 2025 |
| Exchange front | Photographs of May 2023 |
| Sculptor of the bronze figures | [Who's Who Malta](https://whoswho.mt/en/bronze-monuments-designed-by-local-artist-zack-ritchie-to-be-installed-in-mercury-towers-open-public-spaces) |
| ME Malta: twenty floors | [Trade press and booking pages](https://www.travelagentcentral.com/hotels/me-melia-debuts-malta) |
| Pendergardens tower: sixteen floors as built | [Emporis](https://www.emporis.com/buildings/337765/pendergardens-residential-tower-saint-julians-malta) |
| VITA hotel, completed in 2025, with a rooftop pool | [Its developer](https://www.g3.com.mt/projects/) |

Estimates: exact heights of both squares above the road, the number of steps,
the upper floors of the shopping building (it was unfinished in the 2024
photographs), positions of shop names, café tables and planters, the exact
plot and front of the VITA hotel, and the fronts of the Pendergardens blocks.

Both squares are footprints with a fixed top, so people walk on them as on any
roof ([how the map is built](MALTA.md#how-the-map-is-built)). Each step is a
platform (`W3D.plat`) with the measures of its drawing. Lettering here is
modelled as strokes, because the sign sheet is full.

Photographs compared by eye; none is used in the game:

- [Mercury Tower and the squares, April 2024](https://commons.wikimedia.org/wiki/File:Mercury_Tower.jpg), Jaakko.kulta, CC0
- [Fibre cement cladding, January 2025](https://commons.wikimedia.org/wiki/File:Fiber_Cement_cladding_on_Mercury_Tower.jpg), Marcin Floryan, CC BY-SA 4.0
- [Mercury Tower, June 2025](https://commons.wikimedia.org/wiki/File:Mercury_Tower_(06-2025)_-_02.jpg) and the rest of its set, Flibust1er, CC BY 4.0
- [Mercury Tower, January 2026](https://commons.wikimedia.org/wiki/File:Mercury_Tower,_Paceville.jpg), Stefar70, CC BY-SA 4.0
- [St Julian's, May 2023](https://commons.wikimedia.org/wiki/File:St_Julian%27s_(Malta).jpg), Jose A., CC BY 2.0
- The September 2024 drone photograph listed above
