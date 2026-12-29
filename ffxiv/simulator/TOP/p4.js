// P4 藍屏：波動砲八方＋分攤 ×3、波動砲擴散圓環。秒數以本階段開始為 0
'use strict';
{
const {ROLES,PRI,P,polar,shuffle,pick,circle,ring,rect,angDiff,dirTo,actors:A,alive,fail,flash,inShape}=TOP;
// 估計值：範圍大小（CFG）和秒數（T）
const CFG={RINGS:[8,12,16,22],PROTEAN_W:3,STACK_W:4};
const T={ROUNDS:[[6.4,11.7],[16.5,21.6],[26.6,31.7]],RINGS:[14.4,31.6],RING_GAP:[0,2,4,6.1]};
TOP.add({id:'p4',name:'P4 波動砲・限制器解除',floor:'rune',end:39,
segs:[[0,'第一輪'],[14,'第二輪'],[24,'第三輪']],
guide:`<h3>八方站位（面向 A）</h3><ul><li>MT 西北、ST 東北、D3 西、D4 東、H1 西南西、H2 東南東、D1 西南、D2 東南</li></ul>
<h3>分攤</h3><ul><li>左分攤（C 左）：MT、D3、H1、D1；右分攤（C 右）：ST、D4、H2、D2</li>
<li>兩個分攤在同一邊：靠下（靠南）的那位和另一邊的 D1／D2 交換</li>
<li>八方波動砲會記住位置，第二下打在原位：打完第一下就去分攤</li></ul>
<h3>擴散圓環</h3><ul><li>第一圈邊緣＝王的目標圈；先站外側，炸完往內踩</li></ul>`,
setup(s){
  s.boss('omega','final','歐米茄',{x:0,z:0,face:180});
  const ANG={MT:315,ST:45,D3:280,D4:80,H1:255,H2:105,D1:230,D2:130};
  const LEFT=['MT','D3','H1','D1'],RIGHT=['ST','D4','H2','D2'];
  const R=CFG.RINGS,rings=t=>[circle(P(0,0),R[0]),ring(R[0],R[1]),ring(R[1],R[2]),ring(R[2],R[3])].map((z,i)=>[t+T.RING_GAP[i],z]);
  for(const [t,z] of T.RINGS.flatMap(rings)){s.tele(t-1.5,t,z,0x60b0ff,0.18);s.hit(t,z,'被擴散圓環打到',{color:0x60b0ff})}
  // 跟著圓環走：炸之前站中圈，內圈炸完踩進去
  const rad=()=>{const t=TOP.S.t;return (t>14.5&&t<23)||(t>31.7)?6.8:(t>12&&t<=14.5)||(t>29&&t<=31.7)?9.5:10};
  ROLES.forEach(r=>{s.move(r,0,()=>polar(ANG[r],rad()));s.tip(r,0,'站到自己的八方位置')});
  T.ROUNDS.forEach(([a,b],k)=>{
    let rec=[],stackers=[pick(LEFT),pick(RIGHT)];
    if(Math.random()<0.5){const side=pick([LEFT,RIGHT]);stackers=shuffle(side).slice(0,2)}
    const group={};ROLES.forEach(r=>group[r]=LEFT.includes(r)?0:1);
    const same=group[stackers[0]]===group[stackers[1]];
    if(same){const low=angDiff(ANG[stackers[0]],180)<angDiff(ANG[stackers[1]],180)?stackers[0]:stackers[1];
      const g=group[low],other=g?'D1':'D2';group[low]=1-g;group[other]=g}
    const stackAt=r=>polar(group[r]?160:200,Math.min(rad(),10)+ (ROLES.indexOf(r)%2)*0.6);
    s.cast(a-4,4,'omega','波動砲');
    s.at(a,()=>{rec=alive().map(r=>dirTo(P(0,0),A[r]));
      for(const h of alive()){const x=rect(P(0,0),dirTo(P(0,0),A[h]),CFG.PROTEAN_W,24);flash(x,0x70c0ff,0.5,0.3);for(const r of alive())if(r!==h&&inShape(A[r],x))fail(r,`和 ${h} 的波動砲重疊`)}});
    for(const r of stackers)s.head(r,a-1,b,'stack');
    s.tele(a,b,{t:'circle',x:0,z:0,r:0.1},0x70c0ff,0.01);
    s.at(a+0.1,()=>{for(const d of rec)TOP.S.teleList.push({t0:a+0.1,t1:b,shape:rect(P(0,0),d,CFG.PROTEAN_W,24),color:0x3080ff,op:0.18,mesh:null})});
    for(const r of ROLES){s.move(r,a+0.3,()=>stackAt(r));s.tip(r,a+0.3,`第 ${k+1} 輪分攤：${group[r]?'右':'左'}邊${same&&stackers.length&&group[r]!==(LEFT.includes(r)?0:1)?'（換邊）':''}`);
      s.move(r,b+0.4,()=>polar(ANG[r],rad()));s.tip(r,b+0.4,'回八方位置')}
    s.at(b,()=>{for(const d of rec){const x=rect(P(0,0),d,CFG.PROTEAN_W,24);flash(x,0x70c0ff,0.5,0.25);for(const r of alive())if(inShape(A[r],x,-0.2))fail(r,'沒有離開八方波動砲的原位')}
      const lines=stackers.filter(h=>!TOP.S.dead[h]).map(h=>[h,rect(P(0,0),dirTo(P(0,0),A[h]),CFG.STACK_W,24)]);
      for(const [h,x] of lines){flash(x,0xffb020,0.6,0.35);const inn=alive().filter(r=>inShape(A[r],x));if(inn.length<4)inn.forEach(r=>fail(r,`分攤只有 ${inn.length} 人（要四人）`))}
      for(const r of alive())if(lines.filter(([,x])=>inShape(A[r],x)).length>1)fail(r,'吃到兩個分攤')});
  });
}});
}
