# NOCTURNE ARCHIVE — 前端架构、排版布局与参数微调手册

本文档系统介绍项目的前端架构设计、视觉排版布局体系，并在文末提供**详尽的可微调参数字典**，供后续调整视觉层次、手电筒光影、动画缓动与画廊节奏使用。

---

## 目录

1. [整体美学哲学与技术栈](#1-整体美学哲学与技术栈)
2. [视口分层架构（Layering Architecture）](#2-视口分层架构layering-architecture)
3. [核心组件排版与视觉布局](#3-核心组件排版与视觉布局)
   - [3.1 顶部导航栏（Navbar.tsx）](#31-顶部导航栏navbartsx)
   - [3.2 画廊曲目流（TrackList.tsx）](#32-画廊曲目流tracklisttsx)
   - [3.3 底部沉浸式音频条（PlayerBar.tsx）](#33-底部沉浸式音频条playerbartsx)
   - [3.4 全屏目录索引覆盖层（Index Overlay）](#34-全屏目录索引覆盖层index-overlay)
4. [双材质主题系统（Theme System）](#4-双材质主题系统theme-system)
5. [【核心】可微调参数字典（Fine-Tuning Parameter Reference）](#5-核心可微调参数字典fine-tuning-parameter-reference)
   - [5.1 3D 浮雕与 WebGL 光影着色器参数](#51-3d-浮雕与-webgl-光影着色器参数)
   - [5.2 虚拟手电筒与揭示物理场参数](#52-虚拟手电筒与揭示物理场参数)
   - [5.3 歌手横向切换与 3D 偏航动画参数](#53-歌手横向切换与-3d-偏航动画参数)
   - [5.4 Lenis 惯性平滑滚动参数](#54-lenis-惯性平滑滚动参数)
   - [5.5 12 列非对称画廊排版与尺寸参数](#55-12-列非对称画廊排版与尺寸参数)
   - [5.6 材质基色与界面色彩参数](#56-材质基色与界面色彩参数)

---

## 1. 整体美学哲学与技术栈

### 1.1 设计哲学
致敬法国顶尖数字创意工作室 **[Immersive Garden](https://immersive-g.com/)** 的典藏级视觉美学：
* **克制感与呼吸留白**：首屏中轴线完全留空，将视觉焦点完全让渡给沉睡在石壁中的古典人像浮雕；
* **光影叙事（Chiaroscuro）**：平时界面如无声石壁，唯有光标像一柄微弱的手电筒在石雕上掠过，激发起光影软阴影与金缮微光；
* **非对称错落画廊**：打破规整列表，采用 12 列非对称交错网格，配合巨幅古典衬线曲目标题与法式手写乐评插文。

### 1.2 核心技术栈
* **渲染核心**：Three.js (`0.171`) + React Three Fiber (`@react-three/fiber`) + 自定义 GLSL Vertex/Fragment Shader
* **滚动引擎**：`lenis`（惯性阻尼丝滑平滑滚动）
* **UI 框架**：React 18 + TypeScript + Tailwind CSS v4 + `lucide-react` 图标库

---

## 2. 视口分层架构（Layering Architecture）

前端界面在空间深度（Z-Index）上分为严格的三大图层：

```text
┌─────────────────────────────────────────────────────────────┐
│ Layer 3: 顶层交互 UI (z-30 / z-40 / z-50)                    │
│   - Navbar 导航栏 & 材质切换 (z-30)                         │
│   - PlayerBar 底部无框沉浸音频控制条 (z-40)                  │
│   - CurvedScrollbar 纵向 S 型金线贝塞尔滚动条 (z-40)         │
│   - Index 全屏曲目目录索引抽屉 (z-50)                        │
├─────────────────────────────────────────────────────────────┤
│ Layer 2: 滚动内容流 (Relative, pointer-events-auto)         │
│   - 首屏留白与浮雕探照提示器                                │
│   - 12 列非对称曲目画廊流 (TrackList)                       │
│   - 底部致敬与版权信息 (Footer)                             │
├─────────────────────────────────────────────────────────────┤
│ Layer 1: 底层 3D WebGL 视口 (Fixed inset-0, z-0)            │
│   - BasReliefCanvas (Three.js WebGL 全屏画布)               │
│   - 320×210 细分 3D 浮雕网格 + 16-bit 顶点高度置换           │
│   - 手电筒点光源跟随 + 自主呼吸光斑 + 金缮裂纹 Shader        │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. 核心组件排版与视觉布局

### 3.1 顶部导航栏（`src/components/Navbar.tsx`）
* **左上角品牌标语与个性签名**：
  - 核心标识由几何盾徽升级为**艺术家个性手书签名（`SignatureIcon` / `CrestIcon`）**，采用亚像素 Marching Squares 轮廓提取 + Schneider 三次贝塞尔拟合矢量化（`viewBox="0 0 801 492"`），100% 还原手书艺术签名的行笔转折、收笔锋芒与自然比例，完美继承 `fill="currentColor"`；
  - 罗马数字与艺术家名牌（如 `NOCTURNE ARCHIVE · EASON CHAN`），附带当前曲目数指示；
* **左侧极简纯文字滑动窗口（Minimalist Pure-Text Sliding Window）**：
  - **彻底废除厚重包裹**：全端（Desktop & Mobile）完全移除外层胶囊背景、边框、毛玻璃底板与歌手间的连接线；
  - **纯文字且仅显示英文名**：只呈现全大写古典衬线英文字符（`EASON CHAN` / `KAY TSE` / `AGA`），以极致纯粹的文字作为展厅索引；
  - **固定视口与出界消隐**：定宽视口（`w-32 sm:w-40 md:w-48`）结合 `overflow-hidden` 与两端 16% 的 CSS 渐隐蒙版（`mask-image: linear-gradient(...)`），文字在切出视口边缘时如同掠过隐形门般丝滑渐隐消融；
  - **GPU 硬件加速轨道**：内部轨道基于 `translate3d(-${activeIdx * 100}%, 0, 0)` 驱动，并伴随切屏动能微缩反馈，与底层 3D 浮雕横向位移物理方向 100% 同步；
* **右上角控制矩阵**：
  - **着色器切换开关（Shader Switcher）**：点击 `Shader · <Label>` 直接按顺序循环切换 `src/shaders/index.ts` 注册表中的着色器（内置 `Soft Cone Fast` 极速柔光软影、`Sonic Contours` 声波等高线铜版画与 `Classic 5-Tap` 原版五步步进，支持无缝拓展新着色器）；
  - **环境脉冲开关（Pulse Toggle）**：控制后台是否随机激发低频自主微光脉冲；
  - **曲目索引按钮（Index Trigger）**：附带精巧微缩签名标徽，展开全屏古典目录。

### 3.2 画廊曲目流（`src/components/TrackList.tsx`）
采用 **12 列响应式非对称网格（12-Column Asymmetric Grid）**，支持三种交错版式模板轮替：
1. **居中巨幕画幅（`center-editorial`）**：占据 `md:col-start-3 md:col-span-8`，画幅比 `aspect-[16/10]`，适合开篇与终章曲目；
2. **左文右图交错（`left-text`）**：
   - 文本区：`md:col-start-2 md:col-span-4`（包含大衬线曲目标题、年代标签、法语/粤语歌词摘录与个人手记）；
   - 图片区：`md:col-start-6 md:col-span-7` 或 `md:col-start-7 md:col-span-5`（纵向艺术人像画幅 `aspect-[5/4]`）；
3. **左图右文反转（`right-text`）**：布局镜像反转，节奏错落，彻底打破单调视线疲劳。

### 3.3 底部沉浸式音频条（`src/components/PlayerBar.tsx`）
* **无边框浮动底栏**：固定于屏幕底部 `fixed bottom-0`，采用超轻渐变遮罩渐隐入底层浮雕；
* **三段式古典排版**：
  - 左侧：当前曲目罗马序号、歌名、专辑年份与歌手名；
  - 中央：极简圆形播放/暂停控制核、上一曲/下一曲、精细微毫秒进度滑轨；
  - 右侧：音量静音快捷键、音量微滑杆、当前音乐播放波形呼吸指示灯。

### 3.4 全屏目录索引覆盖层（`Navbar.tsx` 中的 Index Overlay）
点击右上角 `INDEX` 展开覆盖全屏的半透明亚克力蒙版（Z-Index: `z-[45]`，介于 PlayerBar `z-40` 与 Navbar `z-50` 之间）。采用古典大字排版与双主题自适应设计：
* **双主题亚克力遮罩**：
  - **白石膏主题（Alabaster）**：`bg-[#eae8e3]/92 backdrop-blur-md`，呈现高透光白石膏暖灰纸感，右上角关闭按钮与顶部横轨保持优雅的墨黑字（`text-[#161616]`）；
  - **暗曜大理石主题（Obsidian）**：`bg-[#070708]/82 backdrop-blur-md`，呈现玄黑大理石夜色，文字呈现米金白（`text-[#f5efe6]`）；
* **顶部歌手滑动窗口（Index Sliding Window）**：与主导航保持一致的高级纯文字滑动窗口架构，采用定宽视口（`w-44 sm:w-52 md:w-60 h-8`）配合 `overflow-hidden` 与两端 16% 的渐隐消融蒙版，展示大写古典英文名（如 `I. EASON CHAN`），支持点击微箭头或文字平滑切换，手机端居中不溢出；
* **曲目列表与播放状态指示**：
  - 采用古典衬线大字（`font-serif-display text-2xl sm:text-3xl md:text-4xl`），当前选中的歌曲微幅放大（`scale-[1.03]`）；
  - 当前曲目正在播放时，标题旁伴随平滑微缩呼吸脉冲圆点（白主题为炭黑原点，暗曜主题为金色光环点 `bg-[#e5d3b3]`）；
  - 点击曲目后自动平滑滚动至对应卡片（`lenis.scrollTo`），并优雅收起 Index 抽屉。

---

### 3.5 纵向优雅 S 型金线滚动条（`src/components/CurvedScrollbar.tsx`）
* **数学精准贴合**：基于 SVG 连续三次贝塞尔曲线（Cubic Bézier），利用原生 `path.getPointAtLength(progress * totalLength)` 保证金色滑块圆珠在任何滚动位置下 100% 严丝合缝贴合 S 曲线轨迹；
* **悬停渐显与金光柔焦**：平时以低透明度（`0.28`）克制融入背景；鼠标悬停（Hover）或拖拽时触发 CSS 500ms 平滑渐显（高亮至 `0.88`），并激活高斯模糊金光滤镜（`#curved-gold-glow`）；
* **双向交互支持**：支持点击曲线任意纵向高度瞬间平滑寻道，亦支持按住小金珠上下自由拖拽快速滚动。

---

## 4. 双材质主题系统（Theme System）

项目初始（默认）主题为 **Alabaster Plaster（白石膏）**。
* **DOM 与类名全局联动**：
  - `index.html` 静态模板初始设为 `<html lang="zh-CN" class="light">` 与 `<body class="bg-[#eae8e3] text-[#141414] ...">`；
  - `src/App.tsx` 中的 `useEffect` 动态监听 `themeMode`，实时在 `document.documentElement.classList` 中切换 `light` 与 `dark` 类，并同步设置 `backgroundColor`，杜绝任何首屏闪烁或弹性边界底色穿帮；
  - **全生命周期 WebGL 底色同步（DEF-01）**：通过 `SculpturalBasRelief` 内部 `useThree` 监听 `themeMode` 实时更新 `scene.background` 与 `gl.setClearColor`，彻底消除黑白材质切换时的底色残留；
  - **曲目画框暖灰占位（UI-02）**：在白石膏主题下，封面加载阶段自动使用暖石膏灰底（`bg-[#d8d5ce]`），并配置 `loading="lazy"` 与 `decoding="async"`，消除黑色方块突闪；
  - **Firefox 跨端超细滑轨（UI-01）**：在 `index.css` 中补齐 `::-moz-range-track` 与 `::-moz-range-thumb`，确保 Firefox 与 Webkit 均呈现 1px 超细音轨与微圆点；
  - **高刷鼠标 rAF 帧合并防抖（PERF-03）**：全局光标跟随器采用 `requestAnimationFrame` 合并高频硬件中断，高回报率设备下避免主线程多余重绘；
  - **浏览器标题动态更新（UI-03）**：标签页标题自动与当前选中的歌手英文名实时同步；
* **着色器平滑插值**：Fragment Shader 中动态插值 `uTheme` 标量（$0.0 \sim 1.0$）：

| 材质主题 | 初始状态 | 代码值 | 视觉特征与着色公式 | 适用场景 |
|---|---|---|---|---|
| **Alabaster Plaster（卢浮宫哑光白石膏）** | **默认初始（Default）** | `uTheme = 1.0` | 柔白温润石膏反照率（RGB: `0.79, 0.786, 0.776`）+ 纯几何坡度阴影调节（Slope Delta），犹如置身卢浮宫浮雕回廊 | 纯净艺术馆、极简明亮氛围 |
| **Obsidian Dark Marble（暗曜裂纹大理石）** | 可通过按钮切换 | `uTheme = 0.0` | 深灰大理石基底（RGB: `0.028`）+ 金缮裂纹辉光（Kintsugi Crack Glow，RGB: `0.82, 0.64, 0.38`），在鼠标照亮处泛出微金光泽 | 夜间沉浸聆听、神秘氛围 |

---

## 5. 【核心】可微调参数字典（Fine-Tuning Parameter Reference）

> 💡 **提示**：所有你后期可能想要微调的视觉与交互参数已分类汇总于下表，标注了精准的文件位置、当前默认值与推荐安全区间。修改保存后 Vite 将自动热更新生效。

### 5.1 3D 浮雕与 WebGL 光影着色器参数

| 参数项 | 所在文件及位置 | 默认值 | 推荐区间 | 作用与微调说明 |
|---|---|---|---|---|
| **浮雕顶点位移幅度** | `src/components/BasReliefCanvas.tsx` (L81) | `0.24` | `0.15 ~ 0.35` | 控制 3D 浮雕从石墙凸起的最大物理深度。增大则更立体突兀，减小更扁平含蓄 |
| **网格细分密度** | `src/components/BasReliefCanvas.tsx` (L598) | `[320, 210]` | `[256, 170] ~ [400, 260]` | 浮雕平面 Geometry 的网格分辨率。增大网格更平滑，但更吃 GPU 顶点算力 |
| **演播室主光源方向** | `src/components/BasReliefCanvas.tsx` (L188) | `(-0.45, 0.62, 0.65)` | 归一化向量 | 全局定向主光的角度（X: 左右，Y: 上下，Z: 向外）。影响揭示区内的全局骨骼明暗 |
| **高光镜面反射指数** | `src/components/BasReliefCanvas.tsx` (L193) | `28.0` | `16.0 ~ 64.0` | 石膏/大理石的受光锐利度。增大高光点更小更亮（似玉石），减小更发散（似粗陶） |
| **等高线疏密频率 (CONTOUR_DENSITY)** | `src/shaders/sonicContoursShader.ts` (L52) | `30.0` | `16.0 ~ 48.0` | 控制 `Sonic Contours` 等高线总层数。减小更稀疏留白，增大更细密紧凑 |
| **等高线粗细倍率 (CONTOUR_THICKNESS)** | `src/shaders/sonicContoursShader.ts` (L54) | `1.28` | `0.80 ~ 2.20` | 控制主/次等高线的屏幕像素宽度倍率（`1.0` 为原细线基准） |
| **浅色等高线灰度色 (LIGHT_CONTOUR_COLOR)** | `src/shaders/sonicContoursShader.ts` (L56) | `vec3(0.40, 0.40, 0.40)` | `0.15 ~ 0.68` | 控制白石膏/白大理石下等高线的固有深浅。RGB 越大越浅灰，越小越深黑 |
| **浅色等高线浓度 (LIGHT_CONTOUR_OPACITY)** | `src/shaders/sonicContoursShader.ts` (L58) | `0.80` | `0.35 ~ 1.00` | 控制浅色模式下等高线混入石膏底色的不透明度倍率 |
| **软阴影虚拟浮雕深度** | `src/shaders/softConeFastShader.ts` (L181) | `1.35` | `0.80 ~ 2.00` | `Soft Cone Fast` 着色器下控制侧掠光自阴影投射长度的虚拟浮雕深度比例。增大阴影更修长戏剧化，减小更内敛 |
| **软光锥接触半影初值** | `src/shaders/softConeFastShader.ts` (L200) | `0.015 + 0.25 * s` | `0.008 ~ 0.030` | 控制阴影根部锐利度与远端扩散柔和度（Contact-Hardening Soft Cone） |
| **经典版光线步进步长** | `src/shaders/classic5TapShader.ts` (L159) | `0.012` | `0.003 ~ 0.012` | `Classic 5-Tap` 对照着色器的离散单步 UV 跨度 |
| **软阴影强度下限** | `src/shaders/softConeFastShader.ts` (L210) | `0.34` | `0.20 ~ 0.50` | 最深自阴影的亮度下限。减小阴影更浓黑对比强烈，增大阴影更柔和透亮 |
| **微观凹槽 AO 浓度** | `src/components/BasReliefCanvas.tsx` (L183) | `0.72 + 0.28 * cavity` | 权重可微调 | 控制 `cavity.png` 对瞳孔、发丝深缝的暗化程度。增大让眼神瞳仁更黑 |
| **金缮裂纹微光强度** | `src/components/BasReliefCanvas.tsx` (L211) | `pow(vein, 2.8)` | `pow(vein, 2.0 ~ 3.5)` | 暗曜主题下金色裂纹的粗细与显现门槛。指数越大裂纹越纤细，越小越密集 |
| **微观石膏平铺倍率 (uMicroScale)** | `src/components/BasReliefCanvas.tsx` (L360) | `7.2` | `5.0 ~ 12.0` | 控制微观石膏孔隙与颗粒在屏幕空间的平铺频率。越大颗粒越细密粉质，越小越粗粝 |
| **微观法线扰动幅度 (uMicroNormalStrength)** | `src/components/BasReliefCanvas.tsx` (L361) | `0.12` | `0.06 ~ 0.22` | 微观凹凸法线对光影受光的倾斜影响。越大石膏微孔阴影越明显，越小越细腻光滑 |
| **微观反照率明暗反差 (uMicroAlbedoStrength)** | `src/components/BasReliefCanvas.tsx` (L362) | `0.16` | `0.08 ~ 0.25` | 白石膏模式下微孔隙对漫反射基色的吸收幅度。数值越大粉末孔洞反差越强 |

---

### 5.2 虚拟手电筒与揭示物理场参数

| 参数项                    | 所在文件及位置                                     | 默认值                  | 推荐区间          | 作用与微调说明                              |
| ---------------------- | ------------------------------------------- | -------------------- | ------------- | ------------------------------------ |
| **鼠标手电筒探照半径**          | `src/components/BasReliefCanvas.tsx` (L489) | 播放时 `0.26`，暂停 `0.23` | `0.18 ~ 0.35` | 鼠标手电筒照亮人像浮雕的光斑半径大小（UV 空间归一化比例）       |
| **手电筒唤醒响应速度 (Attack)** | `src/components/BasReliefCanvas.tsx` (L487) | `14.0`               | `8.0 ~ 20.0`  | 鼠标滑过时，浮雕从平整石墙突起到最高点的突起爆发速度           |
| **浮雕消退拖尾半衰期 (Decay)**  | `src/components/BasReliefCanvas.tsx` (L488) | `0.26`               | `0.10 ~ 0.50` | 鼠标移开后浮雕重新沉降回石墙的衰减速率。数值越小，留存拖尾时间越长    |
| **手电筒光源 Z 轴悬浮高度**      | `src/components/BasReliefCanvas.tsx` (L328) | `1.15`               | `0.8 ~ 1.8`   | 虚拟光标手电筒距离石板的垂直距离。越近打光明暗对比越剧烈，越远光照越平缓 |
| **自主脉冲光斑刷新间隔** | `src/components/BasReliefCanvas.tsx` (L479) | `2.6 + rand * 1.6` 秒 | `1.5 ~ 6.0` 秒 | 环境光开启时，在歌手五官特征点自主浮现微弱呼吸光斑的触发间隔 |
| **自主脉冲光斑半径 (尺度)** | `src/components/BasReliefCanvas.tsx` (L475) | `0.11 + rand * 0.03`<br>*(平均 0.125，原版 1/2)* | `0.08 ~ 0.18` | 控制五官呼吸微光斑的物理半径。减半后光斑面积缩至原版 1/4，精准聚焦局部五官 |
| **自主脉冲单次持续寿命** | `src/components/BasReliefCanvas.tsx` (L474) | `2.2 + rand * 2.2` 秒 | `2.0 ~ 5.0` 秒 | 自主呼吸光斑从亮起到逐渐暗淡的完整生命周期时长 |

---

### 5.3 歌手横向切换与 3D 偏航动画参数

| 参数项 | 所在文件及位置 | 默认值 | 推荐区间 | 作用与微调说明 |
|---|---|---|---|---|
| **GPU 纹理横向滑行动画速率** | `src/components/BasReliefCanvas.tsx` (L439) | `0.92` (约 1.1 秒) | `0.6 ~ 1.5` | 切换歌手时，旧歌手滑出与新歌手滑入的过渡时间速率。数值越大切换越快 |
| **横向滑动位移幅度** | `src/components/BasReliefCanvas.tsx` (L54-L55) | `0.14` | `0.08 ~ 0.22` | 切歌手时 UV 沿 X 轴位移的视差幅度。增大产生大幅度水平破风滑动感 |
| **过渡扫掠波峰锐度** | `src/components/BasReliefCanvas.tsx` (L73) | `22.0` | `14.0 ~ 32.0` | 切歌手时横扫屏幕的高耸光浪波峰宽度。越大光带越窄锐利，越小波峰越宽厚 |
| **3D 平面 Y 轴偏航倾角 (Bank)** | `src/components/BasReliefCanvas.tsx` (L573) | `-0.045` (约 $\pm 2.6^\circ$) | `-0.02 ~ -0.08` | 横向切屏时整个浮雕画板围绕 Y 轴旋转的倾角，带来厚重石板的力学惯性 |

---

### 5.4 Lenis 惯性平滑滚动参数

| 参数项 | 所在文件及位置 | 默认值 | 推荐区间 | 作用与微调说明 |
|---|---|---|---|---|
| **滚动惯性阻尼时间** | `src/App.tsx` (L32) | `1.35` 秒 | `0.9 ~ 1.8` 秒 | 鼠标滚轮滚过一格后，页面惯性滑行停止的时长。增大滑行更丝滑粘滞，减小响应更脆 |
| **滚动缓动公式 (Easing)** | `src/App.tsx` (L33) | `Math.pow(2, -10 * t)` | 指数衰减公式 | 滚动的速度变化曲线，当前为高端展览站标准的指数减速缓动 |
| **3D 浮雕随页面滚动视差位移** | `src/components/BasReliefCanvas.tsx` (L579) | `scrollProgress * 0.28` | `0.15 ~ 0.45` | 页面向下滚动时，背景 3D 石板沿 Y 轴向上跟随平移的视差比例系数 |

---

### 5.5 12 列非对称画廊排版与尺寸参数

| 参数项 | 所在文件及位置 | 默认值 | 推荐区间 | 作用与微调说明 |
|---|---|---|---|---|
| **首屏巨幅呼吸留白高度** | `src/App.tsx` (L311) | `min-h-[88vh]` | `min-h-[75vh] ~ min-h-[95vh]` | 首屏顶部留白高度。让出足够的空间给用户用鼠标手电筒探照探索浮雕人像 |
| **曲目间纵向间距** | `src/components/TrackList.tsx` (L50) | `space-y-40 md:space-y-56` | `space-y-32 ~ space-y-64` | 每一首曲目画廊单元之间的垂直空白间隔，决定了展览流的呼吸节奏 |
| **交错画廊列分布** | `src/components/TrackList.tsx` (L125-L147) | `col-start-6 col-span-7` | Tailwind Grid | 控制错落画幅在 12 列中的起始列与跨度列数，调整卡片在屏幕中偏左/偏右的位置 |
| **横向大画幅纵横比** | `src/components/TrackList.tsx` (L65) | `aspect-[16/10]` | `aspect-[16/9]`, `aspect-[3/2]` | 居中巨幕画幅与常规横向作品卡片的宽高比例 |
| **肖像纵向画幅纵横比** | `src/components/TrackList.tsx` (L134) | `aspect-[5/4]` | `aspect-[4/3]`, `aspect-[1/1]` | 人物特写插图的垂直比例 |

---

### 5.6 材质基色与界面色彩参数

| 参数项 | 所在文件及位置 | 默认值 | 推荐区间 | 作用与微调说明 |
|---|---|---|---|---|
| **默认初始主题** | `src/App.tsx` (L20) | `'alabaster'` | `'alabaster'` / `'obsidian'` | 应用启动加载时的初始石板材质 |
| **暗曜黑底背景色** | `src/components/BasReliefCanvas.tsx` (L624) | `#0b0b0c` | HEX 颜色 | 暗曜主题下网页与 WebGL 视口的纯黑大理石底色 |
| **白石膏背景色** | `src/components/BasReliefCanvas.tsx` (L624) | `#eae8e3` | HEX 颜色 | 白石膏主题下的背景温暖米灰石膏原色 (与 HTML/Body/Canvas 对齐) |
| **uTheme 初始值** | `src/components/BasReliefCanvas.tsx` (L334) | `themeMode === 'alabaster' ? 1.0 : 0.0` | 0.0 / 1.0 | 着色器首帧初始材质标量，彻底消除首屏从黑到白的 1 秒过渡延迟 |
| **暗曜大理石反照色** | `src/components/BasReliefCanvas.tsx` (L199) | `vec3(0.028, 0.028, 0.030)` | GLSL vec3 | 黑曜石基板受光后的环境反照率 |
| **白石膏漫反射反照色** | `src/components/BasReliefCanvas.tsx` (L215) | `vec3(0.79, 0.786, 0.776)` | GLSL vec3 | 卢浮宫白石膏材质的基础固有色 |
| **金缮裂纹高光色** | `src/components/BasReliefCanvas.tsx` (L208) | `vec3(0.82, 0.64, 0.38)` | GLSL vec3 | 鼠标照在黑色大理石裂纹上激发的古典真金微光色相 |
| **Index 白石膏蒙版色** | `src/components/Navbar.tsx` (L304) | `bg-[#eae8e3]/92` | Tailwind 类名 | 白石膏模式下全屏 Index 抽屉的亚克力半透明底色 |
| **Index 暗曜大理石蒙版色** | `src/components/Navbar.tsx` (L305) | `bg-[#070708]/82` | Tailwind 类名 | 暗曜模式下全屏 Index 抽屉的亚克力半透明底色 |
| **首屏个性签名尺寸** | `src/App.tsx` (L337) | `h-6 sm:h-7 w-auto` | Tailwind 尺寸 | 首屏品牌标语旁的艺术签名高度与宽度比例 |
| **页脚个性签名尺寸** | `src/App.tsx` (L401) | `h-4.5 w-auto` | Tailwind 尺寸 | 底部落款处的签名缩微尺寸与透明度 |
| **Index 按钮签名徽标尺寸** | `src/components/Navbar.tsx` (L294) | `h-3.5 w-auto` | Tailwind 尺寸 | 右上角 Index 唤起按钮旁的个性手写标徽 |

---

## 6. 后续维护约定

当我们在后续会话中对项目进行任何下列改动时，将在此文档中同步更新：
1. **修改了 Shader 效果或着色公式** $\to$ 同步更新 `ALGORITHM.md` 与本手册第 5.1 节；
2. **微调了界面网格、排版比例或间距** $\to$ 同步更新本手册第 3 节与第 5.5 节；
3. **新增了交互物理量或动画参数** $\to$ 在参数字典中追加对应行号、取值与说明。

### 5.7 极简全屏黑白贝塞尔曲线滚动条（`src/components/CurvedScrollbar.tsx`）

| 参数名称 | 常量键名 | 默认值 | 调整建议与效果说明 |
| :--- | :--- | :--- | :--- |
| **画布高度** | 动态全屏 | `100vh` | 自动响应窗口高度，纵贯整个屏幕全高 |
| **画布宽度热区** | `width` | `64` (px) | 左右大幅摆动的横向空间 |
| **上下端留白** | `verticalPadding` | `36` (px) | 起始点与终点在视口上下的安全间距 |
| **主题自适应色** | `strokeColor` | 随主题黑/白 | 白石膏模式下为深黑 `#141414`；黑曜石模式下为纯白 `#eae6df` |
| **平时静止透明度** | `lineAlphaIdle` | `0.18` | 极简克制低调 |
| **悬停激活透明度** | `lineAlphaHover` | `0.80` | 鼠标移入时纯黑/纯白清晰显现 |
| **平时滑块半径** | `thumbRadiusIdle` | `3.0` (px) | 实心纯色极简小圆珠 |
| **悬停滑块半径** | `thumbRadiusHover`| `4.5` (px) | 悬停或拖拽时微微放大 |
