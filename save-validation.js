// Imported camps are untrusted. Decode a private copy, migrate it through the
// normal restore path, then exercise the economy before replacing a slot.
const importLimits={depth:32,nodes:250000,array:50000,text:240,key:64,coordinate:1e5,crowd:1000};
const lastSlot=firstOuterSlot+256*slotsPerChunk;
const reservedNames=new Set(['__proto__','prototype','constructor']);
// Saved text reaches innerHTML in several panels. Only sign labels are typed by
// players, and the street planner renders them as text.
const unsafeText=/[\u0000-\u001f\u007f<>"'`]/;
class SaveError extends Error {
  constructor(path){super(`This save is damaged or unsupported${path.length?` (${path.join('.')})`:''}.`)}
}
function importCopy(raw){
  const path=[];let count=0;
  const signLabel=()=>path.length===4&&path[0]==='streets'&&path[1]==='items'&&path[3]==='label';
  function text(v,limit){
    if(v.length>limit||reservedNames.has(v))throw new SaveError(path);
    if(signLabel()?/[\u0000-\u001f]/.test(v):unsafeText.test(v))throw new SaveError(path);
    return v;
  }
  function copy(v,depth){
    if(++count>importLimits.nodes||depth>importLimits.depth)throw new SaveError(path);
    if(v===null||typeof v==='boolean')return v;
    if(typeof v==='number'){
      const key=path.at(-1),limit=key==='x'||key==='y'?importLimits.coordinate:Number.MAX_SAFE_INTEGER;
      if(!(Math.abs(v)<=limit))throw new SaveError(path);
      return v;
    }
    if(typeof v==='string')return text(v,signLabel()?12:importLimits.text);
    if(typeof v!=='object')throw new SaveError(path);
    if(Array.isArray(v)){
      if(v.length>importLimits.array)throw new SaveError(path);
      const out=[];
      for(let i=0;i<v.length;i++){path.push(i);out.push(copy(v[i],depth+1));path.pop()}
      return out;
    }
    // JSON.parse output may come from another realm, so accept any plain prototype.
    const proto=Object.getPrototypeOf(v);
    if(proto!==null&&Object.getPrototypeOf(proto)!==null)throw new SaveError(path);
    const out={};
    for(const key of Object.keys(v)){
      count++;text(key,importLimits.key);
      const field=Object.getOwnPropertyDescriptor(v,key);
      if(!('value' in field))throw new SaveError(path);
      path.push(key);out[key]=copy(field.value,depth+1);path.pop();
    }
    return out;
  }
  return copy(raw,0);
}
function wholeNumber(v,min,max,path){
  if(!Number.isInteger(v)||v<min||v>max)throw new SaveError(path);
}
const isSaveRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
// frostpost-v1 kept only claims, money, sales, the pack and hired crew.
function migrateV1(old){
  wholeNumber(old.built,0,land.length,['built']);
  if(typeof old.cash!=='number')throw new SaveError(['cash']);
  if(old.sold!==undefined&&typeof old.sold!=='number')throw new SaveError(['sold']);
  if(!Array.isArray(old.bag)||old.bag.length>marketLane.length)throw new SaveError(['bag']);
  old.bag.forEach((n,k)=>{if(typeof n!=='number'||n<0)throw new SaveError(['bag',k])});
  if(!Array.isArray(old.workers)||old.workers.length>importLimits.crowd)throw new SaveError(['workers']);
  const s=newCamp();
  s.built=old.built;s.cash=old.cash;s.sold=old.sold??0;
  s.bag=goods.map((_,k)=>old.bag[k]??0);
  for(const [i,w] of old.workers.entries()){
    if(!isSaveRecord(w))throw new SaveError(['workers',i]);
    wholeNumber(w.k,0,7,['workers',i,'k']);
    if(w.load!==undefined&&(typeof w.load!=='number'||w.load<0))throw new SaveError(['workers',i,'load']);
    if(w.load)s.bag[w.k]+=w.load;
    s.workers.push({...yard,k:w.k,work:0,load:0});
  }
  for(const n of nodes)if(n.zone<s.built)s.timers[n.slot]=-1;
  s.bag.forEach((v,k)=>{if(v&&marketLane[k]!==undefined)s.counters[marketLane[k]].k=k});
  delete s.plants;delete s.village;
  return JSON.parse(JSON.stringify(s));
}
// restoreWorld writes saved slots straight into arrays and world lookups.
function checkWorld(s){
  const visit=s.visiting;
  if(visit!=null){
    if(Number.isInteger(visit))wholeNumber(visit,0,settlements.length-1,['visiting']);
    else if(isSaveRecord(visit)&&visit.trail!==undefined){
      wholeNumber(visit.trail,0,trailSites.length-1,['visiting','trail']);
      wholeNumber(visit.leg,0,expeditionRoutes[visit.trail].length-1,['visiting','leg']);
    }else if(isSaveRecord(visit))wholeNumber(visit.landmark,settlements.length,trailSites.length-1,['visiting','landmark']);
    else throw new SaveError(['visiting']);
  }
  if(s.territory)for(const side of ['east','west'])wholeNumber(s.territory[side],0,wingPrices.length,['territory',side]);
  if(s.heat?.seconds<0)throw new SaveError(['heat','seconds']);
  // populate adds overflow to warehouse slots, coercing null to zero.
  for(const key of ['bag','warehouse']){
    if(!Array.isArray(s[key]))throw new SaveError([key]);
    s[key].forEach((n,k)=>wholeNumber(n,0,Number.MAX_SAFE_INTEGER,[key,k]));
  }
  const slot=(v,path)=>wholeNumber(v,0,lastSlot-1,path);
  if(Array.isArray(s.timers)){
    // Older saves stored every slot, including visited outer chunks.
    if(s.timers.length>lastSlot)throw new SaveError(['timers']);
    s.timers.forEach((v,i)=>{if(v!==null&&typeof v!=='number')throw new SaveError(['timers',i])});
  }else{
    const changes=isSaveRecord(s.timers)?s.timers.changes:undefined;
    if(!Array.isArray(changes)||changes.length%2)throw new SaveError(['timers']);
    for(let i=0;i<changes.length;i+=2){
      slot(changes[i],['timers','changes',i]);
      if(typeof changes[i+1]!=='number')throw new SaveError(['timers','changes',i+1]);
    }
  }
  if(s.bears!==undefined&&s.bears!==null){
    if(!isSaveRecord(s.bears))throw new SaveError(['bears']);
    for(const key of Object.keys(s.bears)){
      if(String(Number(key))!==key)throw new SaveError(['bears',key]);
      slot(Number(key),['bears',key]);
    }
  }
  for(const key of ['site','block']){
    const v=s.hero?.[key];
    if(v!==undefined&&v!==null)slot(v,['hero',key]);
  }
  // game.js resumes its fixed-step clock from this record.
  if(s.timing!==undefined){
    const t=s.timing;
    if(!isSaveRecord(t))throw new SaveError(['timing']);
    wholeNumber(t.phase??0,0,11,['timing','phase']);
    wholeNumber(t.pending??0,0,Number.MAX_SAFE_INTEGER,['timing','pending']);
    const r=t.remainder??0;
    if(typeof r!=='number'||r<0||r>=playerStep)throw new SaveError(['timing','remainder']);
  }
}
function restoreCopy(s){
  try{return populate(s)}catch{throw new SaveError([])}
}
// Compare against a fresh camp: every known field keeps its kind of value,
// every number stays finite, and fields a newer save adds are still allowed.
let importReference=null;
function valueKind(v){
  if(typeof v==='number'||typeof v==='boolean')return 'scalar';
  if(typeof v==='string')return 'text';
  if(v===null||typeof v!=='object')return '';
  return Array.isArray(v)?'list':'record';
}
function checkKinds(value,ref,path,seen){
  if(typeof value==='number'&&!Number.isFinite(value))throw new SaveError(path);
  const kind=valueKind(value),expected=valueKind(ref);
  if(kind&&expected&&kind!==expected)throw new SaveError(path);
  if(kind!=='list'&&kind!=='record'||seen.has(value))return;
  seen.add(value);
  const same=kind===expected;
  if(kind==='list'){
    for(let i=0;i<value.length;i++)if(i in value){
      path.push(i);checkKinds(value[i],same?ref[i]:undefined,path,seen);path.pop();
    }
    return;
  }
  for(const key of Object.keys(value)){
    path.push(key);checkKinds(value[key],same?ref[key]:undefined,path,seen);path.pop();
  }
}
function checkCamp(s){
  importReference??=newCamp();
  checkKinds(s,importReference,[],new Set());
  const between=(v,min,max,...path)=>wholeNumber(v,min,max,path);
  between(s.axe,0,toolNames.length-1,'axe');
  between(s.backpack,0,backpacks.length-1,'backpack');
  if(s.crewTools.length!==crewTools.length)throw new SaveError(['crewTools']);
  s.crewTools.forEach((level,k)=>between(level,0,crewTools[k].fees.length,'crewTools',k));
  between(s.built,0,land.length,'built');
  between(s.territory.south,0,southPrices.length,'territory','south');
  for(const side of ['west','east'])between(s.territory[side],0,wingPrices.length,'territory',side);
  between(s.depot.level,0,Number.MAX_SAFE_INTEGER,'depot','level');
  between(s.fleetLevel,0,2,'fleetLevel');
  between(s.cash,0,Number.MAX_SAFE_INTEGER,'cash');
  between(s.day,1,Number.MAX_SAFE_INTEGER,'day');
  for(const axis of ['x','y'])if(!Number.isFinite(s.hero[axis]))throw new SaveError(['hero',axis]);
  if(s.trails.length!==trailSites.length||new Set(s.trails.map(t=>t.bearing)).size!==bearings.length)throw new SaveError(['trails']);
  for(const site of trailSites){
    const t=trailProgress(s,site);
    if(!bearings.includes(t.bearing)||t.camps.length!==trailFor(site).length)throw new SaveError(['trails',site.slot]);
    between(t.completed,0,t.camps.length,'trails',site.slot,'completed');
  }
  between(s.heat.level,0,furnaces.length-1,'heat','level');
  for(const key of ['bag','warehouse','reserves','sales']){
    if(s[key].length!==goods.length)throw new SaveError([key]);
    s[key].forEach((n,k)=>{if(key!=='reserves'||n!==null)between(n,0,Number.MAX_SAFE_INTEGER,key,k)});
  }
  if(s.plants.length!==plots.length)throw new SaveError(['plants']);
  s.counters.forEach((b,i)=>{if(b.k!==null)between(b.k,0,goods.length-1,'counters',i,'k')});
  if(s.village.homes.length!==cabins.length)throw new SaveError(['village','homes']);
  s.village.homes.forEach((level,i)=>between(level,0,3,'village','homes',i));
  for(const [key,list] of Object.entries({workers:s.workers,idle:s.village.idle,cars:s.cars,drops:s.drops})){
    if(list.length>importLimits.crowd)throw new SaveError([key]);
  }
  s.workers.forEach((w,i)=>{if(!Number.isInteger(w?.k)||roles[w.k]===undefined)throw new SaveError(['workers',i,'k'])});
}
// The copy is ticked briefly so latent bad references fail here, not mid-game.
function rehearse(s){
  try{for(let i=0;i<6;i++)tick(s,.5,()=>{})}catch{throw new SaveError([])}
}
// decodeCamp accepts a parsed frostpost-frontier or frostpost-v1 camp, never the
// save envelope. It returns a populated camp or throws a user-readable Error.
function decodeCamp(raw){
  let plain=importCopy(raw);
  if(!isSaveRecord(plain))throw new SaveError([]);
  if(plain.timers===undefined)plain=migrateV1(plain);
  checkWorld(plain);
  const rehearsal=restoreCopy(JSON.parse(JSON.stringify(plain))),camp=restoreCopy(plain);
  checkCamp(camp);
  checkCamp(rehearsal);rehearse(rehearsal);checkKinds(rehearsal,importReference,[],new Set());
  return camp;
}
