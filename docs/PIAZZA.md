# Paceville Piazza and Schreiber Street

## Reading the photographs

The game arrival at `/#piazza` looks down St George’s Road. To compare both arms of the junction from the same position, use `tools/review-malta.mjs` with these camera rows. The camera is 1.65 m above the road. A 68° vertical field of view includes both corners.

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
- [Times of Malta](https://timesofmalta.com/article/bca-steps-shield-dangerous-paceville-block-after-owners-fail-act.1135947) reported temporary barriers at the former Burger King in October 2026. The game shows a closed shop and barriers along that property. Their present configuration is unverified.

The façade graphics are drawn in code. Shop interiors other than Beggars, window displays, other tenants, parked vehicles and the far end of the street are approximate. Reference photographs stay outside the game.

## Keeping entrances clear

Beggars has its own floor plan. The general building layer leaves a gap along Schreiber Street that the street generator could fill with a boundary wall. It had no collider, so a movement test alone missed it.

The street generator now reserves room approaches and projects each fitted shop’s width out to the kerb. The hand-built frontage on Schreiber Street also reserves space for its neighbours. Infill walls, mapped wall segments, trees and poles check those areas before placement. Automatic shop signs skip the individually modelled Santa Rita club buildings.

Include `'beggars'` in the guide IDs passed to `reviewMalta`. The check casts six horizontal rays through the entrance at two heights and tests a player-sized collider along three tracks, from 3 m outside to 2.5 m inside. Verify the open door in both directions and talk to Glenn and Keith. The other shopfronts are exterior models. A clear street arrival does not establish that every façade is visible.
