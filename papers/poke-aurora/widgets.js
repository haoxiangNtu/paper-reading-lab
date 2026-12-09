// Poke-Aurora 精读页交互图（100% 自绘，不引用官网 © 2026 Poke 保留图片）：
// 1. #w-rc    Robocurve RoboDojo-RC Tier 1 全景（18 系统榜单 / 6 任务 120 试透视 / 分数-耗时散点）
// 2. #w-mrc   MRC（调制残差耦合）vs 朴素 MoT 原理对照 + RoboAPI v0.5.0 单/双臂接口合约
// 3. #w-self  官方自测零样本（5 模型 + 隐含权重还原）/ 数据缩放（标出 3 个暂定值）/ 双臂少样本（6 任务 Fisher 检验）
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
    pa: '#0f766e',
    paLight: '#14b8a6',
    agent: '#7c3aed',
    llm: '#2563eb',
    robot: '#d95f02',
    pi05: '#64748b',
    molmo: '#94a3b8',
    warn: '#dc2626',
    amber: '#d97706',
    gray: '#7c8696'
  };

  // ================= 1. #w-rc Robocurve RoboDojo-RC Tier 1 全景 =================
  var RC18 = [
    { m: 'GPT-6.2 Astra (Codex)',     cat: 'agent', mean: 97.3, full: 92.5, t: 5.6,  cost: 9.46,  pTime: true,  pCost: true },
    { m: 'Gemini 4 Neon (Antigrav.)', cat: 'agent', mean: 89.7, full: 73.3, t: 37.5, cost: 5.46,  pTime: false, pCost: true },
    { m: 'Fable 5.2 (Claude Code)',   cat: 'agent', mean: 89.0, full: 71.7, t: 9.7,  cost: 12.08, pTime: false, pCost: false },
    { m: 'Waddle-1 (LLM System)',     cat: 'llm',   mean: 81.4, full: 53.3, t: 7.4,  cost: 2.46,  pTime: false, pCost: true },
    { m: 'GPT-6.2 Astra (standalone)',cat: 'llm',   mean: 65.7, full: 25.8, t: 2.7,  cost: 10.51, pTime: true,  pCost: false },
    { m: 'Poke-Aurora Dual 1110',     cat: 'pa',    mean: 60.6, full: 28.3, t: 3.6,  cost: 0.00,  pTime: false, pCost: true },
    { m: 'Dream-1',                   cat: 'robot', mean: 59.5, full: 26.7, t: 1.5,  cost: 0.15,  pTime: true,  pCost: false },
    { m: 'Fable 5.2 (standalone)',    cat: 'llm',   mean: 57.5, full: 25.0, t: 4.5,  cost: 5.93,  pTime: false, pCost: false },
    { m: 'Gemini 4 Carbon',           cat: 'llm',   mean: 54.5, full: 24.2, t: 32.1, cost: 2.16,  pTime: false, pCost: false },
    { m: 'Gemini 4 Argon',            cat: 'llm',   mean: 48.2, full: 17.5, t: 20.5, cost: 2.34,  pTime: false, pCost: false },
    { m: 'GPT-6 Astra (high)',        cat: 'llm',   mean: 42.5, full: 12.5, t: 4.0,  cost: 3.48,  pTime: false, pCost: false },
    { m: 'GPT-6.1 Sol',               cat: 'llm',   mean: 41.7, full: 13.3, t: 4.0,  cost: 2.15,  pTime: false, pCost: false },
    { m: 'Opus 5.5 (high)',           cat: 'llm',   mean: 38.2, full: 10.8, t: 3.1,  cost: 2.23,  pTime: false, pCost: false },
    { m: 'Gemini 3.8 Flash',          cat: 'llm',   mean: 36.2, full: 13.3, t: 7.2,  cost: 0.66,  pTime: false, pCost: false },
    { m: 'GPT-6 Sol',                 cat: 'llm',   mean: 22.0, full: 4.2,  t: 3.7,  cost: 0.95,  pTime: false, pCost: false },
    { m: 'MolmoAct2',                 cat: 'robot', mean: 19.5, full: 6.7,  t: 0.8,  cost: 0.07,  pTime: true,  pCost: false },
    { m: 'GPT-5.6 Sol',               cat: 'llm',   mean: 14.9, full: 0.8,  t: 3.6,  cost: 1.77,  pTime: false, pCost: false },
    { m: 'GR00T N1.7',                cat: 'robot', mean: 9.5,  full: 0.0,  t: 0.9,  cost: 0.05,  pTime: false, pCost: false }
  ];

  var RC_TASKS = [
    { name: 'Stack bowls（叠碗）',          mean: 96.3, full: 19, ik: 3,  mg: 0, t: 1.94 },
    { name: 'Store in safe（放进保险箱）',   mean: 78.8, full: 10, ik: 13, mg: 3, t: 3.15 },
    { name: 'Stand up bottles（立起瓶子）',  mean: 74.5, full: 4,  ik: 29, mg: 3, t: 6.06 },
    { name: 'Sort objects（分类物品）',      mean: 45.8, full: 1,  ik: 26, mg: 6, t: 3.94 },
    { name: 'Cap pen（给笔盖帽）',           mean: 38.3, full: 0,  ik: 20, mg: 1, t: 3.71 },
    { name: 'Pack & pour fruit（装倒水果）', mean: 30.0, full: 0,  ik: 14, mg: 5, t: 3.13 }
  ];

  (function buildRC() {
    var svg = document.getElementById('svg-rc');
    var tip = document.getElementById('tip-rc');
    var wrap = document.getElementById('stage-rc');
    var ro = document.getElementById('ro-rc');
    if (!svg) return;
    var mode = 'board_mean';

    function catCol(c) { return c === 'pa' ? COL.pa : (c === 'agent' ? COL.agent : (c === 'robot' ? COL.robot : COL.llm)); }
    function catName(c) { return c === 'pa' ? 'Poke-Aurora (机器人模型)' : (c === 'agent' ? 'Coding Agent' : (c === 'robot' ? '其他机器人模型' : 'LLM / LLM 系统')); }

    function renderBoard(metric) {
      clear(svg);
      var rows = RC18.slice().sort(function (a, b) { return b[metric] - a[metric]; });
      var rowH = 21, top = 34, bot = 28, L = 196, R = 64, W = 820;
      var H = top + rows.length * rowH + bot;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var cw = W - L - R;
      function sx(v) { return L + (v / 100) * cw; }

      var leg = [['Poke-Aurora', COL.pa], ['其他机器人模型', COL.robot], ['Coding Agent', COL.agent], ['LLM / LLM系统', COL.llm]];
      var lx = 18;
      leg.forEach(function (it) {
        el('rect', { x: lx, y: 10, width: 10, height: 10, rx: 1.5, fill: it[1] }, svg);
        el('text', { x: lx + 14, y: 19, fill: 'var(--fg)', style: 'font:11px var(--font-body)' }, svg, it[0]);
        lx += it[0].length * 9 + 36;
      });

      [0, 20, 40, 60, 80, 100].forEach(function (t) {
        var x = sx(t);
        el('line', { x1: x, y1: top, x2: x, y2: H - bot, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - 10, 'text-anchor': 'middle', class: 'viz-tick' }, svg, t + '%');
      });

      rows.forEach(function (r, idx) {
        var y = top + idx * rowH;
        var col = catCol(r.cat);
        var isPA = r.cat === 'pa';
        if (isPA) el('rect', { x: 6, y: y, width: W - 12, height: rowH, rx: 2, fill: 'rgba(15,118,110,0.09)' }, svg);
        el('text', { x: L - 10, y: y + 14.5, 'text-anchor': 'end', fill: isPA ? col : 'var(--fg)', style: 'font:' + (isPA ? '700' : '500') + ' 11.5px var(--font-body)' }, svg, (idx + 1) + '. ' + r.m);
        var v = r[metric];
        var bw = Math.max(2, sx(v) - L);
        el('rect', { x: L, y: y + 4, width: bw, height: 13, rx: 2, fill: col, opacity: isPA ? 0.96 : 0.78 }, svg);
        el('text', { x: L + bw + 6, y: y + 14.5, fill: isPA ? col : 'var(--muted)', style: 'font:' + (isPA ? '700' : '500') + ' 10.5px var(--font-mono)' }, svg, fmt(v) + '%');

        var hit = el('rect', { x: 0, y: y, width: W, height: rowH, fill: 'transparent', style: 'cursor:pointer' }, svg);
        hit.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML = '<div class="tip-title"><i style="background:' + col + '"></i>' + r.m + '</div>' +
            '<div class="tip-val">进度均分 <b>' + fmt(r.mean) + '%</b> · 端到端全通 <b>' + fmt(r.full) + '%</b></div>' +
            '<div class="tip-sub">' + catName(r.cat) + ' · 耗时 ' + fmt(r.t) + ' min · 用户计费 $' + fmt(r.cost, 2) + '/次</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        hit.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (ro) ro.textContent = metric === 'mean'
        ? 'Robocurve 18 系统平均进度分：Poke-Aurora 以 60.6% 排总榜第 6、机器人模型第 1（仅领先 Dream-1 的 59.5% 约 1.1 pp），落后于 3 个编码代理（89.0%–97.3%）、Waddle-1（81.4%）和单模型 GPT-6.2 Astra（65.7%）。'
        : 'Robocurve 18 系统端到端全通率（Scored 1.0，n=120）：Poke-Aurora 34/120 = 28.3%（95% CI [21.0%, 37.0%]）列总榜第 5、单模型第 1，与 Dream-1（32/120 = 26.7%，Fisher p=0.885）和单模型 GPT-6.2（31/120 = 25.8%，p=0.772）在统计上分不开。';
    }

    function renderTasks() {
      clear(svg);
      var rowH = 44, top = 38, bot = 30, L = 204, R = 198, W = 820;
      var H = top + RC_TASKS.length * rowH + bot;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var cw = W - L - R;
      function sx(v) { return L + (v / 100) * cw; }

      var leg = [['平均进度分 (%)', COL.pa], ['端到端全通 1.0 (%)', COL.robot], ['IK 无解跳过调用 (%)', COL.warn]];
      var lx = 18;
      leg.forEach(function (it) {
        el('rect', { x: lx, y: 10, width: 10, height: 10, rx: 1.5, fill: it[1] }, svg);
        el('text', { x: lx + 14, y: 19, fill: 'var(--fg)', style: 'font:11px var(--font-body)' }, svg, it[0]);
        lx += it[0].length * 9 + 46;
      });
      var colX = W - 138;
      el('text', { x: colX, y: 19, fill: 'var(--muted)', style: 'font:600 10.5px var(--font-mono)' }, svg, '全通 / 65°C 过热停机');

      [0, 20, 40, 60, 80, 100].forEach(function (t) {
        var x = sx(t);
        el('line', { x1: x, y1: top, x2: x, y2: H - bot, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - 10, 'text-anchor': 'middle', class: 'viz-tick' }, svg, t + '%');
      });

      RC_TASKS.forEach(function (r, idx) {
        var y = top + idx * rowH;
        if (idx % 2 === 1) el('rect', { x: L, y: y, width: cw, height: rowH, fill: 'var(--bg2)', opacity: 0.45 }, svg);
        el('text', { x: L - 10, y: y + 25, 'text-anchor': 'end', fill: 'var(--fg)', style: 'font:600 11.5px var(--font-body)' }, svg, r.name);

        var fullPct = (r.full / 20) * 100;
        // Bar 1: Mean score
        el('rect', { x: L, y: y + 5, width: Math.max(2, sx(r.mean) - L), height: 9, rx: 1.5, fill: COL.pa }, svg);
        el('text', { x: sx(r.mean) + 5, y: y + 13, fill: COL.pa, style: 'font:600 10px var(--font-mono)' }, svg, fmt(r.mean) + '%');
        // Bar 2: Full 1.0
        el('rect', { x: L, y: y + 17, width: Math.max(2, sx(fullPct) - L), height: 9, rx: 1.5, fill: COL.robot }, svg);
        el('text', { x: sx(fullPct) + 5, y: y + 25, fill: COL.robot, style: 'font:600 10px var(--font-mono)' }, svg, fmt(fullPct, 0) + '%');
        // Bar 3: IK skipped
        el('rect', { x: L, y: y + 29, width: Math.max(2, sx(r.ik) - L), height: 7, rx: 1.5, fill: COL.warn, opacity: 0.78 }, svg);
        el('text', { x: sx(r.ik) + 5, y: y + 36, fill: COL.warn, style: 'font:10px var(--font-mono)' }, svg, 'IK跳过 ' + r.ik + '%');

        // Right column: exact 1.0 count + motor guard
        el('text', { x: colX, y: y + 18, fill: r.full === 0 ? COL.warn : 'var(--fg)', style: 'font:700 11px var(--font-mono)' }, svg, r.full + '/20 全通');
        el('text', { x: colX, y: y + 34, fill: r.mg >= 4 ? COL.warn : 'var(--muted)', style: 'font:10.5px var(--font-mono)' }, svg, '过热停 ' + r.mg + ' 试 · 均 ' + fmt(r.t, 1) + 'm');

        var hit = el('rect', { x: 0, y: y, width: W, height: rowH, fill: 'transparent', style: 'cursor:pointer' }, svg);
        hit.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML = '<div class="tip-title"><i style="background:' + COL.pa + '"></i>' + r.name + '</div>' +
            '<div class="tip-val">均分 <b>' + fmt(r.mean) + '%</b> · 全通 <b>' + r.full + '/20 (' + fmt(fullPct, 0) + '%)</b></div>' +
            '<div class="tip-sub">IK 无解跳过 ' + r.ik + '% · 65°C 过热提前停机 ' + r.mg + '/20 试 · 达峰均时 ' + fmt(r.t, 2) + ' min</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        hit.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (ro) ro.textContent = '120 试两极分化剧烈：34 次全通中 29 次（85.3%）集中在叠碗（19/20）与保险箱（10/20）；盖笔帽与装倒水果均为 0/20，分类仅 1/20；全 20,987 次调用中有 3,589 次（17%）因 IK 无解被跳过，18 试因 65°C 电机过热提前终止。';
    }

    function renderTradeoff() {
      clear(svg);
      var W = 820, H = 300;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var L = 66, R = 36, T = 36, B = 48;
      var cw = W - L - R, ch = H - T - B;
      var minLog = Math.log10(0.6), maxLog = Math.log10(48);
      function sx(t) { return L + ((Math.log10(t) - minLog) / (maxLog - minLog)) * cw; }
      function sy(s) { return T + ch - (s / 105) * ch; }

      [0, 20, 40, 60, 80, 100].forEach(function (v) {
        var y = sy(v);
        el('line', { x1: L, y1: y, x2: W - R, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, v + '%');
      });
      [1, 2, 5, 10, 20, 40].forEach(function (t) {
        var x = sx(t);
        el('line', { x1: x, y1: T, x2: x, y2: T + ch, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - 24, 'text-anchor': 'middle', class: 'viz-tick' }, svg, t + ' min');
      });
      el('text', { x: L + cw / 2, y: H - 6, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:11.5px var(--font-body)' }, svg, '单次尝试耗时（分钟，对数轴；越靠左越快）');
      el('text', { x: 18, y: 18, fill: 'var(--muted)', style: 'font:600 11px var(--font-body)' }, svg, '纵轴：平均进度分 (%)');

      var leg = [['Poke-Aurora', COL.pa], ['其他机器人', COL.robot], ['Coding Agent', COL.agent], ['LLM', COL.llm], ['耗时帕累托前沿', COL.amber]];
      var lx = 175;
      leg.forEach(function (it) {
        el('circle', { cx: lx + 5, cy: 14, r: 4.5, fill: it[1] }, svg);
        el('text', { x: lx + 14, y: 18, fill: 'var(--fg)', style: 'font:11px var(--font-body)' }, svg, it[0]);
        lx += it[0].length * 9 + 34;
      });

      // Pareto frontier line for time: MolmoAct2(0.8,19.5) -> Dream-1(1.5,59.5) -> GPT-6.2(2.7,65.7) -> Codex(5.6,97.3)
      var pf = RC18.filter(function (r) { return r.pTime; }).sort(function (a, b) { return a.t - b.t; });
      el('path', {
        d: pf.map(function (p, i) { return (i === 0 ? 'M' : 'L') + sx(p.t) + ',' + sy(p.mean); }).join(' '),
        fill: 'none', stroke: COL.amber, 'stroke-width': 1.8, 'stroke-dasharray': '5,3'
      }, svg);

      var LABELS = {
        'GPT-6.2 Astra (Codex)': [-8, -4, 'end'],
        'Gemini 4 Neon (Antigrav.)': [-4, -10, 'end'],
        'Fable 5.2 (Claude Code)': [8, 4, 'start'],
        'Waddle-1 (LLM System)': [8, 4, 'start'],
        'GPT-6.2 Astra (standalone)': [-8, -7, 'end'],
        'Poke-Aurora Dual 1110': [-11, 14, 'end'],
        'Dream-1': [-8, -6, 'end'],
        'MolmoAct2': [8, 4, 'start'],
        'GR00T N1.7': [8, 4, 'start']
      };

      RC18.forEach(function (r) {
        var cx = sx(r.t), cy = sy(r.mean);
        var col = catCol(r.cat);
        var isPA = r.cat === 'pa';
        var c = el('circle', {
          cx: cx, cy: cy, r: isPA ? 7 : 5, fill: col,
          stroke: isPA ? 'var(--fg)' : 'var(--surface)', 'stroke-width': isPA ? 2 : 1.3,
          style: 'cursor:pointer'
        }, svg);
        if (LABELS[r.m]) {
          var lb = LABELS[r.m];
          el('text', {
            x: cx + lb[0], y: cy + lb[1], 'text-anchor': lb[2],
            fill: isPA ? COL.pa : 'var(--fg)', style: 'font:' + (isPA ? '700' : '600') + ' 10.5px var(--font-body)'
          }, svg, r.m.replace(' (standalone)', '').replace(' (LLM System)', ''));
        }
        c.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML = '<div class="tip-title"><i style="background:' + col + '"></i>' + r.m + '</div>' +
            '<div class="tip-val">进度分 <b>' + fmt(r.mean) + '%</b> · 耗时 <b>' + fmt(r.t) + ' min</b></div>' +
            '<div class="tip-sub">耗时前沿：' + (r.pTime ? '是' : '否') + ' · 计费前沿：' + (r.pCost ? '是' : '否') + ' ($' + fmt(r.cost, 2) + '/次)</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        c.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (ro) ro.textContent = 'Robocurve 分数-耗时散点：Dream-1（59.5%, 1.5 min）与单模型 GPT-6.2 Astra（65.7%, 2.7 min）都在耗时帕累托前沿上；Poke-Aurora（60.6%, 3.6 min，比 Dream-1 慢 2.4×）不在耗时前沿，仅因非商预览免收用户费用（$0.00）而登上“计费帕累托前沿”。';
    }

    function render() {
      if (mode === 'board_mean') renderBoard('mean');
      else if (mode === 'board_full') renderBoard('full');
      else if (mode === 'tasks') renderTasks();
      else renderTradeoff();
    }
    segInit('seg-rc', function (v) { mode = v; render(); });
    render();
  })();

  // ================= 2. #w-mrc MRC vs MoT + RoboAPI v0.5.0 合约 =================
  var MRC_INFO = {
    mot: '<b>朴素 MoT（Mixture-of-Transformers）痛点</b>：视频塔与动作塔在联合注意力中共享同一个 Softmax 归一化。训练初期引入的新模态 token 会直接抢占各模块原生输入上的注意力权重，且独立预训练模块间的 Q/K 特征空间尚未对齐，导致传向深层的特征分布漂移、损坏原有视频预训练知识。',
    native: '<b>MRC 原生自注意分支（Native Branch）</b>：每个预训练模块保持完全独立的原生注意力计算与独立 Softmax 归一化，确保初始化阶段（当耦合门控为 0 时）模型行为与各自预训练底座逐位一致，零分布冲击。',
    couple: '<b>MRC 独立耦合分支（Coupling Branch）</b>：另辟一条跨模态注意力路径，聚合本模块与外部可关注模块的表征，并使用<b>独立的 Softmax 归一化</b>——跨模态交互不再挤占原生分支的注意力预算。',
    gate: '<b>零初始化输入相关门控 + 残差投影（Zero-Init Gating）</b>：耦合分支输出经可学习投影与<b>零初始化（zero-init）且依赖当前输入的门控</b>调制后，以残差增量加回原生表征。随训练推进逐步打开信息通路，官方称视频目标与动作目标的梯度余弦对齐度显著高于 MoT（注：原文未公布数学公式与参数量）。',
    api_s: '<b>RoboAPI 单臂合约（UR5/5e/7e、Franka FR3/Panda + Robotiq 2F-85）</b>：协议 <code>openai-chat-policy-v2</code>；输入 1 路腕部鱼眼 RGB（Insta360 Ace Pro 2 超广角或 DJI Action 6 增广镜，1280×720→640×360 @ 30 FPS，<b>严禁去畸变或裁剪</b>）+ 8 维绝对法兰状态 <code>[x,y,z,qx,qy,qz,qw,g]</code>（需 Home + A/B/C 三点桌面标定）；输出 <code>[40, 8]</code> 绝对位姿目标块。',
    api_d: '<b>RoboAPI 双臂合约（默认参考本体 <code>yam</code>，Robocurve 实测同款）</b>：创建会话须显式绑定 <code>robot: "yam"</code>；输入 3 路 640×480（4:3）RGB（头 <code>camera_ego</code> + 左/右腕）+ <b>20 维绝对状态</b>（每臂 10 维：<code>xyz + rot6d(列优先6维) + gripper</code>）；输出 <code>[T, 20]</code>，控制台默认派发切片 <b><code>[10, 42)</code> = 32 步</b>（前跳过 10 步补偿云端往返延迟），每轮须提交 <code>role=tool</code> 执行回执！'
  };

  (function buildMRC() {
    var svg = document.getElementById('svg-mrc');
    var detail = document.getElementById('mrc-detail');
    var ro = document.getElementById('ro-mrc');
    if (!svg) return;
    var mode = 'mrc';
    var sel = 'gate';

    function box(id, x, y, w, h, accent, t1, t2, t3) {
      var active = sel === id;
      var g = el('g', { style: 'cursor:pointer' }, svg);
      el('rect', {
        x: x, y: y, width: w, height: h, rx: 4,
        fill: active ? 'var(--surface)' : 'var(--bg2)',
        stroke: active ? accent : 'var(--line-strong)',
        'stroke-width': active ? 2.2 : 1.1
      }, g);
      el('rect', { x: x, y: y, width: 4.5, height: h, rx: 1, fill: accent }, g);
      el('text', { x: x + 13, y: y + 20, fill: 'var(--fg)', style: 'font:600 12px var(--font-body)' }, g, t1);
      if (t2) el('text', { x: x + 13, y: y + 37, fill: accent, style: 'font:600 10.5px var(--font-mono)' }, g, t2);
      if (t3) el('text', { x: x + 13, y: y + 53, fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, g, t3);
      g.addEventListener('click', function () { sel = id; render(); });
    }

    function renderMRC() {
      clear(svg);
      svg.setAttribute('viewBox', '0 0 820 278');
      var defs = el('defs', {}, svg);
      var mk = el('marker', { id: 'pa-arr', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
      el('path', { d: 'M0,1 L9,5 L0,9 Z', fill: 'var(--muted)' }, mk);
      var mkT = el('marker', { id: 'pa-arr-t', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
      el('path', { d: 'M0,1 L9,5 L0,9 Z', fill: COL.pa }, mkT);

      // Left column: Naive MoT
      el('text', { x: 18, y: 20, fill: COL.warn, style: 'font:700 12px var(--font-body)' }, svg, '对比基线 · 朴素 MoT（单一共享 Softmax）');
      box('mot', 18, 32, 260, 178, COL.warn,
        '共享注意力分布（Joint Softmax）',
        'Attn([Q_vid, Q_act], [K_vid, K_act])',
        '跨模态 token 抢占原生注意力权重');
      el('text', { x: 31, y: 108, fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, svg, '• 预训练 Q/K 空间未对齐即强行混合');
      el('text', { x: 31, y: 127, fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, svg, '• 破坏视频模块原始特征分布');
      el('text', { x: 31, y: 146, fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, svg, '• 须同时学跨模态交互与修补偏移');
      el('text', { x: 31, y: 168, fill: COL.warn, style: 'font:600 10.5px var(--font-mono)' }, svg, '→ 视频-动作梯度对齐度较低');

      // Right area: MRC
      el('text', { x: 306, y: 20, fill: COL.pa, style: 'font:700 12px var(--font-body)' }, svg, 'Poke-Aurora · 调制残差耦合 MRC（双路径独立归一化 + 零初始化门控）');
      box('native', 306, 32, 236, 72, COL.llm,
        '1. 原生自注意路径（Native）',
        '独立 Softmax · 零分布偏移',
        '原封保留视频/动作底座原计算');

      box('couple', 564, 32, 238, 72, COL.robot,
        '2. 耦合分支（Coupling）',
        '独立 Softmax · 聚合自身+他模态',
        '不挤占原生分支的注意力预算');

      box('gate', 306, 134, 496, 76, COL.pa,
        '3. 零初始化输入门控 + 可学习投影 → 残差加回（Residual Update）',
        'h_out = h_native + Proj( Gate(x; init=0) ⊙ h_coupling )',
        '训练起点严格等价原预训练模块 · 随训练渐开耦合 · 视频-动作梯度余弦对齐更高');

      // Arrows
      el('line', { x1: 424, y1: 104, x2: 424, y2: 132, stroke: COL.llm, 'stroke-width': 1.8, 'marker-end': 'url(#pa-arr)' }, svg);
      el('line', { x1: 683, y1: 104, x2: 683, y2: 132, stroke: COL.robot, 'stroke-width': 1.8, 'marker-end': 'url(#pa-arr-t)' }, svg);

      // Footer note
      el('rect', { x: 18, y: 226, width: 784, height: 38, rx: 3, fill: 'var(--bg2)', stroke: 'var(--line)' }, svg);
      el('text', { x: 30, y: 249, fill: 'var(--muted)', style: 'font:11px var(--font-body)' }, svg, '核查注：以上式子据官方博客文字原理示意还原；截至 2026-12-09，官方尚未公布骨干模型名、参数量、精确公式与定量消融表。');

      if (detail) detail.innerHTML = '<div>' + MRC_INFO[sel] + '</div>';
      if (ro) ro.textContent = '点击任意模块查看 MRC 与 MoT 的核心机制区别；MRC 通过双独立 Softmax + 零初始化门控，把跨模态耦合转化为平滑残差微扰。';
    }

    function renderAPI() {
      clear(svg);
      svg.setAttribute('viewBox', '0 0 820 278');
      var defs = el('defs', {}, svg);
      var mk = el('marker', { id: 'pa-arr2', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, defs);
      el('path', { d: 'M0,1 L9,5 L0,9 Z', fill: COL.pa }, mk);

      el('text', { x: 18, y: 20, fill: 'var(--fg)', style: 'font:700 12px var(--font-body)' }, svg, 'RoboAPI v0.5.0（openai-chat-policy-v2）实机闭环协议（核自 developers.pokebot.com）');

      box('api_s', 18, 32, 382, 114, COL.llm,
        '单臂 UMI 鱼眼模式（UR5/5e/7e · Franka + 2F-85）',
        '1 路腕部鱼眼 640×360@30fps（严禁去畸变）',
        'state: 8 维 [xyz, qx,qy,qz,qw, g] → output: [40, 8]');
      el('text', { x: 31, y: 108, fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, svg, '• 标定：Home + A/B/C 桌面 3 点法（法兰中心为 EE）');
      el('text', { x: 31, y: 126, fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, svg, '• 相机：Insta360 Ace Pro 2 / DJI Action 6 实测可互换');

      box('api_d', 420, 32, 382, 114, COL.pa,
        '双臂 3 视角模式（默认参考本体 yam · Robocurve 同款）',
        '3 路 640×480 (4:3)：head + left_wrist + right_wrist',
        'state: 20 维 (2×[xyz, rot6d, g]) → 派发切片 [10, 42)');
      el('text', { x: 433, y: 108, fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, svg, '• 标定：10 cm 净空 + 30 Hz 5 cm 方向试动自检');
      el('text', { x: 433, y: 126, fill: 'var(--muted)', style: 'font:10.5px var(--font-body)' }, svg, '• 延迟补偿：跳过前 10 步执行 32 步；须显式绑定 robot=yam');

      // Session lifecycle strip at bottom
      var steps = [
        ['1. POST /sessions', '绑定 model & robot'],
        ['2. POST /chat/completions', '发图 + state + instruction'],
        ['3. 本地校验 + IK 执行', '越界/无解跳过并记步'],
        ['4. 回传 role=tool 回执', '上报 executed_steps']
      ];
      steps.forEach(function (st, i) {
        var x = 18 + i * 200;
        el('rect', { x: x, y: 170, width: 184, height: 54, rx: 4, fill: 'var(--bg2)', stroke: 'var(--line-strong)' }, svg);
        el('text', { x: x + 10, y: 191, fill: COL.pa, style: 'font:600 10.5px var(--font-mono)' }, svg, st[0]);
        el('text', { x: x + 10, y: 211, fill: 'var(--fg)', style: 'font:10.5px var(--font-body)' }, svg, st[1]);
        if (i < 3) el('line', { x1: x + 184, y1: 197, x2: x + 198, y2: 197, stroke: COL.pa, 'stroke-width': 1.6, 'marker-end': 'url(#pa-arr2)' }, svg);
      });

      el('text', { x: 18, y: 254, fill: 'var(--muted)', style: 'font:11px var(--font-body)' }, svg, '提示：支持非流式 HTTP、OpenAI SDK 直调与 MCP Agent 扩展接口；目前为非商业免费技术预览（streaming=false）。');

      if (detail) detail.innerHTML = '<div>' + MRC_INFO[sel === 'api_s' || sel === 'api_d' ? sel : 'api_d'] + '</div>';
      if (ro) ro.textContent = '核对 developers.pokebot.com v0.5.0：双臂模式默认本体 ID 就是 yam（Robocurve 评测同款硬件），单/双臂输入表示与相机畸变约定完全不同。';
    }

    function render() { if (mode === 'mrc') renderMRC(); else renderAPI(); }
    segInit('seg-mrc', function (v) { mode = v; if (v === 'api' && sel !== 'api_s' && sel !== 'api_d') sel = 'api_d'; if (v === 'mrc' && (sel === 'api_s' || sel === 'api_d')) sel = 'gate'; render(); });
    render();
  })();

  // ================= 3. #w-self 官方自测零样本 / 缩放 / 少样本 =================
  (function buildSelf() {
    var svg = document.getElementById('svg-self');
    var tip = document.getElementById('tip-self');
    var wrap = document.getElementById('stage-self');
    var ro = document.getElementById('ro-self');
    if (!svg) return;
    var mode = 'zs';

    function renderZS() {
      clear(svg);
      var W = 820, H = 290;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var L = 60, R = 28, T = 42, B = 48;
      var cw = W - L - R, ch = H - T - B;
      function sy(v) { return T + ch - (v / 100) * ch; }

      var models = [
        ['Poke-Aurora', COL.pa],
        ['Astra (high fast)', COL.agent],
        ['Dream-1', COL.robot],
        ['π0.5', COL.pi05],
        ['MolmoAct2', COL.molmo]
      ];
      var lx = L;
      models.forEach(function (m) {
        el('rect', { x: lx, y: 12, width: 10, height: 10, rx: 1.5, fill: m[1] }, svg);
        el('text', { x: lx + 14, y: 21, fill: 'var(--fg)', style: 'font:11px var(--font-body)' }, svg, m[0]);
        lx += m[0].length * 8 + 38;
      });

      [0, 20, 40, 60, 80, 100].forEach(function (t) {
        var y = sy(t);
        el('line', { x1: L, y1: y, x2: W - R, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, t + '%');
      });

      var groups = [
        { lab: '全部任务均值', sub: 'Overall', vals: [74.1, 56.7, 37.8, 25.2, 18.6] },
        { lab: '物品转移与整理', sub: '隐含权重 32.6%', vals: [86.0, 71.3, 54.4, 30.9, 26.9] },
        { lab: '姿态与形状对齐', sub: '隐含权重 38.9%', vals: [54.1, 36.3, 12.1, 14.8, 7.9] },
        { lab: '环境交互与工具', sub: '隐含权重 28.5%', vals: [87.7, 67.9, 53.8, 32.9, 23.6] }
      ];

      var slot = cw / groups.length;
      groups.forEach(function (g, gi) {
        var gx = L + gi * slot + 12;
        var gw = slot - 24;
        var bw = 24, gap = 6;
        var sx0 = gx + (gw - (5 * bw + 4 * gap)) / 2;

        g.vals.forEach(function (v, mi) {
          var x = sx0 + mi * (bw + gap);
          var y = sy(v);
          el('rect', { x: x, y: y, width: bw, height: T + ch - y, rx: 2, fill: models[mi][1], opacity: mi === 0 ? 0.96 : 0.78, style: 'cursor:pointer' }, svg);
          if (mi === 0) {
            el('text', { x: x + bw / 2, y: y - 5, 'text-anchor': 'middle', fill: COL.pa, style: 'font:700 10.5px var(--font-mono)' }, svg, fmt(v));
          }
          var hit = el('rect', { x: x - 2, y: T, width: bw + 4, height: ch, fill: 'transparent', style: 'cursor:pointer' }, svg);
          hit.addEventListener('mousemove', function (ev) {
            var rect = wrap.getBoundingClientRect();
            tip.innerHTML = '<div class="tip-title"><i style="background:' + models[mi][1] + '"></i>' + models[mi][0] + ' · ' + g.lab + '</div>' +
              '<div class="tip-val">零样本成功率：<b>' + fmt(v) + '%</b></div>' +
              '<div class="tip-sub">' + (mi === 0 ? '领先次优 +' + fmt(v - g.vals[1]) + ' pp' : '落后 Poke-Aurora −' + fmt(g.vals[0] - v) + ' pp') + '</div>';
            placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
          });
          hit.addEventListener('mouseleave', function () { tip.hidden = true; });
        });

        el('text', { x: gx + gw / 2, y: H - 25, 'text-anchor': 'middle', fill: 'var(--fg)', style: 'font:600 11.5px var(--font-body)' }, svg, g.lab);
        el('text', { x: gx + gw / 2, y: H - 9, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:10px var(--font-mono)' }, svg, g.sub);
      });

      if (ro) ro.textContent = '官方内部零样本评测（近千物体、80 动词、约万条指令组合）：Poke-Aurora 总均分 74.1%；经五模型联立反解，三类隐含任务权重为 32.6% / 38.9% / 28.5%（预测误差全在 ±0.03 pp 内）。注：未披露每题实测回合数与基线硬件/提示词配置。';
    }

    function renderScale() {
      clear(svg);
      var W = 820, H = 266;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var pts = [
        { p: 10,  sr: 38.9, vl: 0.0537, srProv: false, vlProv: true },
        { p: 25,  sr: 49.5, vl: 0.0480, srProv: true,  vlProv: true },
        { p: 50,  sr: 59.6, vl: 0.0448, srProv: false, vlProv: false },
        { p: 100, sr: 74.1, vl: 0.0430, srProv: false, vlProv: false }
      ];

      function drawPanel(ox, pw, title, yLo, yHi, yTicks, key, provKey, col, fmtY, r2Txt) {
        var L = ox + 52, R = ox + pw - 16, T = 40, B = 222;
        var cw = R - L, ch = B - T;
        function sx(p) { return L + ((Math.log10(p) - Math.log10(8)) / (Math.log10(125) - Math.log10(8))) * cw; }
        function sy(v) { return T + ch - ((v - yLo) / (yHi - yLo)) * ch; }

        el('text', { x: L, y: 20, fill: 'var(--fg)', style: 'font:700 12px var(--font-body)' }, svg, title);
        el('text', { x: R, y: 20, 'text-anchor': 'end', fill: 'var(--muted)', style: 'font:10.5px var(--font-mono)' }, svg, r2Txt);

        yTicks.forEach(function (v) {
          var y = sy(v);
          el('line', { x1: L, y1: y, x2: R, y2: y, class: 'viz-grid' }, svg);
          el('text', { x: L - 6, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, fmtY(v));
        });
        [10, 25, 50, 100].forEach(function (p) {
          var x = sx(p);
          el('line', { x1: x, y1: T, x2: x, y2: B, class: 'viz-grid' }, svg);
          el('text', { x: x, y: B + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, p + '%');
        });
        el('text', { x: (L + R) / 2, y: H - 8, 'text-anchor': 'middle', fill: 'var(--muted)', style: 'font:11px var(--font-body)' }, svg, '训练数据比例（对数轴）');

        var dStr = pts.map(function (pt, i) { return (i === 0 ? 'M' : 'L') + sx(pt.p) + ',' + sy(pt[key]); }).join(' ');
        el('path', { d: dStr, fill: 'none', stroke: col, 'stroke-width': 2.4 }, svg);

        pts.forEach(function (pt) {
          var cx = sx(pt.p), cy = sy(pt[key]);
          var isProv = pt[provKey];
          el('circle', {
            cx: cx, cy: cy, r: 5.5,
            fill: isProv ? 'var(--surface)' : col,
            stroke: isProv ? COL.amber : 'var(--surface)',
            'stroke-width': isProv ? 2.4 : 1.6
          }, svg);
          el('text', {
            x: cx, y: cy - 10, 'text-anchor': 'middle',
            fill: isProv ? COL.amber : col, style: 'font:700 10.5px var(--font-mono)'
          }, svg, fmtY(pt[key]) + (isProv ? '*' : ''));
        });
      }

      drawPanel(0, 405, '零样本成功率（10% → 100%）', 30, 82, [35, 50, 65, 80], 'sr', 'srProv', COL.pa,
        function (v) { return fmt(v, 1) + '%'; }, 'R² = 0.980');
      drawPanel(412, 405, '离线验证损失（Validation Loss）', 0.040, 0.058, [0.042, 0.046, 0.050, 0.054], 'vl', 'vlProv', COL.robot,
        function (v) { return fmt(v, 4); }, 'R² = 0.969');

      if (ro) ro.textContent = '空心橙圈标 * 为博客图注明确声明的 3 个暂定值（provisional：10% 档验证损失及 25% 档两项数值）。总训练小时数与样本量未公开，仅给出相对比例。';
    }

    function renderFS() {
      clear(svg);
      var rows = [
        { name: 'Folding clothes（折衣）',      pa: 29, pi: 24, p: 0.103 },
        { name: 'Preparing cereal（冲麦片）',    pa: 26, pi: 18, p: 0.039 },
        { name: 'Instant noodles（泡方便面）',   pa: 23, pi: 0,  p: 0.000 },
        { name: 'Making a burger（做汉堡）',     pa: 22, pi: 12, p: 0.018 },
        { name: 'Peeling a banana（剥香蕉）',    pa: 21, pi: 14, p: 0.115 },
        { name: 'Dispensing toothpaste（挤牙膏）',pa: 20, pi: 2,  p: 0.000 }
      ];
      var rowH = 38, top = 36, bot = 28, L = 204, R = 194, W = 820;
      var H = top + rows.length * rowH + bot;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var cw = W - L - R;
      function sx(v) { return L + (v / 100) * cw; }

      el('rect', { x: 18, y: 10, width: 10, height: 10, rx: 1.5, fill: COL.pa }, svg);
      el('text', { x: 32, y: 19, fill: 'var(--fg)', style: 'font:11px var(--font-body)' }, svg, 'Poke-Aurora（总 141/180 = 78.3%）');
      el('rect', { x: 260, y: 10, width: 10, height: 10, rx: 1.5, fill: COL.pi05 }, svg);
      el('text', { x: 274, y: 19, fill: 'var(--fg)', style: 'font:11px var(--font-body)' }, svg, 'π0.5（总 70/180 = 38.9%）');
      var pColX = W - 98;
      el('text', { x: pColX, y: 19, fill: 'var(--muted)', style: 'font:600 10.5px var(--font-mono)' }, svg, 'Fisher 双侧 p');

      [0, 25, 50, 75, 100].forEach(function (t) {
        var x = sx(t);
        el('line', { x1: x, y1: top, x2: x, y2: H - bot, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - 10, 'text-anchor': 'middle', class: 'viz-tick' }, svg, t + '%');
      });

      rows.forEach(function (r, idx) {
        var y = top + idx * rowH;
        if (idx % 2 === 1) el('rect', { x: L, y: y, width: cw, height: rowH, fill: 'var(--bg2)', opacity: 0.45 }, svg);
        el('text', { x: L - 10, y: y + 23, 'text-anchor': 'end', fill: 'var(--fg)', style: 'font:600 11.5px var(--font-body)' }, svg, r.name);

        var paP = (r.pa / 30) * 100, piP = (r.pi / 30) * 100;
        el('rect', { x: L, y: y + 5, width: Math.max(2, sx(paP) - L), height: 11, rx: 1.5, fill: COL.pa }, svg);
        el('text', { x: sx(paP) + 5, y: y + 14, fill: COL.pa, style: 'font:700 10px var(--font-mono)' }, svg, fmt(paP) + '% (' + r.pa + '/30)');
        el('rect', { x: L, y: y + 20, width: Math.max(2, sx(piP) - L), height: 11, rx: 1.5, fill: COL.pi05 }, svg);
        el('text', { x: sx(piP) + 5, y: y + 29, fill: COL.pi05, style: 'font:10px var(--font-mono)' }, svg, fmt(piP) + '% (' + r.pi + '/30)');

        var sig = r.p < 0.05;
        el('text', { x: pColX, y: y + 23, fill: sig ? COL.pa : COL.amber, style: 'font:700 10.5px var(--font-mono)' }, svg,
          r.p < 0.001 ? 'p < 0.001 ✓' : ('p = ' + fmt(r.p, 3) + (sig ? ' ✓' : ' (ns)')));

        var hit = el('rect', { x: 0, y: y, width: W, height: rowH, fill: 'transparent', style: 'cursor:pointer' }, svg);
        hit.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML = '<div class="tip-title"><i style="background:' + COL.pa + '"></i>' + r.name + '</div>' +
            '<div class="tip-val">Poke-Aurora ' + r.pa + '/30 (' + fmt(paP) + '%) vs π0.5 ' + r.pi + '/30 (' + fmt(piP) + '%)</div>' +
            '<div class="tip-sub">Δ = +' + fmt(paP - piP) + ' pp · Fisher 双侧 p = ' + (r.p < 0.001 ? '<0.001' : fmt(r.p, 3)) + '</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        hit.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (ro) ro.textContent = '6 项双臂 30 演示少样本（每任务 n=30）：全部 12 格均可精确还原回 k/30 整数。泡方便面（23 vs 0）与挤牙膏（20 vs 2）差距极大；但剥香蕉（p=0.115）与折衣（p=0.103）在 n=30 下未达单任务 0.05 显著线。';
    }

    function render() {
      if (mode === 'zs') renderZS();
      else if (mode === 'scale') renderScale();
      else renderFS();
    }
    segInit('seg-self', function (v) { mode = v; render(); });
    render();
  })();
})();
