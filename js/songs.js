export function initSongs(){
const songs=[
 ['Somebody To You','The Vamps ft. Demi Lovato','0go2nfVXFgA'],
 ['เพลงรักเพลงแรก','LANDOKMAI','N9bashij_7c'],
 ['คิดแบบไหน (Feel It Too?)','Peter-Mind','vfH6a9TuT7M'],
 ['แฟนตัวยง','วงแทมมะริน','YvcZN4QToXQ'],
 ['No.1','Tattoo Colour','d1sm_7lOm3k'],
];
const el=id=>document.getElementById(id), rail=el('rail');
let current=0,start=null,swiped=false;
const cards=songs.concat(songs).map(([title,artist,id],i)=>{
 const a=document.createElement('a'),dot=document.createElement('button');
 a.href='https://www.youtube.com/watch?v='+id;
 a.target='_blank';a.rel='noopener noreferrer';a.draggable=false;
 a.innerHTML='<img alt="" referrerpolicy="no-referrer"><span class="meta"><b>'+title+'</b><small>'+artist+'</small></span><i aria-hidden="true">↗</i>';
 const img=a.querySelector('img');
 img.onerror=()=>img.remove();
 img.src='https://i.ytimg.com/vi/'+id+'/mqdefault.jpg';
 a.addEventListener('click',e=>{if(swiped&&e.detail){e.preventDefault();return}if(current!==i){e.preventDefault();show(i)}});
 dot.setAttribute('aria-label',title);
 dot.onclick=()=>{const offset=(i-current%songs.length+songs.length)%songs.length;if(offset)show(current+(offset>songs.length/2?offset-songs.length:offset))};
 rail.append(a);if(i<songs.length)el('dots').append(dot);
 return {a,dot};
});
function show(n){
 current=(n+cards.length)%cards.length;
 cards.forEach(({a,dot},i)=>{
  const side=(i-current+cards.length+1)%cards.length-1;
  a.hidden=Math.abs(side)>1;
  a.style.display=a.hidden?'none':'block';
  a.style.setProperty('--side',side);
  a.toggleAttribute('data-active',!side);
  a.tabIndex=side?-1:0;
  a.setAttribute('aria-hidden',String(!!side));
  dot.setAttribute('aria-current',String(i===current%songs.length));
 });
 const index=current%songs.length;
 el('announce').textContent=songs[index][0]+' '+(index+1)+'/'+songs.length;
}
el('prev').onclick=()=>show(current-1);
el('next').onclick=()=>show(current+1);
el('songs').addEventListener('keydown',e=>{
 if(!['ArrowUp','ArrowDown'].includes(e.key)||e.target.closest('.appearance-control'))return;
 e.preventDefault();show(current+(e.key==='ArrowUp'?-1:1));
 if(e.target.closest('#rail a'))cards[current].a.focus();
});
let wheel=0,lastTick=0,lockedUntil=0;
rail.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 e.preventDefault();
 const now=performance.now();
 if(now<lockedUntil)return;
 if(now-lastTick>160||Math.sign(wheel)!==Math.sign(e.deltaY))wheel=0;
 lastTick=now;
 wheel+=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?300:1);
 if(Math.abs(wheel)>=32){
  show(current+Math.sign(wheel));wheel=0;lockedUntil=now+410;
 }
},{passive:false});
rail.onpointerdown=e=>{
 swiped=false;start=null;
 if(e.target.closest('button')||!e.isPrimary||e.button!==0)return;
 start=e.clientY;e.target.setPointerCapture(e.pointerId);
};
rail.onpointercancel=()=>start=null;
rail.onpointerup=e=>{
 if(start!==null&&Math.abs(start-e.clientY)>30){swiped=true;show(current+Math.sign(start-e.clientY))}
 start=null;
};
show(0);
}
