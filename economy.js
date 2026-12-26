// The economy ledger keeps lifetime totals, recent rates by good, revenue
// history and recurring bottlenecks. Engine code records each unit once, at
// the moment it is harvested, produced, used or sold. economyTick advances
// the ledger's own clock at the end of each economy step, live or offline, so
// every rate and chart measures simulated time rather than wall-clock time.
const economyMinute=60,economySlots=6,economyRecent=30,economyLong=24,economyLongSpan=1200;
const economyCheckEvery=20,economyIssueCap=24,economyFade=.75,economyShown=.4;
const economyNone=Object.freeze({revenue:0,harvested:0,produced:0,used:0});
const economySeen=[];
// Saved issue ids are kind*64+index. Append kinds; never renumber them.
const economyKind={idle:1,crew:2,wildCrew:3,depot:4,plantFull:5,plantStarved:6,plantReserve:7,plantHaul:8,
  stallEmpty:9,stallReserve:10,stallHaul:11,haulBusy:12,haulNone:13,fuel:14,wildFull:15,settleFull:16,clerk:17};
const economyKinds=18;

function economyLedger(){
  const size=economySlots*goods.length;
  return {
    clock:0,check:economyCheckEvery,estimated:0,
    total:{revenue:0,harvested:0,produced:0,used:0},
    made:new Array(size).fill(0),used:new Array(size).fill(0),sold:new Array(size).fill(0),
    income:new Array(economyRecent).fill(0),away:new Array(economyRecent).fill(0),
    history:new Array(economyLong).fill(0),historyAway:new Array(economyLong).fill(0),
    issues:[]
  };
}
const economyAmount=v=>typeof v==='number'&&v>=0&&v<=Number.MAX_SAFE_INTEGER;
const economyRing=(v,length)=>Array.isArray(v)&&v.length===length&&v.every(economyAmount);
function economyIssueList(v){
  if(!Array.isArray(v)||v.length%2||v.length>economyIssueCap*2)return false;
  for(let i=0;i<v.length;i+=2){
    if(!Number.isInteger(v[i])||v[i]<64||v[i]>=economyKinds*64||!(v[i+1]>=0&&v[i+1]<=1))return false;
  }
  return true;
}
// Saves are untrusted. Keep what is well formed, reset the rest. Older camps
// start with lower-bound totals estimated from their sales ledger.
function initEconomy(s){
  const saved=s.economy,e=economyLedger();
  if(saved===null||typeof saved!=='object'||Array.isArray(saved)){
    for(const k of goods.keys()){
      const n=s.sales?.[k]??0;
      if(!economyAmount(n)||!n)continue;
      e.estimated=1;
      e.total.revenue+=n*prices[k];
      const raw=k<townGoods.length?producer[k]<0:remoteWorks[k]?.input===undefined;
      e.total[raw?'harvested':'produced']+=n;
    }
    s.economy=e;return;
  }
  if(economyAmount(saved.clock))e.clock=saved.clock;
  if(saved.estimated===1)e.estimated=1;
  if(saved.check>0&&saved.check<=economyCheckEvery)e.check=saved.check;
  const total=saved.total;
  if(total&&typeof total==='object')for(const key of Object.keys(e.total))if(economyAmount(total[key]))e.total[key]=total[key];
  const size=economySlots*goods.length;
  for(const key of ['made','used','sold'])if(economyRing(saved[key],size))e[key]=saved[key];
  for(const key of ['income','away'])if(economyRing(saved[key],economyRecent))e[key]=saved[key];
  for(const key of ['history','historyAway'])if(economyRing(saved[key],economyLong))e[key]=saved[key];
  if(economyIssueList(saved.issues))e.issues=saved.issues;
  s.economy=e;
}
// Cumulative totals for achievements. Callers must not modify the result.
function economyTotals(s){return s.economy?.total??economyNone}

// ------------------------------------------------------------ recording
function economySlot(e){return Math.floor(e.clock/economyMinute)%economySlots*goods.length}
function economyHarvest(s,k,n){
  const e=s.economy;
  if(!e||!(n>0))return;
  e.total.harvested+=n;e.made[economySlot(e)+k]+=n;
}
function economyProduce(s,k,n){
  const e=s.economy;
  if(!e||!(n>0))return;
  e.total.produced+=n;e.made[economySlot(e)+k]+=n;
}
function economyUse(s,k,n){
  const e=s.economy;
  if(!e||!(n>0))return;
  e.total.used+=n;e.used[economySlot(e)+k]+=n;
}
function economySale(s,k,units,payment){
  const e=s.economy;
  if(!e)return;
  e.sold[economySlot(e)+k]+=units;
  if(!(payment>0))return;
  e.total.revenue+=payment;
  e.income[Math.floor(e.clock/economyMinute)%economyRecent]+=payment;
  e.history[Math.floor(e.clock/economyLongSpan)%economyLong]+=payment;
}

// ------------------------------------------------------------ clock
// Clear each bucket as the clock enters it. Events recorded during a step
// belong to the bucket where the step began, and so does time spent away.
function economyRoll(rings,width,count,span,before,after){
  const from=Math.floor(before/span),to=Math.floor(after/span);
  for(let m=Math.max(from+1,to-count+1);m<=to;m++){
    const at=m%count*width;
    for(const ring of rings)ring.fill(0,at,at+width);
  }
}
function economyTick(s,dt,offline=false){
  const e=s.economy;
  if(!e||!(dt>0))return;
  const before=e.clock,after=before+dt;
  if(offline){
    e.away[Math.floor(before/economyMinute)%economyRecent]+=dt;
    e.historyAway[Math.floor(before/economyLongSpan)%economyLong]+=dt;
  }
  economyRoll([e.made,e.used,e.sold],goods.length,economySlots,economyMinute,before,after);
  economyRoll([e.income,e.away],1,economyRecent,economyMinute,before,after);
  economyRoll([e.history,e.historyAway],1,economyLong,economyLongSpan,before,after);
  e.clock=after;
  e.check-=dt;
  if(e.check<=0){
    e.check=Math.max(1e-6,e.check+economyCheckEvery);
    economySample(s,e);
  }
}

// ------------------------------------------------------------ rates
// Seconds covered by the rate window: five whole minutes plus the current one.
function economyWindow(s){
  const e=s.economy;
  return e?Math.min(e.clock,(economySlots-1)*economyMinute+e.clock%economyMinute):0;
}
// Units per minute over the rate window. ring is 'made', 'used' or 'sold'.
function economyRate(s,ring,k){
  const e=s.economy,seconds=economyWindow(s);
  if(!e||seconds<1)return 0;
  let n=0;
  for(let i=k;i<e[ring].length;i+=goods.length)n+=e[ring][i];
  return n*economyMinute/seconds;
}
function economyIncomeRate(s){
  const e=s.economy,seconds=economyWindow(s);
  if(!e||seconds<1)return 0;
  const now=Math.floor(e.clock/economyMinute);
  let n=0;
  for(let m=now-economySlots+1;m<=now;m++)if(m>=0)n+=e.income[m%economyRecent];
  return n*economyMinute/seconds;
}
// Oldest first. Each bar: {revenue, away (0–1), seconds covered}.
function economyHistory(s,long){
  const e=s.economy??economyLedger();
  const span=long?economyLongSpan:economyMinute,count=long?economyLong:economyRecent;
  const income=long?e.history:e.income,away=long?e.historyAway:e.away;
  const now=Math.floor(e.clock/span),bars=[];
  for(let m=now-count+1;m<=now;m++){
    if(m<0){bars.push({revenue:0,away:0,seconds:0});continue}
    const seconds=m<now?span:e.clock-now*span;
    bars.push({revenue:income[m%count],away:seconds>0?Math.min(1,away[m%count]/seconds):0,seconds});
  }
  return bars;
}

// ------------------------------------------------------------ bottlenecks
// Conditions are sampled every 20 simulated seconds. Each score fades by a
// quarter per check, so a condition shows after two checks in a row and
// clears about a minute after it stops. The same samples run while away.
function economySample(s,e){
  const seen=economyScan(s,economySeen),issues=e.issues,gain=1-economyFade;
  for(let i=1;i<issues.length;i+=2)issues[i]*=economyFade;
  for(const id of seen){
    let at=-1;
    for(let i=0;i<issues.length;i+=2)if(issues[i]===id){at=i;break}
    if(at<0){
      if(issues.length<economyIssueCap*2){issues.push(id,0);at=issues.length-2}
      else{
        at=1;
        for(let i=3;i<issues.length;i+=2)if(issues[i]<issues[at])at=i;
        at--;
        if(issues[at+1]>=gain)continue;
        issues[at]=id;issues[at+1]=0;
      }
    }
    issues[at+1]=Math.min(1,Math.round((issues[at+1]+gain)*1000)/1000);
  }
  let keep=0;
  for(let i=0;i<issues.length;i+=2){
    const score=Math.round(issues[i+1]*1000)/1000;
    if(score<.05)continue;
    issues[keep++]=issues[i];issues[keep++]=score;
  }
  issues.length=keep;
}
function economyMadeRecently(s,k){
  const e=s.economy;
  if(!e)return false;
  for(let i=k;i<e.made.length;i+=goods.length)if(e.made[i])return true;
  return false;
}
// Writes the ids of every condition present now into out and returns it.
function economyScan(s,out){
  out.length=0;
  const add=(kind,index)=>{
    const id=kind*64+index;
    if(!out.includes(id))out.push(id);
  };
  const K=economyKind;
  let haulDemand=false;
  if(s.village&&availableSettlers(s).length)add(K.idle,0);
  for(const w of s.workers){
    if(w.k<3&&!w.outpost&&!w.returning&&!w.load&&w.site===undefined)add(K.crew,w.k);
  }
  const cap=depotCap(s);
  for(const k of goods.keys()){
    if(s.warehouse[k]<cap)continue;
    const plant=producer[k]>=0?s.plants[producer[k]]:null;
    if(economyMadeRecently(s,k)||plant?.output>0||s.workers.some(w=>w.load&&(w.cargo??w.k)===k))add(K.depot,k);
  }
  s.plants.forEach((p,i)=>{
    if(!p)return;
    const site=plots[i];
    if(!plantRoom(p)&&p.output){
      add(K.plantFull,i);
      if(s.warehouse[site.output]<cap)haulDemand=true;
    }else if(p.input<2&&economyRate(s,'made',site.output)<.75*economyMinute/plantTime(p)*buildingRate(s,site)){
      // Running at three quarters of capacity or better is a healthy line
      // that briefly empties between deliveries, not a shortage.
      const k=site.input;
      if(!stock(s,k))add(K.plantStarved,i);
      else if(feedable(s,i)<=0)add(K.plantReserve,i);
      else{add(K.plantHaul,i);haulDemand=true}
    }
  });
  s.counters.forEach((b,lane)=>{
    if(!b||b.k===null||b.x===undefined||!b.queue.length)return;
    if(b.queue.length>=3&&!hired(s,6,lane))add(K.clerk,lane);
    if(b.stock+b.packed>=(b.queue[0].order??1))return;
    const k=b.k;
    if(!stock(s,k))add(K.stallEmpty,lane);
    else if(forSale(s,k)<=0)add(K.stallReserve,lane);
    else{add(K.stallHaul,lane);haulDemand=true}
  });
  if(haulDemand){
    let fleet=0,busy=0;
    const count=v=>{if(v.returning)return;fleet++;if(v.job||v.load)busy++};
    for(const car of s.cars)count(car);
    for(const w of s.workers)if(w.k===7)count(w);
    if(!fleet)add(K.haulNone,0);
    else if(busy===fleet)add(K.haulBusy,0);
  }
  if(s.heat&&burnTime(s)<=0&&s.plants.some(Boolean))add(K.fuel,0);
  s.wild?.posts.forEach((post,n)=>{
    if(!post)return;
    const site=wildSites[n],limit=wildCap(post);
    for(const k of post.stock.keys())if(post.stock[k]>=limit){add(K.wildFull,n);break}
    if(!wildCrew(s,site))return;
    for(const k of wildGoods(post.kind)){
      if(k>1)continue;
      let left=false;
      for(const home of wildCandidates(site,post))if(home.k===k&&!s.timers[home.slot]){left=true;break}
      if(!left)add(K.wildCrew,n);
    }
  });
  for(const site of settlements){
    const post=site.post(s);
    if(!post)continue;
    for(const k of site.products)if(post.built[k]&&post.stock[k]>=localCapacity)add(K.settleFull,k);
  }
  return out;
}
// Recurring conditions, strongest first: [{id, kind, index, score}].
function economyIssues(s){
  const issues=s.economy?.issues??[],list=[];
  for(let i=0;i<issues.length;i+=2){
    if(issues[i+1]<economyShown)continue;
    list.push({id:issues[i],kind:Math.floor(issues[i]/64),index:issues[i]%64,score:issues[i+1]});
  }
  return list.sort((a,b)=>b.score-a.score||a.id-b.id);
}
