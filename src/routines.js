// Deterministic pedestrian routes on the existing road and sidewalks.
export const START=480, END=1320;
export const advance=(minute,dt)=>Math.min(END,minute+Math.max(0,dt)*2);
export const shopOpen=minute=>minute>=480&&minute<1200;
export const clockText=minute=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(Math.floor(minute%60)).padStart(2,'0');
export const shade=minute=>Math.max(0,Math.min(.48,(minute-1080)/240*.48));
const routes={
 jay:{points:[[14.5,6.7],[14.5,8],[16.5,8]],color:'#7c8294',message:'Jay: Got anything worth listening to?'},
 nia:{points:[[8.4,9.8],[8.4,7.8],[6.9,7.8]],color:'#ad697b',message:'Nia: My jacket needs another patch.'},
 mo:{points:[[17.9,8.4],[17.9,10.3],[16,10.3]],color:'#8eaa72',message:'Mo: Anything new to read?'}
};
export function scheduledPeople(landmarks,minute){
 return landmarks.map(p=>{
 const route=routes[p.id];if(!route)return p;
 // Morning and evening at original positions; midday walk along two clear segments.
 const t=minute<660?0:minute<690?(minute-660)/30:minute<720?1+(minute-690)/30:minute<1020?2:minute<1050?2-(minute-1020)/30:minute<1080?1-(minute-1050)/30:0;
 const i=Math.min(1,Math.floor(t)),f=t-i,a=route.points[i],b=route.points[i+1];
 return {...p,x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,color:route.color,message:route.message};
 });
}
