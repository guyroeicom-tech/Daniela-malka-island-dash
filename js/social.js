/* "Loved it" (shared like counter) and "share with a friend" on the title menu.
   The counter uses Abacus (free, no account): /hit adds one like, /get reads the total.
   If the service can't be reached the button still works and the number is simply hidden. */
(function(){
const API='https://abacus.jasoncameron.dev',NS='daniela-extreme-game',KEY_NAME='likes';
const KEY='dx-social';
let st={liked:false};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)st=Object.assign(st,s)}catch(e){}
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const $=id=>document.getElementById(id);
const like=$('likeBtn'),share=$('shareBtn'),toast=$('toast');
let total=null;

function say(t){toast.textContent=t;toast.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>toast.hidden=true,2600)}
function draw(){
  like.textContent=(st.liked?'❤️':'🤍')+' אהבתי'+(total!=null?' · '+total.toLocaleString('en-US'):'');
  like.setAttribute('aria-pressed',st.liked);like.classList.toggle('on',st.liked);
}
async function call(path){
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),6000);
  try{const r=await fetch(API+path,{signal:ctl.signal});if(!r.ok)return null;const j=await r.json();return typeof j.value==='number'?j.value:null}
  catch(e){return null}finally{clearTimeout(tm)}
}
like.addEventListener('click',async()=>{
  if(st.liked){say('כבר אהבת ❤️ תודה!');return}
  st.liked=true;persist();if(total!=null)total++;draw();say('תודה! ❤️ שתפו עם חבר כדי שגם הוא ישחק');
  const v=await call('/hit/'+NS+'/'+KEY_NAME);if(v!=null){total=v;draw()}
});

const gameUrl=()=>location.href.split('#')[0].split('?')[0];
share.addEventListener('click',async()=>{
  const url=gameUrl(),text='בואו לשחק איתי ב-Daniela Extreme! 🕹️ מסע בזמן להצלת פדרוס';
  if(navigator.share){try{await navigator.share({title:'Daniela Extreme',text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(text+' '+url);say('הקישור הועתק 📋 הדביקו אותו לחבר');return}catch(e){}
  window.open('https://wa.me/?text='+encodeURIComponent(text+' '+url),'_blank','noopener');
});
draw();
call('/get/'+NS+'/'+KEY_NAME).then(v=>{if(v!=null){total=v;draw()}else if(st.liked===false){/* counter not created yet or offline */}});
window.DX_SOCIAL={get state(){return st},get total(){return total}};
})();
