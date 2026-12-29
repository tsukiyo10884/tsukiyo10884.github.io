// P1 歐米茄（甲蟲）：循環程式 → 全能之主（火追）→ 擴散波動砲／波動砲P。秒數以開打（進仇恨）為 0
'use strict';
{
const {ROLES,PRI,P,polar,shuffle,pick,rnd,byPri,circle,ring,cone,rect,angDiff,dirTo,dist,actors:A,alive,fail,wipe,flash,inShape}=TOP;
const NUM=['I','II','III','IV'],LINE=['line1','line2','line3','line4'];
// 估計值：範圍大小（CFG）和秒數（T）
const CFG={TOWER_POS:13,TOWER_R:3,TETHER_AOE:8,FLAME_HALF:30,FLAME_STEP:30,GROUP_R:9,LINE_W:5,MISSILE_R:3.5,PUDDLE_R:4,BUSTER_HALF:18,CANNON_W:3};
const T={LOOP_CAST:11,BLASTER_CAST:21,DEBUFF:13.1,RES:[29.1,38.1,47.1,56.1],PANTO_CAST:64.2,PANTO_DEBUFF:69.2,MISSILE:[81.3,87.3,93.3,99.3],
  FLAME:75.3,FLAME_GAP:2.2,PUDDLE_FROM:76,PUDDLE_TO:96,PUDDLE_GAP:2,PUDDLE_FUSE:3,CANNON_CAST:103,CANNON:[108,110.1,112.2,114.3,116.4]};
TOP.add({id:'p1',name:'P1 循環程式・全能之主',floor:'hex',end:119,
segs:[[0,'循環程式'],[62,'全能之主'],[101,'波動砲']],
guide:`<h3>全場優先級（高→低）</h3><ul><li>H1、MT、ST、D1、D2、D3、D4、H2</li></ul>
<h3>循環程式（接線踩塔）</h3><ul><li>麻將 1～4 各兩人。第 N 輪由 N 號踩塔；接線順序是 3、4、1、2 號</li><li>兩座塔、兩條線都從 A 點開始順時針數：優先級高的拿第一個，低的拿第二個</li><li>線拉到沒有塔的正點場邊；沒事的人留在場中</li></ul>
<h3>全能之主（火追）</h3><ul><li>高優先級一組、低優先級一組，站在兩片扇形火之間、轉向的前方，讓火在後面追</li><li>扇形沒完全蓋住 A、C：高上低下；完全蓋住 A、C：高左低右</li><li>全員沿王的周圍往前走放黃圈</li><li>被導彈點名（麻將輪到自己）：從內側超到隊伍前方，在外圈吃導彈，再從外側回隊</li><li>其他三人分攤直線波動砲（點在麻將比這輪多 2 號的人身上：第 1 輪是 3 號）</li></ul>
<h3>波動砲</h3><ul><li>扇形打最遠的兩人，約 2 秒一次、共五次：MT、ST 疊在 A 點外圍（比所有人遠）開無敵吃；第一下同時有三名非坦被點直線</li><li>D3 正西、D4 正東、H1 西南西、H2 東南東、D1 西南南、D2 東南南</li></ul>`,
setup(s){
  const boss=s.boss('omega','beetle','歐米茄');
  const home=r=>polar(ROLES.indexOf(r)*45,3.2);
  s.move('all',0,home);ROLES.forEach(r=>s.move(r,0,home(r)));
  // ── 循環程式 ──
  s.cast(T.LOOP_CAST,4,'omega','循環程式');s.cast(T.BLASTER_CAST,8,'omega','衝擊波');
  const order=shuffle(ROLES),num={};order.forEach((r,i)=>num[r]=i>>1);
  const pairOf=k=>byPri(ROLES.filter(r=>num[r]===k));
  const RES=T.RES;
  for(const r of ROLES){s.deb(r,T.DEBUFF,RES[num[r]],LINE[num[r]]);s.deb(r,T.DEBUFF,RES[num[r]],'looper')}
  s.info.push(`循環程式麻將 ${[0,1,2,3].map(k=>pairOf(k).join('／')).join('、')}`);
  s.tip('all',0,'場中待命');
  const off=pick([-7,7]); // 塔在正點左右偏一點
  RES.forEach((t,k)=>{
    const cards=shuffle([0,1,2,3]),towers=cards.slice(0,2).sort(),free=cards.slice(2).sort(),prev=k?RES[k-1]+0.4:18;
    const tPos=towers.map(c=>polar(c*90+off,CFG.TOWER_POS)),ePos=free.map(c=>polar(c*90,18.5));
    tPos.forEach(p=>{s.tele(prev,t,circle(p,CFG.TOWER_R),0x60c8ff,0.35)});
    const takers=pairOf(k),teth=pairOf((k+2)%4),others=ROLES.filter(r=>!takers.includes(r)&&!teth.includes(r));
    const hold=shuffle(others).slice(0,2);
    takers.forEach((r,i)=>{s.move(r,prev,tPos[i]);s.tip(r,prev,`第 ${k+1} 輪：踩塔（從 A 順時針第 ${i+1} 座）`)});
    teth.forEach((r,i)=>{ // 先走到線上接線，再拉到場邊
      s.move(r,prev,()=>{const h=A[hold[i]];return hold[i]===r?ePos[i]:P(h.x,h.z)});
      s.tip(r,prev,`第 ${k+1} 輪：接線，拉到沒有塔的場邊（從 A 順時針第 ${i+1} 個）`)});
    others.forEach(r=>{s.move(r,prev,polar(PRI.indexOf(r)*45,2.5));s.tip(r,prev,`第 ${k+1} 輪：留在場中`)});
    for(const i of[0,1])s.tether(prev,t,boss,()=>hold[i],0xffd35a);
    // 穿過線就會搶走：只有該接線的人和玩家會搶
    for(let q=prev+0.3;q<t-0.2;q+=0.1)s.at(q,()=>{for(const i of[0,1]){const h=A[hold[i]];
      for(const r of TOP.auto()?[teth[i]]:[teth[i],TOP.myRole]){if(!alive().includes(r)||hold.includes(r))continue;
        const a=A[r],l2=h.x*h.x+h.z*h.z||1,u=Math.max(0,Math.min(1,(a.x*h.x+a.z*h.z)/l2));
        if(dist(a,h)<1.5||(u*Math.sqrt(l2)>3&&Math.hypot(a.x-h.x*u,a.z-h.z*u)<1)){hold[i]=r;break}}}});
    s.at(t,()=>{
      tPos.forEach((p,i)=>{const x=circle(p,CFG.TOWER_R);flash(x,0x60c8ff);const inn=alive().filter(r=>inShape(A[r],x));
        if(!inn.some(r=>takers.includes(r)))wipe(`第 ${k+1} 輪有塔沒人踩（${takers[i]}） → 全滅`);
        inn.filter(r=>!takers.includes(r)).forEach(r=>fail(r,'踩了不是自己的塔'))});
      for(const i of[0,1]){const h=hold[i],x=circle(A[h],CFG.TETHER_AOE);flash(x,0xffa530);
        if(!teth.includes(h))fail(h,`第 ${k+1} 輪的線在你身上（該接線的是 ${teth.join('、')}）`);
        for(const r of alive())if(r!==h&&inShape(A[r],x))fail(r,`被 ${h} 的衝擊波炸到`)}
      if(hold[0]===hold[1])wipe('兩條線在同一人身上 → 全滅')});
  });
  // ── 全能之主 ──
  s.cast(T.PANTO_CAST,5,'omega','全能之主');s.move('all',57,0);ROLES.forEach(r=>{s.move(r,57,polar(ROLES.indexOf(r)*45,3));s.tip(r,57,'場中集合，等麻將')});
  const o2=shuffle(ROLES),n2={};o2.forEach((r,i)=>n2[r]=i>>1);
  const RES2=T.MISSILE;
  const hi=[0,1,2,3].map(k=>byPri(ROLES.filter(r=>n2[r]===k))[0]),lo=[0,1,2,3].map(k=>byPri(ROLES.filter(r=>n2[r]===k))[1]);
  for(const r of ROLES){s.deb(r,T.PANTO_DEBUFF,RES2[n2[r]],LINE[n2[r]]);s.deb(r,T.PANTO_DEBUFF,RES2[n2[r]],'missile');s.deb(r,T.PANTO_DEBUFF,RES2[(n2[r]+2)%4],'kyrios_cannon')}
  const alpha=rnd(6)*30,dir=pick([1,-1]),step=CFG.FLAME_STEP,T0=T.FLAME,DT=T.FLAME_GAP;
  const g1=(alpha+90+360)%360,g2=(g1+180)%360;
  const nearN=a=>angDiff(a,0)+(a>180?-0.5:0);
  const gHi=nearN(g1)<=nearN(g2)?g1:g2;
  const theta=(high,t)=>(high?gHi:gHi+180)+dir*step*Math.max(0,(t-T0)/DT);
  s.info.push(`扇形火起始 ${alpha}°、${dir>0?'順':'逆'}時針`);
  for(let i=0;i<12;i++){const t=T0+i*DT;
    for(const k of[0,180]){const c=cone(P(0,0),alpha+k+dir*step*i,CFG.FLAME_HALF,20);s.tele(i?t-DT:73.3,t,c,0xff5020,i?0.12:0.3);s.hit(t,c,'被火炎放射燒到')}}
  s.cast(T0,12*DT,'omega','火炎放射');
  for(const r of ROLES){const high=hi.includes(r),k=n2[r];
    const off={x:(ROLES.indexOf(r)%2-0.5)*0.9,z:((ROLES.indexOf(r)>>1)%2-0.5)*0.9};
    const grp=()=>{const p=polar(theta(high,TOP.S.t),CFG.GROUP_R);return P(p.x+off.x,p.z+off.z)};
    s.tip(r,69.2,`麻將 ${NUM[k]}・${high?'高':'低'}優先級組`);
    s.move(r,73.3,grp);s.tip(r,73.3,'到兩片火之間、轉向前方；跟著隊伍往前走放黃圈');
    // 內出外回：先切內側超到隊伍前方，在外圈吃導彈，等隊伍走到再回去
    s.move(r,RES2[k]-4.3,()=>polar(theta(high,TOP.S.t)+dir*25,3.5));
    s.tip(r,RES2[k]-4.3,'導彈：從內側超到隊伍前方、外圈');
    s.move(r,RES2[k]-3.2,()=>polar(theta(high,TOP.S.t)+dir*24,15));
    s.move(r,RES2[k]+0.3,()=>polar(theta(high,TOP.S.t)+dir*6,14));
    s.move(r,RES2[k]+2.6,grp);s.tip(r,RES2[k]+0.2,'從外側回隊伍，繼續往前走');
  }
  RES2.forEach((t,k)=>{const missile=[hi[k],lo[k]];
    s.at(t,()=>{
      for(const high of[true,false]){// 波動砲點的是麻將差 2 的那組，高低兩隊各一條
        const own=(high?hi:lo)[(k+2)%4],h=TOP.S.dead[own]?byPri((high?hi:lo).filter(r=>n2[r]!==k&&!TOP.S.dead[r]))[0]:own;if(!h)continue;
        const x=rect(P(0,0),dirTo(P(0,0),A[h]),CFG.LINE_W,20);flash(x,0x70c0ff);
        const inn=alive().filter(r=>inShape(A[r],x));
        if(inn.length<3)inn.forEach(r=>fail(r,`波動砲分攤只有 ${inn.length} 人（要三人）`));
        inn.filter(r=>missile.includes(r)).forEach(r=>fail(r,'被點導彈的人不能進分攤'))}
      for(const m of missile){if(TOP.S.dead[m])continue;const x=circle(A[m],CFG.MISSILE_R);flash(x,0xff7030);for(const r of alive())if(r!==m&&inShape(A[r],x))fail(r,`被 ${m} 的導彈炸到`)}})});
  // 黃圈：每 2 秒在每個人腳下放一個，3 秒後爆
  for(let t=T.PUDDLE_FROM;t<=T.PUDDLE_TO;t+=T.PUDDLE_GAP)s.at(t,()=>{const list=alive().map(r=>({...circle(A[r],CFG.PUDDLE_R)}));
    for(const c of list)TOP.S.teleList.push({t0:t,t1:t+T.PUDDLE_FUSE,shape:c,color:0xffd030,op:0.22,mesh:null});
    s.at(t+T.PUDDLE_FUSE,()=>{for(const c of list){flash(c,0xffb020,0.4,0.3);for(const r of alive())if(inShape(A[r],c,-0.3))fail(r,'站在黃圈裡沒走開')}})});
  // ── 擴散波動砲／波動砲P ──
  const SPOT={MT:0,ST:0,D3:270,D4:90,H1:250,H2:110,D1:205,D2:155};
  for(const r of ROLES){const tank=r==='MT'||r==='ST';s.move(r,102.2,polar(SPOT[r],tank?17:11));s.tip(r,102.2,tank?'到 A 點開無敵吃死刑':'到自己的八方位置分散')}
  s.cast(T.CANNON_CAST,5,'omega','擴散波動砲P');
  // 第一下：三名非坦直線；每一下：最遠兩人吃大扇形
  const lined=shuffle(ROLES.filter(r=>r!=='MT'&&r!=='ST')).slice(0,3);
  T.CANNON.forEach((t,k)=>s.at(t,()=>{
    const far=alive().sort((a,b)=>Math.hypot(A[b].x,A[b].z)-Math.hypot(A[a].x,A[a].z)).slice(0,2);
    for(const h of far){if(h!=='MT'&&h!=='ST')fail(h,'你比坦克遠，吃到擴散波動砲');
      const c=cone(P(0,0),dirTo(P(0,0),A[h]),CFG.BUSTER_HALF,30);flash(c,0xff4040);for(const r of alive())if(r!=='MT'&&r!=='ST'&&!far.includes(r)&&inShape(A[r],c))fail(r,'吃到坦克死刑')}
    if(!k)for(const h of lined){if(TOP.S.dead[h])continue;const x=rect(P(0,0),dirTo(P(0,0),A[h]),CFG.CANNON_W,30);flash(x,0x70c0ff,0.6,0.35);
      for(const r of alive())if(r!==h&&r!=='MT'&&r!=='ST'&&inShape(A[r],x))fail(r,`和 ${h} 的波動砲重疊`)}}));
}});
}
