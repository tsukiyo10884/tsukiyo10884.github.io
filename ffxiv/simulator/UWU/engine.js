'use strict';
// ===== 可調參數（範圍大小與多數時間點為估計值）=====
const CFG={R:20,SPEED:6,BOT_MAX:16,SPRINT:1.3,SPRINT_DUR:10,SPRINT_CD:60,ATK_CD:2.5,
  ARMS_DUR:6,ARMS_CD:120,ATK_LOCK:1,CAST_T:1.5,SLIDE:0.5,QUEUE:0.5,KB_DUR:0.7,LB_DUR:8,GRACE:0.25};
const $=id=>document.getElementById(id);
const AUTO=location.hash==='#auto';
const D2R=Math.PI/180;
const P=(x,z)=>({x,z});
const V=a=>Array.isArray(a)?{x:a[0],z:a[1]}:a;
const pol=(deg,r)=>[Math.sin(deg*D2R)*r,-Math.cos(deg*D2R)*r]; // 0＝北，順時針
const angOf=(x,z)=>{let a=Math.atan2(x,-z);return a<0?a+2*Math.PI:a}; // 弧度
const degTo=(a,b)=>{a=V(a);b=V(b);return angOf(b.x-a.x,b.z-a.z)/D2R};
const angDiff=(a,b)=>{let d=Math.abs(a-b)%(2*Math.PI);return d>Math.PI?2*Math.PI-d:d};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const rotP=(deg,p,mx=1)=>{const c=Math.cos(deg*D2R),s=Math.sin(deg*D2R),x=p[0]*mx,z=p[1];return[x*c-z*s,x*s+z*c]}; // mx=-1 先左右鏡像，再順時針轉
const rotMap=(deg,m,mx=1)=>Object.fromEntries(Object.entries(m).map(([k,p])=>[k,rotP(deg,p,mx)]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.random()*a.length|0];
const lerp=(a,b,k)=>a+(b-a)*Math.max(0,Math.min(1,k));

// ===== 職位 =====
const ROLES=['MT','ST','H1','H2','D1','D2','D3','D4'];
const RCOL={M:0x3d7bff,S:0x3d7bff,H:0x3fbf5a,D:0xe04848};
const isTank=r=>r==='MT'||r==='ST';
const casts=r=>r==='H1'||r==='H2'||r==='D4';
const dirName=deg=>['北','東北','東','東南','南','西南','西','西北'][((Math.round(deg/45)%8)+8)%8];
// 「MT」「H1,H2」「*」之類的名單
const list=who=>who==='all'||who==='*'?ROLES:Array.isArray(who)?who:who.split(',');
const except=(...x)=>ROLES.filter(r=>!x.includes(r));

// ===== Three.js =====
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(55,1,0.5,10000);
scene.add(new THREE.HemisphereLight(0xfff0d0,0x33281a,0.95));
const sun=new THREE.DirectionalLight(0xffffff,0.6);sun.position.set(10,30,15);scene.add(sun);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}
function textSprite(txt,col,sx,sy){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(256,128,g=>{
  g.font='700 76px "Noto Sans TC",system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  g.lineWidth=16;g.strokeStyle='#000c';g.strokeText(txt,128,68);g.fillStyle=col;g.fillText(txt,128,68)}),transparent:true,depthTest:false}));
  sp.scale.set(sx,sy,1);sp.renderOrder=10;return sp}

// ===== 人物 =====
function makeHuman(col,label){
  const g=new THREE.Group(),body=new THREE.Group(),mat=new THREE.MeshLambertMaterial({color:col}),skin=new THREE.MeshLambertMaterial({color:0xe9c9a8});g.add(body);
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.24,0.8,10),mat);torso.position.y=1.15;body.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.21,12,10),skin);head.position.y=1.76;body.add(head);
  const nose=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.06,0.1),skin);nose.position.set(0,1.74,0.21);body.add(nose);
  const limb=(x,y,len,r,m)=>{const p=new THREE.Group();p.position.set(x,y,0);const l=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.85,len,8),m);l.position.y=-len/2;p.add(l);body.add(p);return p};
  const legL=limb(-0.13,0.76,0.76,0.1,mat),legR=limb(0.13,0.76,0.76,0.1,mat);
  const armL=limb(-0.38,1.5,0.66,0.07,skin),armR=limb(0.38,1.5,0.66,0.07,skin);
  const sp=textSprite(label,'#fff',1.5,0.75);sp.position.y=2.4;g.add(sp);
  const mk=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:false}));mk.scale.set(1.3,1.3,1);mk.position.y=3.5;mk.visible=false;mk.renderOrder=12;g.add(mk);
  scene.add(g);return {g,body,legL,legR,armL,armR,mat,mk}
}
// 頭上的點名標記（樣式為示意）
const headTex={};
const HEAD_ART={
  target(g){g.strokeStyle='#ffdd55';g.fillStyle='#ffb020';g.lineWidth=9;g.shadowColor='#ff8000';g.shadowBlur=12;g.beginPath();g.arc(64,64,46,0,7);g.stroke();g.beginPath();g.moveTo(34,42);g.lineTo(94,42);g.lineTo(64,100);g.closePath();g.fill()},
  stack(g){g.fillStyle='#ff9a30';g.shadowColor='#ffd060';g.shadowBlur=12;for(let i=0;i<4;i++){g.save();g.translate(64,64);g.rotate(i*Math.PI/2);g.beginPath();g.moveTo(0,-14);g.lineTo(-20,-52);g.lineTo(20,-52);g.closePath();g.fill();g.restore()}}};
const headMark=k=>headTex[k]||(headTex[k]=canvasTex(128,128,HEAD_ART[k]));

// ===== 地面範圍 =====
function groundMesh(geo,col,op,y=0.07){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;const g=new THREE.Group();g.add(m);g.position.y=y;scene.add(g);return g}
const circleGeo=r=>new THREE.CircleGeometry(r,48);
const ringGeo=(a,b)=>new THREE.RingGeometry(a,b,64);
const coneGeo=(len,half)=>new THREE.CircleGeometry(len,48,Math.PI/2-half*D2R,2*half*D2R);
const boxGeo=(w,h)=>new THREE.PlaneGeometry(w,h);
const flashes=[],props={};
function flash(geo,col,x,z,th=0,life=0.7,op=0.5){const g=groundMesh(geo,col,op);g.position.x=x;g.position.z=z;g.rotation.y=-th;flashes.push({g,life,max:life,op})}
function prop(key,make){drop(key);return props[key]=make()}
function drop(key){if(props[key]){scene.remove(props[key]);delete props[key]}}
function place(o,p){o.position.x=p.x;o.position.z=p.z;return o}

// ===== 共用狀態 =====
let S=null,running=false,timeScale=1,myRole='H1';
const actors={};
for(const r of ROLES)actors[r]={role:r,...makeHuman(RCOL[r[0]],r),x:0,z:0,face:0,walk:0,jump:0};
const hintMk=groundMesh(new THREE.RingGeometry(0.5,0.8,32),0xffd35a,0.9,0.12);hintMk.visible=false;
const myRing=groundMesh(new THREE.RingGeometry(0.9,1.05,32),0xffd35a,0.9,0.11);
const auto=()=>AUTO||!!(S&&(S.demo||S.skip));
const BOSS={},PHASES={};

let toastT=0;function toast(m){const e=$('toast');e.textContent=m;e.style.display='block';toastT=3}
const stamp=m=>`${S.t.toFixed(0)} 秒：${m}`;
const gone=r=>S.dead[r]||S.down[r];
function fail(r,msg){if(gone(r))return;S.dead[r]=true;actors[r].mat.color.set(0x555555);const me=r===myRole&&!S.demo,m=stamp(me?msg:`${r} ${msg}`);S.log.push(m);if(me||S.demo){S.fails.push(m);toast(msg)}}
function wipe(msg){if(S.wiped)return;S.wiped=true;const m=stamp(msg);S.fails.push(m);S.log.push(m);toast(msg)}
const alive=()=>ROLES.filter(r=>!gone(r));
const at=r=>P(actors[r].x,actors[r].z);
// 角色、王或場上物件的目前位置
function where(x){
  if(typeof x==='function')return V(x());
  if(typeof x!=='string')return V(x);
  if(actors[x])return at(x);
  if(BOSS[x])return P(BOSS[x].x,BOSS[x].z);
  const o=S.objs[x];return o?P(o.x,o.z):P(0,0)}

// ===== 腳本工具 =====
// 弱化狀態圖示（沒列到的用文字標籤）
const DEB_ICON={'低氣壓':'lowpressure','火獄之鎖':'fetters','灼熱':'searing','吸附式炸彈':'viscous','炸彈':'viscous'};
function E(t,fn){const e={t,fn},l=S.ev;let i=l.length;while(i>S.evi&&l[i-1].t>t)i--;l.splice(i,0,e)}
const sorted=(l,t,v)=>{let i=l.length;while(i&&l[i-1][0]>t)i--;l.splice(i,0,[t,v])};
const last=(l,t)=>{let v=null;for(const[k,x]of l){if(k>t)break;v=x}return v};
function goalW(r,t=S.t){return last(S.way[r],t)}
function goal(r,t=S.t){const w=goalW(r,t);if(!w)return at(r);return V(typeof w.p==='function'?w.p(r):w.p)}
const tip=(r,t=S.t)=>last(S.tips[r],t)||'';
function uid(){return 'u'+(S.uid++)}

// 一段劇本：時間都相對於 T0
function sc(T0){
  const T=t=>T0+t;
  const c={T0,
    at(t,fn){E(T(t),fn);return c},
    // 走位：t 開始往目標走，dur 秒內要到
    mv(who,t,dur,p){for(const r of list(who))sorted(S.way[r],T(t),{p,by:T(t+dur)});return c},
    each(map,t,dur){for(const[r,p]of Object.entries(map))c.mv(r,t,dur,p);return c},
    walk(who,t,dur,pts){const d=dur/pts.length;pts.forEach((p,i)=>c.mv(who,t+i*d,d,p));return c},
    tip(t,map){for(const[who,txt]of Object.entries(map))if(who!=='*')for(const r of who.split(','))sorted(S.tips[r],T(t),txt);
      if(map['*']){const named=Object.keys(map).filter(k=>k!=='*').join(',').split(',');for(const r of ROLES)if(!named.includes(r))sorted(S.tips[r],T(t),map['*'])}return c},
    // 王
    boss(t,id,p,face){E(T(t),()=>{const b=BOSS[id],q=where(p);b.x=q.x;b.z=q.z;b.y=0;b.ft=b.lp=null;b.on=true;b.target=true;if(face!==undefined)b.face=face*D2R});return c},
    unboss(t,id){E(T(t),()=>{BOSS[id].on=false});return c},
    untarget(t,id){E(T(t),()=>{BOSS[id].target=false});return c},
    bmv(t,dur,id,p){E(T(t),()=>tween(BOSS[id],where(p),dur));return c},
    turn(t,id,deg){E(T(t),()=>{const b=BOSS[id],d=(typeof deg==='function'?deg():deg)*D2R-b.face;b.ft={from:b.face,d:Math.atan2(Math.sin(d),Math.cos(d)),t0:S.t,dur:0.6}});return c},
    // 王跳到指定位置（拋物線）
    leap(t,dur,id,p,h=12){E(T(t),()=>{const b=BOSS[id],q=where(p);b.tw=null;b.target=false;b.lp={x0:b.x,z0:b.z,x1:q.x,z1:q.z,t0:S.t,dur,h}});return c},
    woke(t,id){E(T(t),()=>{BOSS[id].woke=true});return c},
    cast(t,dur,id,name){S.casts.push([T(t),dur,id,name]);return c},
    // 場上物件（分身、楔、岩石、球、雜兵）
    obj(t0,t1,id,p,make,o={}){E(T(t0),()=>{const q=where(p),g=prop(id,make);place(g,q);if(o.face!==undefined)g.rotation.y=Math.PI-o.face*D2R;S.objs[id]={x:q.x,z:q.z,g,id}});
      if(t1!==null)E(T(t1),()=>{drop(id);delete S.objs[id]});return c},
    omv(t,dur,id,p){E(T(t),()=>{const o=S.objs[id];if(o)tween(o,where(p),dur)});return c},
    // 跟著連線目標走，貼到身位圈旁（相距 gap）就停
    follow(t0,t1,id,who,gap,speed,ready){E(T(t0),()=>{const mine=S,end=T(t1);S.live.push(dt=>{if(S!==mine||S.t>end)return;const o=S.objs[id];if(!o||gone(who)||(ready&&!ready()))return;
      const a=where(who),dx=a.x-o.x,dz=a.z-o.z,l=Math.hypot(dx,dz);if(l<=gap)return;const k=Math.min(l-gap,speed*dt)/l;o.x+=dx*k;o.z+=dz*k;place(o.g,o)})});return c},
    tether(t,dur,a,b,col=0x60ff90){const key=uid();E(T(t),()=>{const end=S.t+dur,mine=S;S.live.push(()=>{if(S!==mine)return;if(S.t>end){drop(key);return}tetherLine(key,where(a),where(b),col)})});return c},
    mark(t,dur,who,kind){for(const r of list(who))E(T(t),()=>{S.head[r]={kind,end:S.t+dur}});return c},
    badge(who,t0,t1,text){const[,base,n]=text.match(/^(.*?)×?(\d*)$/),img=DEB_ICON[base]&&`icons/${DEB_ICON[base]}.png`;
      for(const r of list(who))E(T(t0),()=>{S.deb[r]=S.deb[r].filter(d=>d.k!==text);S.deb[r].push({k:text,end:T(t1),text,img,n})});return c},
    unbadge(t,who,text){for(const r of list(who))E(T(t),()=>{S.deb[r]=S.deb[r].filter(d=>d.k!==text)});return c},
    aoe(t,d,shape,o={}){aoe(T(t),d,shape,o);return c},
    rw(t){E(T(t),()=>{flash(ringGeo(0.5,CFG.R),0xffc080,0,0,0,0.5,0.25)});return c},
    say(t,msg){E(T(t),()=>toast(msg));return c},
    down(t0,t1,who){for(const r of list(who)){E(T(t0),()=>{if(!S.dead[r])S.down[r]=true});if(t1!==null)E(T(t1),()=>{delete S.down[r]})}return c},
    hold(t0,t1,who){for(const r of list(who)){E(T(t0),()=>{S.held[r]=true});E(T(t1),()=>{delete S.held[r]})}return c},
    // 外圈崩落前 3 秒，地板上先閃預兆
    arena(t,r){E(T(t)-3,()=>{const g=prop('arenaWarn',()=>groundMesh(ringGeo(r,S.R+0.3),0xff5a10,0.5,0.06)),mine=S,end=T(t);S.live.push(()=>{if(S===mine&&S.t<end)g.children[0].material.opacity=0.35+0.25*Math.sin(S.t*9)})});
      E(T(t),()=>{drop('arenaWarn');setArena(r)});return c},
    // 擊退：arms＝打法要大家開防擊退
    kb(t,from,d,{arms=false,who=ROLES}={}){E(T(t),()=>{for(const r of alive()){if(!who.includes(r))continue;const a=actors[r];
      if(r===myRole&&!auto()){if(S.armsT>0)continue}else if(arms)continue;
      const f=where(from),th=angOf(a.x-f.x,a.z-f.z);let x=a.x+Math.sin(th)*d,z=a.z-Math.cos(th)*d;const l=Math.hypot(x,z),m=S.R-0.5;if(l>m){x*=m/l;z*=m/l}a.kb={x0:a.x,z0:a.z,x1:x,z1:z,k:0}}});return c},
    // 飛翎雨：t 時在每個人腳下出小圈，gd 秒後落下
    cry(t,gd=1.5){E(T(t),()=>toast('迦樓羅鳴叫！'));
      E(T(t),()=>{for(const r of alive())aoeNow(S.t,gd,{k:'c',p:at(r),r:3},{col:0x70e0b0,msg:'被飛翎雨打到（鳴叫之後要離開原地）'})});return c},
    lb(t0,t1,role,name,failMsg){lbWindow(T(t0),T(t1),role,name,failMsg);return c}
  };
  return c}
function tween(o,p,dur){o.tw={x0:o.x,z0:o.z,x1:p.x,z1:p.z,t0:S.t,dur:Math.max(0.05,dur)}}
function tweenStep(o){
  if(o.ft){const f=o.ft,k=Math.min(1,(S.t-f.t0)/f.dur);o.face=f.from+f.d*k*k*(3-2*k);if(k>=1)o.ft=null}
  if(o.lp){const l=o.lp,k=Math.min(1,(S.t-l.t0)/l.dur);o.x=lerp(l.x0,l.x1,k);o.z=lerp(l.z0,l.z1,k);o.y=l.h*4*k*(1-k);if(k>=1){o.lp=null;o.y=0;o.target=true}}
  const w=o.tw;if(!w)return;const k=Math.min(1,(S.t-w.t0)/w.dur);o.x=lerp(w.x0,w.x1,k);o.z=lerp(w.z0,w.z1,k);if(o.g)place(o.g,o);if(k>=1)o.tw=null}
function tetherLine(key,a,b,col){const o=props[key]||prop(key,()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,1,8),new THREE.MeshBasicMaterial({color:col}));scene.add(m);return m});
  const va=new THREE.Vector3(a.x,1.6,a.z),vb=new THREE.Vector3(b.x,1.2,b.z),d=vb.clone().sub(va),l=d.length()||0.01;o.scale.y=l;o.position.copy(va).addScaledVector(d,0.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())}

// ===== 範圍與判定 =====
// shape：{k:'c',p|on|snap,r}、{k:'o',p,r0,r1}、{k:'v',src,dir|to,arc,r}、{k:'box',p,rot,w,h}
function resolveShape(s){
  const o={...s};
  if(s.k==='v'){o.src=where(s.src);o.dir=s.to!==undefined?degTo(o.src,where(s.to)):typeof s.dir==='function'?s.dir():s.dir;o.p=o.src}
  else{o.p=where(s.snap!==undefined?s.snap:s.on!==undefined?s.on:s.p);if(s.src!==undefined)o.src=where(s.src);if(typeof s.rot==='function')o.rot=s.rot()}
  return o}
function inside(o,q,g=CFG.GRACE){
  const d=dist(q,o.p);
  if(o.k==='c')return d<o.r-g;
  if(o.k==='o')return d>o.r0+g&&d<o.r1;
  if(o.k==='v')return d<o.r-g&&(d<0.8||angDiff(angOf(q.x-o.p.x,q.z-o.p.z),o.dir*D2R)<o.arc/2*D2R-g/Math.max(1,d));
  const dx=q.x-o.p.x,dz=q.z-o.p.z,s=Math.sin(o.rot*D2R),c=Math.cos(o.rot*D2R);
  return Math.abs(dx*s-dz*c)<o.h/2&&Math.abs(dx*c+dz*s)<o.w/2-g}
function shapeGeo(o){return o.k==='c'?circleGeo(o.r):o.k==='o'?ringGeo(o.r0,o.r1):o.k==='v'?coneGeo(o.r,o.arc/2):boxGeo(o.w,o.h)}
const shapeTh=o=>o.k==='v'?o.dir*D2R:o.k==='box'?o.rot*D2R:0;
function aoe(t,d,shape,o){const key='aoe'+S.uid++;
  E(t,()=>aoeNow(t,d,shape,o,key))}
function aoeNow(t,d,shape,o,key='aoe'+S.uid++){
  const snap=resolveShape(shape),follow=shape.on!==undefined,col=o.col||0xff7030;
  if(o.tele!==false){const g=prop(key,()=>groundMesh(shapeGeo(snap),col,0.2));place(g,snap.p);g.rotation.y=-shapeTh(snap);
    if(follow){const mine=S,end=t+d;S.live.push(()=>{if(S===mine&&S.t<end&&props[key])place(props[key],where(shape.on))})}}
  E(t+d,()=>{drop(key);judge(follow||shape.late?resolveShape(shape):snap,o,col)})}
function judge(s,o,col){
  if(o.flash!==false)flash(shapeGeo(s),col,s.p.x,s.p.z,shapeTh(s),0.6,0.45);
  const msg=o.msg||'被範圍打到',hit=alive().filter(r=>!S.held[r]&&inside(s,at(r),o.need?-CFG.GRACE:CFG.GRACE));
  if(o.first){ // 直線上最前面的人擋下
    const from=s.src||s.p,f=hit.sort((a,b)=>dist(at(a),from)-dist(at(b),from))[0];
    if(f&&!o.first.includes(f))fail(f,msg);else if(!f&&o.first.some(r=>!gone(r)))wipe(`${o.first.join('、')} 沒有在前面擋住 → ${msg}`);return}
  if(o.need){const n=hit.length,want=Math.min(o.need,alive().length);if(n<want){wipe(`${o.name||'分攤'}只有 ${n} 人（要 ${want} 人） → 全滅`);return}}
  if(o.must)for(const r of list(o.must))if(!gone(r)&&!hit.includes(r))fail(r,o.mustMsg||'沒有進分攤／接招的範圍');
  if(o.allow){const ok=list(o.allow);for(const r of hit)if(!ok.includes(r))fail(r,msg)}
  else if(!o.need&&!o.must&&!o.share)for(const r of hit)fail(r,msg)}

// ===== 移動 =====
const keys={};
function moveActor(a,vx,vz,dt,moving){a.x+=vx*dt;a.z+=vz*dt;if(moving){a.face=angOf(vx,vz);a.walk+=dt*10}else a.walk*=0.8}
function botMove(r,dt){const a=actors[r],w=goalW(r);if(!w){moveActor(a,0,0,dt,false);return}
  const p=goal(r),dx=p.x-a.x,dz=p.z-a.z,l=Math.hypot(dx,dz);
  if(l<=0.08){moveActor(a,0,0,dt,false);return}
  const need=l/Math.max(0.12,w.by-S.t),sp=Math.min(l/dt,Math.max(CFG.SPEED,Math.min(CFG.BOT_MAX,need)));
  moveActor(a,dx/l*sp,dz/l*sp,dt,true)}
function kbStep(a,dt){const k=a.kb;k.k=Math.min(1,k.k+dt/CFG.KB_DUR);const e=1-(1-k.k)*(1-k.k);a.x=k.x0+(k.x1-k.x0)*e;a.z=k.z0+(k.z1-k.z0)*e;a.walk=0;if(k.k>=1)a.kb=null}

// ===== Limit Break =====
function lbWindow(t0,t1,role,name,failMsg){
  E(t0,()=>{S.lbWin={done:false,who:role,name,t0:S.t,until:t1};if(role===myRole&&!auto())toast(`現在按 Limit Break：${name}`)});
  E(t0+0.8,()=>{const w=S.lbWin;if(!w||w.done)return;if(w.who!==myRole||auto()){if(S.dead[w.who])return;w.done=true;castLB(w.who,w.name)}});
  E(t1,()=>{if(S.lbWin&&!S.lbWin.done)wipe(failMsg||`${name} 沒有放`);S.lbWin=null;S.aim=null;drop('lbAim')})}
// 法系 Limit Break：範圍跟著游標走，點一下才放下
const LB_R=15,CASTER_LB='法系 Limit Break';
function moveAim(x,z){if(!S||!S.aim)return;const d=Math.hypot(x,z),k=d>CFG.R?CFG.R/d:1;S.aim={x:x*k,z:z*k};if(props.lbAim)place(props.lbAim,S.aim)}
function placeLB(){const w=S&&S.lbWin;if(!w||w.done||!S.aim||S.dead[myRole])return;const p=S.aim;w.done=true;S.aim=null;drop('lbAim');castLB(myRole,w.name,p)}
function castLB(r,name,pos){const a=actors[r];
  if(name===CASTER_LB){const p=pos||{x:0,z:0};flash(circleGeo(LB_R),0xb070ff,p.x,p.z,0,1,0.45);
    let left=0;for(const[k,o]of Object.entries(S.objs))if(k.startsWith('bit')){if(dist(P(o.x,o.z),P(p.x,p.z))<=LB_R){drop(k);delete S.objs[k]}else left++}
    S.log.push(stamp(`${r} 放${name}`));toast(`${r===myRole?'':r+' '}${name}！`);if(left)wipe(`法系 Limit Break 沒有罩到全部的魔導浮游砲（漏了 ${left} 座）`);return}
  if(isTank(r)){S.lbUntil=S.t+CFG.LB_DUR;for(const o of alive()){S.deb[o]=S.deb[o].filter(d=>d.k!=='銅牆鐵壁');S.deb[o].push({k:'銅牆鐵壁',img:'../UCOB/icons/tanklb.png',end:S.t+CFG.LB_DUR})}}
  flash(circleGeo(20),0x60b0ff,a.x,a.z,0,1,0.3);S.log.push(stamp(`${r} 放${name}`));toast(`${r===myRole?'':r+' '}${name}！`)}
function useLB(){if(!S||S.dead[myRole])return;const w=S.lbWin;
  if(w&&w.who===myRole){if(w.done)return;
    if(w.name!==CASTER_LB){w.done=true;castLB(myRole,w.name);return}
    if(S.aim){placeLB();return} // 再按一次＝放在目前的位置
    S.aim={x:0,z:0};prop('lbAim',()=>groundMesh(circleGeo(LB_R),0xb070ff,0.28,0.09));toast('把範圍移到浮游砲上，點一下放下');return}
  if(isTank(myRole))wipe('坦克 LB 開在不需要的時機 → 之後沒有 LB 可用');else toast('現在不是你放 Limit Break 的時機')}

// ===== 場地 =====
let arenaVoid=null;
function setArena(r){if(S)S.R=r;if(arenaVoid){scene.remove(arenaVoid);arenaVoid=null}
  if(r<CFG.R){arenaVoid=groundMesh(ringGeo(r,CFG.R+0.3),0x020100,0.9,0.04)}}

// ===== 主迴圈 =====
function step(dt){
  S.t+=dt;
  for(const k of['sprintT','sprintCD','armsT','armsCD','atkCD','lockT'])S[k]=Math.max(0,S[k]-dt);
  runQueue();
  const px0=actors[myRole].x,pz0=actors[myRole].z;
  for(const r of ROLES){const a=actors[r];
    if((S.dead[r]&&!auto())||S.down[r]){a.walk=0;a.kb=null;continue}
    if(a.kb){kbStep(a,dt);continue}
    if(S.held[r]){a.walk=0;continue}
    if(r===myRole&&!auto()){
      let f=(keys.KeyW||keys.MouseForward?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);if(!f&&!s&&pad){f=-pad.ly;s=pad.lx}
      const fx=-Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),rx=-fz,rz=fx;
      const vx=fx*f+rx*s,vz=fz*f+rz*s,l=Math.hypot(vx,vz),sp=CFG.SPEED*(S.sprintT>0?CFG.SPRINT:1);
      if(l>0)moveActor(a,vx/l*sp,vz/l*sp,dt,true);else moveActor(a,0,0,dt,false);
    }else if(!S.dead[r])botMove(r,dt);
  }
  for(const r of ROLES){const a=actors[r],d=Math.hypot(a.x,a.z);if(d>CFG.R-0.3){a.x*=(CFG.R-0.3)/d;a.z*=(CFG.R-0.3)/d}}
  castStep(dt,px0,pz0);
  for(const b of Object.values(BOSS))tweenStep(b);
  for(const o of Object.values(S.objs))tweenStep(o);
  while(S.evi<S.ev.length&&S.ev[S.evi].t<=S.t){S.ev[S.evi++].fn();if(S.wiped)break}
  for(const f of S.live)f(dt);
  if(S.R<CFG.R)for(const r of alive())if(Math.hypot(actors[r].x,actors[r].z)>S.R+0.1)fail(r,'掉出場外（泰坦階段外圈地板會崩落）');
  for(const r of ROLES){S.deb[r]=S.deb[r].filter(d=>S.t<d.end);if(S.head[r]&&S.t>S.head[r].end)delete S.head[r]}
  if(!ROLES.some(r=>!S.dead[r]))wipe('全員倒地 → 全滅');
  if(S.wiped||S.t>=S.len)finish();
}

// ===== 流程 =====
function cleanup(){for(const k in props)drop(k);flashes.splice(0).forEach(f=>scene.remove(f.g));for(const b of Object.values(BOSS)){b.on=false;b.g.visible=false;b.tw=b.ft=b.lp=null;b.y=0;b.woke=false}if(arenaVoid){scene.remove(arenaVoid);arenaVoid=null}}
function reset(){for(const r of ROLES){const a=actors[r];a.mat.color.set(RCOL[r[0]]);a.mk.visible=false;a.walk=0;a.jump=0;a.kb=null}
  ROLES.forEach((r,i)=>{const a=actors[r];a.x=(i-3.5)*1.6;a.z=6;a.face=0})}
function newState(){const o=()=>Object.fromEntries(ROLES.map(r=>[r,[]]));
  return {t:0,fails:[],log:[],dead:{},down:{},held:{},ev:[],evi:0,way:o(),tips:o(),deb:o(),casts:[],objs:{},live:[],head:{},uid:0,info:[],R:CFG.R,lbUntil:0,lbWin:null,
    sprintT:0,sprintCD:0,armsT:0,armsCD:0,atkCD:0,lockT:0,cast:null,atkDone:0,atkN:0,atkInt:0}}
function start(){
  tl.resume();
  for(const k in keys)keys[k]=false;
  $('side').classList.add('min');$('smin').textContent='+';
  cleanup();const dm=$('mode').value==='demo';if(dm!==demo.on)demo.set(dm);myRole=demo.role||$('role').value;reset();
  S=newState();S.demo=dm;S.phase=$('phase').value;
  const ph=PHASES[S.phase];S.len=ph.len;ph.build();
  ROLES.forEach(r=>{const w=S.way[r][0];if(w){const p=V(w[1].p),a=actors[r];a.x=p.x;a.z=p.z;a.face=angOf(-a.x,-a.z)}});
  step(0.001);
  if(AUTO){window.S=S;window.A=actors}
  running=true;$('result').style.display='none';$('guide').style.display='none';
  const from=tl.from();if(from>S.t){S.skip=true;while(running&&S.t<from)step(1/30);S.skip=false; // 快轉到時間軸選的段落，這段由電腦代打
    flashes.splice(0).forEach(f=>scene.remove(f.g));$('toast').style.display='none';S.sprintCD=S.armsCD=S.atkCD=S.lockT=0;S.cast=null}}
function finish(){running=false;
  const ok=!S.fails.length;$('rTitle').textContent=S.demo&&ok?'示範結束':ok?'成功！':'失敗';$('rTitle').style.color=ok?'var(--ok)':'var(--bad)';
  const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  $('rList').innerHTML=(ok?(S.demo?[]:['走位全部正確。']):S.fails.slice(0,12)).concat(S.info.length?'本次：'+S.info.join('、'):[],S.demo?[]:casts(myRole)?`攻擊：按下 ${S.atkN} 次（詠唱完成 ${S.atkDone}、中斷 ${S.atkInt}）`:`攻擊：按下 ${S.atkN} 次`).map(s=>`<li>${esc(s)}</li>`).join('');
  $('result').style.display='block'}
