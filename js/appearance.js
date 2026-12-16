import { skyAt } from './theme.js';

const STORAGE_KEY='maydayez.appearance.v1';
const MODES=['auto','light','dark'];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));

// Relative luminance of an sRGB color; this is not measured screen luminance or room lux.
export function relativeLuminance(hex){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 const linear=rgb.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
}
export function appearanceAt(mode,hour){
 const h=((hour%24)+24)%24;
 if(mode==='light')return {dim:0,glow:1};
 if(mode==='dark')return {dim:.48,glow:.38};
 // Local time is only a proxy for comfort. Fade gradually at dawn and dusk.
 const daylight=clamp(Math.min((h-5)/3,(20-h)/3),0,1);
 const peak=Math.max(...skyAt(h).slice(0,4).map(relativeLuminance));
 const brightSky=clamp((peak-.45)*.40,0,.20);
 const dim=clamp(.34*(1-daylight)+brightSky*daylight,.04,.34);
 return {dim,glow:1-dim*1.25};
}
export function initAppearance(){
 const root=document.documentElement,control=document.getElementById('appearance-control');
 if(!control)return;
 const buttons=[...control.querySelectorAll('[data-appearance]')];
 let mode='auto';
 try{const saved=localStorage.getItem(STORAGE_KEY);if(MODES.includes(saved))mode=saved;}catch{}
 function apply(){
  const now=new Date(),h=now.getHours()+now.getMinutes()/60;
  const {dim,glow}=appearanceAt(mode,h);
  root.dataset.appearance=mode;
  root.style.setProperty('--scene-dim',dim.toFixed(3));
  root.style.setProperty('--appearance-glow',glow.toFixed(3));
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.appearance===mode));
 }
 for(const button of buttons)button.addEventListener('click',()=>{
  const next=button.dataset.appearance;
  if(!MODES.includes(next))return;
  mode=next;try{localStorage.setItem(STORAGE_KEY,mode);}catch{}
  apply();
 });
 window.addEventListener('storage',event=>{
  if(event.key!==STORAGE_KEY&&event.key!==null)return;
  mode=MODES.includes(event.newValue)?event.newValue:'auto';apply();
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)apply();});
 setInterval(()=>{if(!document.hidden&&mode==='auto')apply();},60000);
 apply();
}
