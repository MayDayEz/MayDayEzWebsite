// Favorite clips are independent of the main BGM source.
export function initFavorites(state){
 const {el,play,mute,volume,root,touchVolume,onActive,format,setSongArt,startPlayback}=state;
 // Preview playback is independent of the active BGM deck. Never replace BGM.url.
 const favoriteDialog=el('favorite-dialog'),favoriteList=el('favorite-list'),favoriteStatus=el('favorite-status');
 const preview=new Audio();preview.preload='none';preview.loop=false;
 let favoriteRows=[],favoritesLoaded=false,favoritesLoading=false,previewRow=null,previewRevision=0,resumeBGM=false,previewSession=false;
 const favoriteDeck=el('favorite-deck');
 let deckExpanded=false,deckReady=false,deckTimer=0;

 const flowViewport=el('favorite-scroll'),flowControls=el('favorite-snap-controls'),flowPrev=el('favorite-snap-prev'),flowNext=el('favorite-snap-next'),flowRange=el('favorite-snap-range');
 const flowPrevEdge=el('favorite-flow-prev'),flowNextEdge=el('favorite-flow-next');
 const flowPeek=66; // 52px of adjacent card plus 14px separation.
 let flowIndex=0,flowMoving=false,flowTimer=0;
 function flowMax(){return Math.max(0,favoriteRows.length-1);}
 function updateFlowControls(){
  const count=favoriteRows.length;flowIndex=Math.max(0,Math.min(flowIndex,flowMax()));
  flowControls.hidden=!deckExpanded||count<2;
  flowRange.textContent=String(count?flowIndex+1:0).padStart(2,'0')+' / '+String(count).padStart(2,'0');
  flowPrev.disabled=flowIndex===0;flowNext.disabled=flowIndex===flowMax();
  const prev=favoriteRows[flowIndex-1],next=favoriteRows[flowIndex+1];
  flowPrevEdge.hidden=!deckExpanded||!prev;flowNextEdge.hidden=!deckExpanded||!next;
  flowPrevEdge.querySelector('span').textContent=prev?prev.song.title:'';
  flowNextEdge.querySelector('span').textContent=next?next.song.title:'';
  flowPrevEdge.setAttribute('aria-label',prev?'Select previous song: '+prev.song.title:'Previous song');
  flowNextEdge.setAttribute('aria-label',next?'Select next song: '+next.song.title:'Next song');
  favoriteRows.forEach((row,i)=>{
   const d=i-flowIndex;
   row.node.dataset.flow=d===0?'active':d===-1?'prev':d===1?'next':'hidden';
   row.node.style.setProperty('--carousel-distance',String(Math.max(-2,Math.min(2,d))));
   row.node.inert=!deckExpanded||d!==0;
  });
 }
 function resetFlow(){
  clearTimeout(flowTimer);flowTimer=0;flowMoving=false;flowIndex=0;
 }
 function moveFlow(direction){
  if(!deckExpanded||flowMoving||!deckReady)return;
  const target=Math.max(0,Math.min(flowMax(),flowIndex+direction));
  if(target===flowIndex)return;
  flowMoving=true;
  if(previewRow||previewSession)stopPreview();
  flowIndex=target;updateFlowControls();
  const finish=()=>{flowMoving=false;flowTimer=0;};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();
  else flowTimer=setTimeout(finish,360);
 }
 flowViewport.addEventListener('wheel',event=>{
  if(!deckExpanded||flowMax()===0||event.ctrlKey||Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;
  event.preventDefault();if(Math.abs(event.deltaY)>1)moveFlow(Math.sign(event.deltaY));
 },{passive:false});
 flowPrev.addEventListener('click',()=>moveFlow(-1));
 flowNext.addEventListener('click',()=>moveFlow(1));
 flowPrevEdge.addEventListener('click',()=>{moveFlow(-1);if(flowPrevEdge.hidden)flowNext.focus({preventScroll:true});});
 flowNextEdge.addEventListener('click',()=>{moveFlow(1);if(flowNextEdge.hidden)flowPrev.focus({preventScroll:true});});
 favoriteDialog.addEventListener('keydown',event=>{
  if(!deckExpanded||event.target.closest('input,button,a')||!['ArrowUp','ArrowDown'].includes(event.key))return;
  event.preventDefault();moveFlow(event.key==='ArrowUp'?-1:1);
 });
 function refreshDeckHint(){
  el('favorite-hint').textContent='Scroll to browse · Play a song to listen.';
 }
 function updateDeckCards(){
  favoriteDeck.dataset.hasSongs=String(favoriteRows.length>0);
  updateFlowControls();
 }
 function setDeckExpanded(expanded){
  clearTimeout(deckTimer);deckTimer=0;deckReady=false;
  if(!expanded){resetFlow();if(previewRow||previewSession)stopPreview();favoriteDialog.scrollTop=0;}
  deckExpanded=expanded;
  favoriteDeck.classList.toggle('is-expanded',expanded);
  updateDeckCards();refreshDeckHint();
  if(expanded){
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){deckReady=true;}
   else deckTimer=setTimeout(()=>{deckTimer=0;deckReady=deckExpanded&&favoriteDialog.open;},380);
  }
  queueFavoritePosition();
 }

 // Clone the live BGM markup, retaining shared classes, SVGs and accessibility.
 // Snapshot before cloning any favorite; all per-card IDs are rewritten.
 const favoriteTemplate=play.closest('.bgm-player').cloneNode(true);
 favoriteTemplate.querySelectorAll('audio').forEach(node=>node.remove());
 function favoriteTime(row){
  const active=row===previewRow,total=active&&Number.isFinite(preview.duration)?preview.duration:row.duration;
  const valid=Number.isFinite(total)&&total>0;
  const position=Math.max(0,Math.min(valid?total:0,active?preview.currentTime:row.position));
  row.seek.disabled=!row.available||!valid||!active;row.seek.max=String(valid?total:0);row.seek.value=String(position);
  row.seek.style.setProperty('--progress',(valid?position/total*100:0)+'%');
  row.current.textContent=format(position);row.total.textContent=valid?format(total):'--:--';
  row.seek.setAttribute('aria-valuetext',row.current.textContent+' / '+row.total.textContent);
 }
 function updateFavoriteVolume(){
  const level=Math.round(state.audio.volume*100);
  for(const row of favoriteRows){
   row.mute.setAttribute('aria-pressed',String(state.audio.muted));row.mute.title=state.audio.muted?'Unmute':'Mute';row.mute.setAttribute('aria-label',row.mute.title);
   row.volume.value=String(level);row.volumeValue.textContent=level+'%';row.volume.style.setProperty('--progress',level+'%');row.volume.setAttribute('aria-valuetext',level+' percent');
  }
  if(previewRow){preview.volume=state.audio.volume;preview.muted=state.audio.muted;}
 }
 function updateFavoriteRows(){
  for(const row of favoriteRows){
   const active=row===previewRow;
   row.node.classList.toggle('is-previewing',active);
   row.button.dataset.playing=String(active);
   row.button.title=active?'Stop':'Play';
   row.button.setAttribute('aria-label',(active?'Stop ':'Play ')+row.song.title);
   favoriteTime(row);
  }
  updateFavoriteVolume();
 }
 function suspendForPreview(){
  if(previewSession)return;
  previewSession=true;resumeBGM=state.wantsPlay;
  state.suspendBGM();
 }
 function stopPreview(resume=true){
  ++previewRevision;
  const row=previewRow;
  if(row)row.position=0;
  previewRow=null;
  preview.pause();preview.removeAttribute('src');preview.load();
  updateFavoriteRows();favoriteStatus.textContent='';
  if(resume&&previewSession){
   const shouldResume=resumeBGM;resumeBGM=false;previewSession=false;
   if(shouldResume)void startPlayback();
  }
 }
 async function playPreview(row){
  if(!favoriteDialog.open||!deckExpanded||!deckReady||flowMoving||row.node.inert||!row.available)return;
  if(previewRow===row){stopPreview();return;}
  row.message.textContent='';
  stopPreview(false);
  suspendForPreview();
  const version=++previewRevision;previewRow=row;row.position=0;
  preview.volume=state.audio.volume;preview.muted=state.audio.muted;
  preview.src=row.url;updateFavoriteRows();favoriteStatus.textContent='';
  try{
   await preview.play();
   if(version!==previewRevision||!favoriteDialog.open)return;
   updateFavoriteRows();
  }catch{
   if(version!==previewRevision)return;
   stopPreview();row.message.textContent='Preview unavailable. Try again.';
  }
 }
 preview.addEventListener('loadedmetadata',()=>{if(previewRow){previewRow.duration=preview.duration;favoriteTime(previewRow);}});
 for(const event of ['timeupdate','durationchange','seeked'])preview.addEventListener(event,()=>{if(previewRow)favoriteTime(previewRow);});
 preview.addEventListener('ended',()=>{if(previewRow)stopPreview();});
 preview.addEventListener('error',()=>{if(previewRow&&preview.error){const row=previewRow;stopPreview();row.message.textContent='Preview unavailable.';}});
 function makeFavorite(song){
  if(!song||typeof song.title!=='string'||typeof song.artist!=='string'||typeof song.file!=='string'||!song.file.endsWith('.mp3')||/[\\/]/.test(song.file))return;
  let link;try{link=new URL(song.youtube);}catch{return;}
  if(link.protocol!=='https:'||link.hostname!=='www.youtube.com'||link.pathname!=='/watch'||!/^[-\w]{11}$/.test(link.searchParams.get('v')||''))return;
  const url=new URL('./music/'+encodeURIComponent(song.file),location.href).href;
  const node=favoriteTemplate.cloneNode(true),prefix='favorite-'+(favoriteRows.length+1)+'-';
  for(const child of node.querySelectorAll('[id]'))child.id=prefix+child.id;
  for(const child of node.querySelectorAll('[for]'))child.setAttribute('for',prefix+child.getAttribute('for'));
  const get=id=>node.querySelector('#'+prefix+id);
  node.classList.add('favorite-card');node.setAttribute('aria-label','Preview: '+song.title);
  for(const key of ['--tilt-x','--tilt-y','--light-x','--light-y'])node.style.removeProperty(key);
  const title=get('bgm-title');title.textContent=song.title;title.href=link.href;
  get('bgm-artist').textContent=song.artist;
  setSongArt(node,link.href);
  const row={song,node,url,available:false,duration:NaN,position:0,button:get('bgm-play'),mute:get('bgm-mute'),volume:get('bgm-volume'),volumeValue:get('bgm-volume-value'),control:get('bgm-volume-control'),seek:get('bgm-seek'),current:get('bgm-current'),total:get('bgm-duration'),message:get('bgm-message')};
  row.button.disabled=true;row.button.dataset.playing='false';row.message.textContent='';
  row.button.querySelector('.pause-icon path').setAttribute('d','M6 6h12v12H6z');
  row.button.querySelector('.pause-icon path').setAttribute('fill','currentColor');
  row.button.querySelector('.pause-icon path').setAttribute('stroke','none');
  row.button.addEventListener('click',()=>{void playPreview(row);});
  delete row.control.dataset.open;
  favoriteRows.push(row);favoriteList.append(node);updateDeckCards();updateFavoriteRows();
  row.seek.addEventListener('input',()=>{
   if(!row.available||!Number.isFinite(row.duration))return;
   if(previewRow===row){row.position=Number(row.seek.value);preview.currentTime=row.position;}
   favoriteTime(row);
  });
  row.mute.addEventListener('click',()=>{
   mute.click();if(touchVolume.matches)row.control.dataset.open='true';updateFavoriteVolume();
  });
  row.volume.addEventListener('input',()=>{
   volume.value=row.volume.value;volume.dispatchEvent(new Event('input',{bubbles:true}));updateFavoriteVolume();
  });
  row.control.addEventListener('keydown',event=>{if(event.key==='Escape'){delete row.control.dataset.open;document.activeElement?.blur();}});
  return row;
 }
 async function checkFavoriteFile(row){
  try{
   const response=await fetch(row.url,{method:'HEAD',cache:'no-store'});
   row.available=response.ok&&!/text\/html/i.test(response.headers.get('content-type')||'');
  }catch{row.available=false;}
  row.button.disabled=!row.available;row.message.textContent=row.available?'':'Preview unavailable';
  if(row.available&&!Number.isFinite(row.duration)){
   // Metadata only; no new playback deck is connected to the output.
   const probe=new Audio();probe.preload='metadata';
   await new Promise(resolve=>{
    let timer;
    const done=()=>{clearTimeout(timer);probe.onloadedmetadata=null;probe.onerror=null;probe.removeAttribute('src');probe.load();resolve();};
    probe.onloadedmetadata=()=>{if(Number.isFinite(probe.duration))row.duration=probe.duration;favoriteTime(row);done();};
    probe.onerror=done;timer=setTimeout(done,8000);probe.src=row.url;
   });
  }
  favoriteTime(row);
 }
 async function loadFavorites(){
  if(favoritesLoading)return;
  favoritesLoading=true;
  try{
   if(!favoritesLoaded){
    favoriteStatus.textContent='Loading favorite songs…';
    const response=await fetch('./music/favorites.json',{cache:'no-store'});if(!response.ok)throw Error('Unavailable');
    const list=await response.json();if(!Array.isArray(list))throw Error('Invalid favorites');
    favoriteList.replaceChildren();favoriteRows=[];updateDeckCards();for(const song of list)makeFavorite(song);favoritesLoaded=true;el('favorite-count').textContent=String(favoriteRows.length).padStart(2,'0')+(favoriteRows.length===1?' song':' songs');
   }
   queueFavoritePosition();
   await Promise.all(favoriteRows.map(checkFavoriteFile));
   if(favoriteDialog.open&&!previewRow)favoriteStatus.textContent=favoriteRows.length?'':'No songs yet.';
  }catch{if(favoriteDialog.open)favoriteStatus.textContent='Favorite songs unavailable. Please try again.';}
  finally{favoritesLoading=false;}
 }
 const favoriteWide=matchMedia('(min-width: 1440px)');
 const favoriteToggle=el('favorite-open'),musicAnchor=play.closest('.bgm-anchor'),mainPlayer=play.closest('.bgm-player');
 let favoriteLayoutFrame=0;
 function positionFavoriteCards(){
  favoriteLayoutFrame=0;
  if(!favoriteDialog.open)return;
  const width=mainPlayer.offsetWidth,height=mainPlayer.offsetHeight;
  if(!width||!height)return;
  favoriteDialog.style.setProperty('--favorite-card-width',width+'px');
  favoriteDialog.style.setProperty('--favorite-card-height',height+'px');
  if(favoriteDialog.matches(':modal'))return;
  // Use the untransformed anchor, not the hovering/tilting card's rectangle.
  const anchor=musicAnchor.getBoundingClientRect(),toggle=favoriteToggle.getBoundingClientRect();
  const left=Math.max(8,toggle.left-10-width-12);
  const headerHeight=favoriteDeck.offsetTop+8+(deckExpanded?flowPeek:0);
  const viewportHeight=document.documentElement.clientHeight;
  const maxTop=Math.max(12,viewportHeight-headerHeight-height-flowPeek-66);
  const top=Math.max(12,Math.min(maxTop,anchor.top-headerHeight));
  favoriteDialog.style.setProperty('--favorite-left',left+'px');
  favoriteDialog.style.setProperty('--favorite-top',top+'px');
 }
 function queueFavoritePosition(){if(favoriteDialog.open&&!favoriteLayoutFrame)favoriteLayoutFrame=requestAnimationFrame(positionFavoriteCards);}
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(queueFavoritePosition);
  observer.observe(musicAnchor);observer.observe(mainPlayer);observer.observe(favoriteDialog.querySelector('.favorite-header'));observer.observe(favoriteDialog.querySelector('.favorite-subtitle'));
 }
 window.addEventListener('resize',queueFavoritePosition,{passive:true});
 window.addEventListener('scroll',queueFavoritePosition,{passive:true});
 function syncFavoriteToggle(){
  favoriteToggle.setAttribute('aria-expanded',String(favoriteDialog.open));
 }
 function openFavorites(automatic=false){
  if(favoriteDialog.open||root.classList.contains('entry-pending'))return;
  const priorFocus=document.activeElement;
  if(favoriteWide.matches){
   favoriteDialog.show();
   // An automatically opened side panel should not steal keyboard focus.
   if(automatic&&priorFocus instanceof HTMLElement&&priorFocus.isConnected)priorFocus.focus({preventScroll:true});
  }else favoriteDialog.showModal();
  setDeckExpanded(true);syncFavoriteToggle();positionFavoriteCards();void loadFavorites();
 }
 function closeFavorites(){
  setDeckExpanded(false);
  if(favoriteDialog.open)favoriteDialog.close();
  if(previewRow||previewSession)stopPreview();
  syncFavoriteToggle();
 }
 function syncFavoriteLayout(){
  // Responsive changes never open a previously closed collection.
  if(!favoriteDialog.open)return;
  if(favoriteWide.matches===favoriteDialog.matches(':modal')){
   stopPreview();favoriteDialog.close();openFavorites();
  }else queueFavoritePosition();
 }
 // Wait for the entry overlay to finish, independent of audio playback.
 // The direct entry callback and observer both feed this idempotent scheduler.
 const AUTO_OPEN_DELAY_MS=1000;
 let autoOpenTimer=0,autoOpenPending=false,autoOpenConsumed=false;
 function cancelAutoOpen(){
  autoOpenConsumed=true;clearTimeout(autoOpenTimer);autoOpenTimer=0;autoOpenPending=false;
 }
 function tryAutoOpen(){
  if(autoOpenConsumed||!autoOpenPending||document.hidden||root.classList.contains('entry-pending'))return;
  autoOpenConsumed=true;autoOpenPending=false;
  if(!favoriteDialog.open)openFavorites(true);
 }
 function scheduleAutoOpen(){
  if(autoOpenConsumed||autoOpenTimer||autoOpenPending||root.classList.contains('entry-pending'))return;
  autoOpenTimer=setTimeout(()=>{autoOpenTimer=0;autoOpenPending=true;tryAutoOpen();},AUTO_OPEN_DELAY_MS);
 }
 const entryObserver=new MutationObserver(()=>{scheduleAutoOpen();tryAutoOpen();});
 entryObserver.observe(root,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',()=>{scheduleAutoOpen();tryAutoOpen();});
 scheduleAutoOpen();
 favoriteToggle.addEventListener('click',()=>{cancelAutoOpen();if(favoriteDialog.open)closeFavorites();else openFavorites();});
 el('favorite-close').addEventListener('click',()=>{cancelAutoOpen();closeFavorites();});
 favoriteDialog.addEventListener('click',event=>{if(favoriteDialog.matches(':modal')&&event.target===favoriteDialog){const r=favoriteDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeFavorites();}});
 favoriteDialog.addEventListener('close',()=>{if(favoriteDialog.open)return;setDeckExpanded(false);if(previewRow||previewSession)stopPreview();syncFavoriteToggle();favoriteToggle.focus({preventScroll:true});});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&favoriteDialog.open&&!event.defaultPrevented){event.preventDefault();closeFavorites();}});
 document.addEventListener('pointerdown',event=>{for(const row of favoriteRows)if(!row.control.contains(event.target))delete row.control.dataset.open;});
 onActive('volumechange',updateFavoriteVolume);
 favoriteWide.addEventListener('change',syncFavoriteLayout);
 refreshDeckHint();syncFavoriteToggle();
 window.addEventListener('pagehide',()=>{cancelAutoOpen();entryObserver.disconnect();if(previewRow||previewSession)stopPreview(false);});


 return {
  scheduleAutoOpen,
  get active(){return previewSession;},
  stopForMain(){stopPreview(false);previewSession=false;resumeBGM=false;},
  updateVolume:updateFavoriteVolume
 };
}
