// DAT (Divide and Truncate, arXiv:2604.15513v1) 精读页交互图：
// 1. #w-plane  Planar-DAT vs Isotropic-DAT 二维几何交互模拟器（含 Newton 修正公式 vs 原文式 11 错印切换）
// 2. #w-bench  表 2（900 万位移保留倍率）· 图 5/图 16（单步耗时与单迭代代价）· 表 1（10 场景有效 FPS 与开销）
// 3. #w-pipe   算法 2/3 & NVIDIA Newton (5546c53) VBD-DAT 生产管线点击拆解 & CUDA Graph 开销对比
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
  function setSegActive(id, val) {
    var seg = document.getElementById(id);
    if (!seg) return;
    seg.querySelectorAll('button').forEach(function (x) {
      x.setAttribute('aria-pressed', x.getAttribute('data-v') === val ? 'true' : 'false');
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
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }

  var COL = {
    planar: '#0f766e',
    planarFill: 'rgba(15,118,110,0.10)',
    iso: '#d97706',
    isoFill: 'rgba(217,119,6,0.12)',
    ccd: '#dc2626',
    dap: '#7c3aed',
    blue: '#0284c7',
    tri: '#15803d',
    triFill: 'rgba(21,128,61,0.12)',
    gray: '#64748b'
  };

  function addMarkers(svg, prefix) {
    var defs = el('defs', {}, svg);
    var specs = [
      ['arr-teal', COL.planar],
      ['arr-amber', COL.iso],
      ['arr-red', COL.ccd],
      ['arr-green', COL.tri],
      ['arr-gray', '#94a3b8'],
      ['arr-blue', COL.blue]
    ];
    specs.forEach(function (sp) {
      var m = el('marker', {
        id: prefix + '-' + sp[0], viewBox: '0 0 10 10', refX: '8.5', refY: '5',
        markerWidth: '6.5', markerHeight: '6.5', orient: 'auto-start-reverse'
      }, defs);
      el('path', { d: 'M 0 1.2 L 9.5 5 L 0 8.8 z', fill: sp[1] }, m);
    });
  }

  // ===========================================================================
  // 1. #w-plane  Planar-DAT vs Isotropic-DAT 2D 几何交互模拟器
  // ===========================================================================
  (function initPlaneWidget() {
    var svg = document.getElementById('w-plane-svg');
    if (!svg) return;
    var angEl = document.getElementById('w-plane-ang');
    var gapEl = document.getElementById('w-plane-gap');
    var angVal = document.getElementById('w-plane-ang-v');
    var gapVal = document.getElementById('w-plane-gap-v');
    var readout = document.getElementById('w-plane-out');

    // Preset definitions:
    // ang: vertex displacement angle relative to normal n (-x direction = 0 deg = moving away from triangle; 180 deg = directly toward triangle)
    // tApproach: triangle approach displacement magnitude along +n (toward vertex, i.e., leftward)
    var PRESETS = {
      sep:   { ang: 15,  gap: 34, tApproach: 0,  tTan: 18,  label: '远离（图 2 / 图 3c）' },
      tan:   { ang: 90,  gap: 24, tApproach: 0,  tTan: -20, label: '切向滑动' },
      app:   { ang: 170, gap: 68, tApproach: 38, tTan: 0,   label: '对向逼近（图 3b）' },
      dense: { ang: 102, gap: 14, tApproach: 0,  tTan: -10, label: '密接触滑移（图 12 死锁对照）' }
    };

    var state = {
      preset: 'sep',
      ang: PRESETS.sep.ang,
      gap: PRESETS.sep.gap,
      tApproach: PRESETS.sep.tApproach,
      tTan: PRESETS.sep.tTan,
      formula: 'newton' // 'newton' (correct / Fig. 3 / Newton 5546c53) vs 'paper11' (literal Eq. 11 typo)
    };

    var L = 88;       // intended displacement length for vertex v (px)
    var GAMMA = 0.85; // Newton default dat_conservative_bound_relaxation = 0.85

    function render() {
      clear(svg);
      addMarkers(svg, 'wp');
      if (angVal) angVal.textContent = state.ang + '°';
      if (gapVal) gapVal.textContent = state.gap + ' px';

      var rad = state.ang * Math.PI / 180;
      // Local coordinate system in each panel:
      // Normal n = (-1, 0) pointing from triangle closest edge (vertical line x = cx) to vertex v (left of edge).
      // Vertex v at (vx, vy), closest point c at (cx, vy), gap d = cx - vx > 0.
      // Intended vertex displacement: dx_v = (-L cos(rad), -L sin(rad))
      //   rad = 0   -> (-L, 0) = directly along +n (moving away from triangle)
      //   rad = 90  -> (0, -L) = pure tangential upward
      //   rad = 180 -> (+L, 0) = directly along -n (moving toward triangle)
      var dvx = -L * Math.cos(rad);
      var dvy = -L * Math.sin(rad);
      // Triangle displacement: approaches vertex along +n (-x) by tApproach, tangential by tTan
      var dtx = -state.tApproach;
      var dty = state.tTan;

      // Approaching normal components (Eqs. 9-10):
      // n = (-1, 0), so -dv . n = dvx; dt . n = -dtx = tApproach
      var delta_v = Math.max(dvx, 0);
      var delta_t = Math.max(-dtx, 0);
      var d = state.gap;

      // Plane placement: plane is vertical line x = px between vx and cx (vx < cx, d = cx - vx)
      // Let frac_v = fraction of gap allocated to vertex v (so px = vx + frac_v * d)
      var lmbd_raw = (delta_v + delta_t > 1e-6) ? (delta_t / (delta_v + delta_t)) : 0.5;
      var frac_v, frac_t, formulaTag;
      if (state.formula === 'newton') {
        // Newton rigid_vbd_kernels.py L7828-7840:
        // plane_point = negative_support (cx) + clamp(delta_t/(delta_v+delta_t), 0.05, 0.95) * d * n
        // Since n = (-1, 0), px = cx - lmbd_clamped * d = vx + (1 - lmbd_clamped) * d
        var lmbd_c = clamp(lmbd_raw, 0.05, 0.95);
        frac_t = lmbd_c;
        frac_v = 1 - lmbd_c;
        formulaTag = 'Newton / 图 3（修正：v 分得 δ_v/(δ_v+δ_t)，限幅 [5%,95%]）';
      } else {
        // Literal Paper Eq. (11) with p = x_v - lambda*(x_v - c):
        // x_v - c = (-d, 0), so px = vx - lmbd_raw * (-d) = vx + lmbd_raw * d
        frac_v = lmbd_raw;
        frac_t = 1 - lmbd_raw;
        formulaTag = '原文式 (11) 字面公式（错印：v 分得 δ_t/(δ_v+δ_t)）';
      }

      // Planar-DAT truncation for vertex v (Eq. 16):
      // Distance from v to plane along approach (+x) is room_v = frac_v * d
      var room_v = frac_v * d;
      var t_planar = 1.0;
      if (dvx > 1e-6) {
        var ti_v = room_v / dvx;
        if (ti_v < 1.0 / GAMMA) t_planar = clamp(GAMMA * ti_v, 0, 1);
      }
      // Planar-DAT truncation for triangle t:
      var room_t = frac_t * d;
      var t_planar_t = 1.0;
      if (-dtx > 1e-6) {
        var ti_t = room_t / (-dtx);
        if (ti_t < 1.0 / GAMMA) t_planar_t = clamp(GAMMA * ti_t, 0, 1);
      }

      // Isotropic-DAT truncation (Eq. 4 with conservative relaxation GAMMA):
      // r_v = 0.5 * GAMMA * d
      var r_iso = 0.5 * GAMMA * d;
      var t_iso = Math.min(1.0, r_iso / L);
      var t_iso_t = (Math.hypot(dtx, dty) > 1e-6) ? Math.min(1.0, r_iso / Math.hypot(dtx, dty)) : 1.0;

      // Draw two side-by-side panels
      var panels = [
        { ox: 10,  w: 392, mode: 'planar',  title: 'Planar-DAT（方向感知半空间）' },
        { ox: 418, w: 392, mode: 'iso',     title: 'Isotropic-DAT（OGC / 球形信任域）' }
      ];

      panels.forEach(function (P) {
        var g = el('g', {}, svg);
        // Panel frame
        el('rect', {
          x: P.ox, y: 10, width: P.w, height: 306, rx: 4,
          fill: 'var(--bg2)', stroke: 'var(--line)', 'stroke-width': '1'
        }, g);

        // Clip path for shading inside panel (stop cleanly above bottom readout line y=288)
        var clipId = 'clip-' + P.mode;
        var defs = svg.querySelector('defs');
        var cp = el('clipPath', { id: clipId }, defs);
        el('rect', { x: P.ox + 2, y: 38, width: P.w - 4, height: 248, rx: 2 }, cp);

        // Panel header bar
        el('text', {
          x: P.ox + 12, y: 29, class: 'viz-lab',
          fill: P.mode === 'planar' ? COL.planar : COL.iso
        }, g, P.title);

        var pctText = P.mode === 'planar'
          ? ('保留 ' + Math.round(t_planar * 100) + '%')
          : ('保留 ' + Math.round(t_iso * 100) + '%');
        el('text', {
          x: P.ox + P.w - 12, y: 29, 'text-anchor': 'end', class: 'viz-tick',
          fill: P.mode === 'planar' ? COL.planar : COL.iso, 'font-weight': '600'
        }, g, pctText);

        el('line', {
          x1: P.ox, y1: 37, x2: P.ox + P.w, y2: 37,
          stroke: 'var(--line)', 'stroke-width': '1'
        }, g);

        // Geometry center inside panel
        var cx = P.ox + 228;
        var vy = 178;
        var vx = cx - d;
        var px = vx + frac_v * d;

        // Triangle vertices: vertical left edge (v_a, v_b) at x = cx, right vertex v_c at cx + 92
        var va = [cx, vy - 56];
        var vb = [cx, vy + 56];
        var vc = [cx + 96, vy + 4];

        var shadeG = el('g', { 'clip-path': 'url(#' + clipId + ')' }, g);

        if (P.mode === 'planar') {
          // Left half-space S_v (safe for vertex)
          el('rect', {
            x: P.ox + 2, y: 38, width: Math.max(0, px - (P.ox + 2)), height: 276,
            fill: COL.planarFill
          }, shadeG);
          // Right half-space S_t (safe for triangle)
          el('rect', {
            x: px, y: 38, width: Math.max(0, (P.ox + P.w - 2) - px), height: 276,
            fill: COL.triFill
          }, shadeG);
          // Division plane dashed line
          el('line', {
            x1: px, y1: 42, x2: px, y2: 310,
            stroke: state.formula === 'paper11' ? COL.ccd : COL.planar,
            'stroke-width': '2', 'stroke-dasharray': '6,4'
          }, shadeG);
          // Half-space tags (placed near top corners safely inside panel)
          el('text', { x: P.ox + 12, y: 56, class: 'viz-tick', fill: COL.planar }, g, 'S_v 允许半空间');
          el('text', { x: P.ox + P.w - 12, y: 56, 'text-anchor': 'end', class: 'viz-tick', fill: COL.tri }, g, 'S_t 允许半空间');
        } else {
          // Isotropic safe circle around vertex v
          el('circle', {
            cx: vx, cy: vy, r: r_iso,
            fill: COL.isoFill, stroke: COL.iso, 'stroke-width': '1.6', 'stroke-dasharray': '5,3'
          }, shadeG);
          // Isotropic offset tube around triangle edge (schematic safe zone)
          el('rect', {
            x: cx - r_iso, y: va[1] - r_iso, width: r_iso * 2, height: (vb[1] - va[1]) + r_iso * 2,
            rx: r_iso, fill: 'rgba(21,128,61,0.08)', stroke: COL.tri, 'stroke-width': '1.1', 'stroke-dasharray': '4,3'
          }, shadeG);
          el('text', { x: P.ox + 12, y: 56, class: 'viz-tick', fill: COL.iso }, g, '球形半径 r_v = 0.5·γ_r·d');
        }

        // Triangle t
        el('polygon', {
          points: va[0] + ',' + va[1] + ' ' + vb[0] + ',' + vb[1] + ' ' + vc[0] + ',' + vc[1],
          fill: 'rgba(21,128,61,0.16)', stroke: COL.tri, 'stroke-width': '2'
        }, g);
        el('text', { x: cx + 52, y: vy + 7, 'text-anchor': 'middle', class: 'viz-tick', fill: COL.tri }, g, '三角形 t');

        // Closest point c_{v,t} and normal n_{v,t}
        el('circle', { cx: cx, cy: vy, r: 3.5, fill: COL.tri }, g);
        if (d >= 20) {
          el('line', {
            x1: cx - 3, y1: vy, x2: vx + 7, y2: vy,
            stroke: COL.blue, 'stroke-width': '1.4', 'stroke-dasharray': '3,3'
          }, g);
        }

        // Triangle intended & truncated displacement arrow (at vertex va for clarity)
        var dtLen = Math.hypot(dtx, dty);
        if (dtLen > 2) {
          var tScale = (P.mode === 'planar') ? t_planar_t : t_iso_t;
          el('line', {
            x1: va[0], y1: va[1], x2: va[0] + dtx, y2: va[1] + dty,
            stroke: '#94a3b8', 'stroke-width': '1.4', 'stroke-dasharray': '4,3',
            'marker-end': 'url(#wp-arr-gray)'
          }, g);
          if (tScale * dtLen > 3) {
            el('line', {
              x1: va[0], y1: va[1], x2: va[0] + dtx * tScale, y2: va[1] + dty * tScale,
              stroke: COL.tri, 'stroke-width': '2.3',
              'marker-end': 'url(#wp-arr-green)'
            }, g);
          }
          el('text', {
            x: va[0] + 10, y: va[1] - 6, class: 'viz-tick', fill: COL.tri
          }, g, 'Δx_t');
        }

        // Vertex intended displacement (dashed gray)
        el('line', {
          x1: vx, y1: vy, x2: vx + dvx, y2: vy + dvy,
          stroke: '#94a3b8', 'stroke-width': '1.6', 'stroke-dasharray': '5,3',
          'marker-end': 'url(#wp-arr-gray)'
        }, g);

        // Vertex truncated displacement (solid bold)
        var tv = (P.mode === 'planar') ? t_planar : t_iso;
        var tvLen = tv * L;
        var vecCol = (P.mode === 'planar') ? COL.planar : COL.iso;
        var vecMark = (P.mode === 'planar') ? 'url(#wp-arr-teal)' : 'url(#wp-arr-amber)';
        if (tvLen >= 3) {
          el('line', {
            x1: vx, y1: vy, x2: vx + dvx * tv, y2: vy + dvy * tv,
            stroke: vecCol, 'stroke-width': '3',
            'marker-end': vecMark
          }, g);
        }

        // Vertex dot v
        el('circle', { cx: vx, cy: vy, r: 5, fill: COL.ccd, stroke: '#fff', 'stroke-width': '1.5' }, g);
        el('text', { x: vx - 12, y: vy + 18, 'text-anchor': 'middle', class: 'viz-tick', fill: COL.ccd, 'font-weight': '600' }, g, 'v');

        // Bottom panel legend line
        var bottomNote = (P.mode === 'planar')
          ? ('t_v = ' + t_planar.toFixed(2) + ' · 分割面距 v = ' + room_v.toFixed(1) + ' px')
          : ('t_v = ' + t_iso.toFixed(2) + ' · 安全半径 r_v = ' + r_iso.toFixed(1) + ' px');
        el('text', { x: P.ox + 12, y: 304, class: 'viz-tick' }, g, bottomNote);
      });

      var ratio = (t_iso > 1e-6) ? (t_planar / t_iso) : 1.0;
      if (readout) {
        readout.textContent =
          '配置：' + formulaTag + ' ｜ γ_r = 0.85 ｜ 间距 d = ' + d + ' px，目标位移 ‖Δx_v‖ = ' + L + ' px，法向逼近 δ_v = ' +
          delta_v.toFixed(1) + '，δ_t = ' + delta_t.toFixed(1) + ' ｜ ' +
          'Planar 保留 ' + (t_planar * 100).toFixed(0) + '% vs Isotropic 保留 ' + (t_iso * 100).toFixed(0) +
          '%（Planar / Iso = ' + ratio.toFixed(2) + '×）';
      }
    }

    segInit('w-plane-seg', function (v) {
      var p = PRESETS[v];
      if (!p) return;
      state.preset = v;
      state.ang = p.ang;
      state.gap = p.gap;
      state.tApproach = p.tApproach;
      state.tTan = p.tTan;
      if (angEl) angEl.value = String(p.ang);
      if (gapEl) gapEl.value = String(p.gap);
      render();
    });

    segInit('w-plane-fseg', function (v) {
      state.formula = v;
      render();
    });

    if (angEl) {
      angEl.addEventListener('input', function () {
        state.ang = Number(angEl.value);
        render();
      });
    }
    if (gapEl) {
      gapEl.addEventListener('input', function () {
        state.gap = Number(gapEl.value);
        render();
      });
    }

    render();
  })();

  // ===========================================================================
  // 2. #w-bench  表 2（900 万位移）· 图 5/图 16 耗时拆解 · 表 1 十场景吞吐
  // ===========================================================================
  (function initBenchWidget() {
    var svg = document.getElementById('w-bench-svg');
    if (!svg) return;
    var wrap = svg.parentElement;
    var tip = document.getElementById('w-bench-tip');
    var readout = document.getElementById('w-bench-out');
    var subcap = document.getElementById('w-bench-sub');

    var T2_ROWS = [
      { lab: '均值 Mean',      isoL: 2.22,  isoR: 2.34,  ccdL: 265, ccdR: 289 },
      { lab: '50% 中位数',     isoL: 1.42,  isoR: 1.65,  ccdL: 265, ccdR: 282 },
      { lab: '75% 分位',       isoL: 2.28,  isoR: 2.58,  ccdL: 360, ccdR: 392 },
      { lab: '90% 分位',       isoL: 4.03,  isoR: 4.72,  ccdL: 411, ccdR: 448 },
      { lab: '95% 分位',       isoL: 6.04,  isoR: 7.18,  ccdL: 460, ccdR: 492 },
      { lab: '99% 分位',       isoL: 14.1,  isoR: 17.4,  ccdL: 460, ccdR: 512 },
      { lab: '最大值 Max',     isoL: 157.6, isoR: 178.2, ccdL: 460, ccdR: 512 }
    ];

    var FIG5 = [
      { name: 'Collision Detection（离散碰撞检测）', pct: 63.5, col: '#0284c7', note: '主要瓶颈：每 5 步重跑一次 BVH 离散碰撞检测；Planar-DAT 通过少截断、少重检间接省下大量开销。' },
      { name: 'Accumulate Forces & Hessians（力与海森）', pct: 13.8, col: '#d97706', note: 'VBD 顶点块弹性力与 OGC 接触势梯度/Hessian 累积。' },
      { name: 'Planar Truncation（平面截断）', pct: 12.8, col: '#9d174d', note: '算法 2 按碰撞对并行 + atomic_min 更新顶点截断比 t_v，仅占总步时 12.8%。' },
      { name: 'Other（其余开销）', pct: 9.9, col: '#0f766e', note: '惯性预测、状态同步与 CUDA 内核调度等。' }
    ];

    var FIG16_REL = [
      { name: 'Isotropic-DAT (OGC)', mult: 1.0,  col: '#64748b', note: '基线单迭代耗时（表 1 拧布 1.0 ms/步 ÷ 10 迭代 ≈ 0.10 ms/迭代）。' },
      { name: 'Planar-DAT (Ours)',   mult: 1.1,  col: '#0f766e', note: '仅比 Isotropic-DAT 慢约 10%（表 1 拧布 1.1 ms/步），但前 50 次迭代残差下降快得多。' },
      { name: 'Global CCD',          mult: 16.0, col: '#dc2626', note: '约 16 ms/迭代（~16× 慢于 DAT），且因全局最早 TOI 锁死、残差极快进入平台期。' },
      { name: 'Per-vertex DAP',      mult: 50.0, col: '#7c3aed', note: '每顶点独立 Dykstra 能量度量投影：单迭代收敛与 Planar-DAT 几乎重合，但慢约 50×。' }
    ];

    var T1_ROWS = [
      { name: 'Oscillating Cloth', fig: '图 14', verts: '7.5K', prim: '14.5K tris', dt: '1/300', iter: 10, rc: 2.0, iso: 0.60, planar: 0.65, pmax: 1.10, fps: 308 },
      { name: 'Gift Box Drop',     fig: '图 15', verts: '1.5K', prim: '72t / 2.4K△', dt: '1/600', iter: 10, rc: 2.0, iso: 0.35, planar: 0.40, pmax: 0.55, fps: 250 },
      { name: 'Unroll Cloth',      fig: '图 13', verts: '3K',   prim: '5.7K tris',  dt: '1/600', iter: 10, rc: 2.0, iso: 0.40, planar: 0.45, pmax: 0.65, fps: 222 },
      { name: 'Treadmill',         fig: '图 12', verts: '4.8K', prim: '9.3K tris',  dt: '1/600', iter: 10, rc: 2.0, iso: 0.50, planar: 0.55, pmax: 0.90, fps: 182 },
      { name: 'Gear Crusher',      fig: '图 8',  verts: '15K',  prim: '60K tets',   dt: '1/600', iter: 10, rc: 5.0, iso: null, planar: 1.10, pmax: 1.60, fps: 91 },
      { name: 'Cloth Twist',       fig: '图 10', verts: '10K',  prim: '19.6K tris', dt: '1/600', iter: 10, rc: 2.0, iso: 1.00, planar: 1.10, pmax: 1.60, fps: 91 },
      { name: 'Multi-Physics',     fig: '图 9',  verts: '10.8K',prim: '14.3Kt/12.8K△', dt: '1/600', iter: 10, rc: 3.0, iso: null, planar: 1.80, pmax: 2.50, fps: 56 },
      { name: 'Yarn Twist',        fig: '图 11', verts: '130K', prim: '130K edges', dt: '1/2520',iter: 4,  rc: 1.5, iso: 0.39, planar: 0.45, pmax: 0.90, fps: 53 },
      { name: '200-Layer Cloth',   fig: '图 6',  verts: '4M',   prim: '7.84M tris', dt: '1/600', iter: 10, rc: 2.5, iso: null, planar: 12.6, pmax: 18.1, fps: 8 },
      { name: 'Lead Bullet',       fig: '图 7',  verts: '9.7K', prim: '46.6K tets', dt: '1.7e-5',iter: 20, rc: 1.0, iso: null, planar: 1.00, pmax: 1.40, fps: 1.0 }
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

    function renderT2() {
      svg.setAttribute('viewBox', '0 0 820 398');
      clear(svg);
      if (subcap) subcap.textContent = '10 个随机网格 × 3,000 独立三角形 × 100 次随机形变 = 9,000,000 顶点位移（左对数 / 右线性）';

      var rowH = 44, topY = 58;
      // Left panel header
      el('text', { x: 106, y: 24, class: 'viz-lab', fill: COL.planar }, svg, 'vs Isotropic-DAT（对数坐标，×）');
      el('text', { x: 468, y: 24, class: 'viz-lab', fill: COL.ccd }, svg, 'vs Global CCD（线性坐标，×）');

      // Legend
      el('rect', { x: 106, y: 34, width: 11, height: 9, rx: 1.5, fill: COL.planar }, svg);
      el('text', { x: 122, y: 42, class: 'viz-tick' }, svg, 'Linear（纯平动）');
      el('rect', { x: 240, y: 34, width: 11, height: 9, rx: 1.5, fill: COL.blue }, svg);
      el('text', { x: 256, y: 42, class: 'viz-tick' }, svg, 'Rot.+Lin.（刚体旋转+平动）');

      el('rect', { x: 468, y: 34, width: 11, height: 9, rx: 1.5, fill: '#ea580c' }, svg);
      el('text', { x: 484, y: 42, class: 'viz-tick' }, svg, 'Linear');
      el('rect', { x: 545, y: 34, width: 11, height: 9, rx: 1.5, fill: COL.ccd }, svg);
      el('text', { x: 561, y: 42, class: 'viz-tick' }, svg, 'Rot.+Lin.（95%–Max 触顶 460×/512×）');

      // Left axis grid: log scale from 1 to 260 mapped to x=106..391 (w=285)
      var lX0 = 106, lW = 285;
      var logMax = Math.log10(260);
      [1, 2, 5, 10, 50, 200].forEach(function (v) {
        var x = lX0 + (Math.log10(v) / logMax) * lW;
        el('line', { x1: x, y1: topY - 4, x2: x, y2: topY + T2_ROWS.length * rowH, class: 'viz-grid' }, svg);
        el('text', { x: x, y: topY + T2_ROWS.length * rowH + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, v + '×');
      });

      // Right axis grid: linear 0..560 mapped to x=468..763 (w=295)
      var rX0 = 468, rW = 295;
      [0, 150, 300, 450, 550].forEach(function (v) {
        var x = rX0 + (v / 560) * rW;
        el('line', { x1: x, y1: topY - 4, x2: x, y2: topY + T2_ROWS.length * rowH, class: 'viz-grid' }, svg);
        el('text', { x: x, y: topY + T2_ROWS.length * rowH + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, v + '×');
      });

      T2_ROWS.forEach(function (row, i) {
        var y = topY + i * rowH;
        el('text', { x: 96, y: y + 25, 'text-anchor': 'end', class: 'viz-tick', fill: 'var(--fg)' }, svg, row.lab);

        // Left bars (log10) — 18px vertical pitch so 11.5px labels have zero bbox overlap
        var wL = Math.max(4, (Math.log10(row.isoL) / logMax) * lW);
        var wR = Math.max(4, (Math.log10(row.isoR) / logMax) * lW);
        var b1 = el('rect', { x: lX0, y: y + 3, width: wL, height: 13, rx: 2, fill: COL.planar, style: 'cursor:pointer' }, svg);
        el('text', { x: lX0 + wL + 5, y: y + 13, class: 'viz-tick', fill: COL.planar }, svg, row.isoL + '×');

        var b2 = el('rect', { x: lX0, y: y + 21, width: wR, height: 13, rx: 2, fill: COL.blue, style: 'cursor:pointer' }, svg);
        el('text', { x: lX0 + wR + 5, y: y + 31, class: 'viz-tick', fill: COL.blue }, svg, row.isoR + '×');

        // Right bars (linear)
        var cwL = (row.ccdL / 560) * rW;
        var cwR = (row.ccdR / 560) * rW;
        var b3 = el('rect', { x: rX0, y: y + 3, width: cwL, height: 13, rx: 2, fill: '#ea580c', style: 'cursor:pointer' }, svg);
        el('text', { x: rX0 + cwL + 5, y: y + 13, class: 'viz-tick', fill: '#ea580c' }, svg, row.ccdL + '×');

        var b4 = el('rect', { x: rX0, y: y + 21, width: cwR, height: 13, rx: 2, fill: COL.ccd, style: 'cursor:pointer' }, svg);
        el('text', { x: rX0 + cwR + 5, y: y + 31, class: 'viz-tick', fill: COL.ccd }, svg, row.ccdR + '×');

        [b1, b2].forEach(function (b, bi) {
          b.addEventListener('mousemove', function (ev) {
            showTip(ev, row.lab + ' · vs Isotropic-DAT', bi === 0 ? COL.planar : COL.blue,
              (bi === 0 ? 'Linear: ' + row.isoL : 'Rot.+Lin.: ' + row.isoR) + '×',
              'Planar-DAT 在高密度接触尾部（99% 分位 / Max）释放出 14×–178× 更多合法位移。');
          });
          b.addEventListener('mouseleave', hideTip);
        });
        [b3, b4].forEach(function (b, bi) {
          b.addEventListener('mousemove', function (ev) {
            showTip(ev, row.lab + ' · vs Global CCD', bi === 0 ? '#ea580c' : COL.ccd,
              (bi === 0 ? 'Linear: ' + row.ccdL : 'Rot.+Lin.: ' + row.ccdR) + '×',
              'Global CCD 以全网最早单对碰撞缩放全局；未受限顶点比值直接饱和在 1/t_CCD（460× / 512×）。');
          });
          b.addEventListener('mouseleave', hideTip);
        });
      });

      if (readout) {
        readout.textContent = '要点：表 2 跨 900 万位移，Planar-DAT 相对 Isotropic-DAT 均值保留 2.22× / 2.34×（极端尾部达 157.6× / 178.2×）；相对 Global CCD 均值高达 265× / 289×，且 95%/99%/Max 全部触顶在 460× / 512×（对应单个最早碰撞将全局 CCD 步长压至 ~0.2%）。';
      }
    }

    function renderFig5() {
      svg.setAttribute('viewBox', '0 0 820 330');
      clear(svg);
      if (subcap) subcap.textContent = '图 5（拧布单步 1.1 ms 拆解）+ 图 16（单迭代相对墙钟耗时，对数刻度）';

      // Top section: stacked horizontal bar for Fig. 5
      el('text', { x: 16, y: 26, class: 'viz-lab' }, svg, '① 单时间步计算耗时拆解（图 5 · Cloth Twist）');
      var sx = 16, sy = 40, sw = 788, sh = 34;
      var curX = sx;
      FIG5.forEach(function (seg) {
        var w = (seg.pct / 100) * sw;
        var r = el('rect', { x: curX, y: sy, width: Math.max(2, w - 2), height: sh, rx: 3, fill: seg.col, style: 'cursor:pointer' }, svg);
        el('text', {
          x: curX + w / 2, y: sy + 22, 'text-anchor': 'middle',
          fill: '#fff', font: '600 12px var(--font-mono)'
        }, svg, seg.pct + '%');
        r.addEventListener('mousemove', function (ev) {
          showTip(ev, seg.name, seg.col, seg.pct + '% of step time', seg.note);
        });
        r.addEventListener('mouseleave', hideTip);
        curX += w;
      });

      // Two-row legend for Fig. 5 cleanly spaced
      FIG5.forEach(function (seg, idx) {
        var colIdx = idx % 2;
        var rowIdx = Math.floor(idx / 2);
        var lx = 16 + colIdx * 405;
        var ly = 96 + rowIdx * 20;
        el('rect', { x: lx, y: ly - 9, width: 10, height: 10, rx: 2, fill: seg.col }, svg);
        el('text', { x: lx + 16, y: ly, class: 'viz-tick', fill: 'var(--fg)' }, svg, seg.name + ' · ' + seg.pct + '%');
      });

      // Divider
      el('line', { x1: 16, y1: 136, x2: 804, y2: 136, stroke: 'var(--line)', 'stroke-width': '1' }, svg);

      // Bottom section: Fig. 16 per-iteration relative cost (log scale 1x..60x)
      el('text', { x: 16, y: 160, class: 'viz-lab' }, svg, '② 四种防穿透方案单迭代墙钟代价对照（图 16 · 对数刻度）');
      var bx0 = 188, bw = 530, by0 = 178, rowH = 32;
      var logM = Math.log10(65);
      [1, 2, 5, 10, 20, 50].forEach(function (v) {
        var x = bx0 + (Math.log10(v) / logM) * bw;
        el('line', { x1: x, y1: by0 - 4, x2: x, y2: by0 + FIG16_REL.length * rowH, class: 'viz-grid' }, svg);
        el('text', { x: x, y: by0 + FIG16_REL.length * rowH + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, v + '×');
      });

      FIG16_REL.forEach(function (m, idx) {
        var y = by0 + idx * rowH;
        el('text', { x: bx0 - 10, y: y + 17, 'text-anchor': 'end', class: 'viz-tick', fill: 'var(--fg)' }, svg, m.name);
        var w = Math.max(12, (Math.log10(Math.max(1.05, m.mult)) / logM) * bw);
        if (m.mult === 1.0) w = 14;
        var r = el('rect', { x: bx0, y: y + 4, width: w, height: 18, rx: 2.5, fill: m.col, style: 'cursor:pointer' }, svg);
        el('text', { x: bx0 + w + 8, y: y + 17, class: 'viz-tick', fill: m.col, 'font-weight': '600' }, svg,
          m.mult === 1.0 ? '1.0×（基线）' : ('~' + m.mult + '×'));
        r.addEventListener('mousemove', function (ev) {
          showTip(ev, m.name, m.col, '相对单迭代耗时：' + m.mult + '×', m.note);
        });
        r.addEventListener('mouseleave', hideTip);
      });

      if (readout) {
        readout.textContent = '要点：碰撞检测独占 63.5%，平面截断本身仅占 12.8%（比 Isotropic-DAT 单步仅贵 8.3%–15.4%）；相比之下，Global CCD 慢约 16×（~16 ms/迭代），逐顶点能量投影 DAP 慢约 50×。';
      }
    }

    function renderT1() {
      svg.setAttribute('viewBox', '0 0 820 375');
      clear(svg);
      if (subcap) subcap.textContent = 'RTX PRO 6000 Blackwell · 有效 FPS = 1000 / (⌊(1/60)/Δt⌋ × avg ms)（按表 1 排序，悬停看详情）';

      var x0 = 152, w = 470, y0 = 32, rowH = 31;
      var maxFps = 330;

      // Grid lines
      [0, 60, 120, 180, 240, 300].forEach(function (v) {
        var x = x0 + (v / maxFps) * w;
        el('line', {
          x1: x, y1: y0 - 6, x2: x, y2: y0 + T1_ROWS.length * rowH,
          class: 'viz-grid',
          stroke: v === 60 ? COL.iso : undefined,
          'stroke-dasharray': v === 60 ? '4,3' : undefined
        }, svg);
        el('text', {
          x: x, y: y0 + T1_ROWS.length * rowH + 16, 'text-anchor': 'middle',
          class: 'viz-tick', fill: v === 60 ? COL.iso : undefined
        }, svg, v === 60 ? '60 FPS 实时线' : (v + ''));
      });

      T1_ROWS.forEach(function (r, idx) {
        var y = y0 + idx * rowH;
        el('text', { x: x0 - 10, y: y + 17, 'text-anchor': 'end', class: 'viz-tick', fill: 'var(--fg)' }, svg, r.name);
        var bw = Math.max(4, (r.fps / maxFps) * w);
        var col = r.iso === null ? COL.blue : COL.planar;
        var rect = el('rect', { x: x0, y: y + 4, width: bw, height: 18, rx: 2.5, fill: col, style: 'cursor:pointer' }, svg);

        var ovText = r.iso === null
          ? (r.fps + ' FPS · ' + r.planar + ' ms（Iso 不可用/NA）')
          : (r.fps + ' FPS · ' + r.planar + ' ms（比 Iso +' + ((r.planar / r.iso - 1) * 100).toFixed(1) + '%）');
        el('text', { x: x0 + bw + 8, y: y + 17, class: 'viz-tick', fill: col }, svg, ovText);

        rect.addEventListener('mousemove', function (ev) {
          var isoStr = r.iso === null ? 'NA（锁死或未测）' : (r.iso + ' ms（Planar +' + ((r.planar / r.iso - 1) * 100).toFixed(1) + '%）');
          showTip(ev, r.name + '（' + r.fig + '）', col,
            'Planar-DAT: ' + r.planar + ' / ' + r.pmax + ' ms · ' + r.fps + ' Eff. FPS',
            '顶点 ' + r.verts + ' · 图元 ' + r.prim + ' · Δt=' + r.dt + 's · ' + r.iter + ' iters · r_c=' + r.rc + 'mm · Iso=' + isoStr);
        });
        rect.addEventListener('mouseleave', hideTip);
      });

      // Legend at top right
      el('rect', { x: 540, y: 10, width: 10, height: 10, rx: 2, fill: COL.planar }, svg);
      el('text', { x: 554, y: 19, class: 'viz-tick' }, svg, '有 Iso 对照（6 场景）');
      el('rect', { x: 682, y: 10, width: 10, height: 10, rx: 2, fill: COL.blue }, svg);
      el('text', { x: 696, y: 19, class: 'viz-tick' }, svg, '高压测试（Iso NA）');

      if (readout) {
        readout.textContent = '要点：10 个场景中 6 个达到 >60 Eff. FPS（最高 308 FPS）；4M 顶点 200 层布料（>2000 万接触对）均步时仅 12.6 ms（8 FPS）。有 Isotropic-DAT 对照的 6 个场景里，Planar-DAT 均步时仅增加 +8.3%–+15.4%（均值 +11.75%）。';
      }
    }

    segInit('w-bench-seg', function (v) {
      hideTip();
      if (v === 't2') renderT2();
      else if (v === 'fig5') renderFig5();
      else renderT1();
    });

    renderT2();
  })();

  // ===========================================================================
  // 3. #w-pipe  算法 2/3 & NVIDIA Newton (5546c53) 管线拆解 + CUDA Graph 开销
  // ===========================================================================
  (function initPipeWidget() {
    var svg = document.getElementById('w-pipe-svg');
    if (!svg) return;
    var detailBox = document.getElementById('w-pipe-detail');
    var readout = document.getElementById('w-pipe-out');
    var subcap = document.getElementById('w-pipe-sub');

    var NODES = [
      {
        id: 'fwd', row: 0, col: 0, title: '1. 惯性初猜', sub: 'forward_step · ΔX₀', colHex: '#64748b',
        html: '<b>① 惯性预测与初猜（算法 3 L1–3 / Newton <code>solver_vbd.py</code> L3589–3609）</b>：计算惯性目标 <code>Y = X_in + Δt·V_in + Δt²·a_ext</code>，写入 <code>particle_displacements</code>（以参考位姿 <code>pos_prev_collision_detection</code> 为零点），随后立即跑一次 DAT 截断，防止初猜一步穿模。'
      },
      {
        id: 'dcd', row: 0, col: 1, title: '2. 固定频次 DCD', sub: '每 5 迭代 · 重置参考', colHex: '#0284c7',
        html: '<b>② 固定频次离散碰撞检测与参考重置（算法 3 L8–12 / <code>solver_vbd.py</code> L3332–3361）</b>：不采用 OGC 的 CPU 动态计数重检，而是固定每 5 次迭代（Newton 由 <code>CollisionSlot</code> 控制）提交 <code>X ← X + ΔX</code>、清零 <code>ΔX ← 0</code>、重跑 BVH（查询半径 <code>r_q = 1.5 r_c</code>），确保整个时间步可被单张 CUDA Graph 捕获。<br><span style="color:#dc2626"><b>生产核查：</b></span>Newton 固定容量接触缓冲（默认顶点 32 / 边 64）溢出时会静默丢弃多余候选对，若不调大缓冲会破坏严格防穿透前提。'
      },
      {
        id: 'vbd', row: 0, col: 2, title: '3. 分色 VBD 迭代', sub: 'Gauss-Seidel 块松弛', colHex: '#d97706',
        html: '<b>③ 分色 GPU VBD 局部求解（§5.1 / <code>solver_vbd.py</code> L3366–3367）</b>：按图着色并行执行顶点 3×3 / 刚体 6×6 块牛顿下降，把增量累加到相对参考位姿的总位移 <code>ΔX</code> 中。关键实现细节：VBD 是 Gauss-Seidel 方式，必须<b>在每个颜色组更新之后都立即调用 DAT</b>，避免后续颜色基于已穿模的临时位置计算接触力。'
      },
      {
        id: 'sdat', row: 0, col: 3, title: '4. 软体自接触 DAT', sub: '按碰撞对并行 atomic_min', colHex: '#0f766e',
        html: '<b>④ 软体自接触平面截断（算法 2 / <code>particle_vbd_kernels.py</code> L1856–1990）</b>：每个 VT / EE 碰撞对分配线程（Newton 中每图元 <code>NUM_THREADS_PER_COLLISION_PRIMITIVE = 4</code> 跨步扫缓冲），用 6/9 候选轴认证分离法向（<code>find_vertex_triangle_separator</code> / <code>find_edge_edge_separator</code>）、调用 <code>place_dat_division_plane</code>（限幅 [5%, 95%] + <code>separation_eps ≥ 1e-6</code>）并对 4 个涉及顶点做 <code>wp.atomic_min(truncation_t_out, v, t)</code>，比按顶点循环快 ~20×。<br><span style="color:#dc2626"><b>核查差异：</b></span>若参考态已零间隙相交（无严格分离面），软体自接触选择<b>放行（fail-open）</b>交由接触力推开，而刚软 BVH 则选择<b>锁零（fail-closed）</b>。'
      },
      {
        id: 'rdat', row: 1, col: 3, title: '5. 刚软联合 DAT', sub: '曲线轨迹 Stage 1 / 2', colHex: '#7c3aed',
        html: '<b>⑤ 刚体曲线轨迹截断（算法 1 / <code>rigid_vbd_kernels.py</code> L7942–8308）</b>：同一线程先建刚软共用平面，再对软体顶点做直线截断、对刚体图元顶点做 Rodrigues 弧线截断：Stage 1 均匀采样 <code>K = 8</code> 点 + 16 步二分求首交；可选 Stage 2 用区间算术验证 <code>[0, t*]</code> 全段安全，最后按刚体归约 <code>t_b = min t_v</code>。<br><span style="color:#dc2626"><b>生产核查：</b></span>Newton <code>5546c53</code> 中 <code>rigid_soft_enable_dat</code> 默认 <code>False</code>；且 <code>rigid_soft_dat_use_interval_arithmetic</code> 标为实验特性默认关闭（<code>interval_arithmetic.py</code> L18–19 明言暂非机器级形式化区间实现）。'
      },
      {
        id: 'clamp', row: 1, col: 2, title: '6. 截断与安全球限幅', sub: '0.5·γ_r·r_q 退化兜底', colHex: '#0f766e',
        html: '<b>⑥ 应用截断系数与远距各向同性兜底（<code>apply_truncation_ts</code> L1994 / <code>apply_body_truncation_ts</code> L8311）</b>：对粒子执行 <code>Δx ← t_v · Δx</code> 后，把位移模长 <code>‖Δx‖</code> 限幅在 <code>0.5 · γ_r · r_q</code>（防止撞上查询半径 <code>r_q</code> 之外的未知图元）；对刚体则用 <code>‖Δx‖ + |θ|·R_bound ≤ d_max</code> 兜底并按质心插值更新四元数。<br><span style="color:#dc2626"><b>核查论文错印：</b></span>原文算法 2 第 9 行漏写了 <code>t_v</code>（误写成 <code>Δx_v ← γ_r Δx_v</code>），第 10–11 行误用世界坐标 <code>‖x_v‖</code> 替代了位移模长 <code>‖Δx_v‖</code>；Newton 源码均已正确实现。'
      },
      {
        id: 'inv', row: 1, col: 1, title: '7. 反转与动画兼容', sub: '§3.5 四面体 · §3.7 动画', colHex: '#9d174d',
        html: '<b>⑦ 四面体防反转与动画自由度（§3.5 & §3.7）</b>：论文中四面体防反转直接复用完全相同的「顶点-对面三角形」半空间约束，动画物体则视为无穷刚度目标位移分迭代渐进送入 DAT 截断。<br><span style="color:#dc2626"><b>覆盖边界：</b></span>核查 Newton <code>5546c53</code> 源码确认，目前生产代码已落地软体自接触 DAT 与刚软耦合 DAT，尚未单独接入 §3.5 四面体单元防反转 DAT 与刚体-刚体 DAT。'
      },
      {
        id: 'graph', row: 1, col: 0, title: '8. 提交状态与速度', sub: '单张 CUDA Graph 捕获', colHex: '#15803d',
        html: '<b>⑧ 步末提交与速度更新（算法 3 L18–20 / <code>example_vbd_dat_rigid_soft.py</code>）</b>：迭代结束后执行 <code>X ← X + ΔX</code>、<code>V ← (X − X_in)/Δt</code>。因为每色后都要发起一组极小的 DAT kernel，整步是否捕获进单张 CUDA Graph 对耗时影响极大（切至右侧「CUDA Graph 实测开销」标签查看 RTX 6000 Ada 实测差距：+2.9% vs +38.2%）。'
      }
    ];

    var activeId = 'sdat';

    function renderPipe() {
      svg.setAttribute('viewBox', '0 0 820 228');
      clear(svg);
      addMarkers(svg, 'pp');
      if (subcap) subcap.textContent = '点击任意模块查看对应论文行号与 NVIDIA Newton (5546c53) 内核核查细节';

      var bw = 176, bh = 68, gx = 24, gy = 48, xStart = 20, yStart = 20;

      // Connector arrows: 0->1->2->3 (top row), 3->4 (down right), 4->5->6->7 (bottom row R->L), 7->1 (dashed loop)
      function boxCenter(col, row) {
        return {
          x: xStart + col * (bw + gx) + bw / 2,
          y: yStart + row * (bh + gy) + bh / 2,
          l: xStart + col * (bw + gx),
          r: xStart + col * (bw + gx) + bw,
          t: yStart + row * (bh + gy),
          b: yStart + row * (bh + gy) + bh
        };
      }
      var c = [];
      NODES.forEach(function (n) { c.push(boxCenter(n.col, n.row)); });

      // Top row L->R
      for (var i = 0; i < 3; i++) {
        el('line', {
          x1: c[i].r + 2, y1: c[i].y, x2: c[i + 1].l - 4, y2: c[i + 1].y,
          stroke: '#94a3b8', 'stroke-width': '1.8', 'marker-end': 'url(#pp-arr-gray)'
        }, svg);
      }
      // Down right 3->4
      el('line', {
        x1: c[3].x, y1: c[3].b + 2, x2: c[4].x, y2: c[4].t - 4,
        stroke: '#94a3b8', 'stroke-width': '1.8', 'marker-end': 'url(#pp-arr-gray)'
      }, svg);
      // Bottom row R->L: 4->5->6->7
      for (var j = 4; j < 7; j++) {
        el('line', {
          x1: c[j].l - 2, y1: c[j].y, x2: c[j + 1].r + 4, y2: c[j + 1].y,
          stroke: '#94a3b8', 'stroke-width': '1.8', 'marker-end': 'url(#pp-arr-gray)'
        }, svg);
      }
      // Loop back arrow from clamp (5) up to dcd/vbd (between row 0 and row 1)
      el('path', {
        d: 'M ' + c[5].x + ' ' + (c[5].t - 2) + ' L ' + c[5].x + ' ' + (c[2].b + 20) +
           ' L ' + c[1].x + ' ' + (c[2].b + 20) + ' L ' + c[1].x + ' ' + (c[1].b + 5),
        fill: 'none', stroke: COL.blue, 'stroke-width': '1.5', 'stroke-dasharray': '5,3',
        'marker-end': 'url(#pp-arr-blue)'
      }, svg);
      el('text', {
        x: (c[5].x + c[1].x) / 2, y: c[2].b + 15, 'text-anchor': 'middle',
        class: 'viz-tick', fill: COL.blue
      }, svg, '每色 / 每迭代循环（每 5 迭代重检）');

      NODES.forEach(function (n, idx) {
        var b = c[idx];
        var isSel = n.id === activeId;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', {
          x: b.l, y: b.t, width: bw, height: bh, rx: 5,
          fill: isSel ? 'var(--bg2)' : 'var(--surface)',
          stroke: isSel ? n.colHex : 'var(--line-strong)',
          'stroke-width': isSel ? '2.4' : '1.2'
        }, g);
        // Top accent bar
        el('rect', { x: b.l, y: b.t, width: bw, height: 5, rx: 2, fill: n.colHex }, g);
        el('text', {
          x: b.x, y: b.t + 30, 'text-anchor': 'middle',
          class: 'viz-lab', fill: isSel ? n.colHex : 'var(--fg)'
        }, g, n.title);
        el('text', {
          x: b.x, y: b.t + 50, 'text-anchor': 'middle', class: 'viz-tick'
        }, g, n.sub);

        g.addEventListener('click', function () {
          activeId = n.id;
          renderPipe();
        });
      });

      var cur = NODES.filter(function (x) { return x.id === activeId; })[0] || NODES[0];
      if (detailBox) {
        detailBox.hidden = false;
        detailBox.style.borderLeftColor = cur.colHex;
        detailBox.innerHTML = cur.html;
      }
      if (readout) {
        readout.textContent = '点击上方 8 个管线节点可切换查看对应算法行号、Newton 5546c53 生产内核与核查发现。';
      }
    }

    function renderCuda() {
      svg.setAttribute('viewBox', '0 0 820 270');
      clear(svg);
      if (subcap) subcap.textContent = '左：Newton example_vbd_dat_rigid_soft.py（RTX 6000 Ada 实测）｜右：算法 2 GPU 并行策略加速比（§4）';
      if (detailBox) detailBox.hidden = true;

      // Left panel: CUDA graph vs No CUDA graph (ms/frame)
      el('text', { x: 16, y: 24, class: 'viz-lab' }, svg, '① Newton 刚软 DAT 开销：有无 CUDA Graph');
      var lx0 = 132, lw = 158, ly0 = 48;
      var maxMs = 54;
      [0, 15, 30, 45].forEach(function (v) {
        var x = lx0 + (v / maxMs) * lw;
        el('line', { x1: x, y1: ly0 - 6, x2: x, y2: ly0 + 178, class: 'viz-grid' }, svg);
        el('text', { x: x, y: ly0 + 194, 'text-anchor': 'middle', class: 'viz-tick' }, svg, v + ' ms');
      });

      var cudaGroups = [
        { lab: 'CUDA Graph 开', sub: '单图捕获整步', off: 23.8, on: 24.5, delta: '+2.9%' },
        { lab: 'CUDA Graph 关', sub: '逐核 Python 启动', off: 35.9, on: 49.6, delta: '+38.2%' }
      ];
      cudaGroups.forEach(function (cg, gi) {
        var y = ly0 + gi * 92;
        el('text', { x: lx0 - 10, y: y + 20, 'text-anchor': 'end', class: 'viz-lab' }, svg, cg.lab);
        el('text', { x: lx0 - 10, y: y + 36, 'text-anchor': 'end', class: 'viz-tick' }, svg, cg.sub);

        var wOff = (cg.off / maxMs) * lw;
        var wOn = (cg.on / maxMs) * lw;
        el('rect', { x: lx0, y: y + 6, width: wOff, height: 18, rx: 2.5, fill: '#94a3b8' }, svg);
        el('text', { x: lx0 + wOff + 6, y: y + 19, class: 'viz-tick' }, svg, '关: ' + cg.off + ' ms');

        var onCol = gi === 0 ? COL.planar : COL.ccd;
        el('rect', { x: lx0, y: y + 28, width: wOn, height: 18, rx: 2.5, fill: onCol }, svg);
        el('text', { x: lx0 + wOn + 6, y: y + 41, class: 'viz-tick', fill: onCol, 'font-weight': '600' }, svg,
          '开: ' + cg.on + ' ms (' + cg.delta + ')');
      });

      // Right panel: Alg. 2 parallelization strategies (§4, p. 6)
      el('line', { x1: 448, y1: 12, x2: 448, y2: 256, stroke: 'var(--line)', 'stroke-width': '1' }, svg);
      el('text', { x: 464, y: 24, class: 'viz-lab' }, svg, '② 算法 2 GPU 并行策略相对速度（§4）');
      var rx0 = 602, rw = 158, ry0 = 56, rh = 58;
      var parRows = [
        { lab: '按顶点循环', sub: '遍历邻接面碰撞对', sp: 1, col: '#94a3b8' },
        { lab: '按顶点开 Block', sub: '块内局部 min 归约', sp: 10, col: COL.blue },
        { lab: '按碰撞对 + atomic_min', sub: '算法 2 最终方案', sp: 20, col: COL.planar }
      ];
      [0, 5, 10, 15, 20].forEach(function (v) {
        var x = rx0 + (v / 22) * rw;
        el('line', { x1: x, y1: ry0 - 8, x2: x, y2: ry0 + 166, class: 'viz-grid' }, svg);
        el('text', { x: x, y: ry0 + 182, 'text-anchor': 'middle', class: 'viz-tick' }, svg, v + '×');
      });
      parRows.forEach(function (pr, idx) {
        var y = ry0 + idx * rh;
        el('text', { x: rx0 - 10, y: y + 16, 'text-anchor': 'end', class: 'viz-tick', fill: 'var(--fg)', 'font-weight': '600' }, svg, pr.lab);
        el('text', { x: rx0 - 10, y: y + 31, 'text-anchor': 'end', class: 'viz-tick' }, svg, pr.sub);
        var w = Math.max(8, (pr.sp / 22) * rw);
        el('rect', { x: rx0, y: y + 7, width: w, height: 22, rx: 3, fill: pr.col }, svg);
        el('text', { x: rx0 + w + 6, y: y + 22, class: 'viz-tick', fill: pr.col, 'font-weight': '600' }, svg,
          pr.sp === 1 ? '1×（基线）' : ('~' + pr.sp + '×'));
      });

      if (readout) {
        readout.textContent = '要点：在 RTX 6000 Ada 上运行 Newton 刚软耦合示例时，单张 CUDA Graph 捕获把 DAT 额外耗时压到仅 +2.9%（23.8→24.5 ms）；一旦关闭 CUDA Graph，每色之后的小核启动延迟会让总耗时暴涨 +38.2%（35.9→49.6 ms）！这也解释了为何论文坚持放弃动态重检、改用固定每 5 步重检以换取整步 CUDA Graph 捕获。';
      }
    }

    segInit('w-pipe-seg', function (v) {
      if (v === 'pipe') renderPipe();
      else renderCuda();
    });

    renderPipe();
  })();
})();
