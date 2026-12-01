/* =====================================================================
   DECADE 2: 1990  -  16-bit look
   Bigger 384x216 screen, many colours, gradient sky, 3 parallax layers,
   shaded tiles, smooth detailed sprites, richer synth music.
   Same map legend as levels/1980.js.
   ===================================================================== */
(()=>{
const R80=window.DX_R80,ptext=window.DX_PTEXT;
let W=384;const H=216; // W shrinks when zoomed in on a phone
function grad(ctx,y0,y1,stops){const g=ctx.createLinearGradient(0,y0,0,y1);stops.forEach(([o,c])=>g.addColorStop(o,c));return g}
const R={
  resize(w){W=w},
  skin:'#ffd3a8',pants:'#4a3324',shoes:'#22160c',
  sky(ctx,L,cam,t){
    ctx.fillStyle=grad(ctx,0,H,[[0,'#241a5c'],[.45,'#7b3fa0'],[.75,'#ff7a8a'],[1,'#ffc27a']]);ctx.fillRect(0,0,W,H);
    // sun with 90s stripes
    const sx=W*.755-cam*24*.03,sy=78;ctx.fillStyle=grad(ctx,sy-34,sy+34,[[0,'#fff27a'],[1,'#ff5fa2']]);ctx.beginPath();ctx.arc(sx,sy,34,0,7);ctx.fill();
    ctx.fillStyle='#ff7a8a';for(let i=0;i<5;i++)ctx.fillRect(sx-36,sy+6+i*6,72,2+i*.6);
    // twinkling stars
    ctx.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<24;i++){const x=((i*53-cam*24*.05)%W+W)%W,y=(i*29)%70;if((t>>4)%5!==i%5)ctx.fillRect(x,y,1,1)}
  },
  back(ctx,L,cam,t){
    const px=cam*24;
    // far mountains
    ctx.fillStyle=grad(ctx,80,170,[[0,'#5b2f86'],[1,'#3a1d5c']]);ctx.beginPath();ctx.moveTo(0,H);
    for(let x=0;x<=W;x+=4){const wx=x+px*.15;ctx.lineTo(x,120-Math.abs(Math.sin(wx*.011))*46-Math.sin(wx*.031)*8)}ctx.lineTo(W,H);ctx.fill();
    // mid hills with palms
    ctx.fillStyle=grad(ctx,120,H,[[0,'#2e8a5a'],[1,'#1b5a3c']]);ctx.beginPath();ctx.moveTo(0,H);
    for(let x=0;x<=W;x+=4){const wx=x+px*.35;ctx.lineTo(x,150-Math.sin(wx*.018)*14-Math.sin(wx*.05)*4)}ctx.lineTo(W,H);ctx.fill();
    const o=px*.35;for(let i=-1;i<6;i++){const bx=Math.floor(o/90)*90+i*90,x=bx-o+30,y=150-Math.sin((x+o)*.018)*14;
      ctx.strokeStyle='#5a3a22';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+6,y-20,x+2,y-38);ctx.stroke();
      ctx.fillStyle='#2fbf6a';for(let a=0;a<5;a++){ctx.beginPath();ctx.ellipse(x+2+Math.cos(a*1.3)*10,y-40+Math.sin(a*1.3)*3,12,3.5,a*1.3,0,7);ctx.fill()}}
    // near bushes
    const o2=px*.7;for(let i=-1;i<6;i++){const bx=Math.floor(o2/120)*120+i*120,x=bx-o2+50;
      ctx.fillStyle='#1f9a55';ctx.beginPath();ctx.arc(x,170,14,0,7);ctx.arc(x+16,166,17,0,7);ctx.arc(x+34,170,13,0,7);ctx.fill();
      ctx.fillStyle='#43d17f';ctx.beginPath();ctx.arc(x+12,160,6,0,7);ctx.fill();ctx.fillStyle='#ff5fa2';ctx.fillRect(x+4,162,3,3);ctx.fillRect(x+26,158,3,3)}
  },
  tile(ctx,v,x,y,T,o){
    if(v==='#'){
      ctx.fillStyle=grad(ctx,y,y+T,[[0,'#b5652e'],[1,'#7a3f1c']]);ctx.fillRect(x,y,T,T);
      ctx.fillStyle='rgba(0,0,0,.18)';for(let k=0;k<4;k++){const s=(o.tx*31+o.ty*17+k*13)%20;ctx.fillRect(x+s,y+((s*7+k*5)%20)+2,3,2)}
      ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(x+((o.tx*7)%18),y+12,3,1);
      if(!o.above){ctx.fillStyle=grad(ctx,y,y+8,[[0,'#7dff8a'],[1,'#2fb84f']]);ctx.fillRect(x,y,T,7);ctx.fillStyle='#1d7a35';ctx.fillRect(x,y+7,T,2);
        ctx.fillStyle='#9dff9a';for(let k=0;k<T;k+=5)ctx.fillRect(x+k+((o.tx+k)%3),y-2,1,3)}
      if(!o.lft){ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x,y,2,T)}if(!o.rgt){ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x+T-2,y,2,T)}
    }else if(v==='='){
      ctx.fillStyle=grad(ctx,y,y+9,[[0,'#d9dde8'],[1,'#7f8aa3']]);ctx.fillRect(x,y,T,8);ctx.fillStyle='#4b5470';ctx.fillRect(x,y+8,T,2);
      ctx.fillStyle='#ffffff';ctx.fillRect(x,y,T,1);ctx.fillStyle='#4b5470';ctx.fillRect(x+4,y+3,2,2);ctx.fillRect(x+T-6,y+3,2,2);
    }
  },
  pit(ctx,x,T,t,tx){
    ctx.fillStyle=grad(ctx,H-16,H,[[0,'#3fd0ff'],[1,'#1660a8']]);ctx.fillRect(x,H-16,T,16);
    ctx.fillStyle='rgba(255,255,255,.7)';const o=((t>>2)+tx*5)%T;ctx.fillRect(x+o,H-16,6,1);ctx.fillRect(x+(o+12)%T,H-11,4,1);
  },
  fruit(ctx,k,cx,cy,T,t){
    ctx.save();ctx.translate(cx,cy);
    if(k==='apple'){ctx.fillStyle=grad(ctx,-7,7,[[0,'#ff6b6b'],[1,'#b3102a']]);ctx.beginPath();ctx.arc(-2,1,6,0,7);ctx.arc(2,1,6,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.globalAlpha=.6;ctx.fillRect(-5,-3,2,3);ctx.globalAlpha=1;ctx.fillStyle='#5a3a22';ctx.fillRect(0,-8,2,4);ctx.fillStyle='#43d17f';ctx.beginPath();ctx.ellipse(4,-7,4,2,-.5,0,7);ctx.fill()}
    else if(k==='banana'){ctx.strokeStyle='#ffd23f';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.arc(0,-6,9,.6,2.5);ctx.stroke();ctx.strokeStyle='#c99a14';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,-6,11,.7,2.4);ctx.stroke()}
    else if(k==='cherry'){ctx.strokeStyle='#2f9a3a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-4,0);ctx.quadraticCurveTo(-2,-9,2,-9);ctx.moveTo(4,1);ctx.quadraticCurveTo(3,-7,2,-9);ctx.stroke();
      ctx.fillStyle=grad(ctx,-3,6,[[0,'#ff4b6b'],[1,'#a3001f']]);ctx.beginPath();ctx.arc(-4,2,4,0,7);ctx.arc(4,3,4,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(-6,0,1,2);ctx.fillRect(2,1,1,2)}
    else{ctx.fillStyle=grad(ctx,-7,7,[[0,'#7dff8a'],[1,'#1d7a35']]);ctx.beginPath();ctx.ellipse(0,0,10,7,0,0,7);ctx.fill();ctx.strokeStyle='#145c27';ctx.lineWidth=1.5;for(const dx of[-5,0,5]){ctx.beginPath();ctx.ellipse(dx*.6,0,2,6.5,0,0,7);ctx.stroke()}}
    ctx.restore();
  },
  thing(ctx,e,x,y,T,t,bob){
    const Wd=Math.round(e.w*T),Ht=Math.round(e.h*T),b=Math.round(bob*T);
    switch(e.t){
      case'r':ctx.fillStyle=grad(ctx,y,y+Ht,[[0,'#c9c0b6'],[1,'#5e554e']]);ctx.beginPath();ctx.ellipse(x+Wd/2,y+Ht*.6,Wd/2,Ht*.6,0,0,7);ctx.fill();break;
      case'x':{ctx.fillStyle='#5a3a22';ctx.fillRect(x,y+Ht-4,Wd,4);for(let i=0;i<3;i++){const h=Ht-4-Math.abs(Math.sin(t*.2+i))*6;ctx.fillStyle=grad(ctx,y+Ht-4-h,y+Ht-4,[[0,'#fff27a'],[.5,'#ff8a1a'],[1,'#d62a10']]);ctx.beginPath();ctx.ellipse(x+3+i*5.5,y+Ht-4-h/2,3.5,h/2,0,0,7);ctx.fill()}break}
      case'k':case'c':R.ride(ctx,e.ride,x+Wd/2,y+Ht+b,T,t,1);break;
      case'K':ctx.fillStyle='#3fd0ff';ctx.fillRect(x+2,y+3+b,14,6);ctx.fillStyle='#fff';ctx.fillRect(x+3,y+9+b,3,3);ctx.fillRect(x+12,y+9+b,3,3);ctx.fillStyle='#ff5fa2';ctx.fillRect(x+2,y+3+b,14,2);break;
      case'S':ctx.save();ctx.translate(x+Wd/2,y+Ht+b);ctx.fillStyle=grad(ctx,-22,0,[[0,'#ffffff'],[1,'#9aa3b8']]);ctx.fillRect(-2,-22,4,16);ctx.fillStyle='#ffd23f';ctx.fillRect(-6,-7,12,3);ctx.fillStyle='#5a3a22';ctx.fillRect(-2,-4,4,5);ctx.restore();break;
      case'M':ctx.fillStyle=grad(ctx,y+b,y+b+8,[[0,'#ff9a5a'],[1,'#c43a10']]);ctx.fillRect(x+2,y+2+b,14,6);ctx.fillStyle='#ffd23f';ctx.beginPath();ctx.moveTo(x+16,y+2+b);ctx.lineTo(x+21,y+5+b);ctx.lineTo(x+16,y+8+b);ctx.fill();break;
      case'p':ctx.fillStyle='#ddd';ctx.fillRect(x,y,3,Ht);ctx.fillStyle=e.lit?'#ff5fa2':'#8a8a9a';ctx.beginPath();ctx.moveTo(x+3,y+2);ctx.lineTo(x+16+Math.sin(t*.15)*2,y+7);ctx.lineTo(x+3,y+12);ctx.fill();break;
      case'G':ctx.fillStyle='#ddd';ctx.fillRect(x,y,4,Ht);ctx.fillStyle='#43d17f';ctx.fillRect(x+4,y+3,18,12);break;
    }
  },
  ride(ctx,kind,cx,by,T,t,sc,alpha=1){
    ctx.save();ctx.globalAlpha=alpha;ctx.translate(Math.round(cx),Math.round(by));ctx.scale(sc,sc);
    if(kind==='board'){ctx.fillStyle=grad(ctx,-9,-4,[[0,'#ff8ad0'],[1,'#c01f86']]);ctx.beginPath();ctx.roundRect?ctx.roundRect(-15,-9,30,5,3):ctx.rect(-15,-9,30,5);ctx.fill();
      ctx.fillStyle='#ffd23f';ctx.fillRect(-12,-9,24,1);ctx.fillStyle='#222';ctx.beginPath();ctx.arc(-9,-2,3,0,7);ctx.arc(9,-2,3,0,7);ctx.fill();ctx.fillStyle='#aaa';ctx.fillRect(-10,-3,2,2);ctx.fillRect(8,-3,2,2)}
    else{const b=Math.sin(t*.12)*1.5;ctx.translate(0,b);ctx.fillStyle='rgba(120,180,255,.35)';ctx.beginPath();ctx.ellipse(0,1,16,3,0,0,7);ctx.fill();
      ctx.fillStyle=grad(ctx,-14,0,[[0,'#ffffff'],[1,'#cfe6ff']]);ctx.beginPath();ctx.arc(-9,-5,6,0,7);ctx.arc(0,-8,8,0,7);ctx.arc(9,-5,6,0,7);ctx.rect(-14,-6,28,5);ctx.fill();
      ctx.fillStyle='#333';ctx.fillRect(-4,-8,2,3);ctx.fillRect(3,-8,2,3);ctx.fillStyle='#ff8aa0';ctx.fillRect(-1,-4,3,1)}
    ctx.restore();
  },
  shot(ctx,x,y,T,t,enemy,right){
    if(enemy){ctx.save();ctx.translate(x+4,y+4);ctx.rotate(t*.3);ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(0,0,6,2.5,0,0,7);ctx.fill();ctx.fillStyle='#ff5fa2';ctx.fillRect(-1,-1,2,2);ctx.restore();return}
    ctx.fillStyle=grad(ctx,y,y+5,[[0,'#ff9a5a'],[1,'#c43a10']]);ctx.fillRect(x,y,11,5);ctx.fillStyle=(t>>1)%2?'#fff27a':'#ff8a1a';ctx.fillRect(right?x-5:x+11,y+1,5,3);
  },
  portal(ctx,x,y,T,t,r){
    ctx.save();ctx.translate(x,y-T);for(let i=6;i>0;i--){ctx.fillStyle=`hsla(${(t*4+i*40)%360},90%,${40+i*6}%,.9)`;ctx.beginPath();ctx.ellipse(0,0,(10+i*5)*r,(18+i*8)*r,Math.sin(t*.05)*.2,0,7);ctx.fill()}ctx.restore();
  },
  heart(ctx,x,y,T){ctx.fillStyle='#ff5fa2';ctx.beginPath();ctx.arc(x-3,y+2,3.2,0,7);ctx.arc(x+3,y+2,3.2,0,7);ctx.moveTo(x-6,y+3);ctx.lineTo(x,y+9);ctx.lineTo(x+6,y+3);ctx.fill()},
  text(ctx,s,x,y,T,col){ptext(ctx,s,x-3,y,3,col)},
  hud(ctx,L,h){
    const nr=W<384,hb=nr?36:22; // zoomed-in phone view: two HUD rows
    ctx.fillStyle=grad(ctx,0,hb,[[0,'rgba(20,10,40,.85)'],[1,'rgba(20,10,40,.55)']]);ctx.fillRect(0,0,W,hb);
    // energy bar with gradient
    ctx.fillStyle='#000';ctx.fillRect(6,6,104,10);
    const e=Math.max(0,h.energy)/100,low=e<.25&&(h.t>>3)%2;
    ctx.fillStyle=grad(ctx,6,16,low?[[0,'#ffd23f'],[1,'#ff3b3b']]:[[0,'#9dff9a'],[1,'#1fae4a']]);ctx.fillRect(8,8,100*e,6);
    ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.strokeRect(6.5,6.5,103,9);
    for(let i=0;i<Math.min(5,h.lives);i++)R.heart(ctx,124+i*13,6,24);
    let ix=nr?6:196;const iy=nr?16:0;
    if(h.ride){R.ride(ctx,h.ride,ix+9,19+iy,24,0,.6);ix+=24}
    if(h.missiles>0){R.shot(ctx,ix,8+iy,24,0,false,true);ptext(ctx,h.missiles,ix+14,6+iy,2,'#fff');ix+=30}
    if(h.sword){ctx.fillStyle='#ddd';ctx.fillRect(ix+4,3+iy,3,13);ctx.fillStyle='#ffd23f';ctx.fillRect(ix,13+iy,11,2)}
    const s=String(h.score).padStart(7,'0');ptext(ctx,s,W-6-s.length*8+2,nr?22:6,2,'#fff');
    if(h.boss&&!h.boss.dead){ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(W/2-80,200,160,10);ctx.fillStyle=grad(ctx,202,208,[[0,'#ff8a6b'],[1,'#b3102a']]);ctx.fillRect(W/2-78,202,156*h.boss.hp/h.boss.maxHp,6)}
  },
  card(ctx,L,t){
    const k=Math.min(1,t/20);ctx.fillStyle=`rgba(15,5,35,${.85*k})`;ctx.fillRect(0,0,W,H);
    const sc=8,w=ptext(ctx,L.year,0,-200,sc,'#000',false),x=Math.round(W/2-w/2);
    ctx.save();ctx.shadowColor='#ff5fa2';ctx.shadowBlur=18;ptext(ctx,L.year,x,68,sc,(t>>3)%2?'#fff27a':'#ffffff');ctx.restore();
    ctx.fillStyle=grad(ctx,0,0,[[0,'#ff5fa2'],[1,'#3fd0ff']]);ctx.fillRect(W/2-90,124,180*Math.min(1,t/40),3);
  },
  warpIn(ctx,L,t){ // pixels sharpen: the old blocky screen dissolves into the new one
    const k=1-t/60;if(k<=0)return;const b=Math.max(1,Math.round(16*k));
    const img=ctx.getImageData(0,0,W,H);ctx.save();ctx.imageSmoothingEnabled=false;
    const c=document.createElement('canvas');c.width=Math.ceil(W/b);c.height=Math.ceil(H/b);c.getContext('2d').drawImage(ctx.canvas,0,0,c.width,c.height);
    ctx.drawImage(c,0,0,W,H);ctx.fillStyle=`rgba(255,255,255,${k*.6})`;ctx.fillRect(0,0,W,H);ctx.restore();
  },
};

DX.registerLevel({
  id:'1990',year:1990,
  name:'1990 · חוף השקיעה',tagline:'חרב, ענן מרחף וציפור שיורה נוצות',
  res:[384,H],tile:24,
  sprites:{smooth:true,heroHeight:1.75,shade:true},
  birdColors:{body:'#2f6fd6',belly:'#9fd4ff',wing:'#1a3f8c',dark:'#0c1a40',beak:'#ffb000',beakD:'#c06000'},
  bossColors:{body:'#1a1a2e',belly:'#7b3fa0',wing:'#3a1d5c',dark:'#000000',beak:'#ffd23f',beakD:'#ff8a1a'},
  render:R,
  drain:100/(60*38),
  outro:'portal',
  start:{missiles:0},
  boss:{hp:5,speed:1,shoot:true,shootEvery:120,feathers:1,featherSpeed:.07,weapon:'bow',arrows:10,intro:'🦅 הציפור חזרה, והיא יורה נוצות!<br><small>קיבלת קשת 🏹 עם 10 חיצים · X או הכפתור · 5 פגיעות</small>'},
  music:{bpm:126,voice:'synth',
    lead:'A4 . C5 E5 . A5 . G5 E5 . D5 . C5 . D5 E5 . . G5 . E5 . D5 C5 . D5 . B4 . . . . A4 . C5 E5 . A5 . B5 C6 . B5 . A5 . G5 E5 . . F5 . E5 . D5 C5 . B4 . G#4 . A4 . . .',
    bass:'A2 . A2 A3 . A2 A2 . F2 . F2 F3 . F2 F2 . C3 . C3 C4 . C3 C3 . G2 . G2 G3 E2 . E2 .',
    drums:'k . h . s . h k k . h . s . h h',pad:['A3 C4 E4','F3 A3 C4','C4 E4 G4','G3 B3 E4']},
  bossMusic:{bpm:160,voice:'synth',
    lead:'E5 . G5 . A5 . G5 E5 D5 . E5 . B4 . . . E5 . G5 . B5 . A5 G5 F#5 . G5 . E5 . . .',
    bass:'E2 E2 E3 E2 E2 E2 E3 E2 C2 C2 C3 C2 D2 D2 D3 D2',drums:'k h s h k k s h k h s h k s s s',pad:['E3 G3 B3','C3 E3 G3','D3 F#3 A3','E3 G3 B3']},
  chunks:[
    ['................','................','................','................','................','........f.f.....','................','################','################'],
    ['..............','..............','..............','..............','......f.......','..............','....S....s....','##############','##############'],
    ['................','................','................','.............b..','........b.......','..f.............','..........s.....','################','################'],
    ['..............','..............','..............','.......f......','......====....','..............','..............','####....######','####....######'],
    ['................','................','................','................','........f.......','.......###......','....s.#####..r..','################','################'],
    ['........','........','........','........','........','........','...p....','########','########'],
    ['..............','..............','..............','..............','..............','.....f.f......','...c......s...','##############','##############'],
    ['....................','....................','....................','.........f..........','....................','....................','....................','###..............###','###..............###'],
    ['................','................','................','..........b.....','....b...........','..........f.....','..M.....x...s...','################','################'],
    ['..................','..................','..........m.......','.........====.....','..................','.....====.........','..s...........s...','##################','##################'],
    ['........','........','........','........','........','........','...p....','########','########'],
    ['..............','..............','..............','..............','.....f.f......','..............','.....k....s.s.','##############','##############'],
    ['............','............','............','............','.....f......','............','............','###....#####','###....#####'],
    ['................','................','................','..........b..b..','......b.........','..f.............','.....x....s..x..','################','################'],
    ['..........................','..........................','..........................','..........................','..........................','..f...............f.......','........Z.................','##########################','##########################'],
  ],
});
})();
