# 在城堡里看房间

打开[大礼堂近景](https://tianxingyang.github.io/hogwarts_map/?room=great-hall)，点下方的房间名就能换地点。从[主图](../index.html)进入时，先点「城堡」和「3D」，再选「室内近景」。菜单收录了主图上 11 层的 54 个室内地点，包括门厅、走廊、地下两层和五座塔楼。

![四张学院长桌、悬浮蜡烛、拱廊和教师席](screenshots/map-hall-3d.webp)

## 怎么看

- 按住鼠标右键或 `Shift` 拖动改变观看方向和俯仰。滚轮缩放。手机用双指旋转或缩放。竖屏看长厅时，镜头会顺着桌子和过道取景。
- 点房间打开插画和章节。近景默认收起地名，右上角的眼睛按钮可以重新显示。选「查看整层」或在收起插画后按 `Esc` 回到楼层图。
- 用左上角的上下箭头原地换层，可以比对同一位置。先在[门厅](https://tianxingyang.github.io/hogwarts_map/?room=entrance-hall)看宝石沙漏，再上一层，从栏杆旁向下看。大礼堂上方两层都留着挑空，厨房则在大礼堂正下方，四张长桌逐一对齐。
- 可复制近景地址来分享房间。`?room=great-hall` 直接看模型，`?place=great-hall` 打开地点卡片。近景链接使用预设角度，手动移动镜头后不记录个人视角。

## 从地下深处到塔顶

| 地点 | 留意这些细节 |
| --- | --- |
| [密室](https://tianxingyang.github.io/hogwarts_map/?room=chamber-of-secrets)与[魔法石关卡](https://tianxingyang.github.io/hogwarts_map/?room=philosophers-stone-chambers) | 蛇纹石柱夹着水道。旁边另有活板门下的藤蔓、带翼钥匙和棋盘。 |
| [魔药课教室](https://tianxingyang.github.io/hogwarts_map/?room=potions-classroom)与[厨房](https://tianxingyang.github.io/hogwarts_map/?room=kitchens) | 地下左右两翼各有楼梯。一侧的工作台摆着坩埚、药剂瓶和搅棒，另一侧是铜锅、炉火和待上桌的食物。 |
| [校医务室](https://tianxingyang.github.io/hogwarts_map/?room=hospital-wing)与[变形术教室](https://tianxingyang.github.io/hogwarts_map/?room=transfiguration-classroom) | 校医院里有错开的铁床、折叠屏风和药柜。教室讲桌上放着火柴和银针。 |
| [石头怪兽](https://tianxingyang.github.io/hogwarts_map/?room=headmaster-entrance)与[校长办公室](https://tianxingyang.github.io/hogwarts_map/?room=headmaster-office) | 三楼石像旁的旋梯和八楼圆形办公室共用同一轴线。 |
| [图书馆](https://tianxingyang.github.io/hogwarts_map/?room=library) | 五楼阅览桌与借书梯之间有一道围栏。从栏杆向下能看到四楼两排书架，转动镜头可以观察遮挡。 |
| [级长盥洗室](https://tianxingyang.github.io/hogwarts_map/?room=prefects-bathroom)与[东侧沼泽走廊](https://tianxingyang.github.io/hogwarts_map/?room=gregory-corridor) | 彩色龙头、水流和泡沫围着浴池。走廊的水面有睡莲、芦苇和一条平底船。 |
| [格兰芬多休息室](https://tianxingyang.github.io/hogwarts_map/?room=gryffindor-common-room)与[宿舍塔楼](https://tianxingyang.github.io/hogwarts_map/?room=gryffindor-tower) | 壁炉旁放着红扶手椅和棋桌。上到宿舍可以数出五张四柱床，床尾各有一只行李箱。 |
| [天文塔](https://tianxingyang.github.io/hogwarts_map/?room=astronomy-tower)与[北塔](https://tianxingyang.github.io/hogwarts_map/?room=north-tower-divination) | 开敞的观测台上有三脚望远镜和星盘。占卜教室用茶桌围着水晶球。 |

![从五楼向下看四楼的书架](screenshots/map-library-3d.webp)

[门厅与大楼梯](screenshots/map-entrance-3d.webp) · [魔药课教室](screenshots/map-potions-3d.webp) · [格兰芬多宿舍](screenshots/map-dormitory-3d.webp) · [手机竖屏看大礼堂](screenshots/map-hall-3d-mobile.webp)

## 建模依据与限制

模型沿用[本项目的楼层考订](castle-and-lake.md)和[地点资料](landmark-sources.md)。[平面图](../js/castle-plan.js)给出房间范围、门窗、楼梯、塔楼与挑空，家具根据地点描述、平面符号和项目插画重新布置。材质配色、家具尺寸、装饰数量、未命名小室的用途和取景角度是本项目的设计选择。不同年份的物件可以同时出现。

这是逐层剖开的模型。楼梯展示在本层露出的踏步，楼梯 A 和 B 按原图标出教师通道两端。五座塔楼沿用放大的圆形平面，便于看清内部家具。载入失败或浏览器不支持 WebGL 2 时仍可看倾斜的楼层图。

打开 3D 后才加载建模代码和本地纹理。每次切层只为当前剖面生成[室内几何](../js/interiors.js)及挑空中可见的下层陈设。木纹、石材和草地复用[项目的本地贴图](terrain.md)，拼花、彩窗、织物、金属和水面由[室内材质程序](../js/interior-materials.js)绘制。接触阴影和灯光按楼层计算，烛光随遮挡变化。

在项目根目录执行 `node tests/interior.test.mjs` 可检查房间网格、长桌对位、四处挑空、重点材质与两条入校路线的通行空间。完整检查可运行 `python3 tests/verify_app.py`。
