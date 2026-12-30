'use strict';
// ===== 地板（全部手繪，只抓大致的顏色和紋路，不是照實際貼圖） =====
function floorCanvas(draw){return canvasTex(2048,2048,g=>{g.translate(1024,1024);g.scale(1024/100,1024/100);
  let n=12345;const rnd=()=>(n=(n*48271)%2147483647)/2147483647,TAU=Math.PI*2;
  const disc=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,TAU);g.fill()};
  const ring=(r,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()};
  const blob=(count,r0,r1,cols)=>{for(let i=0;i<count;i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*100,r=r0+rnd()*(r1-r0),x=Math.cos(a)*d,y=Math.sin(a)*d,c=cols[i%cols.length];
    const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${c})`);gr.addColorStop(1,`rgba(${c.slice(0,c.lastIndexOf(','))},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}};
  const crack=(x,y,a,len,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x,y);for(let k=0;k<len;k++){a+=rnd()*1.1-0.55;x+=Math.cos(a)*4;y+=Math.sin(a)*4;g.lineTo(x,y)}g.stroke()};
  g.save();g.beginPath();g.arc(0,0,100,0,TAU);g.clip();draw({g,rnd,TAU,disc,ring,blob,crack});g.restore()})}
const FLOORS={
  // 迦樓羅：藍綠色的草地
  p1:floorCanvas(({g,rnd,TAU,disc,ring,blob})=>{disc(100,'#1f4f55');blob(320,3,13,['48,110,96,.45','14,44,58,.45','78,140,110,.25']);
    g.lineCap='round';for(let i=0;i<9000;i++){const x=rnd()*200-100,y=rnd()*200-100;g.strokeStyle=i%3?'rgba(110,180,140,.22)':'rgba(8,28,34,.35)';g.lineWidth=.25;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd()*1.6-.8,y-.6-rnd()*1.6);g.stroke()}
    ring(99,2,'#173238')}),
  // 伊弗利特：灰褐色的龜裂焦土，邊緣透出火光
  p2:floorCanvas(({g,rnd,TAU,disc,ring,blob,crack})=>{disc(100,'#4a3f37');blob(220,4,15,['98,82,70,.4','40,30,26,.5','120,96,78,.22']);
    for(let i=0;i<190;i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*96;crack(Math.cos(a)*d,Math.sin(a)*d,rnd()*TAU,3+rnd()*4,.5,'rgba(22,16,13,.7)')}
    for(let i=0;i<8000;i++){g.fillStyle=i%2?'rgba(215,190,165,.12)':'rgba(0,0,0,.25)';g.fillRect(rnd()*200-100,rnd()*200-100,.3+rnd()*.6,.3+rnd()*.6)}
    ring(96,2.4,'rgba(230,100,30,.45)');ring(99,2,'#c8581e')}),
  // 泰坦：熔岩地面上的黑色岩殼
  p3:floorCanvas(({g,rnd,TAU,disc,ring,blob,crack})=>{disc(100,'#8a3f0e');blob(260,4,15,['235,130,20,.5','40,16,8,.65','255,180,40,.25']);
    for(let i=0;i<150;i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*96,x=Math.cos(a)*d,y=Math.sin(a)*d,dir=rnd()*TAU;crack(x,y,dir,3+rnd()*4,.9,'rgba(40,14,6,.65)');crack(x,y,dir,3,.25,'rgba(255,190,50,.5)')}
    for(let i=0;i<8000;i++){g.fillStyle=i%2?'rgba(255,200,110,.12)':'rgba(20,6,2,.3)';g.fillRect(rnd()*200-100,rnd()*200-100,.3+rnd()*.7,.3+rnd()*.7)}
    ring(60,1,'rgba(40,14,6,.55)');ring(80,1,'rgba(40,14,6,.55)');ring(98,3.5,'#8a8418')}),
  // 究極神兵：深灰色六角紋地面，外圈金色刻紋
  p4:floorCanvas(({g,rnd,TAU,disc,ring,blob})=>{disc(100,'#26262e');blob(160,5,18,['70,66,88,.3','8,8,14,.5','90,70,60,.2']);
    g.strokeStyle='rgba(130,120,140,.3)';g.lineWidth=.35;const h=4;for(let col=-24;col<=24;col++)for(let row=-18;row<=18;row++){const x=col*h*1.5,y=(row+(col&1)/2)*h*Math.sqrt(3);g.beginPath();for(let k=0;k<=6;k++){const a=k*TAU/6,px=x+Math.cos(a)*h,py=y+Math.sin(a)*h;k?g.lineTo(px,py):g.moveTo(px,py)}g.stroke()}
    ring(90,12,'rgba(40,30,20,.92)');ring(84,.8,'#a8883c');ring(96.5,.8,'#a8883c');
    g.strokeStyle='#c9a44c';g.lineWidth=.55;for(let i=0;i<96;i++){g.save();g.rotate(i*TAU/96);g.beginPath();const k=i%4;g.moveTo(86,-1.6);g.lineTo(94,-1.6+k*.5);g.lineTo(94-k,1.4);g.lineTo(88+k,1.4);g.stroke();g.restore()}
    for(let i=0;i<5000;i++){g.fillStyle=i%2?'rgba(200,190,210,.08)':'rgba(0,0,0,.28)';g.fillRect(rnd()*200-100,rnd()*200-100,.3+rnd()*.5,.3+rnd()*.5)}})};
FLOORS.p5=FLOORS.p4;
const SKY={p1:0x10303a,p2:0x5a1c06,p3:0x3a1405,p4:0x2a0c08,p5:0x2a0c08};
const RIM={p1:0xc08aff,p2:0xc08aff,p3:0xc08aff,p4:0xc08aff,p5:0xc08aff};
const floorTop=new THREE.Mesh(new THREE.CircleGeometry(CFG.R,128),new THREE.MeshBasicMaterial({map:FLOORS.p1}));floorTop.rotation.x=-Math.PI/2;scene.add(floorTop);
const rimMat=new THREE.MeshBasicMaterial({color:0x9fe0cc});
{const side=new THREE.Mesh(new THREE.CylinderGeometry(CFG.R,CFG.R,3,96,1,true),new THREE.MeshLambertMaterial({color:0x241c18}));side.position.y=-1.5;scene.add(side);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(CFG.R,0.14,8,128),rimMat);rim.rotation.x=-Math.PI/2;scene.add(rim)}
function setFloor(ph){floorTop.material.map=FLOORS[ph];floorTop.material.needsUpdate=true;rimMat.color.set(RIM[ph]);scene.background=new THREE.Color(SKY[ph]);scene.fog=new THREE.Fog(SKY[ph],60,130)}

// ===== 模型（簡化） =====
const lam=(c,e=0.18,o={})=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:e,side:THREE.DoubleSide,...o});
const basic=(c,op=1)=>new THREE.MeshBasicMaterial({color:c,transparent:op<1,opacity:op,side:THREE.DoubleSide,depthWrite:op>=1});
function part(p,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);p.add(o);return o}
const sph=(r,a=14,b=10)=>new THREE.SphereGeometry(r,a,b);
const cyl=(a,b,h,n=10)=>new THREE.CylinderGeometry(a,b,h,n);
const cone=(r,h,n=8)=>new THREE.ConeGeometry(r,h,n);
const boxg=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
const wingShape=pts=>{const s=new THREE.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));return new THREE.ShapeGeometry(s)};
// 腳下的目標圈（開口朝背面）
function targetRing(g,r,col){const o=new THREE.Mesh(new THREE.RingGeometry(r,r+0.2,48,1,0.75*Math.PI,1.5*Math.PI),basic(col));o.rotation.x=-Math.PI/2;o.position.y=0.05;g.add(o)}
// 迦樓羅：鳥翼女性（正面朝 +z）
function makeGaruda(s=1,ringR=2.6){const g=new THREE.Group(),m=new THREE.Group();m.scale.setScalar(s);g.add(m);
  const skin=lam(0x8fd0b8),dark=lam(0x2f6a5a),wing=lam(0x57c8a8,.35),gold=lam(0xd8c060,.3);
  for(const k of[-1,1]){part(m,cyl(.14,.09,1.5),dark,k*.25,1,0);part(m,cone(.18,.5),gold,k*.25,.25,.15,Math.PI/2);
    part(m,cyl(.1,.08,1.2),skin,k*.75,2.5,.15,-.4,0,k*.7)}
  part(m,cone(.55,1.1,12),dark,0,2,0,Math.PI);part(m,cyl(.45,.3,1.1),skin,0,2.8,0);part(m,sph(.36),skin,0,3.65,0);
  for(let i=-2;i<=2;i++)part(m,cone(.1,1.2,5),wing,i*.18,4.2,-.2,-.4,0,-i*.35);
  for(const k of[-1,1]){const w=new THREE.Group();w.position.set(k*.35,3,-.25);w.rotation.y=k*.35;w.scale.x=k;m.add(w);
    part(w,wingShape([[0,0],[1.4,1.4],[3.6,1.9],[3.2,.9],[3.9,.3],[2.6,.2],[3.1,-.7],[1.8,-.3],[1.9,-1.2],[.6,-.5],[0,-.5]]),wing)}
  if(ringR)targetRing(g,ringR,0x70e0c0);return g}
// 伊弗利特：低伏的火焰巨獸，大彎角
function makeIfrit(s=1,ringR=2.8,real=true){const g=new THREE.Group(),m=new THREE.Group();m.scale.setScalar(s);g.add(m);
  const skin=lam(0x8a2a14,.25),dark=lam(0x3a120a),horn=lam(0x20100a),fire=basic(0xff9a20,.85);
  part(m,sph(1.3),skin,0,2.3,.4).scale.set(1.1,.95,1.2);part(m,sph(1),dark,0,1.9,-1.2).scale.set(1,.9,1.3);
  for(const k of[-1,1]){part(m,cyl(.4,.3,2),skin,k*1.2,1.1,1,0,0,k*.2);part(m,sph(.42),dark,k*1.4,.25,1.2);part(m,cyl(.45,.25,1.6),skin,k*.9,1,-1.5,.3,0,k*.15);
    part(m,cone(.28,1.6),horn,k*.75,4.1,1.3,-.5,0,-k*.55);part(m,cone(.18,1.1),horn,k*1.35,4.55,.85,-.9,0,-k*.15);part(m,sph(.11),basic(0xffe060),k*.3,3.15,2.45)}
  part(m,sph(.75),skin,0,3.1,1.8).scale.set(1,.85,1.1);part(m,cone(.45,.8),dark,0,2.75,2.4,Math.PI*.6);
  for(let i=0;i<6;i++)part(m,cone(.22,1+(i%2)*.4,6),fire,0,3.5-i*.22,.9-i*.55,-.6);
  part(m,cone(.3,2.4),skin,0,1.9,-3,-Math.PI/2-.2);
  if(!real)m.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.7}});
  if(ringR)targetRing(g,ringR,0xff7030);return g}
// 泰坦：岩石巨人
function makeTitan(s=1,ringR=2.8){const g=new THREE.Group(),m=new THREE.Group();m.scale.setScalar(s);g.add(m);
  const rock=lam(0x8a6a44,.12),dark=lam(0x4a3822,.1),glow=basic(0xffc040);
  const stone=(r,mat,x,y,z,sx=1,sy=1,sz=1)=>{const o=part(m,new THREE.DodecahedronGeometry(r,0),mat,x,y,z);o.scale.set(sx,sy,sz);return o};
  for(const k of[-1,1]){stone(.7,dark,k*.8,.7,0,1,1.3,1);stone(.6,rock,k*.75,1.9,0,1,1.4,1);stone(1,rock,k*1.9,4.3,0);stone(.6,dark,k*2.4,3,.3,1,1.5,1);stone(.85,rock,k*2.55,1.8,.6)}
  stone(1.1,dark,0,2.7,0,1.2,.8,1);stone(1.7,rock,0,4,0,1.25,1,.9);stone(.62,rock,0,5.6,.3);
  part(m,sph(.28),glow,0,3.9,1.5);for(const k of[-1,1])part(m,sph(.09),glow,k*.22,5.7,.85);
  if(ringR)targetRing(g,ringR,0xd0a040);return g}
// 究極神兵：黑色機甲，胸口發紫光，背後有翼板
function makeUltima(s=1,ringR=3.2){const g=new THREE.Group(),m=new THREE.Group();m.scale.setScalar(s);g.add(m);
  const armor=lam(0x2a2c3c,.15),edge=lam(0x8a7a58,.25),core=basic(0xb060ff),eye=basic(0xff4040);
  for(const k of[-1,1]){part(m,boxg(.7,2,.9),armor,k*.9,1.1,0,0,0,k*.08);part(m,boxg(.9,.4,1.5),edge,k*1,.2,.3);
    part(m,boxg(1.4,1.1,1.4),edge,k*2,5,0,0,0,-k*.25);part(m,boxg(.6,2.2,.7),armor,k*2.5,3.4,.2,0,0,k*.15);part(m,cone(.4,1.5,4),edge,k*2.7,1.8,.6,Math.PI);
    const w=new THREE.Group();w.position.set(k*.8,5.2,-1);w.scale.x=k;m.add(w);part(w,wingShape([[0,0],[1.5,1.8],[5,3.6],[4.2,2],[5.4,.6],[3,.5],[3.8,-1.4],[1.6,-.5]]),armor,0,0,0,0,.35)}
  part(m,boxg(1.6,.9,1.1),armor,0,2.6,0);part(m,cyl(1.5,.9,2.2,8),armor,0,4.1,0);part(m,sph(.55),core,0,4.3,1.15);
  part(m,boxg(.8,.7,.9),edge,0,5.75,.35);part(m,boxg(.55,.12,.1),eye,0,5.8,.85);
  for(const k of[-1,1])part(m,cone(.14,1.2,5),edge,k*.45,6.4,.2,-.3,0,-k*.35);
  if(ringR)targetRing(g,ringR,0xa070ff);return g}
// 拉哈布雷亞：黑袍法師
function makeLahabrea(){const g=new THREE.Group(),robe=lam(0x14101c),red=lam(0x801820,.4);
  part(g,cone(.9,2.6,12),robe,0,1.3,0);part(g,sph(.34),robe,0,2.8,0);part(g,boxg(.34,.2,.1),red,0,2.8,.3);for(const k of[-1,1])part(g,cyl(.14,.1,1.3),robe,k*.6,2,.2,0,0,k*.8);
  targetRing(g,2.2,0xc04060);return g}
const inScene=g=>{scene.add(g);return g};
// 覺醒的火焰：藍、黑兩色交錯
function wokeFire(r){const g=new THREE.Group(),blue=basic(0x2468ff,.65),black=basic(0x04020a,.75),core=basic(0x9fd4ff,.85);
  const flame=(x,y,z,w,h,m)=>part(g,cone(w,h,7),m,x,y+h/2,z);
  for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*r,z=Math.sin(a)*r,h=1.7+(i%3)*.7;flame(x,0,z,.5,h,i%2?black:blue);if(!(i%2))flame(x,0,z,.22,h*.6,core)}
  flame(0,3.6,-.3,.8,3,blue);for(const k of[-1,1]){flame(k*1.4,2.6,0,.6,2.4,black);flame(k*.7,3.4,-.6,.45,2,blue)}return g}
const BOSS_DEF={garuda:['迦樓羅',()=>makeGaruda()],ifrit:['伊弗利特',()=>makeIfrit()],titan:['泰坦',()=>makeTitan()],ultima:['究極神兵',()=>makeUltima()],lahabrea:['拉哈布雷亞',makeLahabrea]};
for(const[id,[name,make]]of Object.entries(BOSS_DEF)){const g=inScene(make());g.visible=false;const fire=wokeFire({garuda:1.9,ifrit:2.3,titan:2.9}[id]||2.3);fire.visible=false;g.add(fire);BOSS[id]={id,name,g,fire,x:0,z:0,y:0,face:0,on:false,target:false,woke:false,tw:null,ft:null,lp:null}}

// ===== 場上物件 =====
const sister=()=>inScene(makeGaruda(0.7,1.4));
const ghostIfrit=()=>inScene(makeIfrit(0.75,0,false));
// 覺醒的本體：身上冒藍色、黑色的火
const blueIfrit=()=>{const g=ghostIfrit();g.add(wokeFire(2.1));return g};
const ghostGaruda=()=>inScene(makeGaruda(0.85,0));
const ghostTitan=()=>inScene(makeTitan(0.75,0));
const ghostUltima=()=>inScene(makeUltima(0.8,0));
// 柔羽是一片羽毛；刺羽也是一片羽毛，外面包著綠色半透明球
const feather=(g,col,y)=>{const f=new THREE.Group();f.position.y=y;f.rotation.z=-0.5;f.scale.setScalar(1.6);g.add(f);
  const side=c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide});
  part(f,wingShape([[0,-.75],[.38,-.45],[.26,-.35],[.52,.05],[.5,.5],[.3,.95],[0,1.25],[-.26,.9],[-.42,.45],[-.24,.36],[-.46,0],[-.34,-.45]]),side(col));
  part(f,cyl(.025,.05,2.2,5),side(0xf4fff8),0,0,0)};
const satin=()=>{const g=new THREE.Group();feather(g,0xa8e8d0,1.5);targetRing(g,.8,0xff6060);return inScene(g)};
const spiny=()=>{const g=new THREE.Group();feather(g,0x2f8f6a,2);part(g,sph(2,24,16),basic(0x50f090,.28),0,2,0);targetRing(g,1.1,0xff6060);return inScene(g)};
// 高氣壓圓頂
const dome=r=>()=>{const g=new THREE.Group();part(g,new THREE.SphereGeometry(r,32,12,0,Math.PI*2,0,Math.PI/2),basic(0x90f0d0,.16));const o=part(g,ringGeo(r-.25,r),basic(0xb0ffe0,.9),0,.08,0,-Math.PI/2);return inScene(g)};
// 火獄之楔（頭上是打破順序）
const nail=(label,big)=>()=>{const g=new THREE.Group(),s=big?1.4:1,m=lam(0x8a3018,.45);part(g,cone(.7*s,3.2*s,6),m,0,1.6*s,0);part(g,cyl(.95*s,1.1*s,.4,8),lam(0x30140c),0,.2,0);part(g,sph(.3*s),basic(0xffa030),0,3.2*s,0);
  const sp=textSprite(label,'#ffd080',1.8,.9);sp.position.y=4.4*s;g.add(sp);return inScene(g)};
// 岩石、石牢、爆破岩石
const rock=(r,label,col=0x7a6040)=>()=>{const g=new THREE.Group(),m=lam(col,.15);part(g,new THREE.DodecahedronGeometry(r,0),m,0,r*.75,0);if(label){const sp=textSprite(label,'#ffe0a0',2.4,1.2);sp.position.y=r*2+1;g.add(sp)}return inScene(g)};
const gaolRock=()=>{const g=new THREE.Group();part(g,new THREE.CylinderGeometry(1.1,1.4,3,7),lam(0x8a6a44,.2,{transparent:true,opacity:.75}),0,1.5,0);const sp=textSprite('石牢','#ffe0a0',2.4,1.2);sp.position.y=4;g.add(sp);return inScene(g)};
// 球（顏色）
const ball=(col,r=.8,label)=>()=>{const g=new THREE.Group();part(g,sph(r,20,14),basic(col),0,1.3,0);part(g,sph(r*1.45,16,12),basic(col,.28),0,1.3,0);if(label){const sp=textSprite(label,'#fff',2,1);sp.position.y=3.2;g.add(sp)}return inScene(g)};
// 剃刀羽毛／魔導浮游砲／旋風
const razor=()=>{const g=new THREE.Group(),m=lam(0xc04848,.5);part(g,sph(.6),m,0,1.2,0);for(const k of[-1,1])part(g,wingShape([[0,0],[k*1.6,.4],[k*1.2,-.4]]),m,k*.3,1.2,0);return inScene(g)};
const bit=()=>{const g=new THREE.Group();part(g,new THREE.OctahedronGeometry(.7),lam(0x9098b0,.3),0,1.6,0);part(g,sph(.2),basic(0xff5050),0,1.6,.6);return inScene(g)};
const whirl=()=>{const g=new THREE.Group();for(let i=0;i<6;i++){const o=part(g,new THREE.TorusGeometry(.5+i*.28,.09,6,28),basic(i%2?0x90f0d0:0x40b090,.75),0,.3+i*.65,0,Math.PI/2+(i%2?.12:-.12))}return inScene(g)};
