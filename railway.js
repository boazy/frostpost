// Routes are identified by the role of a station, never by its current plot
// or product. A market switch follows the booth when its product changes.
function initRailway(s){
  s.railway??={axis:'vertical',showTracks:true,imports:[],exports:[],market:[]};
  for(const car of s.cars)car.wagons??=1;
  invalidateRail(s);
}
function linePolicy(s,lane,create=false){
  if(lane.to==='s')return s.railway.station;
  if(lane.to==='h0')return;
  const outbound=lane.from[0]==='p',i=Number((outbound?lane.from:lane.to).slice(1));
  const group=outbound?s.railway.exports:lane.to[0]==='p'?s.railway.imports:s.railway.market;
  if(create)group[i]??={};
  return group[i];
}
function lanePriority(s,lane){
  if(lane.to==='h0')return 3;
  return linePolicy(s,lane)?.priority??s.village.priorities[lane.k];
}
function setLanePriority(s,lane,level){
  if(lane.to==='h0'||![null,0,1,2].includes(level))return false;
  linePolicy(s,lane,true).priority=level;
  return true;
}
function setService(s,lane,mode){
  if(!['auto','porter','paused'].includes(mode))return false;
  if(lane.to==='s'&&mode==='porter')return false;
  if(lane.to==='h0'){
    if(mode==='porter'||!s.heat.rail)return false;
    s.heat.auto=mode==='auto';
  }else linePolicy(s,lane,true).mode=mode;
  return true;
}
const maxWagons=4;
function wagonCapacity(s){return FREIGHT.load.car+s.fleetLevel*4}
function trainCapacity(s,car){return wagonCapacity(s)*(car.wagons??1)}
function wagonLoad(s,car,index){
  const capacity=wagonCapacity(s);
  return Math.min(capacity,Math.max(0,car.load-index*capacity));
}
const platformPrice=60;
// Settlement products wait in the town depot like any other stock. The
// station sells them for cash only: they have no market booth to build
// reputation, while s.sales and s.sold still keep their lifetime totals.
function settlementExport(k){return k>=townGoods.length}
function exportOrigin(k){return settlementExport(k)?remoteWorks[k].site:null}
function setExport(s,k){
  const station=s.railway.station;
  if(!station||k!==null&&(!goods[k]||!resourceOpen(s,k)))return false;
  station.k=k;station.mode='auto';station.priority=null;
  return true;
}
function exportValue(k,n){return Math.round(prices[k]*n*1.1)}
// Units a train may collect now: unreserved depot stock not already claimed.
function exportReady(s,k){
  return Math.max(0,Math.min(s.warehouse[k],forSale(s,k))-freightClaimed(s,'d'+k));
}
function sellShipment(s,k,n){
  const station=s.railway.station,payment=exportValue(k,n);
  station.earned+=payment;station.shipped+=n;
  recordSale(s,k,n,payment);
  return payment;
}
function railOffers(s){
  if(!s.shop)return [];
  const orders=[{title:'Car +1',site:carShop,price:35+s.cars.length*20}];
  if(!s.cars.length)return orders;
  if(s.fleetLevel<2)orders.push({title:'Fleet',site:carShop,price:80*(s.fleetLevel+1)});
  for(const car of s.cars){
    const n=car.wagons??1;
    if(n<maxWagons)orders.push({title:'Wagon',site:carShop,car,price:20+15*n});
  }
  if(!s.depot.rail)orders.push({title:'Rail',site:depot,price:railPrice});
  else if(!s.railway.station)orders.push({title:'Trade station',site:carShop,price:120});
  for(const [i,p] of s.plants.entries()){
    if(!p)continue;
    if(!p.rail)orders.push({title:'Rail',site:plots[i],price:railPrice});
    else if(!p.platform)orders.push({title:'Loading platform',site:plots[i],price:platformPrice});
  }
  if(!s.heat.rail)orders.push({title:'Fuel rail',site:hearth,price:65});
  return orders;
}
function buyRail(s,chosen){
  const order=railOffers(s).find(o=>o.title===chosen.title&&o.site===chosen.site&&o.car===chosen.car&&o.price===chosen.price);
  if(!order||s.cash<order.price)return false;
  s.cash-=order.price;
  switch(order.title){
    case 'Car +1':{
      const {x,y}=locationOf(s,carShop);
      s.cars.push({x,y,load:0,wagons:1});break;
    }
    case 'Wagon':order.car.wagons=(order.car.wagons??1)+1;break;
    case 'Fleet':s.fleetLevel++;break;
    case 'Loading platform':s.plants[order.site.plant].platform=true;break;
    case 'Trade station':s.railway.station={k:null,earned:0,shipped:0};break;
    case 'Rail':{
      const owner=order.site===depot?s.depot:s.plants[order.site.plant];
      owner.rail=true;break;
    }
    case 'Fuel rail':{
      if(s.heat.stoker){
        const paid=s.heat.stoker.paid??stokerCost;
        assign(s,s.heat.stoker,{k:-1});s.cash+=paid;
      }
      s.heat.rail=s.heat.auto=true;break;
    }
  }
  if(order.title!=='Fleet'&&order.title!=='Wagon'&&(order.title!=='Car +1'||s.cars.length===1))invalidateRail(s);
  return true;
}
function setRailAxis(s,axis){
  if(axis!=='vertical'&&axis!=='horizontal')return false;
  s.railway.axis=axis;invalidateRail(s);
  const net=railNetwork(s);
  for(const car of s.cars)if(!car.job?.trip)snapToTrack(net,car);
  return true;
}
function railStopName(site){
  return site.queue?`${goods[site.k]} stall`:site.name;
}
function railSite(s,id){
  const i=Number(id.slice(1));
  switch(id[0]){
    case 'd':return depot;
    case 'p':return plots[i];
    case 'c':return s.counters[i];
    case 'h':return hearth;
    case 's':return carShop;
    case 'w':return wildSites[i];
  }
}
const railMaps=new WeakMap();
function invalidateRail(s){railMaps.delete(s)}
// Each platform joins one cross-track. Split the shared spine exactly at
// those junctions, so rendering and motion use the same connected tree.
function railNetwork(s){
  const cached=railMaps.get(s);
  if(cached)return cached;
  const vertical=s.railway.axis==='vertical',along=vertical?'y':'x',across=vertical?'x':'y';
  const spine=vertical?44:0;
  const network={segments:[],stops:[],junctions:[],bySite:new Map(),along,across,spine,time:0};
  railMaps.set(s,network);
  if(!s.cars.length)return network;
  const branches=new Map();
  function connect(site){
    if(network.bySite.has(site))return;
    const pos=locationOf(s,site);
    const stop={site,x:pos.x,y:Math.round((pos.y+(site.queue?-40:36))/44)*44,ready:0};
    network.stops.push(stop);network.bySite.set(site,stop);
    const row=stop[along];
    if(!branches.has(row))branches.set(row,new Set([spine]));
    branches.get(row).add(stop[across]);
  }
  for(const lane of freightLanes(s))if(lane.connected){
    connect(railSite(s,lane.from));connect(railSite(s,lane.to));
  }
  // The yard lead is always available, even when the last factory is
  // demolished and a loaded train must return stranded goods to the depot.
  connect(depot);connect(carShop);
  const rows=[...branches.keys()].sort((a,b)=>a-b);
  let last;
  for(const row of rows){
    let previous;
    const junction={[along]:row,[across]:spine};
    if(last)network.segments.push({a:last,b:junction});
    last=junction;
    const points=branches.get(row);
    if(points.size>1)network.junctions.push(junction);
    for(const offset of [...points].sort((a,b)=>a-b)){
      const point=offset===spine?junction:{[along]:row,[across]:offset};
      if(previous)network.segments.push({a:previous,b:point});
      previous=point;
    }
  }
  return network;
}
function railStop(s,id){return railNetwork(s).bySite.get(railSite(s,id))??null}
function railWaypoints(net,start,end){
  const {along,across,spine}=net,points=[start];
  if(start[along]!==end[along]){
    if(start[across]!==spine)points.push({[along]:start[along],[across]:spine});
    if(end[across]!==spine)points.push({[along]:end[along],[across]:spine});
  }
  points.push(end);return points;
}
function railPath(s,from,to){
  const a=railStop(s,from),b=railStop(s,to);
  return a&&b?railWaypoints(railNetwork(s),a,b):[];
}
// Legacy carts may be between old endpoints. A layout edit can also remove
// a branch. Rejoin at the closest point without unloading or duplicating cargo.
function snapToTrack(net,car){
  let best=Infinity,x=car.x,y=car.y;
  for(const {a,b} of net.segments){
    const px=Math.max(a.x,Math.min(b.x,car.x)),py=Math.max(a.y,Math.min(b.y,car.y));
    const d=(car.x-px)**2+(car.y-py)**2;
    if(d<best){x=px;y=py;best=d}
    if(!d)break;
  }
  car.x=x;car.y=y;
}
const railTrips=new WeakMap();
function driveTrain(s,car,id,speed,dt){
  const net=railNetwork(s),end=railStop(s,id);
  let trip=railTrips.get(car);
  if(!trip||trip.net!==net||trip.end!==end){
    snapToTrack(net,car);
    const path=railWaypoints(net,{x:car.x,y:car.y},end);
    // Meter departures by the length of the preceding train. The platform
    // holds the next train (and its reservation) until the last wagon clears.
    const origin=net.stops.find(p=>p.x===car.x&&p.y===car.y);
    const depart=origin&&origin!==end?Math.max(net.time,origin.ready):net.time;
    if(origin&&origin!==end)origin.ready=depart+(car.wagons+1)*wagonSpacing(s)/speed;
    trip={net,end,path,index:1,depart};railTrips.set(car,trip);
  }
  car.waiting=net.time<trip.depart;
  if(car.waiting)return true;
  return driveRailPath(car,trip,speed,dt);
}
function driveRailPath(car,trip,speed,dt){
  let left=speed*dt;
  while(trip.index<trip.path.length){
    const target=trip.path[trip.index],d=distance(car,target);
    if(d>.001){
      if(left<=0)return true;
      car.face=Math.sign(target.x-car.x-target.y+car.y)||car.face||1;
      if(d>left){car.x+=(target.x-car.x)*left/d;car.y+=(target.y-car.y)*left/d;return true}
      left-=d;
    }
    car.x=target.x;car.y=target.y;trip.index++;
  }
  return false;
}
// An outpost spur uses only trestles, never a ford or a pedestrian bridge.
// Locomotives use the town network to reach the depot before taking the spur.
function outpostTrain(s,site){return s.cars.find(car=>car.job?.outpost&&railSite(s,car.job.from)===site)}
function outpostLine(s,site){
  if(!s.depot.rail||!s.cars.length||!s.geo.bridges.some(b=>b?.tier===3))return null;
  const hub=railStop(s,'d0'),route=geoRoute(s,hub,site,'train',false);
  if(!route.rail)return null;
  const pts=wildPath(s,hub,site.x,site.y,0,1,0,route.pts),path=[];
  for(let i=0;i<pts.length;i+=3){
    const x=pts[i],y=pts[i+1],last=path.at(-1);
    if(!last||x!==last.x||y!==last.y)path.push({x,y});
  }
  return path;
}
function switchOutpostRail(s,site){
  const post=site.post(s);
  if(!post||!atWildSite(s,site)||outpostTrain(s,site))return false;
  if(!post.rail){
    const path=outpostLine(s,site);
    if(!path)return false;
    clearRoad(s,path.flatMap(p=>[p.x,p.y]));
  }
  post.rail=!post.rail;invalidateRail(s);
  return true;
}
function dispatchOutpostTrain(s,car){
  const wild=s.wild;
  for(let i=0;i<wild.posts.length;i++){
    const n=((wild.nextRail??0)+i)%wild.posts.length,post=wild.posts[n];
    if(!post?.rail||post.nextRail>wild.now||!post.stock.some(Boolean))continue;
    const site=wildSites[n];
    if(outpostTrain(s,site))continue;
    for(let offset=0;offset<goods.length;offset++){
      const k=((post.nextGood??0)+offset)%goods.length;
      if(!post.stock[k])continue;
      const want=Math.min(trainCapacity(s,car),post.stock[k],wildStorageRoom(s,null,k));
      if(want<=0)continue;
      car.job={outpost:true,from:'w'+n,to:'d'+k,k,want};
      post.nextGood=(k+1)%goods.length;wild.nextRail=n+1;
      return;
    }
  }
}
function runOutpostTrain(s,car,dt,emit){
  const job=car.job,site=railSite(s,job.from),post=site.post(s),speed=FREIGHT.speed.car+s.fleetLevel*65;
  if(!job.trip){
    car.moving=driveTrain(s,car,job.to,speed,dt);
    if(car.moving)return;
    railTrips.delete(car);
    const path=outpostLine(s,site);
    if(!path){delete car.job;return}
    job.trip={path,index:1};
  }
  const trip=job.trip;
  car.moving=driveRailPath(car,trip,speed,dt);
  if(car.moving)return;
  if(job.want){
    // The player may have collected some of the stock before the train arrived.
    car.load=Math.min(job.want,post.stock[job.k]);
    delete job.want;
    if(car.load){
      car.cargo=job.k;post.stock[job.k]-=car.load;
      emit(site,car,job.k,car.load);
    }
    trip.path.reverse();trip.index=1;
    return;
  }
  const n=Math.min(car.load,freightRoom(s,job.to));
  if(n>0){
    freightPut(s,job.to,n);car.load-=n;post.delivered+=n;
    emit(car,depot,job.k,n);
  }
  if(car.load)return;
  delete car.job;delete car.cargo;
  post.nextRail=s.wild.now+2;
  snapToTrack(railNetwork(s),car);
}
// Position wagons by distance back along the actual bends of the trip.
// Cars emerge from the platform in order, rather than stacking at departure.
const trainViews=new WeakMap();
function wagonSpacing(s){return 49+6*s.fleetLevel}
function trainParts(s,car,head=car){
  const trip=car.job?.trip??railTrips.get(car);
  let view=trainViews.get(car);
  if(!view){view={parts:[],pool:[]};trainViews.set(car,view)}
  const {parts,pool}=view;parts.length=0;
  if(!trip||trip.net&&trip.net!==railNetwork(s))return parts;
  const gap=wagonSpacing(s);
  let x=head.x,y=head.y,back=gap,index=Math.min(trip.index,trip.path.length-1)-1;
  for(let i=0;i<(car.wagons??1)&&index>=0;){
    const point=trip.path[index],dx=point.x-x,dy=point.y-y,d=Math.hypot(dx,dy);
    if(d<back){back-=d;x=point.x;y=point.y;index--;continue}
    x+=dx*back/d;y+=dy*back/d;
    const part=pool[i]??={};
    part.x=x;part.y=y;part.face=Math.sign(dy-dx)||1;part.moving=car.moving;
    part.cargo=car.cargo;part.load=wagonLoad(s,car,i);
    parts.push(part);back=gap;i++;
  }
  return parts;
}
