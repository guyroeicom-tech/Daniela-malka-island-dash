/* ===== 2000 · Snow Peak Rush =====
   A new dimension: a 3D snowboard run seen from behind Daniela.
   Pseudo-3D road renderer (segments projected in perspective), curves, slopes, ramps,
   crevasses, tricks and boost, mountain obstacles, and an ice-armoured bird boss at the bottom.
   This decade runs its own game mode (L.mode); the engine keeps menus, saves, lives and pause. */
(function(){
const ptext=window.DX_PTEXT;
const H=288;let W=512,KS=2.5;   // world in 288-high logical units, drawn KS times bigger on the 720p canvas
const SEG=200,RW=2000,CAMH=1000,DEPTH=1/Math.tan(50*Math.PI/180),DRAW=150;
const PLAYER_Z=CAMH*DEPTH*1.4;           // player stands this far in front of the camera
const MAXS=SEG*.75,GRAV=2.6;               // top speed (units/frame) and gravity
const HERO_H=520;                          // Daniela's height in world units
const PXU=H*.6;                            // pixels per world unit at scale 1 (same size on phone and desktop)
const grad=(ctx,y0,y1,stops)=>{const g=ctx.createLinearGradient(0,y0,0,y1);stops.forEach(s=>g.addColorStop(s[0],s[1]));return g};
const ease=(a,b,p)=>a+(b-a)*((-Math.cos(p*Math.PI)/2)+.5);
const rnd=(i)=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const mix=(a,b,k)=>{const pa=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)),pb=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));return'rgb('+pa.map((v,i)=>Math.round(v+(pb[i]-v)*k)).join(',')+')'};

/* ---------- track ---------- */
let segs=[],N=0,ENT0=[],BOSS_SEG=0,CP_SEG=0,CAVE_START=0,CAVE_END=0,CLIFF_SEG=0;
function lastY(){return segs.length?segs[segs.length-1].p2.world.y:0}
function addSeg(curve,y,o={}){const n=segs.length;
  segs.push(Object.assign({index:n,curve,p1:{world:{y:lastY(),z:n*SEG},camera:{},screen:{}},p2:{world:{y,z:(n+1)*SEG},camera:{},screen:{}},deco:[]},o))}
function road(enter,hold,leave,curve,dh,o){const y0=lastY(),n=enter+hold+leave;
  for(let i=0;i<enter;i++)addSeg(ease(0,curve,i/enter),ease(y0,y0+dh,i/n),o);
  for(let i=0;i<hold;i++)addSeg(curve,ease(y0,y0+dh,(enter+i)/n),o);
  for(let i=0;i<leave;i++)addSeg(ease(curve,0,i/leave),ease(y0,y0+dh,(enter+hold+i)/n),o)}
function ramp(len=8,rise=700){const y0=lastY();for(let i=1;i<=len;i++)addSeg(0,y0+rise*i/len,{ramp:true})}
function hill(c,up,down){road(12,6,12,c,up);road(12,10,14,c,-down)}      // a crest you see the slope drop away behind
function cliff(){const y0=lastY();for(let i=1;i<=12;i++)addSeg(0,y0+1400*i/12,{ramp:true,cliff:true});road(2,6,4,0,-7000);road(10,40,10,0,-1500)}
function kicker(){ramp(5,420);road(2,4,10,0,-1000)}                      // small jump with a steep landing
function gap(len){const y0=lastY();for(let i=0;i<len;i++)addSeg(0,y0-60*(i+1),{gap:true})}
function ent(seg,kind,x,o={}){ENT0.push(Object.assign({kind,seg,x},o))}
function decorate(){ // trees and marker poles beside the piste
  for(const s of segs){
    if(s.gap||s.cave)continue;
    if(s.index%12===0){s.deco.push({k:'pole',x:-1.08,c:'#ff7a1a'});s.deco.push({k:'pole',x:1.08,c:'#2f7bff'})}
    const r=rnd(s.index);
    if(r<.42)s.deco.push({k:'pine',x:(1.35+rnd(s.index+7)*2.2)*(r<.21?-1:1),sz:.8+rnd(s.index+3)*.6});
    if(rnd(s.index+11)<.18)s.deco.push({k:'pine',x:-(1.4+rnd(s.index+5)*2.4),sz:.7+rnd(s.index+9)*.7});
  }
}
function build(){
  segs=[];ENT0=[];
  road(10,30,10,0,-200);                                      // start
  hill(0,1600,3400);
  road(30,60,30,2,-1800);                                     // gentle right
  let a=segs.length;road(30,70,30,-3,-2200);                  // left curve with rocks and fruit
  for(let i=0;i<6;i++)ent(a+15+i*18,i%2?'fruit':'rock',[-.5,.4,0,-.3,.55,-.6][i]);
  road(10,40,10,0,-1400);ramp();gap(7);road(5,20,5,0,-400);   // first jump
  a=segs.length;road(10,60,10,0,-1800);                       // snow park: box and rail
  ent(a+12,'box',0,{len:22});ent(a+42,'rail',-.45,{len:28});kicker();
  a=segs.length;road(40,80,40,3,-2600);                       // S-curves with goats and snowballs
  ent(a+20,'goat',-1.1,{vx:.012});ent(a+55,'fruit',.3);ent(a+70,'ball',0);ent(a+95,'goat',1.1,{vx:-.012});ent(a+120,'gem',-.4);ent(a+140,'rock',.45);
  a=segs.length;road(30,60,30,-4,-2200);
  ent(a+10,'fruit',0);ent(a+30,'snowman',-.45);ent(a+50,'snowman',.45);ent(a+75,'ball',-.3);ent(a+100,'fruit',.5);
  hill(2,1800,3800);
  a=segs.length;for(let i=0;i<8;i++)road(4,2,4,0,i%2?380:-760);  // moguls (bumps)
  ent(a+30,'gem',0);
  road(10,30,10,0,-900);ramp(9,800);gap(10);road(5,20,5,0,-500); // big crevasse
  CP_SEG=segs.length+5;ent(CP_SEG,'gate',0);
  a=segs.length;road(20,140,20,1,-3000);                      // tree slalom
  [-.5,.4,-.2,.55,-.55,.15,-.35,.5].forEach((x,i)=>ent(a+25+i*18,'tree',x));
  ent(a+60,'fruit',-.1);ent(a+110,'fruit',.2);ent(a+160,'gem',0);
  a=segs.length;road(30,60,30,-5,-2200);                      // icy curve
  ent(a+20,'ice',0,{w:.7});ent(a+45,'goat',-1.1,{vx:.014});ent(a+70,'ice',-.3,{w:.6});ent(a+95,'ball',.3);ent(a+105,'fruit',-.4);
  road(10,30,10,0,-800);ramp();gap(8);road(5,10,5,0,-300);
  a=segs.length;road(10,70,10,-1,-2000);                      // second snow park
  ent(a+10,'rail',.45,{len:28});ent(a+40,'rail',-.45,{len:26});ent(a+68,'box',0,{len:20});kicker();hill(0,1600,3400);
  road(10,20,10,0,-900);                                      // run-up to the ice cave
  a=segs.length;CAVE_START=a;road(20,200,20,1.4,-6000,{cave:true});CAVE_END=segs.length; // ice cave: blue light, slippery ice, falling icicles
  [[25,-.45],[45,.45],[62,0],[80,-.45],[96,.45],[118,-.15],[134,.45],[150,-.45],[168,.15],[186,-.45],[204,.45],[220,0]].forEach(([o,x])=>ent(a+o,'icicle',x));
  [[35,.0,'gem'],[70,.45,'fruit'],[108,-.45,'gem'],[142,0,'fruit'],[178,.45,'gem'],[212,-.45,'gem']].forEach(([o,x,k])=>ent(a+o,k,x));
  road(10,20,10,0,-900);
  a=segs.length;road(40,70,40,4,-2400);
  ent(a+20,'goat',1.1,{vx:-.013});ent(a+50,'snowman',0);ent(a+80,'ball',-.4);ent(a+110,'fruit',.4);ent(a+130,'goat',-1.1,{vx:.013});
  kicker();road(10,30,10,0,-800);CLIFF_SEG=segs.length;cliff();road(10,20,10,0,-600); // the giant cliff jump
  BOSS_SEG=segs.length+20;
  road(10,330,10,0,-300);                                     // valley: boss arena (flat, straight)
  N=segs.length;decorate();
}
build();
function segAt(z){const i=Math.floor(z/SEG);return segs[((i%N)+N)%N]}
function groundY(z){const s=segAt(z),p=(z%SEG)/SEG;return s.p1.world.y+(s.p2.world.y-s.p1.world.y)*p}

/* ---------- game state ---------- */
let API_=null,GEN=0,FOV=1,introBird=null;const SPR=()=>API_&&API_.S;
let TRAIL=[],ped=null,PZR=0,TS=1,ORB=0,cliffT=0,callout=null,HS=0,ROLL=0;
let P=null,E=[],FX=[],SHOTS=[],boss=null,camY=0,skyX=0,introT=0,clearT=0,autopilot=false,pops=[];
const ENT_DEF={rock:{w:.26,h:160},tree:{w:.32,h:1400},snowman:{w:.3,h:560},goat:{w:.3,h:480},ball:{w:.3,h:360},
  ice:{w:.6,h:0,flat:true},fruit:{w:.25,h:0,pick:true,float:260},gem:{w:.25,h:0,pick:true,float:300},gate:{w:2.2,h:0,flat:true},
  block:{w:.34,h:460},feather:{w:.22,h:300},rail:{w:.08,h:0,flat:true,rail:true,top:190},icicle:{w:.22,h:520,drop:2100},box:{w:.3,h:0,flat:true,rail:true,top:130}};
function reset(api,opts){
  API_=api;GEN++;
  const cp=opts&&opts.checkpoint;
  const startSeg=cp?cp.seg:10;
  P={x:0,z:startSeg*SEG-PLAYER_Z,y:0,vy:0,air:false,speed:cp?MAXS*.5:0,energy:100,dead:false,inv:cp?90:0,crash:0,boost:20,boostT:0,
     trick:0,tricks:0,tk:0,combo:0,comboT:0,maxCombo:0,bigAir:false,cliff:false,cliffs:0,caveSeen:false,caveDone:false,autoTrick:false,tkind:'spin',grind:null,grinds:0,gT:0,lean:0,fall:0,cd:0,deadT:0,missiles:0,hasSword:false,onGround:true};
  P.y=groundY(P.z+PLAYER_Z);camY=P.y+CAMH;P.caveDone=startSeg>CAVE_END;
  E=ENT0.filter(e=>e.seg>startSeg+5).map(e=>Object.assign({},ENT_DEF[e.kind],e,{z:e.seg*SEG+(e.len?0:SEG/2),z2:(e.seg+(e.len||0))*SEG+SEG/2,alive:true,t:0}));
  if(cp)E.push(...ENT0.filter(e=>e.kind==='gate'&&e.seg===startSeg).map(e=>Object.assign({},ENT_DEF.gate,e,{z:e.seg*SEG+SEG/2,alive:true,lit:true})));
  FX=[];SHOTS=[];pops=[];TRAIL=[];ped=null;TS=1;ORB=0;cliffT=0;callout=null;boss=null;introT=cp?999:0;clearT=0;skyX=0;
  return P;
}
const pz=()=>P.z+PLAYER_Z;

/* ---------- update ---------- */
function update(api,phase,pressed){
  const G=api.G;
  if(phase==='clear'){clearT++;P.trick=0;P.grind=null;P.air=false;P.boostT=0;
    const target=ped?ped.z-SEG*1.4:pz()+SEG*20,dist=target-pz();P.speed=Math.max(0,Math.min(MAXS*.6,dist*.035));P.z+=P.speed;
    if(ped)P.x+=((ped.x-.28)-P.x)*.04;P.lean*=.9;
    wrapArena();P.y=groundY(pz());camY+=(P.y+CAMH-camY)*.2;updPed();
    if(boss){boss.y+=5;boss.z+=40;if(clearT>150)boss.portal=Math.min(1,(boss.portal||0)+.02)}
    if(clearT===15)api.showCap('פדרוס נופל לשלג... דניאלה ממהרת אליו!');
    if(clearT===90){api.showCap('דניאלה הצילה את פדרוס! 💖');api.SFX.clear&&api.SFX.clear()}
    if(clearT===230)api.showCap('אבל הציפור ברחה דרך פורטל בזמן... ההרפתקה ממשיכה!');
    if(clearT>=MODE.clearFrames-4)api.hideCap();
    if(clearT>90&&clearT%10===0)FX.push({k:'heart',life:70,x:(Math.random()-.5)*14,y:0});
    updFX();return}
  // intro: the bird with Pedros flies off down the mountain
  if(introT<200){introT++;
    if(introT===1){api.showCap('הציפור עפה עם פדרוס במורד ההר המושלג!');api.SFX.squawk()}
    if(introT===100)api.showCap('דניאלה קופצת על סנובורד. מרדף!');
    if(introT>=199||(pressed&&introT>30)){introT=200;api.hideCap()}
    P.speed=Math.min(P.speed+.6,MAXS*.25);moveZ();updFX();
    introBird={z:pz()+SEG*(4+introT*.13),x:Math.sin(introT*.03)*.4,y:1100+introT*5};return}
  introBird=boss?null:{z:pz()+SEG*(30+Math.sin(G.t*.01)*5),x:Math.sin(G.t*.012)*.5,y:2100+Math.sin(G.t*.05)*150};
  if(HS>0){HS--;return}                                   // hitstop
  const god=api.god;
  // steering
  let st=(api.kR()?1:0)-(api.kL()?1:0);
  if(autopilot){const a=pilot();st=a.st;if(a.jump)P.wantJump=true;if(a.trick&&(P.air||P.grind)&&!P.trick)startTrick(api);if(a.boost)startBoost(api)}
  const sp=P.speed/MAXS,seg=segAt(pz());
  const onIce=E.some(e=>e.kind==='ice'&&Math.abs(e.z-pz())<SEG*1.5&&Math.abs(e.x-P.x)<e.w/2);
  if(P.crash>0){P.crash--;st=0}
  if(P.grind)st=0;
  const caveIce=seg.cave&&!P.air;
  const steer=(P.air?.022:.034)*(.55+.45*Math.min(1,sp))*(onIce?.35:caveIce?.7:1)*(P.boostT>0?1.3:1);
  if(caveIce)P.x+=Math.sin(G.t*.05)*.002;  // the ice floor drifts a little
  P.lean+=(st-P.lean)*.18;P.x+=st*steer;
  if(onIce)P.x+=Math.sin(G.t*.13)*.006;
  if(!P.air)P.x-=seg.curve*sp*sp*.0032;               // curves push you outwards
  P.x=Math.max(-2.4,Math.min(2.4,P.x));
  // speed: downhill pulls you, deep snow beside the piste slows you
  const off=Math.abs(P.x)>1.08,top=boss&&!boss.dead?MAXS*.62:MAXS*(P.boostT>0?1.38:1);
  if(P.crash>0)P.speed*=.94;else P.speed+=((off?MAXS*.45:top)-P.speed)*(P.speed<top?.02:.05);
  // boost: drains the meter while active, wider view and speed lines
  const bKey=api.keys.ShiftLeft||api.keys.ShiftRight||api.keys.KeyB;if(bKey&&!P.bHeld)startBoost(api);P.bHeld=bKey;
  if(P.boostT>0){P.boost-=.55;if(P.boost<=0){P.boost=0;P.boostT=0}else P.boostT=1;for(let i=0;i<2;i++)FX.push({k:'line',x:Math.random(),y:Math.random(),life:8})}
  FOV+=((P.boostT>0?1.28:1)-FOV)*.08;
  if(P.air)P.boost=Math.min(100,P.boost+.12);
  // jump
  const jp=api.takeJump();if(jp&&P.air)P.jbuf=9;else if(P.jbuf>0)P.jbuf--;
  if((jp||P.wantJump||(P.jbuf>0&&!P.air))&&!P.air&&P.crash<=0&&!P.fall){P.jbuf=0;P.st=1;P.air=true;P.vy=P.grind?30:Math.max(0,P.vy)+34;P.grind=null;api.SFX.jump();P.wantJump=false}
  P.wantJump=false;
  if(P.cd>0)P.cd--;
  if(boss&&boss.dead&&ped){P.boostT=0;P.speed=Math.min(P.speed,Math.max(6,(ped.z-SEG*1.4-pz())*.035))} // slow down to pick Pedros up
  moveZ();
  // ground contact, ramps and crevasses
  const g=groundY(pz()),cur=segAt(pz()),prev=segs[(cur.index-1+N)%N];
  if(P.grind){const g3=GEN;grindStep(api);if(GEN!==g3)return}
  else if(!P.air){
    if(cur.gap){P.air=true;P.vy=0}
    else if(prev.ramp&&!cur.ramp){P.air=true;P.vy=Math.max(P.vy,30,(prev.p2.world.y-prev.p1.world.y)/SEG*P.speed);api.SFX.jump();P.bigAir=true;if(prev.cliff){P.cliff=true;cliffT=0;api.tone(180,.8,'sawtooth',.05,0,90)}}
    else{P.vy=(g-P.y);P.y=g}
  }
  if(P.air&&!P.grind){P.vy-=GRAV*TS;P.y+=P.vy*TS;
    if(P.autoTrick&&!P.trick){P.autoTrick=false;startTrick(api)}
    if(cur.gap||segAt(pz()+SEG*2).gap)P.speed=Math.max(P.speed,MAXS*.6); // always carry over a crevasse once airborne
    if(P.trick>0){P.trick+=TS;if(P.trick>26)trickDone(api,500,30)}
    if(P.y<=g&&!cur.gap){ // landing
      P.air=false;P.sq=Math.min(1,.4+Math.abs(P.vy)/60);P.y=g;P.vy=0;P.autoTrick=false;api.SFX.bump();
      if(P.trick<=0||P.trick>=13){if(P.cliff){P.cliffs++;addCombo(api,1000,'HUGE AIR');call('HUGE AIR!')}else if(P.bigAir)addCombo(api,200,'BIG AIR')}
      P.cliff=false;P.bigAir=false;
      if(P.trick>=13)trickDone(api,300,20); // more than half way round: a sketchy but landed trick
      if(P.trick>0){P.trick=0;const g2=GEN;crash(api,god,'wipe');if(GEN!==g2)return}else{for(let i=0;i<10;i++)FX.push({k:'snow',x:0,y:0,vx:(Math.random()-.5)*4,vy:-Math.random()*3,life:24})}
    }
    if(cur.gap&&P.y<g-700&&!P.fall){P.fall=1}
  }
  if(P.fall){P.fall++;P.speed*=.9;if(P.fall>50){if(god){rescue()}else{api.SFX.die();P.dead=true;api.loseLife();return}}}
  // camera follows the ground, not the jump, so jumps feel high
  camY+=(Math.max(cur.gap?Math.max(g,P.y-200):g,P.y-1300)+CAMH-camY)*.25;   // follow the snow, but never lose her on big air
  P.sq=(P.sq||0)*.82;P.st=(P.st||0)*.8;ROLL+=(-P.lean*.045*(P.air?.5:1)-ROLL)*.12;
  skyX+=seg.curve*sp*.002;
  if(P.inv>0)P.inv--;
  if(api.G.t%8===0&&P.speed>MAXS*.4)api.noise(.14,.006+.018*P.speed/MAXS,0,2500+P.speed*8);   // wind rushing past
  if(!P.air&&Math.abs(P.lean)>.55&&api.G.t%6===0)api.noise(.08,.03,0,4000);           // carving spray
  // energy
  P.energy-=100/(60*55);if(god)P.energy=Math.max(P.energy,50);
  if(P.energy<=0){P.dead=true;api.SFX.die();api.loseLife();return}
  // entities
  const g1=GEN;updEnts(api,god);if(GEN!==g1)return;
  // board trail in the snow and spray while carving
  if(!P.air&&!P.grind&&!P.fall){TRAIL.push({x:P.x,z:pz()});if(TRAIL.length>40)TRAIL.shift()}else if(TRAIL.length&&TRAIL[TRAIL.length-1].x!==null)TRAIL.push({x:null,z:pz()});
  if(!P.air&&!P.grind&&P.speed>MAXS*.3){const n=Math.abs(P.lean)>.3?3:(G.t%2===0?1:0);
    for(let i=0;i<n;i++)FX.push({k:'snow',x:-Math.sign(P.lean||1)*10+(Math.random()-.5)*6,y:0,vx:-P.lean*3.2+(Math.random()-.5)*1.5,vy:-1-Math.random()*2.6,life:16+Math.random()*10,r:2+Math.random()*2.5})}
  if(P.boostT>0&&!P.air)FX.push({k:'snow',x:(Math.random()-.5)*10,y:0,vx:(Math.random()-.5)*2,vy:-2.5-Math.random()*2,life:20,r:3});
  updFX();
  // boss arena
  if(!boss&&pz()>BOSS_SEG*SEG)startBoss(api);
  if(!P.air&&!P.grind&&P.comboT>0&&--P.comboT===0)P.combo=0;
  if(callout&&++callout.t>80)callout=null;
  // giant cliff: slow motion near the top of the jump while the camera swings round her
  const slow=P.cliff&&P.air&&P.vy>-40;TS=slow?Math.max(.4,TS-.05):Math.min(1,TS+.08);
  ORB+=((P.cliff&&P.air?1:0)-ORB)*.12;if(P.cliff)cliffT++;
  // ice cave: entering and leaving
  const sg=Math.floor(pz()/SEG),inCave=segAt(pz()).cave;
  if(inCave&&!P.caveSeen){P.caveSeen=true;call('ICE CAVE!');api.tone(330,.6,'triangle',.05,0,660)}
  if(P.caveSeen&&!P.caveDone&&sg>=CAVE_END){P.caveDone=true;addCombo(api,800,'CAVE RUN');call('CAVE RUN!')}
  if(boss)updBoss(api,god);
  wrapArena();
}
function moveZ(){P.z+=P.speed*TS}
const TRICKS={spin:'360',flip:'FLIP',grab:'GRAB'};
function trickDone(api,pts,bst){P.trick=0;P.tricks++;P.boost=Math.min(100,P.boost+bst);addCombo(api,pts,TRICKS[P.tkind]);api.SFX.power()}
function call(t){callout={s:t,t:0}}
function addCombo(api,base,label){ // every trick, grind, close call and big air in a row builds the combo
  P.combo++;P.comboT=200;P.maxCombo=Math.max(P.maxCombo,P.combo);const mul=Math.min(P.combo,5),pts=base*mul;api.G.score+=pts;
  pops.push({s:label+' +'+pts+(mul>1?' x'+mul:''),t:0});
  if(P.combo===3){call('NICE!')}
  if(P.combo===5){call('TRICKY!');P.boost=100;api.tone(523,.12,'square',.06);api.tone(784,.2,'square',.06,.12)}
  if(P.combo===8){call('SUPER TRICKY!!');P.boost=100;api.G.score+=2000;api.tone(784,.12,'square',.06);api.tone(1047,.3,'square',.06,.12)}
}
function grindStep(api){ // sliding along a rail or box: locked to it, sparks, points and boost
  const r=P.grind,z=pz();
  if(P.trick>0){P.trick+=TS;if(P.trick>26)trickDone(api,400,20)}
  if(!r.alive||z>r.z2){P.grind=null;P.air=true;P.vy=22;P.grinds++;addCombo(api,100+P.gT*4,r.kind==='box'?'BOX':'RAIL');api.SFX.jump();return}
  P.x+=(r.x-P.x)*.35;P.y=groundY(z)+r.top;P.speed+=(MAXS*.6-P.speed)*.1;P.vy=0;P.gT++;P.boost=Math.min(100,P.boost+.3);
  if(api.G.t%2===0)FX.push({k:'spark',x:(Math.random()-.5)*12,y:-2,vx:(Math.random()-.5)*3,vy:-Math.random()*2.5,life:14});
  if(api.G.t%6===0)api.tone(1400+Math.random()*300,.03,'square',.02);
}
function wrapArena(){ // the valley is endless while the boss fight lasts: jump back along the flat straight
  if(boss&&pz()>(N-160)*SEG){const d=150*SEG;P.z-=d;for(const e of E){e.z-=d;if(e.z2)e.z2-=d}for(const s of SHOTS)s.z-=d;if(boss)boss.z-=d;if(ped)ped.z-=d;for(const q of TRAIL)q.z-=d;for(const f of FX)if(f.z)f.z-=d}
}
function rescue(){P.fall=0;P.air=false;let s=segAt(pz());while(s.gap){P.z+=SEG;s=segAt(pz())}P.y=groundY(pz());P.vy=0}
function crash(api,god,why){
  if(P.inv>0)return;
  P.crash=40;P.inv=90;HS=5;P.speed*=.35;P.trick=0;P.autoTrick=false;P.combo=0;P.comboT=0;api.SFX.hit();api.G.shake=10;
  if(!god)P.energy-=15;
  for(let i=0;i<14;i++)FX.push({k:'snow',x:0,y:-10,vx:(Math.random()-.5)*6,vy:-Math.random()*4,life:30});
  if(P.energy<=0&&!god){P.dead=true;api.SFX.die();api.loseLife()}
}
function startBoost(api){
  if(P.boostT>0||P.boost<25||P.crash>0||(boss&&!boss.dead))return false;
  P.boostT=1;api.SFX.power();api.tone(220,.5,'sawtooth',.06,0,880);pops.push({s:'BOOST!',t:0});return true}
function startTrick(api){P.trick=1;P.tkind=['spin','grab','flip'][P.tk++%3];api.SFX.sword()}
function updEnts(api,god){
  const z=pz(),g0=GEN;
  for(const e of E){
    if(!e.alive)continue;e.t++;
    if((e.z2||e.z)<z-SEG*3){e.alive=false;continue}
    if(e.z>z+SEG*DRAW)continue;
    if(e.kind==='goat'){e.x+=e.vx;if(Math.abs(e.x)>1.25)e.vx=-e.vx}
    if(e.kind==='ball'&&e.z<z+SEG*60){e.z+=MAXS*.35;e.x+=Math.sin(e.t*.03)*.004;e.spin=(e.spin||0)+.2}
    if(e.kind==='icicle'&&e.drop>0&&!e.fall&&e.z<z+SEG*16){e.fall=true;api.tone(1800,.15,'triangle',.03,0,900)}
    if(e.kind==='icicle'&&e.fall&&e.drop>0){e.drop-=70;if(e.drop<=0){e.drop=0;api.SFX.bump();for(let i=0;i<6;i++)FX.push({k:'ice',x:0,y:0,vx:(Math.random()-.5)*5,vy:-Math.random()*3,life:20,bx:true})}}
    if(e.kind==='block'){if(e.drop>0){e.drop-=28;if(e.drop<=0){e.drop=0;api.SFX.bump();api.G.shake=6}}}
    if(e.kind==='feather'){e.z-=55;e.x+=(e.tx-e.x)*.02}
    if(e.rail){
      if(!P.grind&&!P.fall&&P.crash<=0&&z>=e.z&&z<e.z2&&Math.abs(e.x-P.x)<e.w/2+.16){const h=P.y-groundY(z);
        if((!P.air&&z-e.z<SEG*1.5)||(P.air&&P.vy<=0&&h>=e.top*.4)){P.grind=e;P.air=false;P.gT=0;if(P.trick>0&&P.trick<13)P.trick=0;pops.push({s:e.kind==='box'?'BOX SLIDE!':'GRIND!',t:0});api.tone(900,.08,'square',.05,0,1600)}}
      continue}
    if(Math.abs(e.z-z)>SEG*.6)continue;
    const hit=Math.abs(e.x-P.x)<(e.w+.2)/2;
    if(!hit&&!e.nm&&!e.pick&&!e.flat&&Math.abs(e.x-P.x)<(e.w+.2)/2+.22&&P.y-groundY(z)<(e.h||0)){e.nm=true;P.boost=Math.min(100,P.boost+12);addCombo(api,150,'CLOSE!')}
    if(!hit){if(e.kind==='gate'&&!e.lit){e.lit=true;api.checkpoint={seg:e.seg};api.SFX.power()}continue}
    if(e.kind==='gate'){if(!e.lit){e.lit=true;api.checkpoint={seg:e.seg};api.SFX.power()}continue}
    if(e.kind==='fruit'){if(P.y-groundY(z)<e.float+300){e.alive=false;P.energy=Math.min(100,P.energy+14);api.G.score+=100;api.SFX.fruit()}continue}
    if(e.kind==='gem'){if(P.y-groundY(z)<e.float+300){e.alive=false;P.boost=Math.min(100,P.boost+40);api.G.score+=200;api.SFX.power()}continue}
    if(e.kind==='ice')continue;
    if((e.kind==='block'||e.kind==='icicle')&&e.drop>200)continue;
    if(P.y-groundY(z)>e.h)continue;  // jumped over it
    if(P.inv<=0){crash(api,god);if(GEN!==g0)return;if(e.kind==='ball'||e.kind==='feather')e.alive=false}
  }
  E=E.filter(e=>e.alive||(e.z2||e.z)>z-SEG*3);
  for(const q of pops)q.t++;pops=pops.filter(q=>q.t<50);
}
function G_score(api,n){api.G.score+=n}
function updFX(){for(const f of FX){f.x+=f.vx||0;f.y+=f.vy||0;f.vy=(f.vy||0)+.15;f.life--}FX=FX.filter(f=>f.life>0)}

/* ---------- boss: the bird in ice armour, 3 phases ---------- */
function startBoss(api){
  boss={hp:6,maxHp:6,z:pz()+SEG*40,x:0,y:900,t:0,inv:0,dead:false,phase:0,deadT:0};
  api.playSong(MODE_L().bossMusic);api.SFX.squawk();api.updButtons();
}
const MODE_L=()=>DX.levels.find(l=>l.id==='2000');
function updBoss(api,god){
  const b=boss;b.t++;if(b.inv>0)b.inv--;
  const z=pz();
  if(b.dead){b.deadT++;b.y+=7;b.z+=(z+SEG*30-b.z)*.03;updPed();if(b.deadT===70)api.levelComplete();return}
  b.z+=(z+SEG*24-b.z)*.05;
  b.x=Math.sin(b.t*.018)*(b.phase===2?.75:.55);b.y=1350+Math.sin(b.t*.05)*90;
  const np=b.hp>4?0:b.hp>2?1:2;
  if(np!==b.phase){b.phase=np;api.G.shake=16;api.SFX.boss();for(let i=0;i<20;i++)FX.push({k:'ice',x:0,y:0,vx:(Math.random()-.5)*7,vy:-Math.random()*5,life:40,bx:true})}
  const every=[120,100,90][b.phase];
  if(b.t%every===every-1){
    const drops=b.phase===1?[b.x,Math.max(-.8,Math.min(.8,P.x+(Math.random()<.5?-.5:.5)))]:[b.x];
    for(const x of drops)E.push(Object.assign({},ENT_DEF.block,{kind:'block',x,z:b.z,drop:900,alive:true,t:0}));
    api.SFX.squawk();
  }
  if(b.phase===2&&b.t%every===(every>>1))E.push(Object.assign({},ENT_DEF.feather,{kind:'feather',x:b.x,tx:P.x,z:b.z,alive:true,t:0}));
  // snowballs
  for(const s of SHOTS){s.z+=s.v;s.x+=(b.x-s.x)*.16;s.life--;
    if(!b.dead&&s.z>=b.z-SEG*.5){s.life=0;if(Math.abs(s.x-b.x)<.45&&b.inv<=0){hit(api,1)}}}
  SHOTS=SHOTS.filter(s=>s.life>0);
}
function hit(api,n){const b=boss;if(!b||b.dead)return;b.hp-=n;b.inv=30;api.SFX.boss();api.G.shake=8;api.G.score+=300;
  for(let i=0;i<10;i++)FX.push({k:'ice',x:0,y:0,vx:(Math.random()-.5)*6,vy:-Math.random()*4,life:30,bx:true});
  if(b.hp<=0){b.dead=true;b.deadT=0;b.released=true;ped={z:b.z,x:b.x,h:b.y-900,vy:0,land:0};api.G.score+=3000;api.SFX.squawk();api.updButtons()}}
function updPed(){if(!ped)return;
  if(ped.h>0||ped.vy>0){ped.vy-=1.6;ped.h+=ped.vy;if(ped.h<=0){ped.h=0;if(ped.vy<-10){ped.vy=-ped.vy*.3;FX.push({k:'poof',z:ped.z,x:ped.x,life:30})}else{ped.vy=0;ped.land++}}}
  else ped.land++}
function trick(api){
  if(!P||P.crash>0||P.fall||introT<200)return;
  if((P.air||P.grind)&&!P.trick){startTrick(api);return}
  if(!P.air&&!P.grind){P.wantJump=true;P.autoTrick=true}
}
function action(api){
  if(boss&&!boss.dead){if(P.cd>0)return;P.cd=18;SHOTS.push({z:pz()+80,x:P.x,v:P.speed+95,life:60,y:P.y+300});api.SFX.bow?api.SFX.bow():api.SFX.missile();return}
  if((P.air||P.grind)&&!P.trick){startTrick(api);return}
  if(!P.air&&startBoost(api))return;
  api.tone(160,.06,'square',.05);
}
function icon(api){return boss&&!boss.dead?'❄️':'⚡'} // the trick button (🌀) is separate; this one is boost, or snowballs at the boss

/* ---------- autopilot (used by the release tests to play the whole run) ---------- */
function pilot(){
  const z=pz(),res={st:0,jump:false,trick:false};
  // jump before a crevasse when not already flying
  for(let k=1;k<=3;k++){const s=segAt(z+k*SEG);if(s.gap&&!P.air){res.jump=true;break}}
  const lanes=[-.75,-.45,-.15,.15,.45,.75];let best=P.x,bestScore=-1e9;
  for(const l of lanes){let clear=60*SEG;
    for(const e of E){if(!e.alive||e.pick||e.flat||e.kind==='gate')continue;const dz=e.z-z;if(dz<-SEG||dz>60*SEG)continue;
      const ex=e.kind==='goat'?e.x+e.vx*Math.max(0,dz/Math.max(P.speed,1)):e.x;
      if(Math.abs(ex-l)<(e.w+.34)/2)clear=Math.min(clear,dz)
      // obstacle in the way while sliding across to that lane
      const lo=Math.min(l,P.x)-(e.w+.34)/2,hi=Math.max(l,P.x)+(e.w+.34)/2,reach=Math.abs(l-P.x)/.03*Math.max(P.speed,1);
      if(dz>0&&dz<reach&&ex>lo&&ex<hi)clear=Math.min(clear,dz)}
    for(const e of E){if(!e.alive||!e.pick)continue;const dz=e.z-z;if(dz>0&&dz<30*SEG&&Math.abs(e.x-l)<.2)clear+=SEG*2}
    for(const e of E){if(!e.alive||!e.rail)continue;const dz=e.z-z;if(dz>0&&dz<25*SEG&&Math.abs(e.x-l)<e.w/2+.1)clear+=SEG*8}
    const sc=clear-Math.abs(l-P.x)*SEG*3;
    if(sc>bestScore){bestScore=sc;best=l}}
  const d=best-P.x;res.st=Math.abs(d)<.04?0:Math.sign(d);
  if(P.air&&!P.trick&&P.vy>14)res.trick=true;
  if(P.grind&&!P.trick&&P.gT===6)res.trick=true;
  return res;
}

/* ---------- drawing ---------- */
function project(p,cx,cy,cz,off){
  p.camera.x=(p.world.x||0)-cx;p.camera.y=p.world.y-cy;p.camera.z=p.world.z-cz+(off||0);
  p.screen.scale=DEPTH/FOV/p.camera.z;
  p.screen.x=W/2+p.screen.scale*p.camera.x*PXU;
  p.screen.y=H/2-p.screen.scale*p.camera.y*H/2;
  p.screen.w=p.screen.scale*RW*PXU;
}
const toScreen=(x,y,z,cx)=>{const cz=z-P.z;if(cz<=40)return null;const sc=DEPTH/cz;return{x:W/2+sc*(x*RW-cx)*PXU,y:H/2-sc*(y-camY)*H/2,s:sc}};
let lastCX=[];
const camX=()=>Math.sin(cliffT*.03)*ORB*RW*.22;
function render(ctx,api,state){
  ctx.save();ctx.scale(KS,KS);try{render1(ctx,api,state)}finally{ctx.restore()}
}
function render1(ctx,api,state){
  const roll=Math.sin(cliffT*.03)*ORB*.14+ROLL;   // the camera banks into her turns
  ctx.save();{const z=1+ORB*.18+Math.abs(ROLL)*1.2;ctx.translate(W/2,H/2);ctx.rotate(roll);ctx.scale(z,z);ctx.translate(-W/2,-H/2)}
  if(P)PZR=pz();
  renderWorld(ctx,api,state);
  ctx.restore();
  if(ORB>.01){const bh=H*.09*ORB;ctx.fillStyle='#000';ctx.fillRect(0,0,W,bh);ctx.fillRect(0,H-bh,W,bh)}
  if(P)hud(ctx,api,api.G.t);
}
function renderWorld(ctx,api,state){
  const t=api.G.t;
  drawSky(ctx,t);
  if(!P)return;
  // road
  const base=segAt(P.z),bp=(P.z%SEG)/SEG;
  let x=0,dx=-(base.curve*bp),maxY=H;const cx=P.x*RW+camX();const cyL=camY+ORB*Math.max(0,(P.y-groundY(PZR))*.9-350);
  const list=[];
  for(let n=0;n<DRAW;n++){
    const s=segs[(base.index+n)%N],looped=s.index<base.index,off=looped?N*SEG:0;
    s.p1.world.x=x;s.p2.world.x=x+dx;
    project(s.p1,cx,cyL,P.z,off);project(s.p2,cx,cyL,P.z,off);
    x+=dx;dx+=s.curve;
    s.clip=maxY;s.fogN=n/DRAW;s.cxOff=s.p1.world.x;
    list.push(s);
    if(s.p1.camera.z<=DEPTH||s.p2.screen.y>=s.p1.screen.y||s.p2.screen.y>=maxY)continue;
    drawSeg(ctx,s,n);
    maxY=s.p1.screen.y;
  }
  lastCX=list;
  drawCave(ctx,list,t);
  // sprites far to near (beyond the cave mouth they only show through the opening)
  for(let n=DRAW-1;n>0;n--){const s=list[n];if(!s||!s.deco.length)continue;
    const c=clipFor(ctx,n);for(const d of s.deco)drawDeco(ctx,s,d,t);if(c)ctx.restore();
  }
  drawTrail(ctx,list);
  drawEntsAndActors(ctx,list,t);
  drawPlayer(ctx,t);
  drawFX(ctx,t);
  post(ctx,t);
}
const CEIL=2300;
function caveRect(p){const w=p.screen.w*1.55;return{x0:p.screen.x-w,x1:p.screen.x+w,y0:p.screen.y-p.screen.scale*CEIL*H/2,y1:p.screen.y+1}}
let CAVE_MOUTH=null; // {n, r}: sprites at or beyond list index n are seen only through rect r
function clipFor(ctx,n){if(!CAVE_MOUTH||n<CAVE_MOUTH.n)return false;const r=CAVE_MOUTH.r;ctx.save();ctx.beginPath();ctx.rect(r.x0,r.y0,r.x1-r.x0,r.y1-r.y0+H);ctx.clip();return true}
function drawCave(ctx,list,t){
  CAVE_MOUTH=null;
  const ok=s=>s&&s.cave&&s.p1.camera.z>DEPTH;
  let first=-1,last=-1;for(let n=0;n<list.length;n++)if(list[n].cave){if(first<0)first=n;last=n}
  if(first<0)return;
  const inside=first===0;
  // far to near: each segment is a slice of tunnel between its near and far rectangle
  for(let n=last;n>=Math.max(first,0);n--){const s=list[n];if(!ok(s))continue;
    const A=caveRect(s.p1),B=caveRect(s.p2),fog=s.fogN,lit=(s.index%9===0);
    const wall=mix(lit?'#2f7fd0':'#163f78','#0e2f5c',fog*.8),ceil=mix(lit?'#3d8fe0':'#1d4c8a','#0e2f5c',fog*.8);
    ctx.fillStyle=ceil;ctx.beginPath();ctx.moveTo(A.x0,A.y0);ctx.lineTo(A.x1,A.y0);ctx.lineTo(B.x1,B.y0);ctx.lineTo(B.x0,B.y0);ctx.fill();
    ctx.fillStyle=wall;ctx.beginPath();ctx.moveTo(A.x0,A.y0);ctx.lineTo(B.x0,B.y0);ctx.lineTo(B.x0,B.y1);ctx.lineTo(A.x0,A.y1);ctx.fill();
    ctx.beginPath();ctx.moveTo(A.x1,A.y0);ctx.lineTo(B.x1,B.y0);ctx.lineTo(B.x1,B.y1);ctx.lineTo(A.x1,A.y1);ctx.fill();
    // glowing crystals on the walls and small icicles along the ceiling
    if(s.index%4===0&&fog<.8){const k=A.x1-A.x0;ctx.fillStyle=`rgba(120,240,255,${.9-fog})`;
      for(const side of [-1,1]){const x=side<0?A.x0+k*.04:A.x1-k*.04,y=A.y1-(A.y1-A.y0)*(.3+rnd(s.index+side)*.3),r=k*.025;
        ctx.beginPath();ctx.moveTo(x,y-r*2);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r*.8);ctx.lineTo(x-r,y);ctx.fill()}
      ctx.fillStyle=`rgba(220,248,255,${.8-fog*.6})`;for(let i=0;i<6;i++){const x=A.x0+k*(.1+i*.16),l=k*.04*(1+rnd(s.index*7+i));ctx.beginPath();ctx.moveTo(x-k*.012,A.y0);ctx.lineTo(x+k*.012,A.y0);ctx.lineTo(x,A.y0+l);ctx.fill()}}
  }
  const nr=list[first],ne=list[last];
  if(!inside&&ok(nr)){ // approaching: an ice cliff face around the cave mouth
    const r=caveRect(nr.p1),w=r.x1-r.x0,h=r.y1-r.y0;
    ctx.fillStyle=grad(ctx,r.y0-h*1.6,r.y1,[[0,'#dff3ff'],[.5,'#7fb6e6'],[1,'#3a6fae']]);
    ctx.beginPath();ctx.moveTo(r.x0-w*2.2,r.y1);ctx.lineTo(r.x0-w*1.6,r.y0-h*.8);ctx.lineTo(r.x0-w*.6,r.y0-h*1.5);ctx.lineTo(r.x0+w*.5,r.y0-h*1.2);ctx.lineTo(r.x1+w*.7,r.y0-h*1.6);ctx.lineTo(r.x1+w*1.8,r.y0-h*.7);ctx.lineTo(r.x1+w*2.2,r.y1);
    ctx.lineTo(r.x1,r.y1);ctx.lineTo(r.x1,r.y0);ctx.quadraticCurveTo((r.x0+r.x1)/2,r.y0-h*.25,r.x0,r.y0);ctx.lineTo(r.x0,r.y1);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ffffff';ctx.beginPath();ctx.moveTo(r.x0-w*1.6,r.y0-h*.8);ctx.lineTo(r.x0-w*.6,r.y0-h*1.5);ctx.lineTo(r.x0+w*.5,r.y0-h*1.2);ctx.lineTo(r.x1+w*.7,r.y0-h*1.6);ctx.lineTo(r.x1+w*1.8,r.y0-h*.7);ctx.lineTo(r.x1+w*.6,r.y0-h*1.05);ctx.lineTo(r.x0-w*.4,r.y0-h*1.1);ctx.fill();
    CAVE_MOUTH={n:first,r};
  }else if(inside&&ok(ne)&&last<list.length-1){ // inside: daylight only through the exit
    const r=caveRect(ne.p2);ctx.save();ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(r.x0,r.y0,r.x1-r.x0,r.y1-r.y0);ctx.restore();CAVE_MOUTH={n:last+1,r};
  }
  if(inside){ // everything outside the nearest slice is cave wall
    let n0=0;while(n0<=last&&!ok(list[n0]))n0++;const s=list[n0];if(s){const r=caveRect(s.p1);ctx.fillStyle='#0b2547';ctx.beginPath();ctx.rect(0,0,W,H);ctx.rect(r.x1,r.y0,-(r.x1-r.x0),r.y1-r.y0+H);ctx.fill('evenodd')}}
}
function segScreen(s,frac,xw){ // screen point on segment s at fraction frac, lateral world x (road units)
  const a=s.p1.screen,b=s.p2.screen;const sc=a.scale+(b.scale-a.scale)*frac;
  const wx=s.p1.world.x+(s.p2.world.x-s.p1.world.x)*frac;
  const camx=P.x*RW+camX();
  return{x:W/2+sc*(wx+xw*RW-camx)*PXU,y:a.y+(b.y-a.y)*frac,s:sc}
}
function drawSky(ctx,t){
  ctx.fillStyle=grad(ctx,0,H,[[0,'#2b6fd1'],[.5,'#8cc8ff'],[.62,'#e8f6ff'],[1,'#ffffff']]);ctx.fillRect(0,0,W,H);
  // sun with glow and lens flare
  const sx=W*.78-skyX*60%W,sy=H*.16;
  const g=ctx.createRadialGradient(sx,sy,2,sx,sy,90);g.addColorStop(0,'rgba(255,255,230,1)');g.addColorStop(.12,'rgba(255,245,200,.9)');g.addColorStop(1,'rgba(255,245,200,0)');
  ctx.fillStyle=g;ctx.fillRect(sx-90,sy-90,180,180);
  ctx.globalAlpha=.25;[[.3,10,'#ffd6f0'],[.55,16,'#c9f0ff'],[.8,7,'#fff3b0']].forEach(([k,r,c])=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(sx+(W/2-sx)*k*2,sy+(H*.5-sy)*k*2,r,0,7);ctx.fill()});ctx.globalAlpha=1;
  // three mountain ranges with snow caps (parallax with the curves)
  const ranges=[[.08,'#7f9cc8','#dfeaff',.34,90,.012],[.18,'#5c7db0','#f4f8ff',.42,70,.02],[.32,'#3f5f91','#ffffff',.5,55,.035]];
  for(const [px,col,cap,base,amp,f] of ranges){
    const o=skyX*W*px*4;ctx.beginPath();ctx.moveTo(0,H*.6);
    const pts=[];for(let x=0;x<=W+8;x+=8){const wx=x+o;const y=H*base-Math.abs(Math.sin(wx*f*.5))*amp-Math.sin(wx*f*1.7)*amp*.25;pts.push([x,y]);ctx.lineTo(x,y)}
    ctx.lineTo(W,H*.6);ctx.closePath();ctx.fillStyle=grad(ctx,H*base-amp,H*.6,[[0,col],[1,mix(col.length===7?col:'#5c7db0','#e8f6ff',.6)]]);ctx.fill();
    ctx.save();ctx.clip();const cut=H*base-amp*.62;ctx.fillStyle=cap;ctx.beginPath();ctx.moveTo(0,0);
    for(let x=0;x<=W+8;x+=8)ctx.lineTo(x,cut+Math.sin((x+o)*.21)*4+Math.sin((x+o)*.07)*5);ctx.lineTo(W,0);ctx.closePath();
    ctx.globalAlpha=.92;ctx.fill();ctx.globalAlpha=1;ctx.restore();
  }
  // soft clouds
  ctx.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<4;i++){const x=((i*170-skyX*W*.6-t*.08)%(W+200)+W+200)%(W+200)-100,y=30+i*14;ctx.beginPath();ctx.ellipse(x,y,46,9,0,0,7);ctx.ellipse(x+30,y-5,30,8,0,0,7);ctx.fill()}
}
function drawSeg(ctx,s,n){
  const a=s.p1.screen,b=s.p2.screen,fog=1-Math.exp(-s.fogN*s.fogN*3.2),band=Math.floor(s.index/3)%2;
  const fc=(c)=>mix(c,s.cave?'#0e2f5c':'#e3f1fb',fog*.85);
  const poly=(c,x1,w1,x2,w2)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x1-w1,a.y);ctx.lineTo(x2-w2,b.y);ctx.lineTo(x2+w2,b.y);ctx.lineTo(x1+w1,a.y);ctx.fill()};
  // snowfield across the whole width
  ctx.fillStyle=s.gap?fc('#1b2f55'):fc(band?'#eef5fb':'#e2edf7');ctx.fillRect(0,b.y,W,a.y-b.y+1);
  if(s.cave){poly(fc(band?'#cdeeff':'#b4e2ff'),a.x,a.w*1.5,b.x,b.w*1.5);poly(fc(band?'#e6f7ff':'#d4f0ff'),a.x,a.w,b.x,b.w);
    if(s.index%2===0){ctx.globalAlpha=.35;poly('#ffffff',a.x,a.w*.04,b.x,b.w*.04);ctx.globalAlpha=1}return}
  if(s.gap){ // crevasse: icy blue walls dropping into darkness
    const q=(c,x1,w1,x2,w2)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x1-w1,a.y);ctx.lineTo(x2-w2,b.y);ctx.lineTo(x2+w2,b.y);ctx.lineTo(x1+w1,a.y);ctx.fill()};
    q(fc('#0b1530'),a.x,a.w*3,b.x,b.w*3);
    ctx.fillStyle=fc('#7fd4ff');ctx.fillRect(0,b.y,W,Math.max(1,(a.y-b.y)*.15));
    return}
  // groomed piste with corduroy bands, blue edges; ramps get orange stripes
  poly(fc('#9fc3e6'),a.x,a.w*1.1,b.x,b.w*1.1);
  poly(fc(s.ramp?(band?'#ff9a3c':'#ffffff'):(band?'#ffffff':'#edf3fa')),a.x,a.w,b.x,b.w);
  if(!s.ramp){ // groomer corduroy: lines running down the slope make the speed easy to feel
    ctx.globalAlpha=.22;for(const k of [-.72,-.48,-.24,0,.24,.48,.72]){const c=band?'#c4d8ee':'#b3cbe6';poly(fc(c),a.x+a.w*k,a.w*.012,b.x+b.w*k,b.w*.012)}ctx.globalAlpha=1;}
  if(s.ramp){ctx.globalAlpha=.5;poly('#ffffff',a.x,a.w*.5,b.x,b.w*.5);ctx.globalAlpha=1}
  // sparkle
  if(n<40&&rnd(s.index)<.5){ctx.fillStyle='rgba(255,255,255,.9)';const sx=a.x+(rnd(s.index+3)-.5)*a.w*3;ctx.fillRect(sx,a.y-2,1.5,1.5)}
}
function sprBox(s,xw,wW,hW,lift){ // screen rect for a world object on segment s
  const p=segScreen(s,.5,xw);const w=p.s*wW*RW*PXU,h=p.s*hW*H/2,l=p.s*(lift||0)*H/2;return{x:p.x,y:p.y-l,w,h,s:p.s}
}
function drawDeco(ctx,s,d,t){
  if(d.k==='pine'){const r=sprBox(s,d.x,.42*d.sz,1500*d.sz);if(r.w<1||r.y-r.h>s.clip)return;pine(ctx,r.x,r.y,r.w,r.h,s.fogN)}
  else if(d.k==='pole'){const r=sprBox(s,d.x,.03,420);if(r.y-r.h>s.clip)return;ctx.fillStyle=mix(d.c,'#e3f1fb',s.fogN*.7);ctx.fillRect(r.x-Math.max(1,r.w/2),r.y-r.h,Math.max(1.5,r.w),r.h)}
}
function pine(ctx,x,y,w,h,fog){
  const dark=mix('#1f5a3a','#cfe3f5',fog*.8),lite=mix('#2f8a55','#e3f1fb',fog*.8),snow=mix('#ffffff','#e3f1fb',fog*.5);
  ctx.fillStyle='rgba(60,90,140,.18)';ctx.beginPath();ctx.ellipse(x,y,w*.6,Math.max(1,w*.12),0,0,7);ctx.fill();
  ctx.fillStyle=mix('#5a3a22','#cfe3f5',fog*.8);ctx.fillRect(x-w*.06,y-h*.18,w*.12,h*.18);
  for(let i=0;i<3;i++){const ty=y-h*(.15+i*.27),tw=w*(.55-i*.13),th=h*.42;
    ctx.fillStyle=i%2?lite:dark;ctx.beginPath();ctx.moveTo(x,ty-th);ctx.lineTo(x+tw,ty);ctx.lineTo(x-tw,ty);ctx.fill();
    ctx.fillStyle=snow;ctx.beginPath();ctx.moveTo(x,ty-th);ctx.lineTo(x+tw*.45,ty-th*.55);ctx.lineTo(x-tw*.45,ty-th*.55);ctx.fill()}
}
function drawEntsAndActors(ctx,list,t){
  // gather drawables with their segment, draw far to near
  const items=[];
  for(const e of E){if(!e.alive||e.rail)continue;const n=Math.floor((e.z-P.z)/SEG)-Math.floor(0);const si=Math.floor(e.z/SEG)-Math.floor(P.z/SEG);if(si<0||si>=DRAW-1)continue;items.push({d:e.z,e,s:list[si]})}
  if(introBird){const si=Math.floor(introBird.z/SEG)-Math.floor(P.z/SEG);if(si>=0&&si<DRAW-1)items.push({d:introBird.z,bird:introBird,s:list[si]})}
  if(boss){const si=Math.floor(boss.z/SEG)-Math.floor(P.z/SEG);if(si>=0&&si<DRAW-1)items.push({d:boss.z,boss:true,s:list[si]})}
  if(ped){const si=Math.floor(ped.z/SEG)-Math.floor(P.z/SEG);if(si>=0&&si<DRAW-1)items.push({d:ped.z,ped:true,s:list[si]})}
  for(const e of E){if(!e.rail||!e.alive)continue;const n=Math.round((e.z2-e.z-SEG/2)/SEG);
    for(let k=0;k<n;k++){const zp=e.z+k*SEG,si=Math.floor(zp/SEG)-Math.floor(P.z/SEG);if(si>=1&&si<DRAW-2)items.push({d:zp+SEG*.5,rail:e,k,s:list[si]})}}
  for(const sh of SHOTS){const si=Math.floor(sh.z/SEG)-Math.floor(P.z/SEG);if(si>=0&&si<DRAW-1)items.push({d:sh.z,shot:sh,s:list[si]})}
  items.sort((a,b)=>b.d-a.d);
  for(const it of items){const s=it.s;if(!s||s.p1.camera.z<=DEPTH)continue;const fr=(it.d%SEG)/SEG;
    const cl=it.boss?false:clipFor(ctx,list.indexOf(s));try{
    if(it.boss){drawBoss(ctx,s,fr,t);continue}
    if(it.bird){const p=segScreen(s,fr,it.bird.x),w=Math.max(42,p.s*.9*RW*PXU),y=p.y-p.s*it.bird.y*H/2;drawPedros(ctx,p.x,y+w*.21,w*.14,t,true);drawBirdAt(ctx,p.x,y,w,t,false);continue}
    if(it.ped){const p=segScreen(s,fr,ped.x),hpx=p.s*HERO_H*.85*H/2,w=hpx/116*34,y=p.y-p.s*ped.h*H/2;
      ctx.fillStyle='rgba(30,60,110,.25)';ctx.beginPath();ctx.ellipse(p.x,p.y,w*.6,Math.max(1,w*.12),0,0,7);ctx.fill();
      drawPedros(ctx,p.x,y-hpx,w,t,ped.h>0,ped.land>20);ped._sx=p.x;ped._sy=y-hpx;continue}
    if(it.rail){drawRail(ctx,it.rail,it.k,it.s,list,t);continue}
    if(it.shot){const p=segScreen(s,fr,it.shot.x);const r=Math.max(2,p.s*90*H/2);const y=p.y-p.s*(it.shot.y-groundY(it.shot.z))*H/2;
      ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(p.x,y,r,0,7);ctx.fill();ctx.fillStyle='#bfe3ff';ctx.beginPath();ctx.arc(p.x+r*.3,y+r*.3,r*.5,0,7);ctx.fill();continue}
    drawEnt(ctx,it.e,s,fr,t)}finally{if(cl)ctx.restore()}}
}
function drawEnt(ctx,e,s,fr,t){
  const p=segScreen(s,fr,e.x),k=p.s,fog=s.fogN;if(p.y-5>s.clip&&e.kind!=='block')return;
  const ww=v=>k*v*RW*PXU,hh=v=>k*v*H/2;
  ctx.save();ctx.globalAlpha=1-fog*.6;
  // soft shadow
  if(!e.flat){ctx.fillStyle='rgba(40,70,120,.22)';ctx.beginPath();ctx.ellipse(p.x,p.y,ww(e.w*.6),Math.max(1,ww(e.w)*.12),0,0,7);ctx.fill()}
  switch(e.kind){
    case'rock':{const w=ww(.3),h=hh(200);ctx.fillStyle=grad(ctx,p.y-h,p.y,[[0,'#a9b3c2'],[1,'#4a5568']]);ctx.beginPath();ctx.moveTo(p.x-w/2,p.y);ctx.lineTo(p.x-w*.3,p.y-h*.8);ctx.lineTo(p.x+w*.1,p.y-h);ctx.lineTo(p.x+w/2,p.y-h*.3);ctx.lineTo(p.x+w/2,p.y);ctx.fill();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(p.x-w*.3,p.y-h*.8);ctx.lineTo(p.x+w*.1,p.y-h);ctx.lineTo(p.x+w*.25,p.y-h*.75);ctx.lineTo(p.x-w*.1,p.y-h*.7);ctx.fill();break}
    case'tree':pine(ctx,p.x,p.y,ww(.42),hh(1500),0);break;
    case'snowman':{const r1=ww(.15),r2=ww(.11),r3=ww(.08);
      ctx.fillStyle=grad(ctx,p.y-r1*2,p.y,[[0,'#ffffff'],[1,'#c9dcef']]);ctx.beginPath();ctx.arc(p.x,p.y-r1,r1,0,7);ctx.arc(p.x,p.y-r1*2-r2*.8,r2,0,7);ctx.arc(p.x,p.y-r1*2-r2*2-r3*.4,r3,0,7);ctx.fill();
      ctx.fillStyle='#ff7a1a';ctx.fillRect(p.x,p.y-r1*2-r2*2-r3*.5,r3*.9,Math.max(1,r3*.25));ctx.fillStyle='#222';ctx.fillRect(p.x-r3*.4,p.y-r1*2-r2*2-r3*.8,Math.max(1,r3*.18),Math.max(1,r3*.18));ctx.fillRect(p.x+r3*.2,p.y-r1*2-r2*2-r3*.8,Math.max(1,r3*.18),Math.max(1,r3*.18));
      ctx.fillStyle='#d62a4a';ctx.fillRect(p.x-r2,p.y-r1*2-r2*.4-r2*.6,r2*2,Math.max(1,r2*.3));break}
    case'goat':{const w=ww(.32),h=hh(430),f=e.vx>0?1:-1,leg=Math.sin(e.t*.3)*w*.06;
      ctx.fillStyle='#f4f1ea';ctx.beginPath();ctx.ellipse(p.x,p.y-h*.55,w*.42,h*.22,0,0,7);ctx.fill();
      ctx.fillStyle='#3b3530';[-.3,-.15,.15,.3].forEach((o,i)=>ctx.fillRect(p.x+o*w+(i%2?leg:-leg),p.y-h*.38,Math.max(1,w*.06),h*.38));
      ctx.fillStyle='#f4f1ea';ctx.beginPath();ctx.ellipse(p.x+f*w*.45,p.y-h*.8,w*.14,h*.13,0,0,7);ctx.fill();
      ctx.strokeStyle='#6b5a44';ctx.lineWidth=Math.max(1,w*.04);ctx.beginPath();ctx.arc(p.x+f*w*.42,p.y-h*.92,w*.1,Math.PI,Math.PI*1.9);ctx.stroke();
      ctx.fillStyle='#222';ctx.fillRect(p.x+f*w*.5,p.y-h*.83,Math.max(1,w*.03),Math.max(1,w*.03));break}
    case'ball':{const r=ww(.16)*(1+Math.min(1,e.t/300)*.3);ctx.save();ctx.translate(p.x,p.y-r);ctx.rotate(e.spin||0);
      ctx.fillStyle=grad(ctx,-r,r,[[0,'#ffffff'],[1,'#b9d3ea']]);ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.fillStyle='rgba(120,160,200,.5)';ctx.fillRect(-r*.5,-r*.1,r*.4,r*.15);ctx.fillRect(r*.1,r*.3,r*.35,r*.12);ctx.restore();break}
    case'ice':{const w=ww(e.w),h=Math.max(2,w*.1);ctx.fillStyle='rgba(140,220,255,.55)';ctx.beginPath();ctx.ellipse(p.x,p.y,w/2,h,0,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(p.x-w*.2,p.y-h*.3,w*.15,Math.max(1,h*.2));break}
    case'fruit':{const r=ww(.09),y=p.y-hh(e.float)+Math.sin(t*.1+e.seg)*r*.3;ctx.fillStyle='rgba(255,80,120,.25)';ctx.beginPath();ctx.arc(p.x,y,r*1.8,0,7);ctx.fill();
      ctx.fillStyle=grad(ctx,y-r,y+r,[[0,'#ff6b6b'],[1,'#b3102a']]);ctx.beginPath();ctx.arc(p.x-r*.35,y,r,0,7);ctx.arc(p.x+r*.35,y,r,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.globalAlpha*=.7;ctx.fillRect(p.x-r*.8,y-r*.5,Math.max(1,r*.3),Math.max(1,r*.5));ctx.globalAlpha=1-fog*.6;
      ctx.fillStyle='#43d17f';ctx.beginPath();ctx.ellipse(p.x+r*.4,y-r*1.1,r*.45,r*.2,-.5,0,7);ctx.fill();break}
    case'gem':{const r=ww(.1),y=p.y-hh(e.float)+Math.sin(t*.12+e.seg)*r*.3;ctx.save();ctx.translate(p.x,y);ctx.rotate(t*.05);
      ctx.fillStyle='rgba(92,242,255,.3)';ctx.beginPath();ctx.arc(0,0,r*2,0,7);ctx.fill();ctx.fillStyle=grad(ctx,-r,r,[[0,'#e8fdff'],[1,'#2fb8ff']]);ctx.beginPath();ctx.moveTo(0,-r*1.3);ctx.lineTo(r,0);ctx.lineTo(0,r*1.3);ctx.lineTo(-r,0);ctx.fill();ctx.restore();break}
    case'gate':{const l=segScreen(s,fr,-1.05),r=segScreen(s,fr,1.05),h=hh(900);ctx.fillStyle=e.lit?'#ff3fa4':'#2f7bff';ctx.fillRect(l.x-2,l.y-h,Math.max(2,ww(.03)),h);ctx.fillRect(r.x-2,r.y-h,Math.max(2,ww(.03)),h);
      ctx.fillStyle=e.lit?'rgba(255,63,164,.85)':'rgba(47,123,255,.85)';ctx.fillRect(l.x,l.y-h,r.x-l.x,h*.18);ctx.fillStyle='#fff';ctx.font='bold '+Math.max(6,h*.13|0)+'px Rubik,sans-serif';ctx.textAlign='center';ctx.fillText('CHECKPOINT',(l.x+r.x)/2,l.y-h+h*.14);break}
    case'icicle':{const w=ww(.2),h=hh(520),lift=hh(e.drop||0),y=p.y-lift;
      if(e.drop>0){ctx.fillStyle='rgba(20,60,120,.35)';ctx.beginPath();ctx.ellipse(p.x,p.y,w*.6*(1-e.drop/2600),Math.max(1,w*.12),0,0,7);ctx.fill()}
      ctx.fillStyle=grad(ctx,y-h,y,[[0,'#e8fbff'],[1,'#6fc8ff']]);ctx.beginPath();ctx.moveTo(p.x-w/2,y-h);ctx.lineTo(p.x+w/2,y-h);ctx.lineTo(p.x+w*.08,y);ctx.lineTo(p.x-w*.08,y);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(p.x-w*.3,y-h,Math.max(1,w*.12),h*.6);break}
    case'block':{const w=ww(.34),h=hh(460),lift=hh(e.drop||0);
      if(e.drop>0){ctx.fillStyle='rgba(30,60,110,.35)';ctx.beginPath();ctx.ellipse(p.x,p.y,w*.6*(1-e.drop/1200),Math.max(1,w*.1),0,0,7);ctx.fill()}
      const y=p.y-lift;ctx.fillStyle=grad(ctx,y-h,y,[[0,'#e6fbff'],[1,'#5fb6e8']]);ctx.fillRect(p.x-w/2,y-h,w,h);ctx.fillStyle='rgba(255,255,255,.7)';ctx.fillRect(p.x-w*.35,y-h*.9,w*.12,h*.6);ctx.strokeStyle='#3b8fc9';ctx.lineWidth=1;ctx.strokeRect(p.x-w/2,y-h,w,h);break}
    case'feather':{const w=ww(.25),y=p.y-hh(300);ctx.save();ctx.translate(p.x,y);ctx.rotate(t*.25);ctx.fillStyle='#e8f4ff';ctx.beginPath();ctx.ellipse(0,0,w*.5,w*.16,0,0,7);ctx.fill();ctx.fillStyle='#5cf2ff';ctx.fillRect(-1,-1,2,2);ctx.restore();break}
  }
  ctx.restore();
}
function drawBirdAt(ctx,x,y,w,t,flip,shrink){ // the shared vector bird, w = wingspan in pixels
  const k=w/210*(shrink===undefined?1:shrink);ctx.save();if(flip){ctx.translate(x,0);ctx.scale(-1,1);ctx.translate(-x,0)}window.DXART.bird(ctx,x,y,k,t);ctx.restore()}
function drawPedros(ctx,x,y,w,t,hang,wave){ // y = top (his hands when hanging), w = his width
  const k=w/34;window.DXART.pedros(ctx,x,y+(hang?112:116)*k,k,t,hang?'hang':wave?'wave':'stand')}
function drawRail(ctx,e,k,s,list,t){ // one segment-long piece of a rail or a box
  const i=list.indexOf(s);const s2=list[i+1];if(!s2||s.p1.camera.z<=DEPTH)return;
  const a=segScreen(s,0,e.x),b=segScreen(s2,0,e.x);if(a.y-4>s.clip)return;
  const ha=a.s*e.top*H/2,hb=b.s*e.top*H/2;
  if(e.kind==='box'){const wa=a.s*e.w*RW*PXU/2,wb=b.s*e.w*RW*PXU/2;
    ctx.fillStyle='#7b2fd6';ctx.beginPath();ctx.moveTo(a.x-wa,a.y);ctx.lineTo(a.x-wa,a.y-ha);ctx.lineTo(a.x+wa,a.y-ha);ctx.lineTo(a.x+wa,a.y);ctx.fill();
    ctx.fillStyle=k%2?'#ff3fa4':'#ff6fc0';ctx.beginPath();ctx.moveTo(a.x-wa,a.y-ha);ctx.lineTo(b.x-wb,b.y-hb);ctx.lineTo(b.x+wb,b.y-hb);ctx.lineTo(a.x+wa,a.y-ha);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillRect(a.x-wa,a.y-ha,wa*2,Math.max(1,ha*.12));return}
  const lw=Math.max(1.5,a.s*40*H/2);
  if(k%3===0){ctx.fillStyle='#4a5568';ctx.fillRect(a.x-lw*.4,a.y-ha,lw*.8,ha)}
  ctx.strokeStyle='#e8eef8';ctx.lineWidth=lw;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y-ha);ctx.lineTo(b.x,b.y-hb);ctx.stroke();
  ctx.strokeStyle='#ffd23f';ctx.lineWidth=lw*.35;ctx.beginPath();ctx.moveTo(a.x,a.y-ha-lw*.2);ctx.lineTo(b.x,b.y-hb-lw*.2);ctx.stroke();
}
function drawTrail(ctx,list){ // grooves the board cuts in the snow behind her
  const pt=q=>{const si=Math.floor(q.z/SEG)-Math.floor(P.z/SEG),s=list[si];if(si<1||!s)return null;return segScreen(s,(q.z%SEG)/SEG,q.x)};
  ctx.lineCap='round';
  for(let i=1;i<TRAIL.length;i++){const q0=TRAIL[i-1],q1=TRAIL[i];if(q0.x===null||q1.x===null)continue;const a=pt(q0),b=pt(q1);if(!a||!b)continue;
    ctx.strokeStyle='rgba(120,160,205,.55)';ctx.lineWidth=Math.max(1.5,a.s*.05*RW*PXU);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=Math.max(1,a.s*.015*RW*PXU);ctx.beginPath();ctx.moveTo(a.x-a.s*.03*RW*PXU,a.y);ctx.lineTo(b.x-b.s*.03*RW*PXU,b.y);ctx.stroke()}
}
function drawBoss(ctx,s,fr,t){
  const b=boss,p=segScreen(s,fr,b.x),k=p.s;const y=p.y-k*(b.y)*H/2,w=k*.75*RW*PXU;
  // shadow on the snow
  ctx.fillStyle='rgba(30,60,110,.25)';ctx.beginPath();ctx.ellipse(p.x,p.y,w*.5,Math.max(1,w*.08),0,0,7);ctx.fill();
  if(!b.released)drawPedros(ctx,p.x,y+w*.25,w*.165,t,true);
  ctx.save();if(b.inv>0&&b.inv%6<3)ctx.globalAlpha=.55;drawBirdAt(ctx,p.x,y,w*1.2,t,false);ctx.restore();
  // ice armour, breaking off in phases
  if(!b.dead&&b.phase<2){ctx.save();ctx.globalAlpha=.75;ctx.fillStyle=grad(ctx,y-w*.3,y+w*.2,[[0,'#e6fbff'],[1,'#5fb6e8']]);
    const plates=b.phase===0?[[-.25,-.1],[0,-.15],[.22,-.08],[-.1,.08],[.12,.1]]:[[-.2,-.05],[.15,.05]];
    for(const [ox,oy] of plates){ctx.beginPath();ctx.moveTo(p.x+ox*w,y+oy*w-w*.08);ctx.lineTo(p.x+ox*w+w*.08,y+oy*w);ctx.lineTo(p.x+ox*w,y+oy*w+w*.08);ctx.lineTo(p.x+ox*w-w*.08,y+oy*w);ctx.fill()}
    ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(1,w*.012);ctx.beginPath();ctx.moveTo(p.x-w*.3,y-w*.22);ctx.lineTo(p.x+w*.3,y-w*.22);ctx.stroke();ctx.restore()}
  if(!b.dead&&b.phase===2){ctx.fillStyle='rgba(255,40,60,.8)';ctx.beginPath();ctx.arc(p.x-w*.33,y-w*.12,Math.max(1.5,w*.03),0,7);ctx.fill()}
  if(b.portal){const r=w*1.2*b.portal;for(let i=5;i>0;i--){ctx.fillStyle=`hsla(${(t*4+i*50)%360},90%,${45+i*6}%,.8)`;ctx.beginPath();ctx.ellipse(p.x,y,r*i/5,r*1.4*i/5,0,0,7);ctx.fill()}}
}
function drawDaniela(ctx,x,y,sc,lean,spin,t,crash,kind,air,grind){
  // Seen from behind: the board points down the slope (nose away from us), narrow and about her height long.
  // Turning yaws the board into the turn; a 360 swings it all the way round.
  ctx.save();ctx.translate(x,y);ctx.scale(sc,sc);
  if(crash>0)ctx.rotate(Math.sin(crash*.5)*.8);
  if(spin>0&&kind==='flip'){ctx.translate(0,-30);ctx.rotate(spin*Math.PI*2);ctx.translate(0,30)}
  const ang=.22+lean*.45+(spin>0&&kind==='spin'?spin*Math.PI*2:0)+(grind?.25:0);
  const hx=Math.sin(ang)*25,hy=-Math.cos(ang)*15;          // half the board: sideways it looks long, pointing away it is foreshortened
  const nose=[hx,-5+hy],tail=[-hx,-5-hy];
  // board: dark edge, deck, stripe; nose a touch narrower (further away)
  ctx.lineCap='round';
  const deck=(w,c)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(tail[0],tail[1]);ctx.lineTo(nose[0],nose[1]);ctx.stroke()};
  deck(12,'#160c2b');deck(9,'#c23bd9');
  ctx.strokeStyle='#ff5cf0';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(tail[0]*.8,tail[1]*.8-1);ctx.lineTo(nose[0]*.8,nose[1]*.8-1);ctx.stroke();
  ctx.fillStyle='#5cf2ff';ctx.beginPath();ctx.arc(nose[0],nose[1],2,0,7);ctx.fill();
  // feet on the bindings, one behind the other along the board
  const ff=[hx*.42,-5+hy*.42],bf=[-hx*.42,-5-hy*.42];
  ctx.fillStyle='#222';for(const f of [ff,bf])ctx.fillRect(f[0]-5,f[1]-3,10,5);
  const c=(spin>0&&kind==='grab')?10:air?5:3;                // knee bend
  const hipF=[4+hx*.12,-32+c-2],hipB=[-4-hx*.12,-32+c];
  ctx.strokeStyle='#3d5a2a';ctx.lineWidth=6.5;ctx.lineJoin='round';ctx.beginPath();
  ctx.moveTo(ff[0],ff[1]-2);ctx.lineTo((ff[0]+hipF[0])/2+5,(ff[1]+hipF[1])/2);ctx.lineTo(hipF[0],hipF[1]);
  ctx.moveTo(bf[0],bf[1]-2);ctx.lineTo((bf[0]+hipB[0])/2-5,(bf[1]+hipB[1])/2);ctx.lineTo(hipB[0],hipB[1]);ctx.stroke();
  ctx.fillStyle='#2a1a10';ctx.fillRect(ff[0]-5,ff[1]-6,10,4);ctx.fillRect(bf[0]-5,bf[1]-6,10,4);
  // body turned sideways: slimmer jacket and cape
  const wv=Math.sin(t*.3)*3-lean*4;ctx.fillStyle='#c0262d';ctx.beginPath();ctx.moveTo(-8,-50+c);ctx.lineTo(8,-50+c);ctx.lineTo(12+wv,-27+c);ctx.lineTo(-12+wv,-27+c);ctx.fill();
  ctx.fillStyle='#8f1a20';ctx.fillRect(-8,-50+c,16,3);
  // arms out for balance (front hand toward the nose), or one hand grabbing the board
  const grab=spin>0&&kind==='grab';
  const hf=grab?[nose[0]*.6,nose[1]*.6-2]:[16+hx*.5,-40+c+hy*.4-lean*6],hb=[-17-hx*.4,-46+c+lean*6];
  ctx.strokeStyle='#4f8a3a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(6,-46+c);ctx.lineTo((6+hf[0])/2+2,(-46+c+hf[1])/2);ctx.lineTo(hf[0],hf[1]);
  ctx.moveTo(-6,-46+c);ctx.lineTo((-6+hb[0])/2,(-46+c+hb[1])/2+2);ctx.lineTo(hb[0],hb[1]);ctx.stroke();
  ctx.fillStyle='#ffd3a8';ctx.beginPath();ctx.arc(hf[0],hf[1],3,0,7);ctx.arc(hb[0],hb[1],3,0,7);ctx.fill();
  // head from behind: blonde hair, pink headband, swinging ponytail
  ctx.fillStyle='#f2c14e';ctx.beginPath();ctx.arc(0,-57+c,8,0,7);ctx.fill();
  ctx.fillStyle='#d9a531';ctx.beginPath();ctx.arc(0,-54+c,6,0,Math.PI);ctx.fill();
  ctx.fillStyle='#ff3fa4';ctx.fillRect(-8,-62+c,16,3);
  const pt=Math.sin(t*.25)*4-lean*7;ctx.strokeStyle='#f2c14e';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,-62+c);ctx.quadraticCurveTo(pt,-54+c,pt*1.5,-42+c);ctx.stroke();
  ctx.restore();
}
function drawPlayer(ctx,t){
  const z=PZR,s0=segAt(P.z);const si=Math.floor(z/SEG)-Math.floor(P.z/SEG);const s=lastCX[si];if(!s)return;
  const fr=(z%SEG)/SEG,g=segScreen(s,fr,P.x);const sc=g.s*HERO_H*H/2/62;
  const air=Math.max(0,P.y-groundY(z));const y=g.y-g.s*air*H/2;
  if(P.fall){const k=Math.min(1,P.fall/40);ctx.globalAlpha=1-k}
  // shadow shows how high she is
  if(!segAt(z).gap){ctx.fillStyle='rgba(30,60,110,.28)';ctx.beginPath();ctx.ellipse(g.x,g.y,16*sc*(1-Math.min(.6,air/2000)),7*sc,0,0,7);ctx.fill()}
  if(P.inv>0&&P.crash<=0&&Math.floor(P.inv/4)%2===0){ctx.globalAlpha=1;return}
  {const q=P.sq||0,e=P.st||0;ctx.save();ctx.translate(g.x,y);ctx.scale(1+q*.2-e*.08,1-q*.24+e*.14);ctx.translate(-g.x,-y);   // squash on landing, stretch on take-off
  drawDaniela(ctx,g.x,y,sc,P.lean,P.trick/26,t,P.crash,P.tkind,P.air,P.grind);ctx.restore()}ctx.globalAlpha=1;
  P._sx=g.x;P._sy=y;P._sc=sc;
}
function drawFX(ctx,t){
  for(const f of FX){
    if(f.k==='line'){const a=f.x*6.283,r0=H*(.25+f.y*.2)+(8-f.life)*14,r1=r0+H*.25;ctx.strokeStyle='rgba(255,255,255,'+(f.life/10)+')';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(W/2+Math.cos(a)*r0,H*.45+Math.sin(a)*r0*.7);ctx.lineTo(W/2+Math.cos(a)*r1,H*.45+Math.sin(a)*r1*.7);ctx.stroke();continue}
    const sx=(P._sx||W/2)+f.x*(P._sc||1)*2,sy=(P._sy||H*.85)+f.y*(P._sc||1)*2;
    if(f.k==='heart'){const hx=(P._sx+(ped&&ped._sx||P._sx))/2+f.x*3,hy=Math.min(P._sy,ped&&ped._sy||P._sy)-20-(70-f.life)*.8;ctx.globalAlpha=Math.min(1,f.life/20);ctx.fillStyle='#ff3fa4';
      ctx.beginPath();ctx.arc(hx-3,hy,3.5,0,7);ctx.arc(hx+3,hy,3.5,0,7);ctx.moveTo(hx-6.5,hy+1);ctx.lineTo(hx,hy+8);ctx.lineTo(hx+6.5,hy+1);ctx.fill();ctx.globalAlpha=1;continue}
    if(f.k==='poof'){if(ped&&ped._sx){ctx.fillStyle='rgba(255,255,255,'+(f.life/30)+')';const r=(30-f.life)*.9;ctx.beginPath();ctx.ellipse(ped._sx,ped._sy+20,r*1.6,r*.5,0,0,7);ctx.fill()}continue}
    ctx.fillStyle=f.k==='ice'?'rgba(170,230,255,.9)':f.k==='spark'?((f.life>>1)%2?'#ffd23f':'#ffffff'):'rgba(255,255,255,.9)';
    if(f.bx){ctx.fillRect(W/2+f.x*6,H*.35+f.y*6,3,3);continue}
    ctx.fillRect(sx,sy,f.r||2.5,f.r||2.5);
  }
  // floating trick text
  // small and up in the sky, never over the slope (only the newest one)
  if(callout){const c=callout,k=Math.min(1,c.t/8),a=c.t>60?1-(c.t-60)/20:1;ctx.save();ctx.globalAlpha=Math.max(0,a);ctx.translate(W/2,H*.3);ctx.scale(.6+k*.4+Math.sin(c.t*.3)*.03,.6+k*.4);
    ctx.font='900 22px Rubik,sans-serif';ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='#160c2b';ctx.strokeText(c.s,0,0);
    ctx.fillStyle=grad(ctx,-18,4,[[0,'#ffe066'],[.5,'#ff5cf0'],[1,'#5cf2ff']]);ctx.fillText(c.s,0,0);ctx.restore()}
  const q=pops[pops.length-1];if(q){ctx.globalAlpha=Math.min(1,(50-q.t)/15);ctx.fillStyle='#ff3fa4';ctx.font='900 9px Rubik,sans-serif';ctx.textAlign='center';ctx.lineWidth=2;ctx.strokeStyle='#fff';
    const y=H*.24-q.t*.1;ctx.strokeText(q.s,W/2,y);ctx.fillText(q.s,W/2,y)}
  ctx.globalAlpha=1;
}
function post(ctx,t){
  const sp=P.speed/MAXS;if(sp>.8&&!segAt(P.z).cave){ctx.strokeStyle=`rgba(255,255,255,${(sp-.8)*1.6})`;ctx.lineWidth=1;
    for(let i=0;i<8;i++){const a=rnd(i+(t>>1)%17)*6.283,r0=H*.42,x=W/2+Math.cos(a)*r0*1.4,y=H*.5+Math.sin(a)*r0;if(Math.abs(Math.cos(a))<.5)continue;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*28,y+Math.sin(a)*20);ctx.stroke()}}
  if(HS>0){ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(0,0,W,H)}
  // falling snow in front of everything
  const cv=segAt(P.z).cave;ctx.fillStyle=cv?'rgba(150,230,255,.6)':'rgba(255,255,255,.85)';
  for(let i=0;i<(cv?14:40);i++){const sp=.6+rnd(i)*1.6,x=((rnd(i+50)*W+Math.sin(t*.02+i)*20-skyX*W*.8*sp)%W+W)%W,y=((rnd(i+90)*H+t*sp*(1+P.speed/MAXS))%H);ctx.fillRect(x,y,sp>1.6?2.5:1.5,sp>1.6?2.5:1.5)}
  // soft vignette and a cold blue tint at the edges
  const v=ctx.createRadialGradient(W/2,H*.6,H*.3,W/2,H*.6,Math.max(W,H)*.8);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(20,40,90,.35)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  if(cv){ctx.fillStyle='rgba(40,110,220,.14)';ctx.fillRect(0,0,W,H)}
  if(P.boostT>0){ctx.fillStyle='rgba(92,242,255,'+(.08+Math.sin(t*.4)*.04)+')';ctx.fillRect(0,0,W,H);
    const g=ctx.createRadialGradient(W/2,H*.45,H*.2,W/2,H*.45,W*.7);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(180,240,255,.35)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
}
function hud(ctx,api,t){
  const G=api.G,nr=W<512,hb=nr?40:26;
  ctx.fillStyle=grad(ctx,0,hb,[[0,'rgba(10,30,70,.8)'],[1,'rgba(10,30,70,.35)']]);ctx.fillRect(0,0,W,hb);
  // energy
  const e=Math.max(0,P.energy)/100,low=e<.25&&(t>>3)%2;
  ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(6,6,104,10);
  ctx.fillStyle=grad(ctx,6,16,low?[[0,'#ffd23f'],[1,'#ff3b3b']]:[[0,'#9dff9a'],[1,'#1fae4a']]);ctx.fillRect(8,8,100*e,6);
  ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.strokeRect(6.5,6.5,103,9);
  // combo counter under the meters
  if(P.combo>1){ctx.fillStyle='#ffd23f';ctx.font='900 10px Rubik,sans-serif';ctx.textAlign='left';ctx.fillText('COMBO x'+P.combo,6,nr?52:38);
    ctx.fillStyle='rgba(255,210,63,.6)';ctx.fillRect(6,nr?55:41,60*P.comboT/200,2)}
  // boost meter
  const b=P.boost/100;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(6,18,104,6);ctx.fillStyle=P.boostT>0?((t>>1)%2?'#ffffff':'#5cf2ff'):P.boost>=25?((t>>3)%2?'#5cf2ff':'#9ff8ff'):'#2fb8ff';ctx.fillRect(7,19,102*b,4);
  ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect(6+104*.25,18,1,6);
  // lives
  for(let i=0;i<Math.min(5,G.lives);i++){const x=122+i*13,y=7;ctx.fillStyle='#ff5fa2';ctx.beginPath();ctx.arc(x-3,y+2,3.2,0,7);ctx.arc(x+3,y+2,3.2,0,7);ctx.moveTo(x-6,y+3);ctx.lineTo(x,y+9);ctx.lineTo(x+6,y+3);ctx.fill()}
  // score
  const s=String(G.score).padStart(7,'0');ptext(ctx,s,W-6-s.length*8+2,nr?26:6,2,'#fff');
  // progress down the mountain
  const prog=Math.min(1,pz()/(BOSS_SEG*SEG));const px=nr?6:200,pw=nr?W-120:W-px-80,py=nr?30:12;
  ctx.fillStyle='rgba(255,255,255,.3)';ctx.fillRect(px,py,pw,3);ctx.fillStyle='#ff3fa4';ctx.fillRect(px+pw*prog-3,py-3,6,9);ctx.fillStyle='#ffd23f';ctx.fillRect(px+pw-3,py-3,6,9);
  // boss health
  if(boss&&!boss.dead){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(W/2-80,H-16,160,10);ctx.fillStyle=grad(ctx,H-14,H-8,[[0,'#bfefff'],[1,'#2f7bff']]);ctx.fillRect(W/2-78,H-14,156*boss.hp/boss.maxHp,6)}
}

/* ---------- decade renderer pieces the engine still uses ---------- */
const R={
  resize(w,h){KS=(h||720)/H;W=w/KS},
  card(ctx,L,t){ctx.save();ctx.scale(KS,KS);try{this.card1(ctx,L,t)}finally{ctx.restore()}},
  card1(ctx,L,t){
    const k=Math.min(1,t/20);ctx.fillStyle=`rgba(8,20,48,${.85*k})`;ctx.fillRect(0,0,W,H);
    const sc=10,w=ptext(ctx,L.year,0,-300,sc,'#000',false),x=Math.round(W/2-w/2);
    ctx.save();ctx.shadowColor='#5cf2ff';ctx.shadowBlur=24;ptext(ctx,L.year,x,84,sc,(t>>3)%2?'#e8fdff':'#ffffff');ctx.restore();
    ctx.fillStyle=grad(ctx,0,0,[[0,'#5cf2ff'],[1,'#ff3fa4']]);ctx.fillRect(W/2-110,160,220*Math.min(1,t/40),3);
    ctx.fillStyle='#e8fdff';ctx.font='900 18px Rubik,sans-serif';ctx.textAlign='center';ctx.fillText('SNOW PEAK RUSH',W/2,196);
  },
  warpIn(ctx,L,t){ctx.save();ctx.scale(KS,KS);try{this.warpIn1(ctx,L,t)}finally{ctx.restore()}},
  warpIn1(ctx,L,t){const k=1-t/60;if(k<=0)return;ctx.fillStyle=`rgba(255,255,255,${k})`;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle=`rgba(92,242,255,${k})`;ctx.lineWidth=2;for(let i=0;i<24;i++){const a=i/24*6.28,r1=40*(1-k)+10,r2=r1+H*k;ctx.beginPath();ctx.moveTo(W/2+Math.cos(a)*r1,H/2+Math.sin(a)*r1);ctx.lineTo(W/2+Math.cos(a)*r2,H/2+Math.sin(a)*r2);ctx.stroke()}},
  // unused side-view hooks kept so the engine never trips
  sky(){},back(){},tile(){},hud(){},text(){},heart(){},portal(){},shot(){},ride(){},thing(){},fruit(){},
};

const MODE={
  init:(api,opts)=>reset(api,opts),
  update,render,action,icon,trick,
  hitBoss:(api,n)=>{if(boss){boss.inv=0;hit(api,n)}},
  clearFrames:400,noCutscenes:true,
  get boss(){return boss},get player(){return P},
  get autopilot(){return autopilot},set autopilot(v){autopilot=v},
  get entities(){return E},get bossSeg(){return BOSS_SEG},get caveSeg(){return[CAVE_START,CAVE_END]},get cliffSeg(){return CLIFF_SEG},get ped(){return ped},get rescued(){return !!(ped&&ped.land>20)},
  get state(){return{z:pz(),seg:Math.floor(pz()/SEG),N,BOSS_SEG,CP_SEG,fall:P&&P.fall,air:P&&P.air,speed:P&&P.speed,x:P&&P.x,tricks:P&&P.tricks,grinds:P&&P.grinds,combo:P&&P.combo,maxCombo:P&&P.maxCombo,cliffs:P&&P.cliffs,caveSeen:P&&P.caveSeen,caveDone:P&&P.caveDone,inCave:!!(P&&segAt(pz()).cave),ts:TS,grind:!!(P&&P.grind),intro:introT<200,ents:E.length}},
  get trackLength(){return N},
};

DX.registerLevel({
  id:'2000',year:2000,
  name:'2000 · פסגת השלג',tagline:'סנובורד בתלת-ממד במורד ההר',
  res:[1280,720],tile:80,hires:true,
  sprites:{smooth:true,heroHeight:1.75,shade:true},
  birdColors:{body:'#3b4a6b',belly:'#a8e0ff',wing:'#24304a',dark:'#0d1424',beak:'#ffd23f',beakD:'#ff8a1a'},
  bossColors:{body:'#3b4a6b',belly:'#a8e0ff',wing:'#24304a',dark:'#0d1424',beak:'#ffd23f',beakD:'#ff8a1a'},
  render:R,mode:MODE,
  boss:{hp:6},
  music:{bpm:140,voice:'synth',
    lead:'E5 . . E5 . G5 . A5 . . B5 . A5 . G5 . E5 . . E5 . G5 . A5 . . D6 . B5 . A5 . G5 . . G5 . A5 . B5 . . D6 . B5 . A5 . G5 . E5 . D5 . E5 . . . . . . .',
    bass:'E2 E2 E3 E2 E2 E3 E2 E3 C2 C2 C3 C2 C2 C3 C2 C3 G2 G2 G3 G2 G2 G3 G2 G3 D2 D2 D3 D2 D2 D3 D2 D3',
    drums:'k . h . k . h s k . h . k . h h',pad:['E3 G3 B3','C3 E3 G3','G3 B3 D4','D3 F#3 A3']},
  bossMusic:{bpm:164,voice:'synth',
    lead:'B4 . E5 . G5 . B5 . A5 . G5 . F#5 . E5 . B4 . E5 . G5 . C6 . B5 . A5 . G5 . F#5 .',
    bass:'E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 D2 D3 D2 D3',drums:'k h s h k h s h k h s h k s k s',pad:['E3 G3 B3','C3 E3 G3','D3 F#3 A3','E3 G3 B3']},
});
})();
