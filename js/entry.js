import { startBgm } from './music.js?v=20261217-2';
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
