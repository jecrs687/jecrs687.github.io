# Portomaso

`malta/st-julians/portomaso.js` holds everything from Church Street to the outer breakwater: the marina, the flats around it, the Business Tower and the offices beside it, the Hilton with its garden, the parish chapel and the Laguna. Names, tops and outlines stand in one list (`houses`), quays and squares in another (`decks`), steps in a third (`flights`), boats in a fourth (`berths`). All of them are in game metres, with heights above the sea.

## The ground

`portomaso-ground.bin.gz` has a measured height every two metres, from the laser survey of 2018. `tools/malta-survey/portomaso_ground.py` makes it and `portomasoGround` in `malta/valletta/ground.js` reads it. Inside the outline `SITE` the game uses these heights as they are (`bed`). Over the next 44 m they pass into the coarse heights of the map (`level`). Quays, squares, the water and the pools have their own level heights.

The map of the islands has land where the marina was dug. `portomaso.shore` corrects its table of distances to the shore when it loads, so that the sea, the far city and the small map show deep water there. `portomaso.lowest` gives the far city the lowest ground around each of its points, 16 m apart, or a hill would cover the quays from a distance.

## The gate

`archway()` draws the way from the forecourt to the marina after three open photographs. Four arched walls carry the flats across it. Behind the first lies a court with a star of coloured tiles and a gallery on both sides, then steps lead down to a landing with a second star, Zeri's pillar and lamps, and wider steps to the lower square. `flights` and `decks` hold the same steps for the feet, and `bed()` keeps the ground below them.

`gates()` draws the two stone towers at the water: battered walls on a grey plinth, an upper block with the round shield of the marina, a stone ball on top. One can walk through the arch of the southern tower; the northern one has a niche. An old ship's gun stands on each landing.

`terraceWalls` names the lowest walls of the terraced houses. The survey blurs these houses into the ground before them, so the ground is kept level there.

## Shops

`malta/st-julians/shopfronts.js` has one row per shop for the houses built by hand, here and at Spinola Bay: name, middle of the wall, direction, height of the pavement, width and colours. Names and places come from OpenStreetMap in December 2026. Eurospar, Buffalo Bill, Sharma, Blue Elephant, Bavaria Yachts and Diamonds International stand at their mapped walls. **Marina Terrace is an estimate:** the restaurant is at the marina, but I found no exact spot. Boards, colours and windows are ours, and there are no logos.

Left out, because they lie inside a building, high up, or away from a wall that is modelled: The Avenue, Club 22, Sunseeker, Lulu, Santini, Krispy, Cleland & Souchet, Scuba Malta, Acqua Terra e Mare.

## Measured

- Outlines: OpenStreetMap, December 2026, checked on the 2018 aerial photo. The tower stood 20 m too far north-east before and had the plan of the offices behind it.
- Heights of roofs, terraces and ground: the 2018 laser survey. The flats reach 37 to 45 m above the sea, the hotel 37 to 41 m, the offices beside the tower 53 m and the roof of the tower about 108 m.
- The offices on Church Street step down from 66 to 46 m towards the round end.
- Boats lie where they lay on the day of the aerial photo.

## Estimated

- Everything newer than the 2018 survey. The Laguna was finished later: its outline is from OpenStreetMap, its façades follow descriptions.
- Rows of windows, arches, balconies, planters and railings. They follow open photographs, most of them from 2014 to 2016, and are repeated along a front.
- The Hilton's garden: pools and paths are measured, trees, palms and sun beds are placed by eye.
- Sizes inside the gate, the restaurants under their awnings and the height of the two towers at the water.

## Sources

- [Wikimedia Commons, Portomaso](https://commons.wikimedia.org/wiki/Category:Portomaso), looked at only; nothing from the photographs is in the game
- The gate: "Vjal Portomaso - Entrance to Portomaso Marina 01" and "02" (Txllxt TxllxT, 2017, CC BY-SA 4.0) and the series "Hilton + Portomaso Marina" (2014, CC BY-SA 3.0) in the same category
- [OpenStreetMap](https://www.openstreetmap.org/copyright), and the Planning Authority's aerial photo, terrain and surface models of 2018 (credits in `public/world/malta/credits.txt`)
- Laguna: [Danda](https://danda.com.mt/my-projects-collection/laguna), [Frank Salt](https://franksalt.com.mt/developments/portomaso-laguna)
