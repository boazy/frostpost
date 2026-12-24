// Use the same building definitions, positions and offers as the world. A
// moved workshop stays in its category, and the market follows the south wall.
function buildingGroups(s){
  return [
    {title:'Infrastructure',art:'gate',sites:[hearth,depot,carShop,...fuelSites]},
    {title:'Production',art:'build',sites:plots},
    {title:'Housing',art:'crew',sites:cabins},
    {title:'Commerce',art:'market',sites:boothOrder.map(i=>s.counters[i])}
  ];
}
function buildingInfo(s,site,lanes,offers){
  const lane=site.queue?s.counters.indexOf(site):-1;
  const open=lane>=0?site.k!==null:site===hearth||isBuilt(s,site);
  const tile=offers.find(t=>t.site===site),lot=s.layout.plotOf(site);
  const info={site,open,tile,lot,name:site.name,level:'',benefit:'',stats:'',status:'',upgrade:'',requirement:'',price:site.price};
  if(site===hearth){
    const h=s.heat,next=furnaces[h.level+1];
    info.name=furnaces[h.level].name;
    info.level=`Lv ${h.level+1}/${furnaces.length}`;
    info.benefit='Heats homes and keeps workshops and stalls at full speed.';
    info.stats=`${fuelText(s)} fuel · ${fuelSlots(s)-fuelSpace(s)}/${fuelSlots(s)} queued`;
    info.status=!h.seconds?'Fire out':next?`Radius ${heatRadius(s)}`:'Town-wide heat';
    if(next)info.upgrade=`${next.name} · ${h.level===2?'town-wide heat':`radius ${next.radius} and ${h.level?'coal':'charcoal'}`}`;
  }else if(site===depot){
    info.level=`Lv ${s.depot.level+1}`;
    info.benefit='Stores each resource separately and supplies workshops and stalls.';
    info.stats=`${depotCap(s)} per resource · ${s.warehouse.reduce((a,b)=>a+b,0)} items stored`;
    info.status=s.warehouse.some(n=>n>=depotCap(s))?'Storage full for some goods':'Storage available';
    info.upgrade=`Increase capacity to ${depotCap(s)+depotStep} per resource`;
  }else if(site===carShop){
    info.benefit='Build trains, connect freight routes and export surplus at the trade station.';
    if(!open&&s.built<1)info.requirement='Claim north 1';
    if(open){
      info.level=`Fleet ${s.fleetLevel+1}/3`;
      info.stats=`${s.cars.length} trains · ${s.cars.reduce((n,c)=>n+c.wagons,0)} wagons`;
      info.status=s.cars.length?`${s.cars.filter(c=>c.job).length} working`:'No trains yet';
      const order=railOffers(s).find(o=>o.title===(s.cars.length?'Fleet':'Car +1'));
      if(order){info.railOrder=order;info.upgrade=s.cars.length?'Fleet · +4 per wagon and +65 speed':'First train with one wagon'}
    }
  }else if(fuelSites.includes(site)){
    const shed=site===fuelSites[0],district=shed?2:3;
    info.benefit=shed?'Doubles the furnace fuel queue from 6 to 12. It does not increase log storage at the depot.':'Cuts the price of each coal delivery from $12 to $8. Buy coal at the furnace.';
    if(open){
      info.stats=shed?`${fuelSlots(s)-fuelSpace(s)}/${fuelSlots(s)} fuel slots used`:`$${coalPrice(s)} for ${vgTime(coalSeconds)} of heat`;
      info.status='Passive bonus';
    }else if(s.built<district)info.requirement=`Claim north ${district} and heat the plot`;
    else if(!warm(s,site))info.requirement='Heat the plot or choose a warmer one';
  }else if(site.cabin!==undefined){
    const level=s.village.homes[site.cabin];
    info.price=cabinPrice(site.cabin);
    info.benefit='Houses settlers. Heated beds attract new arrivals faster.';
    if(level){
      info.level=`Lv ${level}/3`;
      info.stats=`${homeBeds(level)} beds · ${population(s)}/${beds(s)} filled in town`;
      if(tile)info.upgrade=`Add ${homeBeds(level+1)-homeBeds(level)} beds`;
    }else{
      info.benefit=`Adds ${homeBeds(1)} beds for new settlers.`;
      if(!tile)info.requirement=`Claim north ${site.cabin}`;
    }
  }else if(site.plant!==undefined){
    const p=s.plants[site.plant];
    info.benefit=`Processes ${goods[site.input]} into ${goods[site.output]} at a 2:1 ratio.`;
    if(p){
      const seconds=plantTime(p)/buildingRate(s,site);
      info.level=`Lv ${p.speed+1}/5`;
      info.stats=`${seconds.toFixed(1)}s each · ${p.input} queued · ${p.output} ready`;
      info.status=p.input>=2?'Processing':!plantRoom(p)?'Full':'Needs '+goods[site.input];
      info.storage=`${plantStorage(p)} · ${s.warehouse[site.output]} ${goods[site.output]} in depot`;
      if(tile)info.upgrade=`Faster production · ${(plantTime({speed:p.speed+1})/buildingRate(s,site)).toFixed(1)}s each`;
    }else info.requirement=requirement(s,site);
  }else if(lane>=0){
    const k=site.k??boothGoods[lane],rep=boothReputation(s,lane);
    info.name=boothNames[lane]+' booth';
    info.benefit=`Sells ${goods[k]} for $${prices[k]} each before bonuses.`;
    info.picture=marketArt(k);
    if(open){
      const clerk=hired(s,6,lane),order=site.queue[0]?.order;
      info.stats=`${site.stock}/${stallCap(s,site)} stocked · ${order?`Order: ${order}`:'No queue'}`;
      info.status=clerk?clerk.paused?'Clerk paused':clerk.returning?'Clerk returning':'Clerk assigned':'Serve by hand';
      info.storage=`${rep.toLocaleString()} reputation · Orders up to ${largestOrder(rep)}${site.packed?` · ${site.packed} packed`:''}`;
    }else{
      const needs=[];
      if(site.x===undefined)needs.push(marketRequirement(s,lane));
      if(!resourceOpen(s,k))needs.push(k===10?'Hunt a bear':`Build ${plots[producer[k]].name}`);
      info.requirement=needs.join(' · ');
    }
  }
  if(open){
    if(site!==hearth)info.heat=warm(s,site)?'Heated':site.plant!==undefined||site.queue?'Cold · 65% speed':'Cold';
    const lines=lanes.filter(l=>railSite(s,l.from)===site||railSite(s,l.to)===site);
    if(lines.length){
      const trains=lines.filter(l=>l.rail).length,paused=lines.filter(l=>l.mode==='paused').length;
      const manual=lines.length-trains-paused;
      info.rail=[trains&&`${trains} by rail`,manual&&(porterCount(s)?`${manual} by porter`:'Needs porter'),paused&&`${paused} paused`].filter(Boolean).join(' · ');
    }
  }
  return info;
}
function buildingsMenu(filter='All',restore=false){
  const lanes=freightLanes(state);
  const groups=buildingGroups(state).map(group=>({...group,items:group.sites.map(site=>buildingInfo(state,site,lanes,tiles))}));
  const unbuilt=groups.flatMap(g=>g.items.filter(b=>!b.open));
  const root=townView('buildings',restore);
  const filters=vgNode('div','building-filters');root.append(filters);
  for(const name of ['All',...groups.map(g=>g.title),'Unbuilt']){
    const button=vgButton(filters,'building-filter',name==='Unbuilt'?`Unbuilt (${unbuilt.length})`:name,()=>buildingsMenu(name));
    button.setAttribute('aria-pressed',String(name===filter));
  }
  const list=(group,items)=>{
    if(!items.length)return;
    const section=vgSection(root,group.title,items.length,gameArt(group.art));
    for(const b of items){
      const price=b.tile?.price??b.railOrder?.price;
      const next=b.open?b.upgrade&&`${b.upgrade} · $${price}`:b.requirement||'Ready to build';
      const badge=b.open?b.level:b.price?`$${b.price}`:'Auto';
      const statuses=[b.heat,b.status,b.rail].filter(Boolean).join(' · ');
      vgButton(section,'building-card',
        `<span class="building-art">${b.picture??siteArt(b.site)}</span><span class="building-info">`+
        `<span class="building-heading"><strong>${b.name}</strong>${badge?vgPrice(badge,b.open?'now':'gold'):''}</span>`+
        `<small>${b.benefit}</small>${b.stats?`<span class="building-stats">${b.stats}</span>`:''}`+
        `${statuses?`<small>${statuses}</small>`:''}${next?`<span class="building-next">${next}</span>`:''}</span>`,
        ()=>buildingDetail(b,filter),'building-'+b.name);
    }
  };
  for(const group of groups)if(filter==='All'||filter===group.title)list(group,group.items.filter(b=>b.open));
  if(filter==='All'||filter==='Unbuilt')list({title:'Unbuilt',art:'build'},unbuilt);
  else for(const group of groups)if(filter===group.title)list({title:'Unbuilt',art:'build'},group.items.filter(b=>!b.open));
  if(filter==='Unbuilt'&&!unbuilt.length)vgNote(root,'All buildings and booths are open.');
  vgSettle(root);
}
function buildingDetail(b,filter){
  const {site,lot,tile,open}=b;
  const placeName=lot?lot.label:site.queue?'South market wall':'Town center';
  const summary=[b.benefit,b.stats,b.storage,b.status,b.rail,b.requirement,open&&[placeName,b.level,b.heat].filter(Boolean).join(' · ')];
  dialog(b.name,summary.filter(Boolean).join('<br>'),b.picture??siteArt(site));
  const back=()=>buildingsMenu(filter,true);
  if(tile){
    const label=open?tile.title==='Heat'?furnaces[state.heat.level+1].name:`Upgrade ${tile.title.toLowerCase()}`:'Build here';
    const why=b.requirement||(state.cash<tile.price?'Not enough coins':open?b.upgrade:`Walk to ${lot.label}`);
    option(`<span>$${tile.price}</span>${label}`,why,affordable(state,tile),()=>go(tile),gameArt(open?'speed':'build'));
  }
  if(!open){
    if(tile)option('Choose another plot','Build on a different claimed plot',true,()=>layoutMenu(),gameArt('layout'));
    if(!tile||b.requirement)option('Build & expand','View claims and available construction',true,()=>buildingMenu(),gameArt('build'));
  }else{
    if(site===hearth)option('Manage furnace','Fuel and automatic refills',true,()=>furnaceMenu(),gameArt('flame'));
    if(site===depot)option('Manage stock','Unload or collect goods',true,()=>depotMenu(),gameArt('pack'));
    if(site.queue)option('Crew','Assign or manage a clerk',true,()=>crew(),gameArt('crew'));
    if(site===carShop||site.plant!==undefined&&state.plants[site.plant].rail)
      option('Rail trade',site===carShop?'Trade station and loading platforms':'Manage loading platforms',true,()=>railMenu('trade'),gameArt('market'));
    if(site===carShop)option('Manage fleet',b.railOrder?`${b.upgrade} · $${b.railOrder.price}`:'Trains and wagons',true,()=>railMenu('fleet'),gameArt('train'));
    if(state.shop&&(site===carShop||site===depot||site.plant!==undefined||site.queue||site===hearth)){
      option('Railway','Connections and delivery routes',true,()=>railMenu(b.rail&&site!==hearth?'routes':'overview',site),gameArt('train'));
    }
    option('Visit',site===depot||site.plant!==undefined?'Walk here and unload what fits':'Walk to this building',true,()=>go(site),roleArt(-1));
  }
  if(open||tile)option('Show on map','Center the camera on this site',true,()=>camera.inspect(site),gameArt('map'));
  if(open&&lot)plotActions(site,back);
  option('Back to buildings','',true,back,gameArt('back'));
}
