// Keep the first six product positions and first three factory positions stable
// for existing saves. Branches have their own stalls, so building a cannery
// never closes the chowder trade.
const goods=['Logs','Meat','Fish','Planks','Jerky','Chowder','Furniture','Charcoal','Briquettes','Sausages','Hides','Leather coats','Fillets','Canned fish','Iron ore','Ingots','Tools','Stone','Stone blocks','Bricks','Coal','Industrial fuel'];
const prices=[3,5,4,10,15,14,32,9,26,18,8,28,12,34,6,17,48,4,12,35,7,21];
const marketLane=[0,1,2,0,1,2,0,3,3,4,5,5,6,6];
const townGoods=goods.slice(0,marketLane.length);
// Stable lane ids keep clerks and freight attached when a wall moves.
const boothOrder=[0,1,2,5,3,4,6];
const boothGoods=[0,1,2,7,9,10,12];
const boothNames=['Timber','Hunting','Fishing','Charcoal','Sausage','Leather','Fishery'];
const boothProducts=boothGoods.map((_,lane)=>townGoods.flatMap((_,k)=>marketLane[k]===lane?[k]:[]));
const wingPrices=[36,80,140],southPrices=[20,50,90,140];
const wingWidth=220,northDepth=176,southDepth=264;
function marketCapacity(s){
  return Math.min(boothOrder.length,2+s.territory.west+s.territory.east);
}
function marketRequirement(s,lane){
  const needed=boothOrder.indexOf(lane)+1-marketCapacity(s);
  return needed>0?`Claim ${needed} more ${needed===1?'strip':'strips'} east or west`:'';
}
function layoutMarket(s){
  const count=marketCapacity(s),y=south(s)-22;
  const spots=[-100,100];
  for(let level=1;level<=wingPrices.length;level++){
    const x=100+level*wingWidth;
    if(s.territory.west>=level)spots.push(-x);
    if(s.territory.east>=level)spots.push(x);
  }
  for(const [index,lane] of boothOrder.entries()){
    const b=s.counters[lane]??={k:null,stock:0,packed:0,queue:[],served:0,wait:0};
    b.visitors??=[];
    if(index>=count){delete b.x;delete b.y;continue}
    const x=spots[index];
    if(b.x!==x||b.y!==y){
      b.x=x;b.y=y;
      b.queue.forEach((q,j)=>{q.x=x;q.y=y+54+j*40});
    }
    const k=boothGoods[lane];
    if(b.k===null&&(k<3||resourceOpen(s,k)))b.k=k;
  }
}
const plots=[
  ['Sawmill',0,3,12,-1,1],['Smokehouse',1,4,34,-1,2],['Kitchen',2,5,60,-1,3],
  ['Joinery',3,6,78,-1,1],['Kiln',0,7,45,0,2],['Press',7,8,75,-2,3],
  ['Butcher',1,9,68,2,3],['Tannery',10,11,62,1,1],
  ['Fishery',2,12,55,-2,4],['Cannery',12,13,95,2,4]
].map(([name,input,output,price,column,district],plant)=>({
  name,input,output,price,plant,column,x:columnX(column),district,
  y:plant<3?-220-(district-.5)*northDepth:southRow(district)
}));
function columnX(column){return Math.abs(column)>1?Math.sign(column)*(Math.abs(column)-.5)*wingWidth:column*150}
function southRow(district){return 208+(district-1)*southDepth}
const producer=goods.map((_,k)=>plots.findIndex(p=>p.output===k));
const consumers=goods.map((_,k)=>plots.filter(p=>p.input===k));
const reputationPoints=townGoods.map((_,k)=>producer[k]<0?1:consumers[k].length?5:25);
// Lifetime sales are the ledger, including sales recorded before reputation.
function boothReputation(s,lane){
  let points=0;
  for(const k of boothProducts[lane])points+=s.sales[k]*reputationPoints[k];
  return points;
}
const depot={x:0,y:-137,name:'Depot'};
function requirement(s,site){
  if(site.plant<3&&s.built<site.district)return `Claim north ${site.district}`;
  if(site.plant>=3&&s.territory.south<site.district)return `Claim south ${site.district}`;
  const lot=s.layout.plotOf(site);
  if(lot.x<west(s))return 'Claim west 1';
  if(lot.x>east(s))return 'Claim east 1';
  const market=marketRequirement(s,marketLane[site.output]);
  if(market||site.plant<3)return market;
  const first=site.input<3?site.input:producer[site.input];
  if(first>=0&&!s.plants[first])return `Build ${plots[first].name}`;
  if(site.input===10&&!s.hides)return 'Hunt a bear';
  return '';
}
function resourceOpen(s,k){
  if(k>=townGoods.length)return !!(stock(s,k)||s.sales[k]||remoteWorks[k].site.post(s)?.built[k]);
  if(k<3)return true;
  if(k===10)return s.hides;
  if(producer[k]>=0)return !!s.plants[producer[k]];
  return false;
}
function initIndustry(s){
  initSettlements(s);
  s.hides??=false;
  for(const list of [s.warehouse,s.bag,s.reserves,s.sales,s.village.priorities]){
    while(list.length<goods.length)list.push(0);
  }
  while(s.plants.length<plots.length)s.plants.push(null);
  if(!s.territory){
    // Preserve previously active markets and buildings without charging again.
    const south=Math.max(s.built,s.southClaim||0);
    s.territory={south,west:0,east:0};
    delete s.southClaim;
    delete s.spacious;
  }
  if(!s.spacious){
    // Preserve moved buildings, bought production chains and active booths.
    const t=s.territory;
    let slots=boothOrder.reduce((n,lane,i)=>s.counters[lane]?.k!=null?i+1:n,2);
    for(const [plot,site] of s.layout.occupants){
      if(!isBuilt(s,site)&&(!site||site===plot.site))continue;
      t.south=Math.max(t.south,plot.row);
      if(plot.x<west(s))t.west=1;
      if(plot.x>east(s))t.east=1;
      if(site.plant!==undefined&&s.plants[site.plant]){
        if(site.plant>=3)t.south=Math.max(t.south,site.district);
        slots=Math.max(slots,boothOrder.indexOf(marketLane[site.output])+1);
      }
    }
    while(marketCapacity(s)<slots)t[t.west<=t.east?'west':'east']++;
    for(const n of nodes){
      if(n.k!==2&&inside(s,n))s.timers[n.slot]=-1;
      if(n.k===1&&n.zone!==undefined)Object.assign(s.bears[n.slot],n);
    }
    s.spacious=true;
  }
  layoutMarket(s);
  for(const w of s.workers)if(w.extra)while(w.extra.length<goods.length)w.extra.push(0);
}
// Retire the former remote works once. Keep all materials in their original
// inventory slots, including unfinished batches and freight already picked up.
function retireWorks(s){
  if(!s.mines)return;
  const fees=[65,48,78];
  s.mines.forEach((open,i)=>{if(open)s.cash+=fees[i]});
  delete s.mines;delete s.hero.mining;delete s.hero.dig;
  const recipes=[[14,15,90],[15,16,140],[17,18,72],[18,19,98],[20,21,120]];
  s.plants.splice(plots.length).forEach((p,i)=>{
    if(!p)return;
    const [input,output,price]=recipes[i];
    s.warehouse[input]+=p.input;s.warehouse[output]+=p.output;
    s.cash+=price+15*p.speed*(p.speed+1)+(p.rail?48:0);
  });
  for(const b of s.counters.splice(boothOrder.length))if(b.k!==null)s.warehouse[b.k]+=b.stock+(b.packed||0);
  for(const v of [...s.workers,...s.cars]){
    if(v.job?.k>=townGoods.length){
      if(v.load)s.warehouse[v.job.k]+=v.load;
      v.load=0;delete v.job;delete v.cargo;
    }
    if(v.k>=12||v.k===6&&v.stall>=boothOrder.length){
      if(v.load)s.warehouse[v.cargo]+=v.load;
      s.village.idle.push({...identity(v.resident),name:v.name,...yard,k:-1,trained:true,stop:0});
      s.workers.splice(s.workers.indexOf(v),1);
    }
    if(v.y>=500)Object.assign(v,yard);
  }
  if(s.hero.y>=500)Object.assign(s.hero,yard);
  if(s.hero.drop?.site>=plots.length)delete s.hero.drop;
  s.leaving=s.leaving.filter(b=>b.y<500);
  // Keep already purchased town workshops within the wall without giving
  // away the northern district claims or clearing their trees.
  s.southClaim=s.plants.reduce((level,p,i)=>p?Math.max(level,plots[i].district):level,0);
}
function feedable(s,i){
  const k=plots[i].input;
  // The original mills turn finite materials into required land-claim goods.
  // Other branches may only use surplus, just like market sales.
  return i<3?surplus(s,k):forSale(s,k);
}
function donateCoats(s){
  const n=Math.min(6,12-s.village.coats,surplus(s,11));
  if(n&&divert(s,11,n)){s.village.coats+=n;economyUse(s,11,n)}
}
function divert(s,k,count){
  // Unlike purchases, optional household use must not spend a reserve.
  if(forSale(s,k)<count)return false;
  const take=Math.min(s.bag[k],count);s.bag[k]-=take;s.warehouse[k]-=count-take;
  return true;
}
