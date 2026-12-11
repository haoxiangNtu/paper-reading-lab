// PhysSkin (CVPR 2026 Highlight, arXiv:2603.23194v2) 精读页交互图：
// 1. #w-arch    神经蒙皮场自编码器架构：实测代码 (243fb6a, 18.996M) vs 论文图 2 描述逐块对照
// 2. #w-metric  Gram 矩阵三大指标（Ω_orth, κ_log, H_spec）交互模拟器：揭示有符号正交与传统非负骨骼的口径差异
// 3. #w-bench   表 3（FEM/MPM/PhysSkin 单步耗时与加速比）· 表 1/2（RigNet/ShapeNet 横评）· 表 4（消融诊断）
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
    var w = wrap.clientWidth, tw = tip.offsetWidth || 230, th = tip.offsetHeight || 78;
    var left = px + 14;
    if (left + tw > w - 8) left = px - tw - 14;
    if (left < 8) left = 8;
    var top = py - th - 10;
    if (top < 6) top = py + 14;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function addMarkers(svg, prefix) {
    var defs = el('defs', {}, svg);
    [['arr-gray', '#94a3b8'], ['arr-teal', '#0f766e'], ['arr-red', '#dc2626']].forEach(function (sp) {
      var m = el('marker', {
        id: prefix + '-' + sp[0], viewBox: '0 0 10 10', refX: '8.5', refY: '5',
        markerWidth: '6.5', markerHeight: '6.5', orient: 'auto-start-reverse'
      }, defs);
      el('path', { d: 'M 0 1.2 L 9.5 5 L 0 8.8 z', fill: sp[1] }, m);
    });
  }

  var COL = {
    ours: '#0f766e',
    blue: '#0284c7',
    amber: '#d97706',
    red: '#dc2626',
    purple: '#7c3aed',
    gray: '#64748b'
  };

  // ===========================================================================
  // 1. #w-arch  PhysSkin 架构对照：实测代码 (243fb6a, 18.996M) vs 论文图 2
  // ===========================================================================
  (function initArchWidget() {
    var svg = document.getElementById('w-arch-svg');
    if (!svg) return;
    var detail = document.getElementById('w-arch-detail');
    var readout = document.getElementById('w-arch-out');
    var subcap = document.getElementById('w-arch-sub');

    var CODE_NODES = [
      {
        id: 'enc', row: 0, col: 0, title: '1. 冻结形状编码器', sub: 'Michelangelo · 256×768', colHex: COL.gray, diff: true,
        html: '<b>冻结 3D 形状编码器（<code>data_process/encode_latents.py</code> L55–94）</b>：离线调用 Michelangelo <code>AlignedShapeLatentEncoder</code> 预先把点云+法向编码存为 <code>latents.npz</code>（形状 <code>1×256×768</code>），训练期直接读缓存。<br><span style="color:#dc2626"><b>论文 vs 代码差异：</b></span>§4.1 写采样 <b>4,096</b> 个表面点送入编码器，但 <code>data_process/process_data.sh</code> L80 实际采样 <b>8,192</b> 点且 <code>encode_latents.py</code> L84–92 未下采样直接送入编码器。'
      },
      {
        id: 'sa', row: 0, col: 1, title: '2. 潜向量自注意', sub: '1 层 TF · 3.55M 参', colHex: COL.blue, diff: true,
        html: '<b>形状上下文自注意（<code>physskin/model.py</code> L135–144）</b>：标准 <code>nn.TransformerEncoder</code>（<code>d=768, 12 heads, FFN=768</code>）。<br><span style="color:#dc2626"><b>配置分化：</b></span>官方训练脚本 <code>scripts/train_physskin.sh</code> L12 设 <code>NUM_SELF_ATTN=1</code>（总参 <b>18,996,000 = 75.98 MB</b>，与 Git LFS 发布的 <code>76,014,479 B</code> 权重严格对齐！）；而 <code>train.py</code> L184 默认值却是 <code>8</code> 层（总参会膨至 43.81M）。'
      },
      {
        id: 'qh', row: 0, col: 2, title: '3. 手柄交叉注意', sub: '32 查询 · 5.94M 参', colHex: COL.blue, diff: true,
        html: '<b>手柄潜向量提取（<code>physskin/model.py</code> L145–155）</b>：使用完整 <code>nn.TransformerDecoder</code>（1 层，含查询间自注意 + 交叉注意，5.91M + 可学习查询 24.6K = 5.94M 参）。<br><span style="color:#dc2626"><b>论文 vs 代码差异：</b></span>论文式 (5) 写 \(Q_h \in \mathbb{R}^{m\times d}\) 与输出手柄数相等；但 <code>train_physskin.sh</code> L13–14 将输出手柄设 <b>16</b>、可学习查询 token 设 <b>32</b>（2× 过参数化查询）。'
      },
      {
        id: 'pe', row: 0, col: 3, title: '4. 空间傅里叶嵌入', sub: 'PointEmbed · 39.9K 参', colHex: COL.amber, diff: false,
        html: '<b>3D 空间位置编码（<code>physskin/model.py</code> L44–74）</b>：复用 3DShape2VecSet <code>PointEmbed(hidden_dim=48, dim=768)</code>：三轴各 8 阶倍频 \(2^0\pi\dots 2^7\pi\) 的 sin/cos（48 维）拼接原始坐标（3 维）经线性层投至 768 维（39,936 参）。高频傅里叶基正是图 12 去掉 \(\mathcal{L}_{\text{pot}}\) 后出现彩色斑马条纹的直接来源。'
      },
      {
        id: 'psca', row: 1, col: 3, title: '5. 点-形状交叉注意 ★', sub: '代码新增 · 3.55M 参', colHex: COL.red, diff: true,
        html: '<b>点到形状全局交叉注意（<code>physskin/model.py</code> L156–158 &amp; L200–202）</b>：以空间嵌入 <code>point_embedding</code> 为 Q，先直接查询全部 256 个形状潜向量 <code>shape_context</code>（<code>width=768, 12 heads, FFN=768</code>，3.55M 参）。<br><span style="color:#dc2626"><b>论文未写模块：</b></span>论文式 (5)–(6) 与图 2 均只画了一级 <code>CrossAttn(γ(X), F_h)</code>，完全漏掉了这一级占全网 18.7% 参数的 <code>point_shape_cross_attn</code>！'
      },
      {
        id: 'phca', row: 1, col: 2, title: '6. 点-手柄交叉注意', sub: '32 手柄 KV · 3.55M 参', colHex: COL.ours, diff: false,
        html: '<b>点到手柄交叉注意（<code>physskin/model.py</code> L159–161 &amp; L203–205）</b>：以第 5 步输出的 <code>point_shape_features</code> 为 Q，查询 32 个手柄潜向量 <code>handle_latent</code>，得到逐点特征 \(F_p \in \mathbb{R}^{768}\)（3.55M 参），再与原始 <code>point_embedding</code> 拼接为 1,536 维送入 MLP。'
      },
      {
        id: 'mlp', row: 1, col: 1, title: '7. ResNet MLP（无 ONI）', sub: '2×512→16 · 2.38M 参', colHex: COL.red, diff: true,
        html: '<b>残差 MLP 解码器（<code>physskin/model.py</code> L163–175）</b>：输入 1,536 维 → 2 个 ELU <code>ResnetBlockFC</code>（宽 512，2.36M 参）→ 输出层 <code>skin_weights = ResnetBlockFC(512, 16)</code>（零初始化 <code>fc_1.weight</code>，16.7K 参）。<br><span style="color:#dc2626"><b>核心差异：</b></span>论文 §3.2 与表 4 宣称末层带有 <b>ONI（牛顿迭代正交化层）</b>，但仓库全代码零处实现 ONI！'
      },
      {
        id: 'norm', row: 1, col: 0, title: '8. ℓ₂ 归一化 + 隐藏刚体', sub: '16+1=17 通道 · 仅 2 损失', colHex: COL.purple, diff: true,
        html: '<b>在线列归一化与隐藏第 17 通道（<code>physskin/model.py</code> L221–229 &amp; <code>losses.py</code>）</b>：<code>forward()</code> 直接沿点维做 <code>weights / (norm(dim=1) + 1e-8)</code>（注意：这使单点权重幅值随查询点数 \(N\) 按 \(1/\sqrt{N}\) 缩放！），并拼接全 1 归一化的<b>固定刚体通道 #17</b>（正交损失 <code>include_rigid=False</code> 不约束它）。训练期仅有 <code>elastic_loss</code>（0.1）+ <code>ortho_loss</code>（1e6）两路 ConFIG 梯度，<b>无 <code>L_smooth</code></b>！'
      }
    ];

    var PAPER_NODES = [
      { id: 'enc', row: 0, col: 0, title: '1. 冻结 Michelangelo', sub: '4,096 点 → 256×768', colHex: COL.gray, diff: false,
        html: '<b>论文 §3.2 / §4.1 描述</b>：ShapeNet SDF 预训练的 Michelangelo（1 交叉 + 8 自注意），采样 4,096 表面点（坐标+法向），冻结参数输出 \(F_s \in \mathbb{R}^{256\times 768}\)。' },
      { id: 'sa', row: 0, col: 1, title: '2. SelfAttn(F_s)', sub: '式 (5) 形状自注意', colHex: COL.blue, diff: false,
        html: '<b>论文式 (5) 描述</b>：对冻结形状潜向量做一次 <code>SelfAttn(F_s)</code>，论文未写具体层数与 FFN 宽度。' },
      { id: 'qh', row: 0, col: 2, title: '3. 手柄查询 Q_h', sub: 'm 个查询 → F_h', colHex: COL.blue, diff: false,
        html: '<b>论文式 (5) 描述</b>：\(F_h = \mathrm{CrossAttn}(Q_h, \mathrm{SelfAttn}(F_s))\)，论文未披露手柄总数 \(m\) 的具体取值。' },
      { id: 'pe', row: 0, col: 3, title: '4. 空间查询 γ(X)', sub: '100k 表面 + 128³ 内部', colHex: COL.amber, diff: false,
        html: '<b>论文 §3.2 / §4.1 描述</b>：水密化 + 128³ 射线追踪采内部体积点 + SES 采 100k 表面点，每批随机抽 1,000 个积分点求位置编码 \(\gamma(X)\)。' },
      { id: 'phca', row: 1, col: 3, title: '5. 单级点-手柄交叉', sub: '式 (6) F_p = CrossAttn', colHex: COL.ours, diff: false,
        html: '<b>论文式 (6) / 图 2 描述</b>：空间查询 \(\gamma(X)\) 直接对 \(F_h\) 做单级交叉注意得到逐点特征 \(F_p \in \mathbb{R}^d\)（未画点-形状交叉注意）。' },
      { id: 'mlp', row: 1, col: 2, title: '6. ResNet MLP + ONI', sub: 'ELU + 末层 ONI 正交化', colHex: COL.ours, diff: false,
        html: '<b>论文 §3.2 式 (7) 描述</b>：拼接 \(F_p \oplus \gamma(X)\) 经 ELU ResNet-MLP 输出 \(W(X)\in\mathbb{R}^m\)，并在末层施加 ONI（牛顿迭代正交化）促进模式正交。' },
      { id: 'pissl', row: 1, col: 1, title: '7. 三目标 PISSL', sub: 'L_smooth + L_pot + L_orth', colHex: COL.purple, diff: false,
        html: '<b>论文 §3.3 式 (8)–(11) 描述</b>：同时优化空间平滑 \(\mathcal{L}_{\text{smooth}}\)、线性→Neo-Hookean 弹性势能 \(\mathcal{L}_{\text{pot}}\)（1,024 随机 \(z\)）与列归一化正交 \(\mathcal{L}_{\text{orth}}\)，用 ConFIG 消除三目标梯度冲突。' },
      { id: 'sim', row: 1, col: 0, title: '8. 子空间隐式积分', sub: '式 (3) 12m 维牛顿求解', colHex: '#15803d', diff: false,
        html: '<b>论文 §3.1 式 (2)–(3) 描述</b>：把全空间 \(3n\) 维隐式积分压入 \(12m\) 维手柄仿射子空间，表 3 在 10K–127K 顶点上实现 12.26–13.74 ms/步实时仿真（但仿真求解器未随本仓库发布，现已并入 PhysStudio）。' }
    ];

    var mode = 'code';
    var activeId = 'psca';

    function render() {
      var list = (mode === 'code') ? CODE_NODES : PAPER_NODES;
      if (!list.some(function (n) { return n.id === activeId; })) activeId = list[0].id;
      svg.setAttribute('viewBox', '0 0 820 226');
      clear(svg);
      addMarkers(svg, 'pa');
      if (subcap) {
        subcap.textContent = (mode === 'code')
          ? '实测代码 zju3dv/PhysSkin (243fb6a)：精确总参 18,996,000（75.98 MB = LFS 权重 76.01 MB）；标红为论文差异处'
          : '论文图 2 / 式 (4)–(11) 宣称架构（点击节点对照实测源码差异）';
      }

      var bw = 176, bh = 68, gx = 24, gy = 48, xs = 20, ys = 20;
      function bc(col, row) {
        var l = xs + col * (bw + gx), t = ys + row * (bh + gy);
        return { l: l, r: l + bw, t: t, b: t + bh, x: l + bw / 2, y: t + bh / 2 };
      }
      var cs = list.map(function (n) { return bc(n.col, n.row); });
      for (var i = 0; i < 3; i++) {
        el('line', { x1: cs[i].r + 2, y1: cs[i].y, x2: cs[i + 1].l - 4, y2: cs[i + 1].y, stroke: '#94a3b8', 'stroke-width': '1.8', 'marker-end': 'url(#pa-arr-gray)' }, svg);
      }
      el('line', { x1: cs[3].x, y1: cs[3].b + 2, x2: cs[4].x, y2: cs[4].t - 4, stroke: '#94a3b8', 'stroke-width': '1.8', 'marker-end': 'url(#pa-arr-gray)' }, svg);
      for (var j = 4; j < 7; j++) {
        el('line', { x1: cs[j].l - 2, y1: cs[j].y, x2: cs[j + 1].r + 4, y2: cs[j + 1].y, stroke: '#94a3b8', 'stroke-width': '1.8', 'marker-end': 'url(#pa-arr-gray)' }, svg);
      }
      // Subtle top-row skip arrow in code mode: shape_context (1) -> point_shape_cross_attn (4)
      if (mode === 'code') {
        el('path', {
          d: 'M ' + cs[1].x + ' ' + (cs[1].b + 2) + ' L ' + cs[1].x + ' ' + (cs[1].b + 22) + ' L ' + (cs[4].x - 24) + ' ' + (cs[1].b + 22) + ' L ' + (cs[4].x - 24) + ' ' + (cs[4].t - 4),
          fill: 'none', stroke: COL.red, 'stroke-width': '1.4', 'stroke-dasharray': '5,3', 'marker-end': 'url(#pa-arr-red)'
        }, svg);
        el('text', { x: (cs[1].x + cs[4].x - 24) / 2, y: cs[1].b + 16, 'text-anchor': 'middle', class: 'viz-tick', fill: COL.red }, svg, 'shape_context 直连点-形状交叉注意');
      }

      list.forEach(function (n, idx) {
        var b = cs[idx];
        var isSel = n.id === activeId;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', {
          x: b.l, y: b.t, width: bw, height: bh, rx: 5,
          fill: isSel ? 'var(--bg2)' : 'var(--surface)',
          stroke: isSel ? n.colHex : (n.diff ? COL.red : 'var(--line-strong)'),
          'stroke-width': isSel ? '2.4' : (n.diff ? '1.5' : '1.1')
        }, g);
        el('rect', { x: b.l, y: b.t, width: bw, height: 5, rx: 2, fill: n.colHex }, g);
        el('text', { x: b.x, y: b.t + 30, 'text-anchor': 'middle', class: 'viz-lab', fill: isSel ? n.colHex : 'var(--fg)' }, g, n.title);
        el('text', { x: b.x, y: b.t + 50, 'text-anchor': 'middle', class: 'viz-tick' }, g, n.sub);
        g.addEventListener('click', function () { activeId = n.id; render(); });
      });

      var cur = list.filter(function (x) { return x.id === activeId; })[0] || list[0];
      if (detail) {
        detail.style.borderLeftColor = cur.colHex;
        detail.innerHTML = cur.html;
      }
      if (readout) {
        readout.textContent = (mode === 'code')
          ? '实测参数拆解（18,996,000）：PointEmbed 39.9K + SelfAttn(1L) 3.55M + LearnableQ(32) 24.6K + LatentCrossAttn 5.91M + PointShapeCA 3.55M + PointHandleCA 3.55M + ResNetMLP(2×512) 2.36M + Head(→16) 16.7K。'
          : '切换回「实测代码架构」可逐块核对 ONI 缺失、L_smooth 缺失、点-形状交叉注意新增与第 17 刚体隐藏通道。';
      }
    }

    segInit('w-arch-seg', function (v) { mode = v; render(); });
    render();
  })();

  // ===========================================================================
  // 2. #w-metric  Gram 矩阵三大指标（Ω_orth, κ_log, H_spec）交互模拟器
  // ===========================================================================
  (function initMetricWidget() {
    var svg = document.getElementById('w-metric-svg');
    if (!svg) return;
    var rhoEl = document.getElementById('w-metric-rho');
    var rhoVal = document.getElementById('w-metric-rho-v');
    var readout = document.getElementById('w-metric-out');

    // Preset Gram matrix models (K=16 handles)
    // Equicorrelated / tridiagonal / exact-ortho toy Gram models that strictly satisfy G_ii = 1, PSD
    var PRESETS = {
      ours:   { kind: 'equi', rho: 0.006, label: 'PhysSkin（有符号近正交，接近表 1）' },
      noise:  { kind: 'equi', rho: 0.000, label: '无物理随机正交噪声（w/o L_pot 也能拿满分！）' },
      lbs:    { kind: 'band', rho: 0.28,  label: '传统非负骨骼 LBS（相邻关节必重叠，禁止全正交）' },
      colap:  { kind: 'equi', rho: 0.995, label: '模式坍缩（接近表 4 w/o L_orth）' }
    };
    var state = { kind: 'lbs', rho: 0.28 };
    var K = 16;

    // Symmetric Jacobi eigenvalue solver for KxK real symmetric matrix (K=16 -> instant & exact!)
    function symEigenvalues(A) {
      var n = A.length;
      var M = A.map(function (r) { return r.slice(); });
      for (var iter = 0; iter < 120; iter++) {
        var maxV = 0, p = 0, q = 1;
        for (var i = 0; i < n; i++) {
          for (var j = i + 1; j < n; j++) {
            var v = Math.abs(M[i][j]);
            if (v > maxV) { maxV = v; p = i; q = j; }
          }
        }
        if (maxV < 1e-11) break;
        var diff = M[q][q] - M[p][p];
        var t = (Math.abs(diff) < 1e-14) ? 1.0 : (diff / (2 * M[p][q]));
        t = (t >= 0 ? 1 : -1) / (Math.abs(t) + Math.sqrt(1 + t * t));
        var c = 1 / Math.sqrt(1 + t * t), s = t * c;
        var app = M[p][p], aqq = M[q][q], apq = M[p][q];
        M[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
        M[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
        M[p][q] = M[q][p] = 0;
        for (var k = 0; k < n; k++) {
          if (k !== p && k !== q) {
            var akp = M[k][p], akq = M[k][q];
            M[k][p] = M[p][k] = c * akp - s * akq;
            M[k][q] = M[q][k] = s * akp + c * akq;
          }
        }
      }
      var vals = [];
      for (var idx = 0; idx < n; idx++) vals.push(Math.max(1e-12, M[idx][idx]));
      vals.sort(function (a, b) { return b - a; });
      return vals;
    }

    function buildGram() {
      var G = [];
      for (var i = 0; i < K; i++) {
        var row = [];
        for (var j = 0; j < K; j++) {
          if (i === j) row.push(1.0);
          else if (state.kind === 'band') {
            var d = Math.abs(i - j);
            // Adjacent bones share non-negative joint overlap; decays exponentially with graph distance
            row.push(Math.pow(state.rho, d));
          } else {
            row.push(state.rho);
          }
        }
        G.push(row);
      }
      return G;
    }

    function render() {
      clear(svg);
      svg.setAttribute('viewBox', '0 0 820 308');
      if (rhoVal) rhoVal.textContent = state.rho.toFixed(3);

      var G = buildGram();
      // Compute exact Eq. (12) (Frobenius squared!), Eq. (13), Eq. (14)
      var frobSq = 0;
      for (var i = 0; i < K; i++) {
        for (var j = 0; j < K; j++) {
          var diff = G[i][j] - (i === j ? 1.0 : 0.0);
          frobSq += diff * diff;
        }
      }
      var omega100 = (frobSq / (K * (K - 1))) * 100.0;
      var eigs = symEigenvalues(G);
      var lmax = eigs[0], lmin = eigs[eigs.length - 1];
      var klog = Math.log2(1.0 + lmax / lmin);
      var sumE = eigs.reduce(function (a, b) { return a + b; }, 0);
      var ent = 0;
      eigs.forEach(function (ev) {
        var p = ev / sumE;
        if (p > 1e-15) ent -= p * Math.log(p);
      });
      var hspec = ent / Math.log(K);

      // Left panel: KxK Gram Matrix Heatmap (x=22..246, y=42..266)
      el('text', { x: 22, y: 24, class: 'viz-lab' }, svg, '① Gram 矩阵 G = ŴᵀŴ（16×16）');
      var gx0 = 22, gy0 = 38, cell = 14;
      for (var r = 0; r < K; r++) {
        for (var c = 0; c < K; c++) {
          var val = G[r][c];
          var fill;
          if (r === c) fill = COL.ours;
          else {
            var alpha = Math.min(1, Math.max(0.04, val));
            fill = 'rgba(220,38,38,' + alpha.toFixed(2) + ')';
          }
          el('rect', {
            x: gx0 + c * cell, y: gy0 + r * cell, width: cell - 1, height: cell - 1, rx: 1.5, fill: fill
          }, svg);
        }
      }
      el('text', { x: gx0, y: gy0 + K * cell + 18, class: 'viz-tick' }, svg, '对角=1（绿）· 非对角重叠（红）');

      // Middle panel: Eigenvalue Spectrum λ_1..λ_16 (x=290..548)
      el('text', { x: 290, y: 24, class: 'viz-lab' }, svg, '② Gram 特征值谱 {λ₁…λ₁₆}');
      var sx0 = 324, sy0 = 42, sw = 216, sh = 204;
      var maxY = Math.max(2.0, Math.ceil(lmax * 1.1));
      // Reference flat line λ = 1 (ideal uniform spectrum)
      var yOne = sy0 + sh - (1.0 / maxY) * sh;
      el('line', { x1: sx0, y1: yOne, x2: sx0 + sw, y2: yOne, stroke: COL.ours, 'stroke-width': '1.2', 'stroke-dasharray': '4,3' }, svg);
      if (yOne < sy0 + sh - 18) {
        el('text', { x: sx0 - 6, y: yOne + 4, 'text-anchor': 'end', class: 'viz-tick', fill: COL.ours }, svg, '1.0');
      } else {
        el('text', { x: sx0 + sw - 4, y: yOne - 5, 'text-anchor': 'end', class: 'viz-tick', fill: COL.ours }, svg, 'λ=1.0');
      }
      el('line', { x1: sx0, y1: sy0, x2: sx0, y2: sy0 + sh, stroke: 'var(--line-strong)', 'stroke-width': '1' }, svg);
      el('line', { x1: sx0, y1: sy0 + sh, x2: sx0 + sw, y2: sy0 + sh, stroke: 'var(--line-strong)', 'stroke-width': '1' }, svg);
      el('text', { x: sx0 - 6, y: sy0 + 8, 'text-anchor': 'end', class: 'viz-tick' }, svg, maxY.toFixed(0));
      el('text', { x: sx0 - 6, y: sy0 + sh, 'text-anchor': 'end', class: 'viz-tick' }, svg, '0');

      var barW = (sw - 12) / K;
      eigs.forEach(function (ev, idx) {
        var bh = Math.max(2, (ev / maxY) * sh);
        var bx = sx0 + 6 + idx * barW;
        el('rect', {
          x: bx, y: sy0 + sh - bh, width: Math.max(4, barW - 3), height: bh, rx: 1.5,
          fill: idx === 0 && lmax > 2.5 ? COL.red : COL.blue
        }, svg);
      });
      el('text', { x: sx0 + sw / 2, y: sy0 + sh + 18, 'text-anchor': 'middle', class: 'viz-tick' }, svg,
        'λ_max=' + lmax.toFixed(2) + ' · λ_min=' + (lmin < 0.01 ? lmin.toExponential(1) : lmin.toFixed(2)));

      // Right panel: Three coupled readout cards (x=576..804)
      el('text', { x: 576, y: 24, class: 'viz-lab' }, svg, '③ 三项指标实算（同源决定）');
      var cards = [
        { lab: 'Ω_orth × 10⁻² ↓（式 12）', val: omega100.toFixed(4), sub: '理想值 0.0000（纯正交）', col: omega100 < 0.1 ? COL.ours : (omega100 > 5 ? COL.red : COL.amber) },
        { lab: 'κ_log ↓（式 13）',         val: klog.toFixed(4),     sub: '理想值 1.0000（λ_max=λ_min）', col: klog < 1.3 ? COL.ours : (klog > 8 ? COL.red : COL.amber) },
        { lab: 'H_spec ↑（式 14）',        val: hspec.toFixed(4),    sub: '理想值 1.0000（特征值全等）', col: hspec > 0.98 ? COL.ours : (hspec < 0.7 ? COL.red : COL.amber) }
      ];
      cards.forEach(function (cd, ci) {
        var cy = 38 + ci * 82;
        el('rect', {
          x: 576, y: cy, width: 228, height: 72, rx: 4,
          fill: 'var(--bg2)', stroke: 'var(--line)', 'stroke-width': '1'
        }, svg);
        el('rect', { x: 576, y: cy, width: 4, height: 72, rx: 1.5, fill: cd.col }, svg);
        el('text', { x: 588, y: cy + 18, class: 'viz-tick', fill: 'var(--fg)' }, svg, cd.lab);
        el('text', { x: 588, y: cy + 43, font: '700 18px var(--font-mono)', fill: cd.col }, svg, cd.val);
        el('text', { x: 588, y: cy + 63, class: 'viz-tick' }, svg, cd.sub);
      });

      if (readout) {
        readout.textContent =
          '结论：三项指标全部由同一 Gram 矩阵 G = ŴᵀŴ 唯一决定——只要 G → I（无论权重是否符合物理！如切到「无物理随机正交噪声」），三项指标同时达到理论满分 (0.0000, 1.0000, 1.0000)；而传统骨骼 LBS 因非负单位分解（W_i ≥ 0, ∑W_i = 1）在关节处必有正内积重叠，数学上不可能拿到 G = I。';
      }
    }

    segInit('w-metric-seg', function (v) {
      var p = PRESETS[v];
      if (!p) return;
      state.kind = p.kind;
      state.rho = p.rho;
      if (rhoEl) rhoEl.value = String(p.rho);
      render();
    });
    if (rhoEl) {
      rhoEl.addEventListener('input', function () {
        state.rho = Number(rhoEl.value);
        render();
      });
    }
    render();
  })();

  // ===========================================================================
  // 3. #w-bench  表 3（效率）· 表 1/2（横评）· 表 4（消融）
  // ===========================================================================
  (function initBenchWidget() {
    var svg = document.getElementById('w-bench-svg');
    if (!svg) return;
    var wrap = svg.parentElement;
    var tip = document.getElementById('w-bench-tip');
    var readout = document.getElementById('w-bench-out');
    var subcap = document.getElementById('w-bench-sub');

    var T3 = [
      { name: 'Airplane', v: '10K',  fem: 79.83,   mpm: 141.83, ours: 12.26 },
      { name: 'Chair',    v: '52K',  fem: 1772.70, mpm: 178.46, ours: 12.48 },
      { name: 'Camera',   v: '80K',  fem: 2121.02, mpm: 203.38, ours: 12.52 },
      { name: 'Bag',      v: '121K', fem: 3012.47, mpm: 233.79, ours: 13.39 },
      { name: 'Pillow',   v: '127K', fem: 3170.93, mpm: 251.81, ours: 13.74 }
    ];

    var T12 = [
      { name: 'Ours (PhysSkin)', rO: 0.0033, rK: 1.0453, sO: 0.0098, sK: 1.0460, col: COL.ours },
      { name: 'Simplicits*',     rO: null,   rK: null,   sO: 0.2621, sK: 1.5205, col: COL.blue },
      { name: 'RigNet',          rO: 0.5324, rK: 2.7997, sO: 0.5130, sK: 4.5417, col: COL.amber },
      { name: 'Puppeteer',       rO: 0.5615, rK: 5.5605, sO: 1.9528, sK: 1.4317, col: COL.purple },
      { name: 'Anymate',         rO: 1.5737, rK: 2.6093, sO: 5.3520, sK: 4.9221, col: '#ea580c' },
      { name: 'M-I-A',           rO: 1.4098, rK: 27.736, sO: 1.5736, sK: 27.957, col: COL.red }
    ];

    var T4 = [
      { name: 'Full Model',           om: 0.0033, kl: 1.0453, hs: '0.9999', col: COL.ours, note: '完整模型基线。' },
      { name: 'w/o L_smooth',         om: 0.0050, kl: 1.0567, hs: '0.9998', col: COL.blue, note: '仅微降 0.0017；实测仓库 243fb6a 中已完全移除 L_smooth！' },
      { name: 'w/o ONI Layer',        om: 0.0081, kl: 1.0844, hs: '0.9997', col: COL.blue, note: '仅微降 0.0048；实测仓库 243fb6a 中并无 ONI 层实现！' },
      { name: 'w/o Skinning Norm.',   om: 6.5533, kl: 8.5492, hs: '0.8113', col: COL.amber, note: '去掉在线 ℓ₂ 归一化后 Ω_orth 暴增 1,986×，尺度漂移严重。' },
      { name: 'w/o ConFIG Optim.',    om: 8.9247, kl: 11.860, hs: '0.7594', col: '#ea580c', note: '去掉梯度冲突消除后 Ω_orth 暴增 2,704×，能量与正交互相拉扯。' },
      { name: 'w/o L_orth',           om: 100.0,  kl: 29.180, hs: 'NaN',    col: COL.red, note: '完全秩-1 坍缩（Ω=1.00），κ_log=29.18（条件数 ~6.1e8），负特征值致 H_spec 变 NaN。' }
    ];

    function showTip(ev, title, col, val, sub) {
      if (!tip || !wrap) return;
      tip.innerHTML =
        '<div class="tip-title"><i style="background:' + col + '"></i><span>' + title + '</span></div>' +
        '<div class="tip-val">' + val + '</div>' +
        '<div class="tip-sub">' + sub + '</div>';
      var r = wrap.getBoundingClientRect();
      placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
    }
    function hideTip() { if (tip) tip.hidden = true; }

    function renderT3() {
      svg.setAttribute('viewBox', '0 0 820 356');
      clear(svg);
      if (subcap) subcap.textContent = '表 3 · 单时间步仿真耗时（对数坐标，ms ↓），顶点数从 10K 增至 127K 时 PhysSkin 几乎恒定 O(1)';

      // Legend
      var lx = 128;
      [[COL.red, 'FEM（隐式全空间）'], [COL.amber, 'MPM（显式全空间）'], [COL.ours, 'PhysSkin（子空间 12.3–13.7 ms）']].forEach(function (lg, i) {
        el('rect', { x: lx + i * 215, y: 12, width: 11, height: 10, rx: 2, fill: lg[0] }, svg);
        el('text', { x: lx + i * 215 + 16, y: 21, class: 'viz-tick', fill: 'var(--fg)' }, svg, lg[1]);
      });

      var x0 = 128, w = 520, y0 = 42, rowH = 56;
      var logMin = Math.log10(5), logMax = Math.log10(5000);
      function xMap(ms) { return x0 + ((Math.log10(ms) - logMin) / (logMax - logMin)) * w; }

      [10, 30, 100, 300, 1000, 3000].forEach(function (v) {
        var x = xMap(v);
        el('line', { x1: x, y1: y0 - 4, x2: x, y2: y0 + T3.length * rowH, class: 'viz-grid' }, svg);
        el('text', { x: x, y: y0 + T3.length * rowH + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, v + ' ms');
      });

      T3.forEach(function (r, idx) {
        var y = y0 + idx * rowH;
        el('text', { x: x0 - 10, y: y + 22, 'text-anchor': 'end', class: 'viz-lab' }, svg, r.name);
        el('text', { x: x0 - 10, y: y + 38, 'text-anchor': 'end', class: 'viz-tick' }, svg, r.v + ' 顶点');

        var bars = [
          { val: r.fem,  col: COL.red,   dy: 4,  tag: r.fem.toFixed(1) + ' ms' },
          { val: r.mpm,  col: COL.amber, dy: 20, tag: r.mpm.toFixed(1) + ' ms' },
          { val: r.ours, col: COL.ours,  dy: 36, tag: r.ours.toFixed(2) + ' ms（快 FEM ' + (r.fem / r.ours).toFixed(1) + '×）' }
        ];
        bars.forEach(function (b) {
          var bw = Math.max(4, xMap(b.val) - x0);
          var rect = el('rect', { x: x0, y: y + b.dy, width: bw, height: 12, rx: 2, fill: b.col, style: 'cursor:pointer' }, svg);
          el('text', { x: x0 + bw + 6, y: y + b.dy + 10, class: 'viz-tick', fill: b.col, 'font-weight': b.col === COL.ours ? '600' : '400' }, svg, b.tag);
          rect.addEventListener('mousemove', function (ev) {
            showTip(ev, r.name + '（' + r.v + ' 顶点）', b.col,
              'FEM ' + r.fem + ' ms · MPM ' + r.mpm + ' ms · Ours ' + r.ours + ' ms',
              'PhysSkin 相对 FEM 加速 ' + (r.fem / r.ours).toFixed(1) + '×，相对 MPM 加速 ' + (r.mpm / r.ours).toFixed(1) + '×（~' + (1000 / r.ours).toFixed(1) + ' FPS）。注意：表 3 未报告与 FEM/MPM 的位移误差。');
          });
          rect.addEventListener('mouseleave', hideTip);
        });
      });

      if (readout) {
        readout.textContent = '要点：顶点规模扩大 12.7×（10K → 127K）时，全空间隐式 FEM 从 79.8 ms 飙至 3,170.9 ms（40×），而 PhysSkin 仅从 12.26 ms 微升至 13.74 ms（+12%，加速达 230.8×）；但表 3 未披露测试 GPU、时间步长 h，也未给出相对 FEM/MPM 的物理位移精度误差。';
      }
    }

    function renderT12() {
      svg.setAttribute('viewBox', '0 0 820 356');
      clear(svg);
      if (subcap) subcap.textContent = '表 1（RigNet）& 表 2（ShapeNet）横评：左图 Ω_orth×10⁻² ↓（对数），右图 κ_log ↓（对数）';

      el('text', { x: 132, y: 24, class: 'viz-lab', fill: COL.ours }, svg, 'Ω_orth × 10⁻² ↓（对数坐标，越小越正交）');
      el('text', { x: 486, y: 24, class: 'viz-lab', fill: COL.blue }, svg, 'κ_log ↓（对数坐标，1.0 为理论下界）');

      el('rect', { x: 132, y: 34, width: 10, height: 9, rx: 1.5, fill: COL.ours }, svg);
      el('text', { x: 146, y: 42, class: 'viz-tick' }, svg, 'RigNet（表 1）');
      el('rect', { x: 246, y: 34, width: 10, height: 9, rx: 1.5, fill: COL.blue }, svg);
      el('text', { x: 260, y: 42, class: 'viz-tick' }, svg, 'ShapeNet（表 2）');

      var y0 = 58, rowH = 44;
      // Left axis: log10(0.002 .. 10)
      var lX0 = 132, lW = 285, lMin = Math.log10(0.002), lMax = Math.log10(12);
      function lx(v) { return lX0 + ((Math.log10(v) - lMin) / (lMax - lMin)) * lW; }
      [0.003, 0.03, 0.3, 3].forEach(function (v) {
        var x = lx(v);
        el('line', { x1: x, y1: y0 - 4, x2: x, y2: y0 + T12.length * rowH, class: 'viz-grid' }, svg);
        el('text', { x: x, y: y0 + T12.length * rowH + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, String(v));
      });

      // Right axis: log10(1 .. 40)
      var rX0 = 486, rW = 265, rMin = Math.log10(0.95), rMax = Math.log10(45);
      function rx(v) { return rX0 + ((Math.log10(v) - rMin) / (rMax - rMin)) * rW; }
      [1, 2, 5, 10, 30].forEach(function (v) {
        var x = rx(v);
        el('line', { x1: x, y1: y0 - 4, x2: x, y2: y0 + T12.length * rowH, class: 'viz-grid' }, svg);
        el('text', { x: x, y: y0 + T12.length * rowH + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, String(v));
      });

      T12.forEach(function (m, i) {
        var y = y0 + i * rowH;
        el('text', { x: lX0 - 10, y: y + 24, 'text-anchor': 'end', class: 'viz-tick', fill: 'var(--fg)', 'font-weight': i === 0 ? '600' : '400' }, svg, m.name);

        if (m.rO !== null) {
          var w1 = Math.max(6, lx(m.rO) - lX0);
          var b1 = el('rect', { x: lX0, y: y + 3, width: w1, height: 13, rx: 2, fill: COL.ours, style: 'cursor:pointer' }, svg);
          el('text', { x: lX0 + w1 + 5, y: y + 13, class: 'viz-tick', fill: COL.ours }, svg, m.rO.toFixed(4));
          var w3 = Math.max(6, rx(m.rK) - rX0);
          var b3 = el('rect', { x: rX0, y: y + 3, width: w3, height: 13, rx: 2, fill: COL.ours, style: 'cursor:pointer' }, svg);
          el('text', { x: rX0 + w3 + 5, y: y + 13, class: 'viz-tick', fill: COL.ours }, svg, m.rK.toFixed(2));
          [b1, b3].forEach(function (elB) {
            elB.addEventListener('mousemove', function (ev) {
              showTip(ev, m.name + ' · RigNet（表 1）', COL.ours, 'Ω_orth=' + m.rO + '×10⁻² · κ_log=' + m.rK, '测试集 270 个未见角色；注意基线为非负骨骼权重。');
            });
            elB.addEventListener('mouseleave', hideTip);
          });
        } else {
          el('text', { x: lX0 + 4, y: y + 13, class: 'viz-tick' }, svg, '（表 1 未测）');
          el('text', { x: rX0 + 4, y: y + 13, class: 'viz-tick' }, svg, '（表 1 未测）');
        }

        var w2 = Math.max(6, lx(m.sO) - lX0);
        var b2 = el('rect', { x: lX0, y: y + 21, width: w2, height: 13, rx: 2, fill: COL.blue, style: 'cursor:pointer' }, svg);
        el('text', { x: lX0 + w2 + 5, y: y + 31, class: 'viz-tick', fill: COL.blue }, svg, m.sO.toFixed(4));

        var w4 = Math.max(6, rx(m.sK) - rX0);
        var b4 = el('rect', { x: rX0, y: y + 21, width: w4, height: 13, rx: 2, fill: COL.blue, style: 'cursor:pointer' }, svg);
        el('text', { x: rX0 + w4 + 5, y: y + 31, class: 'viz-tick', fill: COL.blue }, svg, m.sK.toFixed(2));

        [b2, b4].forEach(function (elB) {
          elB.addEventListener('mousemove', function (ev) {
            showTip(ev, m.name + ' · ShapeNet（表 2）', COL.blue, 'Ω_orth=' + m.sO + '×10⁻² · κ_log=' + m.sK,
              i === 1 ? 'Simplicits 需对每个物体单独重训一个网络；且本表仅评 Gram 矩阵指标。' : '跨类别未见 ShapeNet 测试集；注意有符号 vs 非负蒙皮的口径差异。');
          });
          elB.addEventListener('mouseleave', hideTip);
        });
      });

      if (readout) {
        readout.textContent = '要点：PhysSkin 在 RigNet 与 ShapeNet 上将 Ω_orth 压至 0.0033 / 0.0098（×10⁻²）、κ_log 压至 1.045 / 1.046（条件数仅 1.064）；与真正可比的自监督逐物体方法 Simplicits（ShapeNet 0.2621 / 1.5205）相比，单模型前馈推理不仅快数个量级且 Gram 条件数更优。';
      }
    }

    function renderT4() {
      svg.setAttribute('viewBox', '0 0 820 310');
      clear(svg);
      if (subcap) subcap.textContent = '表 4 · RigNet 消融诊断（Ω_orth×10⁻² ↓ 对数坐标；注意：w/o L_pot 未列入表 4，仅在图 12 展示）';

      var x0 = 166, w = 445, y0 = 32, rowH = 39;
      var lMin = Math.log10(0.002), lMax = Math.log10(160);
      function lx(v) { return x0 + ((Math.log10(v) - lMin) / (lMax - lMin)) * w; }

      [0.003, 0.01, 0.1, 1, 10, 100].forEach(function (v) {
        var x = lx(v);
        el('line', { x1: x, y1: y0 - 4, x2: x, y2: y0 + T4.length * rowH, class: 'viz-grid' }, svg);
        el('text', { x: x, y: y0 + T4.length * rowH + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, String(v));
      });

      T4.forEach(function (r, idx) {
        var y = y0 + idx * rowH;
        el('text', { x: x0 - 10, y: y + 20, 'text-anchor': 'end', class: 'viz-tick', fill: 'var(--fg)', 'font-weight': idx === 0 ? '600' : '400' }, svg, r.name);
        var bw = Math.max(8, lx(r.om) - x0);
        var rect = el('rect', { x: x0, y: y + 6, width: bw, height: 20, rx: 2.5, fill: r.col, style: 'cursor:pointer' }, svg);
        el('text', { x: x0 + bw + 8, y: y + 20, class: 'viz-tick', fill: r.col, 'font-weight': '600' }, svg,
          r.om + ' · κ=' + r.kl.toFixed(2) + ' · H=' + r.hs);
        rect.addEventListener('mousemove', function (ev) {
          showTip(ev, r.name, r.col, 'Ω_orth=' + r.om + '×10⁻² · κ_log=' + r.kl + ' · H_spec=' + r.hs, r.note);
        });
        rect.addEventListener('mouseleave', hideTip);
      });

      if (readout) {
        readout.textContent = '要点：表 4 清晰分成两档——真正支撑训练不崩的是三根支柱（L_orth、ConFIG 梯度修正、在线 ℓ₂ 归一化），缺任一都暴涨 2,000× 以上；而 ONI 层与 L_smooth 仅贡献微小边际（且在公开代码 243fb6a 中均已移除）。';
      }
    }

    segInit('w-bench-seg', function (v) {
      hideTip();
      if (v === 't3') renderT3();
      else if (v === 't12') renderT12();
      else renderT4();
    });

    renderT3();
  })();
})();
