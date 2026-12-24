// Railway manager: Overview, Fleet and Routes in one dialog. Every control is a
// plain button carrying data-* attributes; one delegated handler applies the
// change, calls railChanged() and redraws in place, keeping the menu and scroll.
// Names and saved text only ever enter the DOM through textContent; HTML
// strings are limited to game-generated art (icon/siteArt/gameArt).
const raUi={tab:'overview',filter:'all',goods:'all',station:null,lane:null,note:'',root:null};
const raTabs=[['overview','Overview','map'],['fleet','Fleet','train'],['routes','Routes','road'],['trade','Trade','market']];
const raModes=[['auto','Auto','Train where track reaches, porters otherwise'],['porter','Porter','Always carried on foot'],['paused','Pause','Nothing is moved on this route']];
const raLevels=vgLevels;
const raServices={train:'Train',porter:'Porter',paused:'Paused'};
const raGoodsFilters=[['all','All'],['ready','Ready to ship'],['town','Town'],['settlement','Settlements']];
const raSvgNs='http://www.w3.org/2000/svg';
const raIso=Math.sqrt(3)/2;

function raEl(tag,className,text){
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text!=null)node.textContent=text;
  return node;
}
// Only trusted, game-generated art markup passes through here.
function raArt(html,className='ra-art'){
  const holder=raEl('span',className),template=document.createElement('template');
  template.innerHTML=html;holder.append(template.content);
  holder.setAttribute('aria-hidden','true');
  return holder;
}
function raSvg(tag,attrs,parent){
  const node=document.createElementNS(raSvgNs,tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  parent?.append(node);
  return node;
}
function raButton(parent,{act,key='',value='',className='',pressed,disabled=false,label,role},...content){
  const b=raEl('button',className);
  b.type='button';b.disabled=disabled;
  Object.assign(b.dataset,{act,key,value,focus:`${act}:${key}:${value}`});
  if(pressed!==undefined)b.setAttribute(role==='tab'?'aria-selected':'aria-pressed',String(!!pressed));
  if(role)b.setAttribute('role',role);
  if(label){b.setAttribute('aria-label',label);b.title=label}
  b.append(...content);
  parent.append(b);
  return b;
}
function raCopy(title,...lines){
  const copy=raEl('span','ra-copy');
  copy.append(raEl('strong',null,title));
  for(const line of lines)if(line)copy.append(typeof line==='string'?raEl('small',null,line):line);
  return copy;
}
function raSection(parent,title,meta){
  const section=raEl('section','ra-section'),heading=raEl('h3',null,title);
  if(meta!=null)heading.append(raEl('span','ra-meta',meta));
  section.append(heading);parent.append(section);
  return section;
}

// Stations are keyed by role: depot and hearth have one stop for every ledger.
function raStationKey(id){return id[0]==='d'||id[0]==='h'?id[0]:id}
function raSiteKey(site){
  if(site===depot)return 'd';
  if(site===hearth)return 'h';
  if(site===carShop)return 's';
  const plot=plots.indexOf(site);
  if(plot>=0)return 'p'+plot;
  const counter=state.counters.indexOf(site);
  return counter>=0?'c'+counter:'';
}
function raStationSite(key){
  if(key==='s')return carShop;
  return railSite(state,key.length===1?key+'0':key);
}
function raName(id){return id==='s'?'Trade station':railStopName(railSite(state,id))}
function raSiteArt(site){
  if(site.queue&&site.k===null)return gameArt('market');
  return siteArt(site);
}
function raLaneKey(l){return `${l.from}>${l.to}>${l.k}`}
function raFuel(l){return l.to==='h0'}
function raService(l){return l.mode==='paused'?'paused':l.rail?'train':'porter'}
function raLane(key){return freightLanes(state).find(l=>raLaneKey(l)===key)}
function raCounts(lanes){
  const n={all:lanes.length,train:0,porter:0,paused:0};
  for(const l of lanes)n[raService(l)]++;
  return n;
}
function raShown(lanes){
  return lanes.filter(l=>(raUi.filter==='all'||raService(l)===raUi.filter)&&
    (!raUi.station||raStationKey(l.from)===raUi.station||raStationKey(l.to)===raUi.station));
}
function raWagons(car){return car.wagons??1}
// Settlement exports carry their origin as a pill, so they read apart from
// town goods anywhere a cargo is listed.
function raOriginLine(k,text){
  const line=raEl('small','ra-origin'),site=exportOrigin(k);
  if(site)line.append(raEl('span','ra-tag remote',site.name),' ');
  line.append(text??(site?'Cash only · no town reputation':'Earns market reputation'));
  return line;
}
function raPay(k){return `$${exportValue(k,FREIGHT.load.car)} per ${FREIGHT.load.car}`}
function raReadyText(k,ready){
  const floor=state.reserves[k];
  if(floor===null)return 'All reserved · none for sale';
  const parts=[`${ready} ready`];
  if(floor)parts.push(`keeps ${floor}`);
  if(ready<FREIGHT.load.car)parts.push(`ships at ${FREIGHT.load.car}`);
  else parts.push(`worth $${exportValue(k,ready).toLocaleString()}`);
  return parts.join(' · ');
}
function raTrainNo(car){return state.cars.indexOf(car)+1}

function raOffers(){return state.shop?railOffers(state):[]}
function raOfferKey(o){return `${o.title}|${raSiteKey(o.site)}|${o.car?state.cars.indexOf(o.car):''}`}
function raOffer(key){return raOffers().find(o=>raOfferKey(o)===key)}
function raOfferText(o){
  switch(o.title){
    case 'Car +1':return ['New train','Engine with one wagon'];
    case 'Fleet':return ['Fleet upgrade',`Level ${state.fleetLevel+1} → ${state.fleetLevel+2} · +4 cargo per wagon · +65 speed`];
    case 'Wagon':return [`Wagon for train ${raTrainNo(o.car)}`,`+${wagonCapacity(state)} cargo`];
    case 'Rail':return o.site===depot?['Depot rail','Depot → every workshop and stall']:['Output rail',`${railStopName(o.site)} → depot`];
    case 'Fuel rail':return ['Fuel rail','Trains feed the furnace · replaces the stoker'];
    case 'Trade station':return ['Trade station','Add an export stop at the rail shop. No extra plot needed.'];
    case 'Loading platform':return [o.site.name,`Stage up to ${plantCap} ${goods[o.site.output]} outside the workshop`];
  }
  return [o.title,''];
}
function raOfferArt(o){
  switch(o.title){
    case 'Car +1':return gameArt('train');
    case 'Fleet':return gameArt('speed');
    case 'Wagon':return gameArt('cart');
    case 'Fuel rail':return siteArt(hearth);
  }
  return siteArt(o.site);
}
// The offer a lane needs before trains can serve it.
function raLaneOffer(lane,offers){
  if(raFuel(lane))return offers.find(o=>o.title==='Fuel rail');
  const rail=offers.filter(o=>o.title==='Rail');
  return rail.find(o=>o.site===depot&&lane.from[0]==='d')||rail.find(o=>lane.from[0]==='p'&&o.site===plots[+lane.from.slice(1)]);
}
function raBuy(offer){
  if(!offer){raUi.note='That purchase is no longer available.';return false}
  const [name]=raOfferText(offer);
  if(state.cash<offer.price){raUi.note=`${name} needs $${offer.price-state.cash} more.`;return false}
  if(!buyRail(state,offer)){raUi.note=`${name} is not available right now.`;return false}
  return true;
}
function raPurchased(note){
  railChanged();sound.play('upgrade');raUi.note=note;
}

function raTrip(car){
  const job=car.job;
  if(!job)return {kind:'idle',tag:'Idle',text:car.load?`Holding ${car.load} ${goods[car.cargo]}`:'Waiting for cargo',k:car.load?car.cargo:null};
  const k=car.load?car.cargo:job.k,to=raName(job.to);
  if(job.spill)return {kind:'spill',tag:'Returning',text:`Back to ${to}`,k};
  const from=job.from?raName(job.from):'';
  if(car.waiting)return {kind:'wait',tag:'Waiting',text:`${from} → ${to}`,k};
  if(car.load)return {kind:'haul',tag:'Delivering',text:`${from} → ${to}`,k};
  return {kind:'fetch',tag:'Collecting',text:`${from} → ${to}`,k};
}

// ── Shell ──────────────────────────────────────────────────────────────────
function railMenu(tab='overview',site=null){
  const station=tab==='routes'&&site?raSiteKey(site):null;
  Object.assign(raUi,{tab,note:'',station,lane:null,filter:'all',goods:'all'});
  dialog('Railway','');
  const root=raEl('div','ra');
  root.addEventListener('click',raClick);
  $('#list').append(root);
  raUi.root=root;
  raRender();
}
function raRender(scrollTop=modal.scrollTop){
  const root=raUi.root;
  if(!root?.isConnected)return;
  const active=document.activeElement,focus=root.contains(active)?active.dataset.focus:null;
  const lanes=freightLanes(state),offers=raOffers();
  $('#list > p').textContent=`$${state.cash.toLocaleString()} available · ${raUi.tab==='routes'?'Auto uses trains where connected. Bars set priority.':raUi.tab==='fleet'?'Add wagons with +. Each train serves one route at a time.':'Select a station to manage its routes.'}`;
  if(raUi.lane&&!lanes.some(l=>raLaneKey(l)===raUi.lane))raUi.lane=null;
  root.replaceChildren();
  raTabBar(root,lanes);
  const note=raEl('p','ra-note',raUi.note);
  note.setAttribute('role','status');note.hidden=!raUi.note;
  root.append(note);
  const panel=raEl('div','ra-panel');
  panel.setAttribute('role','tabpanel');
  root.append(panel);
  if(raUi.tab==='fleet')raFleet(panel,offers);
  else if(raUi.tab==='routes')raRoutes(panel,lanes,offers);
  else if(raUi.tab==='trade'){
    $('#list > p').textContent=`$${state.cash.toLocaleString()} available · Export surplus or add workshop storage.`;
    raTrade(panel,offers);
  }
  else raOverview(panel,lanes,offers);
  modal.scrollTop=scrollTop;
  if(focus){
    const target=[...root.querySelectorAll('button')].find(b=>b.dataset.focus===focus&&!b.disabled);
    if(target)target.focus({preventScroll:true});
    else modal.focus({preventScroll:true});
  }
}
function raTabBar(root,lanes){
  const bar=raEl('div','ra-tabs');
  bar.setAttribute('role','tablist');bar.setAttribute('aria-label','Railway sections');
  const busy=state.cars.filter(c=>c.job).length;
  const badges={overview:null,fleet:state.cars.length?`${busy}/${state.cars.length}`:null,routes:lanes.length||null};
  for(const [key,label,art] of raTabs){
    const badge=badges[key]!=null?raEl('span','ra-badge',String(badges[key])):'';
    raButton(bar,{act:'tab',key,className:'ra-tab',pressed:raUi.tab===key,role:'tab'},raArt(gameArt(art)),raEl('span','ra-tab-name',label),badge);
  }
  root.append(bar);
}
function raClick(e){
  const b=e.target.closest('button[data-act]');
  if(!b||b.disabled||!raUi.root.contains(b))return;
  const {act,key,value}=b.dataset;
  raActions[act]?.(key,value);
}
const raActions={
  tab(key){raUi.tab=key;raUi.note='';raRender(0)},
  export(key){
    const k=key===''?null:Number(key);
    if(!setExport(state,k))return;
    railChanged();
    const site=k===null?null:exportOrigin(k);
    raUi.note=k===null?'Exports stopped. Loaded trains finish delivery.':
      site?`Exporting ${site.name} ${goods[k]} from the depot at ${raPay(k)}. Cash only, no town reputation.`:
      `Exporting ${goods[k]} whenever a shipment is ready at ${raPay(k)}.`;
    raRender(0);
  },
  goods(key){
    if(!raGoodsFilters.some(([k])=>k===key))return;
    raUi.goods=key;raRender();
  },
  filter(key){
    const switching=raUi.tab!=='routes';
    if(switching)raUi.station=null;
    raUi.filter=key;raUi.tab='routes';
    raRender(switching?0:modal.scrollTop);
  },
  station(key){
    raUi.station=key||null;raUi.filter='all';raUi.note='';
    const switching=raUi.tab!=='routes';raUi.tab='routes';
    raRender(switching?0:modal.scrollTop);
  },
  lane(key){raUi.lane=raUi.lane===key?null:key;raRender()},
  mode(key,value){
    const lane=raLane(key);
    if(!lane||lane.mode===value)return;
    if(!setService(state,lane,value)){raUi.note='That service is not available for this route.';raRender();return}
    railChanged();
    raUi.note=`${goods[lane.k]} to ${raName(lane.to)}: ${raModes.find(m=>m[0]===value)[1]}.`;
    raRender();
  },
  prio(key,value){
    const lane=raLane(key);
    if(!lane)return;
    const level=value===''?null:Number(value);
    if(!setLanePriority(state,lane,level))return;
    railChanged();
    raUi.note=level===null?`${goods[lane.k]} to ${raName(lane.to)} uses the ${goods[lane.k]} default priority.`:`${goods[lane.k]} to ${raName(lane.to)}: ${raLevels[level]} priority.`;
    raRender();
  },
  'bulk-mode'(_,value){
    let changed=0;
    for(const lane of raShown(freightLanes(state)))
      if(!raFuel(lane)&&lane.mode!==value&&setService(state,lane,value))changed++;
    if(changed)railChanged();
    const name=raModes.find(m=>m[0]===value)[1];
    raUi.note=changed?`${changed} route${changed>1?'s':''} set to ${name}.`:`Every shown route is already ${name}.`;
    raRender();
  },
  'bulk-prio'(){
    let changed=0;
    for(const lane of raShown(freightLanes(state)))
      if(!raFuel(lane)&&setLanePriority(state,lane,null))changed++;
    if(changed)railChanged();
    raUi.note=changed?`${changed} route${changed>1?'s':''} use their cargo's default priority.`:'No routes to reset.';
    raRender();
  },
  buy(key){
    const offer=raOffer(key);
    if(raBuy(offer))raPurchased(`${raOfferText(offer)[0]} bought for $${offer.price}.`);
    raRender();
  },
  'bulk-wagons'(){
    let bought=0,spent=0;
    const order=raOffers().filter(o=>o.title==='Wagon').sort((a,b)=>a.price-b.price).map(o=>o.car);
    for(const car of order){
      const offer=raOffers().find(o=>o.title==='Wagon'&&o.car===car);
      if(offer&&state.cash>=offer.price&&buyRail(state,offer)){bought++;spent+=offer.price}
    }
    if(bought)raPurchased(`${bought} wagon${bought>1?'s':''} added for $${spent}.`);
    else raUi.note='Not enough cash for another wagon.';
    raRender();
  },
  'bulk-rail'(){
    let bought=0,spent=0;
    const order=raOffers().filter(o=>o.title==='Rail').sort((a,b)=>a.price-b.price).map(o=>o.site);
    for(const site of order){
      const offer=raOffers().find(o=>o.title==='Rail'&&o.site===site);
      if(offer&&state.cash>=offer.price&&buyRail(state,offer)){bought++;spent+=offer.price}
    }
    if(bought)raPurchased(`${bought} rail link${bought>1?'s':''} laid for $${spent}.`);
    else raUi.note='Not enough cash for another rail link.';
    raRender();
  },
  axis(key){
    if(state.railway.axis===key||!setRailAxis(state,key))return;
    railChanged();
    raUi.note=`Trunk now runs ${key==='vertical'?'north–south':'east–west'}.`;
    raRender();
  },
  tracks(){
    state.railway.showTracks=!state.railway.showTracks;
    railChanged();
    raUi.note=state.railway.showTracks?'Tracks are drawn on the map.':'Tracks are hidden on the map; trains still run.';
    raRender();
  },
  shop(){
    const tile=tiles.find(t=>t.site===carShop);
    if(!tile)return raRender();
    modal.close();go(tile);
  },
  build(){buildingMenu()},
  locate(key){
    const car=state.cars[Number(key)];
    if(!car)return;
    modal.close();camera.inspect(car.job?car:carShop);
  }
};

// ── Shared pieces ──────────────────────────────────────────────────────────
function raShopGuide(parent){
  const tile=tiles.find(t=>t.site===carShop);
  const card=raEl('div','ra-guide');
  card.append(raArt(siteArt(carShop),'ra-art ra-guide-art'));
  const copy=raCopy('Build the Rail shop',tile?
    `Trains, wagons and track are sold at the Rail shop. Porters carry every route until then.`:
    'Claim North 1 to open a lot for the Rail shop. Porters carry every route until then.');
  card.append(copy);
  if(tile){
    const b=raButton(copy,{act:'shop',className:'ra-cta',disabled:state.cash<tile.price},raArt(gameArt('build')),'Walk to the lot',raEl('span','ra-price',`$${tile.price}`));
    if(state.cash<tile.price)b.append(raEl('small',null,'Not enough cash yet'));
  }else raButton(copy,{act:'build',className:'ra-cta'},raArt(gameArt('build')),'Open Build');
  parent.append(card);
}
function raOfferCard(parent,offer,extra){
  const [name,detail]=raOfferText(offer),ok=state.cash>=offer.price;
  return raButton(parent,{act:'buy',key:raOfferKey(offer),className:'ra-offer',disabled:!ok},
    raArt(raOfferArt(offer)),raCopy(name,detail,extra,ok?'':'Not enough cash'),raEl('span','ra-price',`$${offer.price}`));
}
function raPrioGlyph(level){
  const bars=raEl('span','ra-bars');
  bars.setAttribute('aria-hidden','true');
  for(let i=0;i<3;i++)bars.append(raEl('i',i<=level?'on':''));
  return bars;
}
function raAxisGlyph(axis){
  // World north points up-right on the isometric map.
  const svg=raSvg('svg',{viewBox:'0 0 24 24',class:'ra-glyph','aria-hidden':'true'});
  const [a,b]=axis==='vertical'?[[20,5],[4,19]]:[[4,5],[20,19]];
  raSvg('path',{d:`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`,class:'bed'},svg);
  raSvg('path',{d:`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`,class:'rail'},svg);
  return svg;
}

// ── Schematic ──────────────────────────────────────────────────────────────
// Drawn in the same isometric projection as the world, so shapes match the map.
function raProject(p){return {x:(p.x-p.y)*raIso,y:(p.x+p.y)/2}}
// Keep station hit targets separate. If a marker has to move, draw a
// leader to the real platform rather than distorting the track itself.
function raMarkerLayout(box){
  const width=box.clientWidth,height=box.clientHeight;
  const gap=width<500?36:46,columns=Math.floor(width/gap),rows=Math.floor(height/gap);
  const free=[];
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
    if(i===columns-1&&!j)continue;
    free.push({x:(i+.5)/columns,y:(j+.5)/rows});
  }
  return (x,y)=>{
    let best=-1,nearest=Infinity;
    for(let i=0;i<free.length;i++){
      const d=((free[i].x-x)*width)**2+((free[i].y-y)*height)**2;
      if(d<nearest){best=i;nearest=d}
    }
    return best<0?{x,y}:free.splice(best,1)[0];
  };
}
addEventListener('resize',()=>{
  if(modal.open&&raUi.root?.isConnected&&raUi.tab==='overview')raRender();
});
function raMap(parent,{path,compact=false,ends=[]}={}){
  const net=railNetwork(state),box=raEl('div','ra-map'+(compact?' compact':''));
  parent.append(box);
  if(!net.segments.length){
    box.classList.add('empty');
    box.append(raArt(gameArt('train')),raEl('p',null,
      !state.shop?'No railway yet.':!state.cars.length?'Buy a train to start the line.':'No track yet. Lay a rail link below.'));
    return box;
  }
  const points=compact?path.map(raProject):net.segments.flatMap(s=>[raProject(s.a),raProject(s.b)]);
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const p of points){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y)}
  const pad=compact?Math.max(maxX-minX,maxY-minY,100)*.3:Math.max(maxX-minX,maxY-minY,240)*.12;
  minX-=pad;minY-=pad;
  let w=maxX-minX+pad,h=maxY-minY+pad;
  const dense=net.stops.length>6;
  const [lo,hi]=compact?[1.6,2.3]:[1.3,dense?1.55:2.3];
  if(w/h<lo){const nw=h*lo;minX-=(nw-w)/2;w=nw}
  else if(w/h>hi){const nh=w/hi;minY-=(nh-h)/2;h=nh}
  box.style.aspectRatio=`${w} / ${h}`;
  const svg=raSvg('svg',{viewBox:`${minX} ${minY} ${w} ${h}`,preserveAspectRatio:'none','aria-hidden':'true'},box);
  const d=net.segments.map(({a,b})=>{const p=raProject(a),q=raProject(b);return `M${p.x} ${p.y}L${q.x} ${q.y}`}).join('');
  raSvg('path',{d,class:'ra-bed'},svg);
  raSvg('path',{d,class:'ra-rail'},svg);
  if(path?.length>1){
    const line=path.map(raProject).map(p=>`${p.x},${p.y}`).join(' ');
    raSvg('polyline',{points:line,class:'ra-hl'},svg);
    raSvg('polyline',{points:line,class:'ra-hl-dash'},svg);
  }
  const u=w/100;
  for(const j of net.junctions){const p=raProject(j);raSvg('circle',{cx:p.x,cy:p.y,r:u*.8,class:'ra-junction'},svg)}
  const arrange=!compact&&(dense||box.clientWidth<500)?raMarkerLayout(box):null;
  if(arrange)box.classList.add('dense');
  for(const stop of net.stops){
    const p=raProject(stop),key=raSiteKey(stop.site),name=railStopName(stop.site);
    if(compact&&!ends.includes(key))continue;
    const x=(p.x-minX)/w,y=(p.y-minY)/h;
    const pos=arrange?arrange(x,y):{x,y};
    if(arrange){
      raSvg('line',{x1:p.x,y1:p.y,x2:minX+pos.x*w,y2:minY+pos.y*h,class:'ra-leader'},svg);
      raSvg('circle',{cx:p.x,cy:p.y,r:u*.6,class:'ra-anchor'},svg);
    }
    const picture=stop.site.queue?icon(stop.site.k):raSiteArt(stop.site);
    const content=[raArt(picture,'ra-stop-art'),raEl('span','ra-stop-name',key==='s'?'Yard':name)];
    const marker=key==='s'?raEl('span','ra-stop yard'):raButton(box,{act:'station',key,className:'ra-stop',label:`${name}: show routes`});
    if(key==='s'){marker.append(...content);marker.title=name;box.append(marker)}
    else marker.append(...content);
    if(ends.includes(key)||raUi.station===key)marker.classList.add('on');
    marker.style.left=`${pos.x*100}%`;marker.style.top=`${pos.y*100}%`;
  }
  if(compact)return box;
  raDrawTrains(raSvg('g',{class:'ra-trains'},svg),u);
  const compass=raEl('span','ra-compass','N');
  compass.title='North';compass.setAttribute('aria-hidden','true');
  box.append(compass);
  return box;
}
function raDrawTrains(layer,u){
  state.cars.forEach((car,i)=>{
    if(!car.job||car.waiting)return;
    const engine=raProject(car),wagons=trainParts(state,car).map(p=>({...raProject(p),load:p.load}));
    const train=raSvg('g',{class:'ra-train'+(car.job?' busy':'')},layer);
    if(wagons.length)raSvg('polyline',{points:[engine,...wagons].map(p=>`${p.x},${p.y}`).join(' '),class:'ra-coupler'},train);
    for(const w of wagons)raSvg('circle',{cx:w.x,cy:w.y,r:u*1.05,class:w.load?'ra-wagon full':'ra-wagon'},train);
    raSvg('circle',{cx:engine.x,cy:engine.y,r:u*1.8,class:'ra-engine'},train);
    raSvg('text',{x:engine.x,y:engine.y,'font-size':u*2.1,class:'ra-num'},train).textContent=String(i+1);
  });
}

// ── Overview ───────────────────────────────────────────────────────────────
function raOverview(panel,lanes,offers){
  if(!state.shop)raShopGuide(panel);
  raStats(panel,lanes);
  if(state.shop){
    if(!state.cars.length)raOfferCard(panel,offers.find(o=>o.title==='Car +1'));
    else{raMap(panel);raMapTools(panel)}
  }
  raStations(panel,lanes,offers);
}
function raTrade(panel,offers){
  if(!state.shop)return raShopGuide(panel);
  if(!state.cars.length)return raOfferCard(panel,offers.find(o=>o.title==='Car +1'),'A train unlocks platforms and station trade.');
  const station=state.railway.station;
  const trade=raSection(panel,'Trade station',station?`${station.shipped} shipped · $${station.earned.toLocaleString()} earned`:'At the rail shop');
  trade.append(raEl('p','ra-hint',`Choose one resource to export automatically. Prices include a 10% station bonus. Trains pick up at least ${FREIGHT.load.car} unreserved units from the depot. Town goods earn market reputation; settlement goods pay cash only.`));
  if(!station){
    const order=offers.find(o=>o.title==='Trade station'||o.title==='Rail'&&o.site===depot);
    raOfferCard(trade,order,state.depot.rail?'':'Connect the depot to unlock station trade.');
  }else raExports(trade,station);
  const platforms=raSection(panel,'Loading platforms');
  platforms.append(raEl('p','ra-hint',`Free up workshop space between pickups. Each platform holds ${plantCap} finished items and requires an output rail.`));
  const grid=raEl('div','ra-grid');
  platforms.append(grid);
  for(const site of plots){
    const p=state.plants[site.plant];
    if(!p)continue;
    if(p.platform){
      const card=raEl('div','ra-offer done');
      card.append(raArt(siteArt(site)),raCopy(site.name,`${stagedOutput(p)}/${plantCap} ${goods[site.output]} waiting`));
      grid.append(card);
    }else raOfferCard(grid,offers.find(o=>o.site===site),p.rail?`${p.output} ready now`:'Connect first to unlock a platform');
  }
  if(!grid.childElementCount)platforms.append(raEl('p','ra-hint','Build a workshop first.'));
}
// One card for the current export, then every other open resource grouped by
// origin: town goods first, then each settlement in roster order. Filter chips
// appear once settlement goods join the list, so a long list stays scannable.
function raExports(trade,station){
  const k=station.k;
  if(k!==null){
    const train=state.cars.find(c=>c.job?.to==='s'&&c.job.k===k);
    const status=train?.load?`${train.load} on the way · $${exportValue(k,train.load)} on arrival`:station.mode==='paused'?'Paused in Routes':train?'Train collecting cargo':raReadyText(k,exportReady(state,k));
    raButton(trade,{act:'export',className:'ra-offer'+(exportOrigin(k)?' ra-remote':''),label:`Stop exporting ${goods[k]}`},raArt(icon(k)),
      raCopy(`Stop exporting ${goods[k]}`,status,raOriginLine(k),`${state.sales[k].toLocaleString()} sold all-time · loaded trains finish delivery`),
      raEl('span','ra-price',raPay(k)));
    raButton(trade,{act:'station',key:'s',className:'ra-chip'},'Manage export route');
  }
  const choices=[];
  for(const i of goods.keys())if(i!==k&&resourceOpen(state,i))choices.push({k:i,ready:exportReady(state,i),site:exportOrigin(i)});
  if(!choices.length)return;
  const remote=choices.filter(c=>c.site).length;
  const counts={all:choices.length,ready:choices.filter(c=>c.ready>=FREIGHT.load.car).length,town:choices.length-remote,settlement:remote};
  if(!remote&&raUi.goods==='settlement')raUi.goods='all';
  if(remote){
    const chips=raEl('div','ra-chips');
    chips.setAttribute('role','group');chips.setAttribute('aria-label','Filter exports');
    for(const [key,label] of raGoodsFilters)
      raButton(chips,{act:'goods',key,className:'ra-chip',pressed:raUi.goods===key},label,raEl('span','ra-chip-n',String(counts[key])));
    trade.append(chips);
  }
  const shown=choices.filter(c=>raUi.goods==='ready'?c.ready>=FREIGHT.load.car:raUi.goods==='town'?!c.site:raUi.goods==='settlement'?!!c.site:true);
  if(!shown.length){
    trade.append(raEl('p','ra-hint',raUi.goods==='ready'?`No resource has ${FREIGHT.load.car} unreserved units in the depot yet.`:'Nothing to export here yet.'));
    return;
  }
  const groups=new Map();
  for(const c of shown){
    if(!groups.has(c.site))groups.set(c.site,[]);
    groups.get(c.site).push(c);
  }
  const verb=k===null?'Export':'Switch to';
  for(const [site,group] of groups){
    // Without settlement goods the town list needs no extra heading.
    const holder=remote?raSection(trade,site?site.name:'Town goods',site?'Cash only · no town reputation':'Earns market reputation'):trade;
    const grid=raEl('div','ra-grid');
    holder.append(grid);
    for(const {k:i,ready} of group){
      const ok=ready>=FREIGHT.load.car;
      raButton(grid,{act:'export',key:String(i),className:'ra-offer'+(site?' ra-remote':'')+(ok?'':' ra-short'),
        label:`${verb} ${site?site.name+' ':''}${goods[i]}: ${raReadyText(i,ready)}, ${raPay(i)}`},
        raArt(icon(i)),raCopy(`${verb} ${goods[i]}`,raReadyText(i,ready)),raEl('span','ra-price',raPay(i)));
    }
  }
}
function raStats(parent,lanes){
  const cars=state.cars,busy=cars.filter(c=>c.job).length;
  const wagons=cars.reduce((n,c)=>n+raWagons(c),0),capacity=cars.reduce((n,c)=>n+trainCapacity(state,c),0);
  const load=cars.reduce((n,c)=>n+c.load,0),counts=raCounts(lanes);
  const row=raEl('div','ra-stats');
  const stat=(parent,art,value,label)=>{
    const tile=raEl('div','ra-stat');
    tile.append(raArt(art),raCopy(value,label));
    parent.append(tile);
  };
  if(state.shop){
    stat(row,gameArt('train'),`${busy}/${cars.length}`,'trains working');
    stat(row,gameArt('cart'),`${load}/${capacity}`,`aboard · ${wagons} wagon${wagons===1?'':'s'}`);
  }
  for(const key of ['train','porter','paused']){
    const b=raButton(row,{act:'filter',key,className:`ra-stat ra-svc ${key}`,label:`Show ${raServices[key].toLowerCase()} routes`},
      raEl('span','ra-dot'),raCopy(String(counts[key]),key==='paused'?'paused':`by ${raServices[key].toLowerCase()}`));
    if(!counts[key])b.classList.add('zero');
  }
  parent.append(row);
}
function raMapTools(parent){
  const tools=raEl('div','ra-tools');
  const axis=raEl('div','ra-seg');
  axis.setAttribute('role','group');axis.setAttribute('aria-label','Trunk direction');
  axis.append(raEl('span','ra-seg-label','Trunk'));
  for(const [key,label] of [['vertical','North–south'],['horizontal','East–west']])
    raButton(axis,{act:'axis',key,pressed:state.railway.axis===key},raAxisGlyph(key),raEl('span',null,label));
  const shown=!!state.railway.showTracks;
  const toggle=raButton(tools,{act:'tracks',className:'ra-toggle',pressed:shown},raEl('span','ra-knob'),raEl('span',null,'Tracks on map'));
  toggle.title=shown?'Hide tracks on the world map':'Draw tracks on the world map';
  tools.prepend(axis);
  parent.append(tools);
}
function raStations(parent,lanes,offers){
  const net=railNetwork(state),entries=new Map();
  // Owning a train always lays yard↔depot track; only connected lanes count as goods links.
  const served=new Set();
  for(const l of lanes)if(l.connected)served.add(raStationKey(l.from)).add(raStationKey(l.to));
  for(const stop of net.stops){
    const key=raSiteKey(stop.site);
    entries.set(key,{site:stop.site,linked:served.has(key),track:true});
  }
  const order=['d','h'];
  for(const o of offers)if(o.title==='Rail'||o.title==='Fuel rail'){
    const key=raSiteKey(o.site),entry=entries.get(key)??{site:o.site,linked:false,track:false};
    entry.offer=o;entries.set(key,entry);
  }
  if(!entries.size)return;
  const rank=key=>{const i=order.indexOf(key);return i>=0?i:key==='s'?99:key[0]==='p'?10+ +key.slice(1):50+ +key.slice(1)};
  const keys=[...entries.keys()].sort((a,b)=>rank(a)-rank(b));
  const linked=keys.filter(k=>entries.get(k).linked&&k!=='s').length;
  const section=raSection(parent,'Stations',`${linked} on the line`);
  const rails=offers.filter(o=>o.title==='Rail');
  if(rails.length>1){
    const total=rails.reduce((n,o)=>n+o.price,0),cheapest=Math.min(...rails.map(o=>o.price));
    raButton(section,{act:'bulk-rail',className:'ra-bulk-buy',disabled:state.cash<cheapest},
      raArt(gameArt('road')),raCopy(`Link all ${rails.length}`,state.cash>=total?'Buys every rail link':'Buys what cash allows, cheapest first'),raEl('span','ra-price',`$${total}`));
  }
  const grid=raEl('div','ra-grid');
  section.append(grid);
  const exported=state.railway.station?.k??null;
  for(const key of keys){
    const {site,linked,track,offer}=entries.get(key),name=railStopName(site);
    const card=raEl('div','ra-station'+(linked?' linked':''));
    const touching=lanes.filter(l=>raStationKey(l.from)===key||raStationKey(l.to)===key);
    const byTrain=touching.filter(l=>raService(l)==='train').length;
    const status=raEl('small','ra-state',key==='s'?(state.railway.station?exported===null?'Trade station · no export':`Exports ${goods[exported]}`:'Train yard'):linked?'On the line':track?'Yard track only':'No track');
    const detail=key==='s'?`${state.cars.length} train${state.cars.length===1?'':'s'} based here`:touching.length?`${touching.length} route${touching.length===1?'':'s'} · ${byTrain} by train`:'No routes yet';
    const content=[raArt(raSiteArt(site)),raCopy(name,status,detail)];
    if(key==='s')raButton(card,{act:'tab',key:'trade',className:'ra-station-main',label:'Manage trade station'},...content);
    else if(!touching.length){
      const main=raEl('div','ra-station-main');main.append(...content);card.append(main);
    }else raButton(card,{act:'station',key,className:'ra-station-main',label:`${name}: show routes`},...content);
    if(offer){
      const [title,what]=raOfferText(offer),ok=state.cash>=offer.price;
      const b=raButton(card,{act:'buy',key:raOfferKey(offer),className:'ra-buy',disabled:!ok,label:`${title}: ${what} for $${offer.price}`},
        raEl('span',null,title),raEl('span','ra-price',`$${offer.price}`));
      b.title=what;
    }
    grid.append(card);
  }
}

// ── Fleet ──────────────────────────────────────────────────────────────────
function raFleet(panel,offers){
  if(!state.shop){raShopGuide(panel);return}
  const shopSection=raSection(panel,'Rail shop',`Wagons carry ${wagonCapacity(state)} each`);
  const grid=raEl('div','ra-grid offers');
  shopSection.append(grid);
  const engine=offers.find(o=>o.title==='Car +1'),fleet=offers.find(o=>o.title==='Fleet');
  if(engine)raOfferCard(grid,engine);
  if(fleet)raOfferCard(grid,fleet);
  else if(state.cars.length){
    const done=raEl('div','ra-offer done');
    done.append(raArt(gameArt('speed')),raCopy('Fleet fully upgraded',`Level ${state.fleetLevel+1} · ${wagonCapacity(state)} per wagon`));
    grid.append(done);
  }
  const wagons=offers.filter(o=>o.title==='Wagon');
  if(wagons.length>1){
    const total=wagons.reduce((n,o)=>n+o.price,0),cheapest=Math.min(...wagons.map(o=>o.price));
    raButton(grid,{act:'bulk-wagons',className:'ra-offer bulk',disabled:state.cash<cheapest},raArt(gameArt('cart')),
      raCopy('Wagon for every train',`${wagons.length} trains · +${wagonCapacity(state)} cargo each`,state.cash>=total?'':state.cash>=cheapest?'Buys what cash allows':'Not enough cash'),
      raEl('span','ra-price',`$${total}`));
  }
  if(!state.cars.length){
    const empty=raEl('div','ra-empty');
    empty.append(raArt(gameArt('train')),raEl('p',null,'No trains yet. A new train comes with one wagon; add up to four.'));
    panel.append(empty);
    return;
  }
  const working=state.cars.filter(c=>c.job),idle=state.cars.filter(c=>!c.job);
  for(const [title,cars] of [['Working',working],['Idle',idle]]){
    if(!cars.length)continue;
    const section=raSection(panel,title,String(cars.length));
    const list=raEl('div','ra-trains-list');
    section.append(list);
    for(const car of cars)raTrainCard(list,car,offers);
  }
}
function raTrainCard(parent,car,offers){
  const i=state.cars.indexOf(car),trip=raTrip(car),capacity=trainCapacity(state,car),per=wagonCapacity(state);
  const card=raEl('article',`ra-train-card ${trip.kind}`);
  const head=raEl('div','ra-train-head');
  const tag=raEl('span',`ra-tag ${trip.kind}`,trip.tag);
  const title=raEl('div','ra-train-title');
  title.append(raEl('strong',null,`Train ${i+1}`),tag);
  const route=raEl('div','ra-trip');
  if(trip.k!=null)route.append(raArt(icon(trip.k),'ra-cargo'));
  route.append(raEl('span',null,trip.text));
  const copy=raEl('div','ra-train-copy');
  copy.append(title,route);
  head.append(raArt(gameArt('train'),'ra-art ra-engine-art'),copy);
  raButton(head,{act:'locate',key:String(i),className:'ra-icon-btn',label:`Show train ${i+1} on the map`},raArt(gameArt('map')));
  card.append(head);
  const meter=raEl('div','ra-meter');
  const bar=raEl('div','ra-bar'),fill=raEl('span');
  fill.style.width=`${Math.min(100,car.load/capacity*100)}%`;
  bar.append(fill);
  bar.setAttribute('role','img');bar.setAttribute('aria-label',`${car.load} of ${capacity} loaded`);
  meter.append(bar,raEl('span','ra-meter-n',`${car.load}/${capacity}`));
  card.append(meter);
  const strip=raEl('div','ra-wagons');
  strip.setAttribute('aria-label','Wagons');
  const count=raWagons(car);
  const offer=offers.find(o=>o.title==='Wagon'&&o.car===car);
  for(let w=0;w<maxWagons;w++){
    if(w<count){
      const part={load:wagonLoad(state,car,w),cargo:car.cargo},slot=raEl('div','ra-wagon-slot'+(part.load?' full':''));
      const gauge=raEl('span','ra-gauge'),level=raEl('span');
      level.style.height=`${Math.min(100,part.load/per*100)}%`;
      gauge.append(level);
      slot.append(raArt(gameArt('cart'),'ra-wagon-art'),gauge);
      const label=raEl('span','ra-wagon-n');
      if(part.load&&part.cargo!=null)label.append(raArt(icon(part.cargo),'ra-cargo'));
      label.append(`${part.load}/${per}`);
      slot.append(label);
      slot.title=`Wagon ${w+1}: ${part.load}/${per}${part.load&&part.cargo!=null?' '+goods[part.cargo]:''}`;
      strip.append(slot);
    }else if(w===count&&offer){
      const ok=state.cash>=offer.price;
      raButton(strip,{act:'buy',key:raOfferKey(offer),className:'ra-wagon-slot add',disabled:!ok,label:`Add a wagon to train ${i+1} for $${offer.price}`},
        raEl('span','ra-plus','+'),raEl('span','ra-price',`$${offer.price}`));
    }else strip.append(raEl('div','ra-wagon-slot empty'));
  }
  card.append(strip);
  parent.append(card);
}

// ── Routes ─────────────────────────────────────────────────────────────────
function raRoutes(panel,lanes,offers){
  if(!lanes.length){
    const empty=raEl('div','ra-empty');
    empty.append(raArt(gameArt('road')),raEl('p',null,'No freight routes yet. Routes appear when a workshop or stall opens.'));
    panel.append(empty);
    return;
  }
  const counts=raCounts(lanes);
  const chips=raEl('div','ra-chips');
  chips.setAttribute('role','group');chips.setAttribute('aria-label','Filter routes');
  for(const key of ['all','train','porter','paused'])
    raButton(chips,{act:'filter',key,className:`ra-chip ${key}`,pressed:raUi.filter===key},
      key==='all'?'':raEl('span','ra-dot'),key==='all'?'All':raServices[key],raEl('span','ra-chip-n',String(counts[key])));
  if(raUi.station){
    const site=raStationSite(raUi.station);
    raButton(chips,{act:'station',key:'',className:'ra-chip station',pressed:true,label:'Show routes at every station'},
      raArt(raSiteArt(site),'ra-chip-art'),railStopName(site),raEl('span','ra-x','×'));
  }
  panel.append(chips);
  const shown=raShown(lanes),bulkable=shown.filter(l=>!raFuel(l));
  if(bulkable.length>1){
    const bulk=raEl('div','ra-bulk');
    bulk.append(raEl('span','ra-seg-label',`All ${bulkable.length} shown`));
    for(const [mode,label,hint] of raModes){
      const b=raButton(bulk,{act:'bulk-mode',value:mode,className:'ra-chip',disabled:bulkable.every(l=>l.mode===mode)},label);
      b.title=hint;
    }
    raButton(bulk,{act:'bulk-prio',className:'ra-chip',label:'Use each cargo\'s default priority'},raPrioGlyph(1),'Default');
    panel.append(bulk);
  }
  if(!shown.length){
    panel.append(raEl('p','ra-hint','No routes match this filter.'));
    return;
  }
  const groups=new Map();
  for(const lane of shown){
    const key=raStationKey(lane.from);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(lane);
  }
  for(const [key,group] of groups){
    const site=raStationSite(key),n=raCounts(group);
    const section=raEl('section','ra-group');
    const head=raEl('h3','ra-group-head');
    head.append(raArt(raSiteArt(site),'ra-group-art'),raEl('span','ra-group-name',`From ${railStopName(site)}`));
    const tally=raEl('span','ra-tally');
    for(const s of ['train','porter','paused'])if(n[s]){
      const t=raEl('span',`ra-tally-n ${s}`,String(n[s]));
      t.title=`${n[s]} ${raServices[s].toLowerCase()}`;tally.append(t);
    }
    head.append(tally);
    section.append(head);
    for(const lane of group)raRouteRow(section,lane,offers);
    panel.append(section);
  }
}
function raRouteRow(parent,lane,offers){
  const key=raLaneKey(lane),fuel=raFuel(lane),service=raService(lane),selected=raUi.lane===key;
  const row=raEl('div',`ra-route ${service}${selected?' sel':''}${fuel?' fuel':''}`);
  const status=service==='train'?'By train':service==='paused'?'Paused':
    lane.mode==='auto'?'Porters · no track yet':lane.connected?'Porters · track unused':'Porters';
  const to=raName(lane.to),origin=lane.to==='s'?exportOrigin(lane.k):null;
  if(origin)row.classList.add('remote');
  raButton(row,{act:'lane',key,className:'ra-route-main',pressed:selected,label:`${origin?origin.name+' ':''}${goods[lane.k]} to ${to}: ${status}. ${selected?'Hide':'Show'} details`},
    raArt(icon(lane.k),'ra-cargo'),raCopy(`→ ${to}`,raEl('small',`ra-status ${service}`,status),lane.to==='s'?raOriginLine(lane.k,`${raPay(lane.k)}${origin?' · cash only':''}`):null));
  const modes=raEl('div','ra-seg ra-modes');
  modes.setAttribute('role','group');modes.setAttribute('aria-label','Service');
  for(const [mode,label,hint] of raModes){
    if((fuel||lane.to==='s')&&mode==='porter')continue;
    const b=raButton(modes,{act:'mode',key,value:mode,className:mode,pressed:lane.mode===mode},label);
    b.title=fuel&&mode==='auto'?'Trains keep the furnace fed':hint;
  }
  row.append(modes);
  if(fuel){
    const top=raEl('span','ra-top');
    top.append(raArt(gameArt('flame'),'ra-top-art'),'Top');
    top.title='Furnace fuel always goes first';
    row.append(top);
  }else{
    const level=lanePriority(state,lane);
    const prio=raEl('div','ra-seg ra-prio');
    prio.setAttribute('role','group');prio.setAttribute('aria-label','Priority');
    for(let lv=0;lv<3;lv++)raButton(prio,{act:'prio',key,value:String(lv),pressed:level===lv,label:`${raLevels[lv]} priority`},raPrioGlyph(lv));
    row.append(prio);
  }
  if(selected)row.append(raRouteDetail(lane,offers));
  parent.append(row);
}
function raRouteDetail(lane,offers){
  const more=raEl('div','ra-route-more'),fuel=raFuel(lane);
  const from=raName(lane.from),to=raName(lane.to);
  if(lane.connected){
    raMap(more,{path:railPath(state,lane.from,lane.to),compact:true,ends:[raStationKey(lane.from),raStationKey(lane.to)]});
    more.append(raEl('p','ra-hint',lane.mode==='porter'?`Track links ${from} and ${to}; porters carry it while set to Porter.`:
      lane.mode==='paused'?'Paused. Loads already aboard still finish their trip.':`Trains carry ${goods[lane.k]} from ${from} to ${to}.`));
    if(lane.to==='s')more.append(raEl('p','ra-hint',`Each shipment pays ${raPay(lane.k)} on arrival${exportOrigin(lane.k)?'. Settlement goods earn no town reputation':' and earns market reputation'}. Reserves stay in the depot.`));
  }else{
    more.append(raEl('p','ra-hint',`No track between ${from} and ${to}. ${lane.mode==='paused'?'Paused.':'Porters carry it.'}`));
    const offer=raLaneOffer(lane,offers);
    if(offer)raOfferCard(more,offer,'Lets trains serve this route');
    else if(!state.shop)more.append(raEl('p','ra-hint','Build the Rail shop to buy track.'));
  }
  if(!fuel)raButton(more,{act:'prio',key:raLaneKey(lane),value:'',className:'ra-chip'},raPrioGlyph(lanePriority(state,lane)),`Use the ${goods[lane.k]} default priority`);
  return more;
}
