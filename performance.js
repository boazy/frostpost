// F3 or ?perf. All times are main-thread times, not GPU completion times.
const perfParams=new URLSearchParams(location.search);
const benchmarkTime=['day','night','trestle','winter','raid'].find(time=>time===perfParams.get('benchmark'));

// Matching day/night workloads use the real gameplay systems, never a save.
function benchmarkCamp(time){
  const s=newCamp();
  s.clock=time==='night'?22:12;
  s.territory={south:southPrices.length,west:wingPrices.length,east:wingPrices.length};s.built=3;
  s.gates.push('west','east');
  for(const n of nodes)if(n.k!==2&&inside(s,n))s.timers[n.slot]=-1;
  Object.assign(s.hero,{x:-50,y:305});
  Object.assign(s.heat,{level:3,seconds:360,shed:true,bunker:true});
  s.axe=3;s.hides=true;s.shop=true;s.cash=10000;
  s.depot={level:6,rail:true};
  layoutMarket(s);
  for(const i of plots.keys()){
    s.plants[i]={...newPlant(),speed:3,input:8,output:4,rail:i%2===0};
    activatePlant(s,i);
  }
  for(const k of townGoods.keys())s.warehouse[k]=80;
  s.village.homes.fill(3);
  for(let id=population(s);id<beds(s);id++){
    s.village.idle.push({...identity(id),k:-1,x:(id%8-3.5)*68,y:Math.floor(id/8)*96-72,stop:id%3,wait:0});
  }
  for(const [i,b] of s.counters.entries()){
    hire(s,6,i);
    Object.assign(s.workers.at(-1),{x:b.x+33,y:b.y-16});
    s.sales[b.k]=Math.ceil(requests.at(-1).at/reputationPoints[b.k]);
    b.served=s.sales[b.k];b.stock=12;
    for(let j=0;j<3;j++){
      const order=requests[(i*3+j)%requests.length];
      recordVisitor(b,order.type);
      b.queue.push({x:b.x,y:b.y+54+40*j,role:8+j,type:order.type,order:order.order});
    }
  }
  for(let i=0;i<9;i++)hire(s,i%3);
  for(let i=0;i<6;i++)hire(s,7);
  for(let i=0;i<8;i++)s.cars.push({x:depot.x,y:depot.y,load:0,wagons:1+i%4});
  if(time==='raid'){
    s.day=5;s.threats.known=2;
    s.defense.walls={north:1,east:2,west:3,south:4};
    s.defense.guards.north=true;
    threatStart(s,1,'north');
    const raid=s.threats.event;
    raid.t=5;
    s.hero.x=raid.x;s.hero.y=north(s)+85;
  }
  if(time==='winter'){
    s.weather.storms=1;
    s.weather.wait=0;
    winterTick(s,.2,false);
    s.weather.warning=5;
  }
  if(time==='trestle'){
    const crossing=geoCrossings[0],site=wildSites.find(lot=>lot.name==='North Star');
    s.backpack=2;
    Object.assign(s.hero,crossing.banks[0]);
    for(const tier of bridgeTiers){
      startBridge(s,crossing);
      for(const [k,n] of tier.need)s.bag[k]=n;
      supplyBridge(s,crossing,()=>{});
    }
    Object.assign(s.hero,{x:site.x,y:site.y});
    buildWild(s,site,wildDepot);
    switchOutpostRail(s,site);
    site.post(s).stock[0]=100;
    Object.assign(s.hero,crossing.banks[0]);
  }
  return s;
}
function performanceMeter(){
  const panel=document.createElement('pre');
  panel.style.cssText='position:fixed;z-index:20;left:50%;bottom:80px;transform:translateX(-50%);margin:0;padding:8px;background:#112334ea;color:white;border-radius:6px;font:11px/1.35 monospace;pointer-events:none';
  document.body.append(panel);
  const frames=[],costs=Object.create(null);
  let start=0,previous=0,uploads=0,bytes=0,quads=0,updates=0;
  return {
    panel,latest:null,
    pause(){previous=0},
    begin(now){
      if(!previous){
        start=now;frames.length=uploads=bytes=quads=updates=0;
        for(const key in costs)costs[key]=0;
      }else frames.push(now-previous);
      previous=now;
    },
    time(key,since){costs[key]=(costs[key]||0)+performance.now()-since},
    upload(w,h){uploads++;bytes+=w*h*4},
    batch(n){quads+=n},
    simulated(n){updates+=n},
    end(now){
      if(now-start<1000||!frames.length)return;
      frames.sort((a,b)=>a-b);
      const n=frames.length,avg=v=>+(v/n).toFixed(2),fps=Math.round(n*1000/(now-start));
      const result={fps,ms:avg(now-start),p95:+frames[Math.floor(n*.95)].toFixed(2)};
      for(const key in costs){result[key]=avg(costs[key]);costs[key]=0}
      const heap=performance.memory?.usedJSHeapSize;
      Object.assign(result,{visible:scene.length,updates:avg(updates),quads:avg(quads),uploads:avg(uploads),KiB:Math.round(bytes/n/1024)});
      result.backlog=Math.round(clock.pending*playerStep*1000);
      this.latest=result;
      panel.textContent=`${fps} FPS · ${result.ms} ms · p95 ${result.p95} ms\nSim ${result.sim} · freight ${result.freight||0} · paths ${result.paths||0}\nDraw ${result.draw} · sprites ${result.sprites} · ground ${result.ground}\nLight ${result.light} · map ${result.map} · save ${result.save||0}\n${scene.length} visible · ${result.updates} entity steps/frame\n${result.quads} quads · ${result.uploads} uploads · ${result.KiB} KiB${heap?'\nJS heap '+Math.round(heap/1048576)+' MiB':''}`;
      panel.append(`\nBacklog ${result.backlog} ms${benchmarkTime?' · '+benchmarkTime+' benchmark (not saved)':''}`);
      start=now;frames.length=uploads=bytes=quads=updates=0;
    }
  };
}
addEventListener('keydown',e=>{
  if(e.code!=='F3'||e.repeat)return;
  e.preventDefault();
  if(meter){meter.panel.remove();meter=null}else meter=performanceMeter();
});
if(benchmarkTime||perfParams.has('perf'))meter=performanceMeter();
