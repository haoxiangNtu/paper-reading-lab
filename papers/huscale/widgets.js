// HuScale 精读页交互图：
// 1. #w-eff   数据生成吞吐与校准摊销对照（表 2 & 图 4）
// 2. #w-vla   六任务三骨干 KeypointVLA（图 5）与 200-demo SONIC 对照（图 8）
// 3. #w-blend 混合目标监督轨迹模拟器（式 3 · 图 7）与真机零样本 Wilson 区间（表 3）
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
  function wilson(k, n) {
    var z = 1.959963984540054, p = k / n;
    var den = 1 + (z * z) / n;
    var cen = (p + (z * z) / (2 * n)) / den;
    var half = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n) / den;
    return [Math.max(0, (cen - half) * 100), Math.min(100, (cen + half) * 100)];
  }

  var COL = {
    hu: '#d95f02',
    purple: '#6b4c9a',
    teal: '#1b9aaa',
    blue: '#2b6cb0',
    green: '#2f855a',
    red: '#c53030',
    gray: '#7c8696',
    amber: '#b7791f'
  };

  // ================= 1. #w-eff 吞吐与校准摊销（表 2 & 图 4） =================
  var THROUGHPUT = [
    { name: 'HuScale (RTX 4090 48GB)', traj: 683.0, hrs: 8.62, dur: 45.4, note: '单张 48 GB 4090；CUDA Warp 批量 IK 雅可比 + CPU MuJoCo/SONIC/Tracker' },
    { name: 'LEGS [16]',               traj: 100.0, hrs: 1.12, dur: 40.3, note: '高斯泼溅场景渲染 + 运动基元组合（未报告铰接/足部操作）' },
    { name: 'SIMPLE (MP) [36]',        traj:  24.0, hrs: 1.00, dur:150.0, note: '手臂规划 + 脚本行走，平均单轨 150 s（约 2.5 min）' },
    { name: 'Zero-HLM [38]',           traj:   7.9, hrs: 0.04, dur: 18.2, note: '依赖真实人类示范锚定与场景重建，平均单轨仅 18.2 s' }
  ];

  // Table 2: calibration (min/task) + 50-demo time (min)
  var AMORT_METHODS = [
    { id: 'hu_reuse', name: 'HuScale（技能复用）',  cal: 0.0,  t50: 4.4,   col: COL.teal,   calMode: 'zero',   note: '复用已标定原子技能（0 min 标定），50 条演示仅 4.4 min' },
    { id: 'hu_int',   name: 'HuScale（交互标定）',  cal: 7.3,  t50: 4.4,   col: COL.hu,     calMode: 'shared', note: '按表 2 每技能 7.3 min；7 技能可组合多任务，采集 4.4 min/50 条' },
    { id: 'legs',     name: 'LEGS [16]（上界）',    cal: 15.0, t50: 30.0,  col: COL.purple, calMode: 'perTask',note: '表 2 报告标定 <15 min（按 15 min 绘上界），50 条采集 30 min' },
    { id: 'zerohlm',  name: 'Zero-HLM [38]*',      cal: 0.0,  t50: 47.6,  col: COL.blue,   calMode: 'none',   note: '表 2 标定栏为“−”（未公布，未计入总耗时），50 条采集 47.6 min' },
    { id: 'simple',   name: 'SIMPLE (MP) [36]',    cal: 6.6,  t50: 125.0, col: COL.amber,  calMode: 'perTask',note: '表 2 标定 6.6 min，50 条采集 125 min' },
    { id: 'gpt6',     name: 'GPT6 Astra 端到端',   cal: 0.0,  t50: 324.9, col: COL.gray,   calMode: 'zero',   note: '无标定直接端到端生成 50 条耗时 324.9 min（HuScale 快 73.8×）' }
  ];

  var effMode = 'throughput';
  var effTasks = 1;
  var effDemos = 50;

  function drawEff() {
    var svg = document.getElementById('eff-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('eff-out');
    var tip = document.getElementById('eff-tip');
    var wrap = svg.parentElement;
    var amortCtl = document.getElementById('eff-amort-ctl');
    if (amortCtl) amortCtl.hidden = (effMode !== 'amort');

    if (effMode === 'throughput') {
      var W = 760, H = 264;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      // Two side-by-side panels: Left = Trajectories/h, Right = Motion hours/h
      var ml1 = 166, pw1 = 214, mr1 = 56;
      var ml2 = ml1 + pw1 + mr1 + 42, pw2 = 214;
      var mt = 40, mb = 36, rh = 44;

      // Panel titles
      el('text', { x: ml1, y: 18, class: 'viz-lab', style: 'font-size:12.5px;fill:' + COL.purple }, svg, '演示轨数 / 小时（traj/h）');
      el('text', { x: ml2, y: 18, class: 'viz-lab', style: 'font-size:12.5px;fill:' + COL.teal }, svg, '有效运动时长 / 小时（motion h/h）');

      // Left grid
      [0, 200, 400, 600, 800].forEach(function (g) {
        var x = ml1 + (g / 800) * pw1;
        el('line', { x1: x, y1: mt - 6, x2: x, y2: mt + THROUGHPUT.length * rh, class: 'viz-grid' }, svg);
        el('text', { x: x, y: mt + THROUGHPUT.length * rh + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, String(g));
      });
      // Right grid
      [0, 2, 4, 6, 8, 10].forEach(function (g) {
        var x = ml2 + (g / 10) * pw2;
        el('line', { x1: x, y1: mt - 6, x2: x, y2: mt + THROUGHPUT.length * rh, class: 'viz-grid' }, svg);
        el('text', { x: x, y: mt + THROUGHPUT.length * rh + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, String(g));
      });

      THROUGHPUT.forEach(function (d, i) {
        var y = mt + i * rh;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('text', {
          x: ml1 - 10, y: y + 23, 'text-anchor': 'end',
          class: i === 0 ? 'viz-lab' : 'viz-tick',
          style: 'font-size:11.5px;fill:' + (i === 0 ? COL.hu : 'var(--fg)')
        }, g, d.name);

        // Left bar (traj/h)
        var w1 = Math.max(3, (d.traj / 800) * pw1);
        el('rect', { x: ml1, y: y + 9, width: w1, height: 22, rx: 2, fill: COL.purple, opacity: i === 0 ? 0.95 : 0.72 }, g);
        el('text', {
          x: ml1 + w1 + 6, y: y + 24, class: 'viz-tick',
          style: 'font-weight:' + (i === 0 ? '700' : '500') + ';fill:' + (i === 0 ? COL.purple : 'var(--fg)')
        }, g, d.traj >= 100 ? String(Math.round(d.traj)) : fmt(d.traj, 1));

        // Right bar (motion h/h)
        var w2 = Math.max(3, (d.hrs / 10) * pw2);
        el('rect', { x: ml2, y: y + 9, width: w2, height: 22, rx: 2, fill: COL.teal, opacity: i === 0 ? 0.95 : 0.72 }, g);
        el('text', {
          x: ml2 + w2 + 6, y: y + 24, class: 'viz-tick',
          style: 'font-weight:' + (i === 0 ? '700' : '500') + ';fill:' + (i === 0 ? COL.teal : 'var(--fg)')
        }, g, fmt(d.hrs, 2) + ' h');

        g.addEventListener('mousemove', function (ev) {
          var r = wrap.getBoundingClientRect();
          var ratioT = i === 0 ? '基准' : 'HuScale 快 ' + fmt(683 / d.traj, 1) + '×';
          var ratioH = i === 0 ? '基准' : 'HuScale 快 ' + fmt(8.62 / d.hrs, 1) + '×';
          tip.innerHTML =
            '<div class="tip-title"><i style="background:' + (i === 0 ? COL.hu : COL.purple) + '"></i>' + d.name + '</div>' +
            '<div class="tip-val">吞吐：<b>' + fmt(d.traj, 1) + ' traj/h</b>（' + ratioT + '）<br>运动时长：<b>' + fmt(d.hrs, 2) + ' h/h</b>（' + ratioH + '）<br>反推单轨均长：<b>' + fmt(d.dur, 1) + ' s</b></div>' +
            '<div class="tip-sub">' + d.note + '</div>';
          placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
        });
        g.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (out) {
        out.textContent = '图 4 单卡吞吐（RTX 4090 48 GB）：HuScale 683 traj/h（较 LEGS 6.8×、SIMPLE 28.5×、Zero-HLM 86.5×）与 8.62 motion h/h（较 LEGS 7.7×、SIMPLE 8.6×、Zero-HLM 215.5×）。按 8.62×3600÷683 反推 HuScale 平均单轨 45.4 s；50 条耗时 50÷683×60 = 4.39 min（表 2 记 4.4 min）。';
      }
      return;
    }

    // Mode 2: Amortization across N tasks and M demos/task (Table 2)
    var W2 = 760, ml = 160, mr = 148, mt2 = 34, mb2 = 32, rh2 = 34;
    var H2 = mt2 + AMORT_METHODS.length * rh2 + mb2;
    svg.setAttribute('viewBox', '0 0 ' + W2 + ' ' + H2);
    var pw = W2 - ml - mr;

    // For HuScale interactive, assume 1 new skill per task up to 7 skills (since paper shows 7 skills compose T1-T6 and tens of tasks)
    var rows = AMORT_METHODS.map(function (m) {
      var calTotal = 0;
      if (m.calMode === 'shared') {
        calTotal = Math.min(effTasks, 7) * m.cal;
      } else if (m.calMode === 'perTask') {
        calTotal = effTasks * m.cal;
      }
      var collTotal = effTasks * (effDemos / 50) * m.t50;
      return {
        m: m,
        cal: calTotal,
        coll: collTotal,
        tot: calTotal + collTotal
      };
    });
    var maxTot = Math.max.apply(null, rows.map(function (r) { return r.tot; })) * 1.06;
    function sx(v) { return ml + (v / maxTot) * pw; }

    // Legend
    el('rect', { x: ml, y: 8, width: 10, height: 10, rx: 1.5, fill: COL.amber }, svg);
    el('text', { x: ml + 14, y: 17, class: 'viz-tick' }, svg, '人工标定耗时（min）');
    el('rect', { x: ml + 150, y: 8, width: 10, height: 10, rx: 1.5, fill: COL.hu }, svg);
    el('text', { x: ml + 164, y: 17, class: 'viz-tick' }, svg, '演示采集耗时（min）');
    el('text', { x: W2 - mr + 8, y: 17, class: 'viz-tick' }, svg, '总计（标定 + 采集）');

    // Grid
    for (var gi = 0; gi <= 4; gi++) {
      var gv = (maxTot * gi) / 4;
      var gx = sx(gv);
      el('line', { x1: gx, y1: mt2 - 4, x2: gx, y2: H2 - mb2, class: 'viz-grid' }, svg);
      var glbl = gv >= 600 ? fmt(gv / 60, 1) + ' h' : Math.round(gv) + ' m';
      el('text', { x: gx, y: H2 - mb2 + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, glbl);
    }

    rows.forEach(function (r, i) {
      var y = mt2 + i * rh2;
      var g = el('g', { style: 'cursor:pointer' }, svg);
      var isHu = r.m.id.indexOf('hu_') === 0;
      el('text', {
        x: ml - 10, y: y + 20, 'text-anchor': 'end',
        class: isHu ? 'viz-lab' : 'viz-tick',
        style: 'font-size:11.5px;fill:' + (isHu ? r.m.col : 'var(--fg)')
      }, g, r.m.name);

      var x0 = ml;
      if (r.cal > 0) {
        var cw = Math.max(2, sx(r.cal) - ml);
        el('rect', { x: x0, y: y + 6, width: cw, height: 20, rx: 2, fill: COL.amber, opacity: 0.9 }, g);
        x0 += cw;
      }
      var collW = Math.max(2, sx(r.tot) - x0);
      el('rect', { x: x0, y: y + 6, width: collW, height: 20, rx: 2, fill: r.m.col, opacity: isHu ? 0.95 : 0.72 }, g);

      var totStr = r.tot >= 600 ? fmt(r.tot / 60, 1) + ' h' : fmt(r.tot, 1) + ' m';
      var subStr = r.cal > 0 ? ' (' + fmt(r.cal, 1) + '+' + fmt(r.coll, 1) + ')' : ' (0+' + fmt(r.coll, 1) + ')';
      el('text', {
        x: W2 - mr + 8, y: y + 20, class: 'viz-tick',
        style: 'fill:' + (isHu ? r.m.col : 'var(--muted)') + ';font-weight:' + (isHu ? '600' : '400')
      }, g, totStr + (r.tot < 600 ? subStr : ''));

      g.addEventListener('mousemove', function (ev) {
        var br = wrap.getBoundingClientRect();
        var perDemo = (r.tot / (effTasks * effDemos)) * 60;
        tip.innerHTML =
          '<div class="tip-title"><i style="background:' + r.m.col + '"></i>' + r.m.name + '</div>' +
          '<div class="tip-val">总计（' + effTasks + ' 任务 × ' + effDemos + ' 条）：<b>' + fmt(r.tot, 1) + ' min</b>（' + fmt(r.tot / 60, 2) + ' h）<br>' +
          '标定：<b>' + fmt(r.cal, 1) + ' min</b> · 采集：<b>' + fmt(r.coll, 1) + ' min</b><br>' +
          '摊销单条演示：<b>' + fmt(perDemo, 1) + ' s/条</b></div>' +
          '<div class="tip-sub">' + r.m.note + '</div>';
        placeTip(tip, wrap, ev.clientX - br.left, ev.clientY - br.top);
      });
      g.addEventListener('mouseleave', function () { tip.hidden = true; });
    });

    var huReuse = rows[0], huInt = rows[1], gpt6 = rows[5];
    if (out) {
      out.textContent = '当前设定：' + effTasks + ' 任务 × ' + effDemos + ' 条演示（共 ' + (effTasks * effDemos) + ' 条）。HuScale 技能复用总耗时 ' +
        fmt(huReuse.tot, 1) + ' min，交互标定总耗时 ' + fmt(huInt.tot, 1) + ' min（假设最多标定 7 个原子技能复用）；对比 GPT6 Astra 端到端 ' +
        fmt(gpt6.tot, 1) + ' min（采集加速 ' + fmt(gpt6.coll / huReuse.coll, 1) + '×，含标定加速 ' + fmt(gpt6.tot / huInt.tot, 1) + '×）。*Zero-HLM 未报告标定耗时。';
    }
  }

  segInit('eff-mode', function (v) { effMode = v; drawEff(); });
  var effT = document.getElementById('eff-tasks');
  var effTV = document.getElementById('eff-tasks-v');
  var effD = document.getElementById('eff-demos');
  var effDV = document.getElementById('eff-demos-v');
  if (effT) effT.addEventListener('input', function () {
    effTasks = parseInt(effT.value, 10) || 1;
    if (effTV) effTV.textContent = effTasks + ' 任务';
    drawEff();
  });
  if (effD) effD.addEventListener('input', function () {
    effDemos = parseInt(effD.value, 10) || 50;
    if (effDV) effDV.textContent = effDemos + ' 条';
    drawEff();
  });

  // ================= 2. #w-vla 六任务三骨干（图 5）& SONIC 对照（图 8） =================
  var FIG5 = [
    { id: 'T1', label: 'T1 抓举',   full: 'T1 Pick-and-Lift',       g: 84, p: 75, s: 65, n: 90 },
    { id: 'T2', label: 'T2 抓放',   full: 'T2 Pick-and-Place',      g: 81, p: 73, s: 73, n: 90 },
    { id: 'T3', label: 'T3 脚踏桶', full: 'T3 Pedal Disposal',      g: 59, p: 35, s: 56, n: 90 },
    { id: 'T4', label: 'T4 床头柜', full: 'T4 Bedside Cabinet',     g: 48, p: 10, s: 11, n: 90 },
    { id: 'T5', label: 'T5 抽屉',   full: 'T5 Drawer Storage',      g: 42, p: 58, s: 31, n: 90 },
    { id: 'T6', label: 'T6 双物',   full: 'T6 Two-Object Transport',g: 63, p: 49, s: 19, n: 90 },
    { id: 'Mean', label: '6 任务均值', full: '六任务合计（540 次）', g: 377, p: 300, s: 255, n: 540 }
  ];

  var FIG8 = [
    { id: 'T1', label: 'T1 抓举', full: 'T1 Pick-and-Lift',        kv: 82, sa: 28, sl: 51, n: 90,  kv2k: 93.3 },
    { id: 'T2', label: 'T2 抓放', full: 'T2 Pick-and-Place',       kv: 86, sa: 28, sl: 55, n: 90,  kv2k: 90.0 },
    { id: 'T6', label: 'T6 双物', full: 'T6 Two-Object Transport', kv: 43, sa: 11, sl: 30, n: 90,  kv2k: 70.0 },
    { id: 'Mean', label: '三任务均值', full: '三任务合计（270 次）', kv: 211, sa: 67, sl: 136, n: 270, kv2k: 84.4 }
  ];

  var vlaMode = 'six';

  function drawVla() {
    var svg = document.getElementById('vla-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('vla-out');
    var tip = document.getElementById('vla-tip');
    var wrap = svg.parentElement;

    var W = 760, H = 295, ml = 50, mr = 24, mt = 40, mb = 44;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var pw = W - ml - mr, ph = H - mt - mb;
    function sy(v) { return mt + (1 - v / 100) * ph; }

    // Y grid
    [0, 20, 40, 60, 80, 100].forEach(function (g) {
      var y = sy(g);
      el('line', { x1: ml, y1: y, x2: W - mr, y2: y, class: 'viz-grid' }, svg);
      el('text', { x: ml - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, g + '%');
    });

    if (vlaMode === 'six') {
      var series = [
        { k: 'g', name: 'GR00T（6 务均 69.8%）', col: COL.hu },
        { k: 'p', name: 'π0.5（6 务均 55.6%）',  col: COL.teal },
        { k: 's', name: 'ψ0（6 务均 47.2%）',    col: COL.purple }
      ];
      series.forEach(function (sr, si) {
        el('rect', { x: ml + si * 210, y: 10, width: 10, height: 10, rx: 1.5, fill: sr.col }, svg);
        el('text', { x: ml + si * 210 + 14, y: 19, class: 'viz-tick' }, svg, sr.name);
      });

      var gw = pw / FIG5.length;
      var bw = 22, gap = 5;
      FIG5.forEach(function (d, i) {
        var cx = ml + (i + 0.5) * gw;
        if (i === 6) {
          el('line', { x1: ml + i * gw - 2, y1: mt - 4, x2: ml + i * gw - 2, y2: mt + ph, stroke: 'var(--line-strong)', 'stroke-dasharray': '3,3' }, svg);
        }
        el('text', {
          x: cx, y: H - mb + 18, 'text-anchor': 'middle',
          class: i === 6 ? 'viz-lab' : 'viz-tick',
          style: 'font-size:11.5px;fill:' + (i === 6 ? COL.hu : 'var(--fg)')
        }, svg, d.label);

        var startX = cx - (3 * bw + 2 * gap) / 2;
        series.forEach(function (sr, si) {
          var cnt = d[sr.k];
          var pct = (cnt / d.n) * 100;
          var ci = wilson(cnt, d.n);
          var x = startX + si * (bw + gap);
          var y = sy(pct);
          var g = el('g', { style: 'cursor:pointer' }, svg);
          el('rect', { x: x, y: y, width: bw, height: Math.max(1, mt + ph - y), rx: 2, fill: sr.col, opacity: i === 6 ? 0.96 : 0.86 }, g);
          el('text', {
            x: x + bw / 2, y: y - 5, 'text-anchor': 'middle', class: 'viz-tick',
            style: 'font-size:10px;fill:' + sr.col + ';font-weight:600'
          }, g, fmt(pct, 1));

          g.addEventListener('mousemove', function (ev) {
            var r = wrap.getBoundingClientRect();
            tip.innerHTML =
              '<div class="tip-title"><i style="background:' + sr.col + '"></i>' + d.full + ' · ' + sr.name.split('（')[0] + '</div>' +
              '<div class="tip-val">成功率：<b>' + fmt(pct, 1) + '%</b>（精确对应 <b>' + cnt + ' / ' + d.n + '</b>）<br>' +
              'Wilson 95% CI：[' + fmt(ci[0], 1) + '%, ' + fmt(ci[1], 1) + '%]</div>' +
              '<div class="tip-sub">每任务 2,000 演示联合训练；评测 30 留出场景（25 分布内 + 5 超范围）× 3 起点 = 90 次。</div>';
            placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
          });
          g.addEventListener('mouseleave', function () { tip.hidden = true; });
        });
      });

      if (out) {
        out.textContent = '图 5（2,000 演示/任务 × 6 任务 = 12,000 演示）：GR00T 5 项领先（均值 69.8% = 377/540），π0.5 在抽屉 T5 反超至 64.4%（GR00T 46.7%），但在床头柜 T4 骤降至 11.1%（ψ0 12.2%）；所有百分比均为 1/90 的精确倍数。';
      }
      return;
    }

    // Mode 2: Fig 8 KeypointVLA vs GR00T+SONIC (200 demos/task, with 95% Wilson CI + Fig 5 2000-demo marker)
    var s8 = [
      { k: 'sa', name: 'GR00T+SONIC（对齐随机化）', col: COL.gray },
      { k: 'sl', name: 'GR00T+SONIC（低随机化）',   col: COL.blue },
      { k: 'kv', name: 'KeypointVLA（200 demo）',  col: COL.hu }
    ];
    s8.forEach(function (sr, si) {
      el('rect', { x: ml + si * 182, y: 10, width: 10, height: 10, rx: 1.5, fill: sr.col }, svg);
      el('text', { x: ml + si * 182 + 14, y: 19, class: 'viz-tick' }, svg, sr.name);
    });
    // Dashed legend for 2000-demo GR00T reference
    el('line', { x1: ml + 550, y1: 15, x2: ml + 568, y2: 15, stroke: COL.teal, 'stroke-width': 2.2, 'stroke-dasharray': '4,2' }, svg);
    el('text', { x: ml + 572, y: 19, class: 'viz-tick', style: 'fill:' + COL.teal }, svg, '2k demo (图 5)');

    var gw8 = pw / FIG8.length;
    var bw8 = 34, gap8 = 8;
    FIG8.forEach(function (d, i) {
      var cx = ml + (i + 0.5) * gw8;
      if (i === 3) {
        el('line', { x1: ml + i * gw8 - 4, y1: mt - 4, x2: ml + i * gw8 - 4, y2: mt + ph, stroke: 'var(--line-strong)', 'stroke-dasharray': '3,3' }, svg);
      }
      el('text', {
        x: cx, y: H - mb + 18, 'text-anchor': 'middle',
        class: i === 3 ? 'viz-lab' : 'viz-tick',
        style: 'font-size:12px;fill:' + (i === 3 ? COL.hu : 'var(--fg)')
      }, svg, d.label);

      var startX = cx - (3 * bw8 + 2 * gap8) / 2;
      s8.forEach(function (sr, si) {
        var cnt = d[sr.k];
        var pct = (cnt / d.n) * 100;
        var ci = wilson(cnt, d.n);
        var x = startX + si * (bw8 + gap8);
        var y = sy(pct);
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', { x: x, y: y, width: bw8, height: Math.max(1, mt + ph - y), rx: 2, fill: sr.col, opacity: si === 2 ? 0.92 : 0.8 }, g);

        // Wilson 95% CI error bar
        var yLo = sy(ci[0]), yHi = sy(ci[1]);
        var bx = x + bw8 / 2;
        el('line', { x1: bx, y1: yHi, x2: bx, y2: yLo, stroke: 'var(--fg)', 'stroke-width': 1.4 }, g);
        el('line', { x1: bx - 4, y1: yHi, x2: bx + 4, y2: yHi, stroke: 'var(--fg)', 'stroke-width': 1.4 }, g);
        el('line', { x1: bx - 4, y1: yLo, x2: bx + 4, y2: yLo, stroke: 'var(--fg)', 'stroke-width': 1.4 }, g);

        el('text', {
          x: bx, y: (si === 2 && d.id === 'Mean') ? (y + 13) : (Math.min(yHi, y) - 5), 'text-anchor': 'middle', class: 'viz-tick',
          style: 'font-size:10.5px;fill:' + ((si === 2 && d.id === 'Mean') ? '#fff' : sr.col) + ';font-weight:700'
        }, g, fmt(pct, 1) + '%');

        // Overlay 2000-demo Fig 5 reference tick on KeypointVLA bar
        if (si === 2) {
          var y2k = sy(d.kv2k);
          el('line', { x1: x - 4, y1: y2k, x2: x + bw8 + 4, y2: y2k, stroke: COL.teal, 'stroke-width': 2.4, 'stroke-dasharray': '4,2' }, g);
        }

        g.addEventListener('mousemove', function (ev) {
          var r = wrap.getBoundingClientRect();
          var extra = si === 2
            ? '<br>对照图 5（2,000 demo 六任务联合）：<b>' + fmt(d.kv2k, 1) + '%</b>（差值 ' + (d.kv2k - pct >= 0 ? '+' : '') + fmt(d.kv2k - pct, 1) + ' pp）'
            : '';
          tip.innerHTML =
            '<div class="tip-title"><i style="background:' + sr.col + '"></i>' + d.full + ' · ' + sr.name + '</div>' +
            '<div class="tip-val">成功率：<b>' + fmt(pct, 1) + '%</b>（' + cnt + '/' + d.n + '）<br>' +
            'Wilson 95% CI：[' + fmt(ci[0], 1) + '%, ' + fmt(ci[1], 1) + '%]' + extra + '</div>' +
            '<div class="tip-sub">仅 T1/T2/T6 兼容 GRAIL 抓放 RL 适配器（T3/T4/T5 含脚踏/铰接未测）。</div>';
          placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
        });
        g.addEventListener('mouseleave', function () { tip.hidden = true; });
      });
    });

    if (out) {
      out.textContent = '图 8（200 演示/任务，含 95% Wilson 误差棒）：KeypointVLA 均值 78.1%（211/270）大幅领先 GR00T+SONIC 对齐随机化 24.8% 与低随机化 50.4%。青色虚线为图 5（2,000 演示六任务联合）对照：T6 显著增益 +22.2 pp（47.8%→70.0%），而 T2 反而低 5.6 pp（95.6%→90.0%，或反映 6 任务多任务容量稀释）。';
    }
  }

  segInit('vla-mode', function (v) { vlaMode = v; drawVla(); });

  // ================= 3. #w-blend 混合目标监督（式 3）& 真机 Wilson（表 3） =================
  var blMode = 'blend';
  var blDrift = 8.0; // cm drift of previous chunk at step 15
  var blContract = 'paper'; // 'paper' (45/15) or 'abi' (60/20)

  var REAL_DATA = [
    { id: 'R1', name: 'R1 绿盒放置', cs: 9, ct: 58,  zs: 8, zt: 39, n: 10 },
    { id: 'R2', name: 'R2 床头柜',   cs: 7, ct: 109, zs: 7, zt: 58, n: 10 },
    { id: 'R3', name: 'R3 脚踏垃圾桶', cs: 5, ct: 71,  zs: 4, zt: 47, n: 10 },
    { id: 'Tot', name: '三任务合计', cs: 21, ct: 79.3, zs: 19, zt: 48.0, n: 30 }
  ];

  function drawBlend() {
    var svg = document.getElementById('blend-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('blend-out');
    var tip = document.getElementById('blend-tip');
    var wrap = svg.parentElement;
    var blCtl = document.getElementById('blend-ctl');
    if (blCtl) blCtl.hidden = (blMode !== 'blend');

    if (blMode === 'blend') {
      var W = 760, H = 280, ml = 56, mr = 38, mt = 38, mb = 44;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var pw = W - ml - mr, ph = H - mt - mb;

      var N = blContract === 'paper' ? 45 : 60;
      var kPref = blContract === 'paper' ? 15 : 20;
      var kBlend = blContract === 'paper' ? 30 : 40;
      var yMax = 16;
      function sx(j) { return ml + (j / (N - 1)) * pw; }
      function sy(v) { return mt + (1 - v / yMax) * ph; }

      // Shaded regions
      var xPrefEnd = sx(kPref - 1);
      var xBlendEnd = sx(kBlend - 1);
      el('rect', { x: ml, y: mt, width: xPrefEnd - ml, height: ph, fill: 'var(--bg2)', opacity: 0.9 }, svg);
      el('rect', { x: xPrefEnd, y: mt, width: xBlendEnd - xPrefEnd, height: ph, fill: COL.hu, opacity: 0.08 }, svg);
      el('rect', { x: xBlendEnd, y: mt, width: W - mr - xBlendEnd, height: ph, fill: COL.teal, opacity: 0.07 }, svg);

      // Region labels
      el('text', { x: (ml + xPrefEnd) / 2, y: mt + 15, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:11px;font-weight:600' }, svg, '固定前缀 0–' + (kPref - 1) + '（无直接损失）');
      el('text', { x: (xPrefEnd + xBlendEnd) / 2, y: mt + 15, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:11px;fill:' + COL.hu + ';font-weight:600' }, svg, '混合过渡 ' + kPref + '–' + (kBlend - 1) + '（wj: 1→0）');
      el('text', { x: (xBlendEnd + W - mr) / 2, y: mt + 15, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:11px;fill:' + COL.teal + ';font-weight:600' }, svg, '纯真值 ' + kBlend + '–' + (N - 1));

      // Grid
      [0, 4, 8, 12, 16].forEach(function (g) {
        var y = sy(g);
        el('line', { x1: ml, y1: y, x2: W - mr, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: ml - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, g + ' cm');
      });
      var xTicks = blContract === 'paper' ? [0, 14, 29, 44] : [0, 19, 39, 59];
      xTicks.forEach(function (j, ti) {
        var x = sx(j);
        el('line', { x1: x, y1: mt, x2: x, y2: mt + ph, stroke: 'var(--line-strong)', 'stroke-dasharray': '3,3' }, svg);
        var anchor = ti === xTicks.length - 1 ? 'end' : 'middle';
        el('text', { x: x, y: mt + ph + 16, 'text-anchor': anchor, class: 'viz-tick' }, svg, 'j=' + j + ' (' + fmt(j * 0.02, 2) + 's)');
      });

      // Legend
      el('line', { x1: ml, y1: 15, x2: ml + 20, y2: 15, stroke: COL.purple, 'stroke-width': 2.2, 'stroke-dasharray': '5,3' }, svg);
      el('text', { x: ml + 25, y: 19, class: 'viz-tick' }, svg, '前序预测 Pn（含漂移）');
      el('line', { x1: ml + 188, y1: 15, x2: ml + 208, y2: 15, stroke: COL.teal, 'stroke-width': 2.2, 'stroke-dasharray': '2,3' }, svg);
      el('text', { x: ml + 213, y: 19, class: 'viz-tick' }, svg, '真实轨迹 Gn（纯 GT 跳变 ' + fmt(blDrift, 1) + ' cm）');
      el('line', { x1: ml + 454, y1: 15, x2: ml + 474, y2: 15, stroke: COL.hu, 'stroke-width': 3 }, svg);
      el('text', { x: ml + 479, y: 19, class: 'viz-tick', style: 'fill:' + COL.hu + ';font-weight:600' }, svg, '混合目标 Bn（平滑拉回）');

      // Compute trajectories (deviation from GT = 0 baseline, where GT sits at 2.0 cm visual baseline for clarity, Pn drifts smoothly)
      var ptsP = [], ptsG = [], ptsB = [];
      var baseY = 2.0;
      for (var j = 0; j < N; j++) {
        var gVal = baseY;
        var pVal = baseY + blDrift * (0.75 + 0.25 * Math.min(1, j / (kPref - 1)));
        var wj = j < kPref ? 1.0 : (j < kBlend ? 1.0 - (j - kPref + 1) / (kBlend - kPref) : 0.0);
        var bVal = wj * pVal + (1 - wj) * gVal;
        if (j < kBlend) ptsP.push(sx(j) + ',' + sy(pVal));
        ptsG.push(sx(j) + ',' + sy(gVal));
        ptsB.push(sx(j) + ',' + sy(bVal));
      }

      // Direct GT jump arrow at j = kPref
      if (blDrift > 0.5) {
        var xJ = sx(kPref - 0.5);
        el('line', { x1: xJ, y1: sy(baseY + blDrift), x2: xJ, y2: sy(baseY), stroke: COL.red, 'stroke-width': 1.8, 'stroke-dasharray': '2,2' }, svg);
        el('text', { x: xJ + 5, y: sy(baseY + blDrift * 0.52), class: 'viz-tick', style: 'fill:' + COL.red + ';font-size:10.5px' }, svg, '纯 GT 阶跃 Δ=' + fmt(blDrift, 1) + 'cm');
      }

      el('polyline', { points: ptsG.join(' '), fill: 'none', stroke: COL.teal, 'stroke-width': 2.2, 'stroke-dasharray': '2,3' }, svg);
      el('polyline', { points: ptsP.join(' '), fill: 'none', stroke: COL.purple, 'stroke-width': 2.2, 'stroke-dasharray': '5,3' }, svg);
      el('polyline', { points: ptsB.join(' '), fill: 'none', stroke: COL.hu, 'stroke-width': 3 }, svg);

      // Interactive hover overlay
      var ov = el('rect', { x: ml, y: mt, width: pw, height: ph, fill: 'transparent', style: 'cursor:crosshair' }, svg);
      var vline = el('line', { x1: ml, y1: mt, x2: ml, y2: mt + ph, stroke: 'var(--fg)', 'stroke-width': 1, opacity: 0 }, svg);
      ov.addEventListener('mousemove', function (ev) {
        var r = wrap.getBoundingClientRect();
        var svgX = ((ev.clientX - r.left) / r.width) * W;
        var jf = Math.round(((svgX - ml) / pw) * (N - 1));
        jf = Math.max(0, Math.min(N - 1, jf));
        var x = sx(jf);
        vline.setAttribute('x1', x);
        vline.setAttribute('x2', x);
        vline.setAttribute('opacity', '0.5');
        var wj = jf < kPref ? 1.0 : (jf < kBlend ? 1.0 - (jf - kPref + 1) / (kBlend - kPref) : 0.0);
        var pErr = blDrift * (0.75 + 0.25 * Math.min(1, jf / (kPref - 1)));
        var bErr = wj * pErr;
        var phase = jf < kPref ? '固定 RTC 前缀（无直接损失，仅作导数边界）' : (jf < kBlend ? '混合纠偏段（线性 / SO(3) SLERP）' : '纯真值监督段（wj = 0）');
        tip.innerHTML =
          '<div class="tip-title"><i style="background:' + COL.hu + '"></i>时间步 j = ' + jf + '（t = ' + fmt(jf * 0.02, 2) + ' s）</div>' +
          '<div class="tip-val">阶段：' + phase + '<br>' +
          '权重 w<sub>j</sub>：<b>' + fmt(wj, 2) + '</b> · Bn 距真值：<b>' + fmt(bErr, 2) + ' cm</b><br>' +
          '（前序 Pn 仅覆盖 0–' + (kBlend - 1) + ' 步；式 4 同步约束一/二阶导数）</div>' +
          '<div class="tip-sub">图 7 物理误差：GT-only 7.64 cm†（另含 10/50 极值 &gt;250 cm）→ 混合注入 2.75 cm（采集参考 1.36 cm）。</div>';
        placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
      });
      ov.addEventListener('mouseleave', function () { vline.setAttribute('opacity', '0'); tip.hidden = true; });

      var stepDelta = blDrift / (kBlend - kPref);
      if (out) {
        out.textContent = (blContract === 'paper'
          ? '论文 §3.2 规格（45 步 / 20 ms / 每 0.3 s = 3.33 Hz 预测）：前 15 步固定 RTC 前缀，中 15 步线性+SO(3) 混合拉回，后 15 步纯真值。'
          : '开源跟踪器 ABI 合约（model_14490.onnx.abi.json：60 步 / 每 0.4 s = 2.5 Hz 预测，按等比 20+20+20 示意）：与论文 45 步 / 3.33 Hz 存在规格差异！') +
          ' 当前漂移 ' + fmt(blDrift, 1) + ' cm 时，混合监督把每步拉回增量平摊至 ' + fmt(stepDelta, 2) + ' cm/步（20 ms），避免直接监督真值导致的瞬时加速度尖峰。';
      }
      return;
    }

    // Mode 2: Table 3 Real-World Collection vs Zero-Shot (Wilson 95% CI + Execution Time)
    var W3 = 760, H3 = 304;
    svg.setAttribute('viewBox', '0 0 ' + W3 + ' ' + H3);
    var mlA = 46, pwA = 356, mlB = 456, pwB = 282;
    var mt3 = 58, mb3 = 44, ph3 = H3 - mt3 - mb3;

    // Panel titles & legend
    el('text', { x: mlA, y: 16, class: 'viz-lab', style: 'font-size:12.5px' }, svg, '真机成功率与 95% Wilson 区间（表 3）');
    el('text', { x: mlB, y: 16, class: 'viz-lab', style: 'font-size:12.5px' }, svg, '平均完成耗时（秒，越低越快）');
    el('rect', { x: mlA, y: 26, width: 10, height: 10, rx: 1.5, fill: COL.blue }, svg);
    el('text', { x: mlA + 14, y: 35, class: 'viz-tick' }, svg, '真机采集器（含阶段间 IK 等待）');
    el('rect', { x: mlA + 210, y: 26, width: 10, height: 10, rx: 1.5, fill: COL.hu }, svg);
    el('text', { x: mlA + 224, y: 35, class: 'viz-tick' }, svg, '零样本 KeypointVLA（仅仿真 2k 演示）');

    // Left Y grid (0–100%)
    [0, 25, 50, 75, 100].forEach(function (g) {
      var y = mt3 + (1 - g / 100) * ph3;
      el('line', { x1: mlA, y1: y, x2: mlA + pwA, y2: y, class: 'viz-grid' }, svg);
      el('text', { x: mlA - 7, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, g + '%');
    });
    // Right Y grid (0–120 s)
    [0, 30, 60, 90, 120].forEach(function (g) {
      var y = mt3 + (1 - g / 120) * ph3;
      el('line', { x1: mlB, y1: y, x2: mlB + pwB, y2: y, class: 'viz-grid' }, svg);
      el('text', { x: mlB - 7, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, g + 's');
    });

    var gwA = pwA / REAL_DATA.length;
    var gwB = pwB / 3;
    REAL_DATA.forEach(function (d, i) {
      // Left panel bars (Success + Wilson CI)
      var cxA = mlA + (i + 0.5) * gwA;
      if (i === 3) {
        el('line', { x1: mlA + i * gwA - 2, y1: mt3, x2: mlA + i * gwA - 2, y2: mt3 + ph3, stroke: 'var(--line-strong)', 'stroke-dasharray': '3,3' }, svg);
      }
      el('text', {
        x: cxA, y: H3 - mb3 + 17, 'text-anchor': 'middle', class: 'viz-tick',
        style: 'font-size:11px;fill:' + (i === 3 ? COL.hu : 'var(--fg)') + ';font-weight:' + (i === 3 ? '600' : '400')
      }, svg, d.id === 'Tot' ? '合计(n=30)' : d.id);

      [
        { k: d.cs, col: COL.blue, off: -27, lbl: '真机采集器' },
        { k: d.zs, col: COL.hu,   off: 9,   lbl: '零样本部署' }
      ].forEach(function (b) {
        var pct = (b.k / d.n) * 100;
        var ci = wilson(b.k, d.n);
        var x = cxA + b.off, bw = 18;
        var y = mt3 + (1 - pct / 100) * ph3;
        var yLo = mt3 + (1 - ci[0] / 100) * ph3;
        var yHi = mt3 + (1 - ci[1] / 100) * ph3;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', { x: x, y: y, width: bw, height: Math.max(1, mt3 + ph3 - y), rx: 2, fill: b.col, opacity: 0.88 }, g);
        el('line', { x1: x + bw / 2, y1: yHi, x2: x + bw / 2, y2: yLo, stroke: 'var(--fg)', 'stroke-width': 1.4 }, g);
        el('line', { x1: x + bw / 2 - 4, y1: yHi, x2: x + bw / 2 + 4, y2: yHi, stroke: 'var(--fg)', 'stroke-width': 1.4 }, g);
        el('line', { x1: x + bw / 2 - 4, y1: yLo, x2: x + bw / 2 + 4, y2: yLo, stroke: 'var(--fg)', 'stroke-width': 1.4 }, g);
        el('text', {
          x: x + bw / 2, y: yHi - 5, 'text-anchor': 'middle', class: 'viz-tick',
          style: 'font-size:9.5px;fill:' + b.col + ';font-weight:600'
        }, g, b.k + '/' + d.n);

        g.addEventListener('mousemove', function (ev) {
          var r = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title"><i style="background:' + b.col + '"></i>' + d.name + ' · ' + b.lbl + '</div>' +
            '<div class="tip-val">成功率：<b>' + b.k + '/' + d.n + '（' + fmt(pct, 1) + '%）</b><br>' +
            'Wilson 95% CI：<b>[' + fmt(ci[0], 1) + '%, ' + fmt(ci[1], 1) + '%]</b></div>' +
            '<div class="tip-sub">样本量 n=' + d.n + ' 时区间极宽（如 R3 4/10 跨度达 51.9 pp），统计显著性需更大规模评测确认。</div>';
          placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
        });
        g.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      // Right panel bars (Time for R1, R2, R3)
      if (i < 3) {
        var cxB = mlB + (i + 0.5) * gwB;
        el('text', { x: cxB, y: H3 - mb3 + 17, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:11px;fill:var(--fg)' }, svg, d.name);
        var pctDrop = ((d.zt - d.ct) / d.ct) * 100;
        [
          { v: d.ct, col: COL.blue, off: -25, lbl: '采集器耗时' },
          { v: d.zt, col: COL.hu,   off: 3,   lbl: '零样本耗时' }
        ].forEach(function (b, bi) {
          var x = cxB + b.off, bw = 22;
          var y = mt3 + (1 - b.v / 120) * ph3;
          var g = el('g', { style: 'cursor:pointer' }, svg);
          el('rect', { x: x, y: y, width: bw, height: Math.max(1, mt3 + ph3 - y), rx: 2, fill: b.col, opacity: 0.88 }, g);
          el('text', {
            x: x + bw / 2, y: y - 5, 'text-anchor': 'middle', class: 'viz-tick',
            style: 'font-size:10px;fill:' + b.col + ';font-weight:600'
          }, g, b.v + 's');
          if (bi === 1) {
            el('text', {
              x: x + bw / 2, y: y + 14, 'text-anchor': 'middle', class: 'viz-tick',
              style: 'font-size:9.5px;fill:#fff;font-weight:700'
            }, g, Math.round(pctDrop) + '%');
          }
          g.addEventListener('mousemove', function (ev) {
            var r = wrap.getBoundingClientRect();
            tip.innerHTML =
              '<div class="tip-title"><i style="background:' + b.col + '"></i>' + d.name + ' · ' + b.lbl + '</div>' +
              '<div class="tip-val">耗时：<b>' + b.v + ' s</b>（零样本较采集器 <b>' + fmt(pctDrop, 1) + '%</b>）</div>' +
              '<div class="tip-sub">原因（§3.3）：真机采集器在阶段间需停顿等待在线 IK 求解；零样本 KeypointVLA 直接连续闭环预测。</div>';
            placeTip(tip, wrap, ev.clientX - r.left, ev.clientY - r.top);
          });
          g.addEventListener('mouseleave', function () { tip.hidden = true; });
        });
      }
    });

    if (out) {
      out.textContent = '表 3（Unitree G1 + ZED 2i 双目 RGB 无深度）：三任务合计真机采集 21/30（70.0%，95% CI 52.1%–83.3%）vs 零样本 KeypointVLA 19/30（63.3%，95% CI 45.5%–78.1%）；零样本因无需阶段间停等在线 IK，完成时间反快 32.8%–46.8%。';
    }
  }

  segInit('blend-mode', function (v) { blMode = v; drawBlend(); });
  segInit('blend-contract', function (v) { blContract = v; drawBlend(); });
  var blSlider = document.getElementById('bl-drift');
  var blVal = document.getElementById('bl-drift-v');
  if (blSlider) blSlider.addEventListener('input', function () {
    blDrift = parseFloat(blSlider.value) || 0;
    if (blVal) blVal.textContent = fmt(blDrift, 1) + ' cm';
    drawBlend();
  });

  // Initial render
  drawEff();
  drawVla();
  drawBlend();
})();
