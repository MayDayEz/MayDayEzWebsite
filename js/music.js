import { BGM } from './config.js';
import { createVisualizer } from './visualizer.js';
import { initFavorites } from './favorites.js?v=20261216-2';

export function initMusic(){
 const el=id=>document.getElementById(id);
 let favorites=null;
 let audio=el('bgm-audio');
 const play=el('bgm-play'), mute=el('bgm-mute');
 const volume=el('bgm-volume'), volumeValue=el('bgm-volume-value');
 const entry=el('bgm-entry'), entryButton=el('bgm-enter'), profile=document.querySelector('main');
 // Local flag only. Read the existing visitor ID before registration runs.
 const welcomeKey='maydayez.hasEntered.v1';
 try{
  const returning=localStorage.getItem(welcomeKey)==='1'||/^[0-9a-f-]{36}$/i.test(localStorage.getItem('maydayez.uniqueVisitor.v1')||'');
  el('entry-welcome').hidden=!returning;
 }catch{/* Private browsing may prevent recognition. */}
 entryButton.addEventListener('click',()=>{try{localStorage.setItem(welcomeKey,'1');}catch{}});

 const root=document.documentElement;
 const closeEntry=()=>{
  if(!root.classList.contains('entry-pending')||root.classList.contains('entry-exiting'))return;
  const finish=()=>{
   if(entry.hidden)return;
   entry.hidden=true;
   root.classList.remove('entry-pending','entry-exiting');
   entry.classList.remove('is-exiting');
   profile.inert=false;
   profile.focus({preventScroll:true});
   favorites?.scheduleAutoOpen();
  };
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
  root.classList.add('entry-exiting');
  entry.classList.add('is-exiting');
  entry.addEventListener('animationend',function done(event){
   if(event.target!==entry||event.animationName!=='entry-veil-out')return;
   entry.removeEventListener('animationend',done);
   finish();
  });
  setTimeout(finish,950);
 };
 const openEntry=()=>{entry.hidden=false;profile.inert=true;entryButton.focus({preventScroll:true})};
 const seek=el('bgm-seek'), current=el('bgm-current'), duration=el('bgm-duration'), message=el('bgm-message');
 el('bgm-title').textContent=BGM.title;el('bgm-title').href=BGM.youtube;
 el('bgm-artist').textContent=BGM.artist;
 function setSongArt(card,youtube){
  const art=card.querySelector('.bgm-note');
  if(!art)return;
  art.querySelectorAll('img').forEach(img=>img.remove());
  let id;try{id=new URL(youtube).searchParams.get('v');}catch{return;}
  if(!/^[-\w]{11}$/.test(id||''))return;
  const image=document.createElement('img');image.alt='';image.loading='lazy';image.referrerPolicy='no-referrer';
  image.onerror=()=>image.remove();image.src='https://i.ytimg.com/vi/'+id+'/mqdefault.jpg';art.append(image);
 }
 setSongArt(play.closest('.bgm-player'),BGM.youtube);
 // Audio preferences belong to this browser, not the visitor database.
 const audioPrefsKey='maydayez.audioPreferences.v1';
 function loadAudioPreferences(){
  const defaults={volume:BGM.volume,muted:false};
  try{
   const saved=JSON.parse(localStorage.getItem(audioPrefsKey));
   if(!saved||typeof saved!=='object')return defaults;
   return {
    volume:typeof saved.volume==='number'&&Number.isFinite(saved.volume)&&saved.volume>=0&&saved.volume<=1?saved.volume:defaults.volume,
    muted:typeof saved.muted==='boolean'?saved.muted:defaults.muted
   };
  }catch{return defaults;}
 }
 function saveAudioPreferences(){
  try{localStorage.setItem(audioPrefsKey,JSON.stringify({volume:audio.volume,muted:audio.muted}));}catch{/* Storage may be disabled. */}
 }
 const audioPrefs=loadAudioPreferences();
 audio.volume=audioPrefs.volume;
 audio.muted=audioPrefs.muted;
 // The original element is the first deck; a second deck is prepared for overlap.
 const otherDeck=document.createElement('audio');
 otherDeck.preload='auto';otherDeck.loop=true;otherDeck.hidden=true;
 audio.after(otherDeck);
 const decks=[audio,otherDeck],deckGains=new Map();
 let crossfade=null,attemptedLoop=false,crossfadeTimer=0,crossfadeDisabled=false;
 const overlap=3;
 function gainAt(deck,value){
  const node=deckGains.get(deck);
  if(node&&visual.audioContext){const t=visual.audioContext.currentTime;node.gain.cancelScheduledValues(t);node.gain.setValueAtTime(value,t);}
 }
 function resetOverlap(){
  const pending=crossfade;crossfade=null;
  if(pending){
   gainAt(pending.from,1);gainAt(pending.to,0);
   pending.from.loop=true;pending.to.pause();
  }
  for(const deck of decks)if(deck!==audio){gainAt(deck,0);deck.pause();}
  gainAt(audio,1);audio.loop=true;attemptedLoop=false;
 }
 function finishOverlap(){
  const mix=crossfade;if(!mix||!mix.started)return;
  crossfade=null;audio=mix.to;audio.loop=true;
  gainAt(audio,1);gainAt(mix.from,0);
  mix.from.pause();mix.from.loop=true;
  attemptedLoop=false;sync();refreshVisualizer();
 }
 function checkOverlap(){
  if(!wantsPlay||audio.error||deckGains.size!==2||crossfadeDisabled||!visual.audioContext||visual.audioContext.state!=='running')return;
  if(crossfade){
   const mix=crossfade;
   if(mix.to.error||(mix.started&&mix.to.paused)){resetOverlap();attemptedLoop=true;return;}
   if(audio.ended||(mix.started&&audio.currentTime>=audio.duration-.035)){
    if(mix.started)finishOverlap();else{resetOverlap();if(wantsPlay){audio.currentTime=0;audio.play().catch(()=>{});}}
   }else if(audio.paused||audio.currentTime<mix.start-.5){resetOverlap();}
   return;
  }
  if(audio.paused||!validDuration()||audio.duration<overlap*3||audio.seeking)return;
  const remaining=audio.duration-audio.currentTime;
  if(remaining>overlap+.5){attemptedLoop=false;return;}
  if(attemptedLoop||remaining>overlap||remaining<.25)return;
  const next=decks.find(d=>d!==audio);
  if(!next||next.readyState<2||next.error)return;
  attemptedLoop=true;
  const mix={from:audio,to:next,start:audio.currentTime,started:false};
  crossfade=mix;
  gainAt(next,0);next.loop=true;next.volume=audio.volume;next.muted=audio.muted;
  try{next.currentTime=0;}catch{resetOverlap();attemptedLoop=true;return;}
  next.play().then(()=>{
   if(crossfade!==mix){if(audio!==next)next.pause();return;}
   const left=mix.from.duration-mix.from.currentTime;
   if(!wantsPlay||mix.from.paused||left<.12||left>overlap+.2||visual.audioContext.state!=='running'){
    resetOverlap();attemptedLoop=true;return;
   }
   const now=visual.audioContext.currentTime;
   const out=deckGains.get(mix.from).gain,inc=deckGains.get(mix.to).gain;
   // Equal-power overlap; the source clip also contains its own fades.
   try{
    out.cancelScheduledValues(now);inc.cancelScheduledValues(now);
    out.setValueAtTime(1,now);inc.setValueAtTime(0,now);
    // Discrete ramps can be cancelled safely if the listener seeks or pauses.
    for(let i=1;i<=24;i++){
     const p=i/24,t=now+left*p;
     out.linearRampToValueAtTime(Math.cos(p*Math.PI/2),t);
     inc.linearRampToValueAtTime(Math.sin(p*Math.PI/2),t);
    }
    mix.started=true;mix.from.loop=false;
   }catch{resetOverlap();attemptedLoop=true;}
  }).catch(()=>{if(crossfade===mix){resetOverlap();crossfadeDisabled=true;}});
 }
 function startOverlapTimer(){if(!crossfadeTimer)crossfadeTimer=setInterval(checkOverlap,80);}
 function stopOverlapTimer(){if(crossfadeTimer)clearInterval(crossfadeTimer);crossfadeTimer=0;resetOverlap();}
 function onActive(event,handler){for(const deck of decks)deck.addEventListener(event,e=>{if(deck===audio)handler(e);});}

 otherDeck.volume=audio.volume;otherDeck.muted=audio.muted;

 // Visualizer reads live deck and playback state through getters.
 let pausePending=false,pauseFadeTimer=0;
 const visual=createVisualizer({
  el,decks,deckGains,
  get audio(){return audio;},
  get wantsPlay(){return wantsPlay;},
  get pausePending(){return pausePending;},
  disableCrossfade(){crossfadeDisabled=true;}
 });
 const {visualMotion,fadeMaster,freezeVisualizer,refreshVisualizer,prepareVisualizer}=visual;
 function cancelPauseFade(){if(pauseFadeTimer)clearTimeout(pauseFadeTimer);pauseFadeTimer=0;pausePending=false;}
 function finishPause(){
  cancelPauseFade();if(wantsPlay)return;
  fadeMaster(0,0);stopOverlapTimer();audio.pause();sync();refreshVisualizer();
 }
 function pausePlayback(){
  ++playRequest;wantsPlay=false;message.textContent='';cancelPauseFade();
  pausePending=true;freezeVisualizer();sync();
  if(!audio.paused&&!audio.muted&&audio.volume>0&&fadeMaster(0,.22)){
   pauseFadeTimer=setTimeout(finishPause,235);
  }else finishPause();
 }

 for(const event of ['playing','pause','ended','error','volumechange'])onActive(event,refreshVisualizer);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&pausePending)finishPause();refreshVisualizer();});
 visualMotion.addEventListener('change',refreshVisualizer);
 let initialPosition=true, wantsPlay=false, playRequest=0;
 const format=t=>{const n=Math.floor(Math.max(0,Number.isFinite(t)?t:0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')};
 const validDuration=()=>Number.isFinite(audio.duration)&&audio.duration>0;
 function sync(){
  const playing=wantsPlay&&!audio.paused&&!audio.ended&&!audio.error;
  play.dataset.playing=String(playing);play.title=playing?'Pause':'Play';play.setAttribute('aria-label',play.title);
  mute.setAttribute('aria-pressed',String(audio.muted));mute.title=audio.muted?'Unmute':'Mute';mute.setAttribute('aria-label',mute.title);
  const level=Math.round(audio.volume*100);
  volume.value=String(level);volumeValue.textContent=level+'%';volume.style.setProperty('--progress',level+'%');volume.setAttribute('aria-valuetext',level+' percent');
  const valid=validDuration()&&!audio.error, total=valid?audio.duration:0;
  seek.disabled=!valid;seek.max=String(total);seek.value=String(valid?Math.min(total,audio.currentTime):0);
  seek.style.setProperty('--progress',(total?Math.min(100,audio.currentTime/total*100):0)+'%');
  current.textContent=format(audio.currentTime);duration.textContent=valid?format(total):'--:--';
  seek.setAttribute('aria-valuetext',current.textContent+' / '+duration.textContent);
 }
 function initializePosition(){
  if(!initialPosition||!validDuration())return;
  initialPosition=false;
  audio.currentTime=BGM.hookStart<audio.duration?Math.max(0,BGM.hookStart):0;
 }
 async function startPlayback(){
  const request=++playRequest;cancelPauseFade();wantsPlay=true;message.textContent='';
  if(audio.error)audio.load();
  initializePosition();
  try{const playback=audio.play();void prepareVisualizer();await playback;if(request===playRequest&&wantsPlay){message.textContent='';startOverlapTimer();refreshVisualizer();closeEntry();}}
  catch(error){if(request===playRequest&&wantsPlay){wantsPlay=false;message.textContent=error.name==='NotAllowedError'?'Press Play to start music':'BGM unavailable';}}
  sync();
 }
 onActive('loadedmetadata',()=>{initializePosition();sync();});
 for(const event of ['durationchange','timeupdate','seeking','seeked','play','pause','ended','volumechange'])onActive(event,sync);
 onActive('timeupdate',checkOverlap);
 onActive('ended',()=>{
  if(crossfade?.started){finishOverlap();return;}
  if(wantsPlay){resetOverlap();audio.currentTime=0;audio.play().catch(()=>{});}
 });
 onActive('seeking',()=>{if(crossfade)resetOverlap();});
 onActive('playing',()=>{if(!wantsPlay){audio.pause();return;}message.textContent='';startOverlapTimer();sync();});
 onActive('pause',()=>{if(!audio.paused)return;if(!audio.ended&&!crossfade?.started){wantsPlay=false;stopOverlapTimer();sync();}else if(!wantsPlay)stopOverlapTimer();});
 onActive('error',()=>{++playRequest;wantsPlay=false;stopOverlapTimer();message.textContent='BGM unavailable — missing or unsupported audio';sync();});
 play.addEventListener('click',()=>{
  if(favorites?.active){favorites.stopForMain();void startPlayback();return;}
  if(wantsPlay)pausePlayback();else startPlayback();
 });
 const volumeControl=el('bgm-volume-control');
 const touchVolume=matchMedia('(hover: none), (pointer: coarse)');
 mute.addEventListener('click',()=>{
  audio.muted=!audio.muted;for(const deck of decks)if(deck!==audio)deck.muted=audio.muted;
  favorites?.updateVolume();
  if(touchVolume.matches)volumeControl.dataset.open='true';
  saveAudioPreferences();sync();
 });
 document.addEventListener('pointerdown',event=>{
  if(!volumeControl.contains(event.target)){
   delete volumeControl.dataset.open;
   if(volumeControl.contains(document.activeElement))document.activeElement.blur();
  }
 });
 volumeControl.addEventListener('keydown',event=>{
  if(event.key==='Escape'){
   delete volumeControl.dataset.open;
   if(volumeControl.contains(document.activeElement))document.activeElement.blur();
  }
 });
 volume.addEventListener('input',()=>{audio.volume=Number(volume.value)/100;if(audio.volume>0&&audio.muted)audio.muted=false;for(const deck of decks)if(deck!==audio){deck.volume=audio.volume;deck.muted=audio.muted;}favorites?.updateVolume();saveAudioPreferences();sync();});
 // Every new page load requires one explicit gesture. Start audio within that gesture.
 el('bgm-enter').addEventListener('click',()=>{
  if(!root.classList.contains('entry-pending')||root.classList.contains('entry-exiting'))return;
  closeEntry();
  if(BGM.url.trim())startPlayback();
 });
 entry.addEventListener('keydown',event=>{if(event.key==='Tab'){event.preventDefault();entryButton.focus({preventScroll:true});}});
 openEntry();
 seek.addEventListener('input',()=>{if(validDuration()){initialPosition=false;resetOverlap();audio.currentTime=Number(seek.value);sync();}});
 if(!BGM.url.trim()){
  play.disabled=true;mute.disabled=true;volume.disabled=true;
  message.textContent='Audio source not set · Open song on YouTube';
  sync();return;
 }

 const suspendBGM=()=>{
  ++playRequest;wantsPlay=false;cancelPauseFade();freezeVisualizer();
  fadeMaster(0,0);stopOverlapTimer();audio.pause();sync();refreshVisualizer();
 };
 favorites=initFavorites({
  el,play,mute,volume,root,touchVolume,onActive,format,setSongArt,startPlayback,suspendBGM,
  get audio(){return audio;},get wantsPlay(){return wantsPlay;}
 });
 audio.src=BGM.url;otherDeck.src=BGM.url;
 // Native looping remains available when overlap playback is unsupported.
 if(audio.readyState>=1)initializePosition();
 sync();
}
