// Adaptive effect budget: use measured frame delivery, not device fingerprinting.
let effectQuality=0,effectWindowStart=0,effectLastFrame=0,effectFrames=0,effectGapSum=0,effectWork=0,effectDraws=0,effectHealthy=0;
const effectBudgets=[
 {ambient:40,mobile:80,visual:30,scale:2,half:64,stride:1,particles:1},
 {ambient:60,mobile:100,visual:45,scale:3,half:48,stride:2,particles:.75},
 {ambient:100,mobile:125,visual:65,scale:4,half:32,stride:3,particles:.5}
];
export function effectBudget(){return effectBudgets[effectQuality];}
export function resetEffectSample(){effectWindowStart=0;effectLastFrame=0;effectFrames=0;effectGapSum=0;effectWork=0;effectDraws=0;effectHealthy=0;}
export function sampleEffectFrame(t){
 if(!effectWindowStart){effectWindowStart=t;effectLastFrame=t;return;}
 const gap=t-effectLastFrame;effectLastFrame=t;
 if(gap>500){resetEffectSample();return;}
 effectFrames++;effectGapSum+=gap;
 if(t-effectWindowStart<2400)return;
 const avg=effectGapSum/Math.max(1,effectFrames),work=effectWork/Math.max(1,effectDraws);
 if(avg>27||work>13){effectQuality=Math.min(2,effectQuality+1);effectHealthy=0;}
 else if(avg<21&&work<7){effectHealthy++;if(effectHealthy>=4){effectQuality=Math.max(0,effectQuality-1);effectHealthy=0;}}
 else effectHealthy=0;
 effectWindowStart=t;effectFrames=0;effectGapSum=0;effectWork=0;effectDraws=0;
}


export function recordEffectWork(ms){effectWork+=ms;effectDraws++;}
