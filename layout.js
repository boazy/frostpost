// Building definitions remain stable identities for recipes, offers and freight.
// Only the physical plot assigned to each definition changes between camps.
class TownPlot {
  constructor(row,column,site,point=site){
    this.row=row;this.column=column;this.site=site;
    this.x=point.x;this.y=point.y;
  }
  get label(){
    const row=this.row<0?'North '+-this.row:this.row>0?'South '+this.row:'Town';
    const side=this.column<0?'West':this.column>0?'East':'Center';
    return `${row} · ${side}${Math.abs(this.column)>1?' '+(Math.abs(this.column)-1):''}`;
  }
}
const townPlots=[
  ...plots.map(site=>new TownPlot(site.plant<3?-site.district:site.district,site.column,site)),
  ...cabins.map(site=>new TownPlot(-site.cabin,site.cabin?0:1,site)),
  new TownPlot(0,0,depot),new TownPlot(-1,1,carShop),
  new TownPlot(-2,1,fuelSites[0]),new TownPlot(-3,1,fuelSites[1]),
  new TownPlot(2,-1,null,{x:-150,y:southRow(2)}),new TownPlot(3,0,null,{x:0,y:southRow(3)}),
  ...[-1,1].flatMap(sign=>[0,1,2,3].map(row=>{
    const column=sign*(row===3?1:2);
    return new TownPlot(row,column,null,{x:columnX(column),y:row?southRow(row):-168});
  })),
  new TownPlot(2,1,null,{x:150,y:southRow(2)}),
  ...[-1,1].map(sign=>new TownPlot(4,sign,null,{x:columnX(sign),y:southRow(4)})),
  ...[-3,3,-4,4].flatMap(column=>[0,1,2,3,4].map(row=>
    new TownPlot(row,column,null,{x:columnX(column),y:row?southRow(row):-168})))
];
function plotOpen(s,lot){
  return inside(s,lot)&&lot.row<=s.territory.south&&-lot.row<=s.built;
}
class TownLayout {
  constructor(saved){
    // Positions are derived; never mutate shared building definitions.
    this.occupants=new Map();this.locations=new Map();
    for(const plot of townPlots)this.occupants.set(plot,plot.site);
    if(saved)for(const [from,to] of saved)this.occupants.set(townPlots[to],from===null?null:townPlots[from].site);
    this.reindex();
  }
  reindex(){
    this.locations.clear();
    for(const [plot,site] of this.occupants)if(site&&site!==plot.site){
      this.locations.set(site,{...site,x:plot.x,y:plot.y});
    }
  }
  plotOf(site){
    if(!site)return;
    for(const [plot,tenant] of this.occupants)if(tenant===site)return plot;
  }
  toJSON(){
    // Append-only plot order. A vacant destination displaces the old plan.
    const moves=[];
    for(const [plot,site] of this.occupants)if(site!==plot.site){
      moves.push([site?townPlots.findIndex(p=>p.site===site):null,townPlots.indexOf(plot)]);
    }
    return moves;
  }
}
function locationOf(s,site){return s.layout.locations.get(site)??site}
function isBuilt(s,site){
  if(!site)return false;
  if(site.plant!==undefined)return !!s.plants[site.plant];
  if(site.cabin!==undefined)return !!s.village.homes[site.cabin];
  if(site===carShop)return s.shop;
  if(site===fuelSites[0])return s.heat.shed;
  if(site===fuelSites[1])return s.heat.bunker;
  return site===depot;
}
function relocate(s,site,to){
  const plan=s.layout,from=plan.plotOf(site);
  if(!site||!from||!plan.occupants.has(to)||!plotOpen(s,from)||!plotOpen(s,to))return false;
  const other=plan.occupants.get(to);
  if(!isBuilt(s,site)&&(isBuilt(s,other)||!offers(s).some(t=>t.site===site)))return false;
  if(from!==to){
    plan.occupants.set(from,other);plan.occupants.set(to,site);plan.reindex();
    invalidateRail(s);
    if(site.cabin!==undefined||other?.cabin!==undefined)for(const person of s.village.idle)delete person.visit;
    delete s.hero.drop;delete s.hero.unloaded;
  }
  return true;
}
function demolitionBlock(s,site){
  if(!isBuilt(s,site))return 'Not built';
  if(site===depot||site===cabins[0])return 'Essential building · move only';
  if(site.plant!==undefined){
    const dependent=consumers[site.output].find(next=>s.plants[next.plant]);
    if(dependent)return `Remove ${dependent.name} first`;
  }
  if(site.cabin!==undefined&&beds(s)-homeBeds(s.village.homes[site.cabin])<population(s))return 'Build enough beds for all settlers first';
  if(site===carShop&&s.cars.length)return 'Required by the active rail fleet';
  if(site===fuelSites[0]&&freightFree(s,'h0')<6)return 'Use the extra fuel in storage first';
  return '';
}
// Reconstruct the investment from permanent upgrades, including older saves.
function demolitionRefund(s,site){
  if(site.cabin!==undefined){
    let total=cabinPrice(site.cabin);
    for(let level=1;level<s.village.homes[site.cabin];level++)total+=bedPrice(level);
    return total;
  }
  let total=site.price;
  if(site.plant!==undefined){
    const p=s.plants[site.plant];
    for(let level=0;level<p.speed;level++)total+=speedPrice(level);
    if(p.rail)total+=railPrice;
    if(p.platform)total+=platformPrice;
  }
  return total;
}
function removeWorkshop(s,site){
  const {plant,input,output}=site,p=s.plants[plant],lane=marketLane[output],b=s.counters[lane];
  s.plants[plant]=null;
  delete s.railway.imports[plant];delete s.railway.exports[plant];
  // Cancel promises first so returned loads don't compete with their own reservations.
  freightFleet(s,v=>{
    const job=v.job;
    if(!job||job.from!=='p'+plant&&job.to!=='p'+plant&&job.to!=='c'+lane)return;
    delete v.job;v.moving=false;
    if(v.load)returnCargo(s,job.k,v.load);
    v.load=0;delete v.cargo;
  });
  returnCargo(s,input,p.input);returnCargo(s,output,p.output+b.stock+b.packed);
  b.stock=b.packed=b.wait=b.cooldown=0;b.queue.length=0;
  b.k=marketLane[input]===lane?input:null;
  const clerk=hired(s,6,lane);
  if(clerk&&b.k===null)assign(s,clerk,{k:-1});
  if(s.hero.drop?.site===plant)delete s.hero.drop;
  delete s.hero.unloaded;
}
function demolish(s,site){
  if(demolitionBlock(s,site))return false;
  const refund=demolitionRefund(s,site);
  if(site.plant!==undefined)removeWorkshop(s,site);
  else if(site.cabin!==undefined){
    s.village.homes[site.cabin]=0;
    for(const person of s.village.idle)delete person.visit;
  }else if(site===carShop)s.shop=false;
  else if(site===fuelSites[0])s.heat.shed=false;
  else s.heat.bunker=false;
  s.cash+=refund;
  invalidateRail(s);
  return true;
}
