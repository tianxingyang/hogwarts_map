// The chapter is a citation, never a walking step. More than one episode can
// belong to a place. Coordinates stay in the survey and the castle drawings.
export const books = {
  1: ['魔法石', 'Philosopher’s Stone'],
  2: ['密室', 'Chamber of Secrets'],
  3: ['阿兹卡班的囚徒', 'Prisoner of Azkaban'],
  4: ['火焰杯', 'Goblet of Fire'],
  5: ['凤凰社', 'Order of the Phoenix'],
  6: ['混血王子', 'Half-Blood Prince'],
  7: ['死亡圣器', 'Deathly Hallows'],
};

// Dedicated illustrations use their own descriptions. Other entries use the
// painting of the place, including its original accessible description.
export const illustrations = {
  patronus: ['银白的牡鹿守护神跃过月下的黑湖，水上留下长长的倒影。', 'A silver stag leaps across the moonlit lake, trailing light on the water.'],
  willow: ['一辆浅蓝色的飞车卡在打人柳粗大的枝杈间。', 'A pale blue flying car caught in the branches of the Whomping Willow.'],
  sorting: ['大礼堂的烛光下，一顶打着补丁的尖帽摆在木凳上。', 'A battered hat on a wooden stool in the candlelit Great Hall.'],
  diary: ['蛇怪的毒牙刺入日记本，黑墨水溅上密室的石板。', 'A basilisk fang pierces a diary, splashing ink across the stone floor.'],
  snitch: ['金色飞贼在球场上空展开银色双翼。', 'A Golden Snitch spreads its silver wings over the pitch.'],
  buckbeak: ['傍晚的南瓜地里，巴克比克低下了头。', 'Buckbeak bows his head among the pumpkins at dusk.'],
};

// The red bookmarks identify a small selection on the map. All places with
// chapters are searchable, including those without a bookmark at this scale.
export const highlights = [
  'event-harry-patronus', 'whomping-willow', 'hall', 'lake', 'quidditch-pitch',
  'vegetable-pumpkin-patch', 'chamber-of-secrets', 'forbidden-forest', 'hagrids-hut',
  'honeydukes', 'shrieking-shack', 'hogs-head', 'three-broomsticks', 'hogsmeade-station',
  'entrance', 'kitchen', 'potions-classroom', 'moaning-myrtle-bathroom', 'headmaster-entrance',
  'one-eyed-witch', 'library', 'mirror-of-erised-room', 'prefects-bathroom',
  'boys-bathroom-7f', 'room', 'tower',
];

const at = (book, chapter, title, text, titleEn, textEn, art) =>
  ({ book, chapter, title, text, titleEn, textEn, art });

export const episodes = {
  'hogsmeade-station': [
    at(1, 6, '站台上的提灯', '特快列车在小站停下。挤满学生的站台上方晃着一盏灯，哈利认出了提灯的海格。他正把一年级新生召集到一起。',
      'A lantern above the crowd', 'As the Hogwarts Express emptied onto the little platform, Harry recognised the man holding a lantern high above the crowd. Hagrid was gathering the first-years.'),
  ],
  'black-lake-landing': [
    at(1, 6, '四人一船', '林间小路的尽头停着一队小船。海格规定每船最多四个人。哈利和罗恩刚坐下，纳威和赫敏也上了这条船。',
      'Four to a boat', 'A fleet of small boats waited at the foot of the path. Hagrid set a limit of four per boat. Neville and Hermione joined Harry and Ron.'),
  ],
  lake: [
    at(1, 6, '第一次望见霍格沃茨', '绕过小路的最后一道弯，哈利第一次看见了霍格沃茨。黑湖对面的高崖上，城堡的窗户亮成一片。小船载着新生，静静驶向崖下。',
      'The first glimpse of Hogwarts', 'At the last bend in the path, Harry saw the castle for the first time. Its windows shone high above the far shore. A fleet of little boats carried the first-years towards the cliff.'),
    at(4, 26, '湖底的第二个项目', '哈利吞下鳃囊草，潜进黑湖。在人鱼村的雕像旁，他找到了被绑住的罗恩。其他勇士陆续离开后，他还带回了芙蓉的妹妹加布丽。',
      'The second task', 'Gillyweed let Harry breathe beneath the lake. He found Ron tied to a statue in the merpeople’s village. When the other champions left, Harry brought back Fleur’s sister Gabrielle as well.'),
  ],
  cove: [
    at(1, 6, '常春藤后的水道', '小船抵近峭壁，海格提醒大家低头。船队穿过垂落的常春藤，驶入漆黑的隧道。靠上地下码头的碎石滩时，纳威找回了丢失的蟾蜍。',
      'Behind the ivy', 'Hagrid warned the first-years to duck. The boats slipped through a curtain of ivy into a dark tunnel. At the underground landing, Neville was reunited with his lost toad.'),
  ],
  'carriage-road': [
    at(5, 10, '终于看得见的马', '往年，哈利总以为马车会自己往前走。五年级开学，他第一次看清了车辕间那些生着翅膀的黑马。卢娜也看得见它们。',
      'The creatures in the traces', 'For years Harry had thought the carriages moved on their own. At the start of his fifth year he could see the black, winged creatures pulling them. Luna could see them too.'),
  ],
  'main-gates': [
    at(6, 8, '迟到的开学夜', '唐克斯救下被马尔福留在列车上的哈利，陪他走到紧锁的校门前。赶来接人的却是斯内普，他一路带着哈利走回城堡。',
      'Late for the feast', 'Tonks rescued Harry from the train and walked him to the locked school gates. It was Snape who arrived to take him the rest of the way to the castle.'),
  ],
  'great-lawn': [
    at(4, 15, '两所学校的来客', '全校师生在城堡前列队迎接远客。先是布斯巴顿的飞马马车从空中降落，随后湖面翻起巨浪，德姆斯特朗的帆船从水下升起。',
      'Two extraordinary arrivals', 'The school gathered outside the castle to greet its guests. A flying carriage descended from the sky, then a great ship rose out of the lake. The visitors had arrived for the Triwizard Tournament.'),
  ],
  'flying-lawn': [
    at(1, 9, '纳威的记忆球', '马尔福抢走纳威的记忆球，骑扫帚飞上天。哈利骑上扫帚追去，俯冲接住了马尔福扔出去的玻璃球。麦格教授从窗里看见了这一幕。',
      'Neville’s Remembrall', 'Malfoy took Neville’s Remembrall and flew off with it. On his very first broomstick flight, Harry dived to catch the glass ball. Professor McGonagall saw the catch from a window.'),
  ],
  greenhouses: [
    at(2, 6, '会尖叫的幼苗', '在三号温室，斯普劳特教授给每个人发了一副耳罩。她揪住叶子拔起一棵曼德拉草。根部长得像个小婴儿，刚出土就扯着嗓子大哭起来。',
      'A screaming crop', 'In Greenhouse Three, Professor Sprout handed out earmuffs. When she tugged a Mandrake from its pot, a squalling, baby-shaped root came up with the leaves.'),
  ],
  'vegetable-pumpkin-patch': [
    at(3, 21, '巴克比克消失了', '哈利和赫敏借助时间转换器回到傍晚。趁行刑的人还在海格的小屋里，哈利解开了拴在南瓜地里的巴克比克，把它带进树林。',
      'Buckbeak vanishes', 'The Time-Turner brought Harry and Hermione back to the same evening. While the execution party was inside Hagrid’s hut, Harry freed Buckbeak from his tether and led him away.', 'buckbeak'),
  ],
  'hagrids-hut': [
    at(1, 14, '壁炉里的龙蛋', '海格一直把一枚龙蛋放在火里保温。蛋壳裂开时，哈利、罗恩和赫敏都在小屋里。海格给这条刚孵出的挪威脊背龙取名诺伯。',
      'A dragon egg by the fire', 'Hagrid had been keeping a dragon egg hot in the fire. Harry, Ron and Hermione were there when the shell cracked. Hagrid named the newly hatched Norwegian Ridgeback Norbert.'),
    at(6, 22, '阿拉戈克的葬礼', '在小屋旁安葬了阿拉戈克之后，斯拉格霍恩和海格一起喝酒。海格睡着后，哈利终于说服斯拉格霍恩交出了那段关于魂器的记忆。',
      'After the burial', 'After Aragog’s burial, Slughorn and Hagrid shared a drink in the hut. Once Hagrid had fallen asleep, Harry persuaded Slughorn to give him the unaltered memory about Horcruxes.'),
  ],
  'quidditch-pitch': [
    at(1, 11, '第一场球赛', '扫帚突然失控，哈利几乎从半空跌落。等他重新控制住扫帚，金色飞贼竟飞进了他的嘴里。他把飞贼吐到手上，为格兰芬多赢下比赛。',
      'A remarkable catch', 'Harry’s broom went wild and nearly threw him off. Once he regained control, he caught the Golden Snitch in his mouth. He spat it into his hand to win the match for Gryffindor.', 'snitch'),
    at(4, 31, '球场上的迷宫', '三强争霸赛的最后一个项目开始时，魁地奇球场已经变成一座树篱迷宫。哈利和塞德里克在中心同时握住奖杯，随即被带离学校。',
      'The maze on the pitch', 'A hedge maze filled the pitch for the last Triwizard task. Harry and Cedric took hold of the cup together at its centre and were whisked away from the school.'),
  ],
  'forbidden-forest': [
    at(1, 15, '银色的血迹', '第一次到禁林关禁闭，哈利循着银色血迹发现了一只死去的独角兽。一个蒙着头的身影正俯在它身旁，马人费伦泽及时赶到，救走了哈利。',
      'A trail of silver', 'On his first detention in the forest, Harry followed a silver trail to a dead unicorn. A hooded figure crouched over it. Firenze the centaur reached Harry just in time.'),
    at(2, 15, '跟着蜘蛛走', '哈利和罗恩沿着蜘蛛爬行的方向深入禁林，见到了八眼巨蛛阿拉戈克。正当成群的蜘蛛围上来时，韦斯莱家的飞车冲进了空地。',
      'Follow the spiders', 'Harry and Ron followed a trail of spiders to Aragog. As his family closed in, the Weasleys’ runaway car burst into the clearing.'),
    at(7, 34, '金色飞贼里的石头', '走向伏地魔的途中，哈利终于打开了邓布利多留给他的金色飞贼。复活石让父母、小天狼星和卢平的身影出现在林间，陪他走过最后一段路。',
      'The stone inside the Snitch', 'On the way to face Voldemort, Harry opened the Snitch Dumbledore had left him. The Resurrection Stone brought the shades of his parents, Sirius and Lupin to walk beside him.'),
  ],
  'whomping-willow': [
    at(2, 5, '飞车撞上打人柳', '没能穿过九又四分之三站台的隔墙，哈利和罗恩开着韦斯莱家的飞车赶到学校。车一头撞进打人柳，粗大的树枝立刻朝车身砸了下来。',
      'The flying car hits the willow', 'Shut out of Platform Nine and Three-Quarters, Harry and Ron flew the Weasleys’ Ford Anglia to school. It crashed into the Whomping Willow, which promptly began to batter the car.', 'willow'),
    at(3, 17, '树根下的密道', '一条大黑狗把罗恩拖进树根下的洞口。克鲁克山按住树干上的节疤，打人柳静了下来，哈利和赫敏这才得以追进去。',
      'The tunnel under the roots', 'A great black dog dragged Ron into a gap beneath the tree. Crookshanks pressed a knot in the trunk, stilling the branches so Harry and Hermione could follow.'),
  ],
  'dragon-pavilion': [
    at(4, 20, '从火龙身边取走金蛋', '哈利抽中了匈牙利树蜂。他用飞来咒召来火弩箭，把火龙引离巢穴，再俯冲下去，从一窝龙蛋中取走了金蛋。',
      'The golden egg', 'Drawn against a Hungarian Horntail, Harry summoned his Firebolt. He coaxed the dragon away from its nest and dived for the golden egg.'),
  ],
  'stables-paddock': [
    at(3, 6, '向巴克比克鞠躬', '海格第一次上保护神奇动物课，教学生们先向鹰头马身有翼兽鞠躬。巴克比克向哈利回礼，还载着他绕围场飞了一圈。',
      'A bow for Buckbeak', 'In Hagrid’s first Care of Magical Creatures class, Harry bowed to a hippogriff. Buckbeak bowed back, then carried him on a short flight around the paddock.'),
  ],
  'beauxbatons-carriage': [
    at(4, 15, '空中的蓝色马车', '十二匹有翅膀的巨马拉着一辆粉蓝色大马车降落在场地上。一个男孩跳下车，放好台阶，马克西姆夫人走了下来。',
      'A carriage in the sky', 'Twelve enormous winged horses drew a powder-blue carriage down onto the grounds. A boy set out steps for Madame Maxime to descend.'),
  ],
  'durmstrang-ship': [
    at(4, 15, '从湖底升起的帆船', '黑湖中央出现一个漩涡。先是桅杆，接着是整艘帆船从水面升起。走上岸的德姆斯特朗学生里，有罗恩一眼就认出的克鲁姆。',
      'Masts above the water', 'A whirlpool opened in the lake. First the masts and then a whole ship broke the surface. Ron recognised Viktor Krum among the Durmstrang students coming ashore.'),
  ],
  'event-snape-quirrell': [
    at(1, 13, '扫帚上的偷听者', '球赛结束后，哈利骑着扫帚跟踪斯内普到了林边。隔着树枝，他听见斯内普追问奇洛有没有办法对付那只三头犬。',
      'An overheard conversation', 'After the match Harry followed Snape to the forest on his broom. From the branches he heard Snape question Quirrell about getting past the three-headed dog.'),
  ],
  'event-crouch-discovered': [
    at(4, 28, '从林中跌撞而来的人', '哈利正和克鲁姆在林边说话，失踪多日的巴蒂·克劳奇先生突然出现，神志不清。哈利跑回城堡找邓布利多，等他们赶回来，克劳奇已经不见了。',
      'A man emerges from the trees', 'Harry and Krum were talking near the forest when a disoriented Mr Crouch emerged. Harry fetched Dumbledore, but by the time they returned, Crouch had vanished.'),
  ],
  'event-harry-patronus': [
    at(3, 21, '湖上的银色牡鹿', '时间倒转后，哈利在湖岸等着父亲现身。直到最后一刻，他才认出先前看见的身影就是自己。他举起魔杖，召出一头银色牡鹿。守护神跃过湖面，驱散了对岸的摄魂怪。',
      'The silver stag', 'Back in time, Harry waited by the lake for his father. At last he realised the figure he had seen was himself. His stag Patronus raced across the water and scattered the Dementors on the opposite bank.', 'patronus'),
  ],
  'event-dementors-kiss': [
    at(3, 20, '对岸的一道银光', '哈利和赫敏追到湖边，发现小天狼星倒在岸上。摄魂怪越围越近，哈利几乎失去知觉时，一道银光从湖的另一边冲了过来。',
      'Light from the opposite bank', 'Harry and Hermione found Sirius collapsed beside the water. As the Dementors closed in and Harry began to lose consciousness, a silver light swept across the lake.'),
  ],
  'event-lupin-transforms': [
    at(3, 20, '满月升起', '一行人刚从打人柳下的密道出来，云层散开，月光照在卢平身上。他忘了喝狼毒药剂。趁着卢平变身引起的混乱，小矮星彼得逃走了。',
      'Moonrise', 'The clouds parted just as the group emerged from the tunnel. Lupin had missed his Wolfsbane Potion. In the confusion as he transformed, Peter Pettigrew escaped.'),
  ],

  'hogsmeade-village': [
    at(7, 28, '响彻村庄的警报', '哈利、罗恩和赫敏刚在霍格莫德大街上现身，尖厉的警报就响了。三人裹着隐形衣，转入小巷，街上很快挤满了搜捕他们的食死徒。',
      'The alarm in the village', 'The moment Harry, Ron and Hermione Apparated into Hogsmeade, a deafening alarm rang out. They ducked into a side street under the Invisibility Cloak as Death Eaters began searching the village.'),
  ],
  'shrieking-shack': [
    at(3, 19, '斑斑的真面目', '在尖叫棚屋的楼上，小天狼星和卢平把魔杖对准了罗恩的老鼠。斑斑变回了人形，那个被认为已经死去多年的小矮星彼得就站在屋里。',
      'Scabbers unmasked', 'Upstairs in the Shack, Sirius and Lupin turned their wands on Ron’s rat. Scabbers changed back into Peter Pettigrew, the man everyone thought had died years before.'),
    at(7, 32, '最后的记忆', '伏地魔离开尖叫棚屋后，哈利来到重伤的斯内普身边。赫敏变出一只小瓶，哈利用它收起了斯内普交给他的银色记忆。',
      'The last memories', 'After Voldemort left the Shack, Harry knelt beside Snape. Hermione conjured a flask so Harry could collect the silvery memories Snape was giving him.'),
  ],
  'sirius-cavern': [
    at(4, 27, '藏在山上的教父', '小天狼星和巴克比克藏在村子上方的山洞里。哈利、罗恩和赫敏带来了食物。小天狼星一边吃，一边向他们讲起克劳奇一家的往事。',
      'A hideout above the village', 'Sirius and Buckbeak were hiding in a cave above Hogsmeade. Over the food Harry and his friends brought him, Sirius told them the history of the Crouch family.'),
  ],
  honeydukes: [
    at(3, 10, '糖果店地板下的出口', '哈利沿着独眼女巫雕像后的密道走了很久。推开头顶的活板门，他发现自己到了蜂蜜公爵的地窖。楼上挤满了来买糖果的同学。',
      'A trapdoor under the sweets', 'Harry followed a long tunnel from the one-eyed witch. When he pushed up the trapdoor above his head, he found himself in the cellar of Honeydukes, with his schoolmates shopping just upstairs.'),
  ],
  zonkos: [
    at(3, 14, '隐形衣下逛笑料店', '从邮局出来，哈利披着隐形衣，跟罗恩一起逛了佐科笑料店。两人经过三把扫帚酒吧，又沿着山坡走到尖叫棚屋附近。',
      'An invisible customer', 'With Harry hidden under his cloak, the two friends visited Zonko’s after the post office. They passed the Three Broomsticks and climbed towards the Shrieking Shack.'),
  ],
  'madam-puddifoots': [
    at(5, 25, '漫天纸屑的情人节', '金色小天使在茶桌上方撒着粉红纸屑。哈利和秋·张的约会却越来越尴尬。听说哈利随后要去见赫敏，秋伤心地离开了茶馆。',
      'Valentine’s Day at the tea shop', 'Golden cherubs scattered pink confetti over the tables. Harry’s date with Cho Chang grew painfully awkward. When he mentioned meeting Hermione later, Cho left the tea shop in tears.'),
  ],
  'three-broomsticks': [
    at(3, 10, '桌子底下的秘密', '几位教授和福吉走进酒吧，哈利赶紧躲到桌子底下。他第一次听人说起，越狱的小天狼星原来是自己的教父。',
      'Under the table', 'When several teachers and the Minister for Magic came in, Harry hid under the table. Listening to their conversation, he learnt that Sirius Black was his godfather.'),
    at(5, 25, '丽塔的独家采访', '赫敏把哈利、卢娜和丽塔·斯基特约到三把扫帚。丽塔在这里听哈利讲述墓地里发生的事，这篇采访后来登上了《唱唱反调》。',
      'Rita’s exclusive', 'Hermione brought Harry, Luna and Rita Skeeter together here. Rita took down Harry’s account of what had happened in the graveyard. The interview appeared in The Quibbler.'),
  ],
  gladrags: [
    at(4, 27, '给多比挑袜子', '为了答谢多比在第二个项目里帮忙，哈利到风雅牌给他挑袜子。他特地挑了几双最稀奇的，其中一双要是穿得太臭，就会大声尖叫。',
      'Socks for Dobby', 'Harry stopped at Gladrags to buy socks for Dobby as a thank-you for his help with the second task. One of the more unusual pairs would scream if the socks got too smelly.'),
  ],
  'hogsmeade-post-office': [
    at(3, 14, '邮局里的猫头鹰', '哈利穿着隐形衣跟罗恩来到邮局。几百只猫头鹰停在栖架上，按送信的快慢分了颜色，连小得能放在手心里的猫头鹰也有。',
      'Owls by express delivery', 'Harry visited the post office under his Invisibility Cloak with Ron. Hundreds of owls perched on colour-coded shelves arranged by the speed of delivery.'),
  ],
  'hogs-head': [
    at(5, 16, '羊皮纸上的名字', '在猪头酒吧昏暗的角落里，来自三个学院的学生商量着向哈利学习防御术。赫敏拿出羊皮纸，请愿意参加的人签下名字。这个小组后来取名邓布利多军。',
      'Names on the parchment', 'Students from three houses met in the dim pub to discuss learning practical defence from Harry. Hermione passed round a sheet of parchment to sign. The group later became Dumbledore’s Army.'),
    at(7, 28, '肖像后面的人', '阿不福思把哈利三人藏进酒吧楼上。墙上肖像里的女孩沿着画中的通道走远，回来时，身旁多了一个人。纳威从画框后面钻了出来。',
      'A visitor behind the portrait', 'Aberforth sheltered the three friends upstairs. The girl in the portrait walked away down a painted passage. When she returned, Neville climbed out through the frame.'),
  ],
  'stile-end-road': [
    at(4, 27, '路尽头的大黑狗', '哈利按照小天狼星信里的约定，和罗恩、赫敏一路走到村外。房子越来越少，山脚下出现了一条大黑狗，领着他们向山上走去。',
      'A dog at the end of the road', 'Following the instructions in Sirius’s letter, the three friends walked out of the village. A great black dog met them at the foot of the mountain and led them uphill.'),
  ],

  doors: [
    at(1, 6, '三下敲门声', '从湖边的岩道出来，新生们踏过湿漉漉的草地，登上石阶。海格数过人数，举起拳头，在巨大的橡木门上敲了三下。',
      'Three knocks', 'The first-years emerged from the rock passage, crossed the damp grass and climbed the stone steps. Hagrid checked that everyone was there, then struck the oak doors three times.'),
  ],
  entrance: [
    at(1, 7, '门厅里的第一眼', '麦格教授打开大门，把一年级新生接进门厅。哈利眼前是通往楼上的大理石楼梯，右边的双扇门后传来几百个人说话的声音。',
      'Beyond the oak doors', 'Professor McGonagall opened the doors and led the first-years inside. Harry saw a marble staircase ahead and heard hundreds of voices behind the double doors on his right.'),
  ],
  stairs: [
    at(1, 9, '麦格教授要找的伍德', '飞行课后，麦格教授带着哈利急匆匆地走上大理石楼梯。哈利以为自己要被开除，教授却把魁地奇队长伍德叫出教室，给他介绍新找球手。',
      'Looking for Wood', 'After the flying lesson McGonagall hurried Harry up the marble stairs. He expected to be expelled. Instead, she called Oliver Wood out of class to meet his new Seeker.'),
  ],
  hall: [
    at(1, 7, '分院帽的选择', '四张长桌前，麦格教授把一顶旧尖帽放在木凳上。轮到哈利时，他在心里一遍遍央求别去斯莱特林。分院帽终于喊出了格兰芬多的名字。',
      'The Sorting Hat’s choice', 'McGonagall set a battered hat on a stool in front of the four long tables. Under its brim, Harry silently pleaded to stay out of Slytherin. At last the hat announced Gryffindor.', 'sorting'),
    at(4, 16, '火焰杯吐出第四张羊皮纸', '三位勇士的名字已经揭晓，大家以为选拔结束了。火焰杯却又一次变红，吐出第四张羊皮纸。邓布利多读出了哈利的名字。',
      'A fourth slip from the Goblet of Fire', 'The three champions had been chosen. Then the Goblet of Fire turned red again and sent out a fourth slip of parchment. Dumbledore read Harry’s name.'),
    at(7, 36, '黎明时分的决斗', '晨光照进礼堂。哈利和伏地魔在人群围成的空地上最后一次交锋。两道咒语相遇，老魔杖脱离伏地魔的手，落到了哈利手里。',
      'The duel at dawn', 'As daylight reached the Great Hall, Harry faced Voldemort inside a ring of onlookers. Their spells met and the Elder Wand flew from Voldemort’s hand into Harry’s.'),
  ],
  'violet-rear-chamber': [
    at(4, 17, '第四位勇士', '哈利走进礼堂后面的小房间，塞德里克、芙蓉和克鲁姆已经等在那里。几位校长赶来争论，最终哈利也必须参加三强争霸赛。',
      'The fourth champion', 'Harry joined Cedric, Fleur and Krum in the little chamber behind the Hall. Despite the headteachers’ protests, Harry too would have to compete in the Triwizard Tournament.'),
  ],
  'broom-cupboard': [
    at(2, 12, '两块巧克力蛋糕', '克拉布和高尔吃下掺了安眠药的蛋糕，倒在门厅里。哈利和罗恩把他们藏进扫帚间，取走几根头发，赶去完成复方汤剂。',
      'Two chocolate cakes', 'Crabbe and Goyle fell asleep after eating the doctored cakes. Harry and Ron hid them in the broom cupboard, took a few hairs and hurried off to finish the Polyjuice Potion.'),
  ],
  'waiting-chamber': [
    at(1, 7, '穿墙而过的幽灵', '等待分院时，哈利还在担心会不会被当众考魔法，一群幽灵忽然从小屋后墙穿了进来。胖修士向新生们打了招呼。',
      'Ghosts through the wall', 'While Harry worried about being tested on magic at the Sorting, a crowd of ghosts floated through the back wall. The Fat Friar greeted the waiting first-years.'),
  ],
  'classroom-11': [
    at(5, 27, '教室里长出一片森林', '费伦泽接手占卜课后，十一号教室变成了一片林间空地。学生们躺在长满青苔的地上，看着天花板上显现的星空。',
      'A forest in a classroom', 'When Firenze took over Divination, Classroom Eleven became a forest clearing. The students lay on the mossy ground to study the stars overhead.'),
  ],
  'filchs-office': [
    at(2, 8, '被打断的处罚', '费尔奇正要处罚把泥水带进城堡的哈利，楼上传来一声巨响。趁费尔奇跑出去查看，哈利瞥见了桌上的快速念咒课程信封。',
      'An interrupted punishment', 'Filch was about to punish Harry for tracking mud indoors when a crash upstairs drew him away. Left alone in the office, Harry noticed a Kwikspell envelope.'),
  ],
  'girls-bathroom-1f': [
    at(1, 10, '万圣节的巨怪', '一头巨怪把赫敏困在盥洗室里。哈利跳上巨怪的背，罗恩用漂浮咒举起它的木棒。木棒落下，正好砸中巨怪自己的脑袋。',
      'The Halloween troll', 'Hermione was trapped in the bathroom with a mountain troll. Harry clung to its back while Ron levitated its club. The club came down on the troll’s own head.'),
  ],
  staffroom: [
    at(3, 7, '衣柜里的博格特', '卢平把学生带到教工休息室。衣柜里的博格特在纳威面前变成了斯内普。纳威念出滑稽咒，眼前的斯内普顿时穿上了他奶奶的衣服。',
      'The Boggart in the wardrobe', 'Lupin took his class to the staffroom. The Boggart became Snape when it faced Neville. A successful spell dressed it in the clothes of Neville’s grandmother.'),
  ],

  'dada-classroom': [
    at(2, 6, '失控的小精灵', '洛哈特在第一堂防御术课上打开笼子，放出一群康沃尔郡小精灵。它们把纳威吊到吊灯上，抢走了教授的魔杖。最后留下来收拾教室的是哈利、罗恩和赫敏。',
      'Pixies on the loose', 'Lockhart let loose a cage of Cornish pixies in his first lesson. They hung Neville from the chandelier and snatched Lockhart’s wand. Harry, Ron and Hermione were left to clear up.'),
  ],
  'transfiguration-classroom': [
    at(1, 8, '火柴和银针', '麦格教授让一年级新生试着把火柴变成针。下课时，只有赫敏的火柴有了变化。麦格教授举起来给全班看，那根火柴已经泛着银光，一头变尖了。',
      'A match and a needle', 'McGonagall asked the first-years to turn a match into a needle. By the end of the lesson, only Hermione had made a difference. Hers was silvery and pointed at one end.'),
  ],
  'history-of-magic-classroom': [
    at(2, 9, '宾斯教授讲起密室', '赫敏举手打断了宾斯教授的课，问起密室的传说。平日昏昏欲睡的全班同学一下子清醒过来，听他讲述四位创办人的分歧。',
      'A question for Professor Binns', 'Hermione interrupted History of Magic to ask about the Chamber of Secrets. For once, the whole class was wide awake as Professor Binns described the dispute between the founders.'),
  ],
  'hospital-wing': [
    at(2, 10, '重新长出骨头的一夜', '洛哈特的魔咒让哈利右臂的骨头全消失了。庞弗雷夫人给他喝下生骨灵。那天半夜，多比悄悄来到病床旁，承认是自己让游走球追着哈利跑。',
      'A night of Skele-Gro', 'Lockhart had removed the bones in Harry’s right arm. As Harry lay in bed regrowing them, Dobby appeared and confessed to tampering with the Bludger.'),
    at(3, 21, '倒转三小时', '邓布利多离开病房后，赫敏把一条细金链也套到哈利脖子上，转了三下小沙漏。两人再睁眼时，已经回到了三个小时前的门厅。',
      'Three turns back', 'After Dumbledore left the ward, Hermione slipped the fine gold chain around Harry’s neck and turned the hourglass three times. They found themselves in the Entrance Hall three hours earlier.'),
  ],
  'petrified-corridor': [
    at(2, 8, '墙上的警告', '忌辰晚会结束后，哈利循着只有他能听见的声音跑到这条走廊。水漫过地板，墙上出现了密室重开的警告，洛丽丝夫人僵硬地挂在火把支架上。',
      'Writing on the wall', 'After the Deathday Party, Harry followed a voice only he could hear. Water covered the floor. A message announced that the Chamber had been opened, and Mrs Norris hung rigid from a torch bracket.'),
  ],
  'moaning-myrtle-bathroom': [
    at(2, 16, '刻着小蛇的水龙头', '桃金娘记得，自己临死前在洗手池旁看见了一双黄色的眼睛。哈利在一只铜龙头上找到小蛇刻纹，用蛇佬腔打开了通往密室的入口。',
      'A tiny snake on a tap', 'Myrtle remembered seeing yellow eyes near the sinks just before she died. Harry spotted a tiny snake engraved on a copper tap and used Parseltongue to open the entrance to the Chamber.'),
    at(2, 13, '没有字的日记本', '有人把一本旧日记扔进了桃金娘的马桶。哈利拾起湿透的本子，发现内页一片空白，扉页上却留着主人的名字和缩写。',
      'The blank diary', 'Someone had thrown an old diary into Myrtle’s toilet. Harry picked it up and found the pages blank. The name T. M. Riddle was written inside the front cover.'),
  ],
  'headmaster-entrance': [
    at(2, 11, '石像让开的入口', '贾斯廷和差点没头的尼克遭到袭击后，麦格教授带哈利来到石头怪兽面前。她说出口令，石像跳到一旁，露出一道自行旋转上升的楼梯。',
      'The gargoyle steps aside', 'After the attack on Justin and Nearly Headless Nick, McGonagall brought Harry to a stone gargoyle. At her password it sprang aside, revealing a revolving staircase.'),
  ],
  'dada-office': [
    at(4, 35, '第七把钥匙', '三强争霸赛结束后，邓布利多在这间办公室里逐一打开箱子上的锁。转动第七把钥匙，箱底变成一口深坑，真正的穆迪就被关在里面。',
      'The seventh key', 'After the tournament, Dumbledore opened the locks of a trunk in this office one by one. The seventh key revealed a deep pit. The real Mad-Eye Moody was trapped at the bottom.'),
  ],
  'mcgonagall-office': [
    at(5, 29, '哈利的职业咨询', '哈利告诉麦格教授，自己想当傲罗。旁听的乌姆里奇一再插话质疑他的资格，麦格教授当场表示，她会尽全力帮哈利实现这个目标。',
      'Careers advice', 'Harry told McGonagall he wanted to be an Auror. Umbridge sat in on the meeting and repeatedly questioned his chances. McGonagall vowed to help him achieve his ambition.'),
  ],
  'charms-classroom': [
    at(1, 10, '羽毛飘起来了', '弗立维教授让学生两人一组练习漂浮咒。罗恩挥了半天魔杖，羽毛纹丝不动。赫敏纠正了他的发音，轻轻一挥，白羽毛就升到了空中。',
      'A feather takes flight', 'Flitwick paired up the students to practise the Levitation Charm. Ron’s feather refused to move. Hermione corrected his pronunciation and sent the feather floating into the air.'),
  ],
  'trophy-room': [
    at(1, 9, '没有对手的决斗', '哈利和罗恩深夜来到奖品陈列室，等马尔福赴约。马尔福没来，门外却响起了费尔奇的声音。四个偷偷溜出宿舍的学生只好逃跑。',
      'A duel with no opponent', 'Harry and Ron came to the trophy room at midnight to meet Malfoy for a duel. Instead they heard Filch outside. Harry, Ron, Hermione and Neville had to run.'),
  ],
  'umbridge-office': [
    at(5, 13, '不用墨水的羽毛笔', '关禁闭时，乌姆里奇递给哈利一支细长的黑羽毛笔。纸上的字迹每多一行，他的手背上就会浮现出同样的字。',
      'A quill without ink', 'During detention, Umbridge handed Harry a long black quill. With every line he wrote on the parchment, the same words appeared on the back of his hand.'),
  ],
  'forbidden-corridor-4f': [
    at(1, 9, '门后的三头犬', '为了躲开费尔奇，赫敏用开锁咒打开一扇门。门后是一只几乎塞满房间的三头犬。逃出去后，赫敏告诉同伴，狗的脚下还有一扇活板门。',
      'Behind the locked door', 'Fleeing Filch, Hermione unlocked a door. A three-headed dog almost filled the room beyond. Once they were safe, she pointed out what the others had missed. It was standing on a trapdoor.'),
  ],
  'one-eyed-witch': [
    at(3, 10, '雕像背后的入口', '活点地图上，哈利看见了通往霍格莫德的密道。他依照地图的提示轻敲独眼女巫雕像，念出口令，雕像背上的驼峰便向他敞开。',
      'An opening in the statue', 'The Marauder’s Map showed Harry a route into Hogsmeade. Following its hint, he tapped the one-eyed witch and spoke the password. The hump on her back opened.'),
  ],
  library: [
    at(1, 12, '禁书区的尖叫声', '圣诞夜，哈利披着隐形衣越过绳子，想查出尼可·勒梅是谁。他刚翻开一本厚重的黑皮书，书页间就迸出刺耳的尖叫，惊动了费尔奇。',
      'A scream in the Restricted Section', 'On Christmas night Harry slipped past the rope under his Invisibility Cloak to look up Nicolas Flamel. The moment he opened a heavy black book, it screamed, bringing Filch running.'),
    at(4, 26, '在书堆里睡着的勇士', '第二个项目的前夜，哈利到处翻找能让人在水下呼吸的办法。熄灯后他又溜回图书馆，趴在书堆里睡着了。第二天早晨，是多比叫醒了他。',
      'Asleep among the books', 'On the eve of the second task, Harry searched for a way to breathe underwater. He slipped back into the library after closing and fell asleep over the books. Dobby woke him the next morning.'),
  ],
  'mirror-of-erised-room': [
    at(1, 12, '镜子里的家人', '哈利躲进一间堆着旧课桌的教室。镜子里，他身旁站着一群和他有着相同眼睛或膝盖的人。他第一次看见父母和自己站在一起。',
      'A family in the mirror', 'Harry hid in a disused classroom. The mirror showed a crowd around him, some with his eyes, others with his knobbly knees. For the first time, he saw himself with his parents.'),
  ],
  'tapestry-shortcut-5f': [
    at(4, 25, '卡在消失的台阶里', '哈利从级长盥洗室回来，走上挂毯后的近道，一只脚陷进了会消失的台阶。金蛋顺着楼梯滚了下去，一路尖叫，引来了费尔奇。',
      'The vanishing step', 'On the way back from the prefects’ bathroom, Harry’s foot sank into a trick step behind a tapestry. His golden egg tumbled down the stairs, shrieking loudly enough to bring Filch.'),
  ],
  'prefects-bathroom': [
    at(4, 25, '水下的歌声', '按照塞德里克的提示，哈利把金蛋带进浴池。在桃金娘的指点下，他把头也浸入水中。原来刺耳的尖叫声在水下却是一首歌，唱出了第二个项目的线索。',
      'A song underwater', 'Following Cedric’s hint, Harry brought the golden egg into the bath. Myrtle suggested he put his head underwater too. The screech became a song with a clue to the second task.'),
  ],
  'gregory-corridor': [
    at(5, 30, '走廊里的沼泽', '韦斯莱双胞胎离校后，东翼走廊里还留着他们变出来的沼泽。乌姆里奇没能清理掉它，费尔奇只好撑着小船送学生过去上课。',
      'A swamp in the corridor', 'The Weasley twins left a swamp in the east wing. Umbridge could not get rid of it, so Filch had to ferry students across to their lessons.'),
  ],
  'slughorn-office': [
    at(6, 18, '一瓶有毒的蜂蜜酒', '斯拉格霍恩用蜂蜜酒给罗恩庆祝生日。罗恩刚喝了一口便倒在地上。哈利想起魔药课上的知识，找到一块牛黄，塞进罗恩嘴里救了他。',
      'The poisoned mead', 'Slughorn poured mead to celebrate Ron’s birthday. Ron collapsed after a single sip. Remembering a lesson in Potions, Harry found a bezoar and used it to save him.'),
  ],
  'boys-bathroom-7f': [
    at(6, 24, '课本边上的咒语', '哈利在盥洗室撞见正在哭泣的马尔福。两人拔出魔杖，哈利用了混血王子写在书上的神锋无影。听到桃金娘的呼救，斯内普赶来救治马尔福。',
      'A spell from the margins', 'Harry found Malfoy crying in the bathroom. In the duel that followed, Harry used Sectumsempra, a spell from the Prince’s book. Myrtle’s cries brought Snape to Malfoy’s aid.'),
  ],
  'gryffindor-common-room': [
    at(1, 16, '挡在洞口的纳威', '哈利、罗恩和赫敏打算趁夜去保护魔法石，纳威却站出来阻拦他们。他不想让格兰芬多再丢分。赫敏只好对他用了全身束缚咒。',
      'Neville stands his ground', 'As the trio prepared to slip out to protect the Stone, Neville stood in their way. He could not bear to see Gryffindor lose more points. Hermione reluctantly put him in a Full Body-Bind.'),
  ],
  'flitwick-office': [
    at(3, 21, '窗外的巴克比克', '小天狼星被锁在弗立维教授的办公室里，等着摄魂怪前来。哈利和赫敏骑着巴克比克飞到窗前，赫敏打开窗锁，小天狼星终于得以逃走。',
      'A rescue at the window', 'Sirius was locked in Flitwick’s office awaiting the Dementors. Harry and Hermione flew up on Buckbeak, and Hermione opened the window so Sirius could escape.'),
  ],
  'headmaster-office': [
    at(4, 30, '柜子里的石盆', '邓布利多离开办公室后，哈利发现柜子里有一只盛着银色物质的石盆。他俯身细看，突然跌入一段旧日的审判记忆。这是他第一次接触冥想盆。',
      'The basin in the cabinet', 'Alone in Dumbledore’s office, Harry found a stone basin filled with a silvery substance. He leant over it and fell into the memory of a trial. It was his first encounter with a Pensieve.'),
    at(7, 33, '王子的故事', '城堡的战斗暂时停歇，哈利独自来到校长办公室。他把斯内普留下的记忆倒进冥想盆，看见了母亲莉莉和斯内普还是孩子时的模样。',
      'The Prince’s memories', 'During a lull in the battle, Harry went up to the office alone. He poured Snape’s memories into the Pensieve and saw his mother Lily and Snape as children.'),
  ],
  room: [
    at(5, 18, '邓布利多军的第一堂课', '多比告诉了哈利这间屋子的秘密。第一批来练习防御术的学生推开门时，里面已经摆好了书架和软垫。哈利从缴械咒开始教大家。',
      'The first lesson of Dumbledore’s Army', 'Dobby told Harry how to find the room. When the students gathered for their first defence lesson, books and cushions were already waiting for them. Harry began with the Disarming Charm.'),
    at(7, 31, '藏在杂物里的冠冕', '哈利在堆满旧物的房间里找到了拉文克劳的冠冕。克拉布放出的厉火吞没了成堆的杂物，也毁掉了藏在冠冕里的魂器。',
      'The lost diadem', 'Harry found Ravenclaw’s diadem among the piles of hidden objects. The Fiendfyre Crabbe unleashed swept through the room and destroyed the Horcrux.'),
  ],
  'potions-classroom': [
    at(1, 8, '斯内普的三个问题', '第一堂魔药课上，斯内普连问了哈利三个问题。赫敏把手举得越来越高，哈利却连牛黄要去哪里找都答不上来。',
      'Three questions from Snape', 'In his first Potions lesson, Harry faced three questions from Snape. Hermione’s hand shot higher and higher while Harry struggled even to say where he might find a bezoar.'),
    at(6, 9, '写满批注的旧课本', '哈利照着旧课本页边的批注，改用银刀的侧面挤压瞌睡豆。他调出的活地狱汤剂赢得了斯拉格霍恩的奖品，一小瓶福灵剂。',
      'Notes in the margins', 'Following handwritten instructions in a borrowed textbook, Harry crushed a Sopophorous Bean with the flat of a silver knife. His Draught of Living Death won him a tiny bottle of Felix Felicis.'),
  ],
  'snapes-office': [
    at(3, 14, '不肯显形的地图', '斯内普把哈利带进地下办公室，想让那张空白羊皮纸显出秘密。活点地图却接连浮出几位制作者对斯内普的挖苦，他只得叫来卢平。',
      'A map with a sharp tongue', 'Snape tried to coax the secret out of Harry’s blank parchment. Instead, the makers of the Marauder’s Map offered a series of personal insults. Snape summoned Lupin.'),
    at(5, 28, '冥想盆里的往事', '大脑封闭术课中途，斯内普被人叫走。哈利趁机进入冥想盆，看见学生时代的父亲和小天狼星在湖边欺负斯内普。',
      'A glimpse of the past', 'Snape was called away during an Occlumency lesson. Harry looked into the Pensieve and saw his teenage father and Sirius tormenting Snape by the lake.'),
  ],
  'slytherin-common-room': [
    at(2, 12, '两个冒牌跟班', '哈利和罗恩喝下复方汤剂，变成高尔和克拉布的模样，跟着马尔福进了地下休息室。两人从谈话中发现，马尔福也不知道谁是斯莱特林的继承人。',
      'Two impostors', 'Disguised as Goyle and Crabbe by Polyjuice Potion, Harry and Ron followed Malfoy into the common room. They learnt that even Malfoy did not know the identity of Slytherin’s heir.'),
  ],
  kitchen: [
    at(4, 21, '画里的绿梨', '赫敏挠了挠果盘画里的绿梨，梨笑着变成门把手。门后是和大礼堂一样大的厨房。哈利和罗恩在这里见到了已经领工资的多比。',
      'The pear in the painting', 'Hermione tickled a painted pear. It giggled and became a door handle. Beyond it lay a kitchen as large as the Great Hall, where Harry and Ron met Dobby, now earning wages.'),
  ],
  'philosophers-stone-chambers': [
    at(1, 16, '罗恩的棋局', '三人必须代替黑棋中的三枚棋子才能通过房间。罗恩指挥棋局，最后主动让白王后吃掉自己，为哈利将死白王让出了位置。',
      'Ron’s chess game', 'The three friends took the places of black pieces on a giant chessboard. Ron directed the game and let the white queen take him so that Harry could deliver checkmate.'),
  ],
  'chamber-of-secrets': [
    at(2, 17, '刺穿日记本的毒牙', '福克斯把分院帽带进密室，哈利从帽子里抽出了格兰芬多的宝剑。击败蛇怪后，他把一枚毒牙刺进里德尔的日记本。墨水涌出，金妮醒了过来。',
      'The fang and the diary', 'Fawkes brought the Sorting Hat into the Chamber. Harry drew Gryffindor’s sword from it, defeated the Basilisk and plunged a fang into Riddle’s diary. Ink poured out and Ginny woke up.', 'diary'),
  ],
  'gryffindor-tower': [
    at(1, 12, '圣诞清晨的包裹', '圣诞节早晨，哈利发现床脚堆着一小摞礼物。其中一个包裹里滑出一件银灰色的斗篷。他把隐形衣披在肩上，镜子里就只剩下自己的脑袋。',
      'A Christmas parcel', 'On Christmas morning Harry found presents at the foot of his four-poster. A silvery cloak slid out of one parcel. In the mirror, only his head remained visible.'),
  ],
  'ravenclaw-tower': [
    at(7, 29, '鹰形门环的谜语', '卢娜带哈利来到塔楼门前。鹰形门环提出一个问题，听过卢娜的回答才开门。进了圆形休息室，哈利终于在学院创始人的雕像上看清了冠冕的样子。',
      'The eagle’s question', 'Luna answered a question from the eagle knocker to gain entry. Inside the circular common room, Harry studied the shape of the diadem on Rowena Ravenclaw’s statue.'),
  ],
  tower: [
    at(6, 27, '塔顶的黑魔标记', '哈利和邓布利多骑扫帚落在天文塔顶。哈利被定在隐形衣下，眼看着马尔福解除了邓布利多的武装。随后赶到的斯内普在这里杀死了校长。',
      'The Dark Mark above the tower', 'Harry and Dumbledore landed on the tower by broom. Immobilised under the Invisibility Cloak, Harry watched Malfoy disarm Dumbledore. Snape arrived and killed the headmaster.'),
    at(1, 14, '午夜运龙', '哈利和赫敏披着隐形衣，把装着诺伯的箱子抬上高塔。查理的朋友们骑着扫帚赶来，把小龙接走，送往罗马尼亚。',
      'A midnight handover', 'Hidden by the Invisibility Cloak, Harry and Hermione carried Norbert’s crate up the tower. Charlie’s friends arrived by broom to take the young dragon to Romania.'),
  ],
  owlery: [
    at(5, 14, '寄给小天狼星的信', '哈利清早来到猫头鹰棚屋，托海德薇给小天狼星送信。他在这里遇见了秋·张。费尔奇赶来要查信时，猫头鹰已经飞远了。',
      'A letter for Sirius', 'Harry came up to send Hedwig to Sirius and met Cho Chang among the owls. By the time Filch arrived to inspect the letter, Hedwig was already gone.'),
  ],
  'north-tower-divination': [
    at(3, 6, '茶叶里的黑狗', '第一堂占卜课上，学生们交换茶杯，解读杯底的茶叶。特里劳妮教授看了哈利的茶杯，声称里面有一条预示死亡的大黑狗。',
      'A dog in the tea leaves', 'In their first Divination lesson the students swapped teacups to read the leaves. Professor Trelawney saw the shape of a great black dog in Harry’s cup and declared it an omen of death.'),
  ],
};

// Concise orientation where a chapter would imply too much certainty.
// Detailed floor-plan references remain in the separate research atlas.
export const descriptions = {
  'gatehouse-img02': ['这座小门房守着场地西侧的入口。沿外墙往校园里走，还能看到另一座由带翼野猪石像守卫的大门。',
    'This little gatehouse marks a western entrance. Elsewhere along the boundary, winged stone boars stand guard over the main gates.'],
  scrivenshafts: ['村里买文具的好去处。店里有各色墨水，也有用野鸡尾羽制成的羽毛笔。',
    'A village stationer stocking coloured inks and quills made from pheasant tail feathers.'],
  'dervish-banges': ['沿霍格莫德大街走到快尽头，就能找到这家魔法用品店。这里也接修损坏的魔法仪器。',
    'Near the end of Hogsmeade’s High Street, Dervish and Banges sells magical equipment and takes in broken instruments for repair.'],
  'house-hourglasses': ['门厅里立着四只装满宝石的巨大沙漏，每个学院一只。学生为学院赢得分数，宝石就会落进沙漏的下半部。',
    'Four great hourglasses in the Entrance Hall keep the house scores. As a house earns points, jewels fall into the lower bulb.'],
  'muggle-studies-classroom': ['这门选修课从巫师的角度研究普通人的生活。书里没有写明教室的门牌，地图将它标在二楼。',
    'This elective studies ordinary life from a wizard’s perspective. The room is placed on the first floor here, though its precise position is uncertain.'],
  'gryffindor-shortcut-4f': ['这段近道通向格兰芬多塔楼的方向。在地图上对照楼上各层，可以看出它避开了大楼梯的绕行。',
    'This shortcut leads towards Gryffindor Tower, bypassing the longer route by the main staircase.'],
  'student-bathroom-5f': ['这是普通学生使用的盥洗室。那间装着大浴池和彩色水龙头的级长盥洗室还要再上一层。',
    'An ordinary student washroom. The prefects’ bathroom with its huge bath and colourful taps is one floor higher.'],
  'collapsed-hogsmeade-passage': ['镜子后面曾经藏着一条通往霍格莫德的路。弗雷德和乔治走过这条密道，后来它塌了。',
    'A mirror once hid a passage to Hogsmeade. Fred and George knew the way through before it caved in.'],
  'gryffindor-shortcut-5f': ['这条近道藏在五楼，往格兰芬多公共休息室的方向延伸。城堡里连同一学院的学生也未必知道所有的路。',
    'A shortcut towards the Gryffindor common room. Even pupils in the same house don’t all know the same ways through the castle.'],
  'hufflepuff-common-room': ['厨房附近的走廊里堆着木桶，赫奇帕奇的入口就藏在其中。休息室的圆窗挨着地面，可以看见外面的草叶。',
    'Barrels in the kitchen corridor conceal the Hufflepuff entrance. The common room’s round windows are close enough to the ground to see the grass outside.'],
  'movie-entrance-courtyard': ['银幕上的大礼堂前有一座石砌庭院。沿庭院向下的长石阶可以一直走到湖边船屋。',
    'A paved court in front of the Great Hall. A long flight of steps runs down towards the boathouse on the lake.'],
  'movie-moving-staircases': ['大礼堂旁的圆锥顶高塔里，层层石阶架在空中。楼梯会转向，将原本分开的平台接在一起。',
    'Inside the conical tower beside the Great Hall, flights of stairs swing across open space to connect different landings.'],
  'movie-quad-courtyard': ['四周的拱廊围出一片露天庭院。透过成排的尖拱，能望见对面的塔楼和屋顶。',
    'Covered walks frame an open court, with views through the pointed arches to the roofs and towers opposite.'],
  'movie-viaduct': ['从入口庭院向外看，一排高大的石拱跨过深谷，把大礼堂一侧和对面的城堡连在一起。',
    'From the entrance court a line of tall stone arches spans the ravine, linking the Great Hall side to the buildings opposite.'],
  'movie-stone-bridge': ['这座石桥连接城堡的两翼。从桥上经过时，脚下的山谷在两侧展开。',
    'This stone bridge links two wings of the castle, with the valley opening out on both sides.'],
  'movie-clock-tower': ['大钟下方的广场通向木廊桥。沿桥一路走下去，就能到达山坡上的日晷花园。',
    'The court below the great clock opens onto the covered bridge. Across the bridge lies the hillside sundial garden.'],
  'movie-covered-bridge': ['木廊桥从钟塔广场伸向山坡。长长的屋顶顺着桥面起伏，桥的另一端通往海格小屋。',
    'A long timber roof follows the uneven deck of the bridge from the Clock Court towards the hillside above Hagrid’s hut.'],
  'movie-stone-circle': ['廊桥尽头的坡地上立着一圈巨石。电影里，赫敏在这里给了马尔福一拳。',
    'A ring of standing stones marks the far end of the bridge. In the film Hermione punches Malfoy here.'],
  'movie-central-tower': ['中央塔从城堡的屋顶间拔起。用它作参照，可以辨认附近的中央庭院和黑塔。',
    'The central tower rises above the surrounding roofs. It is a useful landmark for finding the Quad and the Dark Tower.'],
  'movie-long-gallery': ['中央庭院一侧是狭长的哥特式回廊。连续的高窗和拱门将几座建筑连在一起。',
    'A long Gothic gallery runs along one side of the Quad, linking the buildings with a succession of high windows and arches.'],
  'movie-bridge-24': ['这座窄木桥悬在深谷上方，从格兰芬多塔楼一侧通往中央塔一带。',
    'This narrow wooden crossing hangs over the ravine between the Gryffindor Tower side of the castle and the central towers.'],
  'movie-dark-tower': ['电影《阿兹卡班的囚徒》里，小天狼星被关在这座高塔。原著把囚禁地点写在弗立维教授的办公室。',
    'In the film Prisoner of Azkaban, Sirius is held in this tower. The novel places him in Professor Flitwick’s office.'],
};
