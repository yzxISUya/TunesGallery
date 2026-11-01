# NOCTURNE ARCHIVE — 离线 3D 浮雕资产构建工具链

本项目采用 **离线 AI 高度图 + 算法多尺度明暗微雕** 的混合烘焙管线，预先生成高精度的 3D 浅浮雕（Bas-Relief）生产贴图。

---

## 核心算法架构

$$H_{\text{total}}(x, y) = \left(1.0 \cdot H_{\text{AI}}(x, y) + 0.2 \cdot H_{\text{alg}}(x, y)\right) \cdot B_{\text{edge}}(x, y)$$

1. **离线 AI 高度图（`public/relief/<artist>/height.png`，权重 1.0）**：
   - 直接由离线深度/浮雕模型生成并放入对应歌手目录，提供精准的人像解剖体积、五官起伏与前景轮廓掩膜。
2. **算法多尺度明暗微雕注入（权重 0.2）**：
   - 基于原图的三尺度高斯差分（Fine / Mid / Macro），在瞳孔中央、眉弓毛流、衣纹褶皱处补充高频雕刻纹理与内雕凹槽（Intaglio）。
3. **边缘柔和倒角与真实峰值曲率（Zero-Plateau）**：
   - 从 AI 高度图提取干净轮廓并施加柔和边缘倒角（Edge Bevel），使浮雕外沿平滑沉入石墙基底；
   - 采用 1px 均值滤波后的真实极值进行归一化，避免百分位数硬截断削平鼻尖与下巴。
4. **16-bit RG 浮点打包**：
   - 高度拆分存入标准 PNG 的 R（高 8 位）和 G（低 8 位）通道，WebGL Shader 解码还原 65,536 阶精度，彻底消除位移阶梯波纹。

---

## 脚本目录结构

```text
scripts/
├── bake_artist.py   # 核心混合烘焙器（纯 Python + numpy + PIL，零外部重依赖）
├── relief_lib.py    # 浮雕数学工具库（分离式快速滤波、法线生成、16-bit PNG 打包）
└── README.md        # 说明文档
```

---

## 快速使用

1. 将离线生成的歌手高度图放入 `public/relief/<artist>/height.png`，人像原图放入 `public/images/<artist>-portrait.jpg`。
2. 一键烘焙全部歌手（默认权重 `--w_ai 1.0 --w_alg 0.2`）：
   ```bash
   python scripts/bake_artist.py
   ```
3. 或单独烘焙指定歌手并自定义参数：
   ```bash
   python scripts/bake_artist.py eason --w_ai 1.0 --w_alg 0.2
   ```

脚本将自动在 `public/relief/<artist>/` 下生成三张运行时贴图：
- `height_rg16.png`：16-bit RG 通道打包高度图
- `normal.png`：2048px 高清切线空间法线图
- `cavity.png`：微观凹槽环境光遮蔽（AO）贴图
