const travelHud=$('#travelHud'),homeCanvasLabel=canvas.getAttribute('aria-label');
function settlementArt(site){
  return picture(site,()=>mineArt(remoteWorks[site.chains[0][0]].mine,true),210,180,125);
}
function destinationArt(site){
  if(!trailReached(state,site))return gameArt('map');
  return site instanceof Landmark?ruinsPicture(site):settlementArt(site);
}
function regionChart(root){
  const chart=inNode('div','region-chart',`<svg viewBox="0 0 360 360" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#c4dfdf" d="M0 0H360V360H0Z"/>
    <path fill="#e5f1ef" stroke="#b4cfd0" stroke-width="5" d="M0 42Q70 58 66 100T156 88T307 58L360 43V287Q320 316 286 292T155 300T0 233Z"/>
    <path fill="none" stroke="#89bece" stroke-width="12" d="M256 -5Q146 101 238 165T199 267T132 370"/>
    <path fill="none" stroke="#f6ffff" stroke-width="3" d="M256 -5Q146 101 238 165T199 267T132 370"/>
    <path fill="none" stroke="#496879" stroke-width="3" stroke-dasharray="3 6" stroke-linecap="round" d="M60 60L300 300M60 300L300 60M180 60V300M60 180H300"/>
  </svg>`);
  root.append(chart);
  const positions=[2,3,6,9,8,7,4,1];
  for(const site of trailSites.slice().sort((a,b)=>trailProgress(state,a).bearing.index-trailProgress(state,b).bearing.index)){
    const t=trailProgress(state,site),known=trailReached(state,site);
    const i=t.bearing.index,cell=positions[i]-1;
    const here=state.visiting===site||state.visiting?.site===site;
    const art=known?destinationArt(site):t.camps.length===3?gameArt('pine'):icon(2);
    const status=here?'Here':t.replay?`Survey ${t.replay.leg+1}/${t.camps.length}`:t.salvageReady?'Salvage ready':known?site instanceof Landmark?'Ruins':branchLinked(state,site)?'Rail linked':'Settlement':`${t.completed}/${t.camps.length} camps`;
    const b=inButton(chart,`${art}<strong>${trailName(state,site)}</strong><small>${status}</small>`,()=>trailAtlas(site),true,t.bearing.name);
    b.style.gridArea=`${1+Math.floor(cell/3)} / ${1+cell%3}`;
    if(known)b.classList.add('charted');
    if(here)b.classList.add('current');
  }
  chart.append(inNode('div','chart-home',`${siteArt(hearth)}Frostpost`));
}
function settlementMenu(){
  const ready=state.cars.length&&state.depot.rail;
  const found=trailSites.filter(site=>trailReached(state,site)).length;
  const root=inView('Travel',state.trailLodge?`${found}/8 charted · Two trails lead to settlements. Explore the rest for salvage. Select a bearing to plan your trip.`:`$${state.cash.toLocaleString()} · Build the expedition lodge to explore eight unknown destinations.`);
  if(state.visiting)inButton(root,`${siteArt(hearth)}<span class="in-copy">Frostpost<small>Return to town · Market, trains and crew</small></span>`,()=>travelTo(null),true,'home');
  else if(!ready)inButton(root,`${gameArt('train')}<span class="in-copy">Connect Frostpost<small>Build the rail shop, buy a train and connect the depot rail first.</small></span>`,()=>railMenu());
  if(ready&&!state.trailLodge)inButton(root,`${siteArt(carShop)}<span class="in-copy">Build expedition lodge · $65<small>Add a sled yard to the rail shop and open the region map.</small></span>`,()=>{
    if(buildTrailLodge(state)){save();sound.play('upgrade');settlementMenu()}
  },state.cash>=65,'lodge');
  if(state.trailLodge)regionChart(root);
  if(landmarks.some(site=>trailReached(state,site)))inButton(root,`${gameArt('map')}<span class="in-copy">Ruins journal<small>Discoveries, hidden caches and next finds</small></span>`,ruinsJournal);
}
function travelTo(site,retreat=''){
  if(site&&!(site instanceof TrailCamp?canVisitTrail(state,site):trailReached(state,site)))return;
  modal.close();release();selected=destination=standing=null;armed=false;hold=0;
  hero.moving=false;hero.work=0;effects.length=0;
  const name=site instanceof TrailCamp?site.title(state):site?.name??'Frostpost';
  document.body.classList.add('away','sledding');travelHud.hidden=false;
  travelHud.innerHTML=`<div class="sled-heading"><small>Traveling to</small>${name}</div><button id="skipJourney">Skip ›</button>`;
  const skip=()=>{
    arriveAt(site);
    if(retreat)dialog('Back in Frostpost',`${retreat} Your sled and checkpoints are safe. Restock in Travel before setting out again.`,gameArt('map'));
  };
  $('#skipJourney').onclick=skip;
  canvas.focus({preventScroll:true});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return skip();
  let progress=0;
  expedition={journey:true,skip,step(dt){progress+=dt/2.7},draw(){
    if(progress>=1)return skip();
    ctx.save();ctx.resetTransform();
    try{drawJourney(canvas,progress,name)}finally{ctx.restore()}
  }};
}
function arriveAt(site){
  release();camera.reset();destination=selected=null;
  document.body.classList.remove('sledding');document.body.classList.toggle('away',!!site);
  travelHud.hidden=!site;travelHud.replaceChildren();
  if(!site)for(const t of state.trails)t.warmth=t.food=100;
  state.visiting=site;
  canvas.setAttribute('aria-label',site?`${site instanceof TrailCamp?site.title(state):site.name}. Use WASD, arrows or drag to walk. Tap a site or press Space nearby.`:homeCanvasLabel);
  canvas.focus({preventScroll:true});
  expedition=site instanceof TrailCamp?visitTrail(site):site instanceof Landmark?visitRuins(site):site?visitSettlement(site):null;
  if(!site){refreshTiles();resetTrails()}
  save();
}
function branchArt(k){
  const work=remoteWorks[k];
  return picture(work,()=>work.mine===null?industrialWorkshop(k):mineArt(work.mine,true),208,180,126);
}
function visitSettlement(site){
  const player={...branchStart,moving:false,face:1,phase:0,mining:null};
  const linked=branchLinked(state,site);
  const tile=(id,art,label)=>`<button id="${id}">${art}<span>${label}</span></button>`;
  travelHud.innerHTML=`<div class="branch-top"><output id="branchCash"></output><div class="branch-name">${site.name}<small id="branchTime"></small></div>${tile('branchTravel',gameArt('map'),'Travel')}</div>
    <div class="branch-bottom"><button id="branchHint"></button><div class="branch-bar">${tile('branchDepot',siteArt(depot),'Depot')}${tile('branchBuild',gameArt('build'),'Build')}${tile('branchExpand',gameArt('gate'),'Expand')}${tile('branchHome',siteArt(hearth),'Frostpost')}</div></div>`;
  const cash=$('#branchCash'),time=$('#branchTime'),hint=$('#branchHint'),expand=$('#branchExpand');
  $('#branchTravel').onclick=settlementMenu;
  $('#branchHome').onclick=()=>travelTo(null);
  $('#branchDepot').onclick=()=>visit(branchYard);
  $('#branchBuild').onclick=buildList;
  expand.onclick=()=>linked?visit(site.fronts[site.post(state).district]):trailRailMenu(site);
  hint.onclick=interact;
  let nextUpdate=0,lastDraw=-Infinity,notice='',until=0,manage=null;
  function notify(message){notice=message;until=elapsed+2;nextUpdate=0}
  function visit(point,inspect=false){
    release();camera.follow();destination=point;manage=inspect?point:null;canvas.focus({preventScroll:true});
    until=0;nextUpdate=0;
  }
  function near(){
    const post=site.post(state),front=linked&&post&&site.fronts[post.district];
    if(front&&distance(player,front)<58)return front;
    if(post)for(const p of branchGroves)if(post[p.resource?'bears':'trees']&&distance(p,player)<48)return p;
    return site.plots.find(p=>(p===branchYard||post&&p.district<=post.district)&&distance(p,player)<70);
  }
  function interact(){
    const point=near();
    const post=site.post(state);
    if(point?.k>=0&&post.pack[point.k]===packCap(state))return visit(branchYard);
    if(point)use(point,true);
    else if(!site.post(state))visit(branchYard);
    else buildList();
  }
  function tap(p){
    const post=site.post(state);
    visit(settlementMap.hit(site,post,p)??branchBounds(post,unproject(p.x,p.y)));
  }
  function buildList(){
    const post=site.post(state);
    if(!post)return visit(branchYard);
    dialog(site.name,`Choose a site to walk there. ${post.district}/2 districts claimed · $${state.cash.toLocaleString()}`);
    const front=site.fronts[post.district];
    if(!linked)option('Connect railway','Unlock miners, workshops and freight',true,()=>trailRailMenu(site),gameArt('train'));
    else if(front)option(`Expand · ${front.claim.name}`,`${post.cleared}/${front.claim.rocks} rocks cleared · $${front.claim.price}`,true,()=>visit(front),gameArt('gate'));
    for(const point of site.plots){
      const k=point.k;
      if(k===-1)continue;
      const work=remoteWorks[k],open=point.district<=post.district;
      const status=!linked?(open?'Mine by hand':'Connect railway'):!open?`Claim ${branchClaims[point.district-1].name}`:!post.built[k]?`Build · $${work.price}`:work.mine!==null?post.auto[k]?'Miner working':'Mine or hire crew':'Manage workshop';
      option(work.name,`${status} · ${icon(k)} ${post.stock[k]}/${localCapacity}`,open,()=>visit(point,true),branchArt(k));
    }
    option('Freight depot',post.localTrade?'Local sales':`${post.delivered} delivered to Frostpost`,true,()=>visit(branchYard),siteArt(depot));
  }
  function freightMenu(post){
    const t=post.train;
    const loadable=site.products.some(k=>remoteSurplus(state,post,k)&&freightFree(state,'d'+k)>0);
    const status=t?`${t.count} ${goods[t.k]} · ${t.left?`${Math.ceil(t.left)}s to arrival`:'Depot full'}`:loadable?'Ready to load':'Waiting for goods or depot space';
    dialog('Freight depot',`${status} · ${post.delivered} delivered<br>$${post.sales} from local buyers · $${state.cash.toLocaleString()} available`,siteArt(depot));
    if(!linked){
      option('Connect railway','Build the line from Frostpost to open freight and workshops',true,()=>trailRailMenu(site),gameArt('train'));
      option('Pack sled','Carry supplies between here and the trail',true,()=>sledMenu(site),gameArt('cart'));
    }else option('Send train',post.express?'20 units · 5s':'10 units · 10s',!t&&loadable,()=>dispatchBranch(state,site),gameArt('train'));
    if(linked&&!post.localTrade)option(post.dispatch?(post.paused?'Resume dispatch':'Pause dispatch'):`Automate · $${dispatcherPrice}`,'Ship available goods to Frostpost',post.dispatch||state.cash>=dispatcherPrice,()=>toggleDispatcher(state,site),gameArt('cart'));
    option(post.localTrade?'Stop local sales':'Sell locally',post.localTrade?'Return to freight service':'Sell one surplus item per line every 6s at base price instead of auto dispatch.',true,()=>switchLocalTrade(state,site),gameArt('market'));
    if(linked)option(post.express?'Express · upgraded':'Upgrade to express',post.express?'Twice the speed and capacity':expressCost.map(([k,n])=>`${icon(k)} ${stock(state,k)}/${n} ${goods[k]}`).join(' · '),!post.express&&expressCost.every(([k,n])=>stock(state,k)>=n),()=>upgradeBranch(state,site),gameArt('speed'));
    const group=menuSection('Choose goods to send or sell','stock-grid');
    for(const k of site.products)if(post.built[k]){
      const raw=remoteWorks[k].chain[0],chosen=post.target[raw]===k;
      option(goods[k],`${chosen?'Selected · ':''}${post.stock[k]} here · ${state.warehouse[k]} home`,!chosen,()=>setRemoteProduct(state,k),icon(k),group);
    }
  }
  function use(point,explicit=false){
    const post=site.post(state);
    if(point.resource!==undefined)return;
    if(!post){
      dialog(`Found ${site.name}?`,`$${state.cash.toLocaleString()} available · Start with hand mining and a depot. Connect the railway to unlock crew, freight and workshops.`,settlementArt(site));
      option(`Found settlement · $${site.price}`,'Open the first mining district',state.cash>=site.price,()=>{if(foundSettlement(state,site))notify('Camp founded · Tap a deposit to mine')},gameArt('build'));
      option('Travel','Return to Frostpost or visit another camp',true,settlementMenu,gameArt('map'));return;
    }
    if(point.claim){
      const claim=point.claim;
      if(post.cleared<claim.rocks){notify('Stand by the rocks to clear the pass');return}
      const names=site.products.filter(k=>remoteWorks[k].district===post.district+1).map(k=>remoteWorks[k].name);
      dialog(claim.name,`Pass cleared · $${state.cash.toLocaleString()} available`,gameArt('gate'));
      option(`Claim land · $${claim.price}`,`Open plots for ${names.join(' and ')}`,state.cash>=claim.price,()=>{if(expandBranch(state,site))notify('Land claimed · Choose a workshop in Build')},gameArt('build'));return;
    }
    if(point===branchYard){unloadBranch(state,site);freightMenu(post);return}
    const k=point.k,work=remoteWorks[k],raw=work.chain[0],mine=work.mine!==null;
    if(!explicit&&mine&&post.pack[k]<packCap(state)){notify(`Mining ${goods[k]} · Space or tap again for crew`);return}
    const recipe=mine?'Stand here to mine. Walk to the depot to unload your pack.':`2 ${goods[work.input]} → 1 ${goods[k]} every ${work.seconds}s. Reserved inputs ship home first.`;
    dialog(work.name,`${recipe}<br>${post.stock[k]}/${localCapacity} stored · $${state.cash.toLocaleString()} available`,branchArt(k));
    if(!linked)option('Connect railway','Required to hire miners',true,()=>trailRailMenu(site),gameArt('train'));
    else if(!post.built[k]||mine&&!post.auto[k]){
      const ready=mine||post.built[work.input];
      option(`${mine?'Hire miner':'Build '+work.name} · $${work.price}`,!ready?`Build ${remoteWorks[work.input].name} first`:mine?'Gather 2 every 2s, even while away':'Start automatic production',!!ready&&state.cash>=work.price,()=>buildRemote(state,k),mine?gameArt('crew'):gameArt('build'));
    }
    if(post.built[k])option(`Supply ${goods[k]}`,post.target[raw]===k?'Selected for freight or local sales':`Instead of ${goods[post.target[raw]]}`,post.target[raw]!==k,()=>setRemoteProduct(state,k),icon(k));
    if(mine)option('Mine by hand',`${post.pack[k]}/${packCap(state)} in this camp’s pack`,true,()=>canvas.focus(),roleArt(-1));
    option('Walk to depot','Unload and manage freight',true,()=>visit(branchYard),siteArt(depot));
  }
  function step(dt){
    const post=site.post(state),v=walkInput(),target=destination;
    player.moving=false;
    if(v){
      destination=null;
      const end=branchBounds(post,{x:player.x+v.x*100,y:player.y+v.y*100});
      player.moving=walk(player,end,222,dt);
    }else if(target){
      const stop=target.claim?25:target.k!==undefined||target.resource!==undefined?42:0;
      player.moving=walk(player,target,222,dt,stop);
      if(!player.moving){
        destination=null;
        if(target.claim||target.k!==undefined){use(target,manage===target||player.mining===target.k);return}
      }
    }
    if(!post)return;
    if(distance(player,branchYard)<56&&unloadBranch(state,site)){sound.play('stack');notify('Pack unloaded')}
    const point=!player.moving&&near();
    const clearing=point?.claim&&post.cleared<point.claim.rocks;
    const k=point?.k;
    const gathering=point?.resource!==undefined&&post.stock[point.resource]<cacheSpace;
    const mining=gathering?point.resource:clearing?site.chains[0][0]:k>=0&&remoteWorks[k].mine!==null&&post.pack[k]<packCap(state)?k:null;
    if(player.mining!==mining){player.mining=mining;player.phase=0}
    if(mining===null)return;
    player.face=1;player.phase+=dt;
    if(player.phase>=1){
      player.phase-=1;sound.play('hammer');
      if(clearing){
        clearBranch(state,site);
        if(post.cleared===point.claim.rocks){player.phase=0;player.mining=null;use(point)}
      }else if(gathering)gatherBranch(state,site,point);
      else mineResource(state,mining);
    }
  }
  function update(){
    const post=site.post(state),p=near();
    display(cash,`$${state.cash.toLocaleString()}`);
    display(time,`Day ${state.day} · ${clockText(state.clock)}`);
    expand.hidden=!post||!site.fronts[post.district];
    if(!linked)expand.querySelector('span').textContent='Railway';
    let message='Tap to walk · Drag or use WASD';
    if(!post)message=`Found ${site.name} · $${site.price}`;
    else if(until>elapsed)message=notice;
    else if(p?.claim)message=post.cleared<p.claim.rocks?`Clearing pass · ${post.cleared}/${p.claim.rocks}`:`Claim ${p.claim.name} · $${p.claim.price}`;
    else if(p===branchYard)message='Depot · Freight and local sales';
    else if(p?.resource!==undefined)message=`${goods[p.resource]} · ${post.stock[p.resource]}/${cacheSpace} in cache`;
    else if(p){
      const work=remoteWorks[p.k];
      message=work.mine!==null?`${post.pack[p.k]===packCap(state)?'Pack full · Depot':`Mining ${goods[p.k]} · Crew`} ›`:`${post.built[p.k]?'Manage':'Build'} ${work.name} ›`;
    }else if(post.train)message=`${goods[post.train.k]} freight · ${post.train.left?Math.ceil(post.train.left)+'s':'Depot full'}`;
    display(hint,message);
  }
  update();
  return {player,step,interact,tap,draw(now,dt){
    camera.update(dt);
    if(now>=nextUpdate){update();nextUpdate=now+150}
    if(!modal.open||now-lastDraw>250){settlementMap.draw(site,site.post(state),player);lastDraw=now}
  }};
}
