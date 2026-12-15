import { skyAt } from './theme.js';
import { effectBudget } from './performance.js';

// State getters always refer to the currently active crossfade deck.
export function createVisualizer(state){
 const {el,decks,deckGains}=state;
 // Full-width real-frequency spectrum. The ordinary music icon stays visible.
 const visualizer=el('bgm-visualizer'),edgeGlow=el('screen-edge-glow');
 const vc=visualizer.getContext('2d');
 const visualMotion=matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
 let audioContext=null, analyser=null, spectrum=null, visualFrame=0, visualLast=0, visualStarting=false;
 let barLevels=[],peakLevels=[],peakHold=[],bands=[],gradient=null,visualThemeMinute=-1;
 // Playback envelope is independent of both the user's volume and the deck crossfade.
 let masterGain=null,masterRamp=null;
 function fadeMaster(value,seconds){
  if(!masterGain||!audioContext||audioContext.state!=='running')return false;
  const now=audioContext.currentTime,g=masterGain.gain;
  let from=g.value;
  if(masterRamp){const p=Math.max(0,Math.min(1,(now-masterRamp.start)/Math.max(.001,masterRamp.duration)));from=masterRamp.from+(masterRamp.to-masterRamp.from)*p;}
  g.cancelScheduledValues(now);g.setValueAtTime(from,now);
  if(seconds>0)g.linearRampToValueAtTime(value,now+seconds);else g.setValueAtTime(value,now);
  masterRamp={from,to:value,start:now,duration:seconds};
  return true;
 }
 function updateSpectrumGradient(){
  const now=new Date(),minute=now.getHours()*60+now.getMinutes();
  if(gradient&&visualThemeMinute===minute)return;
  visualThemeMinute=minute;
  const [night,blue,rose,gold]=skyAt(minute/60);
  const rgba=(hex,alpha)=>'rgba('+[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')+','+alpha+')';
  gradient=vc.createLinearGradient(0,visualizer.height,0,0);
  gradient.addColorStop(0,rgba(blue,.34));
  gradient.addColorStop(.38,rgba(rose,.73));
  gradient.addColorStop(.78,rgba(gold,.88));
  gradient.addColorStop(1,'rgba(255,243,221,.95)');
 }

 const audioGlow=el('audio-glow');
 let audioLight=0,visualHasFrame=false;
 function freezeVisualizer(){
  if(visualFrame)cancelAnimationFrame(visualFrame);
  visualFrame=0;visualLast=0;
  // Preserve the last painted spectrum and its smoothed bar levels on pause.
  // Only the separate audio-reactive lighting returns to rest.
  audioLight=0;audioGlow.style.opacity='0';edgeGlow.style.opacity='0';
  document.querySelector('main').style.removeProperty('--bass-pulse');
 }
 function stopVisualizer(){
  freezeVisualizer();
  visualizer.hidden=true;visualHasFrame=false;barLevels.fill(0);peakLevels.fill(0);peakHold.fill(0);
  if(vc)vc.clearRect(0,0,visualizer.width,visualizer.height);
 }
 function resizeVisualizer(){
  const budget=effectBudget();
  const w=Math.max(1,Math.ceil(visualizer.clientWidth/budget.scale));
  const h=Math.max(1,Math.ceil(visualizer.clientHeight/budget.scale));
  if(visualizer.width===w&&visualizer.height===h&&bands.length)return;
  visualizer.width=w;visualizer.height=h;
  // Symmetrical spectrum: low frequencies near the middle, high at the edges.
  const half=Math.max(12,Math.min(budget.half,Math.floor(visualizer.clientWidth/30)));
  barLevels=new Array(half).fill(0);peakLevels=new Array(half).fill(0);peakHold=new Array(half).fill(0);
  const hzPerBin=audioContext.sampleRate/analyser.fftSize;
  const maxHz=Math.min(16000,audioContext.sampleRate*.45);
  bands=Array.from({length:half},(_,i)=>{
   const lo=55*Math.pow(maxHz/55,i/half),hi=55*Math.pow(maxHz/55,(i+1)/half);
   const from=Math.min(spectrum.length-1,Math.max(1,Math.floor(lo/hzPerBin)));
   const to=Math.min(spectrum.length,Math.max(from+1,Math.ceil(hi/hzPerBin)));
   return [from,to];
  });
  gradient=null;updateSpectrumGradient();
 }
 function drawVisualizer(t){
  visualFrame=0;
  if(!analyser||!visualMotion.matches||document.hidden||state.audio.paused||state.audio.ended||state.audio.error||state.audio.muted||state.audio.volume===0||audioContext.state!=='running'){refreshVisualizer();return;}
  if(t-visualLast>=effectBudget().visual){
   const dt=visualLast?Math.min(100,t-visualLast):33;
   visualLast=t;resizeVisualizer();updateSpectrumGradient();analyser.getByteFrequencyData(spectrum);
   const binHz=audioContext.sampleRate/analyser.fftSize;
   const bassFrom=Math.max(1,Math.floor(55/binHz)),bassTo=Math.min(spectrum.length,Math.max(bassFrom+1,Math.ceil(240/binHz)));
   let bass=0;for(let j=bassFrom;j<bassTo;j++)bass+=spectrum[j]*spectrum[j];
   const bassLevel=Math.sqrt(bass/(bassTo-bassFrom))/255;
   const lightTarget=Math.max(0,(bassLevel-.18)/.82)*.32;
   audioLight+=(lightTarget-audioLight)*(1-Math.exp(-dt/220));
   audioGlow.style.opacity=audioLight.toFixed(3);
   edgeGlow.style.opacity=(audioLight*.85).toFixed(3);
   document.querySelector('main').style.setProperty('--bass-pulse',(audioLight*.95).toFixed(3));
   const w=visualizer.width,h=visualizer.height,count=bands.length*2,step=w/count;
   vc.clearRect(0,0,w,h);
   for(let i=0;i<bands.length;i++){
    const [from,to]=bands[i];let sum=0;
    for(let j=from;j<to;j++)sum+=spectrum[j]*spectrum[j];
    const raw=Math.sqrt(sum/(to-from))/255;
    const target=Math.pow(Math.max(0,(raw-.12)/.88),1.65);
    const rate=1-Math.exp(-dt/(target>barLevels[i]?55:180));
    barLevels[i]+=(target-barLevels[i])*rate;
    if(barLevels[i]>=peakLevels[i]){peakLevels[i]=barLevels[i];peakHold[i]=t+220;}
    else if(t>peakHold[i])peakLevels[i]=Math.max(barLevels[i],peakLevels[i]-dt*.00055);
   }
   vc.fillStyle=gradient;
   for(let i=0;i<count;i++){
    const k=i<bands.length?bands.length-1-i:i-bands.length;
    const bh=Math.round(h*.98*barLevels[k]);
    if(bh<1)continue;
    const x=Math.floor(i*step)+1,bw=Math.max(1,Math.floor((i+1)*step)-x-1);
    vc.fillRect(x,h-bh,bw,bh);
   }
   vc.fillStyle='rgba(255,235,224,.48)';
   for(let i=0;i<count;i++){
    const k=i<bands.length?bands.length-1-i:i-bands.length,bh=Math.round(h*.98*barLevels[k]);
    if(bh<2)continue;
    const x=Math.floor(i*step)+1,bw=Math.max(1,Math.floor((i+1)*step)-x-1);
    vc.fillRect(x,h-bh,bw,1);
   }
   vc.fillStyle='rgba(255,248,231,.86)';
   for(let i=0;i<count;i++){
    const k=i<bands.length?bands.length-1-i:i-bands.length;
    const bh=Math.round(h*.98*barLevels[k]),ph=Math.round(h*.98*peakLevels[k]);
    if(ph<3||ph<=bh+1)continue;
    const x=Math.floor(i*step)+1,bw=Math.max(1,Math.floor((i+1)*step)-x-1);
    vc.fillRect(x,Math.max(0,h-ph-1),bw,1);
   }
   visualHasFrame=true;
  }
  visualFrame=requestAnimationFrame(drawVisualizer);
 }
 function refreshVisualizer(){
  if(!vc||!analyser||!visualMotion.matches||state.audio.ended||state.audio.error||state.audio.muted||state.audio.volume===0){stopVisualizer();return;}
  if(state.audio.paused||state.pausePending||!state.wantsPlay){
   freezeVisualizer();
   visualizer.hidden=!visualHasFrame;
   return;
  }
  if(document.hidden||audioContext.state!=='running'){stopVisualizer();return;}
  visualizer.hidden=false;
  if(!visualFrame)visualFrame=requestAnimationFrame(drawVisualizer);
 }
 async function prepareVisualizer(){
  if(visualStarting)return;
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context)return;
  visualStarting=true;
  try{
   if(!audioContext)audioContext=new Context();
   if(audioContext.state!=='running')await audioContext.resume();
   if(audioContext.state!=='running')return;
   if(!analyser){
    const meter=audioContext.createAnalyser();
    meter.fftSize=4096;meter.smoothingTimeConstant=.65;
    meter.minDecibels=-90;meter.maxDecibels=-25;
    const data=new Uint8Array(meter.frequencyBinCount);
    // Each deck feeds a gain stage; the analyser receives the same mixed audio as the listener.
    const source=audioContext.createMediaElementSource(state.audio);
    masterGain=audioContext.createGain();masterGain.gain.value=0;masterRamp=null;
    masterGain.connect(audioContext.destination);masterGain.connect(meter);
    const primaryGain=audioContext.createGain();primaryGain.gain.value=1;
    source.connect(primaryGain);primaryGain.connect(masterGain);
    deckGains.set(state.audio,primaryGain);
    analyser=meter;spectrum=data;
    try{
     const standby=decks.find(d=>d!==state.audio);
     const secondaryGain=audioContext.createGain();secondaryGain.gain.value=0;
     const secondarySource=audioContext.createMediaElementSource(standby);
     secondarySource.connect(secondaryGain);secondaryGain.connect(masterGain);
     deckGains.set(standby,secondaryGain);
    }catch{state.disableCrossfade();}
    audioContext.addEventListener('statechange',refreshVisualizer);
   }
   if(state.wantsPlay&&!state.pausePending)fadeMaster(1,.28);
   refreshVisualizer();
  }catch{/* Unsupported analysis must not prevent ordinary playback. */}
  finally{visualStarting=false;}
 }

 return {get audioContext(){return audioContext;},visualMotion,fadeMaster,freezeVisualizer,refreshVisualizer,prepareVisualizer};
}
