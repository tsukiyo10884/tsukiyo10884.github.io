'use strict';
// ===== P4、P5 共用 =====
const UW=(()=>{
  const PURPLE=0xb060ff,WIND=0x60ffc0,FIRE=0xff7020,EARTH=0xd0a040;
  const grid=([x,z])=>({MT:[x,z-3.4],ST:[x,z],D1:[x-2.3,z+2.3],D2:[x,z+2.3],D3:[x+2.3,z+2.3],D4:[x-2.3,z+4.6],H1:[x,z+4.6],H2:[x+2.3,z+4.6]});
  const XE={H1:[-1.2,-0.45],D1:[-0.4,-0.45],ST:[0.4,-0.45],H2:[1.2,-0.45],D3:[-1.2,0.45],D4:[-0.4,0.45],D2:[0.4,0.45],MT:[1.2,0.45]};
  const pack=(a,who=ROLES)=>Object.fromEntries(who.map(r=>[r,add(a,XE[r])]));
  const circle=(c,t,d,p,r,col,o={})=>c.aoe(t,d,{k:'c',p,r},{col,...o});
  const donut=(c,t,p=[0,0],r0=12,r1=25,msg='被月環打到（要在內側）')=>c.aoe(t,3,{k:'o',p,r0,r1},{col:WIND,msg});
  const eye=(c,t)=>{c.cast(t,3,'garuda','颱風眼');donut(c,t)};
  const beam=(c,t,d,from,deg,w,col,o={})=>c.aoe(t,d,{k:'box',p:add(from,pol(deg,21)),rot:deg,w,h:44},{col,...o});
  // 灼熱：身上的人每次爆大圓
  const sear=(c,who,t)=>c.aoe(t-1.2,1.2,{k:'c',on:who,r:14},{tele:false,allow:[who],msg:`靠 ${who} 的灼熱太近`});
  // 只有指定的人能吃（其他人靠近就死）
  const solo=(c,t,d,who,r,msg,col=PURPLE,tele=false)=>c.aoe(t,d,{k:'c',on:who,r},{col,tele,allow:[who],msg});
  return{PURPLE,WIND,FIRE,EARTH,grid,XE,pack,circle,donut,eye,beam,sear,solo};
})();

// ===== P4 幕間・追擊・爆擊 =====
{
const{PURPLE,WIND,FIRE,EARTH,grid,pack,circle,donut,eye,beam,sear,solo}=UW;
const O=28; // 幕間結束、究極神兵正式開打的時間
const DIAG={ne:45,se:135,sw:225,nw:315};
const ROCKS=[[3,-5],[6,0],[3,5],[-3,5],[-6,0],[-3,-5]];

// —— 追擊：依 4 隻的位置找安全點 ——
function hazards(o){
  const box=(p,rot,w,h)=>({k:'box',p:V(p),rot,w,h}),line=d=>box(add(o.T,pol(d,21)),d,6,44);
  const w1=[{k:'c',p:V(o.G),r:8.7},box([0,0],o.fRot,18,46),...[0,45,-45].map(d=>line(o.tRot+d))];
  const w2=[{k:'o',p:V(o.G),r0:7,r1:20},{k:'c',p:V(o.U),r:14},...[22.5,-22.5,90].map(d=>line(o.tRot+d))];
  return{w1,w2}}
const hit=(list,p,pad)=>list.some(s=>{if(s.k==='o'){const d=dist(p,s.p);return d>s.r0-pad&&d<s.r1+pad}
  if(s.k==='c')return dist(p,s.p)<s.r+pad;return inside({...s,w:s.w+pad*2},p,0)});
// 在候選中心裡找：8 個人都安全、離上一個位置最近
function findSpot(list,from,offs,extra=()=>true){let best=null,bd=1e9;
  for(let deg=0;deg<360;deg+=3)for(let r=6;r<=18.6;r+=0.4){const c=pol(deg,r),d=Math.hypot(c[0]-from[0],c[1]-from[1]);if(d>=bd||!extra(c))continue;
    if(offs.every(o=>{const p=add(c,o);return Math.hypot(p[0],p[1])<19.4&&!hit(list,V(p),0.45)})){best=c;bd=d}}
  return best}

function build(){
  const mkN={0:'北',90:'東',180:'南',270:'西'};
  // —— 幕間：四次 Limit Break ——
  let c=sc(0);
  const n=grid([0,0]);
  c.each(n,-3,0.1);
  c.say(0.5,'誘爆：四邊有距離衰減的爆炸 → 在中央吃');
  for(const d of[0,90,180,270])circle(c,0.6,3.4,pol(d,19.5),17,FIRE,{share:true,msg:''});
  c.at(4,()=>{for(const r of alive())if(Math.hypot(actors[r].x,actors[r].z)>7)fail(r,'離場邊太近，被誘爆的爆炸炸死')});
  for(let k=0;k<8;k++)c.obj(3.2,7,'bit'+k,pol(22.5+k*45,11),bit);
  c.lb(3.6,6.8,'D4','法系 Limit Break','魔導浮游砲沒清掉（D4 要放法系 Limit Break）');
  c.say(7.8,'毒霧：全員 HP 剩 1、死亡宣告').rw(7.8);
  c.lb(9.5,11.8,'H2','治療 Limit Break','H2 沒有放治療 Limit Break → 全員被死亡宣告帶走');
  c.boss(12.4,'lahabrea',[0,-5],180).unboss(16.2,'lahabrea');
  c.lb(13,15.6,'D1','近戰 Limit Break','拉哈布雷亞沒打掉（D1 要放近戰 Limit Break）');
  c.each(add2(n,[0,2.4]),12,1.6);
  c.boss(16.6,'ultima',[0,-5],180).cast(16.8,3.5,'ultima','究極').rw(20.3);
  c.lb(17,20.3,'MT','坦克 LB3','沒開坦克 LB 就吃究極 → 全滅');
  c.tip(-3,{'*':'到中央集合'});
  c.tip(3.5,{D4:'按 Limit Break，把範圍移到浮游砲上，點一下放下','*':'在中央打浮游砲'});
  c.tip(8,{H2:'放治療 Limit Break','*':'在中央等'});
  c.tip(12.5,{D1:'打拉哈布雷亞：放近戰 Limit Break','*':'集中打拉哈布雷亞'});
  c.tip(16.5,{MT:'放坦克 LB3 擋究極','*':'在中央吃究極'});

  // —— 開場 ——
  c=sc(O);
  const Rt=[0,-11.5],OPEN={MT:[0,-15.6],ST:pol(40,12.5),...Object.fromEntries(['D1','D2','D3','D4','H1','H2'].map((r,k)=>[r,[-2.6+k%3*2.6,-1.15+Math.floor(k/3)*2.3]]))};
  c.boss(-3,'ultima',Rt,0).each(OPEN,-5,2.5);
  c.cast(0,4,'ultima','魔導火光').rw(4);
  c.mark(5.3,1,'MT','target').badge('MT',6.3,17.4,'吸附式炸彈');
  c.cast(9.4,3,'ultima','誘導射線');solo(c,9.4,3,'ST',4,'靠 ST 的誘導射線太近',PURPLE);
  solo(c,15.4,2,'MT',4,'靠 MT 的炸彈爆炸太近',FIRE);
  c.tip(-5,{MT:'到究極神兵北側拉王',ST:'站 3 點方向（維持二仇）','*':'在 1 點集合'});
  c.tip(6,{MT:'吸附式炸彈在你身上：一個人吃，開滿減傷',ST:'在 3 點方向一個人吃誘導射線','*':'不要靠近 MT'});

  // —— 追擊之究極幻想 ——
  c=sc(O+20.5);
  const g=pick(Object.keys(DIAG)),u=pick(Object.keys(DIAG).filter(k=>k!==g)),f=pick(Object.keys(DIAG).filter(k=>k!==g&&k!==u)); // 實際組合可能重複，這裡取不重複
  const tCard=pick([0,90,180,270]),tSide=pick([3,-3]);
  const G=pol(DIAG[g],6.9),U=pol(DIAG[u],19.5),F=pol(DIAG[f],19.5),T=rotP(tCard,[tSide,-19.27]);
  const o={G,U,F,T,tRot:(tCard+180)%360,fRot:(DIAG[f]+180)%360};
  const{w1,w2}=hazards(o),offs=ROLES.map((r,k)=>[(k%4-1.5)*0.7,(k<4?-0.45:0.45)]);
  // 背對迦樓羅、沒有泰坦的正方位
  const back=(DIAG[g]+180)%360,card=[(back+315)%360,(back+45)%360].find(d=>d!==tCard);
  const start=pol(card,17.5);
  const a1=findSpot(w1,start,offs)||start;
  const cross=p=>Math.abs(p[0])<4||Math.abs(p[1])<4;
  const a2=findSpot(w2,a1,offs,p=>cross(p)&&Math.hypot(...p)>13)||findSpot(w2,a1,offs)||a1;
  const spots=p=>Object.fromEntries(ROLES.map((r,k)=>[r,add(p,offs[k])]));
  c.unboss(9,'ultima').cast(0,3,'ultima','追擊之究極幻想').each(grid([0,0]),0.6,2.4);
  c.obj(9,25.4,'pG',G,ghostGaruda,{face:(DIAG[g]+180)%360}).obj(9,20.2,'pU',U,ghostUltima,{face:(DIAG[u]+180)%360})
   .obj(9,18.2,'pI',F,()=>ghostIfrit(),{face:o.fRot}).obj(9,20.2,'pT',T,ghostTitan,{face:o.tRot});
  c.each(spots([start[0]*0.6,start[1]*0.6]),9.6,2.2).each(spots(start),11.8,2.6).each(spots(a1),15.6,1.8);
  circle(c,14.7,3,G,8.7,WIND,{msg:'在迦樓羅的邪輪旋風裡'});
  c.aoe(14.7,3,{k:'box',p:[0,0],rot:o.fRot,w:18,h:46},{col:FIRE,msg:'被伊弗利特的突進撞到'});
  for(const d of[0,45,-45])beam(c,15.5,2.2,T,o.tRot+d,6,EARTH,{msg:'被泰坦的地裂打到'});
  c.omv(17.65,0.45,'pI',pol(o.fRot,19.5));
  c.aoe(17.7,2,{k:'o',p:G,r0:7,r1:20},{col:WIND,msg:'被邪氣龍捲（月環）打到'});
  circle(c,17.7,2,U,14,PURPLE,{msg:'被青磷放射打到'});
  for(const d of[22.5,-22.5,90])beam(c,17.7,2,T,o.tRot+d,6,EARTH,{tele:false,msg:'被看不見的第 2 波地裂打到'});
  for(const d of[0,90])c.aoe(17.7,2,{k:'box',p:[0,0],rot:d,w:10,h:46},{col:FIRE,share:true});
  c.each(spots(a2),17.8,1.7);
  c.cry(22.4,1.5).each(spots([a2[0]*0.6,a2[1]*0.6]),22.7,1.2);
  // 鳥叫落下後不回場中：人群直接去 A 點，D3・D4 直接去南邊
  c.each({...grid([-1.6,-7.4]),MT:[5,-5],D3:pol(181.5,18),D4:pol(178.5,18)},24.1,3);
  c.tip(0,{'*':'開減傷，在中央集合（這套打法不閃伊弗利特的十字）'});
  c.tip(9,{'*':`背對迦樓羅，跑到${mkN[card]}邊場邊`});
  c.tip(14.7,{'*':'貼著預兆邊緣閃第 1 波'});
  c.tip(17.7,{'*':'第 2 波：走回十字範圍（場邊）開減傷吃，避開月環、看不見的地裂、青磷放射'});
  c.tip(21,{'*':'飛翎雨：聽到鳴叫再往內走'});
  c.tip(24,{'D3,D4':'直接去南邊場邊',MT:'到王東北側拉王','*':'直接去 A 點'});
  S.info.push(`追擊：背對迦樓羅往${mkN[card]}`);

  // —— 追擊之後 ——
  c=sc(O+47.5);
  const Zt=[2.2,-2.2],ot=[1,-11.6],oa=[0,-17.6],Kt=[6.6,-15.2],Re=[9.6,-11.6],Sn=[-5.2,-13],sa=[-3.4,-8.4],ia=[6,-6.8],Mn=[2.2,-16.5],bn=[-3.2,-16.5];
  const Qs=except('MT'),ft=pol(225,19.27);
  const GAP=(()=>{const a=pol(22.5,1),b=pol(112.5,1),e=(d,m)=>[a[0]*d+b[0]*m,a[1]*d+b[1]*m];
    return{H1:e(10.45,-1.3),D3:e(10.45,-0.65),MT:e(10.45,0),D4:e(10.45,0.65),H2:e(10.45,1.3),D1:e(11.15,-0.5),ST:e(11.15,0),D2:e(11.15,0.5)}})();
  const rk=Math.random()*6|0,fet=pick(['D1','D2','D3','D4']);
  c.boss(0,'ultima',[0,0],45).bmv(1.6,1.6,'ultima',Zt);
  c.each({...grid([-1.6,-7.4]),MT:[5,-5],D3:pol(181.5,18),D4:pol(178.5,18)},0.4,3.2);
  c.obj(5.2,18.4,'aI',[0,-19.5],()=>ghostIfrit(),{face:180});
  c.cast(9.4,3,'ifrit','噴發');
  [180,150,120,90].forEach((deg,k,l)=>{const t=9.4+k*2;for(const[w,h]of[['D3',1.5],['D4',-1.5]]){c.aoe(t,3,{k:'c',snap:w,r:8},{col:FIRE,msg:'被噴發打到'});if(k<3)c.mv(w,t+0.1,1.9,pol(l[k+1]+h,18))}});
  c.mv('D3',15.5,1.9,pol(62,15)).mv('D4',15.5,1.9,pol(64,14));
  c.tether(17.4,12,'ST',fet,0xff8040).badge(['ST',fet],17.4,29.4,'火獄之鎖');
  c.mv('D3',17.5,1.8,[0.8,-8.6]).mv('D4',17.5,1.8,[2.2,-9.2]);
  for(const d of[0,45,90,135,180,225,270,315])circle(c,19.3,4,pol(d,18),8,FIRE,{msg:'被光輝炎柱打到'});
  c.each(GAP,19.6,2.4);
  for(let k=0;k<6;k++){const j=(rk+k)%6,p=ROCKS[j],t=23.5+k*2;
    circle(c,t-1,1,p,4.3,EARTH,{msg:'被落石砸到',tele:false});c.obj(t,t+6.6,'rk'+j,p,rock(0.9));circle(c,t+3,3.5,p,6.3,0xff9030,{msg:'被爆破岩石炸到',tele:false})}
  c.obj(20.5,39,'aT',ft,ghostTitan,{face:30});
  c.each(pack(Mn),23.4,1.8).turn(25.2,'ultima',0).each(pack(bn),25.4,1.3);
  c.cast(24.7,2.2,'titan','地裂');
  const land={msg:'被地裂打到'};
  for(const d of[30,75,345,165,255])beam(c,24.7,2.2,ft,d,6,EARTH,land);
  for(const d of[0,45,315,135,225])beam(c,25.3,2.2,Zt,d,6,EARTH,land);
  for(const d of[52.5,7.5,120,300,210])beam(c,27.3,1.6,ft,d,6,EARTH,{tele:false,msg:'被看不見的地裂打到'});
  const im=pack(oa,Qs);
  c.each({...im,MT:Kt},29.5,2.4).bmv(29.6,2.4,'ultima',ot).turn(29.6,'ultima',degTo(ot,Kt));
  for(let k=0;k<7;k++)c.rw(31.9+1.1*k);
  c.mark(34,0.9,'MT','target').badge('MT',34.9,46,'吸附式炸彈');
  c.say(36,'ST 挑釁換坦').turn(36.2,'ultima',degTo(ot,pack(oa).ST));
  for(const[id,x]of[['awA',-8.5],['awB',8.5]]){c.obj(36.9,50.4,id,[x,12],sister);circle(c,36.9,3,[x,12],8.36,WIND,{msg:'在分身的邪輪旋風裡'})}
  c.cast(38.9,3,'garuda','寒風之嘯').rw(41.9);
  c.cry(42.7,1.5).each(pack(Sn,Qs),42.9,2.5).mv('MT',42.9,1.4,Re);
  c.cast(44.1,3,'ultima','誘導射線');solo(c,44,3,'MT',4,'靠 MT 的炸彈／誘導射線太近',PURPLE);
  c.cry(46.3,1.5).each(pack(sa,Qs),46.5,1.6).mv('MT',46.5,1.4,ia);
  c.tip(0,{MT:'把王往東北拉一步','D3,D4':'到南邊場邊引導噴發','*':'在中央偏北集合'});
  c.tip(9.4,{'D3,D4':'沿東側場邊往北，連放 4 次噴發','*':'原地等'});
  c.tip(19.3,{'*':'擠進正北和東北兩根炎柱之間'});
  c.tip(23.4,{'*':'雙重地裂：先往北，再直角往西'});
  c.tip(29.5,{MT:'到 3 點那側拿炸彈',ST:'之後挑釁換坦','*':'到 2 點集合，開減傷撐激震'});
  c.tip(40,{MT:'開無敵，一個人吃炸彈和誘導射線','*':'飛翎雨放在 2 點 → 走到王側面再放一次'});

  // —— 爆擊之究極幻想 ——
  c=sc(O+98.8);
  const side=pick([-1,1]),orbTo=pick(['party','mt','healer']),sh=pick(['H1','H2']),oh=sh==='H1'?'H2':'H1';
  const As=except('MT',sh),f_=side===1?1:-1,HN={south:[3.5,17.4],along:[6.6,17.2],tether:[0.9,11.3],edge:[3,17],end:[0.5,12.6]};
  const i_=Object.fromEntries(Object.entries(HN).map(([k,v])=>[k,[-v[0]*f_,v[1]]]));
  const tPos=pol(side===1?135:225,19.5),tDir=side===1?315:45,iPos=pol(side===1?225:135,19.5),iDir=side===1?45:315;
  const q=[3.6,-7.3],pt=[-4,-7.6],Ne=[4,-7.6],ua=[-0.4,1.9],En=[-12.2,-6.8],Pe=[-1.2,2],He=[4,-8],xn=[0,-17.2],Bn=[-8.7,-11.6],ga=[-5.3,-8.9],nn=[2,-16.75],te=[7.8,-13],Nn=[-4.6,-12.2],Pn=[-9.2,-4.9];
  const Ln={MT:[3.8,-8.2],ST:[2.9,-6.8],D1:[4.6,-6.9]},Rn={MT:[6.4,-10.4],ST:[6,-11.9],D1:[6.8,-12.4]};
  const withD3=a=>({...pack(a),D3:add(a,ua)});
  c.cast(0,3,'ultima','爆擊之究極幻想').unboss(7.4,'ultima');
  c.each(withD3(pt),0.6,3);
  c.boss(11.6,'ultima',[0,-11.5],180).obj(11.6,42,'nG',[0,19.5],ghostGaruda,{face:0}).obj(11.6,29.4,'nI',iPos,()=>ghostIfrit(),{face:iDir}).obj(21.9,32,'nT',tPos,ghostTitan,{face:tDir});
  const wt=(t,p)=>{for(const s of[p,add(p,ua)])circle(c,t,3,s,6,EARTH,{msg:'被大地重壓打到'})};
  c.cast(11.6,2.5,'titan','大地重壓');wt(11.6,pt);
  c.mark(11.6,5,'D2','stack').aoe(11.6,5,{k:'c',on:'D2',r:4},{col:0xffb060,need:6,share:true,name:'烈焰碎擊'});
  c.each(withD3(Ne),11.7,1.9);wt(14.6,Ne);c.each(withD3(pt),14.7,1.6);
  eye(c,14.7);wt(17.7,pt);
  c.each(pack(En,[sh,oh,'D2','D4']),17.8,1.7).each(Ln,17.8,1.5);
  // 綠球：只有指定的人能吃
  const orb=(id,t0,t1,p,eaters,to)=>{c.obj(t0,t1,id,p,ball(0x60ff70,0.8,'綠球'));if(to)c.omv(t0+0.2,t1-t0-0.3,id,to);
    c.aoe(t1-0.6,0.6,{k:'c',p:to||p,r:6},{col:0x60ff70,allow:eaters,must:eaters,msg:'被乙太爆雷炸到',mustMsg:'沒有吃到綠球'})};
  orb('orb1',16.9,19.4,q,['MT','ST','D1']);
  c.each(Rn,19.5,1.1).mv('D3',17.8,1.8,Pe);
  c.tether(14.7,5.1,'nG','D3');solo(c,18.6,1.2,'D3',3,'靠 D3 的中高壓太近',WIND);
  c.cast(18.7,2,'ifrit','灼熱咆哮').mark(18.7,2,sh,'target').badge(sh,20.7,40,'灼熱');
  for(const t of[26.7,32.7,38.7])sear(c,sh,t);
  const L=pack(xn,As);
  c.each(Object.fromEntries([oh,'D2','D4'].map(r=>[r,L[r]])),22,2.7).mv('ST',22,1.9,L.ST).mv('D1',22,1.9,L.D1).mv('MT',22,1.4,He);
  orb('orb2',22.6,24.8,q,['MT']);
  c.mv('MT',24.9,2.1,nn).mv(sh,22,4.3,i_.south).walk('D3',19.9,7.1,[[6.5,1.8],[12.8,-4.2],[9.8,-12.6],L.D3]);
  c.cast(26,2.9,'ifrit','深紅旋風');c.aoe(26,2.9,{k:'box',p:[0,0],rot:iDir,w:18,h:46},{col:FIRE,msg:'被伊弗利特的突進撞到'});c.omv(28.85,0.45,'nI',pol(iDir,19.5));
  for(const d of[0,90])c.aoe(28.95,2.15,{k:'box',p:[0,0],rot:d,w:10,h:46},{col:FIRE,msg:'被突進的十字打到'});
  for(const d of[0,45,-45,135,-135])beam(c,27.6,2.2,tPos,tDir+d,6,EARTH,{msg:'被地裂打到'});
  for(const d of[22.5,-22.5,90,-90,180])beam(c,29.8,2,tPos,tDir+d,6,EARTH,{tele:false,msg:'被看不見的地裂打到'});
  c.each(pack(Bn,As),29,1.5).mv('MT',29,1.4,te).mv(sh,28.95,1.25,i_.along);
  eye(c,31.9);c.each(pack(ga,As),31.9,1.6);
  const toT={party:ga,mt:te,healer:[0,11.3]}[orbTo],dl=Math.hypot(toT[0]-q[0],toT[1]-q[1]),H=[q[0]+(toT[0]-q[0])/dl*1.6,q[1]+(toT[1]-q[1])/dl*1.6];
  orb('orb3',32.4,33.8,q,['MT'],H);
  const tl2=Math.hypot(te[0]-H[0],te[1]-H[1]);c.mv('MT',31.85,1.9,[H[0]+(te[0]-H[0])/tl2*0.7,H[1]+(te[1]-H[1])/tl2*0.7]);
  c.tether(32.1,1.4,'nG','D4').tether(33.5,3.7,'nG',sh).mv(sh,31.85,2.55,i_.tether);
  orb('orb4',35.4,37.1,q,['MT']);
  c.mv('MT',35.5,1.4,He).mv('MT',37.2,1.7,Nn).mv(sh,34.95,1.65,i_.edge);
  solo(c,36,1.2,sh,3,`靠 ${sh} 的中高壓太近`,WIND);
  c.cast(36,4,'ultima','魔導火光').rw(40);
  c.cry(21.9,1.5).cry(39.4,1.5);c.mv('MT',39.6,1.2,[-11,-13]);
  c.each(pack(Pn,except(sh,'MT')),40,1.6).mv('MT',41.1,1.5,add(Pn,UW.XE.MT)).mv(sh,40,1.3,i_.end);
  const orbName={party:'大家',mt:'MT',healer:'灼熱治療'}[orbTo];
  c.tip(0,{D3:'到 A 點左側，站得比大家南邊一點','*':'到 A 點左側集合'});
  c.tip(11.6,{'*':'大地重壓 3 次：一起往右 → 回左 → 散開；分攤＋外圈月環'});
  c.tip(17.7,{'MT,ST,D1':'往東 3 人吃第 1 顆綠球',D3:'到南邊接中高壓',[[sh,oh].join(',')]:'在西邊看誰中灼熱','*':'在西邊集合'});
  c.tip(21.5,{MT:'回原位一個人吃第 2 顆綠球',[sh]:'你中灼熱 → 到南邊場邊',D3:'從東側大繞到 2 點','*':'鳴叫後到 2 點'});
  c.tip(26,{MT:'看到突進往東（離王遠一點）',[sh]:'沿地裂往伊弗利特那側','*':'往西（王的判定圈外）閃'});
  c.tip(31.9,{MT:`吃第 3 顆綠球（飄向${orbName}），再回原位吃第 4 顆`,[sh]:'到南邊接中高壓','*':'王判定圈和月環內緣交會處'});
  c.tip(37,{MT:'馬上往北',[sh]:'在場邊吃中高壓後閃飛翎雨','*':'讀條結束、鳴叫後馬上移動'});
  S.info.push(`爆擊：灼熱 ${sh}、第 3 顆綠球飄向${orbName}`);

  // —— 爆擊之後 ——
  c=sc(O+142.4);
  const B=4.7,Dt=except('MT'),others=except(sh),qt=[0,-8.6],Ge=[6.4,-3.6];
  const EDGE7=[[-17,-1.2],[-17,-0.4],[-17,0.4],[-17,1.2],[-17.9,-0.8],[-17.9,0],[-17.9,0.8]];
  c.mv(sh,0.1,1,[0,12]);sear(c,sh,1.1);
  c.boss(B,'ultima',[0,0],0);
  c.each(grid([-0.4,-7.8]),1.6,2.6);eye(c,B+0.4);
  c.mv('ST',B+3.6,1.4,Ge).cast(B+4.1,3,'ultima','誘導射線');solo(c,B+4.1,3,'ST',4,'靠 ST 的誘導射線太近',PURPLE);
  c.mv('ST',B+7.4,1.2,grid([-0.4,-7.8]).ST);
  const A=Object.fromEntries(Dt.map(r=>[r,grid([-6.5,-2.5])[r]]));
  c.each(A,B+10.2,1.8);eye(c,B+12.2);
  c.cast(B+14.1,4,'ifrit','光輝炎柱');
  for(const d of[22.5,67.5,112.5,157.5,202.5,247.5,292.5,337.5])circle(c,B+14.1,4,pol(d,9),8,FIRE,{msg:'被光輝炎柱打到'});
  c.mv('MT',B+15.3,2.3,[0,-17.4]).each(Object.fromEntries(Dt.map((r,k)=>[r,EDGE7[k]])),B+15.3,2.5);
  c.aoe(B+19.2,1.2,{k:'v',src:[0,0],to:'MT',arc:90,r:18},{tele:false,allow:['MT'],msg:'被擴散雷射打到'});
  c.each(Object.fromEntries(Dt.map(r=>[r,grid([-6.5,-1])[r]])),B+20.7,2).mv('MT',B+20.7,2,qt);
  c.cast(B+22,1.4,'ultima','火神爆裂').say(B+22,'火神爆裂 → 開防擊退').kb(B+23.6,[0,0],16,{arms:true});
  eye(c,B+23.5);
  c.tip(0,{[sh]:'最後一次灼熱：待在南邊',MT:'把王拉回中央','*':'靠北，進月環內側'});
  c.tip(B+4,{ST:'開無敵一個人吃誘導射線','*':'離 ST 遠一點'});
  c.tip(B+10,{MT:'光輝炎柱時到正北場邊','*':'到西邊場邊（不要太偏北）'});
  c.tip(B+19,{'*':'MT 在正北吃擴散雷射'});
  c.tip(B+21,{'*':'開防擊退（火神爆裂），接著月環進內側'});
}
const add2=(m,d)=>Object.fromEntries(Object.entries(m).map(([k,p])=>[k,add(p,d)]));

PHASES.p4={title:'P4 追擊・爆擊',len:O+176,segs:[[0,'幕間'],[O,'開場'],[O+20,'追擊'],[O+47,'追擊之後'],[O+98,'爆擊'],[O+142,'爆擊之後']],build,
  guide:['幕間：誘爆在中央吃；Limit Break 依序 D4（法系）→ H2（治療）→ D1（近戰）→ MT（坦克 LB3），放的人就是前面撿到突破極限的人。',
    '開場：MT 在王北拿炸彈、一個人吃爆炸；ST 在 3 點方向吃誘導射線；其他人在 1 點。',
    '追擊：背對迦樓羅、跑到沒有泰坦的正方位；第 1 波閃開後，第 2 波回到伊弗利特的十字裡硬吃（開減傷）。',
    '追擊之後：D3・D4 引導噴發；擠進北與東北炎柱間；雙重地裂先往北再轉西；MT 吃炸彈後 ST 換坦。',
    '爆擊：A 點左側集合跟著閃大地重壓；綠球第 1 顆 MT・ST・D1、之後 MT 一人吃；中灼熱的治療往南並跟伊弗利特同側。',
    '爆擊之後：ST 無敵吃誘導射線；光輝炎柱時 MT 到北、其他人到西；火神爆裂開防擊退。']};
}
