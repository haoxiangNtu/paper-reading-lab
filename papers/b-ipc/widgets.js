// B-IPC 精读页交互图表、调度动画、主题切换与目录定位。
// 图 7 重绘：B-IPC 两条曲线按 arXiv PDF 第 10 页矢量路径提取，经表 5 单场景行标定对数刻度（最大残差 < 0.025）；
// CGQIPC 与 libuipc 数据点直接取自附录 A 表 5、表 6。
// refill / lockstep 交互演示为合成分布模拟，用于展示调度与尾部开销机制，非论文实测轨迹。
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    if (attrs) {
      for (var k in attrs) e.setAttribute(k, attrs[k]);
    }
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }
  function fmtInt(v) {
    return Math.round(v).toLocaleString('en-US');
  }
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

  // ---------------- 主题切换（浅色纸感 / 深色暖灰） ----------------
  function themeInit() {
    var btn = document.getElementById('theme-btn');
    if (!btn) return;
    var root = document.documentElement;
    function effectiveDark() {
      var t = root.getAttribute('data-theme');
      if (t === 'dark') return true;
      if (t === 'light') return false;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    function syncLabel() {
      var dark = effectiveDark();
      btn.textContent = dark ? '切换浅色' : '切换深色';
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
    try {
      var saved = localStorage.getItem('prl-theme');
      if (saved === 'light' || saved === 'dark') root.setAttribute('data-theme', saved);
    } catch (e) {}
    syncLabel();
    btn.addEventListener('click', function () {
      var next = effectiveDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('prl-theme', next); } catch (e) {}
      syncLabel();
    });
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', syncLabel);
    }
  }

  // ---------------- 宽屏侧栏目录当前节高亮 ----------------
  function tocSpyInit() {
    var toc = document.getElementById('toc');
    if (!toc || !('IntersectionObserver' in window)) return;
    var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    var items = [];
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var target = document.getElementById(id);
      if (target) items.push({ a: a, el: target });
    });
    if (!items.length) return;
    function setActive(a) {
      links.forEach(function (x) { x.classList.toggle('is-active', x === a); });
    }
    var visible = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) visible.set(en.target, en.boundingClientRect.top);
        else visible.delete(en.target);
      });
      if (visible.size) {
        var best = null, bestTop = 1e9;
        items.forEach(function (it) {
          if (visible.has(it.el)) {
            var top = Math.abs(visible.get(it.el));
            if (top < bestTop) { bestTop = top; best = it.a; }
          }
        });
        if (best) setActive(best);
      }
    }, { rootMargin: '-8% 0px -72% 0px', threshold: 0 });
    items.forEach(function (it) { io.observe(it.el); });
  }

  // ---------------- 图 7 重绘：吞吐 vs 批大小 ----------------
  var F7 = {
    block: {
      label: '块压缩',
      refill: [284, 541, 1000, 1395, 2345, 4112, 7105, 9990, 16469, 22779, 29172, 33663, 35859, 33834, 31528],
      lock: [260, 503, 879, 1238, 1998, 3422, 5537, 7252, 11767, 16391, 21413, 26031, 29567, 29212, 28010],
      best: 35862, bestB: 4096, cgBest: 4294, cgLab: '16×32', libBest: 4369, libLab: '16×32'
    },
    cloth: {
      label: '布料压缩',
      refill: [285, 394, 723, 1121, 1684, 2749, 4286, 6191, 9044, 11792, 13529, 14927, 14276, 13311],
      lock: [254, 378, 628, 797, 1067, 1552, 2194, 2770, 4571, 6155, 7737, 8967, 9107, 9054],
      best: 14960, bestB: 2048, cgBest: 1495, cgLab: '16×8', libBest: 2056, libLab: '16×8'
    },
    franka: {
      label: 'Franka 折布',
      refill: [102, 184, 312, 551, 832, 1349, 1879, 2607, 3908, 5047, 6298, 6541],
      lock: [99, 175, 288, 452, 674, 1072, 1470, 1808, 2794, 3746, 4782, 5204],
      best: 6562, bestB: 2048, cgBest: 1356, cgLab: '16×16', libBest: null, libLab: null,
      grown: [4096, 5326]
    }
  };
  var T5 = {
    block: { 1: [217, 388, 658, 1009, 1486, 2011, 2598, 2745, 2575, 2177, 1719], 2: [358, 631, 975, 1588, 2301, 2917, 3356, 3267, 2732, 2379], 4: [591, 957, 1549, 2481, 3220, 3724, 3893, 3536, 3027, 2463], 8: [798, 1360, 2259, 3258, 3890, 4197, 4079, 3658, 3027], 16: [917, 1584, 2493, 3518, 4109, 4294, 4084, 3647, 2964], 24: [912, 1554, 2466, 3528, 4070, 4252, 4037, 3615], 32: [889, 1515, 2412, 3485, 4011, 4190, 4002] },
    cloth: { 1: [229, 330, 473, 582, 549, 537, 516, 442, 372], 2: [292, 553, 748, 734, 760, 685, 589, 491], 4: [511, 867, 944, 1113, 986, 831], 8: [756, 1060, 1260, 1398, null], 16: [859, 1237, 1421, 1495, 1179, 896], 24: [865, 1247, 1490, 1467, 1160, 891], 32: [840, 1246, 1453, 1444, 1146, 892] },
    franka: { 1: [147, 232, 407, 533, 719, 842, 864, 715, 591], 2: [220, 356, 561, 750, 954, 1034, 1029, 830, 667], 4: [346, 554, 868, 1050, 1200, 1248, 1101, 907], 8: [452, 740, 1039, 1259, 1308, 1297, 1122, 909], 16: [472, 766, 1122, 1293, 1356, 1280, 1110, 905], 24: [459, 724, 1079, 1252, 1310, 1269, 1114], 32: [436, 696, 1058, 1289, 1291] }
  };
  var T6 = {
    block: { 1: [137, 243, 373, 523, 775, 1156, 1622, 1908, 1777, 1573, 1210], 2: [245, 393, 580, 858, 1301, 1849, 2352, 2476, 2111, 1715], 4: [404, 609, 932, 1466, 2077, 2743, 3106, 2886, 2348, 1801], 8: [625, 1015, 1598, 2341, 3137, 3751, 3665, 3101, 2449], 16: [934, 1541, 2471, 3429, 4157, 4369] },
    cloth: { 1: [135, 242, 385, 613, 735, 907, 1018, 1025, 1024, 899, 839], 2: [246, 403, 649, 856, 1117, 1222, 1246, 1201, 1054, 953], 4: [418, 700, 897, 1292, 1489, 1495, 1359, 1192, 1077], 8: [723, 1024, 1374, 1736, 1799, 1613, 1362], 16: [983, 1501, 1823, 2056, 1902] }
  };
  var f7State = { scene: 'block', show: { refill: true, lock: true, cg1: true, mps: true, lib: false } };

  function placeTip(tip, wrap, px, py) {
    if (!tip || !wrap) return;
    tip.hidden = false;
    var w = wrap.clientWidth, tw = tip.offsetWidth || 180, th = tip.offsetHeight || 48;
    var left = px + 14;
    if (left + tw > w - 8) left = px - tw - 14;
    if (left < 8) left = 8;
    var top = py - th - 10;
    if (top < 6) top = py + 14;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  function f7Draw() {
    var svg = document.getElementById('f7-svg');
    if (!svg) return;
    clear(svg);
    var tip = document.getElementById('f7-tip');
    var wrap = svg.parentElement;
    if (tip) tip.hidden = true;

    var S = F7[f7State.scene];
    var W = 720, H = 370, L = 58, R = 28, T = 26, B = 48;
    var xmin = 0, xmax = 14, ymin = Math.log10(80), ymax = Math.log10(55000);
    var X = function (b) { return L + (W - L - R) * (Math.log2(b) - xmin) / (xmax - xmin); };
    var Y = function (v) { return T + (H - T - B) * (1 - (Math.log10(v) - ymin) / (ymax - ymin)); };

    // 水平参考线（克制的杂志风格：只画水平网格 + 底部轴线）
    [100, 300, 1000, 3000, 10000, 30000].forEach(function (v) {
      el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), 'class': 'viz-grid' }, svg);
      el('text', { x: L - 9, y: Y(v) + 4, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, v >= 1000 ? (v / 1000) + 'k' : String(v));
    });
    el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, 'class': 'viz-axis' }, svg);

    [1, 4, 16, 64, 256, 1024, 4096, 16384].forEach(function (b) {
      el('line', { x1: X(b), x2: X(b), y1: H - B, y2: H - B + 5, 'class': 'viz-axis' }, svg);
      el('text', { x: X(b), y: H - B + 19, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, b >= 1024 ? (b / 1024) + 'k' : String(b));
    });
    el('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle', 'class': 'viz-lab' }, svg, '批大小 B（显存驻留环境总数，对数刻度）');
    el('text', { x: L, y: T - 10, 'class': 'viz-tick' }, svg, '严格完成环境步 / 秒（对数刻度）');

    var pts = [];
    function drawLine(arr, color, dash, w, name, src) {
      var d = '';
      arr.forEach(function (v, i) {
        if (v == null) return;
        var b = Math.pow(2, i);
        d += (d ? 'L' : 'M') + X(b).toFixed(1) + ',' + Y(v).toFixed(1);
        pts.push({ b: b, v: v, name: name, color: color, src: src });
      });
      el('path', { d: d, fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': dash || 'none' }, svg);
      arr.forEach(function (v, i) {
        if (v != null) el('circle', { cx: X(Math.pow(2, i)), cy: Y(v), r: 2.8, fill: 'var(--surface)', stroke: color, 'stroke-width': 1.6 }, svg);
      });
    }
    function drawSquares(tab, color, name, filled, src) {
      Object.keys(tab).forEach(function (P) {
        if (P === '1') return;
        tab[P].forEach(function (v, i) {
          if (v == null) return;
          var b = (+P) * Math.pow(2, i);
          el('rect', {
            x: X(b) - 3, y: Y(v) - 3, width: 6, height: 6, rx: 1,
            fill: filled ? color : 'var(--surface)', stroke: color, 'stroke-width': 1.1, opacity: filled ? 0.55 : 0.85
          }, svg);
          pts.push({ b: b, v: v, name: name + ' ' + P + '×' + Math.pow(2, i), color: color, src: src });
        });
      });
    }

    var sh = f7State.show;
    if (sh.mps) drawSquares(T5[f7State.scene], 'var(--muted)', 'CGQIPC MPS', true, '附录表 5');
    if (sh.lib && T6[f7State.scene]) {
      drawSquares(T6[f7State.scene], 'var(--p5)', 'libuipc MPS', false, '附录表 6');
      drawLine(T6[f7State.scene][1], 'var(--p5)', '2 3', 1.5, 'libuipc 单场景', '附录表 6');
    }
    if (sh.cg1) drawLine(T5[f7State.scene][1], 'var(--p2)', null, 2.0, 'CGQIPC 单场景', '附录表 5');
    if (sh.lock) drawLine(S.lock, 'var(--p3)', '5 4', 2.0, 'B-IPC lockstep', 'PDF 矢量提取');
    if (sh.refill) drawLine(S.refill, 'var(--p1)', null, 2.6, 'B-IPC refill', 'PDF 矢量提取');

    if (S.grown && sh.refill) {
      var gx = X(S.grown[0]), gy = Y(S.grown[1]);
      el('line', { x1: X(2048), y1: Y(S.refill[11]), x2: gx, y2: gy, stroke: 'var(--p1)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3', opacity: 0.7 }, svg);
      el('circle', { cx: gx, cy: gy, r: 4.5, fill: 'var(--surface)', stroke: 'var(--p1)', 'stroke-width': 2 }, svg);
      el('text', { x: gx - 8, y: gy - 10, 'text-anchor': 'end', 'class': 'viz-tick', fill: 'var(--p1)' }, svg, 'B=4096（增长容量）');
      pts.push({ b: S.grown[0], v: S.grown[1], name: 'B-IPC refill（增长容量）', color: 'var(--p1)', src: '附录 I（5,264–5,389 中点）' });
    }

    // 最佳配置加速比标注（带上下短端线，位置避开增长容量点）
    var xb = X(S.bestB) + (S.grown ? 14 : 16);
    var yTop = Y(S.best), yBot = Y(S.cgBest);
    el('line', { x1: xb - 4, x2: xb + 4, y1: yTop, y2: yTop, stroke: 'var(--accent)', 'stroke-width': 1.2 }, svg);
    el('line', { x1: xb - 4, x2: xb + 4, y1: yBot, y2: yBot, stroke: 'var(--accent)', 'stroke-width': 1.2 }, svg);
    el('line', { x1: xb, x2: xb, y1: yTop, y2: yBot, stroke: 'var(--accent)', 'stroke-width': 1.3, 'stroke-dasharray': '2 2' }, svg);
    el('text', { x: xb + 7, y: (yTop + yBot) / 2 + 4, 'class': 'viz-annot' }, svg, (S.best / S.cgBest).toFixed(1) + '×');

    // 悬停准星与高亮环
    var cxLine = el('line', { y1: T, y2: H - B, 'class': 'viz-cross', visibility: 'hidden' }, svg);
    var cyLine = el('line', { x1: L, x2: W - R, 'class': 'viz-cross', visibility: 'hidden' }, svg);
    var hl = el('circle', { r: 6, fill: 'none', stroke: 'var(--fg)', 'stroke-width': 1.8, visibility: 'hidden' }, svg);

    var out = document.getElementById('f7-out');
    function setIdle() {
      if (!out) return;
      out.textContent = S.label + '最佳配置：B-IPC ' + fmtInt(S.best) + '（B = ' + S.bestB + '，表 3） · CGQIPC ' + fmtInt(S.cgBest) + '（' + S.cgLab + '）' +
        (S.libBest ? ' · libuipc ' + fmtInt(S.libBest) + '（' + S.libLab + '）' : ' · libuipc 未移植') + '。移动光标至任意数据点查看读数。';
    }
    setIdle();

    svg.onmousemove = svg.onclick = function (ev) {
      var r = svg.getBoundingClientRect();
      var sx = (ev.clientX - r.left) * W / r.width;
      var sy = (ev.clientY - r.top) * H / r.height;
      var best = null, bd = 1e9;
      pts.forEach(function (p) {
        var dx = X(p.b) - sx, dy = Y(p.v) - sy, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = p; }
      });
      if (!best || bd > 480) {
        hl.setAttribute('visibility', 'hidden');
        cxLine.setAttribute('visibility', 'hidden');
        cyLine.setAttribute('visibility', 'hidden');
        if (tip) tip.hidden = true;
        setIdle();
        return;
      }
      var bx = X(best.b), by = Y(best.v);
      hl.setAttribute('cx', bx); hl.setAttribute('cy', by); hl.setAttribute('visibility', 'visible');
      cxLine.setAttribute('x1', bx); cxLine.setAttribute('x2', bx); cxLine.setAttribute('visibility', 'visible');
      cyLine.setAttribute('y1', by); cyLine.setAttribute('y2', by); cyLine.setAttribute('visibility', 'visible');
      if (out) {
        out.textContent = best.name + ' · B = ' + best.b + ' · ' + fmtInt(best.v) + ' 环境步/秒（' + best.src + '）';
      }
      if (tip && wrap) {
        tip.innerHTML =
          '<div class="tip-title"><i style="background:' + best.color + '"></i>' + best.name + '</div>' +
          '<div class="tip-val">B = ' + best.b + ' &nbsp;·&nbsp; <b>' + fmtInt(best.v) + '</b> 步/秒</div>' +
          '<div class="tip-sub">' + best.src + '</div>';
        placeTip(tip, wrap, (bx / W) * r.width, (by / H) * r.height);
      }
    };
    svg.onmouseleave = function () {
      hl.setAttribute('visibility', 'hidden');
      cxLine.setAttribute('visibility', 'hidden');
      cyLine.setAttribute('visibility', 'hidden');
      if (tip) tip.hidden = true;
      setIdle();
    };
  }

  function f7Init() {
    if (!document.getElementById('f7-svg')) return;
    segInit('f7-scene', function (v) { f7State.scene = v; f7Draw(); });
    document.querySelectorAll('#w-f7 input[type=checkbox]').forEach(function (c) {
      c.addEventListener('change', function () { f7State.show[c.getAttribute('data-k')] = c.checked; f7Draw(); });
    });
    f7Draw();
  }

  // ---------------- refill 与 lockstep 交互调度动画 ----------------
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var FIG1 = [0, 0, 885, 249, 398, 248, 268];
  var rf = { dist: 'geo', p2: 0.88, q: 0.38, n: 40, K: 24, f: 0.05, seed: 7, round: 0, playing: false, timer: null };
  var rfSim = null;

  function pmf() {
    var p;
    if (rf.dist === 'fig1') {
      p = FIG1.map(function (c) { return c / 2048; });
      return p;
    }
    var cap = 1024;
    p = new Array(cap + 1).fill(0);
    p[2] = rf.p2;
    for (var j = 3; j <= cap; j++) p[j] = (1 - rf.p2) * (1 - rf.q) * Math.pow(rf.q, j - 3);
    var s = p.reduce(function (a, b) { return a + b; }, 0);
    p[cap] += 1 - s;
    return p;
  }
  function sampler(p, rnd) {
    var cdf = [], s = 0;
    p.forEach(function (v) { s += v; cdf.push(s); });
    return function () {
      var u = rnd() * s;
      for (var i = 0; i < cdf.length; i++) if (u < cdf[i]) return i;
      return cdf.length - 1;
    };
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
    for (e = 0; e < rf.n; e++) {
      N.push([]);
      for (k = 0; k < rf.K; k++) N[e].push(draw());
    }
    // lockstep：每步等批内最慢环境
    var lock = [];
    for (e = 0; e < rf.n; e++) lock.push([]);
    var costL = 0, roundsL = 0, actL = [], doneL = [];
    for (k = 0; k < rf.K; k++) {
      var m = 0;
      for (e = 0; e < rf.n; e++) m = Math.max(m, N[e][k]);
      for (var r = 0; r < m; r++) {
        var act = 0;
        for (e = 0; e < rf.n; e++) {
          var st = r === 0 ? 2 : (r < N[e][k] ? 1 : 0);
          if (st) act++;
          lock[e].push(st ? st + (k % 2 ? 10 : 0) : 0);
        }
        actL.push(act);
        doneL.push((r === m - 1 ? k + 1 : k) * rf.n);
        costL += rf.f + (1 - rf.f) * act / rf.n;
        roundsL++;
      }
    }
    // refill：完成当前步后下一轮即开启下一步
    var tot = N.map(function (row) { return row.reduce(function (a, b) { return a + b; }, 0); });
    var roundsR = Math.max.apply(null, tot), refill = [], costR = 0, actR = [], doneR = [];
    var finishRounds = [];
    for (e = 0; e < rf.n; e++) {
      var row = [], acc = 0;
      for (k = 0; k < rf.K; k++) {
        for (var j = 0; j < N[e][k]; j++) row.push((j === 0 ? 2 : 1) + (k % 2 ? 10 : 0));
        acc += N[e][k];
        finishRounds.push(acc - 1);
      }
      while (row.length < roundsR) row.push(0);
      refill.push(row);
    }
    var finishByRound = new Array(roundsR).fill(0);
    finishRounds.forEach(function (fr) { if (fr < roundsR) finishByRound[fr]++; });
    var cumDone = 0;
    for (var rr = 0; rr < roundsR; rr++) {
      var a2 = 0;
      for (e = 0; e < rf.n; e++) if (rr < tot[e]) a2++;
      actR.push(a2);
      cumDone += finishByRound[rr];
      doneR.push(cumDone);
      costR += rf.f + (1 - rf.f) * a2 / rf.n;
    }
    var work = tot.reduce(function (a, b) { return a + b; }, 0);
    return {
      lock: lock, refill: refill,
      roundsL: roundsL, roundsR: roundsR,
      actL: actL, actR: actR, doneL: doneL, doneR: doneR,
      costL: costL, costR: costR, work: work, p: p
    };
  }

  function findInterestingRound(sim) {
    // 选一个 lockstep 正在尾部空等而 refill 仍在满载推进的代表性轮次作为初始静止帧
    var limit = Math.min(sim.roundsR - 2, sim.roundsL - 1);
    for (var r = 4; r < limit; r++) {
      if (sim.actL[r] <= rf.n * 0.25 && sim.actR[r] >= rf.n * 0.9) return r;
    }
    return Math.min(12, Math.max(0, sim.roundsR - 1));
  }

  function drawRaster(svg, rows, maxRounds, title, actArr, kind) {
    clear(svg);
    var W = 720, n = rows.length, cell = Math.max(2.6, Math.min(5.2, Math.floor(188 / n)));
    var L = 34, R = 12, T = 24, H = T + n * cell + 24, cw = (W - L - R) / maxRounds;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg._meta = { W: W, H: H, L: L, R: R, T: T, cw: cw, rowsH: n * cell, maxRounds: maxRounds, actArr: actArr, kind: kind };

    el('text', { x: L, y: 15, 'class': 'viz-lab' }, svg, title);
    // 轨道底色，清晰标示该调度实际持续的轮数范围
    el('rect', { x: L, y: T, width: (W - L - R), height: n * cell, fill: 'var(--bg2)', opacity: 0.45 }, svg);

    var colors = { 2: 'var(--p1)', 1: 'var(--p1b)', 12: 'var(--p4)', 11: 'var(--p4b)', 0: 'var(--wait)' };
    rows.forEach(function (row, e) {
      var start = 0;
      for (var i = 1; i <= row.length; i++) {
        if (i === row.length || row[i] !== row[start] || row[start] === 2 || row[start] === 12) {
          el('rect', {
            x: (L + start * cw).toFixed(2),
            y: (T + e * cell).toFixed(2),
            width: Math.max(0.7, (i - start) * cw - 0.15).toFixed(2),
            height: Math.max(1.5, cell - 0.45).toFixed(2),
            fill: colors[row[start]]
          }, svg);
          start = i;
        }
      }
    });

    // 刻度
    el('text', { x: L - 6, y: T + 8, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, '0');
    el('text', { x: L - 6, y: T + n * cell, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, String(n - 1));
    var step = maxRounds > 220 ? 50 : (maxRounds > 100 ? 25 : 20);
    for (var t = 0; t <= maxRounds; t += step) {
      el('text', { x: L + t * cw, y: H - 6, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, String(t));
    }

    // 播放游标线
    el('rect', { 'class': 'rf-head-band', x: L, y: T - 1, width: Math.max(2, cw), height: n * cell + 2, fill: 'var(--accent)', opacity: 0.18 }, svg);
    el('line', { 'class': 'rf-head-line', x1: L, x2: L, y1: T - 3, y2: T + n * cell + 3, stroke: 'var(--accent)', 'stroke-width': 1.6 }, svg);

    // 悬停/点击定位轮次
    svg.onmousemove = function (ev) {
      var rect = svg.getBoundingClientRect();
      var sx = (ev.clientX - rect.left) * W / rect.width;
      var rd = Math.floor((sx - L) / cw);
      if (rd < 0 || rd >= maxRounds) {
        var tip = document.getElementById('rf-tip');
        if (tip) tip.hidden = true;
        return;
      }
      var act = rd < actArr.length ? actArr[rd] : 0;
      var pct = Math.round(act / rf.n * 100);
      var cost = act > 0 ? (rf.f + (1 - rf.f) * act / rf.n) : 0;
      var tip = document.getElementById('rf-tip');
      if (tip && svg.parentElement) {
        tip.innerHTML =
          '<div class="tip-title">' + (kind === 'lock' ? 'lockstep' : 'refill') + ' · 第 ' + (rd + 1) + ' 轮</div>' +
          '<div class="tip-val">活跃环境 <b>' + act + ' / ' + rf.n + '</b>（' + pct + '%）</div>' +
          '<div class="tip-sub">' + (act > 0 ? '该轮相对代价 ' + cost.toFixed(2) : '已完成窗口全部步数') + '</div>';
        placeTip(tip, svg.parentElement, ev.clientX - svg.parentElement.getBoundingClientRect().left, ev.clientY - svg.parentElement.getBoundingClientRect().top);
      }
    };
    svg.onmouseleave = function () {
      var tip = document.getElementById('rf-tip');
      if (tip) tip.hidden = true;
    };
    svg.onclick = function (ev) {
      var rect = svg.getBoundingClientRect();
      var sx = (ev.clientX - rect.left) * W / rect.width;
      var rd = Math.max(0, Math.min(maxRounds - 1, Math.floor((sx - L) / cw)));
      rfStop();
      rf.round = rd;
      rfUpdateHead();
    };
  }

  function rfUpdateHead() {
    if (!rfSim) return;
    var maxR = Math.max(rfSim.roundsL, rfSim.roundsR);
    var r = Math.max(0, Math.min(maxR - 1, rf.round));
    rf.round = r;

    ['rf-lock', 'rf-refill'].forEach(function (id) {
      var svg = document.getElementById(id);
      if (!svg || !svg._meta) return;
      var m = svg._meta;
      var x = m.L + r * m.cw;
      var band = svg.querySelector('.rf-head-band');
      var line = svg.querySelector('.rf-head-line');
      if (band) band.setAttribute('x', x.toFixed(2));
      if (line) {
        line.setAttribute('x1', (x + m.cw * 0.5).toFixed(2));
        line.setAttribute('x2', (x + m.cw * 0.5).toFixed(2));
      }
    });

    var scrub = document.getElementById('rf-scrub');
    var scrubO = document.getElementById('rf-scrub-o');
    if (scrub) {
      scrub.max = String(Math.max(0, maxR - 1));
      scrub.value = String(r);
    }
    if (scrubO) scrubO.textContent = '轮次 ' + (r + 1) + ' / ' + maxR;

    var totalSteps = rf.n * rf.K;
    var aL = r < rfSim.actL.length ? rfSim.actL[r] : 0;
    var aR = r < rfSim.actR.length ? rfSim.actR[r] : 0;
    var dL = r < rfSim.doneL.length ? rfSim.doneL[r] : totalSteps;
    var dR = r < rfSim.doneR.length ? rfSim.doneR[r] : totalSteps;
    var pL = Math.round(aL / rf.n * 100), pR = Math.round(aR / rf.n * 100);

    var mLockBar = document.getElementById('rf-bar-l');
    var mRefBar = document.getElementById('rf-bar-r');
    var mLockTxt = document.getElementById('rf-stat-l');
    var mRefTxt = document.getElementById('rf-stat-r');
    if (mLockBar) mLockBar.style.width = pL + '%';
    if (mRefBar) mRefBar.style.width = pR + '%';
    if (mLockTxt) mLockTxt.textContent = aL + ' / ' + rf.n + ' 活跃（' + pL + '%） · 已完 ' + dL + '/' + totalSteps + ' 步';
    if (mRefTxt) mRefTxt.textContent = (r < rfSim.roundsR ? aR + ' / ' + rf.n + ' 活跃（' + pR + '%）' : '已全部完工') + ' · 已完 ' + dR + '/' + totalSteps + ' 步';
  }

  function rfStop() {
    rf.playing = false;
    if (rf.timer) { clearInterval(rf.timer); rf.timer = null; }
    var btn = document.getElementById('rf-play');
    if (btn) { btn.textContent = '播放调度'; btn.setAttribute('aria-pressed', 'false'); }
  }

  function rfTogglePlay() {
    if (rf.playing) { rfStop(); return; }
    if (!rfSim) return;
    var maxR = Math.max(rfSim.roundsL, rfSim.roundsR);
    if (rf.round >= maxR - 1) rf.round = 0;
    rf.playing = true;
    var btn = document.getElementById('rf-play');
    if (btn) { btn.textContent = '暂停'; btn.setAttribute('aria-pressed', 'true'); }
    rf.timer = setInterval(function () {
      if (!rfSim) { rfStop(); return; }
      var m = Math.max(rfSim.roundsL, rfSim.roundsR);
      if (rf.round >= m - 1) { rfStop(); return; }
      rf.round++;
      rfUpdateHead();
    }, 95);
  }

  function rhoPlot(p) {
    var svg = document.getElementById('rf-rho');
    if (!svg) return;
    clear(svg);
    var W = 720, H = 225, L = 54, R = 24, T = 22, B = 42;
    var X = function (b) { return L + (W - L - R) * Math.log2(b) / 14; };
    var ymax = 10, Y = function (v) { return T + (H - T - B) * (1 - (v - 1) / (ymax - 1)); };

    [1, 2, 4, 6, 8, 10].forEach(function (v) {
      el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), 'class': 'viz-grid' }, svg);
      el('text', { x: L - 9, y: Y(v) + 4, 'text-anchor': 'end', 'class': 'viz-tick' }, svg, String(v));
    });
    el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, 'class': 'viz-axis' }, svg);
    [1, 4, 16, 64, 256, 1024, 4096, 16384].forEach(function (b) {
      el('line', { x1: X(b), x2: X(b), y1: H - B, y2: H - B + 4, 'class': 'viz-axis' }, svg);
      el('text', { x: X(b), y: H - B + 17, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, b >= 1024 ? (b / 1024) + 'k' : String(b));
    });
    el('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', 'class': 'viz-lab' }, svg, '批大小 B（对数刻度）');
    el('text', { x: L, y: T - 8, 'class': 'viz-tick' }, svg, '式 (4) 理想轮数比 ρ(B) = E[max N] / E[N]');

    var d = '';
    for (var i = 0; i <= 140; i++) {
      var b = Math.pow(2, i / 10), r = rhoOf(p, b).rho;
      d += (i ? 'L' : 'M') + X(b).toFixed(1) + ',' + Y(Math.min(r, ymax)).toFixed(1);
    }
    el('path', { d: d, fill: 'none', stroke: 'var(--p1)', 'stroke-width': 2.3, 'stroke-linecap': 'round' }, svg);

    // 当前滑块 B 的虚线指示
    var rB = rhoOf(p, rf.n);
    var bx = X(rf.n), by = Y(Math.min(rB.rho, ymax));
    el('line', { x1: bx, x2: bx, y1: by, y2: H - B, stroke: 'var(--p4)', 'stroke-width': 1.1, 'stroke-dasharray': '3 3' }, svg);
    el('circle', { cx: bx, cy: by, r: 4.5, fill: 'var(--surface)', stroke: 'var(--p4)', 'stroke-width': 2.2 }, svg);
    el('text', { x: bx - 8, y: by - 12, 'text-anchor': 'end', 'class': 'viz-tick', fill: 'var(--p4)' }, svg, '当前 B=' + rf.n + '（ρ=' + rB.rho.toFixed(2) + '）');

    // 论文三个基准在 B★ 处的实测 ρ（5.5 节）
    [['块压缩 4.1', 4096, 4.1, 8, 16, 'start'], ['布料压缩 8.4', 2048, 8.4, -10, 4, 'end'], ['Franka 折布 3.1', 2048, 3.1, -10, 5, 'end']].forEach(function (q) {
      el('rect', { x: X(q[1]) - 3.8, y: Y(q[2]) - 3.8, width: 7.6, height: 7.6, rx: 1.5, fill: 'var(--p2)' }, svg);
      el('text', { x: X(q[1]) + q[3], y: Y(q[2]) + q[4], 'text-anchor': q[5], 'class': 'viz-tick' }, svg, q[0]);
    });
  }

  function rfDraw(resetHead) {
    rfSim = simulate();
    var maxR = Math.max(rfSim.roundsL, rfSim.roundsR);
    drawRaster(document.getElementById('rf-lock'), rfSim.lock, maxR, '(a) lockstep · 每步等待最慢环境（共 ' + rfSim.roundsL + ' 轮）', rfSim.actL, 'lock');
    drawRaster(document.getElementById('rf-refill'), rfSim.refill, maxR, '(b) refill · 完工环境下一轮即补入（共 ' + rfSim.roundsR + ' 轮）', rfSim.actR, 'refill');
    rhoPlot(rfSim.p);

    var r = rhoOf(rfSim.p, rf.n), r4 = rhoOf(rfSim.p, 4096);
    var roundRatio = (rfSim.roundsL / rfSim.roundsR).toFixed(2);
    var costRatio = (rfSim.costL / rfSim.costR).toFixed(2);

    var k1 = document.getElementById('rf-k-mean');
    var k2 = document.getElementById('rf-k-rho');
    var k3 = document.getElementById('rf-k-rr');
    var k4 = document.getElementById('rf-k-cr');
    if (k1) k1.textContent = r.mean.toFixed(2) + ' 次/步';
    if (k2) k2.textContent = r.rho.toFixed(2) + ' / ' + r4.rho.toFixed(2);
    if (k3) k3.textContent = roundRatio + '×';
    if (k4) k4.textContent = costRatio + '×';

    var out = document.getElementById('rf-out');
    if (out) {
      out.textContent = '分布均值 E[N] = ' + r.mean.toFixed(2) + ' 次/步；ρ(' + rf.n + ') = ' + r.rho.toFixed(2) + '，ρ(4096) = ' + r4.rho.toFixed(2) +
        '。本窗轮数比 ' + roundRatio + '×；按“每轮代价 = f + (1 − f) × 活跃比例”估算耗时比 ' + costRatio + '×（f = ' + rf.f.toFixed(2) + '）。';
    }

    if (resetHead !== false) rf.round = findInterestingRound(rfSim);
    rfUpdateHead();
  }

  function rfInit() {
    if (!document.getElementById('rf-lock')) return;
    function bind(id, key, fmt) {
      var i = document.getElementById(id), o = document.getElementById(id + '-o');
      if (!i) return;
      i.addEventListener('input', function () {
        rfStop();
        rf[key] = +i.value;
        if (o) o.textContent = fmt(rf[key]);
        rfDraw(true);
      });
    }
    bind('rf-p2', 'p2', function (v) { return v.toFixed(2); });
    bind('rf-q', 'q', function (v) { return v.toFixed(2); });
    bind('rf-n', 'n', function (v) { return String(v); });
    bind('rf-k', 'K', function (v) { return String(v); });
    bind('rf-f', 'f', function (v) { return v.toFixed(2); });

    segInit('rf-dist', function (v) {
      rfStop();
      rf.dist = v;
      document.querySelectorAll('#w-rf .geo-only').forEach(function (x) {
        x.style.opacity = v === 'geo' ? '' : '0.38';
        x.querySelector('input').disabled = v !== 'geo';
      });
      rfDraw(true);
    });
    var re = document.getElementById('rf-re');
    if (re) re.addEventListener('click', function () { rfStop(); rf.seed++; rfDraw(true); });

    var playBtn = document.getElementById('rf-play');
    if (playBtn) playBtn.addEventListener('click', rfTogglePlay);

    var stepBtn = document.getElementById('rf-step');
    if (stepBtn) stepBtn.addEventListener('click', function () {
      if (!rfSim) return;
      rfStop();
      var maxR = Math.max(rfSim.roundsL, rfSim.roundsR);
      rf.round = (rf.round + 1) % maxR;
      rfUpdateHead();
    });

    var scrub = document.getElementById('rf-scrub');
    if (scrub) scrub.addEventListener('input', function () {
      rfStop();
      rf.round = +scrub.value;
      rfUpdateHead();
    });

    rfDraw(true);
  }

  function init() {
    f7Init();
    rfInit();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
