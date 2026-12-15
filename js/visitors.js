import { VISITOR_API_BASE, VISITOR_API_KEY } from './config.js';

export function initVisitors(){
 const base=VISITOR_API_BASE;
 const headers={apikey:VISITOR_API_KEY};
 const node=document.getElementById('visitor-count');
 const storageKey='maydayez.uniqueVisitor.v1';
 const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
 function visitorId(){
  try{
   let id=localStorage.getItem(storageKey);
   if(!uuidPattern.test(id||'')){
    id=crypto.randomUUID();
    localStorage.setItem(storageKey,id);
    id=localStorage.getItem(storageKey);
   }
   return uuidPattern.test(id||'')?id:null;
  }catch{return null;}
 }
 async function update(){
  const id=visitorId();
  if(id){
   try{
    const result=await fetch(base+'site_visitors',{method:'POST',headers:{...headers,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({visitor_id:id}),signal:AbortSignal.timeout(10000)});
    if(!result.ok){
     const error=await result.json().catch(()=>null);
     if(result.status!==409||error?.code!=='23505')console.warn('Visitor registration unavailable');
    }
   }catch{/* Still attempt to display the total. */}
  }
  try{
   const result=await fetch(base+'site_visitor_total?select=total&singleton=eq.true',{headers,cache:'no-store',signal:AbortSignal.timeout(10000)});
   if(!result.ok)throw new Error('Counter unavailable');
   const rows=await result.json();
   const n=rows?.[0]?.total;
   if(n===null||n===undefined||!/^\d+$/.test(String(n)))throw new Error('Invalid total');
   node.textContent=BigInt(n).toLocaleString('en-US')+' Unique Visitors';
  }catch{node.textContent='— Unique Visitors';}
 }
 update();
}
