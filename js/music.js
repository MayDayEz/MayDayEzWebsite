let started=false;
export function startBgm(){
 if(started)return;started=true;
 const el=id=>document.getElementById(id);
 const play=el('music-play'),mute=el('music-mute'),seek=el('music-seek'),vol=el('music-volume'),level=el('music-level'),status=el('music-status');
 const src=new URL('../'+encodeURIComponent('เพลงรักเพลงแรก - LANDOKMAI.mp3'),import.meta.url).href;
 const decks=[new Audio(src),new Audio(src)],key='maydayez.audioPreferences.v1',fade=3;
 let active=0,volume=.05,muted=false,playing=false,mix=null,token=0;
 try{const p=JSON.parse(localStorage.getItem(key)||'{}');if(typeof p.volume==='number'&&Number.isFinite(p.volume))volume=Math.max(0,Math.min(1,p.volume));muted=p.muted===true;}catch{}
 for(const a of decks){a.preload='auto';a.volume=0;a.muted=muted;}
 const current=()=>decks[active],other=()=>decks[1-active];
 function save(){try{localStorage.setItem(key,JSON.stringify({volume,muted}));}catch{}}
 function gain(t=0){current().volume=volume*Math.cos(t*Math.PI/2);other().volume=volume*Math.sin(t*Math.PI/2);decks.forEach(a=>a.muted=muted);}
 function cancelMix(){token++;mix=null;other().pause();other().loop=false;other().currentTime=0;current().loop=true;gain();}
 function fmt(t){return Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00';}
 function ui(){const a=current();play.textContent=playing?'Pause':'Play';mute.textContent=muted?'Unmute':'Mute';mute.setAttribute('aria-pressed',String(muted));vol.value=String(Math.round(volume*100));level.textContent=vol.value+'%';seek.disabled=!Number.isFinite(a.duration);seek.max=String(a.duration||1);seek.value=String(a.currentTime);el('music-time').textContent=fmt(a.currentTime);el('music-duration').textContent=fmt(a.duration);}
 function pause(){playing=false;cancelMix();current().pause();ui();}
 async function resume(){playing=true;current().loop=true;gain();ui();const id=++token;try{await current().play();if(id!==token&&!playing)current().pause();else status.textContent='';}catch{if(id===token){playing=false;status.textContent='Playback unavailable. Press Play to retry.';ui();}}}
 function tick(){
  const a=current(),b=other();
  if(playing&&mix&&mix.ready){const t=Math.min(1,Math.max(0,b.currentTime/fade));gain(t);if(t>=1){a.pause();a.currentTime=0;a.loop=false;active=1-active;mix=null;current().loop=true;gain();}}
  else if(playing&&!mix&&!a.paused&&Number.isFinite(a.duration)&&a.duration>fade*2&&a.duration-a.currentTime<=fade){
   const id=++token;mix={ready:false};b.currentTime=0;b.volume=0;b.play().then(()=>{if(id!==token){if(b!==current())b.pause();return;}mix.ready=true;a.loop=false;}).catch(()=>{if(id===token)cancelMix();});
  }
  ui();
 }
 play.addEventListener('click',()=>playing?pause():resume());
 mute.addEventListener('click',()=>{muted=!muted;decks.forEach(a=>a.muted=muted);save();ui();});
 vol.addEventListener('input',()=>{volume=Number(vol.value)/100;gain(mix?.ready?Math.min(1,other().currentTime/fade):0);save();ui();});
 seek.addEventListener('input',()=>{const t=Number(seek.value);cancelMix();current().currentTime=t;ui();});
 decks.forEach(a=>a.addEventListener('loadedmetadata',ui));
 const timer=setInterval(tick,100);
 window.addEventListener('pagehide',e=>{if(!e.persisted){clearInterval(timer);pause();}});
 ui();resume();
}
