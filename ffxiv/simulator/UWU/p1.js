'use strict';
// ===== P1 迦樓羅 =====
// 站位換算自參考圖解（見打法說明的連結）；場地座標 [東, 南]，1 點＝中央
{
// 人群基本上重疊站：飛翎雨的圈才會疊在一起，好躲
const grid=([x,z])=>({MT:[x,z-3.4],ST:[x,z],D1:[x-0.5,z+0.3],D2:[x,z+0.5],D3:[x+0.5,z+0.3],D4:[x-0.4,z+0.9],H1:[x,z+1],H2:[x+0.4,z+0.9]});
// 把 map 裡的人往 c 收攏（keep 裡的人有自己的位置，不動）
const pack=(m,[cx,cz],keep=[],k=0.25)=>Object.fromEntries(Object.entries(m).map(([r,p])=>[r,keep.includes(r)?p:[cx+(p[0]-cx)*k,cz+(p[1]-cz)*k]]));
const shift=(m,[dx,dz])=>Object.fromEntries(Object.entries(m).map(([k,p])=>[k,[p[0]+dx,p[1]+dz]]));
const omit=(m,...ks)=>Object.fromEntries(Object.entries(m).filter(([k])=>!ks.includes(k)));
const low=(c,who,t0,t1,n)=>c.badge(who,t0,t1,'低氣壓×'+n);
// 寒風之歌：朝被點名者，直線上最前面的人擋下
const song=(c,t,d,src,to,takers)=>c.aoe(t,d,{k:'box',late:true,src,p:()=>{const a=where(src),b=where(to),th=angOf(b.x-a.x,b.z-a.z);return P(a.x+Math.sin(th)*13,a.z-Math.cos(th)*13)},rot:()=>degTo(where(src),where(to)),w:4,h:24},{tele:false,first:takers,msg:'被寒風之歌打中（要讓坦克在前面擋）'});
const slip=(c,t,dir=0)=>{c.cast(t,2.5,'garuda','螺旋氣流');c.aoe(t,2.5,{k:'v',src:'garuda',dir,arc:90,r:11.7},{col:0x60ffc0,msg:'被螺旋氣流打到'})};
const downburst=(c,t,dir,ok,need)=>c.aoe(t,0.6,{k:'v',src:'garuda',dir,arc:130,r:11.7},need?{tele:false,need,share:true,name:'下行突風分攤'}:{tele:false,allow:ok,must:ok,msg:'站在下行突風的正面',mustMsg:'下行突風要由你在正面吃'});
const M_SPOT=pol(50,8);
const W_POS=pack({MT:[M_SPOT[0],M_SPOT[1]-3.4],D1:pol(60,4.4),D2:pol(95,4.6),D3:[-2.3,3.9],H1:[0,3.9],ST:[2.3,3.9],D4:[-3.45,6.2],H2:[-1.15,6.2]},[0,4],['MT']);

function build(){
  // —— 開場 ——
  let c=sc(4.8);
  const songT=pick(['H1','H2']);
  c.each({MT:[0,-3.4],ST:[3.6,-1],H1:[16,1.7],H2:[16,-1.7],D1:[-3.7,3.3],D2:[-4.3,3.2],D3:[-4.5,3.9],D4:[-3.9,4]},-6,0.1);
  c.boss(-4.8,'garuda',[0,0],0);
  c.mark(1.4,5.2,songT,'target');
  slip(c,1.5);
  c.mv('MT',1.9,1.3,[-3.3,-2.2]).mv('ST',1.8,2.6,[10,0]);
  song(c,4.3,2.3,'garuda',songT,['ST','MT']);
  for(const t of[9.7,15.8,21.9]){c.cast(t,3,'garuda','大旋風').aoe(t,3,{k:'c',p:[10,0],r:8},{col:0x60ffc0,msg:'在大旋風裡'})}
  c.mv('MT',6.9,1.2,[0,-3.4]).mv('ST',7,2.6,[1.6,3.5]).mv('H1',6.9,3.6,[-0.8,6.4]).mv('H2',6.9,3.6,[-2.6,8.2]);
  c.tip(-4.8,{MT:'讓王面向北，螺旋氣流時往旁邊閃一下',ST:'站到東邊（B 點外側），等一下擋寒風之歌','H1,H2':'先到東邊場邊，別站到 ST 前面','*':'待在迦樓羅西側'});
  c.tip(1.5,{MT:'側閃螺旋氣流',ST:'擋在迦樓羅和被點名的治療中間，開減傷','H1,H2':'留在 ST 後面','*':'不要進寒風之歌的直線'});
  c.tip(6.8,{'ST,H1,H2':'東邊會連續出大旋風，馬上回中央','*':'別靠近東側'});

  // —— 羽毛 ——
  c=sc(19.4);
  const from=[pol(225,12),pol(135,12),pol(315,12),pol(45,12)],die=[11.6,12.4,13.2,14];
  ['D1','D2','D3','D4'].forEach((k,j)=>{c.obj(0.5,die[j],'sa'+j,from[j],satin);c.tether(0.7,die[j]-0.7,'sa'+j,k);c.follow(1.2,die[j],'sa'+j,k,1.2,4)});
  c.obj(0.5,41.4-19.4,'spiny',[-12,0],spiny).tether(1.4,20,'spiny',()=>S.spiny?at('ST'):where('spiny')).follow(1.4,22,'spiny','ST',2.4,6,()=>S.spiny);
  // 刺羽跟著第一個攻擊它的人：玩 ST 時要自己按攻擊
  const born=c.T0+0.5;
  c.at(0.5,()=>{const mine=S,n0=S.atkN;S.live.push(()=>{if(S===mine&&!S.spiny&&(auto()||myRole!=='ST'?S.t>=born+0.9:S.atkN>n0))S.spiny=true})});
  // 沒搶到：別人兩下就被打死，接著刺羽隨機連線一路殺到滅團
  c.at(4,()=>{if(S.spiny)return;wipe('ST 沒有第一個攻擊刺羽：它追著別人打，一路殺到滅團');for(const r of alive())fail(r,'被刺羽打死（ST 要最早攻擊搶線）')});
  const a=grid([0,3]),s=a,i=shift(a,[0,4.5]); // 羽毛拉到王身位圈後面，AOE 連王一起打；i＝鳴叫後走出腳下的圈就好
  c.each(omit(a,'MT'),0.9,2.2);
  slip(c,2.3);
  c.mv('MT',2.8,1.2,[-3.1,-1.6]).mv('MT',4.9,1,[0,-3.4]);
  downburst(c,7.6,0,['MT']);
  c.say(8.3,'ST 吃氣旋 → 低氣壓 1 層');
  low(c,'ST',8.3,17.5,1);low(c,'ST',17.5,45.8,2);
  c.each(omit(s,'MT'),14.1,1.3).mv('MT',13.9,0.8,[0,-2.9]);
  c.unboss(15.5,'garuda').cry(15.6,1.6);
  c.each(omit(i,'ST','MT'),15.9,1.1).mv('ST',15.9,1.9,[-9.6,1.4]).mv('MT',15.9,1.2,[0,-7]).each(omit(s,'MT','ST'),17.3,1);
  c.boss(19.6,'garuda',[0,0],0);
  c.tip(0,{ST:'刺羽一出現就按攻擊（一定要第一個打到它，否則滅團），它會跟著你',MT:'側閃螺旋氣流後站回正面','*':'到王身後（身位圈外）集合，把柔羽拉過來跟王一起打'});
  c.tip(5,{MT:'在正面一個人吃下行突風，開減傷',ST:'開減傷吃氣旋（低氣壓 1 層）','*':'不要站在迦樓羅正面'});
  c.tip(9,{'*':'AOE 打掉柔羽，刺羽先留著'});
  c.tip(13,{ST:'把刺羽帶到西邊 D 點（再吃一次氣旋 → 2 層）',MT:'留在北側，聽到鳴叫走到 A 點','*':'在 1 點集合，聽到鳴叫走出腳下的圈就好，落下後回中間'});

  // —— 解除低氣壓 ——
  c=sc(38.4);
  const F=[-7,0];
  const y={ST:[-1.6,3.6],D3:[1,3.6],D1:[3.6,3.6],H2:[-0.3,5.9],D2:[2.3,5.9],H1:[-1.6,8.2],D4:[1,8.2]};
  const s2={D3:[-1.7,1.4],ST:[-3.6,0.9],H2:[-2.6,3],H1:[-4.4,2.6],D4:[-3.6,4.6],D1:[0.3,2.3],D2:[-0.6,4.2]};
  const m={D1:[0.2,2],D2:[-1.1,3.4],ST:[1.5,3.6],D3:[3.2,3.3],H2:[-0.4,5.1],H1:[-2.3,5.4],D4:[1.4,5.6]};
  c.cast(0.8,3,'garuda','寒風之嘯').rw(3.8);
  c.tether(-1,3.4,'spiny','ST');
  c.obj(5.4,30,'dome',F,dome(6));
  c.mv('MT',0.4,2.2,[0,-2.9]);
  c.mv('D2',2.6,2,y.D2).mv('D1',2.7,1.5,y.D1).mv('ST',3.2,1.5,y.ST).mv('H2',3.8,1.3,y.H2).mv('H1',4.1,1,y.H1);
  c.walk('D4',2.6,2.5,[[5.1,8.8],y.D4]).walk('D3',3.1,1.9,[[0,4.8],y.D3]);
  c.mv('ST',6.4,1,s2.ST);
  for(const[t,n]of[[8.3,1],[22.4,2],[25.4,3]])c.say(t,`迦樓羅乙太供應 ${n}`);
  c.mv('D3',7.9,2.7,s2.D3).mv('D4',8.6,1.4,s2.D4).mv('D2',9.1,1.3,s2.D2).mv('D1',10.4,0.5,s2.D1);
  c.walk('H2',8.5,2.1,[[0.5,5.4],s2.H2]).walk('H1',8.7,2.2,[[-6.3,1],s2.H1]);
  const fr=(t,pool)=>{const who=pick(pool);c.cast(t,2,'garuda','烈風刃').aoe(t,2,{k:'c',on:who,r:5},{tele:false,need:5,share:true,name:'烈風刃分攤'});c.say(t,`烈風刃點名 ${who}`)};
  fr(11.1,['D3','ST','H1','D4']);
  low(c,['MT','D1','D2'],13.1,19.2,1);
  c.mv('D1',13.4,0.5,m.D1).mv('D2',13.4,0.6,m.D2).mv('D4',13.4,1.3,m.D4).mv('D3',13.5,1.3,m.D3).mv('H2',13.6,1,m.H2).mv('H1',13.9,1,m.H1).mv('ST',14,1.4,m.ST);
  fr(17.2,['D1','D2','H2','D3']);
  low(c,'MT',19.2,101.6,2);low(c,'D1',19.2,22.4,2);low(c,'D2',19.2,25.4,2);low(c,['ST','H1','H2','D3','D4'],19.2,86.6,1);
  c.walk('D1',20.6,0.9,[[-3,1.9]]).mv('D2',23.4,1.1,[-3.4,3.8]);
  // 保留層數的人不能提早進高氣壓圓頂
  const out=(t,who)=>c.at(t,()=>{for(const r of who)if(dist(at(r),V(F))<5.7)fail(r,'不該進高氣壓圓頂（要保留低氣壓給之後的中高壓）')});
  out(19,['D1','D2','MT']);out(21.3,['D2','MT']);out(25,['MT']);
  c.at(22.3,()=>{if(dist(at('D1'),V(F))>6.3)fail('D1','沒有進圓頂解除 2 層低氣壓')});
  c.at(25.3,()=>{if(dist(at('D2'),V(F))>6.3)fail('D2','沒有進圓頂解除 2 層低氣壓')});
  c.tip(0,{MT:'在中央讓王面北','*':'打死刺羽（刺羽死的位置會出現高氣壓圓頂），到王的南側'});
  c.tip(4.5,{MT:'繼續讓王面北',ST:'等全員血量補滿再走進圓頂（解除 2 層）','*':'在圓頂外、王南側等'});
  c.tip(9,{MT:'在北側一起分攤烈風刃','ST,H1,H2,D3,D4':'在圓頂東緣內側吃第 1 次分攤（吃完馬上解除）','D1,D2':'在王南側吃（保留層數）'});
  c.tip(14,{MT:'在北側一起分攤第 2 次','*':'走出圓頂，在王南側一起分攤第 2 次烈風刃'});
  c.tip(19.4,{D1:'血量補滿後先進圓頂解除（2 層）',D2:'D1 解完、補滿後換你進圓頂',MT:'保留 2 層，不要進圓頂','*':'不要進圓頂（保留 1 層）'});

  // —— 飛翎雨・大氣爆發 ——
  c=sc(68.5);
  const g=grid([0,2.3]),g2={...shift(g,[0,4.5]),MT:[0,-5]};
  c.each(g,-1,1.8);
  c.unboss(1,'garuda').cry(1.1,1.6).each(g2,1.4,1.1).each(g,2.8,1);
  c.boss(4.8,'garuda',[0,0],0).cast(5.3,3,'garuda','大氣爆發').rw(8.3);
  const zf=pack({D1:[-2.4,2.6],D2:[2.4,2.6],D3:[-4.6,4.6],D4:[4.6,4.6],H1:[-1.6,6.4],H2:[1.6,6.4]},[0,4.5]);
  c.each(zf,5.4,2.4).walk('MT',5.4,2.4,[[-3.6,2.6],[-3.1,-2.4],[0,-3.4]]).walk('ST',5.4,2.4,[[3.9,1.6],[2.9,-1.7]]);
  c.tip(-1,{'*':'在 1 點集合，聽到鳴叫走出腳下的圈就好，落下後回中間'});
  c.tip(4,{MT:'回到王北側',ST:'回到王東北側','*':'回到王背後（南），開減傷吃大氣爆發'});

  // —— 分身 ——
  c=sc(89.6);
  const P2=pick(['ew','en','es','wn','ws','ns']),ANG={n:0,e:90,s:180,w:270};
  const mt=['e','n','s'].find(x=>P2.includes(x)),st=['w','s','n'].find(x=>P2.includes(x)&&x!==mt);
  const free=['n','e','s','w'].filter(x=>!P2.includes(x)),gk=free.find(x=>Math.abs(ANG[x]-ANG[mt])%180===90),fk=free.find(x=>x!==gk);
  const on=(k,r)=>pol(ANG[k],r);
  const th=pick(['H1','H2']),td=pick(['D1','D2','D3','D4']);
  const tMT=on(mt,10.5),tST=on(st,10.5),gTo=on(gk,13),drag=on(gk,16.3);
  const start={...grid([0,2.3]),MT:[0,-2.9]};
  c.obj(0.2,18,'sisM',on(mt,19),sister,{face:ANG[mt]+180}).obj(0.2,18,'sisS',on(st,19),sister,{face:ANG[st]+180});
  c.each(start,-1,1.6).unboss(0.8,'garuda').cry(0.9,1.6);
  const k={...shift(omit(start,'MT'),[0,4.5]),MT:[0,-7]};
  c.each(k,1.2,1.1);
  c.boss(3,'garuda',[0,0],0);
  c.mv('MT',3.4,3.4,drag).bmv(4.6,2.8,'garuda',gTo).turn(4.6,'garuda',ANG[gk]);
  c.mv('ST',3.6,3.4,tST);
  const J=pack({D4:[0,-2.4],H1:[-1.4,0],H2:[1.4,0],D1:[-2.8,2.3],D3:[0,2.3],D2:[2.8,2.3]},[0,0]);
  c.each(J,3.6,2.8);
  c.mark(4.9,5.3,[th,td],'target');
  c.cast(7.6,3,'garuda','邪輪旋風').aoe(7.5,3,{k:'o',p:[0,0],r0:12,r1:25},{col:0x60ffc0,msg:'被颱風眼（外圈月環）打到'}).aoe(7.6,3,{k:'c',p:gTo,r:8.7},{col:0x60ffc0,msg:'在邪輪旋風裡'});
  c.mv('MT',7.7,2.4,tMT);
  song(c,7.8,2.4,'sisM',th,['MT']);song(c,7.8,2.4,'sisS',td,['ST']);
  c.unboss(11.9,'garuda').cry(12.1,1.6);
  c.cast(13.2,3,'garuda','大旋風').aoe(13.2,3,{k:'c',p:tMT,r:8},{col:0x60ffc0,msg:'在大旋風裡'}).aoe(13.2,3,{k:'c',p:tST,r:8},{col:0x60ffc0,msg:'在大旋風裡'});
    c.each(shift(J,on(fk,5)),12.4,1.1).each(J,13.9,1.2);
  c.mv('MT',12.4,1,on(mt,6.5)).mv('ST',12.4,1,on(st,6.5)).mv('MT',14.7,1.3,on(mt,1.2)).mv('ST',14.7,1.3,on(st,1.2));
  const zh=x=>dirName(ANG[x]);
  c.tip(-1,{MT:'聽到鳴叫走到 A 點','*':'在 1 點集合，聽到鳴叫走出腳下的圈就好，落下後回中間'});
  c.tip(3.3,{MT:`把迦樓羅拉到${zh(gk)}邊場邊`,ST:`站到${zh(st)}邊分身前面`,'*':'在中央集合'});
  c.tip(7.4,{MT:`看到王的圓圈後，跑到${zh(mt)}邊分身前擋寒風之歌`,ST:'在月環內側擋分身的寒風之歌，開減傷','*':'待在中央不要動'});
  c.tip(10.6,{'MT,ST':'往中央走一步，離開腳下的大旋風',[[th,td].join(',')]:`吃完寒風之歌，鳴叫後往${zh(fk)}走`,'*':`鳴叫後往${zh(fk)}走（沒有坦克的方向）`});
  S.info.push(`分身在${zh(mt)}・${zh(st)}`);

  // —— 中高壓 ——
  c=sc(110.8);
  const s0=[4.2,0],ae=[12.6,-1.5];
  const Q=pack({H2:[-3.1,-2.3],D1:[-0.5,-2.3],D4:[-4.4,0],ST:[-1.8,0],D2:[0.8,0],H1:[-3.1,2.3],D3:[-0.5,2.3]},[-1.8,0]),cc={MT:[7.6,0],...Q};
  c.boss(0,'garuda',gTo,ANG[gk]).bmv(0.3,3,'garuda',s0).turn(0.3,'garuda',90);
  c.each(cc,0.5,3.2);
  const f2=[pol(225,12),pol(315,12),pol(195,13),pol(345,13)],die2=[6.2,6.9,7.5,8.1];
  ['D1','D2','D3','D4'].forEach((key,j)=>{c.obj(0.7,die2[j],'sb'+j,f2[j],satin).tether(0.9,die2[j]-0.9,'sb'+j,key).follow(1.4,die2[j],'sb'+j,key,1.2,4)});
  c.obj(7.4,20,'sisE',[19,0],sister,{face:270}).obj(7.4,20,'sisW',[-19,0],sister,{face:90});
  // 中高壓的線：走到線上的人接走
  const T0=c.T0,grab=(src,first,taker)=>{const key=uid();let holder=first;c.at(9.1,()=>{const mine=S,end=T0+14.2;S.live.push(()=>{if(S!==mine||S.t>end){drop(key);return}
      const a=where(src),b=at(first),t=at(taker),dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz,u=Math.max(0,Math.min(1,((t.x-a.x)*dx+(t.z-a.z)*dz)/l2));
      if(holder===first&&S.t>T0+9.6&&dist(t,P(a.x+dx*u,a.z+dz*u))<1.6)holder=taker;tetherLine(key,a,at(holder),0x60ff90)})});
    c.at(14.2,()=>{if(gone(first))return;if(holder!==taker)fail(taker,'沒有把中高壓的線接走');const p=at(holder);flash(circleGeo(3),0x60ffc0,p.x,p.z);for(const r of alive())if(r!==holder&&dist(at(r),p)<2.8)fail(r,`靠 ${holder} 的中高壓太近（身上沒有多的低氣壓）`)})};
  grab('sisW','H2','D4');grab('sisE','D2','MT');
  c.mv('D4',8.4,1.8,[-9.5,0]);
  slip(c,8.5,90);
  c.mv('MT',9,1.2,[6.2,-7.3]).mv('MT',11.1,1,cc.MT);
  c.aoe(9.2,3,{k:'o',p:[0,0],r0:12,r1:25},{col:0x60ffc0,msg:'被颱風眼（外圈月環）打到'});
  downburst(c,13.7,90,['MT']);
  c.say(15.2,'迦樓羅覺醒').woke(15.2,'garuda');
  c.mv('D4',14.6,1.5,Q.D4).unboss(16.1,'garuda').cry(16.3,1.6);
  c.each(shift(Q,[0,4.5]),16.6,1.1).each(Q,18,1).mv('MT',16.6,1.9,W_POS.MT);
  c.boss(19.5,'garuda',M_SPOT,0);
  c.tip(0,{MT:'把王拉到中央和 B 點之間、面向東','*':'在 1 點集合打掉柔羽'});
  c.tip(7.4,{MT:'側閃螺旋氣流，接東邊分身的線',D4:'到西邊（D 點外側）接線','*':'把線交給 MT／D4，在中央偏西集合'});
  c.tip(11.2,{MT:'在 B 點外側一個人吃中高壓＋下行突風',D4:'在 D 點外側一個人吃中高壓','*':'在中央等（月環內側）'});
  c.tip(14.5,{MT:'留在 B，鳴叫時往東北（王會跟過去）','*':'在 1 點集合，聽到鳴叫走出腳下的圈就好，落下後回中間'});

  // —— 覺醒後 ——
  c=sc(139.2);
  const[x,z]=M_SPOT;
  c.each(W_POS,-9,0.5).each(omit(W_POS,'MT'),-7.5,2);
  slip(c,0.5);
  c.mv('MT',1,1.2,[x-3.1,z-1.6]).mv('MT',3.1,1,W_POS.MT);
  c.tip(0,{MT:'側閃螺旋氣流，再站回正面','*':'不要站在王正面'});
  c=sc(147);
  const vp={MT:[-3.4,1.2],D4:[-5.7,1.2],ST:[-1.1,3.5],H1:[-3.4,3.5],D3:[-5.7,3.5],D1:[1.2,3.5],D2:[-1.1,5.8],H2:[-3.4,5.8]};
  const v=pack(Object.fromEntries(ROLES.map(r=>[r,[x+vp[r][0],z+vp[r][1]]])),[x-3.4,z+3],[],0.3);
  c.cast(0.6,3,'garuda','邪輪旋風').aoe(0.6,3,{k:'c',p:M_SPOT,r:8.7},{col:0x60ffc0,msg:'在邪輪旋風裡'});
  c.mv('MT',0.9,2,[x,z-9.4]);
  c.cast(3.6,2,'garuda','邪氣龍捲').aoe(3.6,2,{k:'o',p:M_SPOT,r0:7,r1:20},{col:0x60ffc0,msg:'被邪氣龍捲（月環）打到'});
  c.each(omit(v,'MT'),3.7,1.7).mv('MT',3.7,1.5,W_POS.MT).turn(5,'garuda',225);
  c.walk('MT',5.9,1.7,[[x-3.6,z-1],v.MT]);
  c.mark(6.4,2,'MT','stack');downburst(c,7.8,225,null,7);
  c.tip(0,{MT:'往北走出王腳下的圓圈','*':'在 1 點和 C 之間等圓圈結束'});
  c.tip(3.4,{MT:'回到王北側','*':'圓圈一結束就衝進王腳下（王的西南側）閃月環'});
  c.tip(5.8,{'*':'覺醒後的下行突風要分攤：全員（含 MT）站王背後一起吃'});

  c=sc(160.4);
  slip(c,0.5);
  c.each(W_POS,-2,2).mv('MT',1,1.2,[x-3.1,z-1.6]).mv('MT',3.1,1,W_POS.MT);
  c.tip(-2,{MT:'側閃螺旋氣流','*':'回到王背後，打倒迦樓羅'});

  // —— 擊殺後：撿突破極限 ——
  c=sc(166);
  c.unboss(0,'garuda').say(0,'迦樓羅倒下');
  c.obj(0.6,4.4,'lbm',M_SPOT,ball(0xfff080,0.5,'突破極限'));
  c.mv('H2',0.6,2.6,[x-0.3,z+0.3]).each(omit(grid([0,0.6]),'H2'),0.6,2).mv('H2',4.6,1.4,grid([0,0.6]).H2);
  c.at(4.4,()=>{if(dist(at('H2'),V(M_SPOT))>2)fail('H2','沒有撿到突破極限')});
  c.tip(0,{H2:'到王倒下的位置撿突破極限','ST,H1,D3':'保留 1 層低氣壓，回中央','*':'回中央'});
}

PHASES.p1={title:'P1 迦樓羅',len:172,segs:[[0,'開場'],[19,'羽毛'],[38,'解低氣壓'],[68,'大氣爆發'],[89,'分身'],[110,'中高壓'],[139,'覺醒後']],build,
  guide:['開場：ST 到東邊擋寒風之歌，兩補躲 ST 後面，其他人在王西側；之後三人回中央避開連續大旋風。',
    '羽毛：刺羽會跟著第一個攻擊它的人，ST 一定要最早攻擊搶線再拉走（別人被打兩下就死，之後隨機連線直到滅團）；MT 正面吃下行突風；聽到鳴叫（飛翎雨）走出腳下的圈就好，落下後回中間集合。',
    '解低氣壓：刺羽死掉處出現高氣壓圓頂。ST 先進；第 1 次烈風刃 ST・H1・H2・D3・D4 在圓頂裡吃掉；第 2 次在圓頂外吃；之後 D1、D2 依序進圓頂。MT 保留 2 層。',
    '分身：MT 把王拉到沒有分身的那一側場邊，MT（優先 B）、ST（優先 D）各自擋分身的寒風之歌，其他人在中央；鳴叫後往沒有坦克的方向走。',
    '中高壓：D4 接西邊的線、MT 接東邊的線，各自到外面單吃。MT 解掉後迦樓羅覺醒。',
    '覺醒後：邪輪旋風（圓圈）→ 馬上進王腳下閃邪氣龍捲（月環）→ 下行突風全員分攤。',
    '擊殺後 H2 撿突破極限；ST・H1・H2・D3 保留 1 層低氣壓。']};
}
