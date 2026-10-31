## 核心

- **3D 人像浅浮雕动态揭示（Portrait Bas-Relief Reveal）**：
  - 基于 Three.js + React Three Fiber + 自定义 GLSL Shader 构建。
  - 将人像照片自动重建为多尺度雕塑高度场（Macro 轮廓底座 + Mid 面部体积 + Fine 微雕细节与暗部纹理提拉），并与石墙基底法线分离。
  - **局部手电筒探照与轨迹唤醒**：远离鼠标的区域高度严格归零（呈现平整无痕的石墙基底），唯有鼠标探照及短尾迹划过之处，人像浮雕与高度场光线步进软阴影（Raymarched Self-Shadow）才从石墙中局部浮现。
  - 支持 **Obsidian Marble（暗曜裂纹大理石）** 与 **Alabaster Plaster（卢浮宫哑光白石膏）** 双材质主题实时切换。
- **不对称交错画廊排版 & 平滑滚动**：
  - 集成 `Lenis` 惯性平滑滚动，采用 12 列不对称画廊流、首屏中轴线留白与全屏古典衬线体曲目索引（`Index`）。
- **无框沉浸式音频播放控制**：
  - 原生 HTML5 Audio 驱动，常驻底部极简无框播放条。

## 目录

```text
├── public/
│   ├── audio/                  # 本地收藏的 MP3 音频文件
│   ├── images/                 # 人像摄影原图
│   └── relief/                 # 离线预烘焙的 16-bit 浅浮雕与高精法线贴图
│       ├── eason/              # height_rg16.png, normal.png, cavity.png
│       ├── kaytse/
│       └── aga/
├── scripts/                    # 离线 3D 浮雕资产构建工具链 (AI 法线 + 算法刻痕 + 泊松积分)
│   ├── build_artist_relief.ps1 # 一键拉取推理 + 烘焙生产贴图入口
│   ├── bake_artist.py          # 核心梯度域泊松烘焙器 (零新依赖)
│   ├── relief_lib.py           # 浮雕数学与图像处理库
│   └── fetch_models.ps1        # Hugging Face ZeroGPU API 客户端
├── src/
│   ├── components/
│   │   ├── BasReliefCanvas.tsx # 全屏 WebGL 3D 浮雕与自定义 GLSL 光影 Shader (16-bit 实时解码)
│   │   ├── Navbar.tsx          # 右上角极简导航、材质切换与全屏曲目目录索引
│   │   ├── PlayerBar.tsx       # 底部无框沉浸式音乐播放控制栏
│   │   └── TrackList.tsx       # 12 列不对称交错画廊曲目流
│   ├── data/
│   │   └── tracks.ts           # 曲目元数据、歌手档案、浮雕目录映射与乐评
│   ├── utils/
│   │   └── proceduralRelief.ts # 异步纹理预加载与共享石墙法线单例
│   ├── App.tsx                 # 主页面结构、Lenis 平滑滚动与音频状态管理
│   ├── index.css               # 全局排版与极简滑轨样式
│   └── main.tsx                # 应用入口
└── package.json
```

## 构建

```bash
# 安装依赖
npm install

# 启动本地开发服务器
npm run dev

# 生产环境构建
npm run build
```
