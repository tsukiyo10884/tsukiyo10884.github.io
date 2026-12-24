// 所有副本模擬器共用：可拖曳／縮放的面板、弱化狀態列表、搖桿
'use strict';
const SIM = (() => {
  const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {} } catch (e) { return {} } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };

  const style = document.createElement('style');
  style.textContent = `.sim-drag{cursor:move;user-select:none;touch-action:none}
.sim-grip{position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize;touch-action:none;background:linear-gradient(135deg,transparent 50%,#fff8 50%);border-radius:0 0 9px 0}
#debuffs{min-width:190px;transform-origin:0 0;z-index:4}#debuffs h1{font-size:13px;margin:0 0 4px}
#debuffs>div:nth-of-type(1){display:flex;gap:8px;flex-wrap:wrap;align-items:center;min-height:28px;max-width:320px;font-size:12px}`;
  document.head.appendChild(style);

  // 按住 handle 拖曳；scale 為 true 時右下角可拉大小（50%～200%）。位置和大小會記住
  function panel(el, handle, { key, scale = false } = {}) {
    const st = key ? load(key) : {};
    const place = (x, y) => {
      st.x = Math.max(0, Math.min(innerWidth - 60, x)); st.y = Math.max(0, Math.min(innerHeight - 40, y));
      Object.assign(el.style, { left: st.x + 'px', top: st.y + 'px', right: 'auto', bottom: 'auto', transform: `scale(${st.s || 1})` });
    };
    const zoom = s => { st.s = Math.max(0.5, Math.min(2, s)); el.style.transform = `scale(${st.s})` };
    const track = (h, start, move) => {
      let d = null;
      h.addEventListener('pointerdown', e => { e.preventDefault(); d = start(e); h.setPointerCapture(e.pointerId) });
      h.addEventListener('pointermove', e => { if (d) move(e, d) });
      h.addEventListener('pointerup', () => { if (!d) return; d = null; if (key) save(key, st) });
    };
    handle.classList.add('sim-drag'); handle.title = '拖曳可移動';
    track(handle, e => { const r = el.getBoundingClientRect(); return { dx: e.clientX - r.left, dy: e.clientY - r.top } },
      (e, d) => place(e.clientX - d.dx, e.clientY - d.dy));
    if (scale) {
      const grip = document.createElement('i'); grip.className = 'sim-grip'; grip.title = '拖曳可縮放（最大 200%）'; el.appendChild(grip);
      track(grip, () => ({ left: el.getBoundingClientRect().left, w: el.offsetWidth }), (e, d) => zoom((e.clientX - d.left) / d.w));
    }
    if (st.s) zoom(st.s);
    if (st.x !== undefined) place(st.x, st.y);
    return { place, zoom };
  }

  // 自身弱化狀態：獨立的列表
  function debuffs() {
    const el = document.createElement('div'); el.id = 'debuffs'; el.className = 'p';
    el.innerHTML = '<h1>弱化狀態</h1><div></div>';
    el.style.left = Math.max(10, innerWidth / 2 - 430) + 'px'; el.style.top = Math.max(10, innerHeight - 100) + 'px'; // 預設在技能列左邊
    document.body.appendChild(el);
    panel(el, el.querySelector('h1'), { key: 'sim-debuffs', scale: true });
    const list = el.querySelector('div'); let last = '';
    return { set(html) { if (html !== last) list.innerHTML = last = html } };
  }

  // ===== 搖桿（標準配置）=====
  const NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '↑', '↓', '←', '→'];
  const MODS = [4, 5, 6, 7]; // 肩鍵和扳機可以當組合鍵
  let prev = [], used = {};
  function pollPad() {
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
    if (!gp) { prev = []; return null }
    const now = gp.buttons.map(b => b.pressed || b.value > 0.5), held = MODS.filter(i => now[i]), presses = [];
    now.forEach((down, i) => {
      if (MODS.includes(i)) {
        if (down && !prev[i]) used[i] = false;
        if (!down && prev[i] && !used[i]) presses.push({ b: i, m: [] }); // 單按肩鍵：放開時才算
      } else if (down && !prev[i]) { held.forEach(m => used[m] = true); presses.push({ b: i, m: held }) }
    });
    prev = now;
    const axis = v => Math.abs(v || 0) > 0.2 ? v : 0;
    return { presses, lx: axis(gp.axes[0]), ly: axis(gp.axes[1]), rx: axis(gp.axes[2]), ry: axis(gp.axes[3]) };
  }
  const padLabel = p => p ? [...p.m, p.b].map(n => NAMES[n] || '鈕' + n).join('+') : '';
  const samePad = (a, b) => !!a && !!b && a.b === b.b && a.m.join() === b.m.join();
  // 預設：X 攻擊、Y 疾跑、B 防擊退（A 是跳躍、Start 是開始）
  const PAD_DEFAULT = { sprint: { b: 3, m: [] }, arms: { b: 1, m: [] }, atk: { b: 2, m: [] } };

  return { panel, debuffs, pollPad, padLabel, samePad, PAD_DEFAULT };
})();
