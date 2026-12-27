# 明远楼 · 数字校园

湖北省武昌实验中学「数字校园」的三维导览模块。当前场景为 **明远楼**，使用原生 Three.js（无需构建步骤）与 Python Flask 搭建，运行时不依赖外网资源。

![明远楼数字校园场景](docs/preview.jpg)

| 游廊近观 | 云台俯瞰 | 390px 竖向视口 |
| --- | --- | --- |
| ![游廊近观](docs/corridor.jpg) | ![云台俯瞰](docs/overlook.jpg) | ![手机视口](docs/mobile.jpg) |

## 快速开始

环境要求：Python 3.10+、支持 WebGL 2 的现代浏览器（Chrome / Edge / Firefox / Safari）。

```powershell
cd D:\Shawn_code\HTML\wuchangExSchModel
python -m pip install -r requirements.txt
python app.py
```

打开 <http://127.0.0.1:5000/>。端口被占用时可指定端口：

```powershell
$env:PORT = "8080"; python app.py
```

> 只有 Python 端需要安装依赖（仅 Flask）。Three.js 已随项目放在 `static/vendor/three`，无需 `npm install`，也不需要构建或联网加载字体。

## 能做什么

- **重檐明远楼**：双层灰瓦曲顶与翘角、瓦当椽头、斗拱与彩画额枋、朱柱回廊、镂空挂落、格扇纸窗、书法匾额、石栏台基、莲纹御路、盆栽陈设与室内洞景，全部由程序化几何和 Canvas 纹理生成。
- **校园前庭**：中轴铺装、铜质「明远」罗盘地雕、修剪绿篱与花带、长凳、宫灯、古樟与金桂色银杏点缀的树阵。
- **四时天光**：晨光、晴昼、暮色、夜色四套光照。日光、天空、雾、曝光连续过渡；入夜后檐下灯火、窗纸、灯笼与檐角轮廓灯随之亮起，庭院灯照亮地面。
- **漫游与导览**：拖拽旋转、滚轮缩放、右键平移；四个预设机位平滑切换；自动巡游；四个锚定在建筑上的观察点；可展开的「楼宇档案」与参考影像。
- **响应式界面**：桌面与移动端两套布局；竖屏时预设镜头自动后移并做纵向取景偏移，避免建筑被裁切或压住标题；移动端自动降低渲染分辨率与树叶密度；支持 `prefers-reduced-motion`。

### 操作

| 操作 | 方式 |
| --- | --- |
| 旋转 / 缩放 / 平移 | 左键拖拽 / 滚轮 / 右键拖拽 |
| 切换机位 | 底部「庭院全景 / 丹墀仰望 / 游廊近观 / 云台俯瞰」，或按 `1`–`4` |
| 天光 | 右侧晨光 / 晴昼 / 暮色 / 夜色按钮 |
| 建筑观察点 | 点击场景中 `01`–`04` 金色圆点，查看详情并可切换至相近机位 |
| 自动巡游 | 底部「自动巡游」按钮或按 `T`；拖拽或再次点击即停止 |
| 全屏 | 右侧全屏按钮或浏览器 `F11` |
| 关闭浮层 | `Esc` 或各卡片关闭按钮 |

### 性能档位

默认桌面使用 `high`，窄屏自动使用 `medium`。也可手动指定：

```
http://127.0.0.1:5000/?quality=high
http://127.0.0.1:5000/?quality=medium
http://127.0.0.1:5000/?quality=low
```

档位影响渲染像素比、阴影贴图尺寸、树叶数量与分块细节密度。若使用远程桌面或纯软件渲染，建议选择 `low`。

## 项目结构

```text
wuchangExSchModel/
├─ app.py                      Flask 入口与场景 API
├─ scenes.json                场景清单（导航、文案、机位、热点、档案）
├─ requirements.txt
├─ templates/index.html        单页外壳，嵌入首屏 bootstrap
├─ static/
│  ├─ css/style.css            导览界面样式
│  ├─ js/
│  │  ├─ main.js               UI 绑定、加载流程、巡游、热点投影
│  │  ├─ core/
│  │  │  ├─ experience.js      共享渲染引擎、相机过渡、输入与生命周期
│  │  │  ├─ atmosphere.js      四时天光、云、天空着色器、主光与环境
│  │  │  ├─ scene-registry.js  场景模块注册表
│  │  │  ├─ batch.js           几何合并批处理
│  │  │  ├─ dispose.js         资源释放
│  │  │  └─ random.js          确定性随机数
│  │  └─ scenes/
│  │     ├─ index.js           注册各场景的惰性加载器
│  │     └─ mingyuan/          明远楼独立场景模块
│  │        ├─ index.js        create(context) 入口与夜景发光控制
│  │        ├─ building.js     建筑主体、石栏、御路、门窗、斗拱
│  │        ├─ roof.js         曲顶、翼角、脊饰、瓦当、山花
│  │        ├─ environment.js  庭院、树木、灯柱、绿地
│  │        ├─ textures.js     Canvas 程序化纹理
│  │        ├─ materials.js    材质库
│  │        └─ layout.js       米制尺寸、机位锚点常量
│  ├─ assets/reference-mingyuan.webp  档案面板使用的参考影像
│  └─ vendor/three/            Three.js r188 及其插件（MIT）
├─ tests/
│  └─ test_app.py              Flask / 清单 / 资源结构测试
├─ docs/                       本机 Chrome 验收截图（preview / corridor / overlook / mobile）
└─ pics/                       原始参考图（未改动）
```

## 场景接口：继续接入教学楼、操场

项目已经按「主引擎 + 场景模块」拆开。`scenes.json` 里已经放入 **教学楼** 与 **操场** 两个 `planned` 条目，导航会自动显示为「待启」；接入时无需改主界面和渲染引擎。

### 1. 在 `scenes.json` 注册清单

```json
{
  "id": "teaching-building",
  "index": "02",
  "status": "available",
  "name": "教学楼",
  "englishName": "Academic Hall",
  "eyebrow": "书香连廊 · 晨光入窗",
  "lead": "一句副标题",
  "summary": "一段简介",
  "location": "湖北省武昌实验中学",
  "module": "/static/js/scenes/teaching-building/index.js",
  "asset": "/static/assets/reference-teaching-building.jpg",
  "defaultView": "hero",
  "timeOfDay": "afternoon",
  "tags": ["连廊", "中庭"],
  "views": [
    { "id": "hero", "label": "连廊远景", "eyebrow": "HERO / 01", "caption": "光照说明", "position": [0, 8, 30], "target": [0, 5, 0], "fov": 36 }
  ],
  "highlights": [
    { "id": "window", "index": "01", "kicker": "光影", "title": "连廊花窗", "summary": "…", "detail": "…", "view": "hero" }
  ],
  "facts": [{ "label": "形制", "value": "…" }],
  "archive": { "kicker": "营造手记", "title": "…", "paragraphs": ["…"], "notes": ["…"], "credit": "…" }
}
```

- `views` 里的 `position` / `target` 为 Three.js 世界坐标（米），`fov` 为竖直视角；`highlight.view` 必须指向某个机位。
- `status` 为 `planned` 时不需要 `views` / `module`，点击只会给出提示。

### 2. 写一个场景模块

新建 `static/js/scenes/teaching-building/index.js`，默认导出：

```js
import * as THREE from 'three';
import { disposeObject } from '../../core/dispose.js';

export default {
  id: 'teaching-building',

  async create({ meta, quality, renderer }) {
    const root = new THREE.Group();
    // 在此搭建几何；也可以复用 core/batch.js、core/atmosphere.js 的思路。
    // 通过 material.emissiveIntensity 等响应 update 收到的 env.lamp / env.window。

    return {
      root,
      // 热点锚点：键名对应 scenes.json 里的 highlights[].id。
      anchors: {
        window: { position: [0, 6, 3], normal: [0, 0, 1] },
      },
      update(time, dt, env) {
        // env = { key, lamp, window, stars, transitioning }
      },
      dispose() {
        disposeObject(root);
      },
    };
  },
};
```

`create(context)` 收到的参数：

| 字段 | 说明 |
| --- | --- |
| `meta` | 该场景在 `scenes.json` 中的完整条目 |
| `quality` | `high` / `medium` / `low` |
| `renderer` | 共享 `THREE.WebGLRenderer`，用于查询最大各向异性等 |
| `camera` | 共享相机（只读，不建议模块修改投影/位置，机位由引擎管理） |
| `atmosphere` | 共享天光对象（只读） |

返回对象契约：

- **`root`**（必需）：`THREE.Object3D`，引擎会挂到场景并负责后续销毁。
- **`anchors`**（可选）：`{ [highlightId]: { position: [x, y, z], normal?: [x, y, z] } }`。带 `normal` 时，相机绕到背面会自动隐藏该热点标记。
- **`update(time, dt, env)`**（可选）：每帧在渲染前调用。`env.lamp`、`env.window` 是随昼夜平滑过渡的 0–1 数值，可用来驱动灯、窗纸发光和粒子。
- **`dispose()`**（推荐）：释放该模块自己的几何、材质与纹理。

引擎 `Experience` 负责：画布尺寸、OrbitControls、相机预设与缓动、四时天光交叉淡化、阴影开关、帧循环与销毁。JS 侧的模块只负责「场景里有什么」。

### 3. 注册惰性加载

在 `static/js/scenes/index.js` 追加一行：

```js
sceneRegistry.register('teaching-building', () => import('./teaching-building/index.js'));
```

前端 `SceneRegistry` 会校验模块 id 与清单 id 一致、`create()` 存在，并允许其它模块复用 `static/js/core` 的工具。之后 `scenes.json` 改为 `"status": "available"`，导航、切换场景、URL `?scene=teaching-building` 都会自动生效。

> 约定：一个场景一个目录，几何与文案只放自己的模块；跨场景共享的放 `core/`，不要改 `main.js` 的场景分支来硬编码新场景。

## Flask API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/`、`/?scene=mingyuan` | 单页入口；不可用/未知场景回退到默认场景 |
| GET | `/api/health` | 存活检查与可漫游场景数量 |
| GET | `/api/scenes` | 完整场景清单（含 planned 占位） |
| GET | `/api/scenes/<id>` | 单个场景元数据；未知 id 返回 JSON `404` |

页面首屏通过 `templates/index.html` 内嵌 JSON 启动，无需再等一次往返；清单由 Flask 启动时读取并校验（重复 id、缺少可用场景字段会直接抛错）。修改 `scenes.json` 后重启 Flask 即可生效。

生产部署可使用任意 WSGI 服务器，例如 `waitress-serve --listen=127.0.0.1:5000 app:create_app`；只需保证 `static/` 与 `templates/` 同目录可读。

## 验证

```powershell
# 1. Python 单元测试：API、首屏 bootstrap、清单契约、资源完整性
python -m unittest discover -s tests -v

# 2. JavaScript 语法检查（Node 18+；静态文件本身不需要 Node 运行）
Get-ChildItem -Recurse static\js -Filter *.js | ForEach-Object {
  node --check $_.FullName
  if ($LASTEXITCODE -ne 0) { throw "Syntax check failed: $($_.FullName)" }
}
```

已用本机 Chrome（158）实际打开并检查：

- 高画质首屏完整加载，控制台无阻断性错误；两处 Three.js r188 兼容警告已改为当前 API（`PCFShadowMap` 与手动帧计时）。
- 晴昼 / 暮色 / 夜色切换与连续过渡；夜景窗纸、灯笼、檐口灯带与庭院灯正常发光。
- 庭院全景、丹墀仰望、游廊近观、云台俯瞰四个机位；自动巡游能按顺序切换机位并响应“停止巡游”。
- 点击观察点 `02` 打开格扇花窗详情并切换相近机位；打开 / 关闭楼宇档案对话框；点击待启场景给出提示。
- 390×844 竖向视口（本地 iframe 预览）下，标题、简介、场景、观察点、底部机位栏与天光栏均可见，竖屏自动后移取景。

说明：交互与控件验证在 Chrome 桌面窗口的 390px iframe 中完成，未在真实手机触屏、Safari 或 Firefox 上实测；最后两条 Three.js 警告的替换只做了语法检查与 Python 单元测试，未重新截图。

## 模型说明与已知边界

- **这是示意性数字复原，不是测绘模型。** 建筑外观依据 `pics/明远楼*.webp|png|jpeg` 提炼：重檐、翘角、格扇、朱柱、石栏与御路，比例与纹样为艺术化概括；校园前庭、地雕、灯具、长凳与部分树木陈设为场景化补充，不代表校园现状。详见「楼宇档案」。
- 明远楼为当前唯一完整可漫游场景；教学楼、操场是真正的待接入模块占位（有清单与接口，没有伪造的场景内容）。
- 模型为外观与庭院漫游，室内只做了可通过正门看到的门厅洞景，不可进入；不包含人物、导览语音或测量数据。
- 夜景使用实体暖色点光、自发光与叠加光晕，不包含后处理泛光；不同显卡上观感会略有差异。
- 字体优先使用系统自带的宋体/楷体类中文字体，离线不会下载 Web 字体；缺失时回退到通用 serif。
- 已做 390–820px 宽度断点与 390×844 的竖向视口预览；真实手机触屏、Safari 与 Firefox 尚未实测。竖屏取景由 `Experience._resolveView()` 动态后移机位，桌面端不受影响。

## 素材与许可

- 参考图：项目原有 `pics/` 目录，保持原样；档案面板引用其中一张作为说明，并非 3D 纹理。
- Three.js r188：MIT，许可文件位于 [static/vendor/three/LICENSE](static/vendor/three/LICENSE)。
- OrbitControls、BufferGeometryUtils、RoundedBoxGeometry 来自 Three.js examples，随 `static/vendor/three/addons` 一并保留，无需 CDN。
- Flask：BSD-3-Clause。
