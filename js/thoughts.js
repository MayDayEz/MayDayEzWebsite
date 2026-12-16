export const THOUGHT_INTERVAL_MS=8000;

export function initThoughts(){
 const card=document.getElementById('thought-card');
 if(!card)return;
 const lines=[...card.querySelectorAll('.thought-line')];
 const prev=document.getElementById('thought-prev'),next=document.getElementById('thought-next'),auto=document.getElementById('thought-auto');
 const count=document.getElementById('thought-count'),region=document.getElementById('thought-lines');
 const root=document.documentElement,main=document.querySelector('main'),dialog=document.getElementById('favorite-dialog');
 if(!lines.length||!prev||!next||!auto||!count||!region)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let index=0,playing=!reduced.matches,hovered=false,timer=0;
 function clear(){if(timer)clearTimeout(timer);timer=0;}
 function eligible(){
  return playing&&!document.hidden&&!root.classList.contains('entry-pending')&&!main?.classList.contains('is-idle')&&!dialog?.open&&!hovered&&!card.contains(document.activeElement);
 }
 function schedule(){
  clear();
  region.setAttribute('aria-live',eligible()?'off':'polite');
  if(eligible())timer=setTimeout(()=>{timer=0;show(index+1);schedule();},THOUGHT_INTERVAL_MS);
 }
 function show(i){
  index=((i%lines.length)+lines.length)%lines.length;
  lines.forEach((line,n)=>{line.classList.toggle('is-current',n===index);line.setAttribute('aria-hidden',String(n!==index));});
  count.textContent=String(index+1).padStart(2,'0')+' / '+String(lines.length).padStart(2,'0');
  count.setAttribute('aria-label','Thought '+(index+1)+' of '+lines.length);
 }
 function syncButton(){
  auto.dataset.playing=String(playing);
  const label=playing?'Pause automatic rotation':'Start automatic rotation';
  auto.setAttribute('aria-label',label);auto.title=label;
 }
 prev.addEventListener('click',()=>{show(index-1);schedule();});
 next.addEventListener('click',()=>{show(index+1);schedule();});
 auto.addEventListener('click',()=>{playing=!playing;syncButton();schedule();});
 card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;schedule();}});
 card.addEventListener('pointerleave',()=>{hovered=false;schedule();});
 card.addEventListener('focusin',schedule);
 card.addEventListener('focusout',e=>{if(!card.contains(e.relatedTarget)){clear();queueMicrotask(schedule);}});
 card.addEventListener('keydown',e=>{
  if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
  e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));schedule();
 });
 document.addEventListener('visibilitychange',schedule);
 reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;syncButton();}schedule();});
 const observer=new MutationObserver(schedule);
 observer.observe(root,{attributes:true,attributeFilter:['class']});
 if(main)observer.observe(main,{attributes:true,attributeFilter:['class']});
 if(dialog)observer.observe(dialog,{attributes:true,attributeFilter:['open']});
 show(0);syncButton();schedule();
}
