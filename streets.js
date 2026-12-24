const streetCosts=Object.freeze({road:2,lamp:8,fence:3,sign:4,gate:24});
const streetSize=44,gateWidth=88;

// Only the built pieces belong in the save. Walking uses a sparse spatial
// index, not a scan of all the roads in town for each actor and step.
class StreetPlan {
  constructor(saved){
    this.items=saved?.items??[];
    this.gates=saved?.gates??[];
    this.rows=new Map();
    for(const item of this.items)this.index(item);
    this.revision=0;
  }
  index(item){
    let row=this.rows.get(item.y);
    if(!row){row=new Map();this.rows.set(item.y,row)}
    row.set(item.x,item);
  }
  toJSON(){return {items:this.items,gates:this.gates}}
}
function streetItem(s,p){return s.streets.rows.get(p.y)?.get(p.x)}
function streetSpeed(s,p){
  if(!s.streets.items.length)return 1;
  const row=s.streets.rows.get(Math.round(p.y/streetSize)*streetSize);
  return row?.get(Math.round(p.x/streetSize)*streetSize)?.kind==='road'?1.5:1;
}
function streetGrid(s){
  const cells=[],half=streetSize/2;
  for(let y=Math.ceil((north(s)+half)/streetSize)*streetSize;y<=south(s)-half;y+=streetSize){
    for(let x=west(s)+streetSize;x<=east(s)-half;x+=streetSize)cells.push({x,y});
  }
  return cells;
}
function gateAt(s,side,offset=0){
  if(side==='north'||side==='south')return {x:offset,y:side==='north'?north(s):south(s)};
  return {x:side==='east'?east(s):west(s),y:offset};
}
function gateSlots(s){
  const slots=[];
  for(const side of ['north','west','east']){
    const low=side==='north'?west(s):north(s),high=side==='north'?east(s):south(s);
    for(let offset=Math.ceil((low+gateWidth/2)/gateWidth)*gateWidth;offset<=high-gateWidth/2;offset+=gateWidth){
      slots.push({side,offset,...gateAt(s,side,offset)});
    }
  }
  return slots;
}
function gateNormal(side){
  if(side==='north')return {x:0,y:-1};
  if(side==='south')return {x:0,y:1};
  return {x:side==='west'?-1:1,y:0};
}
// Offsets run along a wall. Recompute the perpendicular coordinate after
// every claim, keeping the physical opening and routing waypoint together.
const gateCache=new WeakMap();
function townGates(s){
  const cache=gateCache.get(s),bounds=expansionLots(s),revision=s.streets.revision;
  if(cache&&cache.bounds===bounds&&cache.revision===revision&&cache.count===s.gates.length)return cache.list;
  const list=[];
  function add(side,offset,extra){
    const point=gateAt(s,side,offset),normal=gateNormal(side);
    list.push({...point,side,offset,extra,outer:{x:point.x+normal.x*8,y:point.y+normal.y*8}});
  }
  for(const side of s.gates)add(side,0,false);
  if(hasSouthGate(s))add('south',0,false);
  for(const gate of s.streets.gates)add(gate.side,gate.offset,true);
  gateCache.set(s,{bounds,revision,count:s.gates.length,list});
  return list;
}
function gateOpening(s,side,offset){
  if(Math.abs(offset)<=32&&(side==='south'?hasSouthGate(s):s.gates.includes(side)))return true;
  for(const g of s.streets.gates)if(g.side===side&&Math.abs(offset-g.offset)<=32)return true;
  return false;
}
function streetBlock(s,p,kind){
  if(kind==='gate'){
    const gate=gateSlots(s).find(g=>g.side===p.side&&g.offset===p.offset);
    if(!gate)return 'Choose a gate slot on the north, east or west wall.';
    if(gateOpening(s,p.side,p.offset))return 'There is already a gate here.';
    if(s.streets.items.some(i=>i.kind!=='road'&&distance(i,gate)<60))return 'Clear the gate entrance first.';
    return '';
  }
  const {x,y}=p,half=streetSize/2;
  if(!Number.isFinite(x)||!Number.isFinite(y)||x%streetSize||y%streetSize||x-half<west(s)||x+half>east(s)||y-half<north(s)||y+half>south(s))return 'Choose a square inside town.';
  if(streetItem(s,p))return 'Erase the existing piece first.';
  if(ponds.some(pond=>((x-pond.x)*.8)**2+(y-pond.y)**2<114**2))return 'Keep the pond clear.';
  if(kind==='road')return '';
  if(distance(p,hearth)<42||townPlots.some(l=>plotOpen(s,l)&&distance(p,l)<42))return 'Keep building plots clear.';
  if(s.counters.some(b=>b.x!==undefined&&distance(p,b)<45))return 'Keep the market clear.';
  if(townGates(s).some(g=>distance(p,g)<60)||distance(p,gateAt(s,'east'))<60||distance(p,gateAt(s,'west'))<60)return 'Keep the gate entrance clear.';
  return '';
}
function editStreet(s,kind,p,axis='x',label=''){
  const plan=s.streets;
  if(kind==='erase'){
    if(p.side){
      const i=plan.gates.findIndex(g=>g.side===p.side&&g.offset===p.offset);
      if(i<0)return 'Permanent gates cannot be removed.';
      plan.gates.splice(i,1);s.cash+=Math.floor(streetCosts.gate/2);
    }else{
      const item=streetItem(s,p);
      if(!item)return 'Choose a placed piece.';
      plan.items.splice(plan.items.indexOf(item),1);
      plan.rows.get(item.y).delete(item.x);
      s.cash+=Math.floor(streetCosts[item.kind]/2);
    }
  }else{
    if(!Object.hasOwn(streetCosts,kind))return 'Choose a street tool.';
    const problem=streetBlock(s,p,kind);
    if(problem)return problem;
    if(kind==='sign'){
      label=label.trim();
      if(!label||label.length>12||/[\x00-\x1f]/.test(label))return 'Enter a sign of 1–12 characters.';
    }
    if(kind==='fence'&&axis!=='x'&&axis!=='y')return 'Choose a fence direction.';
    if(s.cash<streetCosts[kind])return 'Not enough coins.';
    if(kind==='gate')plan.gates.push({side:p.side,offset:p.offset});
    else{
      const item={x:p.x,y:p.y,kind,axis:kind==='fence'?axis:'x',label:kind==='sign'?label:''};
      plan.items.push(item);plan.index(item);
    }
    s.cash-=streetCosts[kind];
  }
  plan.revision++;
  return '';
}
