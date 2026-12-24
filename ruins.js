// Abandoned settlements at the far end of the alpine and lake trails. Finishing a route readies one salvage run
// (trailProgress(s,site).salvageReady). Work persists while the team comes and goes; claiming at the sled pays the
// one-time discovery on the first run and a smaller rotating find on every later run.
class Landmark {
  constructor(slot,name,route,relic,cold,lore,objectives,secret,first,finds){
    Object.assign(this,{slot,name,route,relic,cold,lore,objectives,secret,first,finds});
    // Later runs pick over ground already searched: shorter jobs, lighter supply costs.
    this.replay=objectives.map(o=>({...o,work:Math.max(2,Math.ceil(o.work*.6)),cost:o.cost&&[o.cost[0],Math.ceil(o.cost[1]/2)]}));
  }
  toJSON(){return {landmark:this.slot}}
}
// Objective: [name, task, tool, work, cost [supply,n] or null, x, y, survivor]. The third objective is always a rescue.
// Rewards: [kind,n] with kind a goods index, 'cash' or a relic ('amber','crystal','alloy').
const ruinCamp={x:-215,y:25},ruinScrap={x:-280,y:-150},ruinScrapLogs=12,ruinReveal=95;
const ruinSupplies={logs:[0],fuel:[7,0],food:[4,1,2]};
const ruinTravelers=['Edda Rask','Joon Pell','Sasha Kettle','Hollis Varg','Ines Torr','Bram Wick','Lio Fenn','Marit Sund'];
const landmarks=[
  ['Hollowpine Sawmill','alpine','alloy',.5,
    'A creek-powered mill abandoned when the stream froze to its bed. Its saws were forged from old-country steel.',
    [['Saw blades','Pry the steel saws loose','pick',5,null,170,-95],
     ['Lumber loft','Shore the sagging loft','axe',4,['logs',4],120,145],
     ['Trapped sawyer','Lift the fallen roof beam','axe',4,null,365,30,'Oskar Lind']],
    {name:'Mill owner’s strongbox',x:440,y:-215,reward:[['cash',160]]},
    [['alloy',4],[3,16],['cash',90]],
    [[['alloy',1],[3,6]],[[3,8],[0,6],['cash',25]],[['alloy',1],['cash',45]]]],
  ['Skyglass Observatory','alpine','crystal',.9,
    'Astronomers hauled a great telescope up the ridge to watch the aurora. The dome still creaks round in the wind.',
    [['Telescope lenses','Chip the ice from the lens housing','pick',6,null,300,-40],
     ['Star charts','Thaw the archive stove','serve',3,['fuel',3],85,150],
     ['Snowed-in surveyor','Dig out the dome door','pick',5,['food',2],150,-195,'Wren Halvorsen']],
    {name:'Brass orrery',x:445,y:205,reward:[['alloy',2]]},
    [['crystal',5],['cash',260]],
    [[['crystal',1],['cash',40]],[['cash',90]],[['crystal',1],[7,6]]]],
  ['Cinderfall Colliery','alpine','amber',.7,
    'Miners struck a seam of ancient resin beneath the coal, then meltwater flooded the shaft and froze it solid.',
    [['Amber seam','Chisel resin from the coal face','pick',6,null,330,-110],
     ['Coal bunkers','Shovel out the frozen bunkers','pick',4,null,105,135],
     ['Lost prospector','Brace the flooded shaft','axe',5,['logs',3],235,35,'Greta Moss']],
    {name:'Foreman’s lamp room',x:-110,y:-230,reward:[[16,4]]},
    [['amber',4],[20,18],[15,4],['cash',80]],
    [[['amber',1],[20,8]],[[20,12],[14,8]],[['amber',1],['cash',35]]]],
  ['Saltreed Cannery','lake','alloy',.6,
    'A lakeshore cannery that packed winter char for the railway crews until its boilers burst one January night.',
    [['Tin presses','Unbolt the press dies','pick',5,null,150,-105],
     ['Sealed stores','Chop the crates out of the ice','axe',4,null,265,140],
     ['Ice fisher on a floe','Cast a line to the drifting floe','pole',4,null,430,-20,'Ilse Brook']],
    {name:'Boiler-room ledger',x:-150,y:220,reward:[['cash',140]]},
    [['alloy',3],[13,14],[2,10],['cash',100]],
    [[['alloy',1],[13,6]],[[12,8],[2,8]],[['alloy',1],['cash',40]]]],
  ['Lantern Isle Light','lake','crystal',.8,
    'For forty winters the keeper’s lamp guided ice-road teams across the lake. One storm it went dark and stayed dark.',
    [['Prism lens','Lower the lens from the lamp room','pick',6,null,360,-60],
     ['Keeper’s stores','Thaw the frozen storeroom','axe',3,['fuel',3],140,150],
     ['Stranded signal keeper','Relight the breakwater beacon','serve',3,['fuel',2],445,170,'Maren Holt']],
    {name:'Wreck of the Aurora',x:-60,y:-230,reward:[['alloy',2],['amber',1]]},
    [['crystal',4],[11,5],[7,10],['cash',90]],
    [[['crystal',1],[7,6]],[[11,2],['cash',40]],[['crystal',1],[2,8]]]],
  ['Mirewood Stilt Village','lake','amber',.5,
    'Resin traders raised their homes on stilts above the reed marsh and sealed their amber in a vault beneath the longhouse.',
    [['Resin vault','Pry open the longhouse vault','pick',6,null,300,0],
     ['Smokehouse','Clear the snowed-in smokehouse','axe',4,null,100,-150],
     ['Marsh hermit','Share rations and cut him free','axe',4,['food',2],200,170,'Old Tamsin']],
    {name:'Trader’s ledger',x:460,y:-200,reward:[['crystal',2]]},
    [['amber',5],[4,10],[10,8],['cash',110]],
    [[['amber',1],[4,6]],[[10,6],[9,6]],[['amber',1],['cash',40]]]]
].map(([name,route,relic,cold,lore,objectives,secret,first,finds],i)=>new Landmark(2+i,name,route,relic,cold,lore,
  objectives.map(([title,task,tool,work,cost,x,y,survivor])=>({name:title,task,tool,work,cost,x,y,survivor,rescue:!!survivor})),
  secret,first,finds));
const freshRuin=()=>({work:[0,0,0],paid:[0,0,0],rescue:0,secret:0,scrap:0});
function initRuins(s){
  s.ruins??=[];
  for(let i=0;i<landmarks.length;i++)s.ruins[i]??=freshRuin();
}
function ruinsData(s,site){return s.ruins[site.slot-landmarks[0].slot]}
function ruinsPlan(s,site){return trailProgress(s,site).runs?site.replay:site.objectives}
function ruinsHere(s,site){return s.visiting===site}
function ruinsOpen(s,site){return s.visiting===site&&trailProgress(s,site).salvageReady}
function ruinsSurvivor(s,site){
  const runs=trailProgress(s,site).runs;
  return runs?ruinTravelers[(site.slot*3+runs)%ruinTravelers.length]:site.objectives[2].survivor;
}
function ruinsSupply(t,group){let n=0;for(const k of ruinSupplies[group])n+=t.sled[k];return n}
function ruinsAffordable(s,site,i){
  const o=ruinsPlan(s,site)[i];
  return !o.cost||!!ruinsData(s,site).paid[i]||ruinsSupply(trailProgress(s,site),o.cost[0])>=o.cost[1];
}
// Whether one unit of good k can leave the sled without stranding an unpaid objective.
// Once the costs are already out of reach the team may burn or eat anything.
function ruinsSpare(s,site,k){
  const t=trailProgress(s,site),d=ruinsData(s,site),need={logs:0,fuel:0,food:0};
  ruinsPlan(s,site).forEach((o,i)=>{if(o.cost&&!d.paid[i])need[o.cost[0]]+=o.cost[1]});
  const covered=less=>{
    const n=j=>t.sled[j]-(j===less);
    return n(0)>=need.logs&&n(7)+n(0)-need.logs>=need.fuel&&n(4)+n(1)+n(2)>=need.food;
  };
  return covered(k)||!covered(-1);
}
function ruinsDone(s,site,i){
  const o=ruinsPlan(s,site)[i],d=ruinsData(s,site);
  return d.work[i]>=o.work&&(!o.rescue||d.rescue===2);
}
function ruinsComplete(s,site){return ruinsPlan(s,site).every((_,i)=>ruinsDone(s,site,i))}
// One unit of salvage or rescue work. The first unit pays the objective's supplies from the sled.
function ruinsWork(s,site,i){
  if(!ruinsOpen(s,site))return false;
  const o=ruinsPlan(s,site)[i],d=ruinsData(s,site),t=trailProgress(s,site);
  if(!o||d.work[i]>=o.work||!ruinsAffordable(s,site,i))return false;
  if(o.cost&&!d.paid[i]){
    let left=o.cost[1];
    for(const k of ruinSupplies[o.cost[0]]){const take=Math.min(left,t.sled[k]);t.sled[k]-=take;left-=take}
    d.paid[i]=1;
  }
  d.work[i]++;
  if(o.rescue&&d.work[i]===o.work)d.rescue=1;
  return true;
}
// A freed survivor follows the team and is safe once brought to the sled.
function ruinsDeliver(s,site){
  const d=ruinsData(s,site);
  if(!ruinsOpen(s,site)||d.rescue!==1)return false;
  d.rescue=2;return true;
}
// Each landmark hides one optional cache. Spotting it during a run adds it to that run's claim.
function ruinsFind(s,site,player){
  const d=ruinsData(s,site);
  if(!ruinsOpen(s,site)||d.secret||Math.hypot(player.x-site.secret.x,player.y-site.secret.y)>ruinReveal)return false;
  d.secret=1;return true;
}
// Broken boards by the sled: a limited supply of logs per run so missing fuel or timber never strands a run.
function ruinsScavenge(s,site){
  const t=trailProgress(s,site),d=ruinsData(s,site);
  if(!ruinsOpen(s,site)||d.scrap>=ruinScrapLogs)return 0;
  const n=Math.min(2,ruinScrapLogs-d.scrap,sledSpace(t,0));
  if(n<=0)return 0;
  t.sled[0]+=n;d.scrap+=n;return n;
}
function ruinsSurvival(s,site,dt,sheltered){
  const t=trailProgress(s,site);
  t.warmth=Math.min(100,t.warmth+dt*(sheltered?12:-site.cold*(t.sled[11]>0?.5:1)));
  t.food-=dt*(t.crew?.6:.45);
  const use=k=>{if(t.sled[k]<=0||!ruinsSpare(s,site,k))return false;t.sled[k]--;return true};
  if(t.warmth<=10&&(use(7)||use(0)))t.warmth+=55;
  if(t.food<=10&&(use(4)||use(1)||use(2)))t.food+=55;
  return t.warmth>0&&t.food>0;
}
// What a claim would pay right now, in order: run finds, then the hidden cache if spotted.
function ruinsHaul(s,site){
  const t=trailProgress(s,site),haul=[...(t.runs?site.finds[(t.runs-1)%site.finds.length]:site.first)];
  if(ruinsData(s,site).secret===1)haul.push(...site.secret.reward);
  return haul;
}
function grantRuinReward(s,kind,n){
  if(typeof kind==='number')returnCargo(s,kind,n);
  else if(kind==='cash')s.cash+=n;
  else giveRelic(s,kind,n);
}
// Survivors head for Frostpost: the first rescue at a landmark settles as soon as a bed is free,
// later travelers speed up the next arrival.
function ruinsClaim(s,site){
  if(!ruinsOpen(s,site)||!ruinsComplete(s,site))return null;
  const d=ruinsData(s,site),first=!trailProgress(s,site).runs,haul=ruinsHaul(s,site),survivor=ruinsSurvivor(s,site),secret=d.secret===1;
  if(!claimDiscovery(s,site))return null;
  for(const [kind,n] of haul)grantRuinReward(s,kind,n);
  const v=s.village;
  v.progress=first?Math.max(v.progress,1):Math.min(1,v.progress+.4);
  if(first)v.rescued.push(survivor);
  Object.assign(d,freshRuin(),{secret:secret?2:d.secret});
  return {first,haul,survivor,secret};
}
