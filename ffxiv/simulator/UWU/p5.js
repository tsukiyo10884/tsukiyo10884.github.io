'use strict';
// ===== P5 亂擊～時間到 =====
{
const{PURPLE,WIND,FIRE,EARTH,circle,beam,solo}=UW;
const E4={ultima:pol(45,19.5),garuda:pol(315,19.5),titan:pol(225,19.5),ifrit:pol(135,19.5)};
const NT=['H1','H2','D1','D2','D3','D4'];
const GS={D1:pol(330,2.3),D2:pol(30,2.3),H2:pol(90,2.3),D4:pol(150,2.3),D3:pol(210,2.3),H1:pol(270,2.3)};
const LASER={180:'南',225:'中央',270:'西'};
const around=(center,who,list,r=2.3)=>({[who]:center,...Object.fromEntries(list.map((k,i)=>[k,add(center,pol(i*360/list.length,r))]))});
const shift=(m,from,to)=>Object.fromEntries(Object.entries(m).map(([k,p])=>[k,[p[0]+to[0]-from[0],p[1]+to[1]-from[1]]]));
const ringSpots=(center,who,r)=>Object.fromEntries(who.map((k,i)=>[k,add(center,pol(i*360/who.length,r))]));

function build(){
  // —— 亂擊之究極幻想 ——
  let c=sc(0);
  const deal=shuffle(NT),erupt=deal.slice(0,3),songs=deal.slice(3,5),pill=deal[5],gaol=deal[2];
  const crushW=pick(['D2','H1','D3','MT','H2','D1','D4'].filter(r=>r!==gaol));
  const SUP={MT:[0,-5.2],ST:[2.6,4.6],D1:[-2.6,4.6],D2:[0,4.6],H1:[-1.3,6.9],H2:[1.3,6.9],D3:[-2.6,9.2],D4:[2.6,9.2]};
  const ue=[-3.6,-3.6],Ct=[4.6,3.6],ge=[0,-8.8],fe=[-8.3,-7.6],Od=[-8.8,-2.6],pe=[-11,6],Ft=[-11.6,-8.4],Ia=[-12.9,-9.6],Wa=[-13.8,-12.6],Ua=[-3,2.2];
  c.boss(-4,'ultima',[0,0],180).each(SUP,-6,0.1);
  c.cast(0,3,'ultima','亂擊之究極幻想');
  c.unboss(7.4,'ultima').boss(7.5,'ultima',E4.ultima,225);
  c.obj(7.4,40,'sG',E4.garuda,ghostGaruda,{face:135}).obj(7.4,40,'sT',E4.titan,ghostTitan,{face:45}).obj(7.4,40,'sI',E4.ifrit,()=>ghostIfrit(),{face:315});
  const SIS=[pol(315,10),pol(135,10)];
  SIS.forEach((p,k)=>c.obj(7.4,24.3,'ss'+k,p,sister,{face:k?315:135}));
  for(let k=0;k<4;k++){const a0=45+90*k;c.obj(15.1,35.3,'rz'+k,pol(a0,17),razor);for(let j=1;j<=9;j++)c.omv(15.2+(j-1)*2.2,2.2,'rz'+k,pol(a0+10*j,17))}
  c.walk('MT',4,3,[[5,-2],Ct]).walk('ST',4,3.3,[[-4.6,1.8],ue]).each(GS,7.6,2.8);
  c.lb(11.9,13.9,'MT','坦克 LB3','第 1 次坦克 LB 沒開 → 噴發和寒風之歌全滅');
  c.lb(18.9,20.9,'MT','坦克 LB3','第 2 次坦克 LB 沒開 → 全滅');
  c.cast(11.7,3,'ifrit','噴發');
  [14.7,16.7,18.7,20.6].forEach((t,k)=>{for(const w of erupt)if(k<2||w!==gaol)circle(c,t-3,3,GS[w],8,FIRE,{share:true})});
  c.say(12.6,`花崗岩牢獄：${gaol} 被點名`);
  c.at(18.5,()=>{if(!gone(gaol))place(prop('gaol5',gaolRock),at(gaol))}).hold(18.5,26.4,gaol).at(26.4,()=>drop('gaol5'));
  c.mark(12.7,5.1,songs,'target');
  songs.forEach((w,k)=>c.aoe(15.6,2.2,{k:'v',src:SIS[k],to:w,arc:40,r:24},{col:WIND,share:true}));
  songs.forEach((w,k)=>{c.obj(17.9,24.3,'wh'+k,GS[w],whirl);circle(c,20.8,3.2,GS[w],8,WIND,{share:true})});
  c.cast(17.8,2,'ultima','光柱').cast(18.2,1.8,'garuda','寒風之歌').cast(20.8,3.2,'garuda','大旋風');
  c.aoe(18.2,1.8,{k:'v',src:E4.garuda,dir:135,arc:150,r:21.7},{col:WIND,share:true});
  c.say(20,'迦樓羅鳴叫！');
  const stay=NT.filter(r=>r!==gaol),S8=except('ST'),A=around(Od,crushW,S8.filter(r=>r!==crushW));
  const p=degTo(E4.titan,Od),d0=Math.hypot(Od[0]-E4.titan[0],Od[1]-E4.titan[1]),iv=add(E4.titan,pol(p-22.5,d0));
  const v=shift(A,Od,iv),far=shift(A,Od,pe);
  const sub=Object.fromEntries(['MT',...stay].map(k=>[k,A[k]]));
  c.each(shift(sub,Od,ge),20.05,1.95);
  c.say(22,'迦樓羅鳴叫！');
  const L=shift(sub,Od,fe);
  for(const k of stay)c.walk(k,22.05,2.55,[L[k],A[k]]);
  c.walk('MT',22.8,2.6,[Ua]).mv('MT',26,1.8,A.MT).mv('ST',26.5,1.8,Ft).mv(gaol,26.45,2.2,A[gaol]);
  // 魔科學雷射：西、中央、南三個方向隨機（第 1 次在坦克 LB 裡）
  const lasers=[21.8,26,30.1].map(()=>pick([180,225,270]));
  [21.8,26,30.1].forEach((t,k)=>{c.cast(t,3,'ultima','魔科學雷射');beam(c,t,3,[13.7,-13.7],lasers[k],8,PURPLE,k===0?{share:true}:{msg:'被魔科學雷射打到'})});
  c.cast(30.1,2.2,'titan','地裂');
  for(const d of[0,45,-45])beam(c,30.1,2.2,E4.titan,p+d,6,EARTH,{msg:'被地裂打到'});
  for(const d of[22.5,-22.5,90])beam(c,34,0.3,E4.titan,p+d,6,EARTH,{tele:false,msg:'被看不見的地裂打到'});
  c.each(v,30.5,1.5).each(A,32.4,1.5);
  c.tether(30.3,4.8,'sG','ST').mv('ST',30.6,1,Ia).mv('ST',32.4,0.6,Ft);
  solo(c,34.5,0.6,'ST',3,'靠 ST 的中高壓太近',WIND);
  c.mark(31.1,4.9,crushW,'stack').aoe(31.1,4.9,{k:'c',on:crushW,r:4},{col:0xffb060,need:7,share:true,name:'烈焰碎擊'});
  c.say(38.8,'迦樓羅鳴叫！').each(far,39.2,1.4).mv('ST',39.2,1.4,Wa);
  c.cast(37.2,4,'ultima','魔導火光').rw(41.2);
  // 光柱：依序 6 發落在被點名的人腳下
  [23.1,24.1,25.1,26.1,27.1,28.1].forEach(t=>c.aoe(t-1,1,{k:'c',snap:pill,r:3},{col:0xfff0a0,share:true}));
  c.tip(0,{MT:'到 B 和 C 之間（東南偏外）',ST:'到 A 和 D 之間（西北偏中央）','*':'到中央集合'});
  c.tip(11,{[gaol]:'等一下你會被關進石牢',MT:'噴發預兆一出就放坦克 LB3，效果剩 2 秒再放一次',[['H1','H2'].filter(r=>r!==gaol).join(',')]:'沉穩詠唱持續補','*':'在中央全部吃下（開減傷）'});
  c.tip(20,{MT:'鳴叫後往 A、D 移動並打石牢',ST:'打破石牢後到 D 點稍北','*':'聽到鳴叫往 A 走，再逆時針繞到 D'});
  c.tip(28,{ST:'接西北來的線，之後到稍北位置單吃','*':'在 D 引導地裂 → 往西閃 → 馬上回原位'});
  c.tip(31.1,{ST:'在稍北單吃中高壓，不進分攤','*':`${crushW} 身上是烈焰碎擊，7 人一起分攤`});
  c.tip(38,{'*':'聽到鳴叫往西南移動，吃魔導火光後馬上補血'});
  S.info.push(`石牢 ${gaol}、雷射 ${lasers.map(x=>LASER[x]).join('・')}`);

  // —— 究極・乙太波動・紫球 ——
  c=sc(42);
  const TE={MT:pol(45,4.6),ST:pol(135,4.6),...ringSpots(pol(225,6.4),NT,2.2)};
  const VA={MT:pol(45,12.8),ST:pol(135,12.8),...ringSpots(pol(225,12.2),NT,2.1)};
  c.unboss(1,'ultima').boss(5.5,'ultima',[0,0],180);
  c.each(TE,1.2,4.2);
  c.cast(5.5,5,'ultima','究極').rw(10.5);
  c.lb(8.6,10.5,'ST','坦克 LB3','沒開坦克 LB 就吃究極 → 全滅');
  c.cast(16.7,4,'ultima','乙太波動').say(17,'護盾擋不住乙太波動的擊退').kb(20.7,[0,0],9);
  for(const r of ROLES){const q=TE[r],l=Math.hypot(...q);c.mv(r,20.7,0.7,[q[0]*(l+9)/l,q[1]*(l+9)/l])}
  // 兩顆紫球慢慢靠近：要有人站在中間吃掉
  const orbs=(id,deg,half,pop,soak,need)=>{const m=pol(deg,11.6),a=add(m,pol(deg+90,half)),b=add(m,pol(deg-90,half));
    c.obj(20.7,pop+0.2,id+'a',a,ball(0xb060ff,0.6)).obj(20.7,pop+0.2,id+'b',b,ball(0xb060ff,0.6));
    c.omv(20.7,pop-20.7,id+'a',add(m,pol(deg+90,0.9))).omv(20.7,pop-20.7,id+'b',add(m,pol(deg-90,0.9)));
    c.tether(20.7,pop-20.7,id+'a',id+'b',0xb060ff);
    c.aoe(pop-3,3,{k:'c',p:m,r:4},{col:PURPLE,share:true});
    c.at(pop,()=>{const got=alive().filter(r=>dist(at(r),V(m))<4);for(const r of soak)if(!gone(r)&&!got.includes(r))fail(r,'沒有站到自己那組紫球中間');if(got.length<need)wipe('紫球沒人吃、兩顆撞在一起 → 全滅')})};
  orbs('ne',45,2.4,24.5,['MT'],1);orbs('se',135,2.4,24.5,['ST'],1);orbs('sw',225,2.4,24.5,NT,1);orbs('nw',315,5.6,32.3,['MT'],1);
  c.each(VA,21.6,1.6);
  c.lb(22.6,24.3,'ST','坦克 LB1','ST 沒開坦克 LB1 就一個人吃紫球 → 撐不住');
  c.mv('MT',24.7,3.3,pol(315,12.8));
  c.tip(0,{ST:'究極讀條時放坦克 LB3',MT:'上雪仇','*':'到王西南側'});
  c.tip(11,{MT:'站王的東北側，讓自己被吹到紫球',ST:'站王的東南側','*':'站王的西南側'});
  c.tip(21,{MT:'吃完東北組 → 去西北組',ST:'放坦克 LB1，一個人吃東南組','*':'6 人一起吃西南組'});

  // —— 蠻神召喚 ——
  c=sc(78);
  const order=pick([['ifrit','garuda','titan'],['garuda','ifrit','titan'],['titan','ifrit','garuda']]);
  const vis=pick([['D2','H1','MT'],['ST','D3','H2'],['D4','D1','ST'],['H2','MT','D1']]);
  const DUR={garuda:8.4,ifrit:8.5,titan:8.8},NAME={ifrit:'伊弗利特',garuda:'迦樓羅',titan:'泰坦'},RT=[10,30.1,50.2];
  const X2=[0,-16.4],vt=pol(45,17),De=[0,-12.7],Me=[0,-4],be=[0,-11.6];
  const clump=a=>({MT:a,...ringSpots(a,['ST','D2','H2','D4','D3','H1','D1'],1.95)});
  const away=a=>{const to=a===vt?X2:vt,l=Math.hypot(to[0]-a[0],to[1]-a[1]);return[a[0]+(to[0]-a[0])/l*9,a[1]+(to[1]-a[1])/l*9]};
  let here=X2,boss=be;
  // 全員換位置；離王太遠時王跟著 MT 走過來
  const go=(t,dur,to)=>{c.each(clump(to),t,dur);here=to;const dx=to[0]-boss[0],dz=to[1]-boss[1],g=Math.hypot(dx,dz);
    if(g>10){const k=(g-6.5)/g;boss=[boss[0]+dx*k,boss[1]+dz*k];c.bmv(t+0.4,dur,'ultima',boss)}c.turn(t+0.4+dur,'ultima',degTo(boss,to))};
  c.bmv(0.4,2.8,'ultima',be).turn(3.2,'ultima',0).each(clump(X2),0,4);
  vis.forEach((w,k)=>{const end=RT[k]+DUR[order[k]];c.badge(w,6,end,'炸彈'+(k+1));c.aoe(end-3,3,{k:'c',on:w,r:4},{col:FIRE,share:true})});
  order.forEach((who,k)=>{const i=RT[k],next=order[k+1];
    c.cast(i-2,2,'ultima',`蠻神召喚（${NAME[who]}）`);
    if(who==='ifrit'){
      c.obj(i+0.3,i+16,'pi'+k,[0,0],()=>ghostIfrit(),{face:180}).obj(i+3.9,i+7.7,'pcS'+k,[0,19.5],()=>ghostIfrit(),{face:0}).obj(i+3.9,i+7.7,'pcE'+k,[19.5,0],()=>ghostIfrit(),{face:270});
      c.cast(i+4.2,3,'ifrit','深紅旋風');circle(c,i+4.3,2.9,here,8,FIRE,{msg:'被噴發打到'});
      for(const d of[0,90])c.aoe(i+4.2,3,{k:'box',p:[0,0],rot:d,w:18,h:46},{col:FIRE,msg:'被十字突進撞到'});
      c.omv(i+7.15,0.45,'pcS'+k,[0,-19.5]).omv(i+7.15,0.45,'pcE'+k,[-19.5,0]);
      go(i+4.4,2.4,vt);c.cast(i+12.2,3,'ifrit','地獄之火炎').rw(i+15.2);
      if(next==='garuda')go(i+16,2.6,X2);
    }else if(who==='garuda'){
      c.obj(i+0.3,i+22,'pg'+k,[0,0],ghostGaruda);
      if(here!==De)go(i+0.8,1.6,De);
      c.cast(i+4.3,3,'garuda','邪輪旋風');circle(c,i+4.3,2.9,[0,0],8.7,WIND,{msg:'在邪輪旋風裡'});
      c.aoe(i+7.2,2.1,{k:'o',p:[0,0],r0:7,r1:20},{col:WIND,msg:'被邪氣龍捲（月環）打到'});go(i+7.3,1.6,Me);
      c.cast(i+11.1,3,'garuda','大氣爆發').rw(i+14.1);
      c.cry(i+19.3,1.5);go(i+19.4,2.3,X2);
    }else{
      const g=here,k2=away(g);
      c.cast(i+2.2,2.9,'titan','大地重壓');circle(c,i+2.2,2.9,g,6,EARTH,{msg:'被大地重壓打到'});
      go(i+2.4,2.5,k2);circle(c,i+5.1,3,k2,6,EARTH,{msg:'被大地重壓打到'});
      go(i+5.2,2.7,g);circle(c,i+8.1,3,g,6,EARTH,{msg:'被大地重壓打到'});
      go(i+8.9,2,k2);
      c.obj(i+4.6,i+15,'pt'+k,[0,0],ghostTitan);
      c.cast(i+11.2,3,'titan','大地之怒').rw(i+14.2);
      if(next)go(i+14.6,2,X2);
    }
  });
  c.say(62,'打倒究極神兵！');
  c.tip(0,{MT:'把王拉到 A 和 2 之間','*':'到 2 點集合'});
  order.forEach((who,k)=>c.tip(RT[k],{'*':`第 ${k+1} 隻：${NAME[who]}。${{ifrit:'閃噴發和十字突進，到東北側',garuda:'先在場中偏北，王周圍圓圈後進內側',titan:'大地重壓整群往返閃避'}[who]}`}));
  S.info.push(`蠻神順序 ${order.map(x=>NAME[x]).join('→')}`);
}

PHASES.p5={title:'P5 亂擊～時間到',len:142,segs:[[0,'亂擊'],[42,'究極・紫球'],[78,'蠻神召喚']],build,
  guide:['亂擊：噴發出預兆時 MT 放坦克 LB3，剩 2 秒再放一次，全員在中央硬吃；之後聽鳴叫 A → D，在 D 引導地裂往西閃再踩回，ST 單吃中高壓、其他 7 人分攤烈焰碎擊。魔科學雷射方向（西・中央・南）隨機。',
    '究極：ST 開坦克 LB3。乙太波動擊退：MT 被吹到東北、ST 東南、其他 6 人西南的紫球中間；ST 開 LB1 單吃，MT 吃完再去西北組。',
    '蠻神召喚：順序 3 種。伊弗利特閃噴發與十字到東北；迦樓羅圓圈後進內側，之後鳴叫回 2 點；泰坦大地重壓整群往返。身上有吸附式炸彈的人跟著大家一起吃。']};
}
