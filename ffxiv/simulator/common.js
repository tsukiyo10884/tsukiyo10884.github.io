// 所有副本模擬器共用：可拖曳／縮放的面板、弱化狀態列表、搖桿
'use strict';
const SIM = (() => {
  const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {} } catch (e) { return {} } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };

  const style = document.createElement('style');
  style.textContent = `.sim-drag{cursor:move;user-select:none;touch-action:none}
.sim-grip{position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize;touch-action:none;background:linear-gradient(135deg,transparent 50%,#fff8 50%);border-radius:0 0 9px 0}
#debuffs{min-width:190px;transform-origin:0 0;z-index:4}#debuffs h1{font-size:13px;margin:0 0 4px}
#debuffs>div:nth-of-type(1){display:flex;gap:8px;flex-wrap:wrap;align-items:center;min-height:28px;max-width:320px;font-size:12px}
#debuffs.sim-live{background:transparent;border-color:transparent;pointer-events:none}
#debuffs.sim-live h1,#debuffs.sim-live .sim-grip{visibility:hidden}
#debuffs.sim-live .bf{background:transparent;padding:0;text-shadow:0 1px 2px #000}
.sim-list{left:10px;width:270px}#party{top:10px}#enemy{top:400px}
#party .r{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:42px;padding:2px 0;border-bottom:1px solid #ffffff10}
#party .me{color:#ffd35a;font-weight:700}#party .dead{opacity:.45;text-decoration:line-through}
#enemy .e{padding:3px 0}#enemy .n{display:flex;justify-content:space-between;gap:6px;font-size:13px}
#enemy .eb{height:8px;background:#000a;border-radius:4px;overflow:hidden;margin-top:2px}
#enemy .eb i{display:block;height:100%;background:linear-gradient(90deg,#ffb066,#ff6a2a)}
.sim-deb{display:inline-flex;flex-direction:column;align-items:center;line-height:1.1;font-size:12px;vertical-align:top}
.sim-deb small{font-size:12px;min-height:1.1em;text-shadow:0 1px 2px #000}`;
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

  // 敵對列表：rows = [{name, cast, p}]，每個敵人一列，cast 是讀條中的招式名，p 是進度 0～1
  function enemies(box, rows) {
    const html = rows.map(r => `<div class="e"><div class="n"><span>${r.name}</span><b>${r.cast || ''}</b></div><div class="eb"><i style="width:${r.cast ? Math.max(0, Math.min(1, r.p)) * 100 : 0}%"></i></div></div>`).join('');
    if (box.simHtml !== html) box.innerHTML = box.simHtml = html;
  }

  // 記住設定欄位（勾選框或下拉選單），所有模擬器共用。先呼叫這個，再用欄位目前的值
  function remember(el, key) {
    const box = el.type === 'checkbox';
    try {
      const v = localStorage.getItem(key);
      if (v !== null) { if (box) el.checked = v === '1'; else if ([...el.options].some(o => o.value === v)) el.value = v }
    } catch (e) {}
    el.addEventListener('change', () => { try { localStorage.setItem(key, box ? (el.checked ? '1' : '0') : el.value) } catch (e) {} });
  }

  // 記住視角（左右、俯仰、視線上下），所有模擬器共用；縮放距離不記
  function view(cam) {
    const keys = ['yaw', 'pitch', 'tilt'].filter(k => k in cam), st = load('sim-view');
    for (const k of keys) if (Number.isFinite(st[k])) cam[k] = st[k];
    const now = () => JSON.stringify(Object.fromEntries(keys.map(k => [k, cam[k]])));
    let last = now();
    const keep = () => { const s = now(); if (s !== last) { last = s; save('sim-view', JSON.parse(s)) } };
    setInterval(keep, 500); addEventListener('pagehide', keep);
  }

  // 把圖示後面的倒數數字移到圖示下面
  function stack(box) {
    for (const ic of box.querySelectorAll('.ic')) {
      const wrap = document.createElement('span'), num = document.createElement('small'), next = ic.nextSibling;
      wrap.className = 'sim-deb'; ic.replaceWith(wrap); wrap.append(ic, num);
      const m = next && next.nodeType === 3 && next.textContent.match(/^\s*(\d+(\.\d+)?|—)/);
      if (m) { num.textContent = m[1]; next.textContent = next.textContent.slice(m[0].length) }
    }
  }

  // 自身弱化狀態：獨立的列表
  function debuffs() {
    const el = document.createElement('div'); el.id = 'debuffs'; el.className = 'p';
    el.innerHTML = '<h1>弱化狀態</h1><div></div>';
    el.style.left = Math.max(10, innerWidth / 2 - 430) + 'px'; el.style.top = Math.max(10, innerHeight - 100) + 'px'; // 預設在技能列左邊
    document.body.appendChild(el);
    panel(el, el.querySelector('h1'), { key: 'sim-debuffs', scale: true });
    const list = el.querySelector('div'); let last = '';
    // live：戰鬥中只留圖示，外框和標題變透明
    return { set(html, live) { el.classList.toggle('sim-live', !!live); if (html !== last) { list.innerHTML = last = html; stack(list) } } };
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

  return { panel, view, enemies, remember, stack, debuffs, pollPad, padLabel, samePad, PAD_DEFAULT };
})();
