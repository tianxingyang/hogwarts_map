// The prose follows British floor numbering. CN numbers match the Chinese atlas.
export const locations = {
  'muggle-studies-classroom': {
    name: 'Muggle Studies Classroom',
    floorLabel: 'First Floor · CN 2F',
    summary: 'Professor Charity Burbage’s classroom is probably on the first floor. This is where Hermione leaves Harry and Ron on her way to Muggle Studies.',
    details: [
      'In her third year, when she takes every optional subject, Hermione leaves Harry and Ron in a first-floor corridor to go to Muggle Studies. The article infers the classroom’s location from this detail.',
      'Professor Charity Burbage teaches the subject.',
    ],
    orientation: 'Among the first-floor classrooms.',
  },
  'hospital-wing': {
    name: 'Hospital Wing',
    floorLabel: 'First Floor · CN 2F · Chamber of Secrets',
    summary: 'Madam Pomfrey presides over rows of beds with crisp white sheets. The article traces a move from the first floor to the third over the course of the books.',
    details: [
      'The article identifies one change of location. The ward is on the first floor in Chamber of Secrets and has moved to the third by Order of the Phoenix.',
      'Injuries bring Harry here almost every school year. In Chamber of Secrets, Madam Pomfrey also looks after all the Petrified pupils and the cat.',
    ],
    bookVsFilm: 'The film plan places the Hospital Wing (#9) in a separate wing beside the main tower and the Clock Tower Courtyard.',
    orientation: 'First floor in Chamber of Secrets, third floor by Order of the Phoenix.',
    crossRefs: [
      { floorId: '4f', label: 'Hospital Wing by Order of the Phoenix', x: 750, y: 255, w: 210, h: 100 },
    ],
  },
  'petrified-corridor': {
    name: 'The Petrified Corridor',
    floorLabel: 'First Floor · CN 2F',
    summary: 'The corridor where Mrs Norris and other victims are found Petrified runs past Myrtle’s bathroom, close to the Defence Against the Dark Arts classroom.',
    details: [
      'In Chamber of Secrets, a message in blood on the wall announces that the Chamber has been opened. Mrs Norris sees the Basilisk’s gaze reflected in the water on the floor and is Petrified.',
      'The water comes from the bathroom Myrtle has flooded next door. The Defence Against the Dark Arts classroom is only a short way off.',
    ],
    orientation: 'On the first floor, just outside Myrtle’s bathroom.',
  },
  'moaning-myrtle-bathroom': {
    name: 'Moaning Myrtle’s Bathroom',
    floorLabel: 'First Floor · CN 2F',
    summary: 'Myrtle floods this girls’ bathroom so often that few pupils venture in. A tiny snake marks the basin that conceals the entrance to the Chamber of Secrets.',
    details: [
      'The bathroom opens off the corridor where the victims are found. Most girls avoid it because Moaning Myrtle lives here and frequently floods the floor.',
      'One brass tap in the ring of basins never runs. A little snake is engraved on its side. A command in Parseltongue reveals a chute leading deep beneath the castle to the Chamber.',
    ],
    orientation: 'Off the Petrified Corridor on the first floor, directly above the chute to the Chamber.',
  },
  'headmaster-entrance': {
    name: 'Headmaster’s Office Entrance (Stone Gargoyle)',
    floorLabel: 'Second Floor · CN 3F',
    summary: 'A huge, ugly stone gargoyle stands halfway along an empty corridor. Give the password and it springs aside to reveal a spiral staircase that carries you up to the seventh floor.',
    details: [
      'Professor McGonagall once stopped in front of this exceptionally ugly gargoyle and gave the password ‘Sherbet lemon’.',
      'The gargoyle came to life and leapt aside. The wall behind it split in two to reveal a spiral staircase slowly winding upwards of its own accord.',
      'The stairs carry visitors to a gleaming oak door on the seventh floor, with a brass knocker in the shape of a griffin.',
    ],
    orientation: 'Halfway along the second-floor corridor, with a staircase straight to the Headmaster’s office on the seventh floor.',
  },
  'dada-office': {
    name: 'Defence Against the Dark Arts Teacher’s Office',
    floorLabel: 'Second Floor · CN 3F',
    summary: 'Stairs lead straight up from the first-floor classroom. Each teacher leaves a different impression, from Lockhart’s photographs to Lupin’s creatures and Moody’s Sneakoscope and seven-lock trunk.',
    details: [
      'Lockhart covered the walls with photographs of himself smiling and winking. Lupin filled the room with books and fascinating Dark creatures. The Mexican director of the film also added a skull.',
      'Moody’s Auror equipment included a cracked glass Sneakoscope like a giant spinning top, a golden Secrecy Sensor like a twisted aerial and a Foe-Glass full of blurred shadows. A large trunk with seven locks stood under the window.',
      'The article places Umbridge’s office in Harry’s fifth year on the third floor, one floor above this room.',
    ],
    bookVsFilm: 'In the films a wooden staircase inside the first-floor classroom leads straight to the door of the office on a mezzanine above.',
    orientation: 'On the second floor, linked by an internal staircase to the Defence Against the Dark Arts classroom below.',
    crossRefs: [
      { floorId: '2f', label: 'Stairs to first-floor Defence classroom', x: 45, y: 440, w: 215, h: 95 },
    ],
  },
  'mcgonagall-office': {
    name: 'Professor McGonagall’s Office',
    floorLabel: 'Between floors · CN 2F–3F · Listed on Second Floor',
    summary: 'McGonagall’s office lies between the first and second floors and connects to the Transfiguration classroom on the first.',
    details: [
      'The article’s account of the first floor specifically places the office between the first and second floors.',
      'Scottish tartan hangs on the walls. As Head of Gryffindor, McGonagall deals with lost points, breaches of discipline and Quidditch selection here.',
    ],
    orientation: 'Between the first and second floors, with a link to the first-floor Transfiguration classroom.',
    crossRefs: [
      { floorId: '2f', label: 'To first-floor Transfiguration', x: 300, y: 440, w: 225, h: 95 },
    ],
  },
  'charms-classroom': {
    name: 'Charms Classroom',
    floorLabel: 'Third Floor · CN 4F',
    summary: 'Professor Flitwick, the diminutive Head of Ravenclaw, often stands on a stack of thick books to teach here.',
    details: [
      'Pupils learn the Levitation Charm, Wingardium Leviosa, the Summoning Charm and other everyday charms. The Patronus Charm falls outside those lessons.',
    ],
    orientation: 'Off a third-floor corridor in the main building.',
  },
  'trophy-room': {
    name: 'Trophy Room & Armour Gallery',
    floorLabel: 'Third Floor · CN 4F',
    summary: 'Crystal glass cases hold cups, shields, medals and statuettes. Rows of suits of armour line the corridor outside.',
    details: [
      'In Philosopher’s Stone, Malfoy challenges Harry to a midnight duel here. Fleeing Filch, Harry, Ron, Hermione and Neville escape from here into the forbidden corridor on the right.',
      'The corridor outside is lined with medieval suits of armour. The collection includes the Quidditch Cup and Tom Riddle’s award for Special Services to the School.',
    ],
    bookVsFilm: 'In the film of Goblet of Fire, the four Triwizard champions meet here after their selection. In the book they gather in a small room behind the Great Hall.',
    orientation: 'Near the middle of the third floor, close to the entrance to the forbidden corridor.',
  },
  'umbridge-office': {
    name: 'Umbridge’s Office',
    floorLabel: 'Third Floor · CN 4F',
    summary: 'The article places Umbridge’s office on the third floor, one floor above the usual Defence office. Pink ornaments and kitten plates fill the room.',
    details: [
      'A note in the article’s entry for the second-floor Defence office directs readers up to the third floor for the room Umbridge uses in Harry’s fifth year.',
      'Elaborate china plates covered in mewing kittens crowd the walls. A lace cloth and a little pink vase adorn the desk. Harry writes lines here with the black quill and also uses the fireplace to reach the Floo Network.',
    ],
    orientation: 'On the third floor.',
  },
  'forbidden-corridor-4f': {
    name: 'Forbidden Third-Floor Corridor',
    floorLabel: 'Third Floor · CN 4F',
    summary: 'Dumbledore declared the right-hand corridor out of bounds for the 1991–92 school year. Beyond the locked door at the end, Fluffy the three-headed dog guards a trapdoor.',
    details: [
      'At the start-of-term feast Dumbledore warned that anyone who valued their life should keep clear of the right-hand corridor on the third floor.',
      'In the locked room at the far end, Hagrid’s enormous three-headed dog, Fluffy, stands over a trapdoor. The obstacles guarding the Philosopher’s Stone lie deep below.',
    ],
    orientation: 'At the end of the right-hand corridor on the third floor, above the trapdoor to the chambers below.',
  },
  'one-eyed-witch': {
    name: 'One-Eyed Witch Statue',
    floorLabel: 'Third Floor · CN 4F',
    summary: 'Halfway along the corridor stands a stone witch. Tap her hump and say ‘Dissendium’ to slide into the secret passage to Honeydukes’ cellar.',
    details: [
      'Fred and George once peered out from behind the statue of this stooped, one-eyed old witch and gave Harry the Marauder’s Map.',
      'The passage runs from beneath the witch’s hump to the cellar of Honeydukes sweetshop in Hogsmeade. The walk from castle to village takes about an hour.',
    ],
    orientation: 'Halfway along a third-floor corridor, with a passage to Honeydukes’ cellar in Hogsmeade.',
  },
  'gryffindor-shortcut-4f': {
    name: 'Third-Floor Shortcut to Gryffindor',
    floorLabel: 'Third Floor · CN 4F',
    summary: 'The article identifies this staircase as a shortcut from the third floor towards Gryffindor common room on the seventh.',
    details: [
      'One of several shortcuts that spare pupils a detour by the main spiral staircase, this one leads to the seventh-floor Gryffindor corridor.',
    ],
    orientation: 'From the third floor towards Gryffindor common room on the seventh.',
  },
  'library': {
    name: 'Hogwarts Library',
    floorLabel: 'Fourth Floor · CN 5F',
    summary: 'Madam Pince looks after the vast fourth-floor library and its Restricted Section. Several secret passages and shortcuts run nearby.',
    details: [
      'Pupils from across the school come here to study and look things up. A rope bars the way into the Restricted Section.',
      'A shortcut behind a tapestry nearby saves pupils time on the frequent journey between the fourth-floor library and the first-floor classrooms.',
    ],
    bookVsFilm: 'The film plan marks the library buildings separately at #17, on the north-eastern side of the Central Courtyard.',
    orientation: 'In the heart of the castle’s fourth floor.',
  },
  'mirror-of-erised-room': {
    name: 'Mirror of Erised Classroom',
    floorLabel: 'Fourth Floor · CN 5F',
    summary: 'An abandoned classroom beside a tall suit of armour briefly houses the gold-framed Mirror of Erised. It towers to the ceiling above stacked furniture and an upturned wastepaper basket.',
    details: [
      'On Christmas night in his first year, Harry flees the library to avoid Filch and Snape. Aware that he is five floors above the kitchens, he slips through a doorway beside a tall suit of armour.',
      'Desks, chairs and an overturned wastepaper basket stand by the door. Against the far wall, two clawed feet support a great gilt mirror. Across the top runs the backwards inscription ‘Erised stra ehru oyt ube cafru oyt on wohsi’.',
    ],
    orientation: 'Near the fourth-floor library, through a half-open door to the left of a tall suit of armour.',
  },
  'student-bathroom-5f': {
    name: 'Fourth-Floor Student Bathroom',
    floorLabel: 'Fourth Floor · CN 5F',
    summary: 'The article lists an ordinary student bathroom here, a floor below the luxurious Prefects’ Bathroom.',
    details: [
      'Pupils use it between lessons. It opens off a corridor on the same floor as the library and the abandoned classroom.',
    ],
    orientation: 'Off a fourth-floor corridor.',
  },
  'tapestry-shortcut-5f': {
    name: 'Tapestry Shortcut to the First Floor',
    floorLabel: 'Fourth to First Floor · CN 5F to 2F',
    summary: 'A tapestry conceals each end of a narrow staircase. Halfway down is the vanishing step Neville keeps forgetting to jump over.',
    details: [
      'In Goblet of Fire, Harry leaves the fifth-floor Prefects’ Bathroom late at night. On the fourth floor, halfway along the corridor, he lifts a tapestry to take this shortcut.',
      'The narrow staircase runs down past two intervening floors to the first. Halfway down, Harry’s leg sinks through the trick step. The golden egg rolls out of his arms and down to the first-floor corridor, shrieking.',
    ],
    orientation: 'Behind a tapestry on the fourth floor, with an exit behind another on the first.',
    crossRefs: [
      { floorId: '2f', label: 'Tapestry exit from fourth floor', x: 560, y: 440, w: 245, h: 95 },
    ],
  },
  'collapsed-hogsmeade-passage': {
    name: 'Collapsed Mirror Passage to Hogsmeade',
    floorLabel: 'Fourth Floor · CN 5F',
    summary: 'The Weasley twins once used the passage to Hogsmeade behind a fourth-floor mirror. A collapse has left it completely blocked.',
    details: [
      'Fred and George tell Harry they used the passage until the previous winter and warn him to rule it out now that it has caved in.',
      'Like the passage beneath the one-eyed witch on the third floor, this route to Hogsmeade appears on the Marauder’s Map. It is now impassable.',
    ],
    orientation: 'Behind a fourth-floor mirror. Blocked by a cave-in.',
  },
  'gryffindor-shortcut-5f': {
    name: 'Fourth-Floor Shortcut to Gryffindor',
    floorLabel: 'Fourth Floor · CN 5F',
    summary: 'A shortcut leads to Gryffindor common room on the seventh floor. Neville, unaware of it, once had his trousers set alight by Peeves as he passed nearby.',
    details: [
      'The article also records a hidden passage from this floor to Gryffindor common room on the seventh.',
    ],
    orientation: 'From the fourth floor towards Gryffindor common room on the seventh.',
  },
  'prefects-bathroom': {
    name: 'Prefects’ Bathroom',
    floorLabel: 'Fifth Floor · CN 6F',
    summary: 'At the fourth door to the left of Boris the Bewildered, say ‘Pine fresh’. Inside, a white marble bath has nearly a hundred jewelled gold taps and a diving board.',
    details: [
      'The statue of Boris the Bewildered stands outside, looking vacant, his gloves on the wrong hands. Count four doors to his left and give the password ‘Pine fresh’ to enter.',
      'A rectangular bath the size of a swimming pool is sunk into the white marble floor. Around a hundred gold taps, each set with a different jewel, produce football-sized coloured bubbles, thick foam, purple scented mist and arching jets of water.',
      'There is a diving board, white linen curtains, fluffy white towels and a gold-framed painting of a sleeping mermaid. Moaning Myrtle sometimes floats in for a peek.',
    ],
    orientation: 'Fifth floor, fourth door to the left of the statue of Boris the Bewildered.',
  },
  'gregory-corridor': {
    name: 'Gregory the Smarmy’s Corridor (East Wing)',
    floorLabel: 'Fifth Floor · CN 6F · East Wing',
    summary: 'The Weasley twins filled this whole corridor with a Portable Swamp. Filch ferried pupils across in a punt until Flitwick cleared all but a small patch in three seconds.',
    details: [
      'Before leaving school, Fred and George let loose a vast Portable Swamp in Gregory the Smarmy’s corridor on the east side of the fifth floor.',
      'Neither Umbridge nor Filch could get rid of it. A furious Filch had to ferry pupils to and from lessons in a punt.',
      'After Umbridge’s downfall, Professor Flitwick took just three seconds to remove the swamp. He roped off a patch beneath the window in tribute to the twins’ remarkable magic.',
    ],
    orientation: 'Along the eastern side of the fifth floor.',
  },
  'slughorn-office': {
    name: 'Slughorn’s Office',
    floorLabel: 'Sixth Floor · CN 7F',
    summary: 'Horace Slughorn, Harry’s sixth-year Potions master, hosts the Slug Club in his spacious office. It is one of the few rooms known to be on this floor.',
    details: [
      'The article identifies Slughorn’s office and the boys’ bathroom as the only two places explicitly assigned to the sixth floor.',
      'A fire blazes in the grate at Slug Club dinners. Photographs of former pupils, rare potion ingredients and drinks are on display.',
    ],
    orientation: 'On the sixth floor.',
  },
  'boys-bathroom-7f': {
    name: 'Sixth-Floor Boys’ Bathroom',
    floorLabel: 'Sixth Floor · CN 7F',
    summary: 'The missing Slytherin Chaser Montague turns up in a toilet in this bathroom.',
    details: [
      'When Montague tried to take points from Gryffindor, the Weasley twins bundled him into the Vanishing Cabinet. He tried to Apparate out and was later found wedged in a toilet.',
    ],
    orientation: 'The boys’ bathroom on the sixth floor.',
  },
  'gryffindor-common-room': {
    name: 'Gryffindor Common Room',
    floorLabel: 'Seventh Floor · CN 8F',
    summary: 'At the end of the seventh-floor corridor, a round opening behind the Fat Lady’s portrait leads to a cosy circular room full of squashy armchairs. Gryffindor Tower rises directly behind it.',
    details: [
      'The Fat Lady wears a pink dress. Give the current password, such as ‘Caput Draconis’ in Harry’s first year, and her portrait swings forwards to reveal a round hole in the wall.',
      'The warm, circular room has deep armchairs, a fireplace and a noticeboard. Doors lead to the boys’ and girls’ dormitories in Gryffindor Tower.',
    ],
    bookVsFilm: 'The films keep much of the interior as described. The designers used the French tapestry series The Lady and the Unicorn to give the room a period feel.',
    orientation: 'At the end of the seventh-floor corridor, immediately in front of Gryffindor Tower.',
    crossRefs: [
      { floorId: 'towers', label: 'Seventh-floor common room to tower dormitories', x: 40, y: 305, w: 440, h: 80 },
    ],
  },
  'flitwick-office': {
    name: 'Professor Flitwick’s Office',
    floorLabel: 'Seventh Floor · CN 8F · West Tower link',
    summary: 'The books place Flitwick’s office where the West Tower meets the seventh floor of the main building. Sirius Black was briefly held here.',
    details: [
      'In Prisoner of Azkaban, Sirius Black is locked in Flitwick’s seventh-floor office after his capture. Harry and Hermione fly up to the window on Buckbeak to rescue him.',
      'In its entry on the West Tower, the article places Flitwick’s office in the tower, linked to the seventh floor of the main building, with the Owlery at the top.',
    ],
    bookVsFilm: 'The films split the two locations between separate towers. The Dark Tower (#16) takes the place of Flitwick’s office as a temporary prison. The Owlery moves to a tower outside the castle (#14).',
    orientation: 'Where the seventh floor meets the West Tower.',
    crossRefs: [
      { floorId: 'towers', label: 'Flitwick’s office to seventh floor', x: 670, y: 175, w: 290, h: 110 },
    ],
  },
  'headmaster-office': {
    name: 'Headmaster’s Office',
    floorLabel: 'Seventh Floor · CN 8F',
    summary: 'A spiral staircase rises from the second-floor gargoyle to a door with a brass griffin knocker. Beyond it are the Sorting Hat, the sword of Gryffindor, the Pensieve and Fawkes.',
    details: [
      'Silver instruments spin and puff smoke on spindly tables in a large, handsome circular room. Portraits of former headmasters and headmistresses snore softly on the walls.',
      'The battered Sorting Hat sits on a shelf behind an enormous claw-footed desk. A glass case nearby holds Gryffindor’s ruby-studded sword. A black cabinet behind the desk conceals the glowing stone Pensieve.',
      'Dumbledore’s phoenix, Fawkes, sits on a tall gilded perch by the door.',
    ],
    bookVsFilm: 'The films show a tall tower with three small turrets rising in steps (#8 on the film plan). The production may have used the same location for the Astronomy Tower (#15).',
    orientation: 'A circular room high on the seventh floor. Its only entrance is at the foot of the spiral staircase behind the second-floor gargoyle.',
    crossRefs: [
      { floorId: '3f', label: 'Gargoyle stairs to seventh-floor office', x: 55, y: 310, w: 280, h: 100 },
      { floorId: 'towers', label: 'Film exterior with three stepped turrets', x: 520, y: 305, w: 440, h: 80 },
    ],
  },
  'room-of-requirement': {
    name: 'Room of Requirement',
    floorLabel: 'Seventh Floor · CN 8F',
    summary: 'Behind a blank wall opposite a vast tapestry of Barnabas the Barmy teaching trolls ballet, a room takes whatever form its visitor needs most.',
    details: [
      'Walk past the blank stretch of wall three times, concentrating on what you need. A door appears opposite the great moth-eaten tapestry of trolls beating Barnabas the Barmy.',
      'One night, desperate for the loo, Dumbledore stumbled into a room full of exquisite chamber pots. The room later served as a practice space for the D.A. and as the Room of Hidden Things, where the diadem Horcrux lay amongst books.',
    ],
    bookVsFilm: 'In the film of Order of the Phoenix the practice room has a wide mirrored wall and a fireplace. The book describes shelves of books along the walls and large silk cushions.',
    orientation: 'Behind the blank stone wall opposite the Barnabas the Barmy tapestry on the seventh floor.',
  },
  'potions-classroom': {
    name: 'Potions Classroom',
    floorLabel: 'Dungeons · Left-hand stairs',
    summary: 'The left-hand stairs from the Entrance Hall lead down to a chilly stone classroom lined with glass jars of preserved animals.',
    details: [
      'Take the stairs down on the left of the Entrance Hall. The dungeons are noticeably colder and darker than the main castle above.',
      'Rows of glass jars containing unnerving animal specimens line the walls. Snape’s office is next door.',
    ],
    orientation: 'Down the left-hand stairs from the Entrance Hall, beside Snape’s office.',
  },
  'snapes-office': {
    name: 'Snape’s Office',
    floorLabel: 'Dungeons · Left-hand stairs',
    summary: 'In a dim dungeon beside the Potions classroom, hundreds of jars hold slimy plant and animal specimens. A cupboard contains rare potion ingredients.',
    details: [
      'The small room next to the Potions classroom is dark and oppressive. On its shelves, slimy specimens of plants and animals float in hundreds of jars of brightly coloured liquid.',
      'The cupboard in the corner contains boomslang skin, powdered bicorn horn and other rare ingredients Snape accuses Harry of stealing.',
    ],
    orientation: 'In the left-hand dungeons, next to the Potions classroom.',
  },
  'slytherin-common-room': {
    name: 'Slytherin Common Room',
    floorLabel: 'Dungeons · Beneath the Black Lake · Left-hand stairs',
    summary: 'A damp stretch of bare wall conceals a long, low room of rough stone beneath the Black Lake. Green lamps hang from the ceiling on chains.',
    details: [
      'The dungeon passage on the left of the Entrance Hall leads below the bed of the Black Lake.',
      'The entrance looks like a blank, damp stone wall. Give the password, such as ‘Pure-blood’, and a stone door slowly opens.',
      'The long, narrow room has rough stone walls and a low ceiling hung with round green lamps on chains. Carved chairs stand by an elaborately carved fireplace.',
    ],
    bookVsFilm: 'The film plan (img15, #29) places the common room beneath the edge of the Black Lake on the south side of the castle.',
    orientation: 'Deep in the dungeons beneath the Black Lake, down the left-hand stairs from the Entrance Hall.',
  },
  'kitchens': {
    name: 'Hogwarts Kitchens',
    floorLabel: 'Basement · Right-hand stairs · Beneath the Great Hall',
    summary: 'In a corridor of still lifes, tickle the green pear in a silver bowl to reveal a door handle. The kitchens match the Great Hall above in size and height, and four tables send food upstairs.',
    details: [
      'Take the right-hand stairs near the Great Hall. They lead down to a broad, brightly lit stone corridor hung with paintings of food, well away from the gloomy dungeons.',
      'Tickle the big green pear in the huge painting of a silver fruit bowl. It giggles and turns into a green door handle. Pull to enter the kitchens.',
      'The kitchens have the same floor area and ceiling height as the Great Hall above. Four tables send dishes straight up to their counterparts. Hundreds of house-elves work amongst stacks of copper pots and pans, with a great brick fireplace at one end.',
    ],
    orientation: 'Down the right-hand stairs from the Entrance Hall, directly beneath the Great Hall.',
  },
  'hufflepuff-common-room': {
    name: 'Hufflepuff Common Room',
    floorLabel: 'Basement · Kitchen corridor',
    summary: 'Behind the barrels on the right of the kitchen corridor lies a sunny, round badger’s sett. Tap the right barrel to the rhythm of ‘Helga Hufflepuff’ to get in.',
    details: [
      'Beyond the kitchen painting, barrels stand in a shadowy stone recess on the right. Tap the second barrel in the middle of the second row from the bottom to the rhythm of ‘Helga Hufflepuff’. A mistake earns you a drenching in vinegar.',
      'An earthen passage climbs into a low, cosy, circular room in bumblebee black and yellow. The tables are honey-coloured wood. Round doors lead to boys’ and girls’ dormitories with patchwork quilts.',
      'Cacti wave from curved wooden shelves. Hanging ferns and vines brush your hair. A portrait of Helga Hufflepuff raising a toast hangs over a wooden fireplace carved with badgers. The high, round windows are level with the lawn, letting in sunshine and a view of dandelions and passing feet.',
    ],
    bookVsFilm: 'The film plan (img15, #21) places the common room beneath the Great Hall, near the lawn on the western rocky slope, with its round windows at ground level.',
    orientation: 'In a dark recess on the right of the bright stone corridor that leads to the kitchens. The windows are level with the grass outside.',
  },
  'philosophers-stone-chambers': {
    name: 'Philosopher’s Stone Chambers',
    floorLabel: 'Deep Underground',
    summary: 'Fluffy guards the trapdoor at the end of the forbidden third-floor corridor. Seven members of staff set the defences leading to the underground chamber where the Stone is kept.',
    details: [
      'Jump through the trapdoor in the locked room at the end of the forbidden corridor and land in Professor Sprout’s Devil’s Snare.',
      'Beyond lie Flitwick’s winged keys, McGonagall’s life-sized game of wizard chess, Quirrell’s troll and Snape’s logic puzzle with bottles of potion and poison. The last chamber holds the Mirror of Erised and the Philosopher’s Stone.',
    ],
    orientation: 'Deep beneath the castle, reached through the trapdoor in the forbidden third-floor corridor.',
  },
  'chamber-of-secrets': {
    name: 'Chamber of Secrets',
    floorLabel: 'Deep Underground',
    summary: 'A chute from Myrtle’s first-floor bathroom descends to a vast underground hall with rows of serpent pillars and a colossal statue of Salazar Slytherin.',
    details: [
      'Salazar Slytherin built this hidden chamber deep beneath the castle before leaving Hogwarts.',
      'A great vertical pipe beneath the basin in Myrtle’s bathroom leads down to a tunnel strewn with bones. A round stone door bearing two intertwined serpents opens into the main hall.',
      'Only the Heir of Slytherin can use Parseltongue to open the statue’s mouth and release the thousand-year-old Basilisk.',
    ],
    orientation: 'Deep beneath the castle. The only entrance is in the first-floor girls’ bathroom haunted by Myrtle.',
  },
  'gryffindor-tower': {
    name: 'Gryffindor Tower',
    floorLabel: 'Five Towers · Seventh Floor link · CN 8F',
    summary: 'Separate spiral staircases rise from the seventh-floor common room to the boys’ and girls’ dormitories, where deep red flannel curtains hang round four-poster beds.',
    details: [
      'Prefects bring the first-years into the common room. The girls go through one door and the boys through another, each leading to a spiral staircase.',
      'Each dormitory has five wooden four-poster beds hung with deep red flannel curtains. The pupils’ trunks are already waiting for them.',
    ],
    bookVsFilm: 'The film plan (img15, #22) marks Gryffindor Tower at a pointed turret high in the central part of the castle.',
    orientation: 'Rising immediately behind the seventh-floor Gryffindor common room.',
  },
  'ravenclaw-tower': {
    name: 'Ravenclaw Tower',
    floorLabel: 'Five Towers · West side',
    summary: 'At the top of a dizzying spiral staircase, a bronze eagle knocker on a plain wooden door asks a riddle in place of a password. A white marble statue of Rowena Ravenclaw stands inside.',
    details: [
      'The staircase winds in tight circles to a smooth wooden door with neither handle nor keyhole. Its only fitting is a bronze knocker shaped like an eagle.',
      'Knock and the eagle poses a puzzle in a soft, musical voice. Which came first, the phoenix or the flame? A circle has no beginning. Anyone who gets it wrong waits to learn from someone else’s answer.',
      'Blue and bronze silks frame arched windows looking out towards the mountains. The airy circular room has bookshelves, a starry dome and a deep blue carpet scattered with stars. In an alcove, the white marble Ravenclaw wears a diadem inscribed ‘Wit beyond measure is man’s greatest treasure’.',
    ],
    bookVsFilm: 'The film plan marks Ravenclaw Tower at #23 on img15.',
    orientation: 'One of the tall towers on the western side of the main castle.',
  },
  'astronomy-tower': {
    name: 'Astronomy Tower',
    floorLabel: 'Five Towers · Tallest tower at Hogwarts',
    summary: 'Pupils observe the night sky and sit their Astronomy O.W.L. on the highest tower at Hogwarts. It is also the tower from which Dumbledore falls to his death.',
    details: [
      'Professor Sinistra teaches Astronomy here. Fifth-years take the practical part of their Astronomy O.W.L. under the night sky.',
      'In Harry’s sixth year, Death Eaters slip into the school through the Vanishing Cabinet in the Room of Requirement. Snape kills Albus Dumbledore on the Astronomy Tower.',
    ],
    bookVsFilm: 'The film of Chamber of Secrets cut Professor Sinistra’s Astronomy lesson, leaving only her appearance in the library. Prisoner of Azkaban moves Lupin’s Patronus lesson from the History of Magic classroom to this tower. The article suggests the tower (#15) and the Headmaster’s office (#8) may share a filming location.',
    orientation: 'The castle’s highest spire on the Half-Blood Prince blueprint and the film plan (#15).',
  },
  'west-tower-owlery': {
    name: 'West Tower & Owlery',
    floorLabel: 'Five Towers · West Tower · Owlery at the top',
    summary: 'In the books the West Tower houses Flitwick’s office and connects to the seventh floor of the main castle. The school’s messenger owls roost at the top.',
    details: [
      'Professor Flitwick’s office in the lower part of the West Tower connects to the seventh floor of the main building.',
      'The Owlery at the top is a circular stone room. Cold wind blows through the unglazed windows, over the straw on the floor and amongst the countless owls.',
    ],
    bookVsFilm: 'The films divide the West Tower’s functions between two towers. The Dark Tower (#16) replaces Flitwick’s office as Sirius’s temporary prison, while the Owlery (#14) stands alone on a hillside outside the castle.',
    orientation: 'On the west side of the castle. In the films, the Owlery stands apart on the western slope.',
  },
  'north-tower-divination': {
    name: 'North Tower (Divination Classroom & Trelawney’s Office)',
    floorLabel: 'Five Towers · Top of the North Tower',
    summary: 'Climb a silver ladder through a trapdoor into a room somewhere between an attic and an old-fashioned tea shop. Small round tables, chintz chairs, red lampshades and crystal balls fill the space.',
    details: [
      'At the top of the North Tower’s spiral stairs, a silver ladder leads through a trapdoor to the Divination classroom, which doubles as Professor Trelawney’s office.',
      'At least twenty little round tables jostle for space with Indian chintz armchairs and small cushions. The curtains are drawn tight and deep red lampshades cast a dim scarlet light.',
      'A copper kettle boils over the hot fire, filling the room with a heavy, sweet scent. Shelves round the curved walls hold dusty feathers, candle ends, old playing cards, silvery crystal balls and tea sets.',
    ],
    orientation: 'At the very top of the tower on the north side of the castle.',
  },
  'movie-entrance-courtyard': {
    name: 'Entrance Courtyard (Film #2)',
    floorLabel: 'Film plan #2 · Great Hall forecourt',
    summary: 'In the films a stone courtyard replaces the lawn before the oak doors. Steps lead down to the boathouse on one side, with the Stone Bridge and Viaduct on the other.',
    details: [
      'The article points out that in the films new pupils reach this courtyard (img15, #2) at the top of the steps before they come to the oak doors.',
      'The courtyard stands on the cliff edge. One side has steps down to the boathouse and landing stage (#1). From the other, pupils can reach the Great Hall (#3), the Stone Bridge or the Viaduct.',
    ],
    bookVsFilm: 'In the books a broad lawn and stone steps lead straight to the oak doors, with no courtyard in between.',
    orientation: 'Immediately outside the entrance to the Great Hall on the film plan (#2).',
  },
  'movie-moving-staircases': {
    name: 'Grand Staircase Tower (Film #4)',
    floorLabel: 'Film plan #4 · Main tower',
    summary: 'The 29-point film plan marks this enormous conical-roofed tower beside the Great Hall as #4. The article places over a hundred staircases that change direction inside it.',
    details: [
      'The films bring together the marble staircase of the Entrance Hall and the unusual staircases scattered through the castle in the books, placing them in a single high tower.',
      'Moving portraits cover the walls. The staircases swing round to meet landings on different floors.',
    ],
    bookVsFilm: 'In the books, staircases that change direction are scattered between the castle’s floors. No single tower contains them all.',
    orientation: 'In the heart of the castle behind the Great Hall on the film plan (#4).',
  },
  'movie-quad-courtyard': {
    name: 'The Quad & Central Courtyard (Film #5 / #25)',
    floorLabel: 'Film plan #5 / #25',
    summary: 'Arcades enclose the Quad (#5) and the Central Courtyard with its fountain (#25) in the eastern and central parts of the film castle. Cuarón often follows pupils through them in long takes.',
    details: [
      'In Prisoner of Azkaban, Alfonso Cuarón makes the connections between courtyards and arcades much clearer. Viewers can follow the pupils’ route from one place to another.',
    ],
    orientation: 'The Quad is #5 and the Central Courtyard #25 on the film plan.',
  },
  'movie-viaduct': {
    name: 'Viaduct (Film #6)',
    floorLabel: 'Film plan #6',
    summary: 'Great stone arches span the deep valley east of the Entrance Courtyard, linking the Great Hall and Grand Staircase to the main buildings on the far side.',
    details: [
      'In Deathly Hallows – Part 2, the courtyards at either end see fierce fighting during the Battle of Hogwarts, including the defence by the guardian statues.',
    ],
    orientation: 'Across the valley between the Entrance Courtyard and the Quad on the film plan (#6).',
  },
  'movie-stone-bridge': {
    name: 'Stone Bridge (Film #7)',
    floorLabel: 'Film plan #7',
    summary: 'A stone bridge joins two of the main wings of the film castle. The article’s entry on the Entrance Hall also mentions a stone bridge to another building on the far side.',
    details: [
      'Together with the Viaduct and the wooden Covered Bridge, it carries pupils high above the ground between the castle buildings in the films.',
    ],
    orientation: 'Over a ravine between the inner wings on the film plan (#7).',
  },
  'movie-clock-tower': {
    name: 'Clock Tower & Courtyard (Film #10 / #20)',
    floorLabel: 'Film plan #10 / #20',
    summary: 'The Clock Tower (#20) and the courtyard in front of it (#10) grew considerably from Prisoner of Azkaban onwards. Below them the Covered Bridge leads towards Hagrid’s hut.',
    details: [
      'In Prisoner of Azkaban an enormous pendulum swings day and night inside the tower. Harry and Hermione pass through this level on their rescue mission with the Time-Turner.',
      'The lower central part of the main building on img15 shows both the Clock Tower Courtyard (#10) and the Clock Tower (#20). The Half-Blood Prince blueprint puts them on the west-south-west side of the castle.',
    ],
    orientation: 'Film plan #10 and #20, west-south-west on the Half-Blood Prince blueprint.',
  },
  'movie-covered-bridge': {
    name: 'Wooden Covered Bridge (Film #11)',
    floorLabel: 'Film plan #11',
    summary: 'A roofed wooden bridge crosses the ravine from the Clock Tower Courtyard towards the Stone Circle, or Sundial Garden, and Hagrid’s hut. Neville blows it up in Deathly Hallows – Part 2.',
    details: [
      'Cuarón added this route in Prisoner of Azkaban. It gives the audience a clear view of how the main castle connects to Hagrid’s hut down the slope and the Forbidden Forest beyond.',
    ],
    orientation: 'Between the Clock Tower Courtyard and the Stone Circle on the film plan (#11).',
  },
  'movie-stone-circle': {
    name: 'Stone Circle / Sundial Garden (Film #12)',
    floorLabel: 'Film plan #12',
    summary: 'A ring of great standing stones marks the slope at the end of the Covered Bridge. Hermione punches Malfoy here. Hagrid’s hut lies downhill.',
    details: [
      'The Half-Blood Prince production blueprint also labels this spot the Sundial Garden or stone gateway. From here a path slopes down to Hagrid’s hut.',
    ],
    orientation: 'Between the Covered Bridge and Hagrid’s hut on the film plan (#12).',
  },
  'movie-central-tower': {
    name: 'Central Tower (Film #18)',
    floorLabel: 'Film plan #18',
    summary: 'A tall square tower with a pointed roof (#18) stands at the heart of the film castle, beside the Dark Tower and the Central Courtyard.',
    details: [
      'One of the most prominent towers on the central axis of the film miniature, it links the Long Gallery to the Central Courtyard.',
    ],
    orientation: 'Immediately west of the Central Courtyard on the film plan (#18).',
  },
  'movie-long-gallery': {
    name: 'Long Gallery (Film #19)',
    floorLabel: 'Film plan #19',
    summary: 'This long Gothic wing (#19) runs along the south side of the Central Courtyard. Many of the films’ corridor scenes use it to take the action from one place to another.',
    details: [
      'On the film plan and in the miniature, the gallery forms most of the southern edge of the Central Courtyard.',
    ],
    orientation: 'On the south side of the Central Courtyard on the film plan (#19).',
  },
  'movie-bridge-24': {
    name: 'Wooden Suspension Bridge (Film #24)',
    floorLabel: 'Film plan #24',
    summary: 'Labelled simply ‘Bridge’ (#24) on the 29-point film plan, this high crossing spans a deep ravine between Gryffindor Tower and the group of buildings around the Dark Tower and Central Tower.',
    details: [
      'On img15 it lies between Gryffindor Tower (#22) and the Dark Tower (#16). The Half-Blood Prince blueprint also shows a wooden suspension bridge linking the east and west wings high above the valley.',
    ],
    orientation: 'Across the inner valley between the eastern and western buildings on the film plan (#24).',
  },
  'movie-dark-tower': {
    name: 'Dark Tower (Film #16)',
    floorLabel: 'Film plan #16',
    summary: 'In the film of Prisoner of Azkaban, Sirius awaits the Dementor’s Kiss in a separate tower (#16) that takes the place of Flitwick’s office in the West Tower.',
    details: [
      'The article explains how the films separate the West Tower from the Owlery. The Dark Tower takes over the role of Flitwick’s office as a temporary prison.',
      'The article describes Harry and Hermione flying Buckbeak up to the barred window at the top of the Dark Tower and using Alohomora to free Sirius.',
    ],
    bookVsFilm: 'In the book Sirius is held in Flitwick’s office, where the seventh floor of the main castle meets the West Tower.',
    orientation: 'Next to the Astronomy Tower, west of the Central Courtyard on the film plan (#16).',
  },
};
