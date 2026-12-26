// Seasons turn only during play, so a festival never runs out while the camp is
// closed. Each festival rotates three goals sized to the town plus a grand prize.
// Goals take stock only through tradeTake, so reserves and freight claims hold.
// Saved state is numbers only; seasons-ui.js draws the journal page.
const seasonLength=3*daySeconds,rushTime=90;
const goalGive=0,goalSell=1,goalRush=2,goalSwap=3;
// Goal rows: [type, preferred goods, after dusk only]. Raw goods always stand in.
const seasonPlan=[
  {name:'Deep Frost',festival:'Frost Feast',storm:1,skies:[0,1,2,1],relic:'amber',
    blurb:'Lay the long table by the furnace. Bring food and warmth, and keep the market busy.',
    blessing:'Hearth blessing · fires burn a quarter slower until the thaw',
    goals:[[goalGive,[9,5,13,4,1,2]],[goalGive,[8,11,7,0]],[goalSell]]},
  {name:'Thaw',festival:'Ice-Out Fair',storm:1.5,skies:[3,4,1,3],relic:'alloy',
    blurb:'As the ice breaks, a fair buyer pays extra for one good. Anglers bring the catch.',
    blessing:'River blessing · ponds refill twice as fast this season',
    goals:[[goalSwap,[3,10,4,12,14,17,0,1]],[goalGive,[13,12,2]],[goalSell]]},
  {name:'Midnight Sun',festival:'Midnight Market',storm:2.5,skies:[5,0,5,4],relic:'crystal',
    blurb:'The sun never sets on market day. Race the clock and show off your best goods.',
    goals:[[goalRush],[goalGive,[16,13,11,6,9,19,8,5,3]],[goalSell]]},
  {name:'Aurora',festival:'Lantern Night',storm:1,skies:[6,1,0,6],relic:'crystal',
    blurb:'Lanterns are lit only after dusk. Bring fuel, building stock and supper for the walk.',
    goals:[[goalGive,[21,8,20,7,0],true],[goalGive,[19,15,18,3],true],[goalGive,[5,9,4,2,1],true]]}
];
function seasonRandom(z){
  let x=z.seed=(z.seed+0x6D2B79F5)>>>0;
  x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);
  return ((x^x>>>14)>>>0)/4294967296;
}
function seasonOf(s){return seasonPlan[s.seasons.index%4]}
function seasonYear(s){return Math.floor(s.seasons.index/4)+1}
function seasonStormGap(s){return seasonOf(s).storm}
function seasonLabel(s){
  const sky=currentSky(s);
  return sky?`${seasonOf(s).name} · ${sky.name}`:seasonOf(s).name;
}
function festivalCount(s){return s.seasons.trophies.reduce((a,b)=>a+b,0)}
// Claimed land sets the size of goals and prizes.
function seasonScale(s){
  const t=s.territory;
  return 1+.4*(s.built+t.south+t.west+t.east);
}
function seasonGood(s,pool,used){
  let open=pool.filter(k=>resourceOpen(s,k)&&!used.includes(k));
  if(!open.length)open=[0,1,2].filter(k=>!used.includes(k));
  const k=open[Math.floor(seasonRandom(s.seasons)*open.length)];
  used.push(k);
  return k;
}
// Sales goals follow the units sold during the previous season.
function seasonGoals(s){
  const z=s.seasons,f=seasonScale(s),used=[];
  z.goals=seasonOf(s).goals.map(([type,pool])=>{
    const g={type,k:0,n:0,got:0,pay:0,claimed:0,left:0,price:0};
    if(type===goalSell){g.n=Math.max(Math.round(8*f),Math.round(z.pace*.5));g.pay=Math.round(6*f+g.n*.5)}
    else if(type===goalRush){g.n=Math.max(Math.round(4*f),Math.round(z.pace*.1));g.pay=Math.round(8*f+g.n)}
    else{
      const k=g.k=seasonGood(s,pool,used),p=prices[k];
      if(type===goalGive){g.n=Math.max(3,Math.round(24*f/p));g.pay=Math.ceil(g.n*p*1.3)+Math.round(2*f)}
      else{g.n=Math.max(5,Math.round(40*f/p));g.price=Math.ceil(p*1.6);g.pay=Math.round(5*f)}
    }
    return g;
  });
  z.grand=0;
}
const wholeIn=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
function validGoals(goals,plan){
  return Array.isArray(goals)&&goals.length===plan.goals.length&&goals.every((g,i)=>g!==null&&typeof g==='object'&&g.type===plan.goals[i][0]&&
    wholeIn(g.k,goods.length-1)&&wholeIn(g.n,Number.MAX_SAFE_INTEGER)&&g.n>0&&wholeIn(g.got,g.n)&&wholeIn(g.pay,Number.MAX_SAFE_INTEGER)&&
    (g.claimed===0||g.claimed===1&&g.got===g.n)&&Number.isFinite(g.left)&&g.left>=0&&g.left<=rushTime&&wholeIn(g.price,Number.MAX_SAFE_INTEGER));
}
// Legacy and imported camps start or repair the calendar without counting old sales.
function initSeasons(s){
  const z=s.seasons=s.seasons!==null&&typeof s.seasons==='object'&&!Array.isArray(s.seasons)?s.seasons:{};
  const whole=(key,max,fallback)=>{if(!wholeIn(z[key],max))z[key]=fallback};
  whole('index',1e9,0);
  whole('seed',4294967295,Math.floor(Math.random()*4294967296));
  if(!(Number.isFinite(z.clock)&&z.clock>=0&&z.clock<seasonLength))z.clock=0;
  whole('sky',skies.length-1,seasonOf(s).skies[0]);
  if(!(Number.isFinite(z.skyLeft)&&z.skyLeft>=0&&z.skyLeft<=skyTurn))z.skyLeft=skyTurn;
  if(!(Number.isFinite(z.sold)&&z.sold<=s.sold))z.sold=s.sold;
  for(const key of ['units','pace','lastCash'])whole(key,Number.MAX_SAFE_INTEGER,0);
  whole('lastRelic',relicKinds.length,0);
  whole('blessed',1,0);
  if(!Array.isArray(z.trophies)||z.trophies.length!==4||!z.trophies.every(n=>wholeIn(n,1e9)))z.trophies=[0,0,0,0];
  if(!validGoals(z.goals,seasonOf(s)))seasonGoals(s);
  else whole('grand',1,0);
  if(z.grand&&!z.goals.every(g=>g.claimed))z.grand=0;
}
function seasonTick(s,dt,offline){
  const z=s.seasons,sold=s.sold-z.sold;
  z.sold=s.sold;
  // Away from the camp the calendar, rushes and blessings all hold still.
  if(offline)return;
  if(sold>0){
    z.units+=sold;
    for(const g of z.goals)if(g.got<g.n&&(g.type===goalSell||g.type===goalRush&&g.left>0))g.got=Math.min(g.n,g.got+sold);
  }
  for(const g of z.goals)if(g.left>0){
    if(g.got>=g.n)g.left=0;
    else if((g.left-=dt)<=0){g.left=0;g.got=0}
  }
  const plan=seasonOf(s),fest=z.index%4;
  skyTick(s,dt,plan.skies);
  const sky=currentSky(s);
  if(s.heat.seconds>0&&(sky?.sun||z.blessed&&fest===0))s.heat.seconds+=dt*.25;
  if(sky?.thaw||z.blessed&&fest===1)for(const p of ponds){
    const pool=s.fish[p.slot];
    if(pool.count<pondCapacity)pool.refill+=dt;
  }
  if((z.clock+=dt)>=seasonLength)endSeason(s);
}
// Finished goals are paid out at the turn of the season, never lost.
function endSeason(s){
  const z=s.seasons;
  let cash=0;
  for(let i=0;i<z.goals.length;i++)cash+=claimSeasonGoal(s,i);
  const prize=claimFestival(s);
  z.lastCash=cash+(prize?.cash??0);
  z.lastRelic=prize?.relic?relicKinds.indexOf(prize.relic)+1:0;
  z.pace=z.units;z.units=0;z.index++;z.clock=0;z.blessed=0;
  seasonGoals(s);
  turnSky(s,seasonOf(s).skies);
}
function seasonNight(s){return daylight(s)<.5}
function goalAfterDusk(s,i){return !!seasonOf(s).goals[i]?.[2]}
// Hands over stock above reserves for an offering or the fair buyer.
function handOver(s,i){
  const g=s.seasons.goals[i];
  if(!g||g.got>=g.n||g.type!==goalGive&&g.type!==goalSwap)return 0;
  if(goalAfterDusk(s,i)&&!seasonNight(s))return 0;
  const units=tradeTake(s,g.k,g.n-g.got);
  if(!units)return 0;
  g.got+=units;
  if(g.type===goalSwap)recordSale(s,g.k,units,units*g.price);
  else economyUse(s,g.k,units);
  return units;
}
// A missed rush simply resets; start again any time this season.
function startRush(s,i){
  const g=s.seasons.goals[i];
  if(!g||g.type!==goalRush||g.got>=g.n||g.left>0)return false;
  g.left=rushTime;g.got=0;
  return true;
}
function claimSeasonGoal(s,i){
  const g=s.seasons.goals[i];
  if(!g||g.claimed||g.got<g.n)return 0;
  g.claimed=1;s.cash+=g.pay;
  return g.pay;
}
function festivalReady(s){
  const z=s.seasons;
  return !z.grand&&z.goals.every(g=>g.claimed);
}
function festivalPrize(s){
  const f=seasonScale(s);
  return tradeUnlocked(s)?{relic:seasonOf(s).relic,count:1+(f>=3)}:{cash:Math.round(15*f)};
}
function claimFestival(s){
  if(!festivalReady(s))return null;
  const z=s.seasons,prize=festivalPrize(s);
  z.grand=1;z.trophies[z.index%4]++;
  if(seasonOf(s).blessing)z.blessed=1;
  if(prize.relic)giveRelic(s,prize.relic,prize.count);
  else s.cash+=prize.cash;
  return prize;
}
// True while a reward waits to be claimed (journal badge).
function seasonNotice(s){
  const z=s.seasons;
  return z.goals.some(g=>!g.claimed&&g.got>=g.n)||festivalReady(s);
}
