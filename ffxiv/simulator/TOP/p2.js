// P2 歐米茄M／F：協作程式PT、協作程式LB；P2.5 小運動會（自標）。秒數以各段開始為 0
'use strict';
{
const {ROLES,PRI,P,polar,shuffle,pick,rnd,byPri,circle,ring,rect,half,angDiff,dirTo,dist,actors:A,alive,fail,wipe,flash,inShape,safe,markWindow}=TOP;
const SYM=['circle','cross','triangle','square'],SYMN=['○','×','△','□'],SYMC=['#d84a5a','#3a73d8','#2f9a4a','#8a4ac8'];
// 以 n（角度）為 12 點的相對座標：x 往右、z 往後
const rot=(n,x,z)=>{const a=n*Math.PI/180;return P(x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a))};
const tanks=['MT','ST'];
// 估計值：範圍大小（CFG）和秒數（T，各段分開）
const CFG={DONUT_IN:6.5,CHARIOT_R:10,BLADE_W:8,LASER_W:9,SPREAD_R:4.5,CLONE_R:6.5,KNOCK:12,STACK_R:4.5,
  TANK_HALF:45,ARROW_W:5,SHIELD_R:7,PILE_R:4.5,ACID_R:3.5,WAVE_IN:6,ARM_R:5.2,ARM_POS:13,SNIPER_R:5,CANNON_R:4};
const T={
  PT:{CAST:6,DEBUFF:9,CLONES:13,DODGE:19,EYE:17,ROWS:25,KNOCK:31,STACK:34},
  LB:{CAST:2,TETHER:7,BUSTER:15.6,ARROW_AIM:17,ARROW:20,SHIELD:30.5,PILE:33.5,MEMORY:44},
  MINI:{DEBUFF:4,MARK:4.5,RESOLVE:23.2,WAVES:[9.3,11.4,13.4,15.4,17.4,19.4,21.4,23.7],ARMS:[21.4,23.9]},
};

// ── 協作程式PT ──
TOP.add({id:'p2a',name:'P2 協作程式PT（索尼連線）',floor:'rune',end:37,
segs:[[0,'排隊'],[9,'鋼鐵／月環'],[19,'光學射線'],[27,'擊退分攤']],
guide:`<h3>站位</h3><ul><li>開場面向 A，由左到右照優先級排成一排：H1、MT、ST、D1、D2、D3、D4、H2</li></ul>
<h3>男女分身（以女分身方向為 12 點）</h3><ul><li>男拿盾＝月環（貼近安全）；沒盾＝鋼鐵（離遠）</li><li>女腳上有刀＝打兩側；沒刀＝十字</li>
<li>鋼鐵＋打兩側：女腳下。鋼鐵＋十字：遠離。月環＋打兩側：男腳下。月環＋十字：男腳下偏外、離開中線</li></ul>
<h3>索尼（眼睛方向為 12 點）</h3><ul><li>同符號兩人中，排隊時在左邊的去左邊</li><li>中距離連線（近線）：左右都由前到後 ○×△□，站在標點之間</li><li>遠距離連線（遠線）：左邊 ○×△□、右邊 □△×○，站場邊</li></ul>
<h3>擊退分攤（真男人方向為 12 點）</h3><ul><li>左邊四人去 9 點、右邊四人去 3 點；防擊退無效</li><li>兩個分攤在同一側：排在後面那位和他連線的對象交換</li><li>擊退後：近線往內一步、遠線走到場邊</li></ul>`,
setup(s){
  s.boss('m','m','歐米茄M',{x:0,z:0,to:9,face:180,shield:false,blade:false});
  const line=r=>P((PRI.indexOf(r)-3.5)*1.9,6);
  ROLES.forEach(r=>{s.move(r,0,line(r));s.tip(r,0,'面向 A，照優先級排成一排')});
  s.cast(T.PT.CAST,3,'m','協作程式PT');
  const o=shuffle(ROLES),sym={},mate={},side={};
  for(let k=0;k<4;k++){const [a,b]=byPri(o.slice(k*2,k*2+2));sym[a]=sym[b]=k;mate[a]=b;mate[b]=a;side[a]=-1;side[b]=1;
    s.tether(T.PT.DEBUFF,35,a,b,parseInt(SYMC[k].slice(1),16))}
  const far=rnd(2)===1,glitch=far?'遠距離':'中距離';
  for(const r of ROLES){s.head(r,T.PT.DEBUFF,31,SYM[sym[r]]);s.deb(r,T.PT.DEBUFF,35,far?'glitch_far':'glitch_mid')}
  // 男女分身
  const fd=rnd(8)*45,shield=rnd(2)===1,blade=rnd(2)===1;
  const fp=polar(fd,14),mp=polar(fd+180,14),face=fd+180;
  s.boss('cf','f','歐米茄F',{...fp,face,from:T.PT.CLONES,to:20,list:false,shield:false,blade});
  s.boss('cm','m','歐米茄M',{...mp,face:fd,from:T.PT.CLONES,to:20,list:false,shield,blade:false});
  const zones=[shield?ring(CFG.DONUT_IN,45,mp):circle(mp,CFG.CHARIOT_R)];
  if(blade){for(const k of[-1,1])zones.push(rect(polar(fd+90,k*14,fp),face,20,45,10))}
  else zones.push(rect(fp,face,CFG.BLADE_W,45,10),rect(fp,face+90,CFG.BLADE_W,45,45));
  const lat=polar(fd+90,1);
  const prefer=!shield&&blade?polar(fd,11.5):!shield?polar(fd+90,9,polar(fd,3)):blade?polar(fd+180,11.5):polar(fd+90,5.2,mp);
  const spot=safe(zones,prefer,{margin:0.5});
  s.info.push(`分身：男${shield?'拿盾（月環）':'沒盾（鋼鐵）'}、女${blade?'腳刀（打兩側）':'沒腳刀（十字）'}`);
  for(const r of ROLES){const i=ROLES.indexOf(r);s.move(r,13.2,safe(zones,P(spot.x+((i%4)-1.5)*0.35*lat.x,spot.z+((i>>2)-0.5)*0.5),{margin:0.3}));
    s.tip(r,13,`男${shield?'拿盾':'沒盾'}、女${blade?'有腳刀':'沒腳刀'} → ${shield?(blade?'男腳下':'男腳下偏外'):(blade?'女腳下':'遠離')}`)}
  for(const z of zones)s.tele(T.PT.DODGE-1.5,T.PT.DODGE,z,0xff5020,0.22);
  s.at(T.PT.DODGE,()=>{for(const z of zones)flash(z);for(const r of alive())if(zones.some(z=>inShape(A[r],z)))fail(r,'被分身的技能打到')});
  // 眼睛＋索尼
  const e=rnd(8)*45,ep=polar(e,23);
  s.boss('eye','eye','後方之眼',{...ep,face:e+180,from:T.PT.EYE,to:26,list:false});
  const rowOf=r=>far&&side[r]>0?3-sym[r]:sym[r];
  const rowZ=[-12,-4,4,12],rowPos=r=>rot(e,side[r]*(far?[14.2,17.8,17.8,14.2][rowOf(r)]:8.5),rowZ[rowOf(r)]);
  const checkGlitch=()=>{for(const r of alive()){const m=mate[r];if(side[r]>0||TOP.S.dead[m])continue;const d=dist(A[r],A[m]);
    if(far?d<26:d<10||d>25){fail(r,`和 ${m} 的${glitch}連線距離不對`);fail(m,`和 ${r} 的${glitch}連線距離不對`)}}};
  for(const r of ROLES){s.move(r,19.3,rowPos(r));
    s.tip(r,19.3,`${glitch}・${SYMN[sym[r]]}：眼睛為 12 點，${side[r]<0?'左':'右'}邊第 ${rowOf(r)+1} 排`)}
  const laser=rect(ep,e+180,CFG.LASER_W,46);
  s.cast(20,5,'m','光學射線');s.tele(T.PT.ROWS-3,T.PT.ROWS,laser,0xff5020,0.25);
  s.at(T.PT.ROWS,()=>{flash(laser,0xff8040);for(const r of alive())if(inShape(A[r],laser))fail(r,'被眼睛的光學射線打到');
    const list=alive().map(r=>[r,circle(A[r],CFG.SPREAD_R)]);
    for(const [h,c] of list){flash(c,0xb060ff,0.6,0.3);for(const r of alive())if(r!==h&&inShape(A[r],c))fail(r,`和 ${h} 的圓形範圍重疊`)}
    checkGlitch()});
  // 擊退、分身、分攤
  const md=rnd(4)*90,stackers=shuffle(ROLES).slice(0,2);
  const fin={...side};let swap=[];
  if(side[stackers[0]]===side[stackers[1]]){const low=rowOf(stackers[0])>rowOf(stackers[1])?stackers[0]:stackers[1];swap=[low,mate[low]];for(const r of swap)fin[r]=-fin[r]}
  s.boss('rm','m','歐米茄M',{...polar(md,18.5),face:md+180,from:26.5,to:37,list:false,shield:false,blade:false});
  for(const r of stackers){s.head(r,28,34,'stack')}
  const clones=[0,-50,50].map(k=>circle(polar(md+k,13.5),CFG.CLONE_R));
  for(const r of ROLES){const sideAng=md+90*fin[r];
    s.move(r,26,polar(sideAng,1.2));
    s.tip(r,26,()=>`防擊退無效：${swap.includes(r)?'分攤同側，你要換邊 → ':''}靠近場中偏 ${fin[r]<0?'9':'3'} 點`);
    s.move(r,31.4,polar(sideAng,far?17.5:9));s.tip(r,31.4,far?'遠線：走到場邊分攤':'近線：往內一步分攤')}
  s.cast(27,4,'rm','能量放出');s.knock(T.PT.KNOCK,P(0,0),CFG.KNOCK,'被擊退出場');
  for(const c of clones)s.tele(T.PT.STACK-2,T.PT.STACK,c,0xff5020,0.25);
  s.at(T.PT.STACK,()=>{for(const c of clones){flash(c);for(const r of alive())if(inShape(A[r],c))fail(r,'被男分身的範圍打到')}
    for(const h of stackers){if(TOP.S.dead[h])continue;const x=circle(A[h],CFG.STACK_R);flash(x,0xffb020);const inn=alive().filter(r=>inShape(A[r],x));
      if(inn.length<4)inn.forEach(r=>fail(r,`分攤只有 ${inn.length} 人（要四人）`))}
    checkGlitch()});
}});

// ── 協作程式LB ──
TOP.add({id:'p2b',name:'P2 協作程式LB',floor:'rune',end:47,
segs:[[0,'接線'],[16,'天箭'],[23,'盾連擊'],[37,'宇宙記憶']],
guide:`<h3>刀光劍舞（死刑線）</h3><ul><li>兩條線從對角的斜角出現，打 90 度扇形</li><li>MT 接北半場那條、拉到 A；ST 接南半場那條、拉到 C</li><li>其他人在王身邊偏 A 側集合</li></ul>
<h3>射手天箭</h3><ul><li>男分身朝某人放直線範圍，看預兆往旁邊躲</li></ul>
<h3>盾連擊S＋隕石流星</h3><ul><li>面向拿盾的男人：MT 站左前、ST 站右前（離他最近的兩人），其他人在場中</li><li>男人跳到其中一名坦克身上，那人自己吃、留在原地</li><li>沒被跳的坦克回場中分攤；被點隕石的人減傷、留在分攤裡</li></ul>`,
setup(s){
  s.boss('m','m','歐米茄M',{x:0,z:0,to:12,face:180,shield:false,blade:false});
  s.cast(T.LB.CAST,4,'m','協作程式LB');
  const d=pick([45,135]),north=d===45?45:315,south=north+180;
  const np=polar(north,17),sp=polar(south,17);
  s.boss('n','f','歐米茄F',{...np,face:north+180,from:7,to:17,list:false,shield:false,blade:true});
  s.boss('so','m','歐米茄M',{...sp,face:south+180,from:7,to:17,list:false,shield:false,blade:false});
  s.info.push(`死刑線在 ${d===45?'1／3':'2／4'}`);
  const others=ROLES.filter(r=>!tanks.includes(r));
  const gather=r=>{const i=others.indexOf(r);return P(((i%3)-1)*0.9,-4.2+(i/3|0)*0.9)};
  ROLES.forEach(r=>{const p=r==='MT'?P(0,-5):r==='ST'?P(0,5):gather(r);s.move(r,0,p);s.tip(r,0,'場中待命')});
  others.forEach(r=>{s.move(r,6,gather(r));s.tip(r,7,'王身邊偏 A 側集合')});
  s.move('MT',7.3,P(0,-18.5));s.move('ST',7.3,P(0,18.5));
  s.tip('MT',7,'接北半場的線，拉到 A');s.tip('ST',7,'接南半場的線，拉到 C');
  const hold=[pick(others),pick(others)];
  const bosses=[np,sp];
  // 坦克走到線上就接走
  for(let t=7.1;t<15.5;t+=0.1)s.at(t,()=>{bosses.forEach((b,i)=>{const h=A[hold[i]],tk=tanks[i];if(hold[i]===tk||TOP.S.dead[tk])return;
    const a=A[tk],vx=h.x-b.x,vz=h.z-b.z,l2=vx*vx+vz*vz||1,u=Math.max(0,Math.min(1,((a.x-b.x)*vx+(a.z-b.z)*vz)/l2));
    if(Math.hypot(a.x-b.x-vx*u,a.z-b.z-vz*u)<1.6||dist(a,h)<2.5||(t>9.5&&TOP.S.demo))hold[i]=tk})});
  // 電腦坦克保證接到線
  s.at(9.6,()=>tanks.forEach((tk,i)=>{if(tk!==TOP.myRole||TOP.S.demo||TOP.S.skip||location.hash.startsWith('#auto'))hold[i]=tk}));
  bosses.forEach((b,i)=>s.tether(T.LB.TETHER,T.LB.BUSTER,b,()=>hold[i],0xff5a5a));
  s.cast(10,5.6,'n','歐米茄刀光劍舞');
  s.at(T.LB.BUSTER,()=>{bosses.forEach((b,i)=>{const h=hold[i],x=TOP.cone(b,dirTo(b,A[h]),CFG.TANK_HALF,40);flash(x,0xff4040);
    if(!tanks.includes(h)){fail(h,'死刑線沒有讓坦克接走');return}
    for(const r of alive())if(r!==h&&inShape(A[r],x))fail(r,`被 ${h} 的死刑扇形打到`)})});
  // 射手天箭
  const ad=pick([90,270]),ap=polar(ad,18),tgt=pick(others);let arrow=null;
  s.boss('ar','m','歐米茄M',{...ap,face:ad+180,from:16,to:21,list:false,shield:false,blade:false});
  s.at(T.LB.ARROW_AIM,()=>{const dir=dirTo(ap,A[tgt]);arrow=rect(ap,dir,CFG.ARROW_W,45);
    TOP.S.teleList.push({t0:T.LB.ARROW_AIM,t1:T.LB.ARROW,shape:arrow,color:0x60c8ff,op:0.3,mesh:null});
    for(const r of ROLES)if(!tanks.includes(r))s.move(r,17.3,safe([arrow],gather(r),{margin:0.7}));});
  s.tip(others,17,'看天箭預兆，往旁邊躲');
  s.at(T.LB.ARROW,()=>{flash(arrow,0x60c8ff);for(const r of alive())if(inShape(A[r],arrow))fail(r,'被射手天箭打到')});
  // 盾連擊S、隕石、能量投射
  const md=rnd(4)*90,mp=polar(md,18);
  s.boss('sm','m','歐米茄M',{pos:()=>TOP.S.t<T.LB.SHIELD?mp:A[jumped],face:md+180,from:23,to:36,list:false,shield:true,blade:false});
  const jumped=pick(tanks),other=jumped==='MT'?'ST':'MT';
  // 面向男人的左右
  const front=(k)=>polar(md+k,12);
  s.move('MT',24,front(-24));s.move('ST',24,front(24));
  s.tip('MT',24,'面向拿盾的男人，站左前方吃盾');s.tip('ST',24,'面向拿盾的男人，站右前方吃盾');
  others.forEach((r,i)=>{const p=P((i%3-1)*0.8,(i/3|0)*0.8-0.4);s.move(r,24,p);s.tip(r,24,'場中集合分攤（被點隕石也留著）')});
  const met=shuffle(others).slice(0,3);for(const r of met)s.head(r,26.5,33.2,'meteor');
  const pile=pick(others);s.head(pile,30.5,33.5,'stack');
  s.cast(26.5,4,'sm','盾連擊S');
  s.at(T.LB.SHIELD,()=>{const tk=tanks.reduce((b,r)=>alive().includes(r)&&dist(A[r],mp)<dist(A[b],mp)?r:b,jumped);
    const two=ROLES.filter(r=>!TOP.S.dead[r]).sort((a,b)=>dist(A[a],mp)-dist(A[b],mp)).slice(0,2);
    two.filter(r=>!tanks.includes(r)).forEach(r=>fail(r,'你比坦克更靠近拿盾的男人'));
    const x=circle(A[jumped],CFG.SHIELD_R);flash(x,0xff4040);for(const r of alive())if(r!==jumped&&inShape(A[r],x))fail(r,`被 ${jumped} 的盾連擊波及`)});
  s.move(other,30.8,P(0,0.8));s.tip(other,30.8,'沒被跳：回場中分攤');s.tip(jumped,30.8,'盾跳到你身上：留在原地，不要靠近分攤');
  s.stack(T.LB.PILE,pile,CFG.PILE_R,6,'能量投射分攤人數不足');
  s.cast(38,6,'omega','宇宙記憶');s.at(T.LB.MEMORY,()=>flash(circle(P(0,0),20),0x8080ff,0.8,0.25));
  ROLES.forEach(r=>s.tip(r,37,'宇宙記憶（全場傷害）'));
}});

// ── P2.5 小運動會 ──
TOP.add({id:'p25',name:'P2.5 小運動會',floor:'rune',end:27,
segs:[[0,'點名・自標'],[9,'步步圓環'],[20,'狙擊分攤']],
guide:`<h3>自標</h3><ul><li>分散（狙擊式波動砲）標<b>攻擊</b>、分攤（大功率波動砲）標<b>鎖鏈</b>、沒點名標<b>禁止</b></li><li>鍵盤 5＝攻擊、6＝鎖鏈、7＝禁止，編號照按下的先後</li></ul>
<h3>就位（結算時）</h3><ul><li>攻擊1 正西（D）、攻擊2 南南西、攻擊3 南南東、攻擊4 正東（B）</li><li>鎖鏈1＋禁止1 北北西；鎖鏈2＋禁止2 北北東；都靠場邊</li></ul>
<h3>地面</h3><ul><li>中央電解液不要踩</li><li>由中心往外的圓環：等內圈炸完踩進去</li></ul>`,
setup(s){
  s.boss('omega','final','歐米茄',{x:0,z:-26,face:180,list:true});
  const o=shuffle(ROLES),spreads=o.slice(0,4),stacks=o.slice(4,6),none=o.slice(6);
  const kind=r=>spreads.includes(r)?'attack':stacks.includes(r)?'chain':'ignore';
  for(const r of spreads){s.head(r,T.MINI.DEBUFF,23,'spread');s.deb(r,T.MINI.DEBUFF,23,'cannon_spread')}
  for(const r of stacks){s.head(r,T.MINI.DEBUFF,23,'stack');s.deb(r,T.MINI.DEBUFF,23,'cannon_stack')}
  s.markEnd=23.5;
  s.info.push(`分散 ${byPri(spreads).join('、')}；分攤 ${byPri(stacks).join('、')}`);
  ROLES.forEach(r=>s.tip(r,0,'看自己的點名'));
  markWindow(s,T.MINI.MARK,11,kind,{tip:false});
  ROLES.forEach(r=>s.tip(r,T.MINI.MARK,()=>s.marks[r]?`已自標：${{attack:'攻擊',chain:'鎖鏈',ignore:'禁止'}[s.marks[r].kind]}${s.marks[r].n}`:`自標：${{attack:'攻擊（分散）',chain:'鎖鏈（分攤）',ignore:'禁止（沒點名）'}[kind(r)]}`));
  const SPOT={attack:[270,202,158,90],chain:[337,23],ignore:[337,23]};
  const angle=r=>{const m=s.marks[r]||{kind:kind(r),n:byPri(ROLES.filter(o=>kind(o)===kind(r))).indexOf(r)+1};return SPOT[m.kind][m.n-1]??SPOT[m.kind][0]};
  const off=r=>(ROLES.indexOf(r)%3-1)*1.2;
  const at=(r,d)=>polar(angle(r)+off(r)*(d<8?2:0.6),d);
  const acid=circle(P(0,0),CFG.ACID_R);
  s.tele(1,27,acid,0x40e060,0.35);
  for(let t=1.5;t<27;t+=0.5)s.at(t,()=>{for(const r of alive())if(inShape(A[r],acid,-0.3))fail(r,'踩進中央電解液')});
  // 兩輪由內往外的圓環
  const RINGS=[circle(P(0,0),CFG.WAVE_IN),ring(6,12),ring(12,17.5),ring(17.5,22),circle(P(0,0),CFG.WAVE_IN),ring(6,12),ring(12,17.5),ring(17.8,22)].map((z,i)=>[T.MINI.WAVES[i],z]);
  RINGS.forEach(([t,z])=>{s.tele(t-1.6,t,z,0x60b0ff,0.18);s.hit(t,z,'被圓環波動砲打到',{color:0x60b0ff})});
  for(const r of ROLES){
    s.move(r,0,()=>at(r,8));s.move(r,9.5,()=>at(r,4.8));s.move(r,15.6,()=>at(r,8));s.move(r,17.6,()=>at(r,4.8));
    s.move(r,19.6,()=>at(r,9.5));s.move(r,21.5,()=>polar(angle(r),15.5));
    s.tip(r,9,()=>TOP.S.t<15.5?'內圈炸完踩進去':TOP.S.t<19.5?'第二輪：先站中圈，內圈炸完踩進去':'跟著圓環往外，到自己標記的位置');
  }
  // 手臂的三個大圓
  [[T.MINI.ARMS[0],0],[T.MINI.ARMS[1],60]].forEach(([t,a0])=>{for(let k=0;k<3;k++){const c=circle(polar(a0+k*120,CFG.ARM_POS),CFG.ARM_R);s.tele(t-2.4,t,c,0xff8a20,0.25);s.hit(t,c,'被巨能爆散炸到')}});
  s.cast(18,5,'omega','狙擊式大功率波動砲');
  s.at(T.MINI.RESOLVE,()=>{
    for(const h of spreads){if(TOP.S.dead[h])continue;const x=circle(A[h],CFG.SNIPER_R);flash(x,0xc060ff);for(const r of alive())if(r!==h&&inShape(A[r],x))fail(r,`被 ${h} 的狙擊式波動砲波及`)}
    for(const h of stacks){if(TOP.S.dead[h])continue;const x=circle(A[h],CFG.CANNON_R);flash(x,0xffb020);const inn=alive().filter(r=>inShape(A[r],x));
      if(inn.length!==2)inn.forEach(r=>fail(r,`大功率波動砲分攤要兩人（現在 ${inn.length} 人）`))}});
}});
}
