// 絕亞 P3：時停、一運（時空潛行陣列）、二運（次元斷絕陣列）
// 打法：一運照 Tuufless 的圖解（ffxiv.tuufless.com/elemental/tea/03_alex_prime）、範圍對照 BossMod；時停照繁中服魚子醬的野隊打法（BV1hT411R7RF），二運是 34 固定（youtube 3wtfeXognIY）。
// 秒數照公開時間軸（cactbot）並對過繁中服實戰錄影（youtube Otsh-H4K2Kg、-qZuKaJswd8、szQ-iL2zLSk），範圍大小和場地上的位置是照攻略俯視圖估的。
'use strict';
window.TEA_P3 = api => {
  // ===== 估計值：範圍大小（CFG）和時間（T，秒，各階段從 0 起算） =====
  const CFG = {...api.CFG,
    // 時停：近線最遠、遠線最近、飛機順劈與噴火的半角
    NEAR_MAX: 11, FAR_MIN: 30, STASIS_CLEAVE_HALF: 38, CLEAVE_LEN: 40,
    // 時停解鎖後兩王一刀一刀依序放（cactbot：505.1／506.1／507.2 阿爾法劍、505.2／507.4 大火炎放射，讀條起點 500）
    SWORDS: [0, 1, 2.1], FLARES: [0.1, 2.3],
    // 一運：綠球爆炸、結晶半徑、結晶間距、真心碰得到的偏移、結晶爆炸安全距離、噴火半角與長度、集團罪分攤、十字半寬、順劈半角
    ORB_R: 6, YELLOW_R: 5, YELLOW_GAP: 10, HEART_REACH: 7.5, CRY_SAFE: 13, FLARE_HALF: 45, FLARE_LEN: 34, STACK_R: 5, CROSS_HW: 8, SWORD_HALF: 45,
    // 二運：藍泉半徑（三次判定依序縮小，照 BossMod）、末世宣言半角與長度、奇數劍半角與長度、衝鋒半寬、面向容許角度、淨化射線分攤
    PUD: [8, 6, 3], APOC_HALF: 36, APOC_LEN: 31, DICE_HALF: 45, DICE_LEN: 16, CHARGE_HW: 2.5, FACE_OK: 55, RAY_R: 6,
  };
  const T = {
    stasis: {STOP: 9.4, LINK: 12.5, CLEAVE: 14.5, RELEASE: 18.6, END: 20},
    inception: {
      SPAWN: 9.5, TETHER: 11.5, ORB_MOVE: 15.6, LINE_OFF: 21.5, CIRCLE_SHOW: 19.5, CIRCLE: 24.3, ORB: 26.3, HEART: 24.9, PROX: 30.9,
      FLARE: [36.8, 38.9, 41.0], DEBUFF: 42.3, JUDGE: 55, PLANE: 55.5, SWORD: [61.4, 62.5, 63.6], JUMP: 64.8, END: 67,
    },
    wormhole: {
      VANISH: 8, NUM: 16.3, PUDDLE: 20.4, CHAKRAM: 17, SPREAD: 19.5, CHAKRAM_HIT: 25, JUMP: 26.5,
      DICE: [26.5, 28, 30.8, 32.3, 35.1, 36.4, 39.2, 40.7], APOC: 28.9, APOC_ON: 30.5, APOC_OFF: 31.2,
      TOWER: [30.9, 35, 39.3], CROSS: 33.7, STACK: 46.1, ENUM: 44.5, ENUM_HIT: 49.3, END: 53,
    },
  };
  const {ROLES, TH, DPS, actors: A, THREE, scene, flash, fail, wipe, at, alive, within, prop, drop, at2, circle, groundMesh, coneGeo,
    angOf, angDiff, dist, P, shuffle, pick, polar, segDist, bj, cc, al, auto} = api;
  const R = CFG.R, D2R = Math.PI / 180;
  const S = () => api.S;
  const F = (x, z) => P(x * R, z * R); // 場地半徑的比例：x 向東、z 向南
  const rot = (p, deg) => deg ? polar(angOf(p.x, p.z) / D2R + deg, Math.hypot(p.x, p.z)) : P(p.x, p.z);
  const put = (b, p, face) => { b.x = p.x; b.z = p.z; b.g.visible = true; if (face !== undefined) b.face = face; };
  const look = (from, to) => angOf(to.x - from.x, to.z - from.z);
  const cone = (from, dir, half, len, col, life = 0.9) => flash(coneGeo(len, half), col, from.x, from.z, dir, life, 0.55);
  const inCone = (p, from, dir, half, len) => { const dx = p.x - from.x, dz = p.z - from.z; return Math.hypot(dx, dz) < len && angDiff(angOf(dx, dz), dir) < half * D2R; };
  const nearest = (from, n) => alive().slice().sort((a, b) => dist(A[a], from) - dist(A[b], from)).slice(0, n);
  const pathAt = (list, t) => { let v = list[0][1]; for (const [k, q] of list) if (t >= k) v = q; return v; };
  const TANK = r => r === 'MT' || r === 'ST';
  const armed = r => (auto() || r !== api.myRole) || S().armsT > 0;
  // 對一群人各打一個扇形，每個扇形只能打到自己的目標
  function cleaves(from, targets, half, what, col = 0xffd060) {
    for (const r of targets) {
      const dir = look(from, A[r]);
      cone(from, dir, half, CFG.CLEAVE_LEN, col);
      for (const o of alive()) if (o !== r && inCone(A[o], from, dir, half, CFG.CLEAVE_LEN)) fail(o, `被打 ${r} 的${what}掃到`);
    }
  }
  const P3ENEMY = [['al', '至尊亞歷山大'], ['cc', '巡航驅逐者'], ['bj', '正義號']];

  // ===================== 時停 =====================
  // 0 秒讀條「時間停止」，10 秒停住，之後依序判定點名、飛機順劈和噴火，最後解除
  const {STOP, LINK, CLEAVE, RELEASE} = T.stasis;
  const stasis = {
    id: 'p3a', label: 'P3 時停', strat: '腦死固定位（魚子醬）', floor: 'p3', end: T.stasis.END,
    segs: [[0, '看 BOSS 就位'], [STOP, '時停判定']],
    enemies: P3ENEMY, casts: [[0, STOP, '時間停止', 'al']],
    setup() {
      const kinds = ['near', 'far', 'bolt', 'none'], a = shuffle(kinds), b = shuffle(kinds);
      const tag = Object.fromEntries([...TH.map((r, i) => [r, a[i]]), ...DPS.map((r, i) => [r, b[i]])]);
      return {tag, ccSide: Math.random() < 0.5 ? -1 : 1}; // 飛機在左（-1）或右（1），正義號在另一邊
    },
    home(r) { const i = ROLES.indexOf(r); return P((i - 3.5) * 1.4, 7); },
    spot(r) {
      const s = S(), k = s.tag[r], th = TH.includes(r), up = th ? -1 : 1;
      if (k === 'near') return F(0.36, th ? -0.25 : 0.2);
      if (k === 'none') return F(-0.36, th ? -0.25 : 0.2);
      if (k === 'far') { const side = th ? -1 : 1; return F(side * (s.ccSide === side ? 0.8 : 0.965), 0); }
      const jSide = -s.ccSide; // 電：貼正義號那一側的場邊
      return F(jSide * 0.95, up * 0.17);
    },
    plan(r, t) { return {pos: t < 1.2 ? this.home(r) : this.spot(r)}; },
    todo(r, t) {
      const s = S(), k = s.tag[r], th = TH.includes(r), j = s.ccSide < 0 ? '右' : '左';
      if (t >= STOP) return '時間停止中';
      return {near: `近線：到右邊 BOSS ${th ? '上' : '下'}方`, none: `沒點名：到左邊 BOSS ${th ? '上' : '下'}方引導`,
        far: `遠線：到${th ? '左' : '右'}側場邊（那邊是飛機就稍微往內）`, bolt: `電：貼正義號那側（${j}）場邊`}[k];
    },
    marks(r) {
      const s = S(), k = s.tag[r], left = Math.max(0, LINK - Math.min(s.t, STOP));
      if (s.t < 1 || k === 'none' || s.t >= LINK) return [];
      const m = {near: ['compel_near', '強制接近命令（近線）'], far: ['compel_far', '接觸禁止命令（遠線）'], bolt: ['aggravated', '加重罪（電）']}[k];
      return [{img: m[0], title: m[1], s: left}];
    },
    update() {
      const s = S(), cs = s.ccSide;
      s.frozen = s.t >= STOP && s.t < RELEASE;
      put(al, F(0, -1.12), Math.PI);
      if (s.t >= 0.5) { put(cc, F(cs * 0.33, -0.02), cs < 0 ? Math.PI / 2 : -Math.PI / 2); put(bj, F(-cs * 0.33, -0.02), cs < 0 ? -Math.PI / 2 : Math.PI / 2); }
      const pair = k => ROLES.filter(r => s.tag[r] === k);
      // 近線、遠線兩人之間的連線，判定完就消失
      for (const [k, col] of [['near', 0x49c8ff], ['far', 0xff4a70]]) {
        const [a, b] = pair(k);
        if (s.t >= 1 && s.t < LINK + 0.8) api.line(k, A[a], A[b], col); else drop(k);
      }
      at('link', LINK, () => {
        const near = pair('near'), far = pair('far');
        for (const r of near) if (dist(A[near[0]], A[near[1]]) > CFG.NEAR_MAX) fail(r, '近線距離太遠');
        for (const r of far) if (dist(A[far[0]], A[far[1]]) < CFG.FAR_MIN) fail(r, '遠線距離太近');
        for (const r of pair('bolt')) flash(new THREE.CircleGeometry(1.2, 24), 0xff6040, A[r].x, A[r].z, 0, 1);
      });
      // 飛機由近到遠砍最近的三人、正義號噴最近的兩人；目標在第一下時決定
      at('aim', CLEAVE, () => { s.three = nearest(cc, 3); s.two = nearest(bj, 2); });
      CFG.SWORDS.forEach((dt, i) => at('sword' + i, CLEAVE + dt, () => cleaves(cc, [s.three[i]], CFG.STASIS_CLEAVE_HALF, '阿爾法劍')));
      CFG.FLARES.forEach((dt, i) => at('flare' + i, CLEAVE + dt, () => cleaves(bj, [s.two[i]], CFG.STASIS_CLEAVE_HALF, '大火炎放射', 0xff6020)));
    },
    summary() {
      const s = S(), who = k => ROLES.filter(r => s.tag[r] === k).join('＋');
      return `本次：飛機在${s.ccSide < 0 ? '左' : '右'}、近線 ${who('near')}、遠線 ${who('far')}、電 ${who('bolt')}`;
    },
    guide: `<h3>時停（站好就不能動）</h3><ul>
<li>亞歷山大讀條「時間停止」前半，飛機和正義號會出現在場中左右（左右隨機），同時給坦補、DPS 各一組點名：近線、遠線、電、沒點名</li>
<li>判定時：近線兩人要靠近、遠線兩人要拉開、電不能和其他傷害重疊；飛機對最近三人各打一個扇形，正義號對最近兩人噴火</li></ul>
<h3>站位（面向 A 點看左右）</h3><ul>
<li>近線：右邊 BOSS 的上方（坦補）／下方（DPS）</li>
<li>沒點名：左邊 BOSS 的上方（坦補）／下方（DPS）</li>
<li>遠線：坦補左側場邊、DPS 右側場邊；那一側是飛機就稍微往內站（約紅點內），引導第三刀</li>
<li>電：貼正義號那一側的場邊</li></ul>`,
  };

  // ===================== 一運 =====================
  // 0 秒讀條「時空潛行陣列」（劍與超級跳的判定點在錄影裡沒認準）。亞歷山大出現在某個正點，以下「上下左右」都是面向它看
  const I = T.inception;
  const SPOTS = [[-0.28, 0.33], [0.28, 0.33], [-0.28, 0.87], [0.28, 0.87]]; // 四個結晶的固定位置（正方形，在亞歷山大對面）
  // 以下座標：面向亞歷山大，x 向右、z 向後（亞歷山大在 -z）。綠球出現的位置：一側偏上兩顆、另一側偏下兩顆，順序是[左上側, 左下側, 右上側, 右下側]
  const ORBS = up => up < 0 ? [[-0.70, -0.39], [-0.81, -0.05], [0.81, 0.09], [0.70, 0.42]] : [[-0.81, 0.09], [-0.70, 0.42], [0.70, -0.39], [0.81, -0.05]];
  const RED = side => [side * 0.65, -0.65];        // 亞歷山大兩側的紅點
  const NEAR = side => [side * 0.50, -0.735];      // 紅點往上一格
  const SIDE = side => [side * 0.91, 0];           // 正左／正右
  const G = (x, z, d) => rot(F(x, z), d);
  // 噴火每一下都點當下最近的人：兩坦輪流靠近、吃完退開，最後人群靠近（正義號在左右的 b 側）
  const FLARE_AT = {MT: [[0.92, 0.29], [0.78, 0.58], [0.78, 0.58]], ST: [[0.58, 0.02], [0.74, 0], [0.50, 0.45]]};
  // 電腦隊友看到預兆（或上一下判定）後，過一下才起步，而且用走的不開疾跑
  const REACT = 0.6;
  // 愛心（永遠面向鏡頭）
  function heart(col) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.beginPath(); g.moveTo(64, 116);
    g.bezierCurveTo(-18, 62, 16, -4, 64, 34); g.bezierCurveTo(112, -4, 146, 62, 64, 116);
    g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke();
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), depthWrite: false}));
    sp.scale.set(4.5, 4.5, 1); sp.position.y = 2.5;
    const o = new THREE.Group(); o.add(sp); scene.add(o); return o;
  }
  const inception = {
    id: 'p3b', label: 'P3 一運（時空潛行陣列）', strat: 'Tuufless 打法', floor: 'p3', end: I.END,
    segs: [[0, '拉線與結晶'], [I.PROX + 0.2, '噴火'], [I.DEBUFF, '後半點名'], [I.PLANE, '順劈與超級跳']],
    enemies: P3ENEMY,
    casts: [[0, 4.5, '時空潛行陣列', 'al'], [15.5, 3, '審判結晶', 'al'], [42.2, 5, '時空潛行', 'al'], [60.9, 4, '超級跳躍', 'bj']],
    setup() {
      const all = shuffle(ROLES), tether = all.slice(0, 4), circ = all.slice(4);
      const stackD = pick(DPS), rest = shuffle(DPS.filter(r => r !== stackD)), farD = rest[0], bolts = rest.slice(1, 3);
      const farT = pick(['MT', 'ST']);
      const turn = () => (Math.random() * 4 | 0) * 90;
      return {dir: turn(), ref: turn(), bjd: turn(), bjs: Math.random() < 0.5 ? -1 : 1, up: Math.random() < 0.5 ? -1 : 1,
        tether, circ, stackD, farD, farT, bolts, spotOf: {}, orbHit: {}, burnt: {}};
    },
    home(r) { const i = ROLES.indexOf(r); return P((i - 3.5) * 1.3, 3); },
    // 結晶位置先到先得：玩家站到哪個點，電腦補剩下的
    spots() {
      const s = S(), me = api.myRole, taken = {};
      if (s.circ.includes(me) && !auto()) {
        const i = SPOTS.findIndex(q => dist(A[me], G(q[0], q[1], s.dir)) < 2.6);
        if (i >= 0 && s.t < I.CIRCLE - 1.5) s.spotOf[me] = i;
        if (s.spotOf[me] !== undefined) taken[me] = s.spotOf[me];
      }
      const free = [0, 1, 2, 3].filter(i => !Object.values(taken).includes(i));
      for (const r of s.circ) if (taken[r] === undefined) taken[r] = free.shift();
      return taken;
    },
    // 拉線：左邊的球往右拉、右邊的球往左拉；同一側兩顆裡，靠亞歷山大那顆的人之後往下走到正側邊
    pull(i) { const side = i < 2 ? 1 : -1; return {side, down: i % 2 === 0, end: i % 2 === 0 ? SIDE(side) : NEAR(side)}; },
    plan(r, t) { return {...this.route(r, t), walk: true}; },
    route(r, t) {
      const s = S(), d = s.dir, ti = s.tether.indexOf(r), b = s.bjs;
      if (t < I.SPAWN) return {pos: this.home(r)};
      const party = G(b * 0.56, -0.66, d); // 人群：亞歷山大側、靠正義號那邊
      if (t < I.PROX + REACT) {
        if (ti >= 0) {
          const p = this.pull(ti);
          if (t < I.TETHER + REACT) return {pos: this.home(r)};
          if (t < I.ORB_MOVE + REACT) return {pos: G(...RED(p.side), d)};
          return {pos: t < I.ORB + REACT ? G(...p.end, d) : party};
        }
        if (t < I.CIRCLE_SHOW + REACT) return {pos: G((s.circ.indexOf(r) - 1.5) * 0.08, 0.6, d)}; // 先退到後半場，不擋綠球
        const q = SPOTS[this.spots()[r]];
        return {pos: t < I.CIRCLE + REACT ? G(q[0], q[1], d) : party};
      }
      if (t < I.DEBUFF + 1) {
        const k = t < I.FLARE[0] + 0.4 ? 0 : t < I.FLARE[1] + 0.4 ? 1 : 2, q = FLARE_AT[r];
        if (q) return {pos: G(b * q[k][0], q[k][1], d)};
        return {pos: k < 2 ? party : G(b * 0.74, -0.30, d)};
      }
      const e = s.ref; // 後半面向亞歷山大分左右
      if (t < I.JUDGE + 1.2) {
        const left = TANK(r) || r === s.stackD, i = (left ? ['MT', 'ST', s.stackD] : ROLES.filter(o => !TANK(o) && o !== s.stackD)).indexOf(r);
        return {pos: G(left ? -0.92 : 0.9, left ? 0.08 + (i - 1) * 0.06 : -0.08 + (i - 2) * 0.07, e)};
      }
      // 順劈與超級跳：以正義號在左為基準（bjd 轉到實際方向）
      const H = (x, z) => G(x, z, s.bjd);
      if (r === 'ST') return {pos: H(0.9, 0)};
      if (r === 'H1') return {pos: H(0, -0.17)};
      if (r === 'H2') return {pos: H(0, 0.17)};
      if (r === s.farD) return {pos: H(-0.18, 0)};
      return {pos: t < I.SWORD[1] + 0.3 ? H(0.5, 0) : H(0, 0.42)};
    },
    todo(r, t) {
      const s = S(), ti = s.tether.indexOf(r);
      if (t < I.SPAWN) return '等亞歷山大出現，面向它分左右';
      if (t < I.PROX + 0.2) {
        if (ti >= 0) {
          const p = this.pull(ti), side = p.side > 0 ? '右' : '左';
          if (t < I.ORB_MOVE + 0.5) return `拉線：到亞歷山大${side}邊的紅點等綠球移動`;
          if (t < I.ORB + 0.3) return p.down ? `往下走到正${side}邊（別往亞歷山大對面走）` : '紅點往上一格，等球撞到自己';
          return '往人群集合（亞歷山大側、靠正義號）';
        }
        return t < I.CIRCLE + 0.3 ? '結晶：到亞歷山大對面的正方形四個位置之一，圈不能重疊' : '放完往亞歷山大側靠正義號的人群跑';
      }
      if (t < I.DEBUFF) {
        const k = t < I.FLARE[0] ? 0 : t < I.FLARE[1] ? 1 : 2;
        if (r === 'MT') return ['噴火第一下：你要離正義號最近', '吃完退開，讓 ST 靠近', '留在遠處，第三下給人群'][k];
        if (r === 'ST') return ['噴火第一下給 MT：先站遠一點', '噴火第二下：上前，你要最近', '吃完退開，讓人群靠近'][k];
        return ['噴火第一下給 MT：待在遠處', '噴火第二下給 ST：待在遠處', '噴火第三下：人群一起靠近正義號'][k];
      }
      if (t < I.JUDGE + 0.3) return TANK(r) ? '左側貼邊（面向亞歷山大），和集團罪分攤' : r === s.stackD ? '集團罪：左側和雙 T 分攤' : '右側貼邊';
      if (r === 'ST') return '到正義號對面場邊，站最遠引超級跳';
      if (r === 'H1' || r === 'H2') return `站在巡航${r === 'H1' ? '北' : '南'}側引導順劈`;
      if (r === s.farD) return '站在巡航靠正義號那側引導順劈';
      return t < I.SWORD[1] + 0.1 ? '站在巡航和 ST 之間' : '往南躲超級跳';
    },
    marks(r) {
      const s = S(), t = s.t;
      if (t < I.DEBUFF || t >= I.JUDGE) return [];
      const left = I.JUDGE - t, out = [];
      if (r === s.stackD) out.push({img: 'shared_sentence', title: '集團罪（分攤）', s: left});
      if (r === s.farD || r === s.farT) out.push({img: 'compel_far', title: '接觸禁止命令（遠線）', s: left});
      if (s.bolts.includes(r)) out.push({img: 'aggravated', title: '加重罪（電）', s: left});
      return out;
    },
    update() {
      const s = S(), d = s.dir, t = s.t, b = s.bjs;
      if (t < 2) put(al, F(0, -0.25), Math.PI);
      else if (t >= I.SPAWN && t < I.DEBUFF) put(al, G(0, -1.12, d), look(G(0, -1.12, d), P(0, 0)));
      else al.g.visible = false;
      if (t >= I.SPAWN && t < I.DEBUFF) { put(bj, G(b * 1.08, 0, d), look(G(b, 0, d), P(0, 0))); put(cc, G(-b * 1.1, 0, d), look(G(-b, 0, d), P(0, 0))); }
      // 綠球和連線
      if (t >= I.TETHER && t < I.ORB + 3) s.tether.forEach((r, i) => {
        if (s.orbHit[i]) return;
        const from = G(...ORBS(s.up)[i], d), k = Math.max(0, Math.min(1, (t - I.ORB_MOVE) / (I.ORB - I.ORB_MOVE)));
        const p = P(from.x + (A[r].x - from.x) * k, from.z + (A[r].z - from.z) * k);
        at2(prop('orb' + i, () => api.orb(1.1, 0x49e8b0)), p);
        if (t < I.LINE_OFF) api.line('tether' + i, from, A[r], 0x7be34a); else drop('tether' + i);
        if (k > 0 && k < 1) for (const o of s.circ) if (!s.dead[o] && dist(A[o], p) < 1.6) fail(o, '被移動中的綠球撞到');
        if (k >= 1) {
          s.orbHit[i] = true; drop('orb' + i); flash(new THREE.CircleGeometry(CFG.ORB_R, 40), 0x49e8b0, A[r].x, A[r].z, 0, 1);
          for (const o of within(A[r], CFG.ORB_R)) if (o !== r) fail(o, `被拉給 ${r} 的綠球炸到`);
        }
      });
      // 結晶
      if (t >= I.CIRCLE_SHOW && t < I.CIRCLE) s.circ.forEach((r, i) => at2(prop('yc' + i, () => circle(CFG.YELLOW_R, 0xffc040, 0.35)), A[r]));
      at('circle', I.CIRCLE, () => {
        const ps = s.circ.map(r => P(A[r].x, A[r].z));
        s.crystals = ps;
        s.circ.forEach((r, i) => { drop('yc' + i); at2(prop('cry' + i, () => circle(CFG.YELLOW_R, 0x8a40e0, 0.5)), ps[i]); });
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (dist(ps[i], ps[j]) < CFG.YELLOW_GAP - 0.4) {
          flash(new THREE.CircleGeometry(R * 1.3, 64), 0xc060ff, 0, 0, 0, 1.6, 0.8);
          wipe(`${s.circ[i]} 和 ${s.circ[j]} 的紫圈重疊，大爆炸 → 全滅`);
        }
        ps.forEach((p, i) => { const q = rot(p, -d); if (Math.abs(q.x) > CFG.HEART_REACH || q.z < 0) wipe(`${s.circ[i]} 的結晶放得太偏，真心碰不到 → 全滅`); });
      });
      // 真心：從亞歷山大對面出現，穿過四個結晶
      if (t >= I.HEART && t < I.DEBUFF - 1) {
        const k = Math.min(1, (t - I.HEART) / (I.PROX - I.HEART));
        at2(prop(t < I.PROX ? 'heart' : 'heart2', () => heart(t < I.PROX ? '#ff6fb4' : '#ffcc30')), G(0, 1 - 0.65 * k, d));
      }
      at('prox', I.PROX, () => {
        drop('heart');
        for (const p of s.crystals || []) flash(new THREE.RingGeometry(1, CFG.CRY_SAFE, 48), 0xb070ff, p.x, p.z, 0, 0.8, 0.35);
        for (const r of alive()) if ((s.crystals || []).some(p => dist(A[r], p) < CFG.CRY_SAFE)) fail(r, '結晶爆炸時離太近（要到亞歷山大那半場）');
        [0, 1, 2, 3].forEach(i => drop('cry' + i));
      });
      // 大火炎放射：每一下都點當下最近的人
      I.FLARE.forEach((ft, i) => at('flare' + i, ft, () => {
        const who = nearest(bj, 1)[0]; if (!who) return;
        const dir = look(bj, A[who]); cone(bj, dir, CFG.FLARE_HALF, CFG.FLARE_LEN, 0xff6020);
        const hit = alive().filter(o => o === who || inCone(A[o], bj, dir, CFG.FLARE_HALF, CFG.FLARE_LEN));
        if (i < 2) {
          if (!TANK(who)) fail(who, `第 ${i + 1} 下噴火要由坦克吃`);
          for (const o of hit) if (o !== who) fail(o, '被坦克的大火炎放射燒到');
        } else if (TANK(who)) fail(who, '第三下噴火要給人群');
        for (const o of hit) { if (s.burnt[o]) fail(o, '噴火吃了第二次'); s.burnt[o] = true; }
      }));
      at('heartoff', I.DEBUFF, () => drop('heart2'));
      if (t >= I.DEBUFF && t < I.JUDGE + 1) {
        const from = G(0, -0.98, s.ref);
        at2(prop('heart3', () => heart('#ffcc30')), from);
        if (t >= I.DEBUFF + 6) put(al, G(0, -1.12, s.ref), look(G(0, -1, s.ref), P(0, 0)));
      } else drop('heart3');
      if (t >= I.DEBUFF && t < I.JUDGE + 0.8) api.line('farline', A[s.farT], A[s.farD], 0xff4a70); else drop('farline');
      at('judge', I.JUDGE, () => {
        const e = s.ref, q = p => rot(p, -e);
        const hit = within(A[s.stackD], CFG.STACK_R);
        flash(new THREE.CircleGeometry(CFG.STACK_R, 40), 0x3fd0c0, A[s.stackD].x, A[s.stackD].z);
        if (hit.length < 3) wipe(`集團罪只有 ${hit.length} 人分攤 → 全滅`);
        if (dist(A[s.farD], A[s.farT]) < CFG.FAR_MIN) { fail(s.farD, '遠線距離太近'); fail(s.farT, '遠線距離太近'); }
        api.cross(G(0, -1, e), e * D2R, CFG.CROSS_HW);
        for (const r of alive()) { const p = q(A[r]); if (Math.abs(p.x) < CFG.CROSS_HW || p.z < -R + CFG.CROSS_HW) fail(r, '吃到亞歷山大的十字聖禮'); }
        for (const r of s.bolts) flash(new THREE.CircleGeometry(1.2, 24), 0xff6040, A[r].x, A[r].z, 0, 1);
      });
      if (t >= I.JUDGE + 0.5) { put(cc, P(0, 0), look(P(0, 0), G(-1, 0, s.bjd))); if (t < I.JUMP) put(bj, G(-1.05, 0, s.bjd), look(G(-1, 0, s.bjd), P(0, 0))); }
      // 阿爾法劍：點最近三人，藍線 DPS → 南 → 北依序砍
      at('aimsword', I.SWORD[0], () => { const three = nearest(cc, 3), rank = r => r === s.farD ? 0 : A[r] && rot(A[r], -s.bjd).z > 0 ? 1 : 2; s.three = three.sort((x, y) => rank(x) - rank(y)); });
      I.SWORD.forEach((st, i) => at('sword' + i, st, () => { if (s.three[i]) cleaves(cc, [s.three[i]], CFG.SWORD_HALF, '阿爾法劍'); }));
      at('jump', I.JUMP, () => {
        const far = nearest(bj, 8).pop(); if (!far) return;
        const p = P(A[far].x, A[far].z); flash(new THREE.CircleGeometry(CFG.JUMP_R, 48), 0xff5030, p.x, p.z, 0, 1.2); put(bj, p);
        if (!TANK(far)) fail(far, '超級跳引到自己（要讓 ST 站最遠）');
        for (const o of within(p, CFG.JUMP_R)) if (o !== far) fail(o, '被超級跳躍波及');
      });
    },
    summary() {
      const s = S();
      return `本次：拉線 ${s.tether.join('／')}、結晶 ${s.circ.join('／')}、集團罪 ${s.stackD}、遠線 ${s.farT}＋${s.farD}、電 ${s.bolts.join('／')}`;
    },
    guide: `<h3>拉線與結晶（面向亞歷山大看左右；正義號、飛機在哪一側是隨機的）</h3><ul>
<li>拉線四人：一律先到球對面那側、亞歷山大旁的紅點等。綠球開始移動後，同一側兩人中靠亞歷山大那顆球的人往下走到正側邊，另一人在紅點往上一格；不要往亞歷山大對面走，綠球會撞到放結晶的人</li>
<li>結晶四人：在亞歷山大對面排成正方形（先到先得），圈不能重疊，也不能太偏（真心要碰得到）；放完往亞歷山大那半場跑</li></ul>
<h3>噴火</h3><ul><li>正義號每一下都點當下最近的人，共三下：MT 先靠近吃第一下後退開，ST 上前吃第二下後退開，最後人群一起靠近吃第三下。兩下坦克的扇形只能打到自己，每人只能吃一次</li></ul>
<h3>後半（面向亞歷山大）</h3><ul>
<li>雙 T 和集團罪 DPS 左側貼邊分攤，其餘（雙補、遠線、電）右側貼邊</li>
<li>飛機在場中：雙補在南北、藍線 DPS 靠正義號那側引導三刀；ST 站正義號對面場邊引超級跳；其他人先在飛機和 ST 之間，南邊那刀砍完往南躲</li></ul>`,
  };

  // ===================== 二運 =====================
  // 亞歷山大固定在南（C 點外）。飛機和正義號在北側左右。奇數走西、偶數走東
  const W = T.wormhole;
  // 懺悔之間（藍泉）西、東各一個：靠正義號對面那一側偏下（正義號在東北時西高東低，西北時左右鏡射）
  const pudAt = j => [F(-0.53, -0.23 * j), F(0.53, 0.23 * j)];
  const DICE_AT = {1: [-0.65, -0.65], 2: [0.65, -0.65], 3: [-0.62, 0.62], 4: [0.62, 0.62]};
  function lane(n, j) { // 編號 n 的移動路線 [[秒, 位置]]；j：正義號在東北 1、西北 -1
    const side = n % 2 ? -1 : 1, mid = F(side * 0.94, 0), pud = pudAt(j)[n % 2 ? 0 : 1], center = P(side * 1.2, n > 4 ? 1.2 : -1.2);
    // 超級跳落點（末世宣言從那裡朝場中掃）：第一次藍泉要站在泉內遠離扇形的那一側
    const land = F(-0.59 * j, 0.59), soak1 = (() => {
      const l = Math.hypot(land.x, land.z), ax = -land.x / l, az = -land.z / l;
      const k = Math.sign(ax * (pud.z - land.z) - az * (pud.x - land.x)) * 7;
      return P(pud.x - az * k, pud.z + ax * k);
    })();
    const early = {5: F(-0.83, -0.46), 6: F(0.83, -0.46), 7: F(-0.91, -0.31), 8: F(0.91, -0.31)};
    const L = [[0, center]];
    const add = (t, p) => L.push([t, p]);
    if (n <= 2) {
      add(W.SPREAD, F(...DICE_AT[n]));
      add(W.DICE[1] + 0.2, mid);
      add(W.APOC + 6.6, pud);
    } else if (n <= 4) {
      const [x, z] = DICE_AT[n];
      add(W.SPREAD, F(x * 0.96, z * 0.96));
      add(W.JUMP + 0.1, F(x * 1.09, z * 1.09));
      add(W.DICE[3] + 0.2, F(side * 0.93, 0.18));
    } else if (n <= 6) {
      add(W.SPREAD, early[n]);
      add(W.CHAKRAM_HIT + 0.3, mid);
      add(W.CHAKRAM_HIT + 3.4, soak1);
      add(W.TOWER[0] + 0.2, F(side * 0.65, -0.65));
    } else {
      add(W.SPREAD, early[n]);
      add(W.CHAKRAM_HIT + 0.3, mid);
      add(W.TOWER[0] + 1.3, pud);
      add(W.TOWER[1] + 0.2, F(side * 0.63, 0.63));
    }
    add(W.DICE[7] + 0.4, P(side * 0.6, n > 4 ? 0.6 : -0.6));
    return L;
  }
  const wormhole = {
    id: 'p3c', label: 'P3 二運（次元斷絕陣列）', strat: '34 固定', floor: 'p3', end: W.END,
    segs: [[0, '取號與戰輪'], [W.DICE[0] - 1, '1～4 號'], [W.DICE[4] - 1, '5～8 號'], [W.DICE[7] + 1, '分攤與計數']],
    enemies: P3ENEMY,
    casts: [[0, 4, '次元斷絕陣列', 'al'], [17.5, 2.7, '懺悔之間', 'al'], [27, 6.5, '十字聖禮', 'al'], [40.2, 5, '淨化射線', 'al']],
    setup() {
      const n = shuffle([1, 2, 3, 4, 5, 6, 7, 8]), num = Object.fromEntries(ROLES.map((r, i) => [r, n[i]]));
      const want = api.wantNum;
      if (want) { const o = ROLES.find(r => num[r] === want); num[o] = num[api.myRole]; num[api.myRole] = want; }
      return {num, numFrom: W.NUM, jSide: Math.random() < 0.5 ? -1 : 1, marked: shuffle(DPS).slice(0, 2), vuln: {}, sword: null};
    },
    home(r) { const i = ROLES.indexOf(r); return P((i % 4 - 1.5) * 0.7, i < 4 ? -0.6 : 0.6); },
    who(n) { return ROLES.find(r => S().num[r] === n); },
    enumSpot(r) {
      const s = S(), m = s.marked, others = ROLES.filter(o => !m.includes(o));
      if (r === m[0]) return P(-5, 0);
      if (r === m[1]) return P(5, 0);
      const i = others.indexOf(r);
      return i < 2 ? P(-5, i ? 1.6 : -1.6) : i < 4 ? P(5, i === 3 ? 1.6 : -1.6) : P(i === 4 ? -0.8 : 0.8, 9);
    },
    plan(r, t) {
      const s = S(), n = s.num[r];
      if (t < W.SPREAD) return {pos: this.home(r), face: t < W.VANISH + 1 ? 0 : null};
      if (t > W.STACK + 0.3) return {pos: t > W.ENUM + 0.2 ? this.enumSpot(r) : P(0, 0)};
      const p = pathAt(lane(n, s.jSide), t), odd = n % 2 === 1;
      // 奇數要面向場外
      return {pos: p, face: odd && t < W.DICE[n - 1] + 0.1 && Math.hypot(p.x, p.z) > 8 ? angOf(p.x, p.z) : null};
    },
    todo(r, t) {
      const s = S(), n = s.num[r], odd = n % 2 === 1, me = `${n} 號：`, dot = ['西北', '東北', '西南', '東南'];
      if (t < W.NUM) return '場中集合面向北，看飛機和正義號的位置';
      if (t < W.SPREAD) return me + '場中引導戰輪成十字';
      if (t > W.STACK + 0.3) return t > W.ENUM + 0.2 ? '計數：被點的兩名 DPS 分兩邊，各三人' : '場中分攤淨化射線';
      const hit = W.DICE[n - 1], kb = t > hit - 4 && t <= hit ? '・按防擊退！' : '', face = odd && t <= hit ? '，面向場外' : '';
      if (n <= 2) return me + (t <= hit ? `${dot[n - 1]}紅點${face}` + kb : t < W.APOC + 6.6 ? '飛機走了再到邊緣中間紅點附近等' : t < W.TOWER[2] ? '踩第三次塔（藍泉）' : '回場中分攤');
      if (n <= 4) return me + (t <= W.JUMP ? `${dot[n - 1]}紅點稍微靠內，引超級跳` : t <= W.DICE[3] ? `往外一步${face}` + kb : t < W.CROSS ? '沿邊往上走兩個凹槽躲十字' : '留在邊緣，不用踩塔');
      if (t < W.CHAKRAM_HIT) return me + `${odd ? '西北' : '東北'}，站在 ${odd ? 1 : 2} 號下方`;
      if (n <= 6) return me + (t < W.CHAKRAM_HIT + 3.4 ? `到${odd ? '西' : '東'}邊中間紅點躲戰輪` : t < W.TOWER[0] ? '踩第一次塔（藍泉），站在泉裡遠離超級跳落點的那一側' : t <= hit ? `到${odd ? '西北' : '東北'}紅點引導飛機${face}` + kb : '飛機走了回場中分攤');
      return me + (t < W.TOWER[0] + 1.3 ? `到${odd ? '西' : '東'}邊中間紅點附近，等 56 組踩完塔` : t < W.TOWER[1] ? '踩第二次塔（藍泉）' : t <= hit ? `到${odd ? '西南' : '東南'}紅點引導飛機${face}` + kb : '飛機走了回場中分攤');
    },
    marks(r) {
      const s = S(), t = s.t, out = [];
      if (s.vuln[r] > t) out.push({img: 'vuln_up', title: '受到傷害提高（剛踩過藍泉）', s: s.vuln[r] - t});
      return out;
    },
    update() {
      const s = S(), t = s.t, j = s.jSide;
      if (t < W.VANISH) { put(al, F(0, 0.45), 0); put(cc, F(-j * 0.3, -0.4), Math.PI); put(bj, F(j * 0.3, -0.4), Math.PI); }
      else {
        put(al, F(0, 1.12), 0);
        if (t < W.NUM) { put(bj, F(j * 0.72, -0.8), look(F(j * 0.72, -0.8), P(0, 0))); put(cc, F(-j * 0.72, -0.8), look(F(-j * 0.72, -0.8), P(0, 0))); }
      }
      at('cchide', W.NUM, () => { cc.g.visible = false; });
      const showPud = n => pudAt(j).forEach((p, i) => { drop('pud' + i); if (n < 3) at2(prop('pud' + i, () => circle(CFG.PUD[n], 0x3860ff, 0.42)), p); });
      at('puddle', W.PUDDLE, () => showPud(0));
      // 戰輪：正義號左右兩側的場外各一個，朝引導時最近的人
      const WHEEL = [F(0, -1.12), F(j * 1.12, 0)];
      at('wheel', W.CHAKRAM, () => WHEEL.forEach((p, i) => at2(prop('wheel' + i, api.makeWheel), p)));
      at('aim', W.CHAKRAM + 2, () => { // 引導：朝最靠近場中的人射
        const lead = nearest(P(0, 0), 1)[0], c = lead ? A[lead] : P(0, 0);
        s.wdir = WHEEL.map(p => { const dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz) || 1; return P(dx / l, dz / l); });
      });
      at('wheelHit', W.CHAKRAM_HIT, () => {
        WHEEL.forEach((p, i) => {
          const d = s.wdir[i], end = P(p.x + d.x * 46, p.z + d.z * 46), g = new THREE.PlaneGeometry(CFG.WHEEL_HW * 2, 46); g.translate(0, 23, 0);
          flash(g, 0xff3020, p.x, p.z, angOf(d.x, d.z), 0.9, 0.6);
          for (const r of alive()) if (segDist(p, end, A[r]) < CFG.WHEEL_HW) fail(r, '被戰輪撞到');
          drop('wheel' + i);
        });
      });
      at('jump', W.JUMP, () => {
        const far = nearest(bj, 8).pop(); if (!far) return;
        const p = P(A[far].x, A[far].z); flash(new THREE.CircleGeometry(CFG.JUMP_R, 48), 0xff5030, p.x, p.z, 0, 1.2);
        if (s.num[far] !== 3 && s.num[far] !== 4) fail(far, '超級跳引到自己（要讓 3 或 4 號站最遠）');
        for (const o of within(p, CFG.JUMP_R)) if (o !== far) fail(o, '被超級跳躍波及');
        bj.x = p.x; bj.z = p.z;
      });
      at('apoc', W.APOC, () => { s.apoc = look(bj, P(0, 0)); bj.face = s.apoc; }); // 朝場中掃一大片
      if (s.apoc !== undefined && t >= W.APOC_ON && t < W.APOC_OFF) {
        const o = prop('apoc', () => groundMesh(coneGeo(CFG.APOC_LEN, CFG.APOC_HALF), 0xff8020, 0.45)); at2(o, bj); o.rotation.y = -s.apoc;
        for (const r of alive()) if (inCone(A[r], bj, s.apoc, CFG.APOC_HALF, CFG.APOC_LEN)) fail(r, '被末世宣言扇形打到');
      }
      at('apocoff', W.APOC_OFF, () => drop('apoc'));
      // 麻將：奇數吃阿爾法劍（王出現在背後，往面向打），偶數吃超級衝鋒
      W.DICE.forEach((dt, i) => at('dice' + i, dt, () => {
        const n = i + 1, r = this.who(n), a = A[r];
        if (n % 2) {
          s.sword = null; if (s.dead[r]) return;
          const f = a.face, boss = P(a.x - Math.sin(f) * 3, a.z + Math.cos(f) * 3);
          s.sword = boss; put(cc, boss, f);
          cone(boss, f, CFG.DICE_HALF, CFG.DICE_LEN, 0xffd060);
          for (const o of alive()) if (o !== r && inCone(A[o], boss, f, CFG.DICE_HALF, CFG.DICE_LEN)) fail(o, `被打 ${n} 號的阿爾法劍掃到`);
          if (angDiff(f, angOf(a.x, a.z)) > CFG.FACE_OK * D2R) fail(r, '面向錯了（奇數要面向場外）');
          else if (!armed(r)) fail(r, '沒開防擊退，被阿爾法劍打飛');
        } else {
          const b = s.sword; s.sword = null; if (!b || s.dead[r]) return;
          const l = dist(a, b) || 1, ux = (a.x - b.x) / l, uz = (a.z - b.z) / l;
          const pu = b.x * ux + b.z * uz, len = -pu + Math.sqrt(Math.max(0, pu * pu - b.x * b.x - b.z * b.z + R * R)), end = P(b.x + ux * len, b.z + uz * len);
          const geo = new THREE.PlaneGeometry(CFG.CHARGE_HW * 2, len); geo.translate(0, len / 2, 0); flash(geo, 0xff8030, b.x, b.z, angOf(ux, uz), 0.9, 0.6);
          for (const o of alive()) if (o !== r && (A[o].x - b.x) * ux + (A[o].z - b.z) * uz > 0 && segDist(b, end, A[o]) < CFG.CHARGE_HW) fail(o, `被打 ${n} 號的超級衝鋒撞到`);
          if (!armed(r)) fail(r, '沒開防擊退，被超級衝鋒撞飛');
          put(cc, end, angOf(ux, uz)); s.hideCc = s.t + 0.7;
        }
      }));
      if (s.hideCc && t > s.hideCc) { cc.g.visible = false; s.hideCc = 0; }
      W.TOWER.forEach((tt, i) => at('tower' + i, tt, () => {
        const stepped = [];
        pudAt(j).forEach((p, k) => {
          const hit = within(p, CFG.PUD[i]);
          flash(new THREE.CircleGeometry(CFG.PUD[i], 48), 0x60a0ff, p.x, p.z);
          if (!hit.length) wipe(`第 ${i + 1} 次藍泉${k ? '東' : '西'}邊沒人踩 → 全滅`);
          for (const r of hit) { if (s.vuln[r] > s.t) fail(r, '連續踩藍泉（易傷還沒消）'); stepped.push(r); }
        });
        for (const r of stepped) s.vuln[r] = s.t + 6;
        showPud(i + 1); // 每判定一次就縮小一圈
      }));
      at('cross', W.CROSS, () => {
        api.cross(F(0, 1), Math.PI, CFG.CROSS_HW);
        for (const r of alive()) if (Math.abs(A[r].x) < CFG.CROSS_HW || A[r].z > R - CFG.CROSS_HW) fail(r, '吃到亞歷山大的十字聖禮');
      });
      at('stack', W.STACK, () => {
        const who = pick(alive()); if (!who) return;
        flash(new THREE.CircleGeometry(CFG.RAY_R, 48), 0x80e0ff, A[who].x, A[who].z);
        if (within(A[who], CFG.RAY_R).length < alive().length) wipe('淨化射線沒有全員分攤 → 全滅');
      });
      // 計數：和 P2 一樣，空心黃圈加頭上三顆綠球
      const ring = () => new THREE.RingGeometry(CFG.ENUM_R - 0.22, CFG.ENUM_R, 64);
      s.heads = t >= W.ENUM && t < W.ENUM_HIT ? s.marked : null;
      if (s.heads) s.marked.forEach((r, i) => at2(prop('enum' + i, () => groundMesh(ring(), 0xffd840, 0.95)), A[r]));
      at('enum', W.ENUM_HIT, () => s.marked.forEach((r, i) => {
        drop('enum' + i);
        const n = within(A[r], CFG.ENUM_R);
        flash(ring(), 0xffd840, A[r].x, A[r].z, 0, 0.8, 0.95);
        if (n.length !== 3) wipe(`${r} 的計數圈有 ${n.length} 人（要三人） → 全滅`);
      }));
    },
    summary() {
      const s = S();
      return `本次：正義號在${s.jSide < 0 ? '西北' : '東北'}、你是 ${s.num[api.myRole]} 號、計數點名 ${s.marked.join('／')}`;
    },
    guide: `<h3>二運（34 固定）</h3><ul>
<li>亞歷山大固定在南。開場場中面向北，取號後在場中引導戰輪（成十字）</li>
<li>奇數走西、偶數走東。奇數要面向場外；被飛機打的人都要開防擊退，飛機離開自己才能動</li>
<li>藍泉（懺悔之間）要踩三次：56 → 78 → 12；34 不踩</li></ul>
<h3>各組</h3><ul>
<li>12：西北／東北紅點引導飛機，之後到邊緣中間紅點附近，踩第三次塔</li>
<li>超級跳之後正義號從落點朝場中放末世宣言大扇形；藍泉每判定一次就縮小一圈</li>
<li>34：固定 3 左下、4 右下，稍微靠內引超級跳後往外一步；吃完飛機沿邊往上走兩個凹槽躲十字，不踩塔</li>
<li>56：先在邊緣中間紅點附近躲戰輪，踩第一次塔，再到上方紅點引導飛機</li>
<li>78：和 56 一起躲，等 56 踩完塔後踩第二次塔，再到下方紅點引導飛機</li>
<li>最後場中分攤淨化射線，接著兩名 DPS 的計數（各三人）</li></ul>`,
  };

  return [stasis, inception, wormhole];
};
