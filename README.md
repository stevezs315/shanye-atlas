# 山野中国 · 旅行地图

按省探索中国旅行目的地，也可从全国 3D 地图选城。地图支持点选、键盘、下拉选择、缩放与拖动。攻略可搜索、收藏及通过链接打开，按景点、路线、季节与食住行组织。

## GitHub Pages

- [全国旅行地图](https://stevezs315.github.io/shanye-atlas/)
- [北京深度地图](https://stevezs315.github.io/shanye-atlas/beijing/)
- [四十城旅行地图入口](https://stevezs315.github.io/shanye-atlas/#city-atlases)

站点采用静态发布。GitHub 仓库的 **Settings → Pages → Source** 选择 **GitHub Actions** 后，推送到 `main` 会发布 `dist/`，并为北京地图导出文件生成对应站点地址。

## 本地运行

在 macOS 的 Finder 里双击 `打开山野中国.command`，终端会启动站点并打开浏览器。也可以在项目目录执行 `./打开山野中国.command`。启动器需要 Python 3。

- [全国旅行地图](http://127.0.0.1:8046/)
- [北京深度地图](http://127.0.0.1:8046/beijing/)

站点仅监听本机，访问时无需登录 GPT。在终端按 Ctrl+C 可停止服务。之前在托管地址保存的收藏仍存在原地址对应的浏览器存储中。

## 内容维护

- `dist/destinations.txt` 保存 34 个省级地区和 102 份攻略，每个地区有 3 个目的地。直辖市及港澳以区或片区为入口。
- `dist/assets/notes.json` 保存笔记标题、作者、采集时的点赞数和公开来源。卡片直接显示 `takeaway` 中可核对的游玩或饮食要点。`evidence` 记录依据为公开预览或正文。城市顺序为编辑精选，目前没有可复核的逐省平台热度榜。
- `dist/assets/photos.json` 记录 Wikimedia Commons 照片作者、原文件及授权。图片在网站内缩放与裁切。
- 地图源自 [DataV GeoAtlas](https://datav.aliyun.com/portal/school/atlas/area_selector)，由 `scripts/project-map.py` 投影生成。攻略内容提供景区、世界遗产资料及目的地旅行资料入口。

## 设计参考

- [Japan Guide 目的地页](https://www.japan-guide.com/e/e623a.html) 的按区域查找与地图入口。
- [Atlas Obscura 亚洲地图](https://www.atlasobscura.com/articles/asia-map) 的地图探索与内容详情衔接。
- [Into China Guide 旅行地图](https://intochinaguide.com/map/) 的图片卡片，以及 [中国世界遗产目录](https://whc.unesco.org/en/statesparties/cn) 的景点资料。

## 北京深度地图

从站点首页进入「北京地图」。北京页采用宫墙红、深墨棕与琉璃瓦暖色，复用全国地图的品牌。景点使用 WGS84 代表坐标，提供老城、城区和含长城三个范围，以及类型筛选、搜索、缩放和弹窗攻略。

- `dist/beijing/places.js` 保存 14 个景点的位置、概要及维基百科词条链接。`histories.json` 保存名片与时间轴，`guide-details.json` 保存游览线及饮食资料。全国地图中的东城、西城、延庆正文采用相同的维基百科来源规则。
- 编辑评分满分 5 分，由景观与文化、体验特色及游览便利按 50/30/20 加权。维基百科译写正文按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供，照片在相册内标注各自的作者与授权。
- 地图样式使用预先处理的 OpenFreeMap / OpenMapTiles 矢量切片。数据源为 [© OpenStreetMap contributors / ODbL](https://www.openstreetmap.org/copyright)，可下载 `dist/beijing/basemap.json`。刷新底图使用 `scripts/build-beijing-basemap.mjs`，详见脚本头部。地图以旅行定位为目的，入园时按各景点攻略里的具体门名或游客中心导航。
- 点位支持 [Google Maps URL](https://developers.google.com/maps/documentation/urls/get-started) 和高德地点搜索。全图可下载 KML，在电脑上通过 [Google My Maps 导入](https://support.google.com/mymaps/answer/3024836)。GeoJSON 面向自有网站或 App 的地图 SDK，包含坐标、编辑评分、简介和网页攻略链接。若使用 Google Maps JavaScript API 的自定义点位，需要配置 API key、计费及 Map ID。常规 Google Maps 客户端可查看 My Maps 图层，完整交互和攻略排版由本站提供。
- 更新景点后执行 `node scripts/export-beijing-places.mjs`，同步生成 KML 和 GeoJSON。攻略链接默认指向本机站点。GitHub Pages 发布时会根据线上站点地址重新生成这两份文件。

北京地图默认使用倾斜的 3D 视角，可在工具栏切回 2D。触控板在地图上双指横滑可连续旋转 360°，双指捏合以指针为中心缩放。按住 Shift 拖动可控制方向和 3D 倾角。手机可双指转动或捏合，点击指南针可回到正北。普通竖向滑动仍可滚动页面。

3D 建筑轮廓与底图沿用 OpenStreetMap 数据来源，选取主要景点附近的建筑做高度示意。可通过 `scripts/build-beijing-buildings.mjs` 从准备好的 OpenMapTiles z14 切片更新建筑数据。

## 城市旅行地图

从全国页的「城市旅行地图」浏览四十座城市。按地区筛选或搜索城市，点选省界图上的城市标记可以预览照片并打开对应地图。全国及城市地图支持缩放、平移与 2D／3D 切换。每城可分享独立链接，景点链接在城市参数后加景点 ID，例如 `cities/?city=guangzhou#chen-clan-academy`。

- `dist/cities/catalog.js` 保存城市配色、底图中心坐标和选城出处。`dist/cities/data/` 保存各城景点、百科名片、时间线、攻略、笔记及照片授权。320 份攻略补充了建议时长、入口、游览顺序、替代玩法、参观提醒及用餐安排。`dist/cities/itineraries.js` 保存每城两条由景点串联的游玩路线，可以把相关景点框选到地图上。
- `scripts/build-city-basemaps.mjs` 以 OpenFreeMap 切片生成本地矢量底图，并以 z14 切片生成 `dist/cities/maps/detail/` 中的街道、水系、公共交通站点、地名与建筑轮廓。城市全览可切换到景点周边，细节随缩放显示。建筑高度为示意，覆盖度取决于底图数据。运行前需要 `@mapbox/vector-tile` 和 `pbf`，传入城市 ID 可只刷新一城，`--detail-only` 只更新细节文件。切片数据署名见各城市地图。
- 各城市的「地图工具」可下载包含攻略链接的 KML 和 GeoJSON。图文攻略及小红书笔记可在页面内阅读。
