import { DISCORD_USER_ID } from './config.js';

export function initDiscord(){
 const userId=DISCORD_USER_ID;
 const endpoint='https://api.lanyard.rest/v1/users/'+userId;
 const el=id=>document.getElementById(id);
 const avatar=el('discord-avatar'), dot=el('discord-dot');
 const status=el('discord-status');
 // Reuse the live Discord state; no second presence request or external icon.
 const favicon=document.createElement('canvas');favicon.width=32;favicon.height=32;
 const iconCtx=favicon.getContext('2d'),iconLink=document.createElement('link');
 iconLink.rel='icon';iconLink.type='image/png';iconLink.sizes='32x32';
 document.head.appendChild(iconLink);
 const colors={online:'#23a55a',idle:'#f0b232',dnd:'#f23f43',offline:'#8790a0',unknown:'#8790a0'};
 let previousIcon='';
 function updateIcon(){
  if(!iconCtx)return;
  const state=dot.dataset.status||'unknown';
  if(previousIcon===state)return;
  previousIcon=state;
  iconCtx.clearRect(0,0,32,32);
  iconCtx.fillStyle='#211638';iconCtx.fillRect(3,1,26,30);iconCtx.fillRect(1,3,30,26);
  iconCtx.fillStyle='#c6a2ff';
  iconCtx.fillRect(7,7,4,18);iconCtx.fillRect(21,7,4,18);
  iconCtx.fillRect(11,9,3,5);iconCtx.fillRect(18,9,3,5);iconCtx.fillRect(14,12,4,5);
  iconCtx.fillStyle='#211638';iconCtx.fillRect(20,20,12,12);
  iconCtx.fillStyle=colors[state]||colors.unknown;iconCtx.fillRect(23,22,6,9);iconCtx.fillRect(22,23,9,6);
  iconLink.href=favicon.toDataURL('image/png');
 }
 new MutationObserver(updateIcon).observe(dot,{attributes:true,attributeFilter:['data-status']});
 updateIcon();

 const statusNames={online:'Online',idle:'Idle',dnd:'Do Not Disturb',offline:'Offline'};
 let socket=null,heartbeat=null,retry=null,lastData=0,revision=0,polling=false,avatarUrl='';
 function render(data){
  if(!data||String(data.discord_user?.id)!==userId)return false;
  lastData=Date.now();revision++;
  const u=data.discord_user,s=data.discord_status in statusNames?data.discord_status:'unknown';
  status.textContent=statusNames[s]||'Status unavailable';status.dataset.status=s;dot.dataset.status=s;dot.hidden=false;
  let url;
  if(u.avatar&&/^[\w-]+$/.test(u.avatar))url='https://cdn.discordapp.com/avatars/'+userId+'/'+u.avatar+(u.avatar.startsWith('a_')?'.gif':'.png')+'?size=256';
  else{const i=u.discriminator&&u.discriminator!=='0'?Number(u.discriminator)%5:Number((BigInt(userId)>>22n)%6n);url='https://cdn.discordapp.com/embed/avatars/'+i+'.png'}
  if(url!==avatarUrl){avatarUrl=url;avatar.onload=()=>{avatar.hidden=false};avatar.onerror=()=>{avatar.hidden=true};avatar.src=url;}
  return true;
 }
 function unavailable(message){
  status.textContent=message;status.dataset.status='unknown';dot.dataset.status='unknown';dot.hidden=true;
 }
 async function poll(){
  // Reconcile with REST even while the WebSocket is connected.
  if(polling||navigator.onLine===false)return;polling=true;const version=revision;
  try{
   const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(10000)});
   const result=await response.json();
   // Do not overwrite a newer WebSocket update with an in-flight response.
   if(revision!==version)return;
   if(result.success&&render(result.data))return;
   if(result.error?.code==='user_not_monitored')unavailable('Not connected');
   else if(!lastData||Date.now()-lastData>60000)unavailable('Status unavailable');
  }catch{if(revision===version&&(!lastData||Date.now()-lastData>60000))unavailable('Status unavailable');}
  finally{polling=false;}
 }
 function connect(){
  if(socket)return;
  try{socket=new WebSocket('wss://api.lanyard.rest/socket')}catch{schedule();return;}
  const ws=socket;let initialized=false;
  const timeout=setTimeout(()=>{if(!initialized)ws.close()},15000);
  ws.onmessage=event=>{
   try{
    const msg=JSON.parse(event.data);
    if(msg.op===1){
     clearInterval(heartbeat);const interval=Number(msg.d?.heartbeat_interval);
     if(!Number.isFinite(interval)||interval<1000){ws.close();return;}
     ws.send(JSON.stringify({op:2,d:{subscribe_to_id:userId}}));
     heartbeat=setInterval(()=>{if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({op:3}))},interval);
    }else if(msg.op===0&&(msg.t==='INIT_STATE'||msg.t==='PRESENCE_UPDATE')){
     if(render(msg.d)){initialized=true;clearTimeout(timeout);}
    }
   }catch{/* Ignore malformed payloads; REST fallback remains available. */}
  };
  ws.onerror=()=>ws.close();
  ws.onclose=()=>{clearTimeout(timeout);clearInterval(heartbeat);if(socket===ws)socket=null;poll();schedule();};
 }
 function schedule(){clearTimeout(retry);retry=setTimeout(connect,15000);}
 poll();connect();setInterval(poll,15000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){poll();connect();}});
 window.addEventListener('focus',()=>{poll();connect();});
 window.addEventListener('online',()=>{poll();connect();});
}
