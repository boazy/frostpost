// Checkpoints are stable locations, not additional plots in Frostpost.
class TrailCamp {
  constructor(site,index,name,biome,objective,work,cold,cost,trees,bears){
    Object.assign(this,{site,index,name,biome,objective,work,cold,cost,trees,bears});
    this.food=biome==='lake'||biome==='river'?2:1;
  }
  data(s){return trailProgress(s,this.site).camps[this.index]}
  title(s){
    const bearing=trailProgress(s,this.site).bearing;
    if(!bearing.prefix)return this.name;
    return `${bearing.prefix} ${terrainNames[this.biome]}`;
  }
  toJSON(){return {trail:this.site.slot,leg:this.index}}
}
const trailSites=[...settlements,...landmarks];
// Every approach has several possible endings. Neither the camp names nor
// the price of a checkpoint identifies the destination.
const approaches=[
  [
    ['Pinewatch','forest','Clear the fallen pines',4,.6,[[0,4],[1,2]],10,4],
    ['Split Gorge','gorge','Repair the trestle',5,1,[[3,3],[1,2]],5,2],
    ['Whitecap Pass','pass','Excavate the rockslide',7,1.6,[[0,5],[1,4]],1,0]
  ],[
    ['Reed Lake','lake','Fish through the ice',3,.5,[[0,3],[2,3]],8,0],
    ['Breakwater','river','Bridge the frozen river',5,.85,[[3,3],[2,2]],5,0]
  ]
];
const expeditionRoutes=trailSites.map(site=>{
  const river=site===settlements[1]||site.route==='lake';
  return approaches[river?1:0].map((leg,j)=>new TrailCamp(site,j,...leg));
});
class Bearing {
  constructor(index,name,prefix){Object.assign(this,{index,name,prefix})}
  toJSON(){return this.index}
}
const terrainNames={forest:'Pines',gorge:'Gorge',pass:'Pass',lake:'Lake',river:'Ford'};
const bearings=[
  ['Northstar',''],['Fox Ridge','Fox'],['Daybreak','Dawn'],['Blue Mist','Mist'],
  ['Southwind','Wind'],['Ember Vale','Ember'],['Sundown','Dusk'],['Wolf Run','Wolf']
].map(([name,prefix],i)=>new Bearing(i,name,prefix));
function chartBearings(random=Math.random){
  const map=bearings.slice();
  for(let i=map.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [map[i],map[j]]=[map[j],map[i]];
  }
  return map;
}
function trailName(s,site){return trailReached(s,site)?site.name:trailProgress(s,site).bearing.name}
const trailFor=site=>expeditionRoutes[site.slot];
const trailProgress=(s,site)=>s.trails[site.slot];
const sledGoods=[0,1,2,3,4,7,11],sledSlots=6,crateSize=4,cacheSpace=20;
const trailPointsList=[['fire',0,0],['cache',-145,85],['kennel',-135,-105],['lodge',25,165],['work',220,0],['exit',430,0],['food',0,-210],['wood',-285,0]].map(([kind,x,y])=>({kind,x,y}));
function trailPoints(){return trailPointsList}
function initTrails(s){
  s.trails??=[];
  const map=s.trails[0]?.bearing===undefined?chartBearings():null;
  for(const site of trailSites){
    const linked=!!site.post?.(s),route=trailFor(site);
    const t=s.trails[site.slot]??={
      legacy:linked||s.visiting===site,completed:0,rail:linked?route.length+1:0,sled:inventory(),crew:false,
      warmth:100,food:100,condition:100,weather:0,camps:route.map(camp=>({stock:inventory(),work:0,open:false,kennel:false,lodge:false,trees:camp.trees,bears:camp.bears,rail:linked,clock:0,keep:inventory()}))};
    if(map)t.bearing=map[site.slot];
    else if(Number.isInteger(t.bearing))t.bearing=bearings[t.bearing];
    t.runs??=trailReached(s,site)?1:0;
    t.salvageReady??=false;
    // A crew already working on a pre-survey save can finish the original job.
    for(const d of t.camps)if(!d.open&&d.work&&!d.fork)d.fork={path:'original',left:0};
  }
  s.trailLodge??=s.trails.some(t=>t.legacy);
  if(s.visiting?.trail!==undefined)s.visiting=expeditionRoutes[s.visiting.trail][s.visiting.leg];
  if(s.visiting?.landmark!==undefined)s.visiting=trailSites[s.visiting.landmark];
}
function buildTrailLodge(s){
  if(s.visiting||s.trailLodge||!s.depot.rail||!s.cars.length||s.cash<65)return false;
  s.cash-=65;s.trailLodge=true;return true;
}
function canVisitTrail(s,camp){return !!s.trailLodge&&camp.index<=trailProgress(s,camp.site).completed}
function trailReached(s,site){const t=trailProgress(s,site);return t.legacy||t.completed===trailFor(site).length}
function branchLinked(s,site){return trailProgress(s,site).rail>trailFor(site).length}
function trailNext(camp){return trailFor(camp.site)[camp.index+1]??camp.site}
function trailHere(s,site){return !s.visiting||s.visiting===site||s.visiting.site===site}
function sledUsed(t){return t.sled.reduce((n,count)=>n+Math.ceil(count/crateSize),0)}
function sledSpace(t,k){return (sledSlots-sledUsed(t)+Math.ceil(t.sled[k]/crateSize))*crateSize-t.sled[k]}
function trailStock(s,site){
  if(!trailHere(s,site))return null;
  if(!s.visiting)return s.warehouse;
  if(s.visiting===site)return site.post?.(s)?.stock??null;
  return s.visiting.data(s).stock;
}
function packTrail(s,site,k,load){
  const store=trailStock(s,site),t=trailProgress(s,site);
  if(!store||!sledGoods.includes(k)&&!(trailReached(s,site)&&site.chains?.some(([raw])=>raw===k)))return 0;
  const room=s.visiting?cacheSpace-store[k]:freightFree(s,'d'+k);
  const n=load?Math.min(crateSize,sledSpace(t,k),store[k],s.visiting?Infinity:forSale(s,k)):Math.min(crateSize,t.sled[k],room);
  if(n<=0)return 0;
  t.sled[k]+=load?n:-n;store[k]+=load?-n:n;return n;
}
function trailAvailable(s,camp,k){return camp.data(s).stock[k]+trailProgress(s,camp.site).sled[k]}
function payTrail(s,camp,cost){
  if(s.visiting!==camp||cost.some(([k,n])=>trailAvailable(s,camp,k)<n))return false;
  const cache=camp.data(s).stock,sled=trailProgress(s,camp.site).sled;
  for(const [k,n] of cost){const take=Math.min(cache[k],n);cache[k]-=take;sled[k]-=n-take}
  return true;
}
// A resurvey never rolls back a checkpoint, a rail link or a depleted grove.
function startSurvey(s,site){
  const t=trailProgress(s,site);
  if(s.visiting||!t.runs||t.replay||t.salvageReady||t.completed!==t.camps.length)return false;
  t.replay={leg:0,work:0};return true;
}
function surveyJob(s,camp){
  const t=trailProgress(s,camp.site);
  if(t.replay?.leg===camp.index)return t.replay;
  return !camp.data(s).open&&camp.index===t.completed?camp.data(s):null;
}
function claimDiscovery(s,site){
  const t=trailProgress(s,site);
  if(s.visiting!==site||!t.salvageReady)return false;
  t.salvageReady=false;t.runs++;return true;
}
function finishSurvey(s,site){
  const t=trailProgress(s,site);
  delete t.replay;
  if(site instanceof Landmark)t.salvageReady=true;
  else t.runs++;
}
const forkRoutes={
  forest:['Avalanche chute','Trappers’ loop',['wood','food'],'amber'],
  gorge:['Cable slide','Surveyors’ ledge',['kennel','lodge'],'alloy'],
  pass:['Whiteout sprint','Shelter ridge',['lodge','kennel'],'crystal'],
  lake:['Thin ice','Shoreline cairns',['food','wood'],'crystal'],
  river:['Drifting floes','Old ferry',['wood','lodge'],'alloy']
};
// Distress calls rotate with the bearing and run. Answering one trades
// provisions for cash instead of spending sled condition or racing a timer.
const distressCalls=[
  {title:'Relight the beacon',point:'lodge',cost:[[7,1]],pay:32},
  {title:'Repair a freight sled',point:'wood',cost:[[3,2]],pay:42},
  {title:'Feed a stranded team',point:'kennel',cost:[[4,2]],pay:48},
  {title:'Resupply the watch',point:'food',cost:[[2,3]],pay:30}
];
function forkPlan(s,camp){
  const [dash,loop,points,material]=forkRoutes[camp.biome],t=trailProgress(s,camp.site);
  const shift=t.bearing.index+t.runs+camp.index,reverse=shift%2;
  const work=t.replay?2:camp.work;
  return {dash,loop,points:reverse?[points[1],points[0]]:points,material,work,call:distressCalls[shift%distressCalls.length],
    heat:camp.biome==='pass'?35:20,wear:camp.biome==='gorge'?25:15,seconds:Math.ceil(work/2)+4};
}
function takeFork(s,camp,path){
  const job=surveyJob(s,camp),t=trailProgress(s,camp.site);
  if(s.visiting!==camp||!job||job.fork)return false;
  const plan=forkPlan(s,camp);
  if(path==='dash'){
    if(t.warmth<=plan.heat||t.condition<plan.wear)return false;
    t.warmth-=plan.heat;t.condition-=plan.wear;
  }else if(path==='aid'){
    if(!payTrail(s,camp,plan.call.cost))return false;
  }else if(path!=='loop')return false;
  job.fork={path,left:path==='loop'?2:1,until:t.weather+plan.seconds};
  if(path==='aid')job.fork.call=plan.call.title;
  return true;
}
function surveyPoint(plan,fork){return fork.path==='aid'?plan.call.point:plan.points[2-fork.left]}
function markSurvey(s,camp,kind){
  const fork=surveyJob(s,camp)?.fork;
  if(s.visiting!==camp||!fork?.left||surveyPoint(forkPlan(s,camp),fork)!==kind)return false;
  fork.left--;return true;
}
function finishFork(s,camp,job){
  const t=trailProgress(s,camp.site),d=camp.data(s),f=job.fork;
  if(f.path==='original')return;
  if(f.path==='aid')s.cash+=forkPlan(s,camp).call.pay;
  if(f.path==='loop'){
    d.surveyed=true;
    t.condition=Math.min(100,t.condition+25);
    t.warmth=Math.min(100,t.warmth+35);
  }
  const amount=f.path==='dash'&&t.weather<=f.until?2:1;
  giveRelic(s,forkRoutes[camp.biome][3],amount);
  f.earned=amount;
}
function openTrailCamp(s,camp){
  const t=trailProgress(s,camp.site),data=camp.data(s);
  if(data.open||t.completed!==camp.index||data.work<camp.work||!payTrail(s,camp,camp.cost))return false;
  data.open=true;t.completed++;t.warmth=100;t.food=100;
  if(t.completed===t.camps.length)finishSurvey(s,camp.site);
  return true;
}
function cutTrailPlank(s,camp){
  const d=camp.data(s);
  if(d.stock[3]>=cacheSpace||!payTrail(s,camp,[[0,2]]))return false;
  d.stock[3]++;return true;
}
function gatherTrail(s,camp,d,wood){
  const k=wood?0:camp.food;
  if(d.stock[k]>=cacheSpace||wood&&!d.trees||k===1&&!d.bears)return false;
  if(wood)d.trees--;
  if(k===1)d.bears--;
  const n=Math.min(cacheSpace-d.stock[k],wood?3:k===1?4:2);
  d.stock[k]+=n;economyHarvest(s,k,n);return true;
}
const branchGroves=[{x:-230,y:-166,resource:0},{x:-178,y:112,resource:1}];
function gatherBranch(s,site,point){
  const post=site.post(s),wood=point.resource===0,field=wood?'trees':'bears';
  if(s.visiting!==site||!post?.[field]||post.stock[point.resource]>=cacheSpace)return false;
  post[field]--;
  const n=Math.min(cacheSpace-post.stock[point.resource],wood?3:4);
  post.stock[point.resource]+=n;economyHarvest(s,point.resource,n);
  return true;
}
function trailWork(s,camp,kind){
  if(s.visiting!==camp||!canVisitTrail(s,camp))return false;
  const d=camp.data(s),t=trailProgress(s,camp.site);
  if(kind==='wood'||kind==='food')return gatherTrail(s,camp,d,kind==='wood');
  const job=surveyJob(s,camp),goal=t.replay?2:camp.work;
  if(kind!=='work'||!job?.fork||job.fork.left||job.work>=goal)return false;
  job.work++;t.condition=Math.max(0,t.condition-(camp.biome==='pass'?5:3));
  if(!d.open&&camp.biome==='lake')d.stock[2]=Math.min(cacheSpace,d.stock[2]+1);
  if(!d.open&&camp.biome==='forest')d.stock[0]=Math.min(cacheSpace,d.stock[0]+1);
  if(job.work===goal){
    finishFork(s,camp,job);
    if(t.replay){
      if(job.leg+1===t.camps.length)finishSurvey(s,camp.site);
      else t.replay={leg:job.leg+1,work:0};
    }
  }
  return true;
}
const trailFees={kennel:45,lodge:60};
function improveCamp(s,camp,kind){
  const d=camp.data(s),price=trailFees[kind];
  if(s.visiting!==camp||!d.open||d[kind]||!price||s.cash<price||kind==='kennel'&&trailNext(camp) instanceof Landmark)return false;
  s.cash-=price;d[kind]=true;return true;
}
function trailStorm(s,camp,t){return s.settings.weather&&camp.biome==='pass'&&t.weather%30>=20}
function trailSurvival(s,camp,dt,sheltered){
  const t=trailProgress(s,camp.site);
  t.weather+=dt;
  const protectedByCoat=t.sled[11]>0;
  t.warmth=Math.min(100,t.warmth+dt*(sheltered?10:-camp.cold*(protectedByCoat?.5:1)*(trailStorm(s,camp,t)?3:1)));
  t.food-=dt*(t.crew?1.1:.8);
  // Prefer refined supplies and never spend the materials needed to found camp.
  const use=k=>{
    const floor=camp.data(s).open?0:camp.cost.find(([input])=>input===k)?.[1]??0;
    return trailAvailable(s,camp,k)>floor&&payTrail(s,camp,[[k,1]]);
  };
  if(t.warmth<=10&&(use(7)||use(0)))t.warmth+=55;
  if(t.food<=10&&(use(4)||use(1)||use(2)))t.food+=55;
  return t.warmth>0&&t.food>0;
}
function railLegCost(s,site,leg){
  const surveyed=trailProgress(s,site).camps[leg]?.surveyed;
  return {cash:45+25*leg-(surveyed?20:0),planks:2+leg+(site===settlements[0]?1:0)-(surveyed?1:0)};
}
function buildTrailRail(s,site){
  if(s.visiting||!trailReached(s,site)||!site.post?.(s)||branchLinked(s,site))return false;
  const t=trailProgress(s,site),cost=railLegCost(s,site,t.rail);
  if(s.cash<cost.cash||buildingStock(s,3)<cost.planks)return false;
  s.cash-=cost.cash;spend(s,3,cost.planks);
  const d=t.camps[t.rail++];if(d)d.rail=true;
  return true;
}
function trailEconomy(s,dt){
  for(const site of trailSites){
    const t=trailProgress(s,site);
    for(let i=0;i<t.completed;i++){
      const camp=trailFor(site)[i],d=t.camps[i];
      if(!d.lodge&&!d.kennel&&!d.rail)continue;
      d.clock+=dt;
      const period=d.rail?5:12;
      if(d.clock<period)continue;
      d.clock-=period;
      if(d.lodge){gatherTrail(s,camp,d,true);gatherTrail(s,camp,d,false)}
      if(!d.kennel&&!d.rail)continue;
      const next=t.camps[i+1]??site.post?.(s);
      if(!next)continue;
      for(const k of sledGoods){
        const n=Math.min(d.rail?6:3,d.stock[k]-d.keep[k],cacheSpace-next.stock[k]);
        if(n<=0)continue;
        d.stock[k]-=n;next.stock[k]+=n;break;
      }
    }
  }
}
