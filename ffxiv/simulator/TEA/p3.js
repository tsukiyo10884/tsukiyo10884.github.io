// 絕亞 P3：時停、一運（時空潛行陣列）、二運（次元斷絕陣列）
// 打法照繁中服：時停和一運是魚子醬的野隊打法（BV1hT411R7RF），二運是 34 固定（youtube 3wtfeXognIY）。
// 秒數照公開時間軸（cactbot）並對過繁中服實戰錄影（youtube Otsh-H4K2Kg、-qZuKaJswd8、szQ-iL2zLSk），範圍大小和場地上的位置是照攻略俯視圖估的。
'use strict';
window.TEA_P3 = api => {
  // ===== 估計值：範圍大小（CFG）和時間（T，秒，各階段從 0 起算） =====
  const CFG = {...api.CFG,
    // 時停：近線最遠、遠線最近、飛機順劈與噴火的半角
    NEAR_MAX: 11, FAR_MIN: 30, STASIS_CLEAVE_HALF: 38, CLEAVE_LEN: 40,
    // 一運：綠球爆炸、黃圈半徑、黃圈間距、離真心最近、距離衰減、噴火半角與長度、集團罪分攤、十字半寬、順劈半角
    ORB_R: 4.5, YELLOW_R: 3.5, YELLOW_GAP: 7, HEART_GAP: 4, HEART_SAFE: 21, FLARE_HALF: 26, FLARE_LEN: 34, STACK_R: 5, CROSS_HW: 7, SWORD_HALF: 42,
    // 二運：藍泉半徑（場地半徑的比例）、末世宣言半角與長度、奇數劍半角與長度、衝鋒半寬、面向容許角度、淨化射線分攤
    PUD: 0.3, APOC_HALF: 18, APOC_LEN: 46, DICE_HALF: 45, DICE_LEN: 16, CHARGE_HW: 2.5, FACE_OK: 55, RAY_R: 6,
  };
  const T = {
    stasis: {STOP: 9.4, LINK: 12.5, CLEAVE: 13.3, RELEASE: 18.6, END: 20},
    inception: {
      SPAWN: 9.5, TETHER: 11.5, LINE_OFF: 14.6, CIRCLE_SHOW: 19.5, CIRCLE: 24.3, ORB: 26.3, HEART: 24.9, PROX: 30.9,
      FLARE: [36.8, 38.9, 41.0], DEBUFF: 42.3, JUDGE: 55, PLANE: 55.2, SWORD: 60, JUMP: 65, END: 67,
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
      at('link', LINK, () => {
        const pair = k => ROLES.filter(r => s.tag[r] === k);
        const near = pair('near'), far = pair('far');
        for (const r of near) if (dist(A[near[0]], A[near[1]]) > CFG.NEAR_MAX) fail(r, '近線距離太遠');
        for (const r of far) if (dist(A[far[0]], A[far[1]]) < CFG.FAR_MIN) fail(r, '遠線距離太近');
        for (const r of pair('bolt')) flash(new THREE.CircleGeometry(1.2, 24), 0xff6040, A[r].x, A[r].z, 0, 1);
      });
      at('cleave', CLEAVE, () => {
        const three = nearest(cc, 3), two = nearest(bj, 2);
        cleaves(cc, three, CFG.STASIS_CLEAVE_HALF, '阿爾法劍');
        cleaves(bj, two, CFG.STASIS_CLEAVE_HALF, '大火炎放射', 0xff6020);
      });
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
  const SPOTS = [[-0.26, 0.36], [0.26, 0.36], [-0.26, 0.73], [0.26, 0.73]]; // 四個黃圈的固定位置
  const ORBS = [[-1.05, -0.25], [-1.12, 0.12], [1.0, 0.45], [0.8, 0.75]]; // 左兩顆（正義號側）、右兩顆（飛機側）
  const SPLIT = [[0.64, -0.64], [0.83, 0.28], [-0.64, -0.64], [-0.83, 0.28]]; // 對應上面四顆球的拉線人就位點：交叉到另一邊
  const G = (x, z, d) => rot(F(x, z), d);
  const inception = {
    id: 'p3b', label: 'P3 一運（時空潛行陣列）', strat: '魚子醬野隊打法', floor: 'p3', end: I.END,
    segs: [[0, '拉線與放圈'], [I.PROX + 0.2, '噴火'], [I.DEBUFF, '後半點名'], [I.PLANE, '順劈與超級跳']],
    enemies: P3ENEMY,
    casts: [[0, 4.5, '時空潛行陣列', 'al'], [15.5, 3, '審判結晶', 'al'], [42.2, 5, '時空潛行', 'al'], [60.9, 4, '超級跳躍', 'bj']],
    setup() {
      const all = shuffle(ROLES), tether = all.slice(0, 4), circ = all.slice(4);
      const stackD = pick(DPS), rest = shuffle(DPS.filter(r => r !== stackD)), farD = rest[0], bolts = rest.slice(1, 3);
      const farT = pick(['MT', 'ST']);
      return {dir: (Math.random() * 4 | 0) * 90, ref: (Math.random() * 4 | 0) * 90, tether, circ, stackD, farD, farT, bolts, spotOf: {}, orbHit: {}};
    },
    home(r) { const i = ROLES.indexOf(r); return P((i - 3.5) * 1.3, 3); },
    // 黃圈先到先得：玩家站到哪個點，電腦補剩下的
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
    plan(r, t) {
      const s = S(), d = s.dir, ti = s.tether.indexOf(r), ci = s.circ.indexOf(r);
      if (t < I.SPAWN) return {pos: this.home(r)};
      // 前半：拉線的交叉拉到紅點，放圈的四人站亞歷山大對面
      if (t < I.PROX + 0.2) {
        if (ti >= 0) return {pos: t < I.LINE_OFF ? G(ti < 2 ? 0.25 : -0.25, -0.62, d) : G(...SPLIT[ti], d)};
        const q = SPOTS[this.spots()[r]];
        return {pos: t < I.CIRCLE + 0.3 ? G(q[0], q[1], d) : G(q[0], -0.45, d)};
      }
      if (t < I.DEBUFF) { // 噴火：雙 T 在正義號面前引導，其他人貼邊到正義號和亞歷山大之間的紅點
        if (r === 'MT') return {pos: G(-0.78, 0, d)};
        if (r === 'ST') return {pos: G(-0.72, 0.5, d)};
        const q = G(-0.66, -0.66, d), cur = angOf(A[r].x, A[r].z), goal = angOf(q.x, q.z);
        if (Math.hypot(A[r].x, A[r].z) > 9 && angDiff(cur, goal) > 0.55) { // 沿著場邊繞，別從正義號前面穿過去
          const step = ((goal - cur + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
          return {pos: polar((cur + Math.sign(step) * 0.5) / D2R, R * 0.92)};
        }
        return {pos: q};
      }
      const e = s.ref; // 後半以真心飛走的方向為上
      if (t < I.PLANE) {
        const left = TANK(r) || r === s.stackD, i = (left ? ['MT', 'ST', s.stackD] : ROLES.filter(o => !TANK(o) && o !== s.stackD)).indexOf(r);
        return {pos: G(left ? -0.95 : 0.95, left ? (i - 1) * 0.08 : (i - 2) * 0.09, e)};
      }
      // 飛機在場中順劈最近三人，ST 到右側場邊引超級跳
      if (r === 'ST') return {pos: F(0.95, 0)};
      if (t < I.SWORD + 0.4) {
        if (r === 'H1') return {pos: F(0, -0.2)};
        if (r === 'H2') return {pos: F(0, 0.2)};
        if (r === s.farD) return {pos: F(-0.16, 0)};
        return {pos: F(0.34, 0)};
      }
      return {pos: F(-0.14, 0)};
    },
    todo(r, t) {
      const s = S(), ti = s.tether.indexOf(r);
      if (t < I.SPAWN) return '等亞歷山大出現，面向它分左右';
      if (t < I.PROX + 0.2) {
        if (ti >= 0) return t < I.LINE_OFF ? `拉線：球在${ti < 2 ? '左' : '右'}邊，往${ti < 2 ? '右' : '左'}邊靠近亞歷山大交叉拉線` : '到紅點就位，等球撞到自己再走';
        return t < I.CIRCLE + 0.3 ? '黃圈：到亞歷山大對面的四個位置之一（先到先得），圈不能互碰' : '開疾跑往亞歷山大方向跑';
      }
      if (t < I.DEBUFF) return TANK(r) ? `${r}：到正義號面前${r === 'MT' ? '紅點' : '紅點下方'}引導噴火` : '貼邊到正義號和亞歷山大之間的紅點';
      if (t < I.PLANE) return TANK(r) ? '到左側場邊（以真心飛走處為上），和集合罪分攤' : r === s.stackD ? '集團罪：左側場邊和雙 T 分攤' : '右側貼邊';
      if (r === 'ST') return '到 B 點場邊引導超級跳';
      if (t < I.SWORD + 0.4) return r === 'H1' ? '飛機靠 A 側引導順劈' : r === 'H2' ? '飛機靠 C 側引導順劈' : r === s.farD ? '飛機左側引導順劈' : '飛機和 B 點之間待機';
      return '往飛機左側集合，避開超級跳';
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
      const s = S(), d = s.dir, t = s.t;
      if (t < 2) put(al, F(0, -0.25), Math.PI);
      else if (t >= I.SPAWN && t < I.DEBUFF) put(al, G(0, -1.12, d), look(G(0, -1.12, d), P(0, 0)));
      else al.g.visible = false;
      if (t >= I.SPAWN && t < I.DEBUFF) { put(bj, G(-1.1, 0, d), look(G(-1.1, 0, d), P(0, 0))); put(cc, G(1.12, 0, d), look(G(1.12, 0, d), P(0, 0))); }
      // 綠球和連線
      if (t >= I.TETHER && t < I.ORB + 3) s.tether.forEach((r, i) => {
        if (s.orbHit[i]) return;
        const from = G(...ORBS[i], d), k = Math.max(0, Math.min(1, (t - I.LINE_OFF - 1) / (I.ORB - I.LINE_OFF - 1)));
        const p = P(from.x + (A[r].x - from.x) * k, from.z + (A[r].z - from.z) * k);
        at2(prop('orb' + i, () => api.orb(1.1, 0x49e8b0)), p);
        if (t < I.LINE_OFF) api.line('tether' + i, from, A[r], 0x7be34a); else drop('tether' + i);
        if (k >= 1) {
          s.orbHit[i] = true; drop('orb' + i); flash(new THREE.CircleGeometry(CFG.ORB_R, 40), 0x49e8b0, A[r].x, A[r].z, 0, 1);
          for (const o of within(A[r], CFG.ORB_R)) if (o !== r) fail(o, `被拉給 ${r} 的綠球炸到`);
        }
      });
      // 黃圈
      if (t >= I.CIRCLE_SHOW && t < I.CIRCLE) s.circ.forEach((r, i) => at2(prop('yc' + i, () => circle(CFG.YELLOW_R, 0xffc040, 0.35)), A[r]));
      at('circle', I.CIRCLE, () => {
        const ps = s.circ.map(r => P(A[r].x, A[r].z));
        s.circ.forEach((r, i) => { drop('yc' + i); at2(prop('cry' + i, () => circle(CFG.YELLOW_R, 0x5a50d0, 0.45)), ps[i]); });
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (dist(ps[i], ps[j]) < CFG.YELLOW_GAP) wipe(`${s.circ[i]} 和 ${s.circ[j]} 的黃圈碰到了 → 全滅`);
        for (let i = 0; i < 4; i++) if (dist(ps[i], G(0, 1, d)) < CFG.HEART_GAP) wipe(`${s.circ[i]} 的黃圈放得太靠近真心 → 全滅`);
      });
      at('cryoff', I.PROX, () => [0, 1, 2, 3].forEach(i => drop('cry' + i)));
      // 真心：出現在亞歷山大對面場邊
      if (t >= I.HEART && t < I.DEBUFF - 1) at2(prop('heart', () => api.orb(1.4, t < I.PROX ? 0xff4060 : 0xffd040)), G(0, 1, d));
      at('prox', I.PROX, () => {
        const h = G(0, 1, d); flash(new THREE.RingGeometry(1, 22, 64), 0xff4060, h.x, h.z, 0, 0.8, 0.4);
        for (const r of alive()) if (dist(A[r], h) < CFG.HEART_SAFE) fail(r, '離真心太近，吃到距離衰減傷害（要往亞歷山大那半場）');
        drop('heart');
      });
      at('gold', I.PROX + 0.05, () => at2(prop('heart2', () => api.orb(1.4, 0xffd040)), G(0, 1, d)));
      I.FLARE.forEach((ft, i) => at('flare' + i, ft, () => {
        const who = nearest(bj, 1)[0]; if (!who) return;
        const dir = look(bj, A[who]); cone(bj, dir, CFG.FLARE_HALF, CFG.FLARE_LEN, 0xff6020);
        if (!TANK(who)) fail(who, '引到正義號噴火（要讓坦克站最近）');
        for (const o of alive()) if (o !== who && inCone(A[o], bj, dir, CFG.FLARE_HALF, CFG.FLARE_LEN)) fail(o, '被大火炎放射燒到');
      }));
      at('heartoff', I.DEBUFF, () => drop('heart2'));
      if (t >= I.DEBUFF && t < I.PLANE) {
        const from = G(0, -0.98, s.ref);
        at2(prop('heart3', () => api.orb(1.4, 0xffd040)), from);
        if (t >= I.DEBUFF + 6) put(al, G(0, -1.12, s.ref), look(G(0, -1, s.ref), P(0, 0)));
      }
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
      if (t >= I.PLANE) { drop('heart3'); put(cc, P(0, 0), -Math.PI / 2); }
      at('sword', I.SWORD, () => cleaves(cc, nearest(cc, 3), CFG.SWORD_HALF, '阿爾法劍'));
      at('jump', I.JUMP, () => {
        const far = nearest(cc, 8).pop(); if (!far) return;
        const p = P(A[far].x, A[far].z); flash(new THREE.CircleGeometry(CFG.JUMP_R, 48), 0xff5030, p.x, p.z, 0, 1.2); put(bj, p);
        if (!TANK(far)) fail(far, '超級跳引到自己（要讓 ST 站最遠）');
        for (const o of within(p, CFG.JUMP_R)) if (o !== far) fail(o, '被超級跳躍波及');
      });
    },
    summary() {
      const s = S();
      return `本次：拉線 ${s.tether.join('／')}、黃圈 ${s.circ.join('／')}、集團罪 ${s.stackD}、遠線 ${s.farT}＋${s.farD}、電 ${s.bolts.join('／')}`;
    },
    guide: `<h3>拉線與黃圈（面向亞歷山大看左右，正義號在左、飛機在右）</h3><ul>
<li>拉線四人：球在左邊的往右上、球在右邊的往左上交叉拉線；線消失後到亞歷山大兩側的紅點就位，等球撞到自己再走</li>
<li>黃圈四人：站亞歷山大對面的 2×2 四個位置（先到先得），圈不能互碰；放完開疾跑往亞歷山大方向跑，避開真心的距離衰減</li></ul>
<h3>噴火</h3><ul><li>MT 到正義號面前的紅點、ST 在下方引導；其他人處理完貼邊到正義號和亞歷山大之間的紅點</li></ul>
<h3>後半（以真心飛走的方向為上）</h3><ul>
<li>雙 T 和集團罪 DPS 左側貼邊分攤，其餘（雙補、遠線、電）右側貼邊</li>
<li>飛機回場中：H1 靠 A、H2 靠 C、遠線 DPS 靠左引導三刀，其他人站飛機和 B 點之間；ST 到 B 點場邊引超級跳，落地前大家往左側靠</li></ul>`,
  };

  // ===================== 二運 =====================
  // 亞歷山大固定在南（C 點外）。飛機和正義號在北側左右。奇數走西、偶數走東
  const W = T.wormhole;
  // 懺悔之間（藍泉）西、東各一個：靠正義號對面那一側偏下（正義號在東北時西高東低，西北時左右鏡射）
  const pudAt = j => [F(-0.53, -0.23 * j), F(0.53, 0.23 * j)], PUD_R = CFG.PUD * R;
  const DICE_AT = {1: [-0.65, -0.65], 2: [0.65, -0.65], 3: [-0.62, 0.62], 4: [0.62, 0.62]};
  function lane(n, j) { // 編號 n 的移動路線 [[秒, 位置]]；j：正義號在東北 1、西北 -1
    const side = n % 2 ? -1 : 1, mid = F(side * 0.94, 0), pud = pudAt(j)[n % 2 ? 0 : 1], center = P(side * 1.2, n > 4 ? 1.2 : -1.2);
    const bait = j > 0 ? 2 : 1; // 和超級跳落點斜對角的人，原地多引導末世宣言
    const early = {5: F(-0.83, -0.46), 6: F(0.83, -0.46), 7: F(-0.91, -0.31), 8: F(0.91, -0.31)};
    const L = [[0, center]];
    const add = (t, p) => L.push([t, p]);
    if (n <= 2) {
      add(W.SPREAD, F(...DICE_AT[n]));
      add(n === bait ? W.APOC + 0.1 : W.DICE[1] + 0.2, mid);
      add(W.APOC + 6.6, pud);
    } else if (n <= 4) {
      const [x, z] = DICE_AT[n];
      add(W.SPREAD, F(x * 0.96, z * 0.96));
      add(W.JUMP + 0.1, F(x * 1.09, z * 1.09));
      add(W.DICE[3] + 0.2, F(side * 0.93, 0.18));
    } else if (n <= 6) {
      add(W.SPREAD, early[n]);
      add(W.CHAKRAM_HIT + 0.3, mid);
      add(W.CHAKRAM_HIT + 3.4, pud);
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
      if (n <= 2) return me + (t <= hit ? `${dot[n - 1]}紅點${face}` + kb : t < W.APOC + 6.6 ? (n === (s.jSide > 0 ? 2 : 1) && t < W.APOC ? '原地引導末世宣言' : '飛機走了再到邊緣中間紅點附近等') : t < W.TOWER[2] ? '踩第三次塔（藍泉）' : '回場中分攤');
      if (n <= 4) return me + (t <= W.JUMP ? `${dot[n - 1]}紅點稍微靠內，引超級跳` : t <= W.DICE[3] ? `往外一步${face}` + kb : t < W.CROSS ? '沿邊往上走兩個凹槽躲十字' : '留在邊緣，不用踩塔');
      if (t < W.CHAKRAM_HIT) return me + `${odd ? '西北' : '東北'}，站在 ${odd ? 1 : 2} 號下方`;
      if (n <= 6) return me + (t < W.CHAKRAM_HIT + 3.4 ? `到${odd ? '西' : '東'}邊中間紅點躲戰輪` : t < W.TOWER[0] ? '踩第一次塔（藍泉）' : t <= hit ? `到${odd ? '西北' : '東北'}紅點引導飛機${face}` + kb : '飛機走了回場中分攤');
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
      at('puddle', W.PUDDLE, () => pudAt(j).forEach((p, i) => at2(prop('pud' + i, () => circle(PUD_R, 0x3860ff, 0.42)), p)));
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
      at('apoc', W.APOC, () => { const far = nearest(bj, 8).pop(); if (far) { s.apoc = look(bj, A[far]); bj.face = s.apoc; } });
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
          const hit = within(p, PUD_R);
          flash(new THREE.CircleGeometry(PUD_R, 48), 0x60a0ff, p.x, p.z);
          if (!hit.length) wipe(`第 ${i + 1} 次藍泉${k ? '東' : '西'}邊沒人踩 → 全滅`);
          for (const r of hit) { if (s.vuln[r] > s.t) fail(r, '連續踩藍泉（易傷還沒消）'); stepped.push(r); }
        });
        for (const r of stepped) s.vuln[r] = s.t + 6;
        if (i === 2) [0, 1].forEach(k => drop('pud' + k));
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
      if (t >= W.ENUM && t < W.ENUM_HIT) s.marked.forEach((r, i) => [0, 0.6].forEach((d, k) => // 金色雙圈
        at2(prop('enum' + i + k, () => groundMesh(new THREE.RingGeometry(CFG.ENUM_R - 0.18 - d, CFG.ENUM_R - d, 64), 0xffd840, 0.95)), A[r])));
      at('enum', W.ENUM_HIT, () => s.marked.forEach((r, i) => {
        drop('enum' + i + 0); drop('enum' + i + 1);
        const n = within(A[r], CFG.ENUM_R);
        flash(new THREE.CircleGeometry(CFG.ENUM_R, 48), 0xffd840, A[r].x, A[r].z);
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
<li>12：西北／東北紅點引導飛機（和超級跳落點斜對角的那位原地多引導末世宣言：正義號在東北是 2 號、西北是 1 號），之後到邊緣中間紅點附近，踩第三次塔</li>
<li>34：固定 3 左下、4 右下，稍微靠內引超級跳後往外一步；吃完飛機沿邊往上走兩個凹槽躲十字，不踩塔</li>
<li>56：先在邊緣中間紅點附近躲戰輪，踩第一次塔，再到上方紅點引導飛機</li>
<li>78：和 56 一起躲，等 56 踩完塔後踩第二次塔，再到下方紅點引導飛機</li>
<li>最後場中分攤淨化射線，接著兩名 DPS 的計數（各三人）</li></ul>`,
  };

  return [stasis, inception, wormhole];
};
