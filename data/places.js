// Where things are (latitude, longitude), from ThemeParks.wiki's park listings, read Dec 13, 2026.
// Used only on the phone to work out walking times; your location is never sent anywhere.
const GEO={
// Studios
6006:[28.47669,-81.46856],5984:[28.475428,-81.467926],12107:[28.475647,-81.467967],6018:[28.475881,-81.469363],6000:[28.4766,-81.46954],
6014:[28.479719,-81.469922],6016:[28.479079,-81.46944],13100:[28.47964,-81.46973],5996:[28.480441,-81.468043],6005:[28.479604,-81.467788],
5995:[28.479352,-81.467877],13605:[28.478515,-81.466386],5990:[28.477951,-81.467092],
// Islands
5985:[28.470546,-81.469852],6004:[28.471195,-81.468946],5988:[28.470678,-81.469502],6003:[28.471007,-81.468794],5989:[28.469502,-81.4715],
5998:[28.470448,-81.471401],6017:[28.469317,-81.473013],8721:[28.471429,-81.472284],5999:[28.470164,-81.472939],5994:[28.470597,-81.473134],
5991:[28.472416,-81.473636],6682:[28.47308,-81.472862],5992:[28.472265,-81.47352],6015:[28.473354,-81.472466],13098:[28.472809,-81.473077],
5987:[28.472969,-81.46928],5997:[28.473197,-81.469351],5986:[28.472913,-81.469544],6001:[28.473011,-81.470178],
// Epic
14683:[28.43875,-81.44783],14686:[28.438084,-81.448769],14689:[28.43904,-81.44817],14682:[28.439046,-81.447956],14694:[28.44035,-81.45029],
14692:[28.43995,-81.45002],14695:[28.44114,-81.44518],14693:[28.44122,-81.44549],14691:[28.44061,-81.44545],14685:[28.44,-81.44511],
14687:[28.4429,-81.44809],14690:[28.441622,-81.447095],14688:[28.44033,-81.44805],
// Shows
"The Untrainable Dragon":[28.44004,-81.44463],"Le Cirque Arcanus":[28.44284,-81.44758],"Meet Mario and Luigi":[28.43913,-81.44807],
"Universal Celestial Goodnight":[28.44085,-81.448057],"The Bourne Stuntacular":[28.475976,-81.466979],"Universal Horror Make-Up Show":[28.47684,-81.46732],
"The Blues Brothers Show":[28.47684,-81.46916],"Celestina Warbeck and the Banshees":[28.479902,-81.469456],"Frog Choir":[28.472635,-81.473392],
"Triwizard Spirit Rally":[28.472599,-81.473455],"Raptor Encounter":[28.471295,-81.4734],"Oh! The Stories You'll Hear":[28.472832,-81.470538],
// Food
toadstool:[28.43909,-81.447962],hooligans:[28.44116,-81.44579],sirene:[28.44256,-81.44763],atlantic:[28.439235,-81.447042],bluedragon:[28.4413,-81.44916],
greeneggs:[28.472545,-81.469835],leaky:[28.479469,-81.469505],florean:[28.479613,-81.469838],
croissant:[28.4720401,-81.4691014],mythos:[28.472533,-81.4714996],confisco:[28.471974,-81.469461],docsugrue:[28.472533,-81.4714996],
threebroom:[28.472888,-81.472737],honeydukes:[28.472824,-81.472859],lombards:[28.478761,-81.469118],louies:[28.477319,-81.469143],
minioncafe:[28.4759307,-81.4684898],crepes:[28.47731,-81.46781],taxi:[28.479407,-81.469107],pizzamoon:[28.439808,-81.448275],
oakstar:[28.44028,-81.44905],gobelet:[28.442608,-81.447245],meadhall:[28.44074,-81.44534],dkfloat:[28.43835,-81.44875],
frostymoon:[28.44058,-81.448773],burningblade:[28.439803,-81.450537],bbcart:[28.44284,-81.447795],
// Shows and walk-arounds added from the ratings page
beedle:[28.479921,-81.469499],cinesational:[28.47713,-81.46824],diagon:[28.4796,-81.4697],hogsmeade:[28.4729,-81.4728]};
// Food and drink: ratings-page id, park ("cw" is CityWalk), land, meal or snack, map spot, note from your trip plan
const FOOD=[
["toadstool","epic","SN","meal","toadstool","Book a time in the Universal app"],["maccone","epic","IB","snack","hooligans",""],
["crepe","epic","MM","snack","sirene",""],["atlantic","epic","CP","meal","atlantic","Book a table in the Universal app"],
["bluedragon","epic","CP","meal","bluedragon",""],["pizzamoon","epic","CP","meal","pizzamoon",""],["oakstar","epic","CP","meal","oakstar",""],
["gobelet","epic","MM","meal","gobelet",""],["meadhall","epic","IB","meal","meadhall",""],["dkfloat","epic","SN","snack","dkfloat",""],
["frostymoon","epic","CP","snack","frostymoon",""],["burningblade","epic","DU","meal","burningblade",""],
["butterbeer","epic","MM","snack","bbcart","Also sold in Diagon Alley and Hogsmeade"],
["tots","ioa","SL","snack","greeneggs",""],["croissant","ioa","PE","snack","croissant",""],["mythos","ioa","LC","meal","mythos",""],
["confisco","ioa","PE","meal","confisco",""],["docsugrue","ioa","LC","meal","docsugrue",""],["threebroom","ioa","HM","meal","threebroom",""],
["honeydukes","ioa","HM","snack","honeydukes",""],["butterbeer","ioa","HM","snack","threebroom","Also sold in Diagon Alley and the Ministry of Magic"],
["leaky","usf","DA","meal","leaky",""],["florean","usf","DA","snack","florean",""],["taxi","usf","DA","meal","taxi",""],
["lombards","usf","SF","meal","lombards",""],["louies","usf","NY","meal","louies",""],["minioncafe","usf","ML","meal","minioncafe",""],
["crepes","usf","HW","snack","crepes",""],["butterbeer","usf","DA","snack","leaky","Also sold in Hogsmeade and the Ministry of Magic"],
["toothsome","cw","","meal","",""],["voodoo","cw","","snack","",""],["bigfire","cw","","meal","",""],["antojitos","cw","","meal","",""],["breadbox","cw","","meal","",""]
].map(a=>({cat:a[0],key:"f:"+a[0]+(a[0]=="butterbeer"?":"+a[1]:""),park:a[1],land:a[2],meal:a[3]=="meal",geo:GEO[a[4]]||null,note:a[5],dur:a[3]=="meal"?45:15}));
// Walk-arounds and shows that only the ratings page lists
const EXTRA=[
{key:"x:diagon",cat:"diagon",type:"see",park:"usf",land:"DA",n:"Diagon Alley walk-through",dur:30,geo:GEO.diagon},
{key:"x:hogsmeade",cat:"hogsmeade",type:"see",park:"ioa",land:"HM",n:"Hogsmeade walk-through",dur:30,geo:GEO.hogsmeade}];

