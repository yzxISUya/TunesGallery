# NOCTURNE ARCHIVE — 算法设计与技术白皮书

本文档详细拆解本项目（沉浸式 3D 浅浮雕音乐典藏馆）所设计与实现的所有核心算法，涵盖**离线浮雕几何烘焙管线**与**前端运行时 WebGL 交互着色器**。

---

## 目录

1. [多模态梯度域浮雕融合算法（Gradient-Domain Hybrid Fusion）](#1-多模态梯度域浮雕融合算法gradient-domain-hybrid-fusion)
2. [基于 2D 镜像 FFT 的泊松积分器（Poisson Integration via Mirrored FFT）](#2-基于-2d-镜像-fft-的泊松积分器poisson-integration-via-mirrored-fft)
3. [全局景深去倾斜与基底垫高算法（Global De-tilt & Elevation Alignment）](#3-全局景深去倾斜与基底垫高算法global-de-tilt--elevation-alignment)
4. [真实峰值曲率与零高原机制（True Peak Curvature & Zero-Plateau）](#4-真实峰值曲率与零高原机制true-peak-curvature--zero-plateau)
5. [16-bit 浮点高度通道打包与解码（16-bit Packed RG Height Map）](#5-16-bit-浮点高度通道打包与解码16-bit-packed-rg-height-map)
6. [非对称攻角衰减揭示场（Asymmetric Attack-Decay Reveal Field）](#6-非对称攻角衰减揭示场asymmetric-attack-decay-reveal-field)
7. [高度场光线步进软阴影算法（Raymarched Heightfield Self-Shadowing）](#7-高度场光线步进软阴影算法raymarched-heightfield-self-shadowing)
8. [横向歌手切换波峰扫掠与 3D 偏航倾角（Wave Crest & Angular Banking）](#8-横向歌手切换波峰扫掠与-3d-偏航倾角wave-crest--angular-banking)

---

## 1. 多模态梯度域浮雕融合算法（Gradient-Domain Hybrid Fusion）

### 1.1 核心痛点与问题本质
在传统计算机视觉中，将 2D 照片转化为 3D 浅浮雕（Bas-Relief）主要有两种技术路线，但各自存在致命缺陷：
* **纯明暗算法（Luma-based Relief）**：基于像素亮度加权与多尺度高斯差分。由于“亮度 $\neq$ 深度”，黑色眼球、黑发、深色衣服被误判为极深的陷坑；摄影棚光影被当成几何起伏，导致打光时出现二次光影冲突；背景噪点与暗角随之鼓起。
* **纯 AI 空间模型（Pure AI Depth/Normals）**：AI 模型具有正确的解剖学骨骼与深度，但生成的石膏白模缺乏“灵魂”。因为眼球解剖学上是光滑球面，无色石膏渲染后会呈现翻白眼、无眼神焦点的盲人塑像感；同时微观毛流、织物针脚等平面艺术特征会被过度平滑。

### 1.2 艺术灵感与数学建模
在古典雕塑史（古罗马晚期肖像、文艺复兴大理石浅浮雕）中，雕刻家使用**“内雕凹槽（Intaglio / Drill-hole）”**技巧：在光滑的眼球中央凿出浅凹孔，利用外部掠射光在凹孔内形成的自阴影，在无色大理石上呈现黑色瞳仁。

本项目提出**空间法线切线坡度与多尺度亮度梯度在梯度域的解耦融合模型**：

$$\nabla H_{\text{total}}(x, y) = w_{\text{AI}} \cdot \nabla H_{\text{AI}}(x, y) + w_{\text{alg}} \cdot \nabla H_{\text{alg}}(x, y)$$

* **两项权重不归一化原则**：$w_{\text{AI}} = 0.5$，$w_{\text{alg}} = 0.6$（总和 $1.1 > 1.0$）。
  - 原因：两项梯度的物理量纲不同。$\nabla H_{\text{AI}}$ 来自无量纲的法线比值（正切坡度），控制宏观大体骨架；$\nabla H_{\text{alg}}$ 来自亮度像素差分，控制局部高频刻痕。无需强行求和为 1，微增的增益直接强化了瞳孔凹槽深度与衣服细节锐度。

### 1.3 切线坡度转换与非线性衰减（Fattal / Weyrich 梯度压缩）
Marigold 估算的法线向量 $\vec{N}(x, y) = [n_x, n_y, n_z]$ 满足 OpenGL 相机约定（$x$ 向右为正，$y$ 向上为正，$z$ 向观察者为正）。表面局部梯度满足：

$$\frac{\partial H_{\text{AI}}}{\partial x} = \frac{n_x}{n_z}, \quad \frac{\partial H_{\text{AI}}}{\partial y} = \frac{n_y}{n_z}$$

为了将几十厘米的真实人脸景深压缩到仅数毫米的浅浮雕空间，同时保留局部细节微小起伏，对 AI 梯度实施非线性幂律压缩（Fattal Attenuation）：

$$\nabla H_{\text{comp}} = \nabla H_{\text{raw}} \cdot \Phi(\|\nabla H_{\text{raw}}\|)$$

$$\Phi(M) = \begin{cases} 1.0, & M \le \alpha \\ \left(\frac{\alpha}{M}\right)^{1 - \beta}, & M > \alpha \end{cases}$$

项目选用阈值 $\alpha = 0.40$，衰减指数 $\beta = 0.60$。对陡峭的面部边缘断层进行压制，而平缓区域斜率完全保留。

---

## 2. 基于 2D 镜像 FFT 的泊松积分器（Poisson Integration via Mirrored FFT）

### 2.1 偏微分方程表述
合成的梯度场 $\mathbf{G} = [g_x, g_y] = \nabla H_{\text{total}}$ 通常不是保守场（无旋场），即 $\frac{\partial g_x}{\partial y} \ne \frac{\partial g_y}{\partial x}$。必须通过最小二乘法求解泊松偏微分方程：

$$\Delta H = \nabla^2 H = \text{div}(\mathbf{G}) = \frac{\partial g_x}{\partial x} + \frac{\partial g_y}{\partial y}$$

边界条件采用诺依曼边界（Neumann Boundary Conditions）：边界处法向导数 $\frac{\partial H}{\partial \mathbf{n}} = 0$（保证浮雕边缘无通量泄漏，平滑落入基底）。

### 2.2 离散散度算子
在均匀离散网格上，使用后向差分计算散度（与前向差分梯度构成共轭伴随）：

$$\text{div}(g_x, g_y)_{i,j} = (g_x(i, j) - g_x(i - 1, j)) + (g_y(i, j) - g_y(i, j - 1))$$

### 2.3 镜像对称延拓与 2D 实数 FFT
常规傅里叶变换具有周期性边界，会导致图像左右/上下边缘出现吉布斯条纹。本项目对大小为 $H \times W$ 的散度场矩阵实施四象限镜像反射对称延拓，构建 $2H \times 2W$ 的大矩阵：

$$\mathbf{D}_{\text{big}} = \begin{bmatrix} \mathbf{D} & \mathbf{D}_{\text{flip\_x}} \\ \mathbf{D}_{\text{flip\_y}} & \mathbf{D}_{\text{flip\_xy}} \end{bmatrix}$$

在数学上，**偶对称延拓后的 2D 离散傅里叶变换（FFT）严格等价于离散余弦变换（DCT-II）**，完全消除周期性跳跃。

在频域中，离散拉普拉斯算子的本征传递函数为：

$$\mathcal{L}(k_x, k_y) = 2\cos\left(\frac{2\pi k_x}{2W}\right) + 2\cos\left(\frac{2\pi k_y}{2H}\right) - 4$$

频域解为：

$$\hat{H}(k_x, k_y) = \frac{\hat{\mathbf{D}}_{\text{big}}(k_x, k_y)}{\mathcal{L}(k_x, k_y)}$$

对零频奇异点（$k_x = 0, k_y = 0$ 对应整体常数高度偏移），显式置零 $\hat{H}(0, 0) = 0$。随后执行 2D 逆变换 $\text{IRFFT2}$，并截取左上角 $[0..H, 0..W]$ 即可在毫秒级时间内解出高精度连续高度场。

---

## 3. 全局景深去倾斜与基底垫高算法（Global De-tilt & Elevation Alignment）

### 3.1 问题成因
真实摄影人像中，人物胸口、肩膀下段距离镜头较远（景深 $Z$ 极大），经过泊松积分后，肩膀和后背在宏观趋势上极度向下塌陷，往往低于背景基准面。如果直接用 0 截断，会导致肩膀下方被“切去一大片”，出现身体浮空截断。

### 3.2 趋势分离与去倾斜（De-tilt）
1. 提取人物有效区域内的大尺度低频高度走势（Gaussian $\sigma = 80\text{px}$）：

   $$H_{\text{trend}} = \mathcal{G}_{\sigma=80}(H \cdot M_{\text{core}})$$

2. 从高度场中扣除 70% 的宏观倾斜分量，保留微观起伏：

   $$H_{\text{detilt}} = H - 0.70 \cdot H_{\text{trend}}$$

### 3.3 人物基底垫高与气垫曲面（Base Cushion）
提取人物掩膜内的第 1.0 百分位数作为绝对基底锚点 $H_{\text{fig\_min}}$，将人物全身垫起到平齐石板：

$$H_{\text{elevated}} = (H_{\text{detilt}} - H_{\text{fig\_min}}) \cdot M_{\text{clean}}$$

并引入向内收拢的类椭球穹顶垫高场（Cushion Field）：

$$\text{Cushion} = \sqrt{\text{clamp}\left(\mathcal{G}_{\sigma=32}(M_{\text{clean}}), 0, 1\right)} \cdot 14.0$$

最后乘以 1.8px 的高斯边缘柔和倒角（Edge Bevel），使浮雕外沿以 3 像素的微小倒角优美沉入底板，与平整石墙严丝合缝。

---

## 4. 真实峰值曲率与零高原机制（True Peak Curvature & Zero-Plateau）

### 4.1 传统百分位数截断的“高原缺陷”
在传统归一化中，算法常采用 $H_{\text{max}} = \text{percentile}(H, 99.6)$ 过滤孤立噪点，然后用 `clip(0, 1)` 截断。但在 2048 分辨率下，最高的 0.4% 正好包含约 3,000 个像素。全脸在三维空间中最高突出的**鼻尖**和**下巴**直接被削去尖顶，形成一大块平整台地（Plateau）。在打光时由于法线全变成了垂直正对相机，光斑碎裂成死灰补丁。

### 4.2 解决方案：高光软饱和 + 真实绝对峰值保留
1. **高光梯度双曲正切软压制**：在算法明暗差分注入前，对由于化妆品反光引起的过大梯度进行平滑饱和：

   $$\nabla H_{\text{alg}} \leftarrow \nabla H_{\text{alg}} \cdot \frac{\tanh(\|\nabla H_{\text{alg}}\| / 1.8)}{\|\nabla H_{\text{alg}}\| / 1.8}$$

2. **1px 滤波与真实极值归一化**：
   先对高度场实施半径 1px 的极微小均值滤波排除单像素粉尘噪点，取人物掩膜内的绝对极大值作为分母：

   $$H_{\text{abs\_max}} = \max\left(\text{BoxBlur}_{r=1}(H)[M_{\text{clean}} > 0.1]\right)$$

   $$H_{01} = \frac{H}{H_{\text{abs\_max}}}$$

**效果验证**：饱和死平像素（$H \ge 0.999$）从修复前的 3,000+ 骤降至 13~25 个（仅包含最高点数学极值），鼻尖与下巴恢复出完美的抛物线圆弧几何曲面。

---

## 5. 16-bit 浮点高度通道打包与解码（16-bit Packed RG Height Map）

### 5.1 8-bit PNG 的精度瓶颈
标准浏览器图片解码仅支持每通道 8-bit（256 级深度）。在浅浮雕位移着色器中，256 级台阶会在斜坡处产生明显的阶梯断层波纹（Stepping / Quantization Artifacts）。

### 5.2 打包方案（Packing）
将浮点数 $H_{01} \in [0.0, 1.0]$ 量化为 16 位无符号整数 $Q \in [0, 65535]$，拆分为高 8 位与低 8 位存入 PNG 的 R 和 G 通道：

$$Q = \text{round}(H_{01} \times 65535)$$

$$\text{Pixel.R} = Q \gg 8, \quad \text{Pixel.G} = Q \ \& \ 255$$

### 5.3 GLSL 着色器实时解码
在 WebGL Vertex Shader 和 Fragment Shader 中，`texture2D` 采样的 `raw.r` 和 `raw.g` 均为 $[0.0, 1.0]$ 的浮点数，通过下列公式高精度无损还原：

```glsl
float decodeHeight(vec4 raw) {
  // raw.r * 255.0 * 256.0 + raw.g * 255.0 == raw.r * 65280.0 + raw.g * 255.0
  return (raw.r * 65280.0 + raw.g * 255.0) / 65535.0;
}
```

深度精度达到 **65,536 阶（16-bit）**，完全消除阶梯波纹，性能与标准 2D 纹理采样一致。

---

## 6. 非对称攻角衰减揭示场（Asymmetric Attack-Decay Reveal Field）

### 6.1 物理模拟网格
在 `BasReliefCanvas.tsx` 中维护一个 $128 \times 128$ 的浮点揭示标量场 $\mathcal{R}(u, v) \in [0.0, 1.0]$。

### 6.2 非对称时间动力学（Asymmetric Attack-Decay）
每个仿真步长 $\Delta t$（锁定 $\le 0.1\text{s}$）内：
1. **目标激励计算**：根据鼠标平滑坐标 $(u_m, v_m)$ 与所有活跃的自主脉冲点，计算空间平滑衰减分布：

   $$T(u, v) = \max\left( \text{SmoothStep}(d_{\text{mouse}}), \max_k \text{Pulse}_k(u, v) \right)$$

2. **攻角（Attack）与衰减（Decay）非对称更新**：
   - 当目标值高于当前场值（鼠标划过）：以极快攻角速度上升响应：
     $$\mathcal{R}^{t+\Delta t} = \mathcal{R}^t + (T - \mathcal{R}^t) \cdot \min(1.0, 14.0 \cdot \Delta t)$$
   - 当鼠标移开：以超慢半衰期衰减留白，产生悠长的石雕消退拖尾：
     $$\Delta_{\text{drop}} = 0.26 \cdot \Delta t \cdot 0.45 + (\mathcal{R}^t - T) \cdot 0.26 \cdot \Delta t \cdot 0.85$$
     $$\mathcal{R}^{t+\Delta t} = \max(T, \mathcal{R}^t - \Delta_{\text{drop}})$$

### 6.3 平方距离早退门槛过滤算法（Early Squared-Distance Threshold Optimization）
在 $128 \times 128 = 16,384$ 网格的逐帧更新中，若直接对每个网格点执行光标与脉冲的欧几里得距离开方，每帧需消耗 $32,000 \sim 49,000$ 次 `Math.sqrt` 浮点计算（每秒数百万次开方）。

鉴于手电筒光标与自主微光脉冲的影响半径通常仅覆盖视口网格的 $5\% \sim 10\%$，算法引入**平方距离门槛快速早退（Early Rejection）**：
$$d^2 = (u - u_c)^2 \cdot \text{aspect}^2 + (v - v_c)^2$$
$$\text{Condition: } d^2 < r^2$$
仅当网格点落在 $r^2$ 阈值包围圆内时，才对该点执行高精度开方及立方三次样条平滑插值；对圈外 $90\%+$ 的网格直接跳过开方。此项优化为 CPU 主线程削减了 $90\%$ 以上的无用开方运算，彻底杜绝移动端/低功耗设备上的高负荷发热。

### 6.4 固化单位几何体与硬件矩阵缩放机制（Unit Geometry Scale & Zero-Allocation on Resize）
3D 浅浮雕平面包含 $320 \times 210 = 67,200$ 个顶点和 $133,000$ 个三角形面片。若将视口动态尺寸直接作为几何体参数传递（`<planeGeometry args={[w, h, 320, 210]} />`），则每次浏览器拉伸或手机屏幕旋转都会导致 React Three Fiber 销毁并重新分配整个巨大的几何体缓冲区。

项目将其重构为**常驻 GPU 的单位几何体结合模型矩阵缩放**：
```tsx
<mesh ref={meshRef} scale={[planeWidth, planeHeight, 1]}>
  <planeGeometry args={[1, 1, 320, 210]} />
  ...
</mesh>
```
在顶点着色器中，模型变换矩阵 `modelMatrix` 原生完成各向异性缩放，顶点位置缓冲区永久固化在显存中，使得窗口 Resize 与横竖屏切换达到完全的**零内存重新分配、零卡顿抖动**。

---

## 7. 高度场光线步进软阴影算法（Raymarched Heightfield Self-Shadowing）

为了在扁平浅浮雕表面模拟深邃的雕刻凹凸遮挡，Fragment Shader 在片元沿当前虚拟光源方向进行 5 步离散光线步进（Raymarching）：

```glsl
vec2 lightDirUv = normalize(uMouseUv - vUv + vec2(0.0001));
float shadow = 0.0;
float stepSize = 0.0045;

for (int i = 1; i <= 5; i++) {
  float fi = float(i);
  vec2 sampleUv = vPortraitUv + lightDirUv * (stepSize * fi);
  float sampleH = decodeHeight(texture2D(uHeightMap, sampleUv)) * currWeight * reveal;
  float heightDiff = sampleH - height - (fi * 0.012);
  if (heightDiff > 0.0) {
    shadow += heightDiff * (1.1 / fi);
  }
}
float selfShadow = clamp(1.0 - shadow * 3.2, 0.32, 1.0);
```

光线掠射过鼻翼、眼窝和锁骨时，在被遮挡表面产生极具物理真实感的微阴影。

---

## 8. 横向歌手切换波峰扫掠与 3D 偏航倾角（Wave Crest & Angular Banking）

### 8.1 雕塑波动波峰扫掠（Sculptural Crest Wave）
歌手切换在 1.1 秒内沿横向滑动。在过渡期间生成一道横穿屏幕的高斯波峰，波峰所过之处暂时隆起石板并激发高光：

$$x_{\text{wave}} = \begin{cases} 1.15 - 1.30 \cdot t_{\text{mix}}, & \text{dir} > 0 \\ -0.15 + 1.30 \cdot t_{\text{mix}}, & \text{dir} < 0 \end{cases}$$

$$\text{WaveBand} = \exp\left( - (u - x_{\text{wave}})^2 \times 22.0 \right) \cdot \sin(\pi \cdot t_{\text{mix}})$$

### 8.2 3D 偏航旋转倾角（Y-axis Banking）
切换时整个浮雕平面围绕 Y 轴产生轻微的动力学俯仰倾角（Bank angle $\approx \pm 2.5^\circ$），并在阻尼弹簧作用下回弹，产生厚重石板横向换位的物理重量感。
