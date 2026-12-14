import { places } from './story.js';
import { scenes } from './exploration.js';

// Each path names the next stop, not a claim that the rooms share a door.
// A pin is anchored to the source painting: [x, y, portraitX?, portraitY?].
const path = (to, label, pin, sound = 'walk') => ({ to, label, pin, sound });

export const secretPlaces = {
  passage: {
    name: '八楼走廊', en: 'Seventh Floor', focus: 12,
    alt: '巨怪跳芭蕾的挂毯对面是一段空墙。走廊尽头，高窗映着月光。',
    chapter: '《凤凰社》第十八章',
    book: '这里是英制的 Seventh Floor。傻巴拿巴想教巨怪跳芭蕾舞，挂毯上织的就是这桩倒霉事。',
    note: '留心挂毯对面的墙。窗子和那只一人高的花瓶，正好在这段墙的两头。',
    sights: [
      ['挂毯上的巨怪', 13, 35, '巨怪踮起脚尖，笨拙地转了个身。\n你顺着它的视线望向走廊对面。那儿什么也没有。'],
      ['空白的墙', 60, 43, '你想起一句悄悄话。把最需要的地方想清楚，别分心。\n在墙前走过三趟，再看。'],
    ],
  },
  room: {
    name: '有求必应屋', en: 'Room of Requirement', focus: 54,
    alt: '宽敞的房间里摆着书架和大丝垫。火光落在一面带着裂纹的照妖镜上。',
    chapter: '《凤凰社》第十八章',
    book: '想着自己真正需要的地方，在傻巴拿巴挂毯对面的墙前走过三次，门就会出现。房间会随需要而改变。',
    note: '这里取小说里秘密练习室的样子，墙边有书架和大丝垫，还能找到带裂纹的照妖镜。电影布景则可见大面积镜墙与壁炉。',
    sights: [
      ['照妖镜的裂纹', 54, 36, '火光在镜子里一分为二。你伸出手，却迟迟没有碰那道裂纹。\n你知道照妖镜里可能出现谁，便又把手放下了。'],
      ['一摞大丝垫', 76, 62, '你试着往后一倒，陷进一大堆松软的丝垫里。\n这下，摔多少次都不怕了。'],
    ],
  },
};

export const walks = {
  lake: {
    title: '初抵霍格沃茨',
    text: '没有人划桨，小船却自己离了岸。\n前面那盏船灯一晃，在悬崖下消失了。',
    paths: [
      path('cove', '驶向崖下', [55, 55, 66, 42], 'boat'),
      path('black-lake-landing', '黑湖渡口', [18, 53, 12, 56], 'boat'),
      path('durmstrang-ship', '德姆斯特朗之船', [88, 59, 88, 63], 'boat'),
    ],
  },
  cove: {
    text: '低头穿过常春藤，四周忽然一片漆黑。\n再见到灯光时，船底已擦上了碎石。有人正沿着岩道往上走。',
    paths: [path('doors', '沿岩道上行', [86, 35], 'gravel'),
      path('movie-entrance-courtyard', '入口庭院', [42, 58], 'gravel')],
  },
  doors: {
    text: '湿漉漉的草叶擦过脚踝。登上最后一级石阶，\n你听见三下敲门声，门里有脚步声越来越近。',
    paths: [path('entrance', '跨过门槛', [65, 55], 'entrance'),
      path('great-lawn', '大草坪', [22, 65], 'gravel')],
  },
  entrance: {
    text: '右手边传来餐具的轻响。楼梯上方，有人在窃窃私语。\n你正犹豫去哪儿，一股热面包的香气从楼下飘了上来。',
    paths: [
      path('stairs', '登上楼梯', [32, 55, 41, 53]),
      path('hall', '推开双门', [85, 51, 84, 48], 'entrance'),
      path('pear', '循香下楼', [12, 61, 14, 61]),
    ],
  },
  hall: {
    text: '金盘碰了一下。隔着长桌，你听见有人小声说，\n“想找厨房？去楼下挠一挠那幅画里的梨。”',
    paths: [path('pear', '经门厅下楼', [50, 64, 50, 62]),
      path('violet-rear-chamber', '礼堂后室', [76, 48]),
      path('waiting-chamber', '新生等候室', [19, 47])],
  },
  pear: {
    text: '烤面包的香味到了这里，忽然浓得不像话。\n你贴近画布，听见里面有人把锅盖放下了。',
    paths: [],
  },
  handle: {
    place: 'pear', focus: 64,
    text: '绿梨咯咯地笑起来。你还没缩回手，指尖就碰到了冰凉的金属。',
    paths: [path('kitchen', '拉开画门', [67, 39], 'entrance')],
    hideSights: true,
  },
  kitchen: {
    text: '一只小精灵把热蛋糕塞到你手里。你咬了一口，\n顺着四张长桌望过去，忽然想起楼上礼堂里的座次。',
    paths: [path('entrance', '回到门厅', [50, 68]),
      path('hufflepuff-common-room', '赫奇帕奇休息室', [79, 50]),
      path('potions-classroom', '魔药课教室', [16, 47])],
  },
  stairs: {
    text: '画里的老先生问你要去哪儿。你还没开口，他先压低了声音。\n“要是找不到练习的地方，去楼上找跳芭蕾的巨怪。”',
    paths: [
      path('passage', '上八楼', [72, 52]),
      path('library', '往图书馆', [35, 49]),
      path('owlery', '往西塔楼', [53, 24]),
    ],
  },
  library: {
    text: '天色一点一点暗下来。羽毛笔停住了，\n有人合上书，抱着望远镜从你身旁匆匆走过。',
    paths: [path('tower', '去上天文课', [52, 46]), path('stairs', '回大楼梯', [37, 69]),
      path('mirror-of-erised-room', '厄里斯魔镜', [86, 35])],
  },
  tower: {
    text: '午夜，最后几级螺旋梯通向星空。\n你把星图压在肘下。风是从湖那边来的。',
    paths: [path('owlery', '清晨去西塔楼', [23, 51]), path('stairs', '沿螺旋梯下楼', [72, 66]),
      path('ravenclaw-tower', '拉文克劳塔楼', [54, 32])],
  },
  owlery: {
    text: '你刚伸出手，那只褐色的猫头鹰就挪近了几步。\n你告诉它今天没有信。它犹豫了一下，还是留在了你身边。',
    paths: [path('stairs', '下西塔楼', [39, 66]), path('tower', '午夜去观星', [60, 37]),
      path('flitwick-office', '弗立维办公室', [82, 52])],
  },
  passage: {
    text: '你想找一间没人打扰的练习室。挂毯对面的墙光秃秃的。\n你把这个念头牢牢记在心里，沿墙走向窗边。',
    paths: [path('turn', '走到窗前', [30, 56])],
  },
  turn: {
    place: 'passage', focus: 84,
    alt: '从窗前回头望，空墙延伸到一只一人高的花瓶旁。跳舞的巨怪在右侧。',
    text: '你在窗前转过身。那段墙的另一头，立着一只一人高的花瓶。\n一间没人打扰的练习室。你又默念了一遍。',
    paths: [path('again', '折回花瓶旁', [68, 58])],
  },
  again: {
    place: 'passage', art: 'passage',
    text: '走到花瓶旁，身后还是一整面石墙。\n你没让自己分心。再走一趟。',
    paths: [path('unveiled', '再走向窗边', [30, 56], 'unveil')],
  },
  unveiled: {
    place: 'passage', focus: 63, hideSights: true,
    alt: '空墙上出现了一扇擦得锃亮的木门，黄铜把手反射着火光。',
    text: '这次，火光在什么东西上闪了一下。\n刚才还是石头的地方，多了一只黄铜把手。',
    paths: [path('room', '拉开木门', [65, 54], 'entrance')],
  },
  room: {
    title: '有求必应屋',
    text: '你轻轻带上门。走廊里的声音一下子都消失了。\n书架、丝垫，还有足够宽敞的空地。正是你需要的地方。',
    paths: [path('stairs', '走回大楼梯', [48, 68]),
      path('gryffindor-common-room', '格兰芬多休息室', [21, 49]),
      path('headmaster-office', '校长办公室', [82, 41])],
  },
};

// Keep old save keys and the two interactive approaches. A first visit starts
// outside the secret entrance. Only a visit to the room itself counts.
export const atlasKeys = {
  'black-lake': 'lake',
  'ivy-curtain-boathouse': 'cove',
  'oak-front-doors': 'doors',
  'entrance-hall': 'entrance',
  'marble-staircase': 'stairs',
  'great-hall': 'hall',
  library: 'library',
  'room-of-requirement': 'room',
  kitchens: 'kitchen',
  'astronomy-tower': 'tower',
  'west-tower-owlery': 'owlery',
};
export const approaches = { kitchen: 'pear', room: 'passage' };

const stops = { ...places, ...secretPlaces, ...scenes };
for (const [id, scene] of Object.entries(scenes)) {
  walks[id] = {
    text: scene.text,
    paths: scene.exits.map(([to, x, y]) => path(to, stops[to].name, [x, y])),
  };
}
