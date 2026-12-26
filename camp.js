// A stall shelves six of its largest unlocked order, limited by depot space.
const shelfOrders=6;
let meter=null;
const harvestSize=[5,14,1],plantCap=20,pondCapacity=12;
const valley={west:-1040,east:1040,north:-1040,south:1870};
const bounds={west:-3000,east:3000,north:-3000,south:3000};
const roles={0:'Logger',1:'Hunter',2:'Angler',6:'Clerk',7:'Porter'};
const fees={0:34,1:48,2:40,6:24,7:36};
// The first grove stays at its original distance from the starting gate.
const land=plots.slice(0,3).map((p,i)=>({name:'Claim',x:0,y:i?p.y:-286,cost:[12,34,60][i],material:[0,3,4][i],need:[5,3,4][i]}));
const carShop={x:150,y:plots[0].y,name:'Rail shop',price:45};
const railPrice=48;
const speedPrice=level=>30*(level+1);
const yard={x:0,y:49};
const backpacks=[
  {name:'Canvas satchel',batch:1},
  {name:'Trail pack',batch:2,price:32},
  {name:'Trapper’s frame',batch:5,price:120},
  {name:'Expedition pack',batch:10,price:320}
];
const stackLimit=20;
function packCap(s){return stackLimit*backpacks[s.backpack].batch}
function packRoom(s,k){return Math.max(0,packCap(s)-s.bag[k])}
function upgradePack(s){
  const next=backpacks[s.backpack+1];
  if(next&&s.cash>=next.price){s.cash-=next.price;s.backpack++}
}
const depotStep=20;
function depotCap(s){return 40+depotStep*s.depot.level}
function newPlant(){return {input:0,output:0,progress:0,speed:0,rail:false}}
function plantTime(p){return 3/(1+p.speed*.5)}
function stagedOutput(p){return p.platform?Math.min(plantCap,p.output):0}
function plantStored(p){return p.input+p.output-stagedOutput(p)}
function plantRoom(p){return plantCap-plantStored(p)}
function plantStorage(p){
  return `Storage ${plantStored(p)}/${plantCap}`+(p.platform?` · Platform ${stagedOutput(p)}/${plantCap}`:'');
}
// Earlier saves coupled land and plants, with one global freight upgrade.
function migrateIndustry(s){
  if(s.plants){
    for(const [i,p] of s.plants.entries()){
      if(!p||plantRoom(p)>=0)continue;
      const excess=-plantRoom(p);
      const k=plots[i].input,stored=Math.min(excess,Math.max(0,depotCap(s)-s.warehouse[k]));
      p.input-=excess;s.warehouse[k]+=stored;s.bag[k]+=excess-stored;
    }
    return;
  }
  s.plants=plots.map((_,i)=>i<s.built?newPlant():null);
  s.shop=!!s.rail;s.cars=[];
  if(s.rail){
    if(s.rail.load)s.bag[s.rail.cargo]+=s.rail.load;
    s.cars.push({x:carShop.x,y:carShop.y,load:0});
    s.depot.rail=true;
    for(const p of s.plants)if(p)p.rail=true;
  }
  delete s.rail;
  s.workers=s.workers.filter(w=>{
    if(w.k<3||w.k>=6){
      if(w.k===6){w.stall=w.lane??0;w.paused=!!s.paused}
      return true;
    }
    if(w.load)s.bag[w.cargo??w.k]+=w.load;
    s.cash+=[65,85,100][w.k-3];return false;
  });
  delete s.paused;
  for(const [i,p] of s.plants.entries())if(p)activatePlant(s,i);
}
const ponds=[{x:372,y:-60,k:2},{x:-405,y:-360,k:2},{x:355,y:-570,k:2}];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const nodes=[];
// Stable generation order keeps harvested sites identical across saves.
for(const [zone,p] of land.entries()){
  for(const [x,y] of [[-174,-19],[-110,23],[-44,-20],[26,21],[99,-20],[172,20]])nodes.push({x,y:p.y+y,zone,k:x===99?1:0});
}
for(let row=0;row<18;row++)for(let col=0;col<19;col++){
  const x=-615+col*68+(row%2)*27,y=-778+row*69+((row+col*13)%5)*6;
  if(Math.abs(x)<251&&y>-650&&y<260||Math.abs(x)<218&&y>=260)continue;
  if(ponds.some(p=>Math.hypot((x-p.x)*.8,y-p.y)<114))continue;
  nodes.push({x,y,k:(row*5+col*3)%8===0?1:0});
}
nodes.push(...ponds);
// Append infill rather than renumbering sites recorded in existing saves.
const originalCount=nodes.length;
for(let i=0;i<originalCount;i++){
  const n=nodes[i];
  if(n.zone!==undefined||n.k===2)continue;
  for(const [dx,dy] of [[-34,0],[-18,-34],[16,-34]]){
    const x=n.x+dx+i%7-3,y=n.y+dy+i%9-4;
    if(Math.abs(x)<251&&(y>-650&&y<260||Math.abs(x)<218&&y>=260))continue;
    if(ponds.some(p=>Math.hypot((x-p.x)*.8,y-p.y)<114))continue;
    nodes.push({x,y,k:0});
  }
}
for(const [zone,p] of land.entries()){
  for(const dy of [-41,0,41])for(let x=-187;x<=187;x+=34){
    const y=p.y+dy;
    if(nodes.some(n=>n.zone===zone&&(x-n.x)**2+(y-n.y)**2<27**2))continue;
    nodes.push({x,y,zone,k:x===-85&&dy===-41?1:0});
  }
}
// Append new packs after all legacy sites so harvested slots stay harvested.
const dens=[[-393,-65],[-472,199],[395,207],[526,-310],[-443,-602],[45,-742],[520,-692]];
nodes.filter(n=>n.k===1&&n.zone===undefined).forEach((n,i)=>{
  const [x,y]=dens[Math.floor(i/4)];
  n.x=x+(i%2?30:-30);n.y=y+(i%4<2?-26:26);
});
for(const [x,y] of dens){
  for(const [dx,dy] of [[0,-66],[0,66],[-68,0],[68,0]])nodes.push({x:x+dx,y:y+dy,k:1});
}
const icePacks=[];
for(const x of [-760,760])for(const y of [-710,-485,-260,-35,190,415])icePacks.push([x,y]);
for(const y of [-930,1760])for(const x of [-590,-350,-110,130,370,610])icePacks.push([x,y]);
for(const [x,y] of icePacks){
  for(let j=0;j<8;j++){
    const angle=j*Math.PI/4+x*.017;
    nodes.push({x:x+Math.cos(angle)*74,y:y+Math.sin(angle)*74,k:1});
  }
}
// Append southern groves so wider claims still require clearing without
// changing the harvest record of any existing tree or den.
for(let row=1;row<southPrices.length;row++){
  for(let x=-668;x<=668;x+=112)for(let j=0;j<3;j++){
    const y=146+row*southDepth+70+j*48;
    if(y>500)nodes.push({x:x+24*(j%2),y,k:0});
  }
}
appendWildGround();
nodes.forEach((n,i)=>n.slot=i);
const byKind=[0,1,2].map(k=>nodes.filter(n=>n.k===k));
const trails=[
  [-472,199,-393,-65],[-393,-65,-237,-65],[-393,-65,-237,-390],
  [-237,-390,-443,-602],[-443,-602,-237,-742],[-237,-742,520,-742],
  [520,-742,526,-310],[526,-310,395,207],[395,207,237,207],[526,-310,237,-310]
];
function onTrail(n){
  if(dens.some(([x,y])=>(x-n.x)**2+(y-n.y)**2<91**2))return true;
  return trails.some(([x,y,u,v])=>{
    const dx=u-x,dy=v-y,t=Math.max(0,Math.min(1,((n.x-x)*dx+(n.y-y)*dy)/(dx*dx+dy*dy)));
    return (x+dx*t-n.x)**2+(y+dy*t-n.y)**2<38**2;
  });
}
const paths=byKind[0].filter(n=>n.zone===undefined&&onTrail(n));
for(const tree of paths)tree.trail=true;
// Index permanent home positions. A bear can charge 58 units from home,
// or up to 112 in a district, so expand the search instead of reindexing.
// Pack the two signed 16-bit cell coordinates independently. The map spans
// more than 64 columns at several zoom levels.
function gridKey(x,y){return (x<<16)|(y&65535)}
function worldNode(slot){return slot>=firstOuterSlot?outerHome(slot):nodes[slot]}
function addToCell(cells,key,home){
  let cell=cells.get(key);
  if(!cell){cells.set(key,[home]);return}
  // Chunks can be visited in any order. Keep collision tie breaks stable.
  if(cell[cell.length-1].slot<home.slot)cell.push(home);
  else cell.splice(cell.findIndex(n=>n.slot>=home.slot),0,home);
}
function indexSites(sites,size){
  const cells=new Map();
  for(const site of sites){
    const cell=gridKey(Math.floor(site.x/size),Math.floor(site.y/size));
    addToCell(cells,cell,site);
  }
  return cells;
}
const treeCells=indexSites(byKind[0],64),bearCells=indexSites(byKind[1],160);
// Query permanent homes, padding for patrols and charges. Trees never move.
const bearReach=112;
function nearbySites(k,p,radius,out){
  if(k===2){out.push(...ponds);geoFish(p,radius,out);return}
  const cells=k===0?treeCells:bearCells,size=k===0?64:160;
  const span=radius+(k===1?bearReach:0);
  prepareArea(p.x,p.y,span+size);
  const right=Math.floor((p.x+span)/size),bottom=Math.floor((p.y+span)/size);
  for(let x=Math.floor((p.x-span)/size);x<=right;x++){
    for(let y=Math.floor((p.y-span)/size);y<=bottom;y++){
      const cell=cells.get(gridKey(x,y));
      if(cell)for(const home of cell)out.push(home);
    }
  }
}
const swingSites=[],heroSites=[];
const slotOrder=(a,b)=>a.slot-b.slot;
function populate(s){
  if(!(s.layout instanceof TownLayout))s.layout=new TownLayout(s.layout);
  if(!(s.streets instanceof StreetPlan))s.streets=new StreetPlan(s.streets);
  // Lodge hires are already in the saved worker list.
  delete s.lodges;
  s.reserves??=inventory();
  restoreWorld(s);
  for(let i=s.timers.length;i<nodes.length;i++){
    const zone=nodes[i].zone;
    s.timers.push(zone<s.built?-1:0);
  }
  if(!s.gates){
    s.gates=['north'];
    for(const tree of paths)s.timers[tree.slot]=-1;
    s.fish={};
    for(const pond of ponds){
      s.fish[pond.slot]={count:s.timers[pond.slot]?0:pondCapacity,refill:0};
      s.timers[pond.slot]=0;
    }
  }
  s.backpack??=0;
  // Crew once borrowed the player's tools; every trade now starts with its own basics.
  s.crewTools??=[0,0,0];
  s.drops??=[];
  if(!s.depot){
    const old=s.stores||[];
    const best=old.reduce((level,store)=>Math.max(level,store.level),0);
    s.depot={level:(40*2**best-40)/depotStep,rail:old.some(store=>store.rail)};
    delete s.stores;
    if(!s.hero.drop?.plant)delete s.hero.drop;
  }
  retireWorks(s);
  migrateIndustry(s);
  if(!s.sales){
    s.sales=inventory();
    for(const b of s.counters){
      // Legacy stalls only recorded their total, not the split before processing.
      if(b.k!==null)s.sales[b.k]=b.served;
    }
  }
  for(const b of s.counters){
    b.packed??=0;
    // Old queues used the order size as a sprite selector (1, 2, 4 or 6).
    if(b.queue.some(buyer=>!buyer.type)){
      b.queue.length=0;b.wait=0;delete b.nextOrder;
    }
  }
  for(const buyer of s.leaving)buyer.type??=customerTypes[[1,2,4,6].indexOf(buyer.order)]?.name??'Traveler';
  // Older saves could hold fractional payments.
  s.cash=Math.round(s.cash);
  s.fleetLevel??=0;
  initHeat(s);
  initVillage(s);
  initWild(s);
  initIndustry(s);
  initRailway(s);
  initTrade(s);
  initRuins(s);
  for(const [lane,b] of s.counters.entries()){
    if(b.k===null)continue;
    // Older saves did not record visitors. Only recover known encounters.
    if(b.served||boothReputation(s,lane))recordVisitor(b,'Traveler');
    for(const buyer of b.queue)recordVisitor(b,buyer.type);
    // Keep accepted orders, but return surplus shelf stock under the new cap.
    const excess=b.stock-stallCap(s,b);
    if(excess>0){b.stock-=excess;s.warehouse[b.k]+=excess}
  }
  for(const buyer of s.leaving){
    const lane=marketLane[buyer.cargo];
    if(lane!==undefined)recordVisitor(s.counters[lane],buyer.type);
  }
  // Older packs were unlimited. Keep the excess and room for inbound freight.
  for(const k of goods.keys()){
    const extra=Math.max(0,s.bag[k]-packCap(s));
    s.bag[k]-=extra;s.warehouse[k]+=extra;
    const deficit=-freightFree(s,'d'+k);
    if(deficit>0)s.depot.level+=Math.ceil(deficit/depotStep);
  }
  initGeography(s);
  initSurvival(s);
  initEconomy(s);
  initSeasons(s);
  initAchievements(s);
  return s;
}
// Distant patrols are a function of game time, never of camera visits. Blend
// from the last interactive pose after a charge instead of replaying ticks.
function live(s,n){
  if(n?.k!==1||n.slot===undefined)return n;
  const home=worldNode(n.slot),b=s.bears[n.slot]??={...home,phase:n.slot*2.4,face:1};
  const now=s.patrolTime,dt=now-(b.at??0);
  if(dt<=0||b.sample===now)return b;
  const rest=b.rest??={x:b.x,y:b.y,phase:b.phase,face:b.face};
  const phase=rest.phase+dt*(.55+n.slot%4*.08),blend=Math.min(1,dt/4);
  b.x=rest.x+(home.x+Math.sin(phase)*22-rest.x)*blend;
  b.y=rest.y+(home.y+Math.sin(phase*2)*13-rest.y)*blend;
  b.face=Math.cos(phase)*22>Math.cos(phase*2)*26?1:-1;
  b.phase=phase;b.sample=now;b.charging=b.engaged=false;
  return b;
}
const localPacks=new Set(),packHomes=[],hunters=[];
const encounters=new WeakMap();
const districtBears=byKind[1].filter(home=>home.zone!==undefined);
function activatePacks(actor){
  packHomes.length=0;
  nearbySites(1,actor,240,packHomes);
  for(const home of packHomes)if((actor.x-home.x)**2+(actor.y-home.y)**2<=300**2)localPacks.add(home);
}
function roam(s,dt,clock,away){
  let active=encounters.get(s);
  if(!active){active=[];encounters.set(s,active)}
  // A player can leave the area in one tick (travel or a restored save).
  for(const b of active)b.engaged=b.charging=false;
  active.length=0;
  localPacks.clear();hunters.length=0;
  for(const home of districtBears)localPacks.add(home);
  if(!away)activatePacks(s.hero);
  for(const w of s.workers)if(w.k===1&&!w.returning){
    hunters.push(w);activatePacks(w);
  }
  for(const home of localPacks){
    if(s.timers[home.slot])continue;
    const b=live(s,home);
    const hx=b.x-s.hero.x,hy=b.y-s.hero.y;
    let target=s.hero,range=away?Infinity:hx*hx+hy*hy,attacked=false;
    for(const hunter of hunters){
      const d=(hunter.x-b.x)**2+(hunter.y-b.y)**2;
      if(d<range){range=d;target=hunter}
      if(hunter.workingSite===home.slot&&hunter.work>0)attacked=true;
    }
    if(home.zone===undefined&&range>240**2)continue;
    if(clock)rememberPosition(clock,b,2);
    b.at=s.patrolTime+dt;b.rest=null;
    b.engaged=(!away&&s.hero.site===home.slot)||attacked;
    b.charging=false;
    if(b.engaged){active.push(b);continue}
    const close=Math.sqrt(range);
    // A short charge closes the distance but never pulls a bear out of its
    // clearing, through timber, or through the palisade into the settlement.
    b.charging=close<108&&close>27&&distance(home,target)<112&&!inside(s,target);
    if(b.charging)active.push(b);
    b.phase+=dt*(b.charging?1.45:.55+home.slot%4*.08);
    let x=home.x+Math.sin(b.phase)*(home.zone===undefined?22:34);
    let y=home.y+Math.sin(b.phase*2)*13;
    if(b.charging){
      const step=Math.min(125*dt,close-27)/close;
      x=b.x+(target.x-b.x)*step;y=b.y+(target.y-b.y)*step;
      if(home.zone!==undefined)y=Math.max(land[home.zone].y-52,Math.min(land[home.zone].y+52,y));
      else if((home.x-x)**2+(home.y-y)**2>58**2)continue;
    }else{
      const d=Math.hypot(x-b.x,y-b.y);
      if(d>45*dt){x=b.x+(x-b.x)*45*dt/d;y=b.y+(y-b.y)*45*dt/d}
    }
    if((s.hero.x-x)**2+(s.hero.y-y)**2<26**2||s.workers.some(a=>(a.x-x)**2+(a.y-y)**2<26**2))continue;
    // Den patrols stay within their cleared area. Only a charge or a
    // district patrol can cross a solid obstacle.
    if(b.charging||home.zone!==undefined){
      const next={x,y};
      if(inside(s,next)||wallBetween(s,b,next)||obstruction(s,b,next))continue;
    }
    b.face=Math.sign(x-b.x-y+b.y)||b.face;
    b.x=x;b.y=y;
  }
  s.patrolTime+=dt;
}
const inventory=()=>goods.map(()=>0);
const north=s=>-220-s.built*northDepth;
const south=s=>146+s.territory.south*southDepth;
const west=s=>-220-s.territory.west*wingWidth;
const east=s=>220+s.territory.east*wingWidth;
const hasSouthGate=s=>s.built>0||s.territory.south>0;
function available(s,n){return n.k===2?s.fish[n.slot].count>0:!s.timers[n.slot]}
const distanceToWork=n=>n.k===2?98:44;
function newCamp(){
  return populate({hero:{x:-56,y:-40,work:0},cash:0,axe:0,crewTools:[0,0,0],bag:inventory(),warehouse:inventory(),built:0,workers:[],timers:[],sold:0,
    territory:{south:0,west:0,east:0},counters:[],leaving:[],rail:null});
}
// Rebuild the four adjacent strips only when a wall moves. The corner
// belongs to whichever strip expands second, so it must be cleared too.
const frontiers=new WeakMap();
function expansionLots(s){
  const left=west(s),right=east(s),top=north(s),bottom=south(s);
  const previous=frontiers.get(s);
  if(previous&&previous.left===left&&previous.right===right&&previous.top===top&&previous.bottom===bottom)return previous.lots;
  const lots=[];
  function add(side,x,y,w,h,site){
    const sites=nodes.filter(n=>n.k!==2&&n.x>=x&&n.x<=x+w&&n.y>=y&&n.y<=y+h&&!inside(s,n));
    lots.push({side,x,y,w,h,site,sites});
  }
  if(land[s.built])add('north',left,top-northDepth,right-left,northDepth,land[s.built]);
  if(s.territory.south<southPrices.length)add('south',left,bottom,right-left,southDepth,{x:-30,y:bottom-42,name:'South',cost:southPrices[s.territory.south]});
  for(const side of ['west','east']){
    const level=s.territory[side];
    if(level>=wingPrices.length)continue;
    const w=side==='west';
    add(side,w?left-wingWidth:right,top,wingWidth,bottom-top,{x:w?left+32:right-32,y:-88,name:w?'West':'East',cost:wingPrices[level]});
  }
  frontiers.set(s,{left,right,top,bottom,lots});
  return lots;
}
function remaining(s,side='north'){
  const lot=expansionLots(s).find(l=>l.side===side);
  return lot?lot.sites.filter(n=>!s.timers[n.slot]).map(n=>live(s,n)):[];
}
function nearest(s,a,k,claimed){
  if(a===s.hero&&!packRoom(s,k))return;
  let best,range=Infinity;
  // A worker needs the globally closest unclaimed site. Skip cells whose
  // entire footprint (including wandering bears) is farther than the best.
  const size=k===0?64:160,pad=k===1?bearReach:0;
  const cells=k===0?treeCells:k===1?bearCells:null;
  function consider(cell){
    for(const home of cell){
      if(!available(s,home)||claimed?.has(home.slot))continue;
      const n=live(s,home),d=(a.x-n.x)**2+(a.y-n.y)**2;
      if(d<range||d===range&&n.slot<best.slot){best=n;range=d}
    }
  }
  if(!cells)consider(ponds);
  else{
    const col=Math.floor(a.x/size),row=Math.floor(a.y/size);
    const last=Math.ceil(Math.max(a.x-bounds.west,bounds.east-a.x,a.y-bounds.north,bounds.south-a.y)/size);
    const check=(i,j)=>{const cell=cells.get(gridKey(i,j));if(cell)consider(cell)};
    for(let r=0;r<=last;r++){
      // The next ring cannot beat a known result once its closest edge is
      // beyond range, even for a bear that strayed toward us.
      if((r-1)*size>Math.sqrt(range)+pad)break;
      prepareArea(a.x,a.y,(r+1)*size);
      for(let i=col-r;i<=col+r;i++){
        check(i,row-r);
        if(r)check(i,row+r);
      }
      for(let j=row-r+1;j<row+r;j++){check(col-r,j);check(col+r,j)}
    }
  }
  return best;
}
function walk(a,b,speed,dt,stop=0){
  const d=distance(a,b),step=Math.min(speed*dt,d-stop);
  if(step<.01)return false;
  a.face=Math.sign(b.x-a.x-b.y+a.y)||a.face||1;
  a.x+=(b.x-a.x)*step/d;a.y+=(b.y-a.y)*step/d;
  return true;
}
function inside(s,p){
  return p.x>=west(s)&&p.x<=east(s)&&p.y>=north(s)&&p.y<=south(s);
}
function wallBetween(s,a,b){
  const top=north(s),left=west(s),right=east(s),dx=b.x-a.x,dy=b.y-a.y;
  if((a.y<top)!==(b.y<top)){
    const x=a.x+dx*(top-a.y)/dy;
    if(x>=left&&x<=right&&!gateOpening(s,'north',x))return true;
  }
  const bottom=south(s);
  if((a.y>bottom)!==(b.y>bottom)){
    const x=a.x+dx*(bottom-a.y)/dy;
    if(x>=left&&x<=right&&!gateOpening(s,'south',x))return true;
  }
  if((a.x<left)!==(b.x<left)){
    const y=a.y+dy*(left-a.x)/dx;
    if(y>=top&&y<=bottom&&!gateOpening(s,'west',y))return true;
  }
  if((a.x>right)!==(b.x>right)){
    const y=a.y+dy*(right-a.x)/dx;
    if(y>=top&&y<=bottom&&!gateOpening(s,'east',y))return true;
  }
  return false;
}
// Route around the rectangular palisade. The shortest exterior detour has
// at most two corners; the last few steps through a gate follow its normal.
function outsideRoute(s,a,b){
  if(!wallBetween(s,a,b))return {next:b,length:distance(a,b)};
  const left=west(s)-8,right=east(s)+8;
  const corners=[{x:left,y:north(s)-8},{x:right,y:north(s)-8},{x:right,y:south(s)+8},{x:left,y:south(s)+8}];
  let next,length=Infinity;
  for(const first of corners){
    if(distance(a,first)<1||wallBetween(s,a,first))continue;
    for(const last of corners){
      if(wallBetween(s,first,last)||wallBetween(s,last,b))continue;
      const d=distance(a,first)+distance(first,last)+distance(last,b);
      if(d<length){length=d;next=first}
    }
  }
  return {next,length};
}
// Find the way through the wilds (geography.js), then around the palisade.
function route(s,a,b){
  if(!meter)return nextWaypoint(s,a,geoWaypoint(s,a,b));
  const start=performance.now(),target=nextWaypoint(s,a,geoWaypoint(s,a,b));
  meter.time('paths',start);
  return target;
}
function nextWaypoint(s,a,b){
  const fromCamp=inside(s,a),toCamp=inside(s,b);
  if(fromCamp===toCamp)return fromCamp?b:outsideRoute(s,a,b).next;
  // Once in the opening, keep crossing instead of returning to the outer
  // waypoint on frames where the remaining distance exceeds one step.
  if(!wallBetween(s,a,b))return b;
  let best=Infinity,next;
  for(const gate of townGates(s)){
    const outer=gate.outer;
    const path=outsideRoute(s,fromCamp?b:a,outer);
    const d=path.length+distance(fromCamp?a:b,gate);
    if(d>=best)continue;
    best=d;
    if(fromCamp)next=distance(a,gate)<1?outer:gate;
    else next=distance(a,outer)<1||distance(a,gate)<=8?gate:path.next;
  }
  return next;
}
// Workers following the market road must reach each turn before their normal
// unloading distance applies. Railcars stay on their direct tracks.
function roadWalk(s,a,b,speed,dt,stop=0){
  const next=route(s,a,b);
  const moved=walk(a,next,speed*streetSpeed(s,a),dt,next===b?stop:0);
  return moved||next!==b;
}
// Deep inside a palisade with no uncut tree, sapling or den, nothing can
// block a step: a tree outside is 19 units wide, and a bear stays within a
// 58-unit charge of a home outside the wall, blocking 26 around it. The scan
// for inner sites reruns only when a wall moves; until then, only the last
// remaining site is rechecked.
const clearTowns=new WeakMap(),interiorMargin=96;
function interiorClear(s,p){
  const left=west(s),right=east(s),top=north(s),bottom=south(s);
  if(p.x<left+interiorMargin||p.x>right-interiorMargin||p.y<top+interiorMargin||p.y>bottom-interiorMargin)return false;
  let town=clearTowns.get(s);
  if(!town||town.left!==left||town.right!==right||town.top!==top||town.bottom!==bottom){
    const standing=[];
    for(const k of [0,1])for(const n of byKind[k])if(s.timers[n.slot]!==-1&&inside(s,n))standing.push(n.slot);
    town={left,right,top,bottom,standing};
    clearTowns.set(s,town);
  }
  const standing=town.standing;
  while(standing.length&&s.timers[standing.at(-1)]===-1)standing.pop();
  return !standing.length;
}
function obstruction(s,a,p){
  if(interiorClear(s,p))return;
  prepareArea(p.x,p.y,bearReach+26);
  // A saved character already touching a trunk must still be able to back out.
  const closer=(n,r)=>{
    const d=(p.x-n.x)**2+(p.y-n.y)**2;
    return d<r*r&&d<(a.x-n.x)**2+(a.y-n.y)**2;
  };
  for(let x=Math.floor((p.x-19)/64);x<=Math.floor((p.x+19)/64);x++){
    for(let y=Math.floor((p.y-19)/64);y<=Math.floor((p.y+19)/64);y++){
      const cell=treeCells.get(gridKey(x,y));
      if(cell)for(const tree of cell)if(!s.timers[tree.slot]&&closer(tree,19))return tree;
    }
  }
  const span=bearReach+26;
  for(let x=Math.floor((p.x-span)/160);x<=Math.floor((p.x+span)/160);x++){
    for(let y=Math.floor((p.y-span)/160);y<=Math.floor((p.y+span)/160);y++){
      const cell=bearCells.get(gridKey(x,y));
      if(!cell)continue;
      for(const home of cell){
        if(s.timers[home.slot])continue;
        const bear=live(s,home);
        if(bear!==a&&closer(bear,26))return bear;
      }
    }
  }
}
// Blocked is not arrived. The caller keeps its destination while clearing.
function fieldWalk(s,a,b,speed,dt,stop=0,manual=false){
  if(!manual)b=locationOf(s,b);
  const next=manual?b:route(s,a,b);
  a.block=null;a.moving=false;
  if(next===b&&distance(a,b)<=stop+.01)return true;
  const p={x:a.x,y:a.y};
  let left=speed*dt;
  while(left>0){
    const boost=streetSpeed(s,a)*geoPace(s,a);
    const step=Math.min(7,left*boost);left-=step/boost;
    if(!walk(p,next,step,1,next===b?stop:0))break;
    if(wallBetween(s,a,p))break;
    // Rivers and rock stop a step; a steered walker slides along the bank.
    if(geoBlocked(s,a,p)&&!(manual&&geoSlide(s,a,p)))break;
    const blocker=obstruction(s,a,p);
    if(blocker){a.block=blocker.slot;break}
    a.x=p.x;a.y=p.y;a.face=p.face;a.moving=true;
  }
  if(next!==b||distance(a,b)>stop+.01)return false;
  a.moving=false;
  return true;
}
function stock(s,k){return s.bag[k]+s.warehouse[k]}
// null locks all present and future stock. Only construction may spend the floor.
function surplus(s,k){
  const floor=s.reserves[k];
  return floor===null?0:Math.max(0,stock(s,k)-floor);
}
function buildingStock(s,k){
  return stock(s,k)+(s.plants[producer[k]]?.output??0);
}
function setReserve(s,k,floor){
  if(floor!==null&&(!Number.isSafeInteger(floor)||floor<0))return;
  s.reserves[k]=floor;
  // Rescue already committed goods first. Returned stock uses the matching
  // depot, then the pack, so an overfull building never destroys resources.
  let needed=floor===null?Infinity:Math.max(0,floor-stock(s,k));
  function recall(source,field){
    const n=Math.min(needed,source[field]);
    if(!n)return;
    source[field]-=n;needed-=n;
    returnCargo(s,k,n);
  }
  const stall=s.counters[marketLane[k]];
  if(stall?.k===k){
    recall(stall,'stock');
    recall(stall,'packed');
    if(!stall.stock&&!stall.packed)stall.wait=0;
  }
  if(k===0)recall(s.heat,'logs');
  if(s.heat.local[k])recall(s.heat.local,k);
  for(const site of consumers[k]){
    const plant=s.plants[site.plant];
    if(!plant)continue;
    recall(plant,'input');
    if(plant.input<2)plant.progress=0;
  }
  freightFleet(s,v=>{
    if(v.job?.k!==k||v.job.to[0]==='d')return;
    if(v.load)recall(v,'load');
    if(!v.load){delete v.job;delete v.cargo;v.moving=false}
    else delete v.job.want;
  });
}
// Only uncommitted inventory and standing resources can fund future builds.
// Anything already on a shelf or in a delivery is committed to customers.
function forSale(s,k){
  const held=stock(s,k),raw=k%3,free=surplus(s,k);
  if(!free||raw===2||k>=6)return free;
  const direct=raw===0&&s.built===0?land[0].need:0;
  const project=land[raw+1];
  const finished=s.built<=raw+1?project.need:0;
  let required=direct+2*Math.max(0,finished-stock(s,raw+3));
  if(k>=3)required=direct+2*finished-stock(s,raw);
  for(const n of nodes){
    if(required<=0)return free;
    if(n.k===raw&&!s.timers[n.slot])required-=harvestSize[raw];
  }
  const reserve=k<3?required:Math.ceil(required/2);
  return Math.min(free,Math.max(0,held-reserve));
}
function spend(s,k,n){
  economyUse(s,k,n);
  if(s.reserves[k]!==null)s.reserves[k]=Math.max(0,s.reserves[k]-n);
  const take=Math.min(n,s.bag[k]);s.bag[k]-=take;n-=take;
  const stored=Math.min(n,s.warehouse[k]);s.warehouse[k]-=stored;n-=stored;
  if(n)s.plants[producer[k]].output-=n;
}
const toolNames=['Hatchet','Iron axe','Double axe','Chainsaw'];
const axeFees=[16,46,92];
function upgrade(s){if(s.cash>=axeFees[s.axe])s.cash-=axeFees[s.axe++]}
// Each gathering trade owns modest tools, separate from the player's kit:
// no chainsaw and one target per swing or cast. Better tools work faster
// and fill one more batch before the walk home.
const crewTools=[
  {names:['Hatchet','Iron axe','Double axe'],fees:[60,150]},
  {names:['Hatchet','Iron axe','Double axe'],fees:[70,170]},
  {names:['Willow rod','Ash rod','Twin rod'],fees:[50,130]}
];
const crewSpeed=[1,1.1,1.2];
function crewToolPrice(s,k){return crewTools[k].fees[s.crewTools[k]]??Infinity}
function upgradeCrewTool(s,k){
  const price=crewToolPrice(s,k);
  if(s.cash<price)return false;
  s.cash-=price;s.crewTools[k]++;
  return true;
}
// The player uses tier 0–3. A gatherer uses its trade's tier 0–2, even
// while clearing another resource from its path.
function toolSpeed(s,a){return a===s.hero?1+s.axe*.5:crewSpeed[s.crewTools[a.k]]}
function toolTargets(s,a){return a===s.hero?1+s.axe:1}
// Five logs per tree: at full crew speed, travel and unloading keep one
// logger below a heated sawmill's two logs per second.
function duration(s,k,a=s.hero){
  const seconds=k===0?(a===s.hero?1.05:2.5):k===1?1.65:1.25;
  return seconds/toolSpeed(s,a);
}
function hired(s,k,stall){return s.workers.find(w=>w.k===k&&(k!==6||w.stall===stall))}
function porterCount(s){return s.workers.reduce((count,w)=>count+(w.k===7),0)}
function hirePrice(s,k){return k===7?fees[k]+22*porterCount(s):fees[k]}
function hire(s,k,stall){
  return assign(s,availableSettlers(s)[0],{k,stall});
}
function activatePlant(s,i){
  const {input,output}=plots[i],counter=s.counters[marketLane[output]];
  const unsold=counter.stock+(counter.packed||0);
  if(unsold&&counter.k===input){
    returnCargo(s,input,unsold);
    counter.stock=counter.packed=0;
  }
  if(counter.k!==output){
    counter.wait=0;
    counter.queue.length=0;
  }
  counter.k=output;
}
// Each square is generated from current prerequisites. Recheck on arrival:
// a moving player may lose the materials or spend cash before getting there.
function offers(s){
  const result=[];
  function tile(site,title,price,apply,dx=0,dy=0,materials=null){
    const pos=locationOf(s,site);
    result.push({site,title,price,apply,x:pos.x+dx,y:pos.y+dy,materials,upgrade:dy>0});
  }
  for(const {side,site,sites} of expansionLots(s)){
    if(sites.some(n=>!s.timers[n.slot]))continue;
    const northward=side==='north';
    tile(site,northward?'Claim':`Claim ${side}`,site.cost,()=>{
      if(northward){spend(s,site.material,site.need);s.built++}
      else s.territory[side]++;
      layoutMarket(s);
    },0,0,northward?site:null);
  }
  heatOffers(s,tile);
  cabinOffers(s,tile);
  for(const side of ['west','east'])if(!gateOpening(s,side,0)){
    const g=gateAt(s,side);
    tile(g,side==='west'?'West gate':'East gate',streetCosts.gate,()=>s.gates.push(side),-Math.sign(g.x)*12,0);
  }
  tile(depot,'Capacity',80+60*s.depot.level,()=>s.depot.level++,36,36);
  for(const [i,site] of plots.entries()){
    const p=s.plants[i];
    if(!p&&requirement(s,site))continue;
    if(!p)tile(site,site.name,site.price,()=>{s.plants[i]=newPlant();activatePlant(s,i)});
    else if(p.speed<4)tile(site,'Speed',speedPrice(p.speed),()=>p.speed++,36,36);
  }
  if(s.built&&!s.shop)tile(carShop,carShop.name,carShop.price,()=>s.shop=true);
  return result;
}
function shortMaterials(s,t){
  const m=t.materials;
  return !!m&&buildingStock(s,m.material)<m.need;
}
function purchaseReserve(s,t){
  if(!shortMaterials(s,t))return;
  const {material,need}=t.materials;
  const current=s.reserves[material];
  if(current!==null)return Math.min(Number.MAX_SAFE_INTEGER,current+need);
}
function affordable(s,t){
  return s.cash>=t.price&&!shortMaterials(s,t)&&(!fuelSites.includes(t.site)||warm(s,t.site));
}
function buy(s,chosen){
  const t=offers(s).find(o=>o.title===chosen.title&&o.x===chosen.x&&o.y===chosen.y&&
    (o.site===chosen.site||!s.layout.plotOf(chosen.site)));
  if(!t||distance(s.hero,t)>24||!affordable(s,t))return false;
  s.cash-=t.price;t.apply();
  if(t.materials||t.title.startsWith('Claim ')||t.site.plant!==undefined&&!t.upgrade)invalidateRail(s);
  return true;
}
function discover(s,k,emit){
  const counter=s.counters[marketLane[k]];
  if(counter.x===undefined||counter.k!==null&&counter.k>=k)return;
  counter.k=k;
  invalidateRail(s);
  emit(counter,null,k,0,'Counter open');
}
// A finite harvest can exceed the remaining pack space. Leave the rest
// at the source so the player can clear a path and return for it later.
function packLoot(s,at,k,count,emit,sound){
  const taken=Math.min(count,packRoom(s,k));
  s.bag[k]+=taken;
  if(count>taken)s.drops.push({x:at.x,y:at.y,k,count:count-taken});
  emit(at,s.hero,k,taken,null,sound);
}
function collectDrops(s,emit){
  for(let i=s.drops.length-1;i>=0;i--){
    const drop=s.drops[i],k=drop.k;
    if(distance(drop,s.hero)>54)continue;
    const n=Math.min(drop.count,packRoom(s,k));
    if(!n)continue;
    s.bag[k]+=n;drop.count-=n;
    emit(drop,s.hero,k,n);
    if(!drop.count)s.drops.splice(i,1);
  }
}
function gather(s,n,a,emit){
  const k=n.k,limit=toolTargets(s,a);
  let count=0;
  if(k===2){
    const pool=s.fish[n.slot];
    count=Math.min(limit,pool.count,a===s.hero?packRoom(s,k):Infinity);
    if(!count)return;
    pool.count-=count;
    emit(n,a,k,count,null,'splash');
  }else{
    const hit=target=>{
      s.timers[target.slot]=-1;
      if(k===0)forestChanged(s,target.slot);
      const sound=k===0?'timber':'bear';
      count+=harvestSize[k];
      if(a===s.hero)packLoot(s,target,k,harvestSize[k],emit,sound);
      else emit(target,a,k,harvestSize[k],null,sound);
    };
    hit(n);
    if(limit>1){
      swingSites.length=0;
      nearbySites(k,n,80,swingSites);
      swingSites.sort(slotOrder);
      for(const home of swingSites){
        if(count>=limit*harvestSize[k])break;
        if(s.timers[home.slot])continue;
        const other=live(s,home);
        if(distance(a,other)<50+12*s.axe&&distance(n,other)<80&&!wallBetween(s,a,other))hit(other);
      }
    }
  }
  discover(s,k,emit);
  economyHarvest(s,k,count);
  if(k===1){
    const hides=count/harvestSize[1]*4;
    economyHarvest(s,10,hides);
    s.hides=true;discover(s,10,emit);
    if(a===s.hero)packLoot(s,n,10,hides,emit);
    else {a.extra??=inventory();a.extra[10]+=hides;emit(n,a,10,hides)}
  }
  if(a!==s.hero){a.load+=count;a.cargo=k}
  else if(k===2)s.bag[k]+=count;
}
function supplyPlant(s,i,emit,limit=Infinity){
  const p=s.plants[i];
  if(!p||distance(s.hero,locationOf(s,plots[i]))>57)return;
  const k=plots[i].input;
  const n=Math.min(limit,s.bag[k],feedable(s,i),freightFree(s,'p'+i));
  if(n>0){s.bag[k]-=n;p.input+=n;emit(s.hero,plots[i],k,n)}
}
function takeOutput(s,i,emit){
  const p=s.plants[i];
  if(!p||!p.output||distance(s.hero,locationOf(s,plots[i]))>57)return;
  const k=plots[i].output;
  const count=Math.min(p.output,packRoom(s,k));
  if(count){s.bag[k]+=count;p.output-=count;emit(plots[i],s.hero,k,count)}
}
function processPlants(s,dt,emit){
  for(const [i,p] of s.plants.entries()){
    if(!p||p.input<2)continue;
    p.progress+=dt*buildingRate(s,plots[i]);
    if(p.progress>=plantTime(p)){
      p.progress-=plantTime(p);p.input-=2;p.output++;
      const k=plots[i].output;
      economyUse(s,plots[i].input,2);economyProduce(s,k,1);
      emit(plots[i],null,k,0,`+1 ${goods[k]}`);
    }
  }
}
function stockShelf(s,b,dt,emit){
  b.cooldown=Math.max(0,(b.cooldown||0)-dt);
  if(b.cooldown||b.stock>=stallCap(s,b)||!s.bag[b.k]||!forSale(s,b.k))return;
  s.bag[b.k]--;b.stock++;b.cooldown=.07;
  emit(s.hero,b,b.k,1);
}
function unloadDepot(s,emit){
  if(distance(s.hero,locationOf(s,depot))>54)return false;
  let moved=false;
  for(const k of goods.keys()){
    if(!s.bag[k])continue;
    const n=Math.min(s.bag[k],freightFree(s,'d'+k));
    if(n<=0)continue;
    s.bag[k]-=n;s.warehouse[k]+=n;moved=true;
    emit(s.hero,depot,k,n);
  }
  return moved;
}
function withdraw(s,k,emit){
  if(distance(s.hero,locationOf(s,depot))>54)return;
  const n=Math.min(s.warehouse[k],packRoom(s,k));
  if(n){s.warehouse[k]-=n;s.bag[k]+=n;emit(depot,s.hero,k,n)}
}
// Transfer only what fit on arrival. Movement cancels unsent units without
// needing a refund, and a saved trip can resume with the same remaining count.
function startDrop(s,site){
  const k=site.input;
  const amount=Math.min(s.bag[k],feedable(s,site.plant),freightFree(s,'p'+site.plant));
  if(amount<=0)return false;
  s.hero.drop={k,site:site.plant,left:amount,batch:Math.ceil(amount/24),delay:0};
  return true;
}
function dropStep(s,dt,emit){
  const h=s.hero,d=h.drop;
  if(!d)return;
  if(h.moving){delete h.drop;return}
  d.delay-=dt;
  if(d.delay>0)return;
  const before=s.bag[d.k],limit=Math.min(d.left,d.batch);
  supplyPlant(s,d.site??d.k,emit,limit);
  const moved=before-s.bag[d.k];
  d.left-=moved;d.delay+=.059;
  if(!d.left||!moved)delete h.drop;
}
function runGatherer(s,w,dt,emit,claimed,decide){
  const cargo=w.cargo??w.k;
  let target;
  if(!w.load||w.more){
    target=live(s,worldNode(w.site));
    if(!target||!available(s,target)||claimed.has(w.site)){
      if(!decide){w.moving=false;w.work=0;return}
      target=nearest(s,w,w.k,claimed);
      w.site=target?.slot;
    }
    if(target)claimed.add(target.slot);
    else w.more=0;
  }
  const delivering=w.load&&!w.more;
  if(delivering){
    const depotRoom=freightFree(s,'d'+cargo)>0;
    const floor=s.reserves[cargo];
    // Branching recipes share the raw depot and let dispatch balance both lines.
    const sites=consumers[cargo].filter(d=>s.plants[d.plant]&&s.railway.imports[d.plant]?.mode!=='paused');
    const site=sites.find(d=>freightFree(s,'p'+d.plant)>0);
    if(site&&floor!==null&&stock(s,cargo)>=floor&&(!depotRoom||(!s.depot.rail&&sites.length===1)))target=site;
    else if(depotRoom)target=depot;
  }
  w.moving=false;
  if(!target){w.work=0;return}
  const arrived=fieldWalk(s,w,target,146*walkingSpeed(s),dt,delivering?36:distanceToWork(target)-6);
  if(arrived&&delivering){
    const plant=s.plants[target.plant];
    const count=Math.min(w.load,freightFree(s,plant?'p'+target.plant:'d'+cargo));
    if(plant)plant.input+=count;
    else s.warehouse[cargo]+=count;
    emit(w,target,cargo,count);w.load-=count;
    if(!w.load&&w.extra){
      const next=w.extra.findIndex(Boolean);
      if(next<0)delete w.extra;
      else {w.load=w.extra[next];w.extra[next]=0;w.cargo=next}
    }
    w.work=0;return;
  }
  if(!arrived){
    if(w.block===null){w.work=0;return}
    target=live(s,worldNode(w.block));
  }
  if(w.workingSite!==target.slot)w.work=0;
  w.action=target.k;w.workingSite=target.slot;
  w.work+=dt;
  if(w.work<duration(s,w.action,w))return;
  w.work=0;
  if(w.load&&cargo!==target.k){
    w.extra??=inventory();w.extra[cargo]+=w.load;w.load=0;
  }
  const first=!w.load;
  gather(s,target,w,emit);
  w.more=!delivering&&target.k===w.k?(first?s.village.packs:Math.max(0,w.more-1)):0;
  if(w.more)delete w.site;
}
const customerTypes=[
  {name:'Traveler',orders:[[1,0],[2,20],[3,60]],bonus:0},
  {name:'Family',orders:[[5,150],[10,400],[15,1000]],bonus:5},
  {name:'Sled merchant',orders:[[25,2500],[50,7500]],bonus:10},
  {name:'Caravan',orders:[[100,25000]],bonus:25}
];
const requests=customerTypes.flatMap(type=>type.orders.map(([order,at])=>({type:type.name,order,at,bonus:type.bonus})));
function recordVisitor(b,type){
  if(!b.visitors.includes(type))b.visitors.push(type);
}
// Nested cutoffs keep smaller requests in circulation even late in the game.
function orderChance(points,i){
  if(!i)return 1;
  const at=requests[i].at;
  if(points<at)return 0;
  const progress=(points-at)/(points+at);
  return (.96-.09*i)*(.28+.72*progress);
}
function chooseRequest(points,roll){
  for(let i=requests.length-1;i>0;i--)if(roll<orderChance(points,i))return requests[i];
  return requests[0];
}
function largestOrder(points){
  for(let i=requests.length-1;i>0;i--)if(points>=requests[i].at)return requests[i].order;
  return 1;
}
function stallCap(s,b){
  const points=boothReputation(s,marketLane[b.k]);
  return Math.min(shelfOrders*largestOrder(points),Math.floor(depotCap(s)/3));
}
function orderValue(k,buyer){
  const type=customerTypes.find(t=>t.name===buyer.type);
  return Math.round(prices[k]*buyer.order*(100+type.bonus)/100);
}
function leaveQueue(s,b){
  const buyer=b.queue.shift();
  buyer.serving=0;buyer.exit=b.x+52;buyer.moving=true;
  buyer.endY=b.y+158;b.wait=0;s.leaving.push(buyer);
  return buyer;
}
function customers(s,dt,emit,storing,clock){
  for(let i=s.leaving.length-1;i>=0;i--){
    const b=s.leaving[i],travel=movementStep(s,b,clock,dt);
    if(!travel)continue;
    if(b.x<b.exit)walk(b,{x:b.exit,y:b.y},108,travel);
    else if(!walk(b,{x:b.exit,y:(b.endY??398)},108,travel))s.leaving.splice(i,1);
  }
  s.hero.serving=0;
  for(const [lane,b] of s.counters.entries()){
    if(b.k===null)continue;
    const assigned=hired(s,6,lane);
    const clerk=assigned&&!assigned.returning?assigned:null;
    if(clerk){
      clerk.work=0;
      clerk.moving=roadWalk(s,clerk,{x:b.x+33,y:b.y-16},170*walkingSpeed(s),dt);
    }
    if(b.queue.length<3){
      const points=boothReputation(s,lane);
      const request=requests.find(r=>r.order===b.nextOrder&&r.at<=points)??chooseRequest(points,Math.random());
      delete b.nextOrder;
      recordVisitor(b,request.type);
      b.queue.push({x:b.x,y:b.y+158,moving:true,role:8+(b.served+b.queue.length)%3,order:request.order,type:request.type});
    }
    for(let i=0;i<b.queue.length;i++){
      const buyer=b.queue[i],y=b.y+54+i*40;
      if(!buyer.moving&&buyer.x===b.x&&buyer.y===y)continue;
      const travel=movementStep(s,buyer,clock,dt);
      if(travel)buyer.moving=walk(buyer,{x:b.x,y},115,travel);
      else buyer.moving=true;
    }
    const local=!storing&&distance(s.hero,b)<60;
    if(local)stockShelf(s,b,dt,emit);
    const serving=clerk&&!clerk.paused&&!clerk.moving;
    const front=b.queue[0];
    front.serving=0;
    // Orders larger than the shelf are packed behind it. Packing is not a
    // sale: a departing customer's goods remain available for the next buyer.
    if(!front.moving&&front.order>b.packed+b.stock){
      b.wait=0;
      // The shelf can grow past a partly packed order; it stays a large order.
      const large=front.order>stallCap(s,b)||b.packed>0;
      if(large&&b.stock&&(local||serving)){
        b.packed+=b.stock;b.stock=0;front.waiting=0;
      }else if(front.order>1){
        front.waiting=(front.waiting||0)+dt;
        if(front.waiting>=(large?24:5)){
          leaveQueue(s,b);
          b.nextOrder=1;
        }
      }
      continue;
    }
    front.waiting=0;
    if(front.moving||!local&&!serving){b.wait=0;continue}
    b.wait+=dt*buildingRate(s,b);
    front.face=1;front.serving=b.wait;
    if(serving){clerk.face=-1;clerk.work=b.wait}
    else s.hero.serving=b.wait;
    if(b.wait<.62)continue;
    const buyer=leaveQueue(s,b),units=buyer.order,k=b.k;
    const payment=orderValue(k,buyer);
    const packed=Math.min(units,b.packed);
    b.packed-=packed;b.stock-=units-packed;
    b.served+=units;
    recordSale(s,k,units,payment);
    buyer.cargo=k;
    emit(b,buyer,k,units,`+$${payment}`,'sale');
  }
}
function recordSale(s,k,units,payment){
  const lane=marketLane[k];
  s.sold+=units;s.sales[k]+=units;s.cash+=payment;
  economySale(s,k,units,payment);
  if(lane===undefined)return;
  const after=boothReputation(s,lane),before=after-units*reputationPoints[k];
  const unlocked=largestOrder(after);
  if(unlocked>largestOrder(before))s.counters[lane].nextOrder=unlocked;
}
// Keep the phase of the 12-tick economy cycle and unprocessed play time
// across saves. Render poses and cached routes are never persisted.
const playerStep=1/60,maxUpdates=3;
function simulationClock(saved){
  return {step:saved?.phase??0,pending:saved?.pending??0,remainder:saved?.remainder??0,poses:new WeakMap(),lanes:null};
}
function simulationTime(clock){
  return {phase:clock.step%12,pending:clock.pending,remainder:clock.remainder};
}
function rememberPosition(clock,a,period){
  let p=clock.poses.get(a);
  if(!p){p={};clock.poses.set(a,p)}
  p.x=a.x;p.y=a.y;p.step=clock.step;p.period=period;
  if(meter)meter.simulated(1);
}
function renderPosition(clock,a){
  const p=clock.poses.get(a);
  if(!p)return a;
  const age=clock.step-p.step+clock.remainder/playerStep;
  if(age>=p.period)return a;
  const t=age/p.period;
  p.render??={};
  p.render.x=p.x+(a.x-p.x)*t;p.render.y=p.y+(a.y-p.y)*t;
  return p.render;
}
function advanceSimulation(clock,dt,step){
  const elapsed=clock.remainder+dt;
  const due=Math.floor((elapsed+1e-10)/playerStep);
  clock.remainder=Math.max(0,elapsed-due*playerStep);
  clock.pending+=due;
  for(let left=maxUpdates;left&&clock.pending;left--){
    // Normally combine only player-only ticks with their following town tick.
    // Below 10 FPS also merge motion, stopping at dispatch (2), distant
    // movement (6, 12) and economy (12). Never advance more than 100 ms.
    let ticks=1;
    if(clock.pending>left&&clock.step%2===0){
      const phase=clock.step%12;
      const deadline=phase===0?2:phase<6?6:12;
      ticks=clock.pending>left*2?Math.min(clock.pending-clock.pending%2,deadline-phase):2;
    }
    clock.pending-=ticks;
    clock.step+=ticks;
    if(step(ticks*playerStep)===false)break;
  }
}
// Cosmetic movement may run more slowly in the distance. Keep interactive
// carriers at the normal town cadence so handoffs never depend on the camera.
function movementStep(s,a,clock,dt){
  if(!clock)return dt;
  const period=(a.x-s.hero.x)**2+(a.y-s.hero.y)**2>360**2?6:2;
  if(clock.step%period)return 0;
  rememberPosition(clock,a,period);
  return period===2?dt:period*playerStep;
}
function rememberTown(clock,s){
  for(const a of s.workers)rememberPosition(clock,a,2);
  if(s.heat.stoker)rememberPosition(clock,s.heat.stoker,2);
  for(const a of s.cars)rememberPosition(clock,a,2);
}
const claimedSites=new Set();
function tick(s,dt,emit,preferred,clock,away=!!s.visiting){
  const townDt=!clock?dt:clock.step%2===0?Math.max(2*playerStep,dt):0;
  let economy=0;
  if(townDt){
    if(clock)rememberTown(clock,s);
    economy=townStep(s,townDt,emit,clock,away);
  }
  if(!away)playerActions(s,dt,emit,preferred);
  if(townDt)customers(s,townDt,emit,away||preferred===depot,clock);
  if(economy)journalTick(s,economy,false);
}
function townStep(s,dt,emit,clock,away,offline=null){
  const decide=!clock||clock.step%12===2;
  const economy=clock?clock.step%12===0?12*playerStep:0:dt;
  if(economy){
    if(!offline){
      winterTick(s,economy,away);
      if(!s.weather.severity)threatTick(s,economy,emit,away);
    }
    advanceClimate(s,economy);
    geoTick(s,economy);
    traderTick(s,economy,!!offline);
  }
  if(!offline)roam(s,dt,clock,away);
  if(economy)for(const p of ponds){
    const pool=s.fish[p.slot];
    if(pool.count<pondCapacity){
      pool.refill+=economy;
      if(pool.refill>=4){pool.count++;pool.refill-=4}
    }
  }
  villageTick(s,dt,emit,clock,economy,!!offline);
  claimedSites.clear();
  for(const w of s.workers)if(w.k<3&&!w.returning){
    if(w.outpost)runWildWorker(s,w,dt,emit,claimedSites,decide);
    else if(!offline||!(offline.idle.get(w)>offline.now)){
      runGatherer(s,w,dt,emit,claimedSites,decide);
      if(offline&&!w.load&&w.site===undefined)offline.idle.set(w,offline.now+offlineIdleWait);
    }
  }
  if(economy)processPlants(s,economy,emit);
  if(economy&&s.outposts.length)settlementTick(s,economy,emit);
  if(economy&&s.trailLodge)trailEconomy(s,economy);
  if(s.wild.posts.length)wildTick(s,dt,economy,emit,clock);
  const dispatchStart=meter?performance.now():0;
  freight(s,dt,emit,clock,decide);
  meter?.time('freight',dispatchStart);
  return economy;
}
function journalTick(s,dt,offline){
  // Include the final customer sale before closing a bucket or pausing a festival.
  economyTick(s,dt,offline);
  seasonTick(s,dt,offline);
  if(!offline)achievementTick(s);
}
function playerActions(s,dt,emit,preferred){
  const station=plots.findIndex((site,i)=>s.plants[i]&&distance(s.hero,locationOf(s,site))<42);
  if(station>=0&&!s.hero.moving&&!preferred&&!s.hero.drop&&s.hero.unloaded!==station)startDrop(s,plots[station]);
  if(station<0||!s.hero.moving)s.hero.unloaded=station;
  dropStep(s,dt,emit);
  const h=s.hero;
  if(s.drops.length)collectDrops(s,emit);
  // Finish the current swing even as a closer trunk comes into range.
  const current=live(s,worldNode(h.site));
  const blocker=live(s,worldNode(h.block));
  // The axe keeps working with a full pack; packLoot leaves the excess at the
  // source. Fishing needs room because a full catch would empty the pond.
  const reachable=n=>n?.slot!==undefined&&(n.k!==2||packRoom(s,2)>0)&&
    available(s,n)&&(n.x-h.x)**2+(n.y-h.y)**2<=distanceToWork(n)**2&&!wallBetween(s,h,n);
  const target=live(s,preferred);
  let n=reachable(blocker)?blocker:reachable(target)?target:reachable(current)?current:null;
  // Otherwise take the closest target within reach. A closer one behind a
  // wall or beyond working range must not hide a reachable one.
  if(!n){
    let range=Infinity;
    heroSites.length=0;
    nearbySites(0,h,44,heroSites);nearbySites(1,h,44,heroSites);
    nearbySites(2,h,98,heroSites);
    for(const home of heroSites){
      const other=live(s,home);
      if(!reachable(other))continue;
      const d=(h.x-other.x)**2+(h.y-other.y)**2;
      if(d<range||d===range&&other.slot<n.slot){range=d;n=other}
    }
  }
  const k=n?.k??null;
  if(k===null||h.site!==n.slot||h.action!==k)h.work=0;
  h.action=k;h.site=n?.slot;
  if(k!==null){
    h.face=Math.sign(n.x-h.x-n.y+h.y)||h.face;
    h.work+=dt;
    if(h.work>=duration(s,k)){
      h.work=0;
      gather(s,n,h,emit);
    }
  }
}
