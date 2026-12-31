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
    ["mercury","Mercury Tower",40615,19596,40591.45,19644.75,-.625,"Look above Mercury House for the twisting white ribs."],
    ["portomaso","Portomaso Business Tower",40907,19779,40868,19757,-.55,"Look up at the glass tower from the forecourt of the hotel. The marina lies down the steps behind you."],
    ["paceville","Paceville",40577.8,19527.4,40610,19564,-.078,"Dance crowds gather on St George’s Road at night. Turn around for Santa Rita Steps."],
    ["spinola","Spinola Bay",40706.6,20090,40716,20008,-.023,"Fishing boats lie below the café arches. The upside-down LOVE letters stand to your left."],
    ["balluta","Balluta Bay",41085,20561,41105,20570,-.49,"Face the two spires of the Carmelite church."],
    ["georges","St George’s Bay",40471,19354,40488,19342,.093,"Walk from the edge of Paceville to the beach."],
    ["manoel","Fort Manoel",42055,21869,42029,21852,-.175,"Walk across the parade ground to the chapel."],
  ]);
  add("Valletta & Grand Harbour",[
    ["valletta","Valletta · St John’s Co-Cathedral",42663.3,22492.2,42685.25,22475.1,-.328,"Face the twin bell towers from St John’s Square."],
    ["ursula","St Ursula Street",42977.6,22462.9,42967,22471.2,-.13,"Look up at the painted timber balconies."],
    ["triton","Triton Fountain",42302.35,22697.85,42316.3,22686.4,-.117,"Find the kneeling Triton between the two seated figures."],
    ["citygate","Valletta City Gate",42372,22642,42394,22626,-.145,"Cross the bridge into Valletta."],
    ["upper","Upper Barrakka Gardens",42664,22786,42682,22790,-.065,"Walk up to the arches for a view over the Saluting Battery."],
    ["lower","Lower Barrakka Gardens",43126,22487,43153,22479,-.105,"Follow the garden paths towards the harbour."],
    ["elmo","Fort St Elmo",43224,22067,43229.5,22046,-.03,"Explore the tip of the Valletta peninsula."],
    ["rocca","Casa Rocca Piccola",42937,22215,42945,22214,-.34,"Find the palace frontage on Republic Street."],
    ["birgu","Birgu · Fort St Angelo",43249,23132,43244,23117,-.165,"Follow the end of the old harbour peninsula."],
    ["gardjola","Gardjola Gardens",42837,23241,42829,23231,-.14,"Look across the water from Senglea."],
    ["rinella","Fort Rinella",44494.2,22854.6,44499.2,22843,-.1,"Walk round the gun above the Kalkara coast."],
  ]);
  add("Central & southern Malta",[
    ["mosta","Mosta Rotunda",34898,21148,34878,21087.5,-.365,"Stand in the square below the great dome."],
    ["mdina","Mdina Gate",32854,23915,32865.5,23886,-.14,"Approach the gate from the bridge."],
    ["mdinaduomo","St Paul’s Cathedral",32859,23717,32893.1,23711.65,-.30,"Stand in Mdina’s cathedral square."],
    ["catacombs","St Paul’s Catacombs",32334,24359,32330,24347,0,"Explore the Rabat entrance area above the tombs."],
    ["anton","San Anton Gardens",36919,22640,36900,22610,0,"Walk through the gardens in Attard."],
    ["dingli","Dingli Cliffs",30646.4,27317,30520,27248,.3,"Face the open sea from the high western coast."],
    ["grotto","Blue Grotto viewpoint",37719.6,30849.2,37654,30940,.5,"View the shoreline from above the inlet."],
    ["qim","Ħaġar Qim",36360.9,30246.4,36351.6,30237.4,-.08,"Walk towards the covered limestone site."],
    ["mnajdra","Mnajdra",35850,30343.5,35835,30340,-.08,"Approach the coastal temple complex."],
    ["tarxien","Tarxien Temples",42657,25644,42651,25634,-.08,"Explore the sheltered archaeological site."],
    ["hypogeum","Ħal Saflieni Hypogeum",42177.5,25573.8,42181,25575,-.274,"Visit the street above the underground chambers."],
    ["dalam","Għar Dalam",44062,29307,44100,29252,0,"Explore the valley above the cave."],
    ["marsaxlokk","Marsaxlokk",45583,28870,45598,28866,.166,"Look for painted fishing boats along the quay."],
    ["peters","St Peter’s Pool",47168.4,29625.6,47192,29644,.29,"Look out over the rock shelves at Delimara."],
  ]);
  add("Northern Malta",[
    ["golden","Golden Bay",27553,18454,27524,18452,.115,"Walk towards the sand at the end of the valley."],
    ["tuffieha","Għajn Tuffieħa Bay",27591,18974,27531,19031,.04,"Look along the bay towards the headland."],
    ["popeye","Popeye Village viewpoint",27261,15557.6,27268,15452,.24,"Look across Anchor Bay towards the village."],
    ["mellieha","Mellieħa Bay",28268,14780,28472,14506,.04,"Explore the long beach at Għadira."],
    ["redtower","St Agatha’s Red Tower",27408,13942,27395,13911,-.18,"Look up at the four red corner towers."],
    ["paradise","Paradise Bay",26451,13118,26416,13105,.09,"Explore the small cove near Ċirkewwa."],
    ["aquarium","Malta National Aquarium",34687,15708,34642,15694,-.105,"Walk the Qawra headland."],
  ]);
  add("Gozo & Comino",[
    ["gozo","Gozo · Cittadella",18060,5991,18083,5982,-.34,"Start in the cathedral square at Victoria."],
    ["pinu","Ta’ Pinu Basilica",15898,4273,15873,4239,-.35,"Face the pilgrimage church from the forecourt."],
    ["xewkija","Xewkija Rotunda",20011,7510,20011,7588,-.44,"Look up at the rotunda’s dome."],
    ["ggantija","Ġgantija Temples",20745,5902,20765,5878,-.05,"Walk towards the megaliths at Xagħra."],
    ["kola","Ta’ Kola Windmill",20543,5601,20535,5571,-.22,"Look for the sails above the village roofs."],
    ["ramla","Ramla Bay",22094,4271,22056,4135,.02,"Face Gozo’s red-sand shore."],
    ["xlendi","Xlendi Bay",16080,7766,16044,7748,.065,"Follow the inlet past the waterfront."],
    ["dwejra","Dwejra Tower",13764,5627,13789,5607,-.1,"Look towards the watchtower above Dwejra Bay."],
    ["comino","Blue Lagoon · Comino",25709,9466,25642,9440,.04,"Look towards Cominotto across the lagoon."],
    ["marytower","St Mary’s Tower",26210,10384,26215,10337,-.13,"Approach the watchtower on Comino."],
  ]);
  return places;
})();
