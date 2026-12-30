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
#debuffs.sim-live{background:transparent;border-color:transparent;box-shadow:none;backdrop-filter:none;pointer-events:none}
#debuffs.sim-live h1,#debuffs.sim-live .sim-grip{visibility:hidden}
#debuffs.sim-live .bf{background:transparent;padding:0;text-shadow:0 1px 2px #000}
.sim-list{left:10px;width:270px}#party{top:10px}#enemy{top:400px}
#party .r{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:42px;padding:2px 0;border-bottom:1px solid #ffffff10}
#party .me{color:#ffd35a;font-weight:700}#party .dead{opacity:.45;text-decoration:line-through}
#enemy .e{padding:3px 0}#enemy .n{display:flex;justify-content:space-between;gap:6px;font-size:13px}
#enemy .eb{height:8px;background:#000a;border-radius:4px;overflow:hidden;margin-top:2px}
#enemy .eb i{display:block;height:100%;background:linear-gradient(90deg,#ffb066,#ff6a2a)}
.sim-grip{z-index:1}.sim-list{transform-origin:0 0}
#side{width:256px}
#plist.sim-demo .r{cursor:pointer}#plist.sim-demo .r:hover{background:#ffffff14}
#shead>span{white-space:nowrap;font-size:15px}
#enemy .e.off{opacity:.45}
#enemy .e.sel{background:#ffd35a22;box-shadow:inset 3px 0 #ffd35a;padding-left:6px}
#castbar{width:300px;transform-origin:0 0;z-index:4}#castbar h1{font-size:13px;margin:0 0 4px}
#castbar .n{display:flex;justify-content:space-between;gap:8px;font-size:14px;font-weight:700;text-shadow:0 1px 3px #000,0 0 3px #000}
#castbar .eb{height:12px;background:#000a;border:1px solid #c9a86a;border-radius:6px;overflow:hidden;margin-top:3px}
#castbar .eb i{display:block;height:100%;background:linear-gradient(90deg,#ffb066,#ff6a2a)}
#castbar.sim-live{background:transparent;border-color:transparent;box-shadow:none;backdrop-filter:none;pointer-events:none}
#castbar.sim-live h1,#castbar.sim-live .sim-grip{visibility:hidden}
#castbar.sim-idle{visibility:hidden}
.sim-deb{display:inline-flex;flex-direction:column;align-items:center;line-height:1.1;font-size:12px;vertical-align:top}
.sim-deb small{font-size:12px;min-height:1.1em;text-shadow:0 1px 2px #000}
#side.min{padding:6px}#side.min #shead>:not(#smin){display:none}
#side .foot{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#sim-set{position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;background:#0009}
#sim-set>div{position:relative;width:min(440px,94vw);max-height:92vh;overflow:auto;display:grid;gap:10px;background:rgba(18,14,12,.97)}
#sim-set header{display:flex;justify-content:space-between;align-items:center;font-size:16px;font-weight:700;position:sticky;top:-10px;z-index:2;background:#120e0c;margin:-10px -12px 0;padding:10px 12px 0}
#sim-set h3{margin:4px 0 0;font-size:13px;color:#ffb066}
#sim-set .two{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:end}
#sim-set label{display:grid;gap:3px;font-size:13px}
#sim-set label.chk{min-height:36px}
#sim-set .chks{align-self:stretch;display:flex;flex-direction:column;justify-content:space-around}#sim-set .chks label.chk{min-height:0;margin:0}
#sim-set input[type=number]{font:inherit;color:inherit;background:#2a201b;border:1px solid #ffbe7840;border-radius:8px;padding:6px 10px;min-height:36px;width:100%;box-sizing:border-box}
#sim-set .keys{grid-template-columns:auto minmax(0,1fr) auto minmax(0,1fr)}
#sim-set small{opacity:.7;font-size:12px}
#sim-set table{width:100%;border-collapse:collapse;font-size:12px}
#sim-set td,#sim-set th{padding:3px 6px 3px 0;text-align:left;border-bottom:1px solid #ffffff14}
#sim-set th{font-weight:400;opacity:.6}
#sim-tl{width:clamp(340px,calc(100vw - 620px),560px);padding:6px 8px;z-index:3}#sim-tl h1{font-size:12px;margin:0 0 4px;display:flex;justify-content:space-between;align-items:center;gap:8px}
#sim-tl h1{flex-wrap:wrap}#sim-tl h1 span{flex:1 0 auto;white-space:nowrap}#sim-tl #clock{display:inline;margin-left:10px;font-weight:400}#sim-tl #todo{text-align:center;font-size:14px}
#sim-tl button[hidden]{display:none}#sim-tl.no-track .track{display:none}
body.sim-paused #sim-tl h1 span::after{content:'已暫停';margin-left:10px;color:#ffd35a}
body.sim-paused #debuffs.sim-live,body.sim-paused #castbar.sim-live{background:var(--panel);border-color:var(--line);pointer-events:auto;visibility:visible}
body.sim-paused #debuffs.sim-live h1,body.sim-paused #debuffs.sim-live .sim-grip,body.sim-paused #castbar.sim-live h1,body.sim-paused #castbar.sim-live .sim-grip{visibility:visible}
#sim-tl button{min-height:24px;padding:0 8px;font-size:12px;font-weight:400;white-space:nowrap}
#sim-tl .track{position:relative;display:flex;gap:2px;cursor:pointer;touch-action:none;user-select:none}
#sim-tl .sg{min-width:0;padding:3px 2px;font-size:11px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:#ffffff14;border-bottom:3px solid transparent}
#sim-tl .sg.now{background:#ff7a2f55}#sim-tl .sg.from{border-bottom-color:#ffd35a;color:#ffd35a}
#sim-tl .head{position:absolute;top:-2px;bottom:-2px;width:2px;background:#fff;pointer-events:none;display:none}
.sim-x{width:34px;height:34px;min-height:34px;padding:0;font-size:16px;line-height:1;flex:none}
.sim-xbar{position:sticky;top:0;z-index:2;height:0;display:flex;justify-content:flex-end}.sim-xbar .sim-x{background:#2a221d}.sim-xbar+*{margin-right:44px}
#bar .sk{cursor:pointer;user-select:none}
#sim-ask{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;background:#0009}
#sim-ask>div{min-width:260px;max-width:90vw;padding:18px 20px 14px;border-radius:10px;border:1px solid #c9a86a;background:#1b1714;color:#f3ead9;text-align:center;box-shadow:0 10px 40px #000a}
#sim-ask p{margin:0 0 16px;font-size:15px}
#sim-ask button{min-width:96px;min-height:34px;margin:0 6px;border-radius:6px;border:1px solid #c9a86a80;background:#ffffff12;color:inherit;font:inherit;cursor:pointer}
#sim-ask button:focus{outline:2px solid #ffd35a;background:#ffd35a33}`;
  document.head.appendChild(style);

  // ===== 手機（觸控）：橫式版面、左手搖桿。網址加 ?touch 可以在電腦上看 =====
  const TOUCH = matchMedia('(pointer:coarse)').matches || /[?&]touch\b/.test(location.search);
  if (TOUCH) {
    document.body.classList.add('sim-touch');
    const vp = document.querySelector('meta[name=viewport]');
    if (vp) vp.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
    const css = document.createElement('style');
    css.textContent = `body.sim-touch{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;font-size:12px}
.sim-touch button,.sim-touch select,.sim-touch .sk{touch-action:manipulation}
.sim-touch .p{padding:6px 8px}.sim-touch h1{font-size:12px;margin:0 0 3px}.sim-touch h1 small{display:none}.sim-touch .sim-grip{display:none}
.sim-touch .sim-list{width:140px;font-size:11px}
.sim-touch #party{top:4px;left:max(4px,env(safe-area-inset-left))}
.sim-touch #party .r{min-height:19px;padding:0}.sim-touch .ic img{height:15px}.sim-touch .sim-deb small{font-size:9px}
.sim-touch #enemy{top:4px;left:auto;right:calc(52px + env(safe-area-inset-right))}
.sim-touch #enemy .n{font-size:11px}
.sim-touch #side{top:4px;right:max(4px,env(safe-area-inset-right));width:230px;max-height:calc(100% - 8px);z-index:6;touch-action:pan-y;overscroll-behavior:contain}
.sim-touch #side.min{width:auto}.sim-touch #side .keys,.sim-touch #side small{touch-action:pan-y}
.sim-touch #guide,.sim-touch #result,.sim-touch #sim-set>div{max-height:94vh;touch-action:pan-y;overscroll-behavior:contain;z-index:8}
.sim-touch #sim-tl{width:min(340px,44vw);left:calc(50% - min(170px,22vw));top:4px}
.sim-touch #sim-tl #todo{font-size:12px}
.sim-touch #castbar{width:240px;left:calc(50% - 120px);top:128px}.sim-touch #castbar .n{font-size:12px}
.sim-touch #debuffs{left:calc(50% - 150px);bottom:6px;min-width:120px}.sim-touch #debuffs>div:nth-of-type(1){max-width:170px}
.sim-touch #bar{left:auto;right:max(6px,env(safe-area-inset-right));bottom:6px;transform:none;gap:5px;padding:5px}
.sim-touch .sk{width:54px;height:50px;font-size:11px}.sim-touch .sk b{display:none}
.sim-touch #marker{top:184px;bottom:auto;padding:3px 6px;white-space:nowrap}.sim-touch #marker button{min-height:28px;padding:0 6px}
.sim-touch #sim-set>div{padding:10px 12px;overflow-x:hidden}
.sim-touch #buffs{max-width:110px}.sim-touch #toast{font-size:13px;z-index:7}
#sim-zone{position:fixed;left:0;bottom:0;width:40%;height:62%;touch-action:none}
#sim-stick{position:fixed;width:116px;height:116px;margin:-58px 0 0 -58px;border-radius:50%;border:2px solid #fff5;background:#0004;pointer-events:none;left:calc(84px + env(safe-area-inset-left));top:calc(100% - 84px);opacity:.6}
#sim-stick i{position:absolute;left:33px;top:33px;width:46px;height:46px;border-radius:50%;background:#fff9}
#sim-stick.on{opacity:1}
#sim-acts{position:fixed;right:max(8px,env(safe-area-inset-right));bottom:76px;display:flex;gap:10px;align-items:flex-end}
#sim-acts button{width:54px;height:54px;border-radius:50%;padding:0;font-size:12px;background:#2a201bcc;touch-action:none}
#sim-rotate{display:none;position:fixed;inset:0;z-index:200;background:#0d0b0a;align-items:center;justify-content:center;text-align:center;font-size:18px;padding:24px}
@media (orientation:portrait){.sim-touch #sim-rotate{display:flex}}`;
    document.head.appendChild(css);
  }
  // 搖桿和觸控按鈕併進 pollPad，各模擬器照手把的方式讀
  const stick = { x: 0, y: 0 }, taps = [];
  function touchControls(canvas) {
    canvas.style.touchAction = 'none';
    const zone = document.createElement('div'); zone.id = 'sim-zone';
    const base = document.createElement('div'); base.id = 'sim-stick'; base.innerHTML = '<i></i>';
    const acts = document.createElement('div'); acts.id = 'sim-acts';
    const turn = document.createElement('div'); turn.id = 'sim-rotate'; turn.textContent = '請把手機轉成橫式';
    canvas.after(zone, base); document.body.append(acts, turn); // 搖桿區排在面板前面，面板蓋在上面照常可以點
    const knob = base.firstChild, R = 46;
    let id = null, ox = 0, oy = 0;
    const move = e => {
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const l = Math.hypot(dx, dy);
      if (l > R) { dx *= R / l; dy *= R / l }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      const dead = l < 8;
      stick.x = dead ? 0 : dx / R; stick.y = dead ? 0 : dy / R;
    };
    const stop = () => { id = null; stick.x = stick.y = 0; knob.style.transform = base.style.left = base.style.top = ''; base.classList.remove('on') };
    zone.addEventListener('pointerdown', e => { // 按哪裡，搖桿就出現在哪裡
      if (id !== null) return;
      e.preventDefault(); id = e.pointerId; ox = e.clientX; oy = e.clientY;
      base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on');
      zone.setPointerCapture(id); move(e);
    });
    zone.addEventListener('pointermove', e => { if (e.pointerId === id) move(e) });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, e => { if (e.pointerId === id) stop() });
    addEventListener('blur', stop);
    for (const [label, b] of [['選目標', 15], ['跳躍', 0]]) {
      const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = label;
      btn.addEventListener('pointerdown', e => { e.preventDefault(); if (!asking()) taps.push({ b, m: [] }) });
      acts.appendChild(btn);
    }
    // 畫面上兩指開合＝縮放；第二指不要讓視角跟著亂轉
    const pts = new Map(); let gap = 0;
    const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) };
    addEventListener('pointerdown', e => {
      if (e.target !== canvas || e.pointerType !== 'touch') return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size > 1) { e.stopPropagation(); gap = spread(); canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: e.pointerId })) }
    }, true);
    addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size < 2) return;
      e.stopPropagation();
      const d = spread();
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: (gap - d) * 6, cancelable: true }));
      gap = d;
    }, true);
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.target === canvas && e.pointerType === 'touch') pts.delete(e.pointerId) }, true);
  }

  // 按住 handle 拖曳；scale 為 true 時右下角可拉大小（50%～200%）。位置和大小會記住
  function panel(el, handle, { key, scale = false } = {}) {
    if (key && TOUCH) key += '-touch';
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
  // live：戰鬥進行中。目前目標在列表上標示，它的讀條另外顯示在敵方詠唱欄
  let target = 0, count = 1, cast = null;
  const nextTarget = (dir = 1) => { target = (target + dir + count) % count };
  const castHtml = (name, skill, p) => `<div class="n"><span>${name}</span><span>${skill}</span></div><div class="eb"><i style="width:${Math.max(0, Math.min(1, p)) * 100}%"></i></div>`;
  // 敵方詠唱欄：準備和結算時顯示外框和範例，方便調整位置大小；戰鬥中只在目標讀條時出現
  function castBar() {
    const el = document.createElement('div'); el.id = 'castbar'; el.className = 'p';
    el.innerHTML = '<h1>敵方詠唱欄</h1><div></div>';
    if (!TOUCH) { el.style.left = Math.max(10, innerWidth / 2 - 150) + 'px'; el.style.top = '140px' }
    document.body.appendChild(el);
    panel(el, el.querySelector('h1'), { key: 'sim-castbar', scale: true });
    cast = { el, box: el.querySelector('div'), last: '' };
    showCast(null, false);
  }
  function showCast(row, live) {
    if (!cast) return;
    cast.el.classList.toggle('sim-live', live);
    cast.el.classList.toggle('sim-idle', live && !(row && row.cast));
    const html = live ? (row && row.cast ? castHtml(row.name, row.cast, row.p) : '') : castHtml('目標名稱', '招式名稱', 0.6);
    if (html !== cast.last) cast.box.innerHTML = cast.last = html;
  }
  function enemies(box, rows, live) {
    count = rows.filter(r => !r.off).length || 1; if (target >= count) target = 0; // off＝不可選中，要排在最後
    showCast(rows[target] && rows[target].off ? null : rows[target], !!live);
    const html = rows.map((r, i) => `<div class="e${r.off ? ' off' : i === target ? ' sel' : ''}"><div class="n"><span>${r.name}</span><b>${r.cast || ''}</b></div><div class="eb"><i style="width:${r.cast ? Math.max(0, Math.min(1, r.p)) * 100 : 0}%"></i></div></div>`).join('');
    if (box.simHtml !== html) box.innerHTML = box.simHtml = html;
  }

  // 示範模式：八人全由電腦操作。鏡頭自由移動（WASD／左類比），點小隊名單跟隨某個職位，再點一次取消
  function demo(list) {
    const d = { on: false, role: null, x: 0, z: 0 };
    const clamp = v => Math.max(-30, Math.min(30, v));
    list.addEventListener('pointerdown', e => {
      const row = e.target.closest('[data-role]');
      if (d.on && row && !e.button) d.role = d.role === row.dataset.role ? null : row.dataset.role;
    });
    d.set = on => { d.on = on; d.role = null; d.x = d.z = 0; list.classList.toggle('sim-demo', on) };
    // 回傳鏡頭要看的點；跟隨中一按移動就改回自由鏡頭
    d.focus = (actors, keys, pad, cam, dt) => {
      let f = (keys.KeyW || keys.MouseForward ? 1 : 0) - (keys.KeyS ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      if (!f && !s && pad) { f = -pad.ly; s = pad.lx }
      if (f || s) d.role = null;
      if (d.role) { d.x = actors[d.role].x; d.z = actors[d.role].z }
      else if (f || s) {
        const v = 12 * Math.max(1, cam.dist / 20) * dt / Math.max(1, Math.hypot(f, s)), sin = Math.sin(cam.yaw), cos = Math.cos(cam.yaw);
        d.x = clamp(d.x + (cos * s - sin * f) * v); d.z = clamp(d.z - (cos * f + sin * s) * v);
      }
      return d;
    };
    return d;
  }

  // 回到關卡選擇：離開前一定先確認。按鈕放在設定面板標題列；面板收合時只剩 +，要離開可按 Esc
  // 不用瀏覽器的 confirm()。開著時戰鬥暫停（各模擬器的主迴圈看 SIM.asking()），鍵盤和搖桿只操作彈窗
  let ask = null;
  let set = null; // 設定彈窗
  const HIDE_KEY = 'sim-timeline-hide'; // 想自己記機制順序的人：開打後收起時間軸分段
  let applyHide = () => {};
  const setOpen = () => !!set && set.style.display === 'flex';
  const rebinding = () => !!set.querySelector('.wait'); // 正在改鍵：按鍵和搖桿要交給模擬器
  const closeSet = () => { if (!set) return; const w = set.querySelector('.wait'); if (w) w.click(); set.style.display = 'none' };
  const asking = () => !!ask || setOpen() || paused;
  // 暫停：戰鬥停住，框框的外框和縮放把手會顯示出來可以調整，時間軸上多一顆設定鍵
  let paused = false, fighting = false, pauseBtn = null;
  function setPause(on) {
    if (on === paused) return;
    paused = on; document.body.classList.toggle('sim-paused', on);
    pauseBtn.textContent = on ? '繼續（P）' : '暫停（P）';
  }
  // 手機打到一半轉成直的：畫面被提示蓋住，先暫停；轉回橫的自己按繼續
  if (TOUCH) matchMedia('(orientation:portrait)').addEventListener('change', e => { if (e.matches && fighting) setPause(true) });
  const closeAsk = () => { if (ask) { ask.remove(); ask = null } };
  const askFocus = () => { const b = [...ask.querySelectorAll('button')]; b[b.indexOf(document.activeElement) === 0 ? 1 : 0].focus() };
  const askPress = () => (ask.contains(document.activeElement) ? document.activeElement : ask.querySelector('button')).click();
  function leave() {
    if (ask) return;
    ask = document.createElement('div'); ask.id = 'sim-ask';
    ask.innerHTML = '<div role="dialog" aria-modal="true" aria-label="返回選關"><p>要離開這一關，回到關卡選擇嗎？</p><button type="button">取消</button><button type="button">回到選關</button></div>';
    const [no, yes] = ask.querySelectorAll('button');
    no.onclick = closeAsk; yes.onclick = () => { location.href = '../index.html' };
    ask.addEventListener('pointerdown', e => { if (e.target === ask) closeAsk() });
    document.body.appendChild(ask); no.focus();
  }
  addEventListener('keydown', e => {
    if (!ask && setOpen()) {
      if (rebinding()) return;
      e.stopImmediatePropagation(); // 遊戲按鍵不動作；下拉選單和數字欄照常可以打字
      if (e.code === 'Escape') { e.preventDefault(); closeSet() }
      return;
    }
    if (!ask) {
      const typing = /SELECT|INPUT/.test(e.target.tagName);
      if (e.code === 'KeyP' && !e.ctrlKey && !e.altKey && !e.metaKey && !typing) {
        e.stopImmediatePropagation(); if (!e.repeat && (paused || fighting)) setPause(!paused);
      } else if (paused && e.code !== 'KeyR' && e.code !== 'Escape') e.stopImmediatePropagation(); // 暫停中只能繼續、重來、返回
      return;
    }
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.code === 'Escape') closeAsk();
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') askPress();
    else if (e.code === 'Tab' || e.code === 'ArrowLeft' || e.code === 'ArrowRight') askFocus();
  }, true);
  function leaveButton(before) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'back'; b.textContent = '返回選關'; b.title = '回到關卡選擇（Esc）';
    b.style.cssText = 'margin-left:auto;margin-right:6px;min-height:28px;padding:0 7px;line-height:1;font-size:12px;white-space:nowrap';
    b.onclick = () => { b.blur(); leave() };
    before.parentNode.insertBefore(b, before);
  }

  // 右側面板只留開打前常改的欄位（階段、跑法、職責）和開始；其餘收進「設定」彈窗。
  // extra：這一關額外的操作列 [[操作, 鍵盤滑鼠, 搖桿]]
  function compactPanel({ extra = [] } = {}) {
    closeButton(document.getElementById('gClose'));
    const q = id => document.getElementById(id), rowOf = id => q(id).closest('label');
    set = document.createElement('div'); set.id = 'sim-set';
    set.innerHTML = '<div class="p" role="dialog" aria-modal="true" aria-label="設定"><header>設定<button type="button"></button></header><div class="two"></div><h3>技能按鍵</h3></div>';
    document.body.appendChild(set); // 先掛上頁面，搬進來的欄位才找得到
    const box = set.firstChild, two = box.querySelector('.two');
    closeButton(box.querySelector('header button'));
    const gcdNote = rowOf('gcd').nextElementSibling;
    for (const id of ['mode', 'speed', 'hint', 'gcd']) two.appendChild(rowOf(id));
    if (gcdNote.tagName === 'SMALL') two.after(gcdNote);
    rowOf('hint').lastChild.textContent = ' 顯示提示';
    two.insertAdjacentHTML('beforeend', '<label class="chk"><input type="checkbox" id="tlhide"> 開始後不顯示時間軸</label>');
    const chks = document.createElement('div'); chks.className = 'chks'; // 兩個勾選框疊成一格，和旁邊的 GCD 一樣高
    rowOf('hint').before(chks); chks.append(rowOf('hint'), rowOf('tlhide'));
    q('tlhide').checked = !!load(HIDE_KEY).on;
    q('tlhide').onchange = e => { e.target.blur(); save(HIDE_KEY, { on: e.target.checked }); applyHide() };
    box.append(document.querySelector('#side .keys'), q('kbhelp'));
    const rows = [['移動', 'WASD', '左類比'], ['視角／縮放', '滑鼠拖曳／滾輪', '右類比'], ['滑鼠前進／技能', '左右鍵同按／點技能格', '—'], ['跳躍', '空白鍵', 'A'],
      ['選目標', 'Tab（Shift+Tab 反向）', '十字鍵 ←→'], ['開始／重來', 'R', 'Start'], ['暫停／繼續', 'P', 'Back'], ['返回選關', 'Esc', '—'], ...extra];
    box.insertAdjacentHTML('beforeend', '<h3>操作</h3><table><tr><th></th><th>鍵盤滑鼠</th><th>搖桿</th></tr>' +
      rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') +
      '</table><small>示範模式：八人全由電腦操作，WASD 移動鏡頭，點小隊名單跟隨職位（再點一次取消）。</small>');
    if (TOUCH) box.insertAdjacentHTML('beforeend', '<small>手機：左下角按住拖曳＝移動，畫面其他地方拖曳＝轉視角，兩指開合＝縮放；右下角是跳躍、選目標和技能。</small>');
    const note = q('note'); if (note) box.appendChild(note);
    const foot = document.createElement('div'); foot.className = 'foot';
    const open = document.createElement('button'); open.type = 'button'; open.id = 'setBtn'; open.textContent = '設定';
    foot.append(q('guideBtn'), open); q('side').appendChild(foot);
    open.onclick = () => { open.blur(); set.style.display = 'flex' };
    box.querySelector('header button').onclick = e => { e.currentTarget.blur(); closeSet() };
    set.addEventListener('pointerdown', e => { if (e.target === set) closeSet() });
  }

  // 機制時間軸：顯示目前打到哪一段；點或拖到某一段，就從那段開始（前面由電腦快轉跑完）
  // go：按下「從這裡開始」時呼叫。回傳 set(分段[[開始秒數, 名稱]], 結束秒數)、from()、update(目前秒數或 null)
  function timeline(go) {
    const el = document.createElement('div'); el.id = 'sim-tl'; el.className = 'p';
    el.innerHTML = '<h1><span>時間軸</span><button type="button" class="pause" hidden>暫停（P）</button><button type="button" class="go"></button></h1><div class="track"></div>';
    // 頁面原本的提示框（秒數、走位提示）併進來
    const clock = document.getElementById('clock'), todo = document.getElementById('todo'), hint = document.getElementById('top');
    el.querySelector('h1 span').appendChild(clock); el.appendChild(todo); hint.style.display = 'none';
    document.body.appendChild(el);
    if (!TOUCH) { el.style.left = Math.max(10, (innerWidth - el.offsetWidth) / 2) + 'px'; el.style.top = '10px' }
    panel(el, el.querySelector('h1 span'), { key: 'sim-timeline' });
    const toastEl = document.getElementById('toast'); if (toastEl) toastEl.style.top = 18 + el.offsetHeight + 'px';
    const track = el.querySelector('.track'), btn = el.querySelector('.go');
    pauseBtn = el.querySelector('.pause'); pauseBtn.onclick = () => { pauseBtn.blur(); setPause(!paused) };
    let segs = [], end = 1, pick = 0, now = -1, head = null, drag = false;
    const paint = () => {
      [...track.querySelectorAll('.sg')].forEach((d, i) => { d.classList.toggle('from', i === pick); d.classList.toggle('now', i === now) });
      btn.textContent = segs[pick] ? `從「${segs[pick][1]}」開始` : '';
    };
    const choose = e => {
      const i = [...track.querySelectorAll('.sg')].findIndex(d => e.clientX <= d.getBoundingClientRect().right + 1);
      pick = i < 0 ? segs.length - 1 : i; paint();
    };
    track.addEventListener('pointerdown', e => { e.preventDefault(); drag = true; choose(e); track.setPointerCapture(e.pointerId) });
    track.addEventListener('pointermove', e => { if (drag) choose(e) });
    track.addEventListener('pointerup', () => { drag = false });
    btn.onclick = () => { btn.blur(); setPause(false); go() };
    applyHide = () => el.classList.toggle('no-track', !!load(HIDE_KEY).on && fighting && !paused);
    return {
      set(list, last) {
        segs = list; end = last; pick = 0; now = -1;
        track.innerHTML = segs.map((g, i) => `<div class="sg" style="flex:${(i + 1 < segs.length ? segs[i + 1][0] : end) - g[0]} 1 auto" title="${g[1]}">${g[1]}</div>`).join('') + '<i class="head"></i>';
        head = track.querySelector('.head'); paint();
      },
      from: () => pick && segs[pick] ? segs[pick][0] : 0,
      resume: () => setPause(false),
      update(t) {
        fighting = t !== null; pauseBtn.hidden = !fighting; if (!fighting) setPause(false);
        applyHide();
        if (!head) return;
        const i = t === null ? -1 : segs.reduce((k, g, j) => t >= g[0] ? j : k, 0);
        if (i !== now) { now = i; paint() }
        head.style.display = i < 0 ? 'none' : 'block';
        if (i >= 0) { // 依所在那一段的實際寬度換算位置
          const d = track.children[i], next = i + 1 < segs.length ? segs[i + 1][0] : end;
          head.style.left = d.offsetLeft + d.offsetWidth * Math.max(0, Math.min(1, (t - segs[i][0]) / (next - segs[i][0]))) + 'px';
        }
      },
    };
  }

  // 打法說明的關閉鍵：固定在右上角的 X，捲動時也按得到
  function closeButton(x) {
    x.textContent = '✕'; x.title = '關閉（Esc）'; x.setAttribute('aria-label', '關閉'); x.classList.add('sim-x');
    if (x.parentElement.tagName === 'HEADER') return; // 標題列本來就固定
    const bar = document.createElement('div'); bar.className = 'sim-xbar';
    x.parentElement.prepend(bar); bar.appendChild(x);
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
    if (!TOUCH) { el.style.left = Math.max(10, innerWidth / 2 - 430) + 'px'; el.style.top = Math.max(10, innerHeight - 100) + 'px' } // 預設在技能列左邊
    document.body.appendChild(el);
    panel(el, el.querySelector('h1'), { key: 'sim-debuffs', scale: true });
    const list = el.querySelector('div'); let last = '';
    // live：戰鬥中只留圖示，外框和標題變透明
    return { set(html, live) { el.classList.toggle('sim-live', !!live); if (html !== last) { list.innerHTML = last = html; stack(list) } } };
  }

  // 場地標點：A～D 圓形、1～4 方形；地面發光框＋向上漸淡的光柱，字母飄在上方
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return new THREE.CanvasTexture(c) };
  const MARK_COL = { A: '#e5484d', B: '#e8c547', C: '#3d8bff', D: '#a05ce0', 1: '#e5484d', 2: '#e8c547', 3: '#3d8bff', 4: '#a05ce0' };
  // 顏色和大小固定在這裡，各關卡只給名稱和位置
  function marker(t, x, z) {
    const col = MARK_COL[t], size = 2.4;
    const square = t <= '9', group = new THREE.Group(), r = size / 2; group.position.set(x, 0, z);
    const ground = tex(128, 128, g => { g.beginPath(); if (square) g.rect(10, 10, 108, 108); else g.arc(64, 64, 54, 0, 7);
      g.fillStyle = col + '2e'; g.fill(); g.shadowColor = col; g.shadowBlur = 10; g.lineWidth = 6; g.strokeStyle = col; g.stroke(); g.stroke() });
    const glow = tex(256, 128, g => { const band = (x, w, a) => { const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, col + a); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(x, 0, w, 128) };
      band(0, 256, '99'); for (let x = 4; x < 256; x += 16) band(x, 4, 'ff') });
    const letter = tex(128, 128, g => { g.font = '700 92px "Noto Sans TC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.shadowColor = col; g.shadowBlur = 14; g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText(t, 64, 68); g.shadowBlur = 0; g.fillStyle = col; g.fillText(t, 64, 68) });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: ground, transparent: true, depthWrite: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.05; group.add(floor);
    const rad = square ? r * 0.9 * Math.SQRT2 : r * 0.9;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 2.6, square ? 4 : 32, 1, true),
      new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.y = 1.35; if (square) beam.rotation.y = Math.PI / 4; group.add(beam);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: letter, transparent: true, depthWrite: false }));
    sprite.scale.set(2.2, 2.2, 1); sprite.position.y = 4.6; group.add(sprite);
    return group;
  }

  // ===== 搖桿（標準配置）=====
  const NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '↑', '↓', '←', '→'];
  const MODS = [4, 5, 6, 7]; // 肩鍵和扳機可以當組合鍵
  let prev = [], used = {};
  function pollPad() {
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
    if (!gp && !TOUCH) { prev = []; return null }
    const now = gp ? gp.buttons.map(b => b.pressed || b.value > 0.5) : [], held = MODS.filter(i => now[i]), presses = taps.splice(0);
    const axes = gp ? gp.axes : [];
    now.forEach((down, i) => {
      if (MODS.includes(i)) {
        if (down && !prev[i]) used[i] = false;
        if (!down && prev[i] && !used[i]) presses.push({ b: i, m: [] }); // 單按肩鍵：放開時才算
      } else if (down && !prev[i]) { held.forEach(m => used[m] = true); presses.push({ b: i, m: held }) }
    });
    prev = now;
    if (ask) { // 彈窗開著：A 確定、B 取消、十字鍵左右換按鈕
      for (const p of presses) if (ask) { if (p.b === 0) askPress(); else if (p.b === 1) closeAsk(); else if (p.b === 14 || p.b === 15) askFocus() }
      return { presses: [], lx: 0, ly: 0, rx: 0, ry: 0 };
    }
    if (setOpen()) {
      if (rebinding()) return { presses, lx: 0, ly: 0, rx: 0, ry: 0 };
      if (presses.some(p => p.b === 1)) closeSet();
      return { presses: [], lx: 0, ly: 0, rx: 0, ry: 0 };
    }
    const axis = v => Math.abs(v || 0) > 0.2 ? v : 0;
    if ((paused || fighting) && presses.some(p => p.b === 8 && !p.m.length)) setPause(!paused); // Back 鍵暫停／繼續
    if (paused) return { presses: presses.filter(p => p.b === 9), lx: 0, ly: 0, rx: axis(axes[2]), ry: axis(axes[3]) };
    return { presses, lx: stick.x || axis(axes[0]), ly: stick.y || axis(axes[1]), rx: axis(axes[2]), ry: axis(axes[3]) };
  }
  const padLabel = p => p ? [...p.m, p.b].map(n => NAMES[n] || '鈕' + n).join('+') : '';
  const samePad = (a, b) => !!a && !!b && a.b === b.b && a.m.join() === b.m.join();
  // 預設：X 攻擊、Y 疾跑、B 防擊退（A 是跳躍、Start 是開始）
  const PAD_DEFAULT = { sprint: { b: 3, m: [] }, arms: { b: 1, m: [] }, atk: { b: 2, m: [] } };

  // 滑鼠：畫面上左右鍵一起按＝前進（放開任一鍵就停）；下方技能格可以直接點
  function mouse(canvas, keys, press) {
    if (TOUCH) touchControls(canvas);
    const set = e => { keys.MouseForward = (e.buttons & 3) === 3 };
    for (const t of ['pointerdown', 'pointermove', 'pointerup']) canvas.addEventListener(t, set);
    for (const t of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(t, () => { keys.MouseForward = false });
    Object.entries({ sk1: 'sprint', sk2: 'arms', sk3: 'atk', sk4: 'intr' }).forEach(([id, k]) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (!asking()) press(k) });
    });
  }

  return { mouse, panel, marker, view, castBar, nextTarget, target: () => target, enemies, remember, stack, debuffs, pollPad, padLabel, samePad, PAD_DEFAULT, demo, leave, leaveButton, asking, compactPanel, timeline };
})();
