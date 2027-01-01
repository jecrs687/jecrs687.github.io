# Mercury Tower

`malta/st-julians/mercury-tower.js` draws the tower from the square to the roof. `malta/st-julians/mercury.js` draws the squares, steps, shops, hotel and the forecourt north of Mercury House. `malta/st-julians/piazza.js` draws Mercury House itself. See it at `/#mercury`.

## The tower

| Part | What it follows |
| --- | --- |
| Place, angle and size of the lower block, the piers and the walkway through the ground floor | Ground-floor plan in the [Tenants Design Manual](https://corporate.mercury.com.mt/assets/img/2022/11/31133946/Mercury-Towers-Tenants-Design-Manual.pdf), laid over the 2018 aerial photo of the Planning Authority Malta (CC BY 4.0) |
| Turn of the upper block: 12° | The same manual |
| Total height: 122 m | [Skyscraper Center](https://www.skyscrapercenter.com/building/mercury-tower/33735) |
| Twist: ribs that meet in one point at each corner, the broad sweep on the long sides, the terrace with a pool | Photographs of 2024 and 2025 |
| Balconies, glass guards, panel joints, light lines in the ribs | Photographs of January 2025 and January 2026 |
| Roof: fins, glass guards, pool, sun deck, parasols, round platform at the corner | Photographs of 2024 and 2025 |

Estimates: depths of balconies and ribs, every height between the foot and the roof, the plan of the roof house, colours, furniture and which windows are lit.

## Around it

| Part | What it follows |
| --- | --- |
| Outlines of the squares, shops and hotel | The same plan and aerial photo. They replace the outlines of OpenStreetMap, which lie several metres off |
| Steps from St George's Road, broad stair to the upper square, glass front of the mall, lift houses | Plan, and photographs of April 2024 and June 2025 |
| Steps behind the tower, narrow stair between the hotel and the shops | Plan; their number of steps is an estimate |
| White shell, taxi kiosk with cash machine, palm and the grey bar on the roof of Mercury House | Photograph of November 2025; sizes are estimates |

## How it is built

- `at(face, s, y, out)` gives a point on the skin. It moves every point from the lower block to the upper one between 41 and 52 m, and rolls the skin over the edge of the roof. Ribs, glass, joints and balconies all use it, so they bend together.
- `outlines` replaces the map's outlines of the tower, Mercury House and the bank before the tile is drawn (`prepare` in `malta/sights/sites.js`).
- `solids` has the shapes that stop or carry Emma. The passage stays open, and he can stand on the terrace, the roof and the sun deck.
- The paper plane race starts on the sun deck. Check `start` in `game/races.js` after changing the roof.

## Photographs compared by eye

None is used in the game.

- [Mercury Tower, June 2025](https://commons.wikimedia.org/wiki/File:Mercury_Tower_(06-2025)_-_02.jpg), and numbers 01 to 06 of the set, Flibust1er, CC BY 4.0
- [From a drone, September 2024](https://commons.wikimedia.org/wiki/File:Mercury_Tower_seen_from_a_drone.jpg), Marco Del Torchio 95, CC0
- [The tower and the squares, April 2024](https://commons.wikimedia.org/wiki/File:Mercury_Tower.jpg), Jaakko.kulta, CC0
- [At night, January 2026](https://commons.wikimedia.org/wiki/File:Mercury_Tower,_Paceville.jpg), Stefar70, CC BY-SA 4.0
- Wikimedia Commons, "Rooftop Pool of the Mercury Tower in Malta at Night", September 2024, CC BY 4.0
- [Fibre cement cladding, January 2025](https://commons.wikimedia.org/wiki/File:Fiber_Cement_cladding_on_Mercury_Tower.jpg), Marcin Floryan, CC BY-SA 4.0
- Wikimedia Commons, "St. Julian's, Malta u studenom 2025", CC0
- [Mercury House, 2023](https://www.flickr.com/photos/91124353@N05/53043023710), sky_hlv, CC BY 2.0
