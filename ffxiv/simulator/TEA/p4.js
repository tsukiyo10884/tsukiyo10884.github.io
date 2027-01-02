// 絕亞 P4：終審判決、未來觀測 α、未來觀測 β、神聖大審判與時間干涉
// 打法照繁中服魚子醬的攻略（BV1DD4y1t7LZ）。
// 秒數照公開時間軸（cactbot）並秒數對過繁中服實戰錄影（youtube Otsh-H4K2Kg、-qZuKaJswd8、szQ-iL2zLSk；終審判決只看第一支，時間干涉的籠子沒有影片），範圍大小、地火圈的排法和分身位置是照攻略俯視圖估的。
'use strict';
window.TEA_P4 = api => {
  // ===== 估計值：範圍大小（CFG）和時間（T，秒，各階段從 0 起算） =====
  const CFG = {...api.CFG,
    // 終審判決：強制移動速度、小暗離大暗最遠、小光碰到大光的距離、分散圈、分散最小間距、分攤圈
    MARCH_SPEED: 4, DARK_NEAR: 6, LIGHT_TOUCH: 3, SPREAD_R: 2.4, SPREAD_GAP: 4.5, SIGHT_STACK_R: 4,
    // 一測：分身十字半寬、榮譽罪大圈、集團罪分攤圈、電的圈、電和別人的最小間距
    CLONE_HW: 3.5, BIG_R: 13, SHARE_R: 3.5, BOLT_R: 1.4, BOLT_GAP: 1.6,
    // 二測：近線最遠、遠線最近、五人分攤圈、超級跳範圍、月環中心安全半徑
    NEAR_MAX: 8, FAR_MIN: 28, FIVE_R: 5, JUMP_HIT: 6, DONUT_IN: 4,
    // 大審判：地火圈間距與半徑、分攤圈、籠子要站進去的半徑
    CELL_GAP: 8.6, CELL_R: 4.3, GRACE_R: 6, CAGE_R: 4.8,
  };
  const T = {
    finalWord: {DEBUFF: 4, M1: 7.1, R1: 11.1, MARCH: 12.5, MARCH_END: 16.5, M2: 18.3, R2: 22.3, S1: 33, S2: 40, END: 42},
    fateA: {SHOW: 10, DEBUFF: 15.5, ORDER2: 21, HIDE: 26, CAST: 8, BACK: 32, M1: 34.5, R1: 36, HIT: 38.5, M2: 40.5, R2: 42, CROSS: 43, END: 47},
    fateB: {BUFF: 10, SIGHT: 29.5, DONUT: 31, HIDE: 37, CAST: 10, MARCH: 47.5, MARCH_END: 51.5, JUMP: 54.5, SPREAD: 61, HIT: 66, END: 70},
    judgment: {J: [0, 22], REVEAL: [6.4, 8.4, 10.4], BOOM: [14.2, 16.4, 18.4], GRACE: [20, 42], CAGES: 44, CAGE: [58, 61.5, 65, 68.5, 72, 75.5], END: 78},
  };
  const {ROLES, TH, DPS, actors: A, THREE, scene, flash, fail, wipe, at, alive, within, prop, drop, at2, circle, groundMesh,
    dist, P, shuffle, pick, polar, al, auto, angOf, cross} = api;
  const R = CFG.R, D2R = Math.PI / 180;
  const S = () => api.S;
  const F = (x, z) => P(x * R, z * R); // 場地半徑的比例：x 向東、z 向南
  const P4ENEMY = [['al', '完美亞歷山大']];
  const boss = () => { al.x = 0; al.z = -0.15 * R; al.face = Math.PI; al.g.visible = true; };
  const blast = (p, r, col = 0xffd060, life = 0.9) => flash(new THREE.CircleGeometry(r, 48), col, p.x, p.z, 0, life, 0.55);
  const home = r => { const i = ROLES.indexOf(r); return P((i - 3.5) * 1.4, 3); };

  // ---------- 行動命令／靜止命令 ----------
  const ORDER = {move: ['確定判決：行動命令', '動', '#d9d2bd'], still: ['確定判決：靜止命令', '靜', '#7a3fa8']};
  const WIGGLE = (base, t, r) => {
    const k = t * 6 + ROLES.indexOf(r), m = Math.min(1, (R - 1.8) / (Math.hypot(base.x, base.z) || 1)); // 場邊的人往內收一點再繞，才不會繞出場外
    return P(base.x * m + Math.cos(k) * 1.2, base.z * m + Math.sin(k) * 1.2);
  };
  // 電腦隊友在判定前後：靜止就停在原地、行動就在原地繞圈
  function obey(r, t, kind, mid, res, base) {
    if (kind === 'still' && t > res - 0.6 && t <= res + 0.05) return P(A[r].x, A[r].z);
    if (kind === 'move' && t > mid - 0.3 && t <= res + 0.05) return WIGGLE(base, t, r);
    return base;
  }
  // 每一格記錄誰停了多久、最後一次移動是什麼時候
  function track() {
    const s = S();
    if (s.atkN !== s.seenAtk) { s.seenAtk = s.atkN; s.actAt = s.t; }
    for (const r of ROLES) {
      const p = s.prev[r], moving = A[r].jump > 0 || (p && Math.hypot(A[r].x - p.x, A[r].z - p.z) > 0.02);
      if (moving) s.lastMove[r] = s.t;
      s.prev[r] = P(A[r].x, A[r].z);
    }
  }
  const trackInit = () => ({prev: {}, lastMove: {}, seenAtk: 0, actAt: -9});
  // 行動、靜止都看判定當下：在走路或在空中（跳躍）都算動
  function judgeOrder(key, kind, res) {
    const s = S();
    at(key, res, () => {
      for (const r of alive()) {
        if (kind === 'move') { if (!(s.t - s.lastMove[r] < 0.3)) fail(r, '行動命令時沒有在動（走路或跳躍都算）'); }
        else if (s.t - s.lastMove[r] < 0.12) fail(r, '靜止命令時還在移動');
        else if (r === api.myRole && !auto() && (s.cast || s.t - s.actAt < 0.3)) fail(r, '靜止命令時還在攻擊');
      }
    });
  }

  // ---------- 強制移動（光往大光走、暗遠離大暗） ----------
  function march(from, to, bigL, bigD, smallL) {
    const s = S(), t = s.t;
    if (t < from || t >= to) return;
    at('march', from, () => {
      for (const r of ROLES) if (r !== bigL && r !== bigD && !smallL.includes(r) && dist(A[r], A[bigD]) > CFG.DARK_NEAR) fail(r, '小暗離大暗太遠');
      s.march = Object.fromEntries(ROLES.map(r => {
        const a = A[r]; let dx = 0, dz = 0;
        if (r !== bigL && r !== bigD) {
          if (smallL.includes(r)) { dx = A[bigL].x - a.x; dz = A[bigL].z - a.z; }
          else { dx = a.x - A[bigD].x; dz = a.z - A[bigD].z; }
          const l = Math.hypot(dx, dz); if (l < 0.01) { dx = 0; dz = -1; } else { dx /= l; dz /= l; }
        }
        return [r, {x: a.x, z: a.z, dx, dz}];
      }));
    });
    for (const r of ROLES) {
      const m = s.march[r], k = (t - from) * CFG.MARCH_SPEED, a = A[r];
      let x = m.x + m.dx * k, z = m.z + m.dz * k;
      const d = Math.hypot(x, z); if (d > R - 0.6) { x *= (R - 0.6) / d; z *= (R - 0.6) / d; }
      a.x = x; a.z = z;
      if (m.dx || m.dz) { a.face = angOf(m.dx, m.dz); a.walk += 0.3; }
      if (smallL.includes(r) && dist(a, A[bigL]) < CFG.LIGHT_TOUCH) fail(r, '小光走到大光身上（要離大光夠遠）');
    }
  }

  // ---------- 分散／分攤（制導射擊） ----------
  const SIGHT = {spread: '個人制導射擊', stack: '集團制導射擊'};
  const SPREAD = {MT: [0, -0.66], ST: [0, 0.66], H1: [-0.16, 0], H2: [0.16, 0], D1: [-0.66, 0], D2: [0.66, 0], D3: [-0.46, -0.46], D4: [0.46, -0.46]};
  const spreadAt = r => F(...SPREAD[r]);
  // 44：坦補在上、DPS 在下；兩個被點分攤的人在同一邊時，靠後的那位和對面同序位的人換位
  function sides(pair) {
    const side = Object.fromEntries(ROLES.map(r => [r, TH.includes(r) ? -1 : 1]));
    const [a, b] = ROLES.filter(r => pair.includes(r));
    if (side[a] === side[b]) { const o = ROLES[(ROLES.indexOf(b) + 4) % 8]; [side[b], side[o]] = [side[o], side[b]]; }
    return side;
  }
  const swapped = (r, pair) => sides(pair)[r] !== (TH.includes(r) ? -1 : 1);
  function judgeStack(pair) {
    for (const h of pair) {
      blast(A[h], CFG.SIGHT_STACK_R, 0x3fd0c0);
      const g = within(A[h], CFG.SIGHT_STACK_R);
      if (g.length < 4) wipe(`${h} 的分攤只有 ${g.length} 人（要四人） → 全滅`);
    }
  }
  // 點名的圖示：八人分散是粉紅圈加頭上的標記，分攤是往中間指的四個箭頭
  function spreadMark() {
    const g = new THREE.Group();
    const add = (geo, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: 0xff4fa8, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.y = 0.09; g.add(m); };
    add(new THREE.CircleGeometry(CFG.SPREAD_R, 48), 0.32);
    add(new THREE.RingGeometry(CFG.SPREAD_R - 0.18, CFG.SPREAD_R, 48), 0.95);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 4), new THREE.MeshBasicMaterial({color: 0xff4fa8}));
    pin.rotation.x = Math.PI; pin.position.y = 3.6; g.add(pin);
    scene.add(g); return g;
  }
  function stackMark() {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({color: 0xffc020, side: THREE.DoubleSide, depthWrite: false}), arrows = [];
    const shape = new THREE.Shape();
    [[0, 0], [1.1, 1.3], [0.45, 1.3], [0.45, 2.4], [-0.45, 2.4], [-0.45, 1.3], [-1.1, 1.3]].forEach((q, i) => i ? shape.lineTo(...q) : shape.moveTo(...q));
    for (let i = 0; i < 4; i++) {
      const turn = new THREE.Group(), m = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
      m.rotation.x = -Math.PI / 2; m.position.y = 0.1; turn.rotation.y = i * Math.PI / 2 + Math.PI / 4; turn.add(m); g.add(turn); arrows.push(m);
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(CFG.SIGHT_STACK_R - 0.15, CFG.SIGHT_STACK_R, 48), mat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.09; g.add(ring);
    g.userData = {arrows};
    scene.add(g); return g;
  }
  function sightFx(kind, points = []) {
    for (const k of ['spread', 'stack']) for (let i = 0; i < 8; i++) {
      if (k !== kind || i >= points.length) { drop(k + 'Mk' + i); continue; }
      const o = at2(prop(k + 'Mk' + i, k === 'spread' ? spreadMark : stackMark), points[i]);
      // 箭頭一直往中間收
      if (k === 'stack') for (const m of o.userData.arrows) m.position.z = -(1.2 + (1 - S().t * 1.5 % 1) * 1.4);
    }
  }
  const living = () => alive().map(r => A[r]);
  function judgeSpread() {
    for (const r of alive()) { blast(A[r], CFG.SPREAD_R, 0xff9040); for (const o of within(A[r], CFG.SPREAD_GAP)) if (o !== r) fail(r, `和 ${o} 靠太近（分散）`); }
  }
  // 大光、小光、大暗、小暗在遊戲裡的弱化狀態
  const BUFF = {大光: ['light_big', '接觸保護命令'], 小光: ['light_small', '接觸禁止命令'], 大暗: ['dark_big', '逃亡監察命令'], 小暗: ['dark_small', '逃亡禁止命令']};
  const buffIcon = (b, left) => ({img: BUFF[b][0], title: `${BUFF[b][1]}（${b}）`, s: left});
  function buffs() {
    const a = shuffle(ROLES);
    return {bigL: a[0], smallL: a.slice(1, 4), bigD: a[4], smallD: a.slice(5)};
  }
  const buffOf = (s, r) => r === s.bigL ? '大光' : r === s.bigD ? '大暗' : s.smallL.includes(r) ? '小光' : '小暗';

  // ===================== 終審判決 =====================
  const FW = T.finalWord;
  const finalWord = {
    id: 'p4a', label: 'P4 終審判決', strat: '魚子醬野隊打法', floor: 'p4', end: FW.END,
    segs: [[0, '光暗與命令'], [FW.MARCH, '強制移動'], [FW.R2 + 3, '制導射擊']],
    enemies: P4ENEMY,
    get casts() {
      const s = S() || {o: ['move', 'still'], sight: ['spread', 'stack']};
      return [[0, 4, '終審判決', 'al'], [7.1, 4, ORDER[s.o[0]][0], 'al'], [18.3, 4, ORDER[s.o[1]][0], 'al'], [29.4, 3.5, SIGHT[s.sight[0]], 'al'], [36, 3.5, SIGHT[s.sight[1]], 'al']];
    },
    setup() {
      const o = shuffle(['move', 'still']);
      return {...buffs(), o, sight: shuffle(['spread', 'stack']), pair: shuffle(ROLES).slice(0, 2), after: {}, ...trackInit()};
    },
    home,
    pre(r) { // 強制移動前的站位
      const s = S();
      if (r === s.bigL) return F(0, -0.96);
      if (r === s.bigD) return F(0, 0.66);
      if (s.smallL.includes(r)) return F((s.smallL.indexOf(r) - 1) * 0.07, 0.82);
      return F((s.smallD.indexOf(r) - 1) * 0.07, 0.55);
    },
    sightSpot(r, i) {
      const s = S();
      if (s.sight[i] === 'spread') return spreadAt(r);
      const seen = s.t >= [FW.S1, FW.S2][i] - 3; // 看到誰被點才換位
      return F(0, 0.4 * (seen ? sides(s.pair)[r] : TH.includes(r) ? -1 : 1));
    },
    plan(r, t) {
      const s = S(), cur = P(A[r].x, A[r].z);
      if (t < FW.DEBUFF) return {pos: home(r)};
      if (t < FW.MARCH) return {pos: obey(r, t, s.o[0], FW.M1, FW.R1, this.pre(r))};
      if (t < FW.MARCH_END + 0.1) return {pos: cur};
      if (t < FW.R2 + 0.3) return {pos: obey(r, t, s.o[1], FW.M2, FW.R2, s.after[r] || cur)};
      return {pos: this.sightSpot(r, t < FW.S1 + 0.2 ? 0 : 1)};
    },
    todo(r, t) {
      const s = S(), b = buffOf(s, r), ord = k => k === 'move' ? '行動命令：判定時要在動（走路或跳躍都算）' : '靜止命令：判定時停止移動、跳躍和攻擊';
      const place = {大光: '站 A 點場邊', 大暗: '站 C 點中間', 小光: '站大暗後面（離大光最遠）', 小暗: '貼在大暗旁邊'}[b];
      if (t < FW.DEBUFF) return '等光暗點名';
      if (t < FW.R1) return `${b}：${place}。${ord(s.o[0])}`;
      if (t < FW.MARCH) return `${b}：${place}`;
      if (t < FW.MARCH_END) return '強制移動中';
      if (t < FW.R2) return ord(s.o[1]);
      if (t < 27) return '等制導射擊';
      const i = t < FW.S1 ? 0 : 1;
      if (s.sight[i] === 'spread') return '分散：各自散開，中間留給補師';
      if (t < [FW.S1, FW.S2][i] - 3.5) return TH.includes(r) ? '分攤：北半場（坦補）' : '分攤：南半場（DPS）';
      return (sides(s.pair)[r] < 0 ? '分攤：北半場' : '分攤：南半場') + (swapped(r, s.pair) ? '（兩個點名在同一組，你要換位）' : '');
    },
    marks(r) {
      const s = S(), t = s.t, b = buffOf(s, r);
      return t >= FW.DEBUFF && t < FW.MARCH_END ? [buffIcon(b, Math.max(0, (t < FW.MARCH ? FW.MARCH : FW.MARCH_END) - t))] : [];
    },
    update() {
      const s = S();
      boss();
      march(FW.MARCH, FW.MARCH_END, s.bigL, s.bigD, s.smallL);
      at('after', FW.MARCH_END, () => { for (const r of ROLES) s.after[r] = P(A[r].x, A[r].z); });
      track();
      judgeOrder('o1', s.o[0], FW.R1);
      judgeOrder('o2', s.o[1], FW.R2);
      const cur = [FW.S1, FW.S2].findIndex(st => s.t >= st - 3.5 && s.t < st), kind = cur < 0 ? null : s.sight[cur];
      sightFx(kind, kind === 'spread' ? living() : kind ? s.pair.map(r => A[r]) : []);
      [FW.S1, FW.S2].forEach((st, i) => at('sight' + i, st, () => s.sight[i] === 'spread' ? judgeSpread() : judgeStack(s.pair)));
    },
    summary() {
      const s = S();
      return `本次：大光 ${s.bigL}、小光 ${s.smallL.join('／')}、大暗 ${s.bigD}、小暗 ${s.smallD.join('／')}、命令 ${s.o.map(k => ORDER[k][1]).join('→')}`;
    },
    guide: `<h3>光暗站位</h3><ul><li>大光到 A 點場邊；大暗站 C 點中間；小暗貼著大暗；小光站大暗後面，離大光越遠越好</li>
<li>強制移動時小光往大光走、小暗遠離大暗，大光大暗不動</li></ul>
<h3>行動／靜止命令（兩次必定相反）</h3><ul><li>靜止：判定時停止移動、跳躍和攻擊；行動：判定時要在動，跳躍也算（建議讀條一半就開始動）</li></ul>
<h3>制導射擊</h3><ul><li>分散（八人粉紅圈）：各自散開，中間留給補師</li><li>分攤（兩人身上有箭頭）：坦補上（北）、DPS 下（南），兩個點名在同一組時換位，每邊四人</li></ul>`,
  };

  // ---------- 分身 ----------
  function clone(key, deg) {
    const g = prop(key, () => { const m = api.makeAlex(); m.visible = true; m.scale.setScalar(0.7); return m; });
    const p = polar(deg, R * 1.14); g.position.set(p.x, 0, p.z); g.rotation.y = -deg * D2R;
  }
  // 分身的十字雷射：一條穿過分身和場中心，一條在分身面前橫切
  const inCross = (p, deg) => {
    const c = polar(deg, R * 1.14), a = deg * D2R, dx = p.x - c.x, dz = p.z - c.z;
    return Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) < CFG.CLONE_HW || Math.abs(dx * Math.sin(a) - dz * Math.cos(a)) < CFG.CLONE_HW;
  };

  // ---------- 預習：自己的未來分身 ----------
  // 半透明的人形；行動就原地繞圈跳動、靜止就站著，頭上是白劍（行動）或紫劍（靜止）
  function ghostMesh() {
    const g = new THREE.Group(), body = new THREE.MeshBasicMaterial({color: 0x9fe8ff, transparent: true, opacity: 0.55, depthWrite: false});
    const add = (geo, mat, y, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; parent.add(m); return m; };
    add(new THREE.CylinderGeometry(0.45, 0.6, 1.5, 12), body, 0.9);
    add(new THREE.SphereGeometry(0.42, 14, 10), body, 2.05);
    const sword = new THREE.Group(), blade = new THREE.MeshBasicMaterial({color: 0xffffff});
    add(new THREE.BoxGeometry(0.26, 1.7, 0.1), blade, 0.35, sword);
    add(new THREE.BoxGeometry(0.95, 0.18, 0.16), blade, -0.55, sword);
    add(new THREE.BoxGeometry(0.16, 0.45, 0.16), blade, -0.85, sword);
    sword.position.y = 4; g.add(sword); g.userData = {sword, blade};
    scene.add(g); return g;
  }
  const GHOST_AT = P(0, -0.5);
  // order：'move'／'still' 時舉劍示範；null 只站著（示範點名範圍）
  function ghost(order) {
    const s = S(), g = prop('ghost', ghostMesh), {sword, blade} = g.userData, k = s.t * 6;
    sword.visible = !!order;
    if (order) blade.color.set(order === 'move' ? 0xffffff : 0xa040ff);
    if (order === 'move') g.position.set(GHOST_AT.x + Math.cos(k) * 1.4, Math.abs(Math.sin(k)) * 0.7, GHOST_AT.z + Math.sin(k) * 1.4);
    else g.position.set(GHOST_AT.x, 0, GHOST_AT.z);
  }

  // ===================== 未來觀測 α =====================
  const FA = T.fateA;
  const CLONES = [313, 345, 15, 47];
  const firing = s => [313, 47, s.fire];
  const fateA = {
    id: 'p4b', label: 'P4 未來觀測 α（一測）', strat: '魚子醬野隊打法', floor: 'p4', end: FA.END,
    segs: [[0, '預習'], [FA.HIDE, '就位'], [FA.M1 - 1, '執行']],
    enemies: P4ENEMY,
    casts: [[0, 4, '未來觀測α', 'al'], [FA.CAST, 22, '未來確定α', 'al']],
    setup() {
      const a = shuffle(ROLES);
      const kind = Object.fromEntries(a.map((r, i) => [r, i === 0 ? 'big' : i === 1 ? 'share' : i < 5 ? 'bolt' : 'none']));
      return {kind, o: [pick(['move', 'still']), pick(['move', 'still'])], fire: pick([345, 15]), ...trackInit()};
    },
    home,
    spot(r) {
      const s = S(), k = s.kind[r], left = s.fire === 345; // 左內側分身開火 → 大圈走右邊
      const c = left ? 197 : 163;
      if (k === 'big') return polar(left ? 15 : 345, R * 0.6);
      if (k === 'bolt') return polar(c + 10, 12.5 + ROLES.filter(o => s.kind[o] === 'bolt').indexOf(r) * 2.5);
      const g = ROLES.filter(o => s.kind[o] === 'share' || s.kind[o] === 'none').indexOf(r), p = polar(c - 10, 15);
      return P(p.x + (g % 2 ? 0.7 : -0.7), p.z + (g > 1 ? 0.7 : -0.7));
    },
    plan(r, t) {
      const s = S();
      if (t < FA.HIDE + 1) return {pos: home(r)};
      const q = this.spot(r);
      return {pos: t < FA.HIT ? obey(r, t, s.o[0], FA.M1, FA.R1, q) : obey(r, t, s.o[1], FA.M2, FA.R2, q)};
    },
    todo(r, t) {
      const s = S(), k = s.kind[r], word = x => x === 'move' ? '動' : '靜';
      if (t < FA.SHOW) return '等分身預習';
      if (t < FA.HIDE) return '看預習：記住兩次命令、自己的點名、哪個分身放雷射';
      const side = s.fire === 345 ? '右' : '左';
      const where = {big: `大圈：到沒放雷射的內側分身（${side}邊）面前`, bolt: '電：C 側安全區靠左（面向場中）', share: '分攤：C 側安全區靠右（面向場中）', none: '沒點名：C 側安全區靠右分攤'}[k];
      return `${where}。順序：${word(s.o[0])} → 點名結算 → ${word(s.o[1])}`;
    },
    marks() { return []; }, // 點名只在預習時由分身演一次，之後要自己記
    update() {
      const s = S(), t = s.t;
      boss();
      track();
      if ((t >= FA.SHOW && t < FA.HIDE) || (t >= FA.BACK && t < FA.CROSS + 1)) CLONES.forEach((d, i) => clone('clone' + i, d));
      else CLONES.forEach((_, i) => drop('clone' + i));
      // 預習：分身依序演出第一次命令 → 自己的點名（同時分身放雷射）→ 第二次命令
      if (t >= FA.SHOW && t < FA.HIDE) ghost(t < FA.DEBUFF ? s.o[0] : t < FA.ORDER2 ? null : s.o[1]); else drop('ghost');
      at('preview', FA.DEBUFF, () => {
        firing(s).forEach(d => cross(polar(d, R * 1.14), d * D2R, CFG.CLONE_HW));
        const k = s.kind[api.myRole];
        if (k === 'big') blast(GHOST_AT, CFG.BIG_R, 0xffa030, 2.6);
        if (k === 'share') blast(GHOST_AT, CFG.SHARE_R, 0x3fd0c0, 2.6);
        if (k === 'bolt') blast(GHOST_AT, CFG.BOLT_R, 0xff6040, 2.6);
      });
      judgeOrder('o1', s.o[0], FA.R1);
      judgeOrder('o2', s.o[1], FA.R2);
      at('hit', FA.HIT, () => {
        const by = k => ROLES.filter(r => s.kind[r] === k);
        const big = by('big')[0], share = by('share')[0];
        blast(A[big], CFG.BIG_R, 0xffa030); blast(A[share], CFG.SHARE_R, 0x3fd0c0);
        for (const o of within(A[big], CFG.BIG_R)) if (o !== big) fail(o, '被榮譽罪的大圈波及');
        const g = within(A[share], CFG.SHARE_R);
        if (g.length < 3) wipe(`集團罪只有 ${g.length} 人分攤 → 全滅`);
        for (const r of by('bolt')) {
          blast(A[r], CFG.BOLT_R, 0xff6040);
          if (dist(A[r], A[share]) < CFG.SHARE_R) fail(r, '帶電跑進分攤圈');
          for (const o of within(A[r], CFG.BOLT_GAP)) if (o !== r) fail(o, `和 ${r} 的電重疊`);
        }
      });
      at('cross', FA.CROSS, () => {
        firing(s).forEach(d => cross(polar(d, R * 1.14), d * D2R, CFG.CLONE_HW));
        for (const r of alive()) if (firing(s).some(d => inCross(A[r], d))) fail(r, '被分身的十字雷射打到');
      });
    },
    summary() {
      const s = S(), who = k => ROLES.filter(r => s.kind[r] === k).join('／');
      return `本次：大圈 ${who('big')}、分攤 ${who('share')}、電 ${who('bolt')}、命令 ${s.o.map(k => ORDER[k][1]).join('→')}`;
    },
    guide: `<h3>預習要記的</h3><ul><li>兩次行動／靜止命令（可能相同）、自己的點名、內側哪個分身放十字雷射（外側兩個一定放）</li></ul>
<h3>執行（命令一 → 點名結算 → 命令二）</h3><ul>
<li>大圈：到沒放雷射的內側分身面前，站圈的中間，不要貼邊</li>
<li>電三人：C 側沒雷射的安全區，面向場中靠左；分攤和沒點名四人：同一區靠右</li></ul>`,
  };

  // ===================== 未來觀測 β =====================
  const FB = T.fateB;
  const DIR = ['A', 'B', 'C', 'D'];
  const fateB = {
    id: 'p4c', label: 'P4 未來觀測 β（二測）', strat: '魚子醬野隊打法', floor: 'p4', end: FB.END,
    segs: [[0, '預習'], [FB.HIDE, '光暗就位'], [FB.MARCH, '強制移動與超級跳'], [FB.JUMP + 0.5, '制導與月環']],
    enemies: P4ENEMY,
    casts: [[0, 4, '未來觀測β', 'al'], [FB.CAST, 30, '未來確定β', 'al']],
    setup() {
      const b = buffs(), [lNear, lFar, lNone] = b.smallL, [dNear, dFar, dNone] = b.smallD;
      return {...b, lNear, lFar, lNone, dNear, dFar, dNone, pair: shuffle(ROLES).slice(0, 2), kind: pick(['spread', 'stack']), donut: Math.random() * 4 | 0, ...trackInit()};
    },
    home,
    spot(r, t) {
      const s = S(), others = [s.bigD, s.dNone, s.dFar];
      if (t < FB.MARCH) {
        if (r === s.bigL) return F(0, -0.96);
        if (r === s.bigD) return F(0.72, 0);
        if (r === s.dNone) return F(0.6, 0);
        if (r === s.dFar) return F(0.62, 0.13);
        return F(0.62, -0.1);
      }
      if (t < FB.JUMP + 0.3) {
        if (r === s.bigD) return F(0.93, 0);
        if (r === s.dNone) return F(-0.93, 0);
        if (r === s.dFar) return F(0, 0.93);
        const i = ROLES.filter(o => !others.includes(o)).indexOf(r);
        return P((i - 2) * 0.6, -0.8 * R);
      }
      if (t < FB.SPREAD + 0.2) return s.kind === 'spread' ? spreadAt(r) : F(0, 0.4 * (t >= FB.SPREAD - 2.5 ? sides(s.pair)[r] : TH.includes(r) ? -1 : 1));
      const p = polar(s.donut * 90, R * 0.86), i = ROLES.indexOf(r);
      return P(p.x + (i % 3 - 1) * 0.8, p.z + ((i / 3 | 0) - 1) * 0.8);
    },
    plan(r, t) {
      if (t < FB.HIDE + 2) return {pos: home(r)};
      if (t >= FB.MARCH && t < FB.MARCH_END + 0.1) return {pos: P(A[r].x, A[r].z)};
      return {pos: this.spot(r, t)};
    },
    tie(r) { const s = S(); return r === s.lNear || r === s.dNear ? 'near' : r === s.lFar || r === s.dFar ? 'far' : null; },
    todo(r, t) {
      const s = S(), b = buffOf(s, r), tie = this.tie(r), tn = tie === 'near' ? '（近線）' : tie === 'far' ? '（遠線）' : '';
      if (t < FB.BUFF) return '等預習';
      if (t < FB.HIDE) return `${b}${tn}：看分身示範，記住分散或分攤、月環在哪個點`;
      if (t < FB.MARCH) return `${b}${tn}：` + (r === s.bigL ? '到 A 點場邊' : r === s.bigD ? '到 B 點中間' : b === '小光' || r === s.dNear ? '站大暗左上' : r === s.dFar ? '站大暗左下' : '站大暗正左方');
      if (t < FB.MARCH_END) return '強制移動中';
      if (t < FB.JUMP) return r === s.bigD ? '到 B 點場邊引超級跳' : r === s.dNone ? '到 D 點場邊引超級跳' : r === s.dFar ? '到 C 點場邊引超級跳' : '到 A 點五人分攤';
      if (t < FB.SPREAD) {
        if (s.kind === 'spread') return '分散：中間附近散開';
        if (t < FB.SPREAD - 3) return TH.includes(r) ? '分攤：坦補在上' : '分攤：DPS 在下';
        return (sides(s.pair)[r] < 0 ? '分攤：上' : '分攤：下') + (swapped(r, s.pair) ? '（兩個點名在同一組，你要換位）' : '');
      }
      return `月環：到 ${DIR[s.donut]} 點分身腳下`;
    },
    marks(r) {
      const s = S(), t = s.t, b = buffOf(s, r), out = [];
      if (t >= FB.BUFF && t < FB.MARCH_END) {
        out.push(buffIcon(b, Math.max(0, (t < FB.MARCH ? FB.MARCH : FB.MARCH_END) - t)));
        const tie = this.tie(r);
        if (tie) out.push({img: tie === 'near' ? 'compel_near' : 'compel_far', title: tie === 'near' ? '強制接近命令（近線）' : '接觸禁止命令（遠線）', s: Math.max(0, FB.JUMP - t)});
      }
      return out;
    },
    update() {
      const s = S(), t = s.t;
      boss();
      if (t >= FB.DONUT && t < FB.HIDE) clone('donut', s.donut * 90); else drop('donut');
      // 預習：分身示範制導射擊的範圍，接著月環分身在它的位置放一次月環
      const show = t >= FB.SIGHT && t < FB.SIGHT + 3.5, real = t >= FB.SPREAD - 3 && t < FB.SPREAD;
      sightFx(show || real ? s.kind : null, s.kind === 'spread' ? (show ? ROLES.map(spreadAt) : living()) : show ? [F(0, -0.4), F(0, 0.4)] : s.pair.map(r => A[r]));
      at('showDonut', FB.DONUT + 1, () => {
        const c = polar(s.donut * 90, R * 0.86);
        flash(new THREE.RingGeometry(CFG.DONUT_IN, 45, 72), 0xffd060, c.x, c.z, 0, 3, 0.4);
      });
      march(FB.MARCH, FB.MARCH_END, s.bigL, s.bigD, s.smallL);
      at('jump', FB.JUMP, () => {
        const G = A[s.bigL], baits = [s.bigD, s.dNone, s.dFar];
        if (dist(A[s.lNear], A[s.dNear]) > CFG.NEAR_MAX) { fail(s.lNear, '近線距離太遠'); fail(s.dNear, '近線距離太遠'); }
        if (dist(A[s.lFar], A[s.dFar]) < CFG.FAR_MIN) { fail(s.lFar, '遠線距離太近'); fail(s.dFar, '遠線距離太近'); }
        blast(G, CFG.FIVE_R, 0x3fd0c0);
        const g = within(G, CFG.FIVE_R);
        if (g.length < 5) wipe(`A 點只有 ${g.length} 人分攤（要五人） → 全滅`);
        const far = alive().slice().sort((a, b) => dist(A[b], G) - dist(A[a], G)).slice(0, 3);
        for (const r of far) {
          blast(A[r], CFG.JUMP_HIT, 0xff5030, 1.2);
          if (!baits.includes(r)) fail(r, '超級跳引到自己（要讓大暗和兩個沒近線的小暗站最遠）');
          for (const o of within(A[r], CFG.JUMP_HIT)) if (o !== r) fail(o, '被超級跳躍波及');
        }
      });
      at('sight', FB.SPREAD, () => s.kind === 'spread' ? judgeSpread() : judgeStack(s.pair));
      at('donutHit', FB.HIT, () => {
        const c = polar(s.donut * 90, R * 0.86);
        flash(new THREE.RingGeometry(CFG.DONUT_IN, 45, 72), 0xffd060, c.x, c.z, 0, 1, 0.5);
        for (const r of alive()) if (dist(A[r], c) > CFG.DONUT_IN) fail(r, '吃到月環（要站到分身腳下）');
      });
    },
    summary() {
      const s = S();
      return `本次：大光 ${s.bigL}、大暗 ${s.bigD}、近線 ${s.lNear}＋${s.dNear}、遠線 ${s.lFar}＋${s.dFar}、${s.kind === 'spread' ? '分散' : '分攤'}、月環 ${DIR[s.donut]} 點`;
    },
    guide: `<h3>就位</h3><ul><li>大光 A 點場邊、大暗 B 點中間</li>
<li>三個小光和近線小暗站大暗左上、沒點名的小暗站大暗正左、遠線小暗站大暗左下</li></ul>
<h3>執行</h3><ul><li>強制移動後貼邊：大光、小光、近線小暗在 A 點五人分攤；大暗、沒點名小暗、遠線小暗到 B、D、C 引超級跳</li>
<li>接著照預習分散或分攤（44：坦補上、DPS 下，兩個點名在同一組時換位），最後到預習看到的分身腳下躲月環</li></ul>`,
  };

  // ===================== 神聖大審判與時間干涉 =====================
  const GAP = CFG.CELL_GAP, CELL_R = CFG.CELL_R;
  const CELLS = [];
  for (let i = -2; i <= 2; i++) for (const z of [-14.8, -6.2, 2.4, 11, 19.6]) if (Math.hypot(i * GAP, z) < R + 1) CELLS.push(P(i * GAP, z));
  const cellAt = (x, z) => CELLS.findIndex(c => Math.abs(c.x - x) < 0.1 && Math.abs(c.z - z) < 0.1);
  const PATH = [cellAt(-GAP, 11), cellAt(0, 11), cellAt(GAP, 11), cellAt(GAP, 2.4)]; // 倒 L 形
  function waves() {
    const w = CELLS.map(() => 1 + (Math.random() * 3 | 0));
    const i = Math.random() * 3 | 0, pair = Math.random() < 0.5 ? [PATH[i], PATH[i + 1]] : [PATH[i + 1], PATH[i]];
    w[pair[0]] = 3; w[pair[1]] = 1; // 先站第三波的圈，第一波炸完走進去
    return {w, start: pair[0], safe: pair[1]};
  }
  const {J, REVEAL, BOOM, GRACE, CAGE} = T.judgment; // J：兩次大審判開始的時間
  const ROSE = [[0.445, -0.42], [0.61, 0], [0.445, 0.43], [-0.445, 0.43], [-0.61, 0], [-0.445, -0.42]]; // 從 A、B 之間順時針
  function cageMesh() {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color: 0xffe9a8});
    for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.2, 0.18), m), a = i * Math.PI / 6; b.position.set(Math.cos(a) * 1.8, 2.1, Math.sin(a) * 1.8); g.add(b); }
    const top = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.14, 8, 32), m); top.rotation.x = Math.PI / 2; top.position.y = 4.2; g.add(top);
    scene.add(g); return g;
  }
  const judgment = {
    id: 'p4d', label: 'P4 神聖大審判與時間干涉', strat: '魚子醬野隊打法', floor: 'p4', end: T.judgment.END,
    segs: [[0, '第一次大審判'], [J[1], '第二次大審判'], [44, '時間干涉']],
    enemies: P4ENEMY,
    casts: [[0, 4, '神聖大審判', 'al'], [J[1], 4, '神聖大審判', 'al'], [44, 4, '時間干涉', 'al'], [50, 22, '時間牢獄', 'al']],
    setup() {
      const spare = shuffle(ROLES).slice(0, 2);
      return {j: [waves(), waves()], hole: Math.random() * 6 | 0, spare, seat: {}};
    },
    home,
    // 籠子先到先得：玩家站哪個花盤，電腦補其他五個
    seats() {
      const s = S(), me = api.myRole;
      const mine = ROSE.findIndex((q, i) => dist(A[me], F(...q)) < CFG.CAGE_R && s.t < CAGE[i]);
      const locked = Object.values(s.seat).includes(me);
      if (!locked) s.pickI = mine >= 0 && !auto() ? mine : s.hole;
      const bots = ROLES.filter(r => r !== me);
      return ROSE.map((_, i) => i === s.pickI ? me : bots[i < s.pickI ? i : i - 1]);
    },
    plan(r, t) {
      const s = S();
      if (t < 2) return {pos: home(r)};
      for (let n = 0; n < 2; n++) {
        const k = t - J[n], v = s.j[n];
        if (k >= 0 && k < BOOM[2] + 0.3) {
          if (k < BOOM[0] + 0.2) return {pos: CELLS[v.start]};
          return {pos: CELLS[v.safe]};
        }
        if (k >= BOOM[2] && t < GRACE[n] + 0.3) return {pos: P((ROLES.indexOf(r) % 4 - 1.5) * 0.8, ROLES.indexOf(r) < 4 ? -0.6 : 0.6)};
      }
      const i = this.seats().indexOf(r);
      if (i >= 0) return {pos: F(...ROSE[i])};
      return {pos: P(ROLES.indexOf(r) % 2 ? 1 : -1, 0)};
    },
    todo(r, t) {
      const s = S();
      for (let n = 0; n < 2; n++) {
        const k = t - J[n];
        if (k >= 0 && k < BOOM[2]) return k < REVEAL[0] ? '到下面那排（倒 L 形）等地火' : k < BOOM[0] ? '三穿一：站第三波的圈裡' : '第一波炸完，走進第一波的圈';
        if (t >= J[n] + BOOM[2] && t < GRACE[n]) return '全員集合分攤';
      }
      if (t < 41) return '等下一次';
      return Object.values(s.seat).includes(r) ? '在籠子裡' : '時間干涉：每個花盤要有一個人，籠子從右上順時針落下';
    },
    marks() { return []; },
    update() {
      const s = S(), t = s.t;
      boss();
      for (let n = 0; n < 2; n++) {
        const v = s.j[n], o = J[n];
        for (let k = 0; k < 3; k++) {
          const cells = CELLS.filter((_, i) => v.w[i] === k + 1);
          at(`rev${n}${k}`, o + REVEAL[k], () => cells.forEach(c => blast(c, CELL_R, 0xff9a30, 1.3)));
          at(`boom${n}${k}`, o + BOOM[k], () => {
            cells.forEach(c => blast(c, CELL_R, 0xff4020, 0.8));
            for (const r of alive()) if (cells.some(c => dist(A[r], c) < CELL_R)) fail(r, `被第 ${k + 1} 波地火炸到`);
          });
        }
        at('grace' + n, GRACE[n], () => {
          const who = pick(alive()); if (!who) return;
          blast(A[who], CFG.GRACE_R, 0x80e0ff);
          if (within(A[who], CFG.GRACE_R).length < alive().length) wipe('大審判後的分攤沒有全員到齊 → 全滅');
        });
      }
      if (t >= T.judgment.CAGES + 2) {
        const seats = this.seats();
        ROSE.forEach((q, i) => {
          const p = F(...q);
          if (s.seat[i]) { const a = A[s.seat[i]]; a.x = p.x; a.z = p.z; a.walk = 0; }
          at('cage' + i, CAGE[i], () => {
            const in_ = within(p, CFG.CAGE_R).filter(r => !Object.values(s.seat).includes(r));
            if (!in_.length) return wipe(`第 ${i + 1} 個籠子落空 → 全滅`);
            s.seat[i] = in_.includes(seats[i]) ? seats[i] : in_[0];
            at2(prop('cage' + i, cageMesh), p);
          });
        });
      }
    },
    summary() { const s = S(); return `本次：時間干涉空出的花盤是從右上順時針第 ${s.hole + 1} 個`; },
    guide: `<h3>神聖大審判（兩次）</h3><ul><li>只看下面那排和右側的「倒 L 形」四個位置</li>
<li>三穿一：先站第三波的圈，第一波炸完立刻走進第一波的圈</li><li>地火後全員集合分攤</li></ul>
<h3>時間干涉</h3><ul><li>籠子從 A、B 之間順時針落在六個花盤上，每個花盤都要有人（先到先得，電腦補其他位置）</li></ul>`,
  };

  return [finalWord, fateA, fateB, judgment];
};
