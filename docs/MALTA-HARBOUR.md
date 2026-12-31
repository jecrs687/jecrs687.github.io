# Malta waterfront landmarks

`public/world/malta/sights/harbour.js` adds scenery for twelve guide stops. Locations use the east and south metre coordinates in `malta/stops.js` and the building outlines decoded from the Malta atlas. The links below document visual references. No photographs or extra sign textures are shipped with these models.

Mapped buildings are solid like every house ([how the map is built](MALTA.md#how-the-map-is-built)). Curtain walls and gate openings that the map lacks have solids of their own, whose heights follow the terrain in short spans. Historic sites show exterior landmarks, with approximate footprints for missing walls and no underground rooms.

The coarse elevation grid blends some paved areas into adjacent hills. The parade ground, the gate of St Angelo, Balluta church and the Spinola waterfront use local terraces blended into the surrounding terrain. St George’s beach slopes towards the water. These grades are estimates. The shoreline still follows the Malta atlas.

The arrival at Balluta sits inland from the quay so the camera clears the shore. The church has a layered rose window, framed portal and louvres below the spires. The Senglea lookout and approach share a terrace. The three harbour gates have stone crests and a folded flag. The crests suggest the stonework without reproducing individual coats of arms.

On the waterfront, the Spinola letters have deeper strokes, striated end piers and a timber apron. The beach floats, café furniture, Paceville sign fittings, Mercury House fanlights and tower glazing use estimated colours and spacing. The lights and window occupancy are illustrative.

## The Point (`point`)

Arcade railings and café seating with canvas parasols flank the open route in [Pjazza Tigné](https://tignepoint.com/pjazza-tigne/). Dark paving and metal drainage slots run along the arcade. Trees in planters flank the entrance. The café placements and paving dimensions are illustrative. [Visual reference](https://commons.wikimedia.org/wiki/File:Malta_-_Sliema_-_Tign%C3%A9_Point_-_Pjazza_Tign%C3%A9%2BThe_Point_01_ies.jpg).

## Mercury Tower (`mercury`)

The north-facing Mercury House frontage adds pilasters, arched openings and a pediment in front of the old wing. The bay spacing and relief are estimates. The tower follows the [published twelve-degree rotation above the ninth floor](https://propertymalta.org/wp-content/uploads/2019/10/MPA_2019_Digiedition_lowspreads.pdf#page=16). The ribs separate over the recessed transfer floors. The spacing of the split and the proportions of the end balconies are estimates. [Visual reference](https://timesofmalta.com/article/watch-first-phase-malta-tallest-building-mercury-towers-opens.1066521).

## Portomaso Business Tower (`portomaso`)

The tower, the offices beside it, the hotel and the marina are described in [Portomaso](PORTOMASO.md).

## Paceville (`paceville`)

Paired no-entry signs mark the junction. The central strip uses fan-shaped rows of granite setts that follow the street grade. They appear at close range. Festoon lights above the street are an artistic addition. Venue positions still come from the Paceville street model. [Visual reference](https://commons.wikimedia.org/wiki/File:Malta_-_St._Julian%27s_-_Piazza_Paceville_-_St._George%27s_Road.jpg).

## Spinola Bay (`spinola`)

`malta/st-julians/spinola.js` rebuilds the bay from its OpenStreetMap plan and open photographs. A brick quay runs from the LOVE letters along the coast road to the boatyard, with three slipways into the water. Steps climb to the road. Four arches carry the café terrace. San Giuliano and Raffael stand on the next terrace, with low coloured houses, flats and the boathouses farther east. The south side has a sea wall with railings, the block with round green balconies and the older houses beside it. Rowing boats, covered boats, motor boats and luzzus lie on moorings or on stone blocks in the yard.

Heights, colours, house fronts and boats are read from the photographs and remain approximate. The newest open photographs of the whole bay date from 2021. See the [notes and photo credits](ST-JULIANS-BAYS.md#spinola-bay-rebuilt-december-2026).

## Balluta Bay (`balluta`)

A steep nave, stepped buttresses, clustered stone shafts, pinnacles and a twin-spire façade replace the overlapping church outlines. The small benches and rails along the promenade are approximate. The square and the first half of Balluta Buildings stand on level ground. From there the street climbs past the shop terrace at about 13%, and the cut into the hill is nowhere steeper than 17%. The shop fronts step up with it. See the [bay photographs](https://commons.wikimedia.org/wiki/Category:Balluta_Bay_Beach) for the skyline. [Visual reference](https://en.wikipedia.org/wiki/Balluta_Buildings).

## St George’s Bay (`georges`)

Overlapping rows of sunbeds with raised backrests, towels and alternating parasols face the water. A striped lifeguard chair and two offshore sailboats complete the seasonal scenery. The beach is in the list of sand beaches, so it slopes gently into the bay. Dry-land tests determine which sunbed groups appear. [Visual reference](https://malta.com/places/st-georges-bay).

## Fort Manoel (`manoel`)

The central paved area is cleared of a surplus building outline. A chapel with a stepped entrance, rectangular portal, flanking niches and triangular pediment faces the parade ground. The [restoration account](https://www.midimalta.com/en/fort-manoel) informs the layout. A tall western portal and window openings face the two-storey arcade across the chapel façade. The openings are reliefs. [Visual reference](https://commons.wikimedia.org/wiki/File:Fort_Manoel_%28Main_Gate_and_Chapel%29.jpg).

## Fort St Elmo (`elmo`)

The arrival is on the Granaries, the paved square in front of the fort, facing the entrance: two stone piers with ball finials and iron gates in a low loopholed wall, with the ramparts behind (`malta/valletta/valletta.js`). The square has the round stone lids of the underground grain stores. An earlier version had an invented arch about 165 m further south; it has been removed. The defensive ditch and the interior are simplified.

## Fort St Angelo (`birgu`)

The entrance has a stone arch, incised piers, a raised panel, finials and a short handrail. Three ribs span the covered passage. Higher walls define the inner battery. The mapped lane climbs round the point of the fort between the seafront and the battery, clear of both. The real [gate](https://artsandculture.google.com/asset/main-gate-of-fort-st-angelo/MgHYXwX10uJnBg?hl=en) has more elaborate carving. [Visual reference](https://commons.wikimedia.org/wiki/File:Fort_St._Angelo_Gate%2C_Birgu%2C_Malta.01.jpg).

## Gardjola Gardens (`gardjola`)

The square stone guardhouse carries a dome, finial, layered cornice and reliefs inspired by the [eye and ear carvings](https://parksinmalta.mt/park/gardjola-gardens/). The reliefs repeat around the lookout and omit fine sculpture. Ironwork follows the two adjoining walls. [Visual reference](https://commons.wikimedia.org/wiki/File:La_Guardiola%2C_Senglea.jpg).

## Fort Rinella (`rinella`)

`sights/rinella.js` draws the fort at its true place, 130 m north-east of the gate on Triq il-Kanun tal-Mija. The outline comes from OpenStreetMap and the heights from the 2018 laser survey. A cutting leads down to a timber bridge over the ditch and the arched door of 1884. Behind it a passage opens into the sunken yard. A stair climbs from there to the top, and a slope leads to the pit of the Armstrong 100-ton gun. Steps beside the bridge lead out of the ditch.

The gun is ochre, as in photographs of [2024](https://commons.wikimedia.org/wiki/File:100-Ton_Gun,_Rinella_Battery,_Kalkara.jpg) and [2025](https://commons.wikimedia.org/wiki/File:Rinella_100-tone_canon.jpg). The front follows [photographs of 2016](https://commons.wikimedia.org/wiki/File:Entrada_principal_al_Fuerte.jpg), and the two guns beside the drive one of [2026](https://commons.wikimedia.org/wiki/File:Rinella_Battery_seen_from_behind_the_gate,_in_2026.jpg). The rooms along the yard, the passage, the flag and the place of the ticket hut are estimates. The gun does not move.

## Lascaris Bastion and the Barrakka Lift

The map lists the walls below the Upper Barrakka as buildings, which turned them into blocks of flats. `prepare` in `harbour.js` now draws them as bare stone ranges with their measured tops. The lift of 2012 stands in the ditch beside them, 61 m above the sea, with its bridge towards the gardens. It is a view only: nobody can ride it.
