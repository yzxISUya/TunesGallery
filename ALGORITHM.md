# NOCTURNE ARCHIVE — 算法设计与技术白皮书

本文档详细拆解本项目（沉浸式 3D 浅浮雕音乐典藏馆）所设计与实现的核心算法，涵盖**离线浮雕几何烘焙管线**与**前端运行时 WebGL 交互着色器**。

---

## 目录

1. [多模态高度域浮雕融合算法（Height-Domain Hybrid Fusion）](#1-多模态高度域浮雕融合算法height-domain-hybrid-fusion)
2. [真实峰值曲率与零高原机制（True Peak Curvature & Zero-Plateau）](#2-真实峰值曲率与零高原机制true-peak-curvature--zero-plateau)
3. [16-bit 浮点高度通道打包与解码（16-bit Packed RG Height Map）](#3-16-bit-浮点高度通道打包与解码16-bit-packed-rg-height-map)
4. [非对称攻角衰减揭示场（Asymmetric Attack-Decay Reveal Field）](#4-非对称攻角衰减揭示场asymmetric-attack-decay-reveal-field)
5. [高度场光线步进软阴影算法（Raymarched Heightfield Self-Shadowing）](#5-高度场光线步进软阴影算法raymarched-heightfield-self-shadowing)
6. [横向歌手切换波峰扫掠与 3D 偏航倾角（Wave Crest & Angular Banking）](#6-横向歌手切换波峰扫掠与-3d-偏航倾角wave-crest--angular-banking)

---

## 1. 多模态高度域浮雕融合算法（Height-Domain Hybrid Fusion）

### 1.1 核心痛点与设计思路
将 2D 人像转化为 3D 浅浮雕（Bas-Relief）时，单一技术路线往往存在局限：
* **纯明暗算法（Luma-based Relief）**：仅基于像素亮度加权与多尺度高斯差分。由于“亮度 $\neq$ 深度”，深色衣服、黑发易塌陷为深坑，摄影棚打光也会造成二次光影冲突。
* **纯 AI 高度模型（AI Height Map）**：能够准确重建面部骨骼、鼻梁、肩颈与衣褶的宏观立体体积及干净的前景轮廓，但在瞳孔内雕、眉弓毛流、织物细微纹理等微米级雕刻细节上略显平滑。

### 1.2 高度域线性混合模型
本项目直接以离线生成的 AI 浅浮雕高度图 `public/relief/<artist>/height.png` 为主体骨架，并在高度域叠加多尺度明暗微雕特征：

$$H_{\text{total}}(x, y) = \left(w_{\text{AI}} \cdot H_{\text{AI}}(x, y) + w_{\text{alg}} \cdot H_{\text{alg}}(x, y)\right) \cdot B_{\text{edge}}(x, y)$$

* **权重配比**：$w_{\text{AI}} = 1.0$，$w_{\text{alg}} = 0.2$。
  - $H_{\text{AI}} \in [0, 1]$ 直接决定 100% 的解剖结构、立体起伏与前景边界；
  - $H_{\text{alg}} \in [0, 1]$ 由原图三尺度高斯模糊（$\sigma_{\text{fine}}=1.6$，$\sigma_{\text{mid}}=11.0$，$\sigma_{\text{macro}}=28.0$）差分合成，以 $0.2$ 的轻量增益注入瞳孔内雕凹槽（Intaglio）与发丝织物微理；
  - $B_{\text{edge}}(x, y)$ 为从 $H_{\text{AI}}$ 前景掩膜提取的 $1.8\text{px}$ 高斯边缘柔和倒角（Edge Bevel），使浮雕外沿平滑沉入平整石墙基底，消除轮廓断层。

---

## 2. 真实峰值曲率与零高原机制（True Peak Curvature & Zero-Plateau）

### 2.1 传统百分位数截断的“高原缺陷”
在传统归一化中，算法常采用 $H_{\text{max}} = \text{percentile}(H, 99.6)$ 过滤孤立噪点，然后用 `clip(0, 1)` 截断。但在 2048 分辨率下，最高的 0.4% 包含约 3,000 个像素。全脸在三维空间中最高突出的**鼻尖**和**下巴**直接被削去尖顶，形成平整台地（Plateau），打光时法线垂直正对相机，光斑碎裂成死灰补丁。

### 2.2 解决方案：1px 滤波与真实极值归一化
由于 $w_{\text{AI}} \cdot H_{\text{AI}} + w_{\text{alg}} \cdot H_{\text{alg}}$ 的叠加峰值约为 $1.12$，烘焙器先对合成高度场实施半径 $1\text{px}$ 的均值滤波以排除单像素噪点，再取人物掩膜内的绝对极大值作为分母归一化：

$$H_{\text{abs\_max}} = \max\left(\text{BoxBlur}_{r=1}(H_{\text{total}})[M_{\text{clean}} > 0.1]\right)$$

$$H_{01} = \text{clamp}\left(\frac{H_{\text{total}}}{H_{\text{abs\_max}}}, 0.0, 1.0\right)$$

鼻尖与下巴得以完整保留自然的抛物线圆弧几何曲面，随后由 $H_{01}$ 导出 2048px 切线空间法线图 `normal.png` 与局部曲率凹槽遮蔽图 `cavity.png`。

---

## 3. 16-bit 浮点高度通道打包与解码（16-bit Packed RG Height Map）

### 3.1 8-bit PNG 的精度瓶颈
标准浏览器图片解码仅支持每通道 8-bit（256 级深度）。在浅浮雕顶点位移着色器中，256 级台阶会在平缓斜坡处产生明显的阶梯断层波纹（Quantization Stepping）。

### 3.2 打包方案（Packing）
将归一化浮点数 $H_{01} \in [0.0, 1.0]$ 量化为 16 位无符号整数 $Q \in [0, 65535]$，拆分为高 8 位与低 8 位存入 `height_rg16.png` 的 R 和 G 通道：

$$Q = \text{round}(H_{01} \times 65535)$$

$$\text{Pixel.R} = Q \gg 8, \quad \text{Pixel.G} = Q \ \& \ 255$$

### 3.3 GLSL 着色器实时解码
在 WebGL Vertex Shader 和 Fragment Shader 中，`texture2D` 采样的 `raw.r` 和 `raw.g` 均为 $[0.0, 1.0]$ 的浮点数，通过下列公式高精度无损还原：

```glsl
float decodeHeight(vec4 raw) {
  // raw.r * 255.0 * 256.0 + raw.g * 255.0 == raw.r * 65280.0 + raw.g * 255.0
  return (raw.r * 65280.0 + raw.g * 255.0) / 65535.0;
}
```

深度精度达到 **65,536 阶（16-bit）**，完全消除阶梯波纹，性能与标准 2D 纹理采样一致。

---

## 4. 非对称攻角衰减揭示场（Asymmetric Attack-Decay Reveal Field）

### 4.1 物理模拟网格
在 `BasReliefCanvas.tsx` 中维护一个 $128 \times 128$ 的浮点揭示标量场 $\mathcal{R}(u, v) \in [0.0, 1.0]$。

### 4.2 非对称时间动力学（Asymmetric Attack-Decay）
每个仿真步长 $\Delta t$（锁定 $\le 0.1\text{s}$）内：
1. **目标激励计算**：根据鼠标平滑坐标 $(u_m, v_m)$ 与所有活跃的自主脉冲点，计算空间平滑衰减分布：

   $$T(u, v) = \max\left( \text{SmoothStep}(d_{\text{mouse}}), \max_k \text{Pulse}_k(u, v) \right)$$

2. **攻角（Attack）与衰减（Decay）非对称更新**：
   - 当目标值高于当前场值（鼠标划过）：以极快攻角速度上升响应：
     $$\mathcal{R}^{t+\Delta t} = \mathcal{R}^t + (T - \mathcal{R}^t) \cdot \min(1.0, 14.0 \cdot \Delta t)$$
   - 当鼠标移开：以超慢半衰期衰减留白，产生悠长的石雕消退拖尾：
     $$\Delta_{\text{drop}} = 0.26 \cdot \Delta t \cdot 0.45 + (\mathcal{R}^t - T) \cdot 0.26 \cdot \Delta t \cdot 0.85$$
     $$\mathcal{R}^{t+\Delta t} = \max(T, \mathcal{R}^t - \Delta_{\text{drop}})$$

### 4.3 平方距离早退门槛过滤算法（Early Squared-Distance Threshold Optimization）
在 $128 \times 128 = 16,384$ 网格的逐帧更新中，若直接对每个网格点执行光标与脉冲的欧几里得距离开方，每帧需消耗 $32,000 \sim 49,000$ 次 `Math.sqrt` 浮点计算。

鉴于手电筒光标与自主微光脉冲的影响半径仅覆盖视口网格的 $5\% \sim 10\%$，算法引入**平方距离门槛快速早退（Early Rejection）**：
$$d^2 = (u - u_c)^2 \cdot \text{aspect}^2 + (v - v_c)^2 < r^2$$
仅当网格点落在 $r^2$ 阈值包围圆内时，才对该点执行开方及三次样条平滑插值；对圈外 $90\%+$ 的网格直接跳过开方，大幅降低 CPU 主线程开销。

### 4.4 固化单位几何体与硬件矩阵缩放机制（Unit Geometry Scale & Zero-Allocation on Resize）
3D 浅浮雕平面包含 $320 \times 210 = 67,200$ 个顶点。项目将其定义为常驻 GPU 的单位几何体并结合模型矩阵缩放：
```tsx
<mesh ref={meshRef} scale={[planeWidth, planeHeight, 1]}>
  <planeGeometry args={[1, 1, 320, 210]} />
  ...
</mesh>
```
在顶点着色器中由 `modelMatrix` 原生完成各向异性缩放，使窗口 Resize 与横竖屏切换达到零内存重新分配。

---

## 5. 高度场光线步进软阴影算法与可扩展多着色器架构（Raymarched Self-Shadowing & Shader Registry）

### 5.1 模块化着色器热切换注册表（`src/shaders/`）
项目将顶点与片元着色器解耦至 `src/shaders/` 注册表（`shaderPresets: ShaderPreset[]`），在 `BasReliefCanvas.tsx` 中共享 Uniform 缓冲并通过 `ShaderMaterial.needsUpdate` 实现零闪烁 WebGL Program 热切换：
* **默认预设 `soft-cone-fast`（极速柔光软影，`src/shaders/softConeFastShader.ts`）**：结合 `512px` `R16F` 预滤波阴影高度图、`textureLod` 显式零导数硬件早退、8 步单指令 FMA 步进与非过渡态 Uniform 旁路优化，兼顾无残影软阴影与高帧率；
* **艺术预设 `sonic-contours`（声波等高线铜版画，`src/shaders/sonicContoursShader.ts`）**：基于屏幕空间导数 `fwidth` 实现自适应抗锯齿双级等高线（主骨骼线 + 黑胶细密唱纹），受光处线条收细、背光褶皱处线条加粗，并绑定平滑积分相位 `uSonicPhase` 随音乐播放流淌律动（白石膏下呈古典铜版蚀刻素描，暗曜石下呈黑胶流金声波）；
* **对照预设 `classic-5tap`（经典五步步进，`src/shaders/classic5TapShader.ts`）**：完整保留初始版 5 步固定跨度实现，供实时 A/B 对照；
* **一键横向拓展**：未来新增任意着色器只需在 `src/shaders/index.ts` 的 `shaderPresets` 数组中追加一项，顶部控制栏选择器即自动生效。

### 5.2 极速柔光锥地平线软阴影算法（Horizon Soft-Cone with IGN Dithering）
针对传统固定小步数（如 5 步、`stepSize = 0.012`）离散累加在窄凸脊（鼻梁、唇线）背光侧产生的多道平行残影与台阶色带，`softConeFastShader.ts` 从四个维度进行了物理与性能协同重构：

1. **真实 3D 光源斜率与各向同性 Cover UV 换算**：
   根据三维点光源向量 $\mathbf{L} = \mathbf{P}_{\text{light}} - \mathbf{P}_{\text{world}}$ 动态计算归一化高度爬升斜率 $m_H = \frac{\max(L_z, 0.32)}{D_{\text{sculpt}} \cdot \|\mathbf{L}_{xy}\|}$（其中 $D_{\text{sculpt}} = 1.35$ 为浅浮雕虚拟深度增益），最大水平搜索距离为：
   $$S_{\max} = \min\!\left(\frac{1.0 - H_P}{m_H}, \; 0.34\right)$$
   当鼠标移至浮雕正上方（$\|\mathbf{L}_{xy}\| \to 0$）时，$S_{\max} \to 0$，阴影自然收拢归零；并通过 `uWorldToPortraitUv` 精确消除人像贴图宽高比造成的斜向步进偏角。
2. **8 步近密远疏纯 FMA 非线性步进 + 交错梯度噪声微抖动（IGN）**：
   采用单指令乘加曲线 $t_i = f_i(0.35 + 0.65 f_i)$（其中 $f_i = \frac{i + 0.10 + 0.90 \cdot \xi}{8}$）搭配 Jorge Jimenez 屏幕空间蓝噪声近似偏移 $\xi \in [0, 1)$，前段密集采样锁死微米级窄凸脊不漏采，避免慢速 SFU `pow()` 开销，并彻底打破相邻像素的离散网格对齐共性。
3. **接触硬化软光锥最大包络（Soft Cone `max` Envelope）**：
   以随距离线性张开的半影宽度 $w(s) = 0.015 + 0.25 s$ 计算单步遮挡率，并取全路径最大值 $\text{occ} = \max_i(\text{stepOcc}_i)$ 替代离散求和累加，根除宽平台边缘的阶梯色带，呈现近实远虚的石膏馆射灯半影。
4. **几何高频与阴影低频分离 + 零导数硬件动态早退**：
   - **缓存常驻 `R16F` 阴影图**：在 `proceduralRelief.ts` 加载阶段将 `2048×1154`（`9.5 MB`）打包高度图无损解码并做 $2 \times 2$ 盒式预滤波，生成 `512×288` 单通道 `HalfFloatType`（`R16F`，仅约 `288 KB`，体积缩小 32 倍）的 `uShadowHeightMap`，完全常驻 GPU L1/L2 纹理缓存，消除 `ign` 随机偏移造成的缓存抖动；
   - **显式零导数采样与紧门控**：采用 `textureLod(..., 0.0)` 消除 D3D11/ANGLE 隐式屏幕导数限制，配合 `reveal > 0.01 && directTorch > 0.008` 门控与边界 $C^1$ 平滑衰减，跳过屏幕上约 $88\%$ 的非手电筒直照区（含慢衰减拖尾区）；
   - **静态 Uniform 旁路**：在非切屏/非切材质的 $99\%$ 静态帧跳过全部 `uPrev*` 纹理采样，使全屏加权纹理带宽低于初始 5 步着色器的一半。

---

## 6. 横向歌手切换波峰扫掠与 3D 偏航倾角（Wave Crest & Angular Banking）

### 6.1 雕塑波动波峰扫掠（Sculptural Crest Wave）
歌手切换在 1.1 秒内沿横向滑动。在过渡期间生成一道横穿屏幕的高斯波峰，波峰所过之处暂时隆起石板并激发高光：

$$x_{\text{wave}} = \begin{cases} 1.15 - 1.30 \cdot t_{\text{mix}}, & \text{dir} > 0 \\ -0.15 + 1.30 \cdot t_{\text{mix}}, & \text{dir} < 0 \end{cases}$$

$$\text{WaveBand} = \exp\left( - (u - x_{\text{wave}})^2 \times 22.0 \right) \cdot \sin(\pi \cdot t_{\text{mix}})$$

### 6.2 3D 偏航旋转倾角（Y-axis Banking）
切换时整个浮雕平面围绕 Y 轴产生轻微的动力学俯仰倾角（Bank angle $\approx \pm 2.5^\circ$），并在阻尼弹簧作用下回弹，产生厚重石板横向换位的物理重量感。
