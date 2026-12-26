// Keep personal bests so selling a workshop or losing standing never takes
// back a medal. Append tracks at the end: their positions are stable in saves.
class Milestone {
  constructor(slot,title,art,goal,targets,measure){
    Object.assign(this,{slot,title,art,goal,targets,measure});
  }
  medals(s){
    const best=s.achievements.best[this.slot];
    let n=0;
    while(n<this.targets.length&&best>=this.targets[n])n++;
    return n;
  }
  pending(s){return this.medals(s)-s.achievements.claimed[this.slot]}
}
function countSites(list,check){
  let n=0;
  for(const item of list)if(check(item))n++;
  return n;
}
const milestones=[
  ['Open for business','market','Sell goods',[1,100,1000],s=>s.sold],
  ['Trailblazer','axe','Harvest resources',[25,500,5000],s=>economyTotals(s).harvested],
  ['Room to grow','gate','Claim land',[1,6,13],s=>s.built+s.territory.west+s.territory.east+s.territory.south],
  ['A warm welcome','crew','House settlers',[6,20,48],s=>population(s)],
  ['Workshop row','build','Run workshops',[1,5,plots.length],s=>countSites(s.plants,Boolean)],
  ['Made in Frostpost','cart','Produce goods',[10,250,2500],s=>economyTotals(s).produced],
  ['Trading post','gold','Earn from sales',[100,5000,50000],s=>economyTotals(s).revenue],
  ['All aboard','train','Own locomotives',[1,3,6],s=>s.cars.length],
  ['Far from home','pine','Build outposts',[1,4,10],s=>countSites(s.wild.posts,Boolean)],
  ['River span','road','Bridge crossings',[1,3,6],s=>countSites(s.geo.bridges,b=>b?.tier>0)],
  ['Cartographer','map','Chart destinations',[1,4,8],s=>countSites(s.trails,t=>t.legacy||t.completed===t.camps.length)],
  ['Rescue team','boots','Search different ruins',[1,3,6],s=>countSites(landmarks,l=>trailProgress(s,l).runs>0)],
  ['Guild favorite','journal','Reach guild standing',[6,16,56],s=>s.trade.standing],
  ['Watch on the walls','shield','Reinforce wall sections',[1,4,12],s=>{const w=s.defense.walls;return w.north+w.south+w.east+w.west}],
  ['Guest of honor','lamp','Win festivals',[1,4,12],festivalCount]
].map((row,i)=>new Milestone(i,...row));
const medalPrizes=[15,50,125];
const campRanks=[
  {at:0,name:'Newcomer'},
  {at:4,name:'Homesteader',relic:'amber',amount:1},
  {at:10,name:'Trail guide',relic:'crystal',amount:2},
  {at:18,name:'Quartermaster',relic:'alloy',amount:3},
  {at:28,name:'Expedition leader',relic:'crystal',amount:5},
  {at:36,name:'Frontier marshal',relic:'alloy',amount:6},
  {at:milestones.length*3,name:'Keeper of Frostpost',relic:'amber',amount:10}
];
function initAchievements(s){
  const a=s.achievements??={best:[],claimed:[]};
  if(!Array.isArray(a.best)||!Array.isArray(a.claimed))throw new Error('Invalid milestone data');
  a.ready=0;a.medals=0;
  for(const m of milestones){
    const i=m.slot;
    a.best[i]??=m.measure(s);
    a.claimed[i]??=0;
    if(!Number.isSafeInteger(a.best[i])||a.best[i]<0||!Number.isInteger(a.claimed[i])||a.claimed[i]<0||a.claimed[i]>m.medals(s))throw new Error('Invalid milestone progress');
    a.ready+=m.pending(s);a.medals+=a.claimed[i];
  }
}
function achievementTick(s){
  const a=s.achievements;
  for(const m of milestones){
    const i=m.slot;
    if(a.best[i]>=m.targets[2])continue;
    const progress=m.measure(s);
    if(progress<=a.best[i])continue;
    const before=m.medals(s);
    a.best[i]=progress;a.ready+=m.medals(s)-before;
  }
}
function achievementNotice(s){return s.achievements.ready>0}
function campRank(s){
  let rank=0;
  while(campRanks[rank+1]?.at<=s.achievements.medals)rank++;
  return rank;
}
function claimMedals(s,track){
  const a=s.achievements,before=campRank(s);
  let cash=0;
  for(const m of milestones){
    if(track&&track!==m)continue;
    const end=m.medals(s);
    while(a.claimed[m.slot]<end){
      cash+=medalPrizes[a.claimed[m.slot]++];a.medals++;a.ready--;
    }
  }
  if(!cash)return 0;
  s.cash+=cash;
  for(let i=before+1;i<=campRank(s);i++){
    const rank=campRanks[i];giveRelic(s,rank.relic,rank.amount);
  }
  return cash;
}
