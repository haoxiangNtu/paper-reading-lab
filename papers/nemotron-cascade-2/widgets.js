// Nemotron-Cascade 2 精读页交互图：
// 1. #w-pipe   Cascade RL + MOPD 8 阶段管线 & 52 层 Mamba-MoE 混合骨干交互拆解
// 2. #w-bench  表 1 全 28 项基准强弱剖面（分域对照 + 相对 Qwen3.5-35B-A3B 胜负差 Δ）
// 3. #w-tts    MOPD 步效（表 3）+ IMO-Proof Bench 轮次缩放（表 5/图 4）+ Codeforces ELO 16 模型排行（表 6）
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function segInit(id, cb) {
    var seg = document.getElementById(id);
    if (!seg) return;
    seg.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      seg.querySelectorAll('button').forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      cb(b.getAttribute('data-v'));
    });
  }
  function placeTip(tip, wrap, px, py) {
    if (!tip || !wrap) return;
    tip.hidden = false;
    var w = wrap.clientWidth, tw = tip.offsetWidth || 220, th = tip.offsetHeight || 72;
    var left = px + 14;
    if (left + tw > w - 8) left = px - tw - 14;
    if (left < 8) left = 8;
    var top = py - th - 10;
    if (top < 6) top = py + 14;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function fmt(v, d) { return v.toFixed(d == null ? 1 : d); }

  var COL = {
    nc2: '#0f766e',
    nc2Light: '#14b8a6',
    tir: '#0284c7',
    qwen: '#d97706',
    super: '#7c3aed',
    nano: '#64748b',
    warn: '#dc2626',
    ok: '#15803d',
    mamba: '#0d9488',
    moe: '#d95f02',
    attn: '#7c3aed',
    gray: '#7c8696'
  };

  // ================= 1. #w-pipe 8 阶段管线 & 52 层混合架构 =================
  var STAGES = [
    {
      id: 'base', row: 0, col: 0, title: 'Base 底座', sub: '31.6B · 3.6B 激活',
      accent: COL.gray, conflict: false,
      detail: '<b>底座模型（HF config.json 核对）</b>：Nemotron-3-Nano-30B-A3B-Base（<code>NemotronHForCausalLM</code>），52 层混合架构（23 Mamba-2 + 23 MoE + 6 GQA），HF safetensors 精确总参数 <b>31,577,937,344</b>（31.58B），含嵌入激活 3.58B、非嵌入激活 2.88B；词表 131,072（不共享输入/输出嵌入），原生上下文 262,144（支持外推至 1M）。'
    },
    {
      id: 'sft', row: 1, col: 0, title: '1. 单阶段 SFT', sub: '33K 步 · 554B tok',
      accent: COL.tir, conflict: true,
      detail: '<b>单阶段混合 SFT（§3 / 表 7）</b>：打包至 256K 序列，全局批 64，余弦 LR 5e-5 → 5e-6，warmup 200 步，总规划 40K 步，在 <b>33,000 步</b>（~1.5 epoch，约 553.6B token，26.6M 样本）收敛最优；广泛蒸馏自 DeepSeek-V3.2 / V3.2-Speciale、GPT-OSS-120B、Qwen3-235B、Qwen3-Coder-480B。<br><span style="color:#dc2626"><b>核查冲突：</b></span>§3.2.5 称非思考通用对话 372K，下句各源相加实为 300K + 330K = 630K；§3.2.1 数学证明 410K + 400K = 810K 却写 816K；§3.2.10 终端子源和 486K 却写 490K。'
    },
    {
      id: 'ifrl', row: 1, col: 1, title: '2. IF-RL', sub: '180 步 · 49K',
      accent: COL.nc2, conflict: false,
      detail: '<b>指令遵循 RL（§4.2 / 表 8）</b>：仅开思考模式，批 128 × 16 采样 = 2,048 响应/步，最大生成 49K，LR 3e-6，180 步，Overlong filtering = False。核心技巧是按约束满足率（≤ 0.9）动态过滤简单提示并配对验证器（规则 + 轻量 LLM），把 IFBench 与多轮指令约束打牢。'
    },
    {
      id: 'mdrl', row: 0, col: 1, title: '3. Multi-domain RL', sub: '70 步 · 49K · 3 域',
      accent: COL.nc2, conflict: false,
      detail: '<b>多域联合 RL（§4.3 / 表 8）</b>：确认三域无明显负迁移后同炉混训——<b>55% STEM 选择题 + 30% 办公助手工具调用 + 15% 结构化输出</b>；批 128 × 16，最大 49K，LR 3e-6，70 步，Overlong filtering = True，表 8 优化器写作 Adam（非 AdamW）。'
    },
    {
      id: 'mopd', row: 0, col: 2, title: '4. MOPD 蒸馏', sub: '52 步 · 98K · 3 师',
      accent: COL.moe, conflict: true,
      detail: '<b>多域在策略蒸馏（§4.4 / 式 2–4 / 表 8）</b>：用学生自己采样的响应计算与领域内部教师的逐 token 逆向 KL 稠密优势，配截断重要性权重 [0.5, 2.0] 修正训推偏差。3 个内部教师：<b>数学 = 初始 SFT</b>，<b>RLHF = SFT+RLHF 分支</b>，<b>多域 = IF+MD 权重</b>；批 128 × 4，最大 98K，52 步。<br><span style="color:#dc2626"><b>核查冲突：</b></span>§4.4 正文写 LR = <b>2e-6</b>（从 2e-7 预热 30 步），而附录表 8 写 <b>3e-6</b>；原文图 2 方框拼错为 “Distiilation”。'
    },
    {
      id: 'rlhf', row: 1, col: 2, title: '5. RLHF 对齐', sub: '25/30 步 · 16K',
      accent: COL.super, conflict: true,
      detail: '<b>人类偏好对齐（§4.5 / 表 9）</b>：采用 Qwen3-235B-A22B-Thinking 作生成式奖励模型（GenRM，成对排序转群体归一化），批 128 × 16，最大 16K，LR 3e-6，KL 惩罚 0.03，且全程只做思考模式对齐（非思考能力靠 SFT 保持）。<br><span style="color:#dc2626"><b>核查冲突：</b></span>§4.5.3 正文明确写 “without overlong filtering” 且约 <b>30 步</b>，而表 9 写 Overlong filtering = <b>True</b> 且 <b>25 步</b>。'
    },
    {
      id: 'lcrl', row: 1, col: 3, title: '6. Long-ctx RL', sub: '30 步 · 49K',
      accent: COL.super, conflict: true,
      detail: '<b>长上下文 RL（§4.6 / 表 9）</b>：输入长度扩至 32K、最大生成 49K，使用 Qwen3-235B-Instruct 作答案评判器，批 128 × 16，LR 3e-6，30 步。强化 NIAH@1M（99.0）与长文档检索，但 AA-LCR（39.1）与 LongBench v2（40.3）仍显著落后 Qwen3.5-35B-A3B。<br><span style="color:#dc2626"><b>核查冲突：</b></span>§4.6 正文写 “without overlength filtering”，表 9 写 Overlong filtering = <b>True</b>。'
    },
    {
      id: 'coderl', row: 0, col: 3, title: '7. Code RL', sub: '22 步 · 118K',
      accent: COL.nc2, conflict: false,
      detail: '<b>竞赛编程 RL（§4.7 / 表 9）</b>：把训练池严筛至仅 <b>3,500 道高难度题</b>（剔除通过率过高与测试脆弱题），最大长度拉至 <b>118K</b>，严格全通二值奖励，top-p 0.95，批 128 × 16，LR 3e-6，仅训 <b>22 步</b>（384 核 CPU 沙盒平均 427.2 秒/批），将 LCB v6 推至 87.2 / 88.4 TIR、Codeforces 推至 2320 / 2345 ELO。'
    },
    {
      id: 'swerl', row: 0, col: 4, title: '8. SWE RL', sub: '无代理 + OpenHands',
      accent: COL.qwen, conflict: true,
      detail: '<b>两段式软件工程 RL（§4.8 / 表 4 & 表 10）</b>：先做 40–50 步 <b>Agentless RL</b>（98K、GPT-OSS-120B 奖励、屏蔽零通过提示），再做基于执行验证的 <b>Agentic SWE RL</b>（OpenHands 沙盒，16 题 × 64 采样 = 1024，256K 上下文、200 轮，SWE-Gym + R2E-Subset，删 100% 通过题并随机丢弃 90% 零通过题，LR 3e-6→0）。<br><span style="color:#dc2626"><b>核查冲突：</b></span>表 10 未给出 Agentic SWE-RL 总步数；表 4 报告 Agentless RL 后 OpenHands avg@4 已达 <b>50.8%</b>，而表 1 终版模型反降至 <b>50.2%</b>（−0.6 pp）。'
    }
  ];

  var PATTERN = 'MEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEM*EMEMEMEM*EMEMEMEME';
  var ARCH_MODS = [
    {
      id: 'mamba', label: 'Mamba-2 × 23 层', color: COL.mamba, share: '1.16B (3.7%)',
      detail: '<b>Mamba-2 状态空间层（23 层，符号 M）</b>：<code>mamba_num_heads=64</code>，<code>mamba_head_dim=64</code>（内维 4,096），<code>ssm_state_size=128</code>，<code>n_groups=8</code>，<code>conv_kernel=4</code>，状态缓存采用 <code>float32</code> 保持长序列数值稳定。每层固定状态显存 O(1)，是 256K/1M 长思考生成吞吐远高于纯注意力的关键。'
    },
    {
      id: 'moe', label: 'MoE × 23 层 (ReLU²)', color: COL.moe, share: '29.55B 总 / 1.56B 激活',
      detail: '<b>稀疏专家前馈层（23 层，符号 E）</b>：每层 <b>128 个路由专家</b>（每次激活 <b>top-6</b>，<code>moe_intermediate_size=1856</code>，<code>routed_scaling_factor=2.5</code>）+ <b>1 个共享专家</b>（<code>intermediate=3712</code>）。激活函数为非门控 <b>ReLU²</b>（双矩阵上下投影，非 SwiGLU 三矩阵），单层激活参数仅 67.8M，却承载全模型 93.6% 的总容量。'
    },
    {
      id: 'attn', label: 'GQA 注意力 × 6 层', color: COL.attn, share: '0.16B (0.5%)',
      detail: '<b>分组查询注意力（仅 6 层，符号 *，位于第 5/12/19/26/33/42 层）</b>：<code>hidden=2688</code>，<b>32 Q 头 / 2 KV 头</b>（16:1 极致压缩），<code>head_dim=128</code>，<code>rope_theta=10000</code>。极少量注意力层提供精确远距检索（NIAH@1M 达 99.0%），同时将 KV Cache 显存压至传统 32B Dense 模型的约 1/30。'
    },
    {
      id: 'emb', label: '非绑定词表嵌入 + LM Head', color: COL.gray, share: '0.70B (2.2%)',
      detail: '<b>输入嵌入 + 输出头（<code>tie_word_embeddings=false</code>）</b>：词表 131,072 × 隐藏维 2,688 × 2 = <b>704.6M</b>。包含特殊控制符 <code>&lt;think&gt;</code>、<code>&lt;/think&gt;</code>、<code>&lt;tool_call&gt;</code>；HF 2026-07-09 更新特别提醒 vLLM 须改用 <code>--reasoning-parser nano_v3</code>，否则旧版 <code>nemotron_v3</code> 会误把思考内的工具调用截断为推理结束。'
    }
  ];

  (function buildPipe() {
    var svg = document.getElementById('svg-pipe');
    var detail = document.getElementById('pipe-detail');
    var ro = document.getElementById('ro-pipe');
    if (!svg) return;
    var mode = 'pipe';
    var selStage = 'mopd';
    var selArch = 'moe';

    function renderPipe() {
      clear(svg);
      svg.setAttribute('viewBox', '0 0 820 264');
      var defs = el('defs', {}, svg);
      var mk = el('marker', { id: 'nc2-arr', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
      el('path', { d: 'M0,1 L9,5 L0,9 Z', fill: 'var(--muted)' }, mk);
      var mkO = el('marker', { id: 'nc2-arr-o', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
      el('path', { d: 'M0,1 L9,5 L0,9 Z', fill: COL.moe }, mkO);

      var xs = [14, 176, 338, 500, 662];
      var ys = [36, 154];
      var bw = 146, bh = 68;

      // MOPD 3-teacher hint banner at top
      el('rect', { x: 338, y: 6, width: 302, height: 20, rx: 3, fill: 'var(--bg2)', stroke: COL.moe, 'stroke-width': 1, 'stroke-dasharray': '3,2' }, svg);
      el('text', { x: 489, y: 20, 'text-anchor': 'middle', fill: COL.moe, style: 'font:600 10.5px var(--font-mono)' }, svg, '3 内部教师注入 MOPD：SFT(数学) + RLHF + IF/MD');
      el('line', { x1: 409, y1: 26, x2: 409, y2: 35, stroke: COL.moe, 'stroke-width': 1.5, 'marker-end': 'url(#nc2-arr-o)' }, svg);

      // Arrows following snake order: base(0,0)->sft(1,0)->ifrl(1,1)->mdrl(0,1)->mopd(0,2)->rlhf(1,2)->lcrl(1,3)->coderl(0,3)->swerl(0,4)->final(1,4)
      var edges = [
        [xs[0]+bw/2, ys[0]+bh, xs[0]+bw/2, ys[1]-2],         // base -> sft
        [xs[0]+bw, ys[1]+bh/2, xs[1]-2, ys[1]+bh/2],         // sft -> ifrl
        [xs[1]+bw/2, ys[1], xs[1]+bw/2, ys[0]+bh+2],         // ifrl -> mdrl
        [xs[1]+bw, ys[0]+bh/2, xs[2]-2, ys[0]+bh/2],         // mdrl -> mopd
        [xs[2]+bw/2, ys[0]+bh, xs[2]+bw/2, ys[1]-2],         // mopd -> rlhf
        [xs[2]+bw, ys[1]+bh/2, xs[3]-2, ys[1]+bh/2],         // rlhf -> lcrl
        [xs[3]+bw/2, ys[1], xs[3]+bw/2, ys[0]+bh+2],         // lcrl -> coderl
        [xs[3]+bw, ys[0]+bh/2, xs[4]-2, ys[0]+bh/2],         // coderl -> swerl
        [xs[4]+bw/2, ys[0]+bh, xs[4]+bw/2, ys[1]-2]          // swerl -> final
      ];
      edges.forEach(function (e) {
        el('line', { x1: e[0], y1: e[1], x2: e[2], y2: e[3], stroke: 'var(--muted)', 'stroke-width': 1.5, 'marker-end': 'url(#nc2-arr)' }, svg);
      });

      STAGES.forEach(function (s) {
        var x = xs[s.col], y = ys[s.row];
        var active = s.id === selStage;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', {
          x: x, y: y, width: bw, height: bh, rx: 4,
          fill: active ? 'var(--surface)' : 'var(--bg2)',
          stroke: active ? s.accent : 'var(--line-strong)',
          'stroke-width': active ? 2.2 : 1.1
        }, g);
        el('rect', { x: x, y: y, width: 4, height: bh, rx: 1, fill: s.accent }, g);
        el('text', { x: x + 12, y: y + 25, fill: 'var(--fg)', style: 'font:600 12.5px var(--font-body)' }, g, s.title);
        el('text', { x: x + 12, y: y + 45, fill: 'var(--muted)', style: 'font:11px var(--font-mono)' }, g, s.sub);
        if (s.conflict) {
          el('rect', { x: x + bw - 48, y: y + 49, width: 42, height: 14, rx: 2, fill: 'rgba(220,38,38,0.12)', stroke: COL.warn, 'stroke-width': 0.8 }, g);
          el('text', { x: x + bw - 27, y: y + 59, 'text-anchor': 'middle', fill: COL.warn, style: 'font:600 9.5px var(--font-body)' }, g, '有核查');
        }
        g.addEventListener('click', function () { selStage = s.id; render(); });
      });

      // Final model output box at row 1, col 4
      var fx = xs[4], fy = ys[1];
      el('rect', { x: fx, y: fy, width: bw, height: bh, rx: 4, fill: 'rgba(15,118,110,0.10)', stroke: COL.nc2, 'stroke-width': 2 }, svg);
      el('text', { x: fx + bw/2, y: fy + 27, 'text-anchor': 'middle', fill: COL.nc2, style: 'font:700 12.5px var(--font-body)' }, svg, 'Nemotron-Cascade 2');
      el('text', { x: fx + bw/2, y: fy + 45, 'text-anchor': 'middle', fill: 'var(--fg)', style: 'font:10.5px var(--font-mono)' }, svg, 'IMO/IOI/ICPC 金牌');
      el('text', { x: fx + bw/2, y: fy + 59, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:10px var(--font-mono)' }, svg, '31.58B · 3.58B 激活');

      // Bottom legend
      el('text', { x: 18, y: 248, fill: 'var(--muted)', style: 'font:11px var(--font-body)' }, svg, '点击任意阶段查看超参细节；红标“有核查”表示正文与附录表或分项加总存在数字不一致。');

      var cur = STAGES.filter(function (s) { return s.id === selStage; })[0];
      if (detail && cur) detail.innerHTML = '<div>' + cur.detail + '</div>';
      if (ro) ro.textContent = '后训练总计：SFT 33,000 步（553.6B tok）+ 6 阶段可计步 RL/MOPD 共 357 步（不含 Agentless 40–50 步与未公布步数的 Agentic SWE-RL）。';
    }

    function renderArch() {
      clear(svg);
      svg.setAttribute('viewBox', '0 0 820 264');
      el('text', { x: 18, y: 22, fill: 'var(--fg)', style: 'font:600 12.5px var(--font-body)' }, svg, '52 层混合拓扑：hybrid_override_pattern（左→右为第 0 层至第 51 层，来自 HF config.json）');

      var x0 = 18, bw = 12.8, gap = 2.2, barY = 40, barH = 92;
      for (var i = 0; i < PATTERN.length; i++) {
        var ch = PATTERN[i];
        var col = ch === 'M' ? COL.mamba : (ch === 'E' ? COL.moe : COL.attn);
        var modId = ch === 'M' ? 'mamba' : (ch === 'E' ? 'moe' : 'attn');
        var bx = x0 + i * (bw + gap);
        var isSel = modId === selArch;
        var r = el('rect', {
          x: bx, y: barY + (ch === '*' ? 0 : (ch === 'E' ? 8 : 16)),
          width: bw, height: barH - (ch === '*' ? 0 : (ch === 'E' ? 8 : 16)),
          rx: 2, fill: col, opacity: isSel ? 0.98 : 0.48, style: 'cursor:pointer'
        }, svg);
        el('text', {
          x: bx + bw / 2, y: barY + barH - 6, 'text-anchor': 'middle', fill: '#fff',
          style: 'font:700 9px var(--font-mono);pointer-events:none'
        }, svg, ch);
        if (i === 0 || i === 5 || i === 12 || i === 19 || i === 26 || i === 33 || i === 42 || i === 51) {
          el('text', { x: bx + bw / 2, y: barY + barH + 14, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:10px var(--font-mono)' }, svg, String(i));
        }
        (function (m) { r.addEventListener('click', function () { selArch = m; render(); }); })(modId);
      }

      // 4 clickable module cards below
      var cw = 188, cgap = 10, cy = 170, chh = 74;
      ARCH_MODS.forEach(function (m, idx) {
        var cx = 18 + idx * (cw + cgap);
        var active = m.id === selArch;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', {
          x: cx, y: cy, width: cw, height: chh, rx: 4,
          fill: active ? 'var(--surface)' : 'var(--bg2)',
          stroke: active ? m.color : 'var(--line-strong)',
          'stroke-width': active ? 2.2 : 1
        }, g);
        el('rect', { x: cx, y: cy, width: 4, height: chh, rx: 1, fill: m.color }, g);
        el('text', { x: cx + 12, y: cy + 25, fill: 'var(--fg)', style: 'font:600 12px var(--font-body)' }, g, m.label);
        el('text', { x: cx + 12, y: cy + 46, fill: m.color, style: 'font:600 11px var(--font-mono)' }, g, m.share);
        el('text', { x: cx + 12, y: cy + 62, fill: 'var(--muted)', style: 'font:10px var(--font-body)' }, g, '点击查看精确维度与设计作用');
        g.addEventListener('click', function () { selArch = m.id; render(); });
      });

      var cur = ARCH_MODS.filter(function (m) { return m.id === selArch; })[0];
      if (detail && cur) detail.innerHTML = '<div>' + cur.detail + '</div>';
      if (ro) ro.textContent = '精确参数核验（HF safetensors）：31,577,937,344（31.58B）；激活参数 3.58B（含非绑定词表嵌入）/ 2.88B（非嵌入），6 层 GQA 仅占 0.5% 参数。';
    }

    function render() { if (mode === 'pipe') renderPipe(); else renderArch(); }
    segInit('seg-pipe', function (v) { mode = v; render(); });
    render();
  })();

  // ================= 2. #w-bench 表 1 全 28 项基准强弱分化 =================
  var BENCH = [
    // Math & Code
    { g: 'mc', name: 'IMO AnswerBench',        nc2: 79.3, tir: null, qwen: 74.8, sup: 77.2, nano: 70.4 },
    { g: 'mc', name: 'AIME 2025',              nc2: 92.4, tir: 98.6, qwen: 91.9, sup: 90.2, nano: 89.1 },
    { g: 'mc', name: 'AIME 2026',              nc2: 90.9, tir: 95.0, qwen: 91.1, sup: 89.8, nano: 89.9 },
    { g: 'mc', name: 'HMMT Feb25',             nc2: 94.6, tir: null, qwen: 89.0, sup: 93.7, nano: 84.6 },
    { g: 'mc', name: 'LiveCodeBench v6',       nc2: 87.2, tir: 88.4, qwen: 74.6, sup: 78.7, nano: 68.3 },
    { g: 'mc', name: 'LCB Pro 25Q2 Easy',      nc2: 87.0, tir: 89.3, qwen: 81.1, sup: 81.7, nano: 54.5 },
    { g: 'mc', name: 'LCB Pro 25Q2 Med',       nc2: 27.6, tir: 36.8, qwen: 17.8, sup: 23.2, nano: 3.5  },
    { g: 'mc', name: 'SciCode',                nc2: 36.4, tir: null, qwen: 38.0, sup: 42.1, nano: 33.3 },
    // Alignment, Long-Context & Multilingual
    { g: 'al', name: 'ArenaHard v2 (Avg)',     nc2: 83.5, tir: null, qwen: 65.4, sup: null, nano: 67.7 },
    { g: 'al', name: ' – Hard Prompt',         nc2: 88.2, tir: null, qwen: 64.5, sup: 73.9, nano: 72.1 },
    { g: 'al', name: ' – Creative Writing',    nc2: 78.7, tir: null, qwen: 66.3, sup: null, nano: 63.2 },
    { g: 'al', name: 'IFBench (prompt)',       nc2: 82.9, tir: null, qwen: 70.2, sup: 72.6, nano: 71.5 },
    { g: 'al', name: 'Scale Multi-Challenge',  nc2: 45.3, tir: null, qwen: 60.0, sup: 55.2, nano: 38.5 },
    { g: 'al', name: 'AA-LCR (长文本推理)',     nc2: 39.1, tir: null, qwen: 58.5, sup: 58.3, nano: 35.9 },
    { g: 'al', name: 'LongBench v2',           nc2: 40.3, tir: null, qwen: 59.0, sup: null, nano: 39.6 },
    { g: 'al', name: 'NIAH@1M (RULER)',        nc2: 99.0, tir: null, qwen: 94.3, sup: 98.3, nano: 94.8 },
    { g: 'al', name: 'MMLU-ProX (多语言)',      nc2: 72.5, tir: null, qwen: 81.0, sup: 79.4, nano: 59.5 },
    { g: 'al', name: 'WMT24++ (en→xx)',        nc2: 84.1, tir: null, qwen: 87.6, sup: 86.7, nano: 86.2 },
    // Knowledge & Agentic
    { g: 'ka', name: 'MMLU-Redux',             nc2: 86.3, tir: null, qwen: 93.3, sup: null, nano: null },
    { g: 'ka', name: 'MMLU-Pro',               nc2: 79.8, tir: null, qwen: 85.3, sup: 83.7, nano: 78.3 },
    { g: 'ka', name: 'GPQA-Diamond',           nc2: 76.1, tir: null, qwen: 84.2, sup: 79.2, nano: 73.0 },
    { g: 'ka', name: 'HLE (no tool)',          nc2: 17.7, tir: null, qwen: 22.4, sup: 18.3, nano: 10.6 },
    { g: 'ka', name: 'CL-Bench',               nc2: 12.2, tir: null, qwen: 15.5, sup: null, nano: 12.0 },
    { g: 'ka', name: 'BFCL v4 (工具调用)',      nc2: 52.9, tir: null, qwen: 67.3, sup: null, nano: 53.8 },
    { g: 'ka', name: 'τ²-Bench (多轮代理)',     nc2: 58.9, tir: null, qwen: 81.2, sup: 61.2, nano: 49.0 },
    { g: 'ka', name: 'Terminal Bench 2.0',     nc2: 21.1, tir: null, qwen: 40.5, sup: 31.0, nano: 8.5  },
    { g: 'ka', name: 'SWE Verified (OpenHands)',nc2: 50.2, tir: null, qwen: 69.2, sup: 60.5, nano: 38.8 }
  ];

  (function buildBench() {
    var svg = document.getElementById('svg-bench');
    var tip = document.getElementById('tip-bench');
    var wrap = document.getElementById('stage-bench');
    var ro = document.getElementById('ro-bench');
    if (!svg) return;
    var mode = 'delta';

    function renderGrouped(grp) {
      clear(svg);
      var rows = BENCH.filter(function (r) { return r.g === grp; });
      var rowH = 46, top = 34, bot = 28, L = 178, R = 86;
      var W = 820, H = top + rows.length * rowH + bot;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var cw = W - L - R;
      function sx(v) { return L + (v / 100) * cw; }

      // Legend
      var leg = [
        ['Nemotron-Cascade 2', COL.nc2],
        ['+TIR 扩展', COL.tir],
        ['Qwen3.5-35B-A3B', COL.qwen],
        ['Nemotron-3-Super 120B', COL.super],
        ['Nemotron-3-Nano 30B', COL.nano]
      ];
      var lx = 18;
      leg.forEach(function (it) {
        el('rect', { x: lx, y: 10, width: 10, height: 10, rx: 1.5, fill: it[1] }, svg);
        el('text', { x: lx + 14, y: 19, fill: 'var(--fg)', style: 'font:11px var(--font-body)' }, svg, it[0]);
        lx += it[0].length * 8.5 + 32;
      });

      [0, 20, 40, 60, 80, 100].forEach(function (t) {
        var x = sx(t);
        el('line', { x1: x, y1: top, x2: x, y2: H - bot, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - 10, 'text-anchor': 'middle', class: 'viz-tick' }, svg, String(t));
      });

      rows.forEach(function (r, idx) {
        var y = top + idx * rowH;
        if (idx % 2 === 1) el('rect', { x: L, y: y, width: cw, height: rowH, fill: 'var(--bg2)', opacity: 0.45 }, svg);
        el('text', { x: L - 10, y: y + 26, 'text-anchor': 'end', fill: 'var(--fg)', style: 'font:500 12px var(--font-body)' }, svg, r.name);

        var bh = 8;
        // NC2 (+ TIR extension)
        el('rect', { x: L, y: y + 5, width: Math.max(2, sx(r.nc2) - L), height: bh, rx: 1.5, fill: COL.nc2 }, svg);
        if (r.tir != null) {
          el('rect', { x: sx(r.nc2), y: y + 5, width: Math.max(2, sx(r.tir) - sx(r.nc2)), height: bh, rx: 1, fill: COL.tir, opacity: 0.85 }, svg);
        }
        el('text', { x: sx(r.tir != null ? r.tir : r.nc2) + 5, y: y + 13, fill: COL.nc2, style: 'font:600 10.5px var(--font-mono)' }, svg,
          fmt(r.nc2) + (r.tir != null ? ' (' + fmt(r.tir) + ')' : ''));

        if (r.qwen != null) {
          el('rect', { x: L, y: y + 19, width: Math.max(2, sx(r.qwen) - L), height: bh, rx: 1.5, fill: COL.qwen, opacity: 0.88 }, svg);
          el('text', { x: sx(r.qwen) + 5, y: y + 27, fill: COL.qwen, style: 'font:10px var(--font-mono)' }, svg, fmt(r.qwen));
        }
        if (r.sup != null) {
          el('rect', { x: L, y: y + 31, width: Math.max(2, sx(r.sup) - L), height: 5, rx: 1, fill: COL.super, opacity: 0.78 }, svg);
        }
        if (r.nano != null) {
          el('rect', { x: L, y: y + 38, width: Math.max(2, sx(r.nano) - L), height: 4, rx: 1, fill: COL.nano, opacity: 0.7 }, svg);
        }

        var hit = el('rect', { x: 0, y: y, width: W, height: rowH, fill: 'transparent', style: 'cursor:pointer' }, svg);
        hit.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML = '<div class="tip-title"><i style="background:' + COL.nc2 + '"></i>' + r.name + '</div>' +
            '<div class="tip-val">NC2 30B: <b>' + fmt(r.nc2) + '</b>' + (r.tir != null ? ' · TIR <b>' + fmt(r.tir) + '</b>' : '') + '</div>' +
            '<div class="tip-sub">Qwen3.5-35B: ' + (r.qwen != null ? fmt(r.qwen) : '–') +
            ' · Super-120B: ' + (r.sup != null ? fmt(r.sup) : '–') +
            ' · Nano-30B: ' + (r.nano != null ? fmt(r.nano) : '–') + '</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        hit.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (ro) {
        if (grp === 'mc') ro.textContent = '数学与竞赛编程（含 TIR 括号值）：NC2-30B 全面压制同体量 Qwen3.5-35B-A3B，且在 AIME25/26、HMMT、LCB v6/Pro 上反超 4× 大的 Nemotron-3-Super-120B。';
        else if (grp === 'al') ro.textContent = '对齐与长文本：ArenaHard v2（+18.1）、IFBench（+12.7）与 NIAH@1M（99.0）大幅领先；但真正考长文推理的 AA-LCR（39.1 vs 58.5）与 LongBench v2（40.3 vs 59.0）差距近 20 分。';
        else ro.textContent = '知识 STEM 与 Agentic：全线落后 Qwen3.5-35B-A3B（SWE −19.0、τ²-Bench −22.3、Terminal Bench −19.4、BFCL −14.4、GPQA −8.1），印证论文自述“受限于底座知识预训练与智能体 RL 深度”。';
      }
    }

    function renderDelta() {
      clear(svg);
      var rows = BENCH.filter(function (r) { return r.qwen != null && r.name.indexOf(' – ') !== 0; }).map(function (r) {
        return { name: r.name, nc2: r.nc2, qwen: r.qwen, d: +(r.nc2 - r.qwen).toFixed(1), tir: r.tir };
      }).sort(function (a, b) { return b.d - a.d; });

      var rowH = 22, top = 34, bot = 28, L = 178, R = 42, W = 820;
      var H = top + rows.length * rowH + bot;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var cw = W - L - R;
      var lo = -26, hi = 24;
      function sx(v) { return L + ((v - lo) / (hi - lo)) * cw; }
      var x0 = sx(0);

      el('text', { x: L, y: 18, fill: COL.warn, style: 'font:600 11px var(--font-body)' }, svg, '← 落后 Qwen3.5-35B-A3B（百分点）');
      el('text', { x: W - R, y: 18, 'text-anchor': 'end', fill: COL.nc2, style: 'font:600 11px var(--font-body)' }, svg, '领先 Qwen3.5-35B-A3B（不含 TIR）→');

      [-25, -20, -15, -10, -5, 0, 5, 10, 15, 20].forEach(function (t) {
        var x = sx(t);
        el('line', { x1: x, y1: top, x2: x, y2: H - bot, class: 'viz-grid', stroke: t === 0 ? 'var(--fg)' : null, 'stroke-width': t === 0 ? 1.4 : 1 }, svg);
        el('text', { x: x, y: H - 10, 'text-anchor': 'middle', class: 'viz-tick' }, svg, (t > 0 ? '+' : '') + t);
      });

      var wins = 0, losses = 0;
      rows.forEach(function (r, idx) {
        if (r.d >= 0) wins++; else losses++;
        var y = top + idx * rowH;
        if (idx % 2 === 1) el('rect', { x: L, y: y, width: cw, height: rowH, fill: 'var(--bg2)', opacity: 0.4 }, svg);
        el('text', { x: L - 10, y: y + 15, 'text-anchor': 'end', fill: 'var(--fg)', style: 'font:500 11.5px var(--font-body)' }, svg, r.name);

        var col = r.d >= 0 ? COL.nc2 : COL.warn;
        var bx = r.d >= 0 ? x0 : sx(r.d);
        var bw = Math.max(2, Math.abs(sx(r.d) - x0));
        el('rect', { x: bx, y: y + 4, width: bw, height: 14, rx: 2, fill: col, opacity: 0.88 }, svg);
        el('text', {
          x: r.d >= 0 ? bx + bw + 5 : bx - 5, y: y + 15,
          'text-anchor': r.d >= 0 ? 'start' : 'end',
          fill: col, style: 'font:600 10.5px var(--font-mono)'
        }, svg, (r.d > 0 ? '+' : '') + fmt(r.d));

        var hit = el('rect', { x: 0, y: y, width: W, height: rowH, fill: 'transparent', style: 'cursor:pointer' }, svg);
        hit.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML = '<div class="tip-title"><i style="background:' + col + '"></i>' + r.name + '</div>' +
            '<div class="tip-val">NC2 ' + fmt(r.nc2) + ' vs Qwen3.5 ' + fmt(r.qwen) + '（Δ = ' + (r.d > 0 ? '+' : '') + fmt(r.d) + ' pp）</div>' +
            (r.tir != null ? '<div class="tip-sub">开启 TIR 后升至 ' + fmt(r.tir) + '（Δ = ' + (r.tir - r.qwen >= 0 ? '+' : '') + fmt(r.tir - r.qwen) + ' pp）</div>' : '');
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        hit.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (ro) ro.textContent = '不含 TIR 与双子项共 ' + rows.length + ' 项同口径基准中，NC2-30B 领先 ' + wins + ' 项（集中于对齐、数学、竞赛编程与 NIAH@1M），落后 ' + losses + ' 项（全部知识 STEM、长文推理、多语言与智能体）。';
    }

    function render() { if (mode === 'delta') renderDelta(); else renderGrouped(mode); }
    segInit('seg-bench', function (v) { mode = v; render(); });
    render();
  })();

  // ================= 3. #w-tts MOPD效率 / IMO缩放 / Codeforces ELO =================
  var CF = [
    { m: 'GPT-5.2 (high)',              elo: 2590, pct: 99.9, lcb: null, med: 59.6, grp: 'prop' },
    { m: 'Gemini-3 Pro',                elo: 2440, pct: 99.8, lcb: 90.7, med: 45.6, grp: 'prop' },
    { m: 'DeepSeek-V3.2-Speciale',      elo: 2353, pct: 99.7, lcb: 88.7, med: 43.1, grp: 'open' },
    { m: 'Qwen3.5-397B-A17B',           elo: 2350, pct: 99.7, lcb: 83.6, med: 31.4, grp: 'open' },
    { m: 'Nemotron-Cascade-2 (TIR)',    elo: 2345, pct: 99.7, lcb: 88.4, med: 36.8, grp: 'tir'  },
    { m: 'Kimi-K2.5-1T-Thinking',       elo: 2333, pct: 99.7, lcb: 85.0, med: 37.9, grp: 'open' },
    { m: 'Nemotron-Cascade-2-30B-A3B',  elo: 2320, pct: 99.6, lcb: 87.2, med: 27.6, grp: 'nc2'  },
    { m: 'GPT-OSS-120B (high)',         elo: 2320, pct: 99.6, lcb: 87.0, med: 31.1, grp: 'open' },
    { m: 'GPT-o4-mini (high)',          elo: 2266, pct: 99.5, lcb: 80.2, med: 29.8, grp: 'prop' },
    { m: 'Qwen3.5-122B-A10B',           elo: 2233, pct: 99.4, lcb: 78.9, med: 24.2, grp: 'open' },
    { m: 'Nemotron-3-Super-120B',       elo: 2212, pct: 99.4, lcb: 78.7, med: 23.2, grp: 'open' },
    { m: 'Qwen3.5-35B-A3B',             elo: 2181, pct: 99.1, lcb: 74.6, med: 17.8, grp: 'qwen' },
    { m: 'Qwen3-235B-Thinking-2507',    elo: 2119, pct: 98.6, lcb: 78.7, med: 17.5, grp: 'open' },
    { m: 'Nemotron-Cascade-14B (v1)',   elo: 2004, pct: 97.9, lcb: 74.6, med: 10.5, grp: 'open' },
    { m: 'Qwen3-Next-80B-A3B',          elo: 1894, pct: 96.8, lcb: 73.2, med: 7.5,  grp: 'open' },
    { m: 'Nemotron-3-Nano-30B-A3B',     elo: 1681, pct: 93.1, lcb: 68.3, med: 3.5,  grp: 'nano' }
  ];

  (function buildTTS() {
    var svg = document.getElementById('svg-tts');
    var tip = document.getElementById('tip-tts');
    var wrap = document.getElementById('stage-tts');
    var ro = document.getElementById('ro-tts');
    if (!svg) return;
    var mode = 'cf';

    function renderCF() {
      clear(svg);
      var rowH = 22, top = 34, bot = 28, L = 198, R = 68, W = 820;
      var H = top + CF.length * rowH + bot;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var cw = W - L - R;
      var lo = 1500, hi = 2650;
      function sx(v) { return L + ((v - lo) / (hi - lo)) * cw; }

      var leg = [['NC2-30B / TIR', COL.nc2], ['闭源前沿', COL.super], ['开源大模型', COL.gray], ['Qwen3.5-35B', COL.qwen]];
      var lx = 18;
      leg.forEach(function (it) {
        el('rect', { x: lx, y: 10, width: 10, height: 10, rx: 1.5, fill: it[1] }, svg);
        el('text', { x: lx + 14, y: 19, fill: 'var(--fg)', style: 'font:11px var(--font-body)' }, svg, it[0]);
        lx += it[0].length * 8.5 + 34;
      });

      [1600, 1800, 2000, 2200, 2400, 2600].forEach(function (t) {
        var x = sx(t);
        el('line', { x1: x, y1: top, x2: x, y2: H - bot, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - 10, 'text-anchor': 'middle', class: 'viz-tick' }, svg, String(t));
      });

      CF.forEach(function (d, idx) {
        var y = top + idx * rowH;
        var col = d.grp === 'nc2' ? COL.nc2 : (d.grp === 'tir' ? COL.tir : (d.grp === 'prop' ? COL.super : (d.grp === 'qwen' ? COL.qwen : COL.gray)));
        var isHL = d.grp === 'nc2' || d.grp === 'tir';
        if (isHL) el('rect', { x: 6, y: y, width: W - 12, height: rowH, rx: 2, fill: 'rgba(15,118,110,0.08)' }, svg);
        el('text', { x: L - 10, y: y + 15, 'text-anchor': 'end', fill: isHL ? col : 'var(--fg)', style: 'font:' + (isHL ? '700' : '500') + ' 11.5px var(--font-body)' }, svg, d.m);
        var bw = Math.max(4, sx(d.elo) - L);
        el('rect', { x: L, y: y + 4, width: bw, height: 14, rx: 2, fill: col, opacity: isHL ? 0.95 : 0.72 }, svg);
        el('text', { x: L + bw + 6, y: y + 15, fill: isHL ? col : 'var(--muted)', style: 'font:' + (isHL ? '700' : '500') + ' 10.5px var(--font-mono)' }, svg, d.elo + ' (' + fmt(d.pct) + '%)');

        var hit = el('rect', { x: 0, y: y, width: W, height: rowH, fill: 'transparent', style: 'cursor:pointer' }, svg);
        hit.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML = '<div class="tip-title"><i style="background:' + col + '"></i>' + d.m + '</div>' +
            '<div class="tip-val">Codeforces ELO: <b>' + d.elo + '</b>（Top ' + fmt(100 - d.pct) + '%）</div>' +
            '<div class="tip-sub">LCB v6: ' + (d.lcb != null ? fmt(d.lcb) : '–') + ' · LCB Pro 25Q2 Med: ' + fmt(d.med) + '%</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        hit.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (ro) ro.textContent = '表 6 全 16 模型 Codeforces（2501–2507 40 场）排行：30B-A3B 的 NC2（2320 / 2345 TIR）以 10–30× 更小参数追平 671B DeepSeek-V3.2-Speciale（2353）、397B Qwen3.5（2350）与 1T Kimi-K2.5（2333），比同底座 Nano-30B（1681）暴涨 +639 ELO。';
    }

    function renderMOPD() {
      clear(svg);
      var W = 820, H = 260;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var L = 66, R = 36, T = 36, B = 48;
      var cw = W - L - R, ch = H - T - B;
      var items = [
        { lab: 'Initial', sub: '0 步', hp: 71.5, cw: 40.6, hl: false },
        { lab: 'RLHF', sub: '100 步', hp: 81.7, cw: 68.6, hl: false },
        { lab: 'RLHF', sub: '160 步', hp: 80.7, cw: 71.2, hl: false },
        { lab: 'MOPD', sub: '52 步', hp: 85.5, cw: 71.0, hl: true }
      ];
      function sy(v) { return T + ch - ((v - 30) / 70) * ch; }

      [30, 40, 50, 60, 70, 80, 90, 100].forEach(function (t) {
        var y = sy(t);
        el('line', { x1: L, y1: y, x2: W - R, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, String(t));
      });
      // Legend
      el('rect', { x: L, y: 10, width: 11, height: 11, rx: 1.5, fill: COL.nc2 }, svg);
      el('text', { x: L + 16, y: 19, fill: 'var(--fg)', style: 'font:11.5px var(--font-body)' }, svg, 'ArenaHard v2 · Hard Prompt');
      el('rect', { x: L + 205, y: 10, width: 11, height: 11, rx: 1.5, fill: COL.moe }, svg);
      el('text', { x: L + 221, y: 19, fill: 'var(--fg)', style: 'font:11.5px var(--font-body)' }, svg, 'ArenaHard v2 · Creative Writing');

      var slot = cw / items.length;
      items.forEach(function (it, i) {
        var cx = L + (i + 0.5) * slot;
        var bw = 42, gap = 10;
        if (it.hl) el('rect', { x: cx - bw - gap, y: T, width: 2 * (bw + gap), height: ch, rx: 4, fill: 'rgba(15,118,110,0.07)' }, svg);
        var y1 = sy(it.hp), y2 = sy(it.cw);
        el('rect', { x: cx - bw - gap/2, y: y1, width: bw, height: T + ch - y1, rx: 2, fill: COL.nc2, opacity: it.hl ? 1 : 0.72 }, svg);
        el('text', { x: cx - bw/2 - gap/2, y: y1 - 6, 'text-anchor': 'middle', fill: COL.nc2, style: 'font:700 11.5px var(--font-mono)' }, svg, fmt(it.hp));
        el('rect', { x: cx + gap/2, y: y2, width: bw, height: T + ch - y2, rx: 2, fill: COL.moe, opacity: it.hl ? 1 : 0.72 }, svg);
        el('text', { x: cx + bw/2 + gap/2, y: y2 - 6, 'text-anchor': 'middle', fill: COL.moe, style: 'font:700 11.5px var(--font-mono)' }, svg, fmt(it.cw));
        el('text', { x: cx, y: H - 24, 'text-anchor': 'middle', fill: it.hl ? COL.nc2 : 'var(--fg)', style: 'font:' + (it.hl ? '700' : '600') + ' 12px var(--font-body)' }, svg, it.lab);
        el('text', { x: cx, y: H - 9, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:11px var(--font-mono)' }, svg, it.sub);
      });

      if (ro) ro.textContent = '表 3 步效对照：MOPD 仅用 52 步就把 Hard Prompt 拉升 +14.0（71.5 → 85.5）、Creative Writing 拉升 +30.4（40.6 → 71.0）；同等起点下 RLHF 跑满 160 步（3.1× 步数）Hard Prompt 仍停在 80.7，且在 100→160 步间略有回落。';
    }

    function renderIMO() {
      clear(svg);
      var W = 820, H = 276;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var L = 66, R = 215, T = 30, B = 44;
      var cw = W - L - R, ch = H - T - B;
      var pts = [
        { r: 1, v: 40.7 },
        { r: 2, v: 45.0 },
        { r: 3, v: 50.5 },
        { r: 4, v: 50.1 },
        { r: 5, v: 53.4 }
      ];
      function sx(r) { return L + ((r - 0.7) / 4.6) * cw; }
      function sy(v) { return T + ch - ((v - 30) / 42) * ch; }

      [30, 40, 50, 60, 70].forEach(function (t) {
        var y = sy(t);
        el('line', { x1: L, y1: y, x2: W - R, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, t + '%');
      });
      [1, 2, 3, 4, 5].forEach(function (r) {
        var x = sx(r);
        el('line', { x1: x, y1: T, x2: x, y2: T + ch, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - 22, 'text-anchor': 'middle', class: 'viz-tick' }, svg, 'Round ' + r);
      });
      el('text', { x: L + cw / 2, y: H - 6, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:11.5px var(--font-body)' }, svg, '生成-验证-修订（Generate-Verify-Refine）测试时迭代轮数');

      // Reference horizontal lines from Table 5
      var refs = [
        { v: 65.7, lab: 'Gemini Deep Think 65.7%', col: COL.super, dash: '2,3' },
        { v: 61.9, lab: 'DS-Math-V2 榜单人评 61.9%', col: COL.gray, dash: null },
        { v: 57.7, lab: 'DS-Math-V2 同判官复现 57.7%', col: COL.qwen, dash: '6,4' },
        { v: 35.7, lab: 'GPT-5.2-Thinking 35.7%', col: COL.nano, dash: '3,3' }
      ];
      refs.forEach(function (rf) {
        var y = sy(rf.v);
        el('line', { x1: L, y1: y, x2: W - R, y2: y, stroke: rf.col, 'stroke-width': 1.4, 'stroke-dasharray': rf.dash || '' }, svg);
        el('text', { x: W - R + 8, y: y + 4, fill: rf.col, style: 'font:600 10.5px var(--font-mono)' }, svg, rf.lab);
      });

      var dStr = pts.map(function (p, i) { return (i === 0 ? 'M' : 'L') + sx(p.r) + ',' + sy(p.v); }).join(' ');
      el('path', { d: dStr, fill: 'none', stroke: COL.nc2, 'stroke-width': 2.6 }, svg);
      pts.forEach(function (p) {
        var cx = sx(p.r), cy = sy(p.v);
        el('circle', { cx: cx, cy: cy, r: 5, fill: COL.nc2, stroke: 'var(--surface)', 'stroke-width': 1.8 }, svg);
        el('text', { x: cx, y: cy - 10, 'text-anchor': 'middle', fill: COL.nc2, style: 'font:700 11.5px var(--font-mono)' }, svg, fmt(p.v) + '%');
      });

      if (ro) ro.textContent = '图 4 & 表 5（Advanced 30 题，DeepSeek-V3.2-Speciale 64 审零票否决判官）：NC2 经 1→5 轮生成-验证-修订从 40.7% 升至 53.4%（总分 72.9%，Basic 92.5%）；同一判官下 671B DeepSeek-Math-V2 从榜单人评 61.9% 降至 57.7%（−4.2 pp）。';
    }

    function render() {
      if (mode === 'cf') renderCF();
      else if (mode === 'mopd') renderMOPD();
      else renderIMO();
    }
    segInit('seg-tts', function (v) { mode = v; render(); });
    render();
  })();
})();
