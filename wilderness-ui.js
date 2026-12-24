// Wilderness outposts (wilderness.js): survey map overview and on-site management.
// In-menu actions re-render their view so status stays current; travel and camera use option(), which closes the menu.
// Only the selected site is surveyed: wildSurvey on a remote clearing generates its ground.
let wildPick=null,wildNote=null,wildScope='near';

const wildSum=stock=>stock.reduce((a,b)=>a+b,0);
const wildFar=site=>!!site.remote;
const wildPlace=site=>wildFar(site)?'Remote wilds':'Near clearing';
function wildArt(post){return post?wildPicture(post.kind):gameArt('pine')}
function wildStatus(site){
  const post=site.post(state);
  return post?`${wildName(post.kind)} · Level ${post.level+1}`:'Unclaimed';
}
function wildShort(site){
  const post=site.post(state);
  return post?`${['Camp','Lodge','Depot','Hut'][post.kind]} L${post.level+1}`:'Unclaimed';
}
// While visiting a settlement the hero stands on another map, so measure from Frostpost.
function wildAway(site){
  const d=distance(state.visiting?locationOf(state,hearth):hero,site);
  if(!state.visiting&&d<=70)return 'You are here';
  return `${d<1000?Math.round(d/10)*10:(d/1000).toFixed(1)+'k'} steps ${state.visiting?'from Frostpost':'away'}`;
}
function wildNearest(sites=wildSites){
  if(state.visiting)return sites.find(s=>s.post(state))??sites[0];
  return sites.reduce((a,b)=>distance(hero,b)<distance(hero,a)?b:a);
}
function wildChips(site){
  const post=site.post(state),chip=(text,art='')=>`<span class="wild-chip">${art}${text}</span>`;
  if(post?.kind===wildDepot)return `<div class="wild-chips">${chip(`${wildCap(post)} per resource`)}${chip(`${post.sleds.length}/3 sleds`)}${chip(`${post.delivered} delivered`)}</div>`;
  const v=wildSurvey(state,site),roads=roadLinks(state,site).length;
  const fish=v.holes?chip(`<b>${v.fish}</b> fish · ${v.holes} holes`,icon(2)):'';
  const land=post?.kind===wildHut?'':`${chip(`<b>${v.trees}</b> trees`,icon(0))}${chip(`<b>${v.bears}</b> bears`,icon(10))}${chip(`<b>${v.stumps}</b> stumps`)}${chip(`<b>${v.growing}</b> growing`)}`;
  return `<div class="wild-chips">${post?.kind===wildHut?fish:land+fish}${chip(`Reach <b>${wildRange(post)}</b>`)}${roads?chip(`<b>${roads}</b> ${roads>1?'roads':'road'}`):''}</div>`;
}
function wildSection(root,name){
  const section=inNode('section','wild-sec',name?`<h3>${name}</h3>`:'');
  root.append(section);
  return section;
}
// Stays in the menu, unlike option().
function wildButton(parent,label,detail,art,action,enabled=true,key=''){
  const b=inNode('button','art-action',`<span class="action-art">${art}</span><span class="action-copy">${label}${detail?`<small>${detail}</small>`:''}</span>`);
  b.type='button';b.disabled=!enabled;b.dataset.wild=key;b.onclick=action;
  parent.append(b);
  return b;
}
function wildInfo(parent,art,label,detail){
  parent.append(inNode('div','wild-info',`<span class="action-art">${art}</span><span class="action-copy">${label}<small>${detail}</small></span>`));
}
function wildView(title,lead,art){
  dialog(title,lead,art);
  const root=inNode('div','wild','');
  $('#list').append(root);
  return root;
}
function wildFocus(root,key){
  const buttons=[...root.querySelectorAll('button:enabled')];
  (buttons.find(b=>b.dataset.wild===key)||buttons[0])?.focus({preventScroll:true});
}
// Every site action re-checks proximity, then reports the outcome on the refreshed panel.
function wildRun(site,key,act,done){
  const ok=atWildSite(state,site)&&act();
  if(ok)save();
  wildNote={site,ok,text:ok?done():atWildSite(state,site)?'That did not work. Check cash and pack room.':'Walk back to this clearing first.'};
  wildSite(site,key);
}

function wildernessView(tab,lead){
  const root=wildView('Wilderness','');
  const nav=inNode('nav','wild-scopes','');
  nav.setAttribute('aria-label','Wilderness maps');
  for(const [label,open] of [['Outposts',wildMenu],['Rivers & roads',geographyMenu]]){
    const b=inNode('button','wild-scope',label);
    b.type='button';b.setAttribute('aria-pressed',String(open===tab));
    b.onclick=()=>{
      if(open===tab)return;
      open();
      $('#list nav [aria-pressed=true]').focus({preventScroll:true});
    };
    nav.append(b);
  }
  root.append(nav,inNode('p','wild-note',lead));
  return root;
}
function wildMenu(site=null){
  if(site)return wildSite(site);
  const built=wildSites.filter(s=>s.post(state)).length,near=wildSites.filter(s=>!wildFar(s)),far=wildSites.filter(wildFar);
  const lead=state.built>0
    ?`${built}/${wildSites.length} outposts · $${state.cash.toLocaleString()}<br>Pick a clearing, then walk there to build or manage it.`
    :'Claim North 1 to open outposts. Pick a clearing to survey it.';
  const root=wildernessView(wildMenu,lead);
  if(!wildSites.includes(wildPick))wildPick=wildNearest();
  // The near map omits remote sites; the whole map shows every site.
  if(!near.length||!far.length)wildScope=far.length?'all':'near';
  else if(wildFar(wildPick))wildScope='all';

  const bar=inNode('div','wild-bar',''),card=inNode('section','wild-card','');
  const tabs=near.length&&far.length?[['near','Near',near.length,'Near clearings'],['all','All',wildSites.length,'Whole wilderness']].map(([key,label,n,full])=>{
    const b=inNode('button','wild-scope',`${label} <b>${n}</b>`);
    b.type='button';b.dataset.wild='scope-'+key;b.title=full;b.setAttribute('aria-label',`${full}, ${n} sites`);
    b.onclick=()=>{
      if(wildScope===key)return;
      wildScope=key;draw();
      if(key==='near'&&wildFar(wildPick))choose(wildNearest(near));
    };
    return b;
  }):[];
  if(tabs.length){
    const group=inNode('div','wild-scopes','');
    group.setAttribute('role','group');group.setAttribute('aria-label','Map area');
    group.append(...tabs);bar.append(group);
  }
  const pick=document.createElement('select');
  pick.className='wild-pick';pick.dataset.wild='pick';pick.setAttribute('aria-label','Choose a site');
  for(const [label,list] of [['Near clearings',near],['Remote wilds',far]]){
    if(!list.length)continue;
    const group=document.createElement('optgroup');group.label=label;
    for(const s of list)group.append(new Option(`${s.name} · ${wildShort(s)} · ${wildAway(s)}`,wildSites.indexOf(s)));
    pick.append(group);
  }
  pick.onchange=()=>choose(wildSites[pick.value],true);
  bar.append(pick);root.append(bar,card);

  let map=null;
  function draw(){
    for(const b of tabs)b.setAttribute('aria-pressed',b.dataset.wild==='scope-'+wildScope);
    const next=wildMap(wildScope==='all',site=>choose(site,true));
    if(map)map.replaceWith(next);else card.before(next);
    map=next;
  }
  function choose(site,reveal=false){
    wildPick=site;pick.value=wildSites.indexOf(site);
    if(wildScope==='near'&&wildFar(site)){wildScope='all';draw()}
    else wildMark(map,site);
    wildCard(card,site);
    // Keep the refreshed summary in view on short screens.
    if(reveal)card.firstElementChild.scrollIntoView({block:'nearest'});
  }
  draw();choose(wildPick);
}
// Leave a gutter for labels and the dialog's padding on narrow phones.
const wildRoom={w:245,h:196,desk:300,pin:34,far:28,dot:20,name:[64,24]};
function wildFrame(spots,town,wide){
  const [nw,nh]=wildRoom.name;
  const boxes=spots.map(s=>{
    const a=(s.dot?wildRoom.dot:wide?wildRoom.far:wildRoom.pin)/2,side=s.name?Math.max(a,nw/2):a;
    return {p:s.p,l:side,r:side,t:a+(s.name==='up'?nh+2:0),b:a+(s.name==='down'?nh+2:0),rx:s.rx,ry:s.ry};
  });
  // The town marker carries its name only on the near map.
  boxes.push(wide?{p:town,l:9,r:9,t:9,b:9,rx:0,ry:0}:{p:town,l:26,r:26,t:22,b:30,rx:0,ry:0});
  let x0=Math.min(...boxes.map(b=>b.p.x)),y0=Math.min(...boxes.map(b=>b.p.y));
  let w=Math.max(...boxes.map(b=>b.p.x))-x0+1,h=Math.max(...boxes.map(b=>b.p.y))-y0+1;
  // Room in pixels depends on the frame, so settle the frame by fixed-point iteration.
  for(let i=0;i<8;i++){
    const kx=wildRoom.w/w,ky=Math.min(wildRoom.h/h,wildRoom.desk/w);
    x0=Math.min(...boxes.map(b=>b.p.x-Math.max(b.l/kx,b.rx)));
    y0=Math.min(...boxes.map(b=>b.p.y-Math.max(b.t/ky,b.ry)));
    w=Math.max(...boxes.map(b=>b.p.x+Math.max(b.r/kx,b.rx)))-x0;
    h=Math.max(...boxes.map(b=>b.p.y+Math.max(b.b/ky,b.ry)))-y0;
    // Keep a landscape frame that stays legible on phones.
    if(w<h*1.3){x0-=(h*1.3-w)/2;w=h*1.3}
    else if(w>h*2.1){y0-=(w/2.1-h)/2;h=w/2.1}
  }
  return {x0,y0,w,h};
}
function wildSpots(wide){
  const town=project(hearth);
  const spots=(wide?wildSites:wildSites.filter(s=>!wildFar(s))).map(site=>{
    const post=site.post(state),r=wildRange(post),dot=wide&&!wildFar(site);
    // A world circle projects to this isometric ellipse.
    return {site,post,p:project(site),dot,name:dot?'':'down',rx:r*iso*Math.SQRT2,ry:r*Math.SQRT1_2};
  });
  // A name hangs on the side, above or below its pin, whose nearest marker is farther away.
  const marks=[town,...spots.map(s=>s.p)];
  for(const s of spots)if(s.name){
    let up=Infinity,down=Infinity;
    for(const m of marks)if(m!==s.p){
      const d=Math.hypot(m.x-s.p.x,m.y-s.p.y);
      if(m.y<s.p.y)up=Math.min(up,d);else down=Math.min(down,d);
    }
    if(up>down)s.name='up';
  }
  return spots;
}
function wildMark(map,site){
  const i=String(wildSites.indexOf(site));
  for(const el of map.querySelectorAll('[data-site]')){
    const on=el.dataset.site===i;
    if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',on);else el.classList.toggle('picked',on);
  }
}
function wildMap(wide,choose){
  const town=project(hearth),you=state.visiting?null:project(hero),spots=wildSpots(wide);
  const {x0,y0,w,h}=wildFrame(spots,town,wide);
  const pct=p=>[(p.x-x0)/w*100,(p.y-y0)/h*100];
  const at=p=>{const [x,y]=pct(p);return `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%`};
  const n=s=>wildSites.indexOf(s.site),picked=s=>s.site===wildPick?' picked':'',built=s=>s.post?' built':'';
  const land=[[bounds.west,bounds.north],[bounds.east,bounds.north],[bounds.east,bounds.south],[bounds.west,bounds.south]]
    .map(([x,y])=>project({x,y})).map(p=>`${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ');
  // On the whole map a ring between the outermost near and innermost remote site marks the near clearings.
  let ring='';
  if(wide&&spots.some(s=>s.dot)&&spots.some(s=>!s.dot)){
    const home=locationOf(state,hearth),d=s=>distance(home,s.site);
    const R=(Math.max(...spots.filter(s=>s.dot).map(d))+Math.min(...spots.filter(s=>!s.dot).map(d)))/2;
    ring=`<ellipse class="wild-ring" cx="${town.x}" cy="${town.y}" rx="${R*iso*Math.SQRT2}" ry="${R*Math.SQRT1_2}"/>`;
  }
  let me='';
  if(you){
    // Off this map, the hero marker waits on the nearest edge.
    const [x,y]=pct(you),cx=Math.min(97,Math.max(3,x)),cy=Math.min(96,Math.max(4,y)),off=cx!==x||cy!==y;
    me=`<span class="wild-you${off?' off':''}" style="left:${cx.toFixed(2)}%;top:${cy.toFixed(2)}%" title="${off?'You (off this map)':'You'}"></span>`;
  }
  const map=inNode('div',`wild-map${wide?' wide':''}`,`<svg viewBox="${x0.toFixed(0)} ${y0.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" aria-hidden="true">
    <polygon class="wild-land" points="${land}"/>${geoSvg(wide)}${ring}
    <ellipse class="wild-town-zone" cx="${town.x}" cy="${town.y}" rx="${220*iso*Math.SQRT2}" ry="${220*Math.SQRT1_2}"/>
    ${spots.map(s=>{
      // Trails follow the sled way around ridges and over crossings.
      const target=s.post?.sleds.length&&wildDestination(state,s.site);
      const route=geoRoute(state,s.site,target||locationOf(state,depot),'sled').pts;
      let d=`M${s.p.x} ${s.p.y}`;
      for(let i=0;i<route.length;i+=3){const q=project({x:route[i],y:route[i+1]});d+=`L${q.x.toFixed(0)} ${q.y.toFixed(0)}`}
      return `<path class="wild-trail${built(s)}${picked(s)}" data-site="${n(s)}" d="${d}"/>`;
    }).join('')}
    ${spots.map(s=>`<ellipse class="wild-reach${built(s)}${picked(s)}" data-site="${n(s)}" cx="${s.p.x}" cy="${s.p.y}" rx="${s.rx}" ry="${s.ry}"/>`).join('')}
  </svg><div class="wild-town" style="${at(town)}" title="Frostpost">${siteArt(hearth)}<span>Frostpost</span></div>`);
  map.style.setProperty('--ratio',(w/h).toFixed(3));
  map.setAttribute('role','group');map.setAttribute('aria-label',wide?'Survey map, whole wilderness':'Survey map, near clearings');
  for(const s of spots){
    const b=inNode('button',`wild-pin${built(s)}${wildFar(s.site)?' far':''}${s.dot?' dot':''}${s.name?' name-'+s.name:''}`,
      `<span class="wild-pin-art">${wildArt(s.post)}</span>${s.name?`<span class="wild-pin-name">${s.site.name}</span>`:''}`);
    b.type='button';b.style.cssText=at(s.p);b.dataset.site=n(s);
    if(s.dot)b.title=s.site.name;
    b.setAttribute('aria-pressed',s.site===wildPick);
    b.setAttribute('aria-label',`${s.site.name}, ${wildPlace(s.site)}, ${wildStatus(s.site)}, ${wildAway(s.site)}`);
    b.onclick=()=>choose(s.site);
    map.append(b);
  }
  map.insertAdjacentHTML('beforeend',me);
  return map;
}
function wildCard(card,site){
  const post=site.post(state),near=atWildSite(state,site),crew=post&&wildCrew(state,site);
  const stored=post?wildSum(post.stock):0;
  card.classList.toggle('far',wildFar(site));
  const worker=post&&post.kind!==wildDepot?` · ${crew?crew.name:'No worker'}`:'';
  const route=post?.sleds.length?`<br>To ${wildDestination(state,site)?.name??'Frostpost'}`:'';
  card.innerHTML=`<div class="wild-head">${wildArt(post)}<div><strong>${site.name}</strong> <span class="wild-tag">${wildFar(site)?'Remote':'Near'}</span><small>${wildStatus(site)}${worker}<br>${near?'You are here':wildAway(site)}${stored?` · ${stored} stored`:''}${route}</small></div></div>${wildChips(site)}`;
  const actions=inNode('div','wild-sec','');card.append(actions);
  if(near)wildButton(actions,'Manage site',post?'Storage and upgrades':'Build a camp, lodge or depot',gameArt('build'),()=>wildSite(site),true,'manage');
  else if(!state.built)option('Claim North 1','Town → Build → Expand',!state.visiting,()=>buildingMenu('Expand'),gameArt('build'),actions);
  else option('Walk there',state.visiting?'Return to Frostpost first':'The panel opens on arrival',!state.visiting,()=>go(site),gameArt('boots'),actions);
  option('Show on map','Center the camera here',!state.visiting,()=>camera.inspect(site),gameArt('map'),actions);
}

function visitWild(site){
  const n=unloadWild(state,site,emit);
  if(n){
    wildNote={site,ok:true,text:`Unloaded ${n} items`+(state.bag.some(Boolean)?' · Excess kept in pack':'')};
    save();
  }
  wildMenu(site);
}
function wildSite(site,focus=''){
  const post=site.post(state),near=atWildSite(state,site),crew=post&&wildCrew(state,site);
  const cash=`$${state.cash.toLocaleString()}`;
  const status=post?.kind===wildDepot?'Freight to Frostpost':crew?`${crew.name} ${crew.deploying?'is on the way':'is working'}`:'No worker yet';
  const lead=post
    ?`<strong>${wildName(post.kind)} · Level ${post.level+1}</strong><br>${status} · ${cash}`
    :`<strong>Unclaimed clearing</strong><br>Harvest or store supplies · ${cash}`;
  const root=wildView(site.name,lead,wildArt(post));
  const note=wildNote?.site===site?wildNote:null;
  wildNote=null;
  if(note){
    const status=inNode('p',`wild-status${note.ok?'':' failed'}`,note.text);
    status.setAttribute('role','status');root.append(status);
  }
  root.insertAdjacentHTML('beforeend',wildChips(site));
  const nav=inNode('section','wild-sec','');
  if(!near){
    root.append(inNode('p','wild-note',`${wildPlace(site)} · ${wildAway(site)}<br>${state.visiting?'Return to Frostpost, then walk here.':state.built>0?'Walk to this clearing to build or manage it.':'Claim North 1 to open outposts.'}`));
    option('Walk there',state.visiting?'Return to Frostpost first':'The panel opens on arrival',!state.visiting,()=>go(site),gameArt('boots'),nav);
  }else if(!post)wildBuild(root,site);
  else wildManage(root,site,post,crew);
  root.append(nav);
  option('Show on map','Center the camera here',!state.visiting,()=>camera.inspect(site),gameArt('map'),nav);
  wildButton(nav,'All sites','Survey map',gameArt('back'),()=>{wildPick=site;wildMenu()},true,'all');
  if(focus)wildFocus(root,focus);
}
function wildBuild(root,site){
  const v=wildSurvey(state,site),section=wildSection(root,'Build');
  // Fishing holes count at full reach: a hut can widen its range later.
  const lake=wildSurvey(state,site,{kind:wildHut,level:2});
  const about=[`Logger cuts ${v.trees} trees in reach`,`Hunter tracks ${v.bears} bears in reach`,`Receive sleds and unload your pack · ${relayCaps[0]} per resource · 1 sled included`,
    `Angler fishes ${v.holes} holes in reach · ${lake.holes} at full range`];
  for(const kind of lake.holes?[0,1,wildDepot,wildHut]:[0,1,wildDepot]){
    const price=wildPrices.build[kind],enough=state.cash>=price;
    wildButton(section,`${wildName(kind)} · $${price}`,enough?about[kind]:`Need $${price}`,wildPicture(kind),
      ()=>wildRun(site,kind===wildDepot?'unload':'crew',()=>buildWild(state,site,kind),()=>kind===wildDepot?'Depot built · Sled ready for deliveries':`${wildName(kind)} built. Hire a worker next.`),enough,'build'+kind);
  }
}
function wildTeam(root,site,post,crew){
  const team=wildSection(root,'Crew'),role=['logger','hunter',,'angler'][post.kind];
  if(crew){
    wildButton(team,`Release ${crew.name}`,'Returns to the town crew',personArt(crew),
      ()=>wildRun(site,'crew',()=>staffWild(state,site),()=>`${crew.name} released`),true,'crew');
  }else{
    const next=availableSettlers(state)[0],fee=next?.trained?0:hirePrice(state,wildRole(post.kind));
    const detail=!next?'No idle settlers · free one in Crew':state.cash<fee?`Need $${fee}`:next.trained?`${next.name} is trained`:'New recruit';
    wildButton(team,`Hire ${role} · ${fee?`$${fee}`:'Free'}`,detail,roleArt(wildRole(post.kind)),
      ()=>wildRun(site,'crew',()=>staffWild(state,site),()=>`${wildCrew(state,site)?.name??'Worker'} hired`),!!next&&state.cash>=fee,'crew');
  }

}
function wildManage(root,site,post,crew){
  const relay=post.kind===wildDepot;
  if(relay)wildDepotPanel(root,site,post);
  else wildTeam(root,site,post,crew);
  const cap=wildCap(post),store=wildSection(root,`Storage · up to ${cap} each`);
  const kinds=[...wildGoods(post.kind)];
  if(relay&&!post.stock.some(Boolean))wildInfo(store,gameArt('pack'),'Empty','Tap this depot on the map to unload your pack.');
  for(const [k,n] of post.stock.entries())if(n&&!kinds.includes(k))kinds.push(k);
  for(const k of kinds){
    const n=post.stock[k],take=Math.min(n,packRoom(state,k));
    wildButton(store,`${goods[k]} · ${n}/${cap}`,!n?'Nothing stored yet':take?`Take ${take} to your pack`:'Your pack is full',icon(k),
      ()=>wildRun(site,'take'+k,()=>collectWild(state,site,k,emit),()=>`Took ${take} ${goods[k]}`),take>0,'take'+k);
  }

  if(post.kind===0){
    const v=wildSurvey(state,site),forest=wildSection(root,'Forest');
    if(!post.nursery){
      const price=wildPrices.nursery;
      wildButton(forest,`Nursery · $${price}`,state.cash>=price?'Grows a sapling every 8s, up to 12':`Need $${price}`,gameArt('pine'),
        ()=>wildRun(site,'plant',()=>upgradeWild(state,site,'nursery'),()=>'Nursery built'),state.cash>=price,'nursery');
    }else{
      const detail=!post.saplings?'Nursery is growing more':v.stumps?`${v.stumps} stumps ready · grows in 60s`:'No stumps in reach';
      wildButton(forest,`Plant sapling · ${post.saplings}/12`,detail,gameArt('pine'),
        ()=>wildRun(site,'plant',()=>plantWild(state,site),()=>'Sapling planted · grows in 60s'),post.saplings>0&&v.stumps>0,'plant');
    }
    if(post.forester)wildInfo(forest,roleArt(0),'Forester','Plants saplings on stumps');
    else{
      const price=wildPrices.forester,ok=post.nursery&&state.cash>=price;
      wildButton(forest,`Forester · $${price}`,!post.nursery?'Needs the nursery':state.cash<price?`Need $${price}`:'Plants saplings automatically',roleArt(0),
        ()=>wildRun(site,'forester',()=>upgradeWild(state,site,'forester'),()=>'Forester hired'),ok,'forester');
    }
  }

  if(!relay)wildGatheringUpgrades(root,site,post);
  if(post.rail||outpostLine(state,site)){
    const train=outpostTrain(state,site),section=wildSection(root,'Rail trestle');
    wildButton(section,post.rail?'Direct freight · On':'Enable direct freight',
      train?`Train ${state.cars.indexOf(train)+1} · ${train.load?'Delivering':'Collecting'} ${goods[train.job.k]} · Wait for return`:
      post.rail?'Using the town fleet. Switch off to resume sleds.':'Send town trains across the trestle. Replaces sled pickups.',
      gameArt('train'),()=>wildRun(site,'rail',()=>switchOutpostRail(state,site),()=>post.rail?'Freight trains enabled':'Sled pickups resumed'),!train,'rail');
  }
  wildRoads(root,site);
  const end=wildSection(root,'');
  wildButton(end,'Remove outpost',`Full refund · $${wildRefund(post)}`,gameArt('remove'),()=>wildRemove(site),true,'remove').classList.add('remove-site');
}
function wildGatheringUpgrades(root,site,post){
  const cap=wildCap(post),up=wildSection(root,'Upgrades');
  if(post.level<2){
    const price=wildPrices.range[post.level],next={...post,level:post.level+1};
    wildButton(up,`Wider range · $${price}`,`Reach ${wildRange(post)}→${wildRange(next)} · Store ${cap}→${wildCap(next)}`,gameArt('map'),
      ()=>wildRun(site,'range',()=>upgradeWild(state,site,'range'),()=>`Range widened to ${wildRange(site.post(state))}`),state.cash>=price,'range');
  }else wildInfo(up,gameArt('map'),'Full range',`Reach ${wildRange(post)} · Store ${cap}`);
  if(post.sleds.length){
    const dest=wildDestination(state,site)?.name??'Frostpost';
    wildButton(up,`To ${dest}`,`${wildSledText(post.sleds[0])} · Change route`,gameArt('cart'),()=>wildRouteMenu(site,post),true,'route');
  }else{
    const price=wildPrices.sled;
    wildButton(up,`Sled station · $${price}`,state.cash>=price?'Hauls up to 20 to the depot':`Need $${price}`,gameArt('cart'),
      ()=>wildRun(site,'sled',()=>upgradeWild(state,site,'sled'),()=>'Sled station built'),state.cash>=price,'sled');
  }

}
// Sled roads (geography.js) start at the outpost you stand at.
function wildRoads(root,site){
  const section=wildSection(root,'Roads');
  const name=end=>end<0?'Frostpost':wildSites[end].name;
  const steps=d=>d<1000?`${Math.round(d/10)*10} steps`:`${(d/1000).toFixed(1)}k steps`;
  for(const road of roadLinks(state,site)){
    const other=road.a===site.index?road.b:road.a,refund=road.price??roadPrice(roadLength(road.pts));
    wildButton(section,`Road to ${name(other)}`,`${steps(roadLength(road.pts))} · Remove for +$${refund}`,gameArt('map'),
      ()=>wildRun(site,'road',()=>removeRoad(state,site,road),()=>`Road to ${name(other)} removed · +$${refund}`),true,'road');
  }
  const options=roadOptions(state,site);
  for(const o of options){
    const via=geoVia(o.pts),note=via.length?` · via ${via.map(c=>c.name+(c.ford?' (ford)':'')).join(', ')}`:'';
    wildButton(section,`Road to ${name(o.end)} · $${o.price}`,state.cash<o.price?`Need $${o.price}`:`${steps(o.length)}${note}`,gameArt('build'),
      ()=>wildRun(site,'road',()=>buildRoad(state,site,o.end),()=>`Road to ${name(o.end)} built · Sleds run faster`),state.cash>=o.price,'road');
  }
  wildInfo(section,gameArt('cart'),'Roads clear timber',options.length||roadLinks(state,site).length?'Sleds run 80% faster and walkers 30% faster on roads. Fords still slow them.':'Build another outpost to link it here.');
}
function wildSledText(sled){
  const load=wildSum(sled.stock);
  if(!sled.homebound)return sled.moving?'Returning to camp':'Waiting for cargo';
  return sled.moving?`Hauling ${load} to ${sled.relay?.name??'Frostpost'}`:`Waiting for room · ${load} aboard`;
}
function wildRouteMenu(site,post){
  const root=wildView('Sled destination','Auto selects the closest depot outpost that shortens the trip. Loaded sleds finish their current trip.');
  const section=wildSection(root,'Destination');
  const choice=(label,route,art)=>wildButton(section,label,post.route===route?'Selected':'For the next load',art,
    ()=>wildRun(site,'route',()=>setWildRoute(state,site,route),()=>`Route set · ${label}`),post.route!==route);
  choice('Auto',undefined,gameArt('map'));
  choice('Frostpost',null,siteArt(depot));
  for(const relay of wildRelayOptions(state,site))choice(relay.name,relay,wildPicture(wildDepot));
  wildButton(root,'Back',site.name,gameArt('back'),()=>wildSite(site));
}
function wildDepotPanel(root,site,post){
  const up=wildSection(root,'Way station');
  const space=state.bag.some((n,k)=>n&&wildStorageRoom(state,site,k)>0);
  wildButton(up,'Unload all','Excess stays in your pack',gameArt('pack'),()=>wildRun(site,'unload',()=>unloadWild(state,site,emit)>0,()=>'Pack unloaded · Excess kept'),space,'unload');
  const cap=wildPrices.capacity[post.level];
  if(cap)wildButton(up,`Expand storage · $${cap}`,`${wildCap(post)} → ${relayCaps[post.level+1]} each`,gameArt('build'),
    ()=>wildRun(site,'capacity',()=>upgradeWild(state,site,'capacity'),()=>`Storage increased to ${wildCap(post)} each`),state.cash>=cap,'capacity');
  const price=wildPrices.team[post.sleds.length-1];
  if(price)wildButton(up,`Add sled · $${price}`,'Haul up to 20 more items per trip',gameArt('cart'),
    ()=>wildRun(site,'sled',()=>upgradeWild(state,site,'sled'),()=>'Sled added'),state.cash>=price,'sled');
  const links=wildSites.filter(s=>s.post(state)?.sleds.length&&wildDestination(state,s)===site);
  wildInfo(up,gameArt('map'),'Receiving from',links.map(s=>s.name).join(', ')||'No camps linked · Farther camps route here automatically');
  const fleet=wildSection(root,`To Frostpost · ${post.delivered} delivered`);
  post.sleds.forEach((sled,i)=>wildInfo(fleet,gameArt('cart'),`Sled ${i+1}`,wildSledText(sled)));
}
function wildRemove(site){
  const post=site.post(state);
  if(!post)return wildSite(site);
  const refund=wildRefund(post),crew=wildCrew(state,site),stored=wildSum(post.stock),load=post.sleds.reduce((n,a)=>n+wildSum(a.stock),0);
  const blocks=[
    crew&&`Release ${crew.name} first.`,
    stored&&`Take the ${stored} stored goods first.`,
    load&&`Wait for the sleds to unload ${load} goods.`,
    wildIncoming(state,site)&&'Wait for incoming sleds to arrive.',
    outpostTrain(state,site)&&'Wait for the freight train to return.',
    !atWildSite(state,site)&&'Walk back to this clearing first.'
  ].filter(Boolean);
  const root=wildView(`Remove ${wildName(post.kind).toLowerCase()}?`,`<strong>Full refund: $${refund}</strong><br>Covers the building and upgrades. Hire fees are not refunded.`,wildArt(post));
  if(blocks.length)root.append(inNode('p','wild-status failed',blocks.join('<br>')));
  const section=wildSection(root,'');
  wildButton(section,'Keep outpost','Back to the site',gameArt('back'),()=>wildSite(site,'remove'),true,'keep');
  wildButton(section,'Confirm removal',`Recover $${refund}`,gameArt('remove'),
    ()=>wildRun(site,'all',()=>removeWild(state,site),()=>`Outpost removed · +$${refund}`),!blocks.length,'confirm').classList.add('remove-site');
  wildFocus(root,'keep');
}
