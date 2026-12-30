'use strict';
// ===== P3 泰坦 =====
{
const EARTH=0xd0a040;
const off=(o,deg,r)=>add(o,pol(deg,r));
const neg=p=>[-p[0],-p[1]];
const negM=m=>Object.fromEntries(Object.entries(m).map(([k,p])=>[k,neg(p)]));
const cen=m=>{const v=Object.values(m);return[v.reduce((a,p)=>a+p[0],0)/v.length,v.reduce((a,p)=>a+p[1],0)/v.length]};
const clampR=(p,r)=>{const d=Math.hypot(p[0],p[1]);return d>r?[p[0]*r/d,p[1]*r/d]:p};
const SEVEN=[[0,0],...[0,1,2,3,4,5,6].map(n=>pol(n*360/7,0.7))];
const clump=(c,roles=ROLES)=>Object.fromEntries(roles.map((k,i)=>[k,add(c,SEVEN[i])]));
const E7=except('MT');
// 地裂：往 5 個方向的長條；覺醒後 2.2 秒再補另外 5 個方向（第 2 次沒有預兆）
const slide=(c,t,o,dir,woken=false)=>{const band=(t0,d,a,tele)=>c.aoe(t0,d,{k:'box',p:off(o,a,21),rot:a,w:6,h:44},{col:EARTH,tele,msg:'被地裂打到'});
  for(const i of[0,45,-45,135,-135])band(t,2.2,dir+i,true);if(woken)for(const i of[22.5,-22.5,90,-90,180])band(t+2.2,2,dir+i,false)};
const weight=(c,t,pts,o={})=>{for(const p of pts)c.aoe(t,3,{k:'c',p,r:6},{col:EARTH,msg:'被大地重壓打到',...o})};
const quakes=(c,t,n)=>{for(let i=0;i<n;i++)c.rw(t+1.1*i)};
// 兩下坦克死刑：岩石破壞者（120 度）、山崩（90 度、更遠）
const buster=(c,o,t1,t2,tank)=>{const opt={tele:false,allow:[tank],must:[tank],msg:'被坦克死刑扇形打到',mustMsg:'死刑要由你吃（站在泰坦正面）'};
  c.aoe(t1-0.4,0.4,{k:'v',src:o,to:tank,arc:120,r:10.55},opt);c.aoe(t2-0.4,0.4,{k:'v',src:o,to:tank,arc:90,r:15.55},opt)};
const geocrush=(c,t,p,r)=>c.cast(t,3,'titan','大地撞擊').aoe(t,3,{k:'c',p,r},{tele:false,msg:'離大地撞擊的落點太近（距離衰減）'});
// 大地重壓造成的地板預兆（爆破岩石）
const boulder=(c,id,p,t0,explode,tele=true)=>{c.aoe(t0-2,2,{k:'c',p,r:4.3},{col:EARTH,msg:'被落石砸到',tele});c.obj(t0,explode+0.2,id,p,rock(1.1));c.aoe(explode-2.2,2.2,{k:'c',p,r:6.3},{col:0xff9030,msg:'被爆破岩石炸到',tele})};

const Q=[0,-6.6],East=[6.6,0];
const X={H1:[-7.2,2.08],D4:[-9.6,2.08],H2:[-8.4,0],ST:[-6,0],D1:[-10.8,0],D2:[-7.2,-2.08],D3:[-9.6,-2.08]};
const Z=rotMap(-90,X),XP={MT:Q,...Z};
const DEAD=['ST','D1','D2','D3'],LIVE3=['H1','H2','D4'];
const GE={MT:[0,-16.3],D1:[0,-7],...Object.fromEntries(['ST','D2','D3','D4','H1','H2'].map((k,i)=>[k,add(pol([75,117,159,201,243,285][i],2.3),[0,-7])]))};
const EDGE={D2:26.25,D3:18.75,ST:11.25,MT:3.75,D4:-3.75,H1:-11.25,H2:-18.75,D1:-26.25};
const CT={MT:[-4.4,12.2],H1:[-2.2,13.4],H2:[2.2,13.4],D4:[4.4,12.2]};
const Bp=[0,-14];

function build(){
  // —— 登場 ——
  let c=sc(0);
  c.each(Object.fromEntries(Object.entries(EDGE).map(([k,d])=>[k,pol(d,18.4)])),-4,0.1);
  geocrush(c,2.2,[0,0],18);
  c.obj(0,6.6,'lbm',[0,-12],ball(0xfff080,0.5,'突破極限'));
  c.mv('D4',5.6,1,[0,-12]);
  c.boss(5.2,'titan',[0,0],0).cast(7.5,3,'titan','大地之怒').rw(10.5);
  c.walk('MT',5.6,4.4,[[6,-1],[4.5,5],neg(Q)]);
  c.each(negM(Object.fromEntries(Object.entries(Z).filter(([k])=>k!=='D4'))),6,4).mv('D4',6.8,3.6,neg(Z.D4));
  c.turn(10.6,'titan',180);
  c.tip(-4,{'*':'在北邊場邊，等泰坦砸中央'});
  c.tip(5.5,{D4:'撿完突破極限後到王背後（北）',MT:'走到王南側拿住仇恨','*':'到王背後（北側）集合'});

  // —— 第 1 輪死刑 ——
  c=sc(14);
  c.each(negM(XP),-2,1);
  buster(c,[0,0],4.6,7.7,'MT');
  c.tip(0,{MT:'在南側吃岩石破壞者、山崩（開減傷）','*':'待在王背後，不要站到南邊'});

  // —— 大地重壓 → 自滅 → 大地撞擊 ——
  c=sc(22.5);
  const jump=pick([0,90,180,270]),jr=p=>rotP(jump,p),jumpAt=jr([0,-14]),mk={0:'A',90:'B',180:'C',270:'D'};
  c.cast(1.2,2.5,'titan','大地重壓');weight(c,1.2,[neg(Q),neg(cen(Z))]);
  c.mv('MT',1.4,2.6,neg(East)).each(negM(X),1.4,2.6);
  weight(c,4.2,[neg(East)]);
  c.aoe(4.2,3,{k:'c',p:neg(cen(X)),r:6},{col:EARTH,allow:DEAD,must:DEAD,msg:'不該吃到這個大地重壓（要活著接石牢）',mustMsg:'這套打法要你留在原地吃死（自滅）'});
  c.mv('MT',4.4,2.6,neg(Q));for(const k of LIVE3)c.mv(k,4.4,2.6,neg(Z[k]));
  c.down(7.25,null,DEAD).say(7.3,'ST・D1・D2・D3 自滅倒地');
  c.turn(7.3,'titan',jump).bmv(7.9,0.6,'titan',[0,0]).leap(8.9,3.6,'titan',jumpAt).turn(12.5,'titan',jump+180);
  geocrush(c,9.5,jumpAt,24);
  c.each(rotMap(jump,CT),7.5,4.6).arena(12.5,16);
  c.tip(0,{MT:'大地重壓：先往西閃，再走回南邊','H1,H2,D4':'往東閃第 1 次，再走回北邊（要活著）','ST,D1,D2,D3':'往東閃第 1 次，第 2 次留在原地自滅'});
  c.tip(7.4,{'*':`泰坦要跳到 ${mk[jump]} 點那邊 → 到對面場邊（距離衰減）`});

  // —— 三連石牢 ——
  c=sc(35.5);
  const gap=pick([1,-1]),a=p=>rotP(jump,p,gap),ad=d=>(gap*d+jump+720)%360,side=gap<0?'右':'左';
  const i=a(Bp);
  const TT={MT:[9,4.2],H1:[5,4.2],H2:[10,3],D4:[5.5,3]};
  const rt=k=>off(Bp,180+TT[k][0],TT[k][1]),vt=k=>clampR(a(off(Bp,180+TT[k][0],TT[k][1]+24)),15.3);
  const UT={MT:[-10.2,6],H1:[-9,8],H2:[-11.4,8],D4:[-8,6.2]};
  const PT=degTo(Bp,cen(UT)),VV={D4:[0,-7],H1:[0,0],H2:[-2.5,6.8]},ME=off(Bp,PT-22.5,10),KT=[-12.6,1.8],SE=[-12.2,6.8],QT=[-4.6,-13],VE=degTo(Bp,KT);
  const RAISE={ST:'H1',D1:'H2',D2:'D4'},UTD={ST:[243,9.6],D2:[236,11.6],D1:[245,13.2]};
  const F={H2:[-9.2,4.2],H1:[-7.2,-0.4],D4:[-6.6,-11.7]},HE={H2:18.9,H1:19.55,D4:20.2},FT={H1:[-7.2,-7.3],H2:[-11.9,-5.3]},AE=[-13,-2.4],VT=[-7.3,-12.9];
  c.each(Object.fromEntries(['MT',...LIVE3].map(k=>[k,a(rt(k))])),0.2,3.3);
  for(const[dead,healer]of Object.entries(RAISE))c.tether(3.7,1.2,healer,dead);
  [[-5,5],[5,5],[5,12],[-11,11],[11,11]].forEach((p,k)=>boulder(c,'rk'+k,a(p),4.8,10.3));
  c.cast(3.8,4,'titan','大激震').kb(7.8,i,24);
  c.each(Object.fromEntries(['MT',...LIVE3].map(k=>[k,vt(k)])),7.8,0.6);
  c.mark(9.9,5,LIVE3,'target').say(9.9,'花崗岩牢獄：H1・H2・D4 被點名');
  c.each(rotMap(jump,UT,gap),10.4,1.7);
  c.cast(12.2,2.2,'titan','地裂');slide(c,12.2,i,ad(PT));
  for(const k of['H1','H2'])c.mv(k,12.3,2,a(VV[k]));
  c.mv('D4',12.3,2,a(ME)).mv('D4',14.45,0.4,a(VV.D4)).mv('MT',12.3,2,a(KT));
  boulder(c,'rk5',a([-5,12]),12.8,18.3);
  // 石牢：被關住不能動，爆炸時旁邊的人會死
  for(const[who,end]of Object.entries(HE)){
    c.at(14.9,()=>{if(gone(who))return;const p=at(who),g=prop('gaol'+who,gaolRock);place(g,p)});
    c.hold(14.9,end,who);
    c.at(end,()=>{drop('gaol'+who);if(gone(who))return;const p=at(who);flash(circleGeo(6),0xff9030,p.x,p.z);for(const r of alive())if(r!==who&&dist(at(r),p)<5.7)fail(r,`被 ${who} 的石牢爆炸波及`)});}
  // 三座石牢要連成一串（相鄰的距離 8 米內）
  c.at(14.95,()=>{if(LIVE3.some(gone))return;const[p,q,r]=LIVE3.map(at);if([dist(p,q),dist(q,r),dist(p,r)].filter(d=>d<8).length<2)wipe('三座石牢沒有連起來 → 判定失敗')});
  for(const dead of Object.keys(RAISE))c.down(-1,15.4,dead).mv(dead,15.5,2.7,a(off(Bp,UTD[dead][0],UTD[dead][1])));
  c.cast(16.6,2.2,'titan','地裂');slide(c,16.6,i,ad(VE));
  c.mv('MT',16.8,1.8,a(SE));
  c.mv('H2',18.95,1.35,a(F.H2)).mv('H1',19.6,1.4,a(F.H1)).mv('D4',20.25,1.35,a(F.D4));
  c.mv('MT',21,3,a(QT)).mv('H1',21,1.4,a(FT.H1)).walk('H2',20.3,1.6,[a(AE),a(FT.H2)]);
  quakes(c,20.9,8);
  c.tether(21.8,7,'D4','D3').down(-1,29.3,'D3').mv('D3',29,0.3,a(VT));
  c.tip(0,{MT:'到泰坦正前方',H1:'到泰坦前方（等一下要接石牢），復活 ST',H2:'到泰坦前方，復活 D1',D4:'到泰坦前方，復活 D2'});
  c.tip(3.8,{'MT,H1,H2,D4':`大激震會把人擊退 → 往${side}側的缺口飛（不要開防擊退）`});
  c.tip(9.9,{'H1,H2':'石牢點名在你身上 → 照順序站成一排',D4:'石牢點名在你身上 → 先引導地裂，再站到最後一格',MT:'到側邊，別站在石牢旁'});
  c.tip(15,{H1:'解開後復活 ST',H2:'解開後復活 D1',D4:'解開後復活 D2，接著復活 D3',MT:'引導下一次地裂'});

  // —— 大地重壓 → 覺醒地裂 ——
  c=sc(66);
  const P0=[-8,-9.3],P1=[8,-9.3],m=clump(P0),M=clump(P1);
  c.each(rotMap(jump,m),0.3,2.5);
  c.cast(3.2,2.5,'titan','大地重壓');weight(c,3.2,[jr(P0)]);
  for(const g of ROLES)c.walk(g,3.7,2.4,[jr([m[g][0]-P0[0],m[g][1]-P0[1]-10.7]),jr(M[g])]);
  weight(c,6.2,[jr(P1)]);
  c.say(7,'泰坦覺醒').woke(7,'titan');
  const T1=clump(off(Bp,160,16.5)),T2=clump(off(Bp,182.5,16.5));
  c.each(rotMap(jump,T1),6.3,2.6);
  c.cast(9,2.2,'titan','地裂');slide(c,9,i,(jump+160)%360,true);
  c.each(rotMap(jump,T2),9.1,1.9).each(rotMap(jump,T1),11.3,1.8);
  c.bmv(13.6,3.2,'titan',[0,0]).turn(16.9,'titan',180);
  // 王回到中央、面向南（MT 在南）
  c.mv('MT',13.5,3.4,neg(Q)).each(negM(Z),13.5,3.5);
  c.tip(0,{'*':'全員到泰坦左側（11 點鐘方向）集合吃大地重壓'});
  c.tip(3.5,{'*':'重壓出現就跟著坦克順時針移到另一側（遠程也可以改走逆時針，之後閃地裂的空間比較大）'});
  c.tip(9,{'*':'覺醒地裂：第 1 次閃開後，立刻回剛才第 1 次的位置（第 2 次沒有預兆）'});
  c.tip(13.3,{MT:'把泰坦拉回中央','*':'回到王背後'});

  // —— 大地撞擊 → 治療石牢 ——
  c=sc(83.3);
  const j2=pick([0,90,180,270]),t2=p=>rotP(j2,p),td=d=>(d+j2)%360,ga=pick(['H1','H2']);
  const U0=[0,-7.2],JT=[0,-3.4],BT=['MT','ST','D1','D2'],LG=['H1','H2','D3','D4'],KSL='H2';
  const OT={mt:off(U0,202.5,11),gaol:off(U0,202.5,13)},STP={mt:off(U0,180,11),gaol:off(U0,180,13)};
  const ET=[0,-5.3],GT=[0,-10.8];
  const TTc=clump(off(ET,150,7),E7),RT3=['ST','D1','D2'];
  const Y={H1:[-0.95,1.4],H2:[0.95,1.4],D3:[-0.95,3.1],D4:[0.95,3.1]};
  const RE={D3:[-2.55,10.5],H1:[-0.85,10.5],H2:[0.85,10.5],D4:[2.55,10.5],D1:[-4.1,9.75],MT:[-1.7,9.75],ST:[1.7,9.75],D2:[4.1,9.75]};
  const h=t2(Bp),d=t2(U0);
  c.turn(0.1,'titan',j2).bmv(0.2,0.8,'titan',[0,0]).leap(1.4,3.8,'titan',h).turn(5.2,'titan',j2+180);
  geocrush(c,2.2,h,24);
  c.each(rotMap(j2,RE),0.6,4.4).arena(5.2,12);
  c.mark(7.5,5,ga,'target').say(7.5,`花崗岩牢獄：${ga} 被點名`);
  c.mv(ga,8,3.2,[0,0]);
  for(const k of BT)if(k!=='MT')c.mv(k,8.2,3.6,t2(JT));
  for(const k of LG)if(k!==ga)c.mv(k,8.2,3.6,[0,0]);
  c.at(12.5,()=>{if(!gone(ga))place(prop('gaolB',gaolRock),at(ga))}).hold(12.5,19.3,ga).at(19.3,()=>drop('gaolB'));
  c.mv('MT',7.8,2.6,t2([0,-10.2])).mv('MT',10.6,2,t2(JT)).bmv(10.6,2,'titan',d);
  c.cast(19.6,2.2,'titan','地裂').mark(19.6,2.2,KSL,'target');slide(c,19.6,d,td(180),true);
  for(const[key,grp]of[['mt',BT],['gaol',LG]])for(const k of grp){
    if(k===KSL)c.mv(k,20.2,1.4,t2(OT[key]));else c.mv(k,19.35,2.25,t2(OT[key]));
    c.mv(k,21.9,1.8,t2(STP[key]))}
  c.each(rotMap(j2,Y),23.9,1.4);
  quakes(c,26.9,6);
  c.bmv(26,3,'titan',t2(ET)).turn(31,'titan',td(0));
  c.walk('MT',25,4.5,[t2([-5.2,-1.5]),t2([-6.2,-7.5]),t2(GT)]);
  for(const k of RT3)c.walk(k,26.7,2.5,[t2([3.6,4]),t2(TTc[k])]);
  c.tip(0,{'*':'泰坦又要跳了 → 到對面場邊（距離衰減，之後外圈再崩落）'});
  c.tip(7.5,{[ga]:'石牢在你身上 → 站到場地正中央','ST,D1,D2':'到王腳下附近','*':'集合到中央打石牢'});
  c.tip(19,{'*':'引導地裂：第 1 次閃開後立刻踩回去（第 2 次沒有預兆）'});
  c.tip(25,{MT:'走到指定位置拉王','*':'到王背後（補師與 D3・D4 在南）'});

  // —— 第 2 輪死刑 → 大地重壓 3 連 ——
  c=sc(115);
  const A3=[pol(0,9),pol(52,9),pol(115,9)];
  const fan=(n,t,r)=>{const o=0.85/t/D2R,q=[[t,-1.5*o],[t,-0.5*o],[t,0.5*o],[t,1.5*o],[r,-o],[r,0],[r,o]];return Object.fromEntries(E7.map((k,i)=>[k,pol(n+q[i][1],q[i][0])]))};
  const FE=fan(155.5,10.75,9.95),XT=fan(174,10.5,9.7);
  const R3=[pol(0,9),pol(-50,10.6),pol(272,10.6)],IE=[-3,-4.2],IT=[-5.51,0.97],NE=pol(320,10.6),WT=[-0.8,-4.5],NT=pol(315,10.6),DOL=pol(323,7.6);
  const CE={0:[],90:[[-8.2,-4.6]],180:[[8.6,-3]],270:[[3,-10.2]]};
  c.walk('ST',0.1,2.5,[t2([5.2,-5]),t2([3.6,-9.9]),t2(GT)]).mv('MT',0.4,1.6,t2([-7.2,-4.6]));
  buster(c,t2(ET),2.8,6.8,'ST');
  const c0=clump(A3[0]);
  for(const k of ROLES)if(!LG.includes(k))c.mv(k,7,3.6,t2(c0[k]));
  for(const k of LG)c.walk(k,7,3.6,[t2([3.4+Y[k][0]/2,-3.2]),t2(c0[k])]);
  c.bmv(7.5,2,'titan',t2(IE));
  c.cast(10.8,2.5,'titan','大地重壓');weight(c,10.8,[t2(A3[0])]);
  [[-2.9,-2.9],[2.9,2.9],[-2.9,2.9],[2.9,-2.9]].forEach((p,k)=>{const t0=11.8+2*k;boulder(c,'bm'+k,t2(p),t0,t0+6.3,false)});
  c.each(rotMap(j2,clump(A3[1],E7)),11,2.6).mv('MT',11,2.6,t2(R3[1]));
  weight(c,13.8,[t2(A3[1]),t2(R3[1])]);
  c.each(rotMap(j2,clump(A3[2],E7)),14,2.7).mv('MT',14,2.7,t2(R3[2])).bmv(14,2.4,'titan',t2(IT));
  weight(c,16.9,[t2(A3[2]),t2(R3[2])]);
  c.cast(16.9,2.2,'titan','地裂');slide(c,16.9,t2(IT),td(degTo(IT,R3[2])),true);
  const c2=clump(A3[2],E7),via=pol(135,9.6);
  for(const k of E7){const fo=[(c2[k][0]-A3[2][0])/2,(c2[k][1]-A3[2][1])/2];c.walk(k,17,1.9,[t2(add(via,fo)),t2(FE[k])])}
  c.each(rotMap(j2,XT),19.15,0.7);
  c.walk('MT',17,2,[t2(pol(285,10.6)),t2(pol(305,10.6)),t2(NE)]);
  c.mv('MT',19.2,1.4,t2(WT));
  c.walk('MT',21.3,3.1,[...CE[j2].map(t2),t2(NT)]);
  c.bmv(21.6,2.6,'titan',t2(DOL)).turn(24.2,'titan',td(degTo(DOL,NT)));
  c.tip(0,{ST:'換你吃死刑：到王正面',MT:'離開死刑範圍','*':'在南側等'});
  c.tip(7,{MT:'到大家旁邊，準備引導','*':'到指定點集合'});
  c.tip(10.8,{MT:'大地重壓 3 次：沿外圈依序移動，別把圈放到人群裡','*':'大地重壓 3 次：整群依序移動，同時避開爆破岩石'});
  c.tip(16.9,{MT:'引導覺醒地裂（第 2 次沒有預兆）','*':'閃第 1 次地裂後踩回去'});

  // —— 第 3 輪死刑 → 結尾 ——
  c=sc(139.5);
  const NT2=t2(NT),DOL2=t2(DOL);
  buster(c,DOL2,2.7,6.7,'MT');
  // 大家在王背後等；死刑打完直接穿過王到對面。重壓出現只走到預兆邊緣（一次 40 度）
  const WAIT=[-1,-4.3],spot=d=>rotMap(j2,clump(pol(d,10),E7)),mt=d=>t2(pol(d,10));
  c.each(rotMap(j2,clump(WAIT,E7)),0.2,2.6);
  c.each(spot(315),6.8,1.7).mv('MT',6.8,1.9,mt(255));
  c.cast(8.8,2.5,'titan','大地重壓');weight(c,8.8,[t2(pol(315,10)),mt(255)]);
  c.each(spot(355),9.4,1.6).mv('MT',9.4,1.6,mt(215));weight(c,11.8,[t2(pol(355,10)),mt(215)]);
  c.each(spot(35),12.4,1.6).mv('MT',12.4,1.6,mt(175));weight(c,14.8,[t2(pol(35,10)),mt(175)]);
  c.each(spot(75),15.4,1.6).mv('MT',15.4,1.6,mt(135));
  quakes(c,19.5,8);
  c.tip(0,{MT:'在正面吃死刑','*':'到王背後等，死刑扇形一打出來就直接穿過王到對面'});
  c.tip(7,{MT:'大地重壓 3 次：和人群反方向走，每次走到預兆邊緣就好','*':'大地重壓 3 次：整群往順時針走，每次走到預兆邊緣就好'});
  c.tip(19,{'*':'激震：開減傷補血，打倒泰坦'});

  // —— 擊殺後 ——
  c=sc(168);
  const tp=DOL2;
  c.unboss(0,'titan').say(0,'泰坦倒下');
  c.obj(0.6,3.4,'lbm2',tp,ball(0xfff080,0.5,'突破極限')).mv('D1',0.8,2.2,tp);
  c.at(3.3,()=>{if(dist(at('D1'),V(tp))>2.2)fail('D1','沒有撿到突破極限')});
  c.each(Object.fromEntries(Object.entries(clump([0,0.4])).filter(([k])=>k!=='D1')),0.8,2.8).mv('D1',3.6,1.6,clump([0,0.4]).D1);
  c.tip(0,{D1:'撿突破極限','*':'到中央集合'});
}

PHASES.p3={title:'P3 泰坦',len:174,segs:[[0,'登場'],[22,'自滅'],[35,'三連石牢'],[66,'覺醒'],[83,'第 2 次跳'],[115,'重壓 3 連'],[139,'結尾']],build,
  guide:['開場：MT 到王南側，其他人在北；死刑兩下由 MT 吃。',
    '大地重壓第 2 次：ST・D1・D2・D3 故意吃死（自滅），之後石牢只會點到活著的治療和 D4。',
    '泰坦跳到某一邊 → 全員到對面場邊（距離衰減），外圈地板崩落。',
    '三連石牢：復活倒地的人（H1→ST、H2→D1、D4→D2→D3），大激震往缺口飛，被點名的三人排成一排、石牢要相連（沒連起來直接失敗），爆炸時別靠近。',
    '覺醒地裂：閃掉有預兆的第 1 次後立刻踩回去，第 2 次沒有預兆。大地重壓中間掉的落石沒有預兆，看石頭位置閃。',
    '第二次跳之後治療一人進石牢（站中央，大家打掉）；第 2 輪死刑換 ST、第 3 輪回 MT（死刑打完直接穿過王到對面）；大地重壓整群依序移動，只走到預兆邊緣。',
    '擊殺後 D1 撿突破極限。']};
}
