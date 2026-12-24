function trailCost(cost){return cost.map(([k,n])=>`${icon(k)} ${n} ${goods[k]}`).join(' · ')}
function trailRailMenu(site){
  const t=trailProgress(state,site),route=trailFor(site),linked=branchLinked(state,site);
  const stops=['Frostpost',...route.map(c=>c.title(state)),site.name];
  dialog('Rail survey',`${t.rail}/${route.length+1} segments · $${state.cash} · ${buildingStock(state,3)} planks in Frostpost<br>Stations relay supplies every 5s. Finish the line to unlock automatic mining, workshops and trains.`);
  for(let i=0;i<=route.length;i++){
    const price=railLegCost(state,site,i),done=i<t.rail;
    const ready=!state.visiting&&site.post(state)&&i===t.rail&&state.cash>=price.cash&&buildingStock(state,3)>=price.planks;
    option(`${stops[i]} → ${stops[i+1]}`,done?'Connected':`$${price.cash} · ${price.planks} planks`,ready,()=>{buildTrailRail(state,site);trailRailMenu(site)},gameArt(done?'train':'road'));
  }
  if(!linked&&!site.post(state))option('Found the settlement first','Travel to the end of the route',true,()=>travelTo(site),settlementArt(site));
  else if(!linked&&state.visiting)option('Return to Frostpost','Build the line from the expedition lodge in Travel',true,()=>travelTo(null),siteArt(hearth));
  option('Route map',site.name,true,()=>trailAtlas(site),gameArt('map'));
}
function sledMenu(site){
  const t=trailProgress(state,site),store=trailStock(state,site),camp=state.visiting instanceof TrailCamp?state.visiting:null;
  const root=inView(`${trailName(state,site)} · Sled`,`${sledUsed(t)}/${sledSlots} slots · Each slot fits ${crateSize} of one item. Food and fuel are used when low. A coat halves heat loss. Supplies stay on this route.`);
  const refresh=()=>{save();sledMenu(site)};
  if(store){
    const rows=inNode('div','trail-stock','');root.append(rows);
    const cargo=sledGoods.slice();
    if(trailReached(state,site)&&site instanceof Settlement)for(const [raw] of site.chains)if(t.sled[raw]||store[raw])cargo.push(raw);
    for(const k of cargo){
      const row=inNode('div','trail-load',`<strong>${icon(k)} ${goods[k]}<small>${store[k]} ${state.visiting?'here':'in depot'} · ${t.sled[k]} on sled</small></strong>`);
      rows.append(row);
      for(const load of [false,true]){
        const available=load?Math.min(sledSpace(t,k),store[k],state.visiting?Infinity:forSale(state,k)):Math.min(t.sled[k],state.visiting?cacheSpace-store[k]:freightFree(state,'d'+k));
        const label=load?'Pack':'Unload';
        inButton(row,label,()=>{packTrail(state,site,k,load);refresh()},available>0).setAttribute('aria-label',`${label} ${goods[k]}`);
      }
    }
  }else{
    const packed=sledGoods.filter(k=>t.sled[k]).map(k=>`${icon(k)} ${goods[k]} × ${t.sled[k]}`).join(' · ');
    root.append(inNode('p','in-note',`${packed||'Empty sled'}<br>Change cargo in Frostpost or at one of the route’s checkpoints.`));
  }
  if(!state.visiting&&!t.crew)inButton(root,`${gameArt('crew')}<span class="in-copy">Hire a guide · $65<small>25% faster work on this route, but more food needed.</small></span>`,()=>{if(!t.crew&&state.cash>=65){state.cash-=65;t.crew=true;refresh()}},state.cash>=65);
  if(camp&&camp.site===site){
    inButton(root,`${icon(3)} Cut a plank · 2 logs`,()=>{cutTrailPlank(state,camp);refresh()},trailAvailable(state,camp,0)>=2&&store[3]<cacheSpace);
    inButton(root,`Repair sled · 2 logs (${Math.round(t.condition)}%)`,()=>{if(payTrail(state,camp,[[0,2]]))t.condition=100;refresh()},t.condition<100&&trailAvailable(state,camp,0)>=2);
    if(camp.data(state).open)inButton(root,'Cache reserves',()=>trailReserves(camp));
  }
  inButton(root,'‹ Route map',()=>trailAtlas(site)).classList.add('in-back');
}
function trailReserves(camp){
  const d=camp.data(state);
  dialog('Cache reserves','Keep this many units in camp before forwarding supplies. Set 20 to keep all.');
  const form=document.createElement('form');
  for(const k of sledGoods)form.append(inNode('label','reserve-row',`<strong>${icon(k)} ${goods[k]}</strong><input type="number" min="0" max="20" required name="keep${k}" value="${d.keep[k]}">`));
  const button=document.createElement('button');button.textContent='Save reserves';form.append(button);
  form.onsubmit=e=>{e.preventDefault();for(const k of sledGoods)d.keep[k]=form.elements['keep'+k].valueAsNumber;save();modal.close()};
  $('#list').append(form);
}
function visitTrail(camp){
  const {site}=camp,t=trailProgress(state,site),d=camp.data(state),points=trailPoints(camp);
  const player={x:-70,y:0,face:1,moving:false,phase:0,action:null};
  const at=kind=>points.find(p=>p.kind===kind);
  const next=trailNext(camp),wood=at('wood'),food=at('food'),work=at('work');
  const plan=forkPlan(state,camp),job=()=>surveyJob(state,camp);
  const place={wood:'Timber',food:camp.food===2?'Fishing hole':'Bear den',kennel:'Kennel site',lodge:'Lodge site'};
  const title=camp.title(state),nextTitle=()=>next===site?trailName(state,site):next.title(state);
  const label={fire:'Establish camp',cache:'Supply cache',kennel:'Kennel',lodge:camp.food===2?'Fishing lodge':'Hunting lodge',work:d.open?'Inspect crossing':camp.objective,exit:`On to ${nextTitle()}`,wood:'Cut logs',food:camp.food===2?'Catch fish':'Hunt bears'};
  travelHud.innerHTML=`<div class="branch-top"><output id="branchCash"></output><div class="branch-name">${title}<small id="branchTime"></small></div><button id="branchTravel">${gameArt('map')}Route</button></div>
    <div class="trail-vitals"></div><div class="branch-bottom"><button id="branchHint"></button><div class="branch-bar"><button id="trailSled">${gameArt('cart')}Sled</button><button id="trailCamp">${siteArt(hearth)}Camp</button><button id="trailTasks">${gameArt('build')}Tasks</button><button id="branchHome">${siteArt(cabins[0])}Frostpost</button></div></div>`;
  const hint=$('#branchHint'),vitals=$('.trail-vitals'),cash=$('#branchCash'),day=$('#branchTime');
  let until=0,note='',refresh=0;
  const notify=text=>{note=text;until=elapsed+2;refresh=0};
  const crossing=camp.biome==='river'||camp.biome==='gorge';
  function moveTo(p){
    if(p.kind==='exit'&&!d.open)return fireMenu();
    release();camera.follow();destination=p;until=0;canvas.focus({preventScroll:true});
  }
  function forkMenu(){
    const choose=path=>{if(takeFork(state,camp,path))moveTo(goal())};
    dialog(`${title} · Fork`,`${d.open?'Inspect the crossing':camp.objective} to collect 1 ${plan.material}. Trade it in Frostpost’s Market.`,gameArt('map'));
    option(plan.dash,`Lose ${plan.heat} heat and ${plan.wear} sled condition. Work twice as fast. Reach ${place[plan.points[1]]} and finish work in ${plan.seconds}s for a second ${plan.material}.`,t.warmth>plan.heat&&t.condition>=plan.wear,()=>choose('dash'),gameArt('cart'));
    option(plan.loop,`Mark ${plan.points.map(p=>place[p]).join(' → ')}. Recover 35 heat and 25 sled condition after work. Surveyed rail crossings cost $20 and 1 plank less.`,true,()=>choose('loop'),gameArt('boots'));
    const {call}=plan;
    option(call.title,`Spend ${trailCost(call.cost)} now. Deliver to ${place[call.point]} and finish the crossing for $${call.pay}.`,call.cost.every(([k,n])=>trailAvailable(state,camp,k)>=n),()=>choose('aid'),gameArt('crew'));
  }
  function goal(){
    const active=job();
    if(active?.fork?.left)return at(surveyPoint(plan,active.fork));
    if(active&&active.work<plan.work)return work;
    if(d.open)return at('exit');
    for(const [k,n] of camp.cost)if(trailAvailable(state,camp,k)<n){
      if(k===3&&trailAvailable(state,camp,0)>=2)return at('cache');
      if(k===3||k===0)return d.trees?wood:at('cache');
      return camp.food===2||d.bears?food:at('cache');
    }
    return at('fire');
  }
  function tasks(){
    dialog(title,`${d.work}/${camp.work} · ${camp.objective}<br>Camp supplies: ${trailCost(camp.cost)}<br>${d.trees} trees · ${camp.food===2?'Fish replenish':`${d.bears} bears`} · ${t.crew?'Guide hired':'Solo sled'}`);
    if(job())option(job().fork?'Continue survey':'Choose a crossing',job().fork?`Survey · ${job().work}/${plan.work}`:`${plan.dash} or ${plan.loop}`,true,followHint,gameArt('map'));
    const group=menuSection('Walk to','stock-grid');
    for(const [p,art,detail] of [[work,gameArt('build'),`${d.work}/${camp.work}`],[wood,icon(0),`${d.stock[0]} logs stored`],[food,icon(camp.food),`${d.stock[camp.food]} stored`],[at('fire'),siteArt(hearth),d.open?'Rest by fire':'Pitch tents'],[at('cache'),siteArt(depot),'Store and craft'],[at('kennel'),gameArt('cart'),d.kennel?'Active':`$${trailFees.kennel}`],[at('lodge'),gameArt('crew'),d.lodge?'Active':`$${trailFees.lodge}`],[at('exit'),gameArt('map'),d.open?'Open':'Establish camp first']]){
      option(p.kind==='fire'&&d.open?'Campfire':label[p.kind],detail,p!==work||d.work<camp.work,()=>moveTo(p),art,group);
    }
  }
  function fireMenu(){
    const enough=camp.cost.every(([k,n])=>trailAvailable(state,camp,k)>=n);
    const needs=camp.cost.map(([k,n])=>`${icon(k)} ${trailAvailable(state,camp,k)}/${n} ${goods[k]}`).join(' · ');
    dialog(title,d.open?'Checkpoint established. Your tent, fire and supply cache stay here.':`${camp.objective} · ${d.work}/${camp.work}<br>${needs}`,siteArt(hearth));
    if(!d.open){
      option('Establish camp','Light the fire, pitch tents and unlock the next leg',d.work>=camp.work&&enough,()=>{
        if(!openTrailCamp(state,camp))return;
        label.exit=`On to ${nextTitle()}`;
        if(next!==site)return notify(`Checkpoint saved · ${nextTitle()} unlocked`);
        dialog(`Discovered · ${site.name}`,site instanceof Landmark?site.lore:'Found an isolated settlement. Build a railway from Frostpost to unlock industry.',destinationArt(site));
        option(label.exit,'Travel by dog sled',true,()=>travelTo(site),gameArt('cart'));
        option('Route map','Camps stay open for return trips',true,()=>trailAtlas(site),gameArt('map'));
      },gameArt('gate'));
      if(d.work<camp.work||!enough)option(!job().fork?'Choose a crossing':label[goal().kind],'Walk to the next task',true,followHint,gameArt('move'));
    }else option(label.exit,'Continue by dog sled',true,()=>travelTo(next),gameArt('map'));
    option('Pack and craft','Cut planks from logs or repair the sled',true,()=>sledMenu(site),gameArt('cart'));
    option('Route map','Return to an earlier stop for supplies',true,()=>trailAtlas(site),gameArt('map'));
  }
  function use(p){
    if(markSurvey(state,camp,p.kind)){notify(`Marked · ${place[p.kind]}`);save();return}
    if(p===work&&job()){
      if(!job().fork)return forkMenu();
      if(job().fork.left)return moveTo(goal());
      if(job().work<plan.work)return;
    }
    if(p.kind==='fire')return fireMenu();
    if(p.kind==='cache')return sledMenu(site);
    if(p.kind==='exit')return d.open?travelTo(next):fireMenu();
    if(p.kind==='kennel'||p.kind==='lodge'){
      const price=trailFees[p.kind],active=d[p.kind];
      if(p.kind==='kennel'&&next===site&&d.open&&site instanceof Landmark)return dialog('End of the supply line','No settlers live beyond this checkpoint. Pack your sled here.');
      dialog(label[p.kind],p.kind==='kennel'?`Send up to 3 surplus units to ${nextTitle()} every 12s. Stations carry 6 every 5s.`:`Collect wood and ${goods[camp.food]} every 12s while supplies last.`,gameArt(p.kind==='kennel'?'cart':'crew'));
      option(active?'Working':`Build · $${price}`,d.open?`$${state.cash} available`:'Establish this camp first',d.open&&!active&&state.cash>=price,()=>improveCamp(state,camp,p.kind));
      option('Cache and supplies','Pack goods or set reserves',true,()=>sledMenu(site));return;
    }
    if(p===work&&d.work===camp.work)return fireMenu();
    if(p===wood&&!d.trees||p===food&&camp.food===1&&!d.bears)notify('Depleted · Bring supplies from another camp');
  }
  function interact(){const p=points.find(q=>distance(q,player)<53);if(p)use(p);else tasks()}
  $('#branchTravel').onclick=()=>trailAtlas(site);$('#branchHome').onclick=()=>travelTo(null);
  $('#trailSled').onclick=()=>sledMenu(site);$('#trailCamp').onclick=()=>moveTo(at('fire'));$('#trailTasks').onclick=tasks;
  function followHint(){
    if(job()&&!job().fork)return forkMenu();
    moveTo(goal());
  }
  hint.onclick=followHint;
  function clamp(p){
    p.x=Math.min(d.open?510:248,Math.max(-345,p.x));p.y=Math.min(275,Math.max(-275,p.y));
    if(crossing&&p.x>248&&p.x<416)p.y=Math.min(18,Math.max(-26,p.y));
    return p;
  }
  function tap(pos){
    let hit,best=1;
    for(const point of points){const q=project(point),dist=((q.x-pos.x)/65)**2+((q.y-pos.y-28)/77)**2;if(dist<best){best=dist;hit=point}}
    moveTo(hit??clamp(unproject(pos.x,pos.y)));
  }
  function step(dt){
    const nearFire=d.open&&distance(player,at('fire'))<78;
    if(!trailSurvival(state,camp,dt,nearFire)){
      travelTo(null,t.warmth<=0?'Your team got too cold.':'Your team ran out of food.');return;
    }
    const v=walkInput(),speed=222*(t.condition<20?.65:1)*(Math.min(t.food,t.warmth)<20?.75:1);
    if(v)destination=null;
    const end=v?clamp({x:player.x+v.x*100,y:player.y+v.y*100}):destination;
    let waypoint=end;
    if(crossing&&end&&d.open){
      // Approach the bridge before crossing; don't walk diagonally over the void.
      if(player.x<248&&end.x>248)waypoint={x:248,y:0};
      else if(player.x>416&&end.x<416)waypoint={x:416,y:0};
      else if(player.x>=248&&player.x<=416){
        if(end.x>416)waypoint={x:417,y:0};
        else if(end.x<248)waypoint={x:247,y:0};
      }
    }
    player.moving=!!end&&(walk(player,waypoint,speed,dt,waypoint.kind?34:0)||waypoint!==end);
    if(destination&&!player.moving){const p=destination;destination=null;if(p.kind)use(p);if(modal.open||expedition.journey)return}
    const active=job(),fork=active?.fork;
    if(fork?.left&&!destination&&distance(player,goal())<45)markSurvey(state,camp,goal().kind);
    let target=null;
    if(!player.moving){
      if(fork&&!fork.left&&active.work<plan.work&&distance(work,player)<49)target=work;
      else if(d.trees&&d.stock[0]<cacheSpace&&distance(wood,player)<49)target=wood;
      else if((d.bears||camp.food===2)&&d.stock[camp.food]<cacheSpace&&distance(food,player)<49)target=food;
    }
    if(player.action!==(target?.kind??null)){player.action=target?.kind??null;player.phase=0}
    if(!target)return;
    player.face=Math.sign(target.x-player.x-target.y+player.y)||1;
    player.phase+=dt*(t.crew?1.25:1)*(target===work&&fork.path==='dash'?2:1);
    if(player.phase<1)return;
    player.phase-=1;
    if(trailWork(state,camp,target.kind)){
      sound.play(target===food&&camp.food===2?'splash':target===wood?'chop':'hammer');
      if(target===work&&active.work===plan.work){
        notify(fork.earned?`+${fork.earned} ${plan.material} · ${d.open?t.replay?'Next camp':'Survey complete':'Path cleared'}`:'Path cleared');save();
      }
    }
  }
  function update(){
    display(cash,`$${state.cash.toLocaleString()}`);display(day,trailStorm(state,camp,t)?'Blizzard · Seek warmth':`${t.bearing.name} · ${camp.index+1}/${trailFor(site).length}`);
    display(vitals,[['Heat',t.warmth],['Food',t.food],['Sled',t.condition]].map(([name,n])=>`<span class="${n<25?'low':''}">${name} ${Math.ceil(n)}%</span>`).join(''));
    const g=goal();let message=label[g.kind];
    const active=job(),fork=active?.fork;
    if(active&&!fork)message='Choose a crossing';
    else if(fork?.left)message=`${fork.path==='aid'?'Deliver to':'Mark'} ${place[g.kind]}`;
    else if(g===work)message+=` · ${active.work}/${plan.work}`;
    else if(g===wood||g===food)message+=` · ${g===wood?d.trees+' trees':camp.food===2?'Ice hole':d.bears+' bears'}`;
    if(fork?.path==='dash'&&!fork.earned&&t.weather<fork.until)message+=` · Bonus ${Math.ceil(fork.until-t.weather)}s`;
    if(g.kind==='cache')message=camp.cost.some(([k,n])=>k===3&&trailAvailable(state,camp,k)<n)&&trailAvailable(state,camp,0)>=2?'Cut planks at cache':'Bring supplies by sled';
    display(hint,until>elapsed?note:`${message} ›`);
  }
  update();return {player,step,interact,tap,draw(now,dt){camera.update(dt);drawTrail(camp,player,plan);if(now>=refresh){update();refresh=now+160}}};
}
