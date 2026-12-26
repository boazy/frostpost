// People live in exactly one roster: off duty, working, or tending the fire.
const cabins=[{x:128,y:-40},...land.map(p=>({x:0,y:p.y-24}))].map((site,cabin)=>({...site,cabin,name:`Cabin ${cabin+1}`}));
const coatPrice=8,homeBeds=level=>level*4;
const givenNames=['Ada','Finn','Nora','Kit','Iris','Eli','Tess','Bo','June','Milo','Alma','Otto','Mae','Leo','Rosa','Lars'];
const surnames=['Reed','Vale','Frost','Pike','Brook','Stone','Ash','Dale'];
function identity(resident){
  const name=givenNames[resident%givenNames.length];
  const family=surnames[(resident*5+Math.floor(resident/givenNames.length))%surnames.length];
  return {resident,name:`${name} ${family}`};
}
function residents(s){
  const people=s.workers.concat(s.village.idle);
  if(s.heat.stoker)people.push(s.heat.stoker);
  return people;
}
function population(s){return s.workers.length+s.village.idle.length+Number(!!s.heat.stoker)}
function availableSettlers(s){return s.village.idle.filter(a=>!a.arriving&&!a.returning)}
function beds(s){return s.village.homes.reduce((sum,level)=>sum+homeBeds(level),0)}
function warmth(s){return s.village.homes.reduce((sum,level,i)=>sum+(level&&warm(s,cabins[i])?homeBeds(level):0),0)}
function initVillage(s){
  const legacy=!s.village;
  if(legacy)s.village={homes:[1,0,0,0],idle:[],food:0,coats:0,boots:0,packs:0,priorities:inventory(),progress:0};
  const town=s.village;
  town.rescued??=[];
  // A previous save could hire workers without beds. Expand their original
  // bunkhouse to fit instead of taking away hires or granting new districts.
  if(s.heat.stoker)s.heat.stoker.k=11;
  const staff=s.heat.stoker?[...s.workers,s.heat.stoker]:s.workers;
  for(const [index,a] of staff.entries()){
    if(a.resident===undefined){
      const person=town.idle.shift();
      Object.assign(a,person?{resident:person.resident,name:person.name}:identity(index));
    }
    a.trained=true;
  }
  if(!legacy)return;
  town.homes[0]=Math.max(1,Math.ceil(staff.length/4));
  for(let i=staff.length;i<4;i++){
    town.idle.push({...identity(i),x:yard.x+(i-2)*32,y:yard.y-9,k:-1,stop:i%3,wait:i*1.4});
  }
}
const cabinPrice=i=>30+20*i;
const bedPrice=level=>35*level;
function cabinOffers(s,tile){
  for(const site of cabins){
    const i=site.cabin,level=s.village.homes[i];
    if(i>s.built||level>=3)continue;
    if(!level)tile(site,'Cabin',cabinPrice(i),()=>s.village.homes[i]=1);
    else tile(site,'Beds',bedPrice(level),()=>s.village.homes[i]++,0,46);
  }
}
function arrivalRate(s){
  const v=s.village;
  return (1+warmth(s)/beds(s)+Number(v.food>0)+Number(v.coats>0))/90;
}
function nextArrival(s){
  return population(s)>=beds(s)?Infinity:Math.ceil((1-s.village.progress)/arrivalRate(s));
}
const foodKinds=[2,1,5,4,9,12,13];
function provisions(s){return goods.map((_,k)=>foodKinds.includes(k)?forSale(s,k):0)}
function donateFood(s){
  const available=provisions(s);
  let needed=Math.min(6,12-s.village.food);
  // Prefer renewable fish, then meat and prepared meals. Never spend reserves.
  for(const k of foodKinds){
    const count=Math.min(available[k],needed);
    const pack=Math.min(count,s.bag[k]);
    s.bag[k]-=pack;s.warehouse[k]-=count-pack;
    s.village.food+=count;needed-=count;
    economyUse(s,k,count);
    if(!needed)break;
  }
}
function buyCoat(s){
  if(s.cash<coatPrice||s.village.coats>=12)return;
  s.cash-=coatPrice;s.village.coats++;
}
function upgradePrice(s,key){return s.village[key]<3?30*(1+s.village[key]):Infinity}
function train(s,key){
  const cost=upgradePrice(s,key);
  if(s.cash>=cost){s.cash-=cost;s.village[key]++}
}
function walkingSpeed(s){return 1+s.village.boots*.2}
function jobTitle(a){
  if(a.outpost)return `${roles[a.k]} · ${a.outpost.name}`;
  if(a.arriving)return 'Arriving';
  if(a.k===-1)return 'Off duty';
  if(a.k===11)return 'Stoker';
  if(a.k===6)return `${boothNames[a.stall]} clerk`;
  return roles[a.k];
}
function jobs(s){
  const result=[];
  function offer(k,stall,locked=''){
    const fee=k===11?stokerCost:hirePrice(s,k);
    const title=k===6?`${goods[s.counters[stall].k??stall]} clerk`:jobTitle({k,stall});
    result.push({k,stall,title,fee,locked});
  }
  for(const k of [0,1,2])offer(k);
  offer(7);
  s.counters.forEach((b,i)=>{if(b.k!==null)offer(6,i,hired(s,6,i)?'Staffed':'')});
  offer(11,undefined,s.heat.rail?'Fuel rail installed':s.heat.stoker?'Staffed':'');
  return result;
}
function assignmentCost(s,person,job){return person.trained||job.k===-1?0:job.fee}
function returnCargo(s,k,count){
  if(!count)return;
  const stored=Math.min(count,Math.max(0,freightFree(s,'d'+k)));
  s.warehouse[k]+=stored;
  const carried=Math.min(count-stored,packRoom(s,k));
  s.bag[k]+=carried;
  if(count>stored+carried){
    const {x,y}=locationOf(s,depot);
    s.drops.push({x,y,k,count:count-stored-carried});
  }
}
function assign(s,a,job){
  if(!a||a.arriving||!residents(s).includes(a))return false;
  const k=job.k;
  if(a.k===k&&(k!==6||a.stall===job.stall))return false;
  const offer=k===-1?{k}:jobs(s).find(j=>j.k===k&&j.stall===job.stall);
  if(!offer||offer.locked)return false;
  const cost=assignmentCost(s,a,offer);
  if(s.cash<cost)return false;
  s.cash-=cost;
  if(a===s.heat.stoker)s.heat.stoker=null;
  else{
    const roster=a.k===-1?s.village.idle:s.workers;
    roster.splice(roster.indexOf(a),1);
  }
  returnCargo(s,a.cargo??a.k,a.load);
  if(a.extra)a.extra.forEach((count,i)=>returnCargo(s,i,count));
  const person={resident:a.resident,name:a.name,trained:true,x:a.x,y:a.y,face:a.face,k,work:0,load:0,stall:offer.stall};
  if(!inside(s,person))person.returning=true;
  if(k===-1)s.village.idle.push(person);
  else if(k===11){s.heat.stoker=person;s.heat.auto=true;person.paid=cost}
  else s.workers.push(person);
  return true;
}
function arrive(s,emit){
  const v=s.village,id=population(s),entrances=townGates(s);
  const gate=entrances[id%entrances.length],normal=gateNormal(gate.side);
  const person={...identity(id),k:-1,x:gate.x+normal.x*20,y:gate.y+normal.y*20,arriving:true,gate:gate.side,offset:gate.offset,stop:0};
  if(v.rescued.length)person.name=v.rescued.shift();
  v.idle.push(person);v.progress=v.rescued.length?1:0;
  if(v.food)v.food--;
  if(v.coats)v.coats--;
  emit(gate,null,0,0,`${person.name} arrived`,'upgrade');
}
function wander(s,a,dt){
  if(a.arriving){
    const gate=gateAt(s,a.gate,a.offset),normal=gateNormal(a.gate);
    a.moving=roadWalk(s,a,{x:gate.x-normal.x*32,y:gate.y-normal.y*32},86*walkingSpeed(s),dt);
    if(!a.moving){a.arriving=false;delete a.gate;delete a.offset}
    return;
  }
  if(a.wait>0){a.wait-=dt;return}
  if(!a.visit){
    const i=a.resident,angle=i*2.4;
    const stalls=s.counters.filter(b=>b.k!==null&&inside(s,b));
    const b=stalls.length?stalls[(i+Math.floor((a.stop||0)/3))%stalls.length]:null;
    let slot=i,home=cabins[0];
    for(const site of cabins){
      slot-=homeBeds(s.village.homes[site.cabin]);
      if(slot<0){home=site;break}
    }
    const phase=(a.stop||0)%3;
    if(phase===1&&b)a.visit={x:b.x+(i%2?24:-24),y:b.y-36};
    else if(phase===2&&s.village.homes[home.cabin]){
      const pos=locationOf(s,home);
      a.visit={x:pos.x+23*Math.cos(angle),y:pos.y+30};
    }
    else a.visit={x:hearth.x+Math.cos(angle)*48,y:hearth.y+Math.sin(angle)*48};
  }
  a.moving=walk(a,a.visit,54*walkingSpeed(s)*streetSpeed(s,a),dt);
  if(!a.moving){a.wait=3+a.resident%5;a.stop=((a.stop||0)+1)%9;delete a.visit}
}
function villageTick(s,dt,emit,clock,economy,offline=false){
  const town=s.village;
  if(economy&&population(s)<beds(s)){
    town.progress+=economy*arrivalRate(s);
    if(town.progress>=1)arrive(s,emit);
  }
  for(const a of town.idle){
    if(offline&&!a.arriving&&!a.returning)continue;
    const travel=movementStep(s,a,clock,dt);
    if(!travel)continue;
    if(a.returning)returnToTown(s,a,travel);
    else wander(s,a,travel);
  }
  for(const a of s.workers)if(a.returning)returnToTown(s,a,dt);
  if(s.heat.stoker?.returning)returnToTown(s,s.heat.stoker,dt);
}
function returnToTown(s,a,dt){
  a.moving=roadWalk(s,a,yard,146*walkingSpeed(s),dt);
  if(inside(s,a))delete a.returning;
}
function shortages(s){
  const result=[];
  s.plants.forEach((p,i)=>{
    if(!p)return;
    const site=plots[i];
    if(!plantRoom(p)&&p.output)result.push({site,reason:`Collect ${goods[site.output]}`});
    else if(p.input<2)result.push({site,resource:site.input,reason:`Needs ${goods[site.input]}`});
  });
  for(const b of s.counters)if(b.k!==null&&b.stock+b.packed<(b.queue[0]?.order??1)){
    result.push({site:b,resource:b.k,reason:`Needs ${goods[b.k]}`});
  }
  return result;
}
