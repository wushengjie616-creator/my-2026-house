# 运营1-2026小屋

这是一个只收录 2026 年经历的交互式 3D 小屋。房间、内容和目录的对照表在 [README.md](README.md) 的「从这里接手」。

## 启动现在的小屋网页

协作者说「启动现在的小屋网页」「打开小屋」或类似的话时，直接完成下面的启动操作。

1. 在包含本文件和 `package.json` 的项目根目录工作。若已有从本目录启动且仍可访问的 Vite 开发服务，复用它并返回实际地址。
2. 检查 Node.js 和 npm。项目已用 Node.js 24 验证。首次运行、依赖缺失或锁文件与已安装依赖不一致时，执行 `npm ci`。
3. 在可保持运行的终端会话执行 `npm run dev -- --host 127.0.0.1`。读取 Vite 输出的 Local 地址，访问并确认返回的是本项目首页，然后把该地址作为可点击链接发给协作者。端口占用时使用 Vite 自动选出的端口。
4. 如果环境禁止监听本地端口（例如 `listen EPERM`），执行 `npm run build`。构建成功后确认 `dist/cabin-preview.html` 已生成，发回它的可点击文件链接并说明这是当前源码的离线预览。若启动和离线构建都无法完成，说明具体阻塞点。

## 并行开发

- **建筑与房间**。房屋外壳和整屋布局归 `src/models/house/`。每个房间的家具和局部坐标归 `src/models/rooms/<房间名>/`。房间尺寸、通口与可复制的任务说明见 [室内建模交接](docs/room-modeling.md)。保留同一个场景、相机及房间根坐标，一栋房子同时承载外壳和家具。
- **室内模型交付**。新做和重做的室内家具、摆件在 Blender 建模。每个房间分别维护 `art/blender/<Room>/<Room>.blend` 原稿和 `src/models/rooms/<Room>/<Room>.glb` 展示文件。对应房间的 TSX 负责挂载模型、绑定互动节点和灯光开关。
- **室外环境与灯光**。室外景物从 `src/models/exterior/Exterior.tsx` 组装。全局灯光、镜头和整屋场景装配归 `src/scene/`。物件自带的光源跟随对应模型，例如客厅落地灯。
- **年度内容与面板**。年度经历放在 `src/content/` 对应的专题文件。每个专题的 React 面板和样式放在同一个 `src/features/<专题>/` 目录。面板读取内容文件，模型通过稳定的物件 ID 连接到面板。
- **跨目录接入**。已有物件更换造型时保留 `InteractiveObject` 的 ID。例如书房电脑使用 `computer`，旅行相册使用 `travel`。要更换入口指向，修改 `src/interactions/houseObjects.ts`。新增专用面板时，同时补上 `PanelKind` 并在 `src/app/App.tsx` 挂载。场景内的开关可参考 `FloorLamp.tsx`。

合并前运行 `npm run build` 和 `npm run lint`。调整模型尺寸、摆位或镜头后，进入小屋，检查改动物件是否看得见、点得到，以及面板关闭后能否继续探索。
