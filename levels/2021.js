/* ===== 2021 · Enduro Rush =====
   A year, not a decade. High resolution (720p), everything drawn as smooth vector art.
   Daniela rides an enduro dirt bike in side view over hills, rocks, logs, mud and water gaps,
   with real momentum: gravity pulls on the slopes, ramps launch her, landings must match the ground.
   Runs its own game mode (L.mode); the engine keeps menus, saves, lives and pause. */
(function(){
const LH=540;let W=1280,H=720,K=H/LH,LW=W/K,Z=.62,VW=LW/Z,VH=LH/Z;   // Z: camera zoom, VW x VH: how much of the world is in view   // all drawing is in logical units: 540 high
const STEP=10,GR=.38,WB=100,BS=.92,TAU=Math.PI*2,INTRO=220;
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const wrapA=a=>{a=(a+Math.PI)%TAU;if(a<0)a+=TAU;return a-Math.PI};
const lin=(ctx,x0,y0,x1,y1,stops)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);for(const s of stops)g.addColorStop(s[0],s[1]);return g};

/* ---------- the trail: a height map sampled every 10 units (y grows downwards) ---------- */
let BASE=[],HT=[],cy=0,GAPS=[],MUD=[],OBST=[],ENT0=[],SIGNS=[],ARENA_X=0,MEGA=null;
const X=()=>BASE.length*STEP;
const put=y=>BASE.push(y);
function flat(len){for(let i=0,n=len/STEP|0;i<n;i++)put(cy)}
function slope(len,dy){const n=len/STEP|0,y0=cy;for(let i=1;i<=n;i++)put(y0+dy*(1-Math.cos(Math.PI*i/n))/2);cy=y0+dy}
function rollers(len,amp,per){const n=len/STEP|0,y0=cy;for(let i=1;i<=n;i++)put(y0-amp*(1-Math.cos(TAU*i*STEP/per))/2);cy=BASE[BASE.length-1]}
function ramp(len,rise){const n=len/STEP|0,y0=cy;for(let i=1;i<=n;i++)put(y0-rise*Math.pow(i/n,1.6));cy=y0-rise}       // kicker: steepest at the lip
function land(len,dy){const n=len/STEP|0,y0=cy;for(let i=1;i<=n;i++){const t=i/n;put(y0+dy*(1-(1-t)*(1-t)))}cy=y0+dy} // landing: steep first, then flattens
function gap(w,drop,o){const x0=X(),top=cy,far=cy+drop,bottom=Math.max(top,far)+320;
  for(let i=0,n=w/STEP|0;i<n;i++)put(bottom);const g=Object.assign({x0,x1:X(),top,far,water:Math.max(top,far)+170,bottom},o||{});GAPS.push(g);cy=far;return g}
function obst(k,x,h){OBST.push({k,x,h,w:h*(k==='log'?2.8:3.2)})}
function ent(k,x,h,o){ENT0.push(Object.assign({k,x,h},o||{}))}
function sign(k,x){SIGNS.push({k,x})}
function flag(){ent('flag',X()+120,0);flat(320)}
function cliff(drop){CLIFFS.push({x:X(),top:cy,drop});cy+=drop}   // a sheer drop: ride off the edge and fly down
let CLIFFS=[],PARTS=[];
function build(){
  BASE=[];GAPS=[];MUD=[];OBST=[];ENT0=[];SIGNS=[];CLIFFS=[];cy=0;let x;
  /* ---- part 1 · the meadow: learn to ride (easy) ---- */
  flat(900);
  x=X();rollers(1600,28,400);ent('fruit',x+600,95);ent('fruit',x+1400,95);
  x=X();flat(1300);obst('rock',x+300,24);obst('rock',x+700,32);obst('log',x+1050,24);ent('fruit',x+880,120);
  slope(700,-130);flat(200);slope(900,230);
  x=X();flat(500);sign('jump',x+200);
  ramp(160,60);land(340,70);                                       // first little kicker
  x=X();flat(700);ent('gem',x+350,110);
  x=X();flat(1200);MUD.push([x+100,x+1100]);ent('fruit',x+800,95);
  x=X();flat(1000);for(let k=0;k<3;k++)obst('log',x+200+k*280,26);
  x=X();flat(600);sign('water',x+150);
  ramp(200,95);x=X();gap(200,40);land(360,90);ent('gem',x+100,0,{y:cy-90-230});   // water gap 1
  flag();
  PARTS=[0,X()];
  /* ---- part 2 · the forest: drones, a tabletop, the first cliff (medium) ---- */
  x=X();flat(1700);ent('drone',x+500,48);ent('drone',x+1200,48);ent('fruit',x+850,95);
  x=X();flat(400);sign('jump',x+150);ramp(170,80);flat(280);land(320,80);        // tabletop
  x=X();flat(1200);obst('rock',x+250,34);obst('rock',x+520,26);obst('rock',x+720,40);obst('log',x+980,28);ent('fruit',x+600,140);
  x=X();rollers(1300,40,260);                                      // whoops
  x=X();flat(700);sign('cliff',x+350);cliff(260);land(500,110);    // CLIFF: ride off the edge, land on the slope
  x=X();flat(900);ent('drone',x+420,48);ent('fruit',x+700,95);
  slope(800,-200);x=X();flat(600);sign('water',x+250);
  ramp(180,95);x=X();gap(250,110);land(440,150);                  // water gap 2, wider, lower landing
  flag();
  PARTS.push(X());
  /* ---- part 3 · the canyon: everything harder (hard) ---- */
  x=X();flat(1400);MUD.push([x+100,x+1300]);obst('log',x+400,26);obst('log',x+700,26);obst('log',x+1000,26);ent('fruit',x+850,95);
  x=X();rollers(2400,80,800);ent('fruit',x+800,95);ent('gem',x+1200,160);
  x=X();flat(1900);ent('drone',x+400,48);ent('drone',x+1000,48);ent('drone',x+1600,48);
  slope(160,-80);flat(300);slope(160,-80);flat(300);slope(500,180); // rock steps
  x=X();flat(800);obst('rock',x+150,34);sign('water',x+450);
  ramp(200,100);x=X();gap(240,60);land(260,50);flat(150);ramp(150,80);gap(200,30);land(360,90);  // DOUBLE gap
  flag();
  x=X();flat(1300);sign('up',x+800);ent('gem',x+300,100);
  ramp(240,130);x=X();gap(220,-70,{up:true,nitro:true});flat(200);land(400,90);   // STEP-UP: the far side is higher
  x=X();slope(2400,600);obst('rock',x+900,30);obst('log',x+1500,26);obst('rock',x+2000,36);ent('fruit',x+1000,95);ent('fruit',x+2200,95);
  x=X();flat(600);sign('cliff',x+300);cliff(420);land(600,180);   // BIG CLIFF
  x=X();flat(1300);ent('drone',x+450,48);ent('drone',x+1050,48);
  x=X();flat(1000);sign('nitro',x+120);ent('gem',x+330,100);ent('gem',x+620,100);
  ramp(260,150);x=X();MEGA=gap(400,260,{mega:true});land(700,220);   // MEGA JUMP
  for(let k=0;k<3;k++)ent('gem',x+70+k*130,0,{y:MEGA.top-190-Math.sin((k+.5)/3*Math.PI)*60});
  flag();
  x=X();flat(900);obst('rock',x+200,34);obst('log',x+520,28);obst('rock',x+760,40);ent('fruit',x+640,140);
  x=X();rollers(1040,40,260);ent('drone',x+520,60);
  x=X();flat(1000);MUD.push([x+50,x+650]);sign('water',x+700);ramp(190,90);gap(230,30);land(320,60);  // mud right before the last gap
  x=X();flat(1700);ent('drone',x+500,48);ent('drone',x+1150,48);ent('fruit',x+1450,95);
  ARENA_X=X();rollers(16000,14,800);                              // the boss valley: endless rolling meadow
  HT=BASE.slice();
  for(const o of OBST){const i0=Math.ceil((o.x-o.w/2)/STEP),i1=Math.floor((o.x+o.w/2)/STEP);
    for(let i=i0;i<=i1;i++){const t=(i*STEP-(o.x-o.w/2))/o.w;HT[i]=Math.min(HT[i],BASE[i]-o.h*(1-Math.cos(TAU*t))/2)}}
  for(const e of ENT0)if(e.y===undefined)e.y=by(e.x)-e.h;
}
function sample(A,x){const f=x/STEP,i=Math.floor(f);if(i<0)return A[0];if(i>=A.length-1)return A[A.length-1];return A[i]+(A[i+1]-A[i])*(f-i)}
const gy=x=>sample(HT,x),by=x=>sample(BASE,x);
const gAng=x=>Math.atan2(gy(x+WB/2)-gy(x-WB/2),WB);          // ground angle under both wheels (+ = downhill to the right)
function gapAt(x){for(const g of GAPS)if(x>g.x0-STEP&&x<g.x1)return g;return null}
function mudAt(x){for(const m of MUD)if(x>m[0]&&x<m[1])return m;return null}
function safeX(x){for(const g of GAPS)if(x>g.x0-760&&x<g.x1+40)x=g.x0-760;return Math.max(300,x)}
build();

/* ---------- game state ---------- */
let API_=null,GEN=0,P=null,E=[],FX=[],ROCKETS=[],boss=null,ped=null,introT=0,clearT=0,autopilot=false,pops=[],callout=null;
let CX=0,CY=0,BGX=0,T=0,LAND=null,hinted=false;
function reset(api,opts){
  API_=api;GEN++;
  const cp=opts&&opts.checkpoint;
  const x=cp?safeX(cp.seg*100):400;
  P={x,y:gy(x),vx:0,vy:0,s:cp?4:0,ang:gAng(x),air:false,rot:0,flip:0,flipsDone:0,airT:0,lastG:gy(x),
     energy:100,boost:cp?45:30,boostT:0,dead:false,inv:cp?90:0,crash:0,fall:0,cd:0,wheelie:0,wh:0,sq:0,wr:0,lean:0,
     tricks:0,flips:0,wheelies:0,gaps:0,megas:0,drones:0,combo:0,comboT:0,maxCombo:0,missiles:0,hasSword:false,onGround:true,bHeld:false};
  E=ENT0.filter(e=>e.x>x+200).map(e=>Object.assign({},e,{alive:true,t:0}));
  if(cp)E.push(...ENT0.filter(e=>e.k==='flag'&&e.x<=x+200&&e.x>x-400).map(e=>Object.assign({},e,{alive:true,lit:true,t:0})));
  for(const g of GAPS){g.done=g.x1<x;g.warned=false}
  FX=[];ROCKETS=[];pops=[];callout=null;boss=null;ped=null;introT=cp?999:0;clearT=0;LAND=null;
  CX=P.x-VW*.3;CY=P.y-VH*.64;BGX=CX;camera.px=undefined;
  return P;
}
const MODE_L=()=>DX.levels.find(l=>l.id==='2021');

/* ---------- update ---------- */
function predictLand(){let x=P.x,y=P.y,vx=P.vx,vy=P.vy;
  for(let i=1;i<170;i++){vy+=GR;x+=vx;y+=vy;const g=gapAt(x);
    if(g){if(y>g.water)return{f:i,x,y,water:true};if(x>g.x1-14&&y>g.far+8)return{f:i,x,y,water:true};continue}
    if(y>=gy(x))return{f:i,x,y:gy(x)}}
  return{f:170,x,y}}
function update(api,phase,pressed){
  const G=api.G;T=G.t;
  if(phase==='clear'){updClear(api);return}
  if(introT<INTRO){introT++;
    if(introT===1){api.showCap('2021: הציפור חטפה את פדרוס אל עמק הבוץ!');api.SFX.squawk()}
    if(introT===100){api.showCap('דניאלה מתניעה אופנוע אנדורו. מרדף!');api.tone(70,.5,'sawtooth',.06,0,140)}
    if(introT>=INTRO-1||(pressed&&introT>30)){introT=INTRO;api.hideCap()}
    if(introT>150){P.s=Math.min(P.s+.12,3);groundStep(api,false,false)}
    if(introT%4===0)FX.push({k:'smoke',x:P.x-64,y:P.y-60,vx:-1-Math.random(),vy:-.6,life:40,max:40,r:6});
    updFX();camera();return}
  const god=api.god;
  let gas=api.kR(),brake=api.kL(),jump=api.takeJump();
  if(autopilot){const a=pilot();gas=a.gas;brake=a.brake;if(a.jump)jump=true;if(a.trick)trick(api);if(a.boost)startBoost(api)}
  const bKey=api.keys.ShiftLeft||api.keys.ShiftRight||api.keys.KeyB;if(bKey&&!P.bHeld)startBoost(api);P.bHeld=bKey;
  if(P.crash>0){P.crash--;gas=false;jump=false;brake=false}
  if(P.cd>0)P.cd--;
  if(P.hintT&&++P.hintT>200){P.hintT=0;api.hideCap()}
  {const ug=GAPS.find(g=>g.nitro&&!g.warned&&g.x0-P.x<1100&&g.x0>P.x);if(ug){ug.warned=true;if(!autopilot){P.hintT=1;api.showCap('⬆ הצד השני גבוה יותר! לחצו ⚡ ניטרו לפני הרמפה')}}}
  if(P.inv>0)P.inv--;
  // nitro
  if(P.boostT>0){P.boost-=.5;P.boostT++;if(P.boost<=0){P.boost=0;P.boostT=0}
    const c=Math.cos(P.ang),sn=Math.sin(P.ang),ex=-72*BS,ey=-76*BS;for(let i=0;i<2;i++)FX.push({k:'flame',x:P.x+ex*c-ey*sn,y:P.y+ex*sn+ey*c,vx:-3*c-Math.random()*3,vy:-3*sn+(Math.random()-.5)*1.5,life:8,max:8,r:10})}
  if(P.fall){P.fall++;P.s*=.9;P.vx*=.9;P.y+=2;
    if(P.fall>55){if(god)rescue();else{api.SFX.die();P.dead=true;api.loseLife();return}}
    updFX();camera();return}
  if(!P.air)groundStep(api,gas,brake);
  if(!P.air&&jump&&P.crash<=0){const a=gAng(P.x);P.air=true;P.vx=P.s*Math.cos(a);P.vy=P.s*Math.sin(a)-8.6;P.rot=0;P.flipsDone=0;P.airT=0;P.lastG=P.y;P.sq=0;endWheelie(api);api.SFX.jump()}
  else if(P.air){const g0=GEN;airStep(api,god,brake,gas);if(GEN!==g0)return}
  if(P.fall){updFX();camera();return}
  // energy runs down over time; fruit fills it
  P.energy-=100/(60*60);if(god)P.energy=Math.max(P.energy,50);
  if(P.energy<=0){P.dead=true;api.SFX.die();api.loseLife();return}
  const g1=GEN;updEnts(api,god);if(GEN!==g1)return;
  if(!boss&&P.x>ARENA_X+200)startBoss(api);
  if(boss){const g2=GEN;updBoss(api,god);if(GEN!==g2)return}
  updRockets(api);
  if(!P.air&&P.comboT>0&&--P.comboT===0)P.combo=0;
  if(callout&&++callout.t>80)callout=null;
  for(const q of pops)q.t++;pops=pops.filter(q=>q.t<55);
  // engine note follows the speed
  if(T%5===0)api.tone(55+Math.abs(P.s)*9+(gas?25:0)+(P.air?40:0),.08,'sawtooth',.012);
  updFX();wrapArena();camera();
}
function groundStep(api,gas,brake){
  const back=P.s>=0?-12:12,a=Math.atan2((gy(P.x)-gy(P.x+back))*Math.sign(-back),12),mud=mudAt(P.x),bossOn=boss&&!boss.dead; // slope we are riding on (behind the contact point, so a lip launches)
  const cap=bossOn?7.5:P.boostT>0?14:10;
  P.s+=GR*Math.sin(a)*.9;                                         // gravity along the slope
  if(gas)P.s+=(P.boostT>0?.45:.24)*(mud?.6:1);
  else if(brake)P.s-=P.s>0?.4:.08;
  else P.s*=.993;
  if(P.s>cap)P.s+=(cap-P.s)*.15;
  if(mud&&P.s>5.5)P.s+=(5.5-P.s)*.07;
  P.s=Math.max(-2.5,P.s);
  if(boss&&boss.dead&&ped)P.s=Math.min(P.s,Math.max(0,(ped.x-115-P.x)*.05));
  const nx=P.x+P.s*Math.cos(a),ny=gy(nx),vy=P.s*Math.sin(a);
  if(ny>P.y+vy+GR*1.3&&P.s>2){                                     // the ground falls away faster than gravity: take off
    P.air=true;P.vx=P.s*Math.cos(a);P.vy=vy;P.x=nx;P.y+=vy;P.rot=0;P.flipsDone=0;P.airT=0;P.lastG=P.y;endWheelie(api);
    if(a<-.45){api.SFX.jump();P.ramp=true;if(!hinted&&!autopilot){hinted=true;P.hintT=1;api.showCap('באוויר: עזבו את הגז! ◀ ▶ מטים את האופנוע, נוחתים עם שני הגלגלים')}}else P.ramp=false;return}
  P.x=nx;P.y=ny;P.ang=gAng(P.x);
  // wheelie
  if(P.wheelie>0){P.wheelie++;if(P.wheelie%12===0){api.G.score+=20}if(P.wheelie>80)endWheelie(api)}
  P.wh+=((P.wheelie>0?.42:0)-P.wh)*.15;
  P.sq*=.85;P.wr+=P.s/27;P.lean+=((gas?.25:brake?-.3:0)-P.lean)*.1;
  // dust from the back wheel, mud when it is wet
  if(Math.abs(P.s)>2&&T%2===0){const bx=P.x-50*Math.cos(P.ang),byy=P.y;
    if(mud){for(let i=0;i<2;i++)FX.push({k:'mud',x:bx,y:byy-6,vx:-P.s*.5-Math.random()*2,vy:-2-Math.random()*3,g:.3,life:30,max:30,r:3+Math.random()*3})}
    else FX.push({k:'dust',x:bx,y:byy-4,vx:-P.s*.25-Math.random(),vy:-.6-Math.random()*.8,life:34,max:34,r:6+Math.random()*5})}
}
function airStep(api,god,brake,gas){
  P.airT++;P.vy+=GR;const px=P.x;P.x+=P.vx;P.y+=P.vy;P.wr+=.15;P.lean+=((brake?-.6:0)-P.lean)*.1;P.wh*=.9;
  P.boost=Math.min(100,P.boost+.15);
  // the far wall of a water gap: hit it below the lip and you drop into the water
  let g=gapAt(P.x);
  if(g&&P.x>g.x1-14&&P.y>g.far+8){P.x=Math.min(P.x,g.x1-14);P.vx=0}
  LAND=predictLand();
  // rotation: the flip trick, leaning back with ◀, otherwise the bike levels itself to the landing
  const tg=gAng(LAND.x);
  if(P.flip>0){P.ang-=.19;P.rot-=.19;P.flip++}
  else if(brake){P.ang-=.07;P.rot-=.07}
  else if(gas){P.ang+=.05;P.rot+=.05}
  else{const d=wrapA(tg-P.ang),st=clamp(d*.08,-.045,.045);P.ang+=st;P.rot+=st}
  if(P.rot<=-TAU*(P.flipsDone+1)+.3){P.flipsDone++;P.flip=0;P.tricks++;P.flips++;api.SFX.power();P.boost=Math.min(100,P.boost+25)}
  g=gapAt(P.x);
  if(g){if(P.y>g.water){startFall(api);return}return}
  if(P.y>=gy(P.x)){ // landing
    const ga=gAng(P.x),d=Math.abs(wrapA(P.ang-ga));
    P.air=false;P.y=gy(P.x);P.flip=0;
    if(d>.8){P.ang=ga;P.s=Math.max(1,P.vx*.4);crash(api,god);return}
    P.s=Math.max(0,P.vx*Math.cos(ga)+P.vy*Math.sin(ga));P.ang=ga;P.sq=clamp(P.vy/12,0,1);
    const hard=P.vy>12;api.SFX.bump&&api.SFX.bump();if(hard)api.G.shake=Math.max(api.G.shake,5);
    for(let i=0;i<10;i++)FX.push({k:mudAt(P.x)?'mud':'dust',x:P.x+(Math.random()-.5)*90,y:P.y-4,vx:(Math.random()-.5)*4,vy:-1-Math.random()*2,g:.1,life:30,max:30,r:5+Math.random()*6});
    const crossed=GAPS.find(q=>px>q.x0-400&&q.x1<=P.x&&q.x1>P.x-900&&!q.done);
    if(crossed){crossed.done=true;P.gaps++;if(crossed.mega){P.megas++;call('MEGA JUMP!');addCombo(api,1500,'MEGA JUMP')}else addCombo(api,300,'GAP')}
    if(P.flipsDone>0){addCombo(api,800*P.flipsDone,P.flipsDone>1?'DOUBLE FLIP':'BACKFLIP');call(P.flipsDone>1?'DOUBLE FLIP!!':'BACKFLIP!')}
    else if(P.airT>48&&!crossed)addCombo(api,200,'BIG AIR');
    P.flipsDone=0;P.rot=0;
  }
}
function startFall(api){if(P.fall)return;P.fall=1;P.flip=0;api.SFX.hit();api.noise(.4,.12);
  for(let i=0;i<26;i++)FX.push({k:'water',x:P.x+(Math.random()-.5)*60,y:P.y-10,vx:(Math.random()-.5)*6,vy:-3-Math.random()*6,g:.3,life:40,max:40,r:3+Math.random()*3})}
function rescue(){P.fall=0;P.air=false;const g=gapAt(P.x)||GAPS.find(q=>q.x0>P.x-400);const nx=g?g.x1+80:P.x+300;P.x=nx;P.y=gy(nx);P.s=5;P.ang=gAng(nx);P.flip=0;P.rot=0}
function endWheelie(api){if(P.wheelie>30){P.tricks++;P.wheelies++;addCombo(api,250+P.wheelie*3,'WHEELIE')}P.wheelie=0}
function crash(api,god){
  if(P.inv>0&&!P.air){P.crash=Math.max(P.crash,10);return}
  P.crash=50;P.inv=100;P.s*=.3;P.vx*=.3;P.flip=0;P.wheelie=0;P.combo=0;P.comboT=0;api.SFX.hit();api.G.shake=10;
  if(!god)P.energy-=15;
  for(let i=0;i<16;i++)FX.push({k:'dust',x:P.x,y:P.y-30,vx:(Math.random()-.5)*6,vy:-Math.random()*4,life:34,max:34,r:6+Math.random()*6});
  if(P.energy<=0&&!god){P.dead=true;api.SFX.die();api.loseLife()}
}
function startBoost(api){
  if(P.boostT>0||P.boost<25||P.crash>0||(boss&&!boss.dead))return false;
  P.boostT=1;api.SFX.power();api.tone(110,.6,'sawtooth',.07,0,520);pops.push({s:'NITRO!',t:0});return true}
function call(t){callout={s:t,t:0}}
function addCombo(api,base,label){
  P.combo++;P.comboT=220;P.maxCombo=Math.max(P.maxCombo,P.combo);const mul=Math.min(P.combo,5),pts=base*mul;api.G.score+=pts;
  pops.push({s:label+' +'+pts+(mul>1?' x'+mul:''),t:0});
  if(P.combo===3)call('NICE!');
  if(P.combo===5){call('RADICAL!');P.boost=100;api.tone(523,.12,'square',.06);api.tone(784,.2,'square',.06,.12)}
  if(P.combo===8){call('SUPER RIDER!!');P.boost=100;api.G.score+=2000;api.tone(784,.12,'square',.06);api.tone(1047,.3,'square',.06,.12)}
}
function riderBox(){return{x0:P.x-48,x1:P.x+48,y0:P.y-150,y1:P.y-6}}
function hitCircle(b,x,y,r){return x+r>b.x0&&x-r<b.x1&&y+r>b.y0&&y-r<b.y1}
function updEnts(api,god){
  const b=riderBox(),g0=GEN;
  for(const e of E){
    if(!e.alive)continue;e.t++;
    if(e.x<P.x-900){e.alive=false;continue}
    if(e.x>P.x+VW*1.6)continue;
    if(e.k==='flag'){if(!e.lit&&P.x>e.x){e.lit=true;api.checkpoint={seg:Math.floor(e.x/100)};api.SFX.power();pops.push({s:'CHECKPOINT',t:0})}continue}
    if(e.k==='fruit'||e.k==='gem'){const y=e.y+Math.sin(T*.08+e.x)*5;
      if(hitCircle({x0:b.x0-10,x1:b.x1+10,y0:b.y0-10,y1:b.y1},e.x,y,16)){e.alive=false;
        if(e.k==='fruit'){P.energy=Math.min(100,P.energy+14);api.G.score+=100;api.SFX.fruit()}
        else{P.boost=Math.min(100,P.boost+35);api.G.score+=250;api.SFX.power()}
        for(let i=0;i<8;i++)FX.push({k:'spark',x:e.x,y,vx:(Math.random()-.5)*5,vy:(Math.random()-.5)*5,life:20,max:20,r:3})}
      continue}
    if(e.k==='drone'||e.k==='bomb'){
      if(e.k==='drone'){if(e.vx)e.x+=e.vx;e.y=gy(e.x)-e.h+Math.sin(T*.12+e.x*.01)*6}
      else updBomb(api,e);
      if(!e.alive||(e.k==='bomb'&&!e.ground))continue; // a bomb only rolls at you once it has landed
      const r=e.k==='bomb'?17:19;
      if(hitCircle(b,e.x,e.y,r)){
        if(P.boostT>0&&e.k==='drone'){e.alive=false;P.drones++;boom(e.x,e.y,1);addCombo(api,300,'DRONE SMASH');api.SFX.kill&&api.SFX.kill();continue}
        if(P.inv<=0){if(e.k==='bomb'){e.alive=false;boom(e.x,e.y,1.4)}else{e.alive=false;boom(e.x,e.y,1)}crash(api,god);if(GEN!==g0)return}
        continue}
      // flying right over it counts as a close call
      if(!e.nm&&P.air&&Math.abs(e.x-P.x)<30&&P.y<e.y-r&&P.y>e.y-r-90){e.nm=true;addCombo(api,150,'CLOSE!')}
    }
  }
  E=E.filter(e=>e.alive||e.x>P.x-900);
}
function updBomb(api,e){
  if(!e.ground){e.vy+=GR;e.x+=e.vx;e.y+=e.vy;if(e.y>=gy(e.x)-17){e.ground=true;e.y=gy(e.x)-17;e.vx=-4.2;api.SFX.bump&&api.SFX.bump()}}
  else{e.x+=e.vx;e.y=gy(e.x)-17;e.spin=(e.spin||0)+e.vx/17}
  if(e.x<P.x-420||e.t>480){e.alive=false;boom(e.x,e.y,.8);api.noise(.2,.06)}
}
function boom(x,y,s){FX.push({k:'boom',x,y,vx:0,vy:0,life:26,max:26,r:40*s});
  for(let i=0;i<14*s;i++)FX.push({k:'spark',x,y,vx:(Math.random()-.5)*8,vy:(Math.random()-.5)*8-2,g:.15,life:26,max:26,r:3})}
function updFX(){for(const f of FX){f.x+=f.vx;f.y+=f.vy;f.vy+=f.g||0;f.life--}FX=FX.filter(f=>f.life>0);if(FX.length>500)FX.splice(0,FX.length-500)}
function wrapArena(){ // the boss valley is endless: slide everything back along the rolling meadow
  if(P.x<ARENA_X+8000)return;const d=4000;P.x-=d;CX-=d;camera.px-=d;
  for(const e of E)e.x-=d;for(const r of ROCKETS)r.x-=d;for(const f of FX)f.x-=d;if(boss)boss.x-=d;if(ped)ped.x-=d}
function camera(){
  const look=clamp(P.air?P.vx:P.s,0,14)*9;
  CX+=(P.x-VW*.3-look-CX)*.2;
  let ty=(P.air&&LAND?Math.min(LAND.y,P.lastG):gy(P.x))-VH*.64;
  ty=clamp(ty,P.y-VH*.8,P.y-VH*.3);
  CY+=(ty-CY)*(P.air?.1:.16);
  BGX+=CX-(camera.px===undefined?CX:camera.px);camera.px=CX;
}

/* ---------- boss: the bird in robot armour, 3 phases ---------- */
function startBoss(api){
  boss={hp:6,maxHp:6,x:P.x+VW,y:gy(P.x)-300,t:0,inv:0,dead:false,phase:0,deadT:0,swoop:0};
  api.playSong(MODE_L().bossMusic);api.SFX.squawk();api.updButtons();api.showCap('הציפור לבשה שריון רובוטי! ירו בה טילים 🚀');
}
function updBoss(api,god){
  const b=boss;b.t++;if(b.inv>0)b.inv--;
  if(b.t===150)api.hideCap();
  if(b.dead){b.deadT++;b.y-=1.5;b.x+=4;if(b.deadT%6===0)boom(b.x+(Math.random()-.5)*80,b.y+(Math.random()-.5)*50,.6);updPed();if(b.deadT===70)api.levelComplete();return}
  const off=Math.min(VW*.45,700),tx=P.x+off;
  b.x+=(tx-b.x)*.05;b.y+=((gy(b.x)-(LW<760?215:250)+Math.sin(b.t*.05)*35)-b.y)*.08;
  b.shield=b.t%260>190;if(b.t%260===191)api.tone(300,.4,'sine',.05,0,900);
  const np=b.hp>4?0:b.hp>2?1:2;
  if(np!==b.phase){b.phase=np;api.G.shake=14;api.SFX.boss();for(let i=0;i<16;i++)FX.push({k:'spark',x:b.x,y:b.y,vx:(Math.random()-.5)*9,vy:(Math.random()-.5)*9,g:.2,life:34,max:34,r:4})}
  const every=[115,145,145][b.phase];   // spaced so every bomb and drone can be jumped one at a time
  if(b.t%every===every-1){
    E.push({k:'bomb',x:b.x-10,y:b.y+40,vx:-2,vy:0,alive:true,t:0,boss:true});
    if(b.phase===1)b.second=72;if(b.phase===2)b.droneT=19;
    api.SFX.squawk();
  }
  if(b.second&&--b.second===0)E.push({k:'bomb',x:b.x-10,y:b.y+40,vx:-2,vy:0,alive:true,t:0,boss:true});
  if(b.droneT&&--b.droneT===0)E.push({k:'drone',x:P.x+1470,h:48,vx:-3,y:0,alive:true,t:0,boss:true});
}
function hit(api,n){const b=boss;if(!b||b.dead)return;b.hp-=n;b.inv=55;api.SFX.boss();api.G.shake=8;api.G.score+=300;boom(b.x,b.y,.8);
  if(b.hp<=0){b.dead=true;b.deadT=0;ped={x:b.x,y:b.y+70,vy:-2,land:0,para:0,onBike:false,walk:0};api.G.score+=3000;api.SFX.squawk();api.updButtons();
    for(const e of E)if(e.boss&&e.alive){e.alive=false;boom(e.x,e.y,.7)}}}
function updRockets(api){
  for(const r of ROCKETS){r.life--;
    if(boss&&!boss.dead){const a=Math.atan2(boss.y-r.y,boss.x-r.x),c=Math.atan2(r.vy,r.vx),d=wrapA(a-c),na=c+clamp(d,-.12,.12),sp=Math.min(16,Math.hypot(r.vx,r.vy)+.6);r.vx=Math.cos(na)*sp;r.vy=Math.sin(na)*sp}
    r.x+=r.vx;r.y+=r.vy;if(T%2===0)FX.push({k:'smoke',x:r.x-r.vx,y:r.y-r.vy,vx:0,vy:-.3,life:22,max:22,r:4});
    if(boss&&!boss.dead&&Math.hypot(boss.x-r.x,boss.y-r.y)<(boss.shield?110:70)){r.life=0;if(boss.shield){boom(r.x,r.y,.4);api.tone(1200,.08,'triangle',.05,0,600)}else if(boss.inv<=0)hit(api,1);else boom(r.x,r.y,.4)}}
  ROCKETS=ROCKETS.filter(r=>r.life>0);
}
function updPed(){if(!ped)return;
  if(!ped.land){ped.vy=Math.min(ped.vy+.12,2.2);ped.para=Math.min(1,ped.para+.04);ped.y+=ped.vy;ped.x+=.6;
    if(ped.y>=gy(ped.x)){ped.y=gy(ped.x);ped.land=1;FX.push({k:'dust',x:ped.x,y:ped.y,vx:0,vy:-.5,life:30,max:30,r:14})}}
  else{ped.land++;ped.y=gy(ped.x);ped.para=Math.max(0,ped.para-.05)}}
function updClear(api){
  clearT++;P.flip=0;P.wheelie=0;P.boostT=0;P.inv=0;P.crash=0;
  if(P.air){airStep(api,true,false,false);if(P.fall)rescue()}
  else{groundStep(api,!!ped&&ped.x-115-P.x>20,false);if(ped&&ped.x-115-P.x<=20)P.s*=.85}
  updPed();
  if(boss){boss.y-=2.2;boss.x+=5;if(clearT>140)boss.portal=Math.min(1,(boss.portal||0)+.02)}
  if(ped&&ped.land>40&&!ped.onBike){ped.walk++;ped.x+=((P.x-32)-ped.x)*.06;if(Math.abs(ped.x-(P.x-32))<8&&ped.land>90)ped.onBike=true}
  if(clearT===15)api.showCap('פדרוס נופל במצנח... דניאלה ממהרת אליו!');
  if(clearT===110){api.showCap('דניאלה הצילה את פדרוס! 💖');api.SFX.clear&&api.SFX.clear()}
  if(clearT===240)api.showCap('אבל הציפור ברחה דרך פורטל בזמן... ההרפתקה ממשיכה!');
  if(clearT>=MODE.clearFrames-4)api.hideCap();
  if(clearT>110&&clearT%10===0)FX.push({k:'heart',x:P.x-20+(Math.random()-.5)*60,y:P.y-170,vx:(Math.random()-.5)*.6,vy:-1.1,life:70,max:70,r:8});
  updFX();camera();
}
function trick(api){
  if(!P||P.crash>0||P.fall||introT<INTRO)return;
  if(P.air){if(!P.flip&&P.airT>2){P.flip=1;api.SFX.sword()}return}
  if(!P.wheelie&&P.s>2){P.wheelie=1;api.tone(90,.4,'sawtooth',.06,0,200)}
}
function action(api){
  if(boss&&!boss.dead){if(P.cd>0)return;P.cd=18;ROCKETS.push({x:P.x+20,y:P.y-110,vx:9,vy:-4,life:120});api.SFX.missile();return}
  if(startBoost(api))return;
  api.tone(160,.06,'square',.05);
}
function icon(){return boss&&!boss.dead?'🚀':'⚡'}

/* ---------- autopilot (used by the release tests to ride the whole trail) ---------- */
function pilot(){
  const r={gas:true,brake:false,jump:false,trick:false,boost:false};
  if(P.air){r.gas=false;if(!P.flip&&LAND&&!LAND.water&&LAND.f>50&&P.flipsDone===0&&P.airT>3)r.trick=true;
    if(!P.flip&&LAND){const d=wrapA(gAng(LAND.x)-P.ang);if(d<-.12)r.brake=true;else if(d>.12)r.gas=true}return r}
  const v=Math.max(3,P.s);
  // jump when a jump right now carries her over the next drone or bomb (simulated ahead)
  const haz=E.filter(e=>e.alive&&(e.k==='drone'||(e.k==='bomb'&&e.ground))&&e.x>P.x-40&&e.x-P.x<520&&!(P.boostT>0&&P.boost>12&&e.k==='drone'));
  if(haz.length&&P.crash<=0){
    const clears=d=>{let x=P.x+P.s*d,a=gAng(x),y=gy(x),vx=P.s*Math.cos(a),vy=P.s*Math.sin(a)-8.6,air=true,need=false;
      for(let f=d+1;f<d+80;f++){if(air){vy+=GR;x+=vx;y+=vy;if(y>=gy(x)&&f>d+3)air=false}else{x+=vx;y=gy(x)}
        const b={x0:x-48,x1:x+48,y0:y-150,y1:y-6};
        for(const e of haz){const ex=e.x+(e.vx||0)*f,ey=e.k==='bomb'?gy(ex)-17:gy(ex)-e.h,r=e.k==='bomb'?17:19;if(Math.abs(ex-x)<60)need=true;if(hitCircle(b,ex,ey,r+4))return 0}
        if(!air&&f>d+12)break}
      return need?1:-1};
    const now=clears(0);
    if(now===1&&clears(3)!==1)r.jump=true;                       // the last moment a jump still clears it
    else if(now===0&&haz.some(e=>e.x-P.x<v*9+50))r.jump=true}     // too late for a clean jump: try anyway
  const nextGap=GAPS.find(g=>g.x0>P.x&&g.x0-P.x<1100);
  if(nextGap&&P.boost>=25&&(nextGap.mega||nextGap.nitro||P.s<9.2))r.boost=true;
  const near=E.some(e=>e.alive&&(e.k==='drone'||e.k==='bomb')&&e.x>P.x&&e.x-P.x<900);
  if(!near&&!nextGap&&!P.wheelie&&P.s>6&&Math.abs(gAng(P.x))<.04&&!mudAt(P.x)&&T%90===0&&!(boss&&!boss.dead))r.trick=true;
  return r;
}

/* ---------- drawing ---------- */
const sx=x=>x-CX,sy=y=>y-CY;
function render(ctx,api,state){
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.scale(K,K);
  const t=api.G.t;
  drawSky(ctx,t);drawHills(ctx,t);
  ctx.save();ctx.scale(Z,Z);   // the world, zoomed out so the trail ahead is in view
  drawBackDeco(ctx,t);
  drawGround(ctx,t);
  drawObst(ctx,t);
  drawSigns(ctx,t);
  drawEnts(ctx,t);
  drawBirdLayer(ctx,t,true);
  drawFX(ctx,t,false);
  drawRockets(ctx,t);
  drawPlayer(ctx,t);
  if(ped)drawPedFree(ctx,t);
  drawFX(ctx,t,true);
  ctx.restore();
  drawBirdLayer(ctx,t,false);
  drawFront(ctx,t);
  post(ctx,t);
  drawCallouts(ctx,t);
  if(state!=='card')hud(ctx,api,t);
  ctx.restore();
}
function drawSky(ctx,t){
  ctx.fillStyle=lin(ctx,0,0,0,LH,[[0,'#2b62d9'],[.45,'#7db4ff'],[.8,'#ffd9a6'],[1,'#ffb877']]);ctx.fillRect(0,0,LW,LH);
  const sx0=LW*.78,sy0=LH*.22,g=ctx.createRadialGradient(sx0,sy0,10,sx0,sy0,LH*.5);
  g.addColorStop(0,'rgba(255,250,220,1)');g.addColorStop(.08,'rgba(255,240,190,.95)');g.addColorStop(.25,'rgba(255,214,150,.35)');g.addColorStop(1,'rgba(255,214,150,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,LW,LH);
  // cartoon clouds drifting slowly
  for(let i=0;i<7;i++){const w=90+rnd(i)*110,span=LW+300,x=((rnd(i+9)*span-BGX*.04-t*.06*(1+rnd(i)))%span+span)%span-150,y=50+rnd(i+3)*120;
    ctx.fillStyle='rgba(214,226,246,.95)';ctx.beginPath();ctx.roundRect?ctx.roundRect(x-w*.5,y-w*.08,w,w*.2,w*.1):ctx.rect(x-w*.5,y-w*.08,w,w*.2);ctx.fill();
    ctx.fillStyle='#ffffff';for(let j=0;j<4;j++){const cx=x+(j-1.5)*w*.24,r=w*(.13+rnd(i*7+j)*.09);ctx.beginPath();ctx.arc(cx,y-r*.35,r,0,TAU);ctx.fill()}
    ctx.fillRect(x-w*.46,y-w*.1,w*.92,w*.1)}
}
function ridge(x,seed,a,b){return Math.sin(x*a+seed)*.5+Math.sin(x*a*2.3+seed*1.7)*.25+Math.sin(x*b+seed*3.1)*.12+Math.abs(Math.sin(x*a*.7+seed))*.3}
function layer(ctx,par,base,amp,a,b,seed,top,bot,trees){
  const off=BGX*par,yo=clamp(-(CY+LH*.4)*par*.15,-60,60);
  ctx.fillStyle=lin(ctx,0,base-amp+yo,0,LH,[[0,top],[1,bot]]);ctx.beginPath();ctx.moveTo(0,LH);
  for(let x=0;x<=LW+8;x+=8){const wx=x+off;ctx.lineTo(x,base+yo-ridge(wx,seed,a,b)*amp)}
  ctx.lineTo(LW,LH);ctx.fill();
  if(trees){ctx.fillStyle=trees;const sp=26,i0=Math.floor(off/sp);
    for(let i=i0;i<i0+LW/sp+2;i++){const r=rnd(i*3.7+seed);if(r<.35)continue;const wx=i*sp,x=wx-off,y=base+yo-ridge(wx,seed,a,b)*amp+4,h=18+r*22;
      ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+h*.32,y);ctx.lineTo(x-h*.32,y);ctx.fill()}}
}
function drawHills(ctx,t){
  layer(ctx,.06,LH*.6,150,.004,.013,1.2,'#a9b9e6','#c8c9e8');
  // snow on the far peaks
  layer(ctx,.12,LH*.66,110,.006,.019,4.1,'#7d93c9','#a2aed6');
  layer(ctx,.25,LH*.74,80,.008,.023,7.7,'#4f7f6a','#6f9a7a','#3b6b55');
  layer(ctx,.45,LH*.84,70,.01,.031,2.9,'#3f7046','#5a8a4e','#2f5a38');
  // light haze over the valley
  ctx.fillStyle=lin(ctx,0,LH*.55,0,LH,[[0,'rgba(255,230,190,0)'],[1,'rgba(255,220,170,.25)']]);ctx.fillRect(0,LH*.55,LW,LH*.45);
}
function decoIdx(wx){return wx>ARENA_X?ARENA_X+(((wx-ARENA_X)%4000)+4000)%4000:wx}
function drawBackDeco(ctx,t){ // trees and bushes along the trail, just behind it
  const sp=170,i0=Math.floor((CX-200)/sp),i1=Math.floor((CX+VW+200)/sp);
  for(let i=i0;i<=i1;i++){const wx=i*sp,di=Math.floor(decoIdx(wx)/sp),r=rnd(di*1.31),x=wx+rnd(di+.5)*90;if(gapAt(x)||gapAt(x+60)||gapAt(x-60))continue;
    const y=sy(by(x))+6,X0=sx(x);
    if(r<.45)pine(ctx,X0,y,70+rnd(di+2)*70,r);else if(r<.7)oak(ctx,X0,y,60+rnd(di+3)*50);else if(r<.85)bush(ctx,X0,y,28+rnd(di+4)*18)}
}
function pine(ctx,x,y,h,r){
  ctx.fillStyle='#5a3a22';ctx.fillRect(x-4,y-h*.25,8,h*.25);
  for(let k=0;k<3;k++){const yy=y-h*.2-k*h*.24,w=h*(.36-k*.08);
    ctx.fillStyle=k%2?'#2f6b45':'#357a4d';ctx.beginPath();ctx.moveTo(x,yy-h*.38);ctx.lineTo(x+w,yy);ctx.lineTo(x-w,yy);ctx.fill();
    ctx.fillStyle='rgba(255,230,160,.18)';ctx.beginPath();ctx.moveTo(x,yy-h*.38);ctx.lineTo(x+w,yy);ctx.lineTo(x+w*.3,yy);ctx.fill()}
}
function oak(ctx,x,y,h){
  ctx.fillStyle='#6b4428';ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x-3,y-h*.5);ctx.lineTo(x+3,y-h*.5);ctx.lineTo(x+6,y);ctx.fill();
  const bl=[[0,-.72,.32],[-.25,-.6,.24],[.25,-.58,.25],[.05,-.9,.22]];
  for(const [dx,dy,rr] of bl){ctx.fillStyle='#3f8a43';ctx.beginPath();ctx.arc(x+dx*h,y+dy*h,rr*h,0,TAU);ctx.fill()}
  for(const [dx,dy,rr] of bl){ctx.fillStyle='rgba(190,240,120,.35)';ctx.beginPath();ctx.arc(x+dx*h+rr*h*.25,y+dy*h-rr*h*.3,rr*h*.55,0,TAU);ctx.fill()}
}
function bush(ctx,x,y,s){ctx.fillStyle='#3c7a3a';for(let k=-1;k<=1;k++){ctx.beginPath();ctx.arc(x+k*s*.6,y-s*.4-(k?0:s*.2),s*.6,0,TAU);ctx.fill()}
  ctx.fillStyle='#ff6fa8';for(let k=0;k<4;k++){ctx.beginPath();ctx.arc(x+(rnd(x+k)-.5)*s*1.6,y-s*(.4+rnd(x*2+k)*.6),2.5,0,TAU);ctx.fill()}}
function drawGround(ctx,t){
  const pts=[],x0=Math.floor(CX/5)*5-10;
  for(let wx=x0;wx<=CX+VW+15;wx+=5)pts.push([sx(wx),sy(by(wx))]);
  let top=1e9;for(const p of pts)top=Math.min(top,p[1]);
  const path=new Path2D();path.moveTo(pts[0][0],VH+60);for(const p of pts)path.lineTo(p[0],p[1]);path.lineTo(pts[pts.length-1][0],VH+60);path.closePath();
  ctx.fillStyle=lin(ctx,0,top,0,top+420,[[0,'#8a5a34'],[.35,'#6b4127'],[1,'#3a2115']]);ctx.fill(path);
  // soil layers
  ctx.save();ctx.clip(path);
  for(const [d,c,w] of [[26,'rgba(60,30,15,.25)',10],[70,'rgba(140,90,50,.25)',6],[130,'rgba(40,20,10,.25)',14]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]+d):ctx.moveTo(p[0],p[1]+d));ctx.stroke()}
  // pebbles in the soil
  const sp=41,i0=Math.floor(CX/sp);
  for(let i=i0;i<i0+VW/sp+2;i++){const wx=i*sp,di=Math.floor(decoIdx(wx)/sp),x=sx(wx),y=sy(by(wx))+20+rnd(di)*110,r=2+rnd(di+1)*5;
    ctx.fillStyle=rnd(di+2)<.5?'#a07a58':'#5c3b25';ctx.beginPath();ctx.ellipse(x,y,r*1.4,r,0,0,TAU);ctx.fill()}
  ctx.restore();
  // grass edge (not in gaps or mud)
  ctx.lineJoin='round';ctx.lineCap='round';
  const edge=(w,c,dy)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();let on=false;
    for(let i=0;i<pts.length;i++){const wx=x0+i*5,ok=!gapAt(wx)&&!mudAt(wx);if(ok){if(on)ctx.lineTo(pts[i][0],pts[i][1]+dy);else{ctx.moveTo(pts[i][0],pts[i][1]+dy);on=true}}else on=false}ctx.stroke()};
  edge(10,'#3f8f36',3);edge(5,'#78d356',0);edge(2,'#c6f58a',-1.5);
  // grass blades
  ctx.strokeStyle='#5cb944';ctx.lineWidth=2;ctx.beginPath();
  const gs=13,g0=Math.floor(CX/gs);
  for(let i=g0;i<g0+VW/gs+2;i++){const wx=i*gs;if(gapAt(wx)||mudAt(wx))continue;const di=Math.floor(decoIdx(wx)/gs),x=sx(wx),y=sy(by(wx)),h=5+rnd(di)*9,sw=Math.sin(t*.05+wx*.02)*2;
    ctx.moveTo(x,y);ctx.lineTo(x+sw+2,y-h)}
  ctx.stroke();
  // mud: dark and wet, with puddles that shine
  for(const m of MUD){if(m[1]<CX||m[0]>CX+VW)continue;
    ctx.fillStyle=lin(ctx,0,sy(by(m[0]))-6,0,sy(by(m[0]))+16,[[0,'#7a5134'],[1,'#3d2616']]);ctx.beginPath();const a=Math.max(m[0],CX-10),b=Math.min(m[1],CX+VW+10);
    ctx.moveTo(sx(a),sy(by(a))-4);for(let wx=a;wx<=b;wx+=10)ctx.lineTo(sx(wx),sy(by(wx))-4-Math.sin(wx*.05)*2);for(let wx=b;wx>=a;wx-=10)ctx.lineTo(sx(wx),sy(by(wx))+16);ctx.fill();
    for(let wx=Math.ceil(a/90)*90;wx<b;wx+=90){if(rnd(wx)<.4)continue;const x=sx(wx),y=sy(by(wx))-1;
      ctx.fillStyle='rgba(120,90,70,.9)';ctx.beginPath();ctx.ellipse(x,y,22+rnd(wx+1)*14,3.5,0,0,TAU);ctx.fill();
      ctx.fillStyle='rgba(255,230,200,.45)';ctx.beginPath();ctx.ellipse(x-6,y-1,8,1.3,0,0,TAU);ctx.fill()}}
  // water in the gaps
  for(const g of GAPS){if(g.x1<CX-20||g.x0>CX+VW+20)continue;
    const x0g=sx(g.x0-STEP),x1g=sx(g.x1),wy=sy(g.water);
    ctx.fillStyle=lin(ctx,0,wy,0,sy(g.bottom),[[0,'#3fb6e8'],[1,'#0b3d78']]);ctx.beginPath();ctx.moveTo(x0g,wy);
    for(let x=x0g;x<=x1g;x+=8)ctx.lineTo(x,wy+Math.sin(x*.08+t*.12)*2.5);ctx.lineTo(x1g,sy(g.bottom));ctx.lineTo(x0g,sy(g.bottom));ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2;ctx.beginPath();for(let x=x0g;x<=x1g;x+=8)ctx.lineTo(x,wy+Math.sin(x*.08+t*.12)*2.5);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.35)';for(let k=0;k<5;k++){const x=x0g+((k*53+t*.6)%(x1g-x0g));ctx.fillRect(x,wy+8+k*9,18,2)}
    // the dark walls of the ravine
    ctx.fillStyle='rgba(40,20,10,.35)';ctx.fillRect(x0g,sy(g.top),10,sy(g.bottom)-sy(g.top));ctx.fillRect(x1g-10,sy(g.far),10,sy(g.bottom)-sy(g.far))}
}
function drawObst(ctx,t){
  for(const c of CLIFFS){if(c.x<CX-60||c.x>CX+VW+60)continue;const x=sx(c.x),y0=sy(c.top),y1=sy(c.top+c.drop);
    ctx.fillStyle=lin(ctx,x-30,0,x+10,0,[[0,'#8a847d'],[1,'#5a554f']]);ctx.beginPath();ctx.moveTo(x-6,y0);
    for(let k=1;k<=8;k++){const yy=y0+(y1-y0)*k/8;ctx.lineTo(x-4+(rnd(c.x+k)-.5)*16,yy)}ctx.lineTo(x+14,y1);ctx.lineTo(x+14,y0);ctx.fill();
    ctx.strokeStyle='rgba(40,30,20,.35)';ctx.lineWidth=2;for(let k=1;k<8;k++){const yy=y0+(y1-y0)*k/8;ctx.beginPath();ctx.moveTo(x-6,yy);ctx.lineTo(x+12,yy+6);ctx.stroke()}}
  for(const o of OBST){if(o.x<CX-100||o.x>CX+VW+100)continue;const x=sx(o.x),y=sy(by(o.x));
    if(o.k==='rock'){const w=o.h*1.25,h=o.h*1.05;
      ctx.fillStyle='rgba(40,25,15,.35)';ctx.beginPath();ctx.ellipse(x,y+2,w*1.2,5,0,0,TAU);ctx.fill();
      ctx.fillStyle=lin(ctx,x-w,y-h,x+w,y,[[0,'#b9b4ae'],[.5,'#8a847d'],[1,'#5a554f']]);
      ctx.beginPath();ctx.moveTo(x-w*1.1,y+2);ctx.lineTo(x-w*.9,y-h*.55);ctx.lineTo(x-w*.35,y-h);ctx.lineTo(x+w*.4,y-h*.92);ctx.lineTo(x+w,y-h*.4);ctx.lineTo(x+w*1.1,y+2);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.moveTo(x-w*.85,y-h*.55);ctx.lineTo(x-w*.35,y-h*.98);ctx.lineTo(x+w*.1,y-h*.92);ctx.lineTo(x-w*.4,y-h*.6);ctx.fill();
      ctx.fillStyle='#5f9a3e';ctx.beginPath();ctx.ellipse(x+w*.55,y-h*.2,w*.25,h*.1,0,0,TAU);ctx.fill()}
    else{const r=o.h/2;
      ctx.fillStyle='rgba(40,25,15,.35)';ctx.beginPath();ctx.ellipse(x,y+2,r*1.6,4,0,0,TAU);ctx.fill();
      ctx.fillStyle='#6a4426';ctx.beginPath();ctx.ellipse(x-r*.25,y-r,r*1.2,r,0,0,TAU);ctx.fill();               // bark behind
      ctx.fillStyle='#d8a46a';ctx.beginPath();ctx.arc(x+r*.2,y-r,r,0,TAU);ctx.fill();                              // cut end
      ctx.strokeStyle='#a8743f';ctx.lineWidth=1.6;for(let k=1;k<4;k++){ctx.beginPath();ctx.arc(x+r*.2,y-r,r*k/4,0,TAU);ctx.stroke()}
      ctx.strokeStyle='#4a2d17';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x+r*.2,y-r,r,0,TAU);ctx.stroke()}}
}
function drawSigns(ctx,t){
  for(const s of SIGNS){if(s.x<CX-60||s.x>CX+VW+60)continue;const x=sx(s.x),y=sy(by(s.x));
    ctx.fillStyle='#6b4428';ctx.fillRect(x-3,y-70,6,70);
    ctx.save();ctx.translate(x,y-82);ctx.rotate(Math.PI/4);ctx.fillStyle=s.k==='nitro'?'#5cf2ff':s.k==='cliff'||s.k==='up'?'#ff6a3d':'#ffcc1a';ctx.fillRect(-17,-17,34,34);ctx.strokeStyle='#1a1a1a';ctx.lineWidth=3;ctx.strokeRect(-14,-14,28,28);ctx.restore();
    ctx.fillStyle='#1a1a1a';ctx.font='900 20px Rubik,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(s.k==='water'?'≋':s.k==='nitro'?'⚡':s.k==='cliff'?'!':s.k==='up'?'⬆':'▲',x,y-81);ctx.textBaseline='alphabetic'}
}
function drawEnts(ctx,t){
  for(const e of E){if(!e.alive||e.x<CX-80||e.x>CX+VW+80)continue;const x=sx(e.x);
    if(e.k==='flag'){const y=sy(by(e.x));ctx.fillStyle='#ddd';ctx.fillRect(x-2.5,y-130,5,130);
      const w=Math.sin(t*.15)*4;ctx.save();ctx.translate(x+2,y-128);
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){ctx.fillStyle=(i+j)%2?(e.lit?'#1fae4a':'#111'):'#fff';ctx.beginPath();ctx.moveTo(i*12,j*10+Math.sin(t*.15+i)*2);ctx.lineTo(i*12+12,j*10+Math.sin(t*.15+i+1)*2);ctx.lineTo(i*12+12,j*10+10+Math.sin(t*.15+i+1)*2);ctx.lineTo(i*12,j*10+10+Math.sin(t*.15+i)*2);ctx.fill()}
      ctx.restore();continue}
    const y=sy(e.y)+(e.k==='fruit'||e.k==='gem'?Math.sin(t*.08+e.x)*5:0);
    if(e.k==='fruit'){ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.arc(x,y,18,0,TAU);ctx.fill();
      ctx.fillStyle=lin(ctx,x-12,y-12,x+12,y+12,[[0,'#ff7a7a'],[1,'#c40f2b']]);ctx.beginPath();ctx.arc(x-5,y+2,10,0,TAU);ctx.arc(x+5,y+2,10,0,TAU);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.6)';ctx.beginPath();ctx.ellipse(x-8,y-3,3,5,-.4,0,TAU);ctx.fill();
      ctx.strokeStyle='#5a3a22';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x,y-7);ctx.quadraticCurveTo(x+2,y-14,x+6,y-16);ctx.stroke();
      ctx.fillStyle='#4caf3e';ctx.beginPath();ctx.ellipse(x+8,y-13,6,3,-.5,0,TAU);ctx.fill();continue}
    if(e.k==='gem'){ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*.05+e.x)*.2);
      const gg=ctx.createRadialGradient(0,0,2,0,0,26);gg.addColorStop(0,'rgba(92,242,255,.6)');gg.addColorStop(1,'rgba(92,242,255,0)');ctx.fillStyle=gg;ctx.beginPath();ctx.arc(0,0,26,0,TAU);ctx.fill();
      ctx.fillStyle='#5cf2ff';ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(12,-4);ctx.lineTo(0,16);ctx.lineTo(-12,-4);ctx.fill();
      ctx.fillStyle='#e8feff';ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(5,-4);ctx.lineTo(0,10);ctx.lineTo(-6,-4);ctx.fill();
      ctx.fillStyle='#1b8fbf';ctx.beginPath();ctx.moveTo(12,-4);ctx.lineTo(0,16);ctx.lineTo(4,-4);ctx.fill();ctx.restore();continue}
    if(e.k==='drone')drawDrone(ctx,x,y,t,e);
    if(e.k==='bomb'){ctx.save();ctx.translate(x,y);
      ctx.fillStyle='rgba(30,20,10,.3)';ctx.beginPath();ctx.ellipse(0,17,16,4,0,0,TAU);ctx.fill();
      ctx.rotate(e.spin||0);ctx.fillStyle=lin(ctx,-17,-17,17,17,[[0,'#6a7180'],[1,'#1b1e26']]);ctx.beginPath();ctx.arc(0,0,17,0,TAU);ctx.fill();
      ctx.strokeStyle='#ff3b3b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,11,0,TAU);ctx.stroke();ctx.rotate(-(e.spin||0));
      ctx.fillStyle=(t>>2)%2?'#ffde4a':'#ff3b3b';ctx.beginPath();ctx.arc(0,-19,4,0,TAU);ctx.fill();
      ctx.fillStyle='rgba(255,255,255,.4)';ctx.beginPath();ctx.arc(-6,-6,5,0,TAU);ctx.fill();ctx.restore()}
  }
}
function drawDrone(ctx,x,y,t,e){
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*.1+e.x)*.08);
  ctx.fillStyle='rgba(20,20,30,.25)';ctx.beginPath();ctx.ellipse(0,sy(gy(e.x))-y,22,4,0,0,TAU);ctx.fill();
  ctx.strokeStyle='#30343f';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-26,-8);ctx.lineTo(26,-8);ctx.stroke();
  for(const s of [-26,26]){ctx.fillStyle='rgba(200,220,255,.5)';ctx.beginPath();ctx.ellipse(s,-12,16*Math.abs(Math.sin(t*.9+s)),3,0,0,TAU);ctx.fill();ctx.fillStyle='#30343f';ctx.fillRect(s-2,-14,4,6)}
  ctx.fillStyle=lin(ctx,0,-12,0,12,[[0,'#f2f4f8'],[1,'#9aa2b2']]);ctx.beginPath();ctx.ellipse(0,0,20,12,0,0,TAU);ctx.fill();
  ctx.fillStyle='#1b1e26';ctx.beginPath();ctx.ellipse(-4,2,10,7,0,0,TAU);ctx.fill();
  ctx.fillStyle=(t>>3)%2?'#ff3b3b':'#ff8080';ctx.beginPath();ctx.arc(-6,2,4,0,TAU);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-7.5,0.5,1.4,0,TAU);ctx.fill();
  ctx.restore();
}
/* --- the bird (vector): red, crested, carrying Pedros; robot armour for the boss --- */
function drawBird(ctx,x,y,s,t,o){
  o=o||{};ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  const f=Math.sin(t*.22);
  const wing=(c,c2,k)=>{ctx.save();ctx.translate(-6,-14);ctx.rotate(-.5-f*.75*k);ctx.fillStyle=lin(ctx,0,0,-110,0,[[0,c],[1,c2]]);
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-40,-50,-118,-36);ctx.lineTo(-96,-22);ctx.lineTo(-112,-12);ctx.lineTo(-88,-4);ctx.lineTo(-100,8);ctx.quadraticCurveTo(-40,16,0,14);ctx.fill();
    if(o.robo){ctx.strokeStyle='#c9ced8';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(-90,-26);ctx.stroke()}ctx.restore()};
  wing('#7a0f1d','#4a0712',.9);
  // tail
  ctx.fillStyle='#8a1020';ctx.beginPath();ctx.moveTo(-50,-4);ctx.lineTo(-96,-24);ctx.lineTo(-90,-6);ctx.lineTo(-100,6);ctx.lineTo(-86,10);ctx.lineTo(-96,22);ctx.lineTo(-48,12);ctx.fill();
  if(o.robo){const fl=14+Math.random()*14;ctx.fillStyle='#ffb000';ctx.beginPath();ctx.moveTo(-40,30);ctx.lineTo(-30,30+fl*1.6);ctx.lineTo(-20,30);ctx.fill();ctx.fillStyle='#fff6b0';ctx.beginPath();ctx.moveTo(-36,30);ctx.lineTo(-30,30+fl);ctx.lineTo(-24,30);ctx.fill();
    ctx.fillStyle=lin(ctx,-44,0,-16,0,[[0,'#7d8594'],[.5,'#e2e6ee'],[1,'#7d8594']]);ctx.beginPath();ctx.roundRect?ctx.roundRect(-44,6,28,26,6):ctx.rect(-44,6,28,26);ctx.fill()}
  // body
  ctx.fillStyle=lin(ctx,0,-36,0,30,[[0,'#ff4a55'],[.6,'#c41c2c'],[1,'#7a0f1d']]);ctx.beginPath();ctx.ellipse(0,0,62,34,-.08,0,TAU);ctx.fill();
  ctx.fillStyle='#ffc08f';ctx.beginPath();ctx.ellipse(14,12,36,18,-.1,0,TAU);ctx.fill();
  if(o.robo){const steel=lin(ctx,0,-34,0,24,[[0,'#f4f6fa'],[.5,'#aab2c0'],[1,'#5d6472']]);
    if(o.phase<2){ctx.fillStyle=steel;ctx.beginPath();ctx.ellipse(-4,-6,50,26,-.08,Math.PI*1.05,Math.PI*1.95);ctx.lineTo(42,4);ctx.quadraticCurveTo(0,16,-48,2);ctx.fill();
      ctx.strokeStyle='#4a505c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-30,-22);ctx.lineTo(-24,8);ctx.moveTo(0,-30);ctx.lineTo(2,12);ctx.moveTo(24,-24);ctx.lineTo(26,8);ctx.stroke();
      ctx.fillStyle='#3a3f4a';for(const [rx,ry] of [[-38,-8],[-14,-22],[12,-24],[34,-10],[-12,6],[14,6]]){ctx.beginPath();ctx.arc(rx,ry,2.2,0,TAU);ctx.fill()}
      ctx.fillStyle='#ff1f3a';ctx.beginPath();ctx.arc(-2,-6,6,0,TAU);ctx.fill();ctx.fillStyle='#ffd0d6';ctx.beginPath();ctx.arc(-3.5,-7.5,2,0,TAU);ctx.fill()}
    if(o.phase<1){ctx.fillStyle=steel;ctx.beginPath();ctx.moveTo(-60,-2);ctx.lineTo(-70,-20);ctx.lineTo(-44,-26);ctx.lineTo(-36,-6);ctx.fill()}
    if(o.phase>=1&&(t>>2)%3===0){ctx.fillStyle='#ffd23f';ctx.fillRect(-20+Math.random()*40,-30+Math.random()*30,3,3)}}
  // legs and talons
  ctx.strokeStyle='#ffb000';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-6,26);ctx.lineTo(-4,44);ctx.moveTo(10,26);ctx.lineTo(12,44);ctx.stroke();
  // head
  ctx.fillStyle=lin(ctx,40,-60,70,-10,[[0,'#ff5a64'],[1,'#b0182a']]);ctx.beginPath();ctx.arc(52,-26,24,0,TAU);ctx.fill();
  if(!(o.robo&&o.phase<2)){ctx.fillStyle='#ffd23f';for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(40+k*7,-44);ctx.lineTo(34+k*9,-70+k*4+Math.sin(t*.2+k)*2);ctx.lineTo(48+k*7,-46);ctx.fill()}}
  ctx.fillStyle='#ffb000';ctx.beginPath();ctx.moveTo(70,-34);ctx.quadraticCurveTo(100,-28,104,-14);ctx.lineTo(72,-16);ctx.fill();
  ctx.fillStyle='#ff7a00';ctx.beginPath();ctx.moveTo(72,-18);ctx.lineTo(100,-14);ctx.lineTo(74,-8);ctx.fill();
  if(o.robo&&o.phase<2){ctx.fillStyle=lin(ctx,30,-56,70,-20,[[0,'#f6f8fb'],[1,'#7d8594']]);ctx.beginPath();ctx.arc(52,-26,27,Math.PI*.95,Math.PI*2.02);ctx.lineTo(76,-20);ctx.lineTo(30,-18);ctx.fill();
    ctx.fillStyle='#3a3f4a';ctx.fillRect(36,-40,40,12);ctx.fillStyle=o.hurt?'#ffffff':'#ff1f3a';ctx.shadowColor='#ff1f3a';ctx.shadowBlur=14;ctx.fillRect(40,-37,34,6);ctx.shadowBlur=0;
    ctx.strokeStyle='#c9ced8';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(44,-52);ctx.lineTo(40,-68);ctx.stroke();ctx.fillStyle=(t>>3)%2?'#ff1f3a':'#ffd23f';ctx.beginPath();ctx.arc(40,-70,4,0,TAU);ctx.fill()}
  else if(o.robo){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(60,-30,8,0,TAU);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(63,-30,4,0,TAU);ctx.fill();
    ctx.strokeStyle='#4a0712';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(48,-44);ctx.lineTo(70,-36);ctx.stroke()}
  else{ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(60,-30,8,0,TAU);ctx.fill();ctx.fillStyle='#111';ctx.beginPath();ctx.arc(63,-30,4,0,TAU);ctx.fill();
    ctx.strokeStyle='#4a0712';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(50,-42);ctx.lineTo(70,-36);ctx.stroke()}
  wing('#ff5a64','#b0182a',1);
  ctx.restore();
}
function drawPedros(ctx,x,y,s,t,mode){ // x,y: his feet
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  const hang=mode==='hang',sit=mode==='sit',wave=mode==='wave';
  if(hang)ctx.rotate(Math.sin(t*.12)*.12);
  const kick=hang?Math.sin(t*.3):0,walk=mode==='walk'?Math.sin(t*.4):0;
  // legs
  ctx.strokeStyle='#4a3324';ctx.lineWidth=11;ctx.lineCap='round';ctx.beginPath();
  if(sit){ctx.moveTo(-6,-44);ctx.lineTo(16,-40);ctx.lineTo(18,-18);ctx.moveTo(-2,-44);ctx.lineTo(20,-38);ctx.lineTo(24,-18)}
  else{ctx.moveTo(-6,-46);ctx.lineTo(-8-kick*8-walk*8,-6);ctx.moveTo(6,-46);ctx.lineTo(8+kick*8+walk*8,-6)}
  ctx.stroke();
  ctx.fillStyle='#f4f4f4';const sh=sit?[[18,-16],[24,-16]]:[[-8-kick*8-walk*8,-4],[8+kick*8+walk*8,-4]];for(const [a,b] of sh){ctx.beginPath();ctx.ellipse(a+3,b,8,5,0,0,TAU);ctx.fill()}
  ctx.fillStyle='#e03a3a';for(const [a,b] of sh)ctx.fillRect(a-2,b-1,10,2);
  // shirt
  ctx.fillStyle=lin(ctx,0,-80,0,-40,[[0,'#7d9bc4'],[1,'#4f6d96']]);ctx.beginPath();ctx.moveTo(-15,-78);ctx.lineTo(15,-78);ctx.lineTo(13,-42);ctx.lineTo(-13,-42);ctx.fill();
  ctx.fillStyle='#ffd23f';ctx.beginPath();ctx.arc(0,-62,5,0,TAU);ctx.fill();
  // arms
  ctx.strokeStyle='#d9a07a';ctx.lineWidth=8;ctx.beginPath();
  if(hang){ctx.moveTo(-12,-74);ctx.lineTo(-6,-112);ctx.moveTo(12,-74);ctx.lineTo(6,-112)}
  else if(wave){const a=Math.sin(t*.3)*10;ctx.moveTo(12,-74);ctx.lineTo(26+a,-104);ctx.moveTo(-12,-74);ctx.lineTo(-16,-48)}
  else if(sit){ctx.moveTo(10,-74);ctx.lineTo(28,-66)}
  else{ctx.moveTo(-12,-74);ctx.lineTo(-16-walk*6,-48);ctx.moveTo(12,-74);ctx.lineTo(16+walk*6,-48)}
  ctx.stroke();
  // head
  ctx.fillStyle='#e2ab84';ctx.beginPath();ctx.arc(0,-92,15,0,TAU);ctx.fill();
  ctx.fillStyle='#2a1a10';ctx.beginPath();ctx.arc(0,-96,15.5,Math.PI*.95,Math.PI*2.05);ctx.lineTo(14,-92);ctx.lineTo(-14,-92);ctx.fill();
  ctx.beginPath();ctx.moveTo(-10,-108);ctx.lineTo(-4,-116);ctx.lineTo(0,-108);ctx.lineTo(6,-115);ctx.lineTo(10,-106);ctx.fill();
  ctx.fillStyle='#111';ctx.beginPath();ctx.arc(-5,-90,2,0,TAU);ctx.arc(6,-90,2,0,TAU);ctx.fill();
  ctx.strokeStyle='#8a3a2a';ctx.lineWidth=2;ctx.beginPath();
  if(hang){ctx.arc(0,-82,3.5,0,TAU)}else{ctx.arc(0,-85,6,.2,Math.PI-.2)}ctx.stroke();
  ctx.restore();
}
function drawBirdLayer(ctx,t,world){
  if(boss){if(!world)return;const b=boss,x=sx(b.x),y=sy(b.y);
    if(b.portal){const r=150*b.portal;for(let i=5;i>0;i--){ctx.fillStyle=`hsla(${(t*4+i*50)%360},90%,${45+i*6}%,.8)`;ctx.beginPath();ctx.ellipse(x+40,y,r*i/5*.7,r*i/5,0,0,TAU);ctx.fill()}}
    if(!b.dead||b.deadT<200){
      ctx.save();if(b.inv>0&&b.inv%6<3)ctx.globalAlpha=.6;
      const bs=1.4;drawBird(ctx,x,y,bs,t,{robo:!b.dead,phase:b.phase,hurt:b.inv>0});ctx.restore();
      if(b.shield&&!b.dead){const r=125*bs;ctx.fillStyle=`rgba(92,242,255,${.18+Math.sin(t*.3)*.06})`;ctx.strokeStyle='rgba(200,255,255,.8)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke()}
      if(!ped)drawPedros(ctx,x+2*bs,y+132*bs,bs*.8,t,'hang')}
    // telegraph: where the next bomb falls
    return}
  if(introT<INTRO){if(!world)return;const k=introT/INTRO;const bx=CX+VW*(.15+k*.75),byy=CY+VH*(.32-Math.sin(k*Math.PI)*.12);drawBird(ctx,sx(bx),sy(byy),1,t);drawPedros(ctx,sx(bx)+2,sy(byy)+156,1,t,'hang');return}
  // during the ride the bird stays ahead, Pedros dangling from its talons
  if(world)return;
  const bx=LW*(LW<760?.72:.8)+Math.sin(t*.013)*LW*.05,byy=LH*.24+Math.sin(t*.04)*16;
  drawBird(ctx,bx,byy,.6,t);drawPedros(ctx,bx+2*.6,byy+156*.6,.6,t,'hang');
}
function drawRockets(ctx,t){for(const r of ROCKETS){const x=sx(r.x),y=sy(r.y),a=Math.atan2(r.vy,r.vx);ctx.save();ctx.translate(x,y);ctx.rotate(a);
  ctx.fillStyle='#ff8a1a';ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(-26-Math.random()*10,-4);ctx.lineTo(-26-Math.random()*10,4);ctx.fill();
  ctx.fillStyle='#f2f4f8';ctx.fillRect(-14,-4,22,8);ctx.fillStyle='#ff3fa4';ctx.beginPath();ctx.moveTo(8,-4);ctx.lineTo(16,0);ctx.lineTo(8,4);ctx.fill();ctx.fillRect(-14,-7,6,14);ctx.restore()}}
/* --- the dirt bike and Daniela --- */
function wheel(ctx,x,y,rot){
  ctx.fillStyle='#16161b';ctx.beginPath();ctx.arc(x,y,27,0,TAU);ctx.fill();
  ctx.fillStyle='#2a2a32';for(let i=0;i<16;i++){const a=rot+i*TAU/16;ctx.save();ctx.translate(x+Math.cos(a)*26,y+Math.sin(a)*26);ctx.rotate(a);ctx.fillRect(-2.5,-4,5,8);ctx.restore()}
  ctx.strokeStyle='#c9ced8';ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(x,y,18,0,TAU);ctx.stroke();
  ctx.strokeStyle='rgba(220,225,235,.8)';ctx.lineWidth=1.2;ctx.beginPath();for(let i=0;i<10;i++){const a=rot*1+i*TAU/10;ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*17,y+Math.sin(a)*17)}ctx.stroke();
  ctx.strokeStyle='#8a8f99';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,9,0,TAU);ctx.stroke();
  ctx.fillStyle='#ffb000';ctx.beginPath();ctx.arc(x,y,4.5,0,TAU);ctx.fill();
}
const L_=(ctx,a,b)=>{ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()};
function drawBike(ctx,o,t){
  const sq=o.sq||0,fw=[50,-27],rw=[-50,-27],head=[30,-86+sq*6];
  ctx.lineCap='round';ctx.lineJoin='round';
  wheel(ctx,rw[0],rw[1],o.wr);wheel(ctx,fw[0],fw[1],o.wr);
  // swingarm and shock
  ctx.strokeStyle='#2b2f3a';ctx.lineWidth=7;L_(ctx,rw,[-10,-50]);
  ctx.strokeStyle='#ffb000';ctx.lineWidth=5;L_(ctx,[-24,-44],[-14,-76+sq*5]);ctx.strokeStyle='#e8e8e8';ctx.lineWidth=1.5;for(let k=0;k<5;k++)L_(ctx,[-24+k*2,-48-k*5],[-18+k*2,-48-k*5]);
  // engine
  ctx.fillStyle=lin(ctx,0,-64,0,-34,[[0,'#9aa2b2'],[1,'#3d424e']]);ctx.beginPath();ctx.roundRect?ctx.roundRect(-16,-64,36,28,6):ctx.rect(-16,-64,36,28);ctx.fill();
  ctx.strokeStyle='rgba(30,30,40,.5)';ctx.lineWidth=1.5;for(let k=0;k<4;k++)L_(ctx,[-10+k*7,-62],[-10+k*7,-46]);
  // exhaust
  ctx.strokeStyle='#d5dae3';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(16,-44);ctx.quadraticCurveTo(4,-34,-18,-52);ctx.lineTo(-40,-66);ctx.stroke();
  ctx.save();ctx.translate(-52,-70);ctx.rotate(-.32);ctx.fillStyle=lin(ctx,0,-6,0,6,[[0,'#f2f4f8'],[1,'#7d8594']]);ctx.fillRect(-18,-6,34,12);ctx.fillStyle='#3a3f4a';ctx.fillRect(-21,-4,4,8);ctx.restore();
  // frame
  ctx.strokeStyle='#1d2230';ctx.lineWidth=6;L_(ctx,[-10,-52],head);L_(ctx,[-10,-52],[-6,-82]);L_(ctx,[-6,-82],head);
  // fork with suspension
  const fk=[fw[0]-1,fw[1]];ctx.strokeStyle='#e2e5ec';ctx.lineWidth=7;L_(ctx,head,[(head[0]+fk[0])/2,(head[1]+fk[1])/2]);
  ctx.strokeStyle='#ffb000';ctx.lineWidth=8;L_(ctx,[(head[0]+fk[0])/2+1,(head[1]+fk[1])/2],fk);
  // plastics: rear fender + side panel, tank and shrouds, front fender
  const pink=lin(ctx,0,-100,0,-60,[[0,'#ff7ad1'],[1,'#d61f8a']]);
  ctx.fillStyle=pink;ctx.beginPath();ctx.moveTo(-4,-78);ctx.lineTo(-80,-74);ctx.lineTo(-88,-82);ctx.lineTo(-72,-90);ctx.lineTo(-8,-92);ctx.fill();
  ctx.fillStyle='#7b2fd6';ctx.beginPath();ctx.moveTo(-14,-84);ctx.lineTo(-62,-82);ctx.lineTo(-58,-87);ctx.lineTo(-14,-89);ctx.fill();
  ctx.fillStyle='#14141a';ctx.beginPath();ctx.moveTo(-58,-88);ctx.quadraticCurveTo(-30,-98,4,-96);ctx.lineTo(6,-90);ctx.lineTo(-56,-84);ctx.fill();
  ctx.fillStyle=pink;ctx.beginPath();ctx.moveTo(-2,-94);ctx.lineTo(26,-100);ctx.lineTo(40,-86);ctx.lineTo(34,-70);ctx.lineTo(4,-66);ctx.fill();
  ctx.fillStyle='#5cf2ff';ctx.beginPath();ctx.moveTo(8,-80);ctx.lineTo(32,-84);ctx.lineTo(30,-78);ctx.lineTo(10,-74);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.45)';ctx.beginPath();ctx.moveTo(2,-92);ctx.lineTo(24,-97);ctx.lineTo(26,-94);ctx.lineTo(4,-89);ctx.fill();
  ctx.fillStyle=pink;ctx.beginPath();ctx.moveTo(34,-62+sq*4);ctx.quadraticCurveTo(56,-74+sq*4,86,-60+sq*4);ctx.lineTo(82,-56+sq*4);ctx.quadraticCurveTo(56,-66+sq*4,36,-56+sq*4);ctx.fill();
  // number plate
  ctx.save();ctx.translate(38,-96+sq*6);ctx.rotate(-.35);ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(0,0,10,13,0,0,TAU);ctx.fill();
  ctx.fillStyle='#d61f8a';ctx.font='900 11px Rubik,sans-serif';ctx.textAlign='center';ctx.fillText('21',0,4);ctx.restore();
  // handlebar
  ctx.strokeStyle='#222';ctx.lineWidth=4;L_(ctx,head,[24,-106+sq*6]);ctx.lineWidth=5;L_(ctx,[18,-106+sq*6],[30,-108+sq*6]);
}
function drawRider(ctx,o,t){
  const L=o.lean||0,sq=o.sq||0,hand=[22,-106+sq*6];
  const hip=[-18-L*8,-98+sq*8],sh=[2+L*10,-128+sq*6-Math.abs(L)*2],head=[12+L*12,-145+sq*6],foot=[-6,-52],knee=[10,-76+sq*4];
  ctx.lineCap='round';ctx.lineJoin='round';
  // far arm (behind the body)
  ctx.strokeStyle='#8f1a28';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(sh[0]-4,sh[1]+2);ctx.lineTo(sh[0]+12,sh[1]+20);ctx.lineTo(hand[0]+6,hand[1]-2);ctx.stroke();
  // leg
  ctx.strokeStyle='#2f6b3a';ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(hip[0],hip[1]);ctx.lineTo(knee[0],knee[1]);ctx.lineTo(foot[0],foot[1]);ctx.stroke();
  ctx.fillStyle='#f2f4f8';ctx.beginPath();ctx.arc(knee[0]+2,knee[1],6,0,TAU);ctx.fill();
  ctx.fillStyle='#1d1d24';ctx.beginPath();ctx.moveTo(foot[0]-8,foot[1]-12);ctx.lineTo(foot[0]+6,foot[1]-12);ctx.lineTo(foot[0]+14,foot[1]+2);ctx.lineTo(foot[0]-10,foot[1]+2);ctx.fill();
  ctx.fillStyle='#ff3fa4';ctx.fillRect(foot[0]-8,foot[1]-7,14,3);
  // jersey
  ctx.fillStyle=lin(ctx,hip[0],hip[1],sh[0],sh[1],[[0,'#a81f2c'],[1,'#e8384a']]);ctx.beginPath();
  ctx.moveTo(hip[0]-10,hip[1]+4);ctx.lineTo(sh[0]-12,sh[1]-2);ctx.lineTo(sh[0]+10,sh[1]+2);ctx.lineTo(hip[0]+12,hip[1]+4);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='900 13px Rubik,sans-serif';ctx.textAlign='center';ctx.save();ctx.translate((hip[0]+sh[0])/2-2,(hip[1]+sh[1])/2+5);ctx.rotate(Math.atan2(sh[1]-hip[1],sh[0]-hip[0])+Math.PI/2);ctx.fillText('D',0,0);ctx.restore();
  // ponytail streaming back in the wind
  const wv=Math.sin(t*.35)*4,len=26+Math.min(30,Math.abs(o.speed||0)*2.5);
  ctx.strokeStyle='#f2c14e';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(head[0]-12,head[1]+2);ctx.quadraticCurveTo(head[0]-12-len*.5,head[1]-2+wv,head[0]-12-len,head[1]+6-wv);ctx.stroke();
  ctx.strokeStyle='#ffe08a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(head[0]-14,head[1]);ctx.quadraticCurveTo(head[0]-14-len*.5,head[1]-4+wv,head[0]-10-len,head[1]+3-wv);ctx.stroke();
  // near arm to the bar, pink glove
  ctx.strokeStyle='#c0262d';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(sh[0],sh[1]+2);ctx.lineTo(sh[0]+14,sh[1]+22);ctx.lineTo(hand[0],hand[1]);ctx.stroke();
  ctx.fillStyle='#ff3fa4';ctx.beginPath();ctx.arc(hand[0],hand[1],5.5,0,TAU);ctx.fill();
  // helmet with visor, chin bar and goggles
  ctx.fillStyle=lin(ctx,head[0]-16,head[1]-16,head[0]+16,head[1]+16,[[0,'#ff8ad6'],[1,'#c2187a']]);ctx.beginPath();ctx.arc(head[0],head[1],16,0,TAU);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(head[0]-14,head[1]-6);ctx.quadraticCurveTo(head[0],head[1]-20,head[0]+14,head[1]-8);ctx.lineTo(head[0]+12,head[1]-4);ctx.quadraticCurveTo(head[0],head[1]-14,head[0]-13,head[1]-2);ctx.fill();
  ctx.fillStyle='#c2187a';ctx.beginPath();ctx.moveTo(head[0]+6,head[1]-14);ctx.lineTo(head[0]+26,head[1]-12);ctx.lineTo(head[0]+14,head[1]-6);ctx.fill();
  ctx.fillStyle='#7b2fd6';ctx.beginPath();ctx.moveTo(head[0]+8,head[1]+6);ctx.lineTo(head[0]+22,head[1]+4);ctx.lineTo(head[0]+16,head[1]+15);ctx.lineTo(head[0]+4,head[1]+14);ctx.fill();
  ctx.fillStyle='#ffd3a8';ctx.fillRect(head[0]+6,head[1]-4,10,9);
  ctx.fillStyle=lin(ctx,0,head[1]-6,0,head[1]+2,[[0,'#5cf2ff'],[1,'#1b6fbf']]);ctx.beginPath();ctx.roundRect?ctx.roundRect(head[0]+4,head[1]-6,15,8,3):ctx.rect(head[0]+4,head[1]-6,15,8);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(head[0]+7,head[1]-5,4,2);
  ctx.strokeStyle='#222';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(head[0]+4,head[1]-2);ctx.lineTo(head[0]-14,head[1]-1);ctx.stroke();
  if(o.passenger)drawPedros(ctx,-36,-56,.85,t,'sit');
}
function drawPlayer(ctx,t){
  const x=sx(P.x),y=sy(P.y);
  // shadow on the ground under her
  const gyv=gapAt(P.x)?null:gy(P.x);if(gyv!==null){const h=gyv-P.y,k=1-clamp(h/400,0,.8);ctx.fillStyle=`rgba(40,25,10,${.3*k})`;ctx.beginPath();ctx.ellipse(x,sy(gyv)+2,60*k,6*k,0,0,TAU);ctx.fill()}
  if(P.inv>0&&P.crash<=0&&Math.floor(P.inv/4)%2===0)return;
  ctx.save();ctx.translate(x,y);
  let a=P.ang-P.wh;if(P.crash>0)a+=Math.sin(P.crash*.6)*.35;
  // pivot around the back wheel for a wheelie, the middle otherwise
  if(P.wh>.01){ctx.translate(-50*BS,-27*BS);ctx.rotate(a);ctx.translate(50*BS,27*BS)}else ctx.rotate(a);
  ctx.scale(BS,BS);
  if(P.fall){ctx.globalAlpha=Math.max(0,1-P.fall/40)}
  const o={wr:P.wr,sq:P.sq,lean:P.lean,speed:P.s,passenger:ped&&ped.onBike};
  drawBike(ctx,o,t);drawRider(ctx,o,t);
  ctx.restore();
  P._sx=x;P._sy=y;
}
function drawPedFree(ctx,t){if(ped.onBike)return;const x=sx(ped.x),y=sy(ped.y);
  if(ped.para>0){ctx.save();ctx.globalAlpha=ped.para;ctx.strokeStyle='#eee';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-10,y-80);ctx.lineTo(x-46,y-170);ctx.moveTo(x+10,y-80);ctx.lineTo(x+46,y-170);ctx.stroke();
    for(let i=0;i<5;i++){ctx.fillStyle=['#ff3fa4','#ffd23f','#5cf2ff','#9dff9a','#ff8a1a'][i];ctx.beginPath();ctx.moveTo(x,y-176);ctx.arc(x,y-176,56,Math.PI+i*Math.PI/5,Math.PI+(i+1)*Math.PI/5);ctx.fill()}ctx.restore()}
  drawPedros(ctx,x,y,1,t,ped.land?(ped.walk&&ped.land<90?'walk':'wave'):'hang');
}
function drawFX(ctx,t,front){
  for(const f of FX){const fr=f.k==='spark'||f.k==='heart'||f.k==='boom'||f.k==='water';if(fr!==front)continue;
    const x=sx(f.x),y=sy(f.y),k=f.life/f.max;
    if(f.k==='dust'){ctx.fillStyle=`rgba(196,160,118,${.5*k})`;ctx.beginPath();ctx.arc(x,y,f.r*(1.8-k),0,TAU);ctx.fill()}
    else if(f.k==='smoke'){ctx.fillStyle=`rgba(200,200,210,${.45*k})`;ctx.beginPath();ctx.arc(x,y,f.r*(2-k),0,TAU);ctx.fill()}
    else if(f.k==='mud'){ctx.fillStyle=`rgba(70,42,22,${Math.min(1,k*1.5)})`;ctx.beginPath();ctx.arc(x,y,f.r,0,TAU);ctx.fill()}
    else if(f.k==='flame'){ctx.fillStyle=k>.6?'#fff6b0':k>.3?'#ffb000':'rgba(255,80,40,.7)';ctx.beginPath();ctx.arc(x,y,f.r*k+1,0,TAU);ctx.fill()}
    else if(f.k==='water'){ctx.fillStyle=`rgba(150,220,255,${k})`;ctx.beginPath();ctx.arc(x,y,f.r,0,TAU);ctx.fill()}
    else if(f.k==='spark'){ctx.fillStyle=(f.life>>1)%2?'#ffd23f':'#ffffff';ctx.fillRect(x-f.r/2,y-f.r/2,f.r,f.r)}
    else if(f.k==='boom'){const r=f.r*(1.4-k);ctx.fillStyle=`rgba(255,210,80,${k*.8})`;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.strokeStyle=`rgba(255,255,255,${k})`;ctx.lineWidth=4*k;ctx.beginPath();ctx.arc(x,y,r*1.2,0,TAU);ctx.stroke()}
    else if(f.k==='heart'){ctx.globalAlpha=Math.min(1,k*2);ctx.fillStyle='#ff3fa4';ctx.beginPath();ctx.arc(x-5,y,6,0,TAU);ctx.arc(x+5,y,6,0,TAU);ctx.moveTo(x-11,y+2);ctx.lineTo(x,y+14);ctx.lineTo(x+11,y+2);ctx.fill();ctx.globalAlpha=1}
  }
}
function drawFront(ctx,t){ // ferns and tall grass close to the camera, moving faster than the trail
  const par=1.35,sp=240,off=BGX*par,i0=Math.floor(off/sp);
  for(let i=i0;i<i0+LW/sp+2;i++){const r=rnd(i*5.3);if(r<.55)continue;const x=i*sp-off+rnd(i)*80,y=LH+8,h=40+r*50;
    ctx.fillStyle='#1f4a26';for(let k=-3;k<=3;k++){ctx.beginPath();ctx.moveTo(x+k*6,y);ctx.quadraticCurveTo(x+k*14,y-h*.6,x+k*20+Math.sin(t*.04+i+k)*4,y-h*(1-Math.abs(k)*.12));ctx.lineTo(x+k*6+4,y);ctx.fill()}}
}
function post(ctx,t){
  const v=ctx.createRadialGradient(LW/2,LH*.55,LH*.35,LW/2,LH*.55,Math.max(LW,LH)*.8);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(40,20,10,.35)');ctx.fillStyle=v;ctx.fillRect(0,0,LW,LH);
  if(P.boostT>0){ctx.fillStyle=`rgba(92,242,255,${.07+Math.sin(t*.4)*.03})`;ctx.fillRect(0,0,LW,LH);
    ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=2;for(let i=0;i<10;i++){const y=60+rnd(i+t%13)*LH*.4,x=((rnd(i*3+t)*LW*1.4)-t*30%LW);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+80+rnd(i)*80,y);ctx.stroke()}}
  if(P.crash>0&&P.crash>40){ctx.fillStyle=`rgba(255,60,60,${(P.crash-40)/30})`;ctx.fillRect(0,0,LW,LH)}
}
function drawCallouts(ctx,t){
  if(callout){const c=callout,k=Math.min(1,c.t/8),a=c.t>60?1-(c.t-60)/20:1;ctx.save();ctx.globalAlpha=Math.max(0,a);ctx.translate(LW/2,LH*.3);ctx.scale(.6+k*.4+Math.sin(c.t*.3)*.03,.6+k*.4);
    ctx.font='900 44px Rubik,sans-serif';ctx.textAlign='center';ctx.lineWidth=9;ctx.strokeStyle='#160c2b';ctx.strokeText(c.s,0,0);
    ctx.fillStyle=lin(ctx,0,-36,0,8,[[0,'#ffe066'],[.5,'#ff5cf0'],[1,'#5cf2ff']]);ctx.fillText(c.s,0,0);ctx.restore()}
  const q=pops[pops.length-1];if(q){ctx.globalAlpha=Math.min(1,(55-q.t)/15);ctx.fillStyle='#ff3fa4';ctx.font='900 18px Rubik,sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#fff';
    const y=LH*.22-q.t*.2;ctx.strokeText(q.s,LW/2,y);ctx.fillText(q.s,LW/2,y);ctx.globalAlpha=1}
}
function hud(ctx,api,t){
  const G=api.G,nr=LW<760,hb=nr?84:52;
  ctx.fillStyle=lin(ctx,0,0,0,hb,[[0,'rgba(20,12,40,.75)'],[1,'rgba(20,12,40,0)']]);ctx.fillRect(0,0,LW,hb);
  const bar=(x,y,w,h,k,c0,c1,lbl)=>{ctx.fillStyle='rgba(0,0,0,.55)';ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,h,h/2):ctx.rect(x,y,w,h);ctx.fill();
    if(k>0){ctx.fillStyle=lin(ctx,x,0,x+w,0,[[0,c0],[1,c1]]);ctx.beginPath();ctx.roundRect?ctx.roundRect(x+2,y+2,(w-4)*k,h-4,(h-4)/2):ctx.rect(x+2,y+2,(w-4)*k,h-4);ctx.fill()}
    if(lbl){ctx.fillStyle='#fff';ctx.font='900 11px Rubik,sans-serif';ctx.textAlign='left';ctx.fillText(lbl,x+w+6,y+h-2)}};
  const e=Math.max(0,P.energy)/100,low=e<.25&&(t>>3)%2;
  bar(12,10,180,14,e,low?'#ffd23f':'#9dff9a',low?'#ff3b3b':'#1fae4a');
  bar(12,28,180,10,P.boost/100,P.boostT>0?'#ffffff':'#5cf2ff',P.boost>=25?'#2fb8ff':'#1b5f8f','⚡');
  ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillRect(12+180*.25,28,1.5,10);
  for(let i=0;i<Math.min(5,G.lives);i++){const x=214+i*24,y=12;ctx.fillStyle='#ff5fa2';ctx.beginPath();ctx.arc(x-5,y+4,6,0,TAU);ctx.arc(x+5,y+4,6,0,TAU);ctx.moveTo(x-11,y+6);ctx.lineTo(x,y+18);ctx.lineTo(x+11,y+6);ctx.fill()}
  ctx.font='900 26px Rubik,sans-serif';ctx.textAlign='right';ctx.lineWidth=5;ctx.strokeStyle='rgba(20,12,40,.8)';const s=String(G.score).padStart(7,'0');
  ctx.strokeText(s,LW-14,nr?66:34);ctx.fillStyle='#fff';ctx.fillText(s,LW-14,nr?66:34);
  // progress to the boss valley
  const prog=clamp(P.x/ARENA_X,0,1),px=nr?12:330,pw=nr?LW-170:LW-px-190,py=nr?52:20;
  ctx.fillStyle='rgba(255,255,255,.3)';ctx.fillRect(px,py,pw,4);ctx.fillStyle='#ffd23f';ctx.fillRect(px+pw-4,py-5,8,14);
  ctx.fillStyle='#ff3fa4';ctx.beginPath();ctx.arc(px+pw*prog,py+2,7,0,TAU);ctx.fill();
  if(P.combo>1){ctx.fillStyle='#ffd23f';ctx.font='900 16px Rubik,sans-serif';ctx.textAlign='left';ctx.fillText('COMBO x'+P.combo,12,nr?100:62);
    ctx.fillStyle='rgba(255,210,63,.6)';ctx.fillRect(12,nr?104:66,110*P.comboT/220,3)}
  if(boss&&!boss.dead){const w=Math.min(320,LW*.6);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(LW/2-w/2,LH-26,w,14);ctx.fillStyle=lin(ctx,0,LH-24,0,LH-14,[[0,'#ff8080'],[1,'#c41c2c']]);ctx.fillRect(LW/2-w/2+2,LH-24,(w-4)*boss.hp/boss.maxHp,10);
    ctx.fillStyle='#fff';ctx.font='900 11px Rubik,sans-serif';ctx.textAlign='center';ctx.fillText('ROBO-BIRD',LW/2,LH-30)}
}

/* ---------- year-card and portal (the engine draws these) ---------- */
const R={
  resize(w,h){W=w;H=h||H;K=H/LH;LW=W/K;Z=LW<760?.52:.55;VW=LW/Z;VH=LH/Z},
  card(ctx,L,t){ctx.save();ctx.scale(K,K);
    const k=Math.min(1,t/20);ctx.fillStyle=`rgba(20,10,40,${.85*k})`;ctx.fillRect(0,0,LW,LH);
    ctx.textAlign='center';ctx.font='900 120px Rubik,sans-serif';ctx.lineWidth=10;ctx.strokeStyle='rgba(255,63,164,.5)';ctx.strokeText('2021',LW/2,LH*.45);
    ctx.fillStyle=lin(ctx,0,LH*.25,0,LH*.45,[[0,'#ffe066'],[.5,'#ff5cf0'],[1,'#5cf2ff']]);ctx.fillText('2021',LW/2,LH*.45);
    ctx.fillStyle=lin(ctx,LW/2-160,0,LW/2+160,0,[[0,'#5cf2ff'],[1,'#ff3fa4']]);ctx.fillRect(LW/2-160,LH*.5,320*Math.min(1,t/40),5);
    ctx.fillStyle='#fff';ctx.font='900 30px Rubik,sans-serif';ctx.fillText('ENDURO RUSH',LW/2,LH*.6);ctx.restore()},
  warpIn(ctx,L,t){const k=1-t/60;if(k<=0)return;ctx.save();ctx.scale(K,K);ctx.fillStyle=`rgba(255,255,255,${k})`;ctx.fillRect(0,0,LW,LH);
    ctx.strokeStyle=`rgba(255,63,164,${k})`;ctx.lineWidth=3;for(let i=0;i<28;i++){const a=i/28*TAU,r1=60*(1-k)+10,r2=r1+LH*k;ctx.beginPath();ctx.moveTo(LW/2+Math.cos(a)*r1,LH/2+Math.sin(a)*r1);ctx.lineTo(LW/2+Math.cos(a)*r2,LH/2+Math.sin(a)*r2);ctx.stroke()}ctx.restore()},
  sky(){},back(){},tile(){},hud(){},text(){},heart(){},portal(){},shot(){},ride(){},thing(){},fruit(){},
};

const MODE={
  init:(api,opts)=>reset(api,opts),
  update,render,action,icon,trick,
  hitBoss:(api,n)=>{if(boss){boss.inv=0;hit(api,n)}},
  clearFrames:400,noCutscenes:true,
  get boss(){return boss},get player(){return P},
  get autopilot(){return autopilot},set autopilot(v){autopilot=v},
  get entities(){return E},get bossSeg(){return Math.floor(ARENA_X/100)},get ped(){return ped},get rescued(){return !!(ped&&ped.land>20)},
  get gaps(){return GAPS.map(g=>({seg:Math.floor(g.x0/100),mega:!!g.mega,nitro:!!g.nitro}))},
  get state(){return{x:P&&P.x,seg:P?Math.floor(P.x/100):0,fall:P&&P.fall,air:P&&P.air,speed:P&&P.s,ang:P&&P.ang,tricks:P&&P.tricks,flips:P&&P.flips,wheelies:P&&P.wheelies,
    wheelie:P&&P.wheelie>0,flip:P&&P.flip>0,gaps:P&&P.gaps,megas:P&&P.megas,drones:P&&P.drones,combo:P&&P.combo,maxCombo:P&&P.maxCombo,boostT:P&&P.boostT,crash:P&&P.crash,intro:introT<INTRO,ents:E.length}},
  get zoom(){return Z},
  get layout(){const b=[...PARTS,ARENA_X];return{cliffs:CLIFFS.length,parts:[0,1,2].map(i=>{const a=b[i],c=b[i+1],inn=x=>x>=a&&x<c;
    return{gaps:GAPS.filter(g=>inn(g.x0)).length,cliffs:CLIFFS.filter(q=>inn(q.x)).length,drones:ENT0.filter(e=>e.k==='drone'&&inn(e.x)).length,
      hazards:GAPS.filter(g=>inn(g.x0)).length*2+CLIFFS.filter(q=>inn(q.x)).length*2+ENT0.filter(e=>e.k==='drone'&&inn(e.x)).length+OBST.filter(o=>inn(o.x)).length*.5}})}},
  get trackLength(){return Math.floor(ARENA_X/100)},
};

DX.registerLevel({
  id:'2021',year:2021,
  name:'2021 · אנדורו',tagline:'אופנוע שטח: גבעות, בוץ וקפיצות מעל המים',
  res:[1280,720],tile:80,hires:true,
  sprites:{smooth:true,heroHeight:1.75,shade:true},
  birdColors:{body:'#c41c2c',belly:'#ffc08f',wing:'#7a0f1d',dark:'#2a0710',beak:'#ffb000',beakD:'#ff7a00'},
  bossColors:{body:'#c41c2c',belly:'#ffc08f',wing:'#7a0f1d',dark:'#2a0710',beak:'#ffb000',beakD:'#ff7a00'},
  render:R,mode:MODE,
  boss:{hp:6},
  music:{bpm:150,voice:'synth',
    lead:'A4 . C5 . E5 . A5 . G5 . E5 . D5 . E5 . A4 . C5 . E5 . G5 . A5 . . . B5 . A5 . G5 . E5 . D5 . C5 . D5 . E5 . . . . . . . C5 . D5 . E5 . . . G5 . E5 . D5 . C5 . A4 . . . . . . .',
    bass:'A2 A2 A3 A2 A2 A3 A2 A3 F2 F2 F3 F2 F2 F3 F2 F3 G2 G2 G3 G2 G2 G3 G2 G3 E2 E2 E3 E2 E2 E3 E2 E3',
    drums:'k . h . s . h k k . h . s . h h',pad:['A3 C4 E4','F3 A3 C4','G3 B3 D4','E3 G#3 B3']},
  bossMusic:{bpm:170,voice:'synth',
    lead:'A4 . A5 . G5 . E5 . A4 . A5 . C6 . B5 . F4 . F5 . E5 . C5 . G4 . G5 . B5 . D6 .',
    bass:'A2 A3 A2 A3 A2 A3 A2 A3 F2 F3 F2 F3 G2 G3 G2 G3',drums:'k h s h k h s h k k s h k s k s',pad:['A3 C4 E4','A3 C4 E4','F3 A3 C4','G3 B3 D4']},
});
})();
