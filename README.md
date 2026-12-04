# My 2026 House 🏡

一栋坐落在深蓝雪夜里的木屋，收录 2026 年的旅行、学业、实习和日常。首层与三角屋顶的阁楼共用一个实体外壳，门前左侧是一棵披雪的小圣诞树，右侧是雪人，雪堆顺着墙脚和树根起伏。

## 用 Codex 启动小屋

把项目下载到电脑，在 Codex 中打开包含本 README 的项目文件夹，然后发一句话：

> 启动现在的小屋网页

Codex 会从当前工作目录启动小屋，首次运行时安装项目依赖，并发回可点击的网页地址。如果当前环境限制本地端口，Codex 会用当前源码生成离线网页，点它发回的文件即可打开。

首次运行需要 Node.js 和 npm，本项目已用 Node.js 24 验证。网页直接加载随项目提供的 3D 模型，Blender 只在编辑模型时用到。喜欢自己开终端的协作者可以看[手动启动](#手动启动)。

点击门扇或「走进小屋」，镜头穿过门洞进入客厅，再升到五个房间上方。俯视时屋顶和阁楼在渲染层剖开，点家具即可打开年度内容。「室内漫游」回到人眼高度，支持拖动环顾、点地板或用 WASD / 方向键行走；「俯视全屋」可随时回看布局。「回到雪地」沿同一扇门离开。点俯视图右下角的木楼梯或「上阁楼」，镜头会经过厨房、沿两跑楼梯转上阁楼。上层支持拖动环顾和行走，点「沿楼梯回一楼」可返回厨房。

屋面风积雪的 [Blender 原稿](art/blender/Exterior/RoofSnow.blend) 与 [网页模型](src/models/house/assets/roof-snow.glb) 使用同一屋脊、坡度和檐口位置。木结构和窗台仍由建筑组件装配。

房间尺寸、门洞、家具比例及可派发的提示词见 [室内建模交接](docs/room-modeling.md)。

## 从这里接手

这是一个纯前端项目，由 Three.js 渲染整栋小屋。现有家具原型使用程序化几何体，新做和重做的室内家具统一在 Blender 中制作，每间房各自导出 GLB 并接到原房间位置。年度内容随前端一起构建。首层 5 个房间共有 9 个可互动的室内物件。

| 房间与位置 | 物件与当前交互 | 对应内容文件（位于 `src/content/`） |
|---|---|---|
| 书房 · 中后 | 电脑打开个人桌面，可看 4 个项目、5 个工程能力模块。`2026.log` 只有两句简记，收在独立的日志文件。 | `projects2026.ts`、`engineering2026.ts`、`desktopLog2026.ts` |
| 书房 · 中后 | 学业手账有 5 章，工作证展示 3 段实习，书架弹出占位卡。 | `academic2026.ts`、`internships2026.ts`、`houseContent2026.ts` |
| 客厅 · 中前 | 茶几上的相册收录 4 段旅行，电视弹出年度高光占位卡，落地灯可开关。 | `travel2026.ts`、`houseContent2026.ts` |
| 卧室 · 左后 | 床头手机有游戏列表和单游戏详情，已收录 4 款。 | `games2026.ts` |
| 衣帽间 · 左前 | 衣柜弹出占位卡，换装功能待开发。 | `houseContent2026.ts` |
| 厨房 · 右侧 | 冰箱、灶台、餐桌。前侧的转角木梯通往阁楼。 | — |
| 阁楼 · 斜屋顶下 | 窗边座位、低书柜与旧箱。 | — |

### 按任务找代码

| 工作内容 | 主要目录或文件 | 修改示例 |
|---|---|---|
| 房屋建筑 | `src/models/house/` | `CabinShell.tsx` 负责外壳，`houseLayout.ts` 定义尺寸、房间位置和隔墙通口，`House.tsx` 组装外壳与五个房间。 |
| 房间与家具 | `src/models/rooms/<房间名>/` | 卧室、书房等五个房间各有目录。重做电脑外形时，保留包在模型外的 `<InteractiveObject id="computer">`。 |
| 室外环境 | `src/models/exterior/` | `Exterior.tsx` 组装夜空、圣诞树、雪人和雪地。`snowTerrain.ts` 提供地形高程，`snowDetail.ts` 生成雪面颜色与法线贴图。 |
| 光照、镜头与构图 | `src/scene/` | `Lighting.tsx` 管全局灯光，`Camera.tsx` 管穿门、俯视与漫游，`useRoofCutaway.ts` 同步剖切外壳的显示、阴影和点击检测，`World.tsx` 组装场景。共享模型色板在 `src/models/palette.ts`。 |
| 年度记录与照片 | `src/content/`、`public/` | 例如把照片放进 `public/travel/`，再给 `travel2026.ts` 对应条目填入 `photo` 路径。 |
| 专题面板与样式 | `src/features/<专题>/` | 每个专题的面板和 `style.css` 放在一起。修改旅行排版只需改 `features/travel/`。 |
| 物件交互 | `src/interactions/` | `houseObjects.ts` 记录物件 ID、悬浮标签和面板去向。衣柜等通用卡片按同名 ID 读取内容。 |
| 应用与公共界面 | `src/app/`、`src/ui/`、`src/styles/` | `App.tsx` 挂载画布和面板。入户按钮、操作提示和信息卡属于公共界面。 |

并行开发时，可以把外景、建筑、各个房间、年度内容以及不同专题面板分别交给独立的 agent。物件与内容之间通过稳定 ID 对接。具体协作约定见 [AGENTS.md](AGENTS.md)。

---

## 技术栈

- [Vite](https://vite.dev/) — 构建 / 开发服务器
- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Three.js](https://threejs.org/) — 3D 渲染
- [@react-three/fiber](https://docs.pmnd.rs/react-three-fiber) — React 里写 Three.js
- [@react-three/drei](https://github.com/pmndrs/drei) — 常用 3D 工具（OrbitControls、useCursor、Html）

> 状态管理和复杂动画暂时都没引入 —— 交互用一个轻量的 React Context，家具用基础几何体拼装，保持轻量。

---

## 开发阶段记录（早期傍晚原型）

**第一阶段 · 温馨 3D 小屋原型**

- ✅ Vite + React + TS 项目初始化
- ✅ 温暖傍晚氛围 + 暖色灯光 + 柔和阴影
- ✅ 欢迎页（Enter 进入）+ Loading 状态 + 底部操作提示

**第二阶段 · 玩偶屋多房间**

- ✅ 从单房间扩展成 **5 个房间**的玩偶屋：卧室、客厅、书房、衣帽间、厨房
- ✅ 玩偶屋风格外壳：底座、地板、后墙、左右墙、内部**矮分隔墙**（面向镜头一侧完全敞开，斜上方可一眼看全）
- ✅ 玩偶屋镜头：默认斜上方俯视、拖动旋转、限制缩放与角度（不会翻到地板下面）
- ✅ 统一的 `InteractiveObject` 交互机制（hover 高亮 + 光标 + 悬浮标签 + 点击）
- ✅ 4 个可点击对象：**衣柜 / 电脑 / 电视 / 书架**，文案统一来自 `houseContent2026.ts`
- ✅ 统一的信息卡 `InfoCard`（标题 + 分类徽章 + 正文，可扩展图片 / 标签）

**第三阶段 · 2026 旅行**

- ✅ 客厅茶几上的 **旅行相册**（Travel Album，复用 `InteractiveObject` 交互）
- ✅ 点击打开 `TravelAlbumPanel` 旅行手账面板（纸张感 / 明信片风格）
- ✅ 四段真实旅行：长春 / 南京 / 杭州 / 武夷山 & 三清山（FEB / APR / MAY / SEP 月份切换）
- ✅ 独立数据文件 `travel2026.ts`，预留 `photo` 字段用于未来照片

**第四阶段 · 2026 学业**

- ✅ 书房书桌上的 **学业手账**（Study Journal，复用 `InteractiveObject` 交互）
- ✅ 点击打开 `StudyJournalPanel`（左侧五章标签 + 笔记 / 便签 / 时间线风格）
- ✅ 五个章节：PROFILE / COURSES / COURSEWORK / PATENT / NEXT
- ✅ 独立数据文件 `academic2026.ts`，专利明确写为「申请 · 尚未授权」，预留 `image` 字段

**第五阶段 · 灯与游戏手机**

- ✅ 修复书房书架的穿模与位置（原柜体左沿 x=-2.35 穿进左分隔墙，改到 x=-1.9，紧贴墙内、不再穿模）
- ✅ 客厅左侧新增 **可交互落地灯**：默认亮着，点击开关；暖黄点光源 + 灯罩发光，关掉后角落明显变暗、整屋不会全黑
- ✅ 卧室床头柜新增 **手机**（2026 Games）：点击打开 `GamesPhonePanel`
- ✅ 独立数据文件 `games2026.ts`（暂为空数组，不虚构游戏名；空状态显示温暖的「整理中」文案）

**第六阶段 · 2026 实习**

- ✅ 书房书桌上新增 **工作证**（Work Badge，复用 `InteractiveObject`）：点击打开 `InternshipPanel`
- ✅ 三段实习以「成长轨迹」呈现：算法 → 工程 → Agent → 科研，对应 03–08 / 09 / 10–12
- ✅ 独立数据文件 `internships2026.ts`，日薪仅作小标签、不虚构公司名，预留 `image` 字段
- ✅ 年度总结：「从算法，到 Agent，再到科研。」

**第七阶段 · 2026 Engineering Toolkit**

- ✅ 书房 **电脑** 升级为入口：点击不再打开旧 InfoCard，改为 `openPanel('engineering')`
- ✅ 五个能力模块：Backend System Design / AI & Agent Engineering / Full-Stack Building / Agent Collaboration / Product & System Thinking
- ✅ 不用百分比 / 进度条 / 雷达图，改用行为层次（Understand / Design / Build with Agent / Review）表达能力
- ✅ 明确标注 `Agent-assisted` 实现方式，不夸大前端能力，不隐藏 AI 协作
- ✅ 独立数据文件 `engineering2026.ts`，含 How I Build 流程、Parallel Work 协作与年度总结

**第八阶段 · My 2026 Desktop + 2026 Projects**

- ✅ 书房 **电脑** 升级为入口：点击打开 `DesktopPanel`（My 2026 Desktop），不再直接打开单个面板
- ✅ Desktop 三个入口：**Projects**（2026 项目）/ **Engineering Toolkit**（复用工程工具包）/ **2026.log**（极简占位）
- ✅ **2026 Projects** 完整实现：四个真实项目（西班牙语学习助手 / 多租户 AI 客服平台 / Public Opinion Monitor / Puzzle Solving Agent）
- ✅ 每个项目含 category / tagline / What I Built / What I Learned / Built With / status；顶部一条轻量成长轨迹（Personal Product → Backend System → Data System → Agent System）
- ✅ 状态三态：Open Source（附 GitHub 链接）/ Private Project / In Development；Private 与 In Development 不给链接、不暴露敏感信息
- ✅ 独立数据文件 `projects2026.ts`，预留 `image` 与 `architecture` 字段

**第九阶段 · 2026 Games**

- ✅ 卧室床头柜 **手机** 补齐内容：`games2026.ts` 从空数组正式填入四个真实游戏
- ✅ 手机首页列出四种快乐：CHALLENGE（第五人格）/ CASUAL（和平精英）/ STORIES（橙光互动文游）/ TOGETHER（Big Walk），各配一句极短总结
- ✅ 单游戏详情页：Category / Game Name / Title / 正文 / Tags / Quote / 记忆数据，支持返回手机首页
- ✅ 第五人格带个人记忆数据（17 条项链 / 噩梦难度通关），和平精英带搞笑自嘲小标签（Play Style / Confidence vs Bots）
- ✅ 不用排行榜 / 时长 / 段位 / 胜率 / 氪金 / 成就，不虚构竞技数据，不使用官方图片与 Logo

> 除旅行、学业、实习、工程工具包、项目、游戏外，其余内容（衣柜 / 电视 / 书架）仍是占位文案；2026.log 仍是极简占位。

---

## 手动启动

在项目根目录执行：

```bash
npm ci                         # 首次运行或依赖锁文件更新后执行
npm run dev -- --host 127.0.0.1
```

在浏览器里打开终端输出的 Local 地址。保留终端即可边改边看，按 Ctrl+C 停止服务。需要离线查看时，运行 `npm run build`，再用浏览器打开 `dist/cabin-preview.html`。

其他命令：

```bash
npm run build   # 类型检查、生产构建，并生成可离线打开的 dist/cabin-preview.html
npm run preview # 预览生产构建
npm run lint    # 代码检查（oxlint）
```

---

## 页面运行链路

`App` 挂载一个 `SceneCanvas`。`World` 在同一坐标系中放置外景、灯光、房子和漫游镜头。`House` 同时挂载实体建筑、首层五个房间、楼梯与阁楼。进出门动画移动同一台相机并转动门扇，室内物件在整个过程中保留原位置与交互状态。

点击行为由 `InteractiveObject` 分发。衣柜、电视和书架走默认行为，按物件 ID 取文案并显示 `InfoCard`。相册、手账、工作证、手机、电脑调用 `openPanel` 切换专用面板。落地灯直接切换组件内的灯光状态。电脑仍在 `houseContent2026.ts` 留有早期文案，当前可见的桌面入口由 `DesktopPanel.tsx` 控制。

---

## 下一阶段计划（旧版内容与交互备选）

- 为旅行相册补充真实照片：把图片放进 `public/travel/`，再在 `travel2026.ts` 对应条目填 `photo` 字段（面板会自动显示）
- 为学业手账补充照片：课程作品 / 专利 / 保研图片放进 `public/academic/`，再在 `academic2026.ts` 对应字段填 `image`
- 填充其余板块的真实数据（衣柜 / 电视 / 书架的占位文案）
- 信息卡支持图片 / 标签 / 列表
- 更多可交互对象（相框、绿植、冰箱贴等）
- 房间细节与软装（床品花纹、墙面色调、装饰画）
- 衣帽间换装 / 开关衣柜门的小动画
- 白天 / 夜晚的光照切换
