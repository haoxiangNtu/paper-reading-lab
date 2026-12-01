// GAN 概念页的四个交互图。
// 图 1、2 是解析计算；图 3 在浏览器里真的训练一个一维 GAN（两个小 MLP，手写反向传播和 Adam）；
// 图 4 是双线性博弈 min_x max_y xy 上的梯度下降/上升。
// tiny 1D GAN core, shared between node test and browser
(function (root) {
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(r) { var u = r() || 1e-12, v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  // MLP with leaky relu hidden layers, linear output, Adam
  function MLP(sizes, r, outScale) {
    var L = [];
    for (var i = 0; i < sizes.length - 1; i++) {
      var n = sizes[i], m = sizes[i + 1], W = new Float64Array(n * m), b = new Float64Array(m), sc = Math.sqrt(2 / n) * (i === sizes.length - 2 ? (outScale || 1) : 1);
      for (var j = 0; j < W.length; j++) W[j] = gauss(r) * sc;
      L.push({ n: n, m: m, W: W, b: b, gW: new Float64Array(n * m), gb: new Float64Array(m), mW: new Float64Array(n * m), vW: new Float64Array(n * m), mb: new Float64Array(m), vb: new Float64Array(m) });
    }
    return { L: L, t: 0 };
  }
  var SLOPE = 0.1;
  function fwd(net, x) { // x: array of inputs (single sample), returns activations cache
    var acts = [x], pre = [];
    for (var i = 0; i < net.L.length; i++) {
      var l = net.L[i], a = acts[i], z = new Float64Array(l.m);
      for (var j = 0; j < l.m; j++) { var s = l.b[j]; for (var k = 0; k < l.n; k++) s += l.W[k * l.m + j] * a[k]; z[j] = s; }
      pre.push(z);
      if (i < net.L.length - 1) { var h = new Float64Array(l.m); for (j = 0; j < l.m; j++) h[j] = z[j] > 0 ? z[j] : SLOPE * z[j]; acts.push(h); } else acts.push(z);
    }
    return { acts: acts, pre: pre, out: acts[acts.length - 1] };
  }
  function bwd(net, c, gOut, accum) { // gOut: grad wrt output; returns grad wrt input
    var g = gOut;
    for (var i = net.L.length - 1; i >= 0; i--) {
      var l = net.L[i], a = c.acts[i];
      if (i < net.L.length - 1) { var z = c.pre[i]; for (var j = 0; j < l.m; j++) g[j] *= z[j] > 0 ? 1 : SLOPE; }
      var gi = new Float64Array(l.n);
      for (j = 0; j < l.m; j++) {
        if (accum) { l.gb[j] += g[j]; for (var k = 0; k < l.n; k++) l.gW[k * l.m + j] += g[j] * a[k]; }
        for (k = 0; k < l.n; k++) gi[k] += l.W[k * l.m + j] * g[j];
      }
      g = gi;
    }
    return g;
  }
  function zero(net) { net.L.forEach(function (l) { l.gW.fill(0); l.gb.fill(0); }); }
  function adam(net, lr, b1, b2, scale) {
    net.t++; var t = net.t, c1 = 1 - Math.pow(b1, t), c2 = 1 - Math.pow(b2, t);
    net.L.forEach(function (l) {
      [['W', 'gW', 'mW', 'vW'], ['b', 'gb', 'mb', 'vb']].forEach(function (k) {
        var p = l[k[0]], g = l[k[1]], m = l[k[2]], v = l[k[3]];
        for (var i = 0; i < p.length; i++) { var gg = g[i] * scale; m[i] = b1 * m[i] + (1 - b1) * gg; v[i] = b2 * v[i] + (1 - b2) * gg * gg; p[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + 1e-8); }
      });
    });
  }
  function sig(a) { return a >= 0 ? 1 / (1 + Math.exp(-a)) : Math.exp(a) / (1 + Math.exp(a)); }
  function softplus(a) { return a > 0 ? a + Math.log1p(Math.exp(-a)) : Math.log1p(Math.exp(a)); }
  var PRESETS = {
    one: [[1, 1.5, 0.5]],
    far: [[1, 3.5, 0.3]],
    vfar: [[1, 4, 0.3]],
    two: [[0.5, -2, 0.4], [0.5, 2, 0.4]],
    three: [[1 / 3, -3, 0.35], [1 / 3, 0, 0.35], [1 / 3, 3, 0.35]]
  };
  function sampleData(mix, r) { var u = r(), acc = 0; for (var i = 0; i < mix.length; i++) { acc += mix[i][0]; if (u <= acc || i === mix.length - 1) return mix[i][1] + mix[i][2] * gauss(r); } }
  function pdf(mix, x) { var s = 0; mix.forEach(function (c) { var d = (x - c[1]) / c[2]; s += c[0] * Math.exp(-0.5 * d * d) / (c[2] * Math.sqrt(2 * Math.PI)); }); return s; }
  function GAN(opt) {
    var r = rng(opt.seed || 1);
    var o = { r: r, mix: PRESETS[opt.data || 'two'], G: MLP([1, 24, 24, 1], r), D: MLP([1, 32, 32, 1], r), it: 0, opt: opt, hist: [] };
    return o;
  }
  // one iteration: k D-steps, g G-steps
  function iterate(o) {
    var opt = o.opt, B = opt.batch || 64, r = o.r, lrD = opt.lrD || 2e-3, lrG = opt.lrG || 2e-3, ldSum = 0, lgSum = 0;
    for (var s = 0; s < (opt.k || 1); s++) {
      zero(o.D); var ld = 0;
      for (var i = 0; i < B; i++) {
        var xr = sampleData(o.mix, r), c = fwd(o.D, [xr]), a = c.out[0];
        ld += softplus(-a); bwd(o.D, c, [-(1 - sig(a))], true); // -log D(x)
        var z = gauss(r), xf = fwd(o.G, [z]).out[0]; c = fwd(o.D, [xf]); a = c.out[0];
        ld += softplus(a); bwd(o.D, c, [sig(a)], true); // -log(1-D)
      }
      adam(o.D, lrD, 0.5, 0.999, 1 / B); ldSum = ld / B;
    }
    for (s = 0; s < (opt.g || 1); s++) {
      zero(o.G); var lg = 0;
      for (i = 0; i < B; i++) {
        z = gauss(r); var cg = fwd(o.G, [z]); xf = cg.out[0]; c = fwd(o.D, [xf]); a = c.out[0];
        var ga;
        if (opt.loss === 'minimax') { lg += -softplus(a); ga = -sig(a); }  // minimize log(1-D) = -softplus(a)
        else { lg += softplus(-a); ga = -(1 - sig(a)); }                   // minimize -log D = softplus(-a)
        var gx = bwd(o.D, c, [ga], false)[0];
        bwd(o.G, cg, [gx], true);
      }
      adam(o.G, lrG, 0.5, 0.999, 1 / B); lgSum = lg / B;
    }
    o.it++; o.ld = ldSum; o.lg = lgSum;
  }
  function Gx(o, z) { return fwd(o.G, [z]).out[0]; }
  function Dx(o, x) { return sig(fwd(o.D, [x]).out[0]); }
  root.GAN1D = { GAN: GAN, iterate: iterate, Gx: Gx, Dx: Dx, pdf: pdf, PRESETS: PRESETS, gauss: gauss, rng: rng, sig: sig };
})(typeof window !== 'undefined' ? window : global);

(function () {
  'use strict';
  var M = window.GAN1D;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }
  function pal(elm) {
    var cs = getComputedStyle(elm), g = function (n) { return cs.getPropertyValue(n).trim(); };
    return { fg: g('--fg'), muted: g('--muted'), line: g('--line'), accent: g('--accent'), bad: g('--bad'), p: [g('--p1'), g('--p2'), g('--p3'), g('--p4'), g('--p5')] };
  }
  function rgba(hex, a) { var h = hex.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function mk(id, W, H) { var cv = $(id); if (!cv) return null; cv.width = W * DPR; cv.height = H * DPR; var c = cv.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0); return { cv: cv, c: c, W: W, H: H }; }
  function seg(id, fn) {
    var s = $(id); if (!s) return;
    s.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; s.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); fn(b.getAttribute('data-v')); });
  }
  function onTheme(fn) {
    new MutationObserver(fn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)'); if (mq && mq.addEventListener) mq.addEventListener('change', fn);
  }
  function text(c, s, x, y, col, al, font) { c.fillStyle = col; c.textAlign = al || 'left'; c.font = font || '12px "JetBrains Mono",monospace'; c.fillText(s, x, y); }
  function npdf(x, m, s) { var d = (x - m) / s; return Math.exp(-0.5 * d * d) / (s * Math.sqrt(2 * Math.PI)); }
  var DATA2 = M.PRESETS.two;
  var LOG2 = Math.log(2);

  // ======================================================================
  // 图 1：最优判别器 D* 和 JSD（数据：两个峰；生成器：一个高斯）
  // ======================================================================
  (function () {
    var root = $('w-g1'); if (!root) return;
    var st = { m: 2, s: 0.4 };
    var XS = [], N = 1601, X0 = -8, X1 = 8, DX = (X1 - X0) / (N - 1);
    for (var i = 0; i < N; i++) XS.push(X0 + i * DX);
    var PD = XS.map(function (x) { return M.pdf(DATA2, x); });
    var CD = []; (function () { var a = 0; PD.forEach(function (p) { a += p * DX; CD.push(a); }); })();
    function stats(m, s) {
      var j = 0, a = 0, w = 0;
      for (var i = 0; i < N; i++) {
        var pd = PD[i], pg = npdf(XS[i], m, s), mm = 0.5 * (pd + pg);
        if (pd > 1e-300) j += 0.5 * pd * Math.log(pd / mm) * DX;
        if (pg > 1e-300) j += 0.5 * pg * Math.log(pg / mm) * DX;
        a += pg * DX; w += Math.abs(CD[i] - a) * DX;
      }
      return { jsd: Math.min(Math.max(j, 0), LOG2), w1: w };
    }
    var curve = null, curveS = null;
    function curves() {
      if (curveS === st.s) return; curveS = st.s; curve = [];
      for (var m = -6; m <= 6.0001; m += 0.1) { var r = stats(m, st.s); curve.push([m, r.jsd, r.w1]); }
    }
    function draw() {
      var K = mk('g1-cv', 680, 430); if (!K) return; var c = K.c, P = pal(root);
      var L = 44, R = 14, T = 14, H1 = 200, W = 680;
      var X = function (x) { return L + (W - L - R) * (x + 6) / 12; };
      var Y = function (p) { return T + H1 * (1 - p / 1.1); };
      c.strokeStyle = P.line; c.lineWidth = 1;
      [0, 0.5, 1].forEach(function (p) { c.beginPath(); c.moveTo(L, Y(p)); c.lineTo(W - R, Y(p)); c.stroke(); text(c, p.toFixed(1), L - 6, Y(p) + 4, P.muted, 'right'); });
      for (var t = -6; t <= 6; t += 2) text(c, String(t), X(t), T + H1 + 16, P.muted, 'center');
      // densities
      function fillCurve(f, col, a) {
        c.beginPath(); c.moveTo(X(-6), Y(0));
        for (var x = -6; x <= 6.001; x += 0.02) c.lineTo(X(x), Y(f(x)));
        c.lineTo(X(6), Y(0)); c.closePath(); c.fillStyle = rgba(col, a); c.fill();
        c.beginPath(); for (x = -6; x <= 6.001; x += 0.02) c[x === -6 ? 'moveTo' : 'lineTo'](X(x), Y(f(x))); c.strokeStyle = col; c.lineWidth = 1.8; c.stroke();
      }
      fillCurve(function (x) { return M.pdf(DATA2, x); }, P.p[0], 0.18);
      fillCurve(function (x) { return Math.min(npdf(x, st.m, st.s), 1.1); }, P.p[1], 0.16);
      // D*
      c.beginPath();
      for (var x = -6; x <= 6.001; x += 0.02) { var pd = M.pdf(DATA2, x), pg = npdf(x, st.m, st.s), d = pd + pg > 1e-12 ? pd / (pd + pg) : NaN; if (isNaN(d)) { continue; } c.lineTo(X(x), Y(d)); }
      c.strokeStyle = P.p[2]; c.lineWidth = 2.4; c.setLineDash([6, 4]); c.stroke(); c.setLineDash([]);
      text(c, '数据 p_data', W - R - 4, T + 14, P.p[0], 'right'); text(c, '生成器 p_g', W - R - 4, T + 30, P.p[1], 'right'); text(c, '最优判别器 D*(x)', W - R - 4, T + 46, P.p[2], 'right');
      text(c, 'x', W - R, T + H1 + 30, P.muted, 'right');
      // lower: JSD and W1 vs mu
      curves();
      var T2 = T + H1 + 56, H2 = 120;
      var Y2 = function (v) { return T2 + H2 * (1 - v); };
      c.strokeStyle = P.line; [0, 1].forEach(function (v) { c.beginPath(); c.moveTo(L, Y2(v)); c.lineTo(W - R, Y2(v)); c.stroke(); });
      for (t = -6; t <= 6; t += 2) text(c, String(t), X(t), T2 + H2 + 16, P.muted, 'center');
      text(c, '生成器均值 μ（σ 保持当前值）', (L + W - R) / 2, T2 + H2 + 32, P.muted, 'center');
      var wmax = Math.max.apply(null, curve.map(function (q) { return q[2]; }));
      [[1, P.p[3], LOG2, 'JSD（上限 log 2 ≈ 0.693）'], [2, P.p[4], wmax, 'W1 距离（按最大值归一）']].forEach(function (s, k) {
        c.beginPath(); curve.forEach(function (q, j) { c[j ? 'lineTo' : 'moveTo'](X(q[0]), Y2(q[s[0]] / s[2])); }); c.strokeStyle = s[1]; c.lineWidth = 2; c.stroke();
        text(c, s[3], k ? W - R : L, T2 - 8, s[1], k ? 'right' : 'left');
      });
      c.strokeStyle = P.fg; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(X(st.m), T2); c.lineTo(X(st.m), T2 + H2); c.stroke(); c.setLineDash([]);
      var r = stats(st.m, st.s);
      var o = $('g1-out');
      if (o) o.textContent = 'JSD = ' + r.jsd.toFixed(4) + '，C(G) = −log 4 + 2·JSD = ' + (-Math.log(4) + 2 * r.jsd).toFixed(4) + '（最小值 −log 4 = −1.3863），W1 = ' + r.w1.toFixed(3) +
        (r.jsd > LOG2 - 0.002 ? '。两个分布几乎不重叠，JSD 已经顶到 log 2，再往哪边挪都不变：生成器得不到梯度。' : '');
    }
    var mS = $('g1-m'), sS = $('g1-s');
    function sync() { mS.value = st.m; sS.value = st.s; $('g1-m-o').textContent = (+st.m).toFixed(1); $('g1-s-o').textContent = (+st.s).toFixed(2); draw(); }
    mS.addEventListener('input', function () { st.m = +mS.value; sync(); });
    sS.addEventListener('input', function () { st.s = +sS.value; sync(); });
    seg('g1-pre', function (v) { var p = { one: [2, 0.4], both: [0, 2.04], far: [-5, 0.15] }[v]; st.m = p[0]; st.s = p[1]; sync(); });
    onTheme(draw); sync();
  })();

  // ======================================================================
  // 图 2：生成器的两种损失（原始 minimax 与非饱和）
  // ======================================================================
  (function () {
    var root = $('w-g2'); if (!root) return;
    var st = { d: 0.02 };
    function draw() {
      var K = mk('g2-cv', 680, 260); if (!K) return; var c = K.c, P = pal(root);
      var L = 44, R = 14, T = 12, W = 680, H = 200;
      var X = function (d) { return L + (W - L - R) * d; };
      var Y = function (v) { return T + H * (1 - (v + 5) / 6.2); };
      c.strokeStyle = P.line; c.lineWidth = 1;
      [-4, -2, 0, 1].forEach(function (v) { c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(W - R, Y(v)); c.stroke(); text(c, String(v), L - 6, Y(v) + 4, P.muted, 'right'); });
      [0, 0.25, 0.5, 0.75, 1].forEach(function (d) { text(c, d.toFixed(2), X(d), T + H + 16, P.muted, 'center'); });
      text(c, '判别器给假样本的打分 D(G(z))：0 = 一眼看出是假的，1 = 当成真的', (L + W - R) / 2, T + H + 34, P.muted, 'center');
      function line(f, col) { c.beginPath(); for (var i = 1; i < 400; i++) { var d = i / 400, v = Math.max(f(d), -5); c[i > 1 ? 'lineTo' : 'moveTo'](X(d), Y(v)); } c.strokeStyle = col; c.lineWidth = 2.4; c.stroke(); }
      line(function (d) { return Math.log(1 - d); }, P.p[1]);
      line(function (d) { return Math.log(d); }, P.p[0]);
      text(c, '原始：最小化 log(1 − D)', X(0.03), Y(0) - 8, P.p[1]);
      text(c, '非饱和：最大化 log D', X(0.12), Y(-3.4), P.p[0]);
      var d = st.d;
      [[Math.log(1 - d), P.p[1]], [Math.log(d), P.p[0]]].forEach(function (q) { c.beginPath(); c.arc(X(d), Y(Math.max(q[0], -5)), 5, 0, 7); c.fillStyle = q[1]; c.fill(); });
      c.strokeStyle = P.fg; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(X(d), T); c.lineTo(X(d), T + H); c.stroke(); c.setLineDash([]);
      var o = $('g2-out');
      if (o) o.textContent = 'D = ' + d.toFixed(3) + '。对判别器的 logit 求导，梯度大小：原始损失 = D = ' + d.toFixed(3) + '，非饱和损失 = 1 − D = ' + (1 - d).toFixed(3) + '。' +
        (d < 0.1 ? '训练早期 D 很小，原始损失的梯度几乎为 0（饱和），非饱和损失的梯度接近 1。' : d > 0.9 ? '这时反过来：生成器已经骗过判别器，原始损失的梯度大，非饱和损失的梯度小。' : '');
    }
    var s = $('g2-d'); s.addEventListener('input', function () { st.d = +s.value; $('g2-d-o').textContent = st.d.toFixed(3); draw(); });
    onTheme(draw); draw();
  })();

  // ======================================================================
  // 图 3：在浏览器里训练一个一维 GAN
  // ======================================================================
  (function () {
    var root = $('w-g3'); if (!root) return;
    var st = { data: 'two', loss: 'ns', k: 1, g: 1, seed: 1, play: false, hist: [] };
    var gan = null, raf = 0, ZQ = [];
    for (var i = 1; i <= 40; i++) { var u = (i - 0.5) / 40; ZQ.push(invN(u)); }
    function invN(p) { // Acklam 近似
      var a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924], b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857], cc = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878], d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
      var q, r;
      if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((cc[0] * q + cc[1]) * q + cc[2]) * q + cc[3]) * q + cc[4]) * q + cc[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
      if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((cc[0] * q + cc[1]) * q + cc[2]) * q + cc[3]) * q + cc[4]) * q + cc[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
      q = p - 0.5; r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }
    function reset() {
      gan = M.GAN({ seed: st.seed, data: st.data, loss: st.loss === 'mm' ? 'minimax' : 'ns', k: st.k, g: st.g, batch: 64, lrD: 2e-3, lrG: 2e-3 });
      st.hist = []; st.minC = null; draw();
    }
    function sync() { gan.opt.loss = st.loss === 'mm' ? 'minimax' : 'ns'; gan.opt.k = st.k; gan.opt.g = st.g; }
    var ER = M.rng(12345), EZ = []; for (i = 0; i < 1500; i++) EZ.push(M.gauss(ER));
    function draw() {
      var K = mk('g3-cv', 680, 470); if (!K) return; var c = K.c, P = pal(root);
      var L = 40, R = 14, W = 680, T = 12, H1 = 190;
      var X = function (x) { return L + (W - L - R) * (x + 5) / 10; };
      var Y = function (p) { return T + H1 * (1 - p / 1.15); };
      c.strokeStyle = P.line; c.lineWidth = 1;
      [0, 0.5, 1].forEach(function (p) { c.beginPath(); c.moveTo(L, Y(p)); c.lineTo(W - R, Y(p)); c.stroke(); text(c, p.toFixed(1), L - 6, Y(p) + 4, P.muted, 'right'); });
      // data density
      c.beginPath(); c.moveTo(X(-5), Y(0));
      for (var x = -5; x <= 5.001; x += 0.02) c.lineTo(X(x), Y(M.pdf(gan.mix, x)));
      c.lineTo(X(5), Y(0)); c.closePath(); c.fillStyle = rgba(P.p[0], 0.2); c.fill(); c.strokeStyle = P.p[0]; c.lineWidth = 1.5; c.stroke();
      // generator histogram
      var NB = 100, bins = new Float64Array(NB), xs = EZ.map(function (z) { return M.Gx(gan, z); });
      xs.forEach(function (v) { var b = Math.floor((v + 5) / 10 * NB); if (b >= 0 && b < NB) bins[b]++; });
      var bw = 10 / NB;
      c.fillStyle = rgba(P.p[1], 0.55);
      for (var b = 0; b < NB; b++) { if (!bins[b]) continue; var h = Math.min(bins[b] / EZ.length / bw, 1.15); c.fillRect(X(-5 + b * bw) + 0.5, Y(h), X(-5 + (b + 1) * bw) - X(-5 + b * bw) - 1, Y(0) - Y(h)); }
      // D(x)
      c.beginPath(); for (x = -5; x <= 5.001; x += 0.04) c[x === -5 ? 'moveTo' : 'lineTo'](X(x), Y(M.Dx(gan, x))); c.strokeStyle = P.p[2]; c.lineWidth = 2.2; c.setLineDash([6, 4]); c.stroke(); c.setLineDash([]);
      text(c, '数据', W - R - 4, T + 12, P.p[0], 'right'); text(c, '生成样本直方图', W - R - 4, T + 27, P.p[1], 'right'); text(c, '判别器 D(x)', W - R - 4, T + 42, P.p[2], 'right');
      for (var t = -4; t <= 4; t += 2) text(c, String(t), X(t), T + H1 + 14, P.muted, 'center');
      // z -> x mapping
      var yx = T + H1 + 30, yz = yx + 90, ZX = function (z) { return L + (W - L - R) * (z + 3) / 6; };
      c.strokeStyle = P.line; c.beginPath(); c.moveTo(L, yz); c.lineTo(W - R, yz); c.stroke();
      text(c, 'z ~ N(0,1)', L, yz + 16, P.muted); text(c, 'x = G(z)', L, yx - 4, P.muted);
      ZQ.forEach(function (z) {
        var gx = M.Gx(gan, z);
        c.beginPath(); c.moveTo(ZX(z), yz); c.lineTo(X(Math.max(-5, Math.min(5, gx))), yx + 4); c.strokeStyle = rgba(P.p[1], 0.55); c.lineWidth = 1; c.stroke();
        c.beginPath(); c.arc(ZX(z), yz, 2, 0, 7); c.fillStyle = P.p[1]; c.fill();
      });
      // losses
      var T3 = yz + 34, H3 = 120;
      var Y3 = function (v) { return T3 + H3 * (1 - v / 2.4); };
      c.strokeStyle = P.line; [0, 1, 2].forEach(function (v) { c.beginPath(); c.moveTo(L, Y3(v)); c.lineTo(W - R, Y3(v)); c.stroke(); text(c, String(v), L - 6, Y3(v) + 4, P.muted, 'right'); });
      c.strokeStyle = P.muted; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(L, Y3(2 * LOG2)); c.lineTo(W - R, Y3(2 * LOG2)); c.stroke(); c.setLineDash([]);
      text(c, '2·log 2 = 1.386（平衡时判别器的损失）', W - R - 4, Y3(2 * LOG2) - 4, P.muted, 'right');
      var hs = st.hist, n = hs.length, span = Math.max(300, n);
      [[0, P.p[2], '判别器损失'], [1, P.p[1], '生成器损失']].forEach(function (s, k) {
        c.beginPath(); for (var j = 0; j < n; j++) { var v = hs[j][s[0]]; c[j ? 'lineTo' : 'moveTo'](L + (W - L - R) * j / span, Y3(Math.max(-0.1, Math.min(2.4, v)))); }
        c.strokeStyle = s[1]; c.lineWidth = 1.5; c.stroke(); text(c, s[2], L + 6 + 90 * k, T3 + 12, s[1]);
      });
      // readout
      var mix = gan.mix, fr = mix.map(function () { return 0; });
      xs.forEach(function (v) { var bi = 0, bd = 1e9; mix.forEach(function (q, j) { var dd = Math.abs(v - q[1]); if (dd < bd) { bd = dd; bi = j; } }); if (bd < 3 * mix[bi][2]) fr[bi]++; });
      if (gan.it >= 300) { fr.forEach(function (f, j) { var v = f / xs.length; if (!st.minC || v < st.minC[0] - 1e-9) st.minC = [v, j, gan.it]; }); }
      var o = $('g3-out');
      if (o) o.textContent = '第 ' + gan.it + ' 轮' + (gan.it ? '，判别器损失 ' + gan.ld.toFixed(3) + '，生成器损失 ' + gan.lg.toFixed(3) : '') + '。各个峰附近的生成样本占比：' + fr.map(function (f) { return Math.round(100 * f / xs.length) + '%'; }).join(' / ') + '（理想是 ' + mix.map(function (q) { return Math.round(100 * q[0]) + '%'; }).join(' / ') + '）' + (st.minC && mix.length > 1 ? '。第 300 轮以后，某个峰的占比最低掉到过 ' + Math.round(100 * st.minC[0]) + '%（第 ' + (st.minC[1] + 1) + ' 个峰，第 ' + st.minC[2] + ' 轮）' : '') + '。';
    }
    function loop() {
      if (!st.play) return;
      var n = Math.max(1, Math.round(8 / Math.max(1, (st.k + st.g) / 2)));
      for (var j = 0; j < n; j++) { M.iterate(gan); if (gan.it % 5 === 0) st.hist.push([gan.ld, gan.lg]); }
      if (st.hist.length > 1200) st.hist = st.hist.filter(function (_, j) { return j % 2 === 0; });
      draw();
      if (gan.it >= 6000) { setPlay(false); return; }
      raf = requestAnimationFrame(loop);
    }
    var pb = $('g3-play');
    function setPlay(on) { st.play = on; pb.textContent = on ? '❚❚ 暂停' : '▶ 训练'; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(loop); }
    pb.addEventListener('click', function () { setPlay(!st.play); });
    $('g3-re').addEventListener('click', function () { st.seed++; reset(); });
    $('g3-reset').addEventListener('click', function () { reset(); });
    seg('g3-data', function (v) { st.data = v; reset(); });
    seg('g3-loss', function (v) { st.loss = v; sync(); });
    ['k', 'g'].forEach(function (key) { var s = $('g3-' + key); s.addEventListener('input', function () { st[key] = +s.value; $('g3-' + key + '-o').textContent = s.value; sync(); }); });
    seg('g3-pre', function (v) {
      var p = { std: ['two', 'ns', 1, 1, 1], three: ['three', 'ns', 1, 1, 2], helv: ['three', 'ns', 1, 5, 2] }[v];
      st.data = p[0]; st.loss = p[1]; st.k = p[2]; st.g = p[3]; st.seed = p[4];
      [['g3-data', st.data], ['g3-loss', st.loss]].forEach(function (q) { $(q[0]).querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === q[1] ? 'true' : 'false'); }); });
      $('g3-k').value = st.k; $('g3-k-o').textContent = st.k; $('g3-g').value = st.g; $('g3-g-o').textContent = st.g;
      reset(); setPlay(true);
    });
    onTheme(draw);
    reset();
    if (!REDUCED && window.IntersectionObserver) {
      var started = false;
      new IntersectionObserver(function (es) { if (!started && es[0].isIntersecting) { started = true; setPlay(true); } }, { threshold: 0.3 }).observe(root);
    }
  })();

  // ======================================================================
  // 图 4：min_x max_y xy 上的梯度下降/上升
  // ======================================================================
  (function () {
    var root = $('w-g4'); if (!root) return;
    var st = { mode: 'sim', lr: 0.2, n: 60 };
    function traj() {
      var x = 1, y = 0.5, pts = [[x, y]], e = st.lr;
      for (var i = 0; i < st.n; i++) {
        if (st.mode === 'sim') { var nx = x - e * y, ny = y + e * x; x = nx; y = ny; }
        else { x = x - e * y; y = y + e * x; }
        pts.push([x, y]);
      }
      return pts;
    }
    function draw() {
      var K = mk('g4-cv', 680, 372); if (!K) return; var c = K.c, P = pal(root);
      var cx = 340, cy = 180, S = 42;
      c.strokeStyle = P.line; c.lineWidth = 1;
      for (var g = -4; g <= 4; g++) { c.beginPath(); c.moveTo(cx + g * S, 10); c.lineTo(cx + g * S, 350); c.stroke(); c.beginPath(); c.moveTo(cx - 4 * S, cy - g * S); c.lineTo(cx + 4 * S, cy - g * S); c.stroke(); }
      text(c, 'x（生成器参数，想让 xy 变小）', cx + 4 * S, cy + 4 * S + 2 > 350 ? 356 : cy + 4 * S + 14, P.muted, 'right');
      text(c, 'y（判别器参数，想让 xy 变大）', cx + 4, 22, P.muted);
      c.beginPath(); c.arc(cx, cy, 5, 0, 7); c.fillStyle = P.p[2]; c.fill(); text(c, '平衡点 (0, 0)', cx + 8, cy + 16, P.p[2]);
      var pts = traj();
      c.beginPath(); pts.forEach(function (p, i) { var px = cx + p[0] * S, py = cy - p[1] * S; c[i ? 'lineTo' : 'moveTo'](px, py); });
      c.strokeStyle = st.mode === 'sim' ? P.p[1] : P.p[0]; c.lineWidth = 1.8; c.stroke();
      pts.forEach(function (p, i) { if (i % 5) return; c.beginPath(); c.arc(cx + p[0] * S, cy - p[1] * S, 2.2, 0, 7); c.fillStyle = st.mode === 'sim' ? P.p[1] : P.p[0]; c.fill(); });
      c.beginPath(); c.arc(cx + S, cy - 0.5 * S, 4, 0, 7); c.fillStyle = P.fg; c.fill(); text(c, '起点', cx + S + 6, cy - 0.5 * S - 6, P.fg);
      var last = pts[pts.length - 1], r0 = Math.hypot(1, 0.5), r1 = Math.hypot(last[0], last[1]);
      var o = $('g4-out');
      if (o) o.textContent = '走 ' + st.n + ' 步后离平衡点 ' + r1.toFixed(2) + '（起点 ' + r0.toFixed(2) + '）。' + (st.mode === 'sim' ? '同时更新：每步半径乘 √(1+η²) = ' + Math.sqrt(1 + st.lr * st.lr).toFixed(4) + '，越转越远。' : '交替更新：一直绕圈，既不发散也不收敛。');
    }
    seg('g4-m', function (v) { st.mode = v; draw(); });
    var s = $('g4-lr'); s.addEventListener('input', function () { st.lr = +s.value; $('g4-lr-o').textContent = st.lr.toFixed(2); draw(); });
    var n = $('g4-n'); n.addEventListener('input', function () { st.n = +n.value; $('g4-n-o').textContent = st.n; draw(); });
    onTheme(draw); draw();
  })();
})();
