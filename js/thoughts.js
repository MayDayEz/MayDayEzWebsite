export const THOUGHT_INTERVAL_MS=8000;

export function initThoughts(){
 const card=document.getElementById('thought-card');
 if(!card)return;
 const lines=[...card.querySelectorAll('.thought-line')];
 const prev=document.getElementById('thought-prev'),next=document.getElementById('thought-next'),auto=document.getElementById('thought-auto');
 const count=document.getElementById('thought-count'),region=document.getElementById('thought-lines');
 const viewport=document.getElementById('thought-viewport'),prevEdge=document.getElementById('thought-edge-prev'),nextEdge=document.getElementById('thought-edge-next');
 const root=document.documentElement,main=document.querySelector('main'),dialog=document.getElementById('favorite-dialog');
 if(!lines.length||!prev||!next||!auto||!count||!region)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let index=0,playing=!reduced.matches,hovered=false,timer=0,lastMove=-Infinity;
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
  lines.forEach((line,n)=>{
   let d=n-index;
   if(d>lines.length/2)d-=lines.length;
   if(d< -lines.length/2)d+=lines.length;
   line.dataset.flow=d===0?'active':d===-1?'prev':d===1?'next':'hidden';
   line.style.setProperty('--thought-distance',String(d));
   line.setAttribute('aria-hidden',String(n!==index));
  });
  prevEdge?.setAttribute('aria-label','Previous thought: '+lines[(index-1+lines.length)%lines.length].textContent.trim());
  nextEdge?.setAttribute('aria-label','Next thought: '+lines[(index+1)%lines.length].textContent.trim());
  count.textContent=String(index+1).padStart(2,'0')+' / '+String(lines.length).padStart(2,'0');
  count.setAttribute('aria-label','Thought '+(index+1)+' of '+lines.length);
 }
 function syncButton(){
  auto.dataset.playing=String(playing);
  const label=playing?'Pause automatic rotation':'Start automatic rotation';
  auto.setAttribute('aria-label',label);auto.title=label;
 }
 function move(direction){
  const now=performance.now();
  if(!reduced.matches&&now-lastMove<340)return;
  lastMove=now;show(index+direction);schedule();
 }
 prev.addEventListener('click',()=>move(-1));
 next.addEventListener('click',()=>move(1));
 prevEdge?.addEventListener('click',()=>move(-1));
 nextEdge?.addEventListener('click',()=>move(1));
 viewport?.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||Math.abs(e.deltaY)<2)return;
  e.preventDefault();move(Math.sign(e.deltaY));
 },{passive:false});
 auto.addEventListener('click',()=>{playing=!playing;syncButton();schedule();});
 card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;schedule();}});
 card.addEventListener('pointerleave',()=>{hovered=false;schedule();});
 card.addEventListener('focusin',schedule);
 card.addEventListener('focusout',e=>{if(!card.contains(e.relatedTarget)){clear();queueMicrotask(schedule);}});
 card.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();move(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1);
 });
 document.addEventListener('visibilitychange',schedule);
 reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;syncButton();}schedule();});
 const observer=new MutationObserver(schedule);
 observer.observe(root,{attributes:true,attributeFilter:['class']});
 if(main)observer.observe(main,{attributes:true,attributeFilter:['class']});
 if(dialog)observer.observe(dialog,{attributes:true,attributeFilter:['open']});
 show(0);syncButton();schedule();
}
