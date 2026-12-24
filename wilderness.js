// Permanent clearings beyond the largest possible town wall. Saved site indices
// keep the worker attached to the same clearing as the walls move.
class ForestLot {
  constructor(index,name,x,y,remote=false){Object.assign(this,{index,name,x,y,remote})}
  post(s){return s.wild.posts[this.index]}
  toJSON(){return this.index}
}
// These coordinates seed the original trees. Moving a seed would renumber
// harvested slots, so relocate the playable clearings independently.
const valleySites=[
  ['Cedar Ridge',-465,-850],['Foxglove Pass',488,-835],
  ['West Pines',-955,-190],['East Bluff',955,80],
  ['South Fork',-460,1480],['Snowshoe Vale',460,1480]
].map(([name,x,y],i)=>new ForestLot(i,name,x,y));
const clearingPositions=[[-485,-1475],[490,-1475],[-1547,-230],[1607,80],[-400,2055],[450,2055]];
const wildSites=valleySites.map((site,i)=>new ForestLot(i,site.name,...clearingPositions[i])).concat([
  ['Black Spruce',-2310,-1900],['North Star',0,-2420],['Lynx Peak',2240,-2080],
  ['Dawn Ridge',2490,0],['Silver Birch',2110,2150],['Deep Hollow',0,2510],
  ['Elk Crossing',-2240,2140],['Frostwind',-2520,0]
].map(([name,x,y],i)=>new ForestLot(valleySites.length+i,name,x,y,true))).concat([
  // Shore clearings on the frozen lakes (geography.js). The renderer keeps
  // one atlas cell per site, so the list stops at 16.
  ['Mirror Shore',-1120,2250,0],['Glasswater',1120,-2140,1]
].map(([name,x,y,lake],i)=>Object.assign(new ForestLot(valleySites.length+8+i,name,x,y,true),{lake})));
const wildDepot=2,wildHut=3,relayCaps=[100,250,500,1000];
const wildPrices={build:[70,85,150,80],range:[65,115],nursery:55,forester:60,sled:90,capacity:[120,240,480],team:[120,180]};
const wildName=kind=>['Logging camp','Hunting lodge','Depot outpost','Ice fishing hut'][kind];
// Goods each outpost gathers, and the crew trade it hires.
const wildGoods=kind=>[[0],[1,10],[],[2]][kind];
const wildRole=kind=>kind===wildHut?2:kind;
const wildRange=post=>post?.kind===wildDepot?0:240+120*(post?.level??0);
const wildCap=post=>post.kind===wildDepot?relayCaps[post.level]:30+20*post.level;
function wildCrew(s,site){return s.workers.find(w=>w.outpost===site)}
function forestGround(x,y){
  return Math.abs(x)>220+wingWidth*wingPrices.length+26||y< -220-northDepth*land.length-26||y>146+southDepth*southPrices.length+26;
}
function appendWildGround(){
  // Keep the original footprint and generation order for saved harvest slots.
  for(const site of valleySites){
    if(site.y>1200||Math.abs(site.x)>900)for(let i=0;i<8;i++){
      const angle=i*Math.PI/4,south=site.y>1200;
      const x=site.x+(south?Math.sign(site.x)*178:0)+Math.cos(angle)*48;
      const y=site.y+(south?0:Math.sign(site.y)*180)+Math.sin(angle)*52;
      nodes.push({x,y,k:1});
    }
    for(let row=-11;row<=11;row++)for(let col=-11;col<=11;col++){
      const x=site.x+col*41+Math.sin(row*3+col)*8,y=site.y+row*41+Math.cos(col*4+row)*8;
      if(x<valley.west+20||x>valley.east-20||y<valley.north+20||y>valley.south-20||!forestGround(x,y))continue;
      if(!row||!col||row*row+col*col>130||valleySites.some(p=>(x-p.x)**2+(y-p.y)**2<90**2))continue;
      if(nodes.some(n=>(n.x-x)**2+(n.y-y)**2<(n.k===1?75:32)**2))continue;
      nodes.push({x,y,k:0});
    }
  }
}
function initWild(s){
  s.wild??={posts:[],growing:[]};
  const wild=s.wild;
  wild.now??=0;
  // Older saves counted every sapling down. Keep its remaining time as a deadline.
  if(!wild.due){
    wild.due={};
    wild.growing=wild.growing.filter(slot=>s.timers[slot]>0).sort((a,b)=>s.timers[a]-s.timers[b]);
    for(const slot of wild.growing)wild.due[slot]=wild.now+s.timers[slot];
  }
  const moved=site=>!site.remote&&(site.index<2?!wild.northMoved:!wild.outerMoved);
  for(const site of wildSites){
    const post=site.post(s);
    if(!post)continue;
    post.sleds??=post.sled?[post.sled]:[];
    delete post.sled;
    if(Number.isInteger(post.route))post.route=wildSites[post.route];
    for(const sled of post.sleds){
      if(Number.isInteger(sled.relay))sled.relay=wildSites[sled.relay];
      if(!sled.homebound&&moved(site))delete sled.trip;
    }
  }
  for(const w of s.workers)if(Number.isInteger(w.outpost)){
    w.outpost=wildSites[w.outpost];
    if(moved(w.outpost)){
      // Rejoin the moved camp from the saved position, keeping carried goods.
      delete w.plan;delete w.workingSite;
      w.deploying=true;w.work=0;w.more=0;
      continue;
    }
    // Preserve partial swings from before trips had explicit deadlines.
    if(!w.plan&&w.work>0&&w.workingSite!==undefined){
      const t0=wild.now-w.work;
      w.plan={act:'work',slot:w.workingSite,t0,t1:t0+duration(s,w.action,w)};
    }
  }
  wild.northMoved=wild.outerMoved=true;
}
// Seconds until a sapling matures; 0 for anything that is not growing.
function wildGrowth(s,slot){
  const left=s.wild.due[slot]-s.wild.now;
  return s.timers[slot]>0&&left>0?left:0;
}
// Resource homes never move. Cache candidate lists, not their availability.
const wildHomes=new Map();
function wildCandidates(site,post){
  let levels=wildHomes.get(site);
  if(!levels){levels=[];wildHomes.set(site,levels)}
  const level=post?.level??0;
  if(!levels[level]){
    const candidates=[],radius=wildRange(post);
    nearbySites(0,site,radius,candidates);nearbySites(1,site,radius,candidates);nearbySites(2,site,radius,candidates);
    // Crews stay on their own side of rivers and ridges.
    levels[level]=candidates.filter(n=>!n.trail&&distance(n,site)<=radius&&geoLine(null,site,n,'walk',true)).sort(slotOrder);
  }
  return levels[level];
}
function canReplant(s,n){return n.k===0&&s.timers[n.slot]===-1&&forestGround(n.x,n.y)&&!geoOnRoad(s,n)}
function wildSurvey(s,site,post=site.post(s)){
  const result={trees:0,bears:0,holes:0,fish:0,stumps:0,growing:0};
  for(const n of wildCandidates(site,post)){
    if(inside(s,n))continue;
    if(n.k===2){result.holes++;result.fish+=s.fish[n.slot].count}
    else if(available(s,n))result[n.k===0?'trees':'bears']++;
    else if(canReplant(s,n))result.stumps++;
    else if(n.k===0&&s.timers[n.slot]>0)result.growing++;
  }
  return result;
}
function wildTarget(s,w,claimed){
  const site=w.outpost,post=site.post(s);
  let best,range=Infinity;
  for(const n of wildCandidates(site,post)){
    if(n.k!==w.k||claimed.has(n.slot)||!available(s,n)||inside(s,n))continue;
    const target=live(s,n),d=(target.x-w.x)**2+(target.y-w.y)**2;
    if(d<range){best=target;range=d}
  }
  return best;
}
function atWildSite(s,site){return !s.visiting&&s.built>0&&distance(s.hero,site)<=70&&!wallBetween(s,s.hero,site)}
function newWildSled(site){
  return {x:site.x,y:site.y,face:1,moving:false,stock:inventory(),homebound:false};
}
function buildWild(s,site,kind){
  const price=wildPrices.build[kind];
  if(!atWildSite(s,site)||site.post(s)||!Number.isInteger(kind)||!price||s.cash<price)return false;
  s.cash-=price;
  s.wild.posts[site.index]={kind,level:0,stock:inventory(),nursery:false,forester:false,saplings:0,elapsed:0,
    sleds:kind===wildDepot?[newWildSled(site)]:[],delivered:0};
  return true;
}
function staffWild(s,site){
  const post=site.post(s);
  if(!post||post.kind===wildDepot||!atWildSite(s,site))return false;
  const worker=wildCrew(s,site);
  if(worker)return assign(s,worker,{k:-1});
  if(!hire(s,wildRole(post.kind)))return false;
  const next=s.workers.at(-1);next.outpost=site;next.deploying=true;return true;
}
function upgradeWild(s,site,feature){
  const p=site.post(s);
  if(!p||!atWildSite(s,site))return false;
  const relay=p.kind===wildDepot;
  let price;
  if(feature==='sled')price=relay?wildPrices.team[p.sleds.length-1]:!p.sleds.length&&wildPrices.sled;
  else if(feature==='capacity'&&relay)price=wildPrices.capacity[p.level];
  else if(feature==='range'&&!relay)price=wildPrices.range[p.level];
  else if(feature==='nursery'&&p.kind===0&&!p.nursery)price=wildPrices.nursery;
  else if(feature==='forester'&&p.nursery&&!p.forester)price=wildPrices.forester;
  if(!price||s.cash<price)return false;
  if(feature==='range'||feature==='capacity')p.level++;
  else if(feature==='sled')p.sleds.push(newWildSled(site));
  else p[feature]=true;
  s.cash-=price;return true;
}
function wildRefund(p){
  let cost=wildPrices.build[p.kind];
  const relay=p.kind===wildDepot;
  for(let i=0;i<p.level;i++)cost+=(relay?wildPrices.capacity:wildPrices.range)[i];
  if(relay){
    for(let i=1;i<p.sleds.length;i++)cost+=wildPrices.team[i-1];
  }else if(p.sleds.length)cost+=wildPrices.sled;
  for(const feature of ['nursery','forester'])if(p[feature])cost+=wildPrices[feature];
  return cost;
}
function removeWild(s,site){
  const post=site.post(s);
  if(!post||!atWildSite(s,site)||wildCrew(s,site)||post.stock.some(Boolean)||post.sleds.some(a=>a.homebound)||wildIncoming(s,site)||outpostTrain(s,site))return false;
  if(post.rail)invalidateRail(s);
  for(const source of s.wild.posts)if(source?.route===site)delete source.route;
  s.cash+=wildRefund(post);s.wild.posts[site.index]=null;return true;
}
function collectWild(s,site,k,emit){
  const post=site.post(s);
  if(!post||!atWildSite(s,site)||!post.stock[k])return false;
  const n=Math.min(post.stock[k],packRoom(s,k));
  if(!n)return false;
  s.bag[k]+=n;post.stock[k]-=n;emit(site,s.hero,k,n);return true;
}
// Undefined route means nearest useful way station; null means direct.
// Sled travel costs count rivers, fords, bridges and roads.
function wildRelayOptions(s,site){
  const town=locationOf(s,depot),direct=geoTrip(s,site,town);
  return wildSites.filter(other=>other.post(s)?.kind===wildDepot&&geoTrip(s,other,town)<direct&&geoTrip(s,site,other)<direct)
    .sort((a,b)=>geoTrip(s,site,a)-geoTrip(s,site,b));
}
function setWildRoute(s,site,relay){
  const post=site.post(s);
  if(!atWildSite(s,site)||!post||post.kind===wildDepot||relay!=null&&!wildRelayOptions(s,site).includes(relay))return false;
  post.route=relay;return true;
}
function wildDestination(s,site){
  const post=site.post(s);
  if(post.kind===wildDepot||post.route===null)return null;
  return post.route??wildRelayOptions(s,site)[0]??null;
}
// Reserve space on departure, including loads from other camps. A pack
// dropped off while a sled is en route must not fill that sled's space.
function wildIncoming(s,relay,k){
  let n=0;
  for(const post of s.wild.posts)if(post)for(const sled of post.sleds){
    if(sled.homebound&&(sled.relay??null)===relay){
      if(k===undefined)return true;
      n+=sled.stock[k];
    }
  }
  return n;
}
function wildStorageRoom(s,relay,k){
  const post=relay?.post(s);
  return (post?wildCap(post)-post.stock[k]:freightFree(s,'d'+k))-wildIncoming(s,relay,k);
}
function unloadWild(s,site,emit){
  const post=site.post(s);
  if(post?.kind!==wildDepot||!atWildSite(s,site))return 0;
  let total=0;
  for(const k of goods.keys()){
    if(!s.bag[k])continue;
    const count=Math.min(s.bag[k],wildStorageRoom(s,site,k));
    if(count<=0)continue;
    s.bag[k]-=count;post.stock[k]+=count;total+=count;emit(s.hero,site,k,count);
  }
  return total;
}
function sowTree(s,site,post){
  if(!post.saplings)return false;
  for(const n of wildCandidates(site,post))if(canReplant(s,n)){
    // Every sapling takes 60 s, so appending keeps growing in deadline order.
    post.saplings--;s.timers[n.slot]=60;s.wild.due[n.slot]=s.wild.now+60;s.wild.growing.push(n.slot);return true;
  }
  return false;
}
function plantWild(s,site){
  const p=site.post(s);
  return !!p?.nursery&&atWildSite(s,site)&&sowTree(s,site,p);
}
// Remote crews and sleds follow planned trips: waypoints with arrival times
// on the saved wild clock. Deadlines never depend on the camera; poses are
// interpolated once per town step.
const wildRoutes=new WeakMap(),wildProbe={x:0,y:0};
const wildSpeed=s=>146*walkingSpeed(s);
function wildLeg(s,a,b,speed){
  const d=Math.hypot(b.x-a.x,b.y-a.y);
  // Roads only exist inside the palisade.
  if(!s.streets.items.length||!inside(s,a)&&!inside(s,b))return d/speed;
  const n=Math.ceil(d/16);
  let t=0;
  for(let i=0;i<n;i++){
    wildProbe.x=a.x+(b.x-a.x)*(i+.5)/n;wildProbe.y=a.y+(b.y-a.y)*(i+.5)/n;
    t+=d/n/(speed*streetSpeed(s,wildProbe));
  }
  return t;
}
// Flat [x,y,time,...] through the wilds (geography.js) and around the
// palisade, ending `stop` short of the target. Each wilderness leg keeps its
// pace: slow through fords, faster on roads and rail trestles.
function wildPath(s,a,tx,ty,stop,speed,t,legs=geoRoute(s,a,{x:tx,y:ty},geoMode(a)).pts){
  const path=[a.x,a.y,t];
  let p={x:a.x,y:a.y};
  for(let g=0;g<legs.length;g+=3){
    const leg={x:legs[g],y:legs[g+1]},pace=legs[g+2],final=g+3===legs.length;
    for(let i=0;i<8;i++){
      const next=i<7&&nextWaypoint(s,p,leg)||leg,last=next===leg,q={x:next.x,y:next.y};
      if(last&&final){
        const d=distance(p,leg);
        if(d<=stop)return path;
        q.x=p.x+(leg.x-p.x)*(d-stop)/d;q.y=p.y+(leg.y-p.y)*(d-stop)/d;
      }
      t+=wildLeg(s,p,q,speed*pace);
      path.push(q.x,q.y,t);p=q;
      if(last)break;
    }
  }
  return path;
}
function wildReroute(s,a,plan,speed,t){
  plan.path=wildPath(s,a,plan.tx,plan.ty,plan.stop,speed,t);
  plan.t1=plan.path[plan.path.length-1];
  wildRoutes.set(plan,{gates:townGates(s),rev:s.geo.rev});
}
function wildWalk(s,a,act,dest,stop,speed,t,slot){
  const plan={act,tx:dest.x,ty:dest.y,stop,path:null,t1:t};
  if(slot!==undefined)plan.slot=slot;
  wildReroute(s,a,plan,speed,t);
  return plan;
}
// Saved trips are trusted until a wall, gate, street, bridge or wilderness
// road changes under them.
function wildStale(s,plan){
  const gates=townGates(s),rev=s.geo.rev,known=wildRoutes.get(plan);
  if(known?.gates===gates&&known.rev===rev)return false;
  wildRoutes.set(plan,{gates,rev});
  return known!==undefined;
}
// Places `a` on its trip at time t. Returns whether it is still walking.
function wildTrace(a,plan,t){
  const path=plan.path;
  if(!path)return false;
  const n=path.length;
  if(n===3||t>=path[n-1]){a.x=path[n-3];a.y=path[n-2];return false}
  let i=3;
  while(path[i+2]<t)i+=3;
  const x=path[i-3],y=path[i-2],t0=path[i-1],dx=path[i]-x,dy=path[i+1]-y,span=path[i+2]-t0;
  const f=span>0?Math.max(0,(t-t0)/span):1;
  a.x=x+dx*f;a.y=y+dy*f;a.face=Math.sign(dx-dy)||a.face||1;
  return true;
}
function wildDeliver(s,w,post,emit){
  const cap=wildCap(post);
  for(;;){
    if(!w.load&&w.extra){
      const next=w.extra.findIndex(Boolean);
      if(next<0){delete w.extra;break}
      w.load=w.extra[next];w.extra[next]=0;w.cargo=next;
    }
    const k=w.cargo??w.k,n=Math.min(w.load,cap-post.stock[k]);
    if(n<=0)break;
    post.stock[k]+=n;w.load-=n;emit(w,w.outpost,k,n);
  }
}
// Probe the work path once, not on every animation frame. Just like town
// gatherers, an outpost worker clears blocking timber before carrying on.
function wildWorkTrip(s,w,target,claimed,speed,t){
  const home=target===w.outpost,stop=home?36:38;
  const leg=wildWalk(s,w,home?'home':'go',target,stop,speed,t,target.slot);
  const path=leg.path;
  const probe={x:w.x,y:w.y},previous={x:w.x,y:w.y};
  for(let i=3;i<path.length;i+=3){
    const end={x:path[i],y:path[i+1]};
    while(walk(probe,end,7,1)){
      const obstacle=obstruction(s,previous,probe);
      previous.x=probe.x;previous.y=probe.y;
      if(!obstacle||obstacle.slot===target.slot)continue;
      if(claimed.has(obstacle.slot))return {act:'idle',t1:null};
      claimed.add(obstacle.slot);
      return wildWalk(s,w,'go',obstacle,38,speed,t,obstacle.slot);
    }
  }
  if(!home)claimed.add(target.slot);
  return leg;
}
// Choose the next trip from the worker's saved state at time t.
function wildNext(s,w,post,t,claimed,emit){
  const site=w.outpost,speed=wildSpeed(s),cap=wildCap(post);
  if(w.deploying)return wildWalk(s,w,'deploy',site,36,speed,t);
  const full=()=>post.stock[w.k]+w.load>=cap||w.k===1&&post.stock[10]>=cap;
  const home=distance(w,site)<=36.01,spooked=wildSpooked(s,site);
  if(full()||spooked)w.more=0;
  if(home&&!w.more)wildDeliver(s,w,post,emit);
  if(!spooked&&!full()&&(!w.load||w.more)){
    const target=wildTarget(s,w,claimed);
    if(target)return wildWorkTrip(s,w,target,claimed,speed,t);
    w.more=0;
  }
  // Raiders nearby send the crew back to camp until they leave.
  if((w.load||spooked)&&!home)return wildWorkTrip(s,w,site,claimed,speed,t);
  return {act:'idle',t1:null};
}
function wildArrive(s,w,post,plan,claimed,emit){
  const t=plan.t1;
  wildTrace(w,plan,t);
  if(plan.act==='deploy')delete w.deploying;
  else if(plan.act==='go'||plan.act==='work'){
    const n=worldNode(plan.slot),target=live(s,n);
    if(available(s,n)&&plan.act==='go'){
      // A patrolling bear may have moved on; follow it before the hunt.
      if(distance(w,target)>44)return wildWalk(s,w,'go',target,38,wildSpeed(s),t,plan.slot);
      w.face=Math.sign(target.x-w.x-target.y+w.y)||w.face;
      w.action=n.k;w.workingSite=plan.slot;
      return {act:'work',slot:plan.slot,t0:t,t1:t+duration(s,n.k,w)};
    }
    if(available(s,n)){
      const cargo=w.cargo??w.k;
      if(w.load&&cargo!==n.k){w.extra??=inventory();w.extra[cargo]+=w.load;w.load=0}
      const first=!w.load;
      gather(s,target,w,emit);
      w.more=n.k===w.k?(first?s.village.packs:Math.max(0,(w.more??0)-1)):0;
    }
  }
  return wildNext(s,w,post,t,claimed,emit);
}
function runWildWorker(s,w,dt,emit,claimed,decide){
  const post=w.outpost.post(s);
  const start=s.wild.now,end=start+dt;
  let plan=w.plan;
  if(!plan||plan.t1==null&&decide)plan=wildNext(s,w,post,start,claimed,emit);
  else if(plan.slot!==undefined&&(!available(s,worldNode(plan.slot))||claimed.has(plan.slot))){
    // The player or another crew took the target first.
    wildTrace(w,plan,start);
    plan=wildNext(s,w,post,start,claimed,emit);
  }else{
    if(plan.slot!==undefined)claimed.add(plan.slot);
    if(plan.path&&plan.t1>start&&wildStale(s,plan)){
      wildTrace(w,plan,start);
      wildReroute(s,w,plan,wildSpeed(s),start);
    }
  }
  for(let i=0;i<32&&plan.t1!=null&&plan.t1<=end;i++)plan=wildArrive(s,w,post,plan,claimed,emit);
  w.plan=plan;
  w.moving=wildTrace(w,plan,end);
  w.work=plan.act==='work'?end-plan.t0:0;
}
// Arrive, transfer and choose the next sled trip at time t.
function wildHaul(s,site,post,sled,t,emit){
  for(let leg=0;leg<2;leg++){
    const target=sled.homebound?sled.relay??locationOf(s,depot):site;
    if(distance(sled,target)>38.01)return wildWalk(s,sled,'haul',target,38,185,t);
    if(leg)break;
    wildTransfer(s,site,post,sled,emit);
  }
  return {act:'idle',t1:null};
}
function runWildSled(s,site,post,sled,dt,emit,clock,decide){
  const end=s.wild.now,start=end-dt;
  if(clock)rememberPosition(clock,sled,2);
  let trip=sled.trip;
  if(!trip||trip.t1==null&&decide)trip=wildHaul(s,site,post,sled,start,emit);
  else if(trip.t1>start){
    const at=sled.homebound?sled.relay??locationOf(s,depot):site;
    if(wildStale(s,trip)||at.x!==trip.tx||at.y!==trip.ty){
      wildTrace(sled,trip,start);
      trip=wildHaul(s,site,post,sled,start,emit);
    }
  }
  for(let i=0;i<8&&trip.t1!=null&&trip.t1<=end;i++){
    wildTrace(sled,trip,trip.t1);
    trip=wildHaul(s,site,post,sled,trip.t1,emit);
  }
  sled.trip=trip;
  sled.moving=wildTrace(sled,trip,end);
}
function wildTransfer(s,site,post,sled,emit){
  if(sled.homebound){
    const receiver=sled.relay?.post(s);
    for(const k of goods.keys()){
      if(!sled.stock[k])continue;
      const free=receiver?wildCap(receiver)-receiver.stock[k]:freightFree(s,'d'+k);
      const n=Math.min(sled.stock[k],free);
      if(n<=0)continue;
      sled.stock[k]-=n;post.delivered+=n;
      if(receiver)receiver.stock[k]+=n;
      else s.warehouse[k]+=n;
      emit(sled,sled.relay??depot,k,n);
    }
    sled.homebound=sled.stock.some(Boolean);
    if(!sled.homebound)delete sled.relay;
  }else if(!post.rail&&!outpostTrain(s,site)&&post.stock.some(Boolean)&&!(post.nextDeparture>s.wild.now)&&!wildSpooked(s,site)){
    const relay=wildDestination(s,site),load=20;
    let room=load;
    const start=post.nextGood??0;
    for(let i=0;i<goods.length&&room;i++){
      const k=(start+i)%goods.length;
      if(!post.stock[k])continue;
      const n=Math.min(room,post.stock[k],wildStorageRoom(s,relay,k));
      if(n<=0)continue;
      room-=n;post.stock[k]-=n;sled.stock[k]+=n;emit(site,sled,k,n);
      post.nextGood=(k+1)%goods.length;
    }
    if(room<load){
      sled.relay=relay;sled.homebound=true;
      if(post.sleds.length>1)post.nextDeparture=s.wild.now+1;
    }
  }
}
// Advances the wild clock after this step's outpost workers have run.
function wildTick(s,dt,economy,emit,clock){
  const wild=s.wild,growing=wild.growing,now=wild.now+=dt,decide=!clock||clock.step%12===2;
  let ripe=0;
  while(ripe<growing.length&&!(wild.due[growing[ripe]]>now)){
    const slot=growing[ripe++];
    delete wild.due[slot];
    // A wall may have cleared the sapling before it matured.
    if(s.timers[slot]>0){s.timers[slot]=0;forestChanged(s,slot)}
  }
  if(ripe)growing.splice(0,ripe);
  for(const site of wildSites){
    const post=site.post(s);
    if(!post)continue;
    if(post.nursery&&economy){
      post.elapsed+=economy;
      if(post.elapsed>=8){
        post.elapsed-=8;post.saplings=Math.min(12,post.saplings+1);
        if(post.forester)sowTree(s,site,post);
      }
    }
    for(const sled of post.sleds)runWildSled(s,site,post,sled,dt,emit,clock,decide);
  }
}
