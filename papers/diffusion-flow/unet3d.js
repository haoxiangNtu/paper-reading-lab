var UNET_DATA = {"ddpm": {"nodes": [{"kind": "temb", "name": "噪声级编码", "res": 0, "ch": 512, "lv": -1, "p": 328704, "desc": "t → 正弦编码 128 维 → 全连接 512 → swish → 全连接 512。送进每个残差块。"}, {"kind": "io", "name": "输入 xₜ", "res": 32, "ch": 3, "lv": 0, "p": 0, "desc": "带噪图像，32×32×3。"}, {"kind": "conv", "name": "conv_in", "res": 32, "ch": 128, "lv": 0, "p": 3584, "desc": "3×3 卷积，3 → 128 通道。"}, {"kind": "res", "name": "down_0.block_0", "res": 32, "ch": 128, "lv": 0, "p": 361344, "cin": 128, "desc": "残差块，128 → 128 通道。"}, {"kind": "res", "name": "down_0.block_1", "res": 32, "ch": 128, "lv": 0, "p": 361344, "cin": 128, "desc": "残差块，128 → 128 通道。"}, {"kind": "down", "name": "down_0.downsample", "res": 16, "ch": 128, "lv": 1, "p": 147584, "desc": "下采样：3×3 卷积，步长 2，32×32 → 16×16。"}, {"kind": "res", "name": "down_1.block_0", "res": 16, "ch": 256, "lv": 1, "p": 1050368, "cin": 128, "desc": "残差块，128 → 256 通道（通道变了，捷径用 1×1 变换）。"}, {"kind": "attn", "name": "down_1.attn_0", "res": 16, "ch": 256, "lv": 1, "p": 263680, "desc": "自注意力：256 个位置两两算权重，q/k/v 和输出投影都是 1×1，256 通道。"}, {"kind": "res", "name": "down_1.block_1", "res": 16, "ch": 256, "lv": 1, "p": 1312512, "cin": 256, "desc": "残差块，256 → 256 通道。"}, {"kind": "attn", "name": "down_1.attn_1", "res": 16, "ch": 256, "lv": 1, "p": 263680, "desc": "自注意力：256 个位置两两算权重，q/k/v 和输出投影都是 1×1，256 通道。"}, {"kind": "down", "name": "down_1.downsample", "res": 8, "ch": 256, "lv": 2, "p": 590080, "desc": "下采样：3×3 卷积，步长 2，16×16 → 8×8。"}, {"kind": "res", "name": "down_2.block_0", "res": 8, "ch": 256, "lv": 2, "p": 1312512, "cin": 256, "desc": "残差块，256 → 256 通道。"}, {"kind": "res", "name": "down_2.block_1", "res": 8, "ch": 256, "lv": 2, "p": 1312512, "cin": 256, "desc": "残差块，256 → 256 通道。"}, {"kind": "down", "name": "down_2.downsample", "res": 4, "ch": 256, "lv": 3, "p": 590080, "desc": "下采样：3×3 卷积，步长 2，8×8 → 4×4。"}, {"kind": "res", "name": "down_3.block_0", "res": 4, "ch": 256, "lv": 3, "p": 1312512, "cin": 256, "desc": "残差块，256 → 256 通道。"}, {"kind": "res", "name": "down_3.block_1", "res": 4, "ch": 256, "lv": 3, "p": 1312512, "cin": 256, "desc": "残差块，256 → 256 通道。"}, {"kind": "res", "name": "mid.block_1", "res": 4, "ch": 256, "lv": 4, "p": 1312512, "cin": 256, "desc": "中间残差块。"}, {"kind": "attn", "name": "mid.attn_1", "res": 4, "ch": 256, "lv": 4, "p": 263680, "desc": "中间自注意力（论文正文没写，代码里有）：16 个位置。"}, {"kind": "res", "name": "mid.block_2", "res": 4, "ch": 256, "lv": 4, "p": 1312512, "cin": 256, "desc": "中间残差块。"}, {"kind": "res", "name": "up_3.block_0", "res": 4, "ch": 256, "lv": 3, "p": 2034176, "cin": 512, "skip": 15, "desc": "先拼接跳连：256 + 256 = 512 通道（来自 down_3.block_1），再过残差块 → 256 通道。"}, {"kind": "res", "name": "up_3.block_1", "res": 4, "ch": 256, "lv": 3, "p": 2034176, "cin": 512, "skip": 14, "desc": "先拼接跳连：256 + 256 = 512 通道（来自 down_3.block_0），再过残差块 → 256 通道。"}, {"kind": "res", "name": "up_3.block_2", "res": 4, "ch": 256, "lv": 3, "p": 2034176, "cin": 512, "skip": 13, "desc": "先拼接跳连：256 + 256 = 512 通道（来自 down_2.downsample），再过残差块 → 256 通道。"}, {"kind": "up", "name": "up_3.upsample", "res": 8, "ch": 256, "lv": 2, "p": 590080, "desc": "上采样：最近邻放大 4×4 → 8×8，再 3×3 卷积。"}, {"kind": "res", "name": "up_2.block_0", "res": 8, "ch": 256, "lv": 2, "p": 2034176, "cin": 512, "skip": 12, "desc": "先拼接跳连：256 + 256 = 512 通道（来自 down_2.block_1），再过残差块 → 256 通道。"}, {"kind": "res", "name": "up_2.block_1", "res": 8, "ch": 256, "lv": 2, "p": 2034176, "cin": 512, "skip": 11, "desc": "先拼接跳连：256 + 256 = 512 通道（来自 down_2.block_0），再过残差块 → 256 通道。"}, {"kind": "res", "name": "up_2.block_2", "res": 8, "ch": 256, "lv": 2, "p": 2034176, "cin": 512, "skip": 10, "desc": "先拼接跳连：256 + 256 = 512 通道（来自 down_1.downsample），再过残差块 → 256 通道。"}, {"kind": "up", "name": "up_2.upsample", "res": 16, "ch": 256, "lv": 1, "p": 590080, "desc": "上采样：最近邻放大 8×8 → 16×16，再 3×3 卷积。"}, {"kind": "res", "name": "up_1.block_0", "res": 16, "ch": 256, "lv": 1, "p": 2034176, "cin": 512, "skip": 9, "desc": "先拼接跳连：256 + 256 = 512 通道（来自 down_1.attn_1），再过残差块 → 256 通道。"}, {"kind": "attn", "name": "up_1.attn_0", "res": 16, "ch": 256, "lv": 1, "p": 263680, "desc": "自注意力，256 个位置。"}, {"kind": "res", "name": "up_1.block_1", "res": 16, "ch": 256, "lv": 1, "p": 2034176, "cin": 512, "skip": 7, "desc": "先拼接跳连：256 + 256 = 512 通道（来自 down_1.attn_0），再过残差块 → 256 通道。"}, {"kind": "attn", "name": "up_1.attn_1", "res": 16, "ch": 256, "lv": 1, "p": 263680, "desc": "自注意力，256 个位置。"}, {"kind": "res", "name": "up_1.block_2", "res": 16, "ch": 256, "lv": 1, "p": 1706240, "cin": 384, "skip": 5, "desc": "先拼接跳连：256 + 128 = 384 通道（来自 down_0.downsample），再过残差块 → 256 通道。"}, {"kind": "attn", "name": "up_1.attn_2", "res": 16, "ch": 256, "lv": 1, "p": 263680, "desc": "自注意力，256 个位置。"}, {"kind": "up", "name": "up_1.upsample", "res": 32, "ch": 256, "lv": 0, "p": 590080, "desc": "上采样：最近邻放大 16×16 → 32×32，再 3×3 卷积。"}, {"kind": "res", "name": "up_0.block_0", "res": 32, "ch": 128, "lv": 0, "p": 706048, "cin": 384, "skip": 4, "desc": "先拼接跳连：256 + 128 = 384 通道（来自 down_0.block_1），再过残差块 → 128 通道。"}, {"kind": "res", "name": "up_0.block_1", "res": 32, "ch": 128, "lv": 0, "p": 541952, "cin": 256, "skip": 3, "desc": "先拼接跳连：128 + 128 = 256 通道（来自 down_0.block_0），再过残差块 → 128 通道。"}, {"kind": "res", "name": "up_0.block_2", "res": 32, "ch": 128, "lv": 0, "p": 541952, "cin": 256, "skip": 2, "desc": "先拼接跳连：128 + 128 = 256 通道（来自 conv_in），再过残差块 → 128 通道。"}, {"kind": "conv", "name": "norm_out + conv_out", "res": 32, "ch": 3, "lv": 0, "p": 3715, "desc": "group norm → swish → 3×3 卷积，128 → 3 通道（初始化为 0）。"}, {"kind": "io", "name": "输出 ε̂", "res": 32, "ch": 3, "lv": 0, "p": 0, "desc": "预测的噪声，和输入同形状。"}], "edges": [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23], [23, 24], [24, 25], [25, 26], [26, 27], [27, 28], [28, 29], [29, 30], [30, 31], [31, 32], [32, 33], [33, 34], [34, 35], [35, 36], [36, 37], [37, 38]], "skips": [[15, 19], [14, 20], [13, 21], [12, 23], [11, 24], [10, 25], [9, 27], [7, 29], [5, 31], [4, 34], [3, 35], [2, 36]], "total": 35746307}, "dp": {"nodes": [{"kind": "temb", "name": "去噪步编码 + 观测", "res": 0, "ch": 388, "lv": -1, "p": 131712, "desc": "k → 正弦 128 维 → 全连接 512 → Mish → 全连接 128；再拼上观测特征 260 维，共 388 维。每个残差块用它算 FiLM 的缩放和偏移。"}, {"kind": "io", "name": "输入：带噪动作块", "res": 16, "ch": 2, "lv": 0, "p": 0, "desc": "16 步 × 2 维动作（Push-T 的末端 xy）。1D 卷积沿时间轴做，动作维当通道。"}, {"kind": "res", "name": "down[0].res1", "res": 16, "ch": 256, "lv": 0, "p": 531712, "cin": 2, "desc": "条件残差块：Conv1d(k=5)→GN→Mish，FiLM（按通道乘缩放、加偏移），再 Conv1d→GN→Mish，2 → 256 通道。"}, {"kind": "res", "name": "down[0].res2", "res": 16, "ch": 256, "lv": 0, "p": 856064, "cin": 256, "desc": "条件残差块：Conv1d(k=5)→GN→Mish，FiLM（按通道乘缩放、加偏移），再 Conv1d→GN→Mish，256 → 256 通道。"}, {"kind": "down", "name": "down[0].downsample", "res": 8, "ch": 256, "lv": 1, "p": 196864, "desc": "Conv1d 步长 2，时间长度 16 → 8。"}, {"kind": "res", "name": "down[1].res1", "res": 8, "ch": 512, "lv": 1, "p": 2499072, "cin": 256, "desc": "条件残差块：Conv1d(k=5)→GN→Mish，FiLM（按通道乘缩放、加偏移），再 Conv1d→GN→Mish，256 → 512 通道。"}, {"kind": "res", "name": "down[1].res2", "res": 8, "ch": 512, "lv": 1, "p": 3022848, "cin": 512, "desc": "条件残差块：Conv1d(k=5)→GN→Mish，FiLM（按通道乘缩放、加偏移），再 Conv1d→GN→Mish，512 → 512 通道。"}, {"kind": "down", "name": "down[1].downsample", "res": 4, "ch": 512, "lv": 2, "p": 786944, "desc": "Conv1d 步长 2，时间长度 8 → 4。"}, {"kind": "res", "name": "down[2].res1", "res": 4, "ch": 1024, "lv": 2, "p": 9192448, "cin": 512, "desc": "条件残差块：Conv1d(k=5)→GN→Mish，FiLM（按通道乘缩放、加偏移），再 Conv1d→GN→Mish，512 → 1024 通道。"}, {"kind": "res", "name": "down[2].res2", "res": 4, "ch": 1024, "lv": 2, "p": 11288576, "cin": 1024, "desc": "条件残差块：Conv1d(k=5)→GN→Mish，FiLM（按通道乘缩放、加偏移），再 Conv1d→GN→Mish，1024 → 1024 通道。"}, {"kind": "res", "name": "mid.res1", "res": 4, "ch": 1024, "lv": 3, "p": 11288576, "cin": 1024, "desc": "中间条件残差块，没有注意力。"}, {"kind": "res", "name": "mid.res2", "res": 4, "ch": 1024, "lv": 3, "p": 11288576, "cin": 1024, "desc": "中间条件残差块，没有注意力。"}, {"kind": "res", "name": "up[0].res1", "res": 4, "ch": 512, "lv": 1, "p": 8004096, "cin": 2048, "skip": 9, "desc": "拼接跳连 1024 + 1024 = 2048 通道（来自 down[2].res2），再过条件残差块 → 512 通道。"}, {"kind": "res", "name": "up[0].res2", "res": 4, "ch": 512, "lv": 1, "p": 3022848, "cin": 512, "desc": "条件残差块。"}, {"kind": "up", "name": "up[0].upsample", "res": 8, "ch": 512, "lv": 1, "p": 1049088, "desc": "转置卷积，时间长度 4 → 8。"}, {"kind": "res", "name": "up[1].res1", "res": 8, "ch": 256, "lv": 0, "p": 2101504, "cin": 1024, "skip": 6, "desc": "拼接跳连 512 + 512 = 1024 通道（来自 down[1].res2），再过条件残差块 → 256 通道。"}, {"kind": "res", "name": "up[1].res2", "res": 8, "ch": 256, "lv": 0, "p": 856064, "cin": 256, "desc": "条件残差块。"}, {"kind": "up", "name": "up[1].upsample", "res": 16, "ch": 256, "lv": 0, "p": 262400, "desc": "转置卷积，时间长度 8 → 16。"}, {"kind": "conv", "name": "final_conv", "res": 16, "ch": 2, "lv": 0, "p": 328962, "desc": "Conv1d(k=5)→GN→Mish，再 1×1 卷积 256 → 2。"}, {"kind": "io", "name": "输出 ε̂", "res": 16, "ch": 2, "lv": 0, "p": 0, "desc": "预测的噪声，16×2，和输入同形状。"}], "edges": [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [17, 18], [18, 19]], "skips": [[9, 12], [6, 15]], "unused": [3], "total": 66708354, "cond": 388}};
// 3D 可交互 U-Net：DDPM 原文 CIFAR10 网络（按官方代码 hojonathanho/diffusion@1e0dceb）
// 和 Diffusion Policy 的 ConditionalUnet1D（real-stanford/diffusion_policy@5ba07ac，真机 Push-T 配置）。
// 每层的形状和参数量由脚本按代码结构生成；DDPM 合计 35,746,307，与论文附录 B 一致。
(function () {
  'use strict';
  var root = document.getElementById('w-unet');
  if (!root) return;
  var wrap = document.getElementById('u3-wrap'), cv = document.getElementById('u3-cv');
  var out = document.getElementById('u3-out'), tip = document.getElementById('u3-tip');
  var lab = document.getElementById('u3-lab'), tbl = document.getElementById('u3-tbl');
  var sum = document.getElementById('u3-sum');
  function hasGL() { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } }
  if (!window.THREE || !hasGL()) {
    wrap.style.display = 'none';
    var fb = document.getElementById('u3-nogl'); if (fb) fb.hidden = false;
    var d2 = document.getElementById('u3-2d'); if (d2) d2.open = true;
    return;
  }
  var T = window.THREE;
  var DATA = window.UNET_DATA;
  var state = { m: 'ddpm', skip: true, temb: true, sel: -1, hov: -1, play: -1, playT: 0 };
  var ren = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  var scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1.6, 0.1, 500);
  var orbit = { th: -0.55, ph: 0.38, r: 1, tx: 0, ty: 0, tz: 0, r0: 1, R: 30, c: null };
  var group = null, meshes = [], skipLines = [], tembLines = [], seqLine = null, labels = [];
  var C = {};
  function css(n) { return getComputedStyle(root).getPropertyValue(n).trim() || '#888'; }
  function readColors() {
    ['--p1', '--p2', '--p3', '--p4', '--p5', '--bad', '--fg', '--muted', '--accent', '--line'].forEach(function (k) { C[k] = new T.Color(css(k)); });
  }
  function kindColor(k) {
    return { res: C['--p1'], attn: C['--p2'], down: C['--muted'], up: C['--muted'], conv: C['--p5'], io: C['--p4'], temb: C['--p3'] }[k] || C['--muted'];
  }
  function fmtN(n) { return n.toLocaleString('en-US'); }
  function shapeStr(m, n) {
    if (n.kind === 'temb') return m === 'ddpm' ? '512 维向量' : n.ch + ' 维向量';
    return m === 'ddpm' ? n.res + '×' + n.res + '×' + n.ch : n.res + ' 步 × ' + n.ch + ' 通道';
  }
  function dims(m, n) {
    if (m === 'ddpm') {
      var f = 0.6 + 0.9 * Math.log2(n.res);
      return [0.16 + n.ch / 128 * 0.3, f, f];
    }
    return [0.16 + n.ch / 256 * 0.26, 0.55, n.res * 0.34];
  }
  function build() {
    if (group) { scene.remove(group); group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    readColors();
    group = new T.Group(); scene.add(group);
    meshes = []; skipLines = []; tembLines = []; labels = []; lab.innerHTML = '';
    var M = DATA[state.m], N = M.nodes, gapY = state.m === 'ddpm' ? 5.2 : 3.2;
    var pos = [], x = 0, prev = null, tembIdx = -1;
    N.forEach(function (n, i) {
      if (n.kind === 'temb') { tembIdx = i; pos.push(null); return; }
      var d = dims(state.m, n);
      if (prev) x += prev[0] / 2 + (n.kind === 'attn' ? 0.35 : 0.75) + d[0] / 2;
      pos.push(new T.Vector3(x, -n.lv * gapY, 0)); prev = d;
    });
    var xs = pos.filter(Boolean).map(function (p) { return p.x; });
    var cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    var ys = pos.filter(Boolean).map(function (p) { return p.y; });
    var cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    pos.forEach(function (p) { if (p) { p.x -= cx; p.y -= cy; } });
    var width = Math.max.apply(null, xs) - Math.min.apply(null, xs);
    var topY = Math.max.apply(null, ys) - cy;
    if (tembIdx >= 0) pos[tembIdx] = new T.Vector3(0, topY + gapY * 0.95, 0);
    var unused = M.unused || [];
    N.forEach(function (n, i) {
      var d = n.kind === 'temb' ? [width * 0.42, 0.35, 0.35] : dims(state.m, n);
      var g = new T.BoxGeometry(d[0], d[1], d[2]);
      var col = kindColor(n.kind);
      var mat = new T.MeshLambertMaterial({ color: col, transparent: true, opacity: n.kind === 'down' || n.kind === 'up' ? 0.55 : 0.82, emissive: new T.Color(0, 0, 0) });
      var mesh = new T.Mesh(g, mat); mesh.position.copy(pos[i]); mesh.userData.i = i; group.add(mesh);
      var eg = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: col, transparent: true, opacity: 0.95 }));
      eg.position.copy(pos[i]); group.add(eg);
      if (unused.indexOf(i) >= 0) {
        var ug = new T.BoxGeometry(d[0] + 0.5, d[1] + 0.5, d[2] + 0.5);
        var ul = new T.LineSegments(new T.EdgesGeometry(ug), new T.LineDashedMaterial({ color: C['--bad'], dashSize: 0.3, gapSize: 0.2 }));
        ul.computeLineDistances(); ul.position.copy(pos[i]); group.add(ul);
      }
      meshes.push(mesh);
    });
    // 主干顺序连线
    var pts = [];
    M.edges.forEach(function (e) { if (pos[e[0]] && pos[e[1]]) pts.push(pos[e[0]], pos[e[1]]); });
    seqLine = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: C['--fg'], transparent: true, opacity: 0.45 }));
    group.add(seqLine);
    // 跳连：往后（−z）拱起的曲线
    M.skips.forEach(function (s) {
      var a = pos[s[0]].clone(), b = pos[s[1]].clone(), span = b.x - a.x;
      a.z -= dims(state.m, N[s[0]])[2] / 2; b.z -= dims(state.m, N[s[1]])[2] / 2;
      var mid = new T.Vector3((a.x + b.x) / 2, a.y + 0.6, -Math.min(4 + span * 0.32, 16));
      var cur = new T.QuadraticBezierCurve3(a, mid, b);
      var ln = new T.Line(new T.BufferGeometry().setFromPoints(cur.getPoints(48)), new T.LineDashedMaterial({ color: C['--accent'], dashSize: 0.45, gapSize: 0.3, transparent: true, opacity: 0.85 }));
      ln.computeLineDistances(); ln.userData = { s: s[0], t: s[1] }; group.add(ln); skipLines.push(ln);
    });
    // 噪声级（DP 里还拼了观测）注入每个残差块
    if (tembIdx >= 0) N.forEach(function (n, i) {
      if (n.kind !== 'res') return;
      var a = pos[tembIdx].clone(); a.x = Math.max(Math.min(pos[i].x, width * 0.21), -width * 0.21); a.y -= 0.18;
      var b = pos[i].clone(); b.y += dims(state.m, n)[1] / 2;
      var ln = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), new T.LineBasicMaterial({ color: C['--p3'], transparent: true, opacity: 0.28 }));
      ln.userData = { t: i }; group.add(ln); tembLines.push(ln);
    });
    // 文字标签
    var levels = {};
    N.forEach(function (n, i) { if (n.kind === 'res' && !(n.lv in levels) && n.lv >= 0) levels[n.lv] = i; });
    function addLab(p, text, cls) { var el = document.createElement('span'); el.className = 'u3-l ' + (cls || ''); el.textContent = text; lab.appendChild(el); labels.push({ p: p, el: el }); }
    Object.keys(levels).forEach(function (lv) {
      var i = levels[lv], n = N[i], p = pos[i].clone();
      var minx = Math.min.apply(null, N.map(function (m, j) { return m.lv == lv && pos[j] ? pos[j].x : 1e9; }));
      p.x = minx - 2.2;
      var t = state.m === 'ddpm' ? (+lv === 4 ? '中间 4×4' : n.res + '×' + n.res) : (+lv === 3 ? '中间 4 步' : n.res + ' 步');
      addLab(p, t, 'lv');
    });
    var io = N.map(function (n, i) { return n.kind === 'io' ? i : -1; }).filter(function (i) { return i >= 0; });
    addLab(pos[io[0]].clone().add(new T.Vector3(0, dims(state.m, N[io[0]])[1] / 2 + 1.0, 0)), N[io[0]].name, 'io');
    addLab(pos[io[1]].clone().add(new T.Vector3(0, dims(state.m, N[io[1]])[1] / 2 + 1.0, 0)), N[io[1]].name, 'io');
    if (tembIdx >= 0) addLab(pos[tembIdx].clone().add(new T.Vector3(0, 0.9, 0)), N[tembIdx].name, 'tb');
    var bb = new T.Box3().setFromObject(group), sph = new T.Sphere(); bb.getBoundingSphere(sph);
    orbit.R = sph.radius; orbit.c = sph.center.clone();
    orbit.r0 = 1; orbit.r = 1; orbit.tx = sph.center.x; orbit.ty = sph.center.y; orbit.tz = sph.center.z;
    state.sel = -1; state.hov = -1; stopPlay();
    applyVis(); fillTable(); showInfo(-1); render();
  }
  function applyVis() {
    var hi = state.play >= 0 ? state.play : (state.hov >= 0 ? state.hov : state.sel);
    meshes.forEach(function (m, i) {
      var on = i === hi || i === state.sel;
      m.material.emissive.copy(on ? C['--fg'] : new T.Color(0, 0, 0)).multiplyScalar(on ? 0.35 : 0);
      m.scale.setScalar(i === hi ? 1.08 : 1);
    });
    skipLines.forEach(function (l) {
      var on = hi >= 0 && (l.userData.s === hi || l.userData.t === hi);
      l.visible = state.skip || on;
      l.material.opacity = hi >= 0 ? (on ? 1 : 0.18) : 0.8;
      l.material.color.copy(on ? C['--p4'] : C['--accent']);
    });
    tembLines.forEach(function (l) {
      var on = l.userData.t === hi;
      l.visible = state.temb || on;
      l.material.opacity = on ? 0.95 : (hi >= 0 ? 0.1 : 0.28);
    });
  }
  function render() {
    var w = wrap.clientWidth, h = Math.max(320, Math.min(480, Math.round(w * 0.66)));
    if (cv.width !== Math.round(w * ren.getPixelRatio()) || wrap.style.height !== h + 'px') { wrap.style.height = h + 'px'; ren.setSize(w, h, true); }
    cam.aspect = w / h; cam.updateProjectionMatrix();
    var vf = cam.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * cam.aspect);
    var r = orbit.r * orbit.R / Math.sin(Math.min(vf, hf)) * 0.74;
    cam.position.set(orbit.tx + r * Math.cos(orbit.ph) * Math.sin(orbit.th), orbit.ty + r * Math.sin(orbit.ph), orbit.tz + r * Math.cos(orbit.ph) * Math.cos(orbit.th));
    cam.lookAt(orbit.tx, orbit.ty, orbit.tz);
    ren.render(scene, cam);
    labels.forEach(function (L) {
      var v = L.p.clone().project(cam);
      if (v.z > 1) { L.el.style.display = 'none'; return; }
      L.el.style.display = ''; L.el.style.left = ((v.x + 1) / 2 * w) + 'px'; L.el.style.top = ((1 - v.y) / 2 * h) + 'px';
    });
  }
  scene.add(new T.AmbientLight(0xffffff, 0.72));
  var dl = new T.DirectionalLight(0xffffff, 0.55); dl.position.set(0.5, 1, 0.8); scene.add(dl);

  function info(i) {
    var M = DATA[state.m], n = M.nodes[i];
    var s = n.name + ' · ' + shapeStr(state.m, n) + (n.p ? ' · 参数 ' + fmtN(n.p) : '');
    return s;
  }
  function showInfo(i) {
    var M = DATA[state.m];
    if (i < 0) {
      out.textContent = state.m === 'ddpm'
        ? '共 ' + M.nodes.length + ' 个单元，22 个残差块，参数合计 ' + fmtN(M.total) + '。悬停或点方块看这一层；点“前向一遍”看数据怎么流。'
        : '共 ' + M.nodes.length + ' 个单元，12 个条件残差块，U-Net 参数约 ' + fmtN(M.total) + '（不含 ResNet-18 图像编码器）。红色虚线框是一份存了但没被用到的跳连。';
      return;
    }
    var n = M.nodes[i], acc = 0;
    for (var j = 0; j <= i; j++) acc += M.nodes[j].p;
    out.textContent = info(i) + '。' + n.desc + (M.unused && M.unused.indexOf(i) >= 0 ? ' 这一层的输出被存进跳连列表，但上行只有 2 层，只取走了后 2 份，这一份没人用（代码如此）。' : '') + '（到这一层累计参数 ' + fmtN(acc) + '）';
  }
  function fillTable() {
    var M = DATA[state.m];
    var h = '<thead><tr><th>#</th><th>层（代码里的名字）</th><th>输出形状</th><th>参数</th><th>说明</th></tr></thead><tbody>';
    M.nodes.forEach(function (n, i) {
      h += '<tr data-i="' + i + '"><td>' + i + '</td><td><code>' + n.name + '</code></td><td>' + shapeStr(state.m, n) + '</td><td style="text-align:right">' + (n.p ? fmtN(n.p) : '—') + '</td><td>' + n.desc + '</td></tr>';
    });
    h += '<tr><td></td><td><b>合计</b></td><td></td><td style="text-align:right"><b>' + fmtN(M.total) + '</b></td><td></td></tr></tbody>';
    tbl.innerHTML = h;
    sum.textContent = (state.m === 'ddpm' ? 'DDPM CIFAR10 U-Net' : 'Diffusion Policy ConditionalUnet1D') + ' 逐层清单（' + M.nodes.length + ' 行，点一行在上图里高亮）';
  }
  tbl.addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-i]'); if (!tr) return;
    stopPlay(); state.sel = +tr.getAttribute('data-i'); applyVis(); showInfo(state.sel); render();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ---- 交互：拖动旋转，Shift/右键拖动平移，Ctrl+滚轮或按钮缩放 ----
  var ray = new T.Raycaster(), mv = new T.Vector2(), drag = null;
  function pick(ev) {
    var r = cv.getBoundingClientRect();
    mv.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mv, cam);
    var hit = ray.intersectObjects(meshes, false);
    return hit.length ? hit[0].object.userData.i : -1;
  }
  cv.addEventListener('pointerdown', function (ev) {
    drag = { x: ev.clientX, y: ev.clientY, th: orbit.th, ph: orbit.ph, tx: orbit.tx, ty: orbit.ty, pan: ev.shiftKey || ev.button === 2, moved: false };
    cv.setPointerCapture(ev.pointerId);
  });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  cv.addEventListener('pointermove', function (ev) {
    if (drag) {
      var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (drag.pan) {
        var k = orbit.r * orbit.R * 2.2 / wrap.clientWidth;
        orbit.tx = drag.tx - dx * k * Math.cos(orbit.th); orbit.ty = drag.ty + dy * k;
      } else {
        orbit.th = drag.th - dx * 0.008; orbit.ph = Math.max(-1.3, Math.min(1.3, drag.ph + dy * 0.008));
      }
      tip.hidden = true; render(); return;
    }
    var i = pick(ev);
    if (i !== state.hov) { state.hov = i; applyVis(); render(); }
    if (i >= 0) {
      var r = wrap.getBoundingClientRect();
      tip.hidden = false; tip.textContent = info(i);
      tip.style.left = Math.min(ev.clientX - r.left + 12, r.width - tip.offsetWidth - 4) + 'px'; tip.style.top = (ev.clientY - r.top + 14) + 'px';
      cv.style.cursor = 'pointer';
    } else { tip.hidden = true; cv.style.cursor = 'grab'; }
  });
  cv.addEventListener('pointerup', function (ev) {
    if (drag && !drag.moved) { stopPlay(); state.sel = pick(ev); applyVis(); showInfo(state.sel); render(); }
    drag = null;
  });
  cv.addEventListener('pointerleave', function () { tip.hidden = true; if (state.hov >= 0) { state.hov = -1; applyVis(); render(); } });
  cv.addEventListener('wheel', function (ev) {
    if (!ev.ctrlKey && !ev.metaKey) return;
    ev.preventDefault(); zoom(ev.deltaY > 0 ? 1.12 : 1 / 1.12);
  }, { passive: false });
  function zoom(f) { orbit.r = Math.max(orbit.r0 * 0.2, Math.min(orbit.r0 * 2.5, orbit.r * f)); render(); }
  document.getElementById('u3-zi').addEventListener('click', function () { zoom(1 / 1.2); });
  document.getElementById('u3-zo').addEventListener('click', function () { zoom(1.2); });
  document.getElementById('u3-rs').addEventListener('click', function () { orbit.th = -0.55; orbit.ph = 0.38; orbit.r = 1; orbit.tx = orbit.c.x; orbit.ty = orbit.c.y; orbit.tz = orbit.c.z; render(); });
  document.getElementById('u3-front').addEventListener('click', function () { orbit.th = 0; orbit.ph = 0; render(); });
  document.getElementById('u3-top').addEventListener('click', function () { orbit.th = 0; orbit.ph = 1.25; render(); });
  function tog(id, key) {
    var b = document.getElementById(id);
    b.addEventListener('click', function () { state[key] = !state[key]; b.setAttribute('aria-pressed', state[key]); applyVis(); render(); });
  }
  tog('u3-skip', 'skip'); tog('u3-temb', 'temb');
  var seg = document.getElementById('u3-m');
  seg.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    state.m = b.getAttribute('data-v'); build();
  });
  // ---- 前向一遍：按计算顺序逐层高亮 ----
  var playBtn = document.getElementById('u3-play'), raf = 0, last = 0;
  function order() { return DATA[state.m].nodes.map(function (n, i) { return n.kind === 'temb' ? -1 : i; }).filter(function (i) { return i >= 0; }); }
  function stopPlay() { state.play = -1; cancelAnimationFrame(raf); raf = 0; if (playBtn) playBtn.textContent = '▶ 前向一遍'; }
  function step(ts) {
    var o = order();
    if (ts - last > 520) {
      last = ts; state.playT++;
      if (state.playT >= o.length) { stopPlay(); applyVis(); showInfo(-1); render(); return; }
      state.play = o[state.playT]; applyVis(); showInfo(state.play); render();
    }
    raf = requestAnimationFrame(step);
  }
  playBtn.addEventListener('click', function () {
    if (raf) { stopPlay(); applyVis(); render(); return; }
    state.sel = -1; state.playT = -1; last = 0; playBtn.textContent = '■ 停止'; raf = requestAnimationFrame(step);
  });
  // ---- 主题和尺寸 ----
  function rethemed() { readColors(); build(); }
  new MutationObserver(rethemed).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (window.matchMedia) { var mq = window.matchMedia('(prefers-color-scheme: light)'); if (mq.addEventListener) mq.addEventListener('change', rethemed); }
  if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(render); }).observe(wrap); else window.addEventListener('resize', render);
  build();
})();
