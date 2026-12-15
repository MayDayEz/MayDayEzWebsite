const palettes=[
 ['#100f36','#433585','#ae5eaa','#ffad88','#774683','#392855','#17132f'],
 ['#090f31','#243882','#376fab','#7be8dc','#32558b','#232d5d','#0d132e'],
 ['#190d39','#572577','#cd5284','#ffc379','#8f426e','#482044','#1c1030']
];
const morning=['#615399','#db8597','#ffbb8c','#ffe6a3','#ab7591','#604d81','#282343'];
const day=['#225caa','#439fda','#95d9ea','#ffeab7','#5694b2','#326185','#162c51'];
const stops=[[0,palettes[1]],[5,palettes[1]],[6.5,morning],[9,day],[15,day],[17.5,palettes[2]],[19,palettes[0]],[22,palettes[1]],[24,palettes[1]]];
export function skyAt(hour){
 const i=stops.findIndex(([time])=>time>hour);
 const [start,colors]=stops[i-1], [end,next]=stops[i];
 const t=(hour-start)/(end-start);
 return colors.map((color,k)=>'#'+[1,3,5].map(j=>{
  const a=parseInt(color.slice(j,j+2),16),b=parseInt(next[k].slice(j,j+2),16);
  return Math.round(a+(b-a)*t).toString(16).padStart(2,'0');
 }).join(''));
}
