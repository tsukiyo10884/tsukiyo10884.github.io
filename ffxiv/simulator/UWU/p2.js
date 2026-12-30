'use strict';
// ===== P2 伊弗利特 =====
{
const grid=([x,z])=>({MT:[x,z-3.4],ST:[x,z],D1:[x-0.5,z+0.3],D2:[x,z+0.5],D3:[x+0.5,z+0.3],D4:[x-0.4,z+0.9],H1:[x,z+1],H2:[x+0.4,z+0.9]});
const omit=(m,...ks)=>Object.fromEntries(Object.entries(m).filter(([k])=>!ks.includes(k)));
const FIRE=0xff7020;
const BE=[[0,-7],[7,0],[0,7],[-7,0],[11,-11],[11,11],[-11,11],[-11,-11],[0,-18],[-18,0]];
const RE={D4:[15.4,-2.9],D1:[15.4,0],H1:[15.4,2.9],MT:[17.3,-3.6],ST:[17.3,-1.2],D2:[17.3,1.2],H2:[17.3,3.6],D3:[18.8,0]};
const UE={ST:[0,3.9],MT:[-1.4,-3.9],D1:[1.4,-3.9],D2:[-2.8,-6.2],D3:[0,-6.2],D4:[2.8,-6.2],H1:[-1.4,-8.5],H2:[1.4,-8.5]};
const DE={...UE,MT:[-7,0]};
// 深紅旋風：穿過中央的寬直線
const charge=(c,t,d,rot,w=18,msg='被突進撞到',tele=true)=>c.aoe(t,d,{k:'box',p:[0,0],rot,w,h:46},{col:FIRE,msg,tele});
// 噴發：詠唱開始時鎖定引導者腳下
const erupt=(c,t,who)=>c.aoe(t,3,{k:'c',snap:who,r:8},{col:FIRE,msg:'被噴發打到'});
// 灼熱：帶的人身上每次爆一個大圓
const sear=(c,who,t)=>c.aoe(t-1.2,1.2,{k:'c',on:who,r:14},{tele:false,allow:[who],msg:`靠 ${who} 的灼熱太近`});
const crush=(c,t,d,who,need)=>{c.mark(t,d,who,'stack');c.aoe(t,d,{k:'c',on:who,r:4},{col:0xffb060,need,share:true,name:'烈焰碎擊'})};
const incinerate=(c,t,src,dir,tank)=>c.aoe(t-0.6,0.6,{k:'v',src,dir,arc:120,r:15},{tele:false,allow:[tank],must:[tank],msg:'被烈焰焚燒打到',mustMsg:'烈焰焚燒要由你吃（站在王正面）'});

function build(){
  // —— 登場 ——
  let c=sc(4.1);
  const fromK=pick([0,90,180,270]),mx=pick([1,-1]),q=p=>rotP(fromK,p,mx),safe=dirName(fromK+mx*90);
  c.each(grid([0,0]),-5,0.1);
  c.obj(0,5.6,'ifE',q([0,-19.5]),ghostIfrit,{face:fromK+180});
  c.cast(2.1,3,'ifrit','深紅旋風');charge(c,2.1,3,fromK);c.omv(5.05,0.45,'ifE',q([0,19.5]));
  c.cast(5.2,0.9,'ifrit','光輝炎柱');
  for(const p of BE)c.aoe(2.1,4,{k:'c',p:q(p),r:8},{col:FIRE,msg:'被光輝炎柱打到'});
  c.each(rotMap(fromK,RE,mx),2.15,2.9);
  c.boss(9.3,'ifrit',[0,0],180).cast(9.4,3,'ifrit','地獄之火炎').rw(12.4);
  c.each(DE,6.2,3.8);
  c.tip(-4,{'*':'在中央集合，找伊弗利特出現在哪一邊'});
  c.tip(2.1,{'*':`開疾跑，跑到突進旁的安全點（${safe}邊）`});
  c.tip(6.2,{ST:'到伊弗利特南側（正面）',MT:'站到 D 點上','*':'到伊弗利特北側（背後）'});
  S.info.push(`伊弗利特從${dirName(fromK)}邊突進`);

  // —— 火神爆裂・烈焰焚燒 ——
  c=sc(22);
  c.cast(0.6,2,'ifrit','火神爆裂').rw(2.6).say(1,'護盾吸收全部傷害就不會被擊退');
  c.badge('ST',3.6,12.8,'無敵');
  for(const t of[5.5,8.6,12.7])incinerate(c,t,'ifrit',180,'ST');
  c.tip(0,{H2:'先給全員護盾','*':'原地吃火神爆裂'});
  c.tip(3,{ST:'在正面吃 3 次烈焰焚燒（開無敵）',MT:'在 D 點待命','*':'留在伊弗利特北側不要動'});

  // —— 火獄之楔 ——
  c=sc(40.8);
  const tz=(337.5+45*(Math.random()*8|0))%360,a=p=>rotP(tz,p),ad=d=>(d+tz)%360;
  const fet=pick(['D1','D2','D3','D4']),sh=pick(['H1','H2']),oh=sh==='H1'?'H2':'H1';
  const NE={MT:[0,-7.6],ST:[2.6,-1.7],D1:[-1.5,0.3],D2:[1.5,0.3],H1:[-1.4,2.8],H2:[1.4,2.8],D3:[-3.4,-6.2],D4:[3.4,-6.2]};
  const h=rotMap(tz,NE);
  const grow={1:16.3,2:16.3,3:20.3,4:20.3},brk={1:21.4,2:23.4,3:25.4,4:27.4},ang={1:-22.5,2:-112.5,3:112.5,4:22.5};
  const nailP={};
  for(const n of[1,2,3,4]){const p=a(pol(ang[n],11.5));nailP[n]=p;const lb=['','①','②','③','④'][n];
    c.obj(1.1,grow[n],'nail'+n,p,nail(lb,false)).obj(grow[n],brk[n],'nailB'+n,p,nail(lb,true)).rw(brk[n])}
  c.mv('MT',0.6,2,h.MT).bmv(1,1.8,'ifrit',a([0,-4])).turn(2.9,'ifrit',ad(0));
  c.each(Object.fromEntries(['ST','D1','D2','H1','H2'].map(k=>[k,h[k]])),0.4,2.2);
  const line=n=>{const r=n*67.5,d=pol(r,12),t=pol(r-90*n,1),s=[d[0]-t[0]*12.5,d[1]-t[1]*12.5],e=[d[0]+t[0]*12.5,d[1]+t[1]*12.5];return[0,1,2,3].map(k=>a([s[0]+(e[0]-s[0])*k/3,s[1]+(e[1]-s[1])*k/3]))};
  const path={D3:line(-1),D4:line(1)};
  c.mv('D3',0.6,3.4,path.D3[0]).mv('D4',0.6,3.4,path.D4[0]);
  c.tether(6.1,16,'ST',fet,0xff8040).badge(fet,6.1,22.1,'火獄之鎖').badge('ST',6.1,22.1,'火獄之鎖');
  c.cast(6.2,2,'ifrit','灼熱咆哮').mark(6.2,2,sh,'target').badge(sh,8.2,26.4,'灼熱');
  c.mv(sh,8.3,2.8,a([0,18.6]));
  for(const t of[14.2,20.2,26.2])sear(c,sh,t);
  c.mv(sh,26.6,2.6,h[sh]);
  c.cast(11.1,2.5,'ifrit','噴發');
  for(let k=0;k<4;k++){const t=11.3+2*k;for(const w of['D3','D4']){erupt(c,t,w);if(k>0)c.mv(w,t-1.9,1.9,path[w][k])}}
  c.mv('D3',18.4,1.8,h.D3).mv('D4',18.4,1.8,h.D4);
  c.say(27.6,'伊弗利特覺醒').woke(27.6,'ifrit');
  c.tip(0,{MT:'把伊弗利特轉向兩根楔靠得近的那側（上底）',D3:'到下底左端（① 外側）',D4:'到下底右端（② 外側）','*':'在中央集合'});
  c.tip(6,{[sh]:'你中灼熱 → 到下底外側的場邊放','D3,D4':'在下底兩端等著引導噴發',ST:'接火獄之鎖（維持二仇）','*':'在中央等，別靠近下底那側'});
  c.tip(11,{D3:'從 ① 外側直走到 ③ 外側放 4 次噴發',D4:'從 ② 外側直走到 ④ 外側放 4 次噴發',[sh]:'留在場邊放灼熱','*':'在中央等，慢慢削楔'});
  c.tip(19,{D1:'打破 ① 楔',D2:'打破 ② 楔',D3:'打破 ③ 楔',D4:'打破 ④ 楔',[sh]:'灼熱結束後回中央','*':'補全體傷害（反 Z 順序破楔）'});

  // —— 楔之後的地獄之火炎 ——
  c=sc(71.6);
  const WE={...grid([0,3.4]),MT:[0,-3.4]};
  c.unboss(0,'ifrit').each(WE,1,2.4).boss(4.5,'ifrit',[0,0],180).cast(4.6,3,'ifrit','地獄之火炎').rw(7.6);
  c.tip(0,{'*':'回中央，開減傷吃地獄之火炎'});

  // —— 拉到斜角場邊 ——
  c=sc(80);
  const pull=(((Math.round((tz-337.5+360)%360/45)%2)===0?315:0)+45*Math.round((tz-337.5+360)%360/45))%360;
  const rr=(pull-315+360)%360,m=p=>rotP(rr,p),md=d=>(d+rr)%360;
  const H=(n,r)=>[-0.7071*(n-r),-0.7071*(n+r)];
  const PE=H(12.2,0),IA={MT:H(16.2,0),D2:H(18.5,0),ST:H(16.2,2.4),D1:H(18.5,2.4),D3:H(16.2,-2.4),D4:H(18.5,-2.4),HB:H(18.2,4.8)};
  const KH={H1:[-1.3,0.8],H2:[1.3,0.8]},AE=[12.6,12.6],AW=[-12.6,12.6],AN=[12.6,-12.6],AF=[-11.2,-5];
  const s1=sh,s2=oh,cd=pick(['D1','D2','D3','D4']);
  c.each(rotMap(rr,WE),-0.3,0.3);
  c.bmv(0.4,4,'ifrit',m(PE)).turn(0.4,'ifrit',md(315));
  c.each(rotMap(rr,{MT:IA.MT,ST:IA.ST,D1:IA.D1,D2:IA.D2}),0.5,3.8);
  c.mv(s1,0.5,2,m(KH[s1])).mv(s2,0.5,2,m(KH[s2]));
  const bp=(w,k)=>m(pol(180+30*k,w==='D3'?18:15.4));
  c.mv('D3',1,3.4,bp('D3',0)).mv('D4',1,3.4,bp('D4',0));
  c.cast(5.5,2,'ifrit','灼熱咆哮').mark(5.5,2,s1,'target').badge(s1,7.5,37.7,'灼熱');
  c.mv(s1,7.6,4.2,m(AE));
  for(const t of[13.5,19.5,25.5,31.5,37.5])sear(c,s1,t);
  c.walk(s2,7.7,3.5,[m([-3.6,-12.6]),m(IA.HB)]);
  c.cast(10.6,2.5,'ifrit','噴發');
  for(let k=0;k<4;k++){const t=10.6+2*k;for(const w of['D3','D4']){erupt(c,t,w);if(k>0)c.mv(w,t-1.9,1.9,bp(w,k))}}
  c.mv('D3',16.7,2,m(IA.D3)).mv('D4',16.7,2.8,m(IA.D4));
  c.obj(16.8,21.1,'clN',m([0,-19.5]),ghostIfrit,{face:md(180)}).obj(16.8,21.1,'clE',m([19.5,0]),ghostIfrit,{face:md(270)});
  c.cast(17.6,3,'ifrit','深紅旋風（分身）');charge(c,17.6,3,md(0));charge(c,17.6,3,md(90));
  c.omv(20.55,0.45,'clN',m([0,19.5])).omv(20.55,0.45,'clE',m([-19.5,0]));
  c.mv(s1,21,3.6,m(AW));
  c.cast(23.5,2,'ifrit','灼熱咆哮').mark(23.5,2,s2,'target').badge(s2,25.5,50,'灼熱');
  c.mv(s2,25.6,3.6,m(AN));
  for(const t of[31.5,37.5])sear(c,s2,t);
  crush(c,30.8,5.1,cd,6);
  if(cd!=='D2')c.mv(cd,30.9,1.8,m(IA.D2)).mv('D2',30.9,1.8,m(IA[cd]));
  c.mv(s1,37.8,3.4,m(AF)).mv(s2,36.1,3.6,m(AE));
  c.tip(0,{MT:'把王拉到斜角場邊（面朝外）','H1,H2':'等看誰中灼熱','D3,D4':'到引導噴發的起點散開','*':'跟到伊弗利特旁邊'});
  c.tip(7.5,{[s1]:'你中灼熱 → 到場邊放',[s2]:'沒中灼熱 → 到伊弗利特旁邊','D3,D4':'順時針引導 4 次噴發','*':'在伊弗利特旁邊等'});
  c.tip(16.8,{[s1]:'留在原地的場邊','D3,D4':'放完回到王旁邊','*':'在王旁邊（十字突進外）等'});
  c.tip(21,{[s1]:'順時針移到下一個場邊',[s2]:'你中灼熱 → 到對面場邊','*':'在王旁邊等'});
  c.tip(30.8,{[s1]:'灼熱結束後回到大家身邊',[s2]:'別靠近分攤的人群',[cd]:'分攤點名在你身上，站到中間','*':'在王的場邊側一起分攤烈焰碎擊'});

  // —— 4 連突進 ——
  c=sc(118);
  const i=p=>rotP(tz-337.5,p),idr=d=>(d+tz-337.5+720)%360;
  const TE=[[0,-16.5],[-1.6,-14.6],[1.6,-14.6],[-2.9,-16.6],[2.9,-16.6],[-1.4,-18.4],[1.4,-18.4]];
  const OE={1:225,2:90,3:315,4:0},DEL={1:3.2,2:4.6,3:6,4:7.4},tk=sh,ot=oh;
  const names=['MT','ST','D1','D2','D3','D4',tk],spots=Object.fromEntries(names.map((u,k)=>[u,TE[k]]));
  c.mv(tk,2,2.4,i(spots[tk])).each(rotMap(tz-337.5,omit(spots,tk)),2,2.4).mv(ot,2,2.4,i([0,17.8]));
  sear(c,ot,5.5);
  // 哪一隻是覺醒的本體：①③ 時之後轉 45 度，②④ 時轉 90 度
  const real=pick([1,2,3,4]),turn=real%2?45:90,y=6.2;
  for(const n of[1,2,3,4]){const E_=OE[n],M=y+DEL[n],id='c'+n,me=n===real;
    c.obj(y-1.5,M+0.5,id,i(pol(E_,19.5)),()=>{const g=me?blueIfrit():ghostIfrit();const sp=textSprite(['','①','②','③','④'][n],'#ffd080',2.6,1.3);sp.position.y=5.4;g.add(sp);return g},{face:idr(E_+180)});
    charge(c,M-3,3,idr(E_),18,'被突進撞到',false); // 4 連突進沒有地面預兆
    c.omv(M-0.05,0.45,id,i(pol(E_+180,19.5)));
    if(me)for(const sx of[45,-45])charge(c,M,2.2,idr(E_+sx),10,'被覺醒本體的斜向突進撞到',false);}
  c.cast(y+0.2,3,'ifrit','深紅旋風');
  const go=y+DEL[1]+0.1;
  // 沿著場邊弧線移動
  const dur=real%2?2.4:3.8;
  for(let k=1;k<=3;k++){const d=turn*k/3;c.each(rotMap(tz-337.5+d,spots),go+(k-1)*dur/3,dur/3).mv(ot,go+(k-1)*dur/3,dur/3,i(pol(180+d,17.8)))}
  sear(c,ot,y+5.3);
  c.unboss(1.9,'ifrit');
  c.tip(2,{[ot]:'到第 4 隻分身對角的場邊（還帶著灼熱）','*':'到第 4 隻分身正面的場邊集合'});
  c.tip(6.4,{[ot]:'維持在大家的對角，跟著順時針移動','*':'看哪一隻冒藍火：①③ → 第 1 隻突進後順時針移 45 度，②④ → 移 90 度'});

  // —— 收尾 ——
  c=sc(134.5);
  const LA=[0,-7],GE=[75,117,159,201,243,285],s=pick(['D1','D2','D3','D4']),a2=sh,i2=oh;
  c.boss(1.3,'ifrit',[0,0],0).bmv(1.8,2.4,'ifrit',[0,-12]);
  c.mv('MT',1.5,3,[0,-16.3]).each({ST:[-2.5,-6],D1:[0,-6],D2:[2.5,-6],[a2]:[-1.3,-3.7],D3:[-2.5,-1.4],D4:[2.5,-1.4]},1.6,2.6).mv(i2,1.2,3.2,[1.3,-3.7]);
  c.badge('MT',3.5,12.7,'無敵');
  for(const t of[5.4,8.5,12.6])incinerate(c,t,'ifrit',0,'MT');
  c.cast(15.8,2.5,'ifrit','噴發');
  const ep=(w,k)=>pol(w==='D3'?180+30*k:180-30*k,w==='D3'?18:15.4);
  c.mv('D3',13,2.6,ep('D3',0)).mv('D4',13,2.6,ep('D4',0));
  for(let k=0;k<4;k++){const t=15.8+2*k;for(const w of['D3','D4']){erupt(c,t,w);if(k>0)c.mv(w,t-1.9,1.9,ep(w,k))}}
  crush(c,22.7,5.1,s,5);
  const rest=except('MT',s),far=x=>x==='D3'||x==='D4',spot=k=>add(LA,pol(GE[k],2.3));
  if(!far(s))c.mv(s,22.8,2.4,LA);
  rest.forEach((x,k)=>c.mv(x,far(x)?21.9:22.8,far(x)?5.4:2.4,spot(k)));
  if(far(s))c.mv(s,21.9,5.4,LA);
  c.tip(0,{MT:'把王拉到北邊場邊，開無敵吃烈焰焚燒','*':'到伊弗利特背後（南）'});
  c.tip(13,{D3:'從南邊往西放 4 次噴發',D4:'從南邊往東放 4 次噴發',MT:'在場邊繼續拉著王','*':'在中央等'});
  c.tip(22.6,{MT:'拉著王（不進分攤）','*':'到 A 點一起分攤烈焰碎擊'});

  // —— 擊殺後 ——
  c=sc(164.5);
  c.unboss(0,'ifrit').say(0,'伊弗利特倒下');
  const edge={D2:26.25,D3:18.75,ST:11.25,MT:3.75,D4:-3.75,H1:-11.25,H2:-18.75,D1:-26.25};
  c.each(Object.fromEntries(Object.entries(edge).map(([k,d])=>[k,pol(d,18.4)])),0.3,3.4);
  c.obj(0.6,6.6,'lbm',[0,-12],ball(0xfff080,0.5,'突破極限'));
  c.say(1.5,'泰坦要砸中央（距離衰減）→ 到場邊');
  c.boss(3,'titan',[0,0],0).aoe(1.5,1.6,{k:'c',p:[0,0],r:17},{col:0xd0a040,msg:'離泰坦落點太近'});
  c.mv('D4',5.6,1,[0,-12]);
  c.at(6.7,()=>{if(dist(at('D4'),P(0,-12))>2.2)fail('D4','沒有撿到突破極限')});
  c.tip(0,{'*':'到北邊場邊最外緣'});
  c.tip(4.6,{D4:'撿突破極限','*':'在場邊等'});
}

PHASES.p2={title:'P2 伊弗利特',len:173,segs:[[0,'登場'],[22,'焚燒'],[40,'火獄之楔'],[71,'拉到場邊'],[118,'4 連突進'],[134,'收尾']],build,
  guide:['登場：看伊弗利特從哪邊突進，跑到突進旁、炎柱之間的安全點；之後 ST 在正面，其他人在背後（MT 站 D 點）。',
    '火獄之楔：MT 把王轉向上底（兩根靠近的楔），D3・D4 在下底兩端往外側直走放噴發；中灼熱的治療到下底場邊；破楔順序反 Z（D1→①、D2→②、D3→③、D4→④）。',
    '楔之後：王拉到斜角場邊，中灼熱的人順時針在場邊移動；D3・D4 引導噴發；烈焰碎擊在王旁分攤。',
    '4 連突進：全員在第 4 隻正面集合，第 1 輪順時針移 45 度、第 2 輪移 90 度；冒藍色火的是覺醒本體，還會放斜向突進。',
    '收尾：MT 開無敵在北邊場邊吃焚燒，D3・D4 在南邊放噴發，最後在 A 點分攤。',
    '擊殺後到場邊，D4（法系）撿突破極限。']};
}
