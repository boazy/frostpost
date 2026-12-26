const $=selector=>document.querySelector(selector);
const canvas=$('canvas'),ctx=canvas.getContext('2d'),modal=$('dialog'),goal=$('#goal');
let book=null,saveError='',catchingUp=false,suspended=false,started=false;
function restore(){
  if(benchmarkTime)return saveRecord('Benchmark',benchmarkCamp(benchmarkTime));
  try{
    book=new SaveBook(localStorage);
    return book.open();
  }catch{
    // Never autosave a fresh camp over an unreadable one.
    book=null;saveError='Could not open local saves. Export your progress before leaving.';
    return saveRecord('Temporary camp',newCamp());
  }
}
const effects=[];
function emit(from,to,k,count,text,cue){
  const direction=cue==='timber'?Math.sign(from.x-from.y-to.x+to.y)||1:0;
  effects.push({x:from.x,y:from.y,start:pileAnchor(from,k),slot:from.slot,to,k,count,text,cue,direction,age:0});
  if(cue)sound.play(cue,from);
  else if(to&&count)sound.play('stack',from);
  if(from.slot!==undefined&&to===hero)sound.play('stack');
}
let session=restore(),state=session.state,hero=state.hero;
let clock=simulationClock(state.timing);
function snapshot(){
  state.timing=simulationTime(clock);
  return saveRecord(session.name,state);
}
function save(){
  if(!book||catchingUp||suspended||!started)return false;
  return storeSession(snapshot());
}
function storeSession(record){
  const start=meter?performance.now():0;
  try{
    book.save(record);
    session=record;
    saveError='';
    return true;
  }catch(error){
    saveError=saveMessage(error);
    return false;
  }finally{meter?.time('save',start)}
}
setInterval(()=>{if(!modal.open||expedition)save()},3000);
let W,H,baseScale,scale,cx=0,cy=0,ratio;
const iso=Math.sqrt(3)/2;
function project(p){
  if(p.name)p=locationOf(state,p);
  return {x:(p.x-p.y)*iso,y:(p.x+p.y)/2};
}
const unproject=(x,y)=>({x:y+x/(2*iso),y:y-x/(2*iso)});
function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;
  // Bound the full-screen compositing cost on high-resolution displays.
  ratio=Math.min(devicePixelRatio,2,Math.sqrt(3600000/(W*H)));
  canvas.width=W*ratio;canvas.height=H*ratio;
  baseScale=Math.max(.78,Math.min(1.55,Math.max(W/1320,H/865)));
  scale=baseScale;
}
resize();addEventListener('resize',resize);
const keys=new Set();
let pointer,destination,selected,elapsed=0,focusPoint;
let depotAction,tiles=[],standing,hold=0,armed=false,upgradeSite;
let hidesKnown,pendingLots=[];
function go(at,action){
  camera.follow();
  delete hero.drop;
  destination=selected=at;pointer=null;depotAction=action;
  standing=null;hold=0;armed=!!at.price;
  if(shortMaterials(state,at)){
    armed=false;selected=null;
    const {material,need}=at.materials;
    const current=state.reserves[material],next=purchaseReserve(state,at);
    dialog(at.title,`Requires ${need} ${icon(material)} ${goods[material]}. You have ${buildingStock(state,material)} available.`);
    if(next!==undefined&&next>current){
      option('Reserve Resources',`Add ${need} ${goods[material]} to your reserve: ${current} → ${next}`,true,()=>{
        setReserve(state,material,next);
        emit(hero,null,material,0,`${goods[material]} reserve: ${next}`);
      });
    }else{
      $('#list').insertAdjacentHTML('beforeend',`<p>All ${goods[material]} already reserved.</p>`);
    }
  }
}
function visibleTile(t){
  if(t.upgrade)return t.site===upgradeSite;
  if(t.site.name)return true;
  return t===selected||!upgradeSite||distance(t,locationOf(state,upgradeSite))>130;
}
function activeSite(){
  if(selected?.upgrade)return selected.site;
  if(tiles.some(t=>!t.site.name&&distance(hero,t)<46))return null;
  let nearest,range=84;
  for(const t of tiles)if(t.upgrade){
    const d=distance(hero,locationOf(state,t.site));
    if(d<range){nearest=t.site;range=d}
  }
  return nearest;
}
// Pick ellipses match the drawings, which shrink by buildingScale (not the hearth).
function eachBuilding(visit){
  const k=buildingScale;
  visit(hearth,43,55);
  for(const site of cabins)if(state.village.homes[site.cabin])visit(site,44*k,58*k);
  visit(depot,58*k,70*k);
  for(const b of state.counters)if(b.k!==null)visit(b,55*k,72*k);
  plots.forEach((p,i)=>{if(state.plants[i])visit(p,65*k,65*k)});
  if(state.shop)visit(carShop,65*k,65*k);
  for(const site of fuelSites)if(isBuilt(state,site))visit(site,49*k,60*k);
  if(state.built)for(const site of wildSites)visit(site,site.post(state)?65:46,site.post(state)?74:38);
  for(const c of geoCrossings)visit(c,58,34);
}
function nearbyBuilding(){
  const raid=threatAt(state,hero);
  if(raid)return raid;
  let nearest,range=86;
  eachBuilding(b=>{
    const pos=locationOf(state,b),d=distance(hero,pos);
    if(d<range&&!wallBetween(state,hero,pos)){nearest=b;range=d}
  });
  const trader=state.trade.visit;
  if(trader?.phase==='camp'&&distance(hero,trader)<range&&!wallBetween(state,hero,trader))return trader;
  return nearest;
}
function pick(x,y){
  const px=(x-W/2)/scale+cx,py=(y-H/2)/scale+cy;
  let best=Infinity,found;
  function test(o,r,height){
    const pos=project(o),d=((pos.x-px)/r)**2+((pos.y-height*.38-py)/height)**2;
    if(d<1&&d<best){best=d;found=o}
  }
  for(const t of tiles)if(visibleTile(t)){
    const pos=project(t);
    if(Math.abs(px-pos.x)/45+Math.abs(py-pos.y)/29<=1||
       t.materials&&Math.abs(px-pos.x)<40&&Math.abs(py-pos.y+70)<15)return t;
  }
  eachBuilding(test);
  // The visible bear body takes priority over the crowns behind it.
  const point=unproject(px,py),hits=[];
  const raid=threatAt(state,point);
  if(raid)return raid;
  const trader=traderAt(state,point);
  if(trader)return trader;
  nearbySites(1,point,86,hits);
  for(const home of hits){
    if(state.timers[home.slot])continue;
    const bear=live(state,home),pos=project(bear);
    if(Math.abs(pos.x-px)<24&&Math.abs(pos.y-21-py)<19)return bear;
  }
  hits.length=0;
  nearbySites(0,point,108,hits);
  for(const n of hits)if(!state.timers[n.slot])test(n,27,52);
  for(const pond of ponds)test(pond,88,42);
  for(const hole of geoHoles)test(hole,26,16);
  if(found)return found;
  point.x=Math.min(bounds.east,Math.max(bounds.west,point.x));
  point.y=Math.min(bounds.south,Math.max(bounds.north,point.y));
  return point;
}
addEventListener('keydown',e=>{
  if(modal.open||catchingUp)return;
  if(expedition?.journey){
    if(['Escape','Space','Enter'].includes(e.code)&&!e.repeat){e.preventDefault();expedition.skip()}
    return;
  }
  if(expedition&&e.code==='Escape'){e.preventDefault();settlementMenu();return}
  if(e.code==='Space'){
    if(e.target instanceof HTMLButtonElement)return;
    e.preventDefault();
    if(e.repeat)return;
    if(expedition){expedition.interact();return}
    const target=tiles.find(t=>shortMaterials(state,t)&&distance(hero,t)<45)||nearbyBuilding();
    if(target){release();go(target)}
    return;
  }
  if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyA','KeyW','KeyS','KeyD'].includes(e.code)){
    e.preventDefault();
    if(document.activeElement!==canvas)canvas.focus({preventScroll:true});
    camera.follow();keys.add(e.code);destination=selected=null;
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
function release(){keys.clear();pointer=null;camera.cancel()}
addEventListener('blur',release);
function walkInput(){
  const key=(a,b)=>Number(keys.has(a)||keys.has(b));
  if(pointer&&Math.hypot(pointer.dx,pointer.dy)>9)return unproject(pointer.dx,pointer.dy);
  const dx=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),dy=key('KeyS','ArrowDown')-key('KeyW','ArrowUp');
  return dx||dy?unproject(dx,dy):null;
}
function move(dt){
  const v=walkInput();
  hero.moving=false;hero.block=null;
  if(v){
    fieldWalk(state,hero,{x:hero.x+v.x*100,y:hero.y+v.y*100},222*stormRate(state),dt,0,true);
    if(hero.moving&&!standing)armed=true;
  }else if(destination){
    // A crossing's centre is open water; its banks are within reach.
    const stop=destination.slot!==undefined?distanceToWork(destination)-8:destination instanceof Crossing?destination.hw+40:destination.name||destination.queue?45:0;
    const target=destination;
    if(target.trader&&target.phase!=='camp'||target.threat&&target!==state.threats.event){destination=selected=null;return}
    if(fieldWalk(state,hero,target,222*stormRate(state),dt,stop)){
      destination=null;
      if(target.trader){selected=null;traderMenu('trader')}
      if(target===depot){selected=null;visitDepot()}
      if(target instanceof ForestLot){selected=null;visitWild(target)}
      if(target instanceof Crossing){selected=null;crossingMenu(target)}
      if(target.plant!==undefined)visitPlant(target.plant);
      if(target===carShop)railMenu();
      if(target===hearth)furnaceMenu();
      if(fuelSites.includes(target))plotMenu(state.layout.plotOf(target));
      if(target.cabin!==undefined)villageMenu(target);
    }
  }
  hero.x=Math.min(bounds.east,Math.max(bounds.west,hero.x));
  hero.y=Math.min(bounds.south,Math.max(bounds.north,hero.y));
}
function updateSquares(dt){
  upgradeSite=activeSite();
  const tile=tiles.find(t=>visibleTile(t)&&distance(hero,t)<23);
  if(standing!==tile){standing=tile;hold=0}
  if(!tile||destination||hero.moving||modal.open||!armed||!affordable(state,tile)){hold=0;return}
  // A tap explicitly selects a square; keyboard/drag players stop on it to buy.
  if(selected&&selected!==tile)return;
  hold+=dt;
  if(hold<.85)return;
  if(buy(state,tile)){
    emit(tile,null,0,0,tile.title+' purchased','upgrade');
    armed=false;selected=null;save();refreshTiles();
  }
  hold=0;
}
function refreshTiles(){
  clock.lanes=null;
  hidesKnown=state.hides;
  tiles=offers(state);standing=null;nextHud=0;
  pendingLots=expansionLots(state).filter(l=>!tiles.some(t=>t.site===l.site));
  wallLevel=-1;
  if(selected?.price!==undefined){
    const replacement=tiles.find(t=>t.x===selected.x&&t.y===selected.y&&t.title===selected.title);
    if(destination===selected)destination=replacement;
    selected=replacement;
  }
}
let expedition=null;
function dialog(title,description,art){
  release();destination=null;
  $('h2').textContent=title;
  $('#list').innerHTML=art?`<div class="menu-intro">${art}<p>${description}</p></div>`:`<p>${description}</p>`;
  modal.scrollTop=0;
  if(modal.open){
    // Switching views replaces the focused control; keep keyboard focus inside the menu.
    if(!modal.contains(document.activeElement))modal.focus({preventScroll:true});
    return;
  }
  if(!menuEntry&&!menuLeaving)pushMenuEntry();
  modal.showModal();
  modal.focus({preventScroll:true});
}
// An open menu owns exactly one history entry, so Back closes it instead of leaving the page.
// Switching views inside the menu reuses that entry; closing by any other means pops it.
let menuEntry=false,menuLeaving=false,backdropPress=false;
if(history.state?.frostpostMenu)history.replaceState(null,'');
function pushMenuEntry(){history.pushState({frostpostMenu:true},'');menuEntry=true}
modal.addEventListener('close',()=>{
  if(!modal.open){
    // Space should interact with the nearby site, not reopen the last HUD button.
    canvas.focus({preventScroll:true});
    if(expedition){release();save()}
  }
  previous=null;
  // A menu action may close and immediately reopen the menu; that keeps the entry.
  if(modal.open||!menuEntry)return;
  menuEntry=false;menuLeaving=true;history.back();
});
addEventListener('popstate',()=>{
  if(menuLeaving){
    menuLeaving=false;
    if(modal.open&&!menuEntry)pushMenuEntry();
    return;
  }
  if(!menuEntry)return;
  menuEntry=false;modal.close();
});
addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!modal.open||e.isComposing)return;
  e.preventDefault();modal.close();
},true);
// Backdrop taps close; a press or slider drag that starts inside the menu never does.
function outsideMenu(e){
  if(e.target!==modal)return false;
  const r=modal.getBoundingClientRect();
  return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
}
modal.addEventListener('pointerdown',e=>{backdropPress=outsideMenu(e)});
modal.addEventListener('click',e=>{
  if(backdropPress&&outsideMenu(e))modal.close();
  backdropPress=false;
});
function menuSection(name,layout='',parent=$('#list')){
  const section=document.createElement('section');
  section.className=`menu-section ${layout}`;
  if(name){
    const caption=document.createElement('h3');
    caption.textContent=name;section.append(caption);
  }
  parent.append(section);
  return section;
}
function option(label,detail,enabled,action,art,parent=$('#list')){
  const button=document.createElement('button');
  const copy=`${label}${detail?`<small>${detail}</small>`:''}`;
  if(art){
    button.className='art-action';
    button.innerHTML=`<span class="action-art">${art}</span><span class="action-copy">${copy}</span>`;
  }else button.innerHTML=copy;
  button.disabled=!enabled;button.onclick=()=>{
    const cash=state.cash;
    modal.close();action();save();
    if(state.cash<cash)sound.play('upgrade');
  };
  parent.append(button);
}
$('#close').onclick=()=>modal.close();
$('#settings').onclick=()=>{
  dialog('Settings','Changes are saved on this device.');
  const list=$('#list');
  if(!benchmarkTime){
    const saves=inNode('button','art-action',`<span class="action-art">${gameArt('pack')}</span><span class="action-copy">Saves<small></small></span>`);
    saves.querySelector('small').textContent=`${session.name} · Switch, export or import`;
    saves.onclick=()=>savesMenu();
    list.append(saves);
  }
  installControl(list);
  for(const [key,title,detail] of [
    ['wildlife','Wildlife threats','Wolf packs and bear attacks. Hunting stays available.'],
    ['weather','Bad weather','Town storms and mountain pass blizzards.']
  ]){
    const row=inNode('label','hazard-setting',`<div>${title}<small>${detail}</small></div><input type="checkbox" role="switch" aria-label="${title}">`);
    const toggle=row.querySelector('input');
    toggle.checked=state.settings[key];
    toggle.onchange=()=>{setHazard(state,key,toggle.checked);save()};
    list.append(row);
  }
  if(sound.supported)soundControls(list);
  else list.append(inNode('p','','Sound is unavailable in this browser.'));
  option(benchmarkTime?'Reset benchmark':'Restart game',benchmarkTime?'Reload this scenario':'Replace this saved camp',true,restartMenu,gameArt('restart'));
};
function soundControls(list){
  for(const [name,title] of Object.entries({music:'Music',ambience:'Ambience',effects:'Sound effects'})){
    const row=document.createElement('label');
    row.className='mix';
    row.innerHTML=`${title}<output>${sound.levels[name]}%</output><input type=\"range\" min=\"0\" max=\"100\" aria-label=\"${title}\" value=\"${sound.levels[name]}\">`;
    const slider=row.querySelector('input');
    slider.oninput=()=>{
      sound.volume(name,slider.valueAsNumber);
      row.querySelector('output').value=slider.value+'%';
    };
    if(name==='effects')slider.onchange=()=>sound.play('sale');
    list.append(row);
  }
  const toggle=document.createElement('button');
  const update=()=>{toggle.textContent=sound.muted?'Unmute':'Mute all'};
  toggle.onclick=()=>{sound.toggle();update()};
  update();list.append(toggle);
  list.append(inNode('hr','settings-divider',''));
}
function restartMenu(){
  if(benchmarkTime){location.reload();return}
  dialog('Restart game?','Start over in the current slot. Your camp will replace its previous backup. Other slots are unchanged.',gameArt('restart'));
  const cancel=document.createElement('button');
  cancel.textContent='Keep playing';
  cancel.onclick=()=>modal.close();
  $('#list').append(cancel);
  const restart=document.createElement('button');
  restart.textContent='Restart from scratch';
  restart.className='danger';
  restart.onclick=()=>{
    if(!save())return saveFailure();
    const fresh=newCamp();
    fresh.settings=state.settings;
    replaceCamp(book.slot,saveRecord(session.name,fresh),book.current);
  };
  $('#list').append(restart);
}
const icon=k=>`<img alt="${goods[k]}" src="${icons[k]}">`;
// List every carried kind; a cutoff hid hides behind the earlier raw goods.
function packIcons(){
  let html='';
  for(const k of goods.keys())if(state.bag[k])html+=icon(k);
  return html||'Empty';
}
$('#reserves').onclick=()=>{
  dialog('Resource reserves','Keep a minimum or lock all stock. Only surplus goes to sales and processing. Construction can use reserves. Set 0 to release.',gameArt('lock'));
  const form=document.createElement('form');
  const fields=goods.flatMap((name,k)=>{
    if(k>=townGoods.length&&!resourceOpen(state,k)&&state.reserves[k]===0)return [];
    const floor=state.reserves[k],row=document.createElement('div');
    row.className='reserve-row';
    row.innerHTML=`<div><strong>${icon(k)} ${name}</strong><small>${buildingStock(state,k)} available</small></div>
      <input type=\"number\" min=\"0\" max=\"${Number.MAX_SAFE_INTEGER}\" step=\"1\" required inputmode=\"numeric\" aria-label=\"Keep ${name}\" value=\"${floor??0}\">
      <label><input type=\"checkbox\" aria-label=\"Lock all ${name}\">All</label>`;
    const [amount,lock]=row.querySelectorAll('input');
    lock.checked=amount.disabled=floor===null;
    lock.onchange=()=>{amount.disabled=lock.checked};
    form.append(row);
    return {k,amount,lock};
  });
  const apply=document.createElement('button');
  apply.textContent='Save reserves';
  form.append(apply);
  form.onsubmit=e=>{
    e.preventDefault();
    fields.forEach(({k,amount,lock})=>{
      const value=lock.checked?null:amount.valueAsNumber;
      if(value!==state.reserves[k])setReserve(state,k,value);
    });
    save();modal.close();
  };
  $('#list').append(form);
};
function visitPlant(i){
  const p=state.plants[i],site=plots[i],{input,output}=site;
  if(!p.output&&startDrop(state,site))return;
  dialog(site.name,`${plantStorage(p)} · ${warm(state,site)?'Heated':'Cold · 65% speed'}<br>${icon(input)} ${p.input} queued · ${icon(output)} ${p.output} ready<br>2 ${goods[input]} → 1 ${goods[output]} every ${(plantTime(p)/buildingRate(state,site)).toFixed(1)}s`,siteArt(site));
  const take=Math.min(p.output,packRoom(state,output));
  option(`Collect ${take} ${goods[output]}`,packRoom(state,output)?'Take what fits in your pack':'Pack full',take>0,()=>takeOutput(state,i,emit),icon(output));
  if(state.bag[input])option(`Unload ${goods[input]}`,'Keep any excess in your pack',feedable(state,i)>0&&freightFree(state,'p'+i)>0,()=>startDrop(state,site),icon(input));
  option('Manage plot',state.layout.plotOf(site).label,true,()=>plotMenu(state.layout.plotOf(site)),gameArt('layout'));
}
function visitDepot(){
  if(Number.isInteger(depotAction))withdraw(state,depotAction,emit);
  else if(!unloadDepot(state,emit))depotMenu();
  else if(state.bag.some(Boolean))emit(depot,null,0,0,'Depot full · excess kept');
}
function depotMenu(){
  dialog('Pack and depot',`${backpacks[state.backpack].name} · ${packCap(state)} per resource<br>Tap the depot to unload or choose a resource below to collect.`,siteArt(depot));
  option('Unload all','Excess stays in your pack',state.bag.some((n,k)=>n&&freightFree(state,'d'+k)>0),()=>go(depot),gameArt('pack'));
  const stores=menuSection('Depot stock','stock-grid');
  for(const k of goods.keys()){
    if(!resourceOpen(state,k)&&!state.warehouse[k]&&!state.bag[k])continue;
    const take=Math.min(state.warehouse[k],packRoom(state,k));
    option(goods[k],`${state.warehouse[k]}/${depotCap(state)} · ${!packRoom(state,k)?'Full pack':take?'Take':'Empty'}`,take>0,()=>go(depot,k),icon(k),stores);
  }
}
$('#pack').onclick=depotMenu;
$('#axe').onclick=()=>{
  const fee=axeFees[state.axe];
  dialog('Frontier tools',`${toolNames[state.axe]} · ${1+state.axe*.5}× speed<br>Up to ${state.axe+1} targets per swing or cast. These are your own tools; buy crew tools in Crew.`,roleArt(-1));
  option(fee?`<span>$${fee}</span>${toolNames[state.axe+1]}`:`${toolNames[state.axe]} · Max`,fee?`${1.5+state.axe*.5}× speed · up to ${state.axe+2} targets`:'Maximum speed',state.cash>=fee,()=>upgrade(state),toolArt(Math.min(state.axe+1,toolNames.length-1)));
  const next=backpacks[state.backpack+1];
  option(next?`<span>$${next.price}</span>${next.name}`:`${backpacks[state.backpack].name} · Max`,
    next?`Backpack · ${packCap(state)} → ${stackLimit*next.batch} per resource · ${next.batch} per icon`:`Backpack · ${packCap(state)} per resource`,
    !!next&&state.cash>=next.price,()=>upgradePack(state),packArt(next?state.backpack+1:state.backpack));
};
const climate=$('#climate');
function clockText(hours){
  const minutes=Math.floor(hours*60);
  return `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
}
function fuelText(s){
  const fuel=burnTime(s),rate=fuelRate(s);
  const seconds=Math.ceil(fuel-Math.min(s.weather.remaining,fuel/rate)*(rate-1));
  return seconds?`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`:'Cold';
}
function stokerOption(){
  const h=state.heat;
  if(h.rail||h.stoker){
    option(`${h.auto?'Pause':'Resume'} ${h.rail?'fuel rail':'stoker'}`,'Refill below one minute of fuel',true,()=>{h.auto=!h.auto},h.rail?gameArt('cart'):personArt(h.stoker));
  }else{
    const candidate=availableSettlers(state)[0];
    const fee=candidate?.trained?0:stokerCost;
    option(`<span>$${fee}</span>Hire stoker`,candidate?'Refill below one minute of fuel':'No settlers available · open Crew to reassign',!!candidate&&state.cash>=fee,()=>hireStoker(state),roleArt(11));
  }
}
function furnaceMenu(){
  const h=state.heat,stage=furnaces[h.level],next=furnaces[h.level+1];
  const sites=[...plots.filter((_,i)=>state.plants[i]),...state.counters.filter(b=>b.k!==null)];
  const cold=sites.filter(site=>!warm(state,site)).map(site=>site.name||`${goods[site.k]} stall`);
  const coverage=next?`Heating radius: ${stage.radius}`:`Town-wide heating · radius ${furnaceRadius(state,h.level)} · grows with your territory`;
  dialog(stage.name,`<strong>${h.burning||'Fire out'} · ${fuelText(state)} left</strong><br>Queued ${fuelSlots(state)-fuelSpace(state)}/${fuelSlots(state)} · ${h.logs} logs · ${h.coal} bought coal${localFuels.map(f=>h.local[f.k]?` · ${h.local[f.k]} ${goods[f.k]}`:'').join('')}<br>${coverage}<br>${cold.length?`Cold (65% speed): ${cold.join(', ')}`:'All workshops and stalls warm'}<br>Day ${state.day} · ${clockText(state.clock)}`,siteArt(hearth));
  const front=winterFronts[state.weather.severity-1];
  const impact=front?` · ${front.duration}s<br>Fuel +${Math.round(100*front.extraFuel*exposure(state))}% · Walking and production −${Math.round(100*front.slowdown*exposure(state))}%. Reinforce walls to reduce exposure.`:'';
  const switches=state.weather.severity===2?`<br>${frozenSwitches(state)?'Switches frozen. Relight the furnace.':'Keep the furnace lit to prevent frozen rail switches.'} Fuel trains always run.`:'';
  $('#list').append(inNode('p','winter-report',`<strong>${forecast(state)}</strong>${impact}${switches}`));
  const amount=manualLogs(state);
  const fuels=menuSection('Fuel','stock-grid');
  option(`Add ${amount} logs`,`${logSeconds(state)}s per log${h.level?' · auto charcoal':''}`,amount>0,()=>addFirewood(state,emit),icon(0),fuels);
  if(h.level>=2)option(`Buy coal · $${coalPrice(state)}`,'210s · before logs',canBuyCoal(state),()=>buyCoal(state),icon(20),fuels);
  for(const fuel of localFuels)if(resourceOpen(state,fuel.k)){
    option(`Add ${goods[fuel.k]}`,h.level<fuel.level?`Requires ${furnaces[fuel.level].name}`:`${fuel.seconds}s · ${surplus(state,fuel.k)} spare`,canFuel(state,fuel),()=>useFuel(state,fuel),icon(fuel.k),fuels);
  }
  stokerOption();
  const upgrade=tiles.find(t=>t.site===hearth&&t.title==='Heat');
  if(upgrade)option(`<span>$${next.price}</span>${next.name}`,`Radius ${stage.radius} → ${furnaceRadius(state,h.level+1)}${h.level===0?' · unlock charcoal':h.level===1?' · unlock coal':' · covers the whole town as it grows'}`,true,()=>go(upgrade),siteArt(hearth,h.level+1));
  if(state.shop)option('Railway',h.rail?'Manage the fuel route':'Connect the depot to the furnace',true,()=>railMenu(),gameArt('train'));
  option('Walk to fire','Tap the fire or press Space nearby',true,()=>go(hearth),gameArt('flame'));
}
climate.onclick=furnaceMenu;
$('#hazard').onclick=()=>state.threats.event?defenseMenu():furnaceMenu();
$('#town').onclick=()=>buildingMenu();
$('#travel').onclick=()=>settlementMenu();
$('#wilderness').onclick=()=>wildMenu();
$('#journal').onclick=()=>economyMenu();
$('#market').onclick=()=>{
  dialog('Market','Reputation stays with the booth. Higher reputation attracts larger orders.');
  const list=$('#list');
  option('Wandering traders',tradeNotice(state)||'Rare materials, caravan orders and wholesale contracts',true,traderMenu,gameArt('cart'));
  for(const lane of boothOrder){
    const b=state.counters[lane],section=document.createElement('section');
    section.className='market-booth';
    const visitors=customerTypes.filter(t=>b.visitors.includes(t.name));
    section.innerHTML=`<h3>${marketArt(b.k??boothGoods[lane])}${boothNames[lane]} <strong>${boothReputation(state,lane).toLocaleString()} rep</strong></h3>`+
      boothProducts[lane].map(k=>`<div class="market-row">${icon(k)} ${goods[k]} <small>+${reputationPoints[k]} rep</small><b>${state.sales[k].toLocaleString()} sold</b></div>`).join('')+
      (visitors.length?`<div class="visitors" aria-label="Visitors">${visitors.map(t=>`<small>${visitorArt(t)}${t.name}</small>`).join('')}</div>`:`<small>${b.k===null?'Booth not open':'No visitors yet'}</small>`);
    list.append(section);
  }
};
function streetChanged(){
  armed=false;selected=null;
  refreshTiles();save();
}
function railChanged(){
  armed=false;selected=null;
  refreshTiles();save();
}
function buildingMenu(filter){
  const slots=marketCapacity(state);
  const next=slots<boothOrder.length?`Claim east or west for the ${goods[boothGoods[boothOrder[slots]]]} booth.`:'All booth spaces unlocked.';
  const root=townView('build');
  const shortcuts=menuSection('','build-shortcuts',root);
  for(const [label,art,open] of [
    ['Town builder',gameArt('layout'),()=>layoutMenu()],
    ['Streets',gameArt('road'),()=>streetMenu()],
    ['Railway',gameArt('train'),()=>railMenu()],
    ['Industry',siteArt(plots[0]),()=>industryMenu()],
    ['Defenses',gameArt('shield'),()=>defenseMenu()]
  ])vgButton(shortcuts,'art-action',`<span class="action-art">${art}</span><span class="action-copy">${label}</span>`,open);
  const filters=vgNode('div','building-filters');
  root.append(filters);
  const projects=menuSection('','build-list',root);
  const expansion=menuSection('','build-list',root);
  const upgrades=menuSection('','build-list',root);
  for(const {side,site} of pendingLots){
    const targets=remaining(state,side);
    const level=(side==='north'?state.built:state.territory[side])+1;
    const unlock=side==='north'?plots[level-1].name:side==='south'?plots.slice(3).filter(p=>p.district===level).map(p=>p.name).join(', '):next;
    option(`<span>$${site.cost}</span>Clear ${side} ${level}`,`${targets.length} left${site.need?` · ${site.need} ${icon(site.material)}`:''} · ${unlock}`,true,()=>go(closestTarget(side)),gameArt('pine'),expansion);
  }
  for(const t of tiles){
    let detail=t.site.name||'Open another exit';
    if(t.materials)detail=`North ${state.built+1} · ${t.materials.need} ${goods[t.materials.material]} · ${plots[state.built].name}${state.built===0?' and rail shop':''}`;
    else if(t.title==='Claim south')detail='Move the market wall south · '+plots.slice(3).filter(p=>p.district===state.territory.south+1).map(p=>p.name).join(', ');
    else if(t.title.startsWith('Claim '))detail=next;
    else if(t.site.cabin!==undefined)detail=t.upgrade?'Add four beds':'Room for four settlers';
    else if(t.title==='Heat')detail=`${furnaces[state.heat.level+1].name} · ${state.heat.level===2?'heat the entire town as it grows':'larger heating radius'}`;
    else if(t.site===fuelSites[0])detail='Double fuel storage';
    else if(t.site===fuelSites[1])detail='Reduce coal price to $8';
    else if(t.site===depot)detail=`Capacity ${depotCap(state)} → ${depotCap(state)+depotStep} each`;
    else if(t.title==='Speed')detail=`Speed ${state.plants[t.site.plant].speed+1} → ${state.plants[t.site.plant].speed+2}`;
    else if(t.site===carShop)detail='Unlock trains and railway connections';
    else if(t.site.plant!==undefined)detail=`Automatic · ${goods[t.site.input]} → ${goods[t.site.output]}`;
    const claim=t.title.startsWith('Claim');
    const reason=fuelSites.includes(t.site)&&!warm(state,t.site)?'Heat this plot first':shortMaterials(state,t)?'Reserve materials':'Need coins';
    const art=claim?gameArt('map'):
      t.title==='Heat'?siteArt(hearth,state.heat.level+1):t.title==='Beds'?siteArt(t.site,state.village.homes[t.site.cabin]+1):siteArt(t.site);
    const title=t.materials?'Claim north':t.site.cabin!==undefined||t.title==='Speed'||t.site===depot?t.site.name:t.title;
    option(`<span>$${t.price}</span>${title}`,detail+(affordable(state,t)?'':` · ${reason}`),true,()=>go(t),
      art,claim?expansion:t.upgrade?upgrades:projects);
  }
  const groups=[['New',projects],['Expand',expansion],['Upgrades',upgrades]];
  const select=group=>{
    for(const [i,[,list]] of groups.entries()){
      list.hidden=list!==group;
      filters.children[i].setAttribute('aria-pressed',String(list===group));
    }
  };
  for(const [label,list] of groups){
    const count=list.childElementCount;
    const b=vgButton(filters,'building-filter',`${label} (${count})`,()=>select(list));
    b.disabled=!count;
  }
  const preferred=filter??(state.built?'New':'Expand');
  const first=groups.find(([name,list])=>name===preferred&&list.childElementCount)??groups.find(([,list])=>list.childElementCount);
  if(first)select(first[1]);
  else{filters.remove();vgNote(root,'All available construction and upgrades are complete.')}
}
function closestTarget(side){
  return remaining(state,side).reduce((a,b)=>distance(hero,a)<distance(hero,b)?a:b);
}
function earn(){
  const b=state.counters.find(b=>b.k!==null&&(b.stock+b.packed>=(b.queue[0]?.order??1)||state.bag[b.k]&&forSale(state,b.k)));
  if(b)return [`Sell ${goods[b.k]}`,b];
  const source=state.counters.find(b=>b.k!==null&&state.warehouse[b.k]&&forSale(state,b.k));
  if(source)return [`Collect ${goods[source.k]}`,depot,source.k];
  const ready=plots.find(({plant,output})=>state.plants[plant]?.output&&state.reserves[output]!==null&&buildingStock(state,output)>state.reserves[output]);
  if(ready)return [`Collect ${goods[ready.output]}`,ready];
  const supply=plots.find(({plant,input,output})=>state.plants[plant]&&state.bag[input]&&feedable(state,plant)&&state.reserves[output]!==null&&plantRoom(state.plants[plant])>0);
  if(supply)return [`Supply ${supply.name}`,supply];
  if(state.counters[2].k===null){
    const tree=nearest(state,hero,0);
    if(tree&&state.reserves[0]!==null)return ['Gather logs',tree];
    const bear=nearest(state,hero,1);
    return bear&&state.reserves[1]!==null?['Hunt bears',bear]:['Adjust reserves',$('#reserves')];
  }
  if(state.reserves[2]===null||state.plants[2]&&state.reserves[5]===null)return ['Adjust reserves',$('#reserves')];
  return ['Go fishing',nearest(state,hero,2)||ponds[0]];
}
function objective(){
  const site=plots.find((p,i)=>i<state.built&&!state.plants[i]);
  if(site){
    const t=tiles.find(t=>t.site===site);
    if(!t)return [requirement(state,site),null];
    return affordable(state,t)?[`Build ${site.name}`,t]:earn();
  }
  const p=land[state.built];
  if(!p)return ['Build & upgrade',null];
  const trees=remaining(state);
  if(trees.length){
    if(!packRoom(state,0)&&freightFree(state,'d0')>0)return ['Unload at depot',depot];
    const next=closestTarget(),total=expansionLots(state)[0].sites.length;
    return [`Clear north · ${total-trees.length}/${total}`,next];
  }
  if(state.cash<p.cost)return earn();
  const k=p.material,raw=k%3;
  if(buildingStock(state,k)<p.need){
    if(k>=3){
      const plant=state.plants[raw];
      if(plant.input>=2||state.bag[raw]&&surplus(state,raw))return [`Visit ${plots[raw].name}`,plots[raw]];
      if(state.reserves[raw]===null)return ['Adjust reserves',$('#reserves')];
      if(state.warehouse[raw]&&surplus(state,raw))return [`Collect ${goods[raw]}`,depot,raw];
    }
    const target=nearest(state,hero,raw);
    if(!target&&state.reserves[raw]!==0)return ['Adjust reserves',$('#reserves')];
    return [`Gather ${goods[raw]}`,target];
  }
  return [`Claim north ${state.built+1}`,tiles.find(t=>t.site===p)];
}
goal.onclick=()=>{
  const [,at,resource]=objective();
  if(at===$('#reserves'))at.click();
  else if(at)go(at,resource);
  else buildingMenu();
};
function display(el,html){if(el.dataset.value!==html){el.dataset.value=html;el.innerHTML=html}}
function hud(){
  // Illustrations go in once; each update only touches small text parts.
  const ui=hud.ui??=(()=>{
    const art={money:gameArt('gold'),reserves:gameArt('lock'),settings:gameArt('settings'),goal:gameArt('map'),
      market:gameArt('market'),town:siteArt(cabins[0]),travel:gameArt('map'),wilderness:gameArt('pine'),
      journal:gameArt('journal'),
      pack:gameArt('pack'),axe:gameArt('axe')};
    for(const id in art)$('#'+id).insertAdjacentHTML('afterbegin',`<span class="hud-art">${art[id]}</span>`);
    climate.querySelector('.hud-fuel').insertAdjacentHTML('afterbegin',gameArt('flame'));
    return {alert:$('#hazard'),journal:$('#journal .hud-badge'),market:$('#market .hud-badge'),town:$('#town .hud-badge'),day:$('#climate .hud-day'),clock:$('#climate .hud-clock'),fuel:$('#climate .hud-fuel>span'),
      hint:$('#goal .hud-hint'),goal:$('#goal .hud-goal'),reserves:$('#reserves .hud-badge'),money:$('#money .hud-value'),
      axe:$('#axe .hud-badge'),items:$('#pack .hud-items'),tip:$('#tip'),packKey:null,tipKey:null,
      toolTier:state.axe,packTier:state.backpack,housing:state.village.homes[0]};
  })();
  if(ui.toolTier!==state.axe){
    ui.toolTier=state.axe;$('#axe .hud-art').innerHTML=gameArt('axe');
  }
  if(ui.packTier!==state.backpack){
    ui.packTier=state.backpack;$('#pack .hud-art').innerHTML=gameArt('pack');
  }
  if(ui.housing!==state.village.homes[0]){
    ui.housing=state.village.homes[0];$('#town .hud-art').innerHTML=siteArt(cabins[0]);
  }
  display(ui.town,`${population(state)}/${beds(state)}`);
  ui.journal.hidden=!(achievementNotice(state)||seasonNotice(state));
  const notice=tradeNotice(state);
  if(notice!==ui.notice){
    ui.notice=notice;ui.market.hidden=!notice;
    ui.market.parentNode.title=notice;
  }
  const raid=state.threats.event;
  ui.alert.hidden=!raid&&!state.weather.severity;
  if(!ui.alert.hidden)display(ui.alert,`${raid?threatNotice(state):forecast(state)} ›`);
  climate.classList.toggle('cold',!state.heat.seconds);
  display(ui.day,`Day ${state.day}`);display(ui.clock,clockText(state.clock));display(ui.fuel,fuelText(state));
  const [label,at]=objective();focusPoint=at===$('#reserves')?null:at;
  display(ui.hint,`${W>600?'Next goal · ':''}${focusPoint?'Tap to walk':'Manage'}`);display(ui.goal,label);
  const active=state.reserves.filter(n=>n!==0).length;
  ui.reserves.hidden=!active;display(ui.reserves,String(active));
  display(ui.money,`$${state.cash}`);
  display(ui.axe,String(state.axe+1));
  let packKey='';
  for(const k of goods.keys())if(state.bag[k])packKey+=k+',';
  if(packKey!==ui.packKey){ui.packKey=packKey;display(ui.items,packIcons())}
  // Tip icons stay as placeholders until the text changes.
  const mark=k=>`\0${k}\0`;
  const station=plots.findIndex((p,i)=>state.plants[i]&&distance(hero,locationOf(state,p))<57);
  const b=state.counters.find(b=>b.k!==null&&distance(hero,b)<60);
  const reserved=b&&stock(state,b.k)&&!forSale(state,b.k);
  const nearby=matchMedia('(pointer:fine)').matches&&nearbyBuilding();
  let tip='';
  if(saveError)tip='Saving unavailable · Settings → Saves';
  else if(standing&&armed){
    const frozen=fuelSites.includes(standing.site)&&!warm(state,standing.site);
    tip=`${standing.title} · ${frozen?'Heat this plot first':affordable(state,standing)?'Stay to buy':'Not enough resources'}`;
  }
  else if(station>=0)tip=`${plantStorage(state.plants[station])} · ${nearby?'Space':'Tap'} to collect ${mark(plots[station].output)}`;
  else if(reserved)tip=`${mark(b.k)} Reserved`;
  else if(b)tip=`${mark(b.k)} ${b.stock}/${stallCap(state,b)}${warm(state,b)?'':' · Cold · 65% speed'}`;
  else if(nearby)tip=`Space · ${nearby.name||'Stall'}`;
  else if(hero.moving&&streetSpeed(state,hero)>1)tip='Road · 50% faster walking';
  else if(state.bag.some(n=>n>=packCap(state)))tip='Stack full · Unload at depot';
  else if(elapsed<18)tip=W<640?'Drag to move · Pinch to zoom':'WASD / arrows · Space to interact · Scroll to zoom';
  ui.tip.hidden=!tip;
  if(tip!==ui.tipKey){ui.tipKey=tip;display(ui.tip,tip.replace(/\0(\d+)\0/g,(_,k)=>icon(+k)))}
}
let previous=null,nextHud=0;
function suspendPlay(){
  if(!started||suspended)return;
  previous=null;meter?.pause();release();
  save();
  suspended=true;
}
function resumePlay(){
  if(!suspended||document.hidden)return;
  suspended=false;
  if(!catchingUp)resumeCamp(!hud.ui&&!expedition);
}
document.addEventListener('visibilitychange',()=>document.hidden?suspendPlay():resumePlay());
addEventListener('pagehide',suspendPlay);
addEventListener('pageshow',resumePlay);
function simulate(dt){
  if(expedition){
    tick(state,dt,ignoreTownEffect,null,clock,true);
    if(!modal.open)expedition.step(dt);
    return;
  }
  rememberPosition(clock,hero,1);
  move(dt);tick(state,dt,emit,selected,clock);
  if(hidesKnown!==state.hides||pendingLots.some(l=>l.sites.every(n=>state.timers[n.slot])))refreshTiles();
  updateSquares(dt);
  for(let i=effects.length-1;i>=0;i--){
    const e=effects[i];e.age+=dt;
    if(e.age>1.35)effects.splice(i,1);
  }
  return !modal.open;
}
function ignoreTownEffect(){}
function frame(now){
  const active=!catchingUp&&(!modal.open||expedition)&&!document.hidden;
  const playTime=previous===null?0:(now-previous)/1000;
  previous=active?now:null;
  if(active){
    // Limit visual jumps, not earned simulation time.
    const dt=Math.min(.25,playTime);
    meter?.begin(now);
    const simulationStart=meter?performance.now():0;
    elapsed+=dt;
    advanceSimulation(clock,playTime,simulate);
    meter?.time('sim',simulationStart);
    if(!expedition&&now>=nextHud){hud();nextHud=now+100}
    const drawStart=meter?performance.now():0;
    if(expedition)expedition.draw(now,dt);
    else draw(dt);
    if(meter){meter.time('draw',drawStart);meter.end(now)}
  }else meter?.pause();
  sound.update(state,modal.open||!!expedition,hold>0);
  requestAnimationFrame(frame);
}
addEventListener('DOMContentLoaded',()=>{
  createIcons();started=true;
  suspended=document.hidden;
  if(suspended)refreshTiles();
  else resumeCamp(true);
  requestAnimationFrame(frame);
});
