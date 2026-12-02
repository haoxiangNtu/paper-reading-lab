// RoboUniverse-10K 精读页交互图：
// 1. RoboUniverse-Verified 13 模型 × 8 任务族评测剖析（总分+Wilson 95% CI / 单双臂剪刀差 / 8 族热力矩阵）
// 2. 数据来源集中度与全量 10,807 vs Verified 500 分层抽样占比对照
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
      seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      cb(b.getAttribute('data-v'));
    });
  }
  function wilson(k, n) {
    var z = 1.95996, p = k / n, den = 1 + z * z / n;
    var ctr = (p + z * z / (2 * n)) / den;
    var rad = z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n) / den;
    return [Math.max(0, (ctr - rad) * 100), Math.min(100, (ctr + rad) * 100)];
  }
  function placeTip(tip, wrap, px, py) {
    if (!tip || !wrap) return;
    tip.hidden = false;
    var w = wrap.clientWidth, tw = tip.offsetWidth || 190, th = tip.offsetHeight || 56;
    var left = px + 14;
    if (left + tw > w - 8) left = px - tw - 14;
    if (left < 8) left = 8;
    var top = py - th - 10;
    if (top < 6) top = py + 14;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  // ---------------- 图表 1：RoboUniverse-Verified 评测剖析 ----------------
  var FAM_N = [45, 68, 68, 19, 93, 99, 78, 30];
  var FAM_LAB = ['抓放', '装配铰接', '可变形', '复合', '双臂搬移', '双臂装配', '双臂可变形', '分阶段'];
  var FAM_FULL = [
    '单臂 · Pick & Place (45)', '单臂 · Assembly & Articulation (68)',
    '单臂 · Deformable & Material (68)', '单臂 · Composite (19)',
    '双臂 · Co-Transport & Handover (93)', '双臂 · Co-Assembly & Stab. (99)',
    '双臂 · Co-Deformable & Transfer (78)', '双臂 · Staged Coordination (30)'
  ];
  var MODELS = [
    { name: 'GPT-6.2 Astra', grp: 'closed', harness: 'Codex · max', overall: 85.8, fam: [86.7, 88.2, 79.4, 84.2, 96.8, 83.8, 75.6, 93.3] },
    { name: 'Claude Opus 5.5', grp: 'closed', harness: 'Claude Code · max', overall: 76.8, fam: [80.0, 80.9, 66.2, 68.4, 87.1, 74.7, 75.6, 70.0] },
    { name: 'GPT-6 Astra', grp: 'closed', harness: 'Codex · max', overall: 54.6, fam: [66.7, 54.4, 42.6, 42.1, 65.6, 47.5, 55.1, 60.0] },
    { name: 'GPT-6.1 Sol', grp: 'closed', harness: 'Codex · max', overall: 49.4, fam: [53.3, 50.0, 32.4, 47.4, 61.3, 56.6, 39.7, 46.7] },
    { name: 'RoboUniverse-35B-A3B', grp: 'ours', harness: 'Claude Code · SFT', overall: 21.2, fam: [62.2, 42.6, 29.4, 21.1, 12.9, 5.1, 6.4, 10.0] },
    { name: 'DeepSeek V4.1 Flash', grp: 'open', harness: 'Claude Code · max', overall: 10.0, fam: [33.3, 17.6, 8.8, 5.3, 2.2, 7.1, 7.7, 3.3] },
    { name: 'Tencent Hy4', grp: 'open', harness: 'Claude Code · high', overall: 9.2, fam: [20.0, 19.1, 14.7, 26.3, 2.2, 3.0, 2.6, 6.7] },
    { name: 'Qwen4-Max', grp: 'closed', harness: 'Claude Code · xhigh', overall: 8.6, fam: [31.1, 20.6, 4.4, 10.5, 0.0, 5.1, 6.4, 0.0] },
    { name: 'GPT-6 Luna', grp: 'closed', harness: 'Codex · max', overall: 5.6, fam: [26.7, 5.9, 4.4, 10.5, 4.3, 0.0, 3.8, 0.0] },
    { name: 'Kimi K3.1 Pro', grp: 'open', harness: 'Claude Code · max', overall: 5.0, fam: [11.1, 5.9, 4.4, 5.3, 2.2, 2.0, 10.3, 0.0] },
    { name: 'Doubao Seed Evolving', grp: 'closed', harness: 'Claude Code · high', overall: 4.0, fam: [15.6, 10.3, 5.9, 0.0, 1.1, 0.0, 1.3, 0.0] },
    { name: 'GLM-5.3-Flash', grp: 'open', harness: 'Claude Code · max', overall: 2.6, fam: [8.9, 5.9, 4.4, 5.3, 0.0, 1.0, 0.0, 0.0] },
    { name: 'Qwen3.6-35B-A3B', grp: 'base', harness: 'Claude Code · 基座', overall: 0.8, fam: [0.0, 4.4, 1.5, 0.0, 0.0, 0.0, 0.0, 0.0] }
  ];
  MODELS.forEach(function (m) {
    m.ks = m.fam.map(function (p, i) { return Math.round(p / 100 * FAM_N[i]); });
    m.k1 = m.ks[0] + m.ks[1] + m.ks[2] + m.ks[3];
    m.k2 = m.ks[4] + m.ks[5] + m.ks[6] + m.ks[7];
    m.kAll = m.k1 + m.k2;
    m.s1 = m.k1 / 200 * 100;
    m.s2 = m.k2 / 300 * 100;
    m.ci = wilson(m.kAll, 500);
  });

  var bMode = 'overall';
  function grpColor(g) {
    return g === 'ours' ? 'var(--p2)' : g === 'closed' ? 'var(--p1)' : g === 'open' ? 'var(--p3)' : 'var(--muted)';
  }

  function drawBench() {
    var svg = document.getElementById('bench-svg');
    if (!svg) return;
    clear(svg);
    var tip = document.getElementById('bench-tip');
    var wrap = svg.parentElement;
    var out = document.getElementById('bench-out');
    if (tip) tip.hidden = true;

    var W = 720, L = 166, R = 48, T = 28, B = 38;
    var rowH = 26, H = T + MODELS.length * rowH + B;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    if (bMode === 'overall' || bMode === 'arms') {
      var X = function (v) { return L + (W - L - R) * v / 100; };
      [0, 20, 40, 60, 80, 100].forEach(function (v) {
        el('line', { x1: X(v), x2: X(v), y1: T - 4, y2: H - B, 'class': 'viz-grid' }, svg);
        el('text', { x: X(v), y: H - B + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, v + '%');
      });
      el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, 'class': 'viz-axis' }, svg);

      if (bMode === 'overall') {
        // 断层带标注（10%–49.4% 无已有基线落入）
        el('rect', { x: X(10), y: T - 2, width: X(49.4) - X(10), height: MODELS.length * rowH, fill: 'var(--p4)', opacity: 0.08 }, svg);
        el('text', { x: (X(10) + X(49.4)) / 2, y: T - 10, 'text-anchor': 'middle', 'class': 'viz-tick', style: 'fill:var(--p4)' }, svg, '基线空白断层带（10%–49%）');

        MODELS.forEach(function (m, i) {
          var y = T + i * rowH + rowH * 0.5;
          var col = grpColor(m.grp);
          var g = el('g', { style: 'cursor:pointer' }, svg);
          el('rect', { x: 0, y: T + i * rowH, width: W, height: rowH, fill: 'transparent' }, g);
          el('text', { x: L - 10, y: y + 4, 'text-anchor': 'end', 'class': m.grp === 'ours' ? 'viz-lab' : 'viz-tick', style: 'fill:' + (m.grp === 'ours' ? 'var(--p2)' : 'var(--fg)') }, g, m.name);
          el('rect', { x: L, y: y - 6.5, width: Math.max(2, X(m.overall) - L), height: 13, rx: 1.5, fill: col, opacity: m.grp === 'ours' ? 0.92 : 0.78 }, g);
          // 95% Wilson CI whisker
          el('line', { x1: X(m.ci[0]), x2: X(m.ci[1]), y1: y, y2: y, stroke: 'var(--fg)', 'stroke-width': 1.4 }, g);
          el('line', { x1: X(m.ci[0]), x2: X(m.ci[0]), y1: y - 3.5, y2: y + 3.5, stroke: 'var(--fg)', 'stroke-width': 1.2 }, g);
          el('line', { x1: X(m.ci[1]), x2: X(m.ci[1]), y1: y - 3.5, y2: y + 3.5, stroke: 'var(--fg)', 'stroke-width': 1.2 }, g);
          el('text', { x: X(m.ci[1]) + 7, y: y + 4, 'class': 'viz-tick', style: 'fill:' + (m.grp === 'ours' ? 'var(--p2);font-weight:600' : 'var(--fg)') }, g, m.overall.toFixed(1) + '%');

          g.onmousemove = g.onclick = function (ev) {
            var r = wrap.getBoundingClientRect();
            tip.innerHTML =
              '<div class="tip-title"><i style="background:' + col + '"></i>' + m.name + '</div>' +
              '<div class="tip-val">总成功率 <b>' + m.overall.toFixed(1) + '%</b>（' + m.kAll + '/500）</div>' +
              '<div class="tip-sub">95% Wilson CI：[' + m.ci[0].toFixed(1) + '%, ' + m.ci[1].toFixed(1) + '%]</div>' +
              '<div class="tip-sub">单臂 ' + m.s1.toFixed(1) + '%（' + m.k1 + '/200） · 双臂 ' + m.s2.toFixed(1) + '%（' + m.k2 + '/300）</div>' +
              '<div class="tip-sub">Harness：' + m.harness + '</div>';
            placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
          };
          g.onmouseleave = function () { if (tip) tip.hidden = true; };
        });
        if (out) out.textContent = '总成功率（N = 500，黑线为 95% Wilson 置信区间）：4 个前沿闭源模型在 49.4%–85.8%，7 个弱基线全部 ≤ 10.0%；经 RoboUniverse-10K SFT 后，Qwen3.6-35B-A3B 由 0.8% 跃升至 21.2%（106/500）。';
      } else {
        // 单臂 vs 双臂哑铃图
        el('text', { x: L, y: T - 10, 'class': 'viz-tick' }, svg, '空心圆 = 单臂 Franka（200 题） · 实心圆 = 双臂 AgileX（300 题）');
        MODELS.forEach(function (m, i) {
          var y = T + i * rowH + rowH * 0.5;
          var x1 = X(m.s1), x2 = X(m.s2);
          var up = m.s2 >= m.s1;
          var lineCol = up ? 'var(--p3)' : 'var(--p2)';
          var g = el('g', { style: 'cursor:pointer' }, svg);
          el('rect', { x: 0, y: T + i * rowH, width: W, height: rowH, fill: 'transparent' }, g);
          el('text', { x: L - 10, y: y + 4, 'text-anchor': 'end', 'class': m.grp === 'ours' ? 'viz-lab' : 'viz-tick', style: 'fill:' + (m.grp === 'ours' ? 'var(--p2)' : 'var(--fg)') }, g, m.name);
          el('line', { x1: x1, x2: x2, y1: y, y2: y, stroke: lineCol, 'stroke-width': 2.2, opacity: 0.85 }, g);
          el('circle', { cx: x1, cy: y, r: 4.5, fill: 'var(--surface)', stroke: 'var(--p1)', 'stroke-width': 2 }, g);
          el('circle', { cx: x2, cy: y, r: 4.5, fill: lineCol }, g);
          var diff = m.s2 - m.s1;
          var labelX = Math.max(x1, x2) + 8;
          el('text', { x: labelX, y: y + 4, 'class': 'viz-tick', style: 'fill:' + lineCol }, g, (diff >= 0 ? '+' : '') + diff.toFixed(1) + ' pp');

          g.onmousemove = g.onclick = function (ev) {
            var r = wrap.getBoundingClientRect();
            tip.innerHTML =
              '<div class="tip-title">' + m.name + '</div>' +
              '<div class="tip-val">单臂：<b>' + m.s1.toFixed(1) + '%</b>（' + m.k1 + '/200）</div>' +
              '<div class="tip-val">双臂：<b>' + m.s2.toFixed(1) + '%</b>（' + m.k2 + '/300）</div>' +
              '<div class="tip-sub">双臂相对单臂：' + (diff >= 0 ? '+' : '') + diff.toFixed(1) + ' 百分点（' + m.harness + '）</div>';
            placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
          };
          g.onmouseleave = function () { if (tip) tip.hidden = true; };
        });
        if (out) out.textContent = '单/双臂剪刀差：4 个前沿模型双臂全部略高于单臂（+2.2 至 +8.2 百分点）；其余所有弱基线与 RoboUniverse-35B-A3B（单臂 40.5% → 双臂 8.3%，−32.2 pp）均在双臂 16 自由度协调上剧烈下滑。';
      }
    } else {
      // 8 任务族热力矩阵
      var T2 = 44, cellW = (W - L - 16) / 8, cellH = 24;
      H = T2 + MODELS.length * cellH + 18;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      el('text', { x: L + cellW * 2, y: 14, 'text-anchor': 'middle', 'class': 'viz-tick', style: 'fill:var(--p1);font-weight:600' }, svg, '单臂 Franka（200 题）');
      el('text', { x: L + cellW * 6, y: 14, 'text-anchor': 'middle', 'class': 'viz-tick', style: 'fill:var(--p2);font-weight:600' }, svg, '双臂 AgileX（300 题）');
      el('line', { x1: L + cellW * 4, x2: L + cellW * 4, y1: 18, y2: T2 + MODELS.length * cellH, stroke: 'var(--line-strong)', 'stroke-width': 1.2 }, svg);
      FAM_LAB.forEach(function (lb, j) {
        el('text', { x: L + (j + 0.5) * cellW, y: 34, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, lb);
      });
      MODELS.forEach(function (m, i) {
        var y = T2 + i * cellH;
        el('text', { x: L - 8, y: y + 16, 'text-anchor': 'end', 'class': m.grp === 'ours' ? 'viz-lab' : 'viz-tick', style: 'fill:' + (m.grp === 'ours' ? 'var(--p2)' : 'var(--fg)') }, svg, m.name);
        m.fam.forEach(function (v, j) {
          var x = L + j * cellW;
          var alpha = 0.06 + 0.78 * (v / 100);
          var fillCol = m.grp === 'ours' ? 'var(--p2)' : 'var(--p1)';
          var g = el('g', { style: 'cursor:pointer' }, svg);
          el('rect', { x: x + 1.5, y: y + 1.5, width: cellW - 3, height: cellH - 3, rx: 2, fill: fillCol, opacity: v > 0 ? alpha.toFixed(2) : 0.04 }, g);
          el('text', { x: x + cellW * 0.5, y: y + 15.5, 'text-anchor': 'middle', 'class': 'viz-tick', style: v >= 58 ? 'fill:#ffffff;font-weight:600' : 'fill:var(--fg)' }, g, v.toFixed(1));
          g.onmousemove = g.onclick = function (ev) {
            var r = wrap.getBoundingClientRect();
            var ci = wilson(m.ks[j], FAM_N[j]);
            tip.innerHTML =
              '<div class="tip-title">' + m.name + '</div>' +
              '<div class="tip-val">' + FAM_FULL[j] + '</div>' +
              '<div class="tip-val">成功率 <b>' + v.toFixed(1) + '%</b>（推算 ' + m.ks[j] + '/' + FAM_N[j] + '）</div>' +
              '<div class="tip-sub">95% Wilson CI：[' + ci[0].toFixed(1) + '%, ' + ci[1].toFixed(1) + '%]</div>';
            placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
          };
          g.onmouseleave = function () { if (tip) tip.hidden = true; };
        });
      });
      if (out) out.textContent = '8 任务族热力矩阵（悬停任意格查看推算整数题数与 95% 置信区间）：RoboUniverse-35B-A3B 在单臂抓放（62.2%）已逼近教师来源模型 GPT-6 Astra（66.7%），但双臂 4 族均 ≤ 12.9%。';
    }
  }

  // ---------------- 图表 2：数据来源集中度与抽样偏移 ----------------
  var SRC_DATA = {
    franka: {
      title: '单臂 Franka 来源分布（共 4,132 环境；Verified 单臂 200 题 100% 源自 DROID）',
      total: 4132,
      items: [
        ['DROID', 2591], ['BridgeData V2', 465], ['BC-Z', 432], ['RT-1', 302],
        ['Berkeley Fanuc', 105], ['Cable Routing', 63], ['RoboCook', 54],
        ['Autolab UR5', 42], ['PushT', 41], ['RoboTurk', 35], ['CMU Stretch', 2]
      ]
    },
    agilex: {
      title: '双臂 AgileX 来源分布（共 6,675 环境；前三大来源合计占 91.2%）',
      total: 6675,
      items: [
        ['RoboDesk', 3292], ['RoboCOIN', 1758], ['GM100', 1038],
        ['RoboDojo', 184], ['ViFailback', 179], ['MM-30', 158], ['RoboMIND2', 66]
      ]
    },
    skew: {
      title: '任务族占比对比：全量 10,807 集合 vs RoboUniverse-Verified 500 评测集',
      items: [
        ['单臂 · 抓放', 1375 / 4132 * 100, 45 / 200 * 100],
        ['单臂 · 装配铰接', 1801 / 4132 * 100, 68 / 200 * 100],
        ['单臂 · 可变形/材质', 877 / 4132 * 100, 68 / 200 * 100],
        ['单臂 · 复合任务', 79 / 4132 * 100, 19 / 200 * 100],
        ['双臂 · 搬移交接', 3460 / 6675 * 100, 93 / 300 * 100],
        ['双臂 · 装配稳定', 1409 / 6675 * 100, 99 / 300 * 100],
        ['双臂 · 可变形/倾倒', 500 / 6675 * 100, 78 / 300 * 100],
        ['双臂 · 分阶段协调', 1306 / 6675 * 100, 30 / 300 * 100]
      ]
    }
  };
  var cMode = 'skew';

  function drawComp() {
    var svg = document.getElementById('comp-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('comp-out');
    var W = 720, L = 148, R = 64, T = 30, B = 32;

    if (cMode === 'skew') {
      var items = SRC_DATA.skew.items;
      var rowH = 30, H = T + items.length * rowH + B;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var X = function (v) { return L + (W - L - R) * v / 60; };
      [0, 10, 20, 30, 40, 50, 60].forEach(function (v) {
        el('line', { x1: X(v), x2: X(v), y1: T - 4, y2: H - B, 'class': 'viz-grid' }, svg);
        el('text', { x: X(v), y: H - B + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, v + '%');
      });
      el('text', { x: L, y: 16, 'class': 'viz-tick' }, svg, '浅蓝 = 所属构型全量占比 · 朱红 = Verified 评测集占比（高难类显著上采样）');
      items.forEach(function (it, i) {
        var y = T + i * rowH;
        el('text', { x: L - 10, y: y + 18, 'text-anchor': 'end', 'class': 'viz-tick', fill: 'var(--fg)' }, svg, it[0]);
        el('rect', { x: L, y: y + 4, width: Math.max(2, X(it[1]) - L), height: 9, rx: 1.5, fill: 'var(--p1)', opacity: 0.55 }, svg);
        el('rect', { x: L, y: y + 15, width: Math.max(2, X(it[2]) - L), height: 9, rx: 1.5, fill: 'var(--p2)', opacity: 0.88 }, svg);
        el('text', { x: Math.max(X(it[1]), X(it[2])) + 6, y: y + 18, 'class': 'viz-tick' }, svg, it[1].toFixed(1) + '% → ' + it[2].toFixed(1) + '%');
      });
      if (out) out.textContent = '抽样偏移：Verified 评测集并非按全量比例均匀抽取，而是显著提高了高难类权重——单臂可变形（21.2% → 34.0%）、单臂复合（1.9% → 9.5%）、双臂可变形（7.5% → 26.0%）。';
    } else {
      var d = SRC_DATA[cMode];
      var rowH = 24, H = T + d.items.length * rowH + B;
      var Rsrc = 128;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var maxV = d.items[0][1];
      var X = function (v) { return L + (W - L - Rsrc) * v / maxV; };
      el('text', { x: L, y: 16, 'class': 'viz-tick' }, svg, d.title);
      d.items.forEach(function (it, i) {
        var y = T + i * rowH;
        var pct = (it[1] / d.total * 100).toFixed(1);
        el('text', { x: L - 10, y: y + 15, 'text-anchor': 'end', 'class': 'viz-tick', style: 'fill:var(--fg)' }, svg, it[0]);
        el('rect', { x: L, y: y + 5, width: Math.max(2, X(it[1]) - L), height: 13, rx: 1.5, fill: i === 0 ? 'var(--p2)' : 'var(--p1)', opacity: i === 0 ? 0.85 : 0.72 }, svg);
        el('text', { x: X(it[1]) + 7, y: y + 15, 'class': 'viz-tick', style: i === 0 ? 'fill:var(--p2);font-weight:600' : 'fill:var(--muted)' }, svg, it[1].toLocaleString('en-US') + '（' + pct + '%）');
      });
      if (out) out.textContent = d.title + '。数据直接取自附录 A.2 来源统计表。';
    }
  }

  function init() {
    segInit('bench-mode', function (v) { bMode = v; drawBench(); });
    segInit('comp-mode', function (v) { cMode = v; drawComp(); });
    drawBench();
    drawComp();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
