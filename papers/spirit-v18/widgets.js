// Spirit v1.8 精读页交互图（100% 自绘，不引用官网 © 2026 SPIRIT AI 保留图片）：
// 1. #w-arch   Headwise-Gated MoT 架构与 Moz1 vs Franka 双检查点差异交互图（源码 7eeaa12 实测）
// 2. #w-scale  幂律缩放曲线与 2.2M 小时外推风险模拟器（α: 0.0278 → 0.0347）
// 3. #w-eval   真机 Moz1 零样本/少样本（含 970 次 Wilson 95% CI）与 Franka 24 任务跨本体对照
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
    v18: '#0f766e',
    v18Light: '#14b8a6',
    v15: '#d97706',
    vlm: '#2563eb',
    expert: '#d95f02',
    state: '#7c3aed',
    xiaomi: '#4f46e5',
    pi05: '#64748b',
    warn: '#dc2626',
    gray: '#7c8696'
  };

  // ================= 1. #w-arch MoT 架构与 Moz1 vs Franka 差异 =================
  var ARCH_INFO = {
    vis: {
      moz1: '<b>多视角图像输入与 Qwen3-VL 视觉塔（0.804B，15.1%）</b>：24 层 ViT-1024 + 2×2 空间合并 + <b>DeepStack</b>（第 5/11/17 层深层注入）。Moz1 检查点输入 3 路相机：头部 <code>cam_high</code> 为 <b>360×480</b>（含俯仰几何校正 <code>use_cam_high_pitch_correction=true</code>，ROI <code>[390,214,890,979]</code>），左右腕各 <b>240×320</b>。',
      franka: '<b>多视角图像输入与 Qwen3-VL 视觉塔（0.804B，15.1%）</b>：与 Moz1 共用 24 层 ViT + DeepStack 结构，但 Franka 检查点全部 3 路相机均统一缩放到 <b>240×320</b>，且关闭 <code>cam_high</code> 俯仰校正（<code>use_cam_high_pitch_correction=false</code>）。'
    },
    prompt: {
      moz1: '<b>离散状态文本注入（<code>model/processing.py</code> L57–68）</b>：20 维本体状态经 1%/99% 分位 MinMax 归一到 [-1, 1] 后，先对 <code>state_mask_indices=[2, 9]</code>（双臂 Z 轴高度）置零，再量化成 <b>256 档离散整数</b>拼入 VLM 文本提示：<code>Task: {task}, State: {bins};</code>。',
      franka: '<b>离散状态文本注入 + 镜像假右臂（<code>frankarobot/processing.py</code> L85–101）</b>：Franka 7 维单臂先做刚体坐标变换（BASE 绕 Z −90°、TCP 绕 Y 180°）转轴角 <code>rotvec</code> 并映射夹爪（<code>(1−g)×0.12</code>），填入 20 维前 7 槽；槽 7–13 填<b>镜像 X 轴假右臂</b>（<code>-x,y,z,rot,0.12</code>），槽 14–19 填零！同时 Franka 掩掉全部 XYZ 位置 <code>[0,1,2,7,8,9]</code>（<code>mask_xyz_embedding=true</code>），且因 <code>use_state=false</code>，此文本串是模型读取本体的<b>唯一通道</b>。'
    },
    vlm_low: {
      moz1: '<b>Qwen3-4B 前 18 层（Layers 0–17，纯前缀因果自注意）</b>：<code>hidden=2560</code>，32 Q / 8 KV 头（<code>head_dim=128</code>），SwiGLU <code>intermediate=9728</code>，词表 151,936（输入/输出共享）。<b>前 18 层不挂动作专家</b>，仅处理图文与离散状态前缀，压缩视觉-语言表征后再喂给后半段联合层。',
      franka: '<b>Qwen3-4B 前 18 层（Layers 0–17，纯前缀因果自注意）</b>：结构与 Moz1 完全一致，微调时支持激活检查点（<code>vlm_use_sac=true</code>），且没有梯度截断（<code>detach_vlm_for_action=false</code>），动作流匹配梯度直穿 VLM 全 36 层（Moz1 设 20× 学习率差：VLM 2.5e-6 vs Expert 5e-5；Franka 为 10×：2.5e-5 vs 2.5e-4）。'
    },
    vlm_high: {
      moz1: '<b>Qwen3-4B 后 18 层（Layers 18–35，<code>layer_offset=18</code> MoT 联合注意）</b>：<code>qwen3_expert_layer_mapping_mode="last"</code>（<code>modeling_spirit.py</code> L257–335）。每层与对应 <code>ExpertLayer</code> 拼接 Q/K/V 执行非对称联合注意力：<b>前缀因果自看 → 连续状态看前缀+自身 → 动作块看前缀+状态+全双向动作块</b>。推理时前缀 KV 只需算一次并缓存复用 10 步去噪！',
      franka: '<b>Qwen3-4B 后 18 层（Layers 18–35，<code>layer_offset=18</code> MoT 联合注意）</b>：与 Moz1 结构同源，但因 <code>use_state=false</code>，后缀段不再包含连续状态 token（<code>num_state_tokens=0</code>），动作块直接与 VLM 前缀做跨模态联合注意力，且 RoPE 精度设为 BF16（Moz1 为 FP32）。'
    },
    expert: {
      moz1: '<b>18 层门控 MoT 动作专家（0.495B，9.3%；每层 27.3M）</b>：<code>width=1024</code>，<code>MLP=4096</code>，共享 VLM 的 32 Q / 8 KV × 128 头几何。三大源码关键设计（博客未写）：(1) <b>Headwise Gated Attention</b>（<code>q_proj</code> 多输出 32 个标量门，输出乘 <code>sigmoid(gate)</code>）；(2) <b>AdaRMSNorm</b> 接收正弦时间嵌入 <code>t→256→1024</code> 调制 scale/shift；(3) 推理用 <b>10 步欧拉积分</b>（t=1→0），且每步把未用填充维 <code>[20:32]</code> 强制重噪为 <code>noise×t</code>（L722）。',
      franka: '<b>18 层门控 MoT 动作专家（0.495B，9.3%；与 Moz1 同参量 5,321,724,056）</b>：尽管 <code>use_state=false</code>，<code>state_proj</code> 权重仍保留在 safetensors 中（故两份权重参数量逐个一致）。训练流匹配采用 <b>t ~ Beta(1.5, 1.0)×0.999+0.001</b>（重噪声偏置，与 π0 一致）、目标速度 <code>v* = ε − a</code>、MSE 损失。'
    },
    suffix: {
      moz1: '<b>Moz1 连续后缀与输出合约（<code>chunk_size=60</code>）</b>：开启 <b><code>use_state=true</code></b>（连续状态 token + VLM 文本双编码！）；动作块长 <b>60 步</b>（30 Hz 约 2.0 s），20 维真值填充至 32 维（左臂 7 + 右臂 7 + 躯干/头 6），增量空间 <code>delta_space="global"</code>。',
      franka: '<b>Franka 连续后缀与输出合约（<code>chunk_size=16</code>）</b>：关闭 <b><code>use_state=false</code></b>；动作块缩短为 <b>16 步</b>（约 1.07 s @ 15 Hz），增量空间切换为本体旋转系 <b><code>delta_space="rotary"</code></b>；后处理只取前 7 维做平移加法与旋转矢量乘法，并将夹爪按阈值 0.5 二值化（<code>frankarobot/processing.py</code> L112–124）。'
    }
  };

  (function buildArch() {
    var svg = document.getElementById('svg-arch');
    var detail = document.getElementById('arch-detail');
    var ro = document.getElementById('ro-arch');
    if (!svg) return;
    var ckpt = 'moz1';
    var sel = 'expert';

    function box(id, x, y, w, h, accent, t1, t2, t3) {
      var active = sel === id;
      var g = el('g', { style: 'cursor:pointer' }, svg);
      el('rect', {
        x: x, y: y, width: w, height: h, rx: 4,
        fill: active ? 'var(--surface)' : 'var(--bg2)',
        stroke: active ? accent : 'var(--line-strong)',
        'stroke-width': active ? 2.2 : 1.1
      }, g);
      el('rect', { x: x, y: y, width: 4.5, height: h, rx: 1, fill: accent }, g);
      el('text', { x: x + 13, y: y + 20, fill: 'var(--fg)', style: 'font:600 12px var(--font-body)' }, g, t1);
      if (t2) el('text', { x: x + 13, y: y + 37, fill: accent, style: 'font:600 10.5px var(--font-mono)' }, g, t2);
      if (t3) el('text', { x: x + 13, y: y + 53, fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, g, t3);
      g.addEventListener('click', function () { sel = id; render(); });
    }

    function render() {
      clear(svg);
      svg.setAttribute('viewBox', '0 0 820 318');
      var defs = el('defs', {}, svg);
      var mk = el('marker', { id: 'sp-arr', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
      el('path', { d: 'M0,1 L9,5 L0,9 Z', fill: 'var(--muted)' }, mk);
      var mkE = el('marker', { id: 'sp-arr-e', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
      el('path', { d: 'M0,1 L9,5 L0,9 Z', fill: COL.expert }, mkE);

      var isM = ckpt === 'moz1';

      // Tower headers
      el('text', { x: 18, y: 18, fill: COL.vlm, style: 'font:700 11.5px var(--font-body)' }, svg, '左塔 · Qwen3-VL-4B-Instruct 骨干（4.827B · 90.7%）');
      el('text', { x: 438, y: 18, fill: COL.expert, style: 'font:700 11.5px var(--font-body)' }, svg, '右塔 · 18 层 Headwise-Gated MoT 动作专家（0.495B · 9.3%）');

      // Left tower boxes
      box('vis', 18, 28, 182, 66, COL.vlm,
        '3 路相机 + ViT-24L',
        isM ? 'high 360×480(校正)' : '3 视角 240×320',
        'DeepStack [5,11,17] · 0.80B');

      box('prompt', 210, 28, 198, 66, COL.state,
        '指令 + 256-bin 离散状态',
        isM ? '掩码 Z [2,9]' : '掩码 XYZ + 镜像假右臂',
        'Task: ..., State: {bins};');

      box('vlm_low', 18, 114, 390, 62, COL.vlm,
        'Qwen3-4B 前半段 · Layers 0–17（纯 VLM 前缀，不挂专家）',
        'hidden=2560 · 32Q/8KV × 128 · Causal Attn',
        '压缩多视角图像 + 任务指令 + 文本状态；前 18 层零动作开销');

      box('vlm_high', 18, 196, 390, 80, COL.v18,
        'Qwen3-4B 后半段 · Layers 18–35（layer_offset=18）',
        'MoT 联合注意力（前缀 KV 缓存复用 10 步去噪）',
        '无 stop-gradient（detach_vlm=false）· 10–20× 分层学习率');

      // Right tower boxes
      box('suffix', 438, 28, 364, 66, isM ? COL.state : COL.v15,
        isM ? 'Moz1 后缀：连续 State + 60 步噪声块' : 'Franka 后缀：无 State + 16 步噪声块',
        isM ? 'use_state=true · horizon=60 · global delta' : 'use_state=false · horizon=16 · rotary delta',
        '32 维零填充（20 有效维）· t ~ Beta(1.5, 1.0) → AdaRMSNorm');

      // Asymmetric mask info pill in middle-right
      el('rect', { x: 438, y: 114, width: 364, height: 62, rx: 4, fill: 'var(--bg2)', stroke: 'var(--line-strong)', 'stroke-dasharray': '4,3' }, svg);
      el('text', { x: 450, y: 133, fill: 'var(--fg)', style: 'font:600 11.5px var(--font-body)' }, svg, '非对称注意力掩码（PackedAttention / FlashAttn-2）');
      el('text', { x: 450, y: 150, fill: 'var(--muted)', style: 'font:10.5px var(--font-mono)' }, svg, 'Prefix: 因果自看 | State: 看 Prefix+自身 (不看 Action)');
      el('text', { x: 450, y: 165, fill: COL.expert, style: 'font:600 10.5px var(--font-mono)' }, svg, 'Action Chunk: 看 Prefix + State + 全双向 Action 块');

      box('expert', 438, 196, 364, 80, COL.expert,
        '18 × ExpertLayer（仅挂载于 VLM 第 18–35 层）',
        'width=1024 · MLP=4096 · 32 头标量 Sigmoid 门控',
        '10 步欧拉流匹配 t: 1→0（每步重噪填充维 [20:32]）');

      // Vertical arrows left
      el('line', { x1: 109, y1: 94, x2: 109, y2: 112, stroke: 'var(--muted)', 'stroke-width': 1.5, 'marker-end': 'url(#sp-arr)' }, svg);
      el('line', { x1: 309, y1: 94, x2: 309, y2: 112, stroke: 'var(--muted)', 'stroke-width': 1.5, 'marker-end': 'url(#sp-arr)' }, svg);
      el('line', { x1: 213, y1: 176, x2: 213, y2: 194, stroke: 'var(--muted)', 'stroke-width': 1.5, 'marker-end': 'url(#sp-arr)' }, svg);
      // Vertical arrow right (suffix -> expert via right margin)
      el('path', { d: 'M786,94 L786,194', fill: 'none', stroke: COL.expert, 'stroke-width': 1.6, 'marker-end': 'url(#sp-arr-e)' }, svg);
      // Joint attention bidirectional arrows between vlm_high and expert
      el('line', { x1: 408, y1: 224, x2: 436, y2: 224, stroke: COL.expert, 'stroke-width': 2, 'marker-end': 'url(#sp-arr-e)' }, svg);
      el('line', { x1: 438, y1: 250, x2: 410, y2: 250, stroke: COL.v18, 'stroke-width': 1.6, 'stroke-dasharray': '3,2', 'marker-end': 'url(#sp-arr)' }, svg);
      el('text', { x: 423, y: 217, 'text-anchor': 'middle', fill: COL.expert, style: 'font:700 9.5px var(--font-mono)' }, svg, 'KV');
      el('text', { x: 423, y: 264, 'text-anchor': 'middle', fill: COL.v18, style: 'font:600 9px var(--font-mono)' }, svg, '梯度');

      // Bottom footer bar
      el('text', { x: 18, y: 302, fill: 'var(--muted)', style: 'font:11px var(--font-body)' }, svg, '点击任意模块查看精确源码行号与张量约定；两份 HF 权重总参数量严格相等：5,321,724,056（5.322B BF16）。');

      if (detail) detail.innerHTML = '<div>' + ARCH_INFO[sel][ckpt] + '</div>';
      if (ro) ro.textContent = isM
        ? '当前检查点：Spirit-v1.8-Moz1（Apache-2.0）· chunk=60 · use_state=true（文本+连续双编码）· cam_high 360×480 俯仰校正 · delta_space=global · FP32 RoPE。'
        : '当前检查点：Spirit-v1.8-Franka（Apache-2.0）· chunk=16 · use_state=false（仅文本 State + 镜像假右臂）· 3 路 240×320 · delta_space=rotary · BF16 RoPE。';
    }

    segInit('seg-arch', function (v) { ckpt = v; render(); });
    render();
  })();

  // ================= 2. #w-scale 幂律缩放曲线模拟器 =================
  (function buildScale() {
    var svg = document.getElementById('svg-scale');
    var slider = document.getElementById('sl-hours');
    var slVal = document.getElementById('sl-hours-v');
    var ro = document.getElementById('ro-scale');
    if (!svg || !slider) return;

    var a15 = 0.0278, a18 = 0.0347;
    // Anchor normalized relative MSE so E15(2.2e6) == E18(5000):
    // C18 / C15 = 5000^0.0347 / (2.2e6)^0.0278 = 0.895312
    var c18 = Math.pow(5000, a18) / Math.pow(2.2e6, a15);
    var showExtrap = true;
    var curH = 5000;

    function e15(h) { return Math.pow(h, -a15); }
    function e18(h) { return c18 * Math.pow(h, -a18); }
    function eq15Hours(h18) { return Math.pow(e18(h18), -1 / a15); }

    function render() {
      clear(svg);
      var W = 820, H = 278;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var L = 74, R = 36, T = 30, B = 48;
      var cw = W - L - R, ch = H - T - B;

      var minLog = Math.log10(300);
      var maxLog = showExtrap ? Math.log10(5e6) : Math.log10(1.5e5);
      var yMin = 0.56, yMax = 0.90;

      function sx(h) { return L + ((Math.log10(h) - minLog) / (maxLog - minLog)) * cw; }
      function sy(e) { return T + ch - ((e - yMin) / (yMax - yMin)) * ch; }

      // Extrapolation shaded zone (> 100,000 h)
      if (showExtrap) {
        var x100k = sx(1e5);
        el('rect', { x: x100k, y: T, width: W - R - x100k, height: ch, fill: 'rgba(220,38,38,0.06)' }, svg);
        el('line', { x1: x100k, y1: T, x2: x100k, y2: T + ch, stroke: COL.warn, 'stroke-width': 1.2, 'stroke-dasharray': '4,3' }, svg);
        el('text', { x: x100k + 6, y: T + 14, fill: COL.warn, style: 'font:600 10.5px var(--font-body)' }, svg, '未实测外推区（>100k h）');
      }

      // Grid Y
      [0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90].forEach(function (v) {
        var y = sy(v);
        el('line', { x1: L, y1: y, x2: W - R, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, fmt(v, 2));
      });

      // Grid X
      var xTicks = showExtrap
        ? [[500, '500h'], [5000, '5k h'], [50000, '50k h'], [1e5, '100k h'], [1e6, '1M h'], [2.2e6, '2.2M h']]
        : [[500, '500h'], [1000, '1k h'], [5000, '5k h'], [20000, '20k h'], [50000, '50k h'], [1e5, '100k h']];
      xTicks.forEach(function (t) {
        var x = sx(t[0]);
        el('line', { x1: x, y1: T, x2: x, y2: T + ch, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - 24, 'text-anchor': 'middle', class: 'viz-tick' }, svg, t[1]);
      });
      el('text', { x: L + cw / 2, y: H - 6, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:11.5px var(--font-body)' }, svg, '预训练数据规模（小时，对数轴）');
      el('text', { x: 18, y: 18, fill: 'var(--muted)', style: 'font:600 11px var(--font-body)' }, svg, '纵轴：归一化相对动作 MSE');

      // Legend
      el('line', { x1: 215, y1: 14, x2: 237, y2: 14, stroke: COL.v15, 'stroke-width': 2.5 }, svg);
      el('text', { x: 243, y: 18, fill: 'var(--fg)', style: 'font:600 11.5px var(--font-body)' }, svg, 'Spirit v1.5 (α = 0.0278)');
      el('line', { x1: 428, y1: 14, x2: 450, y2: 14, stroke: COL.v18, 'stroke-width': 2.5 }, svg);
      el('text', { x: 456, y: 18, fill: 'var(--fg)', style: 'font:600 11.5px var(--font-body)' }, svg, 'Spirit v1.8 (α = 0.0347, +24.8%)');

      // Draw curves (solid up to 100k h, dashed above 100k h)
      function drawCurve(fn, col, maxH, dash) {
        var pts = [];
        var lo = Math.log10(400), hi = Math.log10(maxH);
        for (var i = 0; i <= 80; i++) {
          var h = Math.pow(10, lo + (i / 80) * (hi - lo));
          var yv = fn(h);
          if (yv >= yMin && yv <= yMax) pts.push(sx(h) + ',' + sy(yv));
        }
        if (pts.length > 1) {
          el('path', { d: 'M' + pts.join(' L'), fill: 'none', stroke: col, 'stroke-width': 2.5, 'stroke-dasharray': dash || '' }, svg);
        }
      }
      drawCurve(e15, COL.v15, 1e5, '');
      drawCurve(e18, COL.v18, 1e5, '');
      if (showExtrap) {
        // Dashed continuation 100k -> 4.5M
        var p15 = [], p18 = [];
        for (var j = 0; j <= 40; j++) {
          var hh = Math.pow(10, 5 + (j / 40) * (Math.log10(4.5e6) - 5));
          p15.push(sx(hh) + ',' + sy(e15(hh)));
          if (e18(hh) >= yMin) p18.push(sx(hh) + ',' + sy(e18(hh)));
        }
        el('path', { d: 'M' + p15.join(' L'), fill: 'none', stroke: COL.v15, 'stroke-width': 2, 'stroke-dasharray': '5,4', opacity: 0.75 }, svg);
        if (p18.length > 1) el('path', { d: 'M' + p18.join(' L'), fill: 'none', stroke: COL.v18, 'stroke-width': 2, 'stroke-dasharray': '5,4', opacity: 0.75 }, svg);
      }

      // Highlight selected curH on v1.8 and horizontal bridge to v1.5
      var yCur = e18(curH);
      var hEq = eq15Hours(curH);
      var xCur = sx(curH), pyCur = sy(yCur);
      el('circle', { cx: xCur, cy: pyCur, r: 5.5, fill: COL.v18, stroke: 'var(--surface)', 'stroke-width': 1.8 }, svg);
      el('text', { x: xCur, y: pyCur + 18, 'text-anchor': 'middle', fill: COL.v18, style: 'font:700 10.5px var(--font-mono)' }, svg,
        'v1.8 @ ' + (curH >= 1000 ? fmt(curH / 1000, curH >= 10000 ? 0 : 1) + 'k' : curH) + 'h');

      var maxXVal = showExtrap ? 4.5e6 : 1.4e5;
      if (hEq <= maxXVal) {
        var xEq = sx(hEq);
        el('line', { x1: xCur, y1: pyCur, x2: xEq, y2: pyCur, stroke: COL.v15, 'stroke-width': 1.5, 'stroke-dasharray': '3,2' }, svg);
        el('circle', { cx: xEq, cy: pyCur, r: 5, fill: COL.v15, stroke: 'var(--surface)', 'stroke-width': 1.6 }, svg);
        var eqTxt = hEq >= 1e6 ? fmt(hEq / 1e6, 2) + 'M h' : (hEq >= 1e3 ? fmt(hEq / 1e3, 1) + 'k h' : Math.round(hEq) + ' h');
        el('text', { x: Math.min(W - R - 45, xEq), y: pyCur - 10, 'text-anchor': 'middle', fill: COL.v15, style: 'font:700 10.5px var(--font-mono)' }, svg,
          'v1.5 等效 ' + eqTxt);
      }

      // Fixed reference badge: v1.8@500h vs v1.5@5000h
      var x500 = sx(500), y500 = sy(e18(500));
      var x5k = sx(5000), y5k15 = sy(e15(5000));
      el('circle', { cx: x500, cy: y500, r: 3.5, fill: COL.v18 }, svg);
      el('circle', { cx: x5k, cy: y5k15, r: 3.5, fill: COL.v15 }, svg);

      var ratio = hEq / curH;
      var eqStr = hEq >= 1e6 ? fmt(hEq / 1e6, 2) + 'M h' : fmt(hEq / 1e3, 1) + 'k h';
      if (slVal) slVal.textContent = curH >= 1000 ? fmt(curH / 1000, 1) + 'k h' : curH + ' h';
      if (ro) ro.textContent = '滑块位置 v1.8 @ ' + (curH >= 1000 ? fmt(curH/1000, 1) + 'k h' : curH + ' h') +
        ' → 幂律反推 v1.5 需约 ' + eqStr + '（' + Math.round(ratio) + '× 数据倍差）；数据增 10× 时，v1.8 相对误差降 7.68%（= v1.5 需 17.71× ≈ 18× 数据）。注：纵轴按官方 5k↔2.2M 锚点归一化，官方未公布原始 MSE 绝对值表。';
    }

    slider.addEventListener('input', function () {
      curH = Math.round(Math.pow(10, parseFloat(slider.value)));
      render();
    });
    segInit('seg-scale', function (v) { showExtrap = (v === 'extrap'); render(); });
    render();
  })();

  // ================= 3. #w-eval Moz1 真机（Wilson CI）与 Franka 跨本体 =================
  (function buildEval() {
    var svg = document.getElementById('svg-eval');
    var tip = document.getElementById('tip-eval');
    var wrap = document.getElementById('stage-eval');
    var ro = document.getElementById('ro-eval');
    if (!svg) return;
    var mode = 'moz1';

    function renderMoz1() {
      clear(svg);
      var W = 820, H = 276;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var L = 66, R = 36, T = 40, B = 52;
      var cw = W - L - R, ch = H - T - B;
      function sy(v) { return T + ch - (v / 80) * ch; }

      [0, 20, 40, 60, 80].forEach(function (t) {
        var y = sy(t);
        el('line', { x1: L, y1: y, x2: W - R, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, t + '%');
      });

      var leg = [['Spirit v1.8', COL.v18], ['Xiaomi-Robotics-1', COL.xiaomi], ['π0.5', COL.pi05]];
      var lx = L;
      leg.forEach(function (it) {
        el('rect', { x: lx, y: 11, width: 11, height: 11, rx: 1.5, fill: it[1] }, svg);
        el('text', { x: lx + 16, y: 20, fill: 'var(--fg)', style: 'font:600 11.5px var(--font-body)' }, svg, it[0]);
        lx += it[0].length * 9 + 46;
      });

      var groups = [
        {
          title: 'Moz1 零样本评测（66 未见场景 · 194 指令 × 5 次 = 970 回合/模型）',
          sub: '含精确 Wilson 95% 置信区间误差线',
          bars: [
            { name: 'Spirit v1.8', v: 40.4, lo: 37.4, hi: 43.5, col: COL.v18, note: '相对 Xiaomi +152.5%，相对 π0.5 +236.7%' },
            { name: 'Xiaomi-Robotics-1', v: 16.0, lo: 13.8, hi: 18.4, col: COL.xiaomi, note: '同量 Moz1 遥操适配' },
            { name: 'π0.5', v: 12.0, lo: 10.1, hi: 14.2, col: COL.pi05, note: '同量 Moz1 遥操适配' }
          ]
        },
        {
          title: 'Moz1 少样本微调（每类任务 20 演示 · 31 场景 94 测试例）',
          sub: '博客未披露每例重复次数，不画 CI',
          bars: [
            { name: 'Spirit v1.8', v: 62.2, lo: null, hi: null, col: COL.v18, note: '较零样本 +21.8 pp，相对 Xiaomi +58.7%' },
            { name: 'Xiaomi-Robotics-1', v: 39.2, lo: null, hi: null, col: COL.xiaomi, note: '较零样本 +23.2 pp' },
            { name: 'π0.5', v: 27.5, lo: null, hi: null, col: COL.pi05, note: '较零样本 +15.5 pp' }
          ]
        }
      ];

      groups.forEach(function (g, gi) {
        var gx = L + gi * (cw / 2) + 20;
        var gw = cw / 2 - 40;
        var bw = 64, gap = 24;
        var startX = gx + (gw - (3 * bw + 2 * gap)) / 2;

        g.bars.forEach(function (b, bi) {
          var x = startX + bi * (bw + gap);
          var y = sy(b.v);
          el('rect', { x: x, y: y, width: bw, height: T + ch - y, rx: 2.5, fill: b.col, opacity: bi === 0 ? 0.95 : 0.78, style: 'cursor:pointer' }, svg);
          if (b.lo != null) {
            var yLo = sy(b.lo), yHi = sy(b.hi), cx = x + bw / 2;
            el('line', { x1: cx, y1: yHi, x2: cx, y2: yLo, stroke: 'var(--fg)', 'stroke-width': 1.5 }, svg);
            el('line', { x1: cx - 6, y1: yHi, x2: cx + 6, y2: yHi, stroke: 'var(--fg)', 'stroke-width': 1.5 }, svg);
            el('line', { x1: cx - 6, y1: yLo, x2: cx + 6, y2: yLo, stroke: 'var(--fg)', 'stroke-width': 1.5 }, svg);
          }
          el('text', { x: x + bw / 2, y: (b.hi != null ? sy(b.hi) : y) - 7, 'text-anchor': 'middle', fill: b.col, style: 'font:700 12px var(--font-mono)' }, svg, fmt(b.v) + '%');

          var hit = el('rect', { x: x - 4, y: T, width: bw + 8, height: ch, fill: 'transparent', style: 'cursor:pointer' }, svg);
          hit.addEventListener('mousemove', function (ev) {
            var rect = wrap.getBoundingClientRect();
            tip.innerHTML = '<div class="tip-title"><i style="background:' + b.col + '"></i>' + b.name + '</div>' +
              '<div class="tip-val">成功率：<b>' + fmt(b.v) + '%</b>' + (b.lo != null ? '（95% CI ' + fmt(b.lo) + '%–' + fmt(b.hi) + '%）' : '') + '</div>' +
              '<div class="tip-sub">' + b.note + '</div>';
            placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
          });
          hit.addEventListener('mouseleave', function () { tip.hidden = true; });
        });

        el('text', { x: gx + gw / 2, y: H - 28, 'text-anchor': 'middle', fill: 'var(--fg)', style: 'font:600 11.5px var(--font-body)' }, svg, gi === 0 ? 'Moz1 零样本（n = 970/模型）' : 'Moz1 少样本（20 演示/类 · 94 例）');
        el('text', { x: gx + gw / 2, y: H - 11, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, svg, g.sub);
      });

      if (ro) ro.textContent = 'Moz1 零样本 n=970 下三者 95% Wilson 置信区间完全不重叠（v1.8 [37.4%, 43.5%] vs Xiaomi [13.8%, 18.4%] vs π0.5 [10.1%, 14.2%]），统计优势显著；但须注意所有模型均经等量 Moz1 遥操数据适配（§2.2）。';
    }

    function renderFranka() {
      clear(svg);
      var W = 820, H = 250;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var L = 238, R = 64, T = 36, B = 36;
      var cw = W - L - R, ch = H - T - B;
      function sx(v) { return L + (v / 100) * cw; }

      [0, 20, 40, 60, 80, 100].forEach(function (t) {
        var x = sx(t);
        el('line', { x1: x, y1: T, x2: x, y2: T + ch, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - 12, 'text-anchor': 'middle', class: 'viz-tick' }, svg, t + '%');
      });

      el('text', { x: 18, y: 20, fill: 'var(--fg)', style: 'font:600 12px var(--font-body)' }, svg, 'Franka 单臂跨本体评测（24 任务 = 17 域内 ID + 7 域外 OOD；开源 Franka 数据占预训练 <1%）');

      var rows = [
        { lab: 'Spirit v1.8 · 域内 ID（推算均分*）', v: 71.7, col: COL.v18Light, dash: true, note: '按 24 题无权加权反推：(24×66.2 − 7×52.9) / 17 = 71.68%（原文未直接刊出）' },
        { lab: 'Spirit v1.8 · 全部 24 任务总计', v: 66.2, col: COL.v18, dash: false, note: '官方正文直报数值，领先第二名开源基线 +15.2 个百分点' },
        { lab: 'Spirit v1.8 · 域外 OOD（7 任务）', v: 52.9, col: COL.state, dash: false, note: '未见指令/物体/场景组合泛化成功率' },
        { lab: '次优开源基线 · 总计（反推）', v: 51.0, col: COL.pi05, dash: true, note: '由“领先第二名 +15.2 pp”反推 66.2 − 15.2 = 51.0%；博客正文未具名该基线并缺逐项表' }
      ];

      var rowH = ch / rows.length;
      rows.forEach(function (r, idx) {
        var y = T + idx * rowH;
        el('text', { x: L - 10, y: y + rowH / 2 + 4, 'text-anchor': 'end', fill: 'var(--fg)', style: 'font:500 12px var(--font-body)' }, svg, r.lab);
        var bw = Math.max(4, sx(r.v) - L);
        el('rect', {
          x: L, y: y + 9, width: bw, height: rowH - 18, rx: 3,
          fill: r.col, opacity: r.dash ? 0.65 : 0.92,
          stroke: r.dash ? r.col : 'none', 'stroke-width': r.dash ? 1.5 : 0, 'stroke-dasharray': r.dash ? '4,3' : ''
        }, svg);
        el('text', { x: L + bw + 8, y: y + rowH / 2 + 4, fill: r.col, style: 'font:700 12px var(--font-mono)' }, svg, fmt(r.v) + '%' + (r.dash ? '*' : ''));

        var hit = el('rect', { x: 0, y: y, width: W, height: rowH, fill: 'transparent', style: 'cursor:pointer' }, svg);
        hit.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML = '<div class="tip-title"><i style="background:' + r.col + '"></i>' + r.lab + '</div>' +
            '<div class="tip-val">成功率：<b>' + fmt(r.v) + '%</b></div>' +
            '<div class="tip-sub">' + r.note + '</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        hit.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (ro) ro.textContent = '标 * 项为依据博客实报数值反推（次优基线 66.2−15.2=51.0%；若 24 题等权则 17 项 ID 均分 71.7%）。须注意开源 HF 上已单独提供 Spirit-v1.8-Franka 微调检查点，博客未详述各基线的 Franka 适配训练预算。';
    }

    function render() { if (mode === 'moz1') renderMoz1(); else renderFranka(); }
    segInit('seg-eval', function (v) { mode = v; render(); });
    render();
  })();
})();
