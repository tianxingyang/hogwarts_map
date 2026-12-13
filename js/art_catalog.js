/**
 * Custom Local Visual Artwork Catalog for Hogwarts Map
 * Maps all 103 locations, 12 routes, 11 castle floors, and 7 book-vs-film topics
 * to bespoke sepia-ink & watercolor parchment illustrations in assets/.
 */

import { t } from "./i18n.js";

export const FOOTPRINTS_STRIP_SRC = "assets/marauder-footprints-strip.png";
export const CHRONICLE_CREST_SRC = "assets/vn-chronicler-crest.png";

export const REGION_ART = {
  overview: {
    id: "overview",
    src: "assets/overview-world-atlas.png",
    backdropSrc: "assets/overview-world-atlas.png",
    title: t("霍格沃茨全境立体图卷"),
    subtitle: t("湖泊、高地、城堡塔楼与巫师村落的立体长卷"),
    caption: t("霍格沃茨全境立体图卷 · 湖泊、高地、城堡与村落总览"),
  },
  grounds: {
    id: "grounds",
    src: "assets/portal-grounds-vignette.png",
    backdropSrc: "assets/grounds-terrain-wash.png",
    title: t("校园高地与黑湖禁林"),
    subtitle: t("渡口灯船、夜骐马车道、温室与禁林边陲"),
    caption: t("暮色自黑湖水面铺开，新生灯船与林边微光交织成校园疆域"),
  },
  castle: {
    id: "castle",
    src: "assets/portal-castle-vignette.png",
    backdropSrc: "assets/castle-cutaway-bg.png",
    title: t("霍格沃茨城堡与塔楼"),
    subtitle: t("地下幽室、八层主楼与耸入夜空的五大高塔"),
    caption: t("循英中楼层校订步入城堡纵深，自地牢与礼堂拾级直上云端塔尖"),
  },
  hogsmeade: {
    id: "hogsmeade",
    src: "assets/portal-hogsmeade-vignette.png",
    backdropSrc: "assets/hogsmeade-street-map.png",
    title: t("霍格莫德村与列车驿站"),
    subtitle: t("积雪歪斜的屋檐、大街商铺与山坡尽头的棚屋"),
    caption: t("越过铁道与石墙，步入灯窗温暖的全巫师村落大街"),
  },
  routes: {
    id: "routes",
    src: "assets/portal-routes-vignette.png",
    backdropSrc: "assets/routes-underground-bg.png",
    title: t("隐秘通道与地下脉络"),
    subtitle: t("挂毯暗门、怪兽螺旋梯与通往村落的秘径"),
    caption: t("墨迹流淌于石壁与地底之间，勾连起霍格沃茨所有隐藏通路"),
  },
};

export function getOverviewArtwork() {
  return {
    src: REGION_ART.overview.src,
    title: REGION_ART.overview.title,
    caption: REGION_ART.overview.caption,
  };
}

export function getRegionArtwork(regionId) {
  return REGION_ART[regionId] || REGION_ART.overview;
}

const LOCATION_ART = {
  // Grounds & Perimeter Landmarks
  "hogsmeade-station": { src: "assets/map-hogwarts-express.png", caption: t("霍格沃茨特快与霍格莫德车站") },
  "carriage-road": { src: "assets/map-hogwarts-express.png", caption: t("车站至正门的夜骐马车坡道") },
  "black-lake-landing": { src: "assets/map-black-lake-squid.png", caption: t("黑湖渡口与新生灯笼小船") },
  "black-lake": { src: "assets/map-black-lake-squid.png", caption: t("黑湖水纹、巨乌贼与湖畔灯船") },
  "ivy-curtain-boathouse": { src: "assets/map-black-lake-squid.png", caption: t("常春藤帐幔、地下码头与船库") },
  "event-harry-patronus": { src: "assets/map-black-lake-squid.png", caption: t("黑湖岸边的银色守护神光芒") },
  "event-dementors-kiss": { src: "assets/map-black-lake-squid.png", caption: t("摄魂怪盘旋的黑湖寒岸") },
  "main-gates": { src: "assets/map-main-gates.png", caption: t("带翅膀野猪石柱正门") },
  "gatehouse-img02": { src: "assets/map-main-gates.png", caption: t("西侧石门与门房守卫通道") },
  "oak-front-doors": { src: "assets/map-hogwarts-castle.png", caption: t("霍格沃茨城堡橡木大门与石阶") },
  "great-lawn": { src: "assets/map-hogwarts-castle.png", caption: t("城堡崖顶与开阔大草坪") },
  "flying-lawn": { src: "assets/map-quidditch-pitch.png", caption: t("飞行课草坪与魁地奇远景") },
  "quidditch-pitch": { src: "assets/map-quidditch-pitch.png", caption: t("魁地奇球场阶梯看台与金色圆环") },
  "greenhouses": { src: "assets/map-greenhouses.png", caption: t("维多利亚肋拱草药课温室") },
  "vegetable-pumpkin-patch": { src: "assets/map-hagrids-hut.png", caption: t("菜地、巨型南瓜田与海格小屋") },
  "hagrids-hut": { src: "assets/map-hagrids-hut.png", caption: t("禁林边缘的海格石屋与南瓜地") },
  "forbidden-forest": { src: "assets/map-forbidden-forest.png", caption: t("迷雾缭绕的古老禁林") },
  "dragon-pavilion": { src: "assets/map-forbidden-forest.png", caption: t("禁林边三强争霸赛龙馆") },
  "stables-paddock": { src: "assets/map-forbidden-forest.png", caption: t("禁林外缘的有翼兽围场") },
  "event-snape-quirrell": { src: "assets/map-forbidden-forest.png", caption: t("禁林幽深树影间的密谈处") },
  "event-crouch-discovered": { src: "assets/map-forbidden-forest.png", caption: t("禁林边缘的暮色小径") },
  "event-lupin-transforms": { src: "assets/map-whomping-willow.png", caption: t("满月下的打人柳外荒地") },
  "whomping-willow": { src: "assets/map-whomping-willow.png", caption: t("盘根错节的打人柳与树洞机关") },
  "beauxbatons-carriage": { src: "assets/scene-beauxbatons-durmstrang.png", caption: t("布斯巴顿天马飞车与德姆斯特朗大船") },
  "durmstrang-ship": { src: "assets/scene-beauxbatons-durmstrang.png", caption: t("自黑湖漩涡浮现的德姆斯特朗帆船") },

  // Movie Grounds & Castle Bridges / Courtyards
  "movie-entrance-courtyard": { src: "assets/scene-clocktower-courtyard.png", caption: t("悬崖入口庭院与钟楼连廊") },
  "movie-viaduct": { src: "assets/scene-astronomical-bridge.png", caption: t("横跨苏格兰幽谷的高架石桥与主堡群塔") },
  "movie-stone-bridge": { src: "assets/scene-astronomical-bridge.png", caption: t("连缀主堡与场地的石砌拱桥") },
  "movie-covered-bridge": { src: "assets/scene-astronomical-bridge.png", caption: t("横跨幽谷的木构廊桥与石拱倒影") },
  "movie-stone-circle": { src: "assets/scene-clocktower-courtyard.png", caption: t("通向海格小屋的环状石堆高地") },
  "movie-clock-tower": { src: "assets/scene-clocktower-courtyard.png", caption: t("钟塔巨型钟摆与喷泉广场") },
  "movie-quad-courtyard": { src: "assets/scene-clocktower-courtyard.png", caption: t("四合院拱廊与中央庭院") },
  "movie-bridge-24": { src: "assets/scene-astronomical-bridge.png", caption: t("悬跨深壑连通塔楼群的高空连桥") },
  "movie-long-gallery": { src: "assets/castle-greathall-plan.png", caption: t("哥特尖拱长廊与彩窗光影") },
  "movie-moving-staircases": { src: "assets/scene-grand-staircase.png", caption: t("移动楼梯主塔与肖像画墙") },
  "movie-central-tower": { src: "assets/map-hogwarts-castle.png", caption: t("主堡中央高塔群") },
  "movie-dark-tower": { src: "assets/scene-ravenclaw-astronomy.png", caption: t("月夜高耸的石砌黑塔") },

  // Hogsmeade Village & Outskirts
  "hogsmeade-village": { src: "assets/hogsmeade-street-map.png", caption: t("雪意薄笼的霍格莫德村与曲折大街") },
  "shrieking-shack": { src: "assets/portal-hogsmeade-vignette.png", caption: t("暮雪山坡尽头孤立的尖叫棚屋") },
  "sirius-cavern": { src: "assets/map-hogsmeade-village.png", caption: t("霍格莫德东侧山坡外缘的隐秘岩洞") },
  "honeydukes": { src: "assets/scene-hogsmeade-taverns.png", caption: t("灯火暖亮的蜂蜜公爵糖果店与地窖入口") },
  "zonkos": { src: "assets/scene-hogsmeade-taverns.png", caption: t("橱窗琳琅的佐科笑料店") },
  "madam-puddifoots": { src: "assets/scene-hogsmeade-taverns.png", caption: t("支巷灯影间的帕笛芙夫人茶馆") },
  "three-broomsticks": { src: "assets/scene-hogsmeade-taverns.png", caption: t("暖意氤氲的三把扫帚酒吧") },
  "scrivenshafts": { src: "assets/map-hogsmeade-village.png", caption: t("霍格莫德大街中段的文人居羽毛笔店") },
  "gladrags": { src: "assets/map-hogsmeade-village.png", caption: t("陈列各色巫师袍服的风雅牌服装店") },
  "hogsmeade-post-office": { src: "assets/map-hogsmeade-village.png", caption: t("猫头鹰栖满架台的霍格莫德邮局") },
  "hogs-head": { src: "assets/scene-hogsmeade-taverns.png", caption: t("偏巷深处昏暗粗砺的猪头酒吧") },
  "dervish-banges": { src: "assets/map-hogsmeade-village.png", caption: t("大街东段的德维斯-班斯魔法用品店") },
  "stile-end-road": { src: "assets/portal-hogsmeade-vignette.png", caption: t("越过村尾梯凳的乡野山径") },

  // 1F Entrance Hall & Great Hall
  "great-hall": { src: "assets/scene-great-hall.png", caption: t("悬浮蜡烛与星空穹顶下的大礼堂") },
  "violet-rear-chamber": { src: "assets/castle-greathall-plan.png", caption: t("大礼堂后方带肖像的拱顶小室") },
  "entrance-hall": { src: "assets/scene-grand-staircase.png", caption: t("火把高墙的宏伟门厅与大理石阶") },
  "marble-staircase": { src: "assets/scene-grand-staircase.png", caption: t("通往高层的豪华大理石楼梯") },
  "house-hourglasses": { src: "assets/castle-greathall-plan.png", caption: t("门厅拱廊旁的四学院计分沙漏") },
  "waiting-chamber": { src: "assets/castle-greathall-plan.png", caption: t("分院仪式前的新生等候石室") },
  "filchs-office": { src: "assets/scene-secret-passages.png", caption: t("门厅楼梯后方的费尔奇办公室") },
  "broom-cupboard": { src: "assets/scene-secret-passages.png", caption: t("门厅一隅的隐蔽扫帚间") },
  "staffroom": { src: "assets/scene-headmaster-office.png", caption: t("镶木板墙的教工休息室") },
  "classroom-11": { src: "assets/scene-magic-classroom.png", caption: t("左侧拱廊与十一号魔法教室") },
  "girls-bathroom-1f": { src: "assets/scene-chamber-secrets.png", caption: t("一楼石砌女生盥洗室") },

  // 2F–7F Key Chambers & Classrooms
  "dada-classroom": { src: "assets/scene-magic-classroom.png", caption: t("悬吊龙骨灯架的黑魔法防御术教室") },
  "transfiguration-classroom": { src: "assets/scene-magic-classroom.png", caption: t("高窗采光的变形术教室") },
  "history-of-magic-classroom": { src: "assets/scene-magic-classroom.png", caption: t("古籍成堆的魔法史教室") },
  "muggle-studies-classroom": { src: "assets/scene-magic-classroom.png", caption: t("二楼走廊的麻瓜研究教室") },
  "charms-classroom": { src: "assets/scene-magic-classroom.png", caption: t("羽翼漂浮的魔咒课教室") },
  "hospital-wing": { src: "assets/scene-clocktower-courtyard.png", caption: t("采光良好的校医务室拱廊") },
  "petrified-corridor": { src: "assets/scene-secret-passages.png", caption: t("石墙积水的二楼石化走廊") },
  "moaning-myrtle-bathroom": { src: "assets/scene-chamber-secrets.png", caption: t("暗藏蛇语入口的桃金娘盥洗室") },
  "headmaster-entrance": { src: "assets/scene-headmaster-office.png", caption: t("三楼石头怪兽与自动螺旋石梯") },
  "dada-office": { src: "assets/scene-headmaster-office.png", caption: t("三楼黑魔法防御术教师办公室") },
  "mcgonagall-office": { src: "assets/scene-headmaster-office.png", caption: t("麦格教授的石砌书房办公室") },
  "trophy-room": { src: "assets/castle-greathall-plan.png", caption: t("水晶奖杯柜与盔甲长廊") },
  "umbridge-office": { src: "assets/scene-headmaster-office.png", caption: t("四楼教职办公室空间") },
  "forbidden-corridor-4f": { src: "assets/scene-forbidden-corridor.png", caption: t("四楼右侧禁区尽头与三头犬镇守的活板门") },
  "one-eyed-witch": { src: "assets/scene-secret-passages.png", caption: t("独眼驼背女巫雕像与通往蜂蜜公爵的密道") },
  "gryffindor-shortcut-4f": { src: "assets/scene-grand-staircase.png", caption: t("挂毯与楼梯间的四楼捷径") },
  "library": { src: "assets/scene-library-ror.png", caption: t("铁链禁书区与哥特穹顶图书馆") },
  "mirror-of-erised-room": { src: "assets/scene-library-ror.png", caption: t("安放厄里斯魔镜的废弃教室") },
  "student-bathroom-5f": { src: "assets/castle-greathall-plan.png", caption: t("五楼走廊石砌学生盥洗室") },
  "tapestry-shortcut-5f": { src: "assets/scene-grand-staircase.png", caption: t("五楼至二楼挂毯近路与消失台阶") },
  "collapsed-hogsmeade-passage": { src: "assets/scene-secret-passages.png", caption: t("五楼镜子后已塌陷的霍格莫德密道") },
  "gryffindor-shortcut-5f": { src: "assets/scene-gryffindor-tower.png", caption: t("五楼通往格兰芬多塔楼的捷径") },
  "prefects-bathroom": { src: "assets/castle-greathall-plan.png", caption: t("六楼彩窗与石雕的级长盥洗室") },
  "gregory-corridor": { src: "assets/scene-secret-passages.png", caption: t("东侧马屁精格雷戈里雕像与沼泽走廊") },
  "slughorn-office": { src: "assets/scene-headmaster-office.png", caption: t("七楼斯拉格霍恩的宽敞办公室") },
  "boys-bathroom-7f": { src: "assets/castle-greathall-plan.png", caption: t("七楼走廊男生盥洗室") },

  // 8F, Dungeon, Deep & Five Towers
  "gryffindor-common-room": { src: "assets/scene-gryffindor-tower.png", caption: t("炉火温暖的格兰芬多公共休息室") },
  "flitwick-office": { src: "assets/scene-headmaster-office.png", caption: t("八楼塔侧的弗立维教授办公室") },
  "headmaster-office": { src: "assets/scene-headmaster-office.png", caption: t("冥想盆、银器与螺旋梯环绕的校长室") },
  "room-of-requirement": { src: "assets/scene-library-ror.png", caption: t("石墙间悄然浮现的有求必应屋大门") },
  "potions-classroom": { src: "assets/scene-slytherin-dungeon.png", caption: t("坩埚与药瓶环伺的地下魔药课教室") },
  "snapes-office": { src: "assets/scene-slytherin-dungeon.png", caption: t("玻璃标本瓶林立的斯内普地牢办公室") },
  "slytherin-common-room": { src: "assets/scene-slytherin-dungeon.png", caption: t("黑湖水底微光映照的斯莱特林休息室") },
  "kitchens": { src: "assets/scene-hufflepuff-kitchens.png", caption: t("水果静物画后炉火正旺的地下厨房") },
  "hufflepuff-common-room": { src: "assets/scene-hufflepuff-kitchens.png", caption: t("橡木酒桶拱廊后的赫奇帕奇休息室") },
  "philosophers-stone-chambers": { src: "assets/scene-forbidden-corridor.png", caption: t("活板门之下的魔法石七层关卡") },
  "chamber-of-secrets": { src: "assets/scene-chamber-secrets.png", caption: t("蛇雕石柱与圆盘蛇锁守护的密室") },
  "gryffindor-tower": { src: "assets/scene-gryffindor-tower.png", caption: t("高耸的格兰芬多塔楼与红金休息室") },
  "ravenclaw-tower": { src: "assets/scene-ravenclaw-astronomy.png", caption: t("直入夜空的拉文克劳西侧高塔") },
  "astronomy-tower": { src: "assets/scene-ravenclaw-astronomy.png", caption: t("浑天仪与望远镜矗立的最高天文塔") },
  "west-tower-owlery": { src: "assets/scene-owlery-divination.png", caption: t("猫头鹰栖息于木梁之间的西塔楼棚屋") },
  "north-tower-divination": { src: "assets/scene-owlery-divination.png", caption: t("水晶球与螺旋木梯通达的北塔楼占卜阁楼") },
};

const ROUTE_ART = {
  r1: { src: "assets/map-black-lake-squid.png", caption: t("新生灯船横渡黑湖与常春藤地下码头") },
  r2: { src: "assets/map-hogwarts-express.png", caption: t("霍格沃茨特快抵达车站与四轮马车盘山道") },
  r3: { src: "assets/scene-hufflepuff-kitchens.png", caption: t("门厅左右下行分流：地牢魔药区 vs 厨房与赫奇帕奇") },
  r4: { src: "assets/scene-headmaster-office.png", caption: t("三楼石头怪兽背后的自动螺旋梯直通八楼校长室") },
  r5: { src: "assets/scene-grand-staircase.png", caption: t("二楼至三楼教师办公室直连梯道") },
  r6: { src: "assets/scene-grand-staircase.png", caption: t("五楼挂毯近路与暗藏机关的消失台阶") },
  r7: { src: "assets/scene-gryffindor-tower.png", caption: t("四楼/五楼直抵格兰芬多塔楼的近道") },
  r8: { src: "assets/scene-secret-passages.png", caption: t("轻敲独眼驼背女巫雕像步入蜂蜜公爵地道") },
  r9: { src: "assets/scene-library-ror.png", caption: t("五楼镜后已坍塌的霍格莫德密道") },
  r10: { src: "assets/map-whomping-willow.png", caption: t("按住打人柳树节潜入尖叫棚屋秘密隧道") },
  r11: { src: "assets/scene-forbidden-corridor.png", caption: t("四楼右侧禁区活板门直通魔法石深层关卡") },
  r12: { src: "assets/scene-chamber-secrets.png", caption: t("桃金娘盥洗室蛇语管道直坠地下深处密室") },
};

const FLOOR_BACKDROP = {
  deep: { src: "assets/scene-chamber-secrets.png", opacity: 0.22 },
  dungeon: { src: "assets/scene-slytherin-dungeon.png", opacity: 0.2 },
  "1f": { src: "assets/castle-greathall-plan.png", opacity: 0.24 },
  "2f": { src: "assets/scene-magic-classroom.png", opacity: 0.2 },
  "3f": { src: "assets/scene-clocktower-courtyard.png", opacity: 0.2 },
  "4f": { src: "assets/scene-forbidden-corridor.png", opacity: 0.2 },
  "5f": { src: "assets/scene-library-ror.png", opacity: 0.2 },
  "6f": { src: "assets/castle-greathall-plan.png", opacity: 0.19 },
  "7f": { src: "assets/scene-grand-staircase.png", opacity: 0.2 },
  "8f": { src: "assets/scene-headmaster-office.png", opacity: 0.2 },
  towers: { src: "assets/scene-owlery-divination.png", opacity: 0.2 },
};

const BVF_ART = {
  "bvf-floor-rule": { src: "assets/castle-cutaway-bg.png", caption: t("十层城堡剖面与英中楼层对照") },
  "bvf-directors": { src: "assets/scene-astronomical-bridge.png", caption: t("斯图尔特·克雷格模型与卡隆钟塔廊桥串联") },
  "bvf-front-entrance": { src: "assets/scene-grand-staircase.png", caption: t("大门厅、计分沙漏与大理石阶演进") },
  "bvf-boathouse-shack": { src: "assets/map-black-lake-squid.png", caption: t("原著常春藤地下码头 vs 电影湖畔船库") },
  "bvf-west-tower": { src: "assets/scene-owlery-divination.png", caption: t("西塔楼、猫头鹰棚屋与黑塔对照") },
  "bvf-classroom-moves": { src: "assets/scene-magic-classroom.png", caption: t("原著与电影中的教室与场景迁徙") },
  "bvf-orientations": { src: "assets/map-whomping-willow.png", caption: t("多版本场地指北与打人柳位置考据") },
};

export function getLocationArtwork(loc) {
  if (!loc) return { src: "assets/map-hogwarts-castle.png", caption: t("霍格沃茨城堡全貌") };
  if (LOCATION_ART[loc.id]) return LOCATION_ART[loc.id];
  if (loc.floorId === "hogsmeade") {
    return { src: "assets/map-hogsmeade-village.png", caption: t("雪覆屋顶的霍格莫德魔法村与尖叫棚屋") };
  }
  if (loc.floorId === "grounds") {
    return { src: "assets/map-hogwarts-castle.png", caption: t("霍格沃茨城堡与周边高地场地") };
  }
  if (loc.category === "classroom") {
    return { src: "assets/scene-magic-classroom.png", caption: t("霍格沃茨哥特拱窗魔法教室") };
  }
  if (loc.category === "office_admin") {
    return { src: "assets/scene-headmaster-office.png", caption: t("霍格沃茨教职书房与塔楼办公室") };
  }
  if (loc.category === "secret") {
    return { src: "assets/scene-secret-passages.png", caption: t("城堡石壁间的隐藏密道与暗门") };
  }
  if (loc.category === "tower") {
    return { src: "assets/scene-ravenclaw-astronomy.png", caption: t("耸入苏格兰夜空的霍格沃茨高塔") };
  }
  return { src: "assets/map-hogwarts-castle.png", caption: t("霍格沃茨魔法学校手绘考据") };
}

export function getRouteArtwork(route) {
  if (!route) return { src: "assets/routes-underground-bg.png", caption: t("霍格沃茨校内梯道与地下密道纵览") };
  return ROUTE_ART[route.id] || { src: "assets/routes-underground-bg.png", caption: t("霍格沃茨路线与密道剖面") };
}

export function getFloorBackdrop(floorId) {
  return FLOOR_BACKDROP[floorId] || { src: "assets/castle-watermark.png", opacity: 0.16 };
}

export function getBvfArtwork(cardId) {
  return BVF_ART[cardId] || { src: "assets/map-hogwarts-castle.png", caption: t("原著与电影空间考据对照") };
}
