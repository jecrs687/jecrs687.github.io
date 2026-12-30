# Streets in St Julian’s, Swieqi and Valletta

Choose **Map → Malta → Find a street**. The street selector groups names by council. Choosing one zooms the street map to a single pin. Set a walking waypoint or choose **Travel**. Use the same selector to visit another street. A fresh link such as `/#street-valletta-319289179` opens Prince Alfred’s Court. As with the guide, a reload after ordinary travel starts the game in Paceville.

## Coverage

| Council | Named streets and paths | Unnamed ways in source | Route notes |
| --- | ---: | ---: | --- |
| St Julian’s | 143 | 295 | [Paceville](ST-JULIANS-PACEVILLE.md), [Spinola and Balluta](ST-JULIANS-BAYS.md) |
| Swieqi | 168 | 150 | [Triq il-Qasam and Triq is-Swieqi](MALTA-SWIEQI.md) |
| Valletta | 89 | 290 | [Republic, Strait and St Ursula streets](MALTA-VALLETTA.md) |

These are counts from one map extract. Each distinct name inside a council gets a single destination on its longest mapped segment. A name may cover several disconnected segments. The estimated length sums those segments. A street crossing a boundary can appear under both councils. Unnamed ways have no selector entry. The building layer, street map and street names have different coverage. A named path can lack detailed paving or have a nearby car or wall that causes the arrival to move slightly.

The [independent review](STREET-SCORES.md) gives scores for matched locations and records where no comparison was possible. [Malta landmark scores and the two roads](MALTA-SCORES.md) describe an earlier set of captures. The 400 camera checks cover one position per name. A successful render or arrival carries no photographic score.

## Street details

- [Vjal Portomaso](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9206501,14.4918877&heading=108&pitch=0) has a double yellow edge, bollards and palms along the residential frontage. The curved glass and terraces by [Church Street](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9216071,14.4915795&heading=48&pitch=0) use an estimated profile.
- The [Dragonara waterfront](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9258665,14.4903912&heading=256&pitch=0) has a raised walk, blue rail, red top bar, curved lamps and a rock cutting. The hotel corner, arcade, terrace and gate are estimates. The sea level, slope and intervening buildings differ from the references.
- The [Grandmaster’s Palace courtyards](https://timesofmalta.com/article/one-world-protecting-the-most-significant-buildings-monuments-and.246495) use the two interior rings in the OpenStreetMap palace polygon. The compressed base map retains only exterior rings. The game splits the palace into wings with two open passages. The dark gallery over the arch and planting draw on [Prince Alfred’s Court](https://commons.wikimedia.org/wiki/File:Grandmaster%27s_Palace,_Prince_Alfred%27s_Court.jpg). The gate positions, planting and heights are estimates. The clock and Neptune monument remain to be modelled.
- The extract includes 733 named venue points. Close to the player, the game matches eligible points to exposed walls facing a road. It rejects party walls, overlapping signs, distant points and selected hand-built façades. A label does not establish a current tenant or a measured entrance. Nothing in the game depends on a live Street View, Maps or venue service.

## Rebuilding the layer

Use the same [Geofabrik Malta extract](https://download.geofabrik.de/europe/malta.html) as the [regional atlas](WORLD.md#rebuilding-the-malta-data). Download the [Local Councils Units and Boundaries](https://portal.data.gov.mt/dataset/local-councils-units-and-boundaries) [WFS features](https://haleconnect.com/ows/services/org.1261.27899a9f-4361-4e9c-a73e-148512500919_wfs?SERVICE=WFS&REQUEST=GetFeature&VERSION=2.0.0&TYPENAMES=au:AdministrativeUnit&outputFormat=application%2Fgeo%2Bjson) as `councils.geojson`. The script expects longitude then latitude and the council codes MT01252, MT01260 and MT01101. Use Python 3.10 or newer with osmium and Shapely 2.

```sh
python3 tools/build-malta-districts.py malta.pbf councils.geojson
```

Bump the districts request version in `malta.js` when replacing the data. The [credits](../public/world/malta/credits.txt) accompany the derived layer.

## Repeatable render checks

With Vite running and a Playwright Browser available, call `districtReview(browser, url)` from [review-malta-districts.mjs](../tools/review-malta-districts.mjs). It opens muted game contexts, waits for terrain streaming, captures 16 cameras per sheet and checks the sheet dimensions. The local gallery in `.playwright-mcp/malta-streets.html` filters by street or town. Open a panorama link manually to check the street, date and camera direction. A provider may return a shop interior, adjacent lane or more recent view. Images used for comparison stay outside the published game.
