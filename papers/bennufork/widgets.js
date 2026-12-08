// BennuFork 精读页交互图：
// 1. #w-gate  嫁接门槛：第 6 轮 12 个候选（两种规则对照）+ 门槛接受概率模拟器（独立二项噪声模型）
// 2. #w-board 榜单与逐变体：表 5 总分（论文口径 / 不含 Open 口径）+ 54 个变体的 Wilson 区间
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
    var w = wrap.clientWidth, tw = tip.offsetWidth || 200, th = tip.offsetHeight || 60;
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
  // 表 7（附录 B）：sprout 成功数、start 成功数、总回合、最差布局差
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

  // 可复现的随机数（mulberry32）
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
      // 对照：只各跑一次同样 L 个布局、候选多成功 1 回合就算“更好”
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
      var W = 720, L = 150, R = 150, T = 30, rowH = 24, B = 34;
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
        el('text', { x: W - 30, y: y + 4, 'text-anchor': 'end', 'class': 'viz-tick', style: wl ? 'fill:var(--p2);font-weight:600' : 'fill:var(--muted)' }, g, (d.w > 0 ? '+' : '') + d.w);
        if (d.n % 3 !== 0) el('text', { x: W - 8, y: y + 4, 'text-anchor': 'end', 'class': 'viz-tick', style: 'fill:var(--p4)' }, g, '※');
        g.onmousemove = g.onclick = function (ev) {
          var r = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title">' + d.t + '（sprout ' + d.s + '）</div>' +
            '<div class="tip-val">候选 ' + d.c + '/' + d.n + ' · 基线 ' + d.b + '/' + d.n + ' · Δ = ' + (delta >= 0 ? '+' : '') + delta + '</div>' +
            '<div class="tip-sub">最差布局差 ' + d.w + '；只看 Δ：' + (passMargin ? '嫁接' : '拒绝') + '；完整规则：' + (passFull ? '嫁接' : '拒绝') + '</div>' +
            (d.n % 3 !== 0 ? '<div class="tip-sub">※ 总回合 ' + d.n + ' 不是 3 的倍数，与“每布局 ×3”对不上（读者注 5）</div>' : '');
          placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
        };
        g.onmouseleave = function () { if (tip) tip.hidden = true; };
      });
      if (out) {
        out.textContent = gRule === 'full'
          ? '完整规则（Δ ≥ 3 且没有任何布局少 2 次及以上）：12 个候选嫁接 ' + grafted + ' 个。插钥匙（b）多赢 6 回合，但有一个布局从 3/3 掉到 1/3，被逐布局条款拦下。'
          : '只看总差 Δ ≥ 3：12 个候选会嫁接 ' + grafted + ' 个，比完整规则多出 ' + flips.map(function (d) { return d.t + '（' + d.s + '）'; }).join('、') + '。※ 标出总回合不是 3 的倍数的两行。';
      }
    } else {
      // 模拟器：接受概率随真实提升变化的曲线
      var W2 = 720, L2 = 56, R2 = 24, T2 = 22, B2 = 44, H2 = 300;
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
      el('text', { x: (L2 + W2 - R2) / 2, y: H2 - 6, 'text-anchor': 'middle', 'class': 'viz-tick' }, svg, '候选相对基线的真实成功率提升（百分点，每个布局相同）');
      el('line', { x1: X2(0), x2: X2(0), y1: T2, y2: H2 - B2, stroke: 'var(--line-strong)', 'stroke-width': 1.2, 'stroke-dasharray': '3,3' }, svg);
      el('text', { x: X2(0) + 4, y: T2 + 10, 'class': 'viz-tick' }, svg, '真实无提升');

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
      var i0 = ups.indexOf(0), i10 = ups.indexOf(0.1);
      if (out) {
        out.textContent = '设 ' + sim.L + ' 个保留布局、基线成功率 ' + Math.round(sim.p * 100) + '%、每布局重复 ' + sim.k + ' 次，两臂独立二项噪声：真实无提升时，论文规则误嫁接 ' + fmt(res[i0].full * 100) + '%，只看 Δ ≥ 3 为 ' + fmt(res[i0].margin * 100) + '%，“各跑一次多赢 1 回合”为 ' + fmt(res[i0].single * 100) + '%；真实提升 10 个百分点时，论文规则只有 ' + fmt(res[i10].full * 100) + '% 的概率通过。（每点 3,000 次模拟；真实噪声还有批次漂移等，见读者注 6）';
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

  // ================= 图 2：榜单与逐变体 =================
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
  // 附录 D：[组, 任务, SR, Score, 回合数]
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
        var t = el('text', { x: lx + 14, y: T - 13, 'class': 'viz-tick', style: 'fill:var(--fg)' }, svg, kindLab(k));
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
            '<div class="tip-sub">表 5 写的总分 ' + fmt(d.s) + ' / SR ' + fmt(d.sr) + '%；五组平均 ' + fmt(d.g.reduce(function (a, b) { return a + b; }, 0) / 5, 2) + '，不含开放 ' + fmt((d.g[0] + d.g[1] + d.g[2] + d.g[3]) / 4, 2) + '</div>' +
            '<div class="tip-sub">' + kindLab(d.k) + '（按图 2b 的标记）</div>';
          placeTip(tip, wrap, ev.clientX - rr.left, ev.clientY - rr.top);
        };
        g.onmouseleave = function () { if (tip) tip.hidden = true; };
      });
      if (out) {
        out.textContent = bMode === 'five'
          ? '论文口径：五个能力组等权平均（表 5，榜单数据取于 2026-11-03）。BennuFork 按五组一位小数复算是 86.36，按附录 D 逐任务复算是 86.35（SUBMISSION.md 也写 86.35）。'
          : '不含开放：Agent 赛道 2026-11-14 起的平均分不计开放组（本站 WALL-OSS-0.5 页的榜单记录）。这时 WALL-OSS-1.0-lite 升到 48.05，与本站 11-24 抓取的值一致，排到 WorldScape-R²SI 之前；BennuFork 为 85.98（SUBMISSION.md 写 85.96）。';
      }
    } else {
      // 54 个变体：SR 与 Wilson 95% 区间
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
      if (out) out.textContent = '附录 D 的 54 个变体（seed 2，每个变体一回合一布局）。泛化组每个变体只有 25 回合，成功率 80% 时 95% 区间约 61%–91%；独立任务 50 回合时约 67%–89%。和论文说的“每个任务约 ±10 分噪声”同一量级。organize_table 成功率 30% 但进度分 76.5，长程组的进度分比成功率高 15 分。';
    }
  }

  function init() {
    segInit('gate-mode', function (v) { gMode = v; drawGate(); });
    segInit('gate-rule', function (v) { gRule = v; drawGate(); });
    segInit('board-mode', function (v) { bMode = v; drawBoard(); });
    initGateSim();
    drawGate();
    drawBoard();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
