// English place entries, keyed by the original atlas IDs.
export const locations = {
  'hogsmeade-station': {
    name: 'Hogsmeade Station',
    floorLabel: 'Beyond the grounds · Railway terminus',
    summary: 'The Hogwarts Express ends its journey at a small, dark platform. Here the first-years part company with the older pupils.',
    details: [
      'The Hogwarts Express runs from King’s Cross in London to this small, dark platform.',
      'Hagrid calls out to the first-years here. Older pupils walk north-east to the carriages.',
      'A steep, narrow path leads downhill from the station, thick with trees on either side.',
    ],
    bookVsFilm: 'The films of Philosopher’s Stone and Order of the Phoenix show pupils of different ages arriving and boarding the train here.',
    orientation: 'The Black Lake lies due north, the carriage road to the north-east and Hogsmeade to the west, perhaps some distance away.',
  },
  'black-lake-landing': {
    name: 'Black Lake Boat Landing',
    floorLabel: 'Southern grounds · Lakeshore',
    summary: 'At this landing due north of the station, first-years board small boats to cross the lake, no more than four to a boat.',
    details: [
      'At the end of the narrow path the dark lake comes into view. Across the water, Hogwarts rises high above the shore, its spires clustered together and its windows sparkling like stars.',
      'A fleet of small boats waits by the shore. Hagrid allows no more than four people in each and takes a boat to himself.',
      'As the boats glide across the glassy lake, the first-years get their first view of Hogwarts from the water.',
    ],
    orientation: 'Due north of Hogsmeade Station, on the south shore of the Black Lake.',
  },
  'black-lake': {
    name: 'The Black Lake',
    floorLabel: 'Below the cliffs south of the castle',
    summary: 'The vast, dark lake below the southern cliffs is home to a giant squid and a village of merpeople. The Slytherin common room lies beneath the lake.',
    details: [
      'Both Rowling’s sketch and the fan map mark the giant squid. The latter also shows the merpeople’s village, labelled “Mervillage”.',
      'The film plan marks the lake as #27 and places the Slytherin common room (#29) beneath it, as in the books.',
      'The second task of the Triwizard Tournament takes place here. The Durmstrang ship also lies at anchor on the lake.',
    ],
    bookVsFilm: 'In the film Deathly Hallows – Part 2, the trio creep towards the boathouse by way of the landing. The corresponding scene in the book takes place in the Shrieking Shack.',
    orientation: 'Due north of Hogsmeade Station, below the cliff on which the castle stands.',
  },
  'ivy-curtain-boathouse': {
    name: 'Ivy Curtain & Underground Harbour / Boathouse',
    floorLabel: 'Below the cliffs on the north shore',
    summary: 'The first-years duck beneath a curtain of ivy on the cliff face. A dark waterway leads to an underground harbour, where a rocky passage climbs uphill.',
    details: [
      'As the boats near the cliff, Hagrid calls for everyone to duck. They pass through trailing ivy into a wide opening concealed behind it.',
      'The boats follow a pitch-black tunnel beneath the castle to what looks like an underground harbour. The pupils clamber out onto shingle and small pebbles.',
      'By the light of Hagrid’s lamp they climb a passage through the rock, emerging onto the Great Lawn by the castle doors.',
    ],
    bookVsFilm: 'The book describes an underground harbour hidden behind ivy. Deathly Hallows – Part 2 shows a boathouse on the shore (#1 on the film plan) and moves Snape’s death here from the Shrieking Shack.',
    orientation: 'At the foot of the lakeside cliff south of the castle.',
  },
  'carriage-road': {
    name: 'The Carriage Road',
    floorLabel: 'Beyond the grounds · Perimeter wall',
    summary: 'Pupils in their second year and above ride in four-wheeled carriages drawn by Thestrals, following the school wall round to the main gates.',
    details: [
      'The carriages wait north-east of Hogsmeade Station. Only those who have witnessed death can see the Thestrals that pull them.',
      'On Rowling’s sketch, the “Road for carriages” sweeps in a wide arc outside the “Hogwarts Wall”.',
      'The road ends at the main gates, where winged boars stand on stone pillars.',
    ],
    orientation: 'From north-east of the station, round the school wall to the main gates.',
  },
  'main-gates': {
    name: 'Main Front Gates (Winged Boars)',
    floorLabel: 'School boundary · End of the carriage road',
    summary: 'Stone pillars crowned with winged boars flank a pair of imposing wrought-iron gates. Beyond them, a long drive climbs uphill.',
    details: [
      'The stone pillars and their winged boars stand at the end of the carriage road, as seen in the film Half-Blood Prince.',
      'Beyond the gates, the long drive climbs through the grounds past Hagrid’s hut and a succession of turrets and towers to the Great Lawn.',
      'The main gates stand in the school wall. The castle’s oak doors face the lakeside cliff, behind the Great Hall and Entrance Hall on this plan.',
    ],
    bookVsFilm: 'In Half-Blood Prince, Flitwick and Filch check arriving pupils and their luggage here. The fan map also marks a gatehouse to the west.',
    orientation: 'At the end of the carriage road, at the top of Rowling’s sketch towards Hogsmeade.',
  },
  'great-lawn': {
    name: 'The Great Lawn',
    floorLabel: 'In the castle’s shadow · Foot of the steps',
    summary: 'The boat and carriage routes meet on this flat, damp lawn in the shadow of the castle, close to the great oak doors.',
    details: [
      'The first-years climb the rocky passage from the underground harbour and emerge onto damp, level grass beneath the castle.',
      'The older pupils pass through the main gates in Thestral-drawn carriages and follow the drive uphill. They alight on the lawn to enter the castle.',
      'At the far end of the lawn a flight of stone steps leads up to the enormous oak doors.',
    ],
    orientation: 'At the top of the cliff, in front of the castle’s oak doors.',
  },
  'flying-lawn': {
    name: 'Flying Lesson Lawn',
    floorLabel: 'Far side of the grounds · Opposite the forest',
    summary: 'Madam Hooch teaches first-years to fly on this stretch of open grass across the grounds from the Forbidden Forest.',
    details: [
      'The article places the lawn at the opposite end of the grounds from the Forbidden Forest.',
      'This is where the first-years learn to ride a broomstick, Neville falls and hurts his wrist, and Harry catches the Remembrall.',
    ],
    orientation: 'On open ground across from the Forbidden Forest.',
  },
  'greenhouses': {
    name: 'The Greenhouses',
    floorLabel: 'Behind the castle · East side',
    summary: 'Professor Sprout teaches Herbology in the glasshouses behind the castle. Professor Slughorn has a habit of helping himself to the plants.',
    details: [
      'Three times a week, Professor Sprout, a short, plump witch, leads pupils to the greenhouses behind the castle to study and grow unusual plants and fungi.',
      'In Half-Blood Prince, Slughorn slips in to take cuttings of valuable magical plants such as Venomous Tentacula.',
      'Rowling’s sketch, @snapeonly’s grounds map and the Half-Blood Prince blueprint all place the greenhouses east or north-east of the castle.',
    ],
    orientation: 'Behind the castle to the east, near the vegetable patch.',
  },
  'vegetable-pumpkin-patch': {
    name: 'Vegetable & Pumpkin Patch',
    floorLabel: 'By the greenhouses and Hagrid’s hut',
    summary: 'The maps show two plots, a vegetable garden by the greenhouses and a pumpkin patch outside Hagrid’s hut.',
    details: [
      'Rowling’s sketch and @snapeonly’s grounds map both mark a vegetable patch or garden near the greenhouses.',
      '@snapeonly also marks the pumpkin patch beside Hagrid’s hut, the setting for Hallowe’en scenes and the Buckbeak sequence in Prisoner of Azkaban.',
    ],
    orientation: 'The vegetable patch lies near the greenhouses east of the castle. The pumpkins grow just outside Hagrid’s hut.',
  },
  'hagrids-hut': {
    name: 'Hagrid’s Hut',
    floorLabel: 'Forest edge · Beside the uphill drive',
    summary: 'A one-room wooden hut on the edge of the forest. Hams and pheasants hang from the ceiling. Inside are a copper kettle by the fire, a bed with a patchwork quilt, a pink umbrella and a crossbow.',
    details: [
      'Hams and pheasants hang from the ceiling of the single room. A copper kettle hangs over the fire, with a huge wooden table and chairs nearby.',
      'A large bed with a patchwork quilt stands in the corner. Hagrid keeps his pink umbrella, moleskin coat, crossbow, Care of Magical Creatures textbooks and cooking ingredients here.',
      'The hut stands by the uphill carriage drive near the edge of the Forbidden Forest (#13 on the film plan).',
    ],
    bookVsFilm: 'From Prisoner of Azkaban onwards, the films place the hut further down a steeper hillside. The stone hut and its back garden of pumpkins link this part of the grounds to the clock tower and covered bridge.',
    orientation: 'On the edge of the forest, near the drive up from the main gates and beside the pumpkin patch.',
  },
  'quidditch-pitch': {
    name: 'Quidditch Pitch',
    floorLabel: 'North-eastern grounds',
    summary: 'Tall stands surround the oval pitch. At either end, three golden goalposts topped with hoops rise fifty feet into the air.',
    details: [
      'Hundreds of seats rise in tiers around the pitch, giving spectators a clear view from above.',
      'Each end has three gold posts, each fifty feet (about fifteen metres) tall and topped with a hoop.',
      'Both @snapeonly’s grounds map and the film plan (#26) place the pitch in the north-east of the grounds.',
    ],
    orientation: 'An open stretch of land in the north-east of the grounds.',
  },
  'forbidden-forest': {
    name: 'The Forbidden Forest',
    floorLabel: 'Dense woodland west and north-west of the castle',
    summary: 'Tall trees shut out the sky in this forbidden stretch of woodland, home to centaurs, werewolves, unicorns, Acromantulas, Thestrals and Grawp.',
    details: [
      'The article places the forest west of Hogwarts. The trees grow so tall and close together that they hide the sky. Pupils are strictly forbidden to enter.',
      'The forest shelters werewolves, centaurs in their clearing, unicorns, Aragog’s colony of Acromantulas, Thestrals and Hagrid’s younger brother, the giant Grawp.',
      'The article puts a Whomping Willow inside the forest. Rowling’s sketch and @snapeonly’s map show the forest along one edge of the grounds and the tree out on the grass.',
    ],
    bookVsFilm: 'The forest is #28 on the film plan. The dragon arena for the first Triwizard task and Grawp’s clearing both lie deep in the woods on this layout.',
    orientation: 'The article places the forest to the west, Rowling’s sketch on the right (east). This atlas places it to the west and north-west.',
  },
  'whomping-willow': {
    name: 'The Whomping Willow',
    floorLabel: 'Where the grounds meet the forest',
    summary: 'A fierce tree that lashes out at anyone who comes near. Pressing a knot on its trunk stills the branches. Beneath it runs a passage to the Shrieking Shack.',
    details: [
      'The branches batter anything that touches them, even a flying car. Pressing a knot near the foot of the trunk brings them to a halt.',
      'The Willow was planted in 1971 so that Lupin, a werewolf, could reach the Shrieking Shack safely to transform. A tunnel under the tree leads to the shack outside Hogsmeade.',
      'Line 719 of the article puts the tree inside the Forbidden Forest. Rowling’s sketch (img01) and @snapeonly’s grounds map (img02) both show it outside, on the grass near the greenhouses.',
    ],
    orientation: 'Between the forest edge and the greenhouses. The text puts the tree inside the forest, the maps outside.',
  },
  'dragon-pavilion': {
    name: 'Dragon Pavilion',
    floorLabel: 'Fan map · North-western forest',
    summary: 'The arena and stands for the first task of the Triwizard Tournament, marked on @snapeonly’s grounds map.',
    details: [
      'In a clearing deep in the north-west of the forest, open-air stands encircle heaps of stone and the dragons’ nests.',
      'In the book, the four champions take turns facing four nesting dragons, among them a Hungarian Horntail, to retrieve their golden eggs.',
    ],
    orientation: 'A clearing deep in the north-west of the forest (img02).',
  },
  'stables-paddock': {
    name: 'Hippogriff Paddock',
    floorLabel: 'Fan map · Beside Hagrid’s hut',
    summary: 'The enclosure for Buckbeak and other magical creatures, marked beside Hagrid’s hut and the Forbidden Forest on @snapeonly’s map.',
    details: [
      'Hagrid keeps Buckbeak and teaches Care of Magical Creatures in this fenced enclosure between his hut and the forest.',
    ],
    orientation: 'North of Hagrid’s hut, on the forest edge (img02).',
  },
  'gatehouse-img02': {
    name: 'Western Gatehouse',
    floorLabel: 'Fan map · Western grounds',
    summary: 'A gatehouse and entrance on the western boundary beside the Black Lake, marked on @snapeonly’s grounds map.',
    details: [
      'The fan map places the guard’s lodge for the outer gates on the perimeter road to the left of the lake.',
    ],
    orientation: 'On the outer boundary west of the Black Lake (img02).',
  },
  'beauxbatons-carriage': {
    name: 'Beauxbatons Carriage',
    floorLabel: 'Fan map · Lawn in front of the castle',
    summary: 'In Goblet of Fire, Madame Maxime and the Beauxbatons pupils arrive here in an enormous, sky-blue flying carriage.',
    details: [
      'Twelve silver-maned Abraxans draw the carriage down onto the lawn. These winged horses are bigger than elephants and drink only single malt whisky.',
    ],
    orientation: 'Between the south side of Hagrid’s hut and the lawn in front of the castle (img02).',
  },
  'durmstrang-ship': {
    name: 'Durmstrang Ship',
    floorLabel: 'Fan map · Black Lake',
    summary: 'In Goblet of Fire, the ghostly sailing ship carrying Karkaroff and Krum rises from the depths of the Black Lake and anchors here.',
    details: [
      'The ship carrying the Durmstrang delegation emerges from a whirlpool in the middle of the lake and drops anchor close to the castle shore.',
    ],
    orientation: 'On the Black Lake in front of the castle (img02).',
  },
  'event-snape-quirrell': {
    name: 'Snape & Quirrell’s Secret Meeting',
    floorLabel: 'Fan map · Forest edge',
    summary: 'The spot marked on img02 where Harry, on his broomstick, overhears Snape questioning Quirrell in Philosopher’s Stone.',
    details: [
      'The map places their private conversation just beyond the southern edge of the forest. Its account has Harry overhearing them as he flies above the trees after Quidditch practice.',
    ],
    orientation: 'South-western edge of the Forbidden Forest (img02).',
  },
  'event-crouch-discovered': {
    name: 'Discovery of Barty Crouch Senior',
    floorLabel: 'Fan map · Forest edge',
    summary: 'In Goblet of Fire, a delirious Barty Crouch Senior emerges from the forest and is later killed. The film shows his body being found here.',
    details: [
      'On img02 the spot where Crouch’s body is found is marked on the grass at the edge of the forest near Hagrid’s hut.',
    ],
    orientation: 'On the forest edge near Hagrid’s hut (img02).',
  },
  'event-harry-patronus': {
    name: 'Harry Casts His Patronus',
    floorLabel: 'Fan map · Black Lake shore',
    summary: 'In Prisoner of Azkaban, after travelling back with the Time-Turner, Harry sends his stag Patronus across the lake from this spot (img02).',
    details: [
      'The site of the Dementor’s Kiss is visible across the water from this spot on the west bank.',
    ],
    orientation: 'By the bushes on the west bank of the Black Lake (img02).',
  },
  'event-dementors-kiss': {
    name: 'Dementor’s Kiss Site',
    floorLabel: 'Fan map · Eastern lakeshore',
    summary: 'The spot on the shore where more than a hundred Dementors surround Sirius, Harry and Hermione (img02).',
    details: [
      'In the confusion after Lupin transforms, the three nearly lose their souls to the Dementors in the eastern shallows. A Patronus cast by Harry’s future self saves them.',
    ],
    orientation: 'In the shallows on the east shore of the Black Lake (img02).',
  },
  'event-lupin-transforms': {
    name: 'Lupin’s Transformation',
    floorLabel: 'Fan map · Outside the castle',
    summary: 'Just out of the passage beneath the Whomping Willow, Lupin turns into a werewolf as the full moon rises. He has missed his Wolfsbane Potion (img02).',
    details: [
      'The transformation takes place between the Willow and the Great Lawn. Peter Pettigrew escapes in the confusion.',
    ],
    orientation: 'South of the Whomping Willow, outside the castle (img02).',
  },
  'hogsmeade-village': {
    name: 'Hogsmeade Village & High Street',
    floorLabel: 'Beyond the grounds · Wizarding village',
    summary: 'Founded by Hengist of Woodcroft, Hogsmeade is Britain’s only all-wizarding village. From third year onwards, pupils need a parent’s or guardian’s signature to visit at weekends.',
    details: [
      'Hengist of Woodcroft founded the only village in Britain inhabited entirely by witches and wizards.',
      'With permission from a parent or guardian, pupils in their third year and above can visit at weekends. Most head for the shops and pubs along the High Street.',
      'A secret passage leads back to Hogwarts Castle, about an hour’s walk away.',
    ],
    orientation: 'The article places the village west of the station, perhaps quite far west. Rowling’s sketch puts it beyond the main gates at the top. @snapeonly’s map puts it in the south-east.',
  },
  'shrieking-shack': {
    name: 'Shrieking Shack',
    floorLabel: 'Outskirts of Hogsmeade',
    summary: 'This ramshackle house has a reputation as the most haunted in Britain. Lupin spent his full moons here as a pupil. A tunnel leads back to the Whomping Willow.',
    details: [
      'Pupils sometimes look out at the shack from the edge of Hogsmeade.',
      'The secret passage beneath the Whomping Willow at Hogwarts opens directly into the shack.',
      'The truth about Lupin, Sirius, James and Peter comes to light here. In the book, this is also where Voldemort orders Nagini to kill Snape.',
    ],
    bookVsFilm: 'The film Deathly Hallows – Part 2 moves Snape’s death from the Shrieking Shack to the boathouse on the Black Lake.',
    orientation: 'On a slope beside Hogsmeade, linked to the castle grounds by the tunnel under the Whomping Willow.',
  },
  'sirius-cavern': {
    name: 'Sirius’s Cavern',
    floorLabel: 'Hillside outside Hogsmeade',
    summary: 'In Goblet of Fire, Sirius and Buckbeak hide in this rocky cave. Harry, Ron and Hermione follow the hill path out of the village to visit, bringing ham and chicken legs.',
    details: [
      '@snapeonly’s grounds map places the cave high on a slope east of Hogsmeade.',
      'Sirius hides here in the form of a large black dog. Harry, Ron and Hermione walk up the hillside from the end of the road to meet him.',
    ],
    orientation: 'On the hillside east of Hogsmeade (img02).',
  },
  'honeydukes': {
    name: 'Honeydukes Sweetshop',
    floorLabel: 'Hogsmeade High Street',
    summary: 'Hogsmeade’s most popular sweetshop. Its cellar connects to the passage behind the statue of the one-eyed, humpbacked witch on the castle’s third floor.',
    details: [
      'The shop is crammed with Acid Pops, Cockroach Clusters, Drooble’s Best Blowing Gum and Fizzing Whizzbees.',
      'A wooden ladder and a trapdoor in the cellar mark the Hogsmeade end of the passage. The walk from the one-eyed witch on the third floor takes about an hour.',
    ],
    orientation: 'North side of the High Street. The cellar connects to the castle’s third floor (CN 4F), according to the article and img02.',
  },
  'zonkos': {
    name: 'Zonko’s Joke Shop',
    floorLabel: 'Hogsmeade High Street',
    summary: 'A favourite haunt of the Weasley twins, stocked with Dungbombs, Hiccup Sweets and Nose-Biting Teacups.',
    details: [
      '@snapeonly’s grounds map places the shop near Honeydukes in the middle of the High Street.',
    ],
    orientation: 'Midway along Hogsmeade High Street (img02).',
  },
  'madam-puddifoots': {
    name: 'Madam Puddifoot’s Tea Shop',
    floorLabel: 'Off Hogsmeade High Street',
    summary: 'A little tea shop full of pink lace and frills, where Harry takes Cho Chang on a Valentine’s Day date in Order of the Phoenix.',
    details: [
      '@snapeonly’s grounds map marks the site of Harry and Cho’s date in the eastern half of the High Street.',
    ],
    orientation: 'In a lane off the eastern end of Hogsmeade High Street (img02).',
  },
  'three-broomsticks': {
    name: 'The Three Broomsticks',
    floorLabel: 'Hogsmeade High Street',
    summary: 'Madam Rosmerta’s warm, lively pub is famous for its butterbeer and a favourite meeting place for pupils at weekends.',
    details: [
      '@snapeonly’s map puts the pub near the western entrance to the High Street. McGonagall, Fudge and Hagrid once discussed Sirius’s past here.',
    ],
    orientation: 'Western end of Hogsmeade High Street (img02).',
  },
  'scrivenshafts': {
    name: 'Scrivenshaft’s Quill Shop',
    floorLabel: 'Hogsmeade High Street',
    summary: 'A stationer’s selling pheasant-feather quills and coloured inks. Hermione once picked out a quill here.',
    details: [
      '@snapeonly’s map shows the shop next to Madam Puddifoot’s, midway along the High Street.',
    ],
    orientation: 'Midway along Hogsmeade High Street (img02).',
  },
  'gladrags': {
    name: 'Gladrags Wizardwear',
    floorLabel: 'Hogsmeade High Street',
    summary: 'A wizarding clothes shop with branches in London and Paris. Harry, Ron and Hermione bought Dobby a present of socks here.',
    details: [
      '@snapeonly’s grounds map marks the shop where they bought Dobby’s present at the eastern end of the High Street.',
    ],
    orientation: 'Eastern end of Hogsmeade High Street (img02).',
  },
  'hogsmeade-post-office': {
    name: 'Hogsmeade Post Office',
    floorLabel: 'Hogsmeade High Street',
    summary: 'The village post office houses at least two or three hundred owls on perches colour-coded by delivery speed.',
    details: [
      '@snapeonly’s grounds map places the post office midway along the south side of the High Street.',
    ],
    orientation: 'South side of Hogsmeade High Street (img02).',
  },
  'hogs-head': {
    name: 'The Hog’s Head Inn',
    floorLabel: 'Hogsmeade side street',
    summary: 'Aberforth Dumbledore runs this dim, shabby pub where the pupils who would form Dumbledore’s Army first met in secret.',
    details: [
      'The floor is filthy and the pub smells strongly of goats. Hermione and Harry gathered more than twenty pupils here to discuss forming Dumbledore’s Army.',
      '@snapeonly’s grounds map places the inn in a back lane south of the High Street.',
    ],
    orientation: 'In a lane south of Hogsmeade High Street (img02).',
  },
  'dervish-banges': {
    name: 'Dervish & Banges',
    floorLabel: 'Eastern Hogsmeade High Street',
    summary: 'Near the eastern end of the High Street, this shop sells and repairs magical instruments such as Sneakoscopes.',
    details: [
      '@snapeonly’s grounds map puts the shop on the south side of the High Street towards its eastern end.',
    ],
    orientation: 'Eastern end of Hogsmeade High Street (img02).',
  },
  'stile-end-road': {
    name: 'Stile at the End of the Road',
    floorLabel: 'Eastern edge of Hogsmeade',
    summary: 'A path crosses a stile into open country at the eastern end of the High Street. Here a large black dog leads the trio towards the cave.',
    details: [
      '@snapeonly’s map marks the point where the road runs out and the trio meet Sirius. From here they walk uphill to his cave.',
    ],
    orientation: 'Far eastern end of Hogsmeade High Street (img02).',
  },
  'oak-front-doors': {
    name: 'Oak Front Doors',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'At the top of the stone steps from the Great Lawn, enormous oak doors face west or south-west and open into the vast Entrance Hall.',
    details: [
      'The doors face west or south-west from the rear of the castle complex, on the side overlooking the lakeside cliff, away from the front of the Great Hall.',
      'The first-years emerge from the tunnel by the lake, cross the lawn and climb the stone steps. Hagrid knocks three times with his fist. The older pupils also leave their carriages here.',
    ],
    bookVsFilm: 'The films put an Entrance Courtyard between the lawn and the oak doors. In the first two films, pupils climb two or three flights of stairs inside to reach the Great Hall. These flights disappear from the third film onwards.',
    orientation: 'Main castle entrance on the ground floor, facing west or south-west.',
  },
  'entrance-hall': {
    name: 'Entrance Hall',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'Large enough to hold the Dursleys’ entire house, this torchlit stone hall has a ceiling almost lost to sight. Routes to the upper floors and the dungeons meet here.',
    details: [
      'Flaming torches line the stone walls. The ceiling of the vast hall is so high that it is almost impossible to see.',
      'Four great house hourglasses and several suits of armour stand near the front doors. A magnificent marble staircase rises straight ahead.',
      'Double doors on the right lead to the Great Hall. Opposite, a small door leads towards the first-years’ waiting room and the left corridor to Classroom 11. The plan places Filch’s office behind the main stairs, with stairs down to the dungeons on the left and the kitchens on the right.',
    ],
    bookVsFilm: 'The first two films show stairs on the way to the Great Hall. Later films give it a level entrance. A statue by the right wall of the Great Hall marks the spot where Harry and Ron leave cakes laced with Sleeping Draught for Crabbe and Goyle.',
    orientation: 'The central ground-floor hall, immediately inside the oak doors.',
  },
  'house-hourglasses': {
    name: 'Four House Hourglasses',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'Four enormous hourglasses filled with jewels record the points of Slytherin, Hufflepuff, Ravenclaw and Gryffindor near the doors of the Entrance Hall.',
    details: [
      'The Entrance Hall plan (img20) shows the red, yellow, blue and green hourglasses side by side on the right of the front wall, just inside the oak doors.',
      'The author notes that they may stand alongside the doors instead. The books place them near the entrance without specifying the exact spot.',
    ],
    bookVsFilm: 'The films move the four house hourglasses to the wall behind the High Table in the Great Hall.',
    orientation: 'Near the oak doors in the ground-floor Entrance Hall.',
  },
  'marble-staircase': {
    name: 'Grand Marble Staircase',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'Straight ahead in the Entrance Hall, a broad marble staircase leads to the first floor and onwards to the upper floors of the castle.',
    details: [
      'The staircase faces the entrance on img20. It connects to the main corridors upstairs, classrooms for pupils of all years and the stairs to the towers.',
      'The recess behind the stairs may be the site of the caretaker Filch’s office.',
    ],
    bookVsFilm: 'Films three to six replace the central flight with stairs to the right of the Great Hall entrance. Seen in Prisoner of Azkaban, these are the stairs Hermione descends at the Yule Ball and where McGonagall confronts Umbridge in Order of the Phoenix. A grander, more conventional staircase appears in Riddle’s memory in Chamber of Secrets and during the duel in Deathly Hallows – Part 2.',
    orientation: 'Straight ahead at the north end of the Entrance Hall, leading to the first floor (CN 2F).',
  },
  'great-hall': {
    name: 'The Great Hall',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'Double doors on the right of the Entrance Hall lead to four long house tables and the High Table. Thousands of candles float beneath a velvety, starry ceiling.',
    details: [
      'Enter through the double doors on the right. On img20 the house tables run from left to right in the order Slytherin, Ravenclaw, Hufflepuff and Gryffindor. Gold plates and goblets line the tables.',
      'The staff sit at the High Table on a raised platform. Thousands of candles float beneath an enchanted ceiling that mirrors the stars or the weather outside.',
      'The hall hosts the start- and end-of-term feasts, Sorting Ceremony, Duelling Club, O.W.L. exams, Apparition lessons and three daily meals. Food comes up from the kitchens directly below.',
    ],
    bookVsFilm: 'On the film plan the Great Hall is #3. The house hourglasses stand behind the High Table. A statue by the right wall marks the spot where Harry and Ron leave cakes laced with Sleeping Draught for Crabbe and Goyle.',
    orientation: 'To the right (east) of the Entrance Hall, directly above the kitchens.',
  },
  'violet-rear-chamber': {
    name: 'Small Chamber Behind the Great Hall (Violet)',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'The ground-floor plan (img20) shows a little room behind the High Table. A portrait of Violet, a close friend of the Fat Lady, hangs on the wall.',
    details: [
      'This is the room behind the High Table where the four Triwizard champions are asked to wait in Goblet of Fire.',
      'A fire warms the room, which has a few chairs and a portrait of the Fat Lady’s friend Violet.',
    ],
    bookVsFilm: 'The film Goblet of Fire moves the champions’ meeting to the Trophy Room on the third floor (CN 4F) of this atlas.',
    orientation: 'Through the small door directly behind the High Table in the Great Hall (img20).',
  },
  'broom-cupboard': {
    name: 'Broom Cupboard',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'The plan (img20) shows a small broom cupboard outside the lower right corner of the Entrance Hall, at the south end of the Great Hall.',
    details: [
      'The author’s plan of the western Entrance Hall places it just outside the hall, in the corner to the left of the Great Hall’s front window.',
    ],
    orientation: 'Where the lower right corner of the Entrance Hall meets the outer wall of the Great Hall (img20).',
  },
  'waiting-chamber': {
    name: 'First-Years’ Waiting Chamber',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'Professor McGonagall takes the first-years to this tiny, empty room on the left of the Entrance Hall to wait for the Sorting Ceremony.',
    details: [
      'The room is on the left, opposite the Great Hall. The plan (img20) labels it as the room where pupils wait for the Sorting.',
      'The first-years have quite a shock when a crowd of Hogwarts ghosts streams through the wall into the empty chamber.',
    ],
    orientation: 'On the left of the Entrance Hall, near the classroom corridor opposite the Great Hall.',
  },
  'classroom-11': {
    name: 'Classroom 11 & Left Corridor',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'Off the corridor opposite the Great Hall, Dumbledore turns this disused ground-floor classroom into a woodland clearing so that Firenze the centaur can teach Divination.',
    details: [
      'Classroom 11 is one of several classrooms along the corridor west of the Entrance Hall, opposite the Great Hall. At the far left, img20 shows the way out to the courtyard.',
      'The unused classroom resembles a neglected storeroom. As Firenze is reluctant to climb the North Tower stairs, Dumbledore transforms it with a carpet of soft moss and leafy trees that cast dappled green light.',
    ],
    orientation: 'In the classroom corridor west of the Entrance Hall, opposite the Great Hall.',
  },
  'filchs-office': {
    name: 'Filch’s Office',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'Probably behind the marble staircase, this dim, windowless office smells faintly of fried fish. It is full of punishment records and gleaming manacles.',
    details: [
      'A single oil lamp hangs from the low ceiling of the windowless room. A faint smell of fried fish hangs in the air.',
      'Wooden filing cabinets line the walls, recording the details of pupils’ punishments. Fred and George have a whole drawer to themselves.',
      'Polished chains, handcuffs and leg irons hang on the wall behind the desk. Filch often begs for permission to hang pupils upside down by their ankles.',
    ],
    bookVsFilm: 'The article notes that the film series never shows the inside of Filch’s office.',
    orientation: 'Behind the marble staircase in the ground-floor Entrance Hall, according to the plan.',
  },
  'girls-bathroom-1f': {
    name: 'Ground-Floor Girls’ Bathroom',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'Harry, Ron and Hermione become friends after facing a mountain troll here. The damage forces the girls to go upstairs to find a working bathroom.',
    details: [
      'On Hallowe’en, Hermione hides here in tears. Harry and Ron come to her rescue and together they overcome a twelve-foot mountain troll.',
      'The article wonders whether anyone ever repaired the bathroom. After the troll wrecked it, the girls had to go upstairs, where Moaning Myrtle haunts the first-floor bathroom.',
    ],
    orientation: 'On the ground floor of the castle, near the Entrance Hall and the way down to the dungeons.',
  },
  'staffroom': {
    name: 'The Staffroom',
    floorLabel: 'Ground Floor · CN 1F',
    summary: 'A large, panelled room full of dark wooden chairs, with an ugly wardrobe crammed with teachers’ robes.',
    details: [
      'Teachers meet here and take breaks between lessons. In Prisoner of Azkaban, McGonagall and other staff come and go, and a Boggart lurks in the ugly wardrobe in the corner.',
      'Professor Binns, the History of Magic teacher, fell asleep by the staffroom fire one night and forgot to take his body to class the next morning.',
    ],
    orientation: 'On the ground floor of the main castle, with stone gargoyles guarding the door.',
  },
  'dada-classroom': {
    name: 'Defence Against the Dark Arts Classroom',
    floorLabel: 'First Floor · CN 2F',
    summary: 'A huge skeleton hangs above this classroom near the corridor where victims were petrified. The décor changes with each new teacher. Stairs lead to the office on the second floor.',
    details: [
      'Close to the first-floor corridor where the petrified victims fell, the classroom has a vast skeleton, described as a dinosaur or dragon, suspended from the rafters.',
      'Each teacher transforms the room. Lockhart fills it with portraits, Lupin brings in Dark creatures and Moody fills the place with Sneakoscopes.',
      'Stairs at the back lead directly to the Defence Against the Dark Arts teacher’s office on the second floor.',
    ],
    bookVsFilm: 'The first film offers only a glimpse. From the second film onwards, wider views reveal both levels of the classroom.',
    orientation: 'In the main first-floor teaching area, near the corridor of the attacks. An internal staircase leads to the second-floor office (CN 3F).',
  },
  'transfiguration-classroom': {
    name: 'Transfiguration Classroom',
    floorLabel: 'First Floor · CN 2F',
    summary: 'Professor McGonagall teaches here. Her office is immediately above the classroom, between the first and second floors.',
    details: [
      'This is the classroom of Professor Minerva McGonagall, Head of Gryffindor House.',
      'Hermione parts ways with Harry and Ron on the first floor to attend other optional subjects, supporting the view that this is a main teaching floor.',
    ],
    orientation: 'In the first-floor teaching area, beside the stairs to McGonagall’s office.',
  },
  'history-of-magic-classroom': {
    name: 'History of Magic Classroom',
    floorLabel: 'First Floor · CN 2F',
    summary: 'In the largest classroom at Hogwarts, Professor Binns, a ghost, drones through his lessons. In the book, Lupin teaches Harry the Patronus Charm here.',
    details: [
      'The largest classroom at Hogwarts hosts the only subject taught by a ghost, Professor Binns. His pupils often muddle up Emeric the Evil and Uric the Oddball.',
      'In the novel Prisoner of Azkaban, Professor Lupin arranges to meet Harry here. A Boggart takes the form of a Dementor so that Harry can practise the Patronus Charm.',
    ],
    bookVsFilm: 'The film Prisoner of Azkaban moves the Patronus lesson to a tower room, identified in the article as the Astronomy Tower or possibly a clock chamber.',
    orientation: 'Among the large classrooms on the first floor.',
  },
};
