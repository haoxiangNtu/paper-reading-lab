# Paper Reading Lab：接手说明（给 Codex / 其他代理）

最后更新：2026-12-12（含 physskin-plus、nedo、physskin、dat、poke-aurora、spirit-v18、nemotron-cascade-2、huscale、crashtral、sagevla-a2、bennufork、robouniverse-10k、b-ipc、新概念专题 gan、diffusion-flow 补 DDPM/DDIM、马尔可夫、训练过程、U-Net 三维图、gpt6-astra-embodied、pf-flip、real2worlds2real、fabricbench、real2sim-eval、phystwin、rgbench、mundo、openwam、molmoact2、libero）。写给接手维护这个仓库的代理。先读完这一页再动手。

## 1. 这是什么

用户（GitHub `haoxiangNtu`）的论文精读站：每读一篇论文，就做一个**中文逐节精读页**，再配一个**分步 3D 框架动画**。纯静态网页，没有构建步骤，GitHub Pages 从 `main` 分支根目录发布。

- 线上：https://haoxiangntu.github.io/paper-reading-lab/
- 仓库：https://github.com/haoxiangNtu/paper-reading-lab （公开）
- 姊妹站：World Model Lab、LLM Inference Lab（同一套样式和写法）

用户把这些页面当作查阅用的学习记录，不只是读物。他会对照原文看，所以页面里的数字必须对得上。

## 2. 目录结构

```
index.html                 首页：每篇一张卡片（新的在前）+ 架构专题 + 外站链接
README.md                  论文总表（每篇一行）+ 每篇“读后要点” + 文件说明
AGENTS.md                  本文件
assets/site.css            全站样式和颜色变量（学术出版物风格：暖白纸感与暖灰深色双主题、820px 正文列、宽屏左侧吸顶目录、booktabs 表格等）
assets/site.js             全站共享脚本（浅色/深色主题切换与持久化、同源 3D 嵌框主题同步、宽屏目录滚动高亮）
assets/lab3d.js            所有 3D 动画共用的 three.js 工具（相机、标签、线、方块）
assets/grasp-lab.css/js    抓取类架构专题页用的样式和交互
papers/<slug>.html         精读页，引用 ../assets/site.css，页面专用的表格宽度写在页内 <style>
papers/<slug>/             该页的裁切原图（.webp）或重画图表的 charts.js
interactives/<slug>/       该篇的 3D 动画：index.html + <slug>.js（多数复用 ../3dws/style.css）
interactives/3dws/         最早的 3D 架构图和自编码器动画；style.css 被其他动画共用，别改坏
interactives/graspgen/     GraspGen 动画（index.html）+ 网络结构拆解（arch.html）+ Hilbert 曲线说明（hilbert.html）
```

### 已有的论文页

| 类别 | slug |
|---|---|
| 神经蒙皮扩展 · 可控/多体/骨骼互补/3DGS（2026-12-12） | `physskin-plus`（arXiv 2610.26067v2，2026-11-24，16 页期刊扩展版，**CC BY 4.0** 且 PDF 无矛盾声明；裁切 8 张核心与新增原图 `fig1/2/4/5/6/7/13/15.webp` 到 `papers/physskin-plus/`，与 CVPR 原版重复图不冗余拷贝）。系统整理四大扩展（§III-D Dirichlet/拖拽/平面罚势与采样点对 IPC 风格多体耦合、§III-E 训练期 `L_comp` 免运行时 KKT 骨骼互补动画、§III-F 3DGS 局部仿射核绑定），审计揭露表 I–IV 100% 沿用 CVPR 2026 原数据（四大新模块零定量表）、二值 `d(X)` 不连续、点对障碍无 CCD/DAT、骨骼互补编码器未输 Rig 且静止常量 `J_rig` 大转角漂移、未旋转高阶 SH 系数；页内 `#synth` 专节深度分析 **PhysSkin/PhysSkin++ × NeDO** 无网格子空间 + 无黑塞迭代求解器的耦合收益与客观物理天花板。`papers/physskin-plus/widgets.js` 含三组交互图：`#w-diff`、`#w-comp`、`#w-bench`。页内 12 条顺序读者注；下载材料在仓库外 `../batch_20261212_nedo_physskinplus/physskin_plus/` |
| 神经迭代求解器 · 全空间隐式弹性 + DAT（2026-12-12） | `nedo`（`zhoujingyu.com/nedo.pdf`，2026-12-02，22 页，**PDF 无开放重分发许可，严格不裁切、不收录任何 PDF 原图**，文字转述并直链 `#page=N`；配套官方仓库 `zhojyu/nedo` commit `50b39c7` 为 **Apache-2.0**）。逐节整理 §§1–6、附录 A–D、式 (1)–(16)、算法 1 与表 1–5（含 §5 涌现 Jacobi 预条件/CG 动量/隐式线搜索与表 3 六频段能量消除）。源码核查揭露 7 项核心事实：(1) 精确证毕 113,574 参数实为源码 `network.py` 的 `k_his=1`（9 通道）+ 三轴独立 `scale_head → 3`（差值 0，论文正文写 `k_his=3` + 标量尺度）；(2) `graph.py` 以 Warp CUDA Graph 条件节点（`wp.capture_if`/`wp.capture_while`）在图内完成动态 DCD 刷新；(3) `fused.py` 302 行 4 阶段 FP16 Triton 融合核 + `2³²` 定点 `int64 atomic_add`；(4) `Π_s` 实为 `log_scale ≤ log(0.5·γ·r_q)`；(5) CUDA-graphed Muon+AdamW 把训练从 98 分钟压至 48 分 47 秒；(6) `breakdancing.yaml` 开启 `exclude_hand_contact: true` 与 `JointBody` 偏离诊断指标；(7) 正作为 `SolverNeDO` 集成进 Newton（PR #8）。另核验表 4 全部 17 收敛场景 `Eff. FPS = 200 / avg_ms` 及第 5 页 `( hesubfigure) Dance` LaTeX 印误。`papers/nedo/widgets.js` 全自绘三组交互图：`#w-arch`、`#w-bench`、`#w-mech`。页内 12 条顺序读者注；下载材料在仓库外 `../batch_20261212_nedo_physskinplus/nedo/` |
| 神经蒙皮 · 子空间物理动画（2026-12-11） | `physskin`（arXiv 2603.23194v2，CVPR 2026 Highlight，**CC BY 4.0** 且 PDF 全文无矛盾版权，裁切全部 12 张原图到 `papers/physskin/fig1–fig12.webp`）。核读官方仓库 `zju3dv/PhysSkin` 提交 `243fb6a`（2026-11-04，**根目录无 LICENSE**，仅 `THIRD_PARTY_NOTICES.md` 及改自 Kaolin 文件的 Apache-2.0 头，严禁抄源码，只引文件名、行号与参数核算）。揭露三大核心发现：(1) 表 1/2/4 全部三项指标（`Ω_orth`、`κ_log`、`H_spec`）同源于单一 Gram 矩阵 `ŴᵀŴ`，无物理正交噪声可拿满分且对传统非负骨骼存在数学口径不对称，全篇零相对 FEM/MPM 定量物理位移精度评测；(2) 解析实测模型精确 **18,996,000 参数（75.98 MB）** 与 LFS `physskin_rignet_epoch150.pt`（76.01 MB）逐字节吻合，但公开代码**无 ONI 层、无 `L_smooth` 损失**、多出一级未画进图 2 的 `point_shape_cross_attn`、32 查询输出 16+1 隐藏刚体通道、且 `forward()` 写死按点维 ℓ₂ 归一化使单点权重按 `1/√N` 缩放；(3) 预处理脚本（8,192 / 200k / 64³）与 §4.1（4,096 / 100k / 128³）多处不符，`train.py` 默认 `batch_obj=24` 存在注意力批维度崩溃隐患，公开仓不含实时物理求解器（归入 PhysStudio）与 ShapeNet 权重；另证毕式 (12) 应为 Frobenius 范数并指出式 (3)/(8) 笔误。`papers/physskin/widgets.js` 含三组交互图：`#w-arch`（代码 18.996M vs 论文图 2 逐块拆解）、`#w-metric`（Gram 矩阵热图+特征值谱+三大指标模拟器）、`#w-bench`（表 3/表 1–2/表 4）。页内 12 条顺序读者注；下载材料在仓库外 `../batch_20261211_physskin/` |
| 多物理防穿透仿真 · GPU VBD + DAT（2026-12-10） | `dat`（arXiv 2604.15513v1，SIGGRAPH 2026，**CC BY 4.0** 且 PDF 全文无矛盾版权声明，裁切全部 16 张原图到 `papers/dat/fig1–fig16.webp`）。深度核读官方落地仓库 `newton-physics/newton` 提交 `5546c53`（2026-12-10，**Apache-2.0**，`docs/` CC-BY-4.0）中的 VBD-DAT 全部内核（`solver_vbd.py`、`particle_vbd_kernels.py`、`rigid_vbd_kernels.py`、`interval_arithmetic.py`、`example_vbd_dat_rigid_soft.py`）。核出式 (7)–(8) 半空间不等号整体颠倒与式 (8) 量词错印、式 (11)–(12) 分子与平面锚点颠倒（由图 3c/d 与 Newton `place_dat_division_plane` L7828–7840 三方实证）、算法 2 第 9–11 行漏乘 `t_v` 且误用世界坐标 `||x_v||`、§5.1 `r_c≈0.2 mm` vs 表 1 全 10 行 `1.0–5.0 mm`、图 16(b) ~22 ms 交叉反超、表 2 vs Global CCD 尾部 `460×/512×` 触顶平台，以及 Newton 默认 `γ_r=0.85`、缓冲 32/64 静默溢出、实验性区间算术默认关闭、软体 fail-open vs 刚软 fail-closed 与关闭 CUDA Graph 时开销从 +2.9% 暴涨至 +38.2%。`papers/dat/widgets.js` 含三组交互图：`#w-plane`（Planar vs Isotropic 2D 模拟器 + 式 11 错印一键切换）、`#w-pipe`（算法 3 + Newton 管线点击拆解 & CUDA Graph 开销）、`#w-bench`（表 2 / 图 5&16 / 表 1 三视图）。页内 12 条顺序读者注；下载材料在仓库外 `../batch_20261210_dat/` |
| WAM · Robocurve 实测与 RoboAPI（2026-12-09） | `poke-aurora`（无 arXiv 论文、无开源权重，一级来源为破壳机器人官方技术博客 `pokebot.com/aurora` 2026-12-03 & `pokebot.com/ai` 2026-10-30（标 **© 2026 Poke. All rights reserved.**，严格**不嵌官图**）、Robocurve `RoboDojo-RC Tier 1` 全 18 系统总榜与 120 试逐试原报 `runs.robocurve.org/pokebot-aurora-dual-1110-2026-11-26/index.html`、以及 `developers.pokebot.com` RoboAPI v0.5.0 文档）。首先纠偏：Poke-Aurora 不在港大 `robodojo-benchmark.com` 主榜，而在 Robocurve 双臂 YAM 真机 Tier 1 榜以 60.6% 排 6/18（机器人第 1）、全通 28.3%（34/120）排 5/18（单模型第 1）。核出 34/120 vs Dream-1 32/120 Fisher p=0.885 统计分不开且慢 2.4×（3.6 vs 1.5 min）、85.3% 全通来自叠碗与保险箱（盖笔帽/倒水果 0/20）、17%（3,589/20,987）调用 IK 无解被跳过、18/120 试 65°C 过热停机、YAM 即双臂默认本体、`$0.00` 前沿源于免收预览费、自测零样本隐含三类权重 32.6%/38.9%/28.5%、数据缩放 3/8 点为 provisional 暂定值及双臂 `[10,42)` 延迟补偿切片。`papers/poke-aurora/widgets.js` 全自绘三组交互图：`#w-rc`、`#w-mrc`、`#w-self`。页内 12 条读者注；下载材料在仓库外 `../batch_20261209_3/` |
| VLA · 缩放曲线与源码拆解（2026-12-09） | `spirit-v18`（无 arXiv 论文，官方研究博客 `spirit-ai.com/en/research/spirit-v1-8` 标 **© 2026 SPIRIT AI**，严格遵守规则**不嵌入任何官网图**，全用文字描述并链回官网）。深度通读 MIT 仓库 `Spirit-AI-Tech/spirit-v1.8` commit `7eeaa12`（2026-12-07）与两份 Apache-2.0 HF 权重（`Spirit-v1.8-Moz1`、`Spirit-v1.8-Franka`），核实精确参数量 **5,321,724,056（5.322B）** = Qwen3-VL-4B-Instruct（0.804B ViT+DeepStack + 4.022B 36L LLM）+ 仅挂后 18 层（L18–35）的 0.495B Headwise-Gated MoT 动作专家，揭露 `Beta(1.5,1)` 10 步欧拉流匹配每步重噪填充维 `[20:32]`、无 stop-gradient 配 10–20× 分层 LR 与反线性衰减，以及 Moz1（chunk=60、双状态编码）vs Franka（chunk=16、use_state=false、掩全 XYZ + 镜像假右臂）九处配置差异。`papers/spirit-v18/widgets.js` 全自绘三组交互图：`#w-arch`（双检查点 MoT 架构）、`#w-scale`（幂律曲线与 2.2M h 外推模拟）、`#w-eval`（Moz1 970 回合 Wilson CI & Franka 24 任务）。页内 11 条读者注；下载材料在仓库外 `../batch_20261209_2/spirit_v18/` |
| LLM 后训练 · Cascade RL & MOPD（2026-12-09） | `nemotron-cascade-2`（arXiv 2603.19220v2，arXiv 元数据登记 **CC BY 4.0**，但 PDF 首页页脚另印 `© 2026 NVIDIA. All rights reserved.`，按 SONIC/GraspGen 先例裁切全部 5 张原图到 `papers/nemotron-cascade-2/` 并在顶部说明与注 1 写明冲突；HF 权重 NVIDIA Open Model License，仅核对 `config.json` 与模型卡不抄代码）。还原论文未写的 52 层 `NemotronHForCausalLM` 架构（23 Mamba-2 + 23 ReLU² MoE + 6 GQA，精确总参 31.58B / 激活 3.58B），核出相对 Qwen3.5-35B 同口径 25 项赢 9 输 16、式 (1) 漏印 `log π_θ`、正文与附录表 8/9 四处超参冲突（MOPD LR、RLHF 步数、两处 overlong filtering）、表 4 SWE 50.8% vs 表 1 50.2% 倒挂、IMO P2 LLM 判分踩 35 分线、附录 A 提示词技巧与 HF 2026-07-09 `nano_v3` 解析器补丁。`papers/nemotron-cascade-2/widgets.js` 含 `#w-pipe`（8 阶段管线 + 52 层架构）、`#w-bench`（表 1 四视图强弱剖面）、`#w-tts`（Codeforces 16 模型 ELO / MOPD 步效 / IMO 轮次）。页内 12 条读者注；下载材料在仓库外 `../batch_20261209_2/nc2/` |
| 最早几篇 | `gauge` `simpler` `3dws` |
| 仿真评测与世界模型 | `real2sim-eval`（Real-to-Sim + 3DGS + PhysTwin，和 `simpler` 对照）`phystwin` `rgbench`（布料模拟器基准）`mundo`（无论文，只读项目页和博客） |
| SuperMimic 及其引用论文 | `supermimic`，以及它相关工作和表 1 引到的全部论文：`shac` `dreamer` `supertrack` `rwm` `deepmimic` `rwm-u` `dreamerv3` `td-mpc` `daydreamer` `controlvae` `sonic` `phc` `moconvq` `superdyno` `beyondmimic` `pulse` `latent` `npmp` `physicsvae` `maskedmimic`；`supermimic` 页末有读者问答 `#qa`（问 1–9：BPTT 展开图、论文故事、收集与环形缓存、世界模型与自回归、和 OpenWAM/Dreamer/Cosmos 对比、归一化回报 0.82、奖励权重计算器、窗口外 72.5%、GAE λ） |
| 视觉-语言感知（2026-11-17） | `wevisone-vl`（arXiv 2610.31329，CC BY 4.0 放原图；mask2alpha 分支无 LICENSE，只引文件名不抄代码；项目网页只链接）；读者问答在 `#qa` |
| 人形行走 · 可复现（2026-11-20） | `holosoma-15min`（arXiv 2512.01996，CC BY 4.0 放原图）、`rpl`（2602.03002，非独占，2026-11-23 经用户决定放原图 1–14）、`php-parkour`（2602.15827，CC BY 4.0 放原图）。都基于 amazon-far/holosoma（Apache-2.0），每页有 `#repro`“代码与复现要点”和代码对照；论文 PDF 和代码克隆在仓库外 `../loco_papers_20261120/` |
| VLA / 世界模型 / 触觉（2026-11-23） | 自变量：`wall-oss`（2509.11766，CC BY 放原图）、`wall-oss-05`（2605.30877，CC BY 放原图，页内有 WALL-OSS 1.0 模型卡小节）、`wall-ss`（2608.26239，非独占，只放仓库 MIT 图和重画图；代码未发布）；代码 X-Square-Robot/wall-x（Apache-2.0）。Sharpa：`craftnet`（无论文，照 mundo 写法，© 保留不放图）、`wm-craftnet`（2609.07002，CC BY 放原图，但 PDF 页脚写版权保留，读者注 1 已写明）、`ftp1`（2606.13102 v4，CC BY-SA 放原图并声明同许可；图 8 是 UniDex 第三方图未放）。另有 `nablamimic`（2610.41654，非独占，只放仓库 Apache 图和重画图）。PDF、代码克隆和 Sharpa 网页存档在仓库外 `../vla_tactile_20261123/` |
| 可微物理 · Siwei Chen 等（2026-11-21） | `diffmimic`（arXiv 2304.03274，非独占，只用文字描述图；代码 jiawei-ren/diffmimic 是 S-Lab 非商业许可，只引文件名和行号）、`daxbench`（2210.13066，CC BY 4.0 放原图；代码 Apache-2.0，但有 6 个文件带 NVIDIA 禁止分发的文件头，只引行号）。PDF 和代码克隆在仓库外 `../diffphys_papers_20261121/` |
| 触觉（2026-11-17） | `lingbot-touch`（arXiv 2611.12806，CC BY 4.0 放原图；项目网页 © All rights reserved，只链接不抓取）；页末有空的 `#qa` 节 |
| NVIDIA Cosmos / GR00T（2026-11-16） | `cosmos`、`cosmos-transfer1`、`cosmos-reason1`、`cosmos-predict25`、`cosmos-policy`、`cosmos3`、`cosmos-interactive`、`gr00t`、`gr00t2`（2026-11-17，NVIDIA 白皮书无 arXiv，全权保留，经站点作者决定放原图；正式代码未发布，开发分支 codex/n2-action-expert 为评测许可，用户决定保留“只引文件名和键名”的写法）；和 OpenWAM 相关的页末有 `#openwam` 节 |
| WAM / VLA（用户在复现 LIBERO） | `openwam`（arXiv 2609.07398；和 Stanford 同名的 2610.07922 不是一篇）`molmoact2`、`libero`（基准本身，CC BY 4.0）；上游模型 `wan`、`dinov3`、`vjepa21`、`svae`、`rae`，各页末有 `#openwam` 节。三页都有 `#repro` 节；LIBERO 环境与各家评测协议对照在 `openwam.html#qa-libero` |
| 流体仿真（2026-11-26） | `pf-flip`（ACM TOG 2025 / SIGGRAPH，ACM 版权，按默认规则不放原图，25 张图文字描述，“看原图”链到 TUM 预印本 PDF 的 `#page=N`；图 17 用 `pdftocairo -svg` 读柱高重画在 `papers/pf-flip/widgets.js`，另有式 (7) 相场和图 8 块开销的交互图）。MSBG 代码 tum-pbs/MSBG commit 655038d（Apache-2.0）只有数据结构。`papers/pf-flip/repro-*.webp` 是我们自己的 Taichi 渲染（代码在仓库外 `../flip-wave/`），不是论文图。来源是用户在小红书看到的 PF-FLIP 海浪笔记 |
| Real2Sim2Real 代理（2026-11-26） | `real2worlds2real`（arXiv 2611.31098，非独占；2026-11-26 用户要求放原图，图 1–5 裁切到 `papers/real2worlds2real/fig1–fig5.webp`，只对这一篇有效；图 4、图 5 用 `pdftocairo -svg` 读点后重画在 `papers/real2worlds2real/widgets.js`；代码“soon”未发布，补充材料不在 arXiv 上；项目主页无许可只链接）。表 1 的 Fisher 检验和 Wilson 区间按每格 30 次现算 |
| 具身评测报告（2026-11-27） | `gpt6-astra-embodied`（arXiv 2610.22471 v2，非独占，按默认规则不放原图，21 张图文字描述，“看原图”链到 arXiv PDF 的 `#page=N`，表链到 arXiv HTML 的 `#S9.T2` 等锚点）。没有代码可读。`papers/gpt6-astra-embodied/widgets.js` 有三个交互：表 2 条形图（Wilson 区间按附录 C 的回合数现算，RoboLab 回合数未报告）、表 13 散点（标签位置在 `OFF` 里手工排，改数据要重排）、Wilson + Fisher 显著性计算器。表 13 的类内回合数（36/24/24/18/24）是从成功率反推的，和表 5 分组一致 |
| 人形全身移动操作（2026-12-09） | `huscale`（arXiv 2611.36260v1，**CC BY 4.0**，裁切全部 9 张原图到 `papers/huscale/fig1–fig9.webp`）。配套仓库 `GuanyuCai-SJTU/Huscale` 提交 `08b3c35`（2026-12-08）为 **CC BY-NC 4.0** 非商用许可（含 MIT HumanoidVerse、Apache 2.0 滤波与 NVIDIA Open Model License 的 GEAR-SONIC 规划器），严禁抄源码，只引文件名、行号与配置键；核实项目主页实际为 `guanyucai-sjtu.github.io/huscale-project-page/`（根域名 404）；核实开源完成度 6/12（前半段数据引擎已开源，KeypointVLA/12K 数据集/视觉增强/跟踪器训练/GPT6 Astra/真机栈未开源）、`model_14490.onnx.abi.json` 为 60 步 / 0.4 s / 2.5 Hz（论文 §3.2 为 45 步 / 0.3 s / 3.33 Hz）、`config.yaml` 含 HumanoidVerse + `amp_obs: 4010`、T1–T6 均抓潘婷瓶、48 GB 4090 非标显存及图 7 GT-only 均值剔除 10/50（20%）>250 cm 跑飞。`papers/huscale/widgets.js` 含 `#w-blend`（式 3 混合目标轨迹 45 vs 60 步 + 表 3 真机 Wilson CI & 耗时）、`#w-eff`（图 4 单卡吞吐 + 表 2 标定摊销）、`#w-vla`（图 5 六任务三骨干精确 k/90 + 图 8 200-demo SONIC 对照与 2k-demo 叠加线）。页内含 11 条顺序读者注。下载文件在仓库外 `../batch_20261209/huscale/` |
| 工业物理基础模型 · 全车碰撞（2026-12-09） | `crashtral`（arXiv 2612.04257v1，**CC BY 4.0**，Mistral AI，裁切首页总览 + 图 1–18 + 附录核心图 19–21/24–25 共 24 张到 `papers/crashtral/`）。核查 Mistral 博客确认开放权重计划 2027 年 1 月登 Hugging Face，目前无公开代码与权重。全算术复算表 3（55,049 场 / 1,203 万核时，303 场 12M 细网占 19.1% 算力）、表 6（245,460 步）、表 8 缩放参数（R*=1.4/11.3/15.2）、表 17–20 微调与防遗忘（8.51→8.60 vs 41.24 mm）及附录 G Elo（269,179 局）。`papers/crashtral/widgets.js` 含 `#w-arch`（2D Armadillo 端到端架构与张量流，支持 S/M/L 与 1M/11.6M/40M 切换及 8 模块点击拆解）、`#w-corpus`（11 组车型核时/场数/节点切换）、`#w-scaling`（式 5–6 重复遍数模拟 + 图 14/16 涌现反超与 Elo + 图 24 六项消融）、`#w-ft`（表 17/19 零样本与跨尺寸微调 + 表 18 回放防遗忘 + 表 20 策略消融）；配套 `interactives/crashtral/`（`index.html` + `armadillo3d.js`，基于 `assets/lab3d.js` Three.js r128）为 **8 幕 3D Armadillo 架构与张量数据流动画**（实时切换 S/M/L 缩放 3D 主干层数与宽度，内嵌于 `crashtral.html#i3d` 并随站点深浅主题同步）。页内含 12 条顺序读者注，与 `b-ipc`、`pf-flip`、`gauge`、`phystwin` 对照。下载文件在仓库外 `../batch_20261209/p2612_04257/` |
| 统一自回归 VLA（2026-12-08） | `sagevla-a2`（arXiv 2612.06090v1，**CC BY-NC-SA 4.0**，PDF 无矛盾声明，图 1–14 裁切到 `papers/sagevla-a2/fig1–fig14.webp`，页首与页脚均明确声明本页文字、交互图与裁切图按同一 CC BY-NC-SA 4.0 相同方式共享提供）。代码 `Sage-PhysicalAI/SageVLA-A-series` 提交 `f52d225`（2026-12-07，同为 CC BY-NC-SA 4.0，只引文件名、行号与配置键不抄代码）；核实 266,520 统一词表、16,384 冻结 IBQ、无 `detach` 知识隔离、200 卡（25×8）Muon+ZeRO-2 配方、YAML 0.65/0.35 过时注释（实际权重和 0.68/0.32）、`deploy/infer_sagevla_a2.py` L910 仅无推理捕获 `PrefixGraph` 导致 Prefill 差 2.31×，以及 3M QA / `<ctx_demo>` / RoboDojo & WET-OP 脚本暂未开源。`papers/sagevla-a2/widgets.js` 含三组交互图：`#w-data`（9 源帧占比 vs 采样预算倍率 + 分组 + 3M QA 7:1）、`#w-zs`（图 9 四任务零样本分化 + 图 14 RTX 5090 延迟与 30 Hz 流水线模拟器）、`#w-bench`（表 4 RoboDojo 五维剖面及站内参考线 + X2Real/WET-OP + 表 7/图 12–13 Wilson CI）。页内含 12 条顺序读者注，与 `openwam`、`wall-oss-05#w10-rd`、`cosmos3`、`gpt6-astra-embodied`、`bennufork` 交叉链接。下载文件在仓库外 `../sagevla_a2/` |
| 编码代理 · 离线 RUA（2026-12-08） | `bennufork`（arXiv 2612.07080v1，CC BY 4.0，图 1–17 裁切到 `papers/bennufork/fig1–fig17.webp`）。代码 `Embodion/BennuFork` 提交 `3b8125e`（2026-12-07），**无根目录 LICENSE，且 `ft7_full.pt` 衍生自 CC BY-NC 4.0 限于非商业用途**，只引文件名与配置键；核实仓库实有 45 能力 → 44 技能目录、3 对 `clean/cluttered` 拆分（叠衣/推 T/挂杯子，与 §4“仅推 T”矛盾）、9.38 GB 权重、7 套 Python 环境、至多 27 GB 显存与 `agraph/agent_bridge.py` 休眠桥接；自改进框架和日志未发布。`papers/bennufork/widgets.js` 含三组交互图：`#w-gate`（第 6 轮表 7 + 门槛蒙特卡洛）、`#w-depth`（图 8 ft3→ft7 收敛平台期 + 表 2 零样本对照）、`#w-board`（表 5 两种口径 + 泛化 12 项标准/随机哑铃图 + 54 变体 Wilson 区间）。页内含附录 D 完整 54 变体折叠表与 14 条顺序读者注。读者注 1、12 引用了 `wall-oss-05.html#w10-rd`。PDF 在仓库外 `../paper_2612.07080/` |
| Agentic Robotics · Real2Sim（2026-12-02） | `robouniverse-10k`（arXiv 2611.31002v1，CC BY 4.0，PDF 页脚无矛盾声明，裁切全部 13 张原图到 `papers/robouniverse-10k/fig1–fig13.webp`；官方代码 `Einsia/RoboUniverse-10K` Apache-2.0 提交 `532745c`、HF 数据集与 `RoboUniverse-35B-A3B` 权重页均已核实可访问）。`papers/robouniverse-10k/widgets.js` 提供两个交互图表：表 2/3 主评测（总成功率 + 95% Wilson CI / 单双臂剪刀差哑铃图 / 8 任务族热力矩阵，104 格均精确反推整数题数）与数据构成（单臂 4,132 / 双臂 6,675 来源集中度与全量 vs Verified 分布偏移）。页内含与 `real2worlds2real`、`gpt6-astra-embodied` 的横向对照表及 12 条独立核对注记 |
| GPU 批量仿真（2026-12-02） | `b-ipc`（arXiv 2611.39802v1，非独占，按默认规则不放原图，18 张图文字描述，“看原图”链到 arXiv HTML 的 `#S5.F7` 等锚点）。代码、CGQIPC 基线、场景均未发布。`papers/b-ipc/widgets.js`：图 7 重画（B-IPC 两条曲线用 `pdftocairo -svg` 读第 10 页，以表 5 的 P=1 行标定对数刻度；CGQIPC / libuipc 点直接抄表 5、表 6）和 refill / lockstep 玩具（几何长尾分布 p2=0.88、q=0.38 让 ρ(4096)≈4.1；代价模型 f + (1−f)·活跃比例是我们假设的）。图 15a 的倍数-场景对应是按 PDF 文字坐标排的 |
| 概念专题（2026-12-01） | `gan`：GAN 原理，从 `diffusion-flow` 和 index 链过来。四个交互在 `papers/gan/widgets.js`：开头的 `GAN1D` 是手写的一维 GAN（MLP、反向传播、Adam、确定性随机数），图 3 直接在浏览器里训练；预设“生成器训得太多”用种子 2，约第 1500 轮右峰掉到 0% 再恢复（Node 里复现过，改训练代码后要重新核对页面上的这句话）。图 1 的 JSD/W1 和读者注 2 的数是数值积分算的。 |
| 概念专题（2026-11-27） | `diffusion-flow`：扩散与流匹配原理 + 动作块生成，从 `vla-design-space` 第 3 类展开（那里已加链接）。七个 canvas 动画在 `papers/diffusion-flow/widgets.js`；U-Net 三维图在 `papers/diffusion-flow/unet3d.js`（three.js r128，开头的 `UNET_DATA` 是按 DDPM 官方代码 1e0dceb 和 Diffusion Policy 官方代码 5ba07ac 逐层生成的形状和参数，DDPM 合计必须是 35,746,307）（2026-12-01 加了动画 5“训练 batch”，原 5、6 顺延为 6、7，另加三张符号表、#ddim-fm、#train 两节，训练设置对照 DDPM 2006.11239 v2 附录 B；#ddpm-net 的 U-Net 图按官方代码 hojonathanho/diffusion commit 1e0dceb 画，参数数已按代码复算；2026-11-28 加了动画 1、2：一维两峰条件均值、DDPM/DDIM 对比，原来的 1～4 顺延为 3～6；DDIM 表 1 数字对照 2010.02502 v4），用高斯混合的解析最优去噪器（`post()`、`sample()`）代替网络；页内三张“玩具测量”表是用同一段代码离线跑的（种子 1 / 2；DDPM/DDIM 表 4000 样本、种子 1），改动画参数要重跑。机器人数字对照 Diffusion Policy v5、Octo v2、π0 v4 原文和 openpi commit 215abfb；GR00T 数字取自 `gr00t` 页 |
| 概念专题（2026-11-25） | `six-policies`：FabricBench 的六个策略按 8 部件对照。总对照表 `#mx` 和三个交互都读页内 `<script id="six-data">` 的 JSON；这份 JSON 和表是用仓库外脚本（scratchpad 的 data.py + tpl.html）生成的，直接改页面时两处要一起改。GR00T 按 N1 写（FabricBench 未写版本） |
| 布料策略基准（2026-11-25） | `fabricbench`（arXiv 2611.31577，非独占；2026-11-25 用户要求放原图，图 1–6 裁切到 `papers/fabricbench/fig1–fig6.webp`，只对这一篇有效；代码和资产截至 2026-11-25 未发布，项目主页无许可只链接）。没有 3D 动画；`papers/fabricbench/widgets.js` 画表 3 底色、式 (3) 摩擦交互、表 4 折线、图 4 散点（Wilson 区间按 N=50/20 现算）。表 15 末列 GarmentDynamics 是从 `rgbench` 页抄的 RGBench 表 5，不是本文数字。排行榜 leaderboard.html 是 JS 渲染，要无头 Chrome |
| 概念专题（2026-11-24） | `vla-design-space`：VLA 8 部件 × 15 类改动 × 6 种接法 × 22 模型总表；交互 1 读表 `#mx` 的 `data-s` 和 `.key` 生成模型指纹，改表即改交互；本站有精读页的模型以精读页为准，其余只按摘要整理。`rl-families`：强化学习算法谱系，不是单篇精读；没有 3D 动画，页内四个 SVG 交互（`papers/rl-families/widgets.js`）。FastSAC 数字以 `holosoma-15min` 为准。另：`wall-oss` 页加了 `#audit`（提法与对比的公平性审视），含 WALL-OSS 原版 / 0.5 / 1.0-lite 版本表；π0.5 权重 2025-09-08 才进 openpi，原版没比它不算缺陷；B1 有 π0 / WALL-OSS 单层结构对比 SVG（`#fig-attn`）。`wall-oss-05#w10-rd` 是 RoboDojo 榜单分析（2026-11-24 无头 Chrome 渲染抓取，榜单会变；页面 JS 渲染，WebFetch 拿不到内容） |
| 抓取 / 位姿架构专题 | `graspgen`（已升级为逐节精读）`foundationpose` `wapr` `tro-grasp` `tro-grasp-plus-plus`。这批大多由用户的另一个账号推送 |

## 3. Git 规则（重要）

- **两个账号都会推送**：`haoxiangNtu` 和 `LiHaoxiang-rbs`。推送前必须先 `git fetch`，再 `git rebase origin/main`；遇到冲突时两边的内容都保留，尤其是 README 和 index。
- 提交身份用仓库本地配置（已设好，是 `haoxiangNtu`）。不要改成全局身份。
- 提交信息用中文，一行概括，下面列要点。
- **只在用户要求或明确同意时推送。** 以往的做法是：每批论文做完、核对完，推送一次。
- 永远不提交 PDF、模型权重、下载的代码仓库。这些只放在仓库外的临时目录。
- 有后台任务还在改工作区时，不要 rebase（rebase 需要干净的工作区）。可以先 `git fetch`，确认远端没有新提交再直接推。

## 4. 许可规则（最重要的一条）

动手前先看论文在 arXiv 摘要页上登记的许可，同时看 PDF 页脚有没有和它矛盾的版权声明。

| 许可 | 原图怎么处理 | 文字怎么写 |
|---|---|---|
| CC BY / CC BY-SA / CC BY-NC-SA | 从 PDF 裁切原图（只裁切、缩放，转 webp，约 1600 px 宽），放进 `papers/<slug>/`。每张图注写：作者、许可、“只做了裁切”、“看原图 ↗”链接 | 带 SA 的许可要在页面上声明：本页文字和裁切图按同一许可提供 |
| arXiv 非独占分发（nonexclusive-distrib）、ACM / 出版商版权、没有标明许可 | **不放任何原图，本地也不存**。每张图用自己的话描述，“看原图”链接到 `arxiv.org/html/<id>#<锚点>` 或 PDF 的 `#page=N` | 不逐字翻译 |

**例外和已有决定：**
- **SuperMimic** 是非独占许可，但用户明确要求放原图，这只对这一篇有效。
- **OpenWAM 上游模型批（2026-11-16）**：`wan`、`dinov3`、`vjepa21`、`svae`、`rae` 五页，用户明确要求不论许可都放原图（理由是“只有我们会读”；已告知站点是公开的）。图注写原文许可和“经站点作者决定放原图”。只对这五页有效，其他新页仍按上表。
- **NVIDIA Cosmos / GR00T 批（2026-11-16）**：`cosmos`、`cosmos-transfer1`、`cosmos-reason1`、`cosmos-predict25`、`cosmos-policy`、`cosmos3`、`cosmos-interactive`、`gr00t` 八页，用户同样要求都放原图，规则同上。2026-11-17 加的 `gr00t2` 同样放原图。
- **SHAC**（2026-11-20）：非独占许可，用户要求放原图（“只是我们自己阅读”），图 1 到 13 已裁切到 `papers/shac/`，图注写法同 OpenWAM 上游批。只对这一篇有效。
- **FabricBench**（2026-11-25）：非独占许可，用户要求放原图（“我们也不会对外的”），图 1 到 6 已裁切到 `papers/fabricbench/`，图注写法同 SHAC。只对这一篇有效。
- **Real2Worlds2Real**（2026-11-26）：非独占许可，用户要求放原图，图 1 到 5 已裁切到 `papers/real2worlds2real/`，图注写法同 SHAC；图 4、图 5 的重画保留。只对这一篇有效。
- **RPL**（2026-11-23）：非独占许可，用户要求放原图，图 1 到 14 已裁切到 `papers/rpl/`（fig1–fig14.webp，图 3、4 合成一张 fig3），图注写法同 SHAC；算法 1 仍用文字。只对这一篇有效。
- **B-IPC / RGBench / GAUGE / PF-FLIP**（2026-12-02）：用户要求把 B-IPC 及关联仿真论文的原图附上（“只是我们自己阅读”），已分别裁切嵌入 `papers/b-ipc/`（fig1–fig18.webp）、`papers/rgbench/`（fig1–fig14.webp）、`papers/gauge/`（fig1–fig10.webp）与 `papers/pf-flip/`（fig1–4、6–16、18–25.webp），图注写明原文许可与“经站点作者决定放原图”，同时保留原有的矢量重绘交互图。只对这四篇有效。
- **SONIC、GraspGen** 的 arXiv 许可是 CC BY-SA，但 PDF 页脚写着 “NVIDIA. All rights reserved”。用户决定保留原图，页面上已写明这个矛盾。
- **MaskedMimic** 的 arXiv 许可是 CC BY-NC-SA，PDF 上有 ACM 版权声明，处理方式同上（读者注 1 里写明）。

**代码仓库：**
- 先看 LICENSE。没有 LICENSE，或者许可是非商业的（例如 NVIDIA License），页面只引文件名、行号、配置键，不复制代码。
- 读代码只读不跑，记下 commit 哈希和日期。

**禁止事项：**
- 项目网页 demo 如果有限制性许可（例如 SuperMimic 的 demo 禁止脚本访问和推导模型），绝不抓取。
- OpenReview、ACM 等对脚本返回 403 时**不要绕过**。去找作者单位公开的副本，或者请用户提供 PDF。
  - PhysicsVAE 用的是 Meta Research 公开的 PDF。
  - SuperDyno 用的是用户提供的 PDF。

## 5. 精读页的写法

照着现有页面写，不要另起风格。参考模板：

| 情况 | 参考页面 |
|---|---|
| 开放许可、放原图、有官方代码对照 | `papers/phc.html` |
| 版权保留、只用文字描述图 | `papers/dreamer.html` |
| 有许可矛盾、代码有多个版本 | `papers/sonic.html` |
| 和另一篇逐项对照 | `papers/beyondmimic.html`（含和 SuperMimic 附录 A 的对照表） |

**页面结构：**
- 页头：eyebrow（arXiv 号 · 分类 · 版本日期 · 会议 · 中文精读）、h1 中文标题、`.orig` 原文标题、作者、`.meta` 链接组。
- 接着是“关于这份精读”框，说明许可和图的处理方式，再写代码读的是哪个版本。
- 正文按原文章节顺序逐节写，小节编号和原文一致，附录也要覆盖。
- 公式用 MathJax 3（cdnjs），按原文编号排。主要结果表照录数字。
- 引用论文的页面要有一节“和 SuperMimic 的关系”。

**读者注（核心价值）：**
- 写成 `<div class="note" id="nN"><span class="lab">读者注 N · 标题</span>…</div>`，和论文内容分开。
- 内容是我们自己核算的结果：表和表之间、正文和表之间、论文和代码之间是否一致。每条都要写出算式或出处。
- 不确定的标“未核实”或“我的推断”，绝不编。
- 页尾有读者注汇总（`#notes`）和链接表（`#links`）。

**其他要求：**
- **数据集和 benchmark 名称**第一次出现时写成蓝色链接 `<a class="ds">`，指向官方主页（论文链接放旁边）。发布前确认链接能打开（返回 200）。
- **矢量图可以精确读数**：`pdftocairo -svg` 导出那一页，解析 path 并按刻度标定，重画的图标“重画”。注意：绘图工具会丢掉共线的点，曲线上的空缺可能代表重复值。
- **语气**：平实中文，短句，不夸张，不用营销腔。
- **页尾 footer** 写：“精读是我读 arXiv xxxx 后的整理，不是作者的官方内容”，并注明原文作者和许可。

**新增一篇论文时要同步改四处：**
1. `index.html` 加一张卡片，放在最前面。
2. `README.md` 总表加一行，再加一节“读后要点”。
3. README 里的文件说明行。
4. 如果是 SuperMimic 的引用论文，把 `papers/supermimic.html` 表 1 或相关工作里的名字链到新页面。

## 6. 3D 动画的写法

参考 `interactives/phc/` 或 `interactives/latent/`。每个动画是一个 `index.html` 加一个 `<slug>.js`，依赖 three.js r128（cdnjs）和 `../../assets/lab3d.js`。

**写法约定：**
- `SCENES` 数组里每幕一个对象：`{n, part, title, sub, dur, cam: [theta, phi, dist, [tx,ty,tz]]}`。每幕的 `update(p)` 必须是时间轴 p 的纯函数，播放、暂停、拖动、循环都走同一条路径。
- 支持的 URL 参数：
  - `?scene=N&p=0.8`：冻结在某一帧，截图用。
  - `?embed=1`：隐藏外框，给精读页的 iframe 用。iframe 写法见 `.i3d` 样式。
- 相机补间按 `performance.now()` 计时，不按帧数，否则无头浏览器截图会截到动到一半的画面。
- **标签字号**：每个动画的 `lab()` 里都要有 `LSZ` 这一行，直接从 `interactives/latent/latent.js` 拷过来。规则是字号 = max(s, 0.5s + 17.5)，舞台高度不到 680 px 时再放大，最多 1.2 倍。用户嫌过标签太小，改过一轮（提交 1fccdd5）。
- 论文没给、是我们推断的部分，用橙色“示意”框标出；玩具数据标“玩具”。
- 没有 WebGL 时，步骤列表和形状表也要能读。
- 有官方代码就先读代码再画。论文和代码不一致时，两个都写出来，并说明画的是哪一个。

## 7. 检查方法

在本机用无头 Chrome 检查（没有 GPU，要用 swiftshader）：

```bash
google-chrome --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader \
  --window-size=1320,1300 --virtual-time-budget=9000 \
  --screenshot=out.png "file://$PWD/interactives/<slug>/index.html?scene=3&p=0.8"
# 控制台：加 --enable-logging=stderr --v=0；或用 --dump-dom 检查渲染结果
node --check interactives/<slug>/<slug>.js
```

**注意事项：**
- 截图窗口用 1320×1300 左右。窗口太矮会截掉舞台，导致误判。
- 带 `#片段` 的 URL 截图会是空白：截全页再裁剪。
- 无头 Chrome 宽度到不了 485 px 以下，所以 390 px 下的“手机溢出”是假象。真要查，用 `getBoundingClientRect` 测。
- 全页截图高到几万像素时，嵌入的 iframe 会报 WebGL 错误。这是渲染器的限制，不是页面的 bug。
- 表格太宽时放进 `.tablewrap` 横向滚动，不要撑破 880 px 正文列。

## 8. 工作流程（以往证明有效的）

1. **批量精读**：一篇论文交给一个子代理，所有子代理用同一份说明（说明内容就是本文第 4 到 7 节）。子代理只写自己负责的文件，不改首页和 README，也不提交。
2. **协调者统一核对**：
   - 表格数字逐个对照 PDF 原文（`pdftotext -layout`）。
   - 抽查算术。
   - 看截图汇总。
   - 复查许可。
   
   全部通过后，再改首页和 README，一批推送一次。
3. **跨页面的结论要人工复核**：一个页面对另一个页面下的结论，先回原文核对再改那一页。以往两次复核都有收获：
   - SONIC 页的核对推翻了 SuperMimic 读者注 14 的原有说法。
   - BeyondMimic 页指出的 SONIC 页“单动作跟踪器”一句，复核后发现是 SONIC 原文自己的说法，所以没有删，只补了澄清。
4. **结论要先算再说**：曾经凭直觉说“Hilbert 局部性明显更好”，实际算出来只是小幅领先，薄壁形状上还打平。凡是比较类的结论，都先跑数字。

## 9. 当前状态和遗留事项

**已完成：** SuperMimic 相关工作和表 1 引用的全部论文都有逐节精读和动画。最后几个提交：

| 提交 | 内容 |
|---|---|
| `7a04878` | Hilbert 曲线交互说明 |
| `3578b6a` | GraspGen 网络结构拆解 |
| `1fccdd5` | 标签放大 |
| `0fbc9a9` | SuperDyno 全文精读 |

**遗留的小问题（可选）：**
- 少数动画仍有轻微的标签相碰：PhysicsVAE 第 5、6、9 幕的层宽数字，DeepMimic 第 11 幕，DayDreamer 第 10 幕。嵌入模式（舞台高约 520 px）下，个别标签只有 10 到 12 px。
- GraspGen 结构拆解页在嵌入模式下，右侧说明面板的字约 9 px，偏小。
- 未核实的信息，页面上已经标注：
  - LATENT 的会议“IROS 2026”只出现在 SuperMimic 的参考文献里。
  - NPMP 没有和 OpenReview 定稿对照（脚本访问返回 403）。
  - SuperDyno 用户提供的 PDF 没能和 OpenReview 版逐字节比对。

**可能的下一步（等用户决定）：** 继续读这些页面各自引用的论文，例如 AMP、ASE、Diffuse-CLoC、GMT、Any2Track，流程同上。

## 10. 和用户沟通

- 用中文，简短。先说做了什么、核对了什么，再说待他决定的事。
- 改其他页面、撤原图、推送这类事，没有先例可循时先问用户。
- 自己说错的地方要主动更正，例如之前回复里算错的 Z-order 例子，以及高估了的 Hilbert 优势。
