// Crashtral 精读页交互图：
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

  drawCorpus();
  drawScaling();
  drawFt();
})();
