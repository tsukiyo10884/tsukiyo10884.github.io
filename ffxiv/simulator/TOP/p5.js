// P5 潛能量運動會：一運（德爾塔）、二運（西格瑪）、三運（歐米茄）。秒數以各段開始為 0
'use strict';
{
const {ROLES,PRI,P,polar,shuffle,pick,rnd,byPri,circle,ring,cone,rect,half,dirTo,angDiff,dist,actors:A,alive,fail,wipe,flash,inShape,safe,markWindow}=TOP;
const SYM=['circle','cross','triangle','square'],SYMN=['○','×','△','□'],SYMC=[0xd84a5a,0x3a73d8,0x2f9a4a,0x8a4ac8];
const MN={attack:'攻擊',chain:'鎖鏈',ignore:'禁止'};
// 估計值：範圍大小（CFG）和秒數（T，各段分開）
const CFG={DONUT_IN:6.5,CHARIOT_R:10,BLADE_W:8,
  SHIELD_R:6,ARM_R:4.5,PILE_R:4,CLEAVE_HALF:105,
  CANNON_W:5,TOWER_POS:14.5,TOWER_R:3,KNOCK:13,WORLD_R:5,
  MON_W:9,WORLD2_R:6};
const T={
  DELTA:{POS:8,SMELL:18,FIST:24,SWAP:25,CHECK:32,SHIELD:34.6,ARMS:37,PILE:41,CLEAVE:51.4,BREAK:56.5},
  SIGMA:{ARROWS:12,SPREAD:20,CANNON:30,TOWERS:31,KNOCK:41,MARK:[45,54],CLONES:62,END:72},
  OMEGA:{CLONES:[[5,13],[13.5,21]],ROUND3:26,ROUND4:46},
};
// 以 n（角度）為 12 點的座標：x 往右、z 往後（負值＝往 12 點）
const rot=(n,x,z)=>{const a=n*Math.PI/180;return P(x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a))};
// 到時間時每個人要在指定點附近
const spotCheck=(s,t,spot,range,msg)=>s.at(t,()=>{for(const r of alive())if(dist(A[r],spot(r))>range)fail(r,msg)});
const aoe=(s,t,list,radius,msg,color=0x60b0ff)=>s.at(t,()=>{for(const h of typeof list==='function'?list():list){if(TOP.S.dead[h])continue;const x=circle(A[h],radius);flash(x,color,0.7,0.3);for(const r of alive())if(r!==h&&inShape(A[r],x))fail(r,`被 ${h} 的${msg}波及`)}});
// M／F 分身的範圍與安全點（P2 同一套：男拿盾＝月環、女腳刀＝打兩側）
function clonePair(fd,shield,blade){
  const fp=polar(fd,14),mp=polar(fd+180,14),face=fd+180;
  const zones=[shield?ring(CFG.DONUT_IN,45,mp):circle(mp,CFG.CHARIOT_R)];
  if(blade)for(const k of[-1,1])zones.push(rect(polar(fd+90,k*14,fp),face,20,45,10));
  else zones.push(rect(fp,face,CFG.BLADE_W,45,10),rect(fp,face+90,CFG.BLADE_W,45,45));
  return {fp,mp,zones,prefer:!shield&&blade?polar(fd,11.5):!shield?polar(fd+90,9,polar(fd,3)):blade?polar(fd+180,11.5):polar(fd+90,5.2,mp),
    text:`男${shield?'拿盾':'沒盾'}、女${blade?'有腳刀':'沒腳刀'} → ${shield?(blade?'男腳下':'男腳下偏外'):(blade?'女腳下':'遠離')}`};
}

// ── 一運：德爾塔 ──
TOP.add({id:'p5a',name:'P5 一運（德爾塔）',floor:'rune',end:58,
segs:[[0,'就位'],[24,'拳頭'],[33,'盾擊・手臂'],[42,'蟑螂半場']],
guide:`<p>以後方之眼的方向為 12 點：蟑螂固定在 9 點、光頭在 3 點、男人在場中。</p>
<h3>就位</h3><ul><li>綠線兩組去左半場、藍線兩組去右半場，各組一北一南拉直</li></ul>
<h3>拳頭</h3><ul><li>拳頭出現在每個人身旁，看模型顏色（藍／黃）</li><li>同一側（北或南）的內外兩人拳頭要不同色；同色時由靠場外那組互換南北</li></ul>
<h3>盾擊與手臂</h3><ul><li>右內側北邊那位往王靠近引導盾擊，其他人到自己旁邊的手臂位置</li><li>手臂打完後，藍線剩下三人在王腳下分攤</li></ul>
<h3>最後的綠線（蟑螂左右舷）</h3><ul><li>還沒斷的長綠線：危險區那位去找蟑螂，安全區那位去蟑螂對面；閃完再靠近拉斷</li><li>其他人到安全半場的場邊</li></ul>
<p style="color:#ffb0a0">本段沒做：遠／近世界的彈跳、光頭的小電視。</p>`,
setup(s){
  const n=rnd(4)*90,L=(x,z)=>rot(n,x,z);
  s.boss('eye','eye','後方之眼',{...polar(n,24),face:n+180,list:false,to:31});
  s.boss('beetle','beetle','歐米茄',{...L(-21,0),face:n+90});
  s.boss('final','final','歐米茄',{...L(21,0),face:n-90});
  s.boss('m','m','歐米茄M',{x:0,z:0,face:n,shield:true,to:36});
  s.cast(1,4,'final','代碼：＊能＊（德爾塔）');
  const o=shuffle(ROLES),pairs=[0,1,2,3].map(i=>byPri(o.slice(i*2,i*2+2))); // 0 綠內、1 綠外、2 藍內、3 藍外
  const X=[-9.8,-13.8,9.8,13.8],Z=[10.8,8.4,8.8,4];
  const who={},pos={},NAME=['綠線內側','綠線外側','藍線內側','藍線外側'];
  pairs.forEach((p,i)=>p.forEach((r,j)=>{who[r]={i,j};pos[r]=[X[i],(j?1:-1)*Z[i]]}));
  pairs.forEach((p,i)=>{s.tether(8,i<2?54:44,p[0],p[1],i<2?0x9fe04a:0x4a9bff);p.forEach(r=>{const d=i<2?'near':'far',turn=T.DELTA.POS+T.DELTA.SMELL;s.deb(r,T.DELTA.POS,turn,'smell_'+d);s.deb(r,turn,i<2?54:44,'regress_'+d)})});
  // 拳頭顏色：每一側（綠／藍）兩紅兩黃（黃、藍）
  const col={};for(const side of[[0,1],[2,3]]){const c=shuffle(['blue','blue','yellow','yellow']);side.flatMap(i=>pairs[i]).forEach((r,k)=>col[r]=c[k])}
  const need=[[0,1],[2,3]].map(([a,b])=>col[pairs[a][0]]===col[pairs[b][0]]); // 同色 → 外側那組換南北
  const final={};for(const r of ROLES)final[r]=pos[r];
  [[1,need[0]],[3,need[1]]].forEach(([i,sw])=>{if(sw){const [a,b]=pairs[i];final[a]=pos[b];final[b]=pos[a]}});
  s.info.push(`拳頭：左${need[0]?'要換':'不換'}、右${need[1]?'要換':'不換'}`);
  for(const r of ROLES){const {i,j}=who[r];s.move(r,0,polar(ROLES.indexOf(r)*45,4));s.tip(r,0,'看線的顏色');
    s.move(r,T.DELTA.POS,L(...pos[r]));s.tip(r,T.DELTA.POS,`${NAME[i]}・${j?'南':'北'}邊`);
    s.boss('fist'+r,col[r]==='blue'?'fistB':'fistY','火箭拳擊',{pos:()=>P(A[r].x+1.3,A[r].z),face:0,from:T.DELTA.FIST,to:33,list:false,prop:true});
    s.move(r,T.DELTA.SWAP,L(...final[r]));s.tip(r,T.DELTA.SWAP,`${col[r]==='blue'?'藍':'黃'}拳頭：${need[i<2?0:1]&&(i===1||i===3)?'同色，和同組的人換位':need[i<2?0:1]?'同色，由外側組去換':'顏色不同，原地'}`)}
  s.at(T.DELTA.CHECK,()=>{for(const [a,b] of[[0,1],[2,3]])for(const north of[true,false]){const t=alive().filter(r=>(who[r].i===a||who[r].i===b)&&(A[r].x*Math.sin(n*Math.PI/180)-A[r].z*Math.cos(n*Math.PI/180)>0)===north);
    for(const r of t)flash(circle(A[r],2),col[r]==='blue'?0x3a8dff:0xffc020,1,0.6);
    if(t.length===2&&col[t[0]]===col[t[1]])t.forEach(r=>fail(r,'同一側的兩個拳頭同色'))}});
  spotCheck(s,T.DELTA.CHECK,r=>L(...final[r]),3,'拳頭出現時不在自己的位置');
  // 盾擊引導＋手臂
  const bait=pairs[2][0],ARM={};
  const ORDER=[[pairs[0][0],0],[pairs[1][0],300],[pairs[3][0],60],[pairs[1][1],240],[pairs[0][1],180],[pairs[3][1],120]];
  const armOf={};ORDER.forEach(([r,a])=>armOf[r]=a);
  // 換過位的外側組，按換完後的南北去手臂
  for(const i of[1,3]){if(need[i===1?0:1]){const [a,b]=pairs[i],t=armOf[a];armOf[a]=armOf[b];armOf[b]=t}}
  for(const a of[0,60,120,180,240,300])s.boss('arm'+a,'arm','手臂單元',{...polar(n+a,19.3),face:n+a+180,from:30,to:40,list:false});
  s.move(bait,32.3,L(3.5,-2.5));s.tip(bait,32.3,'引導盾擊：往王靠近');
  for(const [r,a] of Object.entries(armOf)){s.move(r,32.3,polar(n+a,16.5));s.tip(r,32.3,`去手臂 ${a/30||12} 點`)}
  s.cast(32,2.5,'m','盾連擊S');
  s.at(T.DELTA.SHIELD,()=>{const near=alive().reduce((b,r)=>dist(A[r],P(0,0))<dist(A[b],P(0,0))?r:b,alive()[0]);
    if(near!==bait)fail(near,'你比引導的人更靠近男人');const x=circle(A[bait],CFG.SHIELD_R);flash(x,0xff4040);for(const r of alive())if(r!==bait&&inShape(A[r],x))fail(r,'被盾連擊波及')});
  s.cast(34,3,'final','超能脈衝');
  aoe(s,T.DELTA.ARMS,Object.keys(armOf),CFG.ARM_R,'手臂雷射');
  spotCheck(s,T.DELTA.ARMS,r=>armOf[r]===undefined?A[r]:polar(n+armOf[r],16.5),3.5,'沒有去自己的手臂位置');
  const stackers=[pairs[2][1],pairs[3][0],pairs[3][1]];
  stackers.forEach((r,i)=>{s.move(r,37.2,L(1.2,(i-1)*1.2+1));s.tip(r,37.2,'王腳下分攤')});
  s.move(bait,35,L(8,-7));
  s.head(pairs[2][1],37.5,41,'stack');s.stack(T.DELTA.PILE,pairs[2][1],CFG.PILE_R,3,'能量投射分攤人數不足');
  // 蟑螂左右舷＋最後一組綠線
  const north=pick([true,false]),dir=n+(north?0:180),beetle=L(-19,0),cleave=cone(beetle,dir,CFG.CLEAVE_HALF,50);
  const last=pick([0,1]),[g0,g1]=pairs[last],danger=north?g0:g1,safer=danger===g0?g1:g0,z=north?1:-1;
  const endPos={[danger]:L(-15.5,3*z),[safer]:L(12,13*z)};
  const rest=ROLES.filter(r=>r!==danger&&r!==safer);
  rest.forEach((r,i)=>endPos[r]=L(3+(i%3)*2.6,(9+(i>>0)/3*1.5)*z));
  for(const r of ROLES){s.move(r,43,endPos[r]);s.tip(r,43,r===danger?'長綠線・危險區：找蟑螂':r===safer?'長綠線・安全區：去蟑螂對面':`蟑螂${north?'右舷':'左舷'}：到安全半場`)}
  s.cast(43,8.4,'beetle','迴旋式波動砲');s.tele(46,T.DELTA.CLEAVE,cleave,0xff8a20,0.22);
  s.hit(T.DELTA.CLEAVE,cleave,'被蟑螂的半場波動砲打到');
  s.at(T.DELTA.CLEAVE,()=>{if(alive().includes(g0)&&alive().includes(g1)&&dist(A[g0],A[g1])<15)[g0,g1].forEach(r=>fail(r,'綠線提早拉斷'))});
  s.move(g0,52,L(-1,9*z));s.move(g1,52,L(1,9*z));s.tip([g0,g1],52,'靠近拉斷綠線');
  s.at(T.DELTA.BREAK,()=>{if(alive().includes(g0)&&alive().includes(g1)&&dist(A[g0],A[g1])>4)[g0,g1].forEach(r=>fail(r,'綠線沒拉斷'))});
}});

// ── 二運：西格瑪 ──
TOP.add({id:'p5b',name:'P5 二運（西格瑪）',floor:'rune',end:75,
segs:[[0,'排隊'],[18,'八方雷射'],[31,'踩塔'],[43,'二傳・自標']],
guide:`<h3>排隊（面向男人）</h3><ul><li>兩排 ○×△□，同符號高優先在上排</li></ul>
<h3>八方（正米，男人方向為 12 點）</h3><ul><li>○ 南北、× 東西、△ 西北－東南、□ 東北－西南；上排去北／西／西北／東北</li><li>中距離站第四環、遠距離站場邊</li></ul>
<h3>踩塔</h3><ul><li>順時針轉 22.5° 到兩個標點之間，無視正身後的塔，看兩邊：有雙人塔去雙，沒有去單</li><li>站到場中偏那座塔的方向，讓擊退把你送進去</li></ul>
<h3>二傳自標</h3><ul><li>只有 1 層潛能量：<b>攻擊</b>；閒人：<b>禁止</b>；遠／近世界不標</li><li>攻擊 1、2、3 去女人那邊，其他人去對面</li>
<li>最後：攻擊 1 西、4 東、2 西南、3 東南；近世界北、遠世界東（三環）；禁止在北側場邊</li></ul>
<p style="color:#ffb0a0">本段沒做：雷射單元、中央圓環的旋轉雷射（追雷射的走法只寫在說明）。</p>`,
setup(s){
  const n=rnd(4)*90,L=(x,z)=>rot(n,x,z);
  s.boss('m','m','歐米茄M',{...polar(n,18),face:n+180,shield:false,blade:false,to:44});
  s.boss('omega','final','歐米茄',{x:0,z:0,face:n,from:19,list:true});
  s.cast(1,4,'m','代碼：＊能＊（西格瑪）');
  const o=shuffle(ROLES),sym={},top={},mate={};
  for(let k=0;k<4;k++){const [a,b]=byPri(o.slice(k*2,k*2+2));sym[a]=sym[b]=k;top[a]=true;top[b]=false;mate[a]=b;mate[b]=a;s.tether(T.SIGMA.ARROWS,T.SIGMA.CANNON,a,b,SYMC[k])}
  const far=rnd(2)===1;
  for(const r of ROLES){s.head(r,T.SIGMA.ARROWS,20,SYM[sym[r]]);s.deb(r,T.SIGMA.ARROWS,T.SIGMA.CANNON,far?'glitch_far':'glitch_mid')}
  const lineUp=r=>L(-6+sym[r]*4,top[r]?3:6.5);
  const AX=[[0,180],[270,90],[315,135],[45,225]],spot={};
  for(const r of ROLES)spot[r]=(n+AX[sym[r]][top[r]?0:1])%360;
  const marked=shuffle(ROLES).slice(0,6);
  for(const r of marked)s.head(r,21,T.SIGMA.CANNON,'spread');
  for(const r of ROLES){s.move(r,0,lineUp(r));s.tip(r,0,`${SYMN[sym[r]]}・${top[r]?'上':'下'}排`);
    s.move(r,T.SIGMA.SPREAD,polar(spot[r],far?17.5:10));s.tip(r,T.SIGMA.SPREAD,`正米八方：${far?'遠距離站場邊':'中距離站第四環'}`)}
  s.cast(19,7,'omega','波動砲');
  s.at(T.SIGMA.CANNON,()=>{for(const h of marked){if(TOP.S.dead[h])continue;const x=rect(P(0,0),dirTo(P(0,0),A[h]),CFG.CANNON_W,24);flash(x,0x70c0ff,0.6,0.3);for(const r of alive())if(r!==h&&inShape(A[r],x))fail(r,`和 ${h} 的波動砲重疊`)}
    for(const r of alive()){const m=mate[r];if(TOP.S.dead[m])continue;const d=dist(A[r],A[m]);if(far?d<26:d<10||d>25)fail(r,`和 ${m} 的${far?'遠':'中'}距離連線不對`)}});
  // 踩塔：找一組照規則剛好踩滿的塔
  const plans=[];
  for(let c=0;c<6561;c++){const cnt=[];let v=c;for(let i=0;i<8;i++){cnt.push(v%3);v=v/3|0}
    if(cnt.filter(x=>x===2).length!==2||cnt.filter(x=>x===1).length!==4)continue;
    const need=cnt.slice(),go=[];let ok=true;
    for(let k=0;k<8&&ok;k++){const l=(k+7)%8,rr=(k+1)%8,a=cnt[l],b=cnt[rr]; // 第 k 個人在 45k+22.5，兩邊的塔是 45(k±1)+22.5
      if(a===b){ok=false;break}const t=a>b?l:rr;need[t]--;go.push(t)}
    if(ok&&need.every(x=>x===0))plans.push({cnt,go})}
  const pl=pick(plans),towerAng=j=>n+22.5+45*j;
  pl.cnt.forEach((c,j)=>{if(!c)return;const p=polar(towerAng(j),CFG.TOWER_POS);s.tele(T.SIGMA.TOWERS,42,circle(p,CFG.TOWER_R),c===2?0xffc040:0x60c8ff,0.4);
    for(let i=0;i<c;i++)s.boss(`tw${j}_${i}`,'fistY','塔',{prop:true,...polar(towerAng(j)+(i?4:-4)*(c-1),18.6),face:towerAng(j)+180,from:31,to:42,list:false})});
  const slot=r=>Math.round(((spot[r]-n+360)%360)/45)%8;
  for(const r of ROLES){const k=slot(r),a=n+45*k+22.5,t=pl.go[k];
    s.move(r,31.3,polar(a,6));s.tip(r,31.3,'順時針轉 22.5°，看兩邊的塔');
    s.move(r,34,polar(towerAng(t),1.6));s.tip(r,34,`往${pl.cnt[t]===2?'雙人':'單人'}塔（${(pl.go[k]===(k+1)%8)?'右':'左'}邊看出去）`)}
  s.cast(36,4,'omega','探測式波動砲');s.knock(T.SIGMA.KNOCK,P(0,0),CFG.KNOCK,'被擊退出場');
  s.at(T.SIGMA.KNOCK+0.6,()=>{pl.cnt.forEach((c,j)=>{if(!c)return;const x=circle(polar(towerAng(j),CFG.TOWER_POS),3.2);flash(x,0x60c8ff);const k=alive().filter(r=>inShape(A[r],x)).length;if(k<c)wipe(`塔的人數不足（要 ${c}、只有 ${k}）→ 全滅`);else if(k>c)alive().filter(r=>inShape(A[r],x)).forEach(r=>fail(r,'塔裡人太多'))})});
  // 二傳
  const fd=(n+180)%360,o2=shuffle(ROLES),near=o2[0],farW=o2[1],atk=o2.slice(2,6),idle=o2.slice(6);
  const kind=r=>atk.includes(r)?'attack':idle.includes(r)?'ignore':null;
  s.deb(near,44,73,'world_near');s.deb(farW,44,73,'world_far');
  for(const r of atk)s.deb(r,44,73,'dyn1');
  s.info.push(`近世界 ${near}、遠世界 ${farW}`);
  ROLES.forEach(r=>{s.move(r,42,polar(ROLES.indexOf(r)*45,3));s.tip(r,42,'看潛能量和世界')});
  markWindow(s,T.SIGMA.MARK[0],T.SIGMA.MARK[1],kind,{tip:false});
  ROLES.forEach(r=>s.tip(r,45,()=>s.marks[r]?`已標${MN[s.marks[r].kind]} ${s.marks[r].n}`:kind(r)?`自標：${MN[kind(r)]}`:'世界：不用標'));
  const num=r=>s.marks[r]?s.marks[r].n:byPri(ROLES.filter(x=>kind(x)===kind(r))).indexOf(r)+1;
  const toF=r=>kind(r)==='attack'&&num(r)<=3;
  const shield=rnd(2)===1,blade=rnd(2)===1,cl=clonePair(fd,shield,blade);
  s.boss('cf','f','歐米茄F',{...cl.fp,face:fd+180,from:52,to:64,shield:false,blade,list:false});
  s.boss('cm','m','歐米茄M',{...cl.mp,face:fd,from:52,to:64,shield,blade:false,list:false});
  const half1=half(P(0,0),fd),half2=half(P(0,0),n);
  const spotF=safe(cl.zones,cl.prefer,{ok:p=>inShape(p,half1)}),spotO=safe(cl.zones,cl.prefer,{ok:p=>inShape(p,half2,-1)});
  for(const r of ROLES){const i=ROLES.indexOf(r),off=p=>safe(cl.zones,P(p.x+((i%3)-1)*0.5,p.z+((i/3|0)-1)*0.5),{margin:0.2});
    s.move(r,55.5,()=>off(toF(r)?spotF:spotO));s.tip(r,55.5,()=>`${toF(r)?'去女人那邊':'去女人對面'}；${cl.text}`)}
  s.cast(57,4,'cf','歐米茄刀光劍舞');for(const z of cl.zones)s.tele(T.SIGMA.CLONES-2,T.SIGMA.CLONES,z,0xff5020,0.2);
  s.at(T.SIGMA.CLONES,()=>{for(const z of cl.zones)flash(z);for(const r of alive()){if(cl.zones.some(z=>inShape(A[r],z)))fail(r,'被分身的技能打到')}});
  const END={attack:[[-17,0],[-12,12],[12,12],[17,0]],ignore:[[-3.5,-17],[3.5,-17]]};
  const endOf=r=>r===near?L(0,-10):r===farW?L(10,0):L(...END[kind(r)][num(r)-1]);
  for(const r of ROLES){s.move(r,63,()=>endOf(r));s.tip(r,63,()=>r===near?'近世界：站三環（北）':r===farW?'遠世界：站三環（東）':`${MN[kind(r)]} ${num(r)} 的位置`)}
  s.cast(63,9,'omega','Hello, World');
  spotCheck(s,T.SIGMA.END,endOf,3,'最後位置不對');
  aoe(s,T.SIGMA.END,[near,farW],CFG.WORLD_R,'世界');
}});

// ── 三運：歐米茄 ──
TOP.add({id:'p5c',name:'P5 三運（歐米茄）',floor:'rune',end:66,
segs:[[0,'男女＋半場'],[26,'三傳・自標'],[46,'四傳・自標']],
guide:`<h3>開場兩輪</h3><ul><li>男女分身的安全區＋光頭的半場劈，兩個交集就是站位</li></ul>
<h3>三傳自標</h3><ul><li>有麻將 1（遠／近世界）：不標</li><li>1 層潛能量、1 層＋麻將 2：<b>攻擊</b></li><li>2 層＋麻將 2：<b>禁止</b>；只有 2 層：<b>鎖鏈</b></li>
<li>面向小電視：攻擊 1 最左（西）、4 最右（東）、2／3 在下方中間</li><li>禁止＞鎖鏈，優先級高的在左邊吃小電視</li></ul>
<h3>四傳自標</h3><ul><li>3 層潛能量：<b>禁止</b>（去蟑螂左右接線）；2 層：<b>攻擊</b>；麻將 2／遠近世界：不標</li></ul>`,
setup(s){
  const n=rnd(4)*90,L=(x,z)=>rot(n,x,z);
  s.boss('omega','beetle','歐米茄',{...L(0,-22),face:n+180});
  s.boss('final','final','歐米茄',{x:0,z:0,face:n+180,from:0,to:24});
  s.cast(1,3,'omega','代碼：＊能＊（歐米茄）');
  ROLES.forEach((r,i)=>{s.move(r,0,polar(i*45,3));s.tip(r,0,'看分身和半場')});
  T.OMEGA.CLONES.forEach(([a,b],k)=>{
    const fd=rnd(4)*90+45,shield=rnd(2)===1,blade=rnd(2)===1,cl=clonePair(fd,shield,blade);
    // 半場劈的方向要留得下安全點
    let hz,zones,spot;
    for(const d of shuffle([90,-90,0,180])){hz=half(P(0,0),(fd+d+360)%360);zones=[...cl.zones,hz];
      spot=safe(zones,cl.prefer,{margin:0.9,maxR:18});if(!zones.some(z=>inShape(spot,z,0.7)))break}
    s.boss('cf'+k,'f','歐米茄F',{...cl.fp,face:fd+180,from:a,to:b+0.5,shield:false,blade,list:false});
    s.boss('cm'+k,'m','歐米茄M',{...cl.mp,face:fd,from:a,to:b+0.5,shield,blade:false,list:false});
    s.cast(a,b-a,'final','擴散波動砲');
    for(const z of cl.zones)s.tele(b-2,b,z,0xff5020,0.18);s.tele(a+1,b,hz,0x70c0ff,0.14);
    for(const r of ROLES){const i=ROLES.indexOf(r);s.move(r,a+1.5,safe(zones,P(spot.x+((i%3)-1)*0.5,spot.z+((i/3|0)-1)*0.5),{margin:0.3}));s.tip(r,a+1.5,`${cl.text}，避開半場`)}
    s.at(b,()=>{for(const z of zones)flash(z,0xff6a2a,0.7,0.3);for(const r of alive()){if(cl.zones.some(z=>inShape(A[r],z)))fail(r,'被分身的技能打到');else if(inShape(A[r],hz))fail(r,'被光頭的半場劈打到')}});
  });
  // 三傳、四傳
  const round=(t0,kindOf,spots,labels,extra)=>{
    markWindow(s,t0+2,t0+8,kindOf,{tip:false});
    const num=r=>s.marks[r]?s.marks[r].n:byPri(ROLES.filter(x=>kindOf(x)===kindOf(r))).indexOf(r)+1;
    ROLES.forEach(r=>s.tip(r,t0+2,()=>s.marks[r]?`已標${MN[s.marks[r].kind]} ${s.marks[r].n}`:kindOf(r)?`自標：${labels(r)}`:`${labels(r)}：不用標`));
    const posOf=r=>L(...spots(r,num));
    for(const r of ROLES){s.move(r,t0+8.3,()=>posOf(r));s.tip(r,t0+8.3,()=>kindOf(r)?`${MN[kindOf(r)]} ${num(r)} 的位置`:`${labels(r)}：站三環`)}
    spotCheck(s,t0+17,posOf,3,'位置不對');
    extra(t0,num);
  };
  s.at(24.5,()=>{s.marks={}});
  const a=shuffle(ROLES),w1=a.slice(0,2),atk=a.slice(2,6),mon=a.slice(6),monKind={};
  mon.forEach(r=>monKind[r]=pick(['ignore','chain']));
  const k3=r=>atk.includes(r)?'attack':monKind[r]||null,why={};
  atk.forEach((r,i)=>why[r]=i<2?'能1':'能1＋麻2');mon.forEach(r=>why[r]=monKind[r]==='ignore'?'能2＋麻2':'能2');
  w1.forEach((r,i)=>why[r]=i?'遠世界':'近世界');
  mon.forEach(r=>{s.deb(r,25,44,'dyn2');if(monKind[r]==='ignore')s.deb(r,25,44,'line2')});
  atk.forEach((r,i)=>{s.deb(r,25,44,'dyn1');if(i>1)s.deb(r,25,44,'line2')});
  w1.forEach((r,i)=>{s.deb(r,25,44,'line1');s.deb(r,25,44,i?'world_far':'world_near')});
  ROLES.forEach(r=>{s.move(r,24,polar(ROLES.indexOf(r)*45,3));s.tip(r,24,`你是：${why[r]}`)});
  const monSorted=mon.slice().sort((x,y)=>(monKind[x]==='ignore'?0:1)-(monKind[y]==='ignore'?0:1)||PRI.indexOf(x)-PRI.indexOf(y));
  round(T.OMEGA.ROUND3,k3,(r,num)=>{
    if(atk.includes(r))return [[-17,0],[-2.6,16.5],[2.6,16.5],[17,0]][num(r)-1];
    if(monKind[r])return [[-6,-15],[6,-15]][monSorted.indexOf(r)];
    return w1[0]===r?[0,7]:[-7.5,0];
  },r=>why[r],t0=>{s.cast(t0+9,8,'omega','小電視');for(const i of[0,1])s.tele(t0+9,t0+17,rect(L(i?6:-6,-19),n+180,CFG.MON_W,30),0x40c0ff,0.14);aoe(s,t0+17,w1,CFG.WORLD2_R,'世界')});
  s.at(44.5,()=>{s.marks={}});
  const b=shuffle(ROLES),w2=b.slice(0,2),atk2=b.slice(2,6),ig=b.slice(6),why2={};
  w2.forEach((r,i)=>why2[r]=i?'遠世界':'近世界');atk2.forEach(r=>why2[r]='能2');ig.forEach(r=>why2[r]='能3');
  atk2.forEach(r=>s.deb(r,45,65,'dyn2'));ig.forEach(r=>s.deb(r,45,65,'dyn3'));
  w2.forEach((r,i)=>{s.deb(r,45,65,'line2');s.deb(r,45,65,i?'world_far':'world_near')});
  ROLES.forEach(r=>{s.move(r,44,polar(ROLES.indexOf(r)*45,3));s.tip(r,44,`你是：${why2[r]}`)});
  const k4=r=>atk2.includes(r)?'attack':ig.includes(r)?'ignore':null;
  round(T.OMEGA.ROUND4,k4,(r,num)=>{
    if(atk2.includes(r))return [[-17,0],[-2.6,16.5],[2.6,16.5],[17,0]][num(r)-1];
    if(ig.includes(r))return [[-9,-14],[9,-14]][num(r)-1];
    return w2[0]===r?[0,8]:[-7,0];
  },r=>why2[r],(t0,num)=>{ig.forEach(r=>s.tether(t0+9,t0+17,L(0,-20),r,0xffd35a));s.cast(t0+9,8,'omega','衝擊波');aoe(s,t0+17,[...w2,...ig],CFG.WORLD2_R,'衝擊')});
}});
}
