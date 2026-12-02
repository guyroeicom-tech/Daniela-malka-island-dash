/* Shared vector art for the high-resolution levels (2000, 2021): the bird and Pedros.
   Drawn with canvas paths so they stay sharp at any size. */
(function(){
const TAU=Math.PI*2;
const lin=(ctx,x0,y0,x1,y1,stops)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);for(const s of stops)g.addColorStop(s[0],s[1]);return g};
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
window.DXART={bird:drawBird,pedros:drawPedros};
})();
