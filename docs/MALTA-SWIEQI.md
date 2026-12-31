# Swieqi street review

The walk follows Triq il-Qasam towards the south-east, with additional views of Triq is-Swieqi. I used the resolved Street View positions below. These are contributed panoramas, with possible offsets in the map position and compass. Pitch was 0°. The private reference files in `.playwright-mcp` use `world-swieref-<id>.png`. No Street View artwork is part of the game.

## Triq il-Qasam

All seven stations were photographed by Leonardo Baggini in August 2023. The game coordinates are metres east and south in the local Malta grid.

| ID | Google Maps position | Heading | Game position |
| --- | --- | --- | --- |
| q4 | [35.9216664, 14.4788805](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9216664,14.4788805&heading=156&pitch=0) | 156° | 39665, 19795 |
| q42 | [35.9215022, 14.4789814](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9215022,14.4789814&heading=160&pitch=0) | 160° | 39674, 19813 |
| q43 | [35.9212541, 14.4791155](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9212541,14.4791155&heading=160&pitch=0) | 160° | 39686, 19841 |
| q44 | [35.9210808, 14.4792038](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9210808,14.4792038&heading=160&pitch=0) | 160° | 39694, 19860 |
| q45 | [35.9207415, 14.479392](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9207415,14.479392&heading=160&pitch=0) | 160° | 39711, 19898 |
| q46 | [35.9204058, 14.4795784](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9204058,14.4795784&heading=160&pitch=0) | 160° | 39728, 19935 |
| q47 | [35.9201416, 14.4796869](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9201416,14.4796869&heading=160&pitch=0) | 160° | 39738, 19964 |

The first station also provided `junction` at 333°, `lane` at 55° and `corner` at 232°. The junction and two sides of the road show where the generic map had missed a row of homes. The model adds 15 separate street façades with steps and partly submerged garages, sets five opposing walls back from the kerb, and follows the street with parking, service poles, cables, garden walls and trees. The thin scaffold and bins refer to the construction visible near q45. The last few stations show a patched gable overlooking a planting niche and high boundary wall.

## Triq is-Swieqi

The [shops near the crossing](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.9204952,14.4845088&heading=144&pitch=0) appear at 35.9204952, 14.4845088 in Malta Streets panoramas from April 2015. The views are `s5` at 48°, `shopfront` at 144°, `shopnorth` at 331° and `shopwest` at 236°. The game adds an ochre canopy and two produce racks. The shopfront comparison uses 40172, 19922 in game.

## The other streets

Houses in the rest of Swieqi follow types seen in openly licensed photographs: arched loggias with stone balusters, bowed iron balconies, long balustraded balconies, stepped doors, garages, parapets and roof rooms (`suburbs` in `malta/streets/facades.js`). Front walls are low, with balusters, railings or plain stone, capped piers and globe lamps (`villa` in `malta/streets/furniture.js`). The type is chosen by plot. It is not a record of the individual house. [Photo coverage](MALTA-PHOTOS.md) lists the streets without any open photograph.

## Limits

The panorama positions do not line up precisely with the road centrelines. The crossing is nearer the camera in game at q42, where the mapped crossing position takes precedence. Vehicle spacing, overhead services, the garden and works are estimates. The 2015 storefront and 2023 scaffolding may have changed. New terraces have exterior walls and collision volumes. The underlying map still lacks individual parcels and the full roof outlines. These stations cover two streets and do not establish accuracy throughout Swieqi.
