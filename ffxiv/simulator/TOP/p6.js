// P6 阿爾法歐米茄：宇宙天箭、龍炎、波動砲限制解除、流星。秒數以本階段開始為 0
'use strict';
{
const {ROLES,PRI,P,polar,shuffle,pick,rnd,byPri,circle,cone,rect,dirTo,dist,actors:A,alive,fail,flash,inShape,safe}=TOP;
// 估計值：範圍大小（CFG）和秒數（T）
const CFG={ARROW_W:5,PROTEAN_W:3,ARROW_STEP:5,BUSTER_R:7,DIVE_STACK_R:5,PUDDLE_R:3.5,LINE_W:6,METEOR_R:9};
const T={MEMORY:8,ARROWS:[22,99],ARROW_GAP:2.2,DIVES:[38,151],LIMIT:[50,126],PUDDLE_GAP:1.9,CANNON:[72,109],METEOR_CAST:169,METEOR:179,
  MAGIC:[208,224],MAGIC_LEN:6,MAGIC_LB:3};
TOP.add({id:'p6',name:'P6 阿爾法歐米茄',floor:'star',end:233,
segs:[[0,'宇宙記憶'],[14,'天箭'],[31,'龍炎'],[47,'限制解除'],[70,'波動砲'],[92,'天箭二'],[108,'波動砲二'],[124,'限制解除二'],[144,'龍炎二'],[165,'流星'],[200,'魔數']],
guide:`<h3>宇宙天箭</h3><ul><li>兩種：先十字後外圈、先外圈後十字；看預兆往下一波炸過的地方走</li><li>第一次：全隊在 3 點標附近一起跑，MT 在王面前</li><li>第二次：坦補正點、DPS 斜角</li></ul>
<h3>宇宙龍炎</h3><ul><li>最近兩人吃死刑、最遠的人分攤：MT／ST 站前面，其他人集合在遠處</li><li>第二次：兩坦面向王，MT 往左、ST 往右拉開</li></ul>
<h3>波動砲：限制解除（兩次）</h3><ul><li>集合後沿場邊跑圈，放六次圈</li></ul>
<h3>波動砲（兩次）</h3><ul><li>八方分散（先四人、約 2 秒後另外四人各吃一條直線），再到 C 分攤一次（坦在前）</li></ul>
<h3>宇宙流星</h3><ul><li>D3 北、D4 東北、ST 東、D2 東南、D1 西南、H1 西、MT 西北、H2 場中</li></ul>
<h3>魔數（兩次）</h3><ul><li>高傷害全場攻擊，並附加 6 秒的「魔數」；時間到沒解除就倒地</li><li>用補師三段 Limit Break 解除：第一次 H1、第二次 H2（模擬器由電腦處理，不用按）</li></ul>
<p style="color:#ffb0a0">本段沒做：限制解除時的旋轉地火、最後的狂暴。</p>`,
setup(s){
  s.boss('a','alpha','阿爾法歐米茄',{x:0,z:0,face:180});
  s.cast(2,6,'a','宇宙記憶');s.at(T.MEMORY,()=>flash(circle(P(0,0),20),0x8080ff,0.9,0.25));
  ROLES.forEach((r,i)=>{s.move(r,0,polar(i*45,6));s.tip(r,0,'全場傷害')});
  // ── 宇宙天箭：直橫兩個方向的直線，一波一波往外（或往內） ──
  const band=off=>{const out=[];for(const k of off?[-off,off]:[0])out.push(rect(P(k,0),0,CFG.ARROW_W,24,24),rect(P(0,k),90,CFG.ARROW_W,24,24));return out};
  const arrows=(t,startPos,tipText)=>{
    const inner=rnd(2)===1,order=(inner?[0,1,2,3]:[3,2,1,0]).map(i=>i*CFG.ARROW_STEP),waves=order.map(band);
    s.info.push(`天箭：${inner?'先十字後外圈':'先外圈後十字'}`);
    s.cast(t-6,6,'a','宇宙天箭');
    waves.forEach((w,i)=>{const at=t+i*T.ARROW_GAP;for(const z of w){s.tele(i?at-T.ARROW_GAP:t-4,at,z,i?0x60b0ff:0xff8a20,i?0.12:0.25);s.hit(at,z,'被宇宙天箭打到',{color:0x60b0ff})}});
    for(const r of ROLES){let p=safe([...waves[0]],startPos(r),{margin:0.5,maxR:18.5});
      s.move(r,t-5,p);s.tip(r,t-5,tipText(r));
      for(let i=1;i<waves.length;i++){const prev=p;p=safe(waves[i],prev,{margin:0.4,maxR:18.5});s.move(r,t+(i-1)*T.ARROW_GAP+0.1,p)}}
  };
  const near3=r=>{const i=ROLES.indexOf(r);return r==='MT'?P(-3,-3):P(-9+(i%3),8+(i>>2))};
  arrows(T.ARROWS[0],near3,r=>r==='MT'?'MT 在王面前閃天箭':'全隊在 3 點標附近一起跑');
  // ── 宇宙龍炎 ──
  const dive=(t,second)=>{
    s.cast(t-5,5,'a','宇宙龍炎');
    const front=second?{MT:polar(285,9),ST:polar(75,9)}:{MT:polar(300,6),ST:polar(60,6)};
    for(const r of ROLES){const i=ROLES.indexOf(r),p=front[r]||P(((i%3)-1)*0.9,13+(i/3|0)*0.6);
      s.move(r,t-5,p);s.tip(r,t-5,front[r]?(second?`龍炎：面向王往${r==='MT'?'左':'右'}拉開吃死刑`:'龍炎：站王面前吃死刑'):'龍炎：集合在遠處分攤')}
    s.at(t,()=>{const list=alive().sort((a,b)=>Math.hypot(A[a].x,A[a].z)-Math.hypot(A[b].x,A[b].z)),two=list.slice(0,2),last=list[list.length-1];
      for(const h of two){if(h!=='MT'&&h!=='ST')fail(h,'死刑打到非坦克');const x=circle(A[h],CFG.BUSTER_R);flash(x,0xff4040);for(const r of alive())if(r!==h&&inShape(A[r],x))fail(r,`被 ${h} 的死刑波及`)}
      const x=circle(A[last],CFG.DIVE_STACK_R);flash(x,0xffb020);const inn=alive().filter(r=>inShape(A[r],x));if(inn.length<5)inn.forEach(r=>fail(r,`分攤只有 ${inn.length} 人`))});
  };
  dive(T.DIVES[0],false);
  // ── 波動砲：限制解除（兩次）：集合放圈、沿場邊跑 ──
  const unlimited=c=>{
    s.cast(c,7,'a','波動砲：限制解除');
    ROLES.forEach((r,i)=>{const run=()=>polar(180+(TOP.S.t-(c+7))*17,13+((i%2)-0.5));s.move(r,c+4,run);s.tip(r,c+4,'集合放圈，沿場邊一起跑')});
    for(let k=0;k<6;k++){const t=c+8+k*T.PUDDLE_GAP;s.at(t,()=>{const list=alive().map(r=>({...circle(A[r],CFG.PUDDLE_R)}));
      for(const x of list)TOP.S.teleList.push({t0:t,t1:t+2.6,shape:x,color:0xffd030,op:0.2,mesh:null});
      s.at(t+2.6,()=>{for(const x of list){flash(x,0xffb020,0.4,0.25);for(const r of alive())if(inShape(A[r],x,-0.3))fail(r,'站在圈裡沒走開')}})})}
  };
  // ── 波動砲（兩次）：先打四人、再打另外四人，最後一次直線分攤 ──
  const cannon=c=>{
    s.cast(c,11,'a','波動砲');
    const order=shuffle(ROLES),first=c+12,stack=c+20;
    ROLES.forEach((r,i)=>{s.move(r,c+8,polar({MT:0,D4:45,ST:90,D2:135,H2:180,D1:225,H1:270,D3:315}[r],12));s.tip(r,c+8,'八方分散');
      const tank=r==='MT'||r==='ST';s.move(r,first+2.5,P(tank?(r==='MT'?-0.6:0.6):((i%3)-1)*0.6,tank?7:11+(i%2)*0.8));s.tip(r,first+2.5,'到 C 分攤（坦在前）')});
    [first,first+2].forEach((t,k)=>s.at(t,()=>{for(const h of order.slice(k*4,k*4+4)){if(TOP.S.dead[h])continue;const x=rect(P(0,0),dirTo(P(0,0),A[h]),CFG.PROTEAN_W,22);flash(x,0x70c0ff,0.5,0.3);
      for(const r of alive())if(r!==h&&inShape(A[r],x))fail(r,`和 ${h} 的波動砲重疊`)}}));
    s.at(stack,()=>{const h=alive().filter(r=>r!=='MT'&&r!=='ST').pop();if(!h)return;const x=rect(P(0,0),dirTo(P(0,0),A[h]),CFG.LINE_W,22);flash(x,0xffb020);
      const inn=alive().filter(r=>inShape(A[r],x));if(inn.length<4)inn.forEach(r=>fail(r,'直線分攤人數不足'))});
  };
  unlimited(T.LIMIT[0]);
  cannon(T.CANNON[0]);
  // ── 天箭二、波動砲二、限制解除二、龍炎二 ──
  arrows(T.ARROWS[1],r=>polar(['MT','ST','H1','H2'].includes(r)?{MT:0,ST:90,H2:180,H1:270}[r]:{D4:45,D2:135,D1:225,D3:315}[r],9),r=>['D1','D2','D3','D4'].includes(r)?'DPS 斜角閃天箭':'坦補正點閃天箭');
  cannon(T.CANNON[1]);
  unlimited(T.LIMIT[1]);
  dive(T.DIVES[1],true);
  // ── 宇宙流星 ──
  const MET={D3:0,D4:45,ST:90,D2:135,D1:225,H1:270,MT:315};
  s.cast(T.METEOR_CAST,5,'a','宇宙流星');
  for(const r of ROLES){const p=r==='H2'?P(0,0):polar(MET[r],16.5);s.move(r,T.METEOR_CAST,p);s.tip(r,T.METEOR_CAST,'流星：到自己的位置分散');s.head(r,T.METEOR-5,T.METEOR,'meteor')}
  s.spread(T.METEOR,()=>ROLES,CFG.METEOR_R,'流星範圍重疊了',0xff7030);
  // ── 魔數 ×2：全場傷害＋弱化狀態，補師 Limit Break 解除 ──
  T.MAGIC.forEach((t,k)=>{const healer=k?'H2':'H1',lifted=t+T.MAGIC_LB;
    s.cast(t-5,5,'a','魔數');s.at(t,()=>flash(circle(P(0,0),20),0x60ffd0,0.9,0.25));
    for(const r of ROLES){s.deb(r,t,()=>TOP.S.t<lifted?t+T.MAGIC_LEN:0,'magic_number');
      s.tip(r,t-5,r===healer?'魔數：準備用三段 Limit Break 解除':`魔數：等 ${healer} 的 Limit Break 解除`);s.tip(r,lifted,'魔數已解除')}
  });
}});
}
