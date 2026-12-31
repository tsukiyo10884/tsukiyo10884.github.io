'use strict';
// ===== 輸入 =====
const cam={yaw:0,pitch:0.95,dist:28};
SIM.view(cam);
let drag=null;
// 法系 Limit Break 瞄準中：游標在地板上的位置就是範圍中心，左鍵放下（右鍵仍可轉鏡頭）
const aimRay=new THREE.Raycaster();let cursor=null;
function aimAtCursor(){if(!cursor||!S||!S.aim)return;const b=canvas.getBoundingClientRect();
  aimRay.setFromCamera({x:(cursor.x-b.left)/b.width*2-1,y:1-(cursor.y-b.top)/b.height*2},camera);const{origin:o,direction:d}=aimRay.ray;if(d.y<-1e-3)moveAim(o.x-d.x*o.y/d.y,o.z-d.z*o.y/d.y)}
canvas.addEventListener('pointermove',e=>{cursor={x:e.clientX,y:e.clientY};aimAtCursor()},true);
canvas.addEventListener('pointerdown',e=>{if(!S||!S.aim||e.button!==0)return;e.stopImmediatePropagation();e.preventDefault();cursor={x:e.clientX,y:e.clientY};aimAtCursor();placeLB()},true);
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;cam.yaw-=(e.clientX-drag.x)*0.006;cam.pitch=Math.min(1.5,Math.max(0.12,cam.pitch+(e.clientY-drag.y)*0.005));drag={x:e.clientX,y:e.clientY}});
canvas.addEventListener('pointerup',()=>drag=null);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
SIM.mouse(canvas,keys,press);
canvas.addEventListener('wheel',e=>{e.preventDefault();cam.dist=Math.max(6,cam.dist+e.deltaY*0.02)},{passive:false});
let binds={sprint:{code:'Digit1',label:'1',pad:SIM.PAD_DEFAULT.sprint},arms:{code:'Digit2',label:'2',pad:SIM.PAD_DEFAULT.arms},atk:{code:'Digit3',label:'3',pad:SIM.PAD_DEFAULT.atk},intr:{code:'Digit4',label:'4',pad:{b:5,m:[]}}},waiting=null,gcd=CFG.ATK_CD,pad=null;
const BK=['sprint','arms','atk','intr'],MODS=['ControlLeft','ControlRight','AltLeft','AltRight','ShiftLeft','ShiftRight','MetaLeft','MetaRight','OSLeft','OSRight'];
try{const v=JSON.parse(localStorage.getItem('p8s-binds'));for(const k of BK)if(v&&v[k]&&v[k].code)binds[k]={pad:binds[k].pad,...v[k]}}catch(e){}
// 打斷／坦克 LB 鍵和絕龍詩共用（sim-bind-intr）
try{const v=JSON.parse(localStorage.getItem('sim-bind-intr'));if(v&&v.code)binds.intr={pad:binds.intr.pad,...v}}catch(e){}
const same=(a,b)=>a.code===b.code&&!!a.ctrl===!!b.ctrl&&!!a.alt===!!b.alt&&!!a.shift===!!b.shift;
const combo=e=>({code:e.code,ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey,label:(e.ctrlKey?'Ctrl+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+(e.code.startsWith('Digit')?e.code.slice(5):e.code.startsWith('Key')?e.code.slice(3):e.code)});
const HELP='點按鈕後按鍵盤或搖桿即可改鍵，可搭組合鍵；Esc 取消。';
function renderBinds(){for(const k of BK){$('kb'+k).textContent=waiting===k?'請按鍵…':`${binds[k].label}／${SIM.padLabel(binds[k].pad)}`;$('kb'+k).classList.toggle('wait',waiting===k);$('lb'+k).textContent=`${binds[k].label}・${SIM.padLabel(binds[k].pad)}`}}
const saveBinds=()=>{try{const {intr,...rest}=binds;localStorage.setItem('p8s-binds',JSON.stringify(rest));localStorage.setItem('sim-bind-intr',JSON.stringify(intr))}catch(err){}};
for(const k of BK)$('kb'+k).onclick=e=>{e.currentTarget.blur();waiting=waiting===k?null:k;renderBinds()};
$('kbhelp').textContent=HELP;renderBinds();
const setGcd=v=>{const x=parseFloat(v);if(x>0)gcd=Math.min(3.5,Math.max(1.5,x));$('gcd').value=gcd.toFixed(2)};
try{setGcd(localStorage.getItem('p8s-gcd'))}catch(e){}
$('gcd').onchange=e=>{setGcd(e.target.value);try{localStorage.setItem('p8s-gcd',gcd)}catch(err){}};

function useSprint(){S.sprintT=CFG.SPRINT_DUR;S.sprintCD=CFG.SPRINT_CD}
function useArms(){S.armsT=CFG.ARMS_DUR;S.armsCD=CFG.ARMS_CD}
const targets=()=>Object.values(BOSS).filter(b=>b.on&&b.target);
function useAtk(){const l=targets();if(!l.length){toast('目前沒有可以選中的目標');return}
  S.atkN++;S.atkCD=S.atkMax=gcd;S.lockT=CFG.ATK_LOCK;
  const a=actors[myRole],tgt=l[SIM.target()]||l[0];a.face=angOf(tgt.x-a.x,tgt.z-a.z);
  if(casts(myRole))S.cast={t:0,len:gcd*CFG.CAST_T/CFG.ATK_CD};else S.atkDone++}
function castStep(dt,px,pz){if(!S.cast)return;const a=actors[myRole],moved=Math.hypot(a.x-px,a.z-pz)>1e-4||a.jump>0,t0=S.cast.t;S.cast.t+=dt;
  if(S.dead[myRole]||(moved&&t0<S.cast.len-CFG.SLIDE)){S.cast=null;S.atkCD=0;S.lockT=0;S.atkInt++;toast('詠唱中斷（最後 0.5 秒前不能移動）')}
  else if(S.cast.t>=S.cast.len){S.cast=null;S.atkDone++}}
function runQueue(){
  if(S.dead[myRole]){S.qAtk=S.qSprint=S.qArms=false;return}
  if(S.qAtk&&S.atkCD<=0&&!S.cast){S.qAtk=false;useAtk()}
  if(S.qSprint&&S.sprintCD<=0&&S.lockT<=0){S.qSprint=false;useSprint()}
  if(S.qArms&&S.armsCD<=0&&S.lockT<=0){S.qArms=false;useArms()}}

addEventListener('keydown',e=>{
  if(waiting){e.preventDefault();
    if(e.code==='Escape'){waiting=null;renderBinds();return}
    if(MODS.includes(e.code)||e.metaKey)return;
    const c=combo(e);
    if(!c.ctrl&&!c.alt&&!c.shift&&['KeyW','KeyA','KeyS','KeyD','KeyR','KeyP'].includes(c.code)){$('kbhelp').textContent='W、A、S、D、R、P 已用於移動、重新開始和暫停';return}
    for(const o of BK)if(o!==waiting&&same(binds[o],c))binds[o]={...binds[waiting],pad:binds[o].pad};
    binds[waiting]={...c,pad:binds[waiting].pad};waiting=null;saveBinds();
    $('kbhelp').textContent=HELP;renderBinds();return}
  if(e.target.tagName==='SELECT'||e.target.type==='number')return;
  if(e.code==='Escape'){
    if($('guide').style.display==='block')$('guide').style.display='none';else if(!e.repeat){for(const k in keys)keys[k]=false;SIM.leave()}
    return}
  const hit=k=>same(binds[k],{code:e.code,ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey});
  const isSprint=hit('sprint'),isArms=hit('arms'),isAtk=hit('atk'),isLB=hit('intr'),skill=isSprint||isArms||isAtk||isLB;
  if(!skill&&(e.ctrlKey||e.altKey||e.metaKey))return;
  if(e.code==='Tab'&&!skill){e.preventDefault();if(!e.repeat)SIM.nextTarget(e.shiftKey?-1:1);return}
  if(skill||['KeyW','KeyA','KeyS','KeyD','KeyR','Space'].includes(e.code))e.preventDefault();
  keys[e.code]=true;
  if(e.code==='KeyR'&&!skill&&!e.repeat){start();return}
  if(e.code==='Space'&&!skill&&!e.repeat)jump();
  if(e.repeat)return;
  if(isAtk)press('atk');if(isLB)press('intr');if(isSprint)press('sprint');if(isArms)press('arms');
});
function jump(){if(demo.on||(S&&S.dead[myRole]))return;const a=actors[myRole];if(!a.jump)a.jump=1e-3}
function press(k){
  if(demo.on||!S||!running||S.dead[myRole])return;
  if(k==='intr')useLB()
  if(k==='atk'){if(S.atkCD<=0&&!S.cast)useAtk();else if(S.atkCD>0&&S.atkCD<=CFG.QUEUE)S.qAtk=true}
  if(k==='sprint'){if(S.sprintCD<=0&&S.lockT<=0)useSprint();else if(S.sprintCD>0&&S.sprintCD<=CFG.QUEUE)S.qSprint=true}
  if(k==='arms'){if(S.armsCD<=0&&S.lockT<=0)useArms();else if(S.armsCD>0&&S.armsCD<=CFG.QUEUE)S.qArms=true}}
function padStep(dt){pad=SIM.pollPad();if(!pad)return;
  for(const p of pad.presses){
    if(waiting){for(const o of BK)if(o!==waiting&&SIM.samePad(binds[o].pad,p))binds[o].pad=binds[waiting].pad;binds[waiting].pad=p;waiting=null;saveBinds();renderBinds();continue}
    const k=BK.find(k=>SIM.samePad(binds[k].pad,p));
    if(k)press(k);else if(!p.m.length&&p.b===0)jump();else if(!p.m.length&&p.b===9)start();else if(!p.m.length&&(p.b===14||p.b===15))SIM.nextTarget(p.b===15?1:-1)}
  cam.yaw-=pad.rx*2.5*dt;cam.pitch=Math.min(1.5,Math.max(0.12,cam.pitch+pad.ry*1.5*dt))}
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});

// ===== 打法說明 =====
function guideHtml(ph){
  const li=a=>'<ul>'+a.map(x=>`<li>${x}</li>`).join('')+'</ul>';
  return '<h3>新ミント（新 minto）：MT ST／H1 H2／D1 D2（近戰）、D3（遠敏）、D4（法系）</h3>'+
    Object.values(PHASES).map(p=>`<h3>${p.title}</h3>`+li(p.guide)).join('')+
    '<p><small>場地標記：1 在正中央，A・B・C・D 在 1 的北東南西圍成小圓，2 在正北場邊，3 在東北場邊。</small></p>'+
    '<p><small>各王的範圍大小、招式判定時間、移動路徑多數是照參考資料換算的估計值。不模擬傷害、補血、減傷、坦克無敵、打王進度與覺醒條件（都當作照打法順利完成）。</small></p>';
}

// ===== 介面 =====
function fillRoles(){let saved=null;try{saved=localStorage.getItem('uwu-role')}catch(e){}
  myRole=ROLES.includes(saved)?saved:'H1';$('role').innerHTML=ROLES.map(r=>`<option${r===myRole?' selected':''}>${r}</option>`).join('')}
$('role').onchange=e=>{e.target.blur();if(!running)myRole=e.target.value;try{localStorage.setItem('uwu-role',e.target.value)}catch(err){}};
SIM.remember($('hint'),'sim-hint');SIM.remember($('speed'),'sim-speed');timeScale=+$('speed').value;
$('hint').onchange=e=>{e.target.blur();if(!e.target.checked)$('todo').textContent=''};
for(const id of['party','enemy'])SIM.panel($(id),$(id).querySelector('.drag'),{key:'sim-'+id,scale:true});
$('speed').onchange=e=>{timeScale=+e.target.value;e.target.blur()};
$('go').onclick=e=>{e.currentTarget.blur();start()};$('again').onclick=e=>{e.currentTarget.blur();start()};
SIM.leaveButton($('smin'));
const tl=SIM.timeline(()=>start());
SIM.compactPanel();
SIM.remember($('phase'),'uwu-phase');
for(const[t,p]of Object.entries({A:[0,-7],B:[7,0],C:[0,7],D:[-7,0],1:[0,0],2:[0,-18.6],3:[13.2,-13.2]}))scene.add(SIM.marker(t,p[0],p[1]));
function applySetup(){const ph=PHASES[$('phase').value];setFloor($('phase').value);tl.set(ph.segs,ph.len);$('gtext').innerHTML=guideHtml()}
function idle(){running=false;S=null;toastT=0;$('toast').style.display='none';cleanup();applySetup();fillRoles();reset();$('result').style.display='none';$('todo').textContent='按「開始」';$('clock').textContent='';$('plist').innerHTML='';$('elist').innerHTML='';hintMk.visible=false}
$('phase').onchange=e=>{e.target.blur();idle()};
const demo=SIM.demo($('plist'));
$('mode').onchange=e=>{e.target.blur();if(!running){demo.set(e.target.value==='demo');myRole=$('role').value}};
$('smin').onclick=e=>{const m=$('side').classList.toggle('min');e.currentTarget.textContent=m?'+':'–';e.currentTarget.blur()};
$('guideBtn').onclick=e=>{e.currentTarget.blur();$('guide').style.display='block'};
$('gClose').onclick=()=>$('guide').style.display='none';

// ===== 畫面 =====
const debuffUI=SIM.debuffs();SIM.castBar();
const icon=d=>d.img?`<span class="ic" title="${d.k}"><img src="${d.img}" alt="${d.k}">${d.n?`<b class="stk">${d.n}</b>`:''}</span>${Math.max(0,d.end-S.t).toFixed(0)}`
  :`<span class="bf">${d.k}${d.end-S.t<60?' '+Math.max(0,d.end-S.t).toFixed(0):''}</span>`;
function renderUI(){
  tl.update(S&&running?S.t:null);
  if(!S)return;
  const casting=id=>S.casts.filter(([t,d,w])=>w===id&&S.t>=t&&S.t<t+d).pop();
  const rows=targets().concat(Object.values(BOSS).filter(b=>b.on&&!b.target)).map(b=>{const c=casting(b.id);return {name:b.name,cast:c&&c[3],p:c?(S.t-c[0])/c[1]:0,off:!b.target}});
  for(const[t,d,w,n]of S.casts)if(S.t>=t&&S.t<t+d&&!BOSS[w].on&&!rows.some(x=>x.name===BOSS[w].name))rows.push({name:BOSS[w].name,cast:n,p:(S.t-t)/d,off:true});
  SIM.enemies($('elist'),rows,running);
  $('clock').textContent=S.t.toFixed(1)+' 秒';
  const watch=!demo.on||!!demo.role;
  $('todo').textContent=!running?'':!watch?'示範中：點左側小隊名單跟隨職位（WASD 移動鏡頭）':$('hint').checked?tip(myRole):'';
  $('plist').innerHTML=ROLES.map(r=>`<div data-role="${r}" class="r${watch&&r===myRole?' me':''}${gone(r)?' dead':''}"><span>${r}</span><span>${S.deb[r].map(icon).join('')}</span></div>`).join('');SIM.stack($('plist'));
  const sk=(id,cd,max,txt)=>{const e=$(id);e.querySelector('.cd').style.height=(cd>0?cd/max*100:0)+'%';e.querySelector('.cdt').textContent=cd>0?txt:''};
  sk('sk1',S.sprintCD,CFG.SPRINT_CD,Math.ceil(S.sprintCD));sk('sk2',S.armsCD,CFG.ARMS_CD,Math.ceil(S.armsCD));sk('sk3',S.atkCD,S.atkMax||gcd,S.atkCD.toFixed(1));$('sk4').classList.toggle('off',!(S.lbWin&&S.lbWin.who===myRole&&!S.lbWin.done));
  $('mycast').style.display=running&&S.cast?'block':'none';if(S.cast)$('mycastbar').style.width=Math.min(100,S.cast.t/S.cast.len*100)+'%';
  const b=[];if(S.sprintT>0)b.push(`<span class="bf">疾跑 ${S.sprintT.toFixed(0)}</span>`);if(S.armsT>0)b.push(`<span class="bf">防擊退 ${S.armsT.toFixed(0)}</span>`);
  $('buffs').innerHTML=b.join('');debuffUI.set(watch?S.deb[myRole].map(icon).join(''):'',running);
}
let last_=performance.now(),uiT=0;
function tick(now){
  const rdt=Math.min(0.05,(now-last_)/1000);last_=now;
  padStep(rdt);
  if(S&&running&&!SIM.asking())step(rdt*timeScale);
  if(demo.role)myRole=demo.role;
  $('bar').style.display=demo.on?'none':'';
  for(const b of Object.values(BOSS)){b.g.visible=b.on;b.g.position.set(b.x,b.y,b.z);b.g.rotation.y=Math.PI-b.face;
    b.fire.visible=b.woke;if(b.woke)b.fire.scale.y=1+0.15*Math.sin(performance.now()/110)}
  for(const r of ROLES){const a=actors[r];if(a.jump&&(a.jump+=rdt)>=0.7)a.jump=0;
    a.g.position.set(a.x,a.jump?Math.sin(Math.PI*a.jump/0.7)*1.1:0,a.z);a.g.rotation.y=Math.PI-a.face;
    const down=!!(S&&S.down[r]);a.body.rotation.x=down?-Math.PI/2:0;a.body.position.y=down?0.3:0;
    const h=S&&!S.dead[r]&&S.head[r];a.mk.visible=!!h;if(h&&a.mk.material.map!==headMark(h.kind)){a.mk.material.map=headMark(h.kind);a.mk.material.needsUpdate=true}
    const sw=Math.sin(a.walk)*0.6;a.legL.rotation.x=sw;a.legR.rotation.x=-sw;a.armL.rotation.x=-sw*0.8;a.armR.rotation.x=sw*0.8}
  const me=demo.on?demo.focus(actors,keys,pad,cam,rdt):actors[myRole],watch=!demo.on||!!demo.role;myRing.visible=watch;place(myRing,actors[myRole]);
  if(S&&running&&watch&&$('hint').checked&&!gone(myRole)){hintMk.visible=true;place(hintMk,goal(myRole))}else hintMk.visible=false;
  for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.life-=rdt;f.g.children[0].material.opacity=f.op*Math.max(0,f.life/f.max);if(f.life<=0){scene.remove(f.g);flashes.splice(i,1)}}
  if(toastT>0&&(toastT-=rdt)<=0)$('toast').style.display='none';
  const hz=cam.dist*Math.cos(cam.pitch);
  camera.position.set(me.x+Math.sin(cam.yaw)*hz,cam.dist*Math.sin(cam.pitch)+1,me.z+Math.cos(cam.yaw)*hz);
  scene.fog.near=Math.max(60,cam.dist+40);scene.fog.far=scene.fog.near+70;
  camera.lookAt(me.x,1.2,me.z);
  if((uiT+=rdt)>0.05){uiT=0;renderUI()}
  aimAtCursor();
  renderer.render(scene,camera);requestAnimationFrame(tick);
}
idle();requestAnimationFrame(tick);
// 測試用（網址加 #auto）：八人全由電腦操作，快速跑完一輪
if(AUTO){window.seekTo=x=>{start();while(running&&S.t<x)step(1/30);running=false;renderUI();return S.log};
  window.sim=(n=1,phase)=>{if(phase){$('phase').value=phase;idle()}const out=[];for(let i=0;i<n;i++){start();while(running)step(1/30);out.push({log:S.log.filter(l=>!/ 放/.test(l)).slice(0,6),t:+S.t.toFixed(1),info:S.info})}renderUI();return out}}
