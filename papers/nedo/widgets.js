// NeDO (Neural Deformable Optimizer, Zhou et al. 2026-12-02) 精读页交互图：
// 1. #w-arch   113,574 参数 GNN 与 Alg. 1 + CUDA Graph 条件节点管线点击拆解 & 图 32 耗时/参数分布
// 2. #w-mech   §5 三大涌现机制：表 3 六频段能量消除（NeDO vs PCG）· 式 (13) 隐式预条件模拟器 · 表 2/5 消融对比
// 3. #w-bench  表 1 Two layers / Breakdancing 穿透与帧率对比 · 表 4 全部 17 个收敛场景 Eff. FPS 全景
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
    var w = wrap.clientWidth, tw = tip.offsetWidth || 240, th = tip.offsetHeight || 82;
    var left = px + 14;
    if (left + tw > w - 8) left = px - tw - 14;
    if (left < 8) left = 8;
    var top = py - th - 10;
    if (top < 6) top = py + 14;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function bindTip(node, tip, wrap, html) {
    node.addEventListener('mouseenter', function (ev) {
      var r = wrap.getBoundingClientRect();
      tip.innerHTML = html;
      placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
    });
    node.addEventListener('mousemove', function (ev) {
      var r = wrap.getBoundingClientRect();
      placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
    });
    node.addEventListener('mouseleave', function () { tip.hidden = true; });
  }

  var COL = {
    teal: '#0f766e',
    tealFill: 'rgba(15,118,110,0.12)',
    blue: '#0284c7',
    blueFill: 'rgba(2,132,199,0.12)',
    amber: '#d97706',
    amberFill: 'rgba(217,119,6,0.13)',
    red: '#dc2626',
    redFill: 'rgba(220,38,38,0.11)',
    purple: '#7c3aed',
    purpleFill: 'rgba(124,58,237,0.12)',
    green: '#15803d',
    greenFill: 'rgba(21,128,61,0.12)',
    gray: '#64748b'
  };

  function addArrowDefs(svg, prefix) {
    var defs = el('defs', {}, svg);
    [
      ['arr-teal', COL.teal],
      ['arr-blue', COL.blue],
      ['arr-amber', COL.amber],
      ['arr-purple', COL.purple],
      ['arr-red', COL.red],
      ['arr-gray', '#94a3b8']
    ].forEach(function (sp) {
      var m = el('marker', {
        id: prefix + '-' + sp[0], viewBox: '0 0 10 10', refX: '8.5', refY: '5',
        markerWidth: '6.5', markerHeight: '6.5', orient: 'auto-start-reverse'
      }, defs);
      el('path', { d: 'M 0 1.2 L 9.5 5 L 0 8.8 z', fill: sp[1] }, m);
    });
  }

  // ===========================================================================
  // 1. #w-arch  NeDO 113,574 参数架构 & CUDA Graph 条件节点管线 / 图 32 耗时拆解
  // ===========================================================================
  (function initArchWidget() {
    var svg = document.getElementById('w-arch-svg');
    if (!svg) return;
    var detail = document.getElementById('w-arch-detail');
    var tip = document.getElementById('w-arch-tip');
    var wrap = svg.parentNode;
    var readout = document.getElementById('w-arch-readout');
    var mode = 'pipeline';
    var selected = 'gnn';

    var NODES = [
      {
        id: 'grad', x: 24, y: 42, w: 170, h: 78, col: COL.blue, fill: COL.blueFill,
        title: '1. 增量势能梯度 ∇G', sub: 'FP32 · Warp 核函数', tag: '8.5% 耗时',
        desc: '<b>对应代码：</b><code>nedo/energy/physical.py</code>、<code>contact.py</code>、<code>tet.py</code>、<code>stitch.py</code>。<br>' +
          '<b>数学输入：</b>隐式欧拉增量势能梯度 g = ∇<sub>X</sub>G(X<sup>(k)</sup>)，汇总惯性项、无对数稳定 Neo-Hookean 膜弹性、铰链弯曲、三次接触势 k<sub>c</sub>(max(r<sub>c</sub>−d<sub>p</sub>,0))³ 与光滑库仑摩擦。网络<b>绝不接收</b>位置、质量、材料参数或黑塞阵，因此未见四面体弹性、缝合与断裂能量可零重训即插即用。'
      },
      {
        id: 'feat', x: 230, y: 42, w: 186, h: 78, col: COL.purple, fill: COL.purpleFill,
        title: '2. 梯度历史归一化', sub: '9 通道 · soft_clip', tag: 'fused_reduce/encode',
        desc: '<b>对应代码：</b><code>nedo/nn/network.py:12–41</code> &amp; <code>fused.py:59–120</code>。<br>' +
          '<b>核查差异：</b>论文正文写 k<sub>his</sub>=3（21 通道），但官方代码 <code>50b39c7</code> 与论文声称的 <b>113,574</b> 精确参数量均对应 <b>k<sub>his</sub>=1（9 通道）</b>：[g/RMS(g), g<sub>prev</sub>/RMS(g), δx<sub>prev</sub>/s<sub>prev</sub>]，并施加 <code>10·tanh(x/10)</code> 软截断防梯度爆炸。固定点（pinned）梯度清零且不参与 RMS 统计。'
      },
      {
        id: 'gnn', x: 452, y: 42, w: 196, h: 78, col: COL.teal, fill: COL.tealFill,
        title: '3. 单层 96 维 GNN', sub: '1-ring 均值 + 4×FFN', tag: '113,574 参数',
        desc: '<b>对应代码：</b><code>nedo/nn/network.py:107–168</code> &amp; <code>fused.py:123–170</code>。<br>' +
          '<b>精确参数账本：</b><code>input_encoder</code> 9→96→96 (10,272) + 单层 <code>MeanGraphBlock</code> [LN+proj+LN+96→384→96 GELU] (83,904) + <code>output_norm</code> (192) + <code>direction_head</code> 96→96→3 (9,603) + <code>scale_head</code> 96→96→3 (9,603) = <b>精确 113,574</b>。推理采用手写 4 阶段 FP16 Triton 融合核，LayerNorm 参数预折叠进线性层，邻居表按 SoA 内存合并排布。'
      },
      {
        id: 'heads', x: 684, y: 42, w: 172, h: 78, col: COL.teal, fill: COL.tealFill,
        title: '4. 方向 × 三轴尺度', sub: 'tanh(d) · exp(log_s)', tag: '15.8% 耗时',
        desc: '<b>对应代码：</b><code>network.py:132–175</code> &amp; <code>fused.py:174–188</code>。<br>' +
          '<b>关键核查：</b>论文式 (8) 写作标量步长 s<sup>(k)</sup> ∈ ℝ，但官方源码 <code>scale_head</code> 输出 <b>3 维独立三轴对数步长</b> <code>log_scale ∈ ℝ³</code>（初始 10⁻⁴，下限 MIN_LOG_SCALE=-20），调整量经 <code>2·tanh(z/2)−1 ∈ (−3,+1)</code> 限幅，且全局池化在 Triton 中用 <code>2³²</code> 定点 <code>int64 atomic_add</code> 保证确定性。'
      },
      {
        id: 'dat', x: 452, y: 192, w: 204, h: 82, col: COL.amber, fill: COL.amberFill,
        title: '5. DAT 截断 + 图内 DCD', sub: 'wp.capture_if 动态刷新', tag: 'CD+DAT 64.9%',
        desc: '<b>对应代码：</b><code>nedo/collision/dat.py</code>（改自 NVIDIA Newton）&amp; <code>nedo/solver/graph.py:459–551</code>。<br>' +
          '<b>CUDA Graph 秘密：</b>论文称既动态触发 DCD 又捕获进 CUDA Graph——源码揭晓答案：用 Warp <b>CUDA Graph 条件节点</b>（<code>wp.capture_while</code> + <code>wp.capture_if</code>）实现全 GPU 驻留迭代！仅当某点距锚点位移 ≥ 0.5γr<sub>q</sub> 时在图内原地触发哈希重检，只在接触对超出预留容量时才回退 CPU 重建。'
      },
      {
        id: 'hist', x: 112, y: 192, w: 244, h: 82, col: COL.red, fill: COL.redFill,
        title: '6. 尺度限幅 Π_s & 历史回写', sub: 'log_s ≤ log(0.5γr_q) · 写真实 δX', tag: '防失控反馈',
        desc: '<b>对应代码：</b><code>nedo/solver/solver.py:95,100,243</code> &amp; <code>graph.py:67–87</code>。<br>' +
          '<b>具体实现：</b>论文 Alg. 1 第 20 行抽象写作 Π<sub>s</sub>(s, ΔX, δX)；源码落实为将三轴 <code>log_scale</code> 硬上限锁在 <code>log(0.5 · γ · r_q)</code>（DAT 单步安全半径），防止频繁截断引发步长雪球失控；同时历史缓冲 <code>last_update</code> 写回<b>截断后的实际位移</b> <code>proposal − current</code>。'
      }
    ];

    function renderPipeline() {
      svg.setAttribute('viewBox', '0 0 880 318');
      clear(svg);
      addArrowDefs(svg, 'na');

      // Outer CUDA Graph capture boundary
      el('rect', {
        x: 12, y: 14, width: 856, height: 288, rx: 7,
        fill: 'none', stroke: 'var(--line-strong)', 'stroke-dasharray': '6 4', 'stroke-width': 1.2
      }, svg);
      el('text', {
        x: 24, y: 31, fill: 'var(--muted)', style: 'font:11px var(--font-mono)'
      }, svg, 'IterationGraph (CUDA Graph 驻留循环 · wp.capture_while k = 0 … K−1 · 点击任意模块查看源码与核查)');

      // Forward arrows (top row)
      [
        [194, 81, 228, 81, 'arr-blue'],
        [416, 81, 450, 81, 'arr-purple'],
        [648, 81, 682, 81, 'arr-teal']
      ].forEach(function (a) {
        el('line', {
          x1: a[0], y1: a[1], x2: a[2], y2: a[3],
          stroke: a[4] === 'arr-blue' ? COL.blue : (a[4] === 'arr-purple' ? COL.purple : COL.teal),
          'stroke-width': 1.8, 'marker-end': 'url(#na-' + a[4] + ')'
        }, svg);
      });

      // Down arrow heads -> DAT
      el('path', {
        d: 'M 770 120 L 770 233 L 658 233',
        fill: 'none', stroke: COL.amber, 'stroke-width': 1.8, 'marker-end': 'url(#na-arr-amber)'
      }, svg);
      el('text', {
        x: 778, y: 174, fill: COL.amber, style: 'font:11px var(--font-mono)'
      }, svg, '候选步 ΔX');

      // DAT -> hist
      el('line', {
        x1: 452, y1: 233, x2: 358, y2: 233,
        stroke: COL.red, 'stroke-width': 1.8, 'marker-end': 'url(#na-arr-red)'
      }, svg);
      el('text', {
        x: 405, y: 224, 'text-anchor': 'middle', fill: COL.red, style: 'font:10.5px var(--font-mono)'
      }, svg, '真实步 δX');

      // Loop back hist -> grad & feat
      el('path', {
        d: 'M 112 233 L 58 233 L 58 122',
        fill: 'none', stroke: COL.blue, 'stroke-width': 1.7, 'stroke-dasharray': '5 3',
        'marker-end': 'url(#na-arr-blue)'
      }, svg);
      el('text', {
        x: 64, y: 174, fill: COL.blue, style: 'font:10.5px var(--font-mono)'
      }, svg, 'X^(k+1)');

      el('path', {
        d: 'M 278 192 L 278 122',
        fill: 'none', stroke: COL.purple, 'stroke-width': 1.5, 'stroke-dasharray': '4 3',
        'marker-end': 'url(#na-arr-purple)'
      }, svg);
      el('text', {
        x: 285, y: 162, fill: COL.purple, style: 'font:10.5px var(--font-mono)'
      }, svg, '历史 (g, δX, log_s)');

      // Draw nodes
      NODES.forEach(function (n) {
        var isSel = n.id === selected;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', {
          x: n.x, y: n.y, width: n.w, height: n.h, rx: 6,
          fill: isSel ? n.fill : 'var(--surface)',
          stroke: n.col, 'stroke-width': isSel ? 2.4 : 1.4
        }, g);
        el('text', {
          x: n.x + 12, y: n.y + 24, fill: 'var(--fg)',
          style: 'font:600 12.5px var(--font-body)'
        }, g, n.title);
        el('text', {
          x: n.x + 12, y: n.y + 44, fill: 'var(--muted)',
          style: 'font:11px var(--font-mono)'
        }, g, n.sub);
        // Pill badge
        var tw = n.tag.length * 6.5 + 16;
        el('rect', {
          x: n.x + 12, y: n.y + n.h - 24, width: Math.min(tw + 14, n.w - 24), height: 17, rx: 8.5,
          fill: n.fill, stroke: n.col, 'stroke-width': 0.8
        }, g);
        el('text', {
          x: n.x + 19, y: n.y + n.h - 12, fill: n.col,
          style: 'font:600 10px var(--font-mono)'
        }, g, n.tag);

        g.addEventListener('click', function () {
          selected = n.id;
          renderPipeline();
        });
      });

      var cur = NODES.filter(function (x) { return x.id === selected; })[0];
      if (detail && cur) {
        detail.hidden = false;
        detail.innerHTML = cur.desc;
      }
      if (readout) {
        readout.textContent = '总参数量 = 113,574（FP16 权重仅 227 KB，全塞进 GPU L2 缓存） · 推理 4 阶段融合 Triton 核 · 碰撞检测与 DAT 占单步 64.9%。';
      }
    }

    function renderProfile() {
      svg.setAttribute('viewBox', '0 0 880 310');
      clear(svg);
      if (detail) detail.hidden = true;

      // Left panel: Fig. 32 Step Time Breakdown
      el('text', { x: 24, y: 26, class: 'viz-lab' }, svg, '图 32 · Two layers (10 iter) 单步耗时占比');
      var prof = [
        { k: 'Collision Detection', pct: 53.5, col: COL.amber, note: '动态空间哈希广相 + 窄相过滤，仍是头号瓶颈' },
        { k: 'Network Forward', pct: 15.8, col: COL.teal, note: '4 阶段 FP16 融合 Triton 核（10 次迭代合计）' },
        { k: 'Divide & Truncate', pct: 11.4, col: COL.red, note: 'VT/EE 分隔平面截断与锚点半径检查' },
        { k: 'Others (Predict/Sync)', pct: 10.7, col: COL.gray, note: '惯性预测、状态回写、引脚约束与开销' },
        { k: 'Gradients ∇G', pct: 8.5, col: COL.blue, note: 'Warp 并行计算弹性、弯曲、接触与摩擦梯度' }
      ];
      var bx = 175, bw = 220;
      prof.forEach(function (d, i) {
        var y = 48 + i * 44;
        el('text', { x: bx - 10, y: y + 17, 'text-anchor': 'end', class: 'viz-tick' }, svg, d.k);
        el('rect', { x: bx, y: y + 3, width: bw, height: 22, rx: 3, fill: 'var(--bg2)' }, svg);
        var w = (d.pct / 60) * bw;
        var r = el('rect', { x: bx, y: y + 3, width: w, height: 22, rx: 3, fill: d.col, style: 'cursor:pointer' }, svg);
        el('text', { x: bx + w + 8, y: y + 18, fill: 'var(--fg)', style: 'font:600 11.5px var(--font-mono)' }, svg, d.pct.toFixed(1) + '%');
        bindTip(r, tip, wrap, '<div class="tip-title"><i style="background:' + d.col + '"></i>' + d.k + '</div>' +
          '<div class="tip-val">占单步总耗时 ' + d.pct.toFixed(1) + '%</div><div class="tip-sub">' + d.note + '</div>');
      });

      // Divider
      el('line', { x1: 454, y1: 16, x2: 454, y2: 266, stroke: 'var(--line)', 'stroke-width': 1 }, svg);

      // Right panel: Exact 113,574 Parameter Ledger
      el('text', { x: 476, y: 26, class: 'viz-lab' }, svg, '源码 50b39c7 精确参数账本（合计 113,574）');
      var parts = [
        { k: 'MeanGraphBlock (FFN+Proj)', n: 83904, col: COL.teal, note: 'LN(192) + 96×96 proj(9,312) + LN(192) + 96→384→96 FFN(74,208)' },
        { k: 'input_encoder (9→96→96)', n: 10272, col: COL.purple, note: 'k_his=1 共 9 通道；若论文 k_his=3 则 +1,152 变为 114,726' },
        { k: 'direction_head (96→96→3)', n: 9603, col: COL.blue, note: '末层全零初始化，输出经 tanh 限幅在 (−1, +1)³' },
        { k: 'scale_head (96→96→3)', n: 9603, col: COL.amber, note: '末层偏置初值 ln(3)≈1.0986，三轴独立对数步长调整' },
        { k: 'output_norm (LayerNorm)', n: 192, col: COL.gray, note: '96 维权重 + 96 维偏置，融合推理时折叠进输出头' }
      ];
      var rx = 648, rw = 165;
      parts.forEach(function (d, i) {
        var y = 48 + i * 44;
        el('text', { x: rx - 10, y: y + 17, 'text-anchor': 'end', class: 'viz-tick' }, svg, d.k);
        el('rect', { x: rx, y: y + 3, width: rw, height: 22, rx: 3, fill: 'var(--bg2)' }, svg);
        var w = Math.max(4, (d.n / 90000) * rw);
        var r = el('rect', { x: rx, y: y + 3, width: w, height: 22, rx: 3, fill: d.col, style: 'cursor:pointer' }, svg);
        el('text', { x: rx + w + 7, y: y + 18, fill: 'var(--fg)', style: 'font:600 11px var(--font-mono)' }, svg, d.n.toLocaleString());
        bindTip(r, tip, wrap, '<div class="tip-title"><i style="background:' + d.col + '"></i>' + d.k + '</div>' +
          '<div class="tip-val">' + d.n.toLocaleString() + ' params (' + (100 * d.n / 113574).toFixed(1) + '%)</div>' +
          '<div class="tip-sub">' + d.note + '</div>');
      });

      el('text', { x: 24, y: 286, class: 'viz-tick' }, svg, '注：53.5%+15.8%+11.4%+10.7%+8.5% = 99.9%（图 32 四舍五入）；碰撞检测 + DAT 合计 64.9%，神经前向仅 15.8%。');
      if (readout) {
        readout.textContent = '网络极小且不构成瓶颈（15.8%）；右侧账本实证论文声称的 113,574 参数恰好等于源码 k_his=1、三轴 scale_head 架构（差值为 0）。';
      }
    }

    segInit('w-arch-seg', function (v) {
      mode = v;
      if (mode === 'pipeline') renderPipeline(); else renderProfile();
    });
    renderPipeline();
  })();

  // ===========================================================================
  // 2. #w-mech  §5 机制拆解：表 3 频段能量消除 / 式 (13) 曲率指数模拟器 / 表 2 消融
  // ===========================================================================
  (function initMechWidget() {
    var svg = document.getElementById('w-mech-svg');
    if (!svg) return;
    var tip = document.getElementById('w-mech-tip');
    var wrap = svg.parentNode;
    var readout = document.getElementById('w-mech-readout');
    var ctl = document.getElementById('w-mech-ctl');
    var qEl = document.getElementById('w-mech-q');
    var kEl = document.getElementById('w-mech-k');
    var qVal = document.getElementById('w-mech-q-v');
    var kVal = document.getElementById('w-mech-k-v');
    var mode = 'bands';

    var BANDS = [
      { b: 'Band 1\n(最柔)', share: 6, nedo: 0.26, pcg: 0.25 },
      { b: 'Band 2\n(主能量)', share: 58, nedo: 0.32, pcg: 0.27 },
      { b: 'Band 3\n(中柔)', share: 14, nedo: 0.36, pcg: 0.28 },
      { b: 'Band 4\n(中刚)', share: 7, nedo: 0.36, pcg: 0.32 },
      { b: 'Band 5\n(较刚)', share: 9, nedo: 0.35, pcg: 0.39 },
      { b: 'Band 6\n(最刚)', share: 5, nedo: 0.33, pcg: 0.22 }
    ];

    function renderBands() {
      if (ctl) ctl.hidden = true;
      svg.setAttribute('viewBox', '0 0 880 326');
      clear(svg);

      var padL = 68, padR = 30, padT = 46, padB = 64;
      var cw = 880 - padL - padR, ch = 326 - padT - padB;
      var maxY = 0.45;

      // Soft vs stiff background zones
      var splitX = padL + cw * 0.5;
      el('rect', { x: padL, y: padT, width: cw * 0.5, height: ch, fill: 'rgba(15,118,110,0.05)' }, svg);
      el('line', { x1: splitX, y1: padT, x2: splitX, y2: padT + ch, stroke: 'var(--line-strong)', 'stroke-dasharray': '4 3' }, svg);
      el('text', { x: padL + cw * 0.25, y: padT - 10, 'text-anchor': 'middle', fill: COL.teal, style: 'font:600 11.5px var(--font-mono)' }, svg, '低频柔模态 Band 1–3（占剩余能量 78%，NeDO 最高超 PCG 1.3×）');
      el('text', { x: padL + cw * 0.75, y: padT - 10, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:11.5px var(--font-mono)' }, svg, '高频刚模态 Band 4–6（占 21%，两项领先、一项略低）');

      // Horizontal gridlines
      [0, 0.1, 0.2, 0.3, 0.4].forEach(function (v) {
        var y = padT + ch * (1 - v / maxY);
        el('line', { x1: padL, y1: y, x2: padL + cw, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: padL - 10, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, Math.round(v * 100) + '%');
      });
      // 1/3 reference line
      var y33 = padT + ch * (1 - 0.333 / maxY);
      el('line', { x1: padL, y1: y33, x2: padL + cw, y2: y33, stroke: COL.teal, 'stroke-dasharray': '3 3', opacity: 0.65 }, svg);
      el('text', { x: padL + 6, y: y33 - 6, 'text-anchor': 'start', fill: COL.teal, style: 'font:10.5px var(--font-mono)' }, svg, '≈ 1/3 均匀消除线');

      // Legend top-left inside title band
      el('rect', { x: padL, y: 10, width: 12, height: 12, rx: 2, fill: COL.teal }, svg);
      el('text', { x: padL + 18, y: 20, class: 'viz-tick' }, svg, 'NeDO 单步消除比例（总计 0.34）');
      el('rect', { x: padL + 235, y: 10, width: 12, height: 12, rx: 2, fill: COL.amber }, svg);
      el('text', { x: padL + 253, y: 20, class: 'viz-tick' }, svg, 'Jacobi-PCG 单步消除比例（总计 0.32）');

      var step = cw / BANDS.length;
      BANDS.forEach(function (d, i) {
        var cx = padL + i * step + step / 2;
        var bw = 32;
        var hN = (d.nedo / maxY) * ch;
        var hP = (d.pcg / maxY) * ch;

        var rN = el('rect', {
          x: cx - bw - 3, y: padT + ch - hN, width: bw, height: hN, rx: 3,
          fill: COL.teal, style: 'cursor:pointer'
        }, svg);
        el('text', { x: cx - bw / 2 - 3, y: padT + ch - hN - 6, 'text-anchor': 'middle', fill: COL.teal, style: 'font:600 11px var(--font-mono)' }, svg, d.nedo.toFixed(2));

        var rP = el('rect', {
          x: cx + 3, y: padT + ch - hP, width: bw, height: hP, rx: 3,
          fill: COL.amber, style: 'cursor:pointer'
        }, svg);
        el('text', { x: cx + bw / 2 + 3, y: padT + ch - hP - 6, 'text-anchor': 'middle', fill: COL.amber, style: 'font:600 11px var(--font-mono)' }, svg, d.pcg.toFixed(2));

        // Band label + energy share pill
        var lines = d.b.split('\n');
        el('text', { x: cx, y: padT + ch + 18, 'text-anchor': 'middle', class: 'viz-lab' }, svg, lines[0]);
        el('text', { x: cx, y: padT + ch + 34, 'text-anchor': 'middle', class: 'viz-tick' }, svg, '占比 ' + d.share + '%');

        var tipHtml = '<div class="tip-title"><i style="background:' + COL.teal + '"></i>' + lines[0] + ' ' + lines[1] + '</div>' +
          '<div class="tip-val">NeDO: ' + d.nedo.toFixed(2) + ' vs PCG: ' + d.pcg.toFixed(2) + ' (' + (d.nedo / d.pcg).toFixed(2) + '×)</div>' +
          '<div class="tip-sub">该频段占总剩余能量 ' + d.share + '%（六段之和 99%，系四舍五入）。</div>';
        bindTip(rN, tip, wrap, tipHtml);
        bindTip(rP, tip, wrap, tipHtml);
      });

      if (readout) {
        readout.textContent = '单步 NeDO 消除 34% 剩余能量（高于 PCG 的 32% 与精确线搜索 GD 的 20%），且更新方向与 PCG 夹角约 41°（28% 落在 Jacobi+历史步张成空间之外）。';
      }
    }

    function renderPrecond() {
      if (ctl) ctl.hidden = false;
      svg.setAttribute('viewBox', '0 0 880 318');
      clear(svg);

      var q = parseFloat(qEl ? qEl.value : '1.0');
      var kappa = parseFloat(kEl ? kEl.value : '100');
      if (qVal) qVal.textContent = q.toFixed(2);
      if (kVal) kVal.textContent = Math.round(kappa) + '×';

      // Two-mode toy quadratic E(u_soft, u_stiff) = 0.5*(1*u1^2 + kappa*u2^2) starting at (1, 1)
      // Update step u_i <- u_i - a * g_i / c_i^q, with optimal stable a = 2 / (c_min^(1-q) + c_max^(1-q))
      var lam1 = 1.0, lam2 = kappa;
      var eff1 = Math.pow(lam1, 1 - q);
      var eff2 = Math.pow(lam2, 1 - q);
      var effMin = Math.min(eff1, eff2), effMax = Math.max(eff1, eff2);
      var aOpt = 2.0 / (effMin + effMax);
      var rho = Math.abs((effMax - effMin) / (effMax + effMin)); // spectral contraction factor per iter

      function simCurve(qTest) {
        var e1 = Math.pow(lam1, 1 - qTest), e2 = Math.pow(lam2, 1 - qTest);
        var a = 2.0 / (Math.min(e1, e2) + Math.max(e1, e2));
        var u1 = 1.0, u2 = 1.0 / Math.sqrt(kappa); // equal initial energy per mode
        var E0 = 0.5 * (lam1 * u1 * u1 + lam2 * u2 * u2);
        var pts = [1.0];
        for (var it = 1; it <= 20; it++) {
          u1 -= a * (lam1 * u1) / Math.pow(lam1, qTest);
          u2 -= a * (lam2 * u2) / Math.pow(lam2, qTest);
          var E = 0.5 * (lam1 * u1 * u1 + lam2 * u2 * u2);
          pts.push(Math.max(E / E0, 1e-8));
        }
        return pts;
      }

      var curPts = simCurve(q);
      var gdPts = simCurve(0.0);

      // Left plot: Convergence curve (log10 relative energy vs iter 0..20)
      var lx = 70, ly = 42, lw = 450, lh = 220;
      el('text', { x: lx, y: 24, class: 'viz-lab' }, svg, '双模态刚度比 κ=' + Math.round(kappa) + '× 能量衰减曲线（对数纵轴）');
      [0, -2, -4, -6, -8].forEach(function (pw) {
        var y = ly + lh * (-pw / 8);
        el('line', { x1: lx, y1: y, x2: lx + lw, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: lx - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, '10^' + pw);
      });
      [0, 5, 10, 15, 20].forEach(function (it) {
        var x = lx + (it / 20) * lw;
        el('line', { x1: x, y1: ly, x2: x, y2: ly + lh, class: 'viz-grid', opacity: 0.45 }, svg);
        el('text', { x: x, y: ly + lh + 18, 'text-anchor': 'middle', class: 'viz-tick' }, svg, it + ' iter');
      });

      function polyPath(pts) {
        return pts.map(function (v, idx) {
          var x = lx + (idx / 20) * lw;
          var lg = Math.max(-8, Math.min(0, Math.log10(v)));
          var y = ly + lh * (-lg / 8);
          return (idx === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1);
        }).join(' ');
      }
      el('path', { d: polyPath(gdPts), fill: 'none', stroke: COL.red, 'stroke-width': 2, 'stroke-dasharray': '5 3' }, svg);
      el('path', { d: polyPath(curPts), fill: 'none', stroke: COL.teal, 'stroke-width': 2.6 }, svg);

      // Legend inside plot
      el('line', { x1: lx + 14, y1: ly + lh - 34, x2: lx + 38, y2: ly + lh - 34, stroke: COL.teal, 'stroke-width': 2.6 }, svg);
      el('text', { x: lx + 44, y: ly + lh - 30, class: 'viz-tick' }, svg, '当前 q=' + q.toFixed(2) + (Math.abs(q - 1) < 0.06 ? '（≈ NeDO / Jacobi）' : ''));
      el('line', { x1: lx + 14, y1: ly + lh - 16, x2: lx + 38, y2: ly + lh - 16, stroke: COL.red, 'stroke-width': 2, 'stroke-dasharray': '5 3' }, svg);
      el('text', { x: lx + 44, y: ly + lh - 12, class: 'viz-tick' }, svg, 'GD 基线 (q=0.00)');

      // Right plot: Effective condition number & step scaling
      var rx = 568, ry = 42, rw = 286, rh = 220;
      el('rect', { x: rx, y: ry, width: rw, height: rh, rx: 6, fill: 'var(--bg2)', stroke: 'var(--line)' }, svg);
      el('text', { x: rx + 14, y: ry + 26, class: 'viz-lab' }, svg, '式 (13) 曲率预条件诊断');
      var effCond = effMax / effMin;
      var rows = [
        ['原始刚度比 κ', Math.round(kappa) + '×', 'var(--fg)'],
        ['有效条件数 κ_eff(q)', effCond < 10 ? effCond.toFixed(2) + '×' : Math.round(effCond) + '×', effCond < 2 ? COL.teal : COL.amber],
        ['每步谱收缩率 ρ', rho.toFixed(3), rho < 0.2 ? COL.teal : COL.red],
        ['15 步剩余能量比', curPts[15] < 1e-6 ? '< 10⁻⁶' : curPts[15].toExponential(1), COL.teal],
        ['GD 15 步剩余能量比', gdPts[15].toExponential(1), COL.red]
      ];
      rows.forEach(function (r, idx) {
        var yy = ry + 56 + idx * 31;
        el('text', { x: rx + 14, y: yy, class: 'viz-tick' }, svg, r[0]);
        el('text', { x: rx + rw - 14, y: yy, 'text-anchor': 'end', fill: r[2], style: 'font:600 12.5px var(--font-mono)' }, svg, r[1]);
      });

      if (readout) {
        readout.textContent = '论文 §5 实测：NeDO 无黑塞输入，仅靠观察梯度在一步后的变化，4 步内拟合指数 q 稳定至 ~1（布片 0.7–1.1，服饰 ~1），梯度反转时步长缩至 0.73×，同向时扩至 1.14–1.23×。';
      }
    }

    function renderAblation() {
      if (ctl) ctl.hidden = true;
      svg.setAttribute('viewBox', '0 0 880 356');
      clear(svg);

      el('text', { x: 24, y: 24, class: 'viz-lab' }, svg, '表 2 & 表 5 · 相对梯度残差 ||∇G^(K)|| / ||∇G^(0)||（越低越好）');
      var rows = [
        { k: 'w/ edge (3× 算力)', v: 0.036, g: 0.564, col: COL.blue, note: '边特征消息传递略好 22%，但耗时翻 3 倍' },
        { k: 'History k_his = 3', v: 0.044, g: 0.607, col: COL.teal, note: '论文正文选用配置（+1% 参数）；比 k_his=1 降 4%' },
        { k: 'Our Selection (k_his=1)', v: 0.046, g: 0.658, col: COL.teal, note: '表 2/5 基准模型，与公开源码 50b39c7 精确一致' },
        { k: 'Context window (0) 无图卷积', v: 0.056, g: 0.728, col: COL.purple, note: '零邻居消息传递仅劣 22%！证明核心红利来自历史+全局尺度' },
        { k: 'w/o previous gradient', v: 0.091, g: 1.447, col: COL.amber, note: '缺上一步梯度 → 无法估计曲率，残差翻倍' },
        { k: 'w/o scale (去掉全局尺度)', v: 0.155, g: 1.914, col: COL.amber, note: '梯度范数暴涨 2.9×，说明尺度头即隐式线搜索' },
        { k: 'w/o previous displacement', v: 0.198, g: 1.702, col: COL.amber, note: '缺上一步真实位移 → 动量失效，残差暴涨 4.3×' },
        { k: 'Global scale (不跨步传递)', v: 0.314, g: 2.782, col: COL.red, note: '每步重预测尺度导致残差飙升 6.8×' },
        { k: 'w/o iteration (单步代理)', v: 0.634, g: 25.652, col: COL.red, note: '退化为单步前馈，梯度范数高达 25.65（劣 39×）' }
      ];

      var bx = 228, bw = 490;
      rows.forEach(function (d, i) {
        var y = 40 + i * 28;
        el('text', { x: bx - 10, y: y + 15, 'text-anchor': 'end', class: 'viz-tick' }, svg, d.k);
        el('rect', { x: bx, y: y + 2, width: bw, height: 19, rx: 3, fill: 'var(--bg2)' }, svg);
        var w = Math.max(4, (d.v / 0.68) * bw);
        var r = el('rect', { x: bx, y: y + 2, width: w, height: 19, rx: 3, fill: d.col, style: 'cursor:pointer' }, svg);
        el('text', { x: bx + w + 8, y: y + 16, fill: 'var(--fg)', style: 'font:600 11px var(--font-mono)' }, svg, d.v.toFixed(3) + '  (||∇G||=' + d.g.toFixed(3) + ')');
        bindTip(r, tip, wrap, '<div class="tip-title"><i style="background:' + d.col + '"></i>' + d.k + '</div>' +
          '<div class="tip-val">残差比 ' + d.v.toFixed(3) + ' · ||∇G||₂ = ' + d.g.toFixed(3) + '</div>' +
          '<div class="tip-sub">' + d.note + '</div>');
      });

      // Diverged strip at bottom
      el('rect', { x: 24, y: 302, width: 832, height: 42, rx: 5, fill: COL.redFill, stroke: COL.red, 'stroke-width': 1 }, svg);
      el('text', { x: 38, y: 320, fill: COL.red, style: 'font:600 11.5px var(--font-body)' }, svg, '直接发散（Failed）的四项变体：');
      el('text', { x: 38, y: 336, fill: 'var(--fg)', style: 'font:11px var(--font-mono)' }, svg, 'w/o current gradient  ·  History k_his = 0  ·  Per-node scale (含 1..32-ring 局部尺度)  ·  RMS displacement norm.');

      if (readout) {
        readout.textContent = '最反直觉的发现：Context window (0) 彻底去掉图消息传递后残差比仅 0.056（只比完整 GNN 差 22%），说明 NeDO 绝大部分威力来自逐点梯度历史与全局对数步长控制。';
      }
    }

    function update() {
      if (mode === 'bands') renderBands();
      else if (mode === 'precond') renderPrecond();
      else renderAblation();
    }
    segInit('w-mech-seg', function (v) { mode = v; update(); });
    if (qEl) qEl.addEventListener('input', update);
    if (kEl) kEl.addEventListener('input', update);
    update();
  })();

  // ===========================================================================
  // 3. #w-bench  表 1 Two layers / Breakdancing 对比 & 表 4 全 17 收敛场景全景
  // ===========================================================================
  (function initBenchWidget() {
    var svg = document.getElementById('w-bench-svg');
    if (!svg) return;
    var tip = document.getElementById('w-bench-tip');
    var wrap = svg.parentNode;
    var readout = document.getElementById('w-bench-readout');
    var mode = 't1_two';

    var T1_TWO = [
      { m: 'NeDO (5 iter)', fps: 64.98, self: 0, layer: 0, body: 0, col: COL.teal, note: '零穿透实时 65 FPS，比 GIPC 快 230×' },
      { m: 'ClothTransformer (1/60s)', fps: 53.58, self: 20091.1, layer: 23946.45, body: 171.82, col: COL.red, note: '单帧穿透 44,209 对，0.73 s 即崩溃' },
      { m: 'NeDO (20 iter)', fps: 28.40, self: 0, layer: 0, body: 0, col: COL.teal, note: '零穿透高收敛，比 VBD 20i 快 6.1×' },
      { m: 'SENC (1/30s)', fps: 12.62, self: 1218.14, layer: 309.18, body: 47.92, col: COL.amber, note: '单帧 1,575 对穿透，8.90 s 滑落身体' },
      { m: 'VBD (5 iter)', fps: 12.12, self: 0, layer: 0, body: 294.18, col: COL.blue, note: '布-身穿透 294.18 对/帧，8.83 s 滑落' },
      { m: 'ContourCraft (1/30s)', fps: 11.65, self: 0.78, layer: 0.12, body: 4.54, col: COL.amber, note: '1.13 s 滑落身体；1/300 s 版仅 0.252 FPS' },
      { m: 'VBD (20 iter)', fps: 4.67, self: 0, layer: 0, body: 2.28, col: COL.blue, note: '仍有 2.28 对/帧人体穿透，慢 NeDO 20i 6.1×' },
      { m: 'GIPC (1/300s)', fps: 0.282, self: 0, layer: 0, body: 0, col: COL.purple, note: '严格零穿透金标准，但仅 0.282 FPS' }
    ];

    var T1_BREAK = [
      { m: 'NeDO (20 iter)', fps: 21.55, tot: 0, status: 'ok', col: COL.teal, note: '全程 26.33 s 零穿透，比 GIPC 快 161×' },
      { m: 'SENC (1/30s)', fps: 19.55, tot: 3552.48, status: 'pen', col: COL.amber, note: '平均每帧 3,552 对穿透（自碰 1,460 + 层间 1,224 + 人体 869）' },
      { m: 'SENC (1/300s)', fps: 2.22, tot: 6473.14, status: 'pen', col: COL.amber, note: '平均每帧 6,473 对穿透' },
      { m: 'ContourCraft (1/30s)', fps: 1.07, tot: 3619.89, status: 'pen', col: COL.amber, note: '平均每帧 3,620 对穿透' },
      { m: 'ContourCraft (1/300s)', fps: 0.288, tot: 1589.87, status: 'pen', col: COL.amber, note: '平均每帧 1,590 对穿透' },
      { m: 'GIPC (1/300s)', fps: 0.134, tot: 0, status: 'ok', col: COL.purple, note: '唯一同样零穿透的基线，但速度仅 0.134 FPS' },
      { m: 'NeDO (5 iter)', fps: 0, tot: -1, status: 'fail', col: COL.red, note: '11.63 s 处 NaN（表 4 发散前均时 4.80 ms，峰值 70.93 ms）' },
      { m: 'VBD (5 & 20 iter)', fps: 0, tot: -1, status: 'fail', col: COL.red, note: '5i 于 7.10 s、20i 于 11.60 s 均发散 NaN' },
      { m: 'ClothTransformer (1/60s)', fps: 0, tot: -1, status: 'fail', col: COL.red, note: '13.02 s 处显存溢出 OOM' }
    ];

    var T4_ALL = [
      { s: 'Twist (2.5K, 5i)', fps: 143.96, avg: 1.39, max: 2.72, cat: 'cloth', note: '多圈扭转布条，r_q=2 mm' },
      { s: 'Franka (6.4K, 5i)', fps: 134.04, avg: 1.49, max: 4.70, cat: 'robot', note: '机械臂叠 T 恤，r_q=7 mm' },
      { s: 'Jump (8.4K, 5i)', fps: 130.78, avg: 1.53, max: 3.92, cat: 'cloth', note: '无袖连衣裙跳跃，r_q=10 mm' },
      { s: 'Cartwheel (7.8K, 5i)', fps: 122.90, avg: 1.63, max: 3.11, cat: 'cloth', note: '连体服侧手翻倒立，r_q=7 mm' },
      { s: 'Rumba (15.7K, 5i)', fps: 76.68, avg: 2.61, max: 5.44, cat: 'robot', note: '未见缝合能量（多裁片连衣裙），r_q=6 mm' },
      { s: 'Sphere (13.0K, 15i)', fps: 66.81, avg: 2.99, max: 5.46, cat: 'cloth', note: '5 层叠布落于旋转球体，r_q=12 mm' },
      { s: 'Two layers (23.1K, 5i)', fps: 64.98, avg: 3.08, max: 4.74, cat: 'cloth', note: '外套+连衣裙上下楼梯，r_q=7 mm' },
      { s: 'Ballet (20.8K, 5i)', fps: 58.67, avg: 3.41, max: 13.19, cat: 'cloth', note: '披肩+长裙芭蕾高踢腿，r_q=7 mm' },
      { s: 'Cup forming (1.7K, 25i)', fps: 57.54, avg: 3.48, max: 34.54, cat: 'plastic', note: '未见弹塑性弯曲（冲压成形），r_q=6 mm' },
      { s: 'Dance (16.3K, 10i)', fps: 55.94, avg: 3.57, max: 8.94, cat: 'cloth', note: '背带裤+塞衣毛衣，r_q=8 mm' },
      { s: 'Crumple drop (3.7K, 10~75i)', fps: 31.70, avg: 6.31, max: 87.14, cat: 'plastic', note: '未见弹塑性揉皱下落，可变迭代 10~75' },
      { s: 'Hanging (38.2K, 8i)', fps: 28.47, avg: 7.02, max: 31.67, cat: 'cloth', note: '最大布料网格 75.4K 三角面长袍，r_q=7 mm' },
      { s: 'Two layers (23.1K, 20i)', fps: 28.40, avg: 7.04, max: 10.81, cat: 'cloth', note: '高收敛预算，r_q=7 mm' },
      { s: 'Breakdancing (14.0K, 20i)', fps: 21.55, avg: 9.28, max: 17.22, cat: 'cloth', note: '三层服饰倒立街舞，r_q=7 mm' },
      { s: 'Basketball (21.0K, 15i)', fps: 19.30, avg: 10.36, max: 16.53, cat: 'cloth', note: '连帽外套+上衣+短裙，r_q=7 mm' },
      { s: 'Kick (30.5K, 15i)', fps: 13.62, avg: 14.68, max: 30.43, cat: 'robot', note: '未见缝合能量，58.7K 三角面，r_q=10 mm' },
      { s: 'Squishy ball (76.3K, 15~30i)', fps: 7.14, avg: 28.00, max: 137.67, cat: 'tet', note: '未见 181K 四面体体弹性，r_q=3.5 mm' }
    ];

    function renderT1Two() {
      svg.setAttribute('viewBox', '0 0 880 318');
      clear(svg);
      el('text', { x: 24, y: 24, class: 'viz-lab' }, svg, '表 1 · Two layers（23.1K 顶点 / 45.4K 三角面）有效 60 Hz 帧率 vs 单帧穿透对数');
      var bx = 200, bw = 385;
      T1_TWO.forEach(function (d, i) {
        var y = 42 + i * 32;
        el('text', { x: bx - 10, y: y + 16, 'text-anchor': 'end', class: 'viz-tick' }, svg, d.m);
        el('rect', { x: bx, y: y + 2, width: bw, height: 21, rx: 3, fill: 'var(--bg2)' }, svg);
        var w = Math.max(4, (d.fps / 70) * bw);
        var r = el('rect', { x: bx, y: y + 2, width: w, height: 21, rx: 3, fill: d.col, style: 'cursor:pointer' }, svg);
        el('text', { x: bx + w + 8, y: y + 17, fill: 'var(--fg)', style: 'font:600 11px var(--font-mono)' }, svg, d.fps.toFixed(d.fps < 1 ? 3 : 2) + ' FPS');

        // Right column: intersection badge
        var tot = d.self + d.layer + d.body;
        var badgeCol = tot === 0 ? COL.teal : (tot < 300 ? COL.amber : COL.red);
        var badgeFill = tot === 0 ? COL.tealFill : (tot < 300 ? COL.amberFill : COL.redFill);
        var bText = tot === 0 ? '0 穿透 ✓' : (tot > 1000 ? Math.round(tot).toLocaleString() + ' 对穿透' : tot.toFixed(1) + ' 对穿透');
        el('rect', { x: 686, y: y + 2, width: 170, height: 21, rx: 4, fill: badgeFill, stroke: badgeCol, 'stroke-width': 0.9 }, svg);
        el('text', { x: 771, y: y + 16, 'text-anchor': 'middle', fill: badgeCol, style: 'font:600 11px var(--font-mono)' }, svg, bText);

        bindTip(r, tip, wrap, '<div class="tip-title"><i style="background:' + d.col + '"></i>' + d.m + '</div>' +
          '<div class="tip-val">Eff. FPS: ' + d.fps + ' · 自/层/身穿透: ' + d.self + ' / ' + d.layer + ' / ' + d.body + '</div>' +
          '<div class="tip-sub">' + d.note + '</div>');
      });
      if (readout) {
        readout.textContent = 'Two layers 对比：NeDO 5 迭代在严格零穿透下达 64.98 Eff. FPS（比 GIPC 快 230×，比 VBD 5i 快 5.4× 且避免 294 对人体穿透与衣物滑落）。';
      }
    }

    function renderT1Break() {
      svg.setAttribute('viewBox', '0 0 880 344');
      clear(svg);
      el('text', { x: 24, y: 24, class: 'viz-lab' }, svg, '表 1 · Breakdancing（14.0K 顶点 / 27.4K 三角面，26.33 s 极限街舞）');
      var bx = 200, bw = 385;
      T1_BREAK.forEach(function (d, i) {
        var y = 42 + i * 31;
        el('text', { x: bx - 10, y: y + 16, 'text-anchor': 'end', class: 'viz-tick' }, svg, d.m);
        el('rect', { x: bx, y: y + 2, width: bw, height: 20, rx: 3, fill: 'var(--bg2)' }, svg);
        var w = d.status === 'fail' ? 0 : Math.max(4, (d.fps / 24) * bw);
        var r = el('rect', {
          x: bx, y: y + 2, width: w || bw, height: 20, rx: 3,
          fill: d.status === 'fail' ? COL.redFill : d.col, style: 'cursor:pointer'
        }, svg);
        if (d.status === 'fail') {
          el('text', { x: bx + 10, y: y + 16, fill: COL.red, style: 'font:600 11px var(--font-mono)' }, svg, 'Failed — ' + d.note.split('（')[0]);
        } else {
          el('text', { x: bx + w + 8, y: y + 16, fill: 'var(--fg)', style: 'font:600 11px var(--font-mono)' }, svg, d.fps.toFixed(d.fps < 1 ? 3 : 2) + ' FPS');
        }
        var bCol = d.status === 'ok' ? COL.teal : (d.status === 'pen' ? COL.amber : COL.red);
        var bFill = d.status === 'ok' ? COL.tealFill : (d.status === 'pen' ? COL.amberFill : COL.redFill);
        var bTxt = d.status === 'ok' ? '0 穿透 ✓' : (d.status === 'fail' ? '崩溃 / NaN' : Math.round(d.tot).toLocaleString() + ' 对穿透');
        el('rect', { x: 686, y: y + 2, width: 170, height: 20, rx: 4, fill: bFill, stroke: bCol, 'stroke-width': 0.9 }, svg);
        el('text', { x: 771, y: y + 16, 'text-anchor': 'middle', fill: bCol, style: 'font:600 11px var(--font-mono)' }, svg, bTxt);

        bindTip(r, tip, wrap, '<div class="tip-title"><i style="background:' + d.col + '"></i>' + d.m + '</div>' +
          '<div class="tip-val">' + (d.status === 'fail' ? '发散失败' : ('Eff. FPS: ' + d.fps)) + '</div>' +
          '<div class="tip-sub">' + d.note + '</div>');
      });
      if (readout) {
        readout.textContent = '极限街舞检验收敛底线：VBD 5i/20i 与 NeDO 5i 均在剧烈碰撞处 NaN；提高迭代预算至 20 次后，NeDO 恢复全程零穿透（21.55 FPS，比 GIPC 快 161×）。';
      }
    }

    function renderT4All() {
      svg.setAttribute('viewBox', '0 0 880 468');
      clear(svg);
      el('text', { x: 24, y: 24, class: 'viz-lab' }, svg, '表 4 · 全部 17 个收敛实验场景有效帧率（Eff. FPS = 200 / avg_ms，h = 1/300 s）');

      // Legend
      var cats = [
        ['cloth', '单/多层服饰与布片', COL.teal],
        ['robot', '未见缝合 / 机器人叠衣', COL.blue],
        ['plastic', '未见弹塑性薄壳', COL.amber],
        ['tet', '未见四面体体弹性', COL.purple]
      ];
      var lx = 24;
      cats.forEach(function (c) {
        el('rect', { x: lx, y: 34, width: 10, height: 10, rx: 2, fill: c[2] }, svg);
        el('text', { x: lx + 15, y: 43, class: 'viz-tick' }, svg, c[1]);
        lx += c[1].length * 12 + 34;
      });
      var catCol = { cloth: COL.teal, robot: COL.blue, plastic: COL.amber, tet: COL.purple };

      var bx = 228, bw = 492;
      // 60 FPS real-time dashed line
      var x60 = bx + (60 / 155) * bw;
      el('line', { x1: x60, y1: 54, x2: x60, y2: 454, stroke: COL.teal, 'stroke-dasharray': '4 3', opacity: 0.7 }, svg);
      el('text', { x: x60 + 4, y: 64, fill: COL.teal, style: 'font:10.5px var(--font-mono)' }, svg, '60 FPS 实时线');

      T4_ALL.forEach(function (d, i) {
        var y = 68 + i * 22.5;
        el('text', { x: bx - 10, y: y + 13, 'text-anchor': 'end', class: 'viz-tick' }, svg, d.s);
        el('rect', { x: bx, y: y + 1, width: bw, height: 15, rx: 2.5, fill: 'var(--bg2)' }, svg);
        var w = Math.max(4, (d.fps / 155) * bw);
        var col = catCol[d.cat];
        var r = el('rect', { x: bx, y: y + 1, width: w, height: 15, rx: 2.5, fill: col, style: 'cursor:pointer' }, svg);
        el('text', { x: bx + w + 8, y: y + 13, fill: 'var(--fg)', style: 'font:600 10.5px var(--font-mono)' }, svg, d.fps.toFixed(2) + ' FPS (' + d.avg.toFixed(2) + ' ms)');

        bindTip(r, tip, wrap, '<div class="tip-title"><i style="background:' + col + '"></i>' + d.s + '</div>' +
          '<div class="tip-val">' + d.fps.toFixed(2) + ' Eff. FPS · 单步均/峰 ' + d.avg + ' / ' + d.max + ' ms</div>' +
          '<div class="tip-sub">' + d.note + '</div>');
      });
      if (readout) {
        readout.textContent = '单次训练（15 件单层服装）零样本泛化至 18 组测试：7 组超 60 FPS 实时线，且可跨模态驱动未见缝合能量、弹塑性金属壳与 181K 四面体（长尾峰值仍受制于碰撞重检与可变迭代）。';
      }
    }

    segInit('w-bench-seg', function (v) {
      mode = v;
      if (mode === 't1_two') renderT1Two();
      else if (mode === 't1_break') renderT1Break();
      else renderT4All();
    });
    renderT1Two();
  })();
})();
