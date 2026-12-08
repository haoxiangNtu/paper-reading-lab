// BennuFork 精读页交互图：
// 1. #w-gate  嫁接门槛：第 6 轮 12 个候选（两种规则对照）+ 门槛接受概率模拟器（独立二项噪声模型）
// 2. #w-depth 深度飞轮：ft3→ft7 六类物体高度误差收敛曲线（图 8）+ 零样本深度模型对照（表 2）
// 3. #w-board 榜单与泛化：表 5 两种总分口径 + 泛化 12 任务标准 vs 随机化哑铃图 + 54 变体 Wilson 区间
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
    var w = wrap.clientWidth, tw = tip.offsetWidth || 210, th = tip.offsetHeight || 64;
    var left = px + 14;
    if (left + tw > w - 8) left = px - tw - 14;
    if (left < 8) left = 8;
    var top = py - th - 10;
    if (top < 6) top = py + 14;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function fmt(v, d) { return v.toFixed(d == null ? 1 : d); }

  // ================= 图 1：嫁接门槛 =================
  var R6 = [
    { t: '投币', s: 'a', c: 22, b: 15, n: 24, w: 0 },
    { t: '投币', s: 'b', c: 19, b: 15, n: 24, w: 0 },
    { t: '推 T（随机）', s: 'a', c: 13, b: 7, n: 20, w: 0 },
    { t: '推 T（随机）', s: 'b', c: 10, b: 8, n: 21, w: -1 },
    { t: '叠衣（随机）', s: 'a', c: 29, b: 24, n: 30, w: 0 },
    { t: '叠衣（随机）', s: 'b', c: 24, b: 24, n: 30, w: -1 },
    { t: '倒球入瓶', s: 'a', c: 20, b: 20, n: 30, w: 0 },
    { t: '倒球入瓶', s: 'b', c: 23, b: 20, n: 30, w: -1 },
    { t: '插钥匙', s: 'b', c: 13, b: 7, n: 30, w: -2 },
    { t: '插试管', s: 'a', c: 17, b: 17, n: 26, w: 0 },
    { t: '插试管', s: 'b', c: 18, b: 18, n: 27, w: 0 },
    { t: '填笔筒', s: 'b', c: 2, b: 3, n: 27, w: -1 }
  ];
  var gMode = 'r6';
  var gRule = 'full';
  var sim = { L: 10, p: 0.6, k: 3 };

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function binom(r, k, p) { var s = 0; for (var i = 0; i < k; i++) if (r() < p) s++; return s; }
  function acceptProb(L, p, k, up, trials, seed) {
    var r = rng(seed), full = 0, margin = 0, single = 0;
    var q = Math.min(1, Math.max(0, p + up));
    for (var t = 0; t < trials; t++) {
      var sum = 0, mn = 99;
      for (var l = 0; l < L; l++) {
        var d = binom(r, k, q) - binom(r, k, p);
        sum += d; if (d < mn) mn = d;
      }
      if (sum >= 3) { margin++; if (mn > -2) full++; }
      var s1 = 0;
      for (var l2 = 0; l2 < L; l2++) s1 += (r() < q ? 1 : 0) - (r() < p ? 1 : 0);
      if (s1 >= 1) single++;
    }
    return { full: full / trials, margin: margin / trials, single: single / trials };
  }

  function drawGate() {
    var svg = document.getElementById('gate-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('gate-out');
    var tip = document.getElementById('gate-tip');
    var wrap = svg.parentElement;
    var ctl = document.getElementById('gate-sim-ctl');
    var ruleSeg = document.getElementById('gate-rule');
    if (tip) tip.hidden = true;
    if (ctl) ctl.hidden = gMode !== 'sim';
    if (ruleSeg) ruleSeg.parentElement.hidden = gMode !== 'r6';

    if (gMode === 'r6') {
      var W = 720, L = 150, R = 156, T = 30, rowH = 24, B = 34;
      var H = T + R6.length * rowH + B;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var X = function (v) { return L + (W - L - R) * (v + 2) / 10; };
      for (var v = -2; v <= 8; v += 2) {
        el('line', { x1: X(v), x2: X(v), y1: T - 6, y2: H - B, 'class': 'viz-grid' }, svg);
        el('text', { x: X(v), y: H - B + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, (v > 0 ? '+' : '') + v);
      }
      el('text', { x: (X(-2) + X(8)) / 2, y: H - 4, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, '配对成功数之差 Δ（sprout − start）');
      el('rect', { x: X(3), y: T - 6, width: X(8) - X(3), height: R6.length * rowH + 6, fill: 'var(--p3)', opacity: 0.08 }, svg);
      el('line', { x1: X(3), x2: X(3), y1: T - 10, y2: H - B, stroke: 'var(--p3)', 'stroke-width': 1.4, 'stroke-dasharray': '4,3' }, svg);
      el('text', { x: X(3) + 4, y: T - 12, 'class': 'viz-tick', style: 'fill:var(--p3)' }, svg, '嫁接线 Δ ≥ 3');
      el('text', { x: W - R + 12, y: T - 12, 'class': 'viz-tick' }, svg, '候选 · 基线 · 最差');

      var grafted = 0, flips = [];
      R6.forEach(function (d, i) {
        var y = T + i * rowH + rowH / 2;
        var delta = d.c - d.b;
        var passMargin = delta >= 3;
        var passFull = passMargin && d.w > -2;
        var pass = gRule === 'full' ? passFull : passMargin;
        if (pass) grafted++;
        if (passMargin !== passFull) flips.push(d);
        var col = pass ? 'var(--p1)' : 'var(--p2)';
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', { x: 0, y: y - rowH / 2, width: W, height: rowH, fill: 'transparent' }, g);
        el('text', { x: L - 10, y: y + 4, 'text-anchor': 'end', 'class': 'viz-tick', style: 'fill:var(--fg)' }, g, d.t + '（' + d.s + '）');
        el('line', { x1: X(0), x2: X(delta), y1: y, y2: y, stroke: col, 'stroke-width': 2, opacity: 0.6 }, g);
        if (pass) {
          el('circle', { cx: X(delta), cy: y, r: 5.5, fill: col }, g);
        } else {
          el('path', { d: 'M' + (X(delta) - 4.5) + ',' + (y - 4.5) + 'L' + (X(delta) + 4.5) + ',' + (y + 4.5) + 'M' + (X(delta) + 4.5) + ',' + (y - 4.5) + 'L' + (X(delta) - 4.5) + ',' + (y + 4.5), stroke: col, 'stroke-width': 2.2 }, g);
        }
        var wl = d.w <= -2;
        el('text', { x: W - R + 12, y: y + 4, 'class': 'viz-tick', style: 'fill:var(--fg)' }, g, d.c + '/' + d.n + ' · ' + d.b + '/' + d.n);
        el('text', { x: W - 26, y: y + 4, 'text-anchor': 'end', 'class': 'viz-tick', style: wl ? 'fill:var(--p2);font-weight:600' : 'fill:var(--muted)' }, g, (d.w > 0 ? '+' : '') + d.w);
        if (d.n % 3 !== 0) el('text', { x: W - 6, y: y + 4, 'text-anchor': 'end', 'class': 'viz-tick', style: 'fill:var(--p4)' }, g, '※');
        g.onmousemove = g.onclick = function (ev) {
          var r = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title">' + d.t + '（sprout ' + d.s + '）</div>' +
            '<div class="tip-val">候选 ' + d.c + '/' + d.n + ' · 基线 ' + d.b + '/' + d.n + ' · Δ = ' + (delta >= 0 ? '+' : '') + delta + '</div>' +
            '<div class="tip-sub">最差布局差 ' + d.w + '；只看 Δ：' + (passMargin ? '嫁接' : '拒绝') + '；完整规则：' + (passFull ? '嫁接' : '拒绝') + '</div>' +
            (d.n % 3 !== 0 ? '<div class="tip-sub">※ 总回合 ' + d.n + ' 不是 3 的倍数，与“每布局 ×3”对不上（读者注 7）</div>' : '');
          placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
        };
        g.onmouseleave = function () { if (tip) tip.hidden = true; };
      });
      if (out) {
        out.textContent = gRule === 'full'
          ? '完整规则（Δ ≥ 3 且无布局 ≤ −2）：12 个候选嫁接 ' + grafted + ' 个。插钥匙（b）多赢 6 回合，但单个布局从 3/3 跌至 1/3，被逐布局条款拦截。'
          : '只看总差 Δ ≥ 3：12 个候选会嫁接 ' + grafted + ' 个，比完整规则多放行 ' + flips.map(function (d) { return d.t + '（' + d.s + '）'; }).join('、') + '。※ 标出总回合非 3 倍数的两行。';
      }
    } else {
      var W2 = 720, L2 = 56, R2 = 24, T2 = 22, B2 = 44, H2 = 304;
      svg.setAttribute('viewBox', '0 0 ' + W2 + ' ' + H2);
      var ups = [];
      for (var u = -0.10; u <= 0.3001; u += 0.025) ups.push(Math.round(u * 1000) / 1000);
      var X2 = function (v) { return L2 + (W2 - L2 - R2) * (v + 0.10) / 0.40; };
      var Y2 = function (v) { return T2 + (H2 - T2 - B2) * (1 - v); };
      [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
        el('line', { x1: L2, x2: W2 - R2, y1: Y2(v), y2: Y2(v), 'class': 'viz-grid' }, svg);
        el('text', { x: L2 - 8, y: Y2(v) + 4, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, Math.round(v * 100) + '%');
      });
      ups.forEach(function (v, i) {
        if (i % 2 === 0) el('text', { x: X2(v), y: H2 - B2 + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, (v > 0 ? '+' : '') + Math.round(v * 100));
      });
      el('text', { x: (L2 + W2 - R2) / 2, y: H2 - 6, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, '候选相对基线的真实成功率提升（百分点，设各布局相同）');
      el('line', { x1: X2(0), x2: X2(0), y1: T2, y2: H2 - B2, stroke: 'var(--line-strong)', 'stroke-width': 1.2, 'stroke-dasharray': '3,3' }, svg);
      el('text', { x: X2(0) + 4, y: T2 + 10, 'class': 'viz-tick' }, svg, '真实无提升（假阳性率）');

      var res = ups.map(function (v, i) { return acceptProb(sim.L, sim.p, sim.k, v, 3000, 1234 + i); });
      var series = [
        { key: 'single', col: 'var(--p4)', lab: '各跑一次，多赢 1 回合就采纳', dash: '4,3' },
        { key: 'margin', col: 'var(--muted)', lab: '只看 Δ ≥ 3', dash: '2,2' },
        { key: 'full', col: 'var(--p1)', lab: '论文规则（Δ ≥ 3 且无布局 ≤ −2）', dash: '' }
      ];
      series.forEach(function (s, si) {
        var dstr = res.map(function (r, i) { return (i ? 'L' : 'M') + X2(ups[i]) + ',' + Y2(r[s.key]); }).join('');
        el('path', { d: dstr, fill: 'none', stroke: s.col, 'stroke-width': s.key === 'full' ? 2.4 : 1.6, 'stroke-dasharray': s.dash }, svg);
        res.forEach(function (r, i) {
          if (s.key === 'full') el('circle', { cx: X2(ups[i]), cy: Y2(r[s.key]), r: 2.6, fill: s.col }, svg);
        });
        el('line', { x1: L2 + 12, x2: L2 + 34, y1: T2 + 26 + si * 16, y2: T2 + 26 + si * 16, stroke: s.col, 'stroke-width': 2, 'stroke-dasharray': s.dash }, svg);
        el('text', { x: L2 + 40, y: T2 + 30 + si * 16, 'class': 'viz-tick', style: 'fill:var(--fg)' }, svg, s.lab);
      });
      var i0 = ups.indexOf(0), i10 = ups.indexOf(0.1), i20 = ups.indexOf(0.2);
      // 标注零提升和 +10pp 节点数值
      el('circle', { cx: X2(0), cy: Y2(res[i0].full), r: 4.5, fill: 'var(--p2)' }, svg);
      el('text', { x: X2(0) + 8, y: Y2(res[i0].full) + 12, 'class': 'viz-tick', style: 'fill:var(--p2);font-weight:600' }, svg, fmt(res[i0].full * 100) + '%');
      el('circle', { cx: X2(0.1), cy: Y2(res[i10].full), r: 4.5, fill: 'var(--p1)' }, svg);
      el('text', { x: X2(0.1) + 8, y: Y2(res[i10].full) + 12, 'class': 'viz-tick', style: 'fill:var(--p1);font-weight:600' }, svg, fmt(res[i10].full * 100) + '%');

      if (out) {
        out.textContent = sim.L + ' 个保留布局、基线 ' + Math.round(sim.p * 100) + '%、重复 ' + sim.k + ' 次（独立二项噪声）：零提升时论文规则误嫁接 ' + fmt(res[i0].full * 100) + '%（只看 Δ≥3 为 ' + fmt(res[i0].margin * 100) + '%，单次跑为 ' + fmt(res[i0].single * 100) + '%）；真实提升 +10 pp 时通过率 ' + fmt(res[i10].full * 100) + '%，+20 pp 时 ' + fmt(res[i20].full * 100) + '%。（每点 3,000 次模拟；见读者注 8）';
      }
    }
  }

  function initGateSim() {
    var ids = [['sim-L', 'L', 1, function (v) { return v + ' 个'; }], ['sim-p', 'p', 100, function (v) { return Math.round(v * 100) + '%'; }], ['sim-k', 'k', 1, function (v) { return v + ' 次'; }]];
    ids.forEach(function (it) {
      var inp = document.getElementById(it[0]);
      var lab = document.getElementById(it[0] + '-v');
      if (!inp) return;
      var upd = function () {
        var v = parseFloat(inp.value) / it[2];
        sim[it[1]] = v;
        if (lab) lab.textContent = it[3](v);
      };
      upd();
      inp.addEventListener('input', function () { upd(); });
      inp.addEventListener('change', function () { upd(); drawGate(); });
    });
  }

  // ================= 图 2：深度飞轮（图 8 + 表 2） =================
  var DEPTH_VERS = ['ft3', 'ft4', 'ft5', 'ft6', 'ft7'];
  var DEPTH_SERIES = [
    { name: '凹面（碗/盘，n=330）', col: 'var(--p2)', vals: [7.1, 4.9, 5.1, 5.1, 4.8] },
    { name: '扁平 1–4 cm（n=520）', col: 'var(--p4)', vals: [5.1, 4.3, 4.3, 4.2, 4.2] },
    { name: '细高物体（n=6,640）', col: 'var(--p1)', vals: [4.3, 3.2, 3.0, 3.0, 3.0] },
    { name: '全部物体（n=10,829）', col: 'var(--fg)', vals: [3.9, 3.1, 2.9, 2.8, 2.8], bold: true },
    { name: '近邻 <10 cm（n=6,367）', col: 'var(--muted)', vals: [3.9, 3.1, 3.0, 2.9, 2.9], dash: '4,3' },
    { name: '高大 >15 cm（n=5,505）', col: 'var(--p3)', vals: [3.4, 2.6, 2.5, 2.4, 2.3] }
  ];
  var ZERO_SHOT = [
    { name: 'DA3 Nested-Giant (3 视角)', raw: 67.6, aff: 9.1, obj: 26.2, ms: 188 },
    { name: 'DA3 Large (3 视角)', raw: 68.9, aff: 19.2, obj: 41.5, ms: 131 },
    { name: 'VGGT-Omega (3 视角)', raw: 149.0, aff: 10.5, obj: 42.1, ms: 164 },
    { name: 'DA3 Metric-Large (单视角)', raw: 156.6, aff: 17.9, obj: 38.2, ms: 158 },
    { name: 'MoGe-2 ViT-L (单视角)', raw: 446.9, aff: 10.8, obj: 38.9, ms: 198 }
  ];
  var dMode = 'iter';

  function drawDepth() {
    var svg = document.getElementById('depth-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('depth-out');
    var tip = document.getElementById('depth-tip');
    var wrap = svg.parentElement;
    if (tip) tip.hidden = true;

    if (dMode === 'iter') {
      var W = 720, L = 52, R = 198, T = 26, B = 38, H = 292;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var X = function (i) { return L + (W - L - R) * i / (DEPTH_VERS.length - 1); };
      var Y = function (v) { return T + (H - T - B) * (8 - v) / 6; }; // 2..8 mm
      // 高亮 ft4-ft7 平台区
      el('rect', { x: X(1), y: T, width: X(4) - X(1), height: H - T - B, fill: 'var(--p4)', opacity: 0.06 }, svg);
      el('text', { x: (X(1) + X(4)) / 2, y: T - 8, 'text-anchor': 'middle', 'class': 'viz-tick', style: 'fill:var(--p4)' }, svg, 'ft4 → ft7 平台期（全部物体仅降 0.3 mm）');
      el('text', { x: (X(0) + X(1)) / 2, y: T - 8, 'text-anchor': 'middle', 'class': 'viz-tick', style: 'fill:var(--p3)' }, svg, '主力降幅');

      [2, 3, 4, 5, 6, 7, 8].forEach(function (v) {
        el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), 'class': 'viz-grid' }, svg);
        el('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, v + ' mm');
      });
      DEPTH_VERS.forEach(function (lb, i) {
        el('line', { x1: X(i), x2: X(i), y1: T, y2: H - B, 'class': 'viz-grid', opacity: 0.45 }, svg);
        el('text', { x: X(i), y: H - B + 18, 'text-anchor': 'middle', 'class': 'viz-tick', style: 'fill:var(--fg)' }, svg, lb);
      });

      // 右侧标签防重叠排布
      var endYs = DEPTH_SERIES.map(function (s) { return Y(s.vals[4]); });
      var labelY = [endYs[0], endYs[1], endYs[2] - 11, endYs[3] + 2, endYs[4] + 15, endYs[5] + 14];
      // 修正：按末值从大到小，y 从小到大（2.8 与 2.9 贴近，手动拉开）
      labelY = [Y(4.8), Y(4.2), Y(3.0) - 8, Y(2.8) + 8, Y(2.9) - 0, Y(2.3) + 12];
      // 简单稳妥：按顺序强制最小间距 15px
      var ord = DEPTH_SERIES.map(function (s, idx) { return { idx: idx, y: Y(s.vals[4]) }; }).sort(function (a, b) { return a.y - b.y; });
      for (var oi = 1; oi < ord.length; oi++) {
        if (ord[oi].y - ord[oi - 1].y < 16) ord[oi].y = ord[oi - 1].y + 16;
      }
      var yMap = {};
      ord.forEach(function (o) { yMap[o.idx] = o.y; });

      DEPTH_SERIES.forEach(function (s, si) {
        var dstr = s.vals.map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ',' + Y(v); }).join('');
        el('path', { d: dstr, fill: 'none', stroke: s.col, 'stroke-width': s.bold ? 2.5 : 1.7, 'stroke-dasharray': s.dash || '' }, svg);
        var ly = yMap[si];
        el('line', { x1: X(4) + 3, x2: X(4) + 12, y1: Y(s.vals[4]), y2: ly, stroke: s.col, 'stroke-width': 1, opacity: 0.6 }, svg);
        el('text', { x: X(4) + 15, y: ly + 4, 'class': 'viz-tick', style: 'fill:' + s.col + (s.bold ? ';font-weight:600' : '') }, svg, s.name + ' ' + fmt(s.vals[4]));

        s.vals.forEach(function (v, i) {
          var pt = el('circle', { cx: X(i), cy: Y(v), r: s.bold ? 4 : 3.2, fill: s.col, style: 'cursor:pointer' }, svg);
          pt.onmousemove = pt.onclick = function (ev) {
            var rr = wrap.getBoundingClientRect();
            var totDrop = s.vals[0] - s.vals[4];
            var firstDrop = s.vals[0] - s.vals[1];
            tip.innerHTML =
              '<div class="tip-title"><i style="background:' + s.col + '"></i>' + s.name + '</div>' +
              '<div class="tip-val">' + DEPTH_VERS[i] + ' 中位高度误差：<b>' + fmt(v) + ' mm</b></div>' +
              '<div class="tip-sub">ft3 → ft7 共降 ' + fmt(totDrop) + ' mm（−' + fmt(totDrop / s.vals[0] * 100) + '%），其中 ft3 → ft4 单步占 ' + fmt(firstDrop / totDrop * 100, 0) + '%</div>';
            placeTip(tip, wrap, ev.clientX - rr.left, ev.clientY - rr.top);
          };
          pt.onmouseleave = function () { if (tip) tip.hidden = true; };
        });
      });

      if (out) out.textContent = '图 8 数据按版本展开（同一批 seed-1 物体，头部相机高度中位绝对误差）：ft3 → ft4 一步吃掉了大部分降幅（全部物体 3.9 → 3.1 mm 占 73%，凹面 7.1 → 4.9 mm 占 96%），ft4 → ft7 连续三版几乎持平，凹面与扁平物体长期卡在 4–5 mm。';
    } else {
      // 表 2 零样本对比（仿射拟合整图 vs 仿射拟合滑块物体区域 + 标注原始误差与延迟）
      var W2 = 720, L2 = 186, R2 = 128, T2 = 30, rowH = 36, B2 = 34;
      var H2 = T2 + ZERO_SHOT.length * rowH + B2;
      svg.setAttribute('viewBox', '0 0 ' + W2 + ' ' + H2);
      var X2 = function (v) { return L2 + (W2 - L2 - R2) * v / 50; };
      [0, 10, 20, 30, 40, 50].forEach(function (v) {
        el('line', { x1: X2(v), x2: X2(v), y1: T2 - 6, y2: H2 - B2, 'class': 'viz-grid' }, svg);
        el('text', { x: X2(v), y: H2 - B2 + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, v + ' mm');
      });
      // ft7 参考线（1.42 mm 头部 / 2.8 mm 物体）
      el('line', { x1: X2(2.8), x2: X2(2.8), y1: T2 - 8, y2: H2 - B2, stroke: 'var(--p3)', 'stroke-width': 1.5, 'stroke-dasharray': '4,3' }, svg);
      el('text', { x: X2(2.8) + 4, y: T2 - 11, 'class': 'viz-tick', style: 'fill:var(--p3)' }, svg, '微调 ft7 物体 2.8 mm（免拟合）');
      el('text', { x: W2 - R2 + 10, y: T2 - 11, 'class': 'viz-tick' }, svg, '原始误差 · 耗时');

      ZERO_SHOT.forEach(function (d, i) {
        var y = T2 + i * rowH;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', { x: 0, y: y, width: W2, height: rowH, fill: 'transparent' }, g);
        el('text', { x: L2 - 10, y: y + 22, 'text-anchor': 'end', 'class': 'viz-tick', style: 'fill:var(--fg)' }, g, d.name);
        el('rect', { x: L2, y: y + 6, width: Math.max(2, X2(d.aff) - L2), height: 10, rx: 1.5, fill: 'var(--p1)', opacity: 0.72 }, g);
        el('rect', { x: L2, y: y + 19, width: Math.max(2, X2(d.obj) - L2), height: 10, rx: 1.5, fill: 'var(--p2)', opacity: 0.85 }, g);
        el('text', { x: X2(d.aff) + 5, y: y + 15, 'class': 'viz-tick' }, g, fmt(d.aff));
        el('text', { x: X2(d.obj) + 5, y: y + 28, 'class': 'viz-tick', style: 'fill:var(--p2)' }, g, fmt(d.obj));
        el('text', { x: W2 - R2 + 10, y: y + 22, 'class': 'viz-tick' }, g, fmt(d.raw) + ' mm · ' + d.ms + ' ms');
        g.onmousemove = g.onclick = function (ev) {
          var rr = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title">' + d.name + '</div>' +
            '<div class="tip-val">原始输出：' + fmt(d.raw) + ' mm · 单帧 ' + d.ms + ' ms</div>' +
            '<div class="tip-sub">逐帧仿射拟合后：整图 ' + fmt(d.aff) + ' mm，物体区域仍高达 ' + fmt(d.obj) + ' mm</div>';
          placeTip(tip, wrap, ev.clientX - rr.left, ev.clientY - rr.top);
        };
        g.onmouseleave = function () { if (tip) tip.hidden = true; };
      });
      if (out) out.textContent = '表 2 零样本对照（750 张头部帧，蓝条 = 逐帧仿射拟合整图误差，红条 = 仿射拟合后物体区域误差）：即便白送每帧真值仿射对齐，五个基础模型在物体区域仍有 26–42 mm 误差，远达不到插入任务需要的毫米级精度。';
    }
  }

  // ================= 图 3：榜单、泛化哑铃图与 54 变体 =================
  var BOARD = [
    { n: 'Q0-Preview', k: 'agent', g: [64.0, 65.3, 69.8, 93.7, 78.2], s: 74.2, sr: 68.9 },
    { n: 'GO-3 Nano Preview', k: 'agent', g: [36.5, 78.7, 68.2, 64.5, 61.7], s: 61.9, sr: 56.4 },
    { n: 'PyRUA-Lean', k: 'agent', g: [48.3, 44.8, 54.3, 68.4, 60.6], s: 55.3, sr: 50.4 },
    { n: 'HexaShell-Preview', k: 'agent', g: [39.2, 41.3, 42.9, 84.5, 58.0], s: 53.2, sr: 46.9 },
    { n: 'WorldScape-R²SI', k: 'agent', g: [43.0, 23.5, 51.5, 65.8, 49.2], s: 46.6, sr: 39.4 },
    { n: 'EmbodiedEvo', k: 'agent', g: [35.2, 25.2, 33.8, 79.4, 51.8], s: 45.1, sr: 39.0 },
    { n: 'WALL-OSS-1.0-lite', k: 'model', g: [46.7, 38.2, 49.9, 57.4, 20.8], s: 42.6, sr: 35.0 },
    { n: 'VPP2', k: 'model', g: [36.4, 43.0, 56.3, 56.0, 4.6], s: 39.3, sr: 32.3 },
    { n: 'BennuFork（自测）', k: 'code', g: [75.9, 91.2, 83.2, 93.6, 87.9], s: 86.4, sr: 81.0 }
  ];
  var GN = ['泛化', '精度', '长程', '记忆', '开放'];
  var GEN_PAIRS = [
    { t: 'arrange_largest_number', sSR: 96, rSR: 76, sSc: 97.6, rSc: 85.0, split: false },
    { t: 'hang_mugs', sSR: 48, rSR: 32, sSc: 63.2, rSc: 50.0, split: true },
    { t: 'push_T', sSR: 96, rSR: 84, sSc: 96.0, rSc: 84.0, split: true },
    { t: 'sweep_blocks', sSR: 20, rSR: 8, sSc: 20.0, rSc: 8.0, split: false },
    { t: 'sort_nesting_dolls_by_size', sSR: 80, rSR: 68, sSc: 80.0, rSc: 68.0, split: false },
    { t: 'store_laptop_and_headphones', sSR: 72, rSR: 64, sSc: 78.4, rSc: 72.0, split: false },
    { t: 'stack_bowls', sSR: 96, rSR: 92, sSc: 96.6, rSc: 92.6, split: false },
    { t: 'pour_liquid_into_cup', sSR: 92, rSR: 88, sSc: 92.0, rSc: 88.0, split: false },
    { t: 'pack_objects_into_box', sSR: 44, rSR: 48, sSc: 64.4, rSc: 65.2, split: false },
    { t: 'fold_clothes', sSR: 84, rSR: 88, sSc: 87.2, rSc: 89.6, split: true },
    { t: 'stack_blocks', sSR: 88, rSR: 92, sSc: 89.8, rSc: 93.2, split: false },
    { t: 'make_toast', sSR: 72, rSR: 80, sSc: 76.0, rSc: 84.0, split: false }
  ];
  var TASKS = [
    ['泛化', 'stack_bowls', 96.0, 96.6, 25], ['泛化', 'stack_bowls (rand.)', 92.0, 92.6, 25],
    ['泛化', 'push_T', 96.0, 96.0, 25], ['泛化', 'push_T (rand.)', 84.0, 84.0, 25],
    ['泛化', 'pack_objects_into_box', 44.0, 64.4, 25], ['泛化', 'pack_objects_into_box (rand.)', 48.0, 65.2, 25],
    ['泛化', 'fold_clothes', 84.0, 87.2, 25], ['泛化', 'fold_clothes (rand.)', 88.0, 89.6, 25],
    ['泛化', 'hang_mugs', 48.0, 63.2, 25], ['泛化', 'hang_mugs (rand.)', 32.0, 50.0, 25],
    ['泛化', 'sweep_blocks', 20.0, 20.0, 25], ['泛化', 'sweep_blocks (rand.)', 8.0, 8.0, 25],
    ['泛化', 'pour_liquid_into_cup', 92.0, 92.0, 25], ['泛化', 'pour_liquid_into_cup (rand.)', 88.0, 88.0, 25],
    ['泛化', 'make_toast', 72.0, 76.0, 25], ['泛化', 'make_toast (rand.)', 80.0, 84.0, 25],
    ['泛化', 'arrange_largest_number', 96.0, 97.6, 25], ['泛化', 'arrange_largest_number (rand.)', 76.0, 85.0, 25],
    ['泛化', 'sort_nesting_dolls_by_size', 80.0, 80.0, 25], ['泛化', 'sort_nesting_dolls_by_size (rand.)', 68.0, 68.0, 25],
    ['泛化', 'store_laptop_and_headphones', 72.0, 78.4, 25], ['泛化', 'store_laptop_and_headphones (rand.)', 64.0, 72.0, 25],
    ['泛化', 'stack_blocks', 88.0, 89.8, 25], ['泛化', 'stack_blocks (rand.)', 92.0, 93.2, 25],
    ['记忆', 'cover_blocks', 100, 100, 50], ['记忆', 'match_and_pick_from_conveyor', 90, 90, 50],
    ['记忆', 'swap_blocks', 98, 98, 50], ['记忆', 'swap_T', 92, 92, 50], ['记忆', 'press_by_number', 100, 100, 50],
    ['记忆', 'imitate_sorting_sequence', 76, 81.4, 50],
    ['精度', 'fasten_screws', 98, 99, 50], ['精度', 'plug_in_charger', 94, 94, 50], ['精度', 'insert_tubes', 90, 93.6, 50],
    ['精度', 'pour_balls_into_vase', 90, 90, 50], ['精度', 'play_Xylophone', 96, 96, 50], ['精度', 'deposit_coin', 88, 88.8, 50],
    ['精度', 'insert_key', 82, 84.7, 50], ['精度', 'build_tower', 80, 83.6, 50],
    ['长程', 'fill_pen_holder', 44, 64.8, 50], ['长程', 'classify_objects', 90, 93.5, 50],
    ['长程', 'put_bottles_into_dustbin', 80, 86.8, 50], ['长程', 'play_tic_tac_toe', 88, 97, 50],
    ['长程', 'fill_egg_holder', 40, 61.3, 50], ['长程', 'organize_table', 30, 76.5, 50],
    ['长程', 'make_kong', 100, 100, 50], ['长程', 'play_stacking_toy', 72, 85.8, 50],
    ['开放', 'align_blocks', 98, 98, 50], ['开放', 'general_pickup', 78, 78, 50], ['开放', 'solve_equation', 86, 86, 50],
    ['开放', 'stack_blocks_by_language', 98, 98.4, 50], ['开放', 'classify_objects_by_language', 80, 85.6, 50],
    ['开放', 'pick_from_conveyor_by_image', 70, 70, 50], ['开放', 'store_tools_in_toolbox', 56, 87, 50],
    ['开放', 'pour_by_language', 100, 100, 50]
  ];
  var GCOL = { '泛化': 'var(--p1)', '记忆': 'var(--p3)', '精度': 'var(--p2)', '长程': 'var(--p4)', '开放': 'var(--muted)' };
  var bMode = 'five';

  function kindCol(k) { return k === 'code' ? 'var(--p2)' : k === 'agent' ? 'var(--p1)' : 'var(--p3)'; }
  function kindLab(k) { return k === 'code' ? '冻结代码（0 次调用）' : k === 'agent' ? '智能体（测试时调大模型）' : '模型（测试时跑网络）'; }

  function drawBoard() {
    var svg = document.getElementById('board-svg');
    if (!svg) return;
    clear(svg);
    var tip = document.getElementById('board-tip');
    var wrap = svg.parentElement;
    var out = document.getElementById('board-out');
    if (tip) tip.hidden = true;

    if (bMode === 'five' || bMode === 'four') {
      var W = 720, L = 150, R = 60, T = 30, rowH = 28, B = 34;
      var rows = BOARD.map(function (d) {
        var v = bMode === 'five' ? d.g.reduce(function (a, b) { return a + b; }, 0) / 5 : (d.g[0] + d.g[1] + d.g[2] + d.g[3]) / 4;
        return { d: d, v: v };
      }).sort(function (a, b) { return b.v - a.v; });
      var H = T + rows.length * rowH + B;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var X = function (v) { return L + (W - L - R) * v / 100; };
      [0, 20, 40, 60, 80, 100].forEach(function (v) {
        el('line', { x1: X(v), x2: X(v), y1: T - 6, y2: H - B, 'class': 'viz-grid' }, svg);
        el('text', { x: X(v), y: H - B + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, v);
      });
      var lx = L;
      ['agent', 'model', 'code'].forEach(function (k) {
        el('rect', { x: lx, y: T - 22, width: 10, height: 10, rx: 1.5, fill: kindCol(k), opacity: 0.85 }, svg);
        el('text', { x: lx + 14, y: T - 13, 'class': 'viz-tick', style: 'fill:var(--fg)' }, svg, kindLab(k));
        lx += 14 + kindLab(k).length * 11.2 + 22;
      });
      rows.forEach(function (r, i) {
        var d = r.d, y = T + i * rowH + rowH / 2;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', { x: 0, y: y - rowH / 2, width: W, height: rowH, fill: 'transparent' }, g);
        el('text', { x: L - 10, y: y + 4, 'text-anchor': 'end', 'class': d.k === 'code' ? 'viz-lab' : 'viz-tick', style: 'fill:' + (d.k === 'code' ? 'var(--p2)' : 'var(--fg)') }, g, d.n);
        el('rect', { x: L, y: y - 7, width: Math.max(2, X(r.v) - L), height: 14, rx: 1.5, fill: kindCol(d.k), opacity: d.k === 'code' ? 0.9 : 0.72 }, g);
        el('text', { x: X(r.v) + 6, y: y + 4, 'class': 'viz-tick', style: d.k === 'code' ? 'fill:var(--p2);font-weight:600' : 'fill:var(--fg)' }, g, fmt(r.v, 2));
        g.onmousemove = g.onclick = function (ev) {
          var rr = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title"><i style="background:' + kindCol(d.k) + '"></i>' + d.n + '</div>' +
            '<div class="tip-val">' + GN.map(function (n, j) { return n + ' ' + fmt(d.g[j]); }).join(' · ') + '</div>' +
            '<div class="tip-sub">表 5 写的总分 ' + fmt(d.s) + ' / SR ' + fmt(d.sr) + '%（差 +' + fmt(d.s - d.sr) + '）；五组平均 ' + fmt(d.g.reduce(function (a, b) { return a + b; }, 0) / 5, 2) + '，不含开放 ' + fmt((d.g[0] + d.g[1] + d.g[2] + d.g[3]) / 4, 2) + '</div>' +
            '<div class="tip-sub">' + kindLab(d.k) + '（按图 2b 的标记）</div>';
          placeTip(tip, wrap, ev.clientX - rr.left, ev.clientY - rr.top);
        };
        g.onmouseleave = function () { if (tip) tip.hidden = true; };
      });
      if (out) {
        out.textContent = bMode === 'five'
          ? '论文口径：五个能力组等权平均（表 5，榜单数据取于 2026-11-03）。BennuFork 按五组一位小数复算是 86.36，按附录 D 逐任务复算是 86.35（SUBMISSION.md 亦写 86.35）。'
          : '不含开放：Agent 赛道 2026-11-14 起的平均分不计开放组（本站 WALL-OSS-0.5 页记录）。这时 WALL-OSS-1.0-lite 升至 48.05，排到 WorldScape-R²SI 之前；BennuFork 为 85.98（SUBMISSION.md 写 85.96）。';
      }
    } else if (bMode === 'gen') {
      // 泛化组 12 任务：Standard vs Random 哑铃图
      var Wg = 720, Lg = 216, Rg = 86, Tg = 30, rhg = 24, Bg = 34;
      var Hg = Tg + GEN_PAIRS.length * rhg + Bg;
      svg.setAttribute('viewBox', '0 0 ' + Wg + ' ' + Hg);
      var Xg = function (v) { return Lg + (Wg - Lg - Rg) * v / 100; };
      [0, 20, 40, 60, 80, 100].forEach(function (v) {
        el('line', { x1: Xg(v), x2: Xg(v), y1: Tg - 6, y2: Hg - Bg, 'class': 'viz-grid' }, svg);
        el('text', { x: Xg(v), y: Hg - Bg + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, v + '%');
      });
      el('text', { x: 10, y: Tg - 12, 'class': 'viz-tick' }, svg, '空心圆 = 标准（25 局） · 实心圆 = 随机化（25 局） · ★ 仓库拆出独立 cluttered 程序');

      GEN_PAIRS.forEach(function (d, i) {
        var y = Tg + i * rhg + rhg / 2;
        var diff = d.rSR - d.sSR;
        var col = diff >= 0 ? 'var(--p3)' : 'var(--p2)';
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', { x: 0, y: y - rhg / 2, width: Wg, height: rhg, fill: 'transparent' }, g);
        el('text', { x: Lg - 10, y: y + 4, 'text-anchor': 'end', 'class': 'viz-tick', style: 'fill:var(--fg)' }, g, d.t + (d.split ? ' ★' : ''));
        el('line', { x1: Xg(d.sSR), x2: Xg(d.rSR), y1: y, y2: y, stroke: col, 'stroke-width': 2.2, opacity: 0.8 }, g);
        el('circle', { cx: Xg(d.sSR), cy: y, r: 4.5, fill: 'var(--surface)', stroke: 'var(--p1)', 'stroke-width': 2 }, g);
        el('circle', { cx: Xg(d.rSR), cy: y, r: 4.5, fill: col }, g);
        el('text', { x: Wg - Rg + 10, y: y + 4, 'class': 'viz-tick', style: 'fill:' + col + ';font-weight:600' }, g, (diff > 0 ? '+' : '') + diff + ' pp');
        g.onmousemove = g.onclick = function (ev) {
          var rr = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title">' + d.t + (d.split ? '（仓库拆成 clean/cluttered）' : '') + '</div>' +
            '<div class="tip-val">标准 SR ' + d.sSR + '%（Score ' + fmt(d.sSc) + '）→ 随机 SR ' + d.rSR + '%（Score ' + fmt(d.rSc) + '）</div>' +
            '<div class="tip-sub">随机化变化：SR ' + (diff > 0 ? '+' : '') + diff + ' pp，Score ' + (d.rSc - d.sSc > 0 ? '+' : '') + fmt(d.rSc - d.sSc) + '（每半仅 25 局，1 局 = 4 pp）</div>';
          placeTip(tip, wrap, ev.clientX - rr.left, ev.clientY - rr.top);
        };
        g.onmouseleave = function () { if (tip) tip.hidden = true; };
      });
      if (out) out.textContent = '12 个泛化任务拆解（每半 25 局，1 局 = 4 pp）：平均标准 SR 74.00% → 随机 68.33%（−5.67 pp）。最大掉分集中在排最大数（−20 pp）与挂杯子（−16 pp）；标 ★ 的三项在仓库 capability_memory.json 中均拆出了独立 cluttered 程序（读者注 2）。';
    } else {
      var order = ['泛化', '精度', '长程', '记忆', '开放'];
      var rowsT = TASKS.slice().sort(function (a, b) {
        var ga = order.indexOf(a[0]), gb = order.indexOf(b[0]);
        return ga !== gb ? ga - gb : b[2] - a[2];
      });
      var W3 = 720, L3 = 240, R3 = 20, T3 = 30, rh = 13.5, B3 = 34;
      var H3 = T3 + rowsT.length * rh + B3;
      svg.setAttribute('viewBox', '0 0 ' + W3 + ' ' + H3);
      var X3 = function (v) { return L3 + (W3 - L3 - R3) * v / 100; };
      [0, 20, 40, 60, 80, 100].forEach(function (v) {
        el('line', { x1: X3(v), x2: X3(v), y1: T3 - 6, y2: H3 - B3, 'class': 'viz-grid' }, svg);
        el('text', { x: X3(v), y: H3 - B3 + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, v + '%');
      });
      el('text', { x: L3, y: T3 - 14, 'class': 'viz-tick' }, svg, '实心点 = 成功率（黑线为 95% Wilson 区间）· 空心点 = 进度分 Score');
      var prevG = null;
      rowsT.forEach(function (t, i) {
        var y = T3 + i * rh + rh / 2;
        var k = Math.round(t[2] / 100 * t[4]);
        var ci = wilson(k, t[4]);
        var col = GCOL[t[0]];
        if (t[0] !== prevG) {
          el('line', { x1: 8, x2: W3 - R3, y1: y - rh / 2, y2: y - rh / 2, stroke: 'var(--line)', 'stroke-width': 1 }, svg);
          el('text', { x: 10, y: y + 4, 'class': 'viz-tick', style: 'fill:' + col + ';font-weight:600' }, svg, t[0]);
          prevG = t[0];
        }
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', { x: 0, y: y - rh / 2, width: W3, height: rh, fill: 'transparent' }, g);
        el('text', { x: L3 - 8, y: y + 3.5, 'text-anchor': 'end', 'class': 'viz-tick', style: 'font-size:10.5px;fill:var(--fg)' }, g, t[1]);
        el('line', { x1: X3(ci[0]), x2: X3(ci[1]), y1: y, y2: y, stroke: 'var(--fg)', 'stroke-width': 1.1, opacity: 0.7 }, g);
        el('circle', { cx: X3(t[3]), cy: y, r: 3.2, fill: 'var(--surface)', stroke: col, 'stroke-width': 1.4 }, g);
        el('circle', { cx: X3(t[2]), cy: y, r: 3.4, fill: col }, g);
        g.onmousemove = g.onclick = function (ev) {
          var rr = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title"><i style="background:' + col + '"></i>' + t[1] + '</div>' +
            '<div class="tip-val">成功率 ' + fmt(t[2]) + '%（' + k + '/' + t[4] + '）· Score ' + fmt(t[3]) + '</div>' +
            '<div class="tip-sub">95% Wilson 区间 [' + fmt(ci[0]) + '%, ' + fmt(ci[1]) + '%]，宽 ' + fmt(ci[1] - ci[0]) + ' 个百分点</div>';
          placeTip(tip, wrap, ev.clientX - rr.left, ev.clientY - rr.top);
        };
        g.onmouseleave = function () { if (tip) tip.hidden = true; };
      });
      if (out) out.textContent = '附录 D 的 54 个变体（seed 2，每布局一回合）：泛化组每变体 25 回合，80% 时 95% 区间宽约 30 pp（61%–91%）；独立任务 50 回合时宽约 22 pp（67%–89%）。长程组进度分比成功率高 15.2 分（organize_table 30% vs 76.5）。';
    }
  }

  function init() {
    segInit('gate-mode', function (v) { gMode = v; drawGate(); });
    segInit('gate-rule', function (v) { gRule = v; drawGate(); });
    segInit('depth-mode', function (v) { dMode = v; drawDepth(); });
    segInit('board-mode', function (v) { bMode = v; drawBoard(); });
    initGateSim();
    drawGate();
    drawDepth();
    drawBoard();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
