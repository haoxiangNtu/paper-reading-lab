// Crashtral 精读页交互图：
// 0. #w-arch    Armadillo 端到端架构与张量流交互图（S/M/L × 网格尺度切换 + 8 模块点击拆解）
// 1. #w-corpus  55,049 场碰撞语料构成：11 组车型按场数 / 总 CPU 核时 / 网格节点数切换
// 2. #w-scaling 数据受限缩放定律模拟器（式 5–6 · 表 8）+ 通才反超专才（图 14/16）+ 附录 E 六项消融（图 24）
// 3. #w-ft      零样本 vs 100 场微调跨尺寸对照（表 17/19）+ 遗忘回放曲线（表 18）+ 微调策略消融（表 20）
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
    cr: '#d95f02',
    crLight: '#f09c5a',
    blue: '#2b6cb0',
    teal: '#1b9aaa',
    purple: '#7c6299',
    green: '#2f855a',
    red: '#c53030',
    gray: '#7c8696'
  };

  // ================= 1. #w-corpus 55,049 场语料与算力分布 =================
  var CORPUS = [
    { name: 'Pickup 1',          cls: 'Pickup', pre: true,  sims: 11871, nodes: 0.965, chSim: 112,  chM: 1.330 },
    { name: 'SUV 1',             cls: 'SUV',    pre: true,  sims: 10776, nodes: 1.993, chSim: 205,  chM: 2.209 },
    { name: 'Small 1',           cls: 'Small',  pre: true,  sims:  9079, nodes: 1.471, chSim:  70,  chM: 0.636 },
    { name: 'SUV 2',             cls: 'SUV',    pre: true,  sims:  7787, nodes: 1.147, chSim: 174,  chM: 1.355 },
    { name: 'Pickup 2',          cls: 'Pickup', pre: true,  sims:  3517, nodes: 0.736, chSim:  95,  chM: 0.334 },
    { name: 'Pickup 3 (未见)',    cls: 'Pickup', pre: false, sims:  3213, nodes: 2.692, chSim: 377,  chM: 1.211 },
    { name: 'SUV 3',             cls: 'SUV',    pre: true,  sims:  2780, nodes: 0.727, chSim:  86,  chM: 0.239 },
    { name: 'Large 1',           cls: 'Large',  pre: true,  sims:  2527, nodes: 2.265, chSim: 647,  chM: 1.635 },
    { name: 'Small 2 (未见)',     cls: 'Small',  pre: false, sims:  1709, nodes: 1.116, chSim: 272,  chM: 0.465 },
    { name: 'Large 2',           cls: 'Large',  pre: true,  sims:  1487, nodes: 0.924, chSim: 213,  chM: 0.317 },
    { name: 'Large 2 细网格(12M)', cls: 'Fine',   pre: false, sims:   303, nodes:11.558, chSim:7600,  chM: 2.303 }
  ];
  var cMode = 'cost';

  function drawCorpus() {
    var svg = document.getElementById('corpus-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('corpus-out');
    var tip = document.getElementById('corpus-tip');
    var wrap = svg.parentElement;

    var rows = CORPUS.slice().sort(function (a, b) {
      if (cMode === 'sims') return b.sims - a.sims;
      if (cMode === 'cost') return b.chM - a.chM;
      return b.nodes - a.nodes;
    });
    var W = 760, ml = 152, mr = 148, mt = 32, mb = 30, rh = 26;
    var H = mt + rows.length * rh + mb;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var pw = W - ml - mr;
    var maxV = cMode === 'sims' ? 12500 : (cMode === 'cost' ? 2.5 : 12.2);
    function sx(v) { return ml + (v / maxV) * pw; }

    var ticks = cMode === 'sims' ? [0, 3000, 6000, 9000, 12000] : (cMode === 'cost' ? [0, 0.5, 1.0, 1.5, 2.0, 2.5] : [0, 2, 4, 6, 8, 10, 12]);
    ticks.forEach(function (g) {
      var x = sx(g);
      el('line', { x1: x, y1: mt - 4, x2: x, y2: H - mb, class: 'viz-grid' }, svg);
      var lbl = cMode === 'sims' ? (g === 0 ? '0' : (g / 1000) + 'k') : (cMode === 'cost' ? fmt(g, 1) + 'M' : g + 'M');
      el('text', { x: x, y: H - mb + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, lbl);
    });

    // Legend
    el('rect', { x: ml, y: 8, width: 10, height: 10, rx: 1.5, fill: COL.blue }, svg);
    el('text', { x: ml + 14, y: 17, class: 'viz-tick' }, svg, '8 预训练车型（49,824 场）');
    el('rect', { x: ml + 196, y: 8, width: 10, height: 10, rx: 1.5, fill: COL.cr }, svg);
    el('text', { x: ml + 210, y: 17, class: 'viz-tick' }, svg, '3 留出微调（新车型 / 12M）');
    el('text', { x: W - mr + 8, y: 17, class: 'viz-tick' }, svg, cMode === 'sims' ? '场数（占比）' : (cMode === 'cost' ? '核时（单场核时）' : '节点数（单场核时）'));

    rows.forEach(function (d, i) {
      var y = mt + i * rh;
      var val = cMode === 'sims' ? d.sims : (cMode === 'cost' ? d.chM : d.nodes);
      var col = d.cls === 'Fine' ? COL.red : (d.pre ? COL.blue : COL.cr);
      var g = el('g', { style: 'cursor:pointer' }, svg);
      el('text', {
        x: ml - 10, y: y + 17, 'text-anchor': 'end',
        class: d.pre ? 'viz-tick' : 'viz-lab',
        style: 'font-size:11.5px;fill:' + (d.pre ? 'var(--fg)' : col)
      }, g, d.name);
      el('rect', { x: ml, y: y + 4, width: Math.max(2, sx(val) - ml), height: 17, rx: 2, fill: col, opacity: d.pre ? 0.85 : 0.95 }, g);
      var rTxt = cMode === 'sims'
        ? d.sims.toLocaleString() + ' (' + fmt(d.sims / 55049 * 100, 1) + '%)'
        : (cMode === 'cost'
            ? fmt(d.chM, 2) + 'M (' + d.chSim + ' h)'
            : fmt(d.nodes, 2) + 'M (' + d.chSim + ' h)');
      el('text', { x: W - mr + 8, y: y + 17, class: 'viz-tick', style: 'fill:var(--fg)' }, g, rTxt);
      g.addEventListener('mousemove', function (ev) {
        var r = wrap.getBoundingClientRect();
        tip.innerHTML =
          '<div class="tip-title"><i style="background:' + col + '"></i>' + d.name + '</div>' +
          '<div class="tip-val">' + d.sims.toLocaleString() + ' 场 · ' + fmt(d.nodes, 3) + 'M 节点 · <b>' + fmt(d.chM, 2) + 'M</b> CPU 核时</div>' +
          '<div class="tip-sub">单场均耗 ' + d.chSim + ' 核时 · 占总场数 ' + fmt(d.sims / 55049 * 100, 2) + '% / 总算力 ' + fmt(d.chM / 12.033 * 100, 1) + '%</div>';
        placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
      });
      g.addEventListener('mouseleave', function () { tip.hidden = true; });
    });

    if (out) {
      out.textContent = '表 3 逐行复算：11 组总计 55,049 场、1,203.3 万 CPU 核时（加权均值 218.6 ≈ 219 核时/场）。最极端的反差在 Large 2 细网格（11.56M 节点）：仅 303 场（占总场数 0.55%），单场高达 7,600 核时（粗网格 35.7×），一口吃掉 230 万核时（总算力 19.1%，全表第一）——这正是论文主张用粗网格大规模预训练、细网格小样本微调的经济学核心。';
    }
  }

  // ================= 2. #w-scaling 缩放定律、涌现反超与消融 =================
  var sMode = 'law';
  var scPasses = 12;

  function drawScaling() {
    var svg = document.getElementById('scaling-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('scaling-out');
    var tip = document.getElementById('scaling-tip');
    var wrap = svg.parentElement;
    var lawCtl = document.getElementById('scaling-law-ctl');
    if (lawCtl) lawCtl.hidden = sMode !== 'law';

    if (sMode === 'law') {
      // Left: Effective data multiplier D'/U vs Passes (1..32); Right: Relative reducible error (D'/U)^(-beta)
      var W = 760, H = 286;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var curves = [
        { name: 'von Mises 应力', Rstar: 15.2, beta: 0.57, alpha: 0.14, col: COL.blue },
        { name: '塑性应变',       Rstar: 11.3, beta: 0.59, alpha: 0.17, col: COL.teal },
        { name: '节点位移',       Rstar:  1.4, beta: 0.96, alpha: null, col: COL.cr }
      ];
      function effMult(Rstar, passes) {
        var R = Math.max(0, passes - 1);
        return 1 + Rstar * (1 - Math.exp(-R / Rstar));
      }

      // Legend
      var lx = 56;
      curves.forEach(function (c, i) {
        el('rect', { x: lx, y: 8, width: 12, height: 8, rx: 1.5, fill: c.col }, svg);
        el('text', { x: lx + 16, y: 16, class: 'viz-tick' }, svg, c.name + ' (R*=' + c.Rstar + ', β=' + c.beta + ')');
        lx += i === 0 ? 236 : 210;
      });

      // Left plot: D'/U (1..16) vs passes (1..32)
      var lx0 = 56, lw = 304, mt = 38, ph = 196;
      function sxL(p) { return lx0 + (p - 1) / 31 * lw; }
      function syL(m) { return mt + ph * (1 - m / 16); }
      el('text', { x: lx0, y: 31, class: 'viz-lab', style: 'font-size:11.5px' }, svg, '有效数据倍率 D′/U（式 6）');
      [0, 4, 8, 12, 16].forEach(function (g) {
        var y = syL(g);
        el('line', { x1: lx0, y1: y, x2: lx0 + lw, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: lx0 - 6, y: y + 4, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10px' }, svg, g + '×');
      });
      [1, 8, 16, 24, 32].forEach(function (p) {
        var x = sxL(p);
        el('line', { x1: x, y1: mt, x2: x, y2: mt + ph, class: 'viz-grid' }, svg);
        el('text', { x: x, y: mt + ph + 15, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px' }, svg, p);
      });
      el('text', { x: lx0 + lw / 2, y: mt + ph + 32, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10.5px' }, svg, '同一批模拟的重复遍数（1 + R）');

      // Right plot: Reducible data-term error remaining relative to 1 epoch = (D'/U)^(-beta)
      var rx0 = 430, rw = 304;
      function sxR(p) { return rx0 + (p - 1) / 31 * rw; }
      function syR(pct) { return mt + ph * (1 - pct / 100); }
      el('text', { x: rx0, y: 31, class: 'viz-lab', style: 'font-size:11.5px' }, svg, '可约数据误差剩余（相对 1 epoch = 100%）');
      [0, 25, 50, 75, 100].forEach(function (g) {
        var y = syR(g);
        el('line', { x1: rx0, y1: y, x2: rx0 + rw, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: rx0 - 6, y: y + 4, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10px' }, svg, g + '%');
      });
      [1, 8, 16, 24, 32].forEach(function (p) {
        var x = sxR(p);
        el('line', { x1: x, y1: mt, x2: x, y2: mt + ph, class: 'viz-grid' }, svg);
        el('text', { x: x, y: mt + ph + 15, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px' }, svg, p);
      });
      el('text', { x: rx0 + rw / 2, y: mt + ph + 32, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10.5px' }, svg, '重复遍数（滑块选定虚线位置）');

      // Marker vertical lines at scPasses
      el('line', { x1: sxL(scPasses), y1: mt, x2: sxL(scPasses), y2: mt + ph, stroke: 'var(--fg)', 'stroke-width': 1.2, 'stroke-dasharray': '4 3', opacity: 0.7 }, svg);
      el('line', { x1: sxR(scPasses), y1: mt, x2: sxR(scPasses), y2: mt + ph, stroke: 'var(--fg)', 'stroke-width': 1.2, 'stroke-dasharray': '4 3', opacity: 0.7 }, svg);

      var summaryParts = [];
      curves.forEach(function (c) {
        var ptsL = [], ptsR = [];
        for (var p = 1; p <= 32; p += 0.5) {
          var m = effMult(c.Rstar, p);
          var rem = Math.pow(m, -c.beta) * 100;
          ptsL.push(fmt(sxL(p), 1) + ',' + fmt(syL(m), 1));
          ptsR.push(fmt(sxR(p), 1) + ',' + fmt(syR(rem), 1));
        }
        el('polyline', { points: ptsL.join(' '), fill: 'none', stroke: c.col, 'stroke-width': 2.2 }, svg);
        el('polyline', { points: ptsR.join(' '), fill: 'none', stroke: c.col, 'stroke-width': 2.2 }, svg);
        var mNow = effMult(c.Rstar, scPasses);
        var remNow = Math.pow(mNow, -c.beta) * 100;
        el('circle', { cx: sxL(scPasses), cy: syL(mNow), r: 4, fill: c.col }, svg);
        el('circle', { cx: sxR(scPasses), cy: syR(remNow), r: 4, fill: c.col }, svg);
        summaryParts.push(c.name + ' D′/U=' + fmt(mNow, 2) + '×（余误差 ' + fmt(remNow, 1) + '%）');
      });

      if (out) {
        out.textContent = '在 ' + scPasses + ' 遍（epochs）处：' + summaryParts.join(' · ') + '。位移 R*=1.4 意味着最多仅相当于 2.4× 唯一样本，继续加 epoch 几乎无效且易过拟合（附录 F 43/109 位移点触及单调包络）；而应力/应变 R*=15.2 / 11.3，多轮重复与放大模型尺寸（α=0.14 / 0.17）均持续降错。';
      }
    } else if (sMode === 'emergent') {
      // Left: Fig 14(d-f) Generalist vs 8 Specialists at 12 epochs; Right: Fig 16(a) Elo vs Pretraining Geometries
      var W2 = 760, H2 = 290;
      svg.setAttribute('viewBox', '0 0 ' + W2 + ' ' + H2);

      // Left panel: S, M, L bars for Displacement, Strain, Stress
      el('text', { x: 46, y: 20, class: 'viz-lab', style: 'font-size:12px' }, svg, '图 14(d–f) · 通才相对 8 专才误差改进（12 epoch，%）');
      var lx0 = 46, lw = 382, mt = 40, ph = 196;
      function sy2(v) { return mt + ph * (1 - (v + 18) / 28); } // [-18, +10]
      [-15, -10, -5, 0, 5, 10].forEach(function (g) {
        var y = sy2(g);
        el('line', { x1: lx0, y1: y, x2: lx0 + lw, y2: y, class: 'viz-grid', style: g === 0 ? 'stroke:var(--fg);opacity:.5' : '' }, svg);
        el('text', { x: lx0 - 6, y: y + 4, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10px' }, svg, (g > 0 ? '+' : '') + g + '%');
      });
      var cats = [
        { name: '节点位移', vals: [-8.0, 0.3, 2.7] },
        { name: '塑性应变', vals: [-15.2, -3.4, 4.8] },
        { name: 'von Mises 应力', vals: [-11.0, -4.6, 0.5] }
      ];
      var sCols = [COL.crLight, COL.blue, COL.cr];
      var sNames = ['S (29M)', 'M (358M)', 'L (1.48B)'];
      // Legend left
      sNames.forEach(function (sn, si) {
        el('rect', { x: lx0 + si * 102, y: H2 - 18, width: 10, height: 10, rx: 1.5, fill: sCols[si] }, svg);
        el('text', { x: lx0 + si * 102 + 14, y: H2 - 9, class: 'viz-tick', style: 'font-size:10.5px' }, svg, sn);
      });
      var gw = lw / 3;
      cats.forEach(function (c, ci) {
        var gx = lx0 + ci * gw + 18;
        c.vals.forEach(function (v, vi) {
          var bx = gx + vi * 31;
          var y0 = sy2(0), yv = sy2(v);
          var top = Math.min(y0, yv), bh = Math.max(2, Math.abs(yv - y0));
          var r = el('rect', { x: bx, y: top, width: 24, height: bh, rx: 2, fill: sCols[vi], style: 'cursor:pointer' }, svg);
          el('text', {
            x: bx + 12, y: v >= 0 ? top - 4 : top + bh + 11,
            'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:9.5px;fill:var(--fg)'
          }, svg, (v > 0 ? '+' : '') + fmt(v, 1));
          r.addEventListener('mousemove', function (ev) {
            var b = wrap.getBoundingClientRect();
            tip.innerHTML =
              '<div class="tip-title"><i style="background:' + sCols[vi] + '"></i>' + c.name + ' · ' + sNames[vi] + '</div>' +
              '<div class="tip-val">通才相对 8 专才：<b>' + (v > 0 ? '+' : '') + fmt(v, 1) + '%</b>（正值表示通才更优）</div>';
            placeTip(tip, wrap, ev.clientX - b.left, ev.clientY - b.top);
          });
          r.addEventListener('mouseleave', function () { tip.hidden = true; });
        });
        el('text', { x: lx0 + (ci + 0.5) * gw, y: mt + ph + 16, 'text-anchor': 'middle', class: 'viz-lab', style: 'font-size:11.5px' }, svg, c.name);
      });

      // Right panel: Elo ranking (Fig 16a)
      el('text', { x: 462, y: 20, class: 'viz-lab', style: 'font-size:12px' }, svg, '图 16(a) · 迁移 Elo（100 场微调，269,179 局）');
      var elos = [
        { name: 'Crashtral (8 车)', v: 1504, ci: '1485–1523', win: '对从零胜率 95.1%', col: COL.cr },
        { name: 'Crashtral (3 车)', v: 1459, ci: '1447–1471', win: '高于全部单车专才', col: COL.crLight },
        { name: '单车专才均值 (8 选)', v: 1311, ci: '范围 1234–1357', win: '单车预训练迁移', col: COL.blue },
        { name: '从零训练 (基线)', v: 1000, ci: '锚定基准', win: '无预训练', col: COL.gray }
      ];
      var ex0 = 560, ew = 166;
      function sxE(v) { return ex0 + (v - 900) / 700 * ew; }
      [1000, 1200, 1400, 1600].forEach(function (g) {
        var x = sxE(g);
        el('line', { x1: x, y1: 42, x2: x, y2: 224, class: 'viz-grid' }, svg);
        el('text', { x: x, y: 240, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px' }, svg, g);
      });
      elos.forEach(function (d, i) {
        var y = 52 + i * 44;
        el('text', { x: ex0 - 8, y: y + 14, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10.5px;fill:var(--fg)' }, svg, d.name);
        el('text', { x: ex0 - 8, y: y + 26, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:9.5px' }, svg, d.ci);
        el('rect', { x: ex0, y: y + 4, width: Math.max(4, sxE(d.v) - ex0), height: 18, rx: 2, fill: d.col }, svg);
        el('text', { x: sxE(d.v) + 5, y: y + 17, class: 'viz-tick', style: 'fill:var(--fg);font-weight:700;font-size:10.5px' }, svg, d.v);
      });

      if (out) {
        out.textContent = '基础模型涌现行为：在等训练算力下，S(29M) 通才因容量受限在三项全线落后专才（−8.0% / −15.2% / −11.0%），M(358M) 位移率先追平（+0.3%），至 L(1.48B) 全面反超（位移 +2.7%、塑性应变 +4.8%、应力 +0.5%）。右图按 Bradley–Terry 模型联合拟合 269,179 局：预训练车型越多，未见车型微调迁移越强（1000 → 1311 → 1459 → 1504）。';
      }
    } else {
      // Appendix E Fig 24 ablations (6 components x 4 metrics)
      var W3 = 760, ml3 = 128, mr3 = 26, mt3 = 38, H3 = 304;
      svg.setAttribute('viewBox', '0 0 ' + W3 + ' ' + H3);
      var abls = [
        { name: '无刚体运动偏置', d: 0.7,  def: 49.5, ps:  2.8, vm:  0.5 },
        { name: '无边损失 L_edge', d: 0.9,  def: 33.6, ps:  2.6, vm:  0.2 },
        { name: '无单元应力/应变损失', d: 1.3, def: -2.2, ps: 75.9, vm: 76.4 },
        { name: '线性解码(去 LIIF)', d: 2.4, def: 17.3, ps: 19.0, vm:  8.2 },
        { name: 'Part Hilbert 切片', d: 4.8, def:  5.0, ps:  0.4, vm:  0.0 },
        { name: '换 AB-UPT 编解码', d: 5.0, def:  1.4, ps:-29.3, vm: -8.0 }
      ];
      var mList = [
        { k: 'd',   l: '位移 L2', col: COL.cr },
        { k: 'def', l: '局部变形', col: COL.blue },
        { k: 'ps',  l: '塑性应变', col: COL.teal },
        { k: 'vm',  l: 'von Mises', col: COL.purple }
      ];
      var lx3 = ml3;
      mList.forEach(function (m) {
        el('rect', { x: lx3, y: 10, width: 10, height: 10, rx: 1.5, fill: m.col }, svg);
        el('text', { x: lx3 + 14, y: 19, class: 'viz-tick' }, svg, m.l);
        lx3 += 118;
      });
      var pw3 = W3 - ml3 - mr3;
      function sx3(v) { return ml3 + (v + 35) / 120 * pw3; } // [-35, +85]
      [-30, 0, 20, 40, 60, 80].forEach(function (g) {
        var x = sx3(g);
        el('line', { x1: x, y1: mt3 - 4, x2: x, y2: H3 - 26, class: 'viz-grid', style: g === 0 ? 'stroke:var(--fg);opacity:.6' : '' }, svg);
        el('text', { x: x, y: H3 - 10, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px' }, svg, (g > 0 ? '+' : '') + g + '%');
      });
      var rh3 = 40;
      abls.forEach(function (a, ai) {
        var y = mt3 + ai * rh3;
        el('text', { x: ml3 - 8, y: y + 22, 'text-anchor': 'end', class: 'viz-lab', style: 'font-size:11px' }, svg, a.name);
        mList.forEach(function (m, mi) {
          var v = a[m.k];
          var x0 = sx3(0), xv = sx3(v);
          var left = Math.min(x0, xv), bw = Math.max(1.5, Math.abs(xv - x0));
          var r = el('rect', { x: left, y: y + 3 + mi * 8.5, width: bw, height: 7, rx: 1, fill: m.col, style: 'cursor:pointer' }, svg);
          r.addEventListener('mousemove', function (ev) {
            var b = wrap.getBoundingClientRect();
            tip.innerHTML =
              '<div class="tip-title"><i style="background:' + m.col + '"></i>' + a.name + ' · ' + m.l + '</div>' +
              '<div class="tip-val">完整模型相对消融改变量：<b>' + (v > 0 ? '+' : '') + fmt(v, 1) + '%</b></div>' +
              '<div class="tip-sub">正值表示完整 Armadillo 误差更低；Pickup 1 M 模型 4 epoch 单子</div>';
            placeTip(tip, wrap, ev.clientX - b.left, ev.clientY - b.top);
          });
          r.addEventListener('mouseleave', function () { tip.hidden = true; });
        });
      });

      if (out) {
        out.textContent = '附录 E（图 24，Pickup 1 M 模型 4 epoch）精准解耦了各模块作用：多尺度刚体偏置（+49.5%）与边损失（+33.6%）主控局部褶皱变形；LIIF 跨块解码全指标受益（应变 +19%、变形 +17.3%）；替换成逐单元 AB-UPT 虽可把应变再压低 29.3%，但单帧推理 FLOPs 暴涨 56×、H200 耗时增 6.7× 且位移反差 5%。';
      }
    }
  }

  // ================= 3. #w-ft 微调迁移、遗忘回放与策略消融 =================
  var fMode = 'transfer';
  function drawFt() {
    var svg = document.getElementById('ft-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('ft-out');
    var tip = document.getElementById('ft-tip');
    var wrap = svg.parentElement;

    if (fMode === 'transfer') {
      var targets = [
        { name: 'Pickup 3 (新车型)', zs: 106.2, scratch: 45.1, s: 17.40, m: 16.93, l: 16.82, mult: '≈27× 省仿真' },
        { name: 'Small 2 (新车型)',  zs:  70.2, scratch: 22.7, s: 10.53, m: 10.45, l: 10.37, mult: '6.8× 省仿真' },
        { name: 'Large 2 (12M 细网)',zs:  67.5, scratch: 29.1, s: 11.73, m: 10.74, l: 11.09, mult: '≥18× 省仿真' }
      ];
      var W = 760, ml = 54, mr = 24, mt = 40, mb = 50, H = 294;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var pw = W - ml - mr, ph = H - mt - mb;
      function sy(v) { return mt + ph * (1 - v / 115); }
      [0, 25, 50, 75, 100].forEach(function (g) {
        var y = sy(g);
        el('line', { x1: ml, y1: y, x2: W - mr, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: ml - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, g + ' mm');
      });
      var series = [
        { k: 'zs',      l: 'Zero-shot（零样本）', col: COL.red },
        { k: 'scratch', l: '从零训练（100 场）',  col: COL.gray },
        { k: 's',       l: '微调 S (29M)',        col: COL.teal },
        { k: 'm',       l: '微调 M (358M)',       col: COL.blue },
        { k: 'l',       l: '微调 L (1.5B)',       col: COL.cr }
      ];
      var lx = ml;
      series.forEach(function (s, i) {
        el('rect', { x: lx, y: 10, width: 10, height: 10, rx: 1.5, fill: s.col }, svg);
        el('text', { x: lx + 14, y: 19, class: 'viz-tick', style: 'font-size:10.5px' }, svg, s.l);
        lx += i < 2 ? 156 : 114;
      });
      var gw = pw / targets.length, bw = 26, gap = 6;
      targets.forEach(function (t, ti) {
        var gx = ml + ti * gw + (gw - (5 * bw + 4 * gap)) / 2;
        series.forEach(function (s, si) {
          var v = t[s.k], bx = gx + si * (bw + gap), by = sy(v);
          var r = el('rect', { x: bx, y: by, width: bw, height: Math.max(2, mt + ph - by), rx: 2, fill: s.col, style: 'cursor:pointer' }, svg);
          el('text', { x: bx + bw / 2, y: by - 4, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:9.5px;fill:var(--fg)' }, svg, fmt(v, 1));
          r.addEventListener('mousemove', function (ev) {
            var b = wrap.getBoundingClientRect();
            tip.innerHTML =
              '<div class="tip-title"><i style="background:' + s.col + '"></i>' + t.name + ' · ' + s.l + '</div>' +
              '<div class="tip-val">全测试集轨迹 L2 误差：<b>' + fmt(v, 2) + ' mm</b></div>' +
              '<div class="tip-sub">' + t.mult + '（表 17 &amp; 表 19，100 场训练）</div>';
            placeTip(tip, wrap, ev.clientX - b.left, ev.clientY - b.top);
          });
          r.addEventListener('mouseleave', function () { tip.hidden = true; });
        });
        el('text', { x: ml + (ti + 0.5) * gw, y: H - mb + 18, 'text-anchor': 'middle', class: 'viz-lab', style: 'font-size:11.5px' }, svg, t.name);
        el('text', { x: ml + (ti + 0.5) * gw, y: H - mb + 33, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px' }, svg, t.mult);
      });
      if (out) {
        out.textContent = '表 17 & 19 清楚界定了 Crashtral 的适用边界：对未见车型与 12M 细网格，零样本预测误差高达 67.5–106.2 mm 尚不可直接商用；但仅需 100 场微调即可骤降至 10.4–16.9 mm（远低于同数据从零训练的 22.7–45.1 mm）。同时 S / M / L 三种尺寸微调后差异仅 1.5%–6%。';
      }
    } else if (fMode === 'retention') {
      var rows = [
        { name: '预训练基线（微调前）',        v:  8.51, note: '8 预训练均分', col: COL.green },
        { name: '微调 Large 2 细网 (50% 回放)', v:  8.58, note: '+0.8%（几乎无遗忘）', col: COL.blue },
        { name: '微调 Pickup 3 (50% 回放)',    v:  8.60, note: '+1.1%（LoRA r=64）', col: COL.blue },
        { name: '微调 Small 2 (50% 回放)',     v:  8.62, note: '+1.3%（单车≤+0.2）', col: COL.blue },
        { name: 'Pickup 3 (25% 回放)',         v:  8.77, note: '+3.1%', col: COL.teal },
        { name: 'Pickup 3 全参微调 (50% 回放)', v: 11.12, note: '+30.7%（全参忘旧）', col: COL.crLight },
        { name: 'Pickup 3 无回放 (0% 回放)',    v: 41.24, note: '4.85× 灾难性遗忘', col: COL.red }
      ];
      var W2 = 760, ml2 = 196, mr2 = 216, mt2 = 26, mb2 = 30, rh2 = 30;
      var H2 = mt2 + rows.length * rh2 + mb2;
      svg.setAttribute('viewBox', '0 0 ' + W2 + ' ' + H2);
      var pw2 = W2 - ml2 - mr2;
      function sx2(v) { return ml2 + (v / 45) * pw2; }
      [0, 10, 20, 30, 40].forEach(function (g) {
        var x = sx2(g);
        el('line', { x1: x, y1: mt2 - 4, x2: x, y2: H2 - mb2, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H2 - mb2 + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, g + ' mm');
      });
      rows.forEach(function (d, i) {
        var y = mt2 + i * rh2;
        el('text', { x: ml2 - 10, y: y + 19, 'text-anchor': 'end', class: 'viz-tick', style: 'fill:var(--fg);font-size:11px' }, svg, d.name);
        el('rect', { x: ml2, y: y + 5, width: Math.max(2, sx2(d.v) - ml2), height: 18, rx: 2, fill: d.col }, svg);
        el('text', { x: W2 - mr2 + 8, y: y + 19, class: 'viz-tick', style: 'fill:var(--fg)' }, svg, fmt(d.v, 2) + ' mm · ' + d.note);
      });
      if (out) {
        out.textContent = '表 18（8 个预训练车型各 32 场留出测试的均值）：LoRA (r=64) + 50% 批内回放几乎零遗忘（8.51 → 8.58–8.62 mm）；去掉回放立刻暴涨至 41.24 mm（4.85× 灾难性遗忘）；即使保留 50% 回放，全参数微调也会让旧车型误差恶化 30.7%（11.12 mm）。';
      }
    } else {
      var st = [
        { name: '本文 LoRA r=64 (50%回放)', traj: 16.95, crush: 5.47, col: COL.blue },
        { name: '改用目标自身归一化',       traj: 16.73, crush: 5.35, col: COL.teal },
        { name: 'LoRA r=16',                traj: 16.96, crush: 5.68, col: COL.blue },
        { name: 'LoRA r=8',                 traj: 16.98, crush: 5.79, col: COL.blue },
        { name: '仅注意力层 LoRA',          traj: 17.02, crush: 5.68, col: COL.blue },
        { name: '全参数微调 (Full FT)',     traj: 20.91, crush: 6.52, col: COL.cr },
        { name: '从零训练 (2,500 步)',      traj: 45.09, crush:15.54, col: COL.gray },
        { name: '从零训练 (5,000 步 过拟合)',traj: 47.94, crush:16.42, col: COL.red }
      ];
      var W3 = 760, ml3 = 188, mr3 = 136, mt3 = 30, mb3 = 30, rh3 = 29;
      var H3 = mt3 + st.length * rh3 + mb3;
      svg.setAttribute('viewBox', '0 0 ' + W3 + ' ' + H3);
      var pw3 = W3 - ml3 - mr3;
      function sx3(v) { return ml3 + (v / 52) * pw3; }
      [0, 10, 20, 30, 40, 50].forEach(function (g) {
        var x = sx3(g);
        el('line', { x1: x, y1: mt3 - 4, x2: x, y2: H3 - mb3, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H3 - mb3 + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, g + ' mm');
      });
      el('text', { x: ml3, y: 16, class: 'viz-tick' }, svg, '长条 = 全轨迹 L2（mm） · 深色内条 = 压溃段 Crush L2（mm）');
      st.forEach(function (d, i) {
        var y = mt3 + i * rh3;
        el('text', { x: ml3 - 8, y: y + 18, 'text-anchor': 'end', class: 'viz-tick', style: 'fill:var(--fg);font-size:11px' }, svg, d.name);
        el('rect', { x: ml3, y: y + 4, width: sx3(d.traj) - ml3, height: 18, rx: 2, fill: d.col, opacity: 0.45 }, svg);
        el('rect', { x: ml3, y: y + 8, width: sx3(d.crush) - ml3, height: 10, rx: 1.5, fill: d.col, opacity: 0.96 }, svg);
        el('text', { x: W3 - mr3 + 8, y: y + 18, class: 'viz-tick', style: 'fill:var(--fg)' }, svg, fmt(d.traj, 2) + ' / ' + fmt(d.crush, 2) + ' mm');
      });
      if (out) {
        out.textContent = '表 20（Pickup 3，100 场微调）：低秩适配器 LoRA 在 100 场小样本上充当强正则器，全参数微调反而让全轨迹误差恶化 +23.4%（16.95 → 20.91 mm）、压溃段恶化 +19.2%；从零训练加倍步数（5,000 步）也因过拟合从 45.09 恶化至 47.94 mm。';
      }
    }
  }

  // ================= 0. #w-arch Armadillo 端到端架构与张量流交互图 =================
  var ARCH_SIZES = {
    S: {
      label: 'S (29M)', total: '29M', trunk: '10.9M', nonTrunkPct: '62.4%',
      D: 256, blocks: 12, heads: 4, headDim: 64, conn2: 6, ckpt: '关',
      partBlocks: 5, de: 128, sepEmbed: '否（壳/体共用）', K: 128
    },
    M: {
      label: 'M (358M)', total: '358M', trunk: '143M', nonTrunkPct: '60.1%',
      D: 1024, blocks: 11, heads: 16, headDim: 64, conn2: 6, ckpt: '关',
      partBlocks: 5, de: 256, sepEmbed: '是（壳/体分嵌）', K: 128
    },
    L: {
      label: 'L (1.48B)', total: '1.48B', trunk: '921M', nonTrunkPct: '37.8%',
      D: 2048, blocks: 18, heads: 32, headDim: 64, conn2: 10, ckpt: '开',
      partBlocks: 5, de: 256, sepEmbed: '是（壳/体分嵌）', K: 128
    }
  };
  var ARCH_MESH = {
    '1M':  { label: '常规车 (~1M 节点)', nodes: '1.0M', elems: '~1.0M', patches: '~8k',  parts: '~500–900', conns: '6k–15k', hw: '单卡 H200 毫秒–秒级单帧' },
    '12M': { label: 'Large 2 细网 (11.6M)', nodes: '11.6M', elems: '~11.5M', patches: '~90k', parts: '~700', conns: '~10k', hw: '单卡 H200 可训；10 场微调即达 3% 误差' },
    '40M': { label: '工业整车 (40M 节点)', nodes: '40.0M', elems: '~40M', patches: '~310k', parts: '~1k+', conns: '~15k+', hw: '4×H200 上下文并行：单帧 8 s，40 帧 ~5 min' }
  };

  var archSize = 'L';
  var archMesh = '1M';
  var archSel = 'trunk';

  function getArchDetails(sz, ms) {
    return {
      cond: {
        title: '0. 全局条件嵌入与 3D RoPE 位置编码',
        io: '输入：查询时刻 τ (Fourier 特征) + 冲击初速 v₀ + 初始壁距 → 条件向量；静止 Patch/Part/Connector 中心坐标 → 3D RoPE',
        ops: '采用 DiT 风格 AdaLN（Adaptive Layer Normalization）将条件向量注入主干与解码的每一个块；所有空间注意力均通过相对 3D 旋转位置编码（RoPE）感知几何，不注入绝对坐标以保证刚体平移不变性。单次前向直出任意 τ，完全非自回归。',
        why: '避免自回归滚推的误差累积，允许 40 帧碰撞动画完全并行预测；微调时条件嵌入层解冻全训（表 16/20）。',
        gap: '论文未披露 Fourier 频率带数与条件 MLP 具体隐藏层宽。'
      },
      patch: {
        title: '1. 单元嵌入与零件内测地线分块（Algorithm 1）',
        io: '输入：' + ms.elems + ' 个有限元单元（每单元角点补零至 8 节点）→ 每单元嵌入 d_e=' + sz.de + '（' + sz.sepEmbed + '）→ 拼块线性投影为 ' + ms.patches + ' × ' + sz.D + ' Patch token',
        ops: '每个单元由节点相对质心坐标、距刚性壁距离、板厚与材料属性嵌入。随后在每个零件的单元邻接图上近似表面测地距离，递归在最远极点对之间二分（每次试 m=3 对极点）直至每块 ≤ ' + sz.K + ' 单元，再按最长共享边合并小块；块内以 Hilbert 首单元为起点做最近邻游走排序，将 K 单元嵌入拼接并线性投影为 1 个 D=' + sz.D + ' 维 Patch token。',
        why: '将百万级单元压缩约 128× 至万级 token；且按构造 100% 零件内表面连通（Part Hilbert 曲线仅 46% 连通），图 24 消融证实在同算力下位移/变形误差直降 4.8% / 5.0%。',
        gap: '非主干编解码器（含 K×d_e → D 线性投影）在 S/M 规模下占总参数的 ' + sz.nonTrunkPct + '；论文未公开单元原始输入特征的逐维编码表。'
      },
      conn: {
        title: '连接件流与双阶段交叉注意力（附录 B · 图 19–20）',
        io: '输入：' + ms.conns + ' 个连接件（6 类：刚体连接、约束焊点、梁/体焊点与螺栓、≤100 mm 分段结构胶、4 类铰链、弹簧/阻尼）→ 256-d 连接件 token（4 注意力头）',
        ops: '从网格中移除连接件微单元，每个附着点（20 维表 2 特征）经 MLP→64-d 加角色嵌入做 mean+max 池化，拼 22 维物理属性（表 1）映射成 256-d token。它们不进入主干自注意力序列，而在【块 0 前】与【第 ' + sz.conn2 + ' 块后】执行两次双阶段交叉注意力：(1) 局域阶段（连接件 ↔ 所连 Patch 双向交互）；(2) 整车全局阶段（连接件看全车 Patch+连接件，带 25 mm–10 m RoPE，再更新全部 Patch）。Patch 更新带初值 0.1 的可学标量门控，全局输出层零初始化。',
        why: '不拉长主干序列即可精确传递焊点/胶粘/铰链的跨件传力路径；且解码期每个单元还能直接跨注意力读取 30 mm 内至多 2 个最近连接件，解析焊点周边应力集中。',
        gap: '论文未提供“去掉连接件流”的独立消融分数（仅在基线对比中注明其余基线无静态连接件输入）。'
      },
      trunk: {
        title: '2. 全局 Patch Transformer 主干（Trunk）',
        io: '输入：' + ms.patches + ' × ' + sz.D + ' Patch token → 经 ' + sz.blocks + ' 层全自注意力块（' + sz.heads + ' 头 × 每头 ' + sz.headDim + ' 维，主干参数 ' + sz.trunk + ' / 总 ' + sz.total + '）→ 上下文混合 Patch 表示',
        ops: '标准全自注意力 Transformer 栈（' + sz.label + '：宽 ' + sz.D + '、' + sz.blocks + ' 块、激活重算 ' + sz.ckpt + '），配合静止质心 3D RoPE 与 AdaLN 条件调制。大网格（12M–40M 节点）训练与推理时启用上下文并行（Context Parallelism）沿 Patch 序列维切分至多卡，单卡 H200 即可训 30M 节点。',
        why: '全局自注意力直接捕捉整车前纵梁压溃 → 乘员舱减速度 → 突发接触的长程力学耦合，同时受益于标准 Transformer 缩放定律（1.48B 通才全面反超 8 个单车专才）。',
        gap: '论文未明确写明 FFN 扩张倍率（如 4× 或 SwiGLU）、是否使用 QK-Norm 或 RMSNorm。'
      },
      part: {
        title: '3. Part 零件流（' + sz.partBlocks + ' 层零件级自注意力）',
        io: '输入：同零件内 Patch 平均池化 → ' + ms.parts + ' × ' + sz.D + ' Part token → ' + sz.partBlocks + ' 层 Part 自注意力（零件质心 3D RoPE）→ 融回所属 Patch 并送入零件刚体头',
        ops: '将同一零件（共享材料与板厚）的所有 Patch token 做平均池化得到 1 个 Part token，经过 ' + sz.partBlocks + ' 层与主干同宽（D=' + sz.D + '）的自注意力块建模整车零件间的宏观碰撞传力与整体移动，再广播加回对应 Patch token。',
        why: '汽车远离压溃区的大量零件（车顶、后桥、后备箱）近似整体刚体运动，显式设零件流把“米级整车平动/转动”与“毫米级局部压溃”解耦。',
        gap: '论文未披露 Part 流融回 Patch 的具体插槽位置（是否仅在主干末层还是逐块并行融合）。'
      },
      motion: {
        title: '4. 多尺度运动解码器（式 3 · 图 4）',
        io: '输入：Part token + Patch token → 输出刚体位移 u_rigid 与块内二次弯曲位移 u_quad（每 Patch 30 系数）',
        ops: '严格按 FE 物理层级由粗到细解码：(1) 每个 Part token 预测整件刚体旋转与平移；(2) 每个 Patch token 在所属零件运动之上叠加局部刚体旋转/平移微调，并在同零件相邻 Patch 间施加平滑核滤波消去块边界折角，合成 u_rigid；(3) 每个 Patch 在局部坐标下预测二次多项式位移场（每轴 1 平移 + 3 线性 + 6 二次 = 30 个系数）得到 u_quad。',
        why: '由结构化刚体/二次场承担大尺度运动，配合残差解耦损失 L_res（基于逐块 Kabsch 刚体拟合）与 30× 边损失 L_edge，图 24 消融证实去掉刚体偏置会让局部变形误差暴涨 +49.5%！',
        gap: '论文未明示旋转参数化形式（如 6D 连续表示 / 四元数 / 轴角）以及相邻 Patch 平滑核的精确带宽公式。'
      },
      elem: {
        title: '5. LIIF 跨块单元解码器（应力与塑性应变）',
        io: '输入：Patch token + 3 邻块 Patch token + 30 mm 内 ≤2 连接件 token → 解码 ' + ms.elems + ' 单元特征 → 输出壳单元 S(τ) ∈ R^(E_s × 2)',
        ops: '先把 Patch 投影到其 K 单元，再通过 LIIF 风格局部小网络让每个单元同时读取“所属块 + 同零件最近 3 个邻块”（输入 Patch token 与单元相对块心坐标），按距块心距离衰减加权平均 4 路结果消除块缝；再经交叉注意力读入 30 mm 内至多 2 个最近连接件（来自第 2 次交换后的状态）；最终单元头输出标准化 von Mises 应力与 asinh(ε_p/10⁻³) 压缩后的最大等效塑性应变。',
        why: '图 24 消融显示，相比纯线性解码，LIIF 仅增 33% 训练步耗时就让塑性应变降 19%、局部变形降 17.3%；追回与 56× FLOPs / 6.7× 耗时的 AB-UPT 逐单元解码之间约一半的应力应变差距。',
        gap: '论文未披露 LIIF 局部小网络的层数、宽度与距离衰减权重函数具体表达式。'
      },
      node: {
        title: '6. 节点残差解码器与最终合成（式 3）',
        io: '输入：节点邻接单元解码特征均值 + 节点自身输入特征 → 节点头 h → 最终位移 û = u_rigid + u_quad + 0.1·h ∈ R^(' + ms.nodes + ' × 3)',
        ops: '每个网格节点对其所有关联单元的解码后特征（已含 LIIF 跨块与 30 mm 连接件信息）取均值，拼接节点自身输入特征后送入节点头 h，乘以小权重 0.1 叠加到 u_rigid + u_quad 上，产出归一化坐标系下的最终节点位移 U(τ)。',
        why: '0.1 缩放因子强迫大尺度刚体与光滑弯曲由前两级结构化头承担，节点头只专注毫米级局部褶皱与接触残差；并在最终节点位移上叠加 30× 权重的单元边/对角线相对位移损失 L_edge（横跨块缝）。',
        gap: '未公开节点头 MLP 层宽及节点自身特征维数。'
      }
    };
  }

  function drawArch() {
    var svg = document.getElementById('arch-svg');
    if (!svg) return;
    clear(svg);
    var detail = document.getElementById('arch-detail');
    var sz = ARCH_SIZES[archSize];
    var ms = ARCH_MESH[archMesh];
    var DETAILS = getArchDetails(sz, ms);

    var W = 760, H = 360;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    // Arrowhead markers
    var defs = el('defs', {}, svg);
    function mkArrow(id, col) {
      var m = el('marker', { id: id, viewBox: '0 0 10 10', refX: '8.5', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M 0 1.2 L 9 5 L 0 8.8 z', fill: col }, m);
    }
    mkArrow('arr-main', 'var(--fg)');
    mkArrow('arr-cr', COL.cr);
    mkArrow('arr-blue', COL.blue);
    mkArrow('arr-teal', COL.teal);
    mkArrow('arr-purple', COL.purple);
    mkArrow('arr-muted', 'var(--muted)');

    // Connectors / Arrows (draw behind boxes)
    function path(d, col, marker, dash, sw) {
      var attrs = { d: d, fill: 'none', stroke: col, 'stroke-width': sw || 1.6 };
      if (marker) attrs['marker-end'] = 'url(#' + marker + ')';
      if (dash) attrs['stroke-dasharray'] = dash;
      return el('path', attrs, svg);
    }

    // 1. cond (12..182, 18..86) -> trunk (dashed AdaLN conditioning)
    path('M 97 86 L 97 108 L 228 108 L 228 140', 'var(--muted)', 'arr-muted', '4,3', 1.3);
    // 2. conn (206..446, 18..86) <-> trunk (206..384, 140..230)
    path('M 272 86 L 272 140', COL.cr, 'arr-cr', null, 1.7);
    path('M 316 140 L 316 86', COL.cr, 'arr-cr', null, 1.7);
    el('text', { x: 324, y: 112, class: 'viz-tick', style: 'font-size:10px;fill:' + COL.cr }, svg, '双向交叉注意力×2');
    // 3. conn -> elem (30 mm readout)
    path('M 446 52 L 688 52 L 688 140', COL.cr, 'arr-cr', null, 1.6);
    el('text', { x: 568, y: 44, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10.5px;fill:' + COL.cr }, svg, '≤2 最近连接件 (≤30 mm)');
    // 4. patch -> trunk
    path('M 182 185 L 206 185', 'var(--fg)', 'arr-main', null, 1.8);
    // 5. trunk <-> part (206..384, 272..346)
    path('M 264 230 L 264 272', COL.purple, 'arr-purple', null, 1.6);
    path('M 324 272 L 324 230', COL.purple, 'arr-purple', null, 1.6);
    el('text', { x: 256, y: 255, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10px;fill:' + COL.purple }, svg, '均值池化');
    el('text', { x: 332, y: 255, 'text-anchor': 'start', class: 'viz-tick', style: 'font-size:10px;fill:' + COL.purple }, svg, '融回 Patch');
    // 6. trunk -> motion
    path('M 384 185 L 412 185', 'var(--fg)', 'arr-main', null, 1.8);
    // 7. trunk -> elem (upper bypass)
    path('M 384 162 L 398 162 L 398 118 L 636 118 L 636 140', COL.blue, 'arr-blue', null, 1.5);
    el('text', { x: 518, y: 112, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px;fill:' + COL.blue }, svg, '解码 Patch 特征 → LIIF 4 邻块');
    // 8. motion -> node (488..748, 272..346)
    path('M 490 230 L 490 256 L 544 256 L 544 272', COL.cr, 'arr-cr', null, 1.6);
    el('text', { x: 498, y: 249, 'text-anchor': 'start', class: 'viz-tick', style: 'font-size:10px;fill:' + COL.cr }, svg, 'u_rigid + u_quad');
    // 9. elem -> node (incident element mean features)
    path('M 672 230 L 672 272', COL.teal, 'arr-teal', null, 1.6);
    el('text', { x: 664, y: 255, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10px;fill:' + COL.teal }, svg, '邻接单元均值');

    // Modules
    var nodes = [
      {
        id: 'cond', x: 12, y: 18, w: 170, h: 68, col: COL.gray,
        t: '0. 条件 · AdaLN + RoPE',
        l1: 'Fourier(τ) + v₀ + 壁距',
        l2: '静止质心 3D RoPE · 非自回归'
      },
      {
        id: 'conn', x: 206, y: 18, w: 240, h: 68, col: COL.cr,
        t: '连接件流 · ' + ms.conns + ' 连接件',
        l1: '20 附着点 + 22 属性 → 256-d (4 头)',
        l2: '块 0 前 & 第 ' + sz.conn2 + ' 块后：局域 → 整车全局'
      },
      {
        id: 'patch', x: 12, y: 140, w: 170, h: 90, col: COL.blue,
        t: '1. 单元嵌入 + 测地分块',
        l1: ms.elems + ' 单元 (d_e=' + sz.de + ')',
        l2: 'K≤128 二分 → ' + ms.patches + ' × ' + sz.D,
        l3: '100% 零件内表面连通'
      },
      {
        id: 'trunk', x: 206, y: 140, w: 178, h: 90, col: COL.blue,
        t: '2. 全局 Patch 主干',
        l1: sz.blocks + ' 块 × D=' + sz.D + ' (' + sz.heads + ' 头×64)',
        l2: '主干 ' + sz.trunk + ' / 总 ' + sz.total,
        l3: '全自注意力 · 支持 CP 切分'
      },
      {
        id: 'part', x: 206, y: 272, w: 178, h: 74, col: COL.purple,
        t: '3. Part 零件流（' + sz.partBlocks + ' 块）',
        l1: ms.parts + ' 零件 × D=' + sz.D,
        l2: '零件质心 RoPE · 解耦刚体运动'
      },
      {
        id: 'motion', x: 412, y: 140, w: 156, h: 90, col: COL.cr,
        t: '4. 多尺度运动解码',
        l1: 'Part SE(3) 整件刚体',
        l2: '+ Patch 平滑刚体微调',
        l3: '+ 30 系数二次弯曲 u_quad'
      },
      {
        id: 'elem', x: 596, y: 140, w: 152, h: 90, col: COL.teal,
        t: '5. LIIF 单元解码',
        l1: '本块 + 3 邻块距离加权',
        l2: '+ 30mm 连接件读出',
        l3: '→ 应力 / 塑性应变 S(τ)'
      },
      {
        id: 'node', x: 488, y: 272, w: 260, h: 74, col: COL.green,
        t: '6. 节点残差头 h → 位移 U(τ)',
        l1: 'û = u_rigid + u_quad + 0.1·h ∈ R^(' + ms.nodes + '×3)',
        l2: '监督：L_disp + L_res + 30·L_edge'
      }
    ];

    // Summary badge bottom-left
    el('rect', { x: 12, y: 272, width: 170, height: 74, rx: 4, fill: 'var(--bg2)', stroke: 'var(--line)', 'stroke-dasharray': '3,3' }, svg);
    el('text', { x: 22, y: 292, class: 'viz-lab', style: 'font-size:11px' }, svg, '当前配置 · ' + sz.label);
    el('text', { x: 22, y: 310, class: 'viz-tick', style: 'font-size:10.5px' }, svg, '非主干占参：' + sz.nonTrunkPct);
    el('text', { x: 22, y: 326, class: 'viz-tick', style: 'font-size:10.5px' }, svg, '输入：' + ms.nodes + ' 节点');
    el('text', { x: 22, y: 340, class: 'viz-tick', style: 'font-size:10px;fill:' + COL.cr }, svg, '点击任一模块查看详解 →');

    nodes.forEach(function (n) {
      var active = (n.id === archSel);
      var g = el('g', { style: 'cursor:pointer' }, svg);
      el('rect', {
        x: n.x, y: n.y, width: n.w, height: n.h, rx: 4,
        fill: active ? 'var(--bg2)' : 'var(--surface)',
        stroke: active ? n.col : 'var(--line-strong)',
        'stroke-width': active ? 2.4 : 1.2
      }, g);
      // Top accent strip
      el('rect', { x: n.x, y: n.y, width: n.w, height: 4, rx: 2, fill: n.col, opacity: active ? 1 : 0.75 }, g);
      el('text', {
        x: n.x + n.w / 2, y: n.y + 22, 'text-anchor': 'middle',
        class: 'viz-lab', style: 'font-size:11.5px;fill:' + (active ? n.col : 'var(--fg)')
      }, g, n.t);
      if (n.l1) el('text', { x: n.x + n.w / 2, y: n.y + 40, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px;fill:var(--fg)' }, g, n.l1);
      if (n.l2) el('text', { x: n.x + n.w / 2, y: n.y + 57, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px' }, g, n.l2);
      if (n.l3) el('text', { x: n.x + n.w / 2, y: n.y + 74, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px;fill:' + n.col }, g, n.l3);

      g.addEventListener('click', function () {
        archSel = n.id;
        drawArch();
      });
    });

    if (detail && DETAILS[archSel]) {
      var d = DETAILS[archSel];
      detail.innerHTML =
        '<div style="font-weight:700;color:var(--fg);margin-bottom:4px">' + d.title + '（' + sz.label + ' · ' + ms.label + '）</div>' +
        '<div><b>张量流：</b>' + d.io + '</div>' +
        '<div><b>内部机制：</b>' + d.ops + '</div>' +
        '<div><b>物理动机：</b>' + d.why + '</div>' +
        '<div style="color:var(--muted);margin-top:3px"><b>硬件/开源边界：</b>' + ms.hw + ' · ' + d.gap + '</div>';
    }
  }

  segInit('arch-size', function (v) { archSize = v; drawArch(); });
  segInit('arch-mesh', function (v) { archMesh = v; drawArch(); });
  segInit('corpus-mode', function (v) { cMode = v; drawCorpus(); });
  segInit('scaling-mode', function (v) { sMode = v; drawScaling(); });
  segInit('ft-mode', function (v) { fMode = v; drawFt(); });

  var sl = document.getElementById('scaling-passes');
  var slV = document.getElementById('scaling-passes-v');
  if (sl) {
    sl.addEventListener('input', function () {
      scPasses = parseInt(sl.value, 10) || 12;
      if (slV) slV.textContent = scPasses + ' 遍';
      drawScaling();
    });
  }

  drawArch();
  drawCorpus();
  drawScaling();
  drawFt();
})();
