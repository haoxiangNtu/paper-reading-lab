# Paper Reading Lab

论文阅读与理解的记录。包含逐节精读与架构专题；架构专题附交互图解，明确标注阅读范围。逐节精读：按原文顺序逐节整理，公式照原文编号排版，主要结果表照录数字。开放许可的论文直接放原图，版权保留的论文用文字描述那张图，并链接到原文。读的时候核算出的问题单独标成“读者注”，和论文内容分开。

**站点：https://haoxiangntu.github.io/paper-reading-lab/**

## 已读论文

| 论文 | 精读页 | 主题 | 读者注 |
|---|---|---|---|
| PhysSkin++: Generalizable Self-Supervised Neural Skinning for Real-Time Interactive Physics-Based Animation（[arXiv 2610.26067](https://arxiv.org/abs/2610.26067)，v2 2026-11，16 页期刊扩展版，CC BY 4.0） | [physskin-plus 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/physskin-plus.html) | 在 CVPR 2026 PhysSkin 底座上新增四大扩展：Dirichlet 边界/高斯拖拽/平面罚势、采样点对 IPC 风格刚–柔/柔–柔多体耦合、训练期 `L_comp` 免运行时 KKT 骨骼互补动画、以及 3DGS 局部仿射中心+协方差绑定。CC BY 4.0 裁切 8 张核心与新增原图及三组交互图；核出表 I–IV 100% 沿用 CVPR 原数据（四大新模块零定量评测表）、点对障碍无 CCD/DAT、骨骼互补编码器未输 Rig 且大转角正交漂移；另专节拆解 PhysSkin(++) × NeDO 跨路线耦合收益与上限。 | 12 条 |
| Neural Deformable Optimizer（NeDO，[预印本 PDF](https://zhoujingyu.com/nedo.pdf)，2026-12，22 页，无开放许可不放图；附 [zhojyu/nedo](https://github.com/zhojyu/nedo) `50b39c7` Apache-2.0 源码核查） | [nedo 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/nedo.html) | 仅读势能梯度与短历史的 113,574 参数 1 层 GNN 迭代求解器，推理期交错 Planar-DAT 保 0 穿透；15 件单层服装无监督自训即零样本泛化至多层服饰、未见缝合、弹塑性薄壳、181K 四面体与 400 MPa 玻璃碎裂。单迭代 0.37 ms（快 VBD 6.6×），Two layers 64.98 FPS（快 GIPC 230×）、Breakdancing 21.55 FPS（快 GIPC 161×，VBD 全 NaN）；§5 证实自发涌现 Jacobi 预条件/CG 动量/隐式线搜索且单步消除 34% 能量超 PCG。核查源码证毕 113,574 实为 `k_his=1` + 三轴尺度头，揭露 CUDA Graph 条件节点图内 DCD、4 阶段 Triton 融合核、48 分 47 秒训练与 Newton `SolverNeDO` 集成。 | 12 条 |
| PhysSkin: Real-Time and Generalizable Physics-Based Animation via Self-Supervised Neural Skinning（[arXiv 2603.23194](https://arxiv.org/abs/2603.23194)，v2 2026-05，CVPR 2026 Highlight，CC BY 4.0；附 [zju3dv/PhysSkin](https://github.com/zju3dv/PhysSkin) `243fb6a` 核查） | [physskin 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/physskin.html) | 冻结 Michelangelo + 交叉注意力自编码器与 PISSL（弹性势能 + 在线 ℓ₂ 正交 + ConFIG），无标注前馈泛化至 Mesh/点云/NeRF/3DGS，10K→127K 顶点单步 12.26–13.74 ms（快 FEM 6.5×–230.8×）。CC BY 4.0 裁切全部 12 张原图与三组交互图；核出三大指标同源 Gram 盲区与全文零物理精度误差、源码 18.996M 参数（无 ONI/无 L_smooth/多一级点-形状交叉注意/隐藏第 17 刚体通道）及仓库无求解器与顶层 LICENSE。 | 12 条 |
| Divide and Truncate: A Penetration and Inversion Free Framework for Coupled Multi-physics Systems（[arXiv 2604.15513](https://arxiv.org/abs/2604.15513)，SIGGRAPH 2026，CC BY 4.0；附 [NVIDIA Newton](https://github.com/newton-physics/newton) `5546c53` Apache-2.0 生产内核核查） | [dat 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/dat.html) | 方向感知半空间划分与截断（Planar-DAT），统一布料/软体/杆件/刚体/动画防穿透与四面体防反转；200 层 4M 顶点布料 12.6 ms/步，900 万位移相对 Isotropic-DAT 均值保留 2.22×/2.34×（尾部 178×）、相对 Global CCD 265×/289×。CC BY 4.0 裁切全部 16 张原图，附三组交互图；核出式 (7)–(8)/(11)–(12) 与算法 2 多处错印、r_c 0.2 vs 1–5 mm 冲突、图 16(b) 22 ms 交叉点及 Newton 关 CUDA Graph 开销暴涨 +38.2%。 | 12 条 |
| Poke-Aurora: From Physical Experience to Zero-Shot Manipulation（[官方博客](https://pokebot.com/aurora)，2026-12，无 arXiv，© 保留；附 [Robocurve 120 试原报](https://runs.robocurve.org/pokebot-aurora-dual-1110-2026-11-26/index.html)与 RoboAPI v0.5.0 文档） | [poke-aurora 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/poke-aurora.html) | 破壳机器人闭源 WAM：CEA 接触事件预测 + MRC 调制残差耦合 + 剔除 60% 开源数据清洗；纠偏其登顶的是 Robocurve 真机 Tier 1（60.6% 排 6/18、全通 28.3% 排 5/18）而非港大主榜。核出与 Dream-1（p=0.885）统计分不开、17% IK 无解跳过、18 试 65°C 过热、YAM 原生绑定、缩放 3/8 暂定值及全自绘三组交互图。 | 12 条 |
| Spirit v1.8: Improve the Curve Before Scaling the Data（[官方研究博客](https://www.spirit-ai.com/en/research/spirit-v1-8)，2026-12，无 arXiv，© 保留；代码 MIT + 权重 Apache-2.0） | [spirit-v18 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/spirit-v18.html) | 缩放指数 0.0278→0.0347（+24.8%），Moz1 零样本 40.4%（n=970）/ 少样本 62.2%，Franka 66.2%；博客 © 保留不嵌图，三组交互图全自绘。通读 MIT 仓 `7eeaa12` 与双 Apache-2.0 HF 权重，还原博客未写的 5.322B（Qwen3-VL-4B + 后 18 层 Headwise-Gated MoT）流匹配架构、填充维每步重噪与 Moz1/Franka 差异（镜像假右臂）。 | 11 条 |
| Nemotron-Cascade 2: Post-Training LLMs with Cascade RL and Multi-Domain On-Policy Distillation（[arXiv 2603.19220](https://arxiv.org/abs/2603.19220)，v2 2026-03，arXiv CC BY 4.0 / PDF 含 © NVIDIA） | [nemotron-cascade-2 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/nemotron-cascade-2.html) | 31.58B（3.58B 激活）52 层混合 Mamba-2 + ReLU² MoE + GQA，554B token SFT + 8 阶段级联 RL + 三内部教师 MOPD，获 IMO/IOI/ICPC 金牌。裁切全部 5 张原图并标明许可冲突，附三组交互图与 HF 配置核查；核出式 (1) 漏项、正文与表 8/9 四处冲突、SWE 50.8%→50.2% 倒挂及 IMO P2 LLM 判分。 | 12 条 |
| HuScale: Scalable Task-Level Data Generation for Humanoid Loco-Manipulation with KeypointVLA（[arXiv 2611.36260](https://arxiv.org/abs/2611.36260)，2026-11，CC BY 4.0） | [huscale 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/huscale.html) | 任务级人形移动操作数据生成（Viser 原子技能 + A*/SONIC + 在线全身 IK + 共享跟踪器，单卡 RTX 4090 48 GB 达 683 轨/h）与 KeypointVLA（6 关键点 + 前序块注入 + 混合目标监督，Unitree G1 零样本 19/30）。CC BY 4.0 裁切全部 9 张原图，附三组交互图与仓库 08b3c35（CC BY-NC 4.0，不抄代码）核查。 | 11 条 |
| Crashtral: A Foundation Model for Full-Vehicle Crash Simulation（[arXiv 2612.04257](https://arxiv.org/abs/2612.04257)，2026-12，CC BY 4.0） | [crashtral 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/crashtral.html) · [8 幕 3D 架构动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/crashtral/index.html) | Mistral AI 全车显式有限元碰撞基础模型：Armadillo 测地线分块多尺度 Transformer + 连接件交叉注意力 + LIIF 应力应变解码，55,049 场 / 1.5 PB / 1,203 万核时语料，1.48B 规模通才反超单车专才，LoRA+50% 回放微调省 6.8–27× 仿真。CC BY 4.0 裁切 24 张原图，附 2D/3D 双版 Armadillo 架构交互图与三组数据交互图；开放权重计划 2027-01 登 HF。 | 12 条 |
| SageVLA-A2: Zero-Shot Instruction Following with Unified Autoregressive Reasoning（[arXiv 2612.06090](https://arxiv.org/abs/2612.06090)，2026-12，CC BY-NC-SA 4.0） | [sagevla-a2 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/sagevla-a2.html) | Qwen3.5-4B + 825M 流匹配 MoT（无知识隔离、Muon），单词表统一 32 帧视觉历史、Memory/Scene/Subtask 文本推理、冻结 16K IBQ 未来图（FDM+IDM 1:1）与 FAST 动作；18k 小时机器人 + 3M QA 预训练后真机零样本 80.7%，RoboDojo 26.52 / 32.31（Memory 58.67 #1）。按 CC BY-NC-SA 4.0 同许可裁切全部 14 张原图，附三组交互图与仓库 f52d225 核查。 | 12 条 |
| BennuFork: Scaling Agent Forks at Development Time for LLM-Free Robot Policies（[arXiv 2612.07080](https://arxiv.org/abs/2612.07080)，2026-12，CC BY 4.0） | [bennufork 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/bennufork.html) | Sprout-and-Graft：开发期分叉编码代理会话，预登记配对交错门槛（Δ ≥ 3 且无布局 ≤ −2）决定嫁接；离线编译型 RUA 推理 0 次 LLM 调用，seed-2 自测 86.4 / 81.0%。CC BY 4.0 裁切全部 17 张原图，附门槛模拟、深度飞轮与榜单/泛化三组交互图、附录 D 全表及仓库 3b8125e 核查。 | 14 条 |
| RoboUniverse-10K: Toward the Scaling Era of Agentic Robotics via Real-to-Sim Environments（[arXiv 2611.31002](https://arxiv.org/abs/2611.31002)，2026-11，CC BY 4.0） | [robouniverse-10k 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/robouniverse-10k.html) | 万级自动 Real-to-Sim Isaac Sim 沙盒（10,307 训练 + 500 Verified 零样本评测），Harbor 隔离架构，11 模型评测与 RoboUniverse-35B-A3B SFT（0.8%→21.2%）。CC BY 4.0 裁切全部 13 张原图，附交互主评测/数据构成图；代码（Apache-2.0）、数据集与权重均已公开。 | 12 条 |
| Sharing Structure, Not Decisions: Batched Incremental Potential Contact for Robot Rollouts（[arXiv 2611.39802](https://arxiv.org/abs/2611.39802)，2026-11） | [b-ipc 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/b-ipc.html) | 一张 GPU 上批量跑几千个 IPC 仿真：结构只存一份、环境下标放最内层、接触用低秩因子、所有数值决策按环境、做完一步就补进下一步（refill）。对 CGQIPC 4.9–10.0×，对 libuipc 7.3–8.2×。arXiv 非独占，图用文字描述；图 7 按矢量读数重画，另有 refill 玩具模拟。代码未发布。 | 16 条 |
| Has GPT-6-Astra Achieved Embodied Intelligence?（[arXiv 2610.22471](https://arxiv.org/abs/2610.22471)，2026-10） | [gpt6-astra-embodied 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/gpt6-astra-embodied.html) | 通用大模型不训练、靠上下文学习和 10× 步数当机器人控制器：12 个仿真基准、RoboDojo 上的 harness 消融、8 台真机、下一代基准原则。arXiv 非独占，图用文字描述；表 2、表 13 重画成交互图，附显著性计算器。 | 14 条 |
| Adaptive Phase-Field-FLIP for Very Large Scale Two-Phase Fluid Simulation（ACM TOG 44(4)，SIGGRAPH 2025，[预印本](https://ge.in.tum.de/download/Adaptive_Phase_Field_FLIP_preprint.pdf)） | [pf-flip 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/pf-flip.html) | 两相 FLIP：密度直接压成相场、MSBG 多分辨率块网格、随机粒子粗化、自适应多重网格柔性 PCG，单台 CPU 工作站跑到 30 亿粒子。式 (12) 疑漏括号，式 (13) 黏性远大于真实值，图 17 按矢量读数重画。ACM 版权，图用文字描述；附 MSBG 代码对照和 Taichi 单相复现对照。 | 14 条 |
| Real2Worlds2Real: Scaling Self-Improving Agentic Real2Sim2Real for Robot Manipulation（[arXiv 2611.31098](https://arxiv.org/abs/2611.31098)，2026-11） | [real2worlds2real 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/real2worlds2real.html) | 编码代理（GPT-6 Astra）调度工具建数字孪生和表亲、按视频标定物理，再调度策略开发，技能跨任务复用。真机每格 30 次，和真机训练分不开；真机对比只用了孪生；表 3 比的是有无仿真闭环。非独占许可，经站点作者决定放原图 1–5，图 4、图 5 另按矢量路径读数重画。代码未发布。 | 13 条 |
| FabricBench: A Standardized Policy Benchmark for Bimanual Fabric Manipulation with a Contact-Driven Deformable Simulator（[arXiv 2611.31577](https://arxiv.org/abs/2611.31577)，2026-11） | [fabricbench 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/fabricbench.html) | 双臂布料策略基准，接触驱动的抓放和双向负载传递；6 任务 × 6 策略，构型比外观难。真机只证明任务难度排序；RGBench 对比漏了同团队 GarmentDynamics；π0.5 训练样本是 openpi 默认的四分之一。非独占许可，经站点作者决定放原图 1–6；没有 3D 动画，页内有摩擦交互图和两张重画图。代码未发布。 | 21 条 |
| ∇Mimic: Ultra-Efficient Humanoid Control with Differentiable Simulation（[arXiv 2610.41654](https://arxiv.org/abs/2610.41654)，2026-10） | [nablamimic 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/nablamimic.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/nablamimic/index.html) | 给 MuJoCo Warp 反向打补丁，一阶梯度训练人形跟踪。“20 分钟对 1.2 小时”GPU 不同口径，同为 H100 约 2.9 倍；默认配置不是论文配方。非独占许可，图用文字描述。 | 20 条 |
| Igniting VLMs toward the Embodied Space（WALL-OSS，[arXiv 2509.11766](https://arxiv.org/abs/2509.11766)，2025-09，CC BY 4.0） | [wall-oss 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/wall-oss.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/wall-oss/index.html) | VLA，不是世界模型。图 7 和正文数字对不上；参数量可精确拆分；代码冻结范围比论文说的大。另有“提法与对比的公平性审视”一节（#audit），含 π0 与 WALL-OSS 单层结构对比图（#fig-attn）。 | 19 条 |
| Wall-OSS-0.5 Technical Report（[arXiv 2605.30877](https://arxiv.org/abs/2605.30877)，2026-06，CC BY 4.0） | [wall-oss-05 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/wall-oss-05.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/wall-oss-05/index.html) | 零样本可执行的 4B VLA。“高 17.5%”是百分点；图 1、图 7 和附录表对不上；公开代码没有 RVQ 分词器。含 WALL-OSS 1.0 模型卡小节和 RoboDojo 榜单分析（#w10-rd）。 | 21 条 |
| WALL-SS: Scaling Long-horizon World Models via Next-Scale Autoregression（[arXiv 2608.26239](https://arxiv.org/abs/2608.26239)，2026-08） | [wall-ss 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/wall-ss.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/wall-ss/index.html) | 按尺度自回归的动作可控世界模型。闭环评估数字能复算；“排第一”只对平均成立；代码未发布。非独占许可，仓库图 MIT。 | 20 条 |
| Sharpa CraftNet（无论文；[公告](https://www.sharpa.com/blogs/news/sharpa-announces-craftnet-a-hierarchical-vtla-model-for-fine-manipulation) + DQ 部署报道，© 保留） | [craftnet 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/craftnet.html) · [10 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/craftnet/index.html) | System 2/1/0 = 1/10/100 Hz；公告说 CraftNet 只是 System 0+1。DQ 案例页不提 CraftNet，没有公开介入率。 | 16 条 |
| WM-Craftnet: World Synesthesia Model for Dexterous In-Hand Manipulation（[arXiv 2609.07002](https://arxiv.org/abs/2609.07002)，2026-09，CC BY 4.0） | [wm-craftnet 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/wm-craftnet.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/wm-craftnet/index.html) | 世界模型潜变量作策略条件。论文没提 System 0/1/2；代码奖励预测权重为 0；多处配置和表 7 不同。 | 24 条 |
| FTP-1: A Generalist Foundation Tactile Policy Across Tactile Sensors（[arXiv 2606.13102](https://arxiv.org/abs/2606.13102)，v4，CoRL 2026，CC BY-SA 4.0） | [ftp1 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/ftp1.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/ftp1/index.html) | 跨 21 种传感器的触觉策略。+17.2% 是百分点且基线平均算错；公开触觉专家约 99M 不是 300M；没提 CraftNet。 | 14 条 |
| DiffMimic: Efficient Motion Mimicking with Differentiable Physics（[arXiv 2304.03274](https://arxiv.org/abs/2304.03274)，ICLR 2023） | [diffmimic 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/diffmimic.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/diffmimic/index.html) | Brax 可微仿真里整段 BPTT 做动作模仿 + Demonstration Replay。替换参考状态同时截断梯度；发布配置和论文不同；表 2 两个百分比算错。非独占许可，图用文字描述。 | 20 条 |
| DaXBench: Benchmarking Deformable Object Manipulation with Differentiable Physics（[arXiv 2210.13066](https://arxiv.org/abs/2210.13066)，ICLR 2023 oral） | [daxbench 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/daxbench.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/daxbench/index.html) | JAX 可微仿真（MPM + 质点-弹簧），9 个可变形物体任务。表 4 不是图 3 的终值；发布的 SHAC 实际没有短窗口；倒汤目标路径缺失。 | 21 条 |
| Learning Sim-to-Real Humanoid Locomotion in 15 Minutes（[arXiv 2512.01996](https://arxiv.org/abs/2512.01996)，2025-12） | [holosoma-15min 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/holosoma-15min.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/holosoma-15min/index.html) | FastSAC / FastTD3 一张 4090 约 15 分钟训出 G1 / T1 行走。对照 holosoma 78aeb23：目标 Q 各用各的、演员 8 次只更新 2 次、AdamW；FastTD3 不在 holosoma 里。含复现要点。 | 20 条 |
| RPL: Learning Robust Humanoid Perceptive Locomotion on Challenging Terrains（[arXiv 2602.03002](https://arxiv.org/abs/2602.03002)，v3 2026-10，CoRL 2026） | [rpl 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/rpl.html) · [10 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/rpl/index.html) | 分地形特权专家 → 多路深度学生蒸馏，Warp 光线投射渲染。“5 倍”只在 4 路相机时成立（1 路 2.7 倍）；对照 RPL 1ca0250：DFSV 阈值符号相反，混合 DAgger+RL 没有发布。非独占许可，经决定放原图。 | 21 条 |
| Perceptive Humanoid Parkour: Chaining Dynamic Human Skills via Motion Matching（[arXiv 2602.15827](https://arxiv.org/abs/2602.15827)，v2 2026-05，RSS 2026） | [php-parkour 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/php-parkour.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/php-parkour/index.html) | motion matching 拼技能 → 特权专家跟踪 → DAgger+RL 蒸馏成深度学生。对照 php_parkour c7c9ce3：高度扫描 1.6 m（论文 0.7 m）、学生 30K 次、实际 32,768 环境（issue #5）。 | 22 条 |
| GR00T 2: Scaling Robot Foundation Models for Generalization, Dexterity, and Adaptation（[NVIDIA 白皮书](https://research.nvidia.com/labs/gear/gr00t-2/assets/gr00t2_whitepaper.pdf)，2026-11，无 arXiv） | [gr00t2 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/gr00t2.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/gr00t2/index.html) | 从 Cosmos-Predict2.5-2B 出发、同时预测未来画面和动作的世界-动作模型；N1.x → 2 对照。40/71/95 口径核对（跨具身、任务经筛选）；“2B”不含文本编码器；LIBERO-PRO 引导实验与标准 LIBERO 不可比。正式代码 12 月发布，开发分支（评测许可）只引文件名和键名。 | 26 条 |
| WeVisOne-VL: Unified Visual Perception from Objects to Pixels（[arXiv 2610.31329](https://arxiv.org/abs/2610.31329)，2026-10） | [wevisone-vl 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/wevisone-vl.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/wevisone-vl/index.html) | WeVisOne-VL：Qwen3-VL 加坐标 token 和 <OBJ> 像素解码器，统一目标级和像素级感知。对照代码 9a6bcd8：解码器 4B 9,609,764 参数（2B 卡片写错）；精修是 256→512→1024 且分割也走；README 表 216 个数全对。 | 13 条 |
| Learning Heterogeneous Tactile Representation for General Dexterous Manipulation（[arXiv 2611.12806](https://arxiv.org/abs/2611.12806)，2026-11） | [lingbot-touch 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/lingbot-touch.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/lingbot-touch/index.html) | LingBot-Touch：跨压阻 / 磁 / 视触觉三类传感器的 JEPA 触觉编码器，4,983 小时预训练，冻结后接 VLA 和 RL。对照推理代码 dec8025：只公开冻结编码器；Small 的 tubelet 是 4（正文写 2）；表 2 用 4K 小时编码器，公开的是 5K。 | 18 条 |
| Cosmos World Foundation Model Platform for Physical AI（[arXiv 2501.03575](https://arxiv.org/abs/2501.03575)，2025-01） | [cosmos 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/cosmos.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/cosmos/index.html) | 视频整理管线、因果 Tokenizer（连续 / 离散）、扩散与自回归世界基础模型、相机 / 机器人 / 驾驶后训练和护栏。代码对照 cosmos-predict1：自回归模型其实用了 GQA、z-loss 写法和系数不同；4B 到 14B 物理指标不随规模变好。 | 30 条 |
| Cosmos-Transfer1: Conditional World Generation with Adaptive Multimodal Control（[arXiv 2503.14492](https://arxiv.org/abs/2503.14492)，2025-03） | [cosmos-transfer1 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/cosmos-transfer1.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/cosmos-transfer1/index.html) | 每种控制（模糊、边缘、深度、分割、高精地图、LiDAR）一个 3 块 ControlNet 分支，分开训练、推理时按 w / max(Σw, 1) 融合；用于 Sim2Real 和驾驶数据增强。64 卡实时方案不在开源代码里。 | 16 条 |
| Cosmos-Reason1: From Physical Common Sense To Embodied Reasoning（[arXiv 2503.15558](https://arxiv.org/abs/2503.15558)，2025-03） | [cosmos-reason1 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/cosmos-reason1.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/cosmos-reason1/index.html) | 物理常识与具身推理的本体，R1 蒸馏 SFT 加多选题 GRPO。v3 把 7B 骨干从自建混合结构换成 Qwen2.5-VL；正文几处没跟上表格；56B 未发布，现有权重不是论文检查点。Cosmos-Predict2.5 的文本编码器就是它。 | 24 条 |
| World Simulation with Video Foundation Models for Physical AI（[arXiv 2511.00062](https://arxiv.org/abs/2511.00062)，2025-10） | [cosmos-predict25 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/cosmos-predict25.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/cosmos-predict25/index.html) | Wan2.1 VAE + Cosmos-Reason1 文本编码 + DiT，流匹配，再 SFT、模型合并、RL、蒸馏。2B 实为 28 层（表 3 写 32）。和 OpenWAM：§4.1.1 得 91.64；OpenWAM 接它时可能漏设 timestep_scale（差 1000 倍，只读代码）。 | 22 条 |
| Cosmos Policy: Fine-Tuning Video Models for Visuomotor Control and Planning（[arXiv 2601.16163](https://arxiv.org/abs/2601.16163)，2026-01） | [cosmos-policy 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/cosmos-policy.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/cosmos-policy/index.html) | 动作、本体、价值都写进 Cosmos-Predict2 的隐帧，三种掩码联合训练，再 best-of-N 规划；LIBERO 98.5、RoboCasa 67.1。附 LIBERO 设置：自生成 1,700 条数据、只上下翻转、OpenVLA 步数上限，和 OpenWAM 的 99.3 不同协议。 | 18 条 |
| Cosmos 3: Omnimodal World Models for Physical AI（[arXiv 2606.02800](https://arxiv.org/abs/2606.02800)，2026-06） | [cosmos3 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/cosmos3.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/cosmos3/index.html) | 理解塔和生成塔两套参数、只在注意力里相遇；同一网络当 VLM、视频生成器、正逆动力学模型和策略。附官方 LIBERO-10 配方；OpenWAM 支持 Cosmos3-Edge 作骨干但论文没有它的实验。 | 25 条 |
| Interactive World Simulation with Cosmos for Physical AI（[arXiv 2611.06627](https://arxiv.org/abs/2611.06627)，2026-11） | [cosmos-interactive 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/cosmos-interactive.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/cosmos-interactive/index.html) | Cosmos 3 经四阶段后训练（双向适配 → TF → TF-dCM 4 步 → SF-DMD）变成块因果、流式模拟器。实时只对部分场景成立，控制到画面延迟没有实测；闭环策略评测只有 32 个起点、统计上分不开。 | 23 条 |
| GR00T N1: An Open Foundation Model for Generalist Humanoid Robots（[arXiv 2503.14734](https://arxiv.org/abs/2503.14734)，2025-03） | [gr00t 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/gr00t.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/gr00t/index.html) | Eagle-2 VLM 取第 12 层 + 流匹配 DiT 动作头；数据金字塔（真机、仿真、生成视频、人类视频的 LAPA/IDM 伪动作）。式 (1) 速度符号写反（代码对）；N1.7 README 结构和发布权重不符。OpenWAM 表里 N1.6 的 49.9 找不到出处。 | 26 条 |
| DINOv3（[arXiv 2508.10104](https://arxiv.org/abs/2508.10104)，2025-08，非独占许可，经决定放原图） | [dinov3 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/dinov3.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/dinov3/index.html) | 自监督 ViT-7B + Gram anchoring + 蒸馏；代码对照 6876159（DINOv3 License）；OpenWAM 表示式编码器的上游。 | 23 条 |
| Diffusion Transformers with Representation Autoencoders（RAE，[arXiv 2510.11690](https://arxiv.org/abs/2510.11690)，2025-10，CC BY 4.0） | [rae 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/rae.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/rae/index.html) | 冻结表示编码器 + ViT 解码器当自编码器；DiT 宽度 ≥ token 维度、按维度调 shift、解码器噪声增强、DiT^DH；代码对照 a4d18c4。 | 22 条 |
| V-JEPA 2.1: Unlocking Dense Features in Video Self-Supervised Learning（[arXiv 2603.14482](https://arxiv.org/abs/2603.14482)，2026-03，CC BY-NC-ND 4.0，经决定放原图） | [vjepa21 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/vjepa21.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/vjepa21/index.html) | 稠密预测损失 + 深监督的视频自监督编码器；代码对照 vjepa2 204698b；OpenWAM 表示式编码器的上游。 | 27 条 |
| Wan: Open and Advanced Large-Scale Video Generative Models（[arXiv 2503.20314](https://arxiv.org/abs/2503.20314)，2025-03，非独占许可，经决定放原图） | [wan 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/wan.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/wan/index.html) | Wan2.1 技术报告 + Wan2.2 MoE / Wan2.2-VAE / TI2V-5B 补充、FLUX.2-VAE 附节；OpenWAM 视频骨干的上游。 | 21 条 |
| Both Semantics and Reconstruction Matter（S-VAE / PS-VAE，[arXiv 2512.17909](https://arxiv.org/abs/2512.17909)，2025-12，非独占许可，经决定放原图） | [svae 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/svae.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/svae/index.html) | 表示编码器特征压成 KL 正则隐空间；OpenWAM S-VAE 的出处，附与 OpenWAM 实现的逐项对照。 | 16 条 |
| LIBERO: Benchmarking Knowledge Transfer for Lifelong Robot Learning（[arXiv 2306.03310](https://arxiv.org/abs/2306.03310)，NeurIPS 2023 D&B，CC BY 4.0） | [libero 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/libero.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/libero/index.html) | 130 个程序化生成任务的终身学习基准；3 种网络 × 5 种算法的 FWT/NBT/AUC，代码对照 8f1084e；附 VLA 用法和复现要点。 | 21 条 |
| OpenWAM: An Open, Modular Exploration Towards Systematic World-Action Model Pretraining（[arXiv 2609.07398](https://arxiv.org/abs/2609.07398)，2026-09，CC BY 4.0） | [openwam 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/openwam.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/openwam/index.html) | 世界-动作模型的模块化研究栈 + OpenWAM-α（Wan2.2-5B + 1B ActionDiT）；RoboTwin 受控消融，LIBERO 99.3%，附 LIBERO 复现要点。 | 19 条 |
| MolmoAct2: Action Reasoning Models for Real-world Deployment（[arXiv 2605.02881](https://arxiv.org/abs/2605.02881)，v2 2026-05，非独占分发） | [molmoact2 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/molmoact2.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/molmoact2/index.html) | 离散动作 token VLM + 逐层 KV 流匹配专家 + 自适应深度推理；LIBERO 97.2 / 98.1 核实，表 8 一格不可能，附 LIBERO 复现要点。 | 27 条 |
| Mundo: Customized World Model（无论文；[项目页](https://mundo-world-model.github.io/) + [HF 博客](https://huggingface.co/blog/Luo-Yihang/mundo-world-model)，2026-10-23，© 保留） | [mundo 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/mundo.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/mundo/index.html) | 显式 3D 代理 + 场景程序 + MuJoCo 算物理，视频扩散按 proxy 帧和照片渲染外观；无定量评测，用页面数据核对了弹跳、时间线和框修正。 | 14 条 |
| Real Garment Benchmark (RGBench)（[arXiv 2511.06434](https://arxiv.org/abs/2511.06434)，v2，AAAI 2026） | [rgbench 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/rgbench.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/rgbench/index.html) | 衣物网格库 + 闭源 GarmentDynamics 模拟器 + 真实点云 CD/HD 评测；表 4、5 和公开 CSV 逐格一致，附录 C 多处文字和表不符。 | 22 条 |
| PhysTwin: Physics-Informed Reconstruction and Simulation of Deformable Objects from Videos（[arXiv 2503.17973](https://arxiv.org/abs/2503.17973)，ICCV 2025） | [phystwin 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/phystwin.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/phystwin/index.html) | 弹簧-质点 + CMA-ES 与可微模拟两段辨识 + 高斯 LBS；对照官方代码核了积分、弹簧力、子步和优化细节。 | 17 条 |
| Real-to-Sim Robot Policy Evaluation with Gaussian Splatting Simulation of Soft-Body Interactions（[arXiv 2511.04665](https://arxiv.org/abs/2511.04665)，v2 2025-11，CC BY 4.0） | [real2sim-eval 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/real2sim-eval.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/real2sim-eval/index.html) | 3DGS 外观 + PhysTwin 软体孪生做仿真评测，仿真与真机成功率 r 0.90–0.94；复算全部 r，MMRV 只有对调 SIMPLER 函数参数才算得出。 | 20 条 |
| Scalable Humanoid Whole-Body Control via Differentiable Neural Network Dynamics（SuperDyno，[OpenReview](https://openreview.net/pdf/b3031990328dd52267a571b265c15328bf6d6120.pdf)，ICLR 2025 Workshop，无开放许可，SuperMimic 引用） | [superdyno 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/superdyno.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/superdyno/index.html) | SuperTrack 式可微神经动力学搬到 Isaac Gym：预测速度再积分，策略穿过模型反传 32 步，无评论家，跟踪 AMASS 11313 段。 | 25 条 |
| MaskedMimic: Unified Physics-Based Character Control Through Masked Motion Inpainting（[arXiv 2409.14393](https://arxiv.org/abs/2409.14393)，SIGGRAPH Asia 2024，CC BY-NC-SA 4.0，SuperMimic 引用） | [maskedmimic 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/maskedmimic.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/maskedmimic/index.html) | 全身跟踪器蒸馏进只看遮挡目标的条件 VAE，任务靠推理时的“目标工程”完成；含 V1 代码核对。 | 21 条 |
| Physics-based Character Controllers Using Conditional VAEs（PhysicsVAE，[doi:10.1145/3528223.3530067](https://doi.org/10.1145/3528223.3530067)，SIGGRAPH 2022，无 arXiv，SuperMimic 引用） | [physicsvae 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/physicsvae.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/physicsvae/index.html) | 条件 VAE 加冻结的一步可导仿真层蒸馏模仿控制器，下游 PPO 训任务编码器和有界帮手分支。 | 21 条 |
| Neural Probabilistic Motor Primitives for Humanoid Control（NPMP，[arXiv 1811.11711](https://arxiv.org/abs/1811.11711)，ICLR 2019，SuperMimic 引用） | [npmp 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/npmp.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/npmp/index.html) | 2707 个单片段专家离线压进 60 维潜变量逆模型，解码器当动作空间训高层；图 3、4、6 从矢量读数。 | 19 条 |
| BeyondMimic: From Motion Tracking to Versatile Humanoid Control via Guided Diffusion（[arXiv 2508.08241](https://arxiv.org/abs/2508.08241)，Science Robotics 2026，SuperMimic 引用） | [beyondmimic 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/beyondmimic.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/beyondmimic/index.html) | 同一套跟踪 MDP 上真机做空翻冲刺，再用 DAgger 蒸馏的 VAE 加状态-潜变量扩散，推理时代价引导零样本完成摇杆、路点、避障和关键帧补全；含和 SuperMimic 附录 A 的逐项对照。 | 23 条 |
| Universal Humanoid Motion Representations for Physics-Based Control（[arXiv 2310.04582](https://arxiv.org/abs/2310.04582)，ICLR 2024，CC BY-NC-SA 4.0，SuperMimic 引用） | [pulse 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/pulse.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/pulse/index.html) | 先训能模仿全部 AMASS 的老师 PHC+，在线蒸馏成 32 维带可学习先验的潜空间，下游任务只学残差潜码。 | 25 条 |
| Learning Athletic Humanoid Tennis Skills from Imperfect Human Motion Data（LATENT，[arXiv 2603.12686](https://arxiv.org/abs/2603.12686)，SuperMimic 引作 IROS 2026，未核实，CC BY 4.0，SuperMimic 引用） | [latent 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/latent.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/latent/index.html) | 不完美的网球动作片段 → 跟踪器 → DAgger 潜空间 → 潜动作屏障约束的高层 PPO 加手腕直控，Unitree G1 和人对打。 | 20 条 |
| A Diffusion-based Framework for 6-DOF Grasping with On-Generator Training（[arXiv 2507.13097](https://arxiv.org/abs/2507.13097)，ICRA 2026，CC BY-SA 4.0） | [GraspGen 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/graspgen.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/graspgen/index.html) | 扩散生成抓取，再用见过生成器错误的判别器打分；含代码核对和它为什么不是 GAN | 23 条 |
| SONIC: Supersizing Motion Tracking for Natural Humanoid Whole-Body Control（[arXiv 2511.07820](https://arxiv.org/abs/2511.07820)，Science Robotics 2026，SuperMimic 引用） | [sonic 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/sonic.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/sonic/index.html) | 把动作跟踪放大到 128 卡、1 亿帧、42M 参数，并用 FSQ 通用 token 接上规划器、遥操作和 VLA。 | 18 条 |
| Perpetual Humanoid Control for Real-time Simulated Avatars（[arXiv 2305.06456](https://arxiv.org/abs/2305.06456)，ICCV 2023，SuperMimic 引用） | [phc 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/phc.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/phc/index.html) | 不加外力模仿 AMASS 98.9%：动作越练越难就新建 primitive 并冻结旧的，再用 composer 组合，摔倒能自己爬起走回去。 | 25 条 |
| MoConVQ: Unified Physics-Based Motion Control via Scalable Discrete Representations（[arXiv 2310.10198](https://arxiv.org/abs/2310.10198)，SIGGRAPH 2024，SuperMimic 引用） | [moconvq 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/moconvq.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/moconvq/index.html) | 把几十小时动作压成离散索引、再用物理解码回来，穿过世界模型训练，并接上 GPT 和大语言模型。 | 18 条 |
| Uncertainty-Aware Robotic World Model Makes Offline Model-Based Reinforcement Learning Work on Real Robots（[arXiv 2504.16680](https://arxiv.org/abs/2504.16680)，arXiv 2025，SuperMimic 引用） | [rwm-u 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/rwm-u.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/rwm-u/index.html) | 给 RWM 加集成不确定性，只用日志离线训练策略并部署到真机。 | 18 条 |
| Mastering Diverse Domains through World Models（[arXiv 2301.04104](https://arxiv.org/abs/2301.04104)，Nature 2025，SuperMimic 引用） | [dreamerv3 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/dreamerv3.html) · [10 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/dreamerv3/index.html) | 同一套超参数跨 8 个领域的世界模型智能体：symlog、two-hot、KL 平衡、回报归一化，演员全部改用 Reinforce。 | 17 条 |
| Temporal Difference Learning for Model Predictive Control（[arXiv 2203.04955](https://arxiv.org/abs/2203.04955)，ICML 2022，SuperMimic 引用） | [td-mpc 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/td-mpc.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/td-mpc/index.html) | 每个决策步用学到的潜空间模型采样规划，H 步之外交给终值函数；模型不重建观测，只学奖励、价值和潜一致性。 | 15 条 |
| DayDreamer: World Models for Physical Robot Learning（[arXiv 2206.14176](https://arxiv.org/abs/2206.14176)，CoRL 2022，SuperMimic 引用） | [daydreamer 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/daydreamer.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/daydreamer/index.html) | 把 Dreamer 直接放到四台真实机器人上在线学习：actor 和 learner 解耦，从零学走路和视觉拣放，并用官方分数文件核对图上的数字。 | 14 条 |
| ControlVAE: Model-Based Learning of Generative Controllers for Physics-Based Characters（[arXiv 2210.06063](https://arxiv.org/abs/2210.06063)，SIGGRAPH Asia 2022，SuperMimic 引用） | [controlvae 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/controlvae.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/controlvae/index.html) | 用可微世界模型训练状态条件 VAE 控制器，再冻结技能空间做下游任务。 | 17 条 |
| Accelerated Policy Learning with Parallel Differentiable Simulation（[arXiv 2204.07137](https://arxiv.org/abs/2204.07137)，ICLR 2022，SuperMimic 引用，非独占许可，经决定放原图） | [shac 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/shac.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/shac/index.html) | 把任务切成 32 步短窗口，末端接评论家，让可微仿真在接触任务上真正快过 PPO，并拆解 SuperMimic 从它拿走和改掉了什么。 | 15 条 |
| Dream to Control: Learning Behaviors by Latent Imagination（[arXiv 1912.01603](https://arxiv.org/abs/1912.01603)，ICLR 2020，SuperMimic 引用） | [dreamer 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/dreamer.html) · [10 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/dreamer/index.html) | 把价值梯度穿过学到的隐空间动力学反传，只靠想象学长视野视觉控制；动画当场计算 V_λ，并有可运行的玩具循环。 | 16 条 |
| SuperTrack: Motion Tracking for Physically Simulated Characters using Supervised Learning（[doi:10.1145/3478513.3480527](https://doi.org/10.1145/3478513.3480527)，ACM TOG 2021，SuperMimic 引用） | [supertrack 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/supertrack.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/supertrack/index.html) | 把仿真器换成可导的世界模型，动作跟踪变成监督学习；动画在玩具两连杆上现场训练并算梯度。 | 17 条 |
| Robotic World Model: A Neural Network Simulator for Robust Policy Optimization in Robotics（[arXiv 2501.10100](https://arxiv.org/abs/2501.10100)，arXiv 2025，SuperMimic 引用） | [rwm 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/rwm.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/rwm/index.html) | 用自回归训练的 GRU 世界模型在想象轨迹上跑 PPO，策略零次迁移到 ANYmal D 和 Unitree G1。 | 17 条 |
| DeepMimic: Example-Guided Deep Reinforcement Learning of Physics-Based Character Skills（[arXiv 1804.02717](https://arxiv.org/abs/1804.02717)，SIGGRAPH 2018，SuperMimic 引用） | [deepmimic 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/deepmimic.html) · [11 幕 3D 动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/deepmimic/index.html) | 一段参考动作加模仿奖励、RSI 和 ET，让物理角色用 PPO 学会空翻；奖励可在真实骨架上当场算。 | 18 条 |
| SuperMimic: Scaling Humanoid Whole-Body Control with One Differentiable World Model（[arXiv 2610.28480](https://arxiv.org/abs/2610.28480)，2026-10，CoRL 2026） | [SuperMimic 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/supermimic.html) | 一个可微世界模型加短视野 BPTT，把人形全身跟踪的训练算力降到单 GPU，含 [11 幕 3D 框架动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/supermimic/) | 20 条 |
| Hybrid Particle-Voxel Dynamics for Multimodal 3D World Simulation（[arXiv 2611.04492](https://arxiv.org/abs/2611.04492)，2026-11，CC BY 4.0） | [3D World Simulator 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/3dws.html) | 粒子-体素混合的 3D 动作条件世界模型，同时预测外观、几何和触觉，含原文插图和 [3D 架构图](https://haoxiangntu.github.io/paper-reading-lab/interactives/3dws/)、[自编码器分步动画](https://haoxiangntu.github.io/paper-reading-lab/interactives/3dws/ae.html) | 12 条 |
| Evaluating Real-World Robot Manipulation Policies in Simulation（[arXiv 2405.05941](https://arxiv.org/abs/2405.05941)，2024-05，CC BY 4.0） | [SIMPLER 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/simpler.html) | 用仿真代替真机评测机器人操作策略，含原文插图 | 15 条 |
| GAUGE: A Measurement-Grounded Benchmark for Physical Fidelity in Simulation Engines and Video World Models（[arXiv 2608.05948](https://arxiv.org/abs/2608.05948)，2026-08） | [GAUGE 精读](https://haoxiangntu.github.io/paper-reading-lab/papers/gauge.html) | 用真实测量评测物理引擎和视频世界模型的物理保真度 | 15 条 |

在其他站点里读过的：[VPP2 论文导读](https://haoxiangntu.github.io/world-model-lab/docs/vpp2.html)（[arXiv 2610.10270](https://arxiv.org/abs/2610.10270)），在 World Model Lab 里，另有 Wan2.1 架构、MoT 原理、后训练过程和评测数据集的拆解页。

## 架构专题与交互图解

这四篇整理原理、网络与代码核对，未宣称逐节覆盖论文全文，也未复现模型实验。两份独立自绘交互网页已迁入本站，Grasp++ 的交互图直接嵌入阅读页（GraspGen 已升级为逐节精读，见上表），均可通过 GitHub Pages 访问；原 Sites 私有链接保留在各阅读页的相关链接中。

| 论文 | 架构笔记 | 本站交互图解 | 核对重点 |
|---|---|---|---|
| [FoundationPose](https://arxiv.org/abs/2312.08344), CVPR 2024 | [架构笔记](papers/foundationpose.html) | [位姿对比图解](https://haoxiangntu.github.io/paper-reading-lab/interactives/foundationpose-wapr/) | RefineNet / ScoreNet；首次定位与跟踪 |
| [WAPR](https://arxiv.org/abs/2610.09535), ECCV 2026 | [架构笔记](papers/wapr.html) | [位姿对比图解](https://haoxiangntu.github.io/paper-reading-lab/interactives/foundationpose-wapr/) | 大角度训练；论文与仓库配方；遮挡证据边界 |
| [T(R,O) Grasp](https://arxiv.org/abs/2510.12724), ICRA 2026 | [架构笔记](papers/tro-grasp.html) | [图扩散网络图解](https://haoxiangntu.github.io/paper-reading-lab/interactives/tro-grasp/) | PointNet++ / BPS；OR / RR；DDIM / IK；代码维度差异 |
| [T(R,O) Grasp++](https://arxiv.org/abs/2610.25410), CoRL 2026 | [架构与原版对比](papers/tro-grasp-plus-plus.html) | [页内网络交互](https://haoxiangntu.github.io/paper-reading-lab/papers/tro-grasp-plus-plus.html#denoiser) | 环境 ER 分支；运动学指纹；8×768 主干；论文 / 代码差异 |

概念专题（不是单篇论文）：

| 专题 | 页面 | 交互 | 要点 |
|---|---|---|---|
| GAN 对抗生成网络（2026-12-01） | [gan](https://haoxiangntu.github.io/paper-reading-lab/papers/gan.html) | 四个交互图：最优判别器与 JSD/W1、两种生成器损失、浏览器里真实训练一维 GAN（手写 MLP 和 Adam）、双线性博弈绕圈 | 原文核对：GAN 式 1、命题 1、定理 1、算法 1（k=1）、§6 Helvetica；DCGAN/WGAN/WGAN-GP 默认超参数；GAIL 的判别器方向相反；AMP 用 LSGAN、风格奖励 max(0,1−0.25(D−1)²)、w_gp=10 |
| 扩散与流匹配（2026-11-27） | [diffusion-flow](https://haoxiangntu.github.io/paper-reading-lab/papers/diffusion-flow.html) | 七个动画 + U-Net 三维图（DDPM / Diffusion Policy，逐层参数）+ Diffusion Policy 与 DDPM/DDIM 的关系（按官方代码配置）；七个动画：一维两峰条件均值、DDPM 与 DDIM 轨迹、训练 batch、二维加噪去噪、条件直线与边际路径、动作块去噪、滚动时域 | 扩散预测噪声、流匹配预测速度，高斯噪声下可互相换算；多步局部取平均能落在某一个峰上，K = 1 等于回归。Diffusion Policy、Octo、π0、GR00T N1 的步数和块长对照原文核对 |
| 六个操作策略对照（2026-11-25） | [six-policies](https://haoxiangntu.github.io/paper-reading-lab/papers/six-policies.html) | 改动谱系 + 任选两个对比、六张结构图（训练 / 推理切换）、FabricBench 点图 | FabricBench 评测的 ACT、DP、π0.5、GR00T N1、LingBot-VA、Fast-WAM 按 8 个部件逐格对照；外观泛化按“有没有机器人预训练”分两组，构型泛化六个都差。表和交互共用页内 `#six-data`。 |
| VLA 设计空间（2026-11-24） | [vla-design-space](https://haoxiangntu.github.io/paper-reading-lab/papers/vla-design-space.html) | 部件图（按改动 / 按模型 / 按部件高亮）、6 种接法示意图 | VLA 拆成 8 个部件；15 类常见改动各改哪块；22 个模型总对照表（读表驱动交互）；从 Wall-OSS-0.5 §6 展开；非本站精读的模型只按摘要整理 |
| 强化学习算法谱系（2026-11-24） | [rl-families](https://haoxiangntu.github.io/paper-reading-lab/papers/rl-families.html) | 页内四个小图：谱系图、PPO 裁剪、Q 高估、三种梯度 | REINFORCE→A2C→TRPO→PPO 和 DQN→DDPG→TD3→SAC→PQL→FastTD3→FastSAC 是同一类可互换的算法；分界在数据复用、策略更新方式、价值学法；PQL、FastTD3 对照原文核对 |

## PhysSkin++（arXiv:2610.26067v2）读后要点

- 四大期刊扩展：在沿用 CVPR 2026 原版冻结 Michelangelo 编码器 + 交叉注意力蒙皮自编码器 + PISSL 自监督底座的前提下，系统补齐四块系统拼图——(1) §III-D 可控边界与环境交互（边界兼容映射 `φ_D`、高斯核拖拽 `f_z = J_φᵀ f_x` 与平面二次罚势 `E_bnd`，式 11–14）；(2) §III-D 采样积分点对上的 IPC 风格对数障碍与 `K` 体拼接块耦合黑塞（式 15–16，支持刚–柔与柔–柔多体交互）；(3) §III-E 自监督骨骼互补动画，在训练目标加入 `L_comp = E[||J_rigᵀ B_lbs^comp||_F²]`，运行时免每帧 KKT 约束（式 17–24）；(4) §III-F 3DGS 局部仿射核绑定，静态中心单次查权同步更新中心与各向异性协方差 `Σ_g = A_g Σ_g⁰ A_gᵀ`（式 25–28）。
- 独立审计与缺口核查：表 I–IV 全部数值与 CVPR 2026 原版逐位一致，四项新增模块均只有定性结果图（图 4、5、7、13、15）而无新增定量表（缺多体耗时/穿透率、骨骼正交泄漏误差与 3DGS 端到端帧率），且 Gram 指标盲区与缺相对 FEM 位移误差问题仍未补齐；另指出式 (12) 二值 `d(X)` 边界应变不连续、式 (15) 点对障碍缺三角面 CCD/DAT 防隧穿保证、图 6 骨骼互补编码器未输入 Rig 且静止常量 `J_rig` 在大转角下有 `sin(θ)` 正交漂移、以及式 (28) 未旋转高阶 SH 系数。
- 跨路线综合（PhysSkin/PhysSkin++ × NeDO）：PhysSkin 解决“无网格空间降阶”（`3n → 12m`），NeDO 解决“无黑塞一阶快收敛”（`Context=0` 仅劣 22% 极适配无网格手柄子空间）。二者叠加可砍掉原版表 IV（12–14 ms）最昂贵的体积积分点二阶黑塞回传与多体 `O((12mK)³)` 分解，但仍受限于 `12m` 低频平滑基表达力与点对接触上限，不能与全空间 NeDO+DAT 精确褶皱/零穿透混为一谈。

## NeDO（Neural Deformable Optimizer）读后要点

- 核心范式：拒绝单步物理代理，用仅 **113,574 参数**的 1 层 96 维 GNN 学习隐式欧拉增量势能的单步迭代更新，**只读当前梯度（全网格 RMS 归一）与短窗口历史梯度/真实位移**，不看坐标、质量、材料参数或黑塞阵；方向头 × 全局乘法递推尺度头实现跨数量级自适应步长，训练期以有限三次接触势免 DAT 单步势能自监督（15 件单层服装 + 56 段 AMASS 动作，零轨迹监督），推理期每次迭代后交错 Planar-DAT 截断保严格 0 穿透并回写截断后真实位移。
- 性能、鲁棒性与 §5 机制实证：单卡 RTX 4090 每迭代仅 **0.37 ms**（快 VBD 6.6×），等墙钟时间残差低 VBD 2 个量级、低 L-BFGS 3 个量级、低 Newton-CG 4 个量级；Two layers 5 迭代 **64.98 Eff. FPS**（0 穿透，快 GIPC 230×），极限 Breakdancing 20 迭代 **21.55 FPS**（0 穿透，快 GIPC 161×，VBD 5i/20i 与 NeDO 5i 均 NaN）；零样本泛化至 501K 梁（伸长 12% vs VBD 160%）、100× 刚度/质量比（1.0/0.5 mm）、压扁退化四面体复原、弹塑性金属壳、181K 四面体与 400 MPa 玻璃碎裂。§5 探针证明无黑塞却自发学会对角曲率预条件（式 13 指数 `q≈1`）、CG 级动量与隐式线搜索（强加显式线搜索反使最终残差差 3×），单步消除 **34%** 能量超 PCG（32%），在占 78% 能量的柔频段最高超 PCG 1.3×；表 2 揭露 `Context window (0)` 零消息传递仅劣 22%。
- 官方仓库 `zhojyu/nedo`（Apache-2.0，commit `50b39c7`）源码深度核查：精准解决参数量之谜——**113,574** 恰等于源码 `network.py` 的 `k_his=1`（9 通道）+ **三轴独立 `scale_head → 3`**（差值为 0；论文正文写 `k_his=3` + 标量尺度）；`graph.py` 用 Warp **CUDA Graph 条件节点**（`wp.capture_if` / `wp.capture_while`）把动态 DCD 刷新塞进全 GPU 驻留循环；`fused.py` 手写 4 阶段 FP16 Triton 融合核（预折叠 LN + `2³²` 定点 `int64 atomic_add`）；`solver.py:95` 将抽象算子 `Π_s` 落实为 `log_scale ≤ log(0.5·γ·r_q)`；CUDA-graphed Muon+AdamW 把 RTX 4090 训练从论文 98 分钟压至 **48 分 47 秒**（9–10 GB 显存）；另查出 `breakdancing.yaml` 开启 `exclude_hand_contact: true`、图 32 碰撞+DAT 占 64.9%（网络前向仅 15.8%）、第 5 页 LaTeX 印误 `( hesubfigure) Dance`，以及正作为 `SolverNeDO` 集成进 Newton 物理引擎。

## PhysSkin（CVPR 2026 Highlight）读后要点

- 核心范式：将 Simplicits（SIGGRAPH 2024）的逐物体无网格神经蒙皮物理子空间升级为跨形状前馈自编码器——冻结 ShapeNet SDF 预训练的 Michelangelo 点云编码器（256×768），经可学习手柄查询与空间交叉注意力解码连续有符号蒙皮场，仅靠静态 3D 几何的体积积分点采样与 PISSL（线性弹性→Neo-Hookean 期望势能 + 在线 ℓ₂ 列归一化正交 + ConFIG 冲突梯度修正）自监督训练，无需人工绑骨或仿真轨迹即可零样本泛化至 Mesh、点云、NeRF 与 3DGS。
- 效率与评测盲区核查：表 3 显示顶点从 10K 增至 127K 时单步仅 12.26→13.74 ms（相对 FEM 快 6.5×–230.8×、相对 MPM 快 11.6×–18.3×），但全文缺失相对 FEM/MPM 的定量物理位移/势能精度误差，且未披露表 3 硬件与步长。更关键的是，表 1/2/4 的三项定量指标（`Ω_orth`、`κ_log`、`H_spec`）全由同一 Gram 矩阵 `ŴᵀŴ` 决定：有符号列正交（哪怕毫无物理意义的图 12 高频正交条纹）就能拿满分 `(0, 1, 1)`，而 RigNet / Anymate / Puppeteer / M-I-A 因非负单位分解骨骼在关节处必有正内积重叠，数学上不可能得满分；表 2 中只有同样有符号的逐物体 Simplicits 属真正同口径对比（0.2621→0.0098）。
- 官方仓库 `zju3dv/PhysSkin`（`243fb6a`，根目录无 LICENSE，不抄代码）实测差异：精确解析总参 **18,996,000（75.98 MB）** 与 LFS 发布的 `physskin_rignet_epoch150.pt`（76.01 MB）逐字节吻合，揭露四处论文未写或相反的实现——(1) 全仓**无 ONI 层**与 **`L_smooth` 损失**（仅 ConFIG 合并弹性 `0.1` 与正交 `1e6` 两路梯度，硬编码 `E=5e5, ν=0.45, V=0.5`）；(2) 比图 2 多出一级占参 18.7% 的 `point_shape_cross_attn`，且 `train_physskin.sh` 用 32 查询输出 16 学习通道 + **隐藏第 17 固定刚体通道**；(3) `forward()` 写死按点维 ℓ₂ 归一化使单点权重幅值随查询点数按 `1/√N` 缩放；(4) `process_data.sh` 采样 8,192 编码点 / 200k 表面点 / 64³ 网格（正文写 4,096 / 100k / 128³），RigNet 切分 2,163/269/270，且公开仓库仅含 K3D 手动拖拽 LBS 可视化，不含实时物理仿真器（归入 PhysStudio）、ShapeNet 权重或评测脚本。另有式 (3) 质量阵、式 (8) 方差维、式 (12) 谱范数（证毕实为 Frobenius 范数）三处公式记号笔误。

## DAT（Divide and Truncate）读后要点

- 核心思想与统一抽象：将既有离散碰撞信任域（Wu 等 2020、OGC 2025）重构为 **Isotropic-DAT**（球形安全区 `r_v < 0.5 d_min`，不看位移方向导致密接触阻尼与死锁），并提出方向感知的 **Planar-DAT**：利用已知试探位移 ΔX 在近邻凸图元最近点连线上放置自适应分割平面，两侧各占开半空间，仅截断法向逼近、完全放行远离与切向滑移；四面体防反转复用于同一顶点-对面半空间，刚体 Rodrigues 曲线弧由两阶段采样+二分+区间算术校验，动画体按无穷刚度分迭代渐进截断。
- GPU 工程与定量性能：按碰撞对并行 + `atomic_min` 更新顶点截断比，比按顶点遍历快 ~20×、比每顶点开 Block 归约快 2×；固定每 5 次迭代做一次 DCD（弃用 CPU 动态计数）以将整步捕获进单张 CUDA Graph。RTX PRO 6000 Blackwell 上 200 层布料（4M 顶点、7.84M 三角形、>20M 并发接触对）均步时仅 12.6 ms（8 Eff. FPS），10 场景中 6 个达 >60 FPS（最高 308 FPS）；表 1 全部 10 行有效 FPS 复算全中，6 组有对照场景单步仅比 Isotropic-DAT 贵 +8.3%–+15.4%（均值 +11.75%）；表 2 900 万位移上相对 Isotropic-DAT 均值保留 2.22× / 2.34×（尾部 157.6× / 178.2×），相对 Global CCD 265× / 289×（95%/99%/Max 触顶在 460× / 512× = 1/t_CCD）。
- 论文错印与公式核算：核出三处硬错印——式 (7)–(8) 半空间不等号整体颠倒且式 (8) 量词误印为 `∀t ∈ T`；式 (11)–(12) 分子与锚点颠倒（图 3c/d 与 Newton `place_dat_division_plane` L7828–7840 三方实证）；算法 2 第 9–11 行漏乘 `t_v` 且误用世界坐标 `||x_v||` 替代位移模长 `||Δx_v||`。另核出 §5.1 称多数实验 `r_c ≈ 0.2 mm` 与表 1 全 10 行 `1.0–5.0 mm` 差 5×–25×，图 16(b) 墙钟收敛在 ~22 ms 后 Isotropic-DAT 略微反超。
- NVIDIA Newton（`5546c53`，Apache-2.0）生产代码核查：默认松弛 `dat_conservative_bound_relaxation = 0.85`，额加 `[5%, 95%]` 限幅、`separation_eps = max(1e-6, 4·FLT_EPS·scale)` 死区带与 6/9 轴认证分离；软体自接触无严格分离面时 fail-open 放行而刚软 BVH fail-closed 锁零；软体固定接触缓冲（32/64）溢出静默丢弃；`rigid_soft_enable_dat` 与实验性 `rigid_soft_dat_use_interval_arithmetic` 均默认关闭（尚未接入四面体反转 DAT）；`example_vbd_dat_rigid_soft.py` RTX 6000 Ada 实测显示关闭 CUDA Graph 时 DAT 额外开销从 **+2.9%**（23.8→24.5 ms）暴涨至 **+38.2%**（35.9→49.6 ms）。

## Poke-Aurora 读后要点

- 榜单纠偏与 Robocurve 120 试真相：Poke-Aurora 不在港大 `robodojo-benchmark.com` 仿真/真机主榜上；其登顶的是独立机构 Robocurve 的双臂 YAM 真机榜 `RoboDojo-RC Tier 1`（18 系统全榜平均进度分 60.6% 排第 6、机器人模型第 1；端到端全通 34/120 = 28.3% 排第 5、单模型第 1）。独立统计核查：与 Dream-1（32/120 = 26.7%，Fisher p=0.885）及单模型 GPT-6.2 Astra（31/120 = 25.8%，p=0.772）统计分不开，且达峰均时 3.6 min 比 Dream-1（1.5 min）慢 2.4×（未入耗时前沿）；登上“$0.00 计费前沿”仅因非商预览不向用户收费；34 次全通中 29 次（85.3%）集中在叠碗（19/20）与放保险箱（10/20），盖笔帽与装倒水果均 0/20；全程 20,987 次调用中有 3,589 次（17%）因 IK 无解被跳过，18/120 试因 65 °C 电机过热提前终止。
- 核心方法与训练基建：审计 90 个开源集 / 30 本体淘汰 ~60% 劣质数据，三列自动标注覆盖 ~90%，以接触事件预测（CEA，仿 Ego4D STA）桥接人手与机械爪并收束多峰抓取歧义；以调制残差耦合（MRC：原生自注意独立 Softmax + 耦合分支独立 Softmax + 零初始化输入门控残差加回）替代朴素 MoT，提高视频-动作梯度余弦对齐度；并实证低随机度批“训练损失更低但真机暴跌”，将顺序解码与缓冲混批彻底解耦。
- 自测核查与 RoboAPI v0.5.0 合约：自测零样本 74.1%（对 Astra 56.7%、Dream-1 37.8%、π0.5 25.2%、MolmoAct2 18.6%）经五模型联立反解出隐含三类权重 `(32.6%, 38.9%, 28.5%)`（误差 ≤0.03 pp）；10%→100% 缩放（38.9%→74.1%）图注注明 8 点中 3 点为暂定值（provisional）；双臂 30 演示少样本 78.3%（141/180）vs π0.5 38.9%（70/180）全部精确为 `k/30`，其中剥香蕉（p=0.115）与折衣（p=0.103）单任务不显著。RoboAPI 文档披露单臂强绑定原生鱼眼畸变（640×360，严禁去畸变，输出 `[40, 8]`），双臂默认参考本体正是 `yam`（3×640×480、20 维 `rot6d`、默认派发切片 `[10, 42)` 前跳 10 步补偿云端延迟）。截至 2026-12-09 尚无 arXiv 论文、开源权重或骨干/参数量披露。

## Spirit v1.8 读后要点

- 缩放曲线与外推核算：动作预测 MSE 幂律指数绝对值从 v1.5 的 0.0278 升至 v1.8 的 0.0347（+24.82%，10× 数据增幅等价于 v1.5 的 17.71× ≈ 18×），500 h 优于 v1.5 的 5,000 h 并扩展至 100,000 h 未饱和；但“v1.5 需 220 万小时追平 v1.8 的 5,000 h”系 440× 外推，且极小指数导致等效小时对斜率/截距呈 36 次方级高度敏感，另离线 MSE 不等同闭环成功率且缺 v1.5 真机对照。
- 真机评测与口径：Moz1 零样本（66 未见场景、194×5 = 970 回合/模型）40.4%（95% Wilson CI [37.4%, 43.5%]）显著高于等量遥操适配后的 Xiaomi-Robotics-1（16.0%）与 π0.5（12.0%），少样本 62.2% vs 39.2% / 27.5%，但 10 万小时原生本体预训练暴露优势无法靠后置适配抹平；Franka 24 任务总分 66.2%（+15.2 pp）、OOD 52.9%（开源 Franka 占预训练 <1%），缺基线具名明细表；真实家庭 6 项长程任务全为定性视频。
- MIT 源码（`Spirit-AI-Tech/spirit-v1.8` commit `7eeaa12`）+ 双 Apache-2.0 HF 权重架构实测：官方博客几乎未写架构，实测总参数严格相等为 **5,321,724,056（5.322B BF16）** = Qwen3-VL-4B-Instruct（ViT+DeepStack 0.804B + 36L LLM 4.022B）+ **仅挂于后 18 层（L18–35，`layer_offset=18`）的 0.495B Headwise-Gated MoT 动作专家**（32 头标量 Sigmoid 门控 + AdaRMSNorm + `Beta(1.5,1)` 10 步欧拉流匹配，推理每步重噪未用填充维 `[20:32]`，无 stop-gradient 配 10–20× 分层学习率与反线性衰减）。
- 双检查点合约差异与开源边界：Moz1 用 `chunk=60`、`use_state=true`（文本 256 档 + 连续 token 双编）、`global` delta、360×480 俯仰校正；Franka 改 `chunk=16`、`use_state=false`（仅文本状态且掩全 XYZ）、`rotary` delta、240×320，并在 `frankarobot/processing.py` 填入 X 轴镜像假右臂。`config.json` 暴露内部 1:10 多模态联合训练与 FAST 2048 退役，但 10 万小时数据、uDAS 硬件、95% 自动质检、数据飞轮与混合配比优化器均未开源。

## Nemotron-Cascade 2 读后要点

- 架构（论文未写，HF `config.json` 实测）与 SFT：基于 `Nemotron-3-Nano-30B-A3B-Base`（`NemotronHForCausalLM`，52 层 = 23 Mamba-2 + 23 ReLU² MoE [128E top-6 + 1S] + 6 GQA [32Q/2KV]），精确总参 **31.58B**（31,577,937,344）、激活 **3.58B**（非嵌入 2.88B）。单阶段 256K 打包 SFT 训 33,000 步（553.6B token、~26.6M 样本），深度蒸馏自 DeepSeek-V3.2/Speciale、GPT-OSS-120B、Qwen3-235B 与 Qwen3-Coder-480B（核出 §3.2 三处子源加总矛盾：372K vs 630K、816K vs 810K、490K vs 486K）。
- 八阶段 Cascade RL + MOPD：顺序推进 `IF-RL → Multi-domain RL → MOPD → RLHF → Long-ctx RL → Code RL → Agentless SWE RL → Agentic SWE RL`。MOPD 对学生自采样轨迹用三内部教师（SFT 数学、RLHF 分支、IF+MD）做逐 token 逆向 KL 稠密蒸馏与 `[0.5, 2.0]` 截断重要性加权，仅 52 步在 ArenaHard v2 压过 160 步 RLHF（85.5 vs 80.7）。
- 强弱两极分化与竞赛金牌边界：在 25 项不含 TIR 同口径基准上对 Qwen3.5-35B-A3B 赢 9 输 16——数学（AIME25 92.4/98.6 TIR、HMMT 94.6）、竞赛编程（LCB v6 87.2/88.4、Codeforces 2320/2345 ELO）、对齐（ArenaHard v2 83.5、IFBench 82.9）与 NIAH@1M（99.0）领先，但全部知识 STEM、长文推理（AA-LCR / LongBench v2）、多语言与 Agentic（SWE / τ²-Bench / Terminal Bench）落后 3–22 分。三枚 2025 金牌依赖大规模测试时计算（IMO 128×64×8 轮且 P2 因超长坐标解改由 LLM 判 7/7 刚好踩 35 分线；IOI 2,000 次；ICPC 1,000 次）。
- 逐项核查发现：arXiv 登记 CC BY 4.0 与 PDF 首页 `© 2026 NVIDIA` 冲突；式 (1) 漏印 `log π_θ`；正文与表 8/9 存在四处超参冲突（MOPD LR 2e-6 vs 3e-6、RLHF 步数 ~30 vs 25、两处 overlong filtering 反转）且表 10 缺 SWE 步数；表 4 Agentless RL 后 SWE Verified 已达 50.8%，终版表 1 反降 50.2%；附录 A 披露 HLE `\boxed{}` +6–7 分与 τ²-Bench 保留思维 +3–5 分；HF 2026-07-09 更新 vLLM 须换用 `nano_v3` 推理器。

## HuScale 读后要点

- 任务级缩放范式：把人形移动操作数据扩展的基本单位从“单条演示轨迹”抬升为“可组合任务”。先由人类操作员（均 7.3 min/技能）或 GPT6 Astra（1.87 h 批量标定 37 资产 41 技能，2.74 min/技能）在 Viser 中标定物体相对原子技能，再经任务编排器实例化到随机场景，通过 A* + 预训练 SONIC 步行先验与 50 Hz 在线全身 IK 合成参考，由冻结的共享全身跟踪器在 MuJoCo 中闭环执行并验真，单张 RTX 4090 (48 GB) 达 683 轨/h（8.62 运动 h/h，50 条 4.4 min，比端到端 GPT6 Astra 快 73.8×）。
- KeypointVLA 与混合目标监督：冻结 VLM（GR00T / π0.5 / ψ0）后接共用 GR00T 动作专家 + 6-token 时空注意力解码器 + 三路流匹配头，预测 62 维相机 XY/yaw 坐标系下的 6 身体关键点 SE(3) + 6 腕 + 14 指轨迹。受 Self-Forcing 启发，训练期注入模型自身前序动作块并以“前 15 步固定 RTC 前缀 + 中 15 步线性/SO(3) 混合拉回 + 后 15 步纯真值 + 一/二阶导数损失”监督，把闭环物理误差从 GT-only 7.64 cm†（另含 10/50 = 20% >250 cm 跑飞！）压到 2.75 cm（0 跑飞）。
- 评测与核对发现：12,000 条仿真语料（6×2,000）上 GR00T 六任务均分 69.8%（377/540，全部 18 格均为 1/90 精确倍数）、π0.5 55.6%（T5 抽屉 64.4% 反超）、ψ0 47.2%，但未拆出“25 分布内 vs 5 超范围”场景得分；200 演示预算下 KeypointVLA（78.1%）在 T1/T2/T6 大幅领先转换后的 GR00T+SONIC（24.8%–50.4%），且 T2 在 200 演示（95.6%）反高于 2,000 演示六任务联合（90.0%）；真机 Unitree G1 零样本 19/30 = 63.3%（R1 8/10、R2 7/10、R3 4/10），n=10 下 Wilson 区间极宽，且因省去阶段间等在线 IK 求解而比真机采集器快 33%–47%。
- 仓库核查（`GuanyuCai-SJTU/Huscale` 提交 `08b3c35`，CC BY-NC 4.0，严格不抄代码）：已完整开源前半段数据引擎（Viser 标定、6 任务配方、ONNX 跟踪器推理、MuJoCo + Warp CUDA-IK 采集与本地 320×320 RGB 导出），但路线图后 6 项（KeypointVLA、12K 数据集、Isaac Sim 视觉增强、跟踪器训练、GPT6 Astra 管线与真机栈）尚未开源；且核出两处关键规格差异——开源 `model_14490.onnx.abi.json` 合约为 **60 步 / 0.4 s / 2.5 Hz**（论文 §3.2 写 45 步 / 0.3 s / 3.33 Hz），`config.yaml` 显露 HumanoidVerse + `amp_obs: 4010`（论文仅提 SuperMimic 风格目标）；T1–T6 抓取物体全为单一潘婷瓶，48 GB 4090 为非标显存规格。

## Crashtral 读后要点

- 架构与物理归纳偏置：Armadillo 放弃散点而以有限元单元为基本输入，沿零件测地线递归二分切成连续块（≤128 单元/块），百万单元压缩至约 10k token；6 类连接件（焊点/螺栓/结构胶/铰链/弹簧/刚体）通过交叉注意力耦合；解码器按 FE 物理层级拆成零件刚体运动 + 分块平滑刚体修正 + 30 系数二次弯曲 + 0.1× 节点残差，并以 LIIF 四邻块局域解码输出应力与等效塑性应变。
- 55K 语料核算与缩放律：10 款 CCSA/NHTSA 车型衍生 55,049 场 56.3 km/h 全宽刚性壁碰撞（1.5 PB / 2.7T 节点帧 / 1,203 万 CPU 核时，均 219 核时/场）；仅 303 场（0.55%）11.56M 节点细网格吃掉 230 万核时（总算力 19.1%，单场 7,600 核时 = 粗网 35.7×）。单车 Muennighoff 缩放拟合显示位移由唯一场数主导（R*=1.4, β=0.96），而塑性应变与应力持续受益于多轮遍历与模型容量（R*=11.3 / 15.2）；8 车联合训练从 S（29M 全输专才）→ M（358M 位移追平）→ L（1.48B 全面反超 8 个单车专才：位移 +2.7%、应变 +4.8%、应力 +0.5%），Elo 随预训练车型数单调升至 1504（269,179 局）。
- 工业可行性与边界核对：4 张 H200 5 分钟推完 4,000 万节点 40 帧；LoRA r=64 + 50% 回放在 12M 细网格（≥18×）与未见车型（6.8–27×）大幅省仿真且旧车遗忘仅 +0.8%–1.3%（去回放暴涨至 41.24 mm = 4.85×，全参微调 +30.7%）；128 场测试 OLC MAE 0.56 g（R²=0.96），侵入 MAE 2.1–5.2 mm。独立核对指出：零样本误差仍高达 67.5–106.2 mm 尚不可直用，定位是高效微调底座；100 场微调后塑性应变相对 L2 仍为 0.41–0.67；仅覆盖单一正面工况与燃油老车型，缩放拟合对 43/109 位移点做单调包络替换并剔除 SUV 1 应变；Mistral 博客确认开放权重将于 2027 年 1 月登 Hugging Face，目前尚未公开。

## SageVLA-A2 读后要点

- 核心范式：把机器人学习从短视界模仿拉回基础模型原生序列建模。在单个 `Qwen3.5-4B`（24 层 Gated DeltaNet + 8 层 Full Attention）内以 266,520 统一词表联合建模 32 帧历史视频、`Memory → Scene → Subtask` 文本推理、冻结 16,384 码本 IBQ 离散未来图与 2,048 词元 FAST 离散动作，按 1:1 交替训练 IDM（先想未来图再出动作）与 FDM（先出动作再预判未来图）；仅用 825M 轻量流匹配专家做实时连续读出，全程无知识隔离、Muon 优化器 200 卡单阶段联合训练 26 万步（批 1,600）。
- 数据与重加权核算：9 源实算 2,082,279 轨迹 / 1,716.9M 帧 / 17,657 小时（文中记 2.1M / 1.7B / ~18,000 h），多模态 QA 实为 3,032K（批内 7:1）。两级分组采样对较小真机源强力提权：含测试本体 ARX-ACONE/LIFT2 的 `InternVLA-real` 帧占比 3.27% 却分得 12% 预算（3.67×），Galaxea 3.43×、DROID 3.11×；三大 UMI 源占轨迹 52.9% 却压缩至 27% 预算。
- 真机零样本与“语义 vs 反应”分化：单检查点四任务均值 80.7%（关推理跌至 54.3%）；开启文本推理对三明治（+60.0 pp）、抓物（+38.1 pp）与叠杯（+16.7 pp）增益巨大，但对连续反应式倾倒反而下降 −8.9 pp（91.1% → 82.2%）。需注意对比基线 π0.5 与 OpenWAM 仅在 600 h 的 `InternVLA-real` 上追加 200k 步，预训练暴露与步级推理标注均不对等；部署教程亦要求指令中显式写明左右臂与步骤。
- 仿真基准与延迟归因：X2Real 三赛道 SR 均第一（桌面推理 DAG 分 77.66 略低于 Wall-OSS-preview 的 79.91）；RoboDojo 26.52 / 32.31，Memory 维 58.67 居首而 Open 维仅 2.00（表 4 未收入同期站内主榜 WALL-OSS-1.0-lite 34.97 / 42.59）；WET-OP Bench（托管在同团队域名）6 项零样本任务完整成功率仅 2.5%（进度分 22.8）。RTX 5090 开/关推理延迟 764.5 vs 128.58 ms（5.95×），代码核查（`deploy/infer_sagevla_a2.py` L910）证实 Prefill 差 2.31× 源自仅无推理路径捕获 `PrefixGraph` CUDA Graph。
- 仓库核查（`Sage-PhysicalAI/SageVLA-A-series` 提交 `f52d225`，CC BY-NC-SA 4.0）：已开源预训练/微调/部署代码及 5 组 HF 权重；但 3M 多模态 QA 协同语料、`<ctx_demo>` 视觉跟随接线与 RoboDojo / WET-OP 评测微调脚本尚未释放；表 7 动力学消融仅在 2B 无专家版完成，图 13 外接 27B/125B VLM（n=50）仅达边际显著（p=0.357 / 0.0538）。

## BennuFork 读后要点

- 思路：把算力从推理期挪到开发期。每个 RoboDojo 任务一个长期编码代理会话（主干），卡住时分出新会话（分芽），任务书要求把主干的“物理极限”“够不着”之类结论当假设重新检验；每个新行为放在默认关闭的开关后面，起始配置与主干逐字节相同。
- 裁判：每轮开始前写好保留布局、重复次数和规则；候选与基线在同一窗口交错、同一顺序、各跑 3 次，Δ ≥ 3 且没有布局少 2 次及以上才嫁接，再在留出布局上以 Δ ≥ 2 确认。动机是实测噪声：同代码第 0 步 36%–94% 像素不同，四次重复批均分 10 / 43 / 100 / 10，存档基线 3/4 而同跑 0/4。
- 规模与结果：12 轮（图上是 pilot + R3–R12）147 个分芽，嫁接 31、拒绝 56；16,942 个批次、18 天、最多 32 张 GPU。产物按指令路由到 43 个程序，本地只跑微调的 DA3 多视角度量深度（ft7，头部 1.42 mm）和 SAM 2.1 / SAM 3。seed-2 自测 86.4 / 81.0%（官方第一 Q0-Preview 74.2 / 68.9%），记忆组持平，泛化最弱（75.9），扫方块 20% / 8%。
- 核算与仓库核查（3b8125e）：§4 称仅推 T 按干净/杂乱拆分两个程序，但论文图 15 已拆分 2 项、仓库 `capability_memory.json` 实为 3 项（叠衣、推 T、挂杯子）；“0 次调用”背后是本地 9.38 GB 感知权重、7 套 Python 环境（~25 GB）与至多 27 GB 显存，且 `ft7` 衍生自 CC BY-NC 4.0 限于非商业用途；深度飞轮 `ft3→ft4` 吃掉 73%–96% 降幅后进入平台期；附录 D 总分实为 86.348（应舍为 86.3），按 2,100 回合直算 SR 79.5%，泛化 12 项随机平均仅降 −5.67 pp 但高度分化（排最大数 −20 pp、挂杯子 −16 pp）。
- 门槛强度：独立二项模型下，零效果候选通过式 (1) 的概率约 12%–18%，真实 +10 个百分点只有 37%–54% 通过；门槛主要防布局退化和开发布局过拟合。
- 口径与规则：§2 说 GO-3 Nano、WorldScape 是学习式策略，图 2b 标 AGENT，本站 WALL-OSS-0.5 页 11-24 的主榜记录（WALL 42.59 第一）支持图 2b。按任务路由与主榜“同一检查点”规则冲突，SUBMISSION.md 按 Agent 赛道给出 85.96 / 80.40%（不含开放）；开发期用了仿真真值和仿真 RGB-D，是否符合 Agent 赛道“只用官方示范数据”由榜单方判断。
- 没报告的：编码代理用的哪个模型、多少 token；真机 3 个任务只有首末帧，没有成功率；自我改进框架和迭代日志还没发布。

## RoboUniverse-10K 读后要点

- 范式定位：把通用视觉-代码代理接入 Harbor 隔离容器沙盒，在 Isaac Sim 里通过受限感知/控制工具零样本自主规划、调试并完成操作任务；自动 Real2Sim + 多轮视觉/物理 QA 管线将真实示教视频规模化转为 10,807 个任务环境（单臂 Franka 4,132 + 双臂 AgileX 6,675）。
- 主评测（RoboUniverse-Verified，500 题 = 单臂 200 + 双臂 300）全部 104 格数字均可精确反推回整数成功题数，加权求和严格等于报告总分：前沿阵营 GPT-6.2 Astra（85.8%，429/500）、Claude Opus 5.5（76.8%）、GPT-6 Astra（54.6%）、GPT-6.1 Sol（49.4%）与开源阵营（最高 DeepSeek V4.1 Flash 仅 10.0%）之间存在约 39 个百分点断层。
- 单双臂剪刀差：四个前沿模型在双臂子集上得分反高于单臂（例如 GPT-6.1 Sol 52.7% 对 44.5%），而弱模型与 SFT 后的 RoboUniverse-35B-A3B 在双臂急剧滑坡（40.5% → 8.3%）；后者固定视觉编码器与对齐层，冻结了 3D 空间感知上限。
- SFT 增益与边界：用 GPT-6 Astra（Medium）生成的约 17K 条轨迹（0.79B token，约 46.5k token/条，1,500 H100 小时，256k 上下文）蒸馏 Qwen3.6-35B-A3B，总成功率由 0.8% 跃升至 21.2%，超过全部 7 个更大型开源模型；但全文只做了离线 SFT，尚未给出在线 RLVR 结果。
- 方法核查：GPT 家族跑 Codex、其余模型跑 Claude Code，且推理强度混合（max/xhigh/high），存在 harness 混杂；单臂 Verified 200 题 100% 来自 DROID，且 Verified 相对全量分布显著上采样柔性体与复合难任务；绕过检测 5/304 对应约 2,667 局（小于 7×500），疑似仅覆盖部分弱模型；外部基准（LIBERO-MAX、RoboCasa、RoboTwin 2.0）与真机 Franka 白板绘字仅作定性存在性展示。
- 开源与对照：论文为 CC BY 4.0（裁切全部 13 张原图）；官方仓库 Einsia/RoboUniverse-10K（Apache-2.0，提交 532745c）、HF 数据集与 RoboUniverse-35B-A3B 权重均已公开；页内附与 Real2Worlds2Real、GPT-6-Astra 具身评测的三篇横向对照表。

## B-IPC 读后要点

- 原则“共享结构，不共享决策”：模板（网格连接、BSR 模式、BVH 结构、MAS 层级）只存一份；位置、海森数值、接触因子、牛顿/线搜索/PCG 标量、CCD 上限、时钟都归环境，地址 i·B + e。四条规则 R0–R3 保证精确算术下批不变（命题 4.1）。
- 加速可以拆开相乘：牛顿少 1.55× / 1.9× / 1.65×，布料每次牛顿的 PCG 再少 1.34×，每次环境-PCG 迭代便宜 5.4× / 3.9× / 2.9×，乘起来 8.4 / 9.9 / 4.8，和报告的 8.4 / 10.0 / 4.9 对得上。大头是“变便宜”。
- 只给 CGQIPC 加按环境停止只快 1.05–1.20×；平铺场景里 MAS 子域跨环境，本身就让环境轨迹依赖邻居。
- 式 (4) 的 ρ 在 B★ 是 3.1–8.4，refill 实测只快 1.21–1.67×：lockstep 尾部轮次只花满轮的 1–5%。周期接触基准上随机相位时 refill 快 2.3–2.5×，同步时反而慢 2–8%。
- 环境下标放最外层慢 1.29×，慢在组装、簇矩阵组装、碰撞粗检测（1.7–2.1×），PCG 不慢。
- 批不变性在默认构建下是统计等价（末态差和重跑一次一样大），逐位相同的确定性模式吞吐 0.571×。
- 不占优：单环境 49,152 自由度时 1.0×，LeHome 衣物 CGQIPC 快 1.05×，落布 1.8×；视觉 π0 策略渲染和推理占 75%，端到端只 1.8×。
- 主基线 CGQIPC 是 Genesis AI 内部实现，B-IPC 和场景都未发布；独立锚点是 libuipc（8.2× / 7.3×）。图 7 重画的读数（B = 1 的 284 / 285、B★ 的 35,859 等）和正文、附录全部一致。

## GPT-6-Astra 具身评测 读后要点

- 协议两条：每个任务先让模型读训练集示范、写一个冻结的知识包（任务指南、动作参考、视觉参考、辅助代码、检查与恢复、元数据六类）；步数上限放宽到 10 倍，同一回合接着跑。权重始终不变。
- 图 1 是 10× 成绩对基线的 1× 成绩。按 1× 截断比，12 个里 9 个领先，Bench2Dex 持平（25.6 对 25.5），RoboDojo 直接控制 27.6 低于代理式最好的 31.4；表 2 里 RoboDojo 的 54.2 是另一套配置（ICL + VLA 闭环）。
- 表 2 图注说 1× 单独跑，但 LIBERO、RoboDojo、DexJoCo、Bench2Dex 的附录都写的是同一回合在 1× 处截断；只有 SIMPLE 和导航两列数字不同。
- 样本量：RoboDojo 每任务 5 次（基线 50），Bench2Dex 3 次（78 对 1,300），DexJoCo 55 回合，BEHAVIOR 每任务 1 次（37/100，区间 28–47，仍明显领先 14.8）。SIMPLE 的 98.8 只是 Matched-8 的 80 回合；LHPR-VLN 从 205 筛到 114，FantasyVLN 的 2.44% = 5/205 像是全集上的数（推断）。
- 导航的 10× 只重跑 1× 失败的回合、保留较好的那次，更像第二次机会（推断）。
- 表 13 每个配置 126 回合：基线成功 20 回合，方向式命令 23，自适应块 26，关节角 11；动作表示和分块的差别在这个样本量下分不出来，ICL、ICL + 闭环和“开环更差”站得住。动作接口更有力的证据是 BEHAVIOR 上关节空间 1% → 末端位姿 37%。自适应块比基线少用 55% token；表 13 的 ICL token 9.57M 和表 5 的 12.04–12.47M 对不上。
- 成本按论文的 1M token ≈ 1 美元：RoboDojo 10× 每回合约 39 美元、3.6 小时；1× 的 55 分钟计算对应 8–76 秒的指令运动。
- 真机每任务约 3 次，单任务成功率几乎没有统计意义；合计看刚体抓放 17/18，插插头 0/11。主动视觉（用空闲手臂的腕部相机看瓶口）是最有意思的观察。

## 扩散与流匹配 读后要点

- 两者都是“学一个去噪方向，再从噪声走 K 小步”。扩散（DDPM/DDIM）网络预测噪声 ε，流匹配网络预测直线插值的速度 x₁ − x₀；在 x = a·数据 + b·ε 这一族里可以互相换算，区别在调度、损失权重和采样器。
- 网络学到的都是条件均值。回归在观测条件下一步取平均，多峰被混成一种错的；扩散和流匹配在带噪点附近一步步局部取平均，最后落在一个峰上。关键是网络以带噪点 xₜ 为条件，而 xₜ 是从某条示范混出来的；一维两峰时 E[x₀|xₜ] = tanh(a·xₜ/b²)。K = 1 时退化成回归（动画 1、3、6 可验证）。
- DDPM 和 DDIM 训练相同、网络相同，只是采样器不同：DDIM 论文式 (12)(16)，η = 0 沿用原噪声（确定性，ODE），η = 1 每步部分换成新噪声（等于 DDPM）。DDIM 表 1 CIFAR10 10 步 FID：13.36 对 41.07；1000 步时 σ̂ 3.17 最好。
- DDPM、流匹配是训练方法（怎么加噪、学什么目标），不是网络结构；网络只需输出与带噪输入同形状、并读入噪声级 t 和观测 c。DDIM 是采样器；DDIM 一步等于在 x/a、b/a 坐标上走 Euler，直线调度下和流匹配的 Euler 是同一公式。训练时每条样本各抽一个 t 和一份噪声，只做一次前向反向，不跑去噪链。DDPM CIFAR10：U-Net 35.7M、batch 128、80 万步；Octo：3 层 MLP 头（256）、batch 2048、30 万步；π0 动作专家约 3 亿参数。
- DDPM 原文网络（官方代码 hojonathanho/diffusion 1e0dceb）：CIFAR10 U-Net，ch=128、ch_mult=(1,2,2,2)、每层 2 个残差块、16×16 和中间 4×4 有自注意力（附录 B 只提 16×16）、t 正弦编码→512 维加进全部 22 个残差块、无条件输入；按代码逐层数参数 35,746,307，与论文 35.7M 一致。
- 直线调度下 Euler 一步就是 DDIM 一步；“流匹配走直线”说的是训练时的条件路径，推理时的边际路径是弯的、不相交。
- Diffusion Policy：训练 100 级、DDIM 推理，正文说 10 步，表 7 真机写 16 步；Tp = 16、Ta = 8、To = 2。Octo：DDPM 余弦调度 20 级。π0：H = 50，10 步 Euler，20 Hz 执行 16 步、50 Hz 执行 25 步；论文 τ = 1 是数据，openpi 代码 t = 1 是噪声，两者等价；τ 采样 E[τ] = 0.3996。
- 动画用高斯混合的解析最优去噪器代替网络，只演示机制。

## PF-FLIP 读后要点

- 核心想法很简单：水和空气都撒 FLIP 粒子，溅射时累加的质量就是密度；水比空气重 1000 倍，粒子噪声盖不住两相差别，按式 (7) 压缩截断就是相场，不需要水平集或 VOF。
- 式 (7) 的 log 底没写；按自然对数，空气门槛是满水密度的 0.69%，α_φ = 1 时原始密度到满水的 25.7% 就算“水”。
- 式 (12) 按字面会多加 (1 − α)Δu，应是 α(u_old + IΔu) + (1 − α)Iu（推断漏括号）。式 (13) 的“按相黏性”实际是数值黏性，大坝例子约为真实水的 2800 倍。
- 随机粗化（删掉 7/8 粒子）只在期望上守质量，8 个粒子全删的概率 34%。
- 图 17 按矢量读数：PCG 迭代 1500 → 91 → 22 → 7，每步 310 → 81 → 19 → 6.4 秒；第一档时间只降 3.8 倍。
- 只开源了 MSBG 数据结构（Apache-2.0，commit 655038d），没有求解器；头文件里有可压缩空气、风速剖面等论文没提的配置字段。
- 我们的 Taichi 单相 FLIP（仓库外 WorldModelTest/flip-wave）对应论文图 2 的中列：卷浪和空腔能做，空气尾流和雾云做不出来。

## Real2Worlds2Real 读后要点

- 框架是“代理 + 工具 + 分层技能”：核心原则、任务工作流、专项技能是内置的，代理自己写的个人技能单独存，下个任务可读。建世界和练策略两段都靠渲染比对和仿真回放来修正。
- 真机表 1(a) 只建了数字孪生，标题里的“一族世界”和视频物理标定都没在真机实验出场；表亲的作用只在 Stack Cups 的扩展曲线上出现，且没写是仿真还是真机评测。
- 每格 30 次：和“真机训练”逐任务 Fisher 检验都不显著（合计 137 对 127/150，p ≈ 0.11）；和 ASPIRE 只有 Cup 显著，Nut 22 对 19 分不开。
- 表 3 的 4.2% 来自带仿真的闭环辨识，Claude Opus 5.5、Qwen3-VL 是单次看视频猜，且各方法覆盖的任务不同。
- 技能复用：切柠檬 token 28.1M → 21.6M → 17.9M → 13.9M（中间两档读图），单次运行；LIBERO-Pro Long 52.9% → 82.2%，不挑程序的平均 44.1% → 69.1% 更公平；和 π0.5 ≤ 8% 比的是写程序的代理对端到端 VLA。

## FabricBench 读后要点

- 核心贡献是接触模型：三角形级 SDF 检测管释放和不穿透，双向耦合管负载传递，锚定库仑摩擦让持握不用夸大摩擦系数。表 2b：附着–分离让同一个 DP 检查点从 19/50 降到 9/50。
- 泛化实验一次只改一个因素：构型（C0–C2）比外观伤害大得多，展平 T 恤 C2 只剩 6–14%；但丝巾 C2 是“丢下来”、T 恤 C2 是“深折”，两者不可横比。
- 真机只部署了 π0.5，ρ = 0.94 说明任务难度排序一致，不说明策略排序一致；真机每格 20 次，中间四个任务分不开。
- 附录 H 的基线数字和 RGBench 表 5 逐个一致，但没列同团队闭源的 GarmentDynamics（平均 0.030，本文 0.054）。
- “官方配置”不官方：π0.5 批量 8 × 3 万步，样本是 openpi 默认的四分之一；各策略样本数最多差 2.7 倍。1 万件资产评测只用了 3 件模板。

## VLA、世界模型与触觉（自变量 WALL 三篇 + Sharpa 三篇 + ∇Mimic，2026-11-23）读后要点

- **WALL-OSS 不是世界模型**：原版和 0.5 都是 VLA，1.0 目前只有模型卡（Qwen3.5 底座的 VLA）。同公司的世界模型是 WALL-SS，两条线只有引用关系。
- **WALL-SS**：观测与动作交错、按尺度由粗到细生成、远处历史按尺度压缩；评估数字能复算，但代码和超参都没公开。
- **CraftNet 没有论文**：公告原话 CraftNet = System 0 + System 1，System 2 是外接开源 VLM。WM-Craftnet 和 FTP-1 是 Sharpa 相关的正式论文，但都没提 System 0/1/2。
- **几篇摘要的百分比都是百分点**（Wall-OSS-0.5 的 17.5、FTP-1 的 17.2 和 31），读数字时注意。
- **∇Mimic** 回答“仿真器可微时还要不要世界模型”：直接穿过打了补丁的 MuJoCo Warp 求梯度；效率倍数要看 GPU 和口径。

## 可微物理两篇（Siwei Chen 等，2026-11-21）读后要点

- 两篇都是 ICLR 2023，都用 JAX：DiffMimic 用 Brax 刚体仿真，DaXBench 自己写了 MPM（水、绳）和质点-弹簧（布料）。都不是有限元，也不是高斯。
- **DiffMimic**：动作模仿变成状态匹配，梯度穿过整段可微仿真；Demonstration Replay 在偏离超过阈值时换回参考状态，代码里这一步同时截断了梯度。发布代码是附录 H 的随机起点变体，配置和论文正文不同。
- **DaXBench**：基准的价值在统一的可微环境；数字要小心：表 4 和学习曲线终点对不上，可微 RL 的优势只在少数任务上成立；发布的 SHAC 和 SHAC 原文不一样。
- 和 SHAC、SuperMimic 连起来看：DiffMimic 是“整段 BPTT + 截断重置”，SHAC 是“短窗口 + 评论家”，SuperMimic 是“不要可微仿真器，学世界模型再做短窗口 BPTT”。

## 人形行走三篇（2026-11-20）读后要点

- 三篇都来自 Amazon FAR，都基于 holosoma，代码都是 Apache-2.0，是目前“能自己从头训”的人形行走工作里最完整的一组。
- **15 分钟（FastSAC）**：门槛最低，一张消费级卡就能复现行走；但论文和代码有多处出入（目标 Q、演员更新频率、优化器、更新次数），FastTD3 的实现不在 holosoma 里。
- **RPL**：分地形专家 + 多路深度蒸馏；“5×”渲染加速要看相机数；混合 DAgger+RL 的第 4.5 节用发布的代码复现不了；训练后端仍是 IsaacGym。
- **PHP**：motion matching 生成参考轨迹是关键；论文的环境数、高度扫描范围、学生迭代数都和代码默认不同，复现时以作者在 issue 里的说明为准。
- 三篇的训练时间都不能直接和 SuperMimic 的 GPU 小时相比：任务、硬件和成功判据都不一样。

## Mundo 读后要点

- 分工清楚：代理和代码管“发生了什么”，视频扩散管“看起来像什么”，所以能改一个数重算，也能输出接触力和轨迹。
- 所有能力都只有演示，没有新视角指标、对比实验或机器人策略结果。
- 页面公开的数据自洽：弹跳高度比等于 e²，苹果时间线和伪代码一致，初始框到最终代理体现了博客说的漏检和标签修正。
- 物理目前局限在刚体框加脚本；布料那段是录像；物理参数的来源只有一句话。
- 渲染慢：8 张 A800 约 1.5 帧/秒；底座是 33B 的 MiniMax-H3 Ref2VA。

## RGBench 读后要点

- 这是评测布料模拟器的基准，不是评测策略的基准：grasp、fling、fold 都是回放录下的轨迹。
- 表 4、表 5 和公开 CSV 逐格一致，可以放心引用；附录 C 的文字不可信（fold 一段把 CDs2r 均值当成了 CDr2s 基线）。
- “快 3 倍”是对 Isaac Sim 在最有利于它的 40k 顶点处的倍数，论文没给硬件。
- 表 1 只有“本文”一列是新跑的，两个基线照抄 BCM；动态任务的优势在一个标准差内。
- GarmentDynamics 闭源，“本文”一列无法复现；公开基线代码把测得的刚度原样填进参数。

## PhysTwin 读后要点

- 物体是弹簧-质点系统，按半径和最大近邻数连弹簧；外观是 3D 高斯，跟着质点做 LBS。
- 参数分两段辨识：先用 CMA-ES 调十几个全局参数（含阻尼），再穿过可微模拟器逐根调弹簧刚度。
- 代码的积分是半隐式欧拉，弹簧力和应变成正比，子步 667；这些细节 Real-to-Sim 评测原样继承。
- “未来预测”是同一段视频的后 30% 帧，不是新的交互。
- “实时”和数据效率都没有给出具体数字。

## Real-to-Sim 评测 读后要点

- 外观靠 3DGS 加 ICP 对齐和颜色对齐，动力学靠 PhysTwin 弹簧-质点孪生，抓取只靠摩擦和力阈值。
- 三个任务、四种策略、多个检查点：r = 0.944 / 0.901 / 0.915；IsaacLab 只有 0.237 / 0.649，玩具任务做不了。
- 图 3、9、10 能从矢量图精确读点：r 全部对上；MMRV 只有把 SIMPLER 官方函数的仿真、真机参数对调才对上，按 SIMPLER 原定义 IsaacLab 绳子一格是 0.480，不是“低”。
- 每个检查点只有 16–27 次试验，单点误差约 ±0.2，结论靠的是整体相关性。
- 代码开源（MIT），但颜色对齐、LBS、抓取判据的细节和论文文字不完全一样。

## MaskedMimic 读后要点

- 遮挡要跨帧保持；不保持时坐椅子成功率掉到 0%。
- 残差先验让先验均值在 KL 项里抵消，先验均值只能从动作损失学。
- “A2C”是原文说法，公开代码默认是 PPO。
- 和 PULSE 的对比很可能不是同一测试集：成功率都是 k/1776，不是 k/138。
- 公开的 V1 代码没有加上 KL 项，两天后的提交修好了。

## PhysicsVAE 读后要点

- SuperMimic 说的“一步一致性项”就是式 (1) 的 α 项：梯度穿过一个用专家数据预训后冻结的仿真层，只展开一步。
- PhysicsVAE 也有世界模型，但离线学、冻结、不参与下游训练，这是它和 ControlVAE、SuperMimic 的区别。
- α 在表 1、图 9、代码三处不一致；复现从 1e-3 起。
- “倒地前坚持时间约长三倍”，按图 9 读只有 1.5–2.4 倍。
- 帮手分支把每个关节的改动限在 σ 弧度以内，σ 决定自然和适应之间的取舍。

## NPMP 读后要点

- 三段串行：SVG(0)+Retrace 训专家 → 离线监督压缩 → SVG(0)+Retrace 训高层；SuperMimic 表 1 概括准确。
- 压缩有损：最好配置的中位相对表现训练 0.739、测试 0.707。
- LFPC 只用 1 条轨迹加雅可比，单技能上接近几百条 BC。
- AR(1) 先验和适中的 β 都重要；β 过大过小都变差。
- 复用时 β = 0.46 最好、0.001 最差，正则不是越强越好。

## BeyondMimic 读后要点

- 跟踪设定（奖励表、终止、域随机化、低增益 PD）被 SONIC、SuperMimic 和 mjlab 沿用最多，但论文文字、旧仓库、mjlab 三处数值不完全一样，引用时要说清是哪一处。
- 倾斜终止：论文写旋转误差 0.8 rad（约 46°），代码是重力 z 分量差 0.8（直立时约 78.5°）；SuperMimic 用的是代码版。
- SuperMimic 附录 A 声明的改动都属实，另有观测、摩擦写法、根部刚体三处不同没有注明。
- 潜空间扩散是 v4 才加的，v1–v3 是直接的状态加动作扩散。
- 任务代价只在推理时引导扩散，完全不进训练。

## PULSE 读后要点

- 三段式：PPO 老师 PHC+ → DAgger 式在线蒸馏（编码器、先验、解码器）→ 冻结解码器和先验，用 PPO 训下游。
- 消融影响最大的是“从先验均值出发的残差动作”：去掉后 VR 跟踪从 93.4% 掉到 18.1%。
- 蒸馏保住了成功率（测试集 134/138 对 137/138），但全局误差比老师大约 50%。
- 强调“在线”蒸馏，却没有和离线行为克隆比较。
- 附录的样本数（β 退火区间）和表 4、代码、图 4 都差约 10 倍。

## LATENT 读后要点

- 两个设计各补数据的一处缺陷：手腕不准就交给高层直接控制；不会组合技能就交给 RL，但用先验的 σ 圈住（潜动作屏障）。
- 潜动作屏障主要改善平滑度和力矩，成功率只多 1.6–5.1 个点。
- 仿真球场是标准场按 0.547 等比缩小的 13 m × 6 m，论文没写。
- 表 3 的两种划分在数值上互相矛盾；表 5 每格只有 4–11 次试验。
- SuperMimic 表 1 对它的概括准确，但看不出手腕直控这条路。

## GraspGen 读后要点

- D 学成功/失败，G 只回归噪声，D 的梯度不回 G，所以不是 GAN。
- On-Generator 的价值在于 D 见过生成器的碰撞错误：AUC 0.947 对离线 0.886。
- `cat_attn` 序列长为 1，注意力权重恒为 1；空间注意力在 PTv3 里。
- T=10 时平移 ᾱ 只到 0.927，训练从未覆盖推理起点 N(0,I)。
- 公开判别器脚本实际全是离线数据。

## SONIC 读后要点

- 放大的收益要看失败率：三轴分别降 3.2、5.3、3.0 倍；只做单轴实验，没有交叉。
- 通用 token 让换输入不必重训。
- 存活不等于跟上速度：命令 5 m/s，实际 2.07 m/s。
- 公布的默认模型解码器约 1018 万参数，不是 42M 结构。
- v4 正文的成功判据比 v1–v3、Data S1 和官方代码少了一项根朝向。

## PHC 读后要点

- 单网络学大动作库会边学边忘，图 7 的阶梯是直接证据。
- 消融最大一跳来自渐进训练（66.2 → 86.9）。
- 恢复靠屏蔽非根目标，退化成 point-goal。
- 代码的 composer 噪声加在权重上，Σwμ 不归一，和式 (5)(6) 不同。
- README 后来报单 primitive 99.9%（未验证）。

## MoConVQ 读后要点

- 残差量化用 4096 个码向量表示 512⁸ 种组合，离散索引因此能接 GPT 和 LLM。
- 解码器含仿真器，不可导；训练时换成世界模型，再用直通估计跨过量化。
- 相比 ControlVAE：无先验，编码器不看仿真状态，转向下游改用监督学习。
- 干净数据上连续 VAE 更准；图 17 里加噪声后带残差的 VQ 超过它。

## SuperDyno 读后要点

- 摘要说“几万段”，实际是 AMASS 的 11313 段，引言自己写“一万段”；SuperMimic 照抄了摘要。
- 配方几乎就是 SuperTrack 的：窗口 8 和 32、约 15 万样本的缓存、损失权重的调法都相同；新增的是速度积分、CSET、困难样本挖掘和 1024 个并行环境。
- 没有评论家，也没有 PPO；“结合监督学习和强化学习”指在 RL 式环境里采数据、用可导损失训策略。
- 样本效率的证据是图 4：到 90% 成功率至少差 3 倍，而且是下界。
- 表 1 的测试列混了 140 段和 138 段两个测试集；几张消融图之间也有对不上的地方。

## RWM-U 读后要点

- λ 可用区间窄：ANYmal D 上 u 差 8%，真实评估却是 0.43 对 0.90，选 λ 用了真实评估。
- 代码的 u 是跨 45 维求和的标准差，不是式 (4) 的方差。
- 代码默认损失的最优 σ 是 0，checkpoint 里 σ≈5.5e−5，图 3 贴零线不能说明环境随机性小。
- 真机 800K+200K 得 0.91±0.03，对在线无模型 0.88±0.01，区间重叠。

## DreamerV3 读后要点

- V3 演员不穿过世界模型反传，连续动作也用 Reinforce，和 SuperMimic 相反。
- 世界模型主要靠重建：去掉重建梯度终点 26，去掉奖励和价值梯度 94（读矢量图）。
- v1、v2、Nature 的控制基准和 β 都不同，引用要说明版本。
- free bits 的 1 nat 针对 32 个分类的 KL 之和。

## TD-MPC 读后要点

- TOLD 没有解码器，奖励和价值的梯度穿过 d 回到编码器。
- 动作来自每步一次 MPPI：537×5×6 = 16,110 次 d、R 调用，约 20 ms。
- π 不是最终控制器，只服务 TD 目标和规划采样。
- SuperMimic 只引用一句，没有做规划：目标函数形式相近，但它在训练时用梯度解 θ。
- 玩具实验（自设）：一致性损失不过滤干扰，挑任务信息的是奖励和价值项。

## DayDreamer 读后要点

- 算法基本是 DreamerV2，贡献在实验和解耦的 actor/learner 基础设施。
- 式 (5) 首项应为 (ẑ·z+1)/2；门关时速度项是 5，所以 A1 曲线从 5 起步，超过 9 必在前进。
- 附录 D 的 γ=0.95 在代码里是 0.995；“开始学习 10⁴”大于 Sphero 全程 9929 步。
- H=15 加起点共 16 个状态，32×32×16=16384，即文中“16K”。
- 图轴要小心读：图 A.1 约 9 个/分钟，按墙钟约 2 个/分钟。

## ControlVAE 读后要点

- 残差后验让 KL 只含 μq，先验网络拿不到 KL 梯度。
- 世界模型流程基本沿用 SuperTrack，新东西是 VAE 结构和技能空间。
- 下游任务阶段冻结 π 和 ω，梯度只穿过它们回到 μg。
- 数据到 3.3 小时，下游任务明显退化。

## SHAC 读后要点

- 短窗口解决梯度数值问题，评论家解决短视，两者要一起成立。
- SHAC 的终止是硬的：提前终止时 V 记 0，折扣清零，梯度断开；SuperMimic 换成可导的 ĉ。
- 爆炸取决于闭环系统和 Λ+ln γ，不只是长度（玩具演示；这个解释是整理时加的，未在人形上验证）。
- 评论家不总是必需：HalfCheetah 上 No Critic 到 8286。

## Dreamer 读后要点

- 贡献主要在行为学习，世界模型沿用 PlaNet 的 RSSM；200 维确定路径只在代码里。
- V_λ 等价于短递推；λ=0.95、H=15 时最长项占 48.8%，γ¹⁵=0.86。
- SuperMimic 只一句提到 Dreamer，未说继承什么。逐项差别：隐状态对显式状态、随机对确定性、一步 KL 对 8 步自回归。
- 823 对 786 任务集不同：同 18 任务是 813.77，D4PG 12 个任务更高。

## SuperTrack 读后要点

- 世界模型只学确定性物理，预测局部加速度，积分写死。
- W 滚 8 帧、Π 穿过 W 滚 32 帧，SuperMimic 数值相同，是否沿用没有证据。
- LaFAN 上 20 小时，ST 约 0.91，PPO 约 0.40（矢量图读数）。
- 没有评论家，前瞻止于 0.53 秒；SuperMimic 补了这一段。

## RWM 读后要点

- 差距主要在训练窗口外：第 8 步 RWM 0.233、MLP 0.261，t=199 为 0.509、约 4.60。
- N 从 2 到 8 只多 2% 训练时间，e 从 1.91 降到 0.47；N 到 32 无收益。
- PPO 的梯度不含模型雅可比；RWM 只对模型自身参数 φ 穿过模型反传。
- 有仿真器时不省时间：55 对 10 分钟，真机奖励同为 0.90。

## DeepMimic 读后要点

- 模仿奖励是指数项加权和，每项对不同偏差敏感。
- RSI 解决“不会落地就不敢起跳”；ET 让摔倒后的收益归零。
- 回报区分不了真翻和小跳（0.730 对 0.791），作者靠看动作判断。
- 公开代码的奖励与论文公式差别很大。
- §11 的局限（相位、片段少、算力）是后续工作的路线图。

## SuperMimic 读后要点

SuperMimic 只学一个可微世界模型，从仿真器记录的转移拟合，和策略放在一个循环里一起训练，再穿过它做 32 步的 BPTT，梯度不经过仿真器。论文的结论：

- 1 张 H100 跑 3 小时超过 SONIC 在 128 张 L40 上训练 7 天的回报，GPU 小时少 1000 倍以上；129,514 个动作的基准上失败 25 个，SONIC 失败 179 个；2 张 GPU 跑 9.8 小时后 0 失败。
- 动作从 1 小时加到 264 小时，8 步误差保持在 0.007 到 0.011，到目标回报的算力增长很慢。
- 同一个策略不按动作调参，迁移到真实 Unitree G1，能做侧滚和空翻。

精读时核算出的问题，挑最重要的几条，全部 18 条见精读页末尾：

- **最干净的算力比值是至少 121 倍。**7168 倍的算术没错，但混着数据量和 GPU 型号的差异，也不知道 SONIC 何时第一次到 0.90。同任务的受控对比是 144 对 1.19 GPU 小时。
- **“25”在图 A.1 上读不到。**矢量图读数都是整数，3 小时附近是 27、31、30、24，整条曲线没有 25。
- **“一次迭代”的含义对不上。**点距反推每次迭代约 105 毫秒，和图 5(a) 的速度放在一起，更像每次迭代 0.4 次更新，而不是“每次迭代都更新”。
- **窗口外才是大头。**γ³² = 0.725，折扣回报约 73% 在 32 步之外，全靠评论家；但 32 步的误差数据论文一个也没给。
- **判据不同。**SONIC 按 SuperMimic 的判据评测，影响多大论文没报告。论文说 SONIC 自己的判据没有朝向项，这只对 SONIC v4 正文成立：v1–v3、Data S1 和官方代码都有朝向项，公布配置训练时还更严。

## 3D World Simulator 读后要点

3D World Simulator 把 RGB-D 点云压成 3D 体素潜变量，用 3D U-Net 加时空注意力在潜空间里按动作自回归预测，再解码成带 3D 高斯的粒子，所以同一个预测状态能渲染任意视角，也能输出触觉粒子。论文的结论：

- ALOHA 六个任务上 200 步开环预测，各项指标都好过 Cosmos、Robot4DGen、IWS 三个视频基线和 PGND、PointWorld、ParticleFormer 三个粒子基线。
- 只用模拟器数据训练的 ACT、DP、π0.5、Cosmos Policy，真机成功率接近真实数据训练的。
- 模拟器成功率和真机成功率的 Pearson r 为 0.958、0.965、0.859；在 Deform360 上预训练后能对未见物体做 MPPI 规划。

精读时核算出的问题，挑最重要的几条，全部 12 条见精读页末尾：

- **图 7 的相关性主要来自训练进度。**从矢量图读出全部 36 个点，复算 r 为 0.956、0.964、0.859。模拟器有天花板，叠布 5 个检查点模拟满分、真机 0.75 到 1.0；还有系统偏差，零件装配平均高估 0.18。
- **图 6 的“相当”要打折扣。**柱高都是 1/80 的整数倍；推 T 是 67 对 54，p ≈ 0.03。附录把差距归因于新视角更难，但两根柱子用的是同一个视角。
- **图 6 和图 7 不是同一批策略**，模拟示范的动作从哪来、模拟器里怎样判成功也没说明。
- **“50 Hz”没有计时数据**，数据帧率也没交代，200 步可能是 4 秒也可能是 20 秒；课程训练最终的 K 也没给。

## SIMPLER 读后要点

SIMPLER 在 Google Robot 和 WidowX 两个平台上搭了一组仿真评测环境，用约 1500 次真机评测检验仿真成绩能不能代替真机成绩。论文的三条结论：

- 仿真和真机的相对成绩强相关。作者为此提出 MMRV：按两个策略在真机上的差距给错排加权，再对策略取平均。
- 仿真能复现策略对分布偏移的敏感度，还提前预测出给机械臂包上礼品纸会让 Octo-Base 失效。
- 控制差距和视觉差距都要处理：控制靠系统辨识，视觉靠绿幕背景加纹理匹配，而且要覆盖场景的所有部分。物体质量、摩擦估不准，影响反而不大。

精读时核算出的问题，挑最重要的几条，全部 15 条见精读页末尾：

- **表 VI 的算法和公式不一致。**变化量用的是绝对值的平均，不是式 (6)；MMRV 多数格子取的是最大的一次错排。同一个量，图 8 写 0.016，表 VI 写 0.041。
- **图 10 不是同一批策略的对比。**Isaac Sim 只有 5 个策略，没有 RT-2-X；SAPIEN 的 MMRV 0.082 用表 IV 算不出来。Isaac Sim 的绝对成功率只有真机的一半到四分之一。
- **正文和表对不上。**视觉消融正文写 RT-1 (Begin)，表里是 RT-1 (15%)；表 I 的“抽屉”列其实是两个抽屉任务的平均。
- **茄子任务像是做了 30 次。**真机数字都是 1/30 的倍数，附录写的是 24 次。
- **样本很小。**Bridge 只有 3 个策略，每个 r 只基于 3 个点；Kruskal-Wallis 检验在几十次试验上功效有限。

## GAUGE 读后要点

GAUGE 用 22 个任务族、约 1,560 次动捕试验做真实基准，覆盖刚体、绳、布料和三维软体，用它评测 Isaac Sim、Genesis、Newton 三个物理引擎和 6 个视频世界模型。论文的三条结论：

- 没有哪个引擎处处可信。差距最大的是冲击接触、快速运动的布料和三维软体形变。
- 视频模型可以形式对、参数错。生成的轨迹符合预期的方程形式，加速度、动量传递和振荡周期却算错了。
- 提示词影响很大。同一段负向提示词，对不同模型和任务的作用方向相反，所以评测要固定模板并成对报告。

精读时核算出的问题，挑最重要的几条，全部 15 条见精读页末尾：

- **图和表对不上。**加负向提示词的那几条曲线，图 4 和图 10 图例里的数值与表 4 不一致。
- **引擎对比只看了一种材料。**表 3 每个任务只列一种材料或一个子任务。布料拉伸误差接近 1 倍基线的好成绩只在缎面上成立，因为缎面的真实基线比其他面料大一个数量级。
- **视频模型像在慢放。**把加速度和周期的误差换算成时间尺度，最接近真实的几个结果大多相当于把视频放慢 1.7 到 2.5 倍，正好对应“形式对、参数错”。
- **提示词有矛盾。**牛顿摆的提示把碰撞写成明显的非弹性，恢复系数 0.20；真实装置第一次碰撞的动量传递效率约 93%。另有几条提示写错了材质。
- **EL 的好坏方向写反。**附录说能量损失 EL 越接近 1 越好，按定义应是越接近 0 越好。

## 写法约定

- 不是逐字翻译。论文保留版权时，用自己的话按原文顺序整理，正文和附录的每一小节都会讲到，小节编号与原文一致。
- 公式按原文编号给出，用 MathJax 排版。
- 表格数字照录原文；放不下的大表整理成要点。
- 图：论文以 CC BY 这类开放许可发布时，直接放原文插图并注明出处；版权保留的论文默认用文字描述那张图，注明页码，并链接到原文里的同一张图；SuperMimic 按站长决定放了裁切的原图，版权仍归作者。仓库不收录论文 PDF。
- 读者注记录核算或对照时发现的问题，不属于论文内容，页尾有汇总。
- 文中提到的基准、数据集、引擎和模型做成蓝色链接，指向主页；页尾链接表同时给主页和论文，发布前逐个核对能打开。

## 目录

```
index.html          论文列表与写法约定
papers/supermimic.html       SuperMimic 精读
papers/supermimic/charts.js  精读页的折线图，数据从原文矢量图读出，是重画的
papers/supermimic/*.webp     从 PDF 裁切的原图 8 张（图 1-7、图 A.1），版权归作者
papers/{shac,dreamer,supertrack,rwm,deepmimic,rwm-u,dreamerv3,td-mpc,daydreamer,controlvae,sonic,phc,moconvq,superdyno,beyondmimic,pulse,latent,npmp,physicsvae,maskedmimic}.html  SuperMimic 引用论文的精读（图表数据和开放许可论文的原图在同名目录）
interactives/{shac,dreamer,supertrack,rwm,deepmimic,rwm-u,dreamerv3,td-mpc,daydreamer,controlvae,sonic,phc,moconvq,superdyno,beyondmimic,pulse,latent,npmp,physicsvae,maskedmimic}/  对应的 3D 框架动画
interactives/supermimic/     SuperMimic 的 11 幕 3D 框架动画（精读页内嵌）
papers/3dws.html   3D World Simulator 精读
papers/3dws/       3D World Simulator 的原文插图，按 CC BY 4.0 使用，只做了裁切
interactives/3dws/ 3D World Simulator 的 3D 可交互架构图 index.html 和自编码器 9 幕分步动画 ae.html（都在精读页内嵌）
assets/lab3d.js    3D 交互图共用的 three.js 工具
papers/simpler.html SIMPLER 精读
papers/simpler/     SIMPLER 的原文插图，按 CC BY 4.0 使用，只做了裁切
papers/real2sim-eval.html  Real-to-Sim 评测精读（裁切原图在 papers/real2sim-eval/，11 幕动画在 interactives/real2sim-eval/）
papers/phystwin.html       PhysTwin 精读（无原图；11 幕动画在 interactives/phystwin/）
papers/gan.html            概念专题：GAN（交互脚本在 papers/gan/widgets.js，图 3 真实训练一维 GAN）
papers/diffusion-flow.html 概念专题：扩散与流匹配（动画在 papers/diffusion-flow/widgets.js，解析最优去噪器，没有网络；U-Net 三维图在 papers/diffusion-flow/unet3d.js，用 three.js r128）
papers/six-policies.html   六个操作策略对照（概念专题；交互在 papers/six-policies/widgets.js，数据在页内 #six-data）
papers/fabricbench.html    FabricBench 精读（原图 1–6 和 widgets.js 在 papers/fabricbench/；没有 3D 动画）
papers/physskin.html         PhysSkin（CVPR 2026 Highlight）精读（arXiv 2603.23194v2，CC BY 4.0，裁切全部 12 张原图与三组交互图在 papers/physskin/；附 zju3dv/PhysSkin 243fb6a 源码核查，无根 LICENSE 只引行号键名；没有 3D 动画）
papers/dat.html              DAT（Divide and Truncate）精读（arXiv 2604.15513v1，CC BY 4.0，裁切全部 16 张原图与三组交互图在 papers/dat/；附 NVIDIA Newton 5546c53 生产源码核查；没有 3D 动画）
papers/huscale.html        HuScale 精读（论文 CC BY 4.0，原图 1–9 与混合监督/吞吐摊销/6 任务 SONIC 三组交互图在 papers/huscale/；仓库 08b3c35 CC BY-NC 4.0 只引键名与行号；没有 3D 动画）
papers/crashtral.html      Crashtral 精读（CC BY 4.0，24 张裁切原图与 2D Armadillo 架构/55K 语料/缩放律/微调遗忘交互图在 papers/crashtral/；8 幕 3D 架构动画在 interactives/crashtral/）
papers/sagevla-a2.html     SageVLA-A2 精读（CC BY-NC-SA 4.0 同许可，原图 1–14 与语料/零样本延迟/三大仿真交互图在 papers/sagevla-a2/；没有 3D 动画）
papers/bennufork.html  BennuFork 精读（CC BY 4.0，原图 1–17、门槛模拟器与榜单交互图在 papers/bennufork/；没有 3D 动画）
papers/robouniverse-10k.html RoboUniverse-10K 精读（CC BY 4.0，原图 1–13 与交互评测/数据构成图在 papers/robouniverse-10k/；没有 3D 动画）
papers/b-ipc.html  B-IPC 精读（arXiv 非独占不放原图；图 7 重画和 refill 玩具在 papers/b-ipc/widgets.js；没有 3D 动画）
papers/gpt6-astra-embodied.html  GPT-6-Astra 具身评测报告精读（arXiv 非独占不放原图；表 2、表 13 重画和显著性计算器在 papers/gpt6-astra-embodied/widgets.js；没有 3D 动画）
papers/pf-flip.html  PF-FLIP 精读（ACM 版权不放原图；图 17 重画、相场和块开销交互图、复现截图在 papers/pf-flip/；没有 3D 动画）
papers/real2worlds2real.html  Real2Worlds2Real 精读（原图 1–5 和重画图 widgets.js 在 papers/real2worlds2real/；没有 3D 动画）
papers/rgbench.html        RGBench 精读（无原图，重画图在 papers/rgbench/；11 幕动画在 interactives/rgbench/）
papers/mundo.html          Mundo 精读（无论文、无原图；11 幕动画在 interactives/mundo/）
papers/gr00t2.html         gr00t2 精读（原图在 papers/gr00t2/，11 幕动画在 interactives/gr00t2/）
papers/wevisone-vl.html    wevisone-vl 精读（原图在 papers/wevisone-vl/，11 幕动画在 interactives/wevisone-vl/）
papers/nablamimic.html     ∇Mimic 精读（无 PDF 原图，仓库图和重画图在 papers/nablamimic/；11 幕动画在 interactives/nablamimic/）
papers/vla-design-space.html 概念专题：VLA 设计空间（交互脚本在 papers/vla-design-space/widgets.js）
papers/rl-families.html    概念专题：强化学习算法谱系（交互脚本在 papers/rl-families/widgets.js）
papers/wall-oss.html       WALL-OSS 精读（原图在 papers/wall-oss/，11 幕动画在 interactives/wall-oss/；#audit 为公平性审视）
papers/wall-oss-05.html    Wall-OSS-0.5 精读（原图在 papers/wall-oss-05/，11 幕动画在 interactives/wall-oss-05/）
papers/wall-ss.html        WALL-SS 精读（无 PDF 原图，仓库图和重画图在 papers/wall-ss/；11 幕动画在 interactives/wall-ss/）
papers/craftnet.html       CraftNet 精读（无论文、无原图；10 幕动画在 interactives/craftnet/）
papers/wm-craftnet.html    WM-Craftnet 精读（原图在 papers/wm-craftnet/，11 幕动画在 interactives/wm-craftnet/）
papers/ftp1.html           FTP-1 精读（原图在 papers/ftp1/，11 幕动画在 interactives/ftp1/）
papers/diffmimic.html      DiffMimic 精读（无原图，重画图在 papers/diffmimic/；11 幕动画在 interactives/diffmimic/）
papers/daxbench.html       DaXBench 精读（原图在 papers/daxbench/，11 幕动画在 interactives/daxbench/）
papers/holosoma-15min.html 15 分钟人形行走精读（原图在 papers/holosoma-15min/，11 幕动画在 interactives/holosoma-15min/）
papers/rpl.html            RPL 精读（原图和重画图在 papers/rpl/；10 幕动画在 interactives/rpl/）
papers/php-parkour.html    PHP 跑酷精读（原图在 papers/php-parkour/，11 幕动画在 interactives/php-parkour/）
papers/lingbot-touch.html  lingbot-touch 精读（原图在 papers/lingbot-touch/，11 幕动画在 interactives/lingbot-touch/）
papers/cosmos.html         cosmos 精读（原图在 papers/cosmos/，11 幕动画在 interactives/cosmos/）
papers/cosmos-transfer1.htmlcosmos-transfer1 精读（原图在 papers/cosmos-transfer1/，11 幕动画在 interactives/cosmos-transfer1/）
papers/cosmos-reason1.html cosmos-reason1 精读（原图在 papers/cosmos-reason1/，11 幕动画在 interactives/cosmos-reason1/）
papers/cosmos-predict25.htmlcosmos-predict25 精读（原图在 papers/cosmos-predict25/，11 幕动画在 interactives/cosmos-predict25/）
papers/cosmos-policy.html  cosmos-policy 精读（原图在 papers/cosmos-policy/，11 幕动画在 interactives/cosmos-policy/）
papers/cosmos3.html        cosmos3 精读（原图在 papers/cosmos3/，11 幕动画在 interactives/cosmos3/）
papers/cosmos-interactive.htmlcosmos-interactive 精读（原图在 papers/cosmos-interactive/，11 幕动画在 interactives/cosmos-interactive/）
papers/gr00t.html          gr00t 精读（原图在 papers/gr00t/，11 幕动画在 interactives/gr00t/）
papers/dinov3.html         DINOv3 精读（原图在 papers/dinov3/，11 幕动画在 interactives/dinov3/）
papers/rae.html            RAE 精读（原图在 papers/rae/，11 幕动画在 interactives/rae/）
papers/vjepa21.html        V-JEPA 2.1 精读（原图在 papers/vjepa21/，11 幕动画在 interactives/vjepa21/）
papers/wan.html            Wan 精读（原图在 papers/wan/，11 幕动画在 interactives/wan/）
papers/svae.html           S-VAE 精读（原图在 papers/svae/，11 幕动画在 interactives/svae/）
papers/libero.html         LIBERO 精读（裁切原图在 papers/libero/，11 幕动画在 interactives/libero/）
papers/openwam.html        OpenWAM 精读（裁切原图在 papers/openwam/，11 幕动画在 interactives/openwam/）
papers/molmoact2.html      MolmoAct2 精读（无原图；11 幕动画在 interactives/molmoact2/）
papers/gauge.html   GAUGE 精读
papers/foundationpose.html  FoundationPose 架构专题
papers/wapr.html            WAPR 架构专题
papers/tro-grasp.html       T(R,O) Grasp 架构专题
papers/tro-grasp-plus-plus.html  Grasp++ 与原版逐层对比
papers/graspgen.html        GraspGen 逐节精读（原图在 papers/graspgen/，动画在 interactives/graspgen/）
assets/grasp-lab.css        新增架构图样式
assets/grasp-lab.js         网络 / 训练切换与尺寸计算
interactives/foundationpose-wapr/  位姿估计对比交互图解
interactives/tro-grasp/            图扩散抓取网络交互图解
assets/site.css     共用样式，沿用 World Model Lab 的配色
```

本地打开 `index.html` 即可，不需要构建；公式用 MathJax，从 cdnjs 加载。新加一篇论文：仿照 `papers/simpler.html` 或 `papers/gauge.html` 的页头和骨架写成 `papers/<简称>.html`，再在 `index.html` 和上面的表里各加一条。

交互页只包含自行绘制的图与解释，不包含模型权重、论文 PDF 或运行后的模型输出。原文版权归各自作者所有，这里只放阅读笔记。姊妹站：[World Model Lab](https://haoxiangntu.github.io/world-model-lab/)、[LLM Inference Lab](https://haoxiangntu.github.io/llm-inference-lab/)。
