// Each day's plan from the trip plan page, shortened. Times assume last January's hours.
// Step: start hour (24h, for "what's now"), time label, what, linked items (r = ride id, s: = show, f: = food), park.
const STEPS={
"2027-01-14":[
 [19,"7:00 PM","At the Epic gate, only if you're both here by then",[],"epic"],
 [19.1,"7:15","Battle at the Ministry",["r14687"],"epic"],
 [20.5,"8:30","Yoshi's Adventure or Monsters Unchained",["r14689","r14694"],"epic"],
 [21,"Close","Celestial Goodnight if it runs",["s:Universal Celestial Goodnight"],"epic"]],
"2027-01-15":[
 [8.25,"8:15 AM","At the Epic gate for early entry",[],"epic"],
 [9,"9:00","Mine-Cart Madness, Mario Kart, Yoshi's Adventure back to back",["r14686","r14683","r14689"],"epic"],
 [10,"10 to noon","Battle at the Ministry, Monsters Unchained, early lunch at Toadstool Cafe",["r14687","r14694","f:toadstool"],"epic"],
 [12,"Noon to 5","Second rides of favorites; The Untrainable Dragon and Le Cirque Arcanus; mac and cheese cones at Hooligan's",["s:The Untrainable Dragon","s:Le Cirque Arcanus","f:hooligans"],"epic"],
 [17,"5 to close","Dinner at Atlantic or The Blue Dragon; Celestial Goodnight",["f:atlantic","f:bluedragon","s:Universal Celestial Goodnight"],"epic"]],
"2027-01-16":[
 [7.5,"7:30 AM","At the Islands gate",[],"ioa"],
 [8,"Early hour","Hagrid's first, then Forbidden Journey",["r6682","r5992"],"ioa"],
 [9,"9:00","Skull Island: Reign of Kong, then Spider-Man",["r6017","r5985"],"ioa"],
 [10.25,"10:15","Hogwarts Express to Studios, Diagon Alley, Gringotts",["r6015","r6014"],"usf"],
 [11,"11:00","Men in Black, Simpsons, E.T. back to back",["r5996","r6005","r5990"],"usf"],
 [12,"Noon to 2","Lunch at Leaky Cauldron; Bourne Stuntacular",["f:leaky","s:The Bourne Stuntacular"],"usf"],
 [14,"2 to 5","Transformers, Revenge of the Mummy, Minion Mayhem, or a hotel break",["r6006","r6000","r5984"],"usf"],
 [17,"5 to close","Villain-Con, favorites again, Hogwarts Express back to Islands",["r12107","r6016"],"usf"]],
"2027-01-17":[
 [9.5,"9:30 AM","At the Studios gate",[],"usf"],
 [10,"Opening","Anything missed Saturday, or Mummy and Transformers again",["r6000","r6006"],"usf"],
 [11,"Late morning","Hogwarts Express to Islands; favorites again",["r6016"],"ioa"],
 [13,"Midday","Hotel break or CityWalk",[],"ioa"],
 [16,"4 to close","Repeats; tater tots at Green Eggs and Ham Cafe; Minion Mayhem",["f:greeneggs","r5984"],"ioa"]],
"2027-01-18":[
 [8.25,"8:15 AM","At the Epic gate for early entry",[],"epic"],
 [9,"9:00","Battle at the Ministry first",["r14687"],"epic"],
 [9.75,"9:45","Mario Kart or Mine-Cart again if the wait fits before 10, otherwise Yoshi's Adventure",["r14683","r14686","r14689"],"epic"],
 [10,"10 to noon","Monsters Unchained; butterbeer crepe at Cafe L'air de la Sirene",["r14694","f:sirene"],"epic"],
 [12.5,"Afternoon","Shows, Celestial Park, souvenirs",["s:The Untrainable Dragon","s:Le Cirque Arcanus"],"epic"],
 [17,"Evening","Last rides of favorites, then pack",[],"epic"]]};
