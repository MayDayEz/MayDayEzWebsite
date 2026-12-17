// Background music starts only after the entry gesture.
function startBgm(){
 const src=new URL('../'+encodeURIComponent('เพลงรักเพลงแรก - LANDOKMAI.mp3'),import.meta.url).href;
 const decks=[new Audio(src),new Audio(src)];
 const volume=.05,fade=3;
 let active=0,mixing=false,raf=0;
 for(const a of decks){a.preload='auto';a.volume=0;}
 decks[0].volume=volume;
 decks[0].loop=true;
 function tick(){
  const a=decks[active],b=decks[1-active];
  if(!mixing&&!a.paused&&Number.isFinite(a.duration)&&a.duration>fade*2&&a.duration-a.currentTime<=fade){
   mixing=true;b.currentTime=0;b.volume=0;
   b.play().then(()=>{
    const begin=performance.now();
    function blend(now){
     const t=Math.min(1,(now-begin)/(fade*1000));
     a.volume=volume*Math.cos(t*Math.PI/2);
     b.volume=volume*Math.sin(t*Math.PI/2);
     if(t<1){raf=requestAnimationFrame(blend);return;}
     a.pause();a.currentTime=0;a.loop=false;b.loop=true;active=1-active;mixing=false;
    }
    a.loop=false;raf=requestAnimationFrame(blend);
   }).catch(()=>{a.loop=true;a.volume=volume;mixing=false;});
  }
 }
 decks[0].play().then(()=>{const timer=setInterval(tick,100);window.addEventListener('pagehide',()=>{clearInterval(timer);cancelAnimationFrame(raf);decks.forEach(a=>a.pause());},{once:true});}).catch(()=>{});
}
export function initEntry(){
 const root=document.documentElement,entry=document.getElementById('site-entry'),button=document.getElementById('site-enter'),profile=document.querySelector('main');
 if(!entry||!button||!profile){root.classList.remove('entry-pending','entry-exiting');if(profile)profile.inert=false;return;}
 const welcomeKey='maydayez.hasEntered.v1';
 try{
  const returning=localStorage.getItem(welcomeKey)==='1'||/^[0-9a-f-]{36}$/i.test(localStorage.getItem('maydayez.uniqueVisitor.v1')||'');
  document.getElementById('entry-welcome').hidden=!returning;
 }catch{}
 let finished=false,timer=0;
 function finish(){
  if(finished)return;finished=true;clearTimeout(timer);
  entry.hidden=true;root.classList.remove('entry-pending','entry-exiting');
  entry.classList.remove('is-exiting');profile.inert=false;profile.focus({preventScroll:true});
 }
 function enter(){
  if(finished||root.classList.contains('entry-exiting'))return;
  try{localStorage.setItem(welcomeKey,'1');}catch{}
  startBgm();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
  root.classList.add('entry-exiting');entry.classList.add('is-exiting');
  timer=setTimeout(finish,950);
 }
 entry.addEventListener('animationend',event=>{if(event.target===entry&&event.animationName==='entry-veil-out')finish();});
 button.addEventListener('click',enter);
 entry.addEventListener('keydown',event=>{if(event.key==='Tab'){event.preventDefault();button.focus({preventScroll:true});}});
 entry.hidden=false;profile.inert=true;button.focus({preventScroll:true});
}
