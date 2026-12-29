// P3 歐米茄（光頭）：Hello World、小電視（固定式）。秒數以各段開始為 0
'use strict';
{
const {ROLES,PRI,P,polar,shuffle,pick,rnd,byPri,circle,half,angDiff,angOf,dist,actors:A,alive,fail,wipe,flash,inShape}=TOP;
const RED=0xff5050,BLUE=0x4a9bff;
// 估計值：範圍大小（CFG）和秒數（T）
const CFG={TOWER_POS:11,TOWER_R:4,DEF_R:8,STACK_R:8.5};
const T={HW_CAST:1,RES:[30,51,72,93],MON_CAST:2,MON:12};

// ── Hello World ──
const KIND=['def','blue','stack','rg']; // 每輪依序：大圈→遠線→分攤→近線→大圈
const KNAME={def:'大圈',blue:'遠線（藍線）',stack:'分攤',rg:'近線（紅綠線）'};
TOP.add({id:'p3a',name:'P3 Hello World',floor:'rune',end:105,
segs:[[0,'點名'],[10,'第一輪'],[41,'第二輪'],[62,'第三輪'],[83,'第四輪']],
guide:`<h3>口訣：線走內、分攤走環、大圈走外</h3>
<h3>每個人的循環：大圈 → 遠線 → 分攤 → 近線 → 大圈</h3>
<ul><li><b>大圈</b>：踩自己毒色的塔，站到目標圈外的遠側角落；之後到最近的八方點，等近線的人把毒拿走，留在原地</li>
<li><b>分攤</b>：踩自己毒色的塔，靠兩座同色塔中間的那一側；之後原地等遠線的人拿毒</li>
<li><b>遠線</b>：場中兩人靠近；穿過分攤的人拿毒，再分開拉斷線</li>
<li><b>近線</b>：場中偏大圈塔那側、不要進塔、兩人分開；拿大圈的毒，再靠近拉斷線</li>
<li>第四輪：近線到分攤那側一起拉斷</li></ul>`,
setup(s){
  s.boss('omega','final','歐米茄',{x:0,z:0,face:180});
  const o=shuffle(ROLES),init={};o.forEach((r,i)=>init[r]=i>>1);
  const kindAt=(r,k)=>KIND[(init[r]+k)%4];
  const who=(kd,k)=>byPri(ROLES.filter(r=>kindAt(r,k)===kd));
  const defRed=rnd(2)===1,defC=defRed?'red':'blue',stC=defRed?'blue':'red',CN={red:'紅',blue:'藍'},COL={red:RED,blue:BLUE},ROT={red:'bug_underflow',blue:'bug_performance'};
  s.info.push(`大圈是${CN[defC]}毒、分攤是${CN[stC]}毒`);
  ROLES.forEach((r,i)=>{s.move(r,0,polar(i*45,3));s.tip(r,0,'看自己的點名')});
  s.cast(T.HW_CAST,5,'omega','Hello, World');
  const RES=T.RES;
  RES.forEach((R,k)=>{
    const t0=k?RES[k-1]+11.5:6,t1=R+10.5;
    const xm=rnd(4)*90,ym=xm+180; // 大圈塔那一側、分攤塔那一側的中心方向
    const X=[polar(xm-45,CFG.TOWER_POS),polar(xm+45,CFG.TOWER_POS)],Y=[polar(ym-45,CFG.TOWER_POS),polar(ym+45,CFG.TOWER_POS)];
    for(const p of X)s.tele(t0,R,circle(p,CFG.TOWER_R),COL[defC],0.3);for(const p of Y)s.tele(t0,R,circle(p,CFG.TOWER_R),COL[stC],0.3);
    const D=who('def',k),B=who('blue',k),S=who('stack',k),G=who('rg',k);
    for(const kd of KIND)for(const r of who(kd,k)){// 線：先掛代碼異味，結算後換成回歸方程；大圈＝上溢、分攤＝同步、紅毒＝下溢、藍毒＝性能
      if(kd==='def')s.deb(r,t0,R,'bug_overflow');else if(kd==='stack')s.deb(r,t0,R,'bug_sync');
      else{const d=kd==='blue'?'far':'near';s.deb(r,t0,R,'smell_'+d);s.deb(r,R,R+9,'regress_'+d)}s.tip(r,t0,`第 ${k+1} 輪：${KNAME[kd]}`)}
    D.forEach(r=>{s.deb(r,t0,R+4,ROT[defC])});
    S.forEach(r=>{s.deb(r,t0,R+5,ROT[stC])});
    // 本地座標：u＝往大圈塔那側、v＝與它垂直
    const L=(u,v)=>{const f=polar(xm,1),g=polar(xm+90,1);return P(f.x*u+g.x*v,f.z*u+g.z*v)};
    const dSpot=[polar(xm-55,14),polar(xm+55,14)],sSpot=[L(-7.8,-3.9),L(-7.8,3.9)];
    D.forEach((r,i)=>{s.move(r,t0,dSpot[i]);s.tip(r,t0,`大圈：踩${CN[defC]}塔，站外側角落`);
      s.move(r,R+0.5,polar(xm+(i?45:-45),14));s.tip(r,R+0.3,'到最近的八方點，等人拿毒')});
    S.forEach((r,i)=>{ // v 小的對 ym+45 那一側
      const p=sSpot[i];s.move(r,t0,p);s.tip(r,t0,`分攤：踩${CN[stC]}塔，靠兩塔中間`);s.tip(r,R+0.3,'原地等遠線拿毒')});
    B.forEach((r,i)=>{s.move(r,t0,L(0,i?0.9:-0.9));s.tip(r,t0,'遠線：場中兩人靠近');
      s.move(r,R+0.8,L(-6,i?2.5:-2.5));s.move(r,R+3,sSpot[i]);s.tip(r,R+0.5,'穿過分攤的人拿毒');
      s.move(r,R+5.6,L(-7,i?17:-17));s.tip(r,R+5.6,'分開，拉斷藍線')});
    G.forEach((r,i)=>{s.move(r,t0,L(1,i?5:-5));s.tip(r,t0,'近線：偏大圈塔那側、不要進塔、兩人分開');
      if(k<3){s.move(r,R+1,polar(xm+(i?45:-45),12.8));s.tip(r,R+0.5,'去拿大圈的毒');s.move(r,R+6,L(9,0));s.tip(r,R+6,'靠近隊友，拉斷紅綠線')}
      else{s.move(r,R+5,L(-4,0));s.tip(r,R+0.5,'到分攤那側，一起拉斷')}});
    s.tether(t0,R+9,B[0],B[1],0x4a9bff);s.tether(t0,R+9,G[0],G[1],0x9fe04a);
    s.at(R,()=>{
      const check=(towers,team,label)=>{towers.forEach(p=>{const x=circle(p,CFG.TOWER_R);flash(x,0x60c8ff,0.6,0.35);if(!team.some(r=>!TOP.S.dead[r]&&inShape(A[r],x)))wipe(`第 ${k+1} 輪有${label}塔沒人踩 → 全滅`)});
        for(const r of alive())if(!team.includes(r)&&towers.some(p=>inShape(A[r],circle(p,CFG.TOWER_R))))fail(r,`踩了不是自己顏色的塔`)};
      check(X,D,CN[defC]);check(Y,S,CN[stC]);
      for(const h of D){if(TOP.S.dead[h])continue;const x=circle(A[h],CFG.DEF_R);flash(x,0xff7030,0.7,0.35);for(const r of alive())if(r!==h&&inShape(A[r],x))fail(r,`被 ${h} 的大圈炸到`)}
      for(const h of S){if(TOP.S.dead[h])continue;const x=circle(A[h],CFG.STACK_R);flash(x,0xffb020,0.6,0.25);const inn=alive().filter(r=>inShape(A[r],x));
        if(inn.length<2)fail(h,'分攤只有一個人');inn.filter(r=>D.includes(r)).forEach(r=>fail(r,'大圈不能進分攤'))}
      if(!TOP.S.dead[B[0]]&&!TOP.S.dead[B[1]]&&dist(A[B[0]],A[B[1]])>12)B.forEach(r=>fail(r,'藍線提早拉斷'));
      if(!TOP.S.dead[G[0]]&&!TOP.S.dead[G[1]]&&dist(A[G[0]],A[G[1]])<6)G.forEach(r=>fail(r,'紅綠線提早拉斷'));
    });
    if(k<3)s.at(R+4,()=>{const used=[];for(const g of G){if(TOP.S.dead[g])continue;const d=D.find(d=>!used.includes(d)&&dist(A[g],A[d])<2.5);if(d)used.push(d);else fail(g,'沒有拿到大圈的毒')}});
    s.at(R+5,()=>{const used=[];for(const b of B){if(TOP.S.dead[b])continue;const h=S.find(h=>!used.includes(h)&&dist(A[b],A[h])<2.5);if(h)used.push(h);else fail(b,'沒有拿到分攤的毒')}});
    s.at(R+9,()=>{
      if(alive().includes(B[0])&&alive().includes(B[1])&&dist(A[B[0]],A[B[1]])<20)B.forEach(r=>fail(r,'藍線沒拉斷'));
      if(alive().includes(G[0])&&alive().includes(G[1])&&dist(A[G[0]],A[G[1]])>3.5)G.forEach(r=>fail(r,'紅綠線沒拉斷'))});
  });
}});

// ── 小電視（固定式） ──
// 王砍西（安全在東）時的站位；王砍東時另一組
const MON={w:[[5.4,-15.3],[-13.3,-5.8],[-13.4,4.6]],e:[[-5.8,-15.5],[-13.1,-5.8],[-13.1,4.6]]};
const NONE={w:[[1.6,-8.9],[8.7,0],[16.6,0],[1.6,8.6],[1.6,16.6]],e:[[-1.2,-8.9],[8.9,0],[17,0],[-1.2,8.6],[-1.2,16.5]]};
TOP.add({id:'p3b',name:'P3 小電視',floor:'rune',end:17,
segs:[[0,'排隊'],[2,'波動砲']],
guide:`<h3>排隊</h3><ul><li>沒被點名的五人由 4 點往 3 點照優先級排（1～5 號）</li><li>被點小電視的三人照優先級是 1～3 號</li></ul>
<h3>就位</h3><ul><li>看王砍哪一邊，照號碼到固定位置</li><li>小電視 1：安全側遠端，螢幕朝場外</li><li>小電視 2、3：固定在左（西）半場；2 號螢幕朝北、3 號朝南</li>
<li>沒點名 2、3：固定在右（東）半場</li></ul>
<p>頭上的標記表示你的螢幕在左側或右側，要轉到正確的面向（移動方向就是面向）。</p>`,
setup(s){
  s.boss('omega','final','歐米茄',{x:0,z:0,face:180});
  const o=shuffle(ROLES),mon=byPri(o.slice(0,3)),none=byPri(o.slice(3));
  const hitW=rnd(2)===1,side=hitW?'w':'e',out=hitW?90:270;
  const dirs=[out,0,180],lr={};
  mon.forEach(r=>{lr[r]=pick(['L','R']);s.deb(r,T.MON_CAST,T.MON,lr[r]==='R'?'右':'左','#1f9ab0');s.head(r,T.MON_CAST,T.MON,'mon'+lr[r])});
  s.info.push(`王砍${hitW?'西':'東'}；小電視 ${mon.join('、')}`);
  none.forEach((r,i)=>{const p=P(-10.3,-10+i*5);s.move(r,0,p);s.tip(r,0,`沒點名 ${i+1} 號：排隊`)});
  mon.forEach((r,i)=>{s.move(r,0,P(-5,-4+i*4));s.tip(r,0,'看自己有沒有小電視')});
  s.cast(T.MON_CAST,T.MON-T.MON_CAST,'omega',`探測式波動砲（${hitW?'左':'右'}側螢幕）`);
  const zone=half(P(0,0),hitW?270:90);s.tele(T.MON_CAST,T.MON,zone,0x40c0ff,0.12);
  mon.forEach((r,i)=>{const [x,z]=MON[side][i],face=(dirs[i]+(lr[r]==='R'?-90:90)+360)%360;
    s.move(r,3,P(x,z),face);s.tip(r,3,`小電視 ${i+1} 號：螢幕朝${{0:'北',90:'東',180:'南',270:'西'}[dirs[i]]}（面向${{0:'北',90:'東',180:'南',270:'西'}[face]}）`)});
  none.forEach((r,i)=>{const [x,z]=NONE[side][i];s.move(r,3,P(x,z));s.tip(r,3,`沒點名 ${i+1} 號：王砍${hitW?'西':'東'}的位置`)});
  s.at(T.MON,()=>{
    const hits={};for(const r of ROLES)hits[r]=[];
    const add=(z,name,except)=>{flash(z,0x40c0ff,0.8,0.2);for(const r of alive())if(r!==except&&inShape(A[r],z))hits[r].push(name)};
    add(zone,'王');
    mon.forEach(m=>{if(TOP.S.dead[m])return;const d=(A[m].face+(lr[m]==='R'?90:-90)+360)%360,i=mon.indexOf(m);
      if(angDiff(d,dirs[i])>45)fail(m,'螢幕面向錯誤');add(half(A[m],d),m,m)});
    for(const r of alive())if(hits[r].length!==1)fail(r,hits[r].length?`被 ${hits[r].join('、')} 的波動砲重疊打到`:'沒有分到任何一道波動砲');
  });
}});
}
