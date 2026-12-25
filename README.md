# 霍格沃茨地图

**[展开全境](https://tianxingyang.github.io/hogwarts_map/#map)** · [从黑湖出发](https://tianxingyang.github.io/hogwarts_map/?place=black-lake) · [全境图谱](https://tianxingyang.github.io/hogwarts_map/atlas.html)

![城堡、黑湖、禁林、铁路和霍格莫德的俯视地图](docs/screenshots/map.webp)

运行 `./start.sh`，打开[地图首页](http://127.0.0.1:8000/)。从湖对岸的车站渡过黑湖，找到崖顶的城堡，放大到屋顶下的房间，或沿马车路去右下角的霍格莫德。地图上共有 **103 处地点**。

### 在地图和场景之间切换

- **看地图**。拖动平移，用滚轮、双指或加减按钮缩放。上方的区域按钮会把视野移到相应位置。地名随比例尺展开，缩放栏的罗盘可恢复视野。
- **看城堡**。点城堡屋顶或放大到城堡，左上角可以换楼层。上下楼保留视野，可以对照大礼堂和下方厨房的位置。选中房间后，墨迹脚印从这一层的入口或同层的当前位置引路。
- **看立体**。点缩放栏的「3D」，地图先倾斜，模型随后立在图上。地面、水面和图上画的每样东西都换成模型，只在图幅边缘淡出，露出原来的地图。表面用实拍贴图：石墙、灰泥、木板、瓦、茅草、草地、碎石等 20 张，存在 `assets/textures/`。城堡是石砌的：砌块、石板瓦、带窗棂的尖拱窗、城垛、橡木门和塔尖。黑湖有卵石滩和浅水，两条河有河岸。禁林和各处树林是高瘦的冷杉和阔叶树：冷杉露出树干，枝条一轮一轮地由下垂到上扬，阔叶树的树冠由一簇簇叶片组成，枝叶都是从实拍图上抠出来的。林下是落叶，四周是积雪的山峰。霍格莫德的房子各不相同：石墙茅草的矮屋、上层出挑的木骨架房、抹灰的两层小楼和山墙朝街的窄楼，墙色、屋顶、烟囱、老虎窗和门的颜色随房子变化，有的略微歪斜。三把扫帚、蜂蜜公爵、佐科等店铺各有自己颜色的门面，尖叫棚屋的窗户钉着木板。海格的小屋是两间茅草顶的圆石屋。另有校门的塔楼和铁门、马厩和围场、车站和站台、铁轨上的霍格沃茨特快、布斯巴顿的马车、船屋和栈桥、玻璃温室、南瓜地、田垄、条纹帐篷和山洞。魁地奇球场有草皮、白线、挂着四个学院颜色的看台和金色球门。湖上是德姆斯特朗大船和三条划艇。校内是碎石路，村里是卵石路。电影场景图层的城堡也立起来，带石桥、铺石的庭院和立石。午后的太阳在墙面、屋顶、水面和地面上投下影子。点城堡进入。进入后模型在所选楼层剖开，下方楼层是实墙，所选楼层露出平面图和半高的隔墙，门洞照图纸留空，隔墙的影子落在平面图上。地下两层从地面的开口往下看，塔楼层俯视屋顶。按住右键或 Shift 拖动可以旋转和俯仰，触屏用双指旋转，罗盘恢复默认视角。模型和阴影由浏览器自带的 WebGL 2 实时绘制，不依赖外部库。浏览器不支持或贴图没有载入时只倾斜地图。
- **看地点**。点地名或房间预览。点下方的地名可以展开介绍，点空白处可以收起。点「进入场景」或再点选中的地标就能到达。仅预览不会增加到访数。
- **查找地点**。用放大镜按分区、楼层、到访状态筛选，或输入简体、繁體和英文名称。在地图上选搜索结果会定位到对应的区域和楼层，在场景里选结果会直接前往。只有一个搜索结果时可按回车选中。
- **回到地图**。点场景右上角的「地图」或按 `M`。在地图上按 `M` 或 `Esc` 可以回到刚才的场景，继续观察或解开机关。
- **沿路走**。点菱形路标或按数字键前进，点星光细看，拖动环顾四周，按 `H` 隐藏或恢复界面。返回按钮写明下一站，也可按 `←`。例如从门厅上大楼梯，去图书馆再走回大楼梯，返回会直接到门厅。图书馆仍在「我的足迹」里。
- **找入口**。初次选择厨房或有求必应屋会先到走廊。试试挠一挠画上的绿梨，或在挂毯对面的墙前走三趟。机关的几步算作一次停留。两条走廊可在足迹中重访，不计入 103 处地点。
- **看手记**。手记收录场景细节和[书影依据](docs/scene-sources.md)，也可前往对应的图谱条目。全境图谱另有立体楼层、路线与密道、书影对照和导览。

![从橡木大门穿过门厅，沿大礼堂的过道走到长桌之间](docs/screenshots/map-hall.webp)

地图沿用项目收录的地点与方位线索。地形、房间轮廓、门洞、家具和脚印路线为本项目绘制的示意，不能据此推算实际距离或认定原著、电影中的精确布局。塔楼和地下独立入口之间不画穿墙连线。

v2.2 起，场地的方位和城堡各层房间的位置参照 [LukeGki 的霍格沃茨场地图与楼层平面图](https://hogwartslukegki.wordpress.com/floor-plan-maps/)重排。图上北在左：橡木大门朝西，对着车道和校门。黑湖在城堡背后的崖下，向南展开，车站在湖对岸。城堡里门厅居中，大楼梯在门厅北端，大礼堂横在门厅右侧，回廊庭院在左，其余房间落在该图给出的位置，各翼补上了成排的房间和走廊。墙体、家具和画法仍是本项目的示意，没有照搬该图。房间所在的楼层仍按本项目的楼层校订：例如该图把校医院画在 Second Floor、变形课教室画在 Sixth Floor，这里仍都在二楼（First Floor）。

[手机地图](docs/screenshots/map-mobile.webp) · [城堡一楼](docs/screenshots/map-castle.webp) · [霍格莫德](docs/screenshots/map-village.webp) · [图书馆定位](docs/screenshots/map-library.webp) · [地图搜索](docs/screenshots/map-search.webp) · [绕路后返回](docs/screenshots/return-after-loop.webp) · [八楼走廊](docs/screenshots/walk-passage-mobile.webp) · [望远镜](docs/screenshots/walk-telescope.webp)

![黑湖入夜，远处的城堡亮着灯](docs/screenshots/walk-moonrise.webp)

右上角可以开启环境声。打开地图或手记、切到后台时，场景动效会暂停。系统开启“减少动态效果”时，仍可在静止画面里探索所有地点。

### 版本与本地进度

- 地图标题旁显示版本号。首次进入或地图换版后先打开全境。旧的停留位置和返回路线失效，仍有效的到访记录、已解开的入口、观察记录与语言偏好保留。同一版本再打开，会回到上次的场景或地图。
- 家书模式已下线。原来写过附言的人，可在场景的「手记」里展开「旧版附言」查看原文。文字仅保存在原浏览器中，不能编辑或寄出。
- `#map` 总是打开全境。用图谱 ID 可以直达[温室](https://tianxingyang.github.io/hogwarts_map/?place=greenhouses)，或查看[温室的图谱手记](https://tianxingyang.github.io/hogwarts_map/atlas.html?place=greenhouses)。
- 维护时，如果改动使旧路线不再适用，更新 [`MAP_VERSION`](js/walk.js)。保留本地存储键 `hogwarts.walk.1`，以便读取旧数据。日常修订不需要换版。

### 语言 / Languages

[简体中文](https://tianxingyang.github.io/hogwarts_map/?lang=zh-CN) · [繁體中文](https://tianxingyang.github.io/hogwarts_map/?lang=zh-TW) · [English](https://tianxingyang.github.io/hogwarts_map/?lang=en)

点击右上角的地球图标即可切换。语言偏好仅存在当前浏览器（`hogwarts.lang`）。打开带 `?lang=` 的链接会选中并记住指定语言。没有指定时，优先用上次选择，其次匹配浏览器语言，最后回退到简体中文。

地图和场景会原地切换语言。图谱会重新载入并恢复当前视图和选择。搜索支持三种写法。繁体版按本项目用词转为繁体字，保留原有中文人名和地名。英文版采用英式楼层编号，CN 标记对应中译楼层。全部语言资源随网页提供，无需联网翻译。

Use the globe in the top right to change language. Zoom into the castle to see its floor plan. Select a room or a place name to preview it, then choose **Explore** to enter. Press **M** to switch between your current scene and the map. Your visits and saved notes stay in this browser.

全境漫游共 118 个观察点，插画和缩略图都随站点提供。地图预览、地点列表和漫游场景共用淡彩勾线效果。页面在显示时处理颜色和轮廓，保留原始插画和观察点的位置。望远镜内的星空保留深色底，方便调焦。插画说明见[原有插画底稿](docs/illustrations.md)和[新增 92 幅](docs/walk-illustrations.md)。

## 原有全境图谱

[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-0f766e?style=flat-square)](#快速开始--quick-start)
[![Offline First](https://img.shields.io/badge/Mode-100%25%20Offline-7a2320?style=flat-square)](#核心特性--features)
[![Locations](https://img.shields.io/badge/Locations-103-b45309?style=flat-square)](#三大交互视图--interactive-views)
[![Floors](https://img.shields.io/badge/Floors%20%26%20Towers-11-7c3aed?style=flat-square)](#英制与中制楼层对照--uk-vs-cn-floor-mapping)
[![Routes](https://img.shields.io/badge/Routes%20%26%20Passages-12-be123c?style=flat-square)](#12-条路线与密道一览--routes--secret-passages)
[![Vanilla Stack](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20SVG%20%2F%20ES%20Modules-475569?style=flat-square)](#项目结构--project-structure)

全境图谱综合原著、电影、读者考据与六幅布局图，包含推测性的空间关系。漫游分支不据此推定房间相邻。

*An **offline-first, zero-build** interactive web atlas of Hogwarts grounded in Zhihu spatial-lore research (`53432172`) and six castle/grounds diagrams.*

<br/>

![校园与周边全景图](docs/screenshots/grounds.png)


---

## 核心特性 / Features

- **🗺️ 三大交互式 SVG 图谱视图**：涵盖**校园与周边全景图**（含霍格莫德村放大框）、**城堡楼层与塔楼纵览**（立体纵览 + 11 层分层平面图）、**路线与密道图谱**（R1–R12 全路径可视化），支持滚轮缩放与画布拖拽。
- **📚 完整结构化考据知识库**：内置 **103 处地点**、**11 个楼层与塔楼层级**、**12 条路线/密道**、**8 处跨层传送门（`crossRefs`）**，每处地点均标注空间方位、原著细节、考据图源与关联通道。
- **🧭 统一英中楼层换算规范**：全站同步标注人文社校订后的中制楼层（一楼–八楼）与英制楼层（Ground–Seventh Floor），彻底消除翻译错层歧义。
- **🎬 书影建筑演进对照**：内置 **7 组专题书影对照卡片**与「仅看书影差异」一键过滤，串联原著文字、罗琳手绘草图与斯图尔特·克雷格 / 阿方索·卡隆的电影空间演进。
- **图谱导览**保留 9 站精选路线。打开导览栏的下拉菜单，在「全部地点」中选择任意一站，即可逐站浏览 103 处地点。地点手记中的「在自由探索中前往」可以切换到对应的漫游画面。
- **⚡ 纯离线、零构建、零外部依赖**：前端无任何外部 CDN 请求，本地仅需 Python 3 标准库即可启动，亦可直接作为纯静态站点部署至 GitHub Pages。

---

## 三大交互视图 / Interactive Views

### 1. 校园与周边全景图（Grounds & Hogsmeade Inset）

统一采用“上北下南”坐标消除多图源方位冲突，顶部附有四套原始图源的方位差异说明；支持一键叠加 **R1 新生水路**、**R2 老生马车路**、**R8 独眼女巫密道**、**R10 打人柳密道** 以及**电影/网友补充地标**，右下角内置霍格莫德村大街与商店放大框。

### 2. 城堡楼层与塔楼纵览（Castle Elevation & Floorplans）

支持在**立体纵览与塔楼索引**和**分层平面细节**之间无缝切换：立体纵览总览地下深处至八楼与五大塔楼；分层平面包含按 `img20` 还原的一楼门厅与大礼堂详图，并支持点击跨楼层传送门直达目标楼层。

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/castle_elevation.png" alt="城堡十层立体纵览与五大塔楼索引" />
      <br /><sub><b>立体纵览与塔楼索引</b> · 十层结构、五大塔楼与电影 29 点布局补充</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/castle_1f.png" alt="一楼门厅与大礼堂平面考据图" />
      <br /><sub><b>分层平面细节</b> · 一楼门厅、大礼堂与左右地下阶梯分流还原</sub>
    </td>
  </tr>
</table>

### 3. 路线与密道图谱（12 Canonical Routes & Secret Passages）

按**入校路线 / 校内梯道 / 快捷近路 / 校外密道 / 禁区与深层**五类归档全校 12 条路线，可视化每条路线的跨层走向、通行状态（畅通 / 需口令 / 已塌陷 / 禁区危险）、触发机关与沿途可点击跳转节点。

![路线与密道图谱](docs/screenshots/routes.png)

---

## 英制与中制楼层对照 / UK vs. CN Floor Mapping

全站严格遵循人民文学出版社纠正后的中英楼层对应关系，避免把英制 `4th Floor` 误读为中文四楼：

| 层级标识 | 中译楼层 | 英制楼层 | 核心地标一览 |
| :--- | :--- | :--- | :--- |
| `deep` | **地下深处** | Deep Underground | 藏魔法石的房间（七层关卡）、斯莱特林密室 |
| `dungeon` | **地下层** | Dungeons & Basement | 魔药教室、斯内普办公室、斯莱特林休息室、厨房、赫奇帕奇休息室 |
| `1f` | **一楼 (1F)** | Ground Floor | 城堡橡木大门、门厅、计分沙漏、大礼堂、费尔奇办公室、教工休息室 |
| `2f` | **二楼 (2F)** | First Floor | 黑魔法防御术教室、变形术教室、魔法史教室、桃金娘盥洗室、校医务室（密室期） |
| `3f` | **三楼 (3F)** | Second Floor | 校长室石头怪兽入口、DADA 教师办公室、麦格教授办公室 |
| `4f` | **四楼 (4F)** | Third Floor | 魔咒课教室、奖品陈列室、乌姆里奇办公室、右侧禁区、独眼女巫雕像 |
| `5f` | **五楼 (5F)** | Fourth Floor | 图书馆（含禁书区）、厄里斯魔镜废弃教室、挂毯近路、废弃镜后密道 |
| `6f` | **六楼 (6F)** | Fifth Floor | 级长盥洗室（糊涂波里斯雕像）、东侧沼泽走廊 |
| `7f` | **七楼 (7F)** | Sixth Floor | 斯拉格霍恩办公室、七楼男生盥洗室 |
| `8f` | **八楼 (8F)** | Seventh Floor | 格兰芬多休息室、校长办公室、弗立维办公室、有求必应屋（傻巴拿巴挂毯对面） |
| `towers` | **五大塔楼** | The Five Towers | 天文塔、格兰芬多塔、拉文克劳塔、西塔楼（猫头鹰棚屋）、北塔楼（占卜课） |

---

## 12 条路线与密道一览 / Routes & Secret Passages

<details>
<summary>点击展开全部 12 条路线与密道明细（R1 – R12）</summary>

| 编号 | 路线名称 | 分类 | 状态 | 机关 / 通行方式 |
| :--- | :--- | :--- | :--- | :--- |
| **R1** | 一年级新生水路入校 | 入校路线 | 畅通 | 海格领队乘船（每船不超过 4 人），低头穿常春藤帐幔 |
| **R2** | 老生四轮马车路入校 | 入校路线 | 畅通 | 夜骐牵引四轮马车，经带翅膀野猪正门 |
| **R3** | 门厅至地下左右分流（地牢 vs 厨房/赫奇帕奇） | 校内梯道 | 需口令/机关 | 斯莱特林口令 / 挠绿梨进厨房 / 按节奏敲木桶进赫奇帕奇 |
| **R4** | 三楼至八楼校长办公室自动螺旋梯 | 校内梯道 | 需口令/机关 | 对三楼石头怪兽说出甜食口令（如“冰镇柠檬汁”） |
| **R5** | 二楼至三楼教师办公室直连通道 | 校内梯道 | 畅通 | 教室内部直通楼梯（DADA / 变形术教室） |
| **R6** | 五楼至二楼挂毯近路（含消失台阶） | 快捷近路 | 畅通 | 撩开上下挂毯，注意跳过中段消失台阶 |
| **R7** | 四楼/五楼通往格兰芬多公共休息室捷径 | 快捷近路 | 畅通 | 熟知暗道入口（五楼暗道近皮皮鬼出没处） |
| **R8** | 四楼独眼驼背女巫密道 → 蜂蜜公爵 | 校外密道 | 需口令/机关 | 魔杖轻敲驼背并念“左右分离（Dissendium）” |
| **R9** | 五楼镜子后废弃霍格莫德密道 | 校外密道 | 已塌陷堵死 | 不可通行 |
| **R10** | 打人柳 → 尖叫棚屋秘密隧道 | 校外密道 | 需口令/机关 | 按压树干节疤使打人柳静止后钻入树根洞穴 |
| **R11** | 四楼禁区走廊 → 藏魔法石的房间 | 禁区与深层 | 禁区危险 | 音乐催眠三头犬路威 + 阿拉霍洞开 |
| **R12** | 二楼桃金娘盥洗室 → 地下深处密室 | 禁区与深层 | 需口令/机关 | 对刻蛇铜水龙头说蛇佬腔（Parseltongue） |

</details>

---

## 快速开始 / Quick Start

### 本地运行（仅需 Python 3）

无需 `npm install` 或 `pip install`，克隆仓库后直接启动：

```bash
git clone https://github.com/tianxingyang/hogwarts_map.git
cd hogwarts_map

# 方式一：一键脚本启动（默认 8000 端口）
./start.sh

# 方式二：直接运行 server.py，支持自定义端口与监听地址
python3 server.py --port 8080
```

在浏览器打开 `http://127.0.0.1:8000/`（或自定义端口），按 `Ctrl-C` 优雅停止服务。

### 静态托管部署

由于本项目由纯静态 HTML / CSS / 原生 ES Modules 构成且不依赖后端 API，可直接部署至 **GitHub Pages**、**Cloudflare Pages**、**Vercel** 或任意静态文件服务器（注意：因使用 ES Modules，需通过 HTTP 服务访问而非直接双击 `file://` 打开）。

---

## 自动化验证 / Verification

项目内置零依赖黑盒验证套件，覆盖地图预览与缩放、版本迁移、旧附言原文保留、语言切换、跨语言搜索、绕路返回、三次折返、触摸机关、望远镜调焦、观察点、离线完整性、知识库引用完整性、HTTP 200/UTF-8 校验及无头 Chromium CDP 多视口渲染与防重叠审核（`1440×900`、`1024×768`、`390×844`）：

```bash
# 仅运行静态、数据 Schema 与 HTTP 校验（需 Python 3 + Node.js）
python3 tests/verify_app.py --skip-cdp

# 运行完整验证（含无头 Chromium CDP 渲染、交互与零文本重叠检测）
python3 tests/verify_app.py

# 如需指定本地 Chrome/Chromium 路径：
CHROME_BIN=/path/to/chrome python3 tests/verify_app.py
```

---

## 项目结构 / Project Structure

```text
hogwarts_map/
├── index.html              # 交互地图与场景入口
├── map.css                 # 分区地图、地标、地点预览和缩放操作
├── walk.css                # 路标与观星操作界面
├── directory.css           # 地点搜索、筛选和移动端列表
├── language.css            # 语言选择器和多语言排版
├── story.css               # 漫游界面与横竖屏适配
├── assets/story/           # 本地 WebP 插画
├── assets/walk/            # 以图谱 ID 命名的新增地点插画
├── assets/thumbnails/      # 地点列表按需载入的预览图
├── assets/textures/        # 立体模型的实拍贴图（CC0）
├── atlas.html              # 原有地图入口
├── styles.css              # 活点地图 / 羊皮纸建筑图谱视觉样式（含移动端响应式）
├── server.py               # Python 3 标准库多线程静态服务器（UTF-8 MIME 支持）
├── start.sh                # 一键启动脚本
├── data/
│   ├── locales/            # 英式英文文案和离线繁体字转换
│   ├── walk.js             # 探索路线、观察线索和隐藏房间
│   ├── exploration.js      # 新场景的见闻、观察点和路标坐标
│   ├── story.js            # 漫游地点、书影手记与观察点
│   ├── castle_spatial.js   # 楼层空间数据
│   └── hogwarts_data.js    # 完整知识库（11 层 / 103 地点 / 12 路线 / 7 书影对照 / 9 站导览）
├── js/
│   ├── i18n.js             # 语言偏好与文案切换
│   ├── atlas-data.js       # 图谱本地化及多语言检索别名
│   ├── story.js            # 存档、地图与场景切换、观察点交互
│   ├── map.js              # 地名显示、区域定位、脚印、平移和缩放
│   ├── survey.js           # 连续的室外地形、建筑、河道和铁路
│   ├── castle-plan.js      # 同一坐标系下的屋顶、楼层平面及通行路线
│   ├── castle-model.js     # 由平面图和地形图生成的 WebGL 模型：城堡、地面、水面、道路、树林、山峰、村庄、球场
│   ├── walk.js             # 地图版本、路标定位、返回路线与足迹
│   ├── destinations.js     # 图谱条目、存档标识和隐藏入口的对应关系
│   ├── directory.js        # 漫游地图的检索、分区和到访筛选
│   ├── scenery.js          # 场景动画时钟、灯火与水光
│   ├── atmosphere.js       # 湖雾、水滴、烛火与流星
│   ├── flight.js           # 猫头鹰飞行与飘落的绒羽
│   ├── ambience.js         # 本地合成的环境音
│   ├── app.js              # 视图切换、全文检索、分类筛选、详情面板、导览与缩放控制
│   ├── svg_grounds.js      # 校园与周边全景交互 SVG 渲染（含霍格莫德村放大框）
│   ├── castle_spatial_view.js # 城堡楼层与空间视图
│   └── svg_routes.js       # 12 条路线与密道图谱 SVG 渲染
├── docs/
│   └── screenshots/        # README 预览截图
└── tests/
    ├── i18n.mjs            # 文案覆盖与占位符校验
    ├── walk.mjs            # 全地点可达性、回程、旧存档和插画检查
    ├── castle_model.test.mjs # 城堡模型的几何自检
    ├── verify_app.py       # 静态完整性、Schema、HTTP 与 CDP 审核总入口
    └── cdp_audit.mjs       # 零依赖无头 Chromium CDP 交互与防重叠检查（Node 内置 WebSocket）
```

---

## 考据来源与致谢 / References & Credits

- **原文考据与增补**：知乎文章 `53432172`，建立在 **@月影君** 原文与 **人民文学出版社（人文社）楼层翻译纠正** 基础之上，由 **雲绯** 校对、排版并增补“霍格沃茨场地设施”等内容。
- **综合参考图源**：
  1. J.K. 罗琳手绘草图（月影君翻译）
  2. 网友 `@snapeonly` 霍格沃茨场地细节图
  3. 黑湖地下码头剧照
  4. 电影 29 处城堡布局图
  5. 《混血王子》微缩模型蓝图（Gary Tomkins, *Page in Screen*）
  6. 一楼门厅西侧平面图
- **立体模型贴图**：`assets/textures/` 中的 20 张贴图取自 [Poly Haven](https://polyhaven.com) 和 [ambientCG](https://ambientcg.com)，两站均以 CC0 发布，这里缩小为 512 像素的 WebP。其中冷杉枝（`bough`）和叶簇（`spray`）由 Poly Haven 的 `fir_tree_01` 和 `island_tree_01` 的枝叶图拼成。
- **免责声明**：本项目为《哈利·波特》同人空间考据与学习展示项目，不作任何商业用途。*Harry Potter* 与 *Hogwarts* 相关世界观与版权归 J.K. Rowling 及 Warner Bros. Entertainment Inc. 所有。
