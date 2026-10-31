# NOCTURNE ARCHIVE — 离线 3D 浮雕资产构建工具链

本项目采用 **AI 空间法线 + 算法明暗刻痕 + 梯度域泊松积分** 的离线混合管线，预先烘焙超高精度的 3D 浅浮雕（Bas-Relief）贴图，彻底替代原先在前端主线程用 Canvas 2D 卷积计算的实时方案。

---

## 核心算法架构

$$\nabla H_{\text{total}} = 0.5 \cdot \nabla H_{\text{AI 模型法线}} + 0.6 \cdot \nabla H_{\text{算法多尺度明暗}}$$

1. **AI 空间法线（Marigold，权重 0.5）**：
   - 提供真实的人体头骨、肩膀、手臂厚度与解剖学立体转折；
   - 彻底避免传统算法中“深色衣服塌陷深坑”、“暗角背景鼓包”等缺陷。
2. **算法明暗微雕注入（权重 0.6）**：
   - 在眼球中央雕刻凹槽（Intaglio / Drill-hole），借助光影在石膏上形成墨色瞳仁，赋予眼神焦点与灵魂；
   - 提拉眉弓毛流、双眼皮折痕与牛仔服/发丝的细腻针脚。
3. **全局景深去倾斜与基底对齐（De-tilt & Elevation Alignment）**：
   - 消除全身大倾斜趋势，防止后退区域（如肩膀下段）陷落到石板基底下方；
   - 边缘施加优雅的古典石雕倒角，平滑入墙。
4. **真实峰值曲率（Zero Plateau 零削顶）**：
   - 摒弃硬性百分位数截断，保留鼻尖、下巴顶点的自然球状圆弧曲线。
5. **16-bit RG 浮点打包**：
   - 高度拆分存入标准 PNG 的 R（高位）和 G（低位）通道，Shader 还原精度高达 65,536 阶，位移极其丝滑。

---

## 脚本目录结构

```text
scripts/
├── build_artist_relief.ps1   # 【主入口】一键全自动拉取推理 + 烘焙生产贴图
├── bake_artist.py            # 核心烘焙器（纯 Python + numpy + PIL，零新依赖）
├── relief_lib.py             # 数学工具库（泊松 FFT 解法器、高斯模糊、法线与打光计算）
├── fetch_models.ps1          # Hugging Face ZeroGPU API 客户端（curl 驱动）
└── README.md                 # 说明文档
```

---

## 快速使用

### 1. 配置 Hugging Face Token（可选）
如果需要调用在线模型 API 推理新图像，请在终端配置 token：
```powershell
$env:HF_TOKEN = "your_hf_token_here"
```

### 2. 为新歌手一键生成浮雕贴图
运行 PowerShell 脚本：
```powershell
.\scripts\build_artist_relief.ps1 -Artist "eason" -Image "public/images/eason-portrait.jpg"
```

脚本将自动执行：
1. 调用 Sapiens2 Matting 获取高精人像透明度遮罩；
2. 调用 Marigold 获取高精表面法线数组；
3. 执行泊松梯度域融合与浮雕压缩；
4. 自动生成并输出三张生产级贴图到 `public/relief/<artist>/`：
   - `height_rg16.png`：16-bit 打包高度图
   - `normal.png`：2048px 高清切线空间法线图
   - `cavity.png`：微观凹槽环境光遮蔽（AO）贴图

---

## 纯本地重新烘焙（已有中间数据）

如果已拥有 `matting/*.npy` 和 `normals/*.npy`（保存在 `.cache/<artist>/` 或临时目录），可直接运行 Python 烘焙器微调参数：

```bash
python scripts/bake_artist.py eason public/images/eason-portrait.jpg scripts/.cache/eason public/relief/eason --w_ai 0.5 --w_alg 0.6
```
