# Bay Street and Triq Santu Wistin

The model is in `public/world/malta/st-julians/bay-street.js`: the two hotel wings, the open street and the round courtyard between them, the gallery, the bridge with its steps, the corner café and the older front of the InterContinental. `paceville.js` calls it for the ground, the outlines, the façades and the people.

The [Bay Street arrival](https://jecrs687.github.io/#baystreet) stands across Triq Santu Wistin and looks at the sign on the south wing. Walk below the bridge into the street between the wings and on to the courtyard. The escalators behind the courtyard lead to the first floor: round the ring, along the gallery, over the bridge and down the steps beside Santa Rita.

## Sources

| Source | Used for | Licence |
| --- | --- | --- |
| Orthoimagery, terrain and surface heights of 2018 ([data.gov.mt](https://portal.data.gov.mt/dataset/orthoimagery-2018)) | Outlines, heights, roofs, courtyard, road | CC BY 4.0, Planning Authority, Malta |
| OpenStreetMap, December 2026 | Road, bridge, steps, café, pool, names and floors of shops | ODbL |
| [Bay street hotel building](https://commons.wikimedia.org/wiki/File:Bay_street_hotel_building.jpg), Continentaleurope, 2017 | Front of the south wing, stair tower, courtyard columns | CC BY-SA 4.0 |
| [Villa Rosa as seen from Paceville](https://commons.wikimedia.org/wiki/File:Villa_Rosa_as_seen_from_Paceville.jpg), Continentaleurope, 2017 | Upper floors and roof | CC BY-SA 4.0 |
| [Paceville Bay Street](https://commons.wikimedia.org/wiki/File:Paceville_Bay_Street_St._Julians_Malta.jpeg), Continentaleurope, 2015 | Street front, blue corner shop | CC BY-SA 3.0 |
| [St. Julians Bay Street](https://commons.wikimedia.org/wiki/File:St._Julians_Bay_Street_(386).jpg), Kommodore_ss, 2008 | Older street front | CC BY-SA 3.0 |
| [St. George's Road](https://commons.wikimedia.org/wiki/File:Malta_-_St._Julian's_-_St._George's_Road_-_View_towards_St._George's_Bay.jpg) and [Triq Dragunara](https://commons.wikimedia.org/wiki/File:Malta_-_St._George's_Bay_-_Triq_Dragunara_01.jpg), Txllxt TxllxT, 2017 | Surroundings | CC BY-SA 4.0 |
| Three supplied photographs (Alamy E1E5TX, a newer oblique view from the road, Malta Info Guide) | Façades, signs, InterContinental | Looked at only |

No photograph is part of the game textures. News checked in December 2026: the [Hard Rock Cafe closed in 2020 and the Rainforest Cafe took its place](https://maltaceos.mt/new-rainforest-cafe-at-bay-street-will-add-to-holistic-customer-experience-ceo-albert-galea/), and the mall was [refurbished in 2021](https://maltaceos.mt/bay-streets-redevelopment-has-been-no-ordinary-transformation-says-ceo-after-malls-reopening). No later work on the façades was found.

## Measured

From the survey of 2018, to about half a metre in plan and one metre in height. Heights count from the pavement in front of the mall, which is about 3 m above the sea. The ground of the game is higher there, so the whole model stands on the game's ground.

- Outlines of both wings, the corner shop, the mall behind and the café. OpenStreetMap has the wings 6 to 6.6 m too far east.
- Roofs of the wings about 38.5 m, plant floor 43 m, stair tower about 41 m, corner shop 13 m, roof terraces of the mall up to 18 m, car park block 12 m, gallery and bridge about 4.3 m.
- The courtyard: centre 40453.4, 19469.3, the opening and the ring of terraces around it.
- Moving traffic and no parked row on Triq Santu Wistin. Cars drive through one way, below the bridge.

The road stays on its OpenStreetMap line, 3 to 4 m east of the photo. The forecourt is wider than the real one by that much.

## Estimates

- Rear façades and the west walls of the mall. No open photograph shows them.
- Heights of the terraces in the courtyard, the escalators and the well behind it.
- Shop interiors and displays, tables, plants, banner colours and lamps.
- The exact place of each sign. OpenStreetMap gives the shop and often the floor, not the sign.
- The street between the wings is almost level (0.4 m rise).
- The pool on the north roof is open. The real one is covered in winter, and the aerial photo shows its cover.
- Colours and cladding come from photographs of 2008 to 2017.
- The steps of the bridge are extended to meet the ground of the game.

## InterContinental

The Malta Info Guide photograph looks southwest past a food kiosk towards the older InterContinental. The model uses the peach façade, projecting white balconies, green-blue glazing, steel canopy stays and lower retail level from that view. The [hotel gallery](https://www.ihg.com/intercontinental/hotels/us/en/malta/malha/hoteldetail/gallery) provides additional exterior context. The older façade shares a block with the newer hotel and casino in the game. The entrance, kiosk, signs and window displays approximate the photograph. They do not establish current tenants. The raised drive carries cars and planters, with palm trees at the open ends of the canopy.

## Comparison cameras

Game coordinates in metres. Heights are above the terrain at each point.

| View | Camera X, Z | Height | Aim X, Z | Height | Vertical field of view |
| --- | --- | ---: | --- | ---: | ---: |
| Arcade | 40502.30, 19488.70 | 4.35 | 40488, 19477 | 9.4 | 68° |
| Tables | 40502.83, 19493.60 | 1.65 | 40486, 19482 | 12.9 | 73° |
| Stairs | 40512.64, 19482.10 | 3.2 | 40488, 19479.9 | 10 | 72° |
| Balcony | 40503.95, 19480.24 | 6.5 | 40484.65, 19485.88 | 14 | 69° |
| Street | 40468, 19474 | 1.7 | 40446, 19467 | 8 | 80° |
| Courtyard | 40453.5, 19476 | 1.7 | 40453, 19465 | 9 | 90° |
| Corner | 40500, 19511 | 2 | 40481, 19495 | 15 | 70° |
| Air, east | 40550, 19530 | 85 | 40460, 19468 | 10 | 50° |
| Air, west | 40400, 19440 | 90 | 40465, 19474 | 10 | 50° |

The shared sign sheet reserves one 213 × 53 tile and five 104 × 48 tiles. `streets/shops.js` adds the names of real shops from the map. The bridge, the gallery and the ring have their own walking surfaces, so the street below stays open.
