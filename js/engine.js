/* Daniela extreme - shared engine.
   Every decade lives in its own file under levels/ and calls DX.registerLevel({...}).
   The engine handles input, physics, entities, bosses, cutscenes, audio, HUD and saving.
   A level brings its own look (renderer), resolution, music and map. */
(()=>{
'use strict';
const ROWS=9;                                  // every decade is 9 tiles tall and 16 tiles wide on screen
let levelReady=false; // set once the first level is built (fit() runs before that)
let VIEW_COLS=16; // columns of tiles visible; 16 normally, fewer on a phone held upright so everything is bigger
const camOff=()=>VIEW_COLS>=16?6:VIEW_COLS*.33; // how far from the left edge the camera keeps Daniela
const DX=window.DX={levels:[],registerLevel(l){DX.levels.push(l);DX.levels.sort((a,b)=>a.year-b.year)}};

/* =============== DOM =============== */
const $=id=>document.getElementById(id);
const canvas=$('game'),stage=$('stage');
let ctx=canvas.getContext('2d');
const msgEl=$('msg'),capEl=$('cap'),menuEl=$('menu'),skipEl=$('skip');

/* =============== layout =============== */
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');
addEventListener('touchstart',()=>{if(!document.body.classList.contains('touch')){document.body.classList.add('touch');fit()}},{passive:true});
function fit(){
  const touch=document.body.classList.contains('touch'),land=innerWidth>innerHeight;
  let aw=innerWidth-16,ah=innerHeight-60;
  if(touch&&!land)ah=innerHeight-60-Math.min(230,innerWidth*.5);
  if(touch&&land)ah=innerHeight-12;
  // phone upright: zoom in (fewer columns) so the game fills the free height
  const want=touch&&!land?Math.max(9,Math.min(16,Math.floor(9*aw/ah))):16;
  if(want!==VIEW_COLS){VIEW_COLS=want;if(levelReady)applyView()}
  const ar=VIEW_COLS/9;
  const w=Math.max(200,Math.floor(Math.min(aw,ah*ar)));
  stage.style.width=w+'px';stage.style.height=Math.round(w/ar)+'px';
}
function applyView(){ // resize the canvas to the current number of columns
  if(!L)return;
  canvas.width=L.tile*VIEW_COLS;canvas.height=L.res[1];ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  if(L.render.resize)L.render.resize(canvas.width,canvas.height);
  if(G.camLock===null&&P)G.cam=Math.max(0,Math.min(cols-VIEW_COLS,P.x-camOff()));
}
addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,150));fit();

/* =============== save =============== */
const SAVE_KEY='dx-time-travel';
let save={unlocked:[],best:0,bestBy:{}}; // per-decade save: unlocked decades + best score in each
try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s&&Array.isArray(s.unlocked)){save=s;save.bestBy=s.bestBy||{}}}catch(e){}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(e){}}

/* =============== audio =============== */
let AC=null,master=null,musicBus=null,muted=false,unlockEl=null,noiseBuf=null;
const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
function initAudio(){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    master=AC.createGain();master.gain.value=muted?0:.5;master.connect(AC.destination);
    musicBus=AC.createGain();musicBus.gain.value=.5;musicBus.connect(master);
    noiseBuf=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    AC.onstatechange=updSound}
  if(AC.state!=='running'){
    try{const p=AC.resume();if(p&&p.then)p.then(updSound,()=>{})}catch(e){}
    try{const b=AC.createBuffer(1,1,22050),s=AC.createBufferSource();s.buffer=b;s.connect(AC.destination);s.start(0)}catch(e){}
    try{if(!unlockEl){unlockEl=new Audio(SILENT);unlockEl.loop=true;unlockEl.setAttribute('playsinline','')}const q=unlockEl.play();if(q&&q.catch)q.catch(()=>{})}catch(e){}
  }
  updSound();
}
['pointerup','touchend','click','keydown','mousedown'].forEach(ev=>addEventListener(ev,()=>initAudio(),{capture:true,passive:true}));
const soundBtn=$('soundBtn');
function updSound(){soundBtn.textContent=muted?'🔇 צליל כבוי':(!AC||AC.state!=='running')?'🔈 הפעלת צליל':'🔊 צליל פועל'}
function setMuted(m){muted=m;if(master)master.gain.value=m?0:.5;updSound()}
soundBtn.addEventListener('click',()=>{const off=!AC||AC.state!=='running';initAudio();if(off&&!muted){tone(880,.1);return}setMuted(!muted)});
const live=()=>AC&&AC.state==='running';
let SJ=1; // pitch jitter for sound effects, so repeated sounds never feel identical
function tone(f,dur,type='square',vol=.12,when=0,slide=0,dest,filter){
  if(!live())return;if(!dest&&SJ!==1){f*=SJ;if(slide)slide*=SJ}const t=when||AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  let n=o;if(filter){const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=filter;fl.Q.value=4;o.connect(fl);n=fl}
  n.connect(g);g.connect(dest||master);o.start(t);o.stop(t+dur+.03);
}
function noise(dur,vol,when,hp=1000,dest){
  if(!live())return;const t=when||AC.currentTime,s=AC.createBufferSource();s.buffer=noiseBuf;
  const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=hp;const g=AC.createGain();
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(dest||master);s.start(t);s.stop(t+dur+.03);
}
const SFX={
  bow:()=>{tone(520,.08,'triangle',.12,0,260);noise(.05,.06,0,3000)},
  laser:()=>{tone(1400,.18,'sawtooth',.06,0,300);tone(2100,.12,'square',.03,0,600)},
  jump:()=>tone(330,.15,'square',.09,0,700),
  fruit:()=>{tone(988,.07);if(live())tone(1319,.1,'square',.1,AC.currentTime+.06)},
  hit:()=>{tone(200,.25,'sawtooth',.15,0,70);noise(.12,.15,0,400)},
  kill:()=>{tone(500,.12,'square',.1,0,120);noise(.06,.12,0,2000)},
  sword:()=>{noise(.1,.12,0,3000);tone(1200,.08,'sawtooth',.06,0,400)},
  missile:()=>{tone(700,.2,'square',.07,0,200);noise(.15,.08,0,1500)},
  power:()=>{if(live())[523,659,784,1047].forEach((f,i)=>tone(f,.12,'triangle',.16,AC.currentTime+i*.06))},
  boss:()=>{tone(150,.3,'sawtooth',.15,0,60);noise(.2,.2,0,200)},
  die:()=>{if(live())[784,698,622,523,440,349,262].forEach((f,i)=>tone(f,.14,'square',.1,AC.currentTime+i*.09))},
  clear:()=>{if(live())[523,659,784,1047,784,1047,1319].forEach((f,i)=>{tone(f,.2,'square',.09,AC.currentTime+i*.12);tone(f/2,.2,'triangle',.18,AC.currentTime+i*.12)})},
  warp:()=>{tone(200,1.4,'sine',.18,0,2400);tone(300,1.4,'triangle',.1,0,3200)},
  squawk:()=>{tone(900,.25,'sawtooth',.12,0,500);tone(1200,.2,'square',.06,0,700)},
  bump:()=>tone(120,.12,'triangle',.25,0,60),
};
/* music: each level picks a voice ('chip' = 80s, 'synth' = 90s) and gives note strings */
{const last={};for(const k in SFX){const fn=SFX[k];SFX[k]=(...a)=>{const n=performance.now();if(last[k]&&n-last[k]<35)return;last[k]=n;SJ=1+(Math.random()-.5)*.08;try{fn(...a)}finally{SJ=1}}}} // jitter + rate limit
const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function nf(s){const m=/^([A-G])(#|b)?(\d)$/.exec(s);if(!m)return 0;return 440*Math.pow(2,(12*(+m[3]+1)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)-69)/12)}
const split=s=>(s||'').trim().split(/\s+/);
let song=null,step=0,next=0;
function playSong(m){
  if(!m){song=null;return}
  song={bpm:m.bpm,voice:m.voice||'chip',lead:split(m.lead),bass:split(m.bass),drums:split(m.drums||'k . h . s . h .'),pad:m.pad?m.pad.map(split):null};
  step=0;if(AC)next=AC.currentTime+.08;
}
setInterval(()=>{
  if(!live()||!song)return;const d=60/song.bpm/2;if(next<AC.currentTime)next=AC.currentTime+.05;
  while(next<AC.currentTime+.12){
    const i=step,L=song.lead[i%song.lead.length],B=song.bass[i%song.bass.length],D=song.drums[i%song.drums.length];
    if(song.voice==='chip'){
      if(L!=='.')tone(nf(L),d*1.4,'square',.055,next,0,musicBus);
      if(B!=='.')tone(nf(B),d*.9,'triangle',.2,next,0,musicBus);
      if(D==='k')tone(120,.08,'square',.08,next,50,musicBus);else if(D==='s')noise(.08,.1,next,2500,musicBus);else if(D==='h')noise(.02,.04,next,7000,musicBus);
    }else{ // richer 90s synth: detuned saw lead through a filter, pads, punchy drums
      if(L!=='.'){tone(nf(L),d*1.8,'sawtooth',.045,next,0,musicBus,2600);tone(nf(L)*1.007,d*1.8,'sawtooth',.03,next,0,musicBus,2600);tone(nf(L)*2,d*.6,'triangle',.02,next,0,musicBus)}
      if(B!=='.'){tone(nf(B),d*.95,'sawtooth',.09,next,0,musicBus,600);tone(nf(B)/2,d*.95,'sine',.18,next,0,musicBus)}
      if(song.pad&&i%16===0){const ch=song.pad[(i/16|0)%song.pad.length];ch.forEach(n=>tone(nf(n),d*16,'triangle',.035,next,0,musicBus))}
      if(D==='k')tone(150,.16,'sine',.35,next,40,musicBus);else if(D==='s'){noise(.14,.16,next,1200,musicBus);tone(220,.08,'triangle',.08,next,120,musicBus)}else if(D==='h')noise(.03,.05,next,8000,musicBus);
    }
    step++;next+=d;
  }
},25);

/* =============== input =============== */
const keys={};let anyPress=false,jumpTap=false; // jumpTap latches very short taps that start and end between two frames
const GAMEKEYS=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']);
addEventListener('keydown',e=>{
  if(GAMEKEYS.has(e.code))e.preventDefault();
  if(e.repeat)return;
  keys[e.code]=true;anyPress=true;
  if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW')jumpTap=true;
  if(e.code==='KeyM'){setMuted(!muted);return}
  if(e.code==='KeyP'||e.code==='Escape'||(e.code==='Enter'&&(G.state==='play'||G.state==='paused'))){togglePause();return}
  if(G.state==='play'){
    if((e.code==='KeyC'||e.code==='KeyV')&&L&&L.mode&&L.mode.trick){L.mode.trick(API);return} // trick key in decades that have tricks
    if(['KeyX','KeyJ','KeyZ','KeyK','KeyC'].includes(e.code))attack(); // one weapon key: X (others kept as aliases)
  }
});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(G.state==='play')togglePause()});
const TOUCHKEY={left:'ArrowLeft',right:'ArrowRight',jump:'Space'};
document.querySelectorAll('#controls button').forEach(b=>{
  const on=e=>{e.preventDefault();b.classList.add('down');try{b.setPointerCapture(e.pointerId)}catch(_){}
    anyPress=true;if(b.id==='fire')attack();else if(b.id==='trick'){if(G.state==='play'&&L&&L.mode&&L.mode.trick)L.mode.trick(API)}else{keys[TOUCHKEY[b.id]]=true;if(b.id==='jump')jumpTap=true}};
  const off=()=>{b.classList.remove('down');if(TOUCHKEY[b.id])keys[TOUCHKEY[b.id]]=false};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);
  b.addEventListener('contextmenu',e=>e.preventDefault());
});
canvas.addEventListener('pointerdown',()=>{anyPress=true});
const pauseBtn=$('pauseBtn');pauseBtn.addEventListener('click',e=>{e.preventDefault();togglePause();pauseBtn.blur()});
skipEl.addEventListener('click',()=>{if(G.state==='cutscene')endCutscene()});
const kL=()=>keys.ArrowLeft||keys.KeyA,kR=()=>keys.ArrowRight||keys.KeyD,kJ=()=>keys.Space||keys.ArrowUp||keys.KeyW;

/* =============== sprites =============== */
const SRC=window.DX_SPRITES;const IMG={};
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(i);i.src=src})}
async function loadArt(){
  IMG.girl=await Promise.all(SRC.girl.map(f=>loadImg(f.src)));
  IMG.boy=await loadImg(SRC.boy[0].src);IMG.snail=await loadImg(SRC.snail[0].src);
}
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
function quantize(c,palette){
  const g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height),p=d.data,P=palette.map(hex);
  for(let i=0;i<p.length;i+=4){
    if(p[i+3]<120){p[i+3]=0;continue}p[i+3]=255;
    let best=0,bd=1e9;for(let k=0;k<P.length;k++){const dr=p[i]-P[k][0],dg=p[i+1]-P[k][1],db=p[i+2]-P[k][2],dd=dr*dr*2+dg*dg*3+db*db;if(dd<bd){bd=dd;best=k}}
    p[i]=P[best][0];p[i+1]=P[best][1];p[i+2]=P[best][2];
  }
  g.putImageData(d,0,0);
}
function scaled(img,sx,sy,sw,sh,w,h,mode){
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
  const g=c.getContext('2d');g.imageSmoothingEnabled=!!mode.smooth;g.imageSmoothingQuality='high';
  g.drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height);
  if(mode.palette)quantize(c,mode.palette);
  else{const d=g.getImageData(0,0,c.width,c.height),p=d.data;for(let i=3;i<p.length;i+=4)p[i]=p[i]<110?0:255;g.putImageData(d,0,0)}
  return c;
}
/* Build every sprite at the size and colour depth of the current decade */
function buildSprites(L){
  const T=L.tile,mode=L.sprites||{},S={};
  const k=(mode.heroHeight||1.75)*T/SRC.girl[0].h;
  S.girl=SRC.girl.map((f,i)=>({c:scaled(IMG.girl[i],0,0,f.w,f.h,f.w*k,f.h*k,mode),ax:f.ax*k}));
  const b=SRC.boy[0],kb=(mode.heroHeight||1.75)*T*1.05/b.h;
  S.boySit={c:scaled(IMG.boy,0,0,b.w,b.h,b.w*kb,b.h*kb,mode),ax:b.ax*kb};
  // walking/hanging friend: head and shirt from the drawing, legs drawn by the engine
  const topH=Math.round(b.h*.6);S.boyTop={c:scaled(IMG.boy,0,0,b.w,topH,b.w*kb,topH*kb,mode),ax:b.w*.45*kb};
  const sn=SRC.snail[0],ks=.85*T/sn.h;S.snail={c:scaled(IMG.snail,0,0,sn.w,sn.h,sn.w*ks,sn.h*ks,mode),ax:sn.w/2*ks};
  // bird: original pixel drawing, 24x18, two wing frames
  S.bird=[0,1].map(f=>pix(24,18,(r)=>birdArt(r,f,L.birdColors||BIRD80),mode,T*1.15/18));
  S.bigBird=[0,1].map(f=>pix(24,18,(r)=>birdArt(r,f,L.bossColors||L.birdColors||BIRD80,true),mode,T*2.6/18));
  return S;
}
const BIRD80={body:'#7b3fa0',belly:'#d9a0ff',wing:'#4b1f70',dark:'#2a0e40',beak:'#ffb000',beakD:'#c06000'};
function birdArt(r,f,C,big){
  r(6,7,13,6,C.body);r(8,6,9,1,C.body);r(7,13,11,1,C.body);r(8,10,10,3,C.belly);
  r(2,4,7,6,C.body);r(3,3,5,1,C.body);r(3,5,2,2,'#ffffff');r(3,6,1,1,'#000000');
  if(big){r(2,4,3,1,'#ff2020');r(4,1,1,3,'#ffd23f');r(6,0,1,4,'#ffd23f');r(8,1,1,3,'#ffd23f')}
  r(0,7,3,2,C.beak);r(0,9,2,1,C.beakD);r(19,6,4,2,C.dark);r(20,8,4,2,C.dark);
  if(f===0){r(10,0,6,7,C.wing);r(12,0,4,2,C.dark)}else{r(10,10,7,7,C.wing);r(12,15,5,2,C.dark)}
  r(10,14,1,3,C.beak);r(14,14,1,3,C.beak);
}
function pix(w,h,fn,mode,scale){
  const a=document.createElement('canvas');a.width=w;a.height=h;const g=a.getContext('2d');
  fn((x,y,ww,hh,c)=>{g.fillStyle=c;g.fillRect(x,y,ww,hh)});
  const c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);
  const g2=c.getContext('2d');g2.imageSmoothingEnabled=false;g2.drawImage(a,0,0,c.width,c.height);
  if(mode.shade){g2.globalCompositeOperation='source-atop';const gr=g2.createLinearGradient(0,0,0,c.height);gr.addColorStop(0,'rgba(255,255,255,.25)');gr.addColorStop(1,'rgba(0,0,0,.3)');g2.fillStyle=gr;g2.fillRect(0,0,c.width,c.height)}
  return{c,ax:c.width/2};
}

/* =============== game state =============== */
const G=window.DX_STATE={state:'boot',level:null,levelIndex:0,t:0,stT:0,score:0,lives:3,cam:0,camLock:null,god:false};
let L=null,S=null,map=null,cols=0,ents=[],shots=[],eshots=[],parts=[],boss=null,P=null,checkpoint=null,cut=null,flash=0;
const DRAIN_DEFAULT=100/(60*45);         // full energy lasts 45 seconds without fruit

function tileAt(x,y){const tx=Math.floor(x),ty=Math.floor(y);if(tx<0)return '#';if(tx>=cols||ty<0||ty>=ROWS)return '.';return map[ty][tx]}
const solid=(x,y)=>tileAt(x,y)==='#';
const ENT_CHARS='fmsbrxkcKSMpZG';

function buildMap(level){
  const rows=Array.from({length:ROWS},()=>'');
  level.chunks.forEach((ch,ci)=>{
    if(ch.length!==ROWS)throw new Error(`${level.id} chunk ${ci}: needs ${ROWS} rows, has ${ch.length}`);
    const w=ch[0].length;ch.forEach((r,ri)=>{if(r.length!==w)throw new Error(`${level.id} chunk ${ci} row ${ri}: width ${r.length}, expected ${w}`)});
    for(let r=0;r<ROWS;r++)rows[r]+=ch[r];
  });
  return rows;
}
const API={ // what a decade with its own game mode may use
  get G(){return G},get S(){return S},get VIEW_COLS(){return VIEW_COLS},get L(){return L},
  keys,kL:()=>kL(),kR:()=>kR(),kJ:()=>kJ(),
  takeJump(){const j=jumpTap||(kJ()&&!API._jh);API._jh=kJ();jumpTap=false;return j},
  SFX,tone:(...a)=>tone(...a),noise:(...a)=>noise(...a),playSong:m=>playSong(m),
  showCap:t=>showCap(t),hideCap:()=>hideCap(),updButtons:()=>updButtons(),
  get checkpoint(){return checkpoint},set checkpoint(v){checkpoint=v},
  levelComplete:()=>levelComplete(),
  loseLife(){G.lives--;if(G.lives<=0){gameOver()}else{const cp=checkpoint;startLevel(G.levelIndex,{keepCheckpoint:true});checkpoint=cp;G.state='play';playSong(L.music)}},
  get god(){return !!G.god},
};
function startLevel(index,opts={}){
  G.levelIndex=index;L=G.level=DX.levels[index];
  canvas.width=L.tile*VIEW_COLS;canvas.height=L.res[1];ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  canvas.style.imageRendering=L.hires?'auto':''; // high-resolution levels are smooth vector art, not pixels
  if(L.render.resize)L.render.resize(canvas.width,canvas.height);
  levelReady=true;
  S=buildSprites(L);
  if(L.mode){ // a decade with its own game style (2000: 3D snowboard run) runs its own world
    if(!opts.keepCheckpoint){checkpoint=null;G.scoreAtStart=G.score}
    map=[];cols=0;ents=[];shots=[];eshots=[];parts=[];boss=null;G.camLock=null;G.cam=0;
    P=L.mode.init(API,{checkpoint});
    hideMsg();hideCap();menuEl.hidden=true;skipEl.hidden=true;updButtons();
    if(opts.cutscene&&CUTS[opts.cutscene]&&!L.mode.noCutscenes){startCutscene(opts.cutscene)}else{G.state='card';G.stT=0;playSong(null)}
    return;
  }
  const raw=buildMap(L);cols=raw[0].length;
  map=raw.map(r=>r.split('').map(c=>c==='#'||c==='='?c:'.'));
  ents=[];
  raw.forEach((r,y)=>r.split('').forEach((c,x)=>{if(ENT_CHARS.includes(c))ents.push(makeEnt(c,x,y))}));
  if(!opts.keepCheckpoint)checkpoint=null;
  if(!opts.keepCheckpoint)G.scoreAtStart=G.score;
  spawnPlayer();
  shots=[];eshots=[];parts=[];boss=null;G.camLock=null;
  G.cam=Math.max(0,Math.min(cols-VIEW_COLS,P.x-camOff()));
  hideMsg();hideCap();menuEl.hidden=true;skipEl.hidden=true;
  updButtons();
  if(opts.cutscene){startCutscene(opts.cutscene)}
  else{G.state='card';G.stT=0;playSong(null)}
}
function spawnPlayer(){
  const sx=checkpoint?checkpoint.x:1.5;
  P={x:sx,y:0,w:.7,h:1.6,vx:0,vy:0,face:1,onGround:false,coy:0,buf:0,energy:100,inv:checkpoint?90:0,ride:null,
     hasSword:!!(L.start&&L.start.sword),missiles:(L.start&&L.start.missiles)||0,skatesT:0,stumble:0,swing:0,anim:0,dead:false,deadT:0};
  for(let y=0;y<ROWS;y++)if(solid(sx+.3,y)){P.y=y-P.h;break}
  if(checkpoint)ents=ents.filter(e=>e.x>checkpoint.x||e.kind==='enemy'&&e.x>checkpoint.x-4||e.t==='p');
}
function makeEnt(c,x,y){
  const e={t:c,x,y,w:.8,h:.8,vx:0,vy:0,age:0,alive:true,act:false};
  const place=(w,h)=>{e.w=w;e.h=h;e.x=x+(1-w)/2;e.y=y+1-h};
  switch(c){
    case'f':place(.6,.6);e.kind='fruit';e.fruit=['apple','banana','cherry'][(x*7+y)%3];e.val=14;e.pts=100;break;
    case'm':place(.8,.7);e.kind='fruit';e.fruit='melon';e.val=35;e.pts=500;break;
    case's':place(1.1,.75);e.kind='enemy';e.vx=-.025;break;
    case'b':place(1,.7);e.kind='enemy';e.baseY=e.y;break;
    case'r':place(.8,.5);e.kind='rock';break;
    case'x':place(.7,.9);e.kind='fire';break;
    case'k':place(1.1,.5);e.kind='ride';e.ride='board';break;
    case'c':place(1.2,.6);e.kind='ride';e.ride='cloud';break;
    case'K':place(.8,.5);e.kind='item';e.item='skates';break;
    case'S':place(.6,.9);e.kind='item';e.item='sword';break;
    case'M':place(.8,.5);e.kind='item';e.item='missiles';break;
    case'p':place(.5,1.4);e.kind='cp';break;
    case'Z':place(1,1);e.kind='boss';break;
    case'G':place(.6,2.4);e.kind='goal';break;
  }
  return e;
}

/* =============== messages =============== */
let msgT=0;
// Only screens that stop the game (pause, game over, to be continued) show a message.
// Short pop-ups during play (items, checkpoint, boss, level name) are switched off: they hid the game.
function showMsg(html,frames){if(frames)return;msgEl.innerHTML=html;msgEl.hidden=false;msgT=0}
function hideMsg(){msgEl.hidden=true;msgT=0}
function showCap(text){capEl.textContent=text;capEl.hidden=false}
function hideCap(){capEl.hidden=true}
function updButtons(){
  const tb=$('trick');if(tb){const on=!!(L&&L.mode&&L.mode.trick);if(tb.hidden===on)tb.hidden=!on}
  const fi=$('fire');if(!fi||!P)return;
  if(L&&L.mode){const ic=L.mode.icon(API);if(fi.textContent!==ic)fi.textContent=ic;fi.classList.remove('off');return}
  const bw=boss&&!boss.dead&&P.bossW;
  const has=(bw==='laser')||(bw==='bow'&&P.arrows>0)||P.hasSword||P.missiles>0;
  fi.classList.toggle('off',!has);
  const ic=bw==='laser'?'⚡':bw==='bow'?'🏹'+P.arrows:P.missiles>0?'🚀':'🗡️';if(fi.textContent!==ic)fi.textContent=ic;
}

/* =============== player =============== */
function hurt(fromX,amount,kind){
  if(P.dead||P.inv>0||G.god)return;
  if(P.ride){const k=P.ride;P.ride=null;P.inv=90;P.vy=-.3;SFX.hit();
    parts.push({x:P.x,y:P.y+P.h-.3,vx:-P.face*.12,vy:-.25,ride:k,life:80,g:.02});
    showMsg(k==='board'?'הסקייטבורד נשבר! 💥':'הענן התפוגג! ☁️',70);return}
  P.energy-=amount;SFX.hit();
  const dir=Math.sign(P.x+P.w/2-fromX)||-P.face;P.vx=dir*.12;P.x+=dir*.6;P.vy=-.28;P.inv=90;
  if(P.energy<=0)die();
}
function die(){if(P.dead||G.god)return;P.dead=true;P.deadT=0;P.vy=-.35;P.energy=0;P.ride=null;playSong(null);SFX.die()}
function updatePlayer(){
  if(P.dead){P.deadT++;if(P.deadT>20){P.vy+=.02;P.y+=P.vy}
    if(P.deadT>130){G.lives--;if(G.lives<=0){gameOver()}else{const cp=checkpoint;startLevel(G.levelIndex,{keepCheckpoint:true});checkpoint=cp;G.state='play';playSong(L.music)}}return}
  let sp=P.skatesT>0?.16:.105;if(P.ride==='board')sp=.15;if(P.ride==='cloud')sp=.14;
  if(P.skatesT>0)P.skatesT--;
  const acc=P.onGround?.022:.014;
  if(P.stumble>0){P.stumble--;P.vx*=.85}
  else if(kL()){P.vx=Math.max(-sp,P.vx-acc);P.face=-1}
  else if(kR()){P.vx=Math.min(sp,P.vx+acc);P.face=1}
  else if(P.ride==='board'&&P.onGround)P.vx+=(P.face*.06-P.vx)*.1;   // a skateboard keeps rolling
  else{P.vx*=P.onGround?.72:.95;if(Math.abs(P.vx)<.003)P.vx=0}
  if((kJ()&&!P.jHeld)||jumpTap)P.buf=7;else if(P.buf>0)P.buf--;jumpTap=false;P.jHeld=kJ();
  P.coy=P.onGround?7:Math.max(0,P.coy-1);
  if(P.buf>0&&P.coy>0&&P.stumble<=0){P.vy=P.ride?-.42:-.385;P.buf=0;P.coy=0;P.onGround=false;SFX.jump()}
  const glide=P.ride==='cloud'&&kJ()&&P.vy>0;
  P.vy+=glide?.006:(kJ()&&P.vy<0)?.0185:.028;P.vy=Math.min(P.vy,glide?.05:.42);
  moveBody(P);
  const lo=G.camLock!==null?G.camLock:G.cam;
  if(P.x<lo){P.x=lo;if(P.vx<0)P.vx=0}
  const hi=G.camLock!==null?G.camLock+VIEW_COLS-P.w:cols-P.w;if(P.x>hi){P.x=hi;if(P.vx>0)P.vx=0}
  if(P.inv>0)P.inv--;if(P.swing>0)P.swing--;
  P.anim+=Math.abs(P.vx)*.9;
  if(P.y>ROWS+1)die();
  P.energy-=(L.drain||DRAIN_DEFAULT);if(P.energy<=0&&!G.god)die();if(G.god)P.energy=Math.max(P.energy,50);
}
function moveBody(b,noWall){
  b.hitWall=false;b.x+=b.vx;
  if(!noWall){
    const ys=[b.y+.05,b.y+b.h/2,b.y+b.h-.05];
    if(b.vx>0&&ys.some(y=>solid(b.x+b.w,y))){b.x=Math.floor(b.x+b.w)-b.w-.001;b.vx=0;b.hitWall=true}
    else if(b.vx<0&&ys.some(y=>solid(b.x,y))){b.x=Math.floor(b.x)+1+.001;b.vx=0;b.hitWall=true}
  }
  const ob=b.y+b.h;b.y+=b.vy;b.onGround=false;
  if(b.vy>=0){const by=b.y+b.h,top=Math.floor(by);
    const land=x=>{const t=tileAt(x,by);return t==='#'||(t==='='&&ob<=top+.02)};
    if(land(b.x+.05)||land(b.x+b.w-.05)){b.y=top-b.h;b.vy=0;b.onGround=true}}
  else if(solid(b.x+.05,b.y)||solid(b.x+b.w-.05,b.y)){b.y=Math.floor(b.y)+1;b.vy=0}
}
/* One weapon button: the decade's boss weapon (laser / bow) during a boss fight, sword when an enemy is close, otherwise missiles, otherwise sword. */
function weapon(){
  if(boss&&!boss.dead&&P.bossW==='laser')return'laser';
  if(boss&&!boss.dead&&P.bossW==='bow'&&P.arrows>0)return'bow';
  if(P.hasSword){const hb={x:P.face>0?P.x+P.w-.1:P.x-1.8,y:P.y,w:1.9,h:P.h};
    if(ents.some(e=>e.alive&&(e.kind==='enemy'||e.kind==='rock')&&overlap(hb,e)))return'sword'}
  if(P.missiles>0)return'missile';
  if(P.hasSword)return'sword';
  return null;
}
function attack(){
  if(G.state!=='play'||P.dead)return;
  if(L.mode){L.mode.action(API);return}
  const w=weapon();
  if(w==='laser')fireLaser();else if(w==='bow')fireArrow();else if(w==='missile')fireMissile();else if(w==='sword')swingSword();else tone(160,.06,'square',.05);
}
function fireLaser(){
  if(P.laserCd>0)return;P.laserCd=18;SFX.laser();
  shots.push({laser:true,x:P.x+P.w/2,y:P.y+.5,w:.5,h:.5,vx:P.face*.3,vy:-.2,life:120});
}
function fireArrow(){ // aimed at the boss when fired, with a little aim assist
  if(P.laserCd>0||P.arrows<=0)return;P.laserCd=16;P.arrows--;SFX.bow();
  const sx=P.x+P.w/2,sy=P.y+.5,dx=boss.x+boss.w/2-sx,dy=boss.y+boss.h/2-sy,d=Math.hypot(dx,dy)||1;
  P.face=dx>=0?1:-1;
  shots.push({arrow:true,x:sx,y:sy,w:.45,h:.45,vx:dx/d*.36,vy:dy/d*.36,life:90});
  if(P.arrows===0)P.refillT=0;
  updButtons();
}
function fireMissile(){
  if(G.state!=='play'||P.dead)return;
  if(P.missiles<=0){tone(160,.06,'square',.05);return}
  P.missiles--;SFX.missile();updButtons();
  shots.push({x:P.x+(P.face>0?P.w:-.4),y:P.y+.7,w:.4,h:.2,vx:P.face*.32,life:80});
}
function swingSword(){
  if(G.state!=='play'||P.dead)return;
  if(!P.hasSword){tone(160,.06,'square',.05);return}
  if(P.swing>6)return;P.swing=16;SFX.sword();
  const hb={x:P.face>0?P.x+P.w-.1:P.x-1.5,y:P.y+.1,w:1.6,h:P.h-.2};
  for(const e of ents)if(e.alive&&(e.kind==='enemy'||e.kind==='rock')&&overlap(hb,e))killEnt(e,300);
  if(boss&&!boss.dead&&overlap(hb,boss))hitBoss(1);
  parts.push({slash:true,x:hb.x+hb.w/2,y:hb.y+hb.h/2,face:P.face,life:12});
}
const overlap=(a,b,i=0)=>a.x+i<b.x+b.w&&a.x+a.w-i>b.x&&a.y+i<b.y+b.h&&a.y+a.h-i>b.y;
function killEnt(e,pts){e.alive=false;e.deadT=1;G.score+=pts;SFX.kill();burst(e.x+e.w/2,e.y+e.h/2,['#fff','#ffd23f'],6)}
function burst(x,y,cols,n=8,sp=.12){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=Math.random()*sp+.03;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-.05,life:30,col:cols[i%cols.length],g:.008})}}

/* =============== entities =============== */
function updateEnts(){
  for(const e of ents){
    if(!e.alive){if(e.deadT)e.deadT++;continue}
    if(!e.act){if(e.x<G.cam+VIEW_COLS+1)e.act=true;else continue}
    e.age++;
    if(e.t==='s'){e.vy=Math.min(e.vy+.028,.4);moveBody(e);
      const aheadX=e.vx<0?e.x-.05:e.x+e.w+.05;
      if(e.hitWall||(e.onGround&&!solid(aheadX,e.y+e.h+.2)&&tileAt(aheadX,e.y+e.h+.2)!=='='))e.vx=-e.vx||-.025;}
    if(e.t==='b'){e.x-=.045;e.y=e.baseY+Math.sin(e.age*.06)*.8}
    if(e.x+e.w<G.cam-3||e.y>ROWS+2){e.alive=false;continue}
    for(const s of shots)if(s.life>0&&(e.kind==='enemy'||e.kind==='rock')&&overlap(s,e)){killEnt(e,200);s.life=0;break}
    if(!e.alive||P.dead||!overlap(P,e,.08))continue;
    switch(e.kind){
      case'enemy':{const ob=P.y+P.h-P.vy;
        if(P.vy>0&&ob<=e.y+.25){killEnt(e,200);P.vy=-.3}
        else if(P.swing>0&&P.hasSword)killEnt(e,300);
        else hurt(e.x+e.w/2,20);break}
      case'fire':hurt(e.x+e.w/2,30);break;
      case'rock':if(!e.cool&&P.inv<=0&&!G.god){if(P.ride)hurt(e.x,0);else{P.energy-=8;P.stumble=24;P.vx=-P.face*.05;SFX.bump();e.cool=60}}break;
      case'fruit':e.alive=false;P.energy=Math.min(100,P.energy+e.val);G.score+=e.pts;SFX.fruit();burst(e.x+.3,e.y+.3,['#fff'],4,.06);break;
      case'ride':if(!P.ride){e.alive=false;P.ride=e.ride;G.score+=300;SFX.power();showMsg(e.ride==='board'?'🛹 סקייטבורד! מהיר ומגן מפגיעה אחת':'☁️ ענן מרחף! החזיקו קפיצה כדי לרחף',110)}break;
      case'item':e.alive=false;G.score+=200;SFX.power();
        if(e.item==='skates'){P.skatesT=60*8;showMsg('⛸️ סקייטים! 8 שניות של מהירות',90)}
        if(e.item==='sword'){P.hasSword=true;showMsg('🗡️ חרב! X או כפתור הנשק',110)}
        if(e.item==='missiles'){P.missiles+=5;showMsg('🚀 5 טילים! X או כפתור הנשק',110)}
        updButtons();break;
      case'cp':if(!e.lit){e.lit=true;checkpoint={x:e.x};SFX.power();showMsg('🚩 נקודת שמירה',60)}break;
      case'goal':levelComplete();break;
      case'boss':break;
    }
    if(e.cool>0)e.cool--;
  }
  for(const e of ents)if(e.cool>0)e.cool--;
  if(P.laserCd>0)P.laserCd--;
  if(P.bossW==='bow'&&P.arrows<=0&&boss&&!boss.dead&&++P.refillT>150){P.arrows=6;SFX.power();showMsg('🏹 עוד 6 חיצים!',70);updButtons()}
  for(const s of shots){
    if(s.arrow){
      if(boss&&!boss.dead){const dx=boss.x+boss.w/2-s.x,dy=boss.y+boss.h/2-s.y,d=Math.hypot(dx,dy)||1;s.vx+=(dx/d*.36-s.vx)*.04;s.vy+=(dy/d*.36-s.vy)*.04}
      s.x+=s.vx;s.y+=s.vy;s.life--;if(s.y<-2||s.x<G.cam-1||s.x>G.cam+VIEW_COLS+1)s.life=0;
      if(boss&&!boss.dead&&s.life>0&&overlap(s,boss)){boss.inv=0;hitBoss(1);s.life=0;burst(s.x,s.y,['#fff','#ffd23f','#c98a4b'],8)}
      continue}
    if(s.laser){ // homing laser missile: steers toward the boss
      if(boss&&!boss.dead){const dx=boss.x+boss.w/2-s.x,dy=boss.y+boss.h/2-s.y,d=Math.hypot(dx,dy)||1;s.vx+=(dx/d*.34-s.vx)*.12;s.vy+=(dy/d*.34-s.vy)*.12}
      s.x+=s.vx;s.y+=s.vy;s.life--;if(s.life%3===0)parts.push({x:s.x,y:s.y,vx:0,vy:0,life:16,col:s.life%2?'#ff5cf0':'#5cf2ff',g:0});
      if(boss&&!boss.dead&&overlap(s,boss)){boss.inv=0;hitBoss(1);s.life=0;burst(s.x,s.y,['#fff','#ff5cf0','#5cf2ff'],8)}
      continue}
    s.x+=s.vx;s.life--;if(solid(s.x+s.w/2,s.y))s.life=0;if(boss&&!boss.dead&&s.life>0&&overlap(s,boss)){hitBoss(1);s.life=0}}
  shots=shots.filter(s=>s.life>0);
  // boss arena trigger
  const z=ents.find(e=>e.kind==='boss'&&e.alive);
  if(z&&L.boss&&P.x>z.x-5&&!boss){z.alive=false;startBoss(z)}
}

/* =============== bosses =============== */
const bossTop=()=>VIEW_COLS<16?1.8:1; // keep the bird below the taller phone HUD
function startBoss(z){
  G.camLock=Math.max(0,Math.min(cols-VIEW_COLS,Math.floor(z.x)-Math.min(8,Math.floor(VIEW_COLS/2))));
  const B=L.boss;boss={x:G.camLock+VIEW_COLS-5,y:bossTop(),w:2.4,h:1.8,hp:B.hp,maxHp:B.hp,state:'hover',t:0,inv:0,dead:false,deadT:0,dir:-1,speed:B.speed||1,shoot:!!B.shoot,name:B.name};
  playSong(L.bossMusic||L.music);SFX.squawk();
  P.bossW=B.weapon||null;P.laserCd=0;if(B.weapon==='bow'){P.arrows=B.arrows||10;P.refillT=0}
  showMsg(B.intro||'הציפור החוטפת!',150);updButtons();
}
function groundUnder(x){for(let y=0;y<ROWS;y++)if(solid(x,y))return y;return ROWS}
function updateBoss(){
  const b=boss;if(!b)return;b.t++;if(b.inv>0)b.inv--;
  if(b.dead){b.deadT++;b.y-=.03;b.x+=.06;if(b.deadT%8===0)burst(b.x+Math.random()*b.w,b.y+Math.random()*b.h,['#fff','#ffd23f','#ff6a6a'],5);
    if(b.deadT===90){levelComplete(true)}return}
  const left=G.camLock+.5,right=G.camLock+VIEW_COLS-.5-b.w,gy=groundUnder(G.camLock+VIEW_COLS/2)-b.h;
  const sp=b.speed;
  switch(b.state){
    case'hover':b.y+=(1-b.y)*.05;b.x+=b.dir*.05*sp;if(b.x<left){b.x=left;b.dir=1}if(b.x>right){b.x=right;b.dir=-1}
      const B=L.boss,ev=B.shootEvery||70,n=B.feathers||3,fs=B.featherSpeed||.09;
      if(b.shoot&&b.t%ev===(ev>>1)){for(let k=0;k<n;k++){const i=k-(n-1)/2,dx=P.x-b.x,dy=P.y-b.y,d=Math.hypot(dx,dy)||1;eshots.push({x:b.x+b.w/2,y:b.y+b.h,w:.35,h:.35,vx:dx/d*fs+i*.03,vy:dy/d*fs,life:200})}SFX.shot&&SFX.shot()}
      if(b.t>(b.hp<=b.maxHp/2?100:150)){b.state='aim';b.t=0;b.tx=Math.max(left,Math.min(right,P.x-b.w/2));SFX.squawk()}break;
    case'aim':b.x+=Math.sin(b.t)*.05;if(b.t>35){b.state='dive';b.t=0}break;
    case'dive':{const dx=b.tx-b.x,dy=gy-b.y;b.x+=Math.sign(dx)*Math.min(Math.abs(dx),.22*sp);b.y+=Math.min(dy,.22*sp);if(Math.abs(dy)<.05&&Math.abs(dx)<.1){b.state='rest';b.t=0;SFX.bump();G.shake=10}break}
    case'rest':if(b.t>70){b.state='rise';b.t=0}break;
    case'rise':b.y-=.08*sp;if(b.y<=bossTop()){b.state='hover';b.t=0}break;
  }
  for(const s of eshots){s.x+=s.vx;s.y+=s.vy;s.life--;if(!P.dead&&overlap(P,s)){hurt(s.x,15);s.life=0}}
  eshots=eshots.filter(s=>s.life>0&&s.y<ROWS+1);
  if(!P.dead&&overlap(P,b,.15)){
    const ob=P.y+P.h-P.vy;
    if(P.vy>0&&ob<=b.y+.4){P.vy=-.4;hitBoss(1)}
    else if(P.swing>0&&P.hasSword){hitBoss(1);P.x-=P.face*.6}
    else hurt(b.x+b.w/2,25);
  }
}
function hitBoss(n){
  const b=boss;if(!b||b.dead||b.inv>0)return;b.hp-=n;b.inv=30;SFX.boss();G.shake=6;
  if(b.state==='rest'){b.state='rise';b.t=0}
  if(b.hp<=0){b.dead=true;b.deadT=0;G.score+=3000;eshots=[];SFX.squawk();updButtons()}
}

/* =============== flow =============== */
function levelComplete(){
  if(G.state!=='play')return;
  G.state='clear';G.stT=0;playSong(null);SFX.clear();
  G.score+=Math.round(P.energy)*20;
  if(G.score>save.best)save.best=G.score;
  const got=G.score-(G.scoreAtStart||0);if(got>(save.bestBy[L.id]||0))save.bestBy[L.id]=got;persist();
  const nextL=DX.levels[G.levelIndex+1];
  save.done=save.done||[];if(!save.done.includes(L.id))save.done.push(L.id);
  if(nextL&&!save.unlocked.includes(nextL.id))save.unlocked.push(nextL.id);
  persist();
}
function gameOver(){G.state='over';G.stT=0;playSong(null);
  showMsg('המשחק נגמר<br>ניקוד: '+G.score+'<br><small>לחצו כדי להמשיך מ-'+L.year+' עם 3 חיים · Esc לתפריט</small>')}
function continueFrom(i){initAudio();G.score=0;G.lives=3;startLevel(i)}
function togglePause(){
  if(G.state==='play'){G.state='paused';if(musicBus)musicBus.gain.value=.12;tone(660,.08);showMsg('⏸ השהיה<br><small>P / Enter או הכפתור כדי להמשיך</small>');pauseBtn.textContent='▶ המשך'}
  else if(G.state==='paused'){G.state='play';if(musicBus)musicBus.gain.value=.5;tone(880,.08);hideMsg();pauseBtn.textContent='⏸ השהיה';for(const k in keys)keys[k]=false}
}
function showMenu(){
  G.state='title';G.stT=0;hideMsg();hideCap();skipEl.hidden=true;menuEl.hidden=false;playSong(null);
  const box=$('decades');box.innerHTML='';
  DX.levels.forEach((l,i)=>{const b=document.createElement('button');b.type='button';const open=i===0||save.unlocked.includes(l.id),done=(save.done||[]).includes(l.id);
    const best=save.bestBy[l.id];b.textContent=(open?'':'🔒 ')+l.year+(done?' ✓':'')+(best?' ⭐'+best.toLocaleString('en-US'):'');b.disabled=!open;b.title=l.name;b.addEventListener('click',()=>continueFrom(i));box.appendChild(b)});
  const far=DX.levels.reduce((m,l,i)=>i>0&&save.unlocked.includes(l.id)?i:m,0),cb=$('contBtn'),ng=$('newGame');
  cb.hidden=far===0;cb.textContent='▶ המשך מ-'+DX.levels[far].year;cb.onclick=()=>continueFrom(far);
  ng.classList.toggle('go',far===0);ng.textContent=far===0?'▶ התחלת המסע':'⟲ מסע חדש מההתחלה';
  if(!L)startLevel(0,{});G.state='title';menuEl.hidden=false;hideMsg();
}
$('newGame').addEventListener('click',()=>{initAudio();G.score=0;G.lives=3;startLevel(0,{cutscene:DX.levels[0].intro||null})});

/* =============== cutscenes =============== */
/* A cutscene is a list of beats; each beat runs for `d` frames and can show a caption.
   Actors are drawn by the engine in the current decade's style. */
const CUTS={
  kidnap:{beats:[
    {d:150,cap:'דניאלה ופדרוס מטיילים באי, יד ביד...'},
    {d:60,cap:'פתאום!'},
    {d:110,cap:'ציפור ענקית חוטפת את פדרוס!'},
    {d:120,cap:'דניאלה אקסטרים יוצאת להציל את פדרוס!'}],
    actors(t){
      const a={dan:{x:3,face:1,walk:false},boy:{x:3.9,y:null,walk:false,hand:true},bird:null,hearts:t<150};
      if(t<150){a.dan.x=2+t*.022;a.boy.x=a.dan.x+.85;a.dan.walk=a.boy.walk=true}
      else{a.dan.x=2+150*.022;a.boy.x=a.dan.x+.85}
      if(t>=150&&t<210){const k=(t-150)/60;a.bird={x:17-k*(17-a.boy.x+.4),y:-2+k*4.2,f:Math.floor(t/6)%2};a.boy.hand=t<200;a.dan.alarm=t>=185}
      if(t>=210){const k=Math.min(1,(t-210)/110);a.bird={x:a.boy.x-.4+k*12,y:2.2-k*4.5,f:Math.floor(t/5)%2};a.boy.hanging=true;a.boy.hand=false;a.dan.alarm=true;
        if(t>300){a.dan.x+=(t-300)*.05;a.dan.walk=true}}
      return a},
    onBeat(i){if(i===1)SFX.squawk();if(i===2)SFX.squawk()},
    end(){G.state='card';G.stT=0}},
  portal:{beats:[
    {d:100,cap:'הציפור בורחת עם פדרוס דרך פורטל בזמן!'},
    {d:110,cap:'דניאלה קופצת אחריה...'}],
    actors(t){
      const a={dan:{x:G.camLock+4,face:1,walk:t>100},boy:{hanging:true},portal:{x:G.camLock+VIEW_COLS-4,y:3.5,r:Math.min(1,t/40)}};
      const k=Math.min(1,t/90);a.bird={x:G.camLock+VIEW_COLS/2+k*(VIEW_COLS/2-4),y:1.5+k*1.8,f:Math.floor(t/5)%2,shrink:k>.9?1-(k-.9)*8:1};
      if(t>100)a.dan.x+=(t-100)*.08;
      return a},
    onBeat(i){if(i===0)SFX.warp()},
    end(){warpToNext()}},
};
function startCutscene(id){
  const c=CUTS[id];if(!c){G.state='card';G.stT=0;return}
  cut={id,c,t:0,beat:-1,beatT:0};G.state='cutscene';G.stT=0;skipEl.hidden=false;menuEl.hidden=true;
  if(id==='kidnap'){G.cam=0;playSong(L.introMusic||L.music)}
}
function updateCutscene(){
  const c=cut.c;let acc=0,bi=0;for(;bi<c.beats.length;bi++){acc+=c.beats[bi].d;if(cut.t<acc)break}
  if(bi!==cut.beat){cut.beat=bi;if(bi<c.beats.length){showCap(c.beats[bi].cap);if(c.onBeat)c.onBeat(bi)}}
  cut.t++;
  if(bi>=c.beats.length||(anyPress&&cut.t>20&&!keys.Space&&false))endCutscene();
}
function endCutscene(){if(!cut)return;const c=cut.c;cut=null;hideCap();skipEl.hidden=true;c.end()}
function warpToNext(){
  const ni=G.levelIndex+1;
  if(ni<DX.levels.length){G.warp={t:0,from:G.levelIndex};startLevel(ni,{})}
  else{G.state='tbc';G.stT=0;const done=save.done||[],last=DX.levels[DX.levels.length-1];
    const decs=DX.levels.map(l=>`<span class="dec${done.includes(l.id)?' ok':''}"><b>${l.year}</b><small>${done.includes(l.id)?'✔ '+(save.bestBy[l.id]||0):'—'}</small></span>`).join('<i>›</i>')
      +`<i>›</i><span class="dec next"><b>?</b><small>בקרוב</small></span>`;
    showMsg('🎉 עברת את כל השלבים!<div class="decs">'+decs+'</div>🕰️ המשך יבוא... השלב הבא בדרך!<br><small>ניקוד: '+G.score+' · לחצו לתפריט</small>')}
}

/* =============== main update =============== */
function update(){
  G.t++;G.stT++;
  if(msgT>0&&--msgT===0)hideMsg();
  const pressed=anyPress;anyPress=false;
  switch(G.state){
    case'title':return;
    case'cutscene':updateCutscene();updateParts();return;
    case'card':if(G.stT>150||(pressed&&G.stT>30)){G.state='play';G.stT=0;playSong(L.music);showMsg(L.name+'<br><small>'+L.tagline+'</small>',120)}return;
    case'paused':return;
    case'clear':
      if(L.mode){L.mode.update(API,'clear',pressed);if(G.stT>(L.mode.clearFrames||160))warpToNext();return}
      P.vx=.08;P.face=1;P.vy+=.028;moveBody(P);P.anim+=.07;updateParts();
      if(G.stT===40)showMsg('שלב '+L.year+' הושלם! 🎉<br><small>בונוס אנרגיה: '+Math.round(P.energy)*20+'</small>',110);
      if(G.stT>160){if(L.boss&&L.outro){hideMsg();startCutscene(L.outro)}else warpToNext()}
      return;
    case'over':if(G.stT>50&&keys.Escape){G.score=0;G.lives=3;showMenu()}else if(pressed&&G.stT>50)continueFrom(G.levelIndex);return;
    case'tbc':if(pressed&&G.stT>50){G.score=0;G.lives=3;showMenu()}return;
  }
  if(L.mode){L.mode.update(API,'play',pressed);if(G.shake>0)G.shake--;if(G.warp){G.warp.t++;if(G.warp.t>60)G.warp=null}return}
  updatePlayer();updateEnts();if(boss)updateBoss();updateParts();
  if(G.camLock!==null)G.cam+=(G.camLock-G.cam)*.1;
  else if(!P.dead)G.cam=Math.max(G.cam,Math.min(cols-VIEW_COLS,P.x-camOff()));
  if(G.shake>0)G.shake--;
  if(G.warp){G.warp.t++;if(G.warp.t>60)G.warp=null}
}
function updateParts(){for(const q of parts){q.x+=q.vx||0;q.y+=q.vy||0;q.vy=(q.vy||0)+(q.g||0);q.life--}parts=parts.filter(q=>q.life>0)}

/* =============== drawing =============== */
function drawSpr(s,x,bottom,flip,alpha=1){
  const T=L.tile;const px=Math.round(x*T-G.cam*T),py=Math.round(bottom*T);
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(px,py);if(flip)ctx.scale(-1,1);ctx.drawImage(s.c,-Math.round(s.ax),-s.c.height);ctx.restore();
}
function drawFriend(x,y,mode,t){ // x center, y feet (tiles)
  const T=L.tile,s=S.boyTop,R=L.render;const px=x*T-G.cam*T,py=y*T;
  const legH=Math.round(T*.55),legW=Math.max(2,Math.round(T*.16));
  ctx.save();ctx.translate(Math.round(px),Math.round(py));
  const sw=mode==='walk'?Math.sin(t*.25)*T*.12:0;const dang=mode==='hang'?Math.sin(t*.2)*T*.08:0;
  ctx.fillStyle=(R&&R.pants)||'#5a3a22';ctx.fillRect(Math.round(-legW*1.3+sw),-legH,legW,legH-legW/2+dang);ctx.fillRect(Math.round(legW*.3-sw),-legH,legW,legH-legW/2-dang);
  ctx.fillStyle=(R&&R.shoes)||'#3a2412';ctx.fillRect(Math.round(-legW*1.3+sw-1),-legW/2|0,legW+2,legW/2|0||1);ctx.fillRect(Math.round(legW*.3-sw),-legW/2|0,legW+2,legW/2|0||1);
  ctx.scale(-1,1);ctx.drawImage(s.c,-Math.round(s.ax),-legH-s.c.height+Math.round(T*.12));
  ctx.restore();
}
function drawWorld(){
  const T=L.tile,R=L.render,t=G.t;
  R.sky(ctx,L,G.cam,t);R.back(ctx,L,G.cam,t);
  const x0=Math.floor(G.cam),x1=Math.min(cols-1,x0+VIEW_COLS+1);
  for(let tx=x0;tx<=x1;tx++){
    for(let ty=0;ty<ROWS;ty++){const v=map[ty][tx];if(v==='.')continue;
      const above=ty>0&&map[ty-1][tx]==='#',lft=tx>0&&map[ty][tx-1]===v,rgt=tx<cols-1&&map[ty][tx+1]===v;
      R.tile(ctx,v,Math.round((tx-G.cam)*T),ty*T,T,{above,lft,rgt,tx,ty,t})}
    if(map[ROWS-1][tx]==='.'&&R.pit)R.pit(ctx,Math.round((tx-G.cam)*T),T,t,tx);
  }
}
function drawEnts(){
  const T=L.tile,R=L.render,t=G.t;
  for(const e of ents){
    if(e.x>G.cam+VIEW_COLS+1||e.x+e.w<G.cam-1)continue;
    if(!e.alive){if(e.deadT&&e.deadT<30&&(e.t==='s'||e.t==='b')){const s=e.t==='s'?S.snail:S.bird[0];drawSpr(s,e.x+e.w/2,e.y+e.h+e.deadT*.05,false,1-e.deadT/30)}continue}
    const bob=Math.sin(t*.1+e.x)*.06;
    switch(e.t){
      case's':drawSpr(S.snail,e.x+e.w/2,e.y+e.h+.04,e.vx>0);break;
      case'b':drawSpr(S.bird[Math.floor(t/8)%2],e.x+e.w/2,e.y+e.h+.1,false);break;
      case'f':case'm':R.fruit(ctx,e.fruit,Math.round((e.x+e.w/2-G.cam)*T),Math.round((e.y+e.h/2+bob)*T),T,t);break;
      default:R.thing(ctx,e,Math.round((e.x-G.cam)*T),Math.round(e.y*T),T,t,bob);
    }
  }
}
function drawPlayer(){
  if(!P)return;const t=G.t;
  if(!P.dead&&P.inv>0&&Math.floor(P.inv/4)%2===0&&P.inv<80)return;
  let f=0;
  if(P.dead)f=4;else if(P.swing>0)f=2;else if(!P.onGround)f=6;else if(Math.abs(P.vx)>.01&&P.ride!=='board')f=[1,5,3,5][Math.floor(P.anim)%4];
  const lift=P.ride==='cloud'?.25:P.ride==='board'?.18:0;
  if(P.ride)L.render.ride(ctx,P.ride,Math.round((P.x+P.w/2-G.cam)*L.tile),Math.round((P.y+P.h+.02)*L.tile),L.tile,t,1.1);
  drawSpr(S.girl[f],P.x+P.w/2,P.y+P.h+.04-lift,P.face<0);
}
function drawBoss(){
  const b=boss;if(!b)return;const t=G.t;
  if(b.dead&&b.deadT>80)return;
  const fl=b.inv>0&&b.inv%6<3;
  {const gy=groundUnder(b.x+b.w/2),fy=b.y+b.h+1.25; // near the ground Pedros stands beside the bird instead of sinking into it
   if(fy<=gy)drawFriend(b.x+b.w/2+.1,fy,'hang',t);else drawFriend(b.x+b.w+.35,gy,'hang',t)}
  ctx.save();if(fl)ctx.filter='brightness(3)';
  drawSpr(S.bigBird[b.state==='rest'?1:Math.floor(t/7)%2],b.x+b.w/2,b.y+b.h+.25,b.dir>0&&b.state==='hover');
  ctx.restore();
  for(const s of eshots)L.render.shot(ctx,Math.round((s.x-G.cam)*L.tile),Math.round(s.y*L.tile),L.tile,t,true);
}
function drawParts(){
  const T=L.tile;
  for(const q of parts){
    const x=Math.round((q.x-G.cam)*T),y=Math.round(q.y*T);
    if(q.slash){ctx.strokeStyle='rgba(255,255,255,'+(q.life/12)+')';ctx.lineWidth=Math.max(2,T/6);ctx.beginPath();
      const a0=q.face>0?-1.2:Math.PI-1.2;ctx.arc(x-q.face*T*.4,y,T*.9,a0,a0+2.4);ctx.stroke();continue}
    if(q.ride){L.render.ride(ctx,q.ride,x,y,T,G.t,1,q.life/80);continue}
    ctx.fillStyle=q.col;const s=Math.max(1,T/8|0);ctx.fillRect(x,y,s,s);
  }
  for(const s of shots){const x=Math.round((s.x-G.cam)*T),y=Math.round(s.y*T);
    if(s.arrow){const a=Math.atan2(s.vy,s.vx),len=T*.9;ctx.save();ctx.translate(x,y);ctx.rotate(a);
      ctx.fillStyle='#8a5a2b';ctx.fillRect(-len/2,-Math.max(1,T/16),len,Math.max(2,T/8));
      ctx.fillStyle='#e8e8f0';ctx.beginPath();ctx.moveTo(len/2+T*.22,0);ctx.lineTo(len/2,-T*.12);ctx.lineTo(len/2,T*.12);ctx.fill();
      ctx.fillStyle='#ff3fa4';ctx.fillRect(-len/2-T*.12,-T*.12,T*.2,T*.24);ctx.restore();continue}
    if(s.laser){const r=Math.max(3,T*.4|0);ctx.fillStyle='#ff5cf0';ctx.fillRect(x-r,y-r,r*2,r*2);ctx.fillStyle='#5cf2ff';ctx.fillRect(x-r/2,y-r/2,r,r);ctx.fillStyle='#fff';ctx.fillRect(x-1,y-1,2,2);continue}
    L.render.shot(ctx,x,y,T,G.t,false,s.vx>0)}
}
function drawCutscene(){
  const a=cut.c.actors(cut.t),T=L.tile,t=G.t;
  const gy=a.groundY||7;
  if(a.portal)L.render.portal(ctx,Math.round((a.portal.x-G.cam)*T),Math.round(a.portal.y*T),T,t,a.portal.r);
  if(a.hearts){for(let i=0;i<3;i++){const hx=(a.dan.x+.45-G.cam)*T,hy=(gy-2.2-((t*.6+i*20)%40)/T*1.2)*T;L.render.heart(ctx,Math.round(hx+Math.sin(t*.05+i)*T*.3),Math.round(hy),T)}}
  if(a.bird){const sc=a.bird.shrink===undefined?1:Math.max(0,a.bird.shrink);
    if(a.boy.hanging)drawFriend(a.bird.x+.6,a.bird.y+2.1,'hang',t);
    if(sc>0){ctx.save();const s=S.bigBird[a.bird.f];const cx=(a.bird.x+1.2-G.cam)*T,cy=(a.bird.y+1.6)*T;ctx.translate(cx,cy);ctx.scale(sc*.75,sc*.75);ctx.drawImage(s.c,-s.c.width/2,-s.c.height);ctx.restore()}}
  if(a.boy&&!a.boy.hanging&&a.boy.x!==undefined)drawFriend(a.boy.x+.35,gy,a.boy.walk?'walk':'stand',t);
  if(a.dan){const f=a.dan.walk?[1,5,3,5][Math.floor(t/8)%4]:0;drawSpr(S.girl[f],a.dan.x+.35,gy+.04,a.dan.face<0);
    if(a.dan.alarm)L.render.text(ctx,'!',Math.round((a.dan.x+.35-G.cam)*T),Math.round((gy-2.1)*T),T,'#ff3b3b')}
  if(a.boy&&a.boy.hand){ctx.fillStyle=L.render.skin||'#ffd3a8';ctx.fillRect(Math.round((a.dan.x+.62-G.cam)*T),Math.round((gy-.85)*T),Math.max(2,Math.round(T*.3)),Math.max(1,Math.round(T*.1)))}
}
function render(){
  if(!L){ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);return}
  if(L.mode){
    ctx.save();if(G.shake>0)ctx.translate((Math.random()*4|0)-2,(Math.random()*4|0)-2);
    L.mode.render(ctx,API,G.state);ctx.restore();
    if(G.state==='card')L.render.card(ctx,L,G.stT);
    if(G.warp)L.render.warpIn(ctx,L,G.warp.t);
    return;
  }
  ctx.save();
  if(G.shake>0)ctx.translate((Math.random()*4|0)-2,(Math.random()*4|0)-2);
  drawWorld();
  if(G.state==='cutscene'&&cut){drawCutscene()}
  else if(G.state!=='title'){drawEnts();drawBoss();drawPlayer();drawParts()}
  ctx.restore();
  if(G.state!=='title'&&G.state!=='cutscene')L.render.hud(ctx,L,{energy:P?P.energy:0,score:G.score,lives:G.lives,missiles:P?P.missiles:0,sword:P&&P.hasSword,ride:P&&P.ride,boss,t:G.t});
  if(boss&&!boss.dead&&P&&P.bossW==='bow'&&G.state==='play'){ // arrow counter under the HUD
    const T=L.tile,x=T*.4,y=T*(VIEW_COLS<16?1.95:1.25),sc=Math.max(1,T/12|0);
    ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(x-T*.15,y-T*.3,T*2.1,T*.6);
    ctx.fillStyle='#8a5a2b';ctx.fillRect(x,y-1,T*.7,Math.max(2,T/10));ctx.fillStyle='#e8e8f0';ctx.fillRect(x+T*.7,y-T*.08,T*.15,T*.16+1);ctx.fillStyle='#ff3fa4';ctx.fillRect(x-T*.05,y-T*.1,T*.12,T*.2+1);
    if(window.DX_PTEXT)DX_PTEXT(ctx,'x'+P.arrows,Math.round(x+T*1),Math.round(y-2.5*sc),sc,P.arrows?'#fff':'#ff6a6a')}
  if(G.state==='card')L.render.card(ctx,L,G.stT);
  if(G.warp)L.render.warpIn(ctx,L,G.warp.t);
}

/* =============== loop & boot =============== */
let last=performance.now(),acc=0;
function loop(now){
  acc+=Math.min(100,now-last);last=now;let n=0;
  while(acc>=1000/60&&n<5){try{update()}catch(e){console.error(e);throw e}acc-=1000/60;n++}
  render();requestAnimationFrame(loop);
}
addEventListener('load',async()=>{
  await loadArt();updSound();showMenu();requestAnimationFrame(loop);
});

/* test hooks (used by tests/run-tests.js before every release) */
window.DX_TEST={
  start:(i,cs)=>{G.score=0;G.lives=3;startLevel(i,{cutscene:cs||null})},
  play:()=>{if(G.state==='card'){G.state='play';playSong(L.music)}},
  get player(){return P},get viewCols(){return VIEW_COLS},get boss(){return L&&L.mode?L.mode.boss:boss},get mode(){return L&&L.mode},api:API,get ents(){return ents},get cols(){return cols},get map(){return map},
  god:(on)=>{G.god=on},hitBoss:(n)=>{if(L&&L.mode){L.mode.hitBoss&&L.mode.hitBoss(API,n);return}if(boss){boss.inv=0;hitBoss(n)}},skipCut:()=>endCutscene(),
  solid,tileAt,ROWS,
};
})();
