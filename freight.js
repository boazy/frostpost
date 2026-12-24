// The depot has one physical stop but a separate stock and reservation
// ledger per resource: 'd'+resource, 'p'+plant, 'c'+counter.
// A vehicle's whole trip lives in plain data on the vehicle:
//   job {from,to,k,want}          travelling or picking up `want` more units
//   load n, job {from,to,k}       carrying n units of v.cargo to `to`
//   load n, job {to,k,spill:true} returning stranded cargo to its own depot
// Goods leave a source only at pickup and enter a destination only at handoff,
// so every unit is always in exactly one store or one vehicle. Reservations
// are recomputed from the fleet on demand and are never saved.
const FREIGHT={load:{car:10,porter:3},speed:{car:335,porter:126},stop:{d:28,p:44,c:30,h:24}};
const fireRoute={from:'d0',to:'h0',k:0,rail:true};
const stokerRoutes=[{...fireRoute,rail:false}];

function freightSpot(s,id){
  if(id==='s')return locationOf(s,carShop);
  if(id==='h0')return hearth;
  const i=+id.slice(1);
  return id[0]==='c'?s.counters[i]:locationOf(s,id[0]==='d'?depot:plots[i]);
}
function freightStock(s,id){
  const i=+id.slice(1);
  return id[0]==='d'?s.warehouse[i]:s.plants[i].output;
}
function freightTake(s,id,n){
  const i=+id.slice(1);
  if(id[0]==='d')s.warehouse[i]-=n;else s.plants[i].output-=n;
}
// Physical space left before reservations.
function freightRoom(s,id){
  if(id==='s')return Infinity;
  if(id==='h0')return fuelSpace(s);
  const i=+id.slice(1);
  if(id[0]==='d')return depotCap(s)-s.warehouse[i];
  if(id[0]==='p')return plantRoom(s.plants[i]);
  return stallCap(s,s.counters[i])-s.counters[i].stock;
}
function freightPut(s,id,n){
  if(id==='h0'){s.heat.logs+=n;ignite(s);return}
  const i=+id.slice(1);
  if(id[0]==='d')s.warehouse[i]+=n;
  else if(id[0]==='p')s.plants[i].input+=n;
  else s.counters[i].stock+=n;
}
function freightTakes(s,id,k){
  if(id==='s')return !!s.railway.station;
  if(id==='h0')return k===0;
  const i=+id.slice(1);
  if(id[0]==='d')return i===k;
  if(id[0]==='p')return plots[i].input===k&&!!s.plants[i];
  return s.counters[i].k===k;
}
function freightFleet(s,fn){
  if(s.heat.stoker)fn(s.heat.stoker);
  for(const car of s.cars)fn(car);
  for(const w of s.workers)if(w.k===7)fn(w);
}
// Units promised to vehicles still travelling to collect them.
function freightClaimed(s,id){
  let n=0;
  freightFleet(s,v=>{if(v.job?.from===id)n+=v.job.want||0});
  return n;
}
// Space promised to vehicles other than `except` that are bound for `id`.
function freightInbound(s,id,except){
  let n=0;
  freightFleet(s,v=>{if(v!==except&&v.job?.to===id)n+=v.load+(v.job.want||0)});
  return n;
}
function freightSupply(s,job){
  const stock=freightStock(s,job.from);
  if(job.to==='h0')return s.heat.auto&&burnTime(s)<60?Math.min(stock,3,forSale(s,0)):0;
  if(job.to==='s'&&(s.railway.station.k!==job.k||s.railway.station.mode==='paused'))return 0;
  if(job.to==='s'||job.to[0]==='c')return Math.min(stock,forSale(s,job.k));
  if(job.to[0]==='p')return Math.min(stock,feedable(s,+job.to.slice(1)));
  return stock;
}
function freightFree(s,id,except){return freightRoom(s,id)-freightInbound(s,id,except)}

// A purchased track stays in place even when its service is paused or
// temporarily assigned to porters. Each branch can be switched independently.
function freightLanes(s){
  const lanes=[];
  function add(from,to,k,connected){
    const lane={from,to,k,connected};
    lane.mode=to==='h0'?(s.heat.auto?'auto':'paused'):linePolicy(s,lane)?.mode??'auto';
    lane.rail=connected&&lane.mode==='auto';
    lanes.push(lane);
  }
  if(s.heat.rail)add(fireRoute.from,fireRoute.to,0,true);
  const station=s.railway.station;
  if(station&&station.k!==null)add('d'+station.k,'s',station.k,true);
  for(const k of townGoods.keys()){
    if(!resourceOpen(s,k))continue;
    const lane=marketLane[k],i=producer[k],rail=s.depot.rail;
    for(const site of consumers[k])if(s.plants[site.plant]){
      add('d'+k,'p'+site.plant,k,rail);
    }
    if(s.counters[lane].k===k)add('d'+k,'c'+lane,k,rail);
    if(i>=0)add('p'+i,'d'+k,k,!!s.plants[i].rail);
  }
  return lanes;
}
function routes(s){
  return freightLanes(s).map(l=>({from:freightSpot(s,l.from),to:freightSpot(s,l.to),k:l.k,rail:l.rail}));
}

// Least-served lane first, ties rotating from s.freightTurn. A rail lane holds
// one vehicle at a time; porters may share a lane once every lane is served.
function freightPick(s,v,rail,lanes){
  const count=lanes.length,turn=s.freightTurn||0;
  const size=rail?trainCapacity(s,v):FREIGHT.load.porter+s.village.packs*2;
  let best=-1,bestServed=Infinity,bestOrder=Infinity,want=0,bestPriority=-1;
  lanes.forEach((lane,i)=>{
    if(lane.mode==='paused'||lane.rail!==rail)return;
    if(rail&&lane.to!=='h0'&&frozenSwitches(s))return;
    const priority=lanePriority(s,lane);
    if(priority<bestPriority)return;
    let served=0;
    freightFleet(s,o=>{if(o.job?.from===lane.from&&o.job.to===lane.to)served++});
    const order=(i-turn+count)%count;
    if(rail&&served)return;
    if(priority===bestPriority&&(served>bestServed||served===bestServed&&order>bestOrder))return;
    const n=Math.min(size,freightSupply(s,lane)-freightClaimed(s,lane.from),freightFree(s,lane.to,v));
    if(n<=0||lane.to==='s'&&n<FREIGHT.load.car)return;
    best=i;bestPriority=priority;bestServed=served;bestOrder=order;want=n;
  });
  if(best<0)return null;
  s.freightTurn=(best+1)%count;
  const lane=lanes[best];
  return {from:lane.from,to:lane.to,k:lane.k,want};
}
// Where cargo goes when its destination closed or filled up: any lane sink for
// that resource with space, otherwise wait at its own depot for room.
function freightSink(s,v,lanes,rail){
  const k=v.cargo;
  if(s.reserves[k]!==null&&stock(s,k)>=s.reserves[k]){
    for(const lane of lanes)if(lane.k===k&&lane.mode!=='paused'&&lane.rail===rail&&lane.to!=='h0'&&lane.to!=='s'&&freightFree(s,lane.to,v)>0)return {from:lane.from,to:lane.to,k};
  }
  return {to:'d'+k,k,spill:true};
}

function freightHaul(s,v,rail,lanes,dt,emit){
  const speed=rail?FREIGHT.speed.car+s.fleetLevel*65:FREIGHT.speed.porter*walkingSpeed(s);
  v.moving=false;
  if(v.job?.want&&!lanes.some(l=>l.from===v.job.from&&l.to===v.job.to&&l.mode!=='paused'&&l.rail===rail)){
    if(v.load)delete v.job.want;
    else delete v.job;
  }
  if(v.load&&!v.job?.want){
    if(!v.job||!freightTakes(s,v.job.to,v.cargo))v.job=freightSink(s,v,lanes,rail);
    const job=v.job,to=freightSpot(s,job.to);
    v.moving=rail?driveTrain(s,v,job.to,speed,dt):roadWalk(s,v,to,speed,dt,FREIGHT.stop[job.to[0]]);
    if(v.moving)return;
    const n=Math.min(v.load,freightRoom(s,job.to));
    if(job.to==='s'){
      const payment=sellShipment(s,v.cargo,n);
      v.load=0;emit(to,null,v.cargo,0,`+$${payment}`,'sale');
    }else if(n>0){freightPut(s,job.to,n);v.load-=n;emit(v,to,v.cargo,n)}
    if(v.load)v.job=freightSink(s,v,lanes,rail);
    else {delete v.job;delete v.cargo}
    return;
  }
  const job=v.job||freightPick(s,v,rail,lanes);
  if(!job)return;
  v.job=job;
  const from=freightSpot(s,job.from);
  v.moving=rail?driveTrain(s,v,job.from,speed,dt):roadWalk(s,v,from,speed,dt,FREIGHT.stop[job.from[0]]);
  if(v.moving)return;
  if(job.delay>0){job.delay-=dt;return}
  const n=Math.min(rail?job.want:1,freightSupply(s,job),freightFree(s,job.to,v)-v.load);
  if(n<=0||job.to==='s'&&n<FREIGHT.load.car){
    if(v.load)delete job.want;
    else delete v.job;
    return;
  }
  freightTake(s,job.from,n);
  v.load+=n;v.cargo=job.k;job.want-=n;
  if(!job.want)delete job.want;
  else job.delay=.105;
  emit(from,v,job.k,n,null,rail?'whistle':'stack');
}

function freight(s,dt,emit,clock,dispatch=true){
  const stoker=s.heat.stoker;
  if(stoker&&!stoker.returning&&(dispatch||stoker.job||stoker.load))freightHaul(s,stoker,false,stokerRoutes,dt,emit);
  if(!s.cars.length&&!s.workers.some(w=>w.k===7))return;
  const lanes=dispatch||!clock?.lanes?freightLanes(s):clock.lanes;
  if(clock)clock.lanes=lanes;
  if(s.cars.length)railNetwork(s).time+=dt;
  for(const car of s.cars)if(dispatch||car.job||car.load){
    car.waiting=false;
    if(!car.job&&!car.load&&s.wild.posts.length&&!frozenSwitches(s))dispatchOutpostTrain(s,car);
    if(car.job?.outpost)runOutpostTrain(s,car,dt,emit);
    else freightHaul(s,car,true,lanes,dt,emit);
    if(car.waiting)car.moving=false;
  }
  for(const w of s.workers)if(w.k===7&&!w.returning&&(dispatch||w.job||w.load))freightHaul(s,w,false,lanes,dt,emit);
}
