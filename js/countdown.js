import { COUNTDOWN_START, COUNTDOWN_DAYS } from './config.js';

export function initCountdown(){
// Fixed start: 9 December 2026, midnight in Thailand (UTC+7).
const countdownStart = Date.parse(COUNTDOWN_START);
const countdownDuration = COUNTDOWN_DAYS * 24 * 60 * 60 * 1000;
const countdownEnd = countdownStart + countdownDuration;
function countdownDays(now){
 const remaining = Math.min(countdownDuration,Math.max(0,countdownEnd-now));
 return Math.ceil(remaining/86400000);
}
function updateCountdown(){
 const now=Date.now();
 document.getElementById('cd-days').textContent=String(countdownDays(now)).padStart(2,'0');
 const progress=Math.max(0,Math.min(1,(now-countdownStart)/countdownDuration));
 document.getElementById('cd-progress').style.width=(progress*100)+'%';
 const elapsedDays=Math.floor(Math.max(0,Math.min(countdownDuration,now-countdownStart))/86400000);
 document.getElementById('cd-elapsed').textContent=elapsedDays+' / '+COUNTDOWN_DAYS+' days elapsed';
 const complete=now>=countdownEnd;
 document.querySelector('.countdown').classList.toggle('is-complete',complete);
 document.getElementById('cd-finale').hidden=!complete;
}
updateCountdown();
setInterval(updateCountdown,1000);
document.addEventListener('visibilitychange',updateCountdown);
}
