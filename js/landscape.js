import { skyAt } from './theme.js';

export function initLandscape(){
const scene=document.querySelector('#scene'), c=scene.getContext('2d');
// Preserve the landscape as a single horizontal camera movement.
const sceneLayers=Array.from({length:3},()=>document.createElement('canvas'));
const sceneMotion=matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
const sceneRoot=document.documentElement;
let sceneX=0,sceneTargetX=0,sceneFrame=0;
let waterTime=0,waterRipples=[],waterHorizon=0,waterSunlight=true;
function seedWater(w,h){
 let seed=8231;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 waterRipples=Array.from({length:Math.max(24,Math.min(100,Math.round(w*.18)))},()=>({
  x:rand()*w,depth:rand(),phase:rand()*Math.PI*2,speed:.55+rand()*.9,length:2+rand()*9
 }));
}
function drawLakeMotion(w,h,waterOffset,skyOffset){
 if(!waterRipples.length||waterHorizon>=h)return;
 const horizon=waterHorizon,depth=h-horizon;
 c.save();c.beginPath();c.rect(0,horizon,w,depth);c.clip();
 const tint=waterSunlight?'255,231,183':'199,222,255';
 // Pixel highlights expand into the foreground. They are painted BEFORE the mountains.
 for(const o of waterRipples){
  const y=Math.min(h-1,horizon+2+o.depth*Math.max(0,depth-3));
  const x=((o.x+waterOffset+Math.sin(waterTime*.6*o.speed+o.phase)*(2+o.depth*5))%w+w)%w;
  const wave=.5+.5*Math.sin(waterTime*1.8*o.speed+o.phase);
  const alpha=.055+wave*.20;
  const len=Math.max(1,Math.round(o.length*(.5+o.depth*.9)));
  c.fillStyle='rgba('+tint+','+alpha.toFixed(3)+')';
  c.fillRect(Math.floor(x),Math.floor(y),len,1);
 }
 // Broken, gently shimmering reflection, aligned with the sun/moon above.
 {
  const sunX=Math.floor(w*.82)+skyOffset;
  const strength=waterSunlight?.24:.18;
  const strips=Math.max(8,Math.min(34,Math.floor(depth/2)));
  for(let i=0;i<strips;i++){
   const d=(i+.5)/strips,y=horizon+d*depth;
   const wave=Math.sin(i*2.35+waterTime*1.45);
   const length=Math.max(2,Math.round(w*(.009+d*.043)*(.65+.35*(wave+1)/2)));
   const x=sunX+Math.sin(i*1.42+waterTime*.8)*(2+d*w*.018)-length/2;
   const alpha=strength*(1-d*.72)*(.55+.45*(wave+1)/2);
   c.fillStyle='rgba('+tint+','+alpha.toFixed(3)+')';
   c.fillRect(Math.floor(x),Math.floor(y),length,1);
  }
 }
 c.restore();
}
// One shared horizontal offset for sky, water, mountains and ambient particles.
const ambientSceneLayer=document.getElementById('ambient');
function compositeScene(){
 const w=scene.width,h=scene.height;
 if(!w||!h)return;
 const displayWidth=Math.max(1,scene.clientWidth||innerWidth);
 const px=Math.round(sceneX*8*w/displayWidth);
 c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;
 for(let i=0;i<sceneLayers.length;i++){
  const layer=sceneLayers[i];
  c.drawImage(layer,px,0);
  if(px>0)c.drawImage(layer,0,0,1,h,0,0,px,h);
  if(px<0)c.drawImage(layer,w-1,0,1,h,w+px,0,-px,h);
  if(i===1)drawLakeMotion(w,h,px,px);
 }
 // Shift the transparent ambient canvas in the same frame and by the same displayed pixels.
 if(ambientSceneLayer)ambientSceneLayer.style.transform='translateX('+(px*displayWidth/w)+'px)';
}
function animateScene(){
 sceneFrame=0;
 if(document.hidden||!sceneMotion.matches||sceneRoot.classList.contains('entry-pending'))return;
 sceneX+=(sceneTargetX-sceneX)*.14;
 if(Math.abs(sceneTargetX-sceneX)<.002)sceneX=sceneTargetX;
 compositeScene();
 if(sceneX!==sceneTargetX)sceneFrame=requestAnimationFrame(animateScene);
}
function queueScene(){if(!sceneFrame&&!document.hidden&&sceneMotion.matches&&!sceneRoot.classList.contains('entry-pending'))sceneFrame=requestAnimationFrame(animateScene);}
function centerScene(immediate=false){
 sceneTargetX=0;
 if(immediate){
  if(sceneFrame)cancelAnimationFrame(sceneFrame);
  sceneFrame=0;sceneX=0;compositeScene();
 }else queueScene();
}
window.addEventListener('pointermove',e=>{
 if(!sceneMotion.matches||document.hidden||sceneRoot.classList.contains('entry-pending')||e.pointerType!=='mouse')return;
 sceneTargetX=Math.max(-1,Math.min(1,e.clientX/Math.max(1,innerWidth)*2-1));queueScene();
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>centerScene());
window.addEventListener('blur',()=>centerScene(true));
sceneMotion.addEventListener('change',()=>centerScene(true));
function paint(){
 const scale=Math.max(2,Math.round(innerHeight/270));
 const w=scene.width=Math.ceil(innerWidth/scale), h=scene.height=Math.ceil(innerHeight/scale);
 for(const layer of sceneLayers){layer.width=w;layer.height=h;}
 let target=sceneLayers[0].getContext('2d');
 const now=new Date(),hour=now.getHours()+now.getMinutes()/60;
 const sunlight=hour>=6&&hour<18;
 const [night,blue,rose,gold,far,mid,dark]=skyAt(hour);
 let seed=412;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 function box(color,x,y,a=1,b=1){target.fillStyle=color;target.fillRect(Math.floor(x),Math.floor(y),Math.ceil(a),Math.ceil(b))}
 const horizon=Math.floor(h*.72), moon=Math.floor(w*.82);
 waterHorizon=horizon;waterSunlight=sunlight;seedWater(w,h);
 const sky=target.createLinearGradient(0,0,0,h);
 [ [0,night],[.34,blue],[.6,rose],[.72,gold],[.73,rose],[.86,blue],[1,night] ].forEach(([s,col])=>sky.addColorStop(s,col));
 box(sky,0,0,w,h);
 for(let i=0;i<w*h/360;i++){
   const x=rand()*w,y=rand()*h*.57;
   if(sunlight)continue;
   box('#fff6df'+(i%3?'77':'ee'),x,y);
   if(i%15===0){box('#fff3cb99',x-1,y,3);box('#fff3cb99',x,y-2,1,5)}
 }
 const r=Math.min(h*.067,w*.06),cy=Math.floor(h*(.32-.19*Math.sin(Math.PI*((hour+6)%12)/12)));
 for(let y=-Math.floor(r);y<=r;y++){
   let a=Math.round(Math.sqrt(r*r-y*y));
   let cut=!sunlight&&Math.abs(y+r*.35)<r*.94?Math.sqrt((r*.94)**2-(y+r*.35)**2):0;
   box('#ffe5ae',moon-a,cy+y,cut?Math.min(a*2+1,Math.max(0,a+r*.5-cut)):a*2+1);
 }
 for(let i=0;i<32;i++){
   let x=rand()*w,y=h*(.38+rand()*.3);
   box('#ffccbd45',x,y,rand()*w*.16+4);
   box('#ffccbd38',x+5,y-2,rand()*w*.07+2,2);
 }
 // Water is painted below terrain at the identical horizontal offset.
 target=sceneLayers[1].getContext('2d');
 for(let i=0;i<w*2;i++){
   const t=rand();
   box(i%3?'#ffd1b545':'#22144855',rand()*w,horizon+t*h*.28,rand()*10+1);
 }
 target=sceneLayers[2].getContext('2d');
 for(let k=0;k<3;k++){
   let noise=0;
   for(let x=0;x<w;x++){
     noise=noise*.93+rand()*2-1;
     const d=Math.abs(x/w-.5)*2;
     const y=horizon+h*(k*.135-d*d*.19+.036*Math.sin(x*.06+4*k)+.018*Math.sin(x*.13))+noise;
     const base=k===0?horizon:k===1?horizon+h*.11:h;
     // Extend the distant shoreline into the water by two native pixels, without creating new peaks.
     if(y<base)box([far,mid,dark][k],x,y,1,Math.max(0,base-y)+(k===0?2:0));
     if(k>0&&d>.46&&rand()<.16){
       const height=Math.floor((rand()*.12+.025)*h*d*k/2);
       for(let j=0;j<height;j++){
         let b=Math.floor(j*.21*(1-(j%5)*.1));
         box(k===1?mid:dark,x-b,y-height+j,2*b+1,2);
       }
     }
   }
 }
 compositeScene();
}
setInterval(()=>{if(!document.hidden)paint();},60000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)centerScene(true);else paint();});
addEventListener('resize',()=>{centerScene(true);paint();});
paint();
return dt=>{waterTime+=dt;compositeScene();};
}
