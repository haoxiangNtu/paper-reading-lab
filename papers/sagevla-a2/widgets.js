// SageVLA-A2 精读页交互图：
// 1. #w-data  预训练语料重加权：9 机器人数据源（帧占比 vs 采样预算与倍率）+ 形态/动作空间分组 + 3M 多模态 QA
// 2. #w-zs    真机零样本推理分化（图 9 四任务开关对照）+ RTX 5090 延迟拆解与 30Hz 流水线余量模拟器（图 14）
// 3. #w-bench 仿真基准与消融：RoboDojo 表 4 全维剖面（含站内参考线开关）+ X2Real/WET-OP 表 3/5 + 消融与置信区间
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
  function wilson(k, n) {
    var z = 1.95996, p = k / n, den = 1 + z * z / n;
    var ctr = (p + z * z / (2 * n)) / den;
    var rad = z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n) / den;
    return [Math.max(0, (ctr - rad) * 100), Math.min(100, (ctr + rad) * 100)];
  }
  function fmt(v, d) { return v.toFixed(d == null ? 1 : d); }

  var COL = {
    a2: '#9a3b4f',
    a2Light: '#c47284',
    real: '#2b6cb0',
    umi: '#c77d3e',
    sim: '#7c6299',
    pi05: '#7c8696',
    owam: '#b89a82',
    vpp2: '#2f855a',
    agent: '#b7791f',
    ref: '#1b9aaa',
    prefill: '#d69e2e',
    ntp: '#b85c6b',
    fm: '#38a169',
    warn: '#c53030'
  };

  // ================= 1. #w-data 预训练语料与重加权 =================
  var SOURCES = [
    { name: 'InternData-A1', cat: 'Sim',  ctrl: 'Joint', fps: 30, ep: 587946, fr: 395.9, bud: 18 },
    { name: 'ABC-130k',      cat: 'Real', ctrl: 'Joint', fps: 30, ep: 129032, fr: 382.3, bud: 18 },
    { name: 'AgiBotWorld',   cat: 'Real', ctrl: 'Joint', fps: 30, ep: 112988, fr: 206.3, bud: 15 },
    { name: 'InternVLA-real',cat: 'Real', ctrl: 'Joint', fps: 30, ep:  35445, fr:  56.1, bud: 12 },
    { name: 'Hy-UMI',        cat: 'UMI',  ctrl: 'EEF',   fps: 30, ep: 250135, fr: 233.5, bud:  9 },
    { name: 'FastUMI',       cat: 'UMI',  ctrl: 'EEF',   fps: 20, ep: 369930, fr: 197.9, bud:  9 },
    { name: 'HiFi-UMI',      cat: 'UMI',  ctrl: 'EEF',   fps: 25, ep: 482060, fr: 192.3, bud:  9 },
    { name: 'DROID',         cat: 'Real', ctrl: 'EEF',   fps: 15, ep:  95658, fr:  27.6, bud:  5 },
    { name: 'Galaxea',       cat: 'Real', ctrl: 'Joint', fps: 15, ep:  19085, fr:  25.0, bud:  5 }
  ];
  var TOT_FR = SOURCES.reduce(function (s, d) { return s + d.fr; }, 0); // 1716.9M
  var TOT_EP = SOURCES.reduce(function (s, d) { return s + d.ep; }, 0); // 2,082,279
  var TOT_HR = SOURCES.reduce(function (s, d) { return s + d.fr * 1e6 / d.fps / 3600; }, 0); // 17,656.6h
  SOURCES.forEach(function (d) {
    d.fshare = d.fr / TOT_FR * 100;
    d.hrs = d.fr * 1e6 / d.fps / 3600;
    d.mult = d.bud / d.fshare;
    d.avgSec = (d.fr * 1e6 / d.ep) / d.fps;
  });

  var VQA = [
    { name: 'Box QA',        desc: '指代目标边界框检测',      k: 879, col: '#9a3b4f' },
    { name: 'Point QA',      desc: '空间点定位与可用空位',    k: 832, col: '#2b6cb0' },
    { name: 'Trajectory QA', desc: '末端执行器路径点预测',    k: 684, col: '#c77d3e' },
    { name: 'General QA',    desc: '图像描述 / 通用 VQA / OCR', k: 637, col: '#7c6299' }
  ];
  var TOT_VQA = 3032;

  var dMode = 'reweight';
  var dSort = 'mult';

  function catColor(cat) {
    return cat === 'Real' ? COL.real : (cat === 'UMI' ? COL.umi : COL.sim);
  }

  function drawData() {
    var svg = document.getElementById('data-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('data-out');
    var tip = document.getElementById('data-tip');
    var wrap = svg.parentElement;
    var sortCtl = document.getElementById('data-sort-ctl');
    if (sortCtl) sortCtl.hidden = dMode !== 'reweight';

    if (dMode === 'reweight') {
      var rows = SOURCES.slice().sort(function (a, b) {
        if (dSort === 'mult') return b.mult - a.mult;
        if (dSort === 'budget') return b.bud - a.bud || b.fshare - a.fshare;
        return b.fr - a.fr;
      });
      var W = 760, ml = 144, mr = 148, mt = 34, mb = 32, rowH = 34;
      var H = mt + rows.length * rowH + mb;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var pw = W - ml - mr;
      var maxPct = 26;
      function sx(v) { return ml + (v / maxPct) * pw; }

      // Grid
      [0, 5, 10, 15, 20, 25].forEach(function (g) {
        var x = sx(g);
        el('line', { x1: x, y1: mt - 4, x2: x, y2: H - mb, class: 'viz-grid' }, svg);
        el('text', { x: x, y: H - mb + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, g + '%');
      });

      // Legend
      el('rect', { x: ml, y: 8, width: 12, height: 8, rx: 1.5, fill: 'var(--line-strong)', opacity: 0.75 }, svg);
      el('text', { x: ml + 17, y: 16, class: 'viz-tick' }, svg, '原始帧占比（1.717B 帧）');
      el('rect', { x: ml + 176, y: 8, width: 12, height: 8, rx: 1.5, fill: COL.real }, svg);
      el('text', { x: ml + 193, y: 16, class: 'viz-tick' }, svg, '真机预算');
      el('rect', { x: ml + 260, y: 8, width: 12, height: 8, rx: 1.5, fill: COL.umi }, svg);
      el('text', { x: ml + 277, y: 16, class: 'viz-tick' }, svg, 'UMI 预算');
      el('rect', { x: ml + 344, y: 8, width: 12, height: 8, rx: 1.5, fill: COL.sim }, svg);
      el('text', { x: ml + 361, y: 16, class: 'viz-tick' }, svg, '仿真预算');
      el('text', { x: W - mr + 10, y: 16, class: 'viz-tick' }, svg, '预算 / 原始（倍率）');

      rows.forEach(function (d, i) {
        var y = mt + i * rowH;
        var col = catColor(d.cat);
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('rect', { x: 4, y: y, width: W - 8, height: rowH - 2, rx: 3, fill: 'transparent' }, g);
        el('text', { x: ml - 10, y: y + 15, 'text-anchor': 'end', class: 'viz-lab', style: 'font-size:12px' }, g, d.name);
        el('text', { x: ml - 10, y: y + 27, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10px' }, g, d.cat + ' · ' + d.ctrl + ' · ' + d.fps + 'fps');

        // Raw frame share bar (top thin)
        el('rect', {
          x: ml, y: y + 5, width: Math.max(2, sx(d.fshare) - ml), height: 9, rx: 1.5,
          fill: 'var(--line-strong)', opacity: 0.7
        }, g);
        // Budget bar (bottom thicker)
        el('rect', {
          x: ml, y: y + 16, width: Math.max(2, sx(d.bud) - ml), height: 11, rx: 1.5,
          fill: col, opacity: 0.92
        }, g);

        // Right column annotation
        var tagCol = d.mult >= 1.2 ? COL.a2 : (d.mult <= 0.85 ? 'var(--muted)' : 'var(--fg)');
        el('text', {
          x: W - mr + 10, y: y + 21, class: 'viz-tick',
          style: 'fill:' + tagCol + ';font-weight:' + (d.mult >= 1.2 ? '700' : '500')
        }, g, d.bud + '% / ' + fmt(d.fshare, 1) + '% (' + fmt(d.mult, 2) + '×)');

        g.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title"><i style="background:' + col + '"></i>' + d.name + '（' + d.cat + ' · ' + d.ctrl + '）</div>' +
            '<div class="tip-val">采样预算 <b>' + d.bud + '%</b> vs 帧占比 <b>' + fmt(d.fshare, 2) + '%</b>（<b>' + fmt(d.mult, 2) + '×</b>）</div>' +
            '<div class="tip-sub">' + d.ep.toLocaleString() + ' 条轨迹 · ' + fmt(d.fr, 1) + 'M 帧 · 推算 ' + Math.round(d.hrs).toLocaleString() + ' 小时（均长 ' + fmt(d.avgSec, 1) + ' s @ ' + d.fps + ' fps）</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        g.addEventListener('mouseleave', function () { tip.hidden = true; });
      });
      if (out) {
        out.textContent = '9 个机器人源合计 2,082,279 条轨迹（文中记 2.1M）、1,716.9M 帧（文中记 1.7B），按各源标注帧率直算约 17,657 小时（文中记 ~18,000 h）。两级分组采样对三类较小真机源强力提权：InternVLA-real（含测试本体 ARX-ACONE/LIFT2）3.67×、Galaxea 3.43×、DROID 3.11×；三大 UMI 源均压缩至 0.66×–0.80×。';
      }
    } else if (dMode === 'group') {
      var groups = [
        { title: '按采集形态拆分', items: [
          { name: '真机（Real, 5 源）', col: COL.real, ep: 18.8, fr: 40.6, hr: 39.3, bud: 55.0 },
          { name: '手持 UMI（3 源）',   col: COL.umi,  ep: 52.9, fr: 36.3, hr: 39.9, bud: 27.0 },
          { name: '仿真（Sim, 1 源）',  col: COL.sim,  ep: 28.2, fr: 23.1, hr: 20.8, bud: 18.0 }
        ]},
        { title: '按动作空间拆分', items: [
          { name: '关节空间（Joint, 5 源）', col: COL.a2,  ep: 42.5, fr: 62.1, hr: 57.2, bud: 68.0 },
          { name: '末端位姿（EEF, 4 源）',   col: COL.ref, ep: 57.5, fr: 37.9, hr: 42.8, bud: 32.0 }
        ]}
      ];
      var metrics = [
        { k: 'ep',  l: '轨迹数占比' },
        { k: 'fr',  l: '原始帧占比' },
        { k: 'hr',  l: '推算时长占比' },
        { k: 'bud', l: '训练采样预算' }
      ];
      var W2 = 760, ml2 = 112, mr2 = 34, H2 = 296;
      svg.setAttribute('viewBox', '0 0 ' + W2 + ' ' + H2);
      var pw2 = W2 - ml2 - mr2;

      var yCur = 26;
      groups.forEach(function (grp, gi) {
        el('text', { x: 10, y: yCur, class: 'viz-lab', style: 'font-size:12.5px' }, svg, grp.title);
        // inline legend
        var lx = 152;
        grp.items.forEach(function (it) {
          el('rect', { x: lx, y: yCur - 9, width: 10, height: 10, rx: 1.5, fill: it.col }, svg);
          el('text', { x: lx + 14, y: yCur, class: 'viz-tick' }, svg, it.name);
          lx += it.name.length * 10 + 48;
        });
        yCur += 14;
        metrics.forEach(function (m) {
          var isBud = m.k === 'bud';
          el('text', {
            x: ml2 - 10, y: yCur + 15, 'text-anchor': 'end', class: isBud ? 'viz-lab' : 'viz-tick',
            style: isBud ? 'font-size:11.5px' : ''
          }, svg, m.l);
          var xOff = ml2;
          grp.items.forEach(function (it) {
            var val = it[m.k];
            var bw = pw2 * val / 100;
            var r = el('rect', {
              x: xOff, y: yCur + 2, width: Math.max(1, bw - 1), height: 20, rx: 2,
              fill: it.col, opacity: isBud ? 0.95 : 0.72, style: 'cursor:pointer'
            }, svg);
            if (bw > 44) {
              el('text', {
                x: xOff + bw / 2, y: yCur + 16, 'text-anchor': 'middle', class: 'viz-tick',
                style: 'fill:#fff;font-weight:600;pointer-events:none'
              }, svg, fmt(val, 1) + '%');
            }
            r.addEventListener('mousemove', function (ev) {
              var rect = wrap.getBoundingClientRect();
              tip.innerHTML =
                '<div class="tip-title"><i style="background:' + it.col + '"></i>' + it.name + ' · ' + m.l + '</div>' +
                '<div class="tip-val">占比 <b>' + fmt(val, 1) + '%</b></div>' +
                '<div class="tip-sub">轨迹 ' + fmt(it.ep, 1) + '% · 帧数 ' + fmt(it.fr, 1) + '% · 时长 ' + fmt(it.hr, 1) + '% → 预算 ' + fmt(it.bud, 0) + '%</div>';
              placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
            });
            r.addEventListener('mouseleave', function () { tip.hidden = true; });
            xOff += bw;
          });
          yCur += 25;
        });
        yCur += gi === 0 ? 22 : 0;
      });
      if (out) {
        out.textContent = '对比可见：手持 UMI 占总轨迹数一半以上（52.9%，约 110.2 万条）、占推算总时长 39.9%，但采样预算压缩到 27%；真实机械臂仅占 18.8% 轨迹数与 40.6% 帧数，却获得 55% 预算。动作空间上，配置文件 weight_rules_pretrain_a2.yaml 注释写 0.65 / 0.35，实际权重和与论文正文一致为 68% Joint / 32% EEF。';
      }
    } else {
      var W3 = 760, ml3 = 160, mr3 = 166, mt3 = 30, rowH3 = 38;
      var H3 = mt3 + VQA.length * rowH3 + 78;
      svg.setAttribute('viewBox', '0 0 ' + W3 + ' ' + H3);
      var pw3 = W3 - ml3 - mr3;
      var maxK = 950;
      function sx3(v) { return ml3 + (v / maxK) * pw3; }

      [0, 200, 400, 600, 800].forEach(function (g) {
        var x = sx3(g);
        el('line', { x1: x, y1: mt3 - 4, x2: x, y2: mt3 + VQA.length * rowH3, class: 'viz-grid' }, svg);
        el('text', { x: x, y: mt3 + VQA.length * rowH3 + 15, 'text-anchor': 'middle', class: 'viz-tick' }, svg, g + 'K');
      });

      VQA.forEach(function (d, i) {
        var y = mt3 + i * rowH3;
        var pct = d.k / TOT_VQA * 100;
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('text', { x: ml3 - 10, y: y + 15, 'text-anchor': 'end', class: 'viz-lab', style: 'font-size:12px' }, g, d.name);
        el('text', { x: ml3 - 10, y: y + 28, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10px' }, g, d.desc);
        el('rect', { x: ml3, y: y + 6, width: sx3(d.k) - ml3, height: 22, rx: 2, fill: d.col, opacity: 0.9 }, g);
        el('text', { x: sx3(d.k) + 8, y: y + 21, class: 'viz-tick', style: 'fill:var(--fg);font-weight:600' }, g, d.k + 'K（' + fmt(pct, 1) + '%）');
        g.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title"><i style="background:' + d.col + '"></i>' + d.name + '</div>' +
            '<div class="tip-val"><b>' + d.k + 'K</b> 样本（占 3,032K 的 <b>' + fmt(pct, 2) + '%</b>）</div>' +
            '<div class="tip-sub">' + d.desc + '；沿用 InternVLA-A1.5 多模态协同语料</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        g.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      // Local batch 7:1 schematic bar at bottom
      var by = mt3 + VQA.length * rowH3 + 34;
      el('text', { x: ml3 - 10, y: by + 16, 'text-anchor': 'end', class: 'viz-lab', style: 'font-size:11.5px' }, svg, '单卡局部批（8 条）');
      var slotW = pw3 / 8;
      for (var s = 0; s < 8; s++) {
        var isQa = s === 7;
        el('rect', {
          x: ml3 + s * slotW + 2, y: by + 2, width: slotW - 4, height: 22, rx: 2,
          fill: isQa ? COL.a2 : COL.real, opacity: isQa ? 0.95 : 0.78
        }, svg);
        el('text', {
          x: ml3 + (s + 0.5) * slotW, y: by + 17, 'text-anchor': 'middle', class: 'viz-tick',
          style: 'fill:#fff;font-size:10.5px;font-weight:600'
        }, svg, isQa ? 'QA' : 'R' + (s + 1));
      }
      el('text', { x: W3 - mr3 + 8, y: by + 17, class: 'viz-tick', style: 'fill:var(--fg)' }, svg, '7 : 1 固定（批内洗牌）');

      if (out) {
        out.textContent = '多模态协同语料合计 3,032K（~3M），空间定位类（Box 29.0% + Point 27.4% + Trajectory 22.6%）占 79.0%，通用 VQA 占 21.0%。论文单卡 micro-batch=8 时固定混入 7 条机器人轨迹 + 1 条 QA（12.5%）；仓库 tutorials/pretrain_sagevla_a2.md 注明该 3M QA 协同数据尚未随 f52d225 开源。';
      }
    }
  }

  // ================= 2. #w-zs 真机零样本 & 延迟权衡 =================
  var ZS_TASKS = [
    { name: '按序叠杯', en: 'Stack cups', robot: 'ARX-ACONE', metric: '阶段进度（15 试×4 步）',
      a2: 85.0, noR: 68.3, pi05: 15.0, owam: 0.0, frac: '51/60 vs 41/60' },
    { name: '倾倒液体', en: 'Pour liquid', robot: 'ARX-ACONE', metric: '阶段进度（15 试×3 步）',
      a2: 82.2, noR: 91.1, pi05: 60.0, owam: 40.0, frac: '37/45 vs 41/45' },
    { name: '按指令抓物', en: 'Pick target', robot: 'ARX-ACONE', metric: '抓取成功率（7 物×3 布局=21 试）',
      a2: 85.7, noR: 47.6, pi05: 61.9, owam: 14.3, frac: '18/21 vs 10/21' },
    { name: '制作蔬菜三明治', en: 'Make sandwich', robot: 'ARX-LIFT2', metric: '阶段进度（15 试×2 步）',
      a2: 70.0, noR: 10.0, pi05: 26.7, owam: 10.0, frac: '21/30 vs 3/30' }
  ];
  var zsMode = 'zeroshot';
  var execSteps = 35; // default effective exec steps before replan

  function drawZs() {
    var svg = document.getElementById('zs-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('zs-out');
    var tip = document.getElementById('zs-tip');
    var wrap = svg.parentElement;
    var latCtl = document.getElementById('zs-lat-ctl');
    if (latCtl) latCtl.hidden = zsMode !== 'latency';

    if (zsMode === 'zeroshot') {
      var W = 760, ml = 52, mr = 24, mt = 42, mb = 56, H = 310;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var pw = W - ml - mr, ph = H - mt - mb;
      function sy(v) { return mt + ph * (1 - v / 100); }

      // Grid
      [0, 25, 50, 75, 100].forEach(function (g) {
        var y = sy(g);
        el('line', { x1: ml, y1: y, x2: W - mr, y2: y, class: 'viz-grid' }, svg);
        el('text', { x: ml - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick' }, svg, g + '%');
      });

      var series = [
        { k: 'a2',   label: 'SageVLA-A2（开推理）', col: COL.a2 },
        { k: 'noR',  label: 'SageVLA-A2（关推理）', col: COL.a2Light },
        { k: 'pi05', label: 'π0.5（+200k）',        col: COL.pi05 },
        { k: 'owam', label: 'OpenWAM（+200k）',     col: COL.owam }
      ];
      var lx = ml;
      series.forEach(function (s, idx) {
        el('rect', { x: lx, y: 10, width: 10, height: 10, rx: 1.5, fill: s.col }, svg);
        el('text', { x: lx + 14, y: 19, class: 'viz-tick', style: 'font-size:11px' }, svg, s.label);
        lx += idx < 2 ? 174 : 138;
      });

      var grpW = pw / ZS_TASKS.length;
      var barW = 28, gap = 6;
      ZS_TASKS.forEach(function (t, ti) {
        var gx = ml + ti * grpW + (grpW - (4 * barW + 3 * gap)) / 2;
        var diff = t.a2 - t.noR;
        var diffStr = (diff >= 0 ? '+' : '') + fmt(diff, 1) + ' pp';
        var diffCol = diff >= 0 ? COL.a2 : COL.vpp2;

        // Delta badge above first two bars
        el('text', {
          x: gx + barW + gap / 2, y: Math.min(sy(t.a2), sy(t.noR)) - 17,
          'text-anchor': 'middle', class: 'viz-tick',
          style: 'fill:' + diffCol + ';font-weight:700;font-size:10.5px'
        }, svg, '推理 ' + diffStr);

        series.forEach(function (s, si) {
          var v = t[s.k];
          var bx = gx + si * (barW + gap);
          var by = sy(v);
          var bh = Math.max(2, mt + ph - by);
          var r = el('rect', {
            x: bx, y: by, width: barW, height: bh, rx: 2,
            fill: s.col, style: 'cursor:pointer'
          }, svg);
          el('text', {
            x: bx + barW / 2, y: by - 4, 'text-anchor': 'middle', class: 'viz-tick',
            style: 'font-size:10px;fill:' + (si === 0 ? 'var(--fg)' : 'var(--muted)') + ';font-weight:' + (si === 0 ? '700' : '400')
          }, svg, fmt(v, 1));
          r.addEventListener('mousemove', function (ev) {
            var rect = wrap.getBoundingClientRect();
            tip.innerHTML =
              '<div class="tip-title"><i style="background:' + s.col + '"></i>' + t.name + ' · ' + s.label + '</div>' +
              '<div class="tip-val">得分 <b>' + fmt(v, 1) + '%</b>（开推理 vs 关推理：<b>' + diffStr + '</b>）</div>' +
              '<div class="tip-sub">' + t.robot + ' · ' + t.metric + '（推算分数 ' + t.frac + '）</div>';
            placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
          });
          r.addEventListener('mouseleave', function () { tip.hidden = true; });
        });

        el('text', { x: ml + (ti + 0.5) * grpW, y: H - mb + 18, 'text-anchor': 'middle', class: 'viz-lab', style: 'font-size:12px' }, svg, t.name);
        el('text', { x: ml + (ti + 0.5) * grpW, y: H - mb + 33, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px' }, svg, t.robot + ' · ' + t.en);
      });

      if (out) {
        out.textContent = '四任务算术均值：SageVLA-A2 80.7%（对应图 1 雷达 80.7）vs 关推理 54.3% vs π0.5 40.9% vs OpenWAM 16.1%。文本推理呈现明显任务分化：语义定位与长程排序任务获益极大（三明治 +60.0 pp、抓物 +38.1 pp、叠杯 +16.7 pp），而连续反应式倾倒关闭推理反而高 8.9 pp（91.1% vs 82.2%）。';
      }
    } else {
      // Latency breakdown + 30Hz pipeline budget check
      var W2 = 760, ml2 = 172, mr2 = 124, mt2 = 34, H2 = 248;
      svg.setAttribute('viewBox', '0 0 ' + W2 + ' ' + H2);
      var pw2 = W2 - ml2 - mr2;
      var maxMs = 1000;
      function sx2(ms) { return ml2 + Math.min(ms, maxMs) / maxMs * pw2; }

      [0, 200, 400, 600, 800, 1000].forEach(function (g) {
        var x = sx2(g);
        el('line', { x1: x, y1: mt2 - 4, x2: x, y2: 146, class: 'viz-grid' }, svg);
        el('text', { x: x, y: 162, 'text-anchor': 'middle', class: 'viz-tick' }, svg, g + ' ms');
      });

      // Legend
      var parts = [
        { k: 'pre', label: 'Prefill（视觉+前缀）', col: COL.prefill },
        { k: 'ntp', label: 'NTP 文本解码',         col: COL.ntp },
        { k: 'fm',  label: 'FM 10 步去噪',         col: COL.fm }
      ];
      var lx2 = ml2;
      parts.forEach(function (p, idx) {
        el('rect', { x: lx2, y: 8, width: 10, height: 10, rx: 1.5, fill: p.col }, svg);
        el('text', { x: lx2 + 14, y: 17, class: 'viz-tick' }, svg, p.label);
        lx2 += idx === 0 ? 156 : 122;
      });

      var latRows = [
        { name: '开启文本推理', sub: 'eager prefill + NTP + FM', pre: 167.1, ntp: 531.6, fm: 65.8, tot: 764.5 },
        { name: '关闭文本推理', sub: 'CUDA graph prefill + FM',  pre: 72.45, ntp: 0,     fm: 56.13, tot: 128.58 }
      ];
      latRows.forEach(function (r, idx) {
        var y = mt2 + 10 + idx * 52;
        el('text', { x: ml2 - 10, y: y + 14, 'text-anchor': 'end', class: 'viz-lab', style: 'font-size:12px' }, svg, r.name);
        el('text', { x: ml2 - 10, y: y + 28, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10px' }, svg, r.sub);
        var x0 = ml2;
        [
          { v: r.pre, col: COL.prefill, nm: 'Prefill' },
          { v: r.ntp, col: COL.ntp,     nm: 'NTP 文本解码' },
          { v: r.fm,  col: COL.fm,      nm: 'FM 去噪（10 步）' }
        ].forEach(function (seg) {
          if (seg.v <= 0) return;
          var bw = seg.v / maxMs * pw2;
          var rectEl = el('rect', {
            x: x0, y: y + 3, width: bw, height: 26, rx: 2, fill: seg.col, style: 'cursor:pointer'
          }, svg);
          if (bw > 34) {
            el('text', {
              x: x0 + bw / 2, y: y + 20, 'text-anchor': 'middle', class: 'viz-tick',
              style: 'fill:#fff;font-size:10.5px;font-weight:600;pointer-events:none'
            }, svg, fmt(seg.v, seg.v < 80 ? 1 : 1));
          }
          rectEl.addEventListener('mousemove', function (ev) {
            var b = wrap.getBoundingClientRect();
            tip.innerHTML =
              '<div class="tip-title"><i style="background:' + seg.col + '"></i>' + r.name + ' · ' + seg.nm + '</div>' +
              '<div class="tip-val"><b>' + fmt(seg.v, 2) + ' ms</b>（占本模式总耗时 <b>' + fmt(seg.v / r.tot * 100, 1) + '%</b>）</div>' +
              '<div class="tip-sub">总耗时 ' + fmt(r.tot, 2) + ' ms（' + fmt(1000 / r.tot, 2) + ' Hz）</div>';
            placeTip(tip, wrap, ev.clientX - b.left, ev.clientY - b.top);
          });
          rectEl.addEventListener('mouseleave', function () { tip.hidden = true; });
          x0 += bw;
        });
        el('text', {
          x: x0 + 8, y: y + 20, class: 'viz-tick', style: 'fill:var(--fg);font-weight:700'
        }, svg, fmt(r.tot, r.tot > 200 ? 1 : 2) + ' ms（' + fmt(1000 / r.tot, 2) + ' Hz）');
      });

      // Pipeline lookahead marker (50 - execSteps) at 30 Hz = lookahead_ms
      var replanAhead = 50 - execSteps;
      var lookMs = replanAhead / 30 * 1000;
      var lxLine = sx2(Math.min(lookMs, maxMs));
      el('line', {
        x1: lxLine, y1: mt2 - 2, x2: lxLine, y2: 148,
        stroke: COL.ref, 'stroke-width': 2, 'stroke-dasharray': '5 3'
      }, svg);
      el('text', {
        x: Math.min(W2 - 14, Math.max(ml2 + 80, lxLine)), y: 186, 'text-anchor': 'middle', class: 'viz-tick',
        style: 'fill:' + COL.ref + ';font-weight:700'
      }, svg, '30 Hz 流水线预留窗口：剩余 ' + replanAhead + ' 步 = ' + Math.round(lookMs) + ' ms（每次执行 ' + execSteps + ' 步）');

      // Status pill bar at bottom
      var okNo = 128.58 <= lookMs;
      var okYes = 764.5 <= lookMs;
      el('text', {
        x: ml2, y: 214, class: 'viz-tick',
        style: 'fill:' + (okNo ? COL.vpp2 : COL.warn) + ';font-weight:600'
      }, svg, '关推理（128.6 ms）：' + (okNo ? '✓ 可无缝隐藏在剩余队列内（余量 ' + Math.round(lookMs - 128.58) + ' ms）' : '✗ 超过窗口，需停顿等待'));
      el('text', {
        x: ml2, y: 234, class: 'viz-tick',
        style: 'fill:' + (okYes ? COL.vpp2 : COL.warn) + ';font-weight:600'
      }, svg, '开推理（764.5 ms）：' + (okYes ? '✓ 可隐藏（余量 ' + Math.round(lookMs - 764.5) + ' ms，但需舍弃 ≥23 步旧动作）' : '✗ 超出窗口 ' + Math.round(764.5 - lookMs) + ' ms，流水线会出现停顿或陈旧动作'));

      if (out) {
        out.textContent = '代码核查（deploy/infer_sagevla_a2.py L910）揭示了 Prefill 差 2.31 倍（167.1 vs 72.45 ms）的原因：PrefixGraph 仅在关闭文本推理且 action_first 时捕获 CUDA Graph，开启推理时回退到 eager prefill，同时 NTP 解码独吃 69.5%（531.6 ms）。代码默认 --replan-ahead=15（即执行 35 步留 500 ms 窗口），恰好覆盖无推理路径而无法无缝隐藏完整文本推理。';
      }
    }
  }

  // ================= 3. #w-bench 三大仿真基准与消融 =================
  var RD = [
    { name: 'VPP2 (14B WAM)',       type: 'policy', gen: [29.50,36.39], pre: [35.17,43.03], lh: [37.00,56.28], mem: [55.56,56.01], open: [4.08,4.61],   mean: [32.26,39.26] },
    { name: 'SageVLA-A2 (4B+0.8B)', type: 'a2',     gen: [20.78,27.94], pre: [27.42,34.27], lh: [23.75,37.78], mem: [58.67,58.99], open: [2.00,2.57],   mean: [26.52,32.31] },
    { name: 'Liber-0',              type: 'policy', gen: [18.61,24.99], pre: [33.17,38.28], lh: [33.17,45.98], mem: [37.33,37.77], open: [5.33,6.68],   mean: [25.52,30.74] },
    { name: 'InternW0-Δ',           type: 'policy', gen: [22.78,30.09], pre: [23.25,31.98], lh: [29.33,46.29], mem: [34.00,34.67], open: [10.17,10.84], mean: [23.91,30.77] },
    { name: 'GPT-6 Astra (Agent)',  type: 'agent',  gen: [30.50,33.36], pre: [4.00,12.65],  lh: [8.25,21.45],  mem: [38.67,43.04], open: [31.00,34.36], mean: [22.48,28.97] },
    { name: 'GalaxeaVLA (G0.5)',    type: 'policy', gen: [12.83,18.46], pre: [20.42,28.25], lh: [32.25,44.12], mem: [7.33,8.61],   open: [1.58,1.73],   mean: [14.88,20.23] },
    { name: 'Xiaomi-Robotics-1',    type: 'policy', gen: [17.00,23.55], pre: [18.83,26.69], lh: [23.67,38.39], mem: [6.56,7.81],   open: [3.58,3.94],   mean: [13.93,20.07] },
    { name: 'InternVLA-A1.5',       type: 'prev',   gen: [6.84,10.36],  pre: [10.17,15.23], lh: [13.75,23.80], mem: [3.56,4.93],   open: [1.42,1.43],   mean: [7.14,11.15] },
    { name: 'π0.5',                 type: 'policy', gen: [8.17,13.38],  pre: [5.50,12.40],  lh: [14.67,23.54], mem: [4.67,5.89],   open: [1.67,1.98],   mean: [6.93,11.44] }
  ];
  var RD_DIMS = {
    mean: '五维均值 Mean',
    mem:  '记忆 Memory',
    open: '开放推理 Open',
    lh:   '长时程 Long horizon',
    pre:  '精度 Precision',
    gen:  '泛化 Generalization'
  };

  var bMode = 'robodojo';
  var rdDim = 'mean';
  var rdMetric = 1; // 1 = Score, 0 = SR
  var showExtRef = true;

  function drawBench() {
    var svg = document.getElementById('bench-svg');
    if (!svg) return;
    clear(svg);
    var out = document.getElementById('bench-out');
    var tip = document.getElementById('bench-tip');
    var wrap = svg.parentElement;
    var rdCtl = document.getElementById('bench-rd-ctl');
    if (rdCtl) rdCtl.hidden = bMode !== 'robodojo';

    if (bMode === 'robodojo') {
      var rows = RD.slice().sort(function (a, b) { return b[rdDim][rdMetric] - a[rdDim][rdMetric]; });
      var W = 760, ml = 158, mr = 112, mt = 32, mb = 32, rowH = 30;
      var H = mt + rows.length * rowH + mb;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var pw = W - ml - mr;
      var maxV = (rdDim === 'mean' && showExtRef) ? 92 : (rdDim === 'mem' || rdDim === 'lh' ? 66 : (rdDim === 'open' ? 40 : 50));
      function sx(v) { return ml + (v / maxV) * pw; }

      var step = maxV > 70 ? 20 : (maxV > 45 ? 10 : 10);
      for (var g = 0; g <= maxV; g += step) {
        var gx = sx(g);
        el('line', { x1: gx, y1: mt - 4, x2: gx, y2: H - mb, class: 'viz-grid' }, svg);
        el('text', { x: gx, y: H - mb + 16, 'text-anchor': 'middle', class: 'viz-tick' }, svg, g);
      }

      // Legend
      el('rect', { x: ml, y: 8, width: 10, height: 10, rx: 1.5, fill: COL.a2 }, svg);
      el('text', { x: ml + 14, y: 17, class: 'viz-tick' }, svg, 'SageVLA-A2');
      el('rect', { x: ml + 96, y: 8, width: 10, height: 10, rx: 1.5, fill: COL.vpp2 }, svg);
      el('text', { x: ml + 110, y: 17, class: 'viz-tick' }, svg, 'VPP2 (14B)');
      el('rect', { x: ml + 190, y: 8, width: 10, height: 10, rx: 1.5, fill: COL.real }, svg);
      el('text', { x: ml + 204, y: 17, class: 'viz-tick' }, svg, '其他策略');
      el('rect', { x: ml + 272, y: 8, width: 10, height: 10, rx: 1.5, fill: COL.agent }, svg);
      el('text', { x: ml + 286, y: 17, class: 'viz-tick' }, svg, '在线 Agent');
      el('text', { x: W - mr + 8, y: 17, class: 'viz-tick' }, svg, rdMetric === 1 ? 'Score (SR%)' : 'SR% (Score)');

      rows.forEach(function (d, i) {
        var y = mt + i * rowH;
        var val = d[rdDim][rdMetric];
        var other = d[rdDim][1 - rdMetric];
        var col = d.type === 'a2' ? COL.a2 : (d.name.indexOf('VPP2') === 0 ? COL.vpp2 : (d.type === 'agent' ? COL.agent : (d.type === 'prev' ? COL.a2Light : COL.real)));
        var grp = el('g', { style: 'cursor:pointer' }, svg);
        el('text', {
          x: ml - 10, y: y + 19, 'text-anchor': 'end',
          class: d.type === 'a2' ? 'viz-lab' : 'viz-tick',
          style: d.type === 'a2' ? 'font-size:12px;fill:' + COL.a2 : 'font-size:11.5px;fill:var(--fg)'
        }, grp, d.name);
        el('rect', {
          x: ml, y: y + 5, width: Math.max(2, sx(val) - ml), height: 19, rx: 2,
          fill: col, opacity: d.type === 'a2' ? 0.96 : 0.8
        }, grp);
        el('text', {
          x: W - mr + 8, y: y + 19, class: 'viz-tick',
          style: 'fill:' + (d.type === 'a2' ? COL.a2 : 'var(--fg)') + ';font-weight:' + (d.type === 'a2' ? '700' : '500')
        }, grp, fmt(val, 2) + ' (' + fmt(other, 2) + ')');

        grp.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title"><i style="background:' + col + '"></i>' + d.name + '</div>' +
            '<div class="tip-val">' + RD_DIMS[rdDim] + '：SR <b>' + fmt(d[rdDim][0], 2) + '%</b> / Score <b>' + fmt(d[rdDim][1], 2) + '</b></div>' +
            '<div class="tip-sub">全五维 SR：Gen ' + fmt(d.gen[0], 1) + ' · Pre ' + fmt(d.pre[0], 1) + ' · LH ' + fmt(d.lh[0], 1) + ' · Mem ' + fmt(d.mem[0], 1) + ' · Open ' + fmt(d.open[0], 1) + '</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        grp.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      // External site reference lines when showing Mean (labels placed in lower open area, zero bar overlap)
      if (rdDim === 'mean' && showExtRef) {
        var refs = [
          { name: 'WALL-OSS-1.0-lite（站内，非表4）', v: rdMetric === 1 ? 42.59 : 34.97, col: COL.ref, yPos: H - mb - 44, anchor: 'start', dx: 6 },
          { name: 'BennuFork seed-2（非表4）',        v: rdMetric === 1 ? 86.4  : 81.0,  col: COL.umi, yPos: H - mb - 16, anchor: 'end',   dx: -6 }
        ];
        refs.forEach(function (rf) {
          var rx = sx(rf.v);
          el('line', {
            x1: rx, y1: mt - 2, x2: rx, y2: H - mb,
            stroke: rf.col, 'stroke-width': 1.6, 'stroke-dasharray': '4 3'
          }, svg);
          el('text', {
            x: rx + rf.dx, y: rf.yPos, 'text-anchor': rf.anchor, class: 'viz-tick',
            style: 'fill:' + rf.col + ';font-size:10.5px;font-weight:700'
          }, svg, rf.name + ' ' + fmt(rf.v, 1));
        });
      }

      if (out) {
        out.textContent = '表 4（RoboDojo 42 仿真任务）：SageVLA-A2 从前代 InternVLA-A1.5 的 7.14 / 11.15 跃升至 26.52 / 32.31，其中 Memory 维 58.67 / 58.99 居全部条目第 1（+3.11 pp 领先 14B VPP2）；但 Open 维仅 2.00 / 2.57（远低于 GPT-6 Astra 的 31.00 / 34.36）。另注：表 3 引用了 Wall-OSS-preview，而表 4 未收入同期站内记录的 WALL-OSS-1.0-lite（主榜 34.97 / 42.59）。';
      }
    } else if (bMode === 'x2real_wetop') {
      var W2 = 760, H2 = 326;
      svg.setAttribute('viewBox', '0 0 ' + W2 + ' ' + H2);
      // Left panel: X2Real Table 3 (SR & Score); Right panel: WET-OP Table 5 (SR & Score)
      var panels = [
        { title: 'X2Real ID 分割（表 3，SR %）', x0: 46, w: 344, items: [
          { lbl: '桌面推理',   vals: [{ k: 'SageVLA-A2', v: 68.82, sc: 77.66, c: COL.a2 }, { k: 'Wall-OSS-prev', v: 67.88, sc: 79.91, c: COL.ref }, { k: 'π0.5', v: 34.29, sc: 53.42, c: COL.pi05 }] },
          { lbl: '桌面操作',   vals: [{ k: 'SageVLA-A2', v: 52.33, sc: 59.16, c: COL.a2 }, { k: 'Wall-OSS-prev', v: 39.91, sc: 54.60, c: COL.ref }, { k: 'π0.5', v: 17.95, sc: 38.97, c: COL.pi05 }] },
          { lbl: '移动操作',   vals: [{ k: 'SageVLA-A2', v: 76.67, sc: 87.67, c: COL.a2 }, { k: 'Wall-OSS-prev', v: 58.33, sc: 77.50, c: COL.ref }, { k: 'π0.5', v: 29.17, sc: 52.83, c: COL.pi05 }] }
        ]},
        { title: 'WET-OP Bench（表 5，SR % / 进度分）', x0: 438, w: 304, items: [
          { lbl: '已示范(14)', vals: [{ k: 'SageVLA-A2', v: 36.6, sc: 66.6, c: COL.a2 }, { k: 'InternW0-Δ', v: 34.2, sc: 60.7, c: COL.real }, { k: 'π0.5', v: 25.2, sc: 51.1, c: COL.pi05 }, { k: 'OpenWAM', v: 23.4, sc: 55.9, c: COL.owam }] },
          { lbl: '零样本(6)',  vals: [{ k: 'SageVLA-A2', v: 2.5,  sc: 22.8, c: COL.a2 }, { k: 'InternW0-Δ', v: 0.8,  sc: 15.5, c: COL.real }, { k: 'π0.5', v: 0.0,  sc: 13.7, c: COL.pi05 }, { k: 'OpenWAM', v: 0.3,  sc: 12.7, c: COL.owam }] },
          { lbl: '全部(20)',   vals: [{ k: 'SageVLA-A2', v: 26.4, sc: 53.5, c: COL.a2 }, { k: 'InternW0-Δ', v: 24.2, sc: 47.1, c: COL.real }, { k: 'π0.5', v: 17.7, sc: 39.9, c: COL.pi05 }, { k: 'OpenWAM', v: 16.5, sc: 42.9, c: COL.owam }] }
        ]}
      ];
      var mt2 = 42, mb2 = 58, ph2 = H2 - mt2 - mb2;
      function sy2(v) { return mt2 + ph2 * (1 - v / 100); }

      panels.forEach(function (p) {
        el('text', { x: p.x0, y: 18, class: 'viz-lab', style: 'font-size:12.5px' }, svg, p.title);
        [0, 25, 50, 75, 100].forEach(function (g) {
          var y = sy2(g);
          el('line', { x1: p.x0, y1: y, x2: p.x0 + p.w, y2: y, class: 'viz-grid' }, svg);
          el('text', { x: p.x0 - 6, y: y + 4, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10px' }, svg, g);
        });
        var gw = p.w / p.items.length;
        p.items.forEach(function (it, ii) {
          var n = it.vals.length;
          var bw = n === 3 ? 22 : 16, gap2 = 4;
          var gx = p.x0 + ii * gw + (gw - (n * bw + (n - 1) * gap2)) / 2;
          it.vals.forEach(function (b, bi) {
            var bx = gx + bi * (bw + gap2);
            var by = sy2(b.v);
            var r = el('rect', {
              x: bx, y: by, width: bw, height: Math.max(2, mt2 + ph2 - by), rx: 1.5,
              fill: b.c, style: 'cursor:pointer'
            }, svg);
            // Hollow dot for Progress/DAG Score on same axis!
            var scY = sy2(b.sc);
            el('circle', {
              cx: bx + bw / 2, cy: scY, r: 3.3,
              fill: 'var(--surface)', stroke: b.c, 'stroke-width': 1.8, style: 'pointer-events:none'
            }, svg);
            if (bi === 0) {
              el('text', { x: bx + bw / 2, y: Math.min(by, scY) - 6, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px;fill:' + COL.a2 + ';font-weight:700' }, svg, fmt(b.v, 1));
            }
            r.addEventListener('mousemove', function (ev) {
              var rect = wrap.getBoundingClientRect();
              tip.innerHTML =
                '<div class="tip-title"><i style="background:' + b.c + '"></i>' + it.lbl + ' · ' + b.k + '</div>' +
                '<div class="tip-val">柱高 SR <b>' + fmt(b.v, 2) + '%</b> · 空心圆点进度/DAG 分 <b>' + fmt(b.sc, 2) + '</b></div>';
              placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
            });
            r.addEventListener('mouseleave', function () { tip.hidden = true; });
          });
          el('text', { x: p.x0 + (ii + 0.5) * gw, y: H2 - mb2 + 17, 'text-anchor': 'middle', class: 'viz-tick', style: 'fill:var(--fg);font-size:11px' }, svg, it.lbl);
        });
      });
      // Legend note at bottom (2 lines so zero overflow)
      el('text', { x: 46, y: H2 - 22, class: 'viz-tick', style: 'font-size:10.5px' }, svg, '实心柱 = 成功率 SR（%），同列空心圆点 = DAG / 阶段进度分（0–100）');
      el('text', { x: 46, y: H2 - 7, class: 'viz-tick', style: 'font-size:10.5px' }, svg, '颜色：绛红 SageVLA-A2 · 青绿 Wall-OSS-preview · 蓝 InternW0-Δ · 灰 π0.5 · 棕 OpenWAM');

      if (out) {
        out.textContent = 'X2Real 上 SageVLA-A2 三条赛道 SR 均居首（桌面操作 +12.42 pp、移动 +18.34 pp 领先 Wall-OSS-preview），但桌面推理 DAG 进度分略低于 Wall-OSS-preview（77.66 vs 79.91）。WET-OP Bench 上全部模型在 6 个零样本湿实验任务上的完整成功率极低（SageVLA-A2 仅 2.5%，但阶段进度 22.8 领先其余基线 7.3–10.1 分）。';
      }
    } else {
      // Ablation: Table 7 (RoboTwin 2B no expert) + Fig 12/13 Wilson CIs
      var W3 = 760, H3 = 304;
      svg.setAttribute('viewBox', '0 0 ' + W3 + ' ' + H3);

      // Left: Table 7 RoboTwin Clean & Random (Qwen3.5-2B discrete, no action expert)
      var t7 = [
        { name: 'Baseline (Direct)',     clean: 76.44, rand: 75.75 },
        { name: 'FDM only (Direct)',     clean: 80.32, rand: 79.79 },
        { name: 'IDM only (Img→Act)',    clean: 81.92, rand: 82.66 },
        { name: 'FDM+IDM (Direct)',      clean: 84.12, rand: 82.44, hi: true },
        { name: 'FDM+IDM (Img→Act)',     clean: 84.10, rand: 83.82, hi: true }
      ];
      el('text', { x: 14, y: 20, class: 'viz-lab', style: 'font-size:12px' }, svg, '表 7 · RoboTwin（Qwen3.5-2B 无动作专家）');
      var lx0 = 132, lw = 225, y0 = 42, rh = 44;
      function sxL(v) { return lx0 + ((v - 70) / 18) * lw; }
      [70, 75, 80, 85].forEach(function (g) {
        var x = sxL(g);
        el('line', { x1: x, y1: y0 - 6, x2: x, y2: y0 + t7.length * rh - 8, class: 'viz-grid' }, svg);
        el('text', { x: x, y: y0 + t7.length * rh + 8, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px' }, svg, g + '%');
      });
      t7.forEach(function (d, i) {
        var y = y0 + i * rh;
        el('text', { x: lx0 - 8, y: y + 18, 'text-anchor': 'end', class: d.hi ? 'viz-lab' : 'viz-tick', style: 'font-size:10.5px' }, svg, d.name);
        el('rect', { x: lx0, y: y + 3, width: sxL(d.clean) - lx0, height: 11, rx: 1.5, fill: COL.a2, opacity: d.hi ? 0.95 : 0.7 }, svg);
        el('rect', { x: lx0, y: y + 16, width: sxL(d.rand) - lx0, height: 11, rx: 1.5, fill: COL.real, opacity: d.hi ? 0.95 : 0.7 }, svg);
        el('text', { x: sxL(d.clean) + 4, y: y + 12, class: 'viz-tick', style: 'font-size:9.5px;fill:' + COL.a2 }, svg, fmt(d.clean, 2));
        el('text', { x: sxL(d.rand) + 4, y: y + 25, class: 'viz-tick', style: 'font-size:9.5px;fill:' + COL.real }, svg, fmt(d.rand, 2));
      });
      el('text', { x: lx0, y: H3 - 10, class: 'viz-tick', style: 'font-size:10px' }, svg, '上条(绛红)=Clean · 下条(蓝)=Random');

      // Right: Fig 12 (n=15) & Fig 13 (n=50) Wilson 95% CI
      var rx0 = 516, rw = 216;
      el('text', { x: 422, y: 20, class: 'viz-lab', style: 'font-size:12px' }, svg, '图 12 / 图 13 · Wilson 95% 置信区间');
      function sxR(v) { return rx0 + (v / 100) * rw; }
      [0, 25, 50, 75, 100].forEach(function (g) {
        var x = sxR(g);
        el('line', { x1: x, y1: y0 - 6, x2: x, y2: y0 + 216, class: 'viz-grid' }, svg);
        el('text', { x: x, y: y0 + 230, 'text-anchor': 'middle', class: 'viz-tick', style: 'font-size:10px' }, svg, g + '%');
      });
      var cis = [
        { name: '图12 钉子·A2 (14/15)',      k: 14, n: 15, col: COL.a2,      note: '对无历史 p=0.0052' },
        { name: '图12 无历史 (6/15)',        k: 6,  n: 15, col: COL.pi05,    note: '二试累计 40.0%' },
        { name: '图12 无预训练 (5/15)',      k: 5,  n: 15, col: COL.owam,    note: '对 A2 p=0.0017' },
        { name: '图13 分类·A2 4B (4/50)',    k: 4,  n: 50, col: COL.a2Light, note: '基线 8.0%' },
        { name: '图13 +Qwen3.8-27B (8/50)',  k: 8,  n: 50, col: COL.real,    note: '对 4B p=0.357' },
        { name: '图13 +Flash 125B (12/50)',  k: 12, n: 50, col: COL.vpp2,    note: '对 4B p=0.0538' }
      ];
      cis.forEach(function (c, i) {
        var y = y0 + 10 + i * 35;
        var pct = c.k / c.n * 100;
        var ci = wilson(c.k, c.n);
        var g = el('g', { style: 'cursor:pointer' }, svg);
        el('text', { x: rx0 - 8, y: y + 4, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:10.5px;fill:var(--fg)' }, g, c.name);
        el('line', { x1: sxR(ci[0]), y1: y, x2: sxR(ci[1]), y2: y, stroke: c.col, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
        el('circle', { cx: sxR(pct), cy: y, r: 4.2, fill: c.col }, g);
        el('text', { x: rx0 - 8, y: y + 16, 'text-anchor': 'end', class: 'viz-tick', style: 'font-size:9.5px' }, g, c.note);
        g.addEventListener('mousemove', function (ev) {
          var rect = wrap.getBoundingClientRect();
          tip.innerHTML =
            '<div class="tip-title"><i style="background:' + c.col + '"></i>' + c.name + '</div>' +
            '<div class="tip-val">点估计 <b>' + fmt(pct, 1) + '%</b> · Wilson 95% CI <b>[' + fmt(ci[0], 1) + '%, ' + fmt(ci[1], 1) + '%]</b></div>' +
            '<div class="tip-sub">' + c.note + '（双侧 Fisher 精确检验）</div>';
          placeTip(tip, wrap, ev.clientX - rect.left, ev.clientY - rect.top);
        });
        g.addEventListener('mouseleave', function () { tip.hidden = true; });
      });

      if (out) {
        out.textContent = '表 7 证实即使不挂动作专家，纯离散 Qwen3.5-2B 经 FDM+IDM 联合训练后直接动作解码仍较基线提升 +7.68 / +6.69 pp；但需注意该消融未在 4B+流匹配主架构上复现。右图统计检验表明：图 12 钉子抓取恢复（n=15）显著成立（p≤0.0052），而图 13 外接 27B/125B VLM 的提升在 n=50 下仅达边际显著（p=0.357 / p=0.0538）。';
      }
    }
  }

  // Bind controls
  segInit('data-mode', function (v) { dMode = v; drawData(); });
  segInit('data-sort', function (v) { dSort = v; drawData(); });
  segInit('zs-mode', function (v) { zsMode = v; drawZs(); });
  segInit('bench-mode', function (v) { bMode = v; drawBench(); });
  segInit('bench-dim', function (v) { rdDim = v; drawBench(); });
  segInit('bench-metric', function (v) { rdMetric = v === 'score' ? 1 : 0; drawBench(); });

  var refChk = document.getElementById('bench-ext-ref');
  if (refChk) {
    refChk.addEventListener('change', function () {
      showExtRef = !!refChk.checked;
      drawBench();
    });
  }
  var sl = document.getElementById('zs-exec');
  var slV = document.getElementById('zs-exec-v');
  if (sl) {
    sl.addEventListener('input', function () {
      execSteps = parseInt(sl.value, 10) || 35;
      if (slV) slV.textContent = execSteps + ' 步';
      drawZs();
    });
  }

  drawData();
  drawZs();
  drawBench();
})();
