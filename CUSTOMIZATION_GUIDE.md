# 馆藏配置与动效参数完全指南 (`CUSTOMIZATION_GUIDE.md`)

本文档详细说明如何在本项目中**新增歌手、歌曲、封面、音频与评注文案**，并汇总了所有可调节的 **3D 浮雕材质、光照着色器、鼠标交互及横向转场动画参数**。

---

## 目录

1. [如何新增一位歌手（肖像 + 专场馆藏）](#一-如何新增一位歌手肖像--专场馆藏)
2. [如何新增或修改歌曲、音频、封面与排版](#二-如何新增或修改歌曲音频封面与排版)
3. [3D 浮雕建模与着色器参数调节](#三-3d-浮雕建模与着色器参数调节)
4. [动画与交互控制参数总表](#四-动画与交互控制参数总表)
5. [全局默认状态与平滑滚动参数](#五-全局默认状态与平滑滚动参数)

---

## 一、 如何新增一位歌手（肖像 + 专场馆藏）

项目采用数据驱动架构，顶部横向流光滑轨（`Navbar`）、`Index` 全屏目录以及 WebGL 浮雕纹理预热均自动遍历 `src/data/tracks.ts` 中的 `artists` 数组。新增歌手只需 **3 步**：

### 第 1 步：准备歌手肖像图片
将歌手肖像图片放入 `public/images/` 目录（例如 `public/images/aga-portrait.jpg`）。
- **图片比例与零形变规范（方案 A）**：
  - **推荐标准比例为 `16:9`**（如 `1920×1080`、`2560×1440` 或 `1280×720` 横屏构图）。
  - **严格等比、零拉伸形变**：`src/utils/proceduralRelief.ts` 会直接按原图的真实宽高比（`naturalWidth / naturalHeight`）100% 无边距绘制纹理，并在顶点着色器中通过 `getCoverUv`（等同于 CSS `object-fit: cover`）等比居中铺满全屏——**五官与人体比例绝不发生任何拉伸或压缩形变**。
  - **零画框、无需背景抠像**：由于原图等比铺满整个屏幕，图片四边自然延伸至视口边界之外，因此无需添加人工内缩边距或复杂的背景色彩归一，原图光影层次直接 100% 转化为石刻浮雕。

### 第 2 步：放入音频文件
将 MP3 / WAV / FLAC 音频文件放入 `public/audio/` 目录（例如 `public/audio/王菲 - 匆匆那年.mp3`）。

### 第 3 步：在 `src/data/tracks.ts` 中注册歌手
打开 `src/data/tracks.ts`：

1. **扩展歌手 ID 类型**（第 3 行与第 23 行）：
   ```ts
   // 将 'faye' 加入联合类型（也可直接改为 string）
   artistId: 'eason' | 'kay' | 'faye';
   ```
2. **定义该歌手的曲目数组**（如 `export const fayeTracks: Track[] = [...]`）。
3. **在 `artists: ArtistProfile[]` 数组末尾追加新歌手对象**：
   ```ts
   {
     id: 'faye',
     roman: 'III',                                    // 顶部导航显示的罗马数字序号
     name: '王菲',                                     // 歌手中文名
     englishName: 'FAYE WONG',                        // 歌手英文名（全大写）
     shortBrand: 'IMMERSIVE GARDEN · FAYE WONG',      // 首屏左侧徽章铭牌
     portraitUrl: '/images/faye-portrait.jpg',        // 3D 浮雕肖像路径
     eraSpan: '1994 — 2014',                          // Index 目录底部显示的年代跨度
     baselineSubtitle: 'Ethereal echoes carved in stone', // 首屏中央古典衬线副标题
     heroStatement:
       'Where dreamlike vocals and timeless poetry emerge from silent obsidian relief.', // 第二屏巨幅英文宣言
     anthologyHeadline:
       'Selected recordings by Faye Wong, suspended between light, mist, and carved marble.', // 曲目列表顶部导语
     interludeQuote:
       '“有生之年，狭路相逢，终不能幸免——那些空灵的回响，在石墙微光中永恒停驻。”', // 曲目列表中间穿插的诗意引言
     hotspots: [
       // 低频随机浮雕隆起（Pulse On）及切换歌手时的聚焦热点坐标 [u, v]
       // u: 0.0(左) ~ 1.0(右)，v: 0.0(底) ~ 1.0(顶)
       [0.50, 0.65], // 面部眼鼻核心区
       [0.50, 0.52], // 唇部与苹果肌
       [0.42, 0.60], // 左侧发丝
       [0.58, 0.60], // 右侧发丝
       [0.50, 0.30], // 肩颈与礼服褶皱
     ],
     tracks: fayeTracks,
   }
   ```

保存后，顶部横向导航栏会自动扩展为三槽位滑轨，键盘 `← / →` 与两侧圆环箭头也会自动支持三者循环切换。

---

## 二、 如何新增或修改歌曲、音频、封面与排版

在 `src/data/tracks.ts` 中，每首歌曲遵循 `Track` 接口规范：

```ts
{
  id: 'eason-11',                                    // 唯一 DOM 锚点 ID（用于目录点击平滑滚动）
  artistId: 'eason',                                 // 所属歌手 ID
  index: 'XI',                                       // 罗马数字序号
  number: '11',                                      // 两位阿拉伯数字编号
  title: '沙龙',                                      // 歌曲中文名
  englishTitle: 'Salon',                             // 歌曲英文译名
  artist: '陈奕迅 Eason Chan',                        // 署名歌手
  lyricist: '黄伟文',                                 // 作词人
  composer: '陈奕迅',                                 // 作曲人
  album: 'H3M',                                      // 所属专辑名
  duration: '04:35',                                 // 列表展示时长文案（实际播放时长由音频文件自动读取）
  year: '2009',                                      // 发行年份
  coverUrl: '/images/covers/salon.jpg',              // 歌曲封面图（支持本地图片或内置矢量生成函数）
  audioSrc: '/audio/陈奕迅-沙龙.mp3',                 // 对应 public/audio/ 下的音频路径
  lyricExcerpt: '其实人生并非虚耗，何来尘埃飞舞。',    // 精选歌词摘录（显示在引言框内）
  commentary: '把镜头对准每一个流逝的瞬间……',          // 个人听歌感悟/乐评描述
  reliefMotif: 'clockwork',                          // 意象标签：'fuji' | 'clockwork' | 'silk' | 'eclipse' | 'echo'
  layout: 'right-large',                             // 画廊排版模式（共 5 种，见下表）
}
```

### 1. 歌曲封面（`coverUrl`）的两种配置方式
- **方式 A（使用本地图片文件）**：
  将图片放到 `public/images/` 下，直接填写路径字符串，如：
  ```ts
  coverUrl: '/images/my-cover.jpg',
  ```
- **方式 B（使用内置艺术矢量封面生成器 `createEditorialArtwork`）**：
  ```ts
  coverUrl: createEditorialArtwork(1, 'XI', '沙龙', 'Salon', '2009'),
  ```
  - 第 1 个参数 `variant`（目前内置 `1 ~ 15` 共 15 种暗调奢华几何光影主题）决定了背景插画构图；
  - 若想自定义新的 SVG 艺术封面，可在 `src/data/tracks.ts` 的 `artworks` 字典（第 48 行起）中新增编号（如 `16: \`<rect ... />\``）。

### 2. 五种非对称画廊排版模式（`layout`）
在 `src/components/TrackList.tsx` 中实现了仿 Immersive Garden 的 12 栅格交错排版，建议相邻歌曲交替使用不同模式以获得最佳视觉节奏：

| `layout` 取值 | 视觉布局结构 | 适用场景建议 |
| :--- | :--- | :--- |
| `'center-wide'` | **居中宽幅展台**（占中间 8 列 `16:10`，下方左标题右长评） | 适合开篇第一首主打曲或章节压轴曲 |
| `'right-large'` | **左文右大画幅**（左 4 列展示歌词与评注，右 7 列 `16:10` 巨幅封面） | 左侧留白较多，适合边看文字边探照中心偏左的浮雕 |
| `'right-portrait'`| **左文右竖画幅**（左 4 列文字，右 5 列紧凑 `5:4` 画幅） | 适合节奏克制、叙事性强的曲目 |
| `'left-large'` | **左大画幅右文**（左 7 列 `16:10` 巨幅封面，右 4 列歌词与评注） | 与 `right-large` 形成左右呼吸交替 |
| `'left-offset'` | **左缩进画幅右文**（从第 2 列起占 6 列，右 4 列文字） | 精致内敛的收尾或过渡排版 |

> **注**：专辑中段的 `INTERLUDE · 岁月回响` 诗意引言会自动插入在当前歌手曲目列表的正中间位置（`Math.floor(tracks.length / 2) - 1` 之后）。

---

## 三、 3D 浮雕建模与着色器参数调节

### 1. 肖像浮雕高度与法线生成参数（`src/utils/proceduralRelief.ts`）

| 参数位置与名称 | 当前默认值 | 作用与调节指南 |
| :--- | :--- | :--- |
| `width`, `height` (第 59 行) | `1200`, `800` | 浮雕法线图与高度图的纹理分辨率。调高（如 `1500, 1000`）细节更锐利，但首次生成耗时略增。 |
| `padX`, `padY` (第 84-85 行) | `width * 0.08`, `height * 0.06` | 肖像在石墙画布四周预留的安全边距比例，防止人物头顶或肩膀切边。 |
| `fgSignal` 抠像阈值 (第 161 行) | `smoothstep(11.0, 28.0, fgSignal)` | 针对非纯黑背景（如谢安琪灰底）的前景分离阈值。若新照片灰色背景有残留，可将 `11.0, 28.0` 调高至 `15.0, 34.0`。 |
| `fineCtx.filter` (第 192 行) | `'blur(1.6px)'` | 微观细节层模糊半径。调小（如 `1.0px`）皮肤毛孔与发丝更锐利；调大（如 `2.4px`）表面更温润平滑。 |
| `midCtx.filter` (第 202 行) | `'blur(11px)'` | 中观五官体积层模糊半径，决定鼻梁、苹果肌、嘴唇的圆润过渡程度。 |
| `macroCtx.filter` (第 227 行) | `'blur(26px)'` | 宏观轮廓气垫层模糊半径，决定整个人物从石墙隆起时的边缘斜坡宽度。 |
| `liftedMid` 幂次 (第 253 行) | `Math.pow(..., 0.64)` | 明暗体积伽马曲线。调小（如 `0.55`）会提亮暗部高度，使整张脸更饱满；调大（如 `0.78`）会拉大高光与暗部的落差。 |
| 三层合成权重 (第 258-261 行) | `macro * 0.34 + mid * 0.48 + detail` | 控制宏观气垫、中观五官体积、微观纹理的配比。 |
| `portraitNormalStrength` (第 295 行) | `14.5` | **核心参数：人像浮雕法线陡峭度**。调高（如 `18.0`）光影反差极强、刀刻感深；调低（如 `10.0`）浮雕更柔和浅淡。 |
| `wallNormalStrength` (第 296 行) | `8.0` | 背景石墙微纹理颗粒感强度。 |
| `primaryCrack` (第 276 行) | `Math.exp(-n1 * 48.0)` | 石墙金缮裂纹（Kintsugi Veins）的纤细程度。数值越大（如 `65.0`）裂纹越细；数值越小（如 `30.0`）裂纹越粗。 |

### 2. WebGL 顶点与片元着色器光影参数（`src/components/BasReliefCanvas.tsx`）

| 参数位置与名称 | 当前默认值 | 作用与调节指南 |
| :--- | :--- | :--- |
| 顶点隆起高度 `displacement` (第 75 行) | `portraitHeight * 0.24 * revealMask` | 鼠标探照时网格顶点向镜头方向（Z 轴）真实凸起的物理高度。可设为 `0.18 ~ 0.36`。 |
| 点光源高度 `uLightPos.z` (第 456 行) | `1.15` | 鼠标手电筒光源距离石墙平面的 Z 轴距离。调低（如 `0.75`）入射角更刁钻，高光与阴影更剧烈；调高（如 `1.6`）光照更平缓均匀。 |
| 手电筒直接照射半径 `directTorch` (第 147 行) | `smoothstep(2.15, 0.15, dist)` | `2.15` 为手电筒外圈衰减半径，调小则光斑更聚焦。 |
| 余晖保留亮度 `lingeringGlow` (第 148 行) | `reveal * 0.68` | 鼠标离开后、浮雕缓慢下沉过程中的余晖照度，保证慢速消退时依然能看清正在下沉的立体结构。 |
| 自阴影步长 `stepSize` (第 154 行) | `0.0045` | 步进阴影投射长度。调大（如 `0.0065`）鼻翼与眉骨投下的阴影更长。 |
| 自阴影浓度 (第 164 行) | `clamp(1.0 - shadow * 3.2, 0.32, 1.0)` | `3.2` 控制阴影浓重度，`0.32` 为最暗阴影保底亮度（越小阴影越黑）。 |
| 高光锐度 `spec` (第 176 行) | `pow(..., 28.0)` | 石材表面高光光泽度（Shininess）。调高（如 `48.0`）更像抛光黑曜石；调低（如 `14.0`）更像哑光石膏。 |
| 暗曜大理石色板 (第 183-194 行) | `darkWall: (0.028, 0.028, 0.030)`<br>`sculptedStone: (0.175, 0.165, 0.152)`<br>`crackGlow: (0.82, 0.64, 0.38)` | 分别控制暗黑模式下：未探照石墙底色、浮雕凸起处石材暖灰本色、以及金缮裂纹流金发光色。 |
| 古典白石膏色板 (第 199-208 行) | `plasterAlbedo: (0.79, 0.786, 0.776)` | 控制 `Alabaster Plaster`（浅色石膏模式）下的石膏本色与明暗对比度。 |

---

## 四、 动画与交互控制参数总表

### 1. 鼠标探照「快浮现 / 慢消退」非对称阻尼参数（`src/components/BasReliefCanvas.tsx`）

| 参数名称 | 代码位置 | 当前默认值 | 作用与调节指南 |
| :--- | :--- | :--- | :--- |
| 鼠标跟随平滑度 `lerpFactor` | 第 395 行 | `1.0 - Math.exp(-6.5 * dt)` | 控制三维点光源跟随鼠标指针的延迟感。`-6.5` 丝滑且跟手；调小（如 `-3.5`）会有更重的惯性拖尾感。 |
| **浮雕隆起速度 `attackRate`** | 第 445 行 | **`14.0`** | 鼠标靠近时浮雕从石墙中浮现的速度。数值越大浮现越快（`14.0` 约 `0.15s` 完全隆起）。 |
| **浮雕消退速度 `decayRate`** | 第 446 行 | **`0.26`** | **鼠标离开后浮雕消散回石墙的速度**。当前设为半速慢消散（约 `3.5s ~ 4.0s` 缓缓沉没）；若想消退更快可设为 `0.52`，若想保留更久可设为 `0.15`。 |
| 鼠标探照揭示半径 `cursorRadius` | 第 447 行 | `isPlaying ? 0.26 : 0.23` | 鼠标周围激发浮雕隆起的圆形区域半径（UV 单位）。播放音乐时会自动微幅扩大至 `0.26`。 |
| 石墙随鼠标微倾幅度 | 第 535-536 行 | `rotX: 0.018`, `rotY: 0.022` | 鼠标移动时整面 3D 石墙产生的微弱透视偏转角。 |

### 2. 低频率随机隆起（`Pulse On / Off`）参数（`src/components/BasReliefCanvas.tsx`）

位于 `useFrame` 第 405 ~ 428 行：

| 参数名称 | 当前默认值 | 作用与调节指南 |
| :--- | :--- | :--- |
| 最大并发隆起数 | `pulsesRef.current.length < 2` | 同时在石墙上自发呼吸隆起的最大区域数量（建议 `1 ~ 3`）。 |
| 热点坐标抖动 `uvX / uvY` | `hx + (Math.random() - 0.5) * 0.08` | 在歌手预设的 `hotspots` 坐标附近随机偏移的范围。 |
| 单次呼吸周期 `duration` | `4.2 + Math.random() * 1.8` | 每次随机隆起从浮现到完全沉没的持续秒数（当前为 `4.2s ~ 6.0s` 的慢呼吸）。 |
| 随机隆起半径 `radius` | `0.22 + Math.random() * 0.06` | 随机隆起区域的面积大小。 |
| 随机隆起强度 `intensity` | `0.72 + Math.random() * 0.18` | 随机隆起的最大高度比例（`0.0 ~ 1.0`）。 |
| 触发间隔冷却 `nextPulseTimerRef` | `2.6 + Math.random() * 1.6` | 下一次随机隆起触发前的等待秒数（调大如 `5.0 + Math.random() * 3.0` 则频率更低、更克制）。 |

### 3. 顶部横向切换歌手转场参数

| 动画层级 | 文件与位置 | 当前默认值 | 作用与调节指南 |
| :--- | :--- | :--- | :--- |
| **WebGL 浮雕横移速度** | `BasReliefCanvas.tsx` 第 401 行 | `dt * 0.92`（缓动幂次 `3.2`） | 控制切换歌手时底层 3D 浮雕横向滑移与扫光波峰的总时长（约 `1.08 秒`）。 |
| **WebGL 浮雕横移跨度** | `BasReliefCanvas.tsx` 第 52-53 行 | `0.16` | 切换时新旧 3D 肖像在水平方向滑入/滑出的 UV 位移跨度。 |
| **WebGL 横向扫光波宽** | `BasReliefCanvas.tsx` 第 68 行 | `exp(-waveDist^2 * 22.0)` | 切换歌手时横扫屏幕的金色浮雕波峰宽度（系数越小光带越宽）。 |
| **石碑切换 3D 侧倾角** | `BasReliefCanvas.tsx` 第 534 行 | `-0.045` | 切换歌手瞬间 3D 石碑沿 Y 轴产生的物理偏转弧度。 |
| **顶部流光胶囊滑块曲线** | `Navbar.tsx` 第 130 行 | `duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]` | 顶部导航栏选中胶囊与厅间流光桥的 CSS 硬件加速滑动时长与阻尼曲线。 |
| **DOM 文字错峰滑入** | `App.tsx` 第 234-249 行 (`getSlideStyle`) | `distancePx = 42`, `680ms / 720ms` | 控制切换歌手时首屏铭牌（`0ms`）、副标题（`55ms`）、巨幅宣言（`90ms`）与曲目列表（`130ms`）的错峰横移距离与模糊恢复时长。 |

---

## 五、 全局默认状态与平滑滚动参数（`src/App.tsx`）

在 `src/App.tsx` 顶部的 `useState` 与 `useEffect`（第 10 ~ 36 行）中，你可以随时修改网站的初始打开状态：

1. **默认展示的首位歌手**：
   ```ts
   const [activeArtist, setActiveArtist] = useState<ArtistProfile>(artists[0]); // 改为 artists[1] 则默认打开谢安琪
   ```
2. **默认材质主题（暗曜大理石 vs 古典白石膏）**：
   ```ts
   const [themeMode, setThemeMode] = useState<ThemeMode>('obsidian'); // 可改为 'alabaster'
   ```
3. **默认是否开启低频随机浮雕隆起（Pulse）**：
   ```ts
   const [ambientPulseEnabled, setAmbientPulseEnabled] = useState<boolean>(true); // 可改为 false
   ```
4. **默认初始音量**：
   ```ts
   const [volume, setVolume] = useState<number>(0.8); // 范围 0.0 ~ 1.0
   ```
5. **Lenis 平滑滚动阻尼时长**（第 30 行）：
   ```ts
   const lenis = new Lenis({
     duration: 1.35, // 数值越大（如 1.6）滚动惯性越绵长；数值越小（如 0.9）滚动越紧凑直接
     smoothWheel: true,
   });
   ```
