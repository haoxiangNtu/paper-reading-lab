// B-IPC 精读页的交互图。
// 图 7 重画：B-IPC 两条曲线是从 arXiv PDF 第 10 页矢量路径读出的（用表 5 的 CGQIPC 单场景那一行标定对数刻度，残差 < 0.025 个绘图单位）；
// CGQIPC 和 libuipc 的点直接取自附录 A 的表 5、表 6。
// 图 14 式的 refill / lockstep 对比是玩具模拟，牛顿迭代次数按页面上给的分布随机抽取，不是论文数据。
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function clear(svg) { while (svg.firstChild) svg.removeChild(svg.firstChild); }
  function fmtInt(v) { return Math.round(v).toLocaleString('en-US'); }
  function segInit(id, cb) {
    var seg = document.getElementById(id); if (!seg) return;
    seg.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      cb(b.getAttribute('data-v'));
    });
  }

  // ---------------- 图 7 重画 ----------------
  // B-IPC：B = 1, 2, 4, …（矢量读数，四舍五入到整数）
  var F7 = {
    block: {
      refill: [284, 541, 1000, 1395, 2345, 4112, 7105, 9990, 16469, 22779, 29172, 33663, 35859, 33834, 31528],
      lock: [260, 503, 879, 1238, 1998, 3422, 5537, 7252, 11767, 16391, 21413, 26031, 29567, 29212, 28010],
      best: 35862, bestB: 4096, cgBest: 4294, cgLab: '16×32', libBest: 4369
    },
    cloth: {
      refill: [285, 394, 723, 1121, 1684, 2749, 4286, 6191, 9044, 11792, 13529, 14927, 14276, 13311],
      lock: [254, 378, 628, 797, 1067, 1552, 2194, 2770, 4571, 6155, 7737, 8967, 9107, 9054],
      best: 14960, bestB: 2048, cgBest: 1495, cgLab: '16×8', libBest: 2056
    },
    franka: {
      refill: [102, 184, 312, 551, 832, 1349, 1879, 2607, 3908, 5047, 6298, 6541],
      lock: [99, 175, 288, 452, 674, 1072, 1470, 1808, 2794, 3746, 4782, 5204],
      best: 6562, bestB: 2048, cgBest: 1356, cgLab: '16×16', libBest: null,
      grown: [4096, 5326] // 附录 I：5,264–5,389 两次的中点
    }
  };
  // 表 5：CGQIPC，行 = 进程数 P，列 K = 1, 2, 4, …；null = oom / fault
  var T5 = {
    block: { 1: [217, 388, 658, 1009, 1486, 2011, 2598, 2745, 2575, 2177, 1719], 2: [358, 631, 975, 1588, 2301, 2917, 3356, 3267, 2732, 2379], 4: [591, 957, 1549, 2481, 3220, 3724, 3893, 3536, 3027, 2463], 8: [798, 1360, 2259, 3258, 3890, 4197, 4079, 3658, 3027], 16: [917, 1584, 2493, 3518, 4109, 4294, 4084, 3647, 2964], 24: [912, 1554, 2466, 3528, 4070, 4252, 4037, 3615], 32: [889, 1515, 2412, 3485, 4011, 4190, 4002] },
    cloth: { 1: [229, 330, 473, 582, 549, 537, 516, 442, 372], 2: [292, 553, 748, 734, 760, 685, 589, 491], 4: [511, 867, 944, 1113, 986, 831], 8: [756, 1060, 1260, 1398, null], 16: [859, 1237, 1421, 1495, 1179, 896], 24: [865, 1247, 1490, 1467, 1160, 891], 32: [840, 1246, 1453, 1444, 1146, 892] },
    franka: { 1: [147, 232, 407, 533, 719, 842, 864, 715, 591], 2: [220, 356, 561, 750, 954, 1034, 1029, 830, 667], 4: [346, 554, 868, 1050, 1200, 1248, 1101, 907], 8: [452, 740, 1039, 1259, 1308, 1297, 1122, 909], 16: [472, 766, 1122, 1293, 1356, 1280, 1110, 905], 24: [459, 724, 1079, 1252, 1310, 1269, 1114], 32: [436, 696, 1058, 1289, 1291] }
  };
  // 表 6：libuipc（只有两种压板），不含“1 (4 worlds)”那一行
  var T6 = {
    block: { 1: [137, 243, 373, 523, 775, 1156, 1622, 1908, 1777, 1573, 1210], 2: [245, 393, 580, 858, 1301, 1849, 2352, 2476, 2111, 1715], 4: [404, 609, 932, 1466, 2077, 2743, 3106, 2886, 2348, 1801], 8: [625, 1015, 1598, 2341, 3137, 3751, 3665, 3101, 2449], 16: [934, 1541, 2471, 3429, 4157, 4369] },
    cloth: { 1: [135, 242, 385, 613, 735, 907, 1018, 1025, 1024, 899, 839], 2: [246, 403, 649, 856, 1117, 1222, 1246, 1201, 1054, 953], 4: [418, 700, 897, 1292, 1489, 1495, 1359, 1192, 1077], 8: [723, 1024, 1374, 1736, 1799, 1613, 1362], 16: [983, 1501, 1823, 2056, 1902] }
  };
  var f7State = { scene: 'block', show: { refill: true, lock: true, cg1: true, mps: true, lib: false } };

  function f7Draw() {
    var svg = document.getElementById('f7-svg'); if (!svg) return;
    clear(svg);
    var S = F7[f7State.scene];
    var W = 680, H = 360, L = 58, R = 18, T = 16, B = 44;
    var xmin = 0, xmax = 14, ymin = Math.log10(80), ymax = Math.log10(50000);
    var X = function (b) { return L + (W - L - R) * (Math.log2(b) - xmin) / (xmax - xmin); };
    var Y = function (v) { return T + (H - T - B) * (1 - (Math.log10(v) - ymin) / (ymax - ymin)); };
    [100, 300, 1000, 3000, 10000, 30000].forEach(function (v) {
      el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), 'class': 'viz-grid' }, svg);
      el('text', { x: L - 7, y: Y(v) + 4, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, v >= 1000 ? (v / 1000) + 'K' : String(v));
    });
    [1, 4, 16, 64, 256, 1024, 4096, 16384].forEach(function (b) {
      el('line', { x1: X(b), x2: X(b), y1: T, y2: H - B, 'class': 'viz-grid' }, svg);
      el('text', { x: X(b), y: H - B + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, b >= 1024 ? (b / 1024) + 'K' : String(b));
    });
    el('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle', 'class': 'viz-lab' }, svg, '批大小 B（显存里同时驻留的环境总数，对数轴）');
    el('text', { x: 12, y: T + 4, 'class': 'viz-tick' }, svg, '环境步 / 秒');
    var pts = [];
    function line(arr, color, dash, w, name) {
      var d = '';
      arr.forEach(function (v, i) { if (v == null) return; d += (d ? 'L' : 'M') + X(Math.pow(2, i)).toFixed(1) + ',' + Y(v).toFixed(1); pts.push({ b: Math.pow(2, i), v: v, name: name }); });
      el('path', { d: d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-dasharray': dash || 'none' }, svg);
      arr.forEach(function (v, i) { if (v != null) el('circle', { cx: X(Math.pow(2, i)), cy: Y(v), r: 2.6, fill: color }, svg); });
    }
    function squares(tab, color, name, filled) {
      Object.keys(tab).forEach(function (P) {
        if (P === '1') return;
        tab[P].forEach(function (v, i) {
          if (v == null) return;
          var b = (+P) * Math.pow(2, i);
          el('rect', { x: X(b) - 3.2, y: Y(v) - 3.2, width: 6.4, height: 6.4, fill: filled ? color : 'none', stroke: color, 'stroke-width': 1.2, opacity: 0.85 }, svg);
          pts.push({ b: b, v: v, name: name + ' ' + P + '×' + Math.pow(2, i) });
        });
      });
    }
    var sh = f7State.show;
    if (sh.mps) squares(T5[f7State.scene], 'var(--muted)', 'CGQIPC MPS', true);
    if (sh.lib && T6[f7State.scene]) {
      squares(T6[f7State.scene], 'var(--p5)', 'libuipc MPS', false);
      line(T6[f7State.scene][1], 'var(--p5)', '2 3', 1.4, 'libuipc 单场景');
    }
    if (sh.cg1) line(T5[f7State.scene][1], 'var(--p2)', null, 2, 'CGQIPC 单场景');
    if (sh.lock) line(S.lock, 'var(--p3)', '6 4', 2, 'B-IPC lockstep');
    if (sh.refill) line(S.refill, 'var(--p1)', null, 2.6, 'B-IPC refill');
    if (S.grown && sh.refill) {
      el('circle', { cx: X(S.grown[0]), cy: Y(S.grown[1]), r: 4.5, fill: 'none', stroke: 'var(--p1)', 'stroke-width': 1.6 }, svg);
      el('text', { x: X(S.grown[0]) + 7, y: Y(S.grown[1]) + 14, 'class': 'viz-tick' }, svg, '4096：预设容量放不下，用增长容量');
      pts.push({ b: S.grown[0], v: S.grown[1], name: 'B-IPC refill（增长容量）' });
    }
    // 最好配置之间的倍数
    var xb = X(S.bestB) + 10;
    el('line', { x1: xb, x2: xb, y1: Y(S.best), y2: Y(S.cgBest), stroke: 'var(--fg)', 'stroke-width': 1.2 }, svg);
    el('text', { x: xb + 5, y: (Y(S.best) + Y(S.cgBest)) / 2 + 4, 'class': 'viz-lab' }, svg, (S.best / S.cgBest).toFixed(1) + '×');
    // 悬停读数
    var hl = el('circle', { r: 6, fill: 'none', stroke: 'var(--fg)', 'stroke-width': 1.5, visibility: 'hidden' }, svg);
    var out = document.getElementById('f7-out');
    function idle() {
      out.textContent = '最好配置：B-IPC ' + fmtInt(S.best) + '（B = ' + S.bestB + '，表 3），CGQIPC ' + fmtInt(S.cgBest) + '（' + S.cgLab + '）' +
        (S.libBest ? '，libuipc ' + fmtInt(S.libBest) + '（16×' + (f7State.scene === 'block' ? 32 : 8) + '）' : '，libuipc 未移植') +
        '。悬停或点击任一点看读数。';
    }
    idle();
    svg.onmousemove = svg.onclick = function (ev) {
      var r = svg.getBoundingClientRect(), sx = (ev.clientX - r.left) * W / r.width, sy = (ev.clientY - r.top) * H / r.height;
      var best = null, bd = 1e9;
      pts.forEach(function (p) { var dx = X(p.b) - sx, dy = Y(p.v) - sy, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = p; } });
      if (!best || bd > 400) { hl.setAttribute('visibility', 'hidden'); idle(); return; }
      hl.setAttribute('cx', X(best.b)); hl.setAttribute('cy', Y(best.v)); hl.setAttribute('visibility', 'visible');
      out.textContent = best.name + '：B = ' + best.b + '，' + fmtInt(best.v) + ' 环境步/秒' + (/B-IPC/.test(best.name) && !/增长/.test(best.name) ? '（矢量读数）' : /增长/.test(best.name) ? '（附录 I，两次 5,264–5,389）' : '（表 ' + (/libuipc/.test(best.name) ? 6 : 5) + '）');
    };
    svg.onmouseleave = function () { hl.setAttribute('visibility', 'hidden'); idle(); };
  }
  function f7Init() {
    if (!document.getElementById('f7-svg')) return;
    segInit('f7-scene', function (v) { f7State.scene = v; f7Draw(); });
    document.querySelectorAll('#w-f7 input[type=checkbox]').forEach(function (c) {
      c.addEventListener('change', function () { f7State.show[c.getAttribute('data-k')] = c.checked; f7Draw(); });
    });
    f7Draw();
  }

  // ---------------- refill 与 lockstep 玩具 ----------------
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var FIG1 = [0, 0, 885, 249, 398, 248, 268]; // 图 1：t = 4 s 时 2,048 个环境的牛顿次数
  var rf = { dist: 'geo', p2: 0.88, q: 0.38, n: 40, K: 24, f: 0.05, seed: 7 };
  function pmf() {
    var p;
    if (rf.dist === 'fig1') { p = FIG1.map(function (c) { return c / 2048; }); return p; }
    var cap = 1024; p = new Array(cap + 1).fill(0); p[2] = rf.p2;
    for (var j = 3; j <= cap; j++) p[j] = (1 - rf.p2) * (1 - rf.q) * Math.pow(rf.q, j - 3);
    var s = p.reduce(function (a, b) { return a + b; }, 0); p[cap] += 1 - s;
    return p;
  }
  function sampler(p, rnd) {
    var cdf = [], s = 0; p.forEach(function (v) { s += v; cdf.push(s); });
    return function () { var u = rnd() * s; for (var i = 0; i < cdf.length; i++) if (u < cdf[i]) return i; return cdf.length - 1; };
  }
  function rhoOf(p, Bn) {
    var F = 0, Em = 0, mean = 0, cdf = [];
    p.forEach(function (v, i) { F += v; cdf.push(F); mean += v * i; });
    for (var k = 1; k < p.length; k++) Em += 1 - Math.pow(Math.min(cdf[k - 1], 1), Bn);
    return { rho: Em / mean, emax: Em, mean: mean };
  }
  function simulate() {
    var p = pmf(), rnd = mulberry32(rf.seed * 7919 + 13), draw = sampler(p, rnd);
    var N = [], e, k;
    for (e = 0; e < rf.n; e++) { N.push([]); for (k = 0; k < rf.K; k++) N[e].push(draw()); }
    // lockstep：每步所有环境一起开始，等最慢的
    var lock = []; for (e = 0; e < rf.n; e++) lock.push([]);
    var costL = 0, roundsL = 0;
    for (k = 0; k < rf.K; k++) {
      var m = 0; for (e = 0; e < rf.n; e++) m = Math.max(m, N[e][k]);
      for (var r = 0; r < m; r++) {
        var act = 0;
        for (e = 0; e < rf.n; e++) { var st = r === 0 ? 2 : (r < N[e][k] ? 1 : 0); if (st) act++; lock[e].push(st ? st + (k % 2 ? 10 : 0) : 0); }
        costL += rf.f + (1 - rf.f) * act / rf.n; roundsL++;
      }
    }
    // refill：做完一步，下一轮就开始下一步
    var tot = N.map(function (row) { return row.reduce(function (a, b) { return a + b; }, 0); });
    var roundsR = Math.max.apply(null, tot), refill = [], costR = 0;
    for (e = 0; e < rf.n; e++) {
      var row = [];
      for (k = 0; k < rf.K; k++) for (var j = 0; j < N[e][k]; j++) row.push((j === 0 ? 2 : 1) + (k % 2 ? 10 : 0));
      while (row.length < roundsR) row.push(0);
      refill.push(row);
    }
    for (var rr = 0; rr < roundsR; rr++) { var a2 = 0; for (e = 0; e < rf.n; e++) if (rr < tot[e]) a2++; costR += rf.f + (1 - rf.f) * a2 / rf.n; }
    var work = tot.reduce(function (a, b) { return a + b; }, 0);
    return { lock: lock, refill: refill, roundsL: roundsL, roundsR: roundsR, costL: costL, costR: costR, work: work, p: p };
  }
  function raster(svg, rows, maxRounds, title) {
    clear(svg);
    var W = 680, n = rows.length, cell = Math.max(2, Math.min(5, Math.floor(200 / n)));
    var L = 34, T = 22, H = T + n * cell + 26, cw = (W - L - 12) / maxRounds;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    el('text', { x: L, y: 14, 'class': 'viz-lab' }, svg, title);
    var colors = { 2: 'var(--p1)', 1: 'var(--p1b)', 12: 'var(--p4)', 11: 'var(--p4b)', 0: 'var(--wait)' };
    rows.forEach(function (row, e) {
      var start = 0;
      for (var i = 1; i <= row.length; i++) {
        if (i === row.length || row[i] !== row[start] || row[start] === 2 || row[start] === 12) {
          el('rect', { x: (L + start * cw).toFixed(2), y: T + e * cell, width: Math.max(0.6, (i - start) * cw - 0.15).toFixed(2), height: cell - 0.4, fill: colors[row[start]] }, svg);
          start = i;
        }
      }
    });
    el('text', { x: L - 6, y: T + 8, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, '0');
    el('text', { x: L - 6, y: T + n * cell, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, String(n - 1));
    for (var t = 0; t <= maxRounds; t += maxRounds > 200 ? 50 : 25) el('text', { x: L + t * cw, y: H - 6, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, String(t));
  }
  function rhoPlot(p) {
    var svg = document.getElementById('rf-rho'); if (!svg) return;
    clear(svg);
    var W = 680, H = 230, L = 52, R = 18, T = 14, B = 40;
    var X = function (b) { return L + (W - L - R) * Math.log2(b) / 14; };
    var ymax = 10, Y = function (v) { return T + (H - T - B) * (1 - (v - 1) / (ymax - 1)); };
    [1, 2, 4, 6, 8, 10].forEach(function (v) {
      el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), 'class': 'viz-grid' }, svg);
      el('text', { x: L - 7, y: Y(v) + 4, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, String(v));
    });
    [1, 4, 16, 64, 256, 1024, 4096, 16384].forEach(function (b) {
      el('text', { x: X(b), y: H - B + 16, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, b >= 1024 ? (b / 1024) + 'K' : String(b));
    });
    el('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', 'class': 'viz-lab' }, svg, '批大小 B（对数轴）');
    el('text', { x: 8, y: T + 4, 'class': 'viz-tick' }, svg, 'ρ');
    var d = '';
    for (var i = 0; i <= 140; i++) { var b = Math.pow(2, i / 10), r = rhoOf(p, b).rho; d += (i ? 'L' : 'M') + X(b).toFixed(1) + ',' + Y(Math.min(r, ymax)).toFixed(1); }
    el('path', { d: d, fill: 'none', stroke: 'var(--p1)', 'stroke-width': 2.4 }, svg);
    // 论文给出的 B★ 处 ρ（式 (4)，第 5.5 节）
    [['块压缩', 4096, 4.1], ['布料压缩', 2048, 8.4], ['Franka 折布', 2048, 3.1]].forEach(function (q, j) {
      el('rect', { x: X(q[1]) - 4, y: Y(q[2]) - 4, width: 8, height: 8, fill: 'var(--p2)' }, svg);
      el('text', { x: X(q[1]) - 8, y: Y(q[2]) + [-8, 4, 14][j], 'text-anchor': 'end', 'class': 'viz-tick' }, svg, q[0] + ' ' + q[2]);
    });
    var rB = rhoOf(p, rf.n);
    el('circle', { cx: X(rf.n), cy: Y(Math.min(rB.rho, ymax)), r: 4.5, fill: 'var(--p4)' }, svg);
  }
  function rfDraw() {
    var s = simulate(), maxR = Math.max(s.roundsL, s.roundsR);
    raster(document.getElementById('rf-lock'), s.lock, maxR, '(a) lockstep：每步等最慢的环境，' + s.roundsL + ' 轮');
    raster(document.getElementById('rf-refill'), s.refill, maxR, '(b) refill：做完就进下一步，' + s.roundsR + ' 轮');
    rhoPlot(s.p);
    var r = rhoOf(s.p, rf.n), r4 = rhoOf(s.p, 4096);
    document.getElementById('rf-out').textContent =
      '分布均值 E[N] = ' + r.mean.toFixed(2) + ' 次/步；ρ(' + rf.n + ') = ' + r.rho.toFixed(2) + '，ρ(4096) = ' + r4.rho.toFixed(2) +
      '。这一窗：轮数比 ' + (s.roundsL / s.roundsR).toFixed(2) + '×；按“每轮代价 = f + (1 − f) × 在算的比例”估的耗时比 ' + (s.costL / s.costR).toFixed(2) + '×（f = ' + rf.f.toFixed(2) + '）。';
  }
  function rfInit() {
    if (!document.getElementById('rf-lock')) return;
    function bind(id, key, fmt) {
      var i = document.getElementById(id), o = document.getElementById(id + '-o');
      if (!i) return;
      i.addEventListener('input', function () { rf[key] = +i.value; if (o) o.textContent = fmt(rf[key]); rfDraw(); });
    }
    bind('rf-p2', 'p2', function (v) { return v.toFixed(2); });
    bind('rf-q', 'q', function (v) { return v.toFixed(2); });
    bind('rf-n', 'n', function (v) { return String(v); });
    bind('rf-k', 'K', function (v) { return String(v); });
    bind('rf-f', 'f', function (v) { return v.toFixed(2); });
    segInit('rf-dist', function (v) {
      rf.dist = v;
      document.querySelectorAll('#w-rf .geo-only').forEach(function (x) { x.style.opacity = v === 'geo' ? '' : '0.4'; x.querySelector('input').disabled = v !== 'geo'; });
      rfDraw();
    });
    var re = document.getElementById('rf-re');
    if (re) re.addEventListener('click', function () { rf.seed++; rfDraw(); });
    rfDraw();
  }

  function init() { f7Init(); rfInit(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
