/* =====================================================================
   DECADE 1: 1980  -  8-bit look
   Small 256x144 screen, few colours, chunky pixels, 3-voice chip music.
   Map legend (9 rows per chunk, every row in a chunk the same width):
     .  empty          #  ground / wall        =  thin platform (jump through from below)
     f  fruit          m  big melon            s  snail          b  small bird
     r  rock (trips)   x  fire                 k  skateboard     c  hover cloud
     K  skates         S  sword                M  5 missiles     p  checkpoint
     Z  boss arena     G  goal (levels without a boss)
   ===================================================================== */
(()=>{
const NES=['#000000','#fcfcfc','#bcbcbc','#7c7c7c','#f8b800','#fca044','#e45c10','#a81000','#f87858','#fcbcb0','#00a800','#58d854','#005800','#0058f8','#3cbcfc','#6844fc','#d800cc','#f878f8','#ac7c00','#503000','#fce0a8','#b8f818'];

/* tiny 3x5 pixel font for digits and a few signs */
const FONT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','!':'010010010000010','x':'000101010101000','+':'000010111010000'};
function ptext(ctx,s,x,y,sc,col,shadow=true){
  s=String(s);const w=s.length*4*sc-sc;let cx=x;
  for(const ch of s){const g=FONT[ch];if(g){for(let i=0;i<15;i++)if(g[i]==='1'){
    if(shadow){ctx.fillStyle='#000';ctx.fillRect(cx+(i%3)*sc+sc,y+(i/3|0)*sc+sc,sc,sc)}
    ctx.fillStyle=col;ctx.fillRect(cx+(i%3)*sc,y+(i/3|0)*sc,sc,sc)}}cx+=4*sc}
  return w;
}
let W=256; // current canvas width (narrower when zoomed in on a phone)
const R={
  skin:'#fcbcb0',pants:'#503000',shoes:'#000000',
  resize(w){W=w},
  sky(ctx,L,cam,t){ctx.fillStyle='#5c94fc';ctx.fillRect(0,0,W,144)},
  back(ctx,L,cam,t){
    // blocky clouds
    for(let i=0;i<4;i++){const x=Math.round(((i*90-cam*16*.2)%360+360)%360-50),y=14+(i*23)%30;
      ctx.fillStyle='#fcfcfc';ctx.fillRect(x,y,32,8);ctx.fillRect(x+8,y-6,16,6);ctx.fillStyle='#3cbcfc';ctx.fillRect(x,y+8,32,2)}
    // stepped hills (parallax .4)
    const off=cam*16*.4;
    for(let i=-1;i<6;i++){const bx=Math.floor(off/80)*80+i*80,x=Math.round(bx-off),h=((bx/80)%2+2)%2?24:36;
      ctx.fillStyle='#00a800';for(let s=0;s<h;s+=8)ctx.fillRect(x+s,112-s,64-s*2,8+s);
      ctx.fillStyle='#005800';ctx.fillRect(x+28,112-h+12,2,6);ctx.fillRect(x+34,112-h+18,2,6)}
    // bushes (parallax .7)
    const o2=cam*16*.7;for(let i=-1;i<5;i++){const bx=Math.floor(o2/112)*112+i*112,x=Math.round(bx-o2+40);
      ctx.fillStyle='#58d854';ctx.fillRect(x,104,24,8);ctx.fillRect(x+4,100,16,4);ctx.fillStyle='#00a800';ctx.fillRect(x+6,106,2,2);ctx.fillRect(x+14,104,2,2)}
  },
  tile(ctx,v,x,y,T,o){
    if(v==='#'){
      ctx.fillStyle='#e45c10';ctx.fillRect(x,y,T,T);
      ctx.fillStyle='#ac7c00';ctx.fillRect(x,y+7,T,1);ctx.fillRect(x,y+15,T,1);ctx.fillRect(x+((o.ty%2)?4:12),y,1,7);ctx.fillRect(x+((o.ty%2)?12:4),y+8,1,7);
      if(!o.above){ctx.fillStyle='#58d854';ctx.fillRect(x,y,T,4);ctx.fillStyle='#00a800';ctx.fillRect(x,y+4,T,2);ctx.fillRect(x+((o.tx*5)%12),y+6,2,1)}
    }else if(v==='='){ctx.fillStyle='#fca044';ctx.fillRect(x,y,T,5);ctx.fillStyle='#ac7c00';ctx.fillRect(x,y+5,T,2);ctx.fillRect(x+7,y+1,1,3)}
  },
  pit(ctx,x,T,t,tx){ctx.fillStyle='#0058f8';ctx.fillRect(x,136,T,8);ctx.fillStyle='#3cbcfc';ctx.fillRect(x+((t>>4)+tx)%2*8,136,6,1)},
  fruit(ctx,k,cx,cy,T,t){
    const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(cx+x,cy+y,w,h)};
    if(k==='apple'){r(-4,-3,8,7,'#e45c10');r(-3,-4,6,1,'#e45c10');r(-2,-2,2,2,'#fcbcb0');r(0,-6,1,2,'#503000');r(1,-6,2,1,'#00a800')}
    else if(k==='banana'){r(-4,-4,2,2,'#ac7c00');r(-3,-2,2,3,'#f8b800');r(-2,1,4,2,'#f8b800');r(2,0,2,2,'#f8b800')}
    else if(k==='cherry'){r(-4,0,3,3,'#a81000');r(1,1,3,3,'#a81000');r(-3,-4,1,4,'#00a800');r(2,-4,1,5,'#00a800');r(-3,-5,5,1,'#00a800')}
    else{r(-6,-4,12,8,'#00a800');r(-5,-5,10,1,'#00a800');r(-3,-4,1,8,'#005800');r(1,-4,1,8,'#005800');r(-5,-3,2,2,'#b8f818')}
  },
  thing(ctx,e,x,y,T,t,bob){
    const r=(xx,yy,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x+xx,y+yy,w,h)},W=Math.round(e.w*T),H=Math.round(e.h*T);
    switch(e.t){
      case'r':r(1,1,W-2,H-1,'#7c7c7c');r(0,3,W,H-3,'#7c7c7c');r(2,1,4,2,'#bcbcbc');r(1,H-2,W-2,2,'#503000');break;
      case'x':{const f=(t>>3)%3;r(0,H-3,W,3,'#503000');r(2,H-8-f,3,6+f,'#e45c10');r(5,H-11+f,3,9-f,'#f8b800');r(8,H-7-f,3,5+f,'#e45c10');r(5,H-5,2,2,'#fcfcfc');break}
      case'k':case'c':R.ride(ctx,e.ride,x+W/2,y+H+Math.round(bob*T),T,t,1);break;
      case'K':r(1,2+bob*T,10,4,'#3cbcfc');r(2,6+bob*T,2,2,'#fcfcfc');r(8,6+bob*T,2,2,'#fcfcfc');break;
      case'S':r(4,0+bob*T,2,10,'#bcbcbc');r(1,9+bob*T,8,2,'#f8b800');r(4,11+bob*T,2,3,'#503000');break;
      case'M':r(0,2+bob*T,10,4,'#e45c10');r(10,3+bob*T,3,2,'#f8b800');r(0,0+bob*T,3,2,'#bcbcbc');r(0,6+bob*T,3,2,'#bcbcbc');break;
      case'p':r(0,0,2,H,'#fcfcfc');r(2,1,7,5,e.lit?'#f878f8':'#7c7c7c');break;
      case'G':r(0,0,3,H,'#fcfcfc');r(3,2,12,8,'#58d854');r(6,4,3,3,'#fcfcfc');break;
    }
  },
  ride(ctx,kind,cx,by,T,t,sc,alpha=1){
    ctx.save();ctx.globalAlpha=alpha;ctx.translate(Math.round(cx),Math.round(by));
    const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x*sc),Math.round(y*sc),Math.max(1,Math.round(w*sc)),Math.max(1,Math.round(h*sc)))};
    if(kind==='board'){r(-9,-5,18,3,'#d800cc');r(-11,-7,3,2,'#d800cc');r(8,-7,3,2,'#d800cc');r(-7,-2,3,2,'#000');r(4,-2,3,2,'#000')}
    else{const b=Math.sin(t*.15)>0?1:0;r(-10,-6+b,20,5,'#fcfcfc');r(-6,-9+b,7,3,'#fcfcfc');r(1,-8+b,6,2,'#fcfcfc');r(-9,-1+b,18,2,'#3cbcfc');r(-3,-5+b,1,2,'#000');r(2,-5+b,1,2,'#000')}
    ctx.restore();
  },
  shot(ctx,x,y,T,t,enemy,right){
    if(enemy){ctx.fillStyle=(t>>2)%2?'#f878f8':'#fcfcfc';ctx.fillRect(x,y,5,5);return}
    ctx.fillStyle='#e45c10';ctx.fillRect(x,y,7,3);ctx.fillStyle='#f8b800';ctx.fillRect(right?x-3:x+7,y,3,3);
  },
  portal(ctx,x,y,T,t,r){
    for(let i=4;i>=0;i--){const s=Math.round((10+i*6)*r);ctx.fillStyle=['#fcfcfc','#3cbcfc','#6844fc','#d800cc','#000'][(i+(t>>3))%5];ctx.fillRect(x-s/2,y-s,s,s*2)}
  },
  heart(ctx,x,y,T){ctx.fillStyle='#f878f8';ctx.fillRect(x-3,y,2,2);ctx.fillRect(x+1,y,2,2);ctx.fillRect(x-4,y+1,8,2);ctx.fillRect(x-3,y+3,6,1);ctx.fillRect(x-2,y+4,4,1);ctx.fillRect(x-1,y+5,2,1)},
  text(ctx,s,x,y,T,col){ptext(ctx,s,x-2,y,2,col)},
  hud(ctx,L,h){
    const nr=W<256; // zoomed-in phone view: two HUD rows
    ctx.fillStyle='#000';ctx.fillRect(0,0,W,nr?22:13);
    // energy: 16 cells, flashing when low
    const n=Math.ceil(h.energy/100*16);
    for(let i=0;i<16;i++){ctx.fillStyle=i<n?(n<=4?((h.t>>3)%2?'#e45c10':'#fcfcfc'):'#58d854'):'#503000';ctx.fillRect(4+i*5,3,4,7)}
    // lives
    for(let i=0;i<Math.min(5,h.lives);i++)R.heart(ctx,92+i*9,4,16);
    // items
    let ix=nr?4:142;const iy=nr?9:0;
    if(h.ride){R.ride(ctx,h.ride,ix+6,12+iy,16,0,.6);ix+=16}
    if(h.missiles>0){ctx.fillStyle='#e45c10';ctx.fillRect(ix,5+iy,6,3);ctx.fillStyle='#f8b800';ctx.fillRect(ix+6,5+iy,2,3);ptext(ctx,h.missiles,ix+10,4+iy,1,'#fcfcfc',false);ix+=18}
    if(h.sword){ctx.fillStyle='#bcbcbc';ctx.fillRect(ix+2,2+iy,2,8);ctx.fillStyle='#f8b800';ctx.fillRect(ix,8+iy,6,1)}
    const s=String(h.score).padStart(6,'0');if(nr)ptext(ctx,s,W-4-s.length*4+1,14,1,'#fcfcfc',false);else ptext(ctx,s,W-4-s.length*8+2,3,2,'#fcfcfc',false);
    if(h.boss&&!h.boss.dead){ctx.fillStyle='#000';ctx.fillRect(W/2-50,136,100,6);ctx.fillStyle='#a81000';ctx.fillRect(W/2-49,137,98*h.boss.hp/h.boss.maxHp,4)}
  },
  card(ctx,L,t){
    const k=Math.min(1,t/20);ctx.fillStyle='rgba(0,0,0,'+(.85*k)+')';ctx.fillRect(0,0,W,144);
    const w=ptext(ctx,L.year,0,-100,6,'#000',false);ptext(ctx,L.year,Math.round(W/2-w/2),46,6,(t>>3)%2?'#f8b800':'#fcfcfc');
    ctx.fillStyle='#d800cc';ctx.fillRect(W/2-64,90,128,2);
  },
  warpIn(ctx,L,t){const k=1-t/60;if(k<=0)return;ctx.fillStyle='rgba(255,255,255,'+k+')';ctx.fillRect(0,0,W,144)},
};
window.DX_R80=R;window.DX_PTEXT=ptext;

DX.registerLevel({
  id:'1980',year:1980,
  name:'1980 · אי הפיקסלים',tagline:'פירות ממלאים אנרגיה · קפיצה על אויבים',
  res:[256,144],tile:16,
  sprites:{smooth:false,palette:NES,heroHeight:1.75},
  birdColors:{body:'#6844fc',belly:'#f878f8',wing:'#0058f8',dark:'#000000',beak:'#f8b800',beakD:'#e45c10'},
  bossColors:{body:'#a81000',belly:'#fca044',wing:'#503000',dark:'#000000',beak:'#f8b800',beakD:'#e45c10'},
  render:R,
  drain:100/(60*40),
  intro:'kidnap',outro:'portal',
  boss:{hp:3,speed:1,shoot:false,weapon:'laser',intro:'🦅 הציפור החוטפת!<br><small>קיבלת טיל לייזר ⚡ · X או הכפתור · 3 פגיעות והיא מחוסלת</small>'},
  music:{bpm:150,voice:'chip',
    lead:'E5 . G5 . C6 . G5 . A5 . G5 E5 . . D5 . E5 . G5 . C6 . D6 . E6 . D6 C6 . . . . A5 . C6 . A5 . G5 . E5 . G5 E5 . D5 C5 . D5 . E5 . G5 . E5 . D5 . . . . . . .',
    bass:'C3 . G3 . C3 . G3 . F2 . C3 . F2 . C3 . C3 . G3 . C3 . G3 . A2 . E3 . A2 . E3 . F2 . C3 . F2 . C3 . C3 . G3 . C3 . G3 . G2 . D3 . G2 . D3 . G2 . B2 . D3 . G2 .',
    drums:'k . h . s . h . k . h k s . h h'},
  bossMusic:{bpm:172,voice:'chip',
    lead:'E5 . E5 G5 . E5 D5 . E5 . B4 . D5 . E5 . G5 . G5 A5 . G5 F#5 . E5 . D5 . B4 . . . E5 . E5 G5 . E5 D5 . E5 . B4 . D5 . E5 . A5 . G5 . F#5 . D5 . E5 . . . E4 . . .',
    bass:'E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 D2 D3 D2 D3',drums:'k h s h k k s h'},
  chunks:[
    // start: Pedros was taken here
    ['................','................','................','................','................','........f.f.....','................','################','################'],
    ['..............','..............','..............','..............','..............','......f.......','.........s....','##############','##############'],
    ['............','............','............','............','.....f......','............','............','####..######','####..######'],
    ['................','................','................','................','........ff......','.......####.....','....########....','################','################'],
    ['..............','..............','..............','..............','..............','......f.......','.....k...r....','##############','##############'],
    ['................','................','................','..............b.','................','.....b...f......','................','################','################'],
    ['..............','..............','..............','......f.......','.....=====....','..............','..............','####...#######','####...#######'],
    ['........','........','........','........','........','........','...p....','########','########'],
    ['..............','..............','..............','..............','..............','.......f......','..s...x....s..','##############','##############'],
    ['..............','..............','..............','..............','..............','....f.........','...M.....s..s.','##############','##############'],
    ['..................','..................','..........m.......','.........====.....','..................','.....====.........','..............s...','##################','##################'],
    ['............','............','............','............','.....f......','............','............','####...#####','####...#####'],
    ['................','................','................','................','.....f.f........','....######......','...#########..r.','################','################'],
    ['........','........','........','........','........','........','...p....','########','########'],
    ['................','................','................','...........b....','.......b........','..f.............','.......K....s...','################','################'],
    ['..............','..............','..............','..............','....f.........','..............','..........x...','###...########','###...########'],
    ['................','................','................','................','................','.....f...f......','..s.........s...','################','################'],
    // boss arena
    ['..........................','..........................','..........................','..........................','..........................','..f...............f.......','........Z.................','##########################','##########################'],
  ],
});
})();
