// Fifty selected places, grouped geographically. Arrival and focus are
// separate so that a building or a bay can be seen from open ground.
"use strict";
const maltaGuide = (() => {
  const places=[];
  function add(area,rows) {
    for(const [id,name,x,z,tx,tz,el,about] of rows)
      places.push({id,name,x,z,tx,tz,el,area,about:area+" · "+about});
  }
  add("Sliema & St Julian’s",[
    ["point","The Point Shopping Mall",42586,21406,42568.4,21389.2,-.17,"Walk under the limestone arcade or fly up to the rooftop football pitch."],
    ["mercury","Mercury Tower",40615,19596,40591.45,19644.75,-.54,"Look above Mercury House for the twisting white ribs."],
    ["portomaso","Portomaso Business Tower",40847,19718,40882,19740,-.58,"Follow the terraces to the marina."],
    ["paceville","Paceville",40577.8,19527.4,40610,19564,-.078,"Follow St George’s Road to the piazza or turn around for Santa Rita Steps."],
    ["spinola","Spinola Bay",40849,20044,40918,20128,.04,"Face the boats from the curving waterfront."],
    ["balluta","Balluta Bay",41025,20601,41074,20486,0,"Look across the inlet from the southern promenade."],
    ["georges","St George’s Bay",40488,19342,40565,19274,.04,"Walk from the edge of Paceville to the beach."],
    ["manoel","Fort Manoel",42017,21899,42044,21862,-.08,"Explore the eastern end of Manoel Island."],
  ]);
  add("Valletta & Grand Harbour",[
    ["valletta","Valletta · St John’s Co-Cathedral",42663.3,22492.2,42685.25,22475.1,-.328,"Face the twin bell towers from St John’s Square."],
    ["ursula","St Ursula Street",42977.6,22462.9,42967,22471.2,-.13,"Look up at the painted timber balconies."],
    ["triton","Triton Fountain",42337,22674,42316,22687,-.09,"Look back across the fountain towards Floriana."],
    ["citygate","Valletta City Gate",42391,22670,42416,22651,-.12,"Cross the bridge into Valletta."],
    ["upper","Upper Barrakka Gardens",42645,22747,42675,22793,.01,"Look towards the Saluting Battery and the Three Cities."],
    ["lower","Lower Barrakka Gardens",43131,22488,43153,22479,-.07,"Follow the garden paths towards the harbour."],
    ["elmo","Fort St Elmo",43227,22213,43261,22188,-.1,"Explore the tip of the Valletta peninsula."],
    ["rocca","Casa Rocca Piccola",42946,22236,42951,22222,-.16,"Find the palace frontage on Republic Street."],
    ["birgu","Birgu · Fort St Angelo",43253,23127,43215,23089,-.11,"Follow the end of the old harbour peninsula."],
    ["gardjola","Gardjola Gardens",42857,23272,42842,23254,.02,"Look across the water from Senglea."],
    ["rinella","Fort Rinella",44436,22911,44409,22890,-.06,"Explore the battery above the Kalkara coast."],
  ]);
  add("Central & southern Malta",[
    ["mosta","Mosta Rotunda",34898,21148,34878,21087.5,-.4,"Stand in the square below the great dome."],
    ["mdina","Mdina Gate",32854,23915,32865.5,23886,-.14,"Approach the gate from the bridge."],
    ["mdinaduomo","St Paul’s Cathedral",32878,23713,32916,23704,-.26,"Stand in Mdina’s cathedral square."],
    ["catacombs","St Paul’s Catacombs",32338,24373,32330,24347,0,"Explore the Rabat entrance area above the tombs."],
    ["anton","San Anton Gardens",36919,22640,36900,22610,0,"Walk through the gardens in Attard."],
    ["dingli","Dingli Cliffs",30562,27409,30403,27526,.09,"Face the open sea from the high western coast."],
    ["grotto","Blue Grotto viewpoint",37548,31107,37650,30939,.06,"View the shoreline from above the inlet."],
    ["qim","Ħaġar Qim",36376,30257,36344,30229,-.08,"Walk towards the covered limestone site."],
    ["mnajdra","Mnajdra",35859,30368,35825,30338,-.08,"Approach the coastal temple complex."],
    ["tarxien","Tarxien Temples",42621,25649,42652,25621,-.06,"Explore the sheltered archaeological site."],
    ["hypogeum","Ħal Saflieni Hypogeum",42196,25579,42201,25575,-.09,"Visit the street above the underground chambers."],
    ["dalam","Għar Dalam",44062,29307,44100,29252,0,"Explore the valley above the cave."],
    ["marsaxlokk","Marsaxlokk",45539,28425,45578,28507,.045,"Look for painted fishing boats along the quay."],
    ["peters","St Peter’s Pool",47181,29633,47213,29631,.09,"Look out over the rock shelves at Delimara."],
  ]);
  add("Northern Malta",[
    ["golden","Golden Bay",27574,18450,27478,18541,.03,"Walk towards the sand at the end of the valley."],
    ["tuffieha","Għajn Tuffieħa Bay",27555,18997,27464,18948,.03,"Look along the bay towards the headland."],
    ["popeye","Popeye Village viewpoint",27234,15551,27344,15426,.09,"Look across Anchor Bay towards the village."],
    ["mellieha","Mellieħa Bay",28268,14780,28472,14506,.04,"Explore the long beach at Għadira."],
    ["redtower","St Agatha’s Red Tower",27408,13942,27395,13911,-.18,"Look up at the four red corner towers."],
    ["paradise","Paradise Bay",26458,13106,26414,12999,.1,"Explore the small cove near Ċirkewwa."],
    ["aquarium","Malta National Aquarium",34687,15708,34642,15694,-.09,"Walk the Qawra headland."],
  ]);
  add("Gozo & Comino",[
    ["gozo","Gozo · Cittadella",18066,5986,18103,5967,-.19,"Start in the cathedral square at Victoria."],
    ["pinu","Ta’ Pinu Basilica",15876,4289,15855,4229,-.19,"Face the pilgrimage church from the forecourt."],
    ["xewkija","Xewkija Rotunda",20014,7536,20011,7588,-.28,"Look up at the rotunda’s dome."],
    ["ggantija","Ġgantija Temples",20745,5902,20765,5878,-.05,"Walk towards the megaliths at Xagħra."],
    ["kola","Ta’ Kola Windmill",20517,5593,20535,5571,-.22,"Look for the sails above the village roofs."],
    ["ramla","Ramla Bay",22094,4271,22056,4135,.02,"Face Gozo’s red-sand shore."],
    ["xlendi","Xlendi Bay",16077,7767,15970,7783,.03,"Follow the inlet past the waterfront."],
    ["dwejra","Dwejra Tower",13764,5627,13789,5607,-.1,"Look towards the watchtower above Dwejra Bay."],
    ["comino","Blue Lagoon · Comino",25875,9555,25679,9431,.04,"Look towards Cominotto across the lagoon."],
    ["marytower","St Mary’s Tower",26210,10384,26215,10337,-.13,"Approach the watchtower on Comino."],
  ]);
  return places;
})();
