import { effectBudget, sampleEffectFrame, resetEffectSample, recordEffectWork } from './performance.js';

export function initAmbient(){
 const motion=matchMedia('(prefers-reduced-motion: no-preference)');
 const mouse=matchMedia('(hover: hover) and (pointer: fine)');
 // Low-resolution ambient overlay; the existing landscape stays untouched.
 const layer=document.getElementById('ambient'),base=document.getElementById('scene');
 const ctx=layer.getContext('2d');
 if(!ctx)return;
 const root=document.documentElement;
 let frame=0,last=0,mode='',items=[],elapsed=0;
 const random=(a,b)=>a+Math.random()*(b-a);
 function period(){const h=new Date().getHours();return h>=5&&h<9?'morning':h>=9&&h<15?'day':h>=15&&h<19?'evening':'night';}
 function seed(w,h){
  const compact=!mouse.matches;
  const count=mode==='morning'?3:mode==='day'?5:mode==='evening'?12:18;
  items=Array.from({length:compact?Math.ceil(count/2):count},()=>({
   x:random(0,w),y:random(h*.08,h*(mode==='night'?.89:.54)),speed:random(.7,1.3),phase:random(0,Math.PI*2)
  }));
 }
 function pixel(color,x,y,w=1,h=1){ctx.fillStyle=color;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));}

 // Decorative constellation patterns, intentionally not a geographic star map.
 const constellations=[
  {x:.13,y:.14,points:[[0,0],[.035,.025],[.071,.012],[.095,.059],[.055,.08],[.035,.025]],phase:0},
  {x:.61,y:.10,points:[[0,.055],[.025,.01],[.054,.044],[.082,0],[.11,.052]],phase:1.7},
  {x:.28,y:.33,points:[[0,0],[.038,.038],[.075,.028],[.105,.07]],phase:3.2}
 ];
 function drawNightSky(w,h){
  // Two slow, translucent aurora ribbons; keep all light above the mountains.
  const step=(mouse.matches?3:5)*effectBudget().stride;
  for(let band=0;band<2;band++){
   const rgb=band?'177,139,255':'104,231,198';
   const start=w*(band?.22:.06),end=w*(band?.94:.86),width=end-start;
   for(let x=start;x<end;x+=step){
    const u=(x-start)/width,edge=Math.sin(Math.PI*u)**2;
    const wave=Math.sin(u*8.5+elapsed*.13+band*2)+.45*Math.sin(u*17-elapsed*.10);
    const y=h*(.16+band*.09+.035*wave);
    const height=h*(.045+.045*(.5+.5*Math.sin(u*10+elapsed*.18)));
    for(let stripe=0;stripe<5;stripe++){
     const a=edge*(1-stripe/5)*(band?.043:.065);
     pixel('rgba('+rgb+','+a.toFixed(3)+')',x,y+stripe*height/5,step,height/5+1);
    }
   }
  }
  const size=Math.min(w,h*1.8);
  for(const group of constellations){
   const pts=group.points.map(([x,y])=>[Math.floor(group.x*w+x*size),Math.floor(group.y*h+y*h)]);
   const alpha=.22+.13*(.5+.5*Math.sin(elapsed*.55+group.phase));
   for(let i=1;i<pts.length;i++){
    const [ax,ay]=pts[i-1],[bx,by]=pts[i];
    const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)));
    for(let j=0;j<n;j+=2)pixel('rgba(214,212,255,'+(alpha*.47).toFixed(3)+')',ax+(bx-ax)*j/n,ay+(by-ay)*j/n);
   }
   for(const [x,y] of pts){
    pixel('rgba(255,245,225,'+(alpha+.40).toFixed(3)+')',x,y);
    pixel('rgba(231,220,255,'+(alpha*.30).toFixed(3)+')',x-1,y,3);
    pixel('rgba(231,220,255,'+(alpha*.30).toFixed(3)+')',x,y-1,1,3);
   }
  }
 }
 function draw(t){
  frame=0;
  if(!motion.matches||document.hidden||root.classList.contains('entry-pending')){ctx.clearRect(0,0,layer.width,layer.height);last=0;return;}
  frame=requestAnimationFrame(draw);
  sampleEffectFrame(t);
  const budget=effectBudget(),interval=mouse.matches?budget.ambient:budget.mobile;
  if(last&&t-last<interval)return;
  const workStart=performance.now();
  const dt=last?Math.min((t-last)/1000,.15):0;last=t;elapsed+=dt;
  const w=base.width,h=base.height,p=period();
  if(w!==layer.width||h!==layer.height||p!==mode){layer.width=w;layer.height=h;mode=p;seed(w,h);elapsed=0;}
  waterTime+=dt;compositeScene();
  ctx.clearRect(0,0,w,h);
  if(mode==='night')drawNightSky(w,h);
  for(const o of items.slice(0,Math.ceil(items.length*budget.particles))){
   const phase=elapsed*o.speed+o.phase;
   if(mode==='morning'){
    o.x+=dt*8*o.speed;if(o.x>w+20)o.x=-20;
    const y=o.y+Math.sin(phase)*2,wing=Math.sin(phase*7)>0?-1:1;
    for(let i=0;i<3;i++){
     const x=o.x-i*8, yy=y+i*3;
     pixel('#3c285699',x,yy,3);pixel('#3c285699',x-1,yy+wing);pixel('#3c285699',x+3,yy+wing);
    }
   }else if(mode==='day'){
    o.x+=dt*2.2*o.speed;if(o.x>w+35)o.x=-35;
    const a=12+Math.floor(o.speed*10);
    pixel('#fff6e52c',o.x,o.y,a,2);pixel('#fff6e520',o.x+4,o.y-2,a*.65,2);
   }else if(mode==='evening'){
    o.x+=dt*(3+Math.sin(phase)*2);o.y+=dt*3*o.speed;
    if(o.x>w+4||o.y>h*.95){o.x=random(-15,w*.8);o.y=-4;}
    const x=o.x+Math.sin(phase*2)*2;
    pixel('#ffbd788c',x,o.y,2);pixel('#db805a99',x+1,o.y+1,2);
   }else{
    const x=o.x+Math.sin(phase)*5,y=o.y+Math.cos(phase*.7)*3;
    const alpha=.23+.45*(Math.sin(phase*2)+1)/2;
    if(o.y>h*.52){pixel('rgba(255,228,148,'+alpha+')',x,y);pixel('rgba(255,228,148,'+(alpha*.16)+')',x-1,y-1,3,3);}
    else pixel('rgba(255,245,223,'+(alpha*.62)+')',x,y);
   }
  }
  if(mode==='night'){
   const progress=elapsed%19;
   if(progress<1.5){
    const x=w*(.74-progress*.21),y=h*(.06+progress*.13);
    for(let j=0;j<9;j++)pixel('rgba(255,244,213,'+((1-j/10)*.8)+')',x+j,y-j*.5);
   }
  }
  recordEffectWork(performance.now()-workStart);
 }
 function restart(){
  if(frame)cancelAnimationFrame(frame);frame=0;last=0;resetEffectSample();
  ctx.clearRect(0,0,layer.width,layer.height);
  if(motion.matches&&!document.hidden&&!root.classList.contains('entry-pending'))frame=requestAnimationFrame(draw);
 }
 new MutationObserver(restart).observe(root,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',restart);
 motion.addEventListener('change',restart);mouse.addEventListener('change',restart);
 restart();
}
