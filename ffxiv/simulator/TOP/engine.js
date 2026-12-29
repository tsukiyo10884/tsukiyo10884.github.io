// 絕歐米茄模擬器引擎：各階段（p1.js～p6.js）用 TOP.add() 註冊機制，這裡負責畫面、移動、判定和介面
'use strict';
const TOP = (() => {
const CFG={R:20,SPEED:6,SPRINT:1.3,SPRINT_DUR:10,SPRINT_CD:60,ATK_CD:2.5,ARMS_DUR:6,ARMS_CD:120,ATK_LOCK:1,CAST_T:1.5,SLIDE:0.5,QUEUE:0.5};
const ROLES=['MT','ST','H1','H2','D1','D2','D3','D4'];
const PRI=['H1','MT','ST','D1','D2','D3','D4','H2']; // 攻略的全場優先級（高→低）
const CAST_ROLES=['H1','H2','D4'];
const D2R=Math.PI/180;
const $=id=>document.getElementById(id);
const AUTO=location.hash.startsWith('#auto');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.random()*a.length|0];
const rnd=n=>Math.random()*n|0;
const P=(x,z)=>({x,z});
// 座標：北＝-z，東＝+x；角度（度）從北順時針
const polar=(deg,r,c)=>({x:(c?c.x:0)+Math.sin(deg*D2R)*r,z:(c?c.z:0)-Math.cos(deg*D2R)*r});
const angOf=(x,z)=>{const a=Math.atan2(x,-z)/D2R;return a<0?a+360:a};
const dirTo=(a,b)=>angOf(b.x-a.x,b.z-a.z);
const angDiff=(a,b)=>{const d=Math.abs(a-b)%360;return d>180?360-d:d};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const byPri=list=>list.slice().sort((a,b)=>PRI.indexOf(a)-PRI.indexOf(b));
const val=v=>typeof v==='function'?v():v;

// ===== 範圍形狀 =====
// {t:'circle',x,z,r} {t:'ring',x,z,r0,r1} {t:'cone',x,z,dir,half,len} {t:'rect',x,z,dir,w,back,len} {t:'half',x,z,dir}（dir 那一側的半場）
const circle=(c,r)=>({t:'circle',x:c.x,z:c.z,r});
const ring=(r0,r1,c)=>({t:'ring',x:c?c.x:0,z:c?c.z:0,r0,r1});
const cone=(c,dir,half,len=45)=>({t:'cone',x:c.x,z:c.z,dir,half,len});
const rect=(c,dir,w,len=45,back=0)=>({t:'rect',x:c.x,z:c.z,dir,w,len,back});
const half=(c,dir)=>({t:'half',x:c.x,z:c.z,dir});
function inShape(p,s,pad=0){
  const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz);
  if(s.t==='circle')return d<s.r+pad;
  if(s.t==='ring')return d>s.r0-pad&&d<s.r1+pad;
  const f=dx*Math.sin(s.dir*D2R)-dz*Math.cos(s.dir*D2R),side=dx*Math.cos(s.dir*D2R)+dz*Math.sin(s.dir*D2R);
  if(s.t==='half')return f>-pad;
  if(s.t==='cone')return d<s.len+pad&&(angDiff(angOf(dx,dz),s.dir)<s.half+(pad?Math.asin(Math.min(1,pad/(d||1)))/D2R:0));
  return f>-s.back-pad&&f<s.len+pad&&Math.abs(side)<s.w/2+pad;
}
// 找一個不在任何危險範圍內、離 prefer 最近的點（電腦隊友和提示圈用）
function safe(shapes,prefer,{margin=0.6,maxR=CFG.R-0.8,minR=0,ok}={}){
  const good=p=>{const r=Math.hypot(p.x,p.z);return r<=maxR&&r>=minR&&!shapes.some(s=>inShape(p,s,margin))&&(!ok||ok(p))};
  if(good(prefer))return prefer;
  for(let d=0.5;d<42;d+=0.5)for(let a=0;a<360;a+=10){const p=polar(a,d,prefer);if(good(p))return p}
  return prefer;
}

// ===== Three.js 場景 =====
let renderer,scene,camera,actors={},floorTop,hintMk,myRing,faceMk;
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}
function textSprite(txt,col,sx,sy,size=80){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(256,128,g=>{
  g.font=`700 ${size}px "Noto Sans TC",system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  g.lineWidth=14;g.strokeStyle='#000c';g.strokeText(txt,128,68);g.fillStyle=col;g.fillText(txt,128,68)}),transparent:true,depthTest:false}));
  sp.scale.set(sx,sy,1);sp.renderOrder=10;return sp}
// 場地俯視圖用畫的：P1 是深色六角磚，P2～P5 是藍底金環的符文圓盤，P6 是星空
function floorTex(kind){return canvasTex(1024,1024,g=>{g.translate(512,512);
  const disc=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()},ringL=(r,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,7);g.stroke()};
  const R=512;
  if(kind==='hex'){disc(R,'#2b333d');g.strokeStyle='#4a5866';g.lineWidth=2.5;const s=34;
    for(let q=-12;q<=12;q++)for(let r=-12;r<=12;r++){const x=s*1.5*q,y=s*Math.sqrt(3)*(r+(q&1)/2);if(Math.hypot(x,y)>R)continue;g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g[i?'lineTo':'moveTo'](x+Math.cos(a)*s*0.94,y+Math.sin(a)*s*0.94)}g.closePath();g.stroke()}
    ringL(R-14,18,'#1b4a6e');ringL(R*0.5,4,'#5a6b7c')}
  else if(kind==='rune'){disc(R,'#232c46');for(const [r,w,c] of[[R-12,20,'#2d6f8e'],[R-44,6,'#b79a55']])ringL(r,w,c);
    for(let k=1;k<=7;k++){const r=k*62;ringL(r,4,'#9c8448');ringL(r-14,1.5,'#5c5338');
      for(let a=0;a<k*14;a++){g.save();g.rotate(a*Math.PI*2/(k*14));g.fillStyle='rgba(200,180,120,.35)';g.fillRect(-3,-r+18,6+(a%3)*3,24);g.restore()}}
    disc(30,'#cfe0ff')}
  else{disc(R,'#0c0d1c');for(let i=0;i<900;i++){const a=Math.random()*7,d=Math.sqrt(Math.random())*R;g.fillStyle=`rgba(${180+rnd(75)},${180+rnd(75)},255,${Math.random()*.8})`;g.fillRect(Math.cos(a)*d,Math.sin(a)*d,2,2)}
    for(let k=1;k<=4;k++)ringL(k*125,2,'rgba(150,170,255,.25)');ringL(R-10,10,'#6a5acd')}
  for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);g.fillStyle='rgba(255,235,180,.12)';g.fillRect(-2,-R,4,R*0.25);g.restore()}
})}
let FLOORS;
function initScene(){
  const canvas=$('c');
  renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  scene=new THREE.Scene();scene.background=new THREE.Color(0x0e1322);scene.fog=new THREE.Fog(0x0e1322,60,130);
  camera=new THREE.PerspectiveCamera(55,1,0.5,10000);
  scene.add(new THREE.HemisphereLight(0xe8f0ff,0x202030,1));
  const sun=new THREE.DirectionalLight(0xffffff,0.55);sun.position.set(10,30,15);scene.add(sun);
  const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};
  addEventListener('resize',resize);resize();
  FLOORS={hex:floorTex('hex'),rune:floorTex('rune'),star:floorTex('star')};
  floorTop=new THREE.Mesh(new THREE.CircleGeometry(CFG.R,128),new THREE.MeshBasicMaterial({map:FLOORS.hex}));floorTop.rotation.x=-Math.PI/2;scene.add(floorTop);
  const side=new THREE.Mesh(new THREE.CylinderGeometry(CFG.R,CFG.R,3,96,1,true),new THREE.MeshLambertMaterial({color:0x1a2035}));side.position.y=-1.5;scene.add(side);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(CFG.R,0.14,8,128),new THREE.MeshBasicMaterial({color:0x6fd0ff}));rim.rotation.x=-Math.PI/2;scene.add(rim);
  // 場地標點：A 北、B 東、C 南、D 西；1 東北、2 東南、3 西南、4 西北
  for(const [t,deg] of[['A',0],['1',45],['B',90],['2',135],['C',180],['3',225],['D',270],['4',315]]){const p=polar(deg,14.5);scene.add(SIM.marker(t,p.x,p.z))}
  for(const r of ROLES){const col=r==='MT'||r==='ST'?0x3d7bff:r[0]==='H'?0x3fbf5a:0xe04848;actors[r]={role:r,col,...makeHuman(col,r),x:0,z:0,face:0,walk:0}}
  hintMk=groundMesh(new THREE.RingGeometry(0.5,0.8,32),0xffd35a,0.9);hintMk.visible=false;
  myRing=groundMesh(new THREE.RingGeometry(0.9,1.05,32),0xffd35a,0.9);
  const sh=new THREE.Shape();sh.moveTo(-0.45,1);sh.lineTo(0,1.9);sh.lineTo(0.45,1);faceMk=groundMesh(new THREE.ShapeGeometry(sh),0xffd35a,0.95);faceMk.visible=false;
}
function makeHuman(col,label){
  const g=new THREE.Group(),mat=new THREE.MeshLambertMaterial({color:col}),skin=new THREE.MeshLambertMaterial({color:0xe9c9a8});
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.24,0.8,10),mat);torso.position.y=1.15;g.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.21,12,10),skin);head.position.y=1.76;g.add(head);
  const nose=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.06,0.1),skin);nose.position.set(0,1.74,0.21);g.add(nose);
  const limb=(x,y,len,r,m)=>{const p=new THREE.Group();p.position.set(x,y,0);const l=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.85,len,8),m);l.position.y=-len/2;p.add(l);g.add(p);return p};
  const legL=limb(-0.13,0.76,0.76,0.1,mat),legR=limb(0.13,0.76,0.76,0.1,mat),armL=limb(-0.38,1.5,0.66,0.07,skin),armR=limb(0.38,1.5,0.66,0.07,skin);
  const sp=textSprite(label,'#fff',1.5,0.75);sp.position.y=2.4;g.add(sp);
  const mark=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:false}));mark.scale.set(1.5,1.5,1);mark.position.y=3.5;mark.renderOrder=13;mark.visible=false;g.add(mark);
  scene.add(g);return {g,legL,legR,armL,armR,mat,mark,markKind:null}
}
// 頭上標記：索尼符號、攻擊／鎖鏈／禁止、分攤、分散、螢幕（左右）
const markCache={};
function markTex(k){return markCache[k]||(markCache[k]=canvasTex(128,128,g=>{g.lineCap='round';g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
  const stroke=(col,w,draw)=>{g.strokeStyle='#000b';g.lineWidth=w+8;g.beginPath();draw();g.stroke();g.strokeStyle=col;g.lineWidth=w;g.beginPath();draw();g.stroke()};
  const text=(t,col,size,y=66)=>{g.font=`700 ${size}px "Noto Sans TC",sans-serif`;g.lineWidth=12;g.strokeStyle='#000c';g.strokeText(t,64,y);g.fillStyle=col;g.fillText(t,64,y)};
  if(k==='circle')stroke('#ff5a6a',14,()=>g.arc(64,64,42,0,7));
  else if(k==='cross')stroke('#4a8dff',14,()=>{g.moveTo(26,26);g.lineTo(102,102);g.moveTo(102,26);g.lineTo(26,102)});
  else if(k==='triangle')stroke('#3fd86a',13,()=>{g.moveTo(64,20);g.lineTo(108,100);g.lineTo(20,100);g.closePath()});
  else if(k==='square')stroke('#c86bff',13,()=>g.rect(27,27,74,74));
  else if(k.startsWith('attack')){stroke('#ffb020',8,()=>{for(let i=0;i<6;i++){const a=i*Math.PI/3;g[i?'lineTo':'moveTo'](64+Math.cos(a)*55,64+Math.sin(a)*55)}g.closePath()});text(k.slice(6),'#ffd35a',66)}
  else if(k.startsWith('chain')){stroke('#c58bff',9,()=>{g.ellipse(46,52,30,18,0.7,0,7);g.moveTo(100,84);g.ellipse(76,84,30,18,0.7,0,7)});text(k.slice(5),'#fff',46,32)}
  else if(k.startsWith('ignore')){stroke('#ff6a80',10,()=>{g.arc(64,64,46,0,7);g.moveTo(32,96);g.lineTo(96,32)});text(k.slice(6),'#fff',52)}
  else if(k==='stack'){g.fillStyle='#ffb020';for(const [x,y,r] of[[64,30,0],[98,64,1],[64,98,2],[30,64,3]]){g.save();g.translate(x,y);g.rotate(r*Math.PI/2+Math.PI);g.beginPath();g.moveTo(-20,-12);g.lineTo(20,-12);g.lineTo(0,18);g.closePath();g.fill();g.restore()}}
  else if(k==='spread')stroke('#d060ff',11,()=>{g.arc(64,64,30,0,7);g.moveTo(64,8);g.lineTo(64,28);g.moveTo(64,100);g.lineTo(64,120);g.moveTo(8,64);g.lineTo(28,64);g.moveTo(100,64);g.lineTo(120,64)});
  else if(k==='meteor')stroke('#ff7030',12,()=>{g.moveTo(20,30);g.lineTo(108,30);g.lineTo(64,108);g.closePath()});
  else if(k==='monR'||k==='monL'){g.fillStyle='#38d8e8';g.fillRect(k==='monR'?70:22,24,36,80);stroke('#38d8e8',9,()=>{const s=k==='monR'?1:-1;g.moveTo(64-s*44,64);g.lineTo(64,64);g.moveTo(64-s*16,48);g.lineTo(64,64);g.lineTo(64-s*16,80)})}
}))}
function setMark(r,k){const a=actors[r];if(a.markKind===k)return;a.markKind=k;a.mark.visible=!!k;if(k){a.mark.material.map=markTex(k);a.mark.material.needsUpdate=true}}
function groundMesh(geo,col,op){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;const g=new THREE.Group();g.add(m);g.position.y=0.07;scene.add(g);return g}
function shapeMesh(s,col,op){
  let geo,g;
  if(s.t==='circle')geo=new THREE.CircleGeometry(s.r,48);
  else if(s.t==='ring')geo=new THREE.RingGeometry(Math.max(0.01,s.r0),s.r1,64);
  else if(s.t==='cone')geo=new THREE.CircleGeometry(s.len,32,Math.PI/2-s.half*D2R,2*s.half*D2R);
  else if(s.t==='half')geo=new THREE.CircleGeometry(CFG.R,48,0,Math.PI); // 從中心看的半圓（只用來表示場中的半場）
  else{geo=new THREE.PlaneGeometry(s.w,s.len+s.back);geo.translate(0,(s.len-s.back)/2,0)}
  g=groundMesh(geo,col,op);g.position.x=s.x;g.position.z=s.z;g.rotation.y=-s.dir*D2R||0;return g;
}
function makeBoss(kind){const g=new THREE.Group(),m=c=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:0.15});
  const part=(geo,c,x,y,z,rz=0)=>{const o=new THREE.Mesh(geo,m(c));o.position.set(x,y,z);o.rotation.z=rz;g.add(o);return o},box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  const flat=(r,c)=>{const o=new THREE.Mesh(new THREE.RingGeometry(r-0.2,r,64,1,0.75*Math.PI,1.5*Math.PI),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));o.rotation.x=-Math.PI/2;o.position.y=0.06;g.add(o)};
  if(kind==='beetle'){part(new THREE.SphereGeometry(2.4,20,14),0x3a3f4c,0,4,0).scale.set(1,0.6,1.35);part(new THREE.SphereGeometry(1,14,10),0x8890a0,0,3.8,3.2);
    for(const sx of[-1,1])for(const sz of[-1,0,1]){part(box(2.6,0.4,0.4),0x555c6c,sx*3,3.4,sz*2,-sx*0.5);part(box(0.35,3.4,0.35),0x2a2e38,sx*4.2,1.4,sz*2)}flat(8,0xff5040)}
  else if(kind==='m'||kind==='f'){const c=kind==='m'?0x445a8a:0x8a4a6a;part(box(1.6,2.4,1),c,0,3.4,0);part(new THREE.SphereGeometry(0.6,14,10),0xd8d8e8,0,5.1,0);
    for(const s of[-1,1]){part(box(0.5,2.4,0.6),0x30344a,s*0.5,1.2,0);part(box(0.35,2,0.4),c,s*1.15,3.4,0,s*0.2)}
    g.userData.shield=part(new THREE.CylinderGeometry(1,1,0.25,20),0xffd35a,1.6,3,0.3,Math.PI/2);g.userData.blade=[part(box(0.15,1.8,0.9),0x9ff0ff,-0.9,0.9,0.2),part(box(0.15,1.8,0.9),0x9ff0ff,0.9,0.9,0.2)];flat(3.5,c)}
  else if(kind==='eye'){part(new THREE.SphereGeometry(3,28,20),0x6070a0,0,5,0);part(new THREE.SphereGeometry(1.3,20,14),0x80e0ff,0,5,2.2)}
  else if(kind==='final'||kind==='alpha'){const c=kind==='final'?0xb8b8c8:0xe8d090;part(box(3,4,1.8),c,0,5,0);part(new THREE.SphereGeometry(0.9,14,10),c,0,8,0);
    for(const s of[-1,1])for(const k of[0,1,2])part(box(4.5-k,0.45,0.5),0x707890,s*(3+k*0.2),7-k*1.6,-0.5,s*(0.5-k*0.4));part(new THREE.ConeGeometry(1.6,3,8),0x505868,0,1.8,0).rotation.x=Math.PI;flat(7,c)}
  else if(kind==='arm'){part(box(1.4,1,2.4),0x8890a0,0,1.6,0);part(box(0.5,0.5,2),0x404858,0,1.6,1.8)}
  else if(kind==='fistB'||kind==='fistY')part(box(1.2,1.2,1.6),kind==='fistB'?0x3a8dff:0xffc020,0,1.4,0);
  scene.add(g);g.visible=false;return g}

// ===== 共用狀態 =====
const PHASES=[];
let S=null,running=false,timeScale=1,myRole='D3';
const auto=()=>AUTO||!!(S&&(S.demo||S.skip));
let toastT=0;function toast(m){const e=$('toast');e.textContent=m;e.style.display='block';toastT=3}
const stamp=m=>`${S.t.toFixed(0)} 秒：${m}`;
function fail(r,msg){if(!S||S.dead[r])return;S.dead[r]=true;actors[r].mat.color.set(0x555555);const me=r===myRole&&!S.demo,m=stamp(me?msg:`${r} ${msg}`);S.log.push(m);if(me||S.demo){S.fails.push(m);toast(msg)}}
function wipe(msg){if(S.wiped)return;S.wiped=true;const m=stamp(msg);S.fails.push(m);S.log.push(m);toast(msg)}
const alive=()=>ROLES.filter(r=>!S.dead[r]);
const flashes=[],teles=[],objs=[];
function flash(s,col=0xff6a2a,life=0.8,op=0.5){if(S&&S.skip)return;flashes.push({g:shapeMesh(s,col,op),life,max:life,op})}

// ===== 排程建構器：各機制用它寫站位、提示、判定 =====
function builder(){
  const moves={},tips={},events=[],casts=[],bosses={},debs={},heads={},teleList=[],tethers=[];
  for(const r of ROLES){moves[r]=[];tips[r]=[];debs[r]=[];heads[r]=[]}
  const each=(rs,f)=>(rs==='all'?ROLES:Array.isArray(rs)?rs:[rs]).forEach(f);
  let n=0;
  const s={moves,tips,events,casts,bosses,debs,heads,teleList,tethers,marks:{},marked:{},info:[],
    start(r,p){s.moves[r].unshift({t:-1,pos:p,i:n++})},
    move(rs,t,pos,face){each(rs,r=>moves[r].push({t,pos,face,i:n++}))},
    tip(rs,t,text){each(rs,r=>tips[r].push({t,text,i:n++}))},
    at(t,fn){events.push({t,fn,i:n++,done:false})},
    cast(t,dur,boss,skill){casts.push({t,dur,boss,skill})},
    boss(key,kind,name,o={}){const b=bosses[key]={key,kind,name,x:0,z:0,face:180,from:0,to:1e9,list:true,...o};return b},
    deb(rs,from,to,label,color='#7a4ad8'){each(rs,r=>debs[r].push({from,to,label,color}))},
    head(rs,from,to,kind){each(rs,r=>heads[r].push({from,to,kind}))},
    tele(t0,t1,shape,color=0xff8a20,op=0.28){teleList.push({t0,t1,shape,color,op,mesh:null})},
    boom(t,shape,color){s.at(t,()=>flash(val(shape),color))},
    tether(from,to,a,b,color=0xffd35a){tethers.push({from,to,a,b,color,line:null})},
    // 範圍判定：shape 可以是函式（判定當下才決定）
    hit(t,shape,msg,{except=[],color,tele=0}={}){const sh=()=>val(shape);if(tele)s.tele(t-tele,t,sh,color);s.at(t,()=>{const x=sh();flash(x,color);const ex=val(except);for(const r of alive())if(!ex.includes(r)&&inShape(actors[r],x))fail(r,msg)})},
    need(t,shape,roles,msg){s.at(t,()=>{const x=val(shape);for(const r of val(roles))if(!S.dead[r]&&!inShape(actors[r],x))fail(r,msg)})},
    // 分攤：以某人為中心（或固定範圍），至少要幾人
    stack(t,who,r,min,msg,color=0xffb020){s.at(t,()=>{const h=val(who),c=typeof h==='string'?actors[h]:h,x=circle(c,r);flash(x,color);const inn=alive().filter(o=>inShape(actors[o],x));if(inn.length<min)inn.forEach(o=>fail(o,`${msg}（只有 ${inn.length} 人）`));if(typeof h==='string'&&!inn.length)fail(h,msg)})},
    // 每個人離其他人至少要多遠（分散）
    spread(t,who,r,msg,color=0xb060ff){s.at(t,()=>{for(const h of val(who)){if(S.dead[h])continue;const x=circle(actors[h],r);flash(x,color);for(const o of alive())if(o!==h&&inShape(actors[o],x)){fail(o,msg);}}})},
    knock(t,from,d,msg,arms=false){s.at(t,()=>{const c=val(from);flash(ring(0.1,3,c),0xc0d8ff);for(const r of alive()){const a=actors[r];if(arms&&(S.armsT>0||r!==myRole||auto()))continue;
      const dir=dist(a,c)<0.05?a.face:dirTo(c,a),p=polar(dir,d,a);a.kx=(p.x-a.x)/0.25;a.kz=(p.z-a.z)/0.25;a.kt=0.25;a.kmsg=msg}})},
  };
  return s;
}
const latest=(list,t)=>{let best=null;for(const m of list)if(m.t<=t&&(!best||m.t>best.t||(m.t===best.t&&m.i>best.i)))best=m;return best};
function plan(r,t){const m=latest(S.moves[r],t)||{pos:P(0,0)};return {pos:val(m.pos),face:m.face===undefined?null:val(m.face)}}
function todo(r,t){const m=latest(S.tips[r],t);return m?val(m.text):''}

// ===== 自標 =====
// 開一段可以標記的時間；want(role) 回傳這個人該標的種類（null＝不用標）。電腦和「1 標 8」會自動標，編號照按下的先後
function markWindow(s,t0,t1,want,{tip=true}={}){
  const count={attack:0,chain:0,ignore:0};
  const give=(r,k)=>{if(s.marks[r])count[s.marks[r].kind]--;const used=new Set(ROLES.filter(o=>o!==r&&s.marks[o]&&s.marks[o].kind===k).map(o=>s.marks[o].n));let n=1;while(used.has(n))n++;count[k]++;s.marks[r]={kind:k,n,from:S.t};};
  s.at(t0,()=>{s.marking={t1,want,give};const self=$('marking').value==='self';
    let d=0.2;for(const r of PRI){const k=want(r);if(!k)continue;if(self&&r===myRole&&!auto())continue;d+=0.15;s.at(S.t+d,()=>{if(!s.marks[r])give(r,k)})}});
  s.at(t1,()=>{s.marking=null;const k=want(myRole);if(!k){if(s.marks[myRole]){fail(myRole,'這次不用標記卻標了')}return}
    const m=s.marks[myRole];if(!m){fail(myRole,`沒有自標（要標${MARK_NAME[k]}）`);give(myRole,k)}else if(m.kind!==k){fail(myRole,`標錯了（要標${MARK_NAME[k]}）`);give(myRole,k)}});
  if(tip)for(const r of ROLES)s.tip(r,t0,()=>{const k=want(r);return k?(s.marks[r]?`已標${MARK_NAME[s.marks[r].kind]} ${s.marks[r].n}`:`自標：${MARK_NAME[k]}`):'這次不用標記'});
}
const MARK_NAME={attack:'攻擊',chain:'鎖鏈',ignore:'禁止'};
function pressMark(k){if(!S||!running||!S.marking||demo.on||$('marking').value!=='self'||S.dead[myRole])return;S.marking.give(myRole,k)}

// ===== 移動 =====
const keys={};
let pad=null,demo;
const cam={yaw:0,pitch:0.95,dist:24};
function moveActor(a,vx,vz,dt,moving){a.x+=vx*dt;a.z+=vz*dt;if(moving){a.face=angOf(vx,vz);a.walk+=dt*10}else a.walk*=0.8}
function botMove(r,dt){const a=actors[r],p=plan(r,S.t),d=dist(a,p.pos);
  if(d<=0.12){moveActor(a,0,0,dt,false);if(p.face!==null)a.face=p.face;return}
  const sp=Math.min(CFG.SPEED*(d>7?CFG.SPRINT:1),d/dt);moveActor(a,(p.pos.x-a.x)/d*sp,(p.pos.z-a.z)/d*sp,dt,true)}
function step(dt){
  S.t+=dt;
  for(const k of['sprintT','sprintCD','armsT','armsCD','atkCD','lockT'])S[k]=Math.max(0,S[k]-dt);
  runQueue();
  const px0=actors[myRole].x,pz0=actors[myRole].z;
  for(const r of ROLES){const a=actors[r];
    if(a.kt>0){const k=Math.min(dt,a.kt);a.x+=a.kx*k;a.z+=a.kz*k;a.kt-=k;a.walk=0;if(Math.hypot(a.x,a.z)>CFG.R){fail(r,a.kmsg||'被擊退出場');a.kt=0}continue}
    if(S.dead[r]){a.walk=0;if(r!==myRole||auto())continue}
    if(r===myRole&&!auto()){
      let f=(keys.KeyW||keys.MouseForward?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);if(!f&&!s&&pad){f=-pad.ly;s=pad.lx}
      const fx=-Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),rx=-fz,rz=fx,vx=fx*f+rx*s,vz=fz*f+rz*s,l=Math.hypot(vx,vz),sp=CFG.SPEED*(S.sprintT>0?CFG.SPRINT:1);
      if(l>0)moveActor(a,vx/l*sp,vz/l*sp,dt,true);else moveActor(a,0,0,dt,false);
    }else if(!S.dead[r])botMove(r,dt);
  }
  for(const r of ROLES){const a=actors[r],d=Math.hypot(a.x,a.z);if(d>CFG.R-0.3){a.x*=(CFG.R-0.3)/d;a.z*=(CFG.R-0.3)/d;if(!a.kt)fail(r,'掉出場外')}}
  castStep(dt,px0,pz0);
  // 事件照時間和建立順序執行（事件裡可以再排新事件）
  const due=S.events.filter(e=>!e.done&&e.t<=S.t).sort((a,b)=>a.t-b.t||a.i-b.i);
  for(const e of due){e.done=true;e.fn()}
  if(!alive().length)wipe('全員倒地 → 全滅');
  if(S.wiped||S.t>=S.phase.end)finish();
}

// ===== 流程 =====
const phaseOf=()=>PHASES.find(p=>p.id===$('phase').value)||PHASES[0];
function cleanup(){flashes.splice(0).forEach(f=>scene.remove(f.g));
  if(S){for(const t of S.teleList)if(t.mesh){scene.remove(t.mesh);t.mesh=null}for(const t of S.tethers)if(t.line){scene.remove(t.line);t.line=null}for(const k in S.bosses){const b=S.bosses[k];if(b.g)scene.remove(b.g)}}
  for(const o of objs.splice(0))scene.remove(o)}
function resetActors(){ROLES.forEach((r,i)=>{const a=actors[r];a.mat.color.set(a.col);const p=polar(i*45,5);a.x=p.x;a.z=p.z;a.face=angOf(-p.x,-p.z);a.walk=0;a.kt=0;setMark(r,null)})}
function start(){
  tl.resume();for(const k in keys)keys[k]=false;
  $('side').classList.add('min');$('smin').textContent='+';
  cleanup();const dm=$('mode').value==='demo';if(dm!==demo.on)demo.set(dm);myRole=demo.role||$('role').value;
  const phase=phaseOf();resetActors();
  S=builder();Object.assign(S,{phase,t:0,demo:dm,fails:[],log:[],dead:{},sprintT:0,sprintCD:0,armsT:0,armsCD:0,atkCD:0,lockT:0,casting:null,atkN:0,atkDone:0,atkInt:0,me:myRole});
  floorTop.material.map=FLOORS[phase.floor||'rune'];
  phase.setup(S);
  for(const r of ROLES){const m=latest(S.moves[r],0);if(m){const p=val(m.pos);actors[r].x=p.x;actors[r].z=p.z}}
  if(AUTO){window.S=S;window.A=actors}
  running=true;$('result').style.display='none';$('guide').style.display='none';
  const from=tl.from();if(from>0){S.skip=true;while(running&&S.t<from)step(1/30);S.skip=false;flashes.splice(0).forEach(f=>scene.remove(f.g));$('toast').style.display='none';S.sprintCD=S.armsCD=S.atkCD=S.lockT=0;S.casting=null}
}
function finish(){running=false;S.marking=null;
  const ok=!S.fails.length;$('rTitle').textContent=S.demo&&ok?'示範結束':ok?'成功！':'失敗';$('rTitle').style.color=ok?'var(--ok)':'var(--bad)';
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  $('rList').innerHTML=(ok?(S.demo?[]:['走位全部正確。']):S.fails.slice(0,12)).concat(S.info.length?'本次：'+S.info.map(val).join('、'):[],S.demo?[]:`攻擊：按下 ${S.atkN} 次`+(CAST_ROLES.includes(myRole)?`（詠唱完成 ${S.atkDone}、中斷 ${S.atkInt}）`:'')).map(s=>`<li>${esc(s)}</li>`).join('');
  $('result').style.display='block'}

// ===== 輸入與技能 =====
let binds,waiting=null,gcd=CFG.ATK_CD,tl;
function useSprint(){S.sprintT=CFG.SPRINT_DUR;S.sprintCD=CFG.SPRINT_CD}
function useArms(){S.armsT=CFG.ARMS_DUR;S.armsCD=CFG.ARMS_CD}
const visibleBosses=()=>S?Object.values(S.bosses).filter(b=>b.list&&S.t>=b.from&&S.t<b.to):[];
function useAtk(){const list=visibleBosses();if(!list.length){toast('目前沒有可以選中的目標');return}
  S.atkN++;S.atkCD=S.atkMax=gcd;S.lockT=CFG.ATK_LOCK;const a=actors[myRole],b=list[SIM.target()]||list[0];a.face=angOf(b.x-a.x,b.z-a.z);
  if(CAST_ROLES.includes(myRole))S.casting={t:0,len:gcd*CFG.CAST_T/CFG.ATK_CD};else S.atkDone++}
function castStep(dt,px,pz){if(!S.casting)return;const a=actors[myRole],moved=Math.hypot(a.x-px,a.z-pz)>1e-4||a.jump>0,t0=S.casting.t;S.casting.t+=dt;
  if(S.dead[myRole]||(moved&&t0<S.casting.len-CFG.SLIDE)){S.casting=null;S.atkCD=0;S.lockT=0;S.atkInt++;toast('詠唱中斷（最後 0.5 秒前不能移動）')}
  else if(S.casting.t>=S.casting.len){S.casting=null;S.atkDone++}}
function runQueue(){
  if(S.dead[myRole]){S.qAtk=S.qSprint=S.qArms=false;return}
  if(S.qAtk&&S.atkCD<=0&&!S.casting){S.qAtk=false;useAtk()}
  if(S.qSprint&&S.sprintCD<=0&&S.lockT<=0){S.qSprint=false;useSprint()}
  if(S.qArms&&S.armsCD<=0&&S.lockT<=0){S.qArms=false;useArms()}}
function jump(){if(demo.on||(S&&S.dead[myRole]))return;const a=actors[myRole];if(!a.jump)a.jump=1e-3}
function press(k){if(demo.on||!S||!running||S.dead[myRole])return;
  if(k==='atk'){if(S.atkCD<=0&&!S.casting)useAtk();else if(S.atkCD>0&&S.atkCD<=CFG.QUEUE)S.qAtk=true}
  if(k==='sprint'){if(S.sprintCD<=0&&S.lockT<=0)useSprint();else if(S.sprintCD>0&&S.sprintCD<=CFG.QUEUE)S.qSprint=true}
  if(k==='arms'){if(S.armsCD<=0&&S.lockT<=0)useArms();else if(S.armsCD>0&&S.armsCD<=CFG.QUEUE)S.qArms=true}}

function initInput(){
  const canvas=$('c');SIM.view(cam);let drag=null;
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;cam.yaw-=(e.clientX-drag.x)*0.006;cam.pitch=Math.min(1.5,Math.max(0.12,cam.pitch+(e.clientY-drag.y)*0.005));drag={x:e.clientX,y:e.clientY}});
  canvas.addEventListener('pointerup',()=>drag=null);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  SIM.mouse(canvas,keys,press);
  canvas.addEventListener('wheel',e=>{e.preventDefault();cam.dist=Math.max(6,cam.dist+e.deltaY*0.02)},{passive:false});
  binds={sprint:{code:'Digit1',label:'1',pad:SIM.PAD_DEFAULT.sprint},arms:{code:'Digit2',label:'2',pad:SIM.PAD_DEFAULT.arms},atk:{code:'Digit3',label:'3',pad:SIM.PAD_DEFAULT.atk}};
  const BK=['sprint','arms','atk'],MODS=['ControlLeft','ControlRight','AltLeft','AltRight','ShiftLeft','ShiftRight','MetaLeft','MetaRight','OSLeft','OSRight'];
  try{const v=JSON.parse(localStorage.getItem('p8s-binds'));for(const k of BK)if(v&&v[k]&&v[k].code)binds[k]={pad:binds[k].pad,...v[k]}}catch(e){}
  const same=(a,b)=>a.code===b.code&&!!a.ctrl===!!b.ctrl&&!!a.alt===!!b.alt&&!!a.shift===!!b.shift;
  const combo=e=>({code:e.code,ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey,label:(e.ctrlKey?'Ctrl+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+(e.code.startsWith('Digit')?e.code.slice(5):e.code.startsWith('Key')?e.code.slice(3):e.code)});
  const HELP='點按鈕後按鍵盤或搖桿即可改鍵，可搭組合鍵；Esc 取消。';
  const renderBinds=()=>{for(const k of BK){$('kb'+k).textContent=waiting===k?'請按鍵…':`${binds[k].label}／${SIM.padLabel(binds[k].pad)}`;$('kb'+k).classList.toggle('wait',waiting===k);$('lb'+k).textContent=`${binds[k].label}・${SIM.padLabel(binds[k].pad)}`}};
  const saveBinds=()=>{try{localStorage.setItem('p8s-binds',JSON.stringify(binds))}catch(err){}};
  for(const k of BK)$('kb'+k).onclick=e=>{e.currentTarget.blur();waiting=waiting===k?null:k;renderBinds()};
  $('kbhelp').textContent=HELP;renderBinds();
  const setGcd=v=>{const x=parseFloat(v);if(x>0)gcd=Math.min(3.5,Math.max(1.5,x));$('gcd').value=gcd.toFixed(2)};
  try{setGcd(localStorage.getItem('p8s-gcd'))}catch(e){}
  $('gcd').onchange=e=>{setGcd(e.target.value);try{localStorage.setItem('p8s-gcd',gcd)}catch(err){}};
  const MARK_KEY={Digit5:'attack',Digit6:'chain',Digit7:'ignore'};
  addEventListener('keydown',e=>{
    if(waiting){e.preventDefault();
      if(e.code==='Escape'){waiting=null;renderBinds();return}
      if(MODS.includes(e.code)||e.metaKey)return;
      const c=combo(e);
      if(!c.ctrl&&!c.alt&&!c.shift&&['KeyW','KeyA','KeyS','KeyD','KeyR','KeyP'].includes(c.code)){$('kbhelp').textContent='W、A、S、D、R、P 已用於移動、重新開始和暫停';return}
      for(const o of BK)if(o!==waiting&&same(binds[o],c))binds[o]={...binds[waiting],pad:binds[o].pad};
      binds[waiting]={...c,pad:binds[waiting].pad};waiting=null;saveBinds();$('kbhelp').textContent=HELP;renderBinds();return}
    if(e.target.tagName==='SELECT'||e.target.type==='number')return;
    if(e.code==='Escape'){if($('guide').style.display==='block')$('guide').style.display='none';else if(!e.repeat){for(const k in keys)keys[k]=false;SIM.leave()}return}
    const hit=k=>same(binds[k],{code:e.code,ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey});
    const isSprint=hit('sprint'),isArms=hit('arms'),isAtk=hit('atk'),skill=isSprint||isArms||isAtk;
    if(!skill&&(e.ctrlKey||e.altKey||e.metaKey))return;
    if(e.code==='Tab'&&!skill){e.preventDefault();if(!e.repeat)SIM.nextTarget(e.shiftKey?-1:1);return}
    if(skill||['KeyW','KeyA','KeyS','KeyD','KeyR','Space'].includes(e.code))e.preventDefault();
    keys[e.code]=true;
    if(e.code==='KeyR'&&!skill&&!e.repeat){start();return}
    if(e.code==='Space'&&!skill&&!e.repeat)jump();
    if(e.repeat)return;
    if(!skill&&MARK_KEY[e.code])pressMark(MARK_KEY[e.code]);
    if(isAtk)press('atk');if(isSprint)press('sprint');if(isArms)press('arms');
  });
  addEventListener('keyup',e=>keys[e.code]=false);
  addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
  for(const b of $('marker').querySelectorAll('button'))b.onclick=()=>{b.blur();pressMark(b.dataset.m)};
  return BK;
}

// ===== 畫面 =====
let BK,debuffUI,last=performance.now(),uiT=0;
const icons={};
// 有遊戲圖示的弱化狀態：deb() 的 label 給圖示檔名；沒有圖示的照給文字
const ICON={line1:'第一目標',line2:'第二目標',line3:'第三目標',line4:'第四目標',looper:'循環程式',missile:'跟蹤導彈P',
  glitch_mid:'故障：中',glitch_far:'故障：遠',cannon_stack:'狙擊式大功率波動砲',cannon_spread:'狙擊式波動砲',
  smell_far:'代碼異味：遠',regress_far:'回歸方程：遠',smell_near:'代碼異味：近',regress_near:'回歸方程：近',bug_overflow:'嚴重錯誤：上溢',bug_sync:'嚴重錯誤：同步',bug_underflow:'嚴重錯誤：下溢',bug_performance:'嚴重錯誤：性能',
  world_near:'你好，近處世界',world_far:'你好，遠處世界',dyn1:'潛能量高漲 1 層',dyn2:'潛能量高漲 2 層',dyn3:'潛能量高漲 3 層',magic_number:'魔數',kyrios_cannon:'大功率波動砲P'};
function icon(d){const left=d.to>1e8?'':Math.max(0,d.to-S.t).toFixed(0),name=ICON[d.label];
  if(name){const n=d.label.startsWith('dyn')?+d.label[3]:0;
    return `<span class="ic" title="${name}"><img src="icons/${n?'dynamis':d.label}.png" alt="${name}">${n>1?`<b class="stk">${n}</b>`:''}</span>${left}`}
  const k=d.label+d.color;if(!icons[k]){const c=document.createElement('canvas');c.width=48;c.height=56;const g=c.getContext('2d');
  g.fillStyle=d.color;g.fillRect(2,2,44,52);g.strokeStyle='#fff8';g.lineWidth=2;g.strokeRect(3,3,42,50);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
  const t=d.label.slice(0,2);g.font=`700 ${t.length>1?19:28}px "Noto Sans TC",sans-serif`;g.fillText(t,24,29);icons[k]=c.toDataURL()}
  return `<span class="ic" title="${d.label}"><img src="${icons[k]}" alt="${d.label}"></span>${left}`}
const marksOf=r=>S.debs[r].filter(d=>S.t>=val(d.from)&&S.t<val(d.to)).map(d=>icon({label:d.label,color:d.color,to:val(d.to)})).join('');
function renderUI(){
  tl.update(S&&running?S.t:null);
  $('marker').style.display=S&&running&&S.marking&&$('marking').value==='self'&&!demo.on?'flex':'none';
  if(S&&S.marking)for(const b of $('marker').querySelectorAll('button'))b.classList.toggle('on',!!S.marks[myRole]&&S.marks[myRole].kind===b.dataset.m);
  if(!S)return;
  const rows=visibleBosses().map(b=>{const c=S.casts.filter(c=>c.boss===b.key&&S.t>=c.t&&S.t<c.t+c.dur).pop();return {name:b.name,cast:c&&c.skill,p:c?(S.t-c.t)/c.dur:0}});
  // 不能選中的敵人變暗排在最後（同名只列一次；塔、拳頭這類物件不列）
  const off={};
  for(const b of Object.values(S.bosses))if(!b.list&&!b.prop&&S.t>=b.from&&S.t<b.to)off[b.name]=off[b.name]||{name:b.name,cast:null,p:0,off:true};
  for(const c of S.casts)if(S.t>=c.t&&S.t<c.t+c.dur){const b=S.bosses[c.boss];if(b&&visibleBosses().includes(b))continue;const name=b?b.name:'歐米茄';off[name]={name,cast:c.skill,p:(S.t-c.t)/c.dur,off:true}}
  rows.push(...Object.values(off));
  SIM.enemies($('elist'),rows,running);
  $('clock').textContent=S.t.toFixed(1)+' 秒';
  const watch=!demo.on||!!demo.role;
  $('todo').textContent=!running?'':!watch?'示範中：點左側小隊名單跟隨職位（WASD 移動鏡頭）':$('hint').checked?todo(myRole,S.t):'';
  $('plist').innerHTML=ROLES.map(r=>`<div data-role="${r}" class="r${watch&&r===myRole?' me':''}${S.dead[r]?' dead':''}"><span>${r}</span><span>${marksOf(r)}</span></div>`).join('');SIM.stack($('plist'));
  const sk=(id,cd,max,txt)=>{const e=$(id);e.querySelector('.cd').style.height=(cd>0?cd/max*100:0)+'%';e.querySelector('.cdt').textContent=cd>0?txt:''};
  sk('sk1',S.sprintCD,CFG.SPRINT_CD,Math.ceil(S.sprintCD));sk('sk2',S.armsCD,CFG.ARMS_CD,Math.ceil(S.armsCD));sk('sk3',S.atkCD,S.atkMax||gcd,S.atkCD.toFixed(1));
  $('mycast').style.display=running&&S.casting?'block':'none';if(S.casting)$('mycastbar').style.width=Math.min(100,S.casting.t/S.casting.len*100)+'%';
  const b=[];if(S.sprintT>0)b.push(`<span class="bf">疾跑 ${S.sprintT.toFixed(0)}</span>`);if(S.armsT>0)b.push(`<span class="bf">防擊退 ${S.armsT.toFixed(0)}</span>`);
  $('buffs').innerHTML=b.join('');debuffUI.set(watch?marksOf(myRole):'',running);
}
const lineGeo=()=>new THREE.CylinderGeometry(0.09,0.09,1,6);
const UP=new THREE.Vector3(0,1,0);
function drawScene(rdt){
  if(!S){return}
  const at=v=>{const x=val(v);return typeof x==='string'?actors[x]:x};
  for(const t of S.teleList){const on=running&&S.t>=t.t0&&S.t<t.t1;if(on&&!t.mesh)t.mesh=shapeMesh(val(t.shape),t.color,t.op);else if(!on&&t.mesh){scene.remove(t.mesh);t.mesh=null}}
  for(const t of S.tethers){const on=running&&S.t>=t.from&&S.t<val(t.to),a=on&&at(t.a),b=on&&at(t.b);
    if(on&&a&&b){if(!t.line){t.line=new THREE.Mesh(lineGeo(),new THREE.MeshBasicMaterial({color:t.color,transparent:true,opacity:0.85}));scene.add(t.line)}
      const v=new THREE.Vector3(b.x-a.x,0,b.z-a.z),l=v.length()||0.01;t.line.position.set((a.x+b.x)/2,1.3,(a.z+b.z)/2);t.line.scale.y=l;t.line.quaternion.setFromUnitVectors(UP,v.normalize())}
    else if(t.line){scene.remove(t.line);t.line=null}}
  for(const k in S.bosses){const b=S.bosses[k];if(!b.g)b.g=makeBoss(b.kind);b.g.visible=S.t>=b.from&&S.t<b.to;const p=b.pos?val(b.pos):b;b.x=p.x;b.z=p.z;b.g.position.set(b.x,0,b.z);b.g.rotation.y=Math.PI-val(b.face)*D2R;
    const u=b.g.userData;if(u.shield){u.shield.visible=!!val(b.shield);for(const x of u.blade)x.visible=!!val(b.blade)}}
  for(const r of ROLES){const m=S.marks[r],h=S.heads[r].filter(h=>S.t>=val(h.from)&&S.t<val(h.to)).pop();setMark(r,S.dead[r]?null:m&&S.t<(S.markEnd||1e9)?m.kind+m.n:h?val(h.kind):null)}
}
function tick(now){
  const rdt=Math.min(0.05,(now-last)/1000);last=now;
  padStep(rdt);
  if(S&&running&&!SIM.asking())step(rdt*timeScale);
  if(demo.role)myRole=demo.role;
  $('bar').style.display=demo.on?'none':'';
  drawScene(rdt);
  for(const r of ROLES){const a=actors[r];if(a.jump&&(a.jump+=rdt)>=0.7)a.jump=0;
    a.g.position.set(a.x,a.jump?Math.sin(Math.PI*a.jump/0.7)*1.1:0,a.z);a.g.rotation.y=Math.PI-a.face*D2R;
    const sw=Math.sin(a.walk)*0.6;a.legL.rotation.x=sw;a.legR.rotation.x=-sw;a.armL.rotation.x=-sw*0.8;a.armR.rotation.x=sw*0.8}
  const me=demo.on?demo.focus(actors,keys,pad,cam,rdt):actors[myRole],watch=!demo.on||!!demo.role;myRing.visible=watch;myRing.position.x=actors[myRole].x;myRing.position.z=actors[myRole].z;
  if(S&&running&&watch&&$('hint').checked&&!S.dead[myRole]){const p=plan(myRole,S.t);hintMk.visible=true;hintMk.position.x=p.pos.x;hintMk.position.z=p.pos.z;faceMk.visible=p.face!==null;if(faceMk.visible){faceMk.position.x=p.pos.x;faceMk.position.z=p.pos.z;faceMk.rotation.y=-p.face*D2R}}else hintMk.visible=faceMk.visible=false;
  for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.life-=rdt;f.g.children[0].material.opacity=f.op*Math.max(0,f.life/f.max);if(f.life<=0){scene.remove(f.g);flashes.splice(i,1)}}
  if(toastT>0&&(toastT-=rdt)<=0)$('toast').style.display='none';
  const hz=cam.dist*Math.cos(cam.pitch);
  camera.position.set(me.x+Math.sin(cam.yaw)*hz,cam.dist*Math.sin(cam.pitch)+1,me.z+Math.cos(cam.yaw)*hz);
  scene.fog.near=Math.max(60,cam.dist+40);scene.fog.far=scene.fog.near+70;
  camera.lookAt(me.x,1.2,me.z);
  if((uiT+=rdt)>0.05){uiT=0;renderUI()}
  renderer.render(scene,camera);requestAnimationFrame(tick);
}
function padStep(dt){pad=SIM.pollPad();if(!pad)return;
  for(const p of pad.presses){
    if(waiting){for(const o of BK)if(o!==waiting&&SIM.samePad(binds[o].pad,p))binds[o].pad=binds[waiting].pad;binds[waiting].pad=p;waiting=null;try{localStorage.setItem('p8s-binds',JSON.stringify(binds))}catch(e){}$('kbhelp').textContent='已改鍵';continue}
    const k=BK.find(k=>SIM.samePad(binds[k].pad,p));
    if(k)press(k);else if(!p.m.length&&p.b===0)jump();else if(!p.m.length&&p.b===9)start();else if(!p.m.length&&(p.b===14||p.b===15))SIM.nextTarget(p.b===15?1:-1)}
  cam.yaw-=pad.rx*2.5*dt;cam.pitch=Math.min(1.5,Math.max(0.12,cam.pitch+pad.ry*1.5*dt))}

function boot(){
  initScene();
  $('phase').innerHTML=PHASES.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');
  BK=initInput();
  let saved=null;try{saved=localStorage.getItem('top-role')}catch(e){}
  myRole=ROLES.includes(saved)?saved:'D3';$('role').innerHTML=ROLES.map(r=>`<option${r===myRole?' selected':''}>${r}</option>`).join('');
  $('role').onchange=e=>{e.target.blur();if(!running)myRole=e.target.value;try{localStorage.setItem('top-role',e.target.value)}catch(err){}};
  SIM.remember($('hint'),'sim-hint');SIM.remember($('speed'),'sim-speed');timeScale=+$('speed').value;
  $('hint').onchange=e=>{e.target.blur();if(!e.target.checked)$('todo').textContent=''};
  for(const id of['party','enemy'])SIM.panel($(id),$(id).querySelector('.drag'),{key:'sim-'+id,scale:true});
  $('speed').onchange=e=>{timeScale=+e.target.value;e.target.blur()};
  $('go').onclick=e=>{e.currentTarget.blur();start()};$('again').onclick=e=>{e.currentTarget.blur();start()};
  SIM.leaveButton($('smin'));
  tl=SIM.timeline(()=>start());
  SIM.compactPanel({extra:[['自標 攻擊／鎖鏈／禁止','5／6／7（或點按鈕）','—']]});
  for(const [id,key] of[['phase','top-phase'],['marking','top-marking']])SIM.remember($(id),key);
  const showPhase=()=>{const p=phaseOf();tl.set(p.segs,p.end);$('gBody').innerHTML=p.guide;floorTop.material.map=FLOORS[p.floor||'rune']};
  showPhase();
  $('phase').onchange=e=>{e.target.blur();running=false;cleanup();S=null;resetActors();showPhase();$('result').style.display='none';$('todo').textContent='按「開始」';$('clock').textContent='';$('plist').innerHTML='';hintMk.visible=faceMk.visible=false;SIM.enemies($('elist'),[],false)};
  for(const id of['strat','marking'])$(id).addEventListener('change',e=>e.target.blur());
  demo=SIM.demo($('plist'));
  $('mode').onchange=e=>{e.target.blur();if(!running){demo.set(e.target.value==='demo');myRole=$('role').value}};
  $('smin').onclick=e=>{const m=$('side').classList.toggle('min');e.currentTarget.textContent=m?'+':'–';e.currentTarget.blur()};
  $('guideBtn').onclick=e=>{e.currentTarget.blur();$('guide').style.display='block'};
  $('gClose').onclick=()=>$('guide').style.display='none';
  debuffUI=SIM.debuffs();SIM.castBar();
  resetActors();requestAnimationFrame(tick);
  // 測試（網址加 #auto）：八人全由電腦操作。sim(n, 階段id) 回傳每輪失敗紀錄；seekTo(秒, 階段id) 停在指定時間
  if(AUTO){
    const choose=id=>{if(id){$('phase').value=id;$('phase').onchange({target:$('phase')})}};
    window.seekTo=(x,id)=>{choose(id);start();while(running&&S.t<x)step(1/30);running=false;drawScene(0);renderUI();running=true;drawScene(0);running=false;return S.log};
    window.sim=(n=1,id)=>{choose(id);const out=[];for(let i=0;i<n;i++){start();while(running)step(1/30);if(S.log.length)out.push({i,log:S.log.slice(0,5),info:S.info.map(val)})}renderUI();return {n,bad:out.length,sample:out.slice(0,4)}};
    window.PH=PHASES.map(p=>p.id);
  }
}

return {add:p=>PHASES.push(p),boot,ROLES,PRI,P,polar,angOf,dirTo,angDiff,dist,shuffle,pick,rnd,byPri,val,circle,ring,cone,rect,half,inShape,safe,markWindow,fail,wipe,flash,
  actors,alive,auto,get S(){return S},get myRole(){return myRole},arena:CFG.R};
})();
