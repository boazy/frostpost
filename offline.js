// Offline progress runs the real town economy in fixed steps while the hero is
// away. Every unit harvested, hauled, processed and sold goes through the same
// engine code as live play, so stock, reserves, capacities and fuel bound it.
// Raids, storms, trade deadlines and the hero's own trail survival stay paused.
// Purely visual motion (idle villagers strolling, bear patrols) is skipped.
const offlineLimit=8*3600,offlineStep=.5,offlineReportEvery=300,offlineIdleWait=15;
const offlineMarks=[];
const offlineStopNames=['trees','bear dens'];

// Mutates a revived camp. Returns credited seconds, net cash, units sold,
// gross harvest and plant output by good, and plain-text bottlenecks.
// onProgress(doneSeconds), when given, hears every ~300 simulated seconds.
function offlineProgress(s,seconds,onProgress){
  const credit=Number.isFinite(seconds)?Math.min(offlineLimit,Math.max(0,seconds)):0;
  const report={seconds:credit,cash:0,sold:0,harvested:inventory(),produced:inventory(),stops:[]};
  const cash=s.cash,sold=s.sold,notes={counts:new Map(),checks:0,once:new Set()};
  const emit=offlineTally(report),offline={now:0,idle:new Map()};
  const paused=offlinePause(s);
  try{
    let done=0,check=offlineReportEvery;
    while(done<credit-1e-9){
      const dt=Math.min(offlineStep,credit-done);
      offline.now=done;
      offlineMarkRemote(s);
      townStep(s,dt,emit,null,true,offline);
      offlineCountRemote(s,report);
      customers(s,dt,emit,true,null);
      journalTick(s,dt,true);
      done+=dt;
      if(done>=check-1e-9||done>=credit-1e-9){
        offlineObserve(s,report,notes);
        check+=offlineReportEvery;
        if(onProgress&&done<credit-1e-9)onProgress(Math.round(done));
      }
    }
  }finally{offlineResume(s,paused)}
  if(credit)achievementTick(s);
  report.cash=s.cash-cash;report.sold=s.sold-sold;
  report.stops=offlineStops(s,seconds,credit,paused,notes);
  return report;
}
// Counts harvest and plant output from the engine's own effect events.
function offlineTally(report){
  return (from,to,k,count,text,cue)=>{
    if(cue==='timber'||cue==='bear'||cue==='splash')report.harvested[k]+=count;
    else if(k===10&&!cue&&to&&from?.k===1&&from.slot!==undefined)report.harvested[10]+=count;
    else if(!cue&&!count&&to===null&&text?.startsWith('+1 '))report.produced[k]++;
  };
}

// ------------------------------------------------------------ paused hazards
function offlinePause(s){
  const weather=s.weather,raid=s.threats?.event??null;
  // A storm in progress keeps its remaining time; while away, the sky is clear.
  s.weather={...weather,wait:Infinity,warning:0,remaining:0,severity:0};
  if(s.threats)s.threats.event=null;
  return {weather,raid};
}
function offlineResume(s,paused){
  s.weather=paused.weather;
  if(s.threats)s.threats.event=paused.raid;
}
// ------------------------------------------------------------ remote output
// Remote works report output only through their timers: a settlement
// workshop's progress wraps once per batch, a trail lodge's clock once per haul.
function offlineMarkRemote(s){
  offlineMarks.length=0;
  for(const site of settlements){
    const post=site.post(s);
    if(post)for(const k of site.products)offlineMarks.push(post.progress[k],post.stock[k]);
  }
  if(s.trailLodge)offlineEachLodge(s,(camp,d)=>offlineMarks.push(d.clock,d.trees,d.bears,d.stock[0],d.stock[camp.food]));
}
function offlineCountRemote(s,report){
  let i=0;
  for(const site of settlements){
    const post=site.post(s);
    if(!post)continue;
    for(const k of site.products){
      const progress=offlineMarks[i],stock=offlineMarks[i+1];
      i+=2;
      if(!(post.progress[k]<progress))continue;
      // A mine digs two units but keeps only what fits in storage.
      if(remoteWorks[k].input===undefined)report.harvested[k]+=Math.min(localCapacity,stock+2)-stock;
      else report.produced[k]++;
    }
  }
  if(!s.trailLodge)return;
  offlineEachLodge(s,(camp,d)=>{
    const clock=offlineMarks[i],trees=offlineMarks[i+1],bears=offlineMarks[i+2],wood=offlineMarks[i+3],food=offlineMarks[i+4];
    i+=5;
    if(!(d.clock<clock))return;
    if(d.trees<trees)report.harvested[0]+=Math.min(3,cacheSpace-wood);
    const k=camp.food;
    if(k===1){if(d.bears<bears)report.harvested[1]+=Math.min(4,cacheSpace-food)}
    else if(food<cacheSpace)report.harvested[k]+=Math.min(2,cacheSpace-food);
  });
}
function offlineEachLodge(s,visit){
  for(const site of trailSites){
    const t=trailProgress(s,site);
    if(!t)continue;
    for(let i=0;i<t.completed;i++){
      const d=t.camps[i];
      if(d?.lodge)visit(trailFor(site)[i],d);
    }
  }
}

// ------------------------------------------------------------ bottlenecks
function offlineAvailable(s,site,k){
  const post=site.post(s);
  if(!post)return 0;
  let count=0;
  for(const n of wildCandidates(site,post))if(n.k===k&&!s.timers[n.slot]&&!inside(s,n))count++;
  return count;
}
// A condition seen in at least half the checks becomes a stop. Lasting
// changes such as a felled forest are reported once seen.
function offlineObserve(s,report,notes){
  notes.checks++;
  const seen=new Set(),note=text=>seen.add(text);
  const working=report.harvested.map((n,k)=>n+report.produced[k]);
  for(const k of goods.keys()){
    if(s.warehouse[k]>=depotCap(s)&&working[k]>0)note(`Depot full of ${goods[k]}; raise its capacity`);
  }
  for(const {site,reason} of shortages(s)){
    if(site.plant!==undefined){
      note(reason.startsWith('Collect')?`${site.name} filled up with ${goods[site.output]}`:`${site.name} ran short of ${goods[site.input]}`);
      continue;
    }
    const lane=s.counters.indexOf(site),k=site.k,held=s.warehouse[k],floor=s.reserves[k];
    if(!held)note(`${boothNames[lane]} stall ran out of ${goods[k]}`);
    else if(floor===null||held<=floor)note(`Your reserve keeps ${goods[k]} off the ${boothNames[lane]} stall`);
    else note(`${boothNames[lane]} stall waited for ${goods[k]} deliveries`);
  }
  if(s.heat.level&&burnTime(s)<=0)note('The furnace ran out of fuel; work slowed down');
  for(const k of [0,1]){
    const crew=s.workers.find(w=>w.k===k&&!w.outpost&&!w.returning);
    if(crew&&!nearest(s,crew,k))notes.once.add(`No ${offlineStopNames[k]} left within reach of the town crews`);
  }
  s.wild.posts.forEach((post,n)=>{
    if(!post)return;
    const site=wildSites[n],cap=wildCap(post);
    post.stock.forEach((v,k)=>{if(v>=cap)note(`${site.name} storage is full of ${goods[k]}`)});
    for(const k of wildGoods(post.kind)){
      if(k<2&&wildCrew(s,site)&&!offlineAvailable(s,site,k))notes.once.add(`${site.name} has no ${offlineStopNames[k]} left in range`);
    }
  });
  for(const site of settlements){
    const post=site.post(s);
    if(!post)continue;
    for(const k of site.products)if(post.built[k]&&post.stock[k]>=localCapacity-1)note(`${site.name} storage is full of ${goods[k]}`);
  }
  for(const text of seen)notes.counts.set(text,(notes.counts.get(text)||0)+1);
}
function offlineStops(s,seconds,credit,paused,notes){
  const stops=[];
  if(seconds>credit&&credit===offlineLimit)stops.push('Only 8 hours of absence count; the rest was not credited');
  for(const text of notes.once)stops.push(text);
  for(const [text,count] of notes.counts)if(count*2>=notes.checks)stops.push(text);
  const w=paused.weather;
  if(w?.remaining>0||w?.warning>0)stops.push(`${winterFronts[w.severity-1]?.name??'Storm'} paused until you return`);
  if(paused.raid)stops.push(`${threatKinds[paused.raid.kind].name} paused at the ${paused.raid.side} wall until you return`);
  return stops;
}
