import { IDLE_DELAY_MS } from './config.js';

export function initSecret(){
const secret=document.querySelector('.secret');
let pinned=false;
function reveal(show){secret.setAttribute('aria-expanded',String(show))}
secret.onpointerenter=e=>{if(e.pointerType==='mouse')reveal(true)};
secret.onpointerleave=()=>reveal(pinned);
secret.onclick=()=>{pinned=!pinned;reveal(pinned)};
secret.onblur=()=>{pinned=false;reveal(false)};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){pinned=false;reveal(false)}
});
}

export function initTilt(){
 const motion=matchMedia('(prefers-reduced-motion: no-preference)');
 const mouse=matchMedia('(hover: hover) and (pointer: fine)');
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const tiltBound=new WeakSet();
 function bindTilt(card){
  if(tiltBound.has(card))return;tiltBound.add(card);
  let frame=0,x=0,y=0;
  function reset(){
   if(frame)cancelAnimationFrame(frame);frame=0;
   for(const key of ['--tilt-x','--tilt-y','--light-x','--light-y'])card.style.removeProperty(key);
  }
  card.addEventListener('pointermove',e=>{
   if(!motion.matches||!mouse.matches||e.pointerType!=='mouse'||e.target.closest('.bgm-volume-control, input, .bgm-button')){reset();return;}
   x=e.clientX;y=e.clientY;
   if(!frame)frame=requestAnimationFrame(()=>{
    frame=0;
    const r=card.getBoundingClientRect();
    const u=clamp((x-r.left)/r.width,0,1),v=clamp((y-r.top)/r.height,0,1);
    card.style.setProperty('--tilt-x',((.5-v)*12).toFixed(2)+'deg');
    card.style.setProperty('--tilt-y',((u-.5)*12).toFixed(2)+'deg');
    card.style.setProperty('--light-x',(u*100).toFixed(1)+'%');
    card.style.setProperty('--light-y',(v*100).toFixed(1)+'%');
   });
  });
  for(const ev of ['pointerleave','pointercancel'])card.addEventListener(ev,reset);
  motion.addEventListener('change',reset);mouse.addEventListener('change',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 }
 for(const card of document.querySelectorAll('.bgm-player,.countdown,nav a'))bindTilt(card);
 const favoriteCards=document.getElementById('favorite-list');
 if(favoriteCards)new MutationObserver(()=>{for(const card of favoriteCards.querySelectorAll('.bgm-player'))bindTilt(card);}).observe(favoriteCards,{childList:true});
}

export function initIdle(){
 const root=document.documentElement,profile=document.querySelector('main');
 const originalTitle=document.title;
 const awayTitle='Come back... • MayDayEz';
 const idleDelay=IDLE_DELAY_MS;
 let timer=0,lastActivity=performance.now();
 function clearIdleTimer(){if(timer)clearTimeout(timer);timer=0;}
 function eligible(){return !document.hidden&&!root.classList.contains('entry-pending')&&!document.getElementById('favorite-dialog')?.matches(':modal');}
 function checkIdle(){
  timer=0;
  if(!eligible())return;
  const remaining=idleDelay-(performance.now()-lastActivity);
  if(remaining>0){timer=setTimeout(checkIdle,remaining);return;}
  const active=document.activeElement;
  // Never hide a control while a keyboard user is focused on it.
  if((active&&active!==profile&&(profile.contains(active)||document.getElementById('favorite-dialog')?.contains(active)||document.getElementById('appearance-control')?.contains(active))&&active.matches(':focus-visible'))||document.querySelector('#favorite-dialog[open]:hover')){
   lastActivity=performance.now();timer=setTimeout(checkIdle,idleDelay);return;
  }
  profile.classList.add('is-idle');
 }
 function wake(){
  profile.classList.remove('is-idle');
  lastActivity=performance.now();
  if(eligible()&&!timer)timer=setTimeout(checkIdle,idleDelay);
 }
 function resetIdle(){clearIdleTimer();wake();}
 function syncVisibility(){
  document.title=document.hidden?awayTitle:originalTitle;
  resetIdle();
 }
 for(const event of ['pointermove','pointerdown','wheel','touchstart','keydown','focusin']){
  document.addEventListener(event,wake,{capture:true,passive:true});
 }
 window.addEventListener('focus',wake);
 new MutationObserver(resetIdle).observe(root,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',syncVisibility);
 syncVisibility();
}

export function initClockAndNavigation(){
 const clock=document.getElementById('live-clock');
 const fmt=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 function updateClock(){if(!document.hidden)clock.textContent=fmt.format(new Date());}
 updateClock();setInterval(updateClock,1000);
 document.addEventListener('visibilitychange',updateClock);
 // Opening a new tab via modifiers keeps normal browser behavior.
 const veil=document.getElementById('exit-veil');
 let leaving=false;
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest('nav a');
  if(!link||!/^https:\/\//.test(link.href))return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){event.preventDefault();location.assign(link.href);return;}
  event.preventDefault();
  if(leaving)return;leaving=true;
  veil.classList.add('is-leaving');
  const url=link.href;
  setTimeout(()=>{location.assign(url);},360);
 });
 window.addEventListener('pageshow',()=>{leaving=false;veil.classList.remove('is-leaving');});
}
