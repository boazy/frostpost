// Town builder (Build → Town builder): choose a lot on the town map to build, manage, move or swap.
// town-planner.js paints the map and routes input; this file decides what each lot offers.
function layoutMenu(moving,focus){
  const from=moving?state.layout.plotOf(moving):null;
  dialog(moving?`Move ${moving.name}`:'Town builder','');
  const root=document.createElement('div');root.className='tp';
  const panel=document.createElement('div');panel.className='tp-panel';
  panel.setAttribute('role','region');panel.setAttribute('aria-label','Selected lot');
  const marks=layoutMarks(moving,from);
  panel.id='tp-panel';
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='tp-toggle';toggle.setAttribute('aria-controls',panel.id);
  function expand(open){
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'Hide panel':moving?'Move options':'Build options';
  }
  toggle.onclick=()=>expand(panel.hidden);
  function show(mark){
    layoutPanel(panel,mark,moving,from,planner);
    expand(!!mark&&!moving);
  }
  const planner=townPlanner.mount({marks,label:moving?`Town map, moving ${moving.name}`:'Town map',
    selected:from??focus,focus:from??focus,heat:!!moving,
    onPick:mark=>{
      if(!moving)show(mark);
      else if(mark&&mark.key!==from&&mark.key instanceof TownPlot)confirmMove(moving,mark.key);
    }});
  root.append(planner.element,toggle,panel);
  $('#list').append(root);
  show(marks.find(m=>m.key===(from??focus))??null);
}
// Map marks in reading order: north to south, then west to east.
function layoutMarks(moving,from){
  const marks=[];
  const stripCenter=lot=>({x:lot.x+lot.w/2,y:lot.y+lot.h/2});
  const plans=tiles.filter(t=>state.layout.plotOf(t.site)&&!isBuilt(state,t.site));
  const cheapest=plans.length?Math.min(...plans.map(t=>t.price)):undefined;
  const heat=point=>warm(state,point)?'Heated':'Cold';
  for(const lot of townPlots)if(plotOpen(state,lot)){
    const site=state.layout.occupants.get(lot),built=isBuilt(state,site);
    const mark={key:lot,x:lot.x,y:lot.y,row:lot.row,column:lot.column,kind:built?'site':'lot'};
    if(moving){
      if(lot===from)Object.assign(mark,{tone:'moving',name:site.name,note:'Moving',disabled:true,label:`${lot.label}: ${site.name} · Moving from here`});
      else if(built)Object.assign(mark,{tone:'swap',name:site.name,note:'Swap',label:`${lot.label}: Swap with ${site.name} · ${heat(lot)}`});
      else Object.assign(mark,{tone:'target',name:'Move here',note:heat(lot),label:`${lot.label}: Move here · ${heat(lot)}`});
    }else if(built){
      Object.assign(mark,{name:site.name,note:heat(site),label:`${lot.label}: ${site.name} · ${heat(site)}`});
    }else{
      const plan=site&&plans.find(t=>t.site===site);
      if(plan)Object.assign(mark,{tone:'open',price:plan.price,dear:state.cash<plan.price,name:site.name,note:'Planned',ghost:site,
        label:`${lot.label}: ${site.name} planned · $${plan.price} · ${heat(lot)}`});
      else Object.assign(mark,{tone:'open',price:cheapest,from:true,dear:cheapest!==undefined&&state.cash<cheapest,name:'Build',
        note:cheapest===undefined?'No plans yet':'',label:`${lot.label}: Empty lot${cheapest===undefined?'':` · build from $${cheapest}`} · ${heat(lot)}`});
    }
    marks.push(mark);
  }
  const next=furnaces[state.heat.level+1],fire=tiles.find(t=>t.site===hearth&&t.title==='Heat');
  marks.push({key:hearth,x:hearth.x,y:hearth.y,row:0,column:-.5,kind:'fixed',name:furnaces[state.heat.level].name,
    note:!moving&&fire?`${next.name} $${fire.price}`:'Fixed',disabled:!!moving,label:`Town center: ${furnaces[state.heat.level].name} · Fixed`});
  if(!moving){
    for(const lane of boothOrder){
      const b=state.counters[lane];
      if(b?.x===undefined)continue;
      const note=b.k===null?'Not open':heat(b);
      marks.push({key:b,x:b.x,y:b.y,row:Infinity,column:b.x,kind:'booth',name:`${boothNames[lane]} booth`,note,
        label:`South wall: ${boothNames[lane]} booth · ${note} · Fixed`});
    }
    for(const t of tiles)if(t.title.startsWith('Claim')){
      const name=t.materials?'Claim north':t.title,need=t.materials?`${t.materials.need} ${goods[t.materials.material]}`:'';
      const strip=expansionLots(state).find(l=>l.site===t.site);
      marks.push({key:t,...stripCenter(strip),row:Infinity,column:Infinity,kind:'claim',tone:'claim',price:t.price,dear:!affordable(state,t),name,note:need,
        label:`${name} · $${t.price}${need?' · '+need:''}`});
    }
    for(const pending of pendingLots){
      const left=remaining(state,pending.side).length;
      marks.push({key:pending,...stripCenter(pending),row:Infinity,column:Infinity,kind:'claim',tone:'clear',
        name:`Clear ${pending.side}`,note:`${left} left`,label:`Clear ${pending.side}: ${left} left before claiming`});
    }
  }
  return marks.sort((a,b)=>a.row-b.row||a.column-b.column);
}
function panelIntro(panel,art,title,text){
  const intro=document.createElement('div');intro.className='menu-intro';
  intro.innerHTML=`${art}<p><strong>${title}</strong><br>${text}</p>`;
  panel.querySelector('.tp-say').append(intro);
}
// Selecting another lot must keep the map open, so this does not close the dialog like option().
function panelPick(parent,label,detail,art,action){
  const button=document.createElement('button');
  button.type='button';button.className='art-action';
  button.innerHTML=`<span class="action-art">${art}</span><span class="action-copy">${label}<small>${detail}</small></span>`;
  button.onclick=action;
  parent.append(button);
}
function layoutPanel(panel,mark,moving,from,planner){
  panel.innerHTML='<div class="tp-say" aria-live="polite"></div>';
  panel.scrollTop=0;
  const key=mark?.key;
  if(moving){
    panelIntro(panel,siteArt(moving),`Moving ${moving.name}`,
      `From ${from.label} · ${warm(state,from)?'Heated':'Cold'}.${heatRadius(state)&&state.heat.level!==3?' The dashed orange ring shows the furnace heat.':''} Choose a blue lot, or another building to swap places.`);
  }else if(!mark)layoutOverview(panel,planner);
  else if(key===hearth)furnacePanel(panel);
  else if(key.queue)boothPanel(panel,key);
  else if(key instanceof TownPlot){
    const site=state.layout.occupants.get(key);
    if(isBuilt(state,site))sitePanel(panel,key,site);
    else lotPanel(panel,key);
  }else if(key.sites)clearingPanel(panel,key);
  else claimPanel(panel,key);
  option(moving?'Cancel move':'Back to Build','',true,()=>moving?layoutMenu(null,from):buildingMenu(),gameArt('back'),panel);
}
function layoutOverview(panel,planner){
  const lots=townPlots.filter(p=>plotOpen(state,p));
  const empty=lots.filter(p=>!isBuilt(state,state.layout.occupants.get(p))).length;
  const plans=tiles.filter(t=>state.layout.plotOf(t.site)&&!isBuilt(state,t.site));
  panelIntro(panel,gameArt('layout'),'Your town',
    `${lots.length-empty} buildings · ${empty} empty ${empty===1?'lot':'lots'}. Select a building to manage it or a gold plot to build.`);
  if(!plans.length){
    if(expansionLots(state).length)panel.insertAdjacentHTML('beforeend','<p class="tp-note">Select a strip outside the walls to clear or claim land.</p>');
    option('Build & expand','Claims and construction',true,()=>buildingMenu(),gameArt('build'),panel);
    return;
  }
  const list=document.createElement('section');list.className='menu-section build-list';
  list.innerHTML='<h3>Ready to build</h3>';panel.append(list);
  for(const t of plans){
    const lot=state.layout.plotOf(t.site);
    panelPick(list,`<span>$${t.price}</span>${t.site.name}`,`${lot.label}${state.cash<t.price?' · Not enough coins':''}`,siteArt(t.site),()=>{
      layoutPanel(panel,planner.select(lot,true),null,null,planner);
    });
  }
}
function planDetail(building,lot){
  if(fuelSites.includes(building)&&!warm(state,lot))return 'Heat this plot first';
  if(building.plant!==undefined)return `${icon(building.input)} ${goods[building.input]} → ${icon(building.output)} ${goods[building.output]}`;
  if(building.cabin!==undefined)return 'Four new beds';
  if(building===carShop)return 'Unlock trains and connections';
  return building===fuelSites[0]?'Double fuel storage':'Cheaper coal deliveries';
}
// Buying stays on foot: the plan moves to this lot and the player walks to its price square.
function planOptions(lot,parent){
  const here=state.layout.occupants.get(lot);
  const plans=tiles.filter(t=>state.layout.plotOf(t.site)&&!isBuilt(state,t.site)).sort((a,b)=>(b.site===here)-(a.site===here));
  for(const t of plans){
    const building=t.site,needsHeat=fuelSites.includes(building)&&!warm(state,lot);
    option(`<span>$${t.price}</span>${building.name}`,(building===here?'Planned here · ':'')+planDetail(building,lot)+(state.cash<t.price?' · Not enough coins':''),!needsHeat&&state.cash>=t.price,()=>{
      if(!relocate(state,building,lot))return layoutMenu();
      layoutChanged();go(tiles.find(tile=>tile.site===building));
    },siteArt(building),parent);
  }
  return plans.length;
}
function lotPanel(panel,lot){
  const here=state.layout.occupants.get(lot),planned=here&&tiles.some(t=>t.site===here);
  const choices=document.createElement('section');choices.className='menu-section build-list';
  panel.append(choices);
  const count=planOptions(lot,choices);
  panelIntro(panel,planned?siteArt(here):gameArt('build'),lot.label,`${warm(state,lot)?'Heated':'Cold'} · Empty lot<br>`+
    (count?'Choose a building. You walk to its price square here; stand on it to buy.':'Claim land or open a production chain for more buildings.'));
  if(!count)option('Build & expand','Claims and construction',true,()=>buildingMenu(),gameArt('build'),panel);
  option('Show on map','Center the camera on this lot',true,()=>camera.inspect(lot),gameArt('map'),panel);
}
function sitePanel(panel,lot,site){
  const info=buildingInfo(state,site,freightLanes(state),tiles);
  panelIntro(panel,siteArt(site),info.name,[[lot.label,info.level,info.heat].filter(Boolean).join(' · '),info.benefit,info.stats,info.rail].filter(Boolean).join('<br>'));
  const t=info.tile;
  if(t)option(`<span>$${t.price}</span>Upgrade ${t.title.toLowerCase()}`,state.cash<t.price?'Not enough coins':info.upgrade,affordable(state,t),()=>go(t),gameArt('speed'),panel);
  if(site===depot)option('Manage stock','Unload or collect goods',true,()=>depotMenu(),gameArt('pack'),panel);
  if(site.cabin!==undefined)option('Housing','Beds and settlers',true,()=>villageMenu(site),gameArt('crew'),panel);
  if(site===carShop)option('Manage fleet','Trains and wagons',true,()=>railMenu('fleet'),gameArt('train'),panel);
  if(fuelSites.includes(site))option('Manage furnace','Fuel and automatic refills',true,()=>furnaceMenu(),gameArt('flame'),panel);
  if(site.plant!==undefined){
    const chain=inChains.findIndex(c=>c.steps.includes(site.output));
    option('Production chain',info.storage??'',true,()=>inDetail(chain,site),gameArt('build'),panel);
  }
  if(state.shop&&(site===carShop||site===depot||site.plant!==undefined)){
    option('Railway','Connections, routes and fleet',true,()=>railMenu(info.rail?'routes':'overview',site),gameArt('train'),panel);
  }
  option('Visit',site===depot||site.plant!==undefined?'Walk here and unload what fits':'Walk to this building',true,()=>go(site),roleArt(-1),panel);
  plotActions(site,()=>layoutMenu(null,lot),panel);
  option('Show on map','Center the camera here',true,()=>camera.inspect(site),gameArt('map'),panel);
}
function furnacePanel(panel){
  const info=buildingInfo(state,hearth,freightLanes(state),tiles),next=furnaces[state.heat.level+1];
  panelIntro(panel,siteArt(hearth),info.name,`Town center · Fixed · ${info.level}<br>${info.benefit}<br>${info.stats} · ${info.status}`);
  const t=tiles.find(t=>t.site===hearth&&t.title==='Heat');
  if(t)option(`<span>$${t.price}</span>${next.name}`,state.cash<t.price?'Not enough coins':info.upgrade,affordable(state,t),()=>go(t),siteArt(hearth,state.heat.level+1),panel);
  option('Manage furnace','Fuel and automatic refills',true,()=>furnaceMenu(),gameArt('flame'),panel);
  option('Show on map','Center the camera here',true,()=>camera.inspect(hearth),gameArt('map'),panel);
}
function boothPanel(panel,booth){
  const info=buildingInfo(state,booth,freightLanes(state),tiles);
  panelIntro(panel,info.picture,info.name,['South wall · Fixed, moves with the market',info.heat,info.benefit,info.stats,info.storage,info.requirement].filter(Boolean).join('<br>'));
  option('Market','Sales, reputation and visitors',true,()=>$('#market').click(),gameArt('market'),panel);
  if(info.open)option('Crew','Assign or manage a clerk',true,()=>crew(),gameArt('crew'),panel);
  option('Show on map','Center the camera here',true,()=>camera.inspect(booth),gameArt('map'),panel);
}
function claimPanel(panel,t){
  const name=t.materials?'Claim north':t.title,slots=marketCapacity(state);
  let detail;
  if(t.materials)detail=`North ${state.built+1} · ${t.materials.need} ${icon(t.materials.material)} ${goods[t.materials.material]} · ${plots[state.built].name}${state.built===0?' and rail shop':''}`;
  else if(t.title==='Claim south')detail='Move the market wall south · '+plots.slice(3).filter(p=>p.district===state.territory.south+1).map(p=>p.name).join(', ');
  else detail=slots<boothOrder.length?`More building lots and room for the ${goods[boothGoods[boothOrder[slots]]]} booth`:'More building lots';
  panelIntro(panel,gameArt('map'),name,detail);
  const reason=shortMaterials(state,t)?'Reserve materials':state.cash<t.price?'Need coins':'Walk to the price square';
  option(`<span>$${t.price}</span>${name}`,reason,true,()=>go(t),gameArt('map'),panel);
}
function clearingPanel(panel,pending){
  const {side,site}=pending,left=remaining(state,side).length;
  panelIntro(panel,gameArt('pine'),`Clear ${side}`,`${left} left in this strip. Clear trees and bears, then claim it for $${site.cost}${site.need?` and ${site.need} ${icon(site.material)}`:''}.`);
  if(left)option('Walk to the nearest target','Clear the land',true,()=>go(closestTarget(side)),gameArt('axe'),panel);
}
function layoutChanged(){
  selected=destination=upgradeSite=null;armed=false;hold=0;clock.lanes=null;
  refreshTiles();
}
function confirmMove(site,lot){
  const other=state.layout.occupants.get(lot),swap=isBuilt(state,other);
  const from=state.layout.plotOf(site);
  const temperature=point=>warm(state,point)?'heated':'cold';
  dialog(swap?'Swap buildings?':'Move building?',`${site.name} → ${lot.label} (${temperature(lot)})`+
    (swap?`<br>${other.name} → ${from.label} (${temperature(from)})`:'')+'<br>Stock and upgrades stay with each building.',siteArt(site));
  option(swap?'Confirm swap':'Confirm move','Free · routes follow the building',true,()=>{
    if(!relocate(state,site,lot))return layoutMenu();
    layoutChanged();camera.inspect(site);emit(site,null,0,0,`${site.name} moved`,'upgrade');
  },swap?siteArt(other):gameArt('move'));
  option('Cancel','Choose a different destination',true,()=>layoutMenu(site),gameArt('back'));
}
function plotActions(site,back,parent=$('#list')){
  option('Move or swap','Free · keep upgrades and stock',true,()=>layoutMenu(site),gameArt('move'),parent);
  const blocked=demolitionBlock(state,site);
  option('Demolish',blocked||`Full refund · $${demolitionRefund(state,site)} including upgrades`,!blocked,()=>confirmDemolition(site,back),gameArt('remove'),parent);
}
function plotMenu(lot){
  const site=state.layout.occupants.get(lot),built=isBuilt(state,site);
  if(built){
    const description=buildingInfo(state,site,freightLanes(state),tiles).benefit;
    dialog(site.name,`${lot.label} · ${warm(state,site)?'Heated':'Cold'}<br>${description}`,siteArt(site));
    if(state.shop&&(site===carShop||site===depot||site.plant!==undefined)){
      option('Railway','Connections, routes and fleet',true,()=>railMenu(),gameArt('train'));
    }
    plotActions(site,()=>plotMenu(lot));
  }else{
    const plans=tiles.filter(t=>state.layout.plotOf(t.site)&&!isBuilt(state,t.site));
    dialog(lot.label,plans.length?'Choose a building to walk to its price square.':'Expand or unlock a production chain for more buildings.');
    planOptions(lot,menuSection('','build-list'));
  }
  option('Show on map','',true,()=>camera.inspect(lot),gameArt('map'));
  option('Open Town builder','See this lot on the town map',true,()=>layoutMenu(null,lot),gameArt('layout'));
}
function confirmDemolition(site,back){
  const refund=demolitionRefund(state,site);
  const stock=site.plant!==undefined?' Stock and deliveries return to the depot or pack. Overflow stays beside the depot.':'';
  dialog(`Demolish ${site.name}?`,`<strong>Full refund: $${refund}</strong><br>Includes the building and its upgrades.${stock} Rebuilding starts at level one.`,siteArt(site));
  option('Cancel','Keep this building',true,back,gameArt('back'));
  option('Confirm demolition',`Recover $${refund}`,!demolitionBlock(state,site),()=>{
    if(!demolish(state,site))return layoutMenu();
    layoutChanged();camera.inspect(site);emit(site,null,0,0,`${site.name} removed · +$${refund}`,'hammer');
  },gameArt('remove'));
  $('#list').lastElementChild.classList.add('remove-site');
}
