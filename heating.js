// Heat is measured in seconds of active play. Fuel is not spent while paused.
const hearth={x:-128,y:-40,name:'Furnace'};
const furnaces=[
  {name:'Campfire',radius:285},
  {name:'Iron stove',radius:365,price:36},
  {name:'Steam furnace',radius:530,price:85},
  {name:'District furnace',radius:565,price:165}
];
const daySeconds=240,coalSeconds=210,stokerCost=42;
const fuelSites=[
  {x:150,y:plots[1].y,name:'Woodshed',price:55},
  {x:150,y:plots[2].y,name:'Coal bunker',price:95}
];
function coalPrice(s){return s.heat.bunker?8:12}
function fuelSlots(s){return s.heat.shed?12:6}
function initHeat(s){
  s.clock??=9;
  s.day??=1;
  s.heat??={level:0,seconds:120,logs:0,coal:0,burning:'Wood',rail:false,auto:true,stoker:null};
  s.heat.local??={};
}
function daylight(s){
  // Three-hour transitions centered on sunrise and sunset.
  const t=Math.min(1,Math.max(0,(7.5-Math.abs(s.clock-12))/3));
  return t*t*(3-2*t);
}
function furnaceRadius(s,level){
  const base=furnaces[level].radius;
  if(level!==3)return base;
  // Claims can grow asymmetrically, and the hearth is off-center.
  const dx=Math.max(hearth.x-west(s),east(s)-hearth.x);
  const dy=Math.max(hearth.y-north(s),south(s)-hearth.y);
  return Math.max(base,Math.ceil(Math.hypot(dx,dy)));
}
function heatRadius(s){return s.heat.seconds>0?furnaceRadius(s,s.heat.level):0}
function warm(s,site){
  if(s.heat.seconds<=0)return false;
  site=locationOf(s,site);
  if(s.heat.level===3&&inside(s,site))return true;
  return distance(site,hearth)<=furnaceRadius(s,s.heat.level);
}
function buildingRate(s,site){return (warm(s,site)?1:.65)*stormRate(s)*threatRate(s)}
function logSeconds(s){return s.heat.level?90:45}
const localFuels=[{k:21,seconds:540,level:2},{k:8,seconds:420,level:1},{k:20,seconds:coalSeconds,level:2},{k:7,seconds:195,level:1}];
function canFuel(s,fuel){return s.heat.level>=fuel.level&&freightFree(s,'h0')>0&&surplus(s,fuel.k)>0}
function useFuel(s,fuel){
  if(!canFuel(s,fuel)||!divert(s,fuel.k,1))return;
  const slots=s.heat.local;
  slots[fuel.k]=(slots[fuel.k]||0)+1;
  ignite(s);
}
function burnTime(s){
  let time=s.heat.seconds+s.heat.logs*logSeconds(s)+s.heat.coal*coalSeconds;
  for(const f of localFuels)time+=(s.heat.local[f.k]||0)*f.seconds;
  return time;
}
function ignite(s){
  const h=s.heat;
  if(h.seconds>0)return;
  for(const f of localFuels)if(h.local[f.k]){
    h.local[f.k]--;h.burning=goods[f.k];h.seconds+=f.seconds;economyUse(s,f.k,1);return;
  }
  // Bought coal was paid for in cash and never entered the depot.
  if(h.coal){h.coal--;h.burning='Coal';h.seconds+=coalSeconds}
  else if(h.logs){h.logs--;h.burning=h.level?'Charcoal':'Wood';h.seconds+=logSeconds(s);economyUse(s,0,1)}
  else {h.seconds=0;h.burning=null}
}
function fuelSpace(s){
  let free=fuelSlots(s)-s.heat.logs-s.heat.coal;
  for(const f of localFuels)free-=s.heat.local[f.k]||0;
  return free;
}
function manualLogs(s){return Math.max(0,Math.min(3,forSale(s,0),freightFree(s,'h0')))}
function addFirewood(s,emit){
  const n=manualLogs(s);
  if(!n)return;
  const carried=Math.min(n,s.bag[0]);
  s.bag[0]-=carried;s.warehouse[0]-=n-carried;s.heat.logs+=n;
  if(carried)emit(s.hero,hearth,0,carried);
  if(n>carried)emit(depot,hearth,0,n-carried);
  ignite(s);
}
function canBuyCoal(s){return s.heat.level>=2&&s.cash>=coalPrice(s)&&freightFree(s,'h0')>0}
function buyCoal(s){
  if(!canBuyCoal(s))return;
  s.cash-=coalPrice(s);s.heat.coal++;ignite(s);
}
function hireStoker(s){return hire(s,11)}
function heatOffers(s,tile){
  const h=s.heat,next=furnaces[h.level+1];
  for(const [index,site] of fuelSites.entries()){
    const feature=index?'bunker':'shed';
    if(s.built>=index+2&&!h[feature])tile(site,site.name,site.price,()=>h[feature]=true);
  }
  if(next)tile(hearth,'Heat',next.price,()=>h.level++,36,36);
}
function advanceClimate(s,dt){
  s.clock+=24*dt/daySeconds;
  if(s.clock>=24){s.day+=Math.floor(s.clock/24);s.clock%=24}
  const h=s.heat;
  h.seconds-=dt*fuelRate(s);
  while(h.seconds<=0&&fuelSpace(s)<fuelSlots(s))ignite(s);
  if(h.seconds<=0){h.seconds=0;h.burning=null}
}
