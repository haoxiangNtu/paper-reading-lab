'use strict';
/* Armadillo (Crashtral, arXiv:2612.04257v1) 8-scene interactive 3D architecture & tensor-flow walkthrough.
   Layer counts, widths, attention heads, connector exchange positions, parameter splits and ablation numbers
   follow Paper §3.2, Appendices A/B/D (Table 5) and E (Figure 24). Car shell meshes & deformations are
   procedural Three.js visual schematics (not OpenRadioss solver outputs). */
(function () {
  const qs = new URLSearchParams(location.search);
  if (qs.get('embed')) document.body.classList.add('embed');

  const L = window.Lab3D, $ = id => document.getElementById(id);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const seg = (p, a, b) => L.ease(clamp((p - a) / (b - a), 0, 1));

  const SIZES = {
    S: { id: 'S', label: 'S · 29M', total: 29, trunkM: 10.9, nonM: 18.1, nonPct: '62.4%', D: 256, blocks: 12, heads: 4, conn2: 6, de: 128, sep: '共用', ckpt: '关', slabW: 1.5, slabH: 1.4 },
    M: { id: 'M', label: 'M · 358M', total: 358, trunkM: 143, nonM: 215, nonPct: '60.1%', D: 1024, blocks: 11, heads: 16, conn2: 6, de: 256, sep: '分嵌', ckpt: '关', slabW: 2.1, slabH: 2.1 },
    L: { id: 'L', label: 'L · 1.48B', total: 1480, trunkM: 921, nonM: 559, nonPct: '37.8%', D: 2048, blocks: 18, heads: 32, conn2: 10, de: 256, sep: '分嵌', ckpt: '开', slabW: 2.7, slabH: 2.7 }
  };
  let curSize = (qs.get('size') && SIZES[qs.get('size').toUpperCase()]) ? qs.get('size').toUpperCase() : 'L';
  const SZ = () => SIZES[curSize];

  const COL = {
    mesh: 0x6b82a8,
    wall: 0x4b5563,
    patch: 0x3b82f6,
    trunk: 0x2563eb,
    part: 0x8b5cf6,
    conn: 0xe85d2a,
    cond: 0x94a3b8,
    motion: 0xf59e0b,
    elem: 0x14b8a6,
    node: 0x22c55e,
    stress: 0xef4444,
    gold: 0xfbbf24,
    cyan: 0x38bdf8,
    pink: 0xec4899
  };
  const PATCH_PAL = [0x3b82f6, 0x06b6d4, 0x10b981, 0xf59e0b, 0xf97316, 0xec4899, 0x8b5cf6, 0x6366f1];

  const dl = rows => '<dl>' + rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') + '</dl>';
  const guess = t => `<p class="guess"><b>示意边界 · </b>${t}</p>`;
  const src = t => `<p class="src">出处：${t}</p>`;

  function getScenes() {
    const s = SZ();
    return [
      {
        n: 1, part: '全景总览', title: 'Armadillo 端到端 3D 架构', sub: '三流主干 × 四级物理层级 × 非自回归直出',
        dur: 16, cam: [0.16, 1.03, 42, [0.8, 2.1, 0]],
        html: dl([
          ['当前规格', `${s.label}（宽 D=${s.D}，${s.blocks} 块 × ${s.heads} 头）`],
          ['主干 / 非主干', `Trunk ${s.trunkM}M / 编解码等 ${s.nonM}M（占 ${s.nonPct}）`],
          ['输入网格', '1M–40M 节点 → 测地切块 K≤128 → ~8k–310k 块'],
          ['独立连接件', `6k–15k 连接件（256-d），在块 0 前 & 第 ${s.conn2} 块后双向交换`],
          ['输出物理场', '任意时刻 τ 的位移 U(τ) 与壳单元应力/塑性应变 S(τ)']
        ]) +
        '<p>舞台按有限元物理层级分三层排布：<b>上层珊瑚色</b>为独立连接件流，<b>中层蓝色</b>为测地分块 → 全局 Patch 主干 → 多尺度运动/LIIF 解码器，<b>下层紫色</b>为 5 层 Part 零件流与绿色节点残差合成。</p>' +
        '<p><b>直接点击 3D 舞台中的任意模块</b>即可飞入该模块的动画拆解幕，也可点击顶部 <b>S / M / L</b> 实时缩放 3D 主干层数与通道厚度。</p>' +
        src('§3.1–3.2 · 图 2 · 附录 B · 表 5')
      },
      {
        n: 2, part: '第 1 步 · 分词化', title: '单元嵌入与零件内测地线分块', sub: '对比 Part Hilbert（46% 连通）vs 测地极点二分（100% 连通）',
        dur: 15, cam: [0.35, 0.92, 26, [0, 1.8, 0]],
        html: dl([
          ['基本单元', `有限元单元（8 节点补零），嵌入宽 d_e=${s.de}（壳/体${s.sep}）`],
          ['分块上限', '单零件内 K ≤ 128 单元/块，压缩比 ~128×'],
          ['切分策略', 'Algorithm 1：每割试 m=3 对最远测地极点，选最少片+最短割'],
          ['块内排序', 'Hilbert 首单元出发做块内最近邻游走 → 线性投影至 D=' + s.D],
          ['消融收益', '同 token 数下位移 −4.8%、局部变形 −5.0%（图 24）']
        ]) +
        '<p>传统 3D 空间填充曲线（Hilbert）只看欧氏距离、无视网格连通性，会在上下相邻但物理分离的双层薄壁板件间跳跃（附录 E 实测仅 <b>46%</b> 块表面连通）。</p>' +
        '<p>Armadillo 改在单零件单元邻接图上近似表面测地距离，递归在两最远极点间切分，保证 <b>100% 表面连通且严格位于单一零件内</b>。</p>' +
        guess('双层薄板与切分波前为参数化 3D 示意网格；连通率 46% vs 100% 与消融收益出自附录 E。') +
        src('§3.2 · 图 3 · 附录 A.2 算法 1 · 图 24')
      },
      {
        n: 3, part: '第 0 步 · 条件与位置', title: '非自回归 AdaLN 与 3D RoPE', sub: '任意时刻 τ 独立并行直出，零滚推误差累积',
        dur: 14, cam: [0.18, 1.02, 27, [0, 2.2, 0]],
        html: dl([
          ['时间推进', '非自回归：单次前向直出任意 τ ∈ [0, 200 ms]'],
          ['条件向量', 'Fourier(τ) + 冲击初速 v₀ + 初始壁距 → AdaLN 调制全网'],
          ['位置编码', '静止网格质心 3D RoPE（仅依赖相对坐标，保平移不变）'],
          ['40 帧并行', '所有输出帧（5 ms 步长）彼此独立，可完全跨卡并行']
        ]) +
        '<p>与逐微步积分或自回归神经代理不同，Crashtral 每次前向只吃<b>静止车体网格 + 目标时刻 τ</b>，彻底消除长时程误差滚雪球，且工程师可直接跳查 150 ms 最大侵入帧。</p>' +
        '<p>左侧展示 40 帧如何并行发出；右侧上方展示 AdaLN 缩放/偏移调制每一层，下方展示平移整车时 3D RoPE 相对位移向量完全不变。</p>' +
        guess('Fourier 频率带数与条件 MLP 宽度论文未披露。') +
        src('§3.1–3.2 · 图 2')
      },
      {
        n: 4, part: '独立支路 · 连接件', title: '六类连接件与双阶段交叉注意力', sub: '20 附着点 + 22 属性 → 256-d，局域 ↔ 整车全局两次交换',
        dur: 16, cam: [0.24, 0.98, 28, [0, 2.3, 0]],
        html: dl([
          ['六类连接件', '刚体连接、约束焊点、梁/体焊点与螺栓、≤100 mm 结构胶、4 类铰链、弹簧/阻尼'],
          ['编码维度', '附着点 20 维→64 维（mean+max）+ 22 维属性 → 256-d（4 头）'],
          ['交换时机', `块 0 前 & 第 ${s.conn2} 块后（不拉长主干 Patch 自注意力序列）`],
          ['两阶段', '① 局域（连接件 ↔ 所连 Patch）→ ② 整车全局（25 mm–10 m RoPE）'],
          ['稳定设计', 'Patch 更新带初值 0.1 可学门控；全局输出层零初始化']
        ]) +
        '<p>整车含 <b>6,000–15,000 个</b>焊点、螺栓与铰链（如 SUV 1 共 14,590 个）。它们若保留在网格中属极小退化单元，却主宰整车传力路径与脱焊失效。</p>' +
        '<p>Armadillo 将连接件剥离成独立 256-d token 流：先与直接相连的板件块局域对齐，再在全车尺度交换全局载荷信息，且第 2 次交换后的状态还直通解码器供 30 mm 内单元读取。</p>' +
        src('§3.2 · 附录 B 表 1–2 · 图 19–20')
      },
      {
        n: 5, part: '三流主干 · 并行', title: '全局 Patch 主干 + Part 流与 CP 切分', sub: `${s.blocks} 块 D=${s.D} 主干 + 5 块 Part 流 + 多卡 Context Parallelism`,
        dur: 16, cam: [0.3, 0.96, 30, [0, 2.2, 0]],
        html: dl([
          ['Patch 主干', `${s.blocks} 层 × D=${s.D}，${s.heads} 头 × 64 维，激活重算：${s.ckpt}`],
          ['Part 零件流', `同零件 Patch 均值池化 → 5 层 D=${s.D} 自注意力 → 融回 Patch`],
          ['大网格扩展', 'Context Parallelism 沿 Patch 序列维切分至多卡，显存线性扩展'],
          ['工业吞吐', '单卡 H200 可训 30M 节点；4×H200 推 40M 节点仅 8 s/帧（~5 min/40 帧）']
        ]) +
        '<p>汽车远离压溃区的车顶、后桥等零件基本做整体刚体运动；5 层 <b>Part 流</b> 专门捕捉零件级宏观耦合，释放主干容量给毫米级褶皱与突发接触。</p>' +
        '<p>动画后半段展示 40M 节点（~310k Patch token）如何沿序列维切成 4 份送入 4 张 H200 并行计算注意力（Ring / CP 通信）。</p>' +
        guess('论文未披露 FFN 扩张倍率（如 4×/SwiGLU）及 Part 流融回的具体层位置。') +
        src('§3.2 · §5.3.1 · 图 12 · 表 5')
      },
      {
        n: 6, part: '第 4 步 · 运动解码', title: '式 (3) 四级多尺度位移分解', sub: 'Part 刚体 → Patch 平滑刚体 → 30 系数二次弯曲 → 0.1·h 残差',
        dur: 16, cam: [0.42, 0.88, 22, [0, 1.7, 0]],
        html: dl([
          ['合成公式', 'û = u_rigid + u_quad + 0.1·h（归一化位移单位）'],
          ['① Part 刚体', '每个零件预测整体 SE(3) 旋转 + 平移'],
          ['② Patch 刚体', '各块叠加局部刚体微调 + 同零件邻块平滑核滤波消折角 → u_rigid'],
          ['③ 二次弯曲', '每块局部坐标 30 系数多项式（每轴 1+3+6）→ u_quad'],
          ['④ 节点残差', '0.1 权重节点头 h 补齐毫米褶皱，配合 L_res 与 30× L_edge']
        ]) +
        '<div class="eq-mini">û = u_rigid(Part + smooth Patch) + u_quad(30 coeff) + 0.1·h</div>' +
        '<p>图 24 消融证实：若去掉刚体运动偏置让节点头直接预测位移，全局 L2 虽仅差 0.7%，但<b>局部变形误差暴涨 +49.5%</b>！用上方按钮可逐级定格观察 4 项叠加效果。</p>' +
        guess('旋转参数化（6D/四元数/轴角）与平滑核带宽论文未明示；3D 变形板件为解析示意。') +
        src('§3.2–3.3 式 (3)–(4) · 图 4 · 图 24')
      },
      {
        n: 7, part: '第 5 步 · 单元读出', title: 'LIIF 4 邻块单元解码与 30 mm 焊点读出', sub: '消除块缝断层，精准解析焊点周边应力与塑性应变热点',
        dur: 15, cam: [0.26, 0.92, 27, [0, 1.5, 0.6]],
        html: dl([
          ['LIIF 跨块', '每个单元读本块 + 同零件最近 3 邻块，按距块心距离衰减加权平均'],
          ['连接件读出', '跨注意力读取 30 mm 内至多 2 个最近连接件（来自第 2 次交换后）'],
          ['单元输出', 'von Mises 应力（标准化）+ 等效塑性应变 asinh(ε_p / 10⁻³)'],
          ['节点传递', '节点聚合所有邻接单元解码特征 + 自身特征 → 送入残差头 h'],
          ['消融权衡', '较纯线性解码塑性应变 −19%、变形 −17.3%（步耗时仅 +33%）']
        ]) +
        '<p>若仅做单块线性映射，相邻两个 Patch 边界必然出现应力/应变跳变断层。LIIF 局部网络把块心距离作为连续查询条件，以极低代价追回与 56× FLOPs 的 AB-UPT 逐单元解码之间约一半的差距。</p>' +
        '<p>同时，由于单个 Patch 涵盖多达 128 个单元，靠块级特征无法分辨单颗焊点处的尖峰应力，因此每个单元还会直接回查 30 mm 内的焊点连接件。</p>' +
        guess('LIIF 小网络层宽与衰减函数形式论文未披露。') +
        src('§3.2 · 附录 B.1.2 · 图 19(c) · 图 24')
      },
      {
        n: 8, part: '参数与消融', title: 'S / M / L 参数构成与五项损失消融', sub: '非主干在 S/M 占 >60% 参数；刚体偏置与边损失决定局部保真',
        dur: 15, cam: [0.06, 0.96, 31, [0, 3.0, 0]],
        html: dl([
          ['S (29M)', '主干 10.9M (37.6%) · 编解码/Part/连接件 18.1M (62.4%)'],
          ['M (358M)', '主干 143M (39.9%) · 编解码/Part/连接件 215M (60.1%)'],
          ['L (1.48B)', '主干 921M (62.2%) · 编解码/Part/连接件 559M (37.8%)'],
          ['五项损失权重', 'L_disp=1 · L_res=1 · L_edge=30 · L_VM=0.036 · L_PS=0.054'],
          ['关键消融（图 24）', '去刚体偏置变形 +49.5% · 去边损失 +33.6% · 去 LIIF 应变 +19.0%']
        ]) +
        '<p>左半边立体柱展示表 5 的参数拆分：在 S 与 M 规模下，由于每块需投影 128 个单元、外加 5 层 Part 流、连接件交叉注意力与 LIIF，<b>非主干部分反占超过六成参数</b>；直到 L（1.48B）主干才占主导并激发 8 车通才全面反超单车专才。</p>' +
        '<p>右半边柱群按图 24 真实数值绘制六项消融对“局部变形”与“塑性应变”的改善幅度（正值代表完整 Armadillo 显著更优）。</p>' +
        src('§3.3 · 附录 A.1 · 附录 D 表 5–6 · 附录 E 图 24')
      }
    ];
  }

  /* ---------- UI wiring ---------- */
  const stepsEl = $('steps'), btns = $('sceneBtns'), sizeBtns = $('sizeBtns');
  function buildNav() {
    const SC = getScenes();
    stepsEl.innerHTML = '';
    btns.innerHTML = '';
    SC.forEach((s, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<button type="button" data-i="${i}"><span class="k">${s.n} · ${s.part}</span>${s.title}<small>${s.sub}</small></button>`;
      stepsEl.appendChild(li);
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.i = i; b.textContent = s.n; b.title = s.title;
      b.setAttribute('aria-pressed', 'false');
      btns.appendChild(b);
    });
  }
  function showInfo(i) {
    const SC = getScenes(), s = SC[i];
    $('infoTag').textContent = `第 ${s.n} 幕 · ${s.part} · ${SZ().label}`;
    $('infoTitle').textContent = s.title;
    $('infoBody').innerHTML = s.html;
    $('stepNo').textContent = `${s.n} / ${SC.length}`;
    stepsEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', String(+b.dataset.i === i)));
    btns.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
  }
  let lastCap = null;
  const cap = h => { if (h !== lastCap) { lastCap = h; $('cap').innerHTML = h; } };

  /* ---------- 3D scene setup ---------- */
  let S;
  try { S = L.makeScene($('stage'), { fov: 38, theta: 0.25, phi: 1.05, dist: 34, maxDist: 140, minDist: 5 }); }
  catch (e) { $('nogl').hidden = false; }
  const root = S ? new THREE.Group() : null;
  if (S) S.scene.add(root);

  let LABS = [], refDist = 30, PICKS = [];
  const LSZ = (s, sc) => {
    const k = sc / 0.012;
    const hs = Math.min(1.22, Math.max(1, Math.sqrt(680 / (document.getElementById('stage')?.clientHeight || 680))));
    return Math.round(Math.max(s, (0.5 * s * k + 17.5) / k) * hs);
  };
  function lab(text, pos, o = {}) {
    const sp = L.label(text, {
      scale: (o.scale || 0.0115) * refDist / 24,
      size: LSZ(o.size || 24, o.scale || 0.0115),
      pos, color: o.color, border: o.border, bg: o.bg
    });
    sp.userData.s0 = sp.scale.clone();
    LABS.push(sp);
    return sp;
  }
  function block(w, h, d, col, pos, o = {}) {
    const m = L.box(w, h, d, col, o);
    m.position.set(...pos);
    if (o.go != null) { m.userData.go = o.go; PICKS.push(m); }
    return m;
  }
  function wirePipe(G, pts, col, o = {}) {
    const ln = L.line(pts, col, { dashed: o.dashed, dash: 0.35, gap: 0.22, opacity: o.opacity ?? 0.72 });
    G.add(ln);
    return ln;
  }
  /* Animated glowing data pulses along a polyline */
  function stream(G, count, col, r = 0.14) {
    const balls = [];
    for (let k = 0; k < count; k++) {
      const m = L.sphere(r, col, { emissive: col, roughness: 0.25, seg: 10 });
      G.add(m);
      balls.push(m);
    }
    return function (pts, phase, vis = 1) {
      const vs = pts.map(L.V);
      const lens = [0];
      for (let i = 1; i < vs.length; i++) lens.push(lens[i - 1] + vs[i].distanceTo(vs[i - 1]));
      const total = lens[lens.length - 1] || 1;
      balls.forEach((b, k) => {
        b.visible = vis > 0.05;
        if (!b.visible) return;
        const u = ((phase + k / count) % 1) * total;
        let idx = 0;
        while (idx < lens.length - 2 && lens[idx + 1] < u) idx++;
        const f = (u - lens[idx]) / Math.max(1e-5, lens[idx + 1] - lens[idx]);
        b.position.lerpVectors(vs[idx], vs[idx + 1], f);
        b.scale.setScalar(0.85 + 0.25 * vis);
      });
    };
  }
  /* Stylized mini 3D vehicle body (for overview / RoPE / CP visual context) */
  function makeCar(scale = 1, crush = 0, colBody = 0x5c7aa3, colRail = 0xd95f02) {
    const g = new THREE.Group();
    const frontLen = 1.65 * (1 - 0.36 * crush);
    const cabin = L.box(2.1, 1.05, 1.55, colBody, { edgeOpacity: 0.45 });
    cabin.position.set(0.55, 0.95, 0);
    const hood = L.box(frontLen, 0.56, 1.48, colBody, { edgeOpacity: 0.45 });
    hood.position.set(-0.5 - frontLen / 2, 0.68, 0);
    const roof = L.box(1.45, 0.52, 1.32, colBody, { edgeOpacity: 0.4 });
    roof.position.set(0.65, 1.68, 0);
    // Front longitudinal rails (crush zone highlight)
    const rL = L.box(frontLen * 1.02, 0.16, 0.18, colRail, { emissive: crush > 0.3 ? 0x441100 : 0x000000 });
    rL.position.set(-0.5 - frontLen / 2, 0.36, 0.48);
    const rR = L.box(frontLen * 1.02, 0.16, 0.18, colRail, { emissive: crush > 0.3 ? 0x441100 : 0x000000 });
    rR.position.set(-0.5 - frontLen / 2, 0.36, -0.48);
    g.add(cabin, hood, roof, rL, rR);
    [[-1.15 * (1 - 0.2 * crush), 0.78], [-1.15 * (1 - 0.2 * crush), -0.78], [1.15, 0.78], [1.15, -0.78]].forEach(([x, z]) => {
      const w = L.cyl(0.38, 0.38, 0.22, 0x263042, { seg: 16 });
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.38, z);
      g.add(w);
    });
    g.scale.setScalar(scale);
    return g;
  }

  /* ==================== SCENE 1: End-to-End 3D Architecture ==================== */
  function s1(G) {
    const s = SZ();
    G.add(L.grid(36, 18));

    // Rigid barrier + input car mesh (left)
    const wall = block(0.32, 3.0, 3.2, COL.wall, [-13.4, 1.5, 0]);
    G.add(wall);
    const carIn = makeCar(0.85, 0, COL.mesh, COL.patch);
    carIn.position.set(-11.2, 0.05, 0);
    carIn.userData.go = 1; PICKS.push(carIn);
    G.add(carIn, lab('静止整车网格\n1M–40M 节点', [-12.2, 3.2, 0], { size: 20, scale: 0.0095 }));

    // 0. AdaLN + RoPE conditioning pillar (upper left)
    const cond = block(2.6, 1.15, 1.8, COL.cond, [-7.8, 5.8, 0], { go: 2 });
    G.add(cond, lab('0. AdaLN + RoPE\nτ · v₀ · 壁距', [-9.0, 7.5, 0], { size: 20, scale: 0.0095, border: 'rgba(148,163,184,0.8)' }));

    // 1. Geodesic Patchify block
    const patchBox = block(2.4, 2.0, 2.2, COL.patch, [-7.4, 1.7, 0], { go: 1 });
    G.add(patchBox, lab(`1. 测地分块 Patchify\nK≤128 · d_e=${s.de}→D=${s.D}`, [-7.8, -0.8, 1.9], { size: 20, scale: 0.0095, border: 'rgba(59,130,246,0.85)' }));

    // 2. Patch Transformer Trunk (real number of layers & width scaling with S/M/L!)
    const nSlabs = s.blocks;
    const spanX = 8.4;
    const startX = -4.2;
    const dx = spanX / Math.max(1, nSlabs - 1);
    const slabThick = Math.min(0.32, dx * 0.62);
    const trunkGrp = new THREE.Group();
    G.add(trunkGrp);
    for (let i = 0; i < nSlabs; i++) {
      const isExch = (i === 0 || i === s.conn2);
      const col = isExch ? COL.cyan : COL.trunk;
      const sl = block(slabThick, s.slabH, s.slabW, col, [startX + i * dx, 1.9, 0], {
        go: 4, opacity: isExch ? 0.98 : 0.85, edgeOpacity: 0.35
      });
      trunkGrp.add(sl);
    }
    const ex2X = startX + s.conn2 * dx;
    G.add(lab(`2. 全局 Patch 主干 (${s.label})\n${s.blocks} 块 × D=${s.D} (${s.heads} 头)`, [-0.4, 3.85, 2.1], { size: 20, scale: 0.0098, border: 'rgba(37,99,235,0.9)' }));

    // Upper tier: Connector Stream (256-d, 4 heads)
    const connBar = block(6.8, 1.05, 1.55, COL.conn, [0.4, 6.0, 0], { go: 3, opacity: 0.94 });
    G.add(connBar);
    // Decorative weld/joint nodes sitting on top of connector bar
    for (let k = 0; k < 7; k++) {
      const sp = L.sphere(0.22, COL.gold, { emissive: 0x663300, seg: 10 });
      sp.position.set(-2.4 + k * 0.93, 6.72, (k % 2 ? 0.35 : -0.35));
      G.add(sp);
    }
    G.add(lab(`连接件流 · 6k–15k (256-d)\n块 0 前 & 第 ${s.conn2} 块后双向交换`, [1.4, 8.15, 0], { size: 20, scale: 0.0095, border: 'rgba(232,93,42,0.9)' }));

    // Lower tier: 5-block Part Stream
    const partGrp = new THREE.Group();
    G.add(partGrp);
    for (let i = 0; i < 5; i++) {
      const ps = block(0.62, 1.05, s.slabW * 0.72, COL.part, [-2.0 + i * 1.0, -1.65, 0], { go: 4, opacity: 0.92 });
      partGrp.add(ps);
    }
    G.add(lab(`3. Part 零件流（5 块 × D=${s.D}）`, [-2.2, -3.5, 1.4], { size: 20, scale: 0.0095, border: 'rgba(139,92,246,0.9)' }));

    // Right decoders: Motion Decoder (front-mid), LIIF Element Decoder (upper-right), Node Residual Head (lower-right)
    const motBox = block(2.6, 1.75, 1.9, COL.motion, [7.2, 2.1, 1.8], { go: 5 });
    const elemBox = block(2.6, 1.75, 1.9, COL.elem, [7.2, 3.2, -2.4], { go: 6 });
    const nodeBox = block(2.6, 1.35, 2.2, COL.node, [11.4, 1.4, 0], { go: 5 });
    G.add(motBox, elemBox, nodeBox);
    G.add(lab('4. 多尺度运动解码\nPart+Patch 刚体+二次场', [7.2, 1.95, 3.8], { size: 19, scale: 0.0090, border: 'rgba(245,158,11,0.9)' }));
    G.add(lab('5. LIIF 单元解码\n4 邻块 + 30mm 焊点 → S(τ)', [8.2, 5.55, -2.4], { size: 19, scale: 0.0090, border: 'rgba(20,184,166,0.9)' }));
    G.add(lab('6. 节点残差 0.1·h\n→ 最终位移 U(τ)', [12.8, -1.5, 2.2], { size: 19, scale: 0.0090, border: 'rgba(34,197,94,0.9)' }));

    // Output deformed car (far right)
    const carOut = makeCar(0.85, 0.85, 0x3b82f6, COL.stress);
    carOut.position.set(14.8, 0.05, 0);
    carOut.userData.go = 7; PICKS.push(carOut);
    G.add(carOut, lab('预测状态 (τ)\nU(τ) · 应力 · 塑性应变', [15.4, 3.4, 0], { size: 19, scale: 0.0092, border: 'rgba(239,68,68,0.8)' }));

    // Pipes & data-flow streams
    const pIn = [[-9.8, 1.7, 0], [-8.4, 1.7, 0]];
    const pP2T = [[-6.0, 1.7, 0], [startX - 0.3, 1.9, 0]];
    const pCond = [[-7.2, 5.2, 0], [-7.2, 4.3, 0], [0, 4.3, 0], [0, 3.3, 0]];
    const pC1 = [[startX, 5.4, 0], [startX, 3.3, 0]];
    const pC2 = [[ex2X, 3.3, 0], [ex2X, 5.4, 0]];
    const pC2E = [[3.8, 6.0, 0], [7.2, 6.0, -2.2], [7.2, 4.2, -2.2]];
    const pT2P = [[-2.0, 0.5, 0], [-2.0, -1.0, 0]];
    const pP2T2 = [[2.0, -1.0, 0], [2.0, 0.5, 0]];
    const pT2M = [[startX + spanX + 0.3, 1.9, 0], [5.8, 2.3, 1.6]];
    const pT2E = [[startX + spanX + 0.3, 2.2, 0], [5.8, 3.2, -2.2]];
    const pM2N = [[8.5, 2.1, 1.6], [10.0, 1.6, 0.5]];
    const pE2N = [[8.5, 2.9, -2.2], [10.0, 1.8, -0.5]];
    const pN2O = [[12.5, 1.4, 0], [13.5, 1.1, 0]];

    [pIn, pP2T, pT2M, pT2E, pM2N, pE2N, pN2O].forEach(pts => wirePipe(G, pts, COL.cyan));
    [pC1, pC2, pC2E].forEach(pts => wirePipe(G, pts, COL.conn));
    [pT2P, pP2T2].forEach(pts => wirePipe(G, pts, COL.part));
    wirePipe(G, pCond, COL.cond, { dashed: true });

    const stMain = stream(G, 6, COL.cyan, 0.16);
    const stConn = stream(G, 5, COL.conn, 0.15);
    const stPart = stream(G, 4, COL.part, 0.14);
    const stDec = stream(G, 5, COL.node, 0.15);

    return {
      update(p) {
        const q = (p * 4) % 1;
        stMain([[-9.8, 1.7, 0], [-7.2, 1.7, 0], [startX, 1.9, 0], [startX + spanX, 1.9, 0], [7.2, 2.3, 1.6], [11.2, 1.4, 0], [14.0, 1.1, 0]], q, 1);
        stConn([[startX, 5.4, 0], [startX, 2.2, 0], [ex2X, 2.2, 0], [ex2X, 6.0, 0], [7.2, 6.0, -2.2], [7.2, 3.2, -2.2]], (q + 0.33) % 1, 1);
        stPart([[-2.0, 1.2, 0], [-2.0, -1.65, 0], [2.0, -1.65, 0], [2.0, 1.2, 0]], (q + 0.5) % 1, 1);
        stDec([[7.2, 3.2, -2.2], [11.2, 1.4, 0], [14.0, 1.1, 0]], (q + 0.66) % 1, 1);

        // Subtle pulse highlight traveling across trunk slabs
        const hi = Math.floor(q * nSlabs);
        trunkGrp.children.forEach((m, idx) => {
          m.material.emissive.setHex(idx === hi ? 0x1d4ed8 : 0x000000);
        });

        cap(p < 0.35
          ? `输入百万级有限元网格经<b>测地线分块</b>压成万级 Patch token，进入 <b>${s.label}</b> 主干（${s.blocks} 块 × D=${s.D}）`
          : p < 0.7
            ? `<b>连接件流（上层）</b>在第 0 块前与第 ${s.conn2} 块后双向交换；<b>Part 流（下层 5 块）</b>解耦宏观刚体平动`
            : '右侧三路解码器按 FE 层级输出<b>多尺度位移 + LIIF 应力/塑性应变</b>。<b>点击任意 3D 模块可跳入拆解幕</b>');
      }
    };
  }

  /* ==================== SCENE 2: Geodesic Patching vs Hilbert ==================== */
  function s2(G) {
    G.add(L.grid(26, 13));
    const nx = 8, nz = 4;
    // Left: Two parallel thin sheets (top & bottom, separated in Y, NOT connected!) -> Hilbert jumps across!
    const hilbGrp = new THREE.Group(); hilbGrp.position.set(-5.8, 0.8, 0); G.add(hilbGrp);
    const hCells = [];
    for (let layer = 0; layer < 2; layer++) {
      for (let ix = 0; ix < nx; ix++) {
        for (let iz = 0; iz < nz; iz++) {
          const m = L.box(0.86, 0.14, 0.86, 0x64748b, { edgeOpacity: 0.45 });
          m.position.set((ix - nx / 2 + 0.5) * 0.94, layer * 1.15, (iz - nz / 2 + 0.5) * 0.94);
          hilbGrp.add(m);
          hCells.push({ m, layer, ix, iz });
        }
      }
    }
    // Red vertical jump arrows illustrating illegal cross-sheet jumps in Hilbert
    const jumps = [];
    for (let k = 0; k < 4; k++) {
      const a = L.arrow([-2.35 + k * 1.6, 0.15, (k % 2 ? 0.5 : -0.5)], [-2.35 + k * 1.6, 1.08, (k % 2 ? 0.5 : -0.5)], COL.stress, { head: 0.32, headW: 0.22 });
      hilbGrp.add(a); jumps.push(a);
    }
    G.add(lab('对比：Part Hilbert 空间曲线\n跨不连通薄板跳跃（仅 46% 连通）', [-5.8, 3.6, 0], { size: 22, border: 'rgba(239,68,68,0.85)' }));

    // Right: Curved single-part hood shell cut recursively along surface geodesic from 2 poles
    const geoGrp = new THREE.Group(); geoGrp.position.set(5.6, 0.5, 0); G.add(geoGrp);
    const gCells = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iz = 0; iz < nz * 2; iz++) {
        const u = (ix - nx / 2 + 0.5) * 0.92;
        const v = (iz - nz + 0.5) * 0.62;
        const y = 1.6 - 0.055 * u * u - 0.04 * v * v;
        const m = L.box(0.84, 0.16, 0.56, 0x64748b, { edgeOpacity: 0.45 });
        m.position.set(u, y, v);
        m.rotation.z = -0.09 * u;
        const patchId = (ix < 4 ? 0 : 4) + Math.floor(iz / 2);
        geoGrp.add(m);
        gCells.push({ m, ix, iz, patchId, y0: y });
      }
    }
    // Two poles p and q
    const poleP = L.sphere(0.32, COL.gold, { emissive: 0x885500 });
    poleP.position.set(-3.2, 1.0, -2.1);
    const poleQ = L.sphere(0.32, COL.pink, { emissive: 0x771144 });
    poleQ.position.set(3.2, 1.0, 2.1);
    geoGrp.add(poleP, poleQ);
    G.add(lab('本文：零件内测地线递归二分\n每块 K≤128 单元 · 100% 表面连通', [5.6, 3.8, 0], { size: 22, border: 'rgba(59,130,246,0.9)' }));

    // Resulting patch token pillars at bottom right
    const tokGrp = new THREE.Group(); tokGrp.position.set(5.6, -1.6, 3.8); G.add(tokGrp);
    const toks = [];
    for (let k = 0; k < 8; k++) {
      const tb = L.box(0.55, 1.2, 0.55, PATCH_PAL[k], { opacity: 0.92 });
      tb.position.set((k - 3.5) * 0.85, 0.6, 0);
      tokGrp.add(tb); toks.push(tb);
    }
    G.add(lab(`每块投影为 1 个 D=${SZ().D} Patch token`, [5.6, -2.35, 4.2], { size: 20 }));

    return {
      ctl: { label: '定格查看：', items: ['原始网格', '极点测地二分', '全部 Patch 染色'], p: k => [0.1, 0.55, 0.95][k] },
      update(p) {
        const tCut = seg(p, 0.18, 0.68);
        const tTok = seg(p, 0.68, 0.96);
        // Hilbert side: assign same patch color to BOTH top & bottom layers in same X column to show non-contiguity!
        hCells.forEach(c => {
          const pid = Math.floor(c.ix / 2);
          c.m.material.color.setHex(tCut > 0.25 ? PATCH_PAL[pid % 4] : 0x64748b);
        });
        jumps.forEach(a => { a.visible = tCut > 0.25; });

        // Geodesic side: wave sweeps from poles, then splits cleanly into 8 contiguous patches
        poleP.scale.setScalar(0.8 + 0.4 * Math.sin(p * Math.PI * 6));
        poleQ.scale.setScalar(0.8 + 0.4 * Math.cos(p * Math.PI * 6));
        gCells.forEach(c => {
          const prog = (c.ix + c.iz * 0.4) / 11;
          if (tCut > prog * 0.85) {
            c.m.material.color.setHex(PATCH_PAL[c.patchId % PATCH_PAL.length]);
            // Slight exploded lift by patchId so contiguity is unmistakable
            const sep = tTok * 0.35;
            c.m.position.y = c.y0 + (c.patchId % 2 ? sep : 0);
          } else {
            c.m.material.color.setHex(0x64748b);
            c.m.position.y = c.y0;
          }
        });
        toks.forEach((tb, k) => {
          const sc = clamp((tTok * 1.4) - k * 0.06, 0.01, 1);
          tb.scale.y = sc; tb.position.y = 0.6 * sc; tb.visible = sc > 0.05;
        });

        cap(p < 0.25
          ? '左：两片紧贴但<b>不连通的薄壁板</b>；右：单个零件的曲面壳网格，准备按测地距离切分'
          : p < 0.7
            ? 'Hilbert 曲线按 3D 距离直接跨板跳跃（红箭头）；测地二分沿<b>表面邻接图</b>从两最远极点递归切块'
            : `测地分块保证 <b>100% 零件内表面连通</b>，块内按近邻游走排序后线性投影为 <b>D=${SZ().D} Patch token</b>`);
      }
    };
  }

  /* ==================== SCENE 3: Non-AR AdaLN + 3D RoPE ==================== */
  function s3(G) {
    G.add(L.grid(28, 14));
    // Left-top: 5 parallel query frames (τ = 40, 80, 120, 160, 200 ms) computed independently!
    const frames = [40, 80, 120, 160, 200];
    const carFrames = [];
    frames.forEach((tau, i) => {
      const z = (i - 2) * 2.55;
      const c = makeCar(0.56, i / 4.2, 0x3b82f6, COL.stress);
      c.position.set(6.8, 0.6, z);
      G.add(c);
      carFrames.push(c);
      wirePipe(G, [[-3.5, 2.2, 0], [4.4, 1.4, z]], COL.cyan, { opacity: 0.55 });
    });
    G.add(lab('非自回归：40 帧（5 ms 步长）\n任意 τ 独立并行直出 · 零误差累积', [6.8, 3.6, 0], { size: 22, border: 'rgba(56,189,248,0.85)' }));

    // Center: AdaLN Modulated Transformer Block
    const blk = block(3.4, 2.8, 2.6, COL.trunk, [-3.6, 2.2, 0], { opacity: 0.92 });
    G.add(blk, lab(`AdaLN 调制全部块\n(γ, β) ← MLP(Fourier(τ), v₀, d_wall)`, [-3.6, 4.4, 0], { size: 21, border: 'rgba(245,158,11,0.85)' }));

    // Left: Conditioning vector inputs
    const cTau = block(1.6, 0.75, 1.2, COL.gold, [-9.2, 3.8, 0]);
    const cV0 = block(1.6, 0.75, 1.2, COL.cyan, [-9.2, 2.2, 0]);
    const cGap = block(1.6, 0.75, 1.2, COL.part, [-9.2, 0.6, 0]);
    G.add(cTau, cV0, cGap);
    G.add(lab('τ (Fourier)', [-9.2, 4.65, 0], { size: 19 }), lab('初速 v₀', [-9.2, 3.05, 0], { size: 19 }), lab('初始壁距', [-9.2, 1.45, 0], { size: 19 }));
    [3.8, 2.2, 0.6].forEach(y => wirePipe(G, [[-8.3, y, 0], [-5.4, 2.2, 0]], COL.gold, { dashed: true }));

    // Bottom center: 3D RoPE translation invariance demo (two patches translating together, relative vector Δr unchanged!)
    const ropeGrp = new THREE.Group(); ropeGrp.position.set(-2.5, -1.6, 4.6); G.add(ropeGrp);
    const pA = L.box(1.1, 0.5, 1.1, COL.patch), pB = L.box(1.1, 0.5, 1.1, COL.elem);
    pA.position.set(-1.6, 0, 0); pB.position.set(1.6, 0.4, 0.4);
    const relArr = L.arrow([-1.0, 0.1, 0], [1.0, 0.35, 0.3], COL.gold, { head: 0.4, headW: 0.25 });
    const ringA = L.torus(0.75, 0.05, COL.cyan), ringB = L.torus(0.75, 0.05, COL.cyan);
    ringA.position.copy(pA.position); ringB.position.copy(pB.position);
    ropeGrp.add(pA, pB, relArr, ringA, ringB);
    G.add(lab('3D RoPE（静止质心相对坐标）\n整车平移时相对向量 Δr 不变', [-2.5, -2.8, 5.2], { size: 20, border: 'rgba(20,184,166,0.85)' }));

    const stOut = stream(G, 6, COL.cyan, 0.15);
    const stCond = stream(G, 4, COL.gold, 0.14);

    return {
      update(p) {
        const q = (p * 5) % 1;
        // Shift rope group back & forth to visually show translation invariance
        ropeGrp.position.x = -2.5 + Math.sin(p * Math.PI * 2) * 2.2;
        ringA.rotation.y = p * Math.PI * 4;
        ringB.rotation.y = p * Math.PI * 4;
        stCond([[-8.4, 3.8, 0], [-5.4, 2.2, 0]], q, 1);
        const fi = Math.floor((p * 5) % 5);
        const zt = (fi - 2) * 2.55;
        stOut([[-1.9, 2.2, 0], [5.4, 1.4, zt]], (q * 1.4) % 1, 1);
        carFrames.forEach((c, i) => {
          c.scale.setScalar(i === fi ? 0.66 : 0.54);
        });
        cap(p < 0.5
          ? '<b>Fourier(τ) + v₀ + 初始壁距</b> 经 AdaLN 调制全网每一层；单次前向可直查任意时刻 τ（无需逐步滚推）'
          : '空间注意力仅使用<b>静止质心 3D RoPE</b>，整车在世界系平移时任意两块相对几何关系严格不变');
      }
    };
  }

  /* ==================== SCENE 4: Connector Dual-Stage Cross-Attention ==================== */
  function s4(G) {
    const s = SZ();
    G.add(L.grid(28, 14));
    // Two connected sheet patches A & B + third distant patch C
    const pA = block(3.0, 0.42, 2.8, COL.patch, [-5.4, 0.6, 0]);
    const pB = block(3.0, 0.42, 2.8, COL.elem, [0.2, 0.6, 0]);
    const pC = block(3.0, 0.42, 2.8, COL.part, [6.4, 0.6, 0]);
    G.add(pA, pB, pC);
    G.add(lab('Patch A\n(直接相连)', [-5.4, -0.5, 1.6], { size: 20 }), lab('Patch B\n(直接相连)', [0.2, -0.5, 1.6], { size: 20 }), lab('Patch C\n(远处零件块)', [6.4, -0.5, 1.6], { size: 20 }));

    // Attachment points on A & B
    const attA = L.sphere(0.28, COL.gold, { emissive: 0x664400 }); attA.position.set(-4.1, 0.95, 0);
    const attB = L.sphere(0.28, COL.gold, { emissive: 0x664400 }); attB.position.set(-1.1, 0.95, 0);
    // Connector token hovering above the seam between A & B
    const cTok = block(2.6, 1.35, 1.5, COL.conn, [-2.6, 4.4, 0], { emissive: 0x220800 });
    const cTok2 = block(2.0, 1.1, 1.3, COL.conn, [6.4, 4.4, 0], { opacity: 0.85 });
    G.add(attA, attB, cTok, cTok2);
    G.add(lab('连接件 Token (256-d · 4 头)\n20 附着点池化 + 22 维属性', [-2.6, 6.0, 0], { size: 21, border: 'rgba(232,93,42,0.9)' }));
    G.add(lab('全车其他连接件\n(25 mm–10 m RoPE)', [6.4, 5.8, 0], { size: 20 }));

    // Stage 1 (Local): A <-> cTok <-> B
    const l1 = wirePipe(G, [[-4.1, 1.1, 0], [-3.2, 3.7, 0]], COL.gold);
    const l2 = wirePipe(G, [[-1.1, 1.1, 0], [-2.0, 3.7, 0]], COL.gold);
    // Stage 2 (Vehicle-wide): cTok <-> pC & cTok2
    const g1 = wirePipe(G, [[-1.3, 4.4, 0], [5.4, 4.4, 0]], COL.pink, { dashed: true });
    const g2 = wirePipe(G, [[-1.3, 4.0, 0], [5.4, 1.0, 0]], COL.pink, { dashed: true });
    const g3 = wirePipe(G, [[6.4, 3.8, 0], [6.4, 1.0, 0]], COL.pink, { dashed: true });

    const stLoc = stream(G, 4, COL.gold, 0.16);
    const stGlob = stream(G, 6, COL.pink, 0.15);

    return {
      ctl: { label: '跳转阶段：', items: ['① 附着点编码', '② 局域交叉注意', '③ 整车全局注意'], p: k => [0.15, 0.5, 0.85][k] },
      update(p) {
        const q = (p * 5) % 1;
        const inLoc = p >= 0.28 && p < 0.64;
        const inGlob = p >= 0.64;
        l1.visible = p >= 0.22; l2.visible = p >= 0.22;
        g1.visible = inGlob; g2.visible = inGlob; g3.visible = inGlob;
        stLoc([[-4.1, 1.1, 0], [-2.6, 4.4, 0], [-1.1, 1.1, 0]], q, p >= 0.22 ? 1 : 0);
        stGlob([[-2.6, 4.4, 0], [6.4, 4.4, 0], [6.4, 0.9, 0], [-2.6, 4.4, 0]], q, inGlob ? 1 : 0);
        cTok.scale.setScalar(1 + (p < 0.28 ? 0.12 * Math.sin(p * 24) : 0));

        cap(p < 0.28
          ? '<b>① 编码：</b>每个连接件汇聚附着点 20 维特征（MLP→64 维 mean+max）+ 22 维物理属性 → <b>256-d token</b>'
          : inLoc
            ? `<b>② 局域阶段：</b>连接件只与所连的 Patch A/B 双向交叉注意力（块 0 前 & 第 ${s.conn2} 块后各跑一次）`
            : '<b>③ 整车全局阶段：</b>连接件以 25 mm–10 m RoPE 看遍全车所有块与连接件，再把全局载荷更新回全部 Patch（门控初值 0.1）');
      }
    };
  }

  /* ==================== SCENE 5: Trunk + Part Stream + Context Parallelism ==================== */
  function s5(G) {
    const s = SZ();
    G.add(L.grid(32, 16));
    // Upper: Patch Trunk slabs grouped into 4 Context Parallelism GPUs!
    const gpuCols = [0x3b82f6, 0x06b6d4, 0x10b981, 0xf59e0b];
    const slabs = [];
    const nS = s.blocks;
    for (let i = 0; i < nS; i++) {
      const m = block(0.45, s.slabH * 0.85, s.slabW * 0.85, COL.trunk, [-7.2 + (i / (nS - 1)) * 14.4, 3.0, 0], { opacity: 0.9 });
      G.add(m); slabs.push(m);
    }
    G.add(lab(`全局 Patch 主干 · ${s.blocks} 层 × D=${s.D} (${s.heads} 头)`, [0, 5.2, 0], { size: 22, border: 'rgba(37,99,235,0.9)' }));

    // Lower: 5-block Part Stream
    const pSlabs = [];
    for (let i = 0; i < 5; i++) {
      const m = block(1.1, 1.15, 1.5, COL.part, [-4.0 + i * 2.0, -0.4, 0], { opacity: 0.92 });
      G.add(m); pSlabs.push(m);
    }
    G.add(lab(`5 层 Part 零件流（D=${s.D} · 零件质心 RoPE）`, [0, -1.75, 0], { size: 21, border: 'rgba(139,92,246,0.9)' }));

    // 4 GPU Context Parallelism trays in front (z = 4.6)
    const cpGrp = new THREE.Group(); cpGrp.position.set(0, -0.6, 5.2); G.add(cpGrp);
    const gpuBoxes = [];
    for (let g = 0; g < 4; g++) {
      const bx = block(3.1, 0.95, 1.7, gpuCols[g], [-5.1 + g * 3.4, 0, 0], { opacity: 0.9 });
      cpGrp.add(bx); gpuBoxes.push(bx);
      cpGrp.add(lab(`H200 #${g + 1}\n~78k 块`, [-5.1 + g * 3.4, 1.15, 0], { size: 19, border: 'rgba(255,255,255,0.3)' }));
    }
    wirePipe(G, [[-5.1, -0.6, 5.2], [5.1, -0.6, 5.2]], COL.gold);
    const stRing = stream(G, 6, COL.gold, 0.16);
    const stPart = stream(G, 5, COL.part, 0.15);

    return {
      update(p) {
        const q = (p * 5) % 1;
        const cpOn = seg(p, 0.5, 0.72);
        cpGrp.visible = cpOn > 0.05;
        cpGrp.position.y = -2.2 + 1.6 * cpOn;

        // Split slabs visually in Z into 4 GPU shards when Context Parallelism turns on
        slabs.forEach((m, i) => {
          const gi = Math.floor((i / nS) * 4);
          m.material.color.setHex(cpOn > 0.3 ? gpuCols[gi] : COL.trunk);
          m.position.z = cpOn * ((gi - 1.5) * 0.7);
        });
        stPart([[-6.5, 2.0, 0], [-4.0, -0.4, 0], [4.0, -0.4, 0], [6.5, 2.0, 0]], q, 1);
        stRing([[-5.1, -0.6, 5.2], [5.1, -0.6, 5.2], [5.1, -0.6, 6.2], [-5.1, -0.6, 6.2], [-5.1, -0.6, 5.2]], q, cpOn);

        cap(p < 0.5
          ? `<b>Patch 主干（${s.blocks} 块）</b>算全局变形耦合，下方 <b>5 层 Part 流</b>以零件均值池化单独捕捉整件刚体运动`
          : '启用 <b>Context Parallelism</b> 沿 Patch 序列切分：单卡 H200 可训 30M 节点，<b>4×H200 推 40M 节点 40 帧仅 ~5 分钟</b>');
      }
    };
  }

  /* ==================== SCENE 6: 4-Scale Motion Decomposition (Eq. 3) ==================== */
  function s6(G) {
    G.add(L.grid(22, 11));
    // Construct a 12×6 deformable panel mesh made of 2 patches (left 6 cols = Patch 1, right 6 cols = Patch 2)
    // Plus ghost reference wireframe at rest so user sees displacement clearly!
    const NX = 12, NZ = 6;
    const ghostPts = [];
    const restPos = [];
    const cells = [];
    for (let ix = 0; ix < NX; ix++) {
      for (let iz = 0; iz < NZ; iz++) {
        const x0 = (ix - (NX - 1) / 2) * 0.85;
        const z0 = (iz - (NZ - 1) / 2) * 0.85;
        const patch = ix < NX / 2 ? 0 : 1;
        const m = L.box(0.78, 0.16, 0.78, patch === 0 ? COL.patch : COL.conn, { edgeOpacity: 0.45 });
        m.position.set(x0, 1.2, z0);
        G.add(m);
        cells.push({ m, x0, z0, ix, iz, patch });
        // Rest ghost frame outline
        if (ix === 0 || ix === NX - 1 || iz === 0 || iz === NZ - 1) {
          const gm = L.box(0.76, 0.04, 0.76, 0x94a3b8, { opacity: 0.22, edges: false });
          gm.position.set(x0, 0.25, z0);
          G.add(gm);
        }
      }
    }
    G.add(lab('静止参考网格 (t = 0)', [0, 0.05, 3.6], { size: 19 }));
    let badge = lab('① Part 整件刚体 SE(3)', [0, 5.2, 0], { size: 24, border: 'rgba(245,158,11,0.9)' });
    G.add(badge);
    let lastStage = -1;

    // Highlight seam edges between patch 0 and patch 1 for L_edge visualization
    const seamLines = [];
    for (let iz = 0; iz < NZ; iz++) {
      const m = L.box(0.95, 0.22, 0.18, COL.gold, { emissive: 0x664400 });
      m.position.set(0, 1.2, (iz - (NZ - 1) / 2) * 0.85);
      G.add(m); seamLines.push(m);
    }

    return {
      ctl: { label: '四级分解定格：', items: ['① Part 刚体', '② Patch 平滑刚体', '③ 30系数二次弯曲', '④ +0.1·h 残差与边损'], p: k => [0.22, 0.48, 0.74, 0.98][k] },
      update(p) {
        const wPart = seg(p, 0.02, 0.24);
        const wPatch = seg(p, 0.26, 0.50);
        const wQuad = seg(p, 0.52, 0.75);
        const wRes = seg(p, 0.77, 0.96);

        cells.forEach(c => {
          // 1. Part rigid translation + rotation
          const angP = 0.24 * wPart;
          let x = c.x0 * Math.cos(angP) + 0.6 * wPart;
          let y = 1.4 + c.x0 * Math.sin(angP) + 0.7 * wPart;
          let z = c.z0;

          // 2. Patch rigid adjustment (opposite tilt on left vs right patch, smoothed across seam!)
          const smoothSign = Math.tanh((c.x0) * 0.75); // smooth transition across x=0 seam
          const angK = 0.28 * wPatch * smoothSign;
          const dyPatch = 0.45 * wPatch * Math.abs(smoothSign) - 0.15 * wPatch * Math.abs(c.x0);
          y += dyPatch;
          x -= 0.12 * wPatch * Math.sign(c.x0) * Math.abs(smoothSign);

          // 3. Quadratic bending field inside each patch (smooth parabolic arch / buckle)
          const lx = (c.ix % 6 - 2.5) / 2.5;
          const lz = (c.iz - 2.5) / 2.5;
          const dyQuad = wQuad * (0.68 * (1 - lx * lx) + 0.22 * (lz * lz - 0.5));
          y += dyQuad;

          // 4. Fine node residual 0.1*h (sharp millimeter crease at crush ridge)
          const crease = Math.exp(-Math.pow(c.x0 + 0.85, 2) * 1.8) * Math.cos(c.z0 * 1.4);
          const dyRes = wRes * 0.48 * crease;
          y += dyRes;

          c.m.position.set(x, y, z);
          c.m.rotation.z = angP + angK * 0.6 - wQuad * lx * 0.35;
          c.m.rotation.x = wQuad * lz * 0.18 + wRes * 0.15 * crease;
        });

        // Position seam bars to track the smoothed seam and glow gold in stage 4 (L_edge = 30)
        seamLines.forEach((sm, iz) => {
          const cL = cells[5 * NZ + iz].m.position;
          const cR = cells[6 * NZ + iz].m.position;
          sm.position.lerpVectors(cL, cR, 0.5);
          sm.visible = wRes > 0.1;
          sm.scale.setScalar(0.8 + 0.35 * Math.sin(p * 30));
        });

        const st = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.76 ? 2 : 3;
        if (st !== lastStage) {
          lastStage = st;
          const txt = [
            '① Part 刚体 SE(3)：整件平动 + 转动',
            '② Patch 局部刚体 + 平滑核滤波 → u_rigid',
            '③ + 每块 30 系数局部二次弯曲场 u_quad',
            '④ + 0.1·h 节点残差（金条：30× 跨缝边损失 L_edge）'
          ][st];
          G.remove(badge); L.dispose(badge); LABS = LABS.filter(x => x !== badge);
          badge = lab(txt, [0, 5.2, 0], { size: 23, border: 'rgba(245,158,11,0.9)' });
          G.add(badge);
        }

        cap(st === 0 ? '<b>① Part 刚体：</b>每个零件先整体平动与旋转，吃掉米级刚体位移'
          : st === 1 ? '<b>② Patch 刚体微调：</b>各分块可偏离整件刚体，且同零件相邻块做<b>平滑核滤波</b>消除块缝折角'
          : st === 2 ? '<b>③ 30 系数二次弯曲场：</b>每块在局部坐标预测平滑拉伸与起褶，构成主体塑性弯曲变形'
          : '<b>④ 0.1·h 节点残差 + 30× 边损失：</b>仅补毫米级锐利褶皱，跨缝边损失严防块边界撕裂（图 24 降变形误差 49.5%+33.6%）');
      }
    };
  }

  /* ==================== SCENE 7: LIIF 4-Patch Element Decoder & 30mm Connector ==================== */
  function s7(G) {
    G.add(L.grid(24, 12));
    // 2×2 neighboring patches (4 quadrants) of one part
    const centers = [[-3.2, -2.4], [3.2, -2.4], [-3.2, 2.4], [3.2, 2.4]];
    const patchCols = [0x2563eb, 0x0d9488, 0x7c3aed, 0xd97706];
    const subCells = [];
    centers.forEach(([cx, cz], pi) => {
      // Patch token pillar floating above center
      const tok = block(1.1, 1.35, 1.1, patchCols[pi], [cx, 3.0, cz], { opacity: 0.92 });
      G.add(tok, lab(pi === 0 ? '本块 Patch 0' : `邻块 Patch ${pi}`, [cx, 4.15, cz], { size: 19, scale: 0.010 }));
      // 4×3 element grid inside each patch
      for (let ix = 0; ix < 4; ix++) {
        for (let iz = 0; iz < 3; iz++) {
          const x = cx + (ix - 1.5) * 1.35;
          const z = cz + (iz - 1.0) * 1.35;
          const m = L.box(1.24, 0.22, 1.24, patchCols[pi], { edgeOpacity: 0.4 });
          m.position.set(x, 0.3, z);
          G.add(m);
          subCells.push({ m, x, z, pi });
        }
      }
    });

    // Query element near the 4-patch junction!
    const qPos = [-1.15, 0.55, -1.05];
    const qEl = block(1.3, 0.36, 1.3, COL.gold, qPos, { emissive: 0x553300 });
    G.add(qEl, lab('查询单元 e\n（贴近块缝与焊点）', [-6.4, 0.9, 3.2], { size: 19, scale: 0.0098, border: 'rgba(251,191,36,0.95)' }));

    // 4 LIIF query rays from e to the 4 patch tokens (thickness/opacity scaled by inverse distance)
    const rays = centers.map(([cx, cz], pi) => wirePipe(G, [qPos, [cx, 2.5, cz]], COL.cyan, { opacity: pi === 0 ? 0.95 : 0.72 }));
    const stLiif = stream(G, 6, COL.cyan, 0.14);

    // Spot weld connector within 30 mm of e!
    const weldPos = [-0.15, 1.1, -0.25];
    const weld = L.sphere(0.42, COL.stress, { emissive: 0x771111 });
    weld.position.copy(L.V(weldPos));
    const ring30 = L.torus(2.0, 0.05, COL.stress, { opacity: 0.75 });
    ring30.rotation.x = Math.PI / 2; ring30.position.set(weldPos[0], 0.45, weldPos[2]);
    const wRay = wirePipe(G, [qPos, weldPos], COL.stress);
    G.add(weld, ring30, wRay, lab('近邻焊点 (≤30 mm)\n交叉注意解析应力集中', [6.2, 1.3, 3.4], { size: 19, scale: 0.0098, border: 'rgba(239,68,68,0.9)' }));

    const cLow = new THREE.Color(0x1e3a8a), cMid = new THREE.Color(0xf59e0b), cHot = new THREE.Color(0xef4444);

    return {
      ctl: { label: '解码对比：', items: ['① 仅线性解码（有块缝）', '② 开启 LIIF 4 邻块平滑', '③ + 30mm 焊点应力集中'], p: k => [0.16, 0.56, 0.92][k] },
      update(p) {
        const wLiif = seg(p, 0.32, 0.62);
        const wWeld = seg(p, 0.66, 0.92);
        rays.forEach((r, i) => { r.visible = i === 0 || wLiif > 0.1; });
        wRay.visible = wWeld > 0.1; ring30.visible = wWeld > 0.1;
        stLiif([[centers[0][0], 2.5, centers[0][1]], qPos, [centers[1][0], 2.5, centers[1][1]], qPos, [centers[2][0], 2.5, centers[2][1]]], (p * 4) % 1, wLiif);

        // Color cells: Linear mode = sharp flat jump per patch; LIIF = smooth continuous field; +Weld = sharp hot spot around weld!
        subCells.forEach(c => {
          const flatVal = [0.22, 0.68, 0.45, 0.85][c.pi];
          const smoothVal = clamp(0.45 + 0.06 * c.x + 0.05 * c.z, 0.08, 0.85);
          const distW = Math.hypot(c.x - weldPos[0], c.z - weldPos[2]);
          const hot = wWeld * 0.65 * Math.exp(-distW * distW * 0.28);
          const v = clamp(L.lerp(flatVal, smoothVal, wLiif) + hot, 0, 1);
          if (v < 0.5) c.m.material.color.lerpColors(cLow, cMid, v * 2);
          else c.m.material.color.lerpColors(cMid, cHot, (v - 0.5) * 2);
        });

        cap(p < 0.32
          ? '<b>① 仅单块线性解码：</b>每个单元只读本块 token，相邻 Patch 边界出现明显应力/应变阶跃断层'
          : p < 0.66
            ? '<b>② LIIF 跨块解码：</b>查询单元按相对坐标读取<b>本块 + 最近 3 邻块</b>并按距离衰减加权，块缝瞬间抹平（塑性应变 −19%）'
            : '<b>③ + 30 mm 焊点读出：</b>单元再跨注意力读取 30 mm 内至多 2 个连接件，精准点亮焊点周边 von Mises 应力尖峰');
      }
    };
  }

  /* ==================== SCENE 8: Parameter Split (Table 5) & Ablations (Fig 24) ==================== */
  function s8(G) {
    G.add(L.grid(30, 15));
    // Left half: S / M / L stacked 3D bars showing Trunk vs Non-Trunk share (%)
    const models = [
      { id: 'S', tot: '29M', trunkPct: 37.6, nonPct: 62.4, x: -9.8 },
      { id: 'M', tot: '358M', trunkPct: 39.9, nonPct: 60.1, x: -6.8 },
      { id: 'L', tot: '1.48B', trunkPct: 62.2, nonPct: 37.8, x: -3.8 }
    ];
    const mBars = [];
    models.forEach(m => {
      const hT = (m.trunkPct / 100) * 6.4;
      const hN = (m.nonPct / 100) * 6.4;
      const bT = block(1.6, hT, 1.6, COL.trunk, [m.x, hT / 2, 0], { opacity: m.id === curSize ? 1 : 0.72 });
      const bN = block(1.6, hN, 1.6, COL.motion, [m.x, hT + hN / 2, 0], { opacity: m.id === curSize ? 1 : 0.72 });
      G.add(bT, bN);
      G.add(lab(`${m.id} (${m.tot})\n主干 ${m.trunkPct}%`, [m.x, 7.35, 0], { size: 19, border: m.id === curSize ? 'rgba(56,189,248,0.95)' : null }));
      mBars.push({ bT, bN, hT, hN });
    });
    G.add(lab('表 5 参数占比\n蓝=主干 Trunk · 橙=编解码/Part/连接件', [-6.8, -1.1, 1.8], { size: 20 }));

    // Right half: Fig 24 Ablation gains on Local Deformation (orange) & Plastic Strain (teal)
    const abls = [
      { n: '刚体偏置', def: 49.5, ps: 2.8, x: 1.5 },
      { n: '30×边损失', def: 33.6, ps: 2.6, x: 4.3 },
      { n: 'LIIF 4邻块', def: 17.3, ps: 19.0, x: 7.1 },
      { n: '测地分块', def: 5.0, ps: 0.4, x: 9.9 }
    ];
    const aBars = [];
    abls.forEach(a => {
      const hD = Math.max(0.15, (a.def / 55) * 6.4);
      const hP = Math.max(0.15, (a.ps / 55) * 6.4);
      const bD = block(0.92, hD, 1.1, COL.conn, [a.x - 0.52, hD / 2, 0]);
      const bP = block(0.92, hP, 1.1, COL.elem, [a.x + 0.52, hP / 2, 0]);
      G.add(bD, bP);
      G.add(lab(`${a.n}\n变形+${a.def}% / 应变+${a.ps}%`, [a.x, Math.max(hD, hP) + 1.0, 0], { size: 18 }));
      aBars.push({ bD, bP, hD, hP });
    });
    G.add(lab('图 24 完整模型相对消融误差降幅\n珊瑚=局部变形 · 青=塑性应变', [5.7, -1.1, 1.8], { size: 20 }));

    return {
      update(p) {
        const k = seg(p, 0.05, 0.65);
        mBars.forEach(b => {
          b.bT.scale.y = Math.max(0.01, k); b.bT.position.y = (b.hT * k) / 2;
          b.bN.scale.y = Math.max(0.01, k); b.bN.position.y = b.hT * k + (b.hN * k) / 2;
        });
        aBars.forEach(b => {
          b.bD.scale.y = Math.max(0.01, k); b.bD.position.y = (b.hD * k) / 2;
          b.bP.scale.y = Math.max(0.01, k); b.bP.position.y = (b.hP * k) / 2;
        });
        cap(p < 0.5
          ? '<b>表 5 参数结构：</b>S/M 规模下编解码与连接件占 <b>60%–62%</b>，到 L (1.48B) 主干占 62.2% 并触发通才反超专才'
          : '<b>图 24 核心收益：</b>刚体分解（变形 +49.5%）与 30× 边损失（+33.6%）保住褶皱保真，LIIF 把塑性应变再压 19%');
      }
    };
  }

  const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8];

  /* ---------- Player loop ---------- */
  let cur = 0, api = null, playing = !L.reduced(), t0 = 0, pNow = 0, tw = null;
  const HOLD = 1.8;
  const aspectFix = () => {
    const el = $('stage'), asp = (el.clientWidth || 1) / (el.clientHeight || 1);
    return Math.min(2.1, Math.max(1, 1.45 / asp));
  };
  function fly(th, ph, d, tg) {
    let dth = th - S.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth));
    d *= aspectFix();
    tw = { t0: performance.now(), from: [S.theta, S.phi, S.dist, S.target.clone()], to: [S.theta + dth, ph, d, new THREE.Vector3(...tg)] };
    refDist = d;
  }
  function setPlay(on) {
    playing = on;
    $('play').textContent = on ? '❚❚ 暂停' : '▶ 播放';
    $('play').setAttribute('aria-label', on ? '暂停' : '播放');
  }
  function go(i, p0 = 0, keepCam = false) {
    const SC = getScenes();
    cur = (i + SC.length) % SC.length;
    showInfo(cur);
    if (!S) return;
    L.clear(root); LABS = []; PICKS = []; lastCap = null;
    const sc = SC[cur];
    if (!keepCam) { fly(...sc.cam); refDist = sc.cam[2] * aspectFix(); }
    const G = new THREE.Group(); root.add(G);
    api = BUILD[cur](G);
    const box = $('ctl');
    if (api.ctl) {
      box.hidden = false;
      box.innerHTML = `<span>${api.ctl.label}</span>` + api.ctl.items.map((t, k) => `<button type="button" data-k="${k}" aria-pressed="false">${t}</button>`).join('');
    } else {
      box.hidden = true; box.innerHTML = '';
    }
    pNow = p0; t0 = performance.now() - p0 * sc.dur * 1000;
    api.update(pNow);
    $('scrub').value = Math.round(pNow * 1000);
  }

  buildNav();
  sizeBtns.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sz === curSize)));

  if (S) {
    S.onTick(() => {
      const SC = getScenes();
      if (playing && api) {
        const sc = SC[cur], el = (performance.now() - t0) / 1000;
        if (el > sc.dur + HOLD) { t0 = performance.now(); pNow = 0; }
        else pNow = Math.min(1, el / sc.dur);
        api.update(pNow);
        $('scrub').value = Math.round(pNow * 1000);
      }
      if (tw) {
        const k = L.reduced() ? 1 : Math.min(1, (performance.now() - tw.t0) / 850);
        const e = L.ease(k), [a, b] = [tw.from, tw.to];
        S.setView(L.lerp(a[0], b[0], e), L.lerp(a[1], b[1], e), L.lerp(a[2], b[2], e), a[3].clone().lerp(b[3], e).toArray());
        if (k >= 1) tw = null;
      }
      const f = clamp(S.dist / refDist, 0.62, 1.55);
      for (const sp of LABS) sp.scale.copy(sp.userData.s0).multiplyScalar(f);
    });
    S.onClick(() => PICKS, hit => {
      if (!hit) return;
      let o = hit.object;
      while (o && o.userData?.go == null) o = o.parent;
      if (o && o.userData?.go != null) go(o.userData.go);
    });
    S.onHover(() => PICKS, hit => { $('stage').style.cursor = hit ? 'pointer' : ''; });
  }

  sizeBtns.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    curSize = b.dataset.sz;
    sizeBtns.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    buildNav();
    go(cur, pNow, true);
  });
  $('ctl').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !api?.ctl) return;
    setPlay(false);
    $('ctl').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    pNow = api.ctl.p(+b.dataset.k);
    api.update(pNow);
    $('scrub').value = Math.round(pNow * 1000);
  });
  $('play').onclick = () => {
    if (!playing) t0 = performance.now() - pNow * getScenes()[cur].dur * 1000;
    setPlay(!playing);
  };
  $('scrub').oninput = e => { setPlay(false); pNow = e.target.value / 1000; if (api) api.update(pNow); };
  $('prev').onclick = () => go(cur - 1);
  $('next').onclick = () => go(cur + 1);
  btns.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });
  stepsEl.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    go(+b.dataset.i);
    if (!document.body.classList.contains('embed')) $('stage').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' && e.key !== ' ') return;
    if (e.key === 'ArrowRight') go(cur + 1);
    else if (e.key === 'ArrowLeft') go(cur - 1);
    else if (e.key === ' ') { e.preventDefault(); $('play').click(); }
  });

  const s0 = clamp((parseInt(qs.get('scene'), 10) || 1) - 1, 0, BUILD.length - 1);
  const pq = qs.get('p');
  setPlay(playing && pq == null);
  go(s0, pq != null ? clamp(parseFloat(pq) || 0, 0, 1) : (L.reduced() ? 0.85 : 0.25));
})();
