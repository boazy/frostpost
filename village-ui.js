// Settlement dialogs: town growth, named crew assignments and delivery priorities.
// Names and reasons are escaped; nothing from the save is inserted as raw HTML.
// Pictures come from the shared art helpers and are decorative; every control keeps a text label.
const vgLimit=12;
const vgLevels=['Normal','High','Urgent'];
const vgGear=[
  {key:'boots',art:'boots',name:'Fur boots',detail:'+20% walking speed for every settler'},
  {key:'packs',art:'pack',name:'Pack frames',detail:'+2 porter capacity · gatherers bring one more batch per trip'}
];
const vgGroups={0:'Gathering',1:'Gathering',2:'Gathering',7:'Hauling',6:'Stalls',11:'Furnace'};
const vgGroupArt={Gathering:'axe',Hauling:'cart',Stalls:'market',Furnace:'flame'};
const vgDuties={0:'Fells trees for Logs',1:'Hunts for Meat and Hides',2:'Fishes the ponds',7:'Carries goods on routes without rails',6:'Serves this stall only',11:'Feeds the furnace from the depot'};
// Per view: scroll offset and focused control, captured on every click inside the dialog.
const vgMemory={};
let vgView=null,vgBack=null,vgReady=false;

function vgEsc(text){return String(text??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`)}
function vgTime(seconds){
  const s=Math.max(0,Math.ceil(seconds));
  return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
}
function vgNode(tag,className,html=''){
  const el=document.createElement(tag);
  if(className)el.className=className;
  el.innerHTML=html;
  return el;
}
function vgScroller(){return $('#list .vg-tabs')?$('#list'):modal}
function vgInit(){
  if(vgReady)return;
  vgReady=true;
  modal.addEventListener('click',e=>{
    if(!vgView||!modal.open||!$('#list .vg'))return;
    vgMemory[vgView]={scroll:vgScroller().scrollTop,focus:e.target.closest?.('[data-vg-key]')?.dataset.vgKey,
      gear:!!$('#list .vg-equipment[open]')};
  },true);
}
// Entry points start at the top; returning from a sub-view or acting in place keeps position.
function vgOpen(key,title,lead,restore){
  vgInit();
  if(!restore)delete vgMemory[key];
  vgView=key;
  dialog(title,lead);
  const root=vgNode('div','vg');
  root.dataset.vgView=key;
  $('#list').append(root);
  return root;
}
function vgSettle(root){
  const memory=vgMemory[root.dataset.vgView];
  if(!memory)return;
  vgScroller().scrollTop=memory.scroll;
  const target=memory.focus&&[...root.querySelectorAll('[data-vg-key]')].find(el=>el.dataset.vgKey===memory.focus);
  if(target&&!target.disabled)target.focus({preventScroll:true});
}
function vgButton(parent,className,html,action,key){
  const b=vgNode('button',className,html);
  b.type='button';
  b.onclick=action;
  if(key)b.dataset.vgKey=key;
  parent.append(b);
  return b;
}
// Reuses the shared option(): closes, runs the action, saves. Moved into our layout.
function vgOption(parent,label,detail,enabled,action,key){
  option(label,detail,enabled,action);
  const b=$('#list').lastElementChild;
  if(key)b.dataset.vgKey=key;
  parent.append(b);
  return b;
}
// Picture frame; the size comes from the frame class, the picture keeps its proportions.
function vgArt(html,className=''){return `<span class="vg-art${className?' '+className:''}" aria-hidden="true">${html}</span>`}
// Picture card button: art, title, short detail and a price or status pill.
function vgCard(parent,{art,title,detail='',price='',enabled,action,key,className=''}){
  const b=vgOption(parent,`${art}<span class="vg-opt-title">${title}</span>${price}`,detail,enabled,action,key);
  b.classList.add('vg-card');
  if(className)b.classList.add(...className.split(' '));
  return b;
}
// Tones: gold for money, free for no cost, now for the current state, plain for counts.
function vgPrice(text,tone='gold'){return `<span class="vg-price vg-p-${tone}">${text}</span>`}
function vgCost(cost,afford=true){return cost?vgPrice(`$${cost}`,afford?'gold':'dear'):vgPrice('Free','free')}
function vgSection(root,title,aside='',art=''){
  const section=vgNode('section','vg-section',
    `<h3 class="vg-h">${art?vgArt(art,'vg-h-art'):''}<span class="vg-h-text">${title}</span>${aside?`<span class="vg-aside">${aside}</span>`:''}</h3>`);
  root.append(section);
  return section;
}
function vgNote(parent,html){parent.append(vgNode('p','vg-note',html))}
function vgFind(id){return residents(state).find(p=>p.resident===id)}
function vgJobKey(job){return `${job.k}:${job.stall??''}`}
function vgFindJob(key){return jobs(state).find(j=>vgJobKey(j)===key)}
function vgHolds(p,job){return p.k===job.k&&(job.k!==6||p.stall===job.stall)}
function vgWorking(p){return p.k!=null&&p.k>=0&&!p.arriving}
function vgCandidates(job){
  return [...availableSettlers(state),...residents(state).filter(p=>vgWorking(p)&&!vgHolds(p,job))];
}
// What the job works with: its resource, the stall's goods, or the porter's cart and stoker's flame.
function vgJobBadge(job){
  if(job.k<3)return icon(job.k);
  if(job.k===6)return icon(state.counters[job.stall]?.k??job.stall);
  return gameArt(job.k===7?'cart':'flame');
}
// Worker in uniform with a corner badge naming what they handle.
function vgJobArt(job,className='vg-job-art'){
  return vgArt(`${roleArt(job.k)}<span class="vg-badge">${vgJobBadge(job)}</span>`,className);
}
function vgHue(p){return Math.round((Number(p.resident)||0)*137.508%360)}
function vgStatus(p){return p.arriving?' vg-arriving':p.k===-1?' vg-free':p.paused?' vg-paused':''}
function vgPortrait(p,className='vg-portrait'){
  return `<span class="vg-art ${className}${vgStatus(p)}" style="--vg-hue:${vgHue(p)}" aria-hidden="true">${personArt(p)}</span>`;
}
function vgRole(p){
  if(p.arriving)return 'Arriving';
  return jobTitle(p)+(p.paused?' · paused':'')+(p.returning?' · heading home':'');
}
function vgChip(parent,p,tag){
  return vgButton(parent,'vg-chip'+vgStatus(p),
    `${vgPortrait(p)}<span class="vg-chip-text"><span class="vg-name">${vgEsc(p.name)}</span>${tag?`<span class="vg-tag">${vgEsc(tag)}</span>`:''}</span>`,
    ()=>vgPerson(p.resident),'p'+p.resident);
}
function vgArrival(){
  const t=nextArrival(state);
  return t===Infinity?'Every bed is taken · add beds to grow':`Next settler in ${vgTime(t)} of play`;
}
function vgPercent(){return Math.round(Math.min(1,Math.max(0,state.village.progress))*100)}
function townView(current,restore=false){
  const root=vgOpen(current,'Town','',restore);
  const nav=vgNode('nav','vg-tabs');
  nav.setAttribute('aria-label','Town views');
  const waiting=shortages(state).length;
  for(const [key,label,art,open] of [
    ['build','Build',gameArt('build'),buildingMenu],
    ['buildings','Buildings',gameArt('layout'),()=>buildingsMenu()],
    ['homes','Homes',siteArt(cabins[0]),()=>villageMenu()],
    ['crew','Crew',gameArt('crew'),()=>crew()],
    ['supply','Supplies',gameArt('cart'),()=>deliveryMenu()]
  ]){
    const count=key==='supply'&&waiting?`<span class="vg-count">${waiting}<span class="vg-sr"> waiting</span></span>`:'';
    const b=vgButton(nav,'vg-tab',`${vgArt(art,'vg-tab-art')}<span class="vg-tab-label">${label}</span>${count}`,()=>{
      if(current!==key){
        open();
        $('#list .vg-tab[aria-current]')?.focus({preventScroll:true});
      }
    },'tab-'+key);
    if(key===current)b.setAttribute('aria-current','page');
  }
  root.append(nav);
  $('#list').scrollTop=0;
  const wallet=vgNode('span','vg-wallet',`${gameArt('gold')}$${state.cash.toLocaleString()}`);
  $('#menu-title').append(wallet);
  return root;
}
function vgBackButton(root,label){
  const back=vgBack;
  vgButton(root,'vg-back',`${vgArt(gameArt('back'),'vg-icon')}<span>${label}</span>`,()=>back(true),'back');
}
function vgGrowth(root){
  const v=state.village,bedCount=beds(state),pop=population(state),heated=warmth(state);
  const surplusFood=provisions(state);
  const supply=surplusFood.reduce((sum,n)=>sum+n,0);
  const warmBonus=heated/bedCount;
  const rate=arrivalRate(state)*90;
  const full=nextArrival(state)===Infinity;
  const section=vgSection(root,'Growth',`${vgArt(gameArt('speed'),'vg-aside-art')}${rate.toFixed(1)}× speed`,gameArt('pine'));
  section.append(vgNode('div','vg-arrival',
    `${vgArt(gameArt('gate'),'vg-arrival-art')}<span class="vg-arrival-body"><span class="vg-arrival-text" data-vg-live="arrival">${vgArrival()}</span>
    <span class="vg-bar${full?' vg-full':''}" data-vg-live="bar" role="progressbar" aria-label="Next arrival" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${full?100:vgPercent()}"><i style="width:${full?100:vgPercent()}%"></i></span></span>`));
  const stats=vgNode('div','vg-stats');
  const stat=(art,label,value,hint,good)=>stats.append(vgNode('div',`vg-stat ${good?'vg-ok':'vg-warn'}`,
    `${vgArt(art,'vg-stat-art')}<strong class="vg-stat-value">${value}</strong><span class="vg-stat-label">${label}</span><span class="vg-stat-hint">${hint}</span>`));
  stat(siteArt(cabins[0]),'Beds',`${pop}/${bedCount}`,full?'Full · build or upgrade':`${bedCount-pop} free`,!full);
  stat(gameArt('flame'),'Warmth',`${heated}/${bedCount}`,heated<bedCount?`+${warmBonus.toFixed(1)}× · heat more cabins`:'+1× · all heated',heated>=bedCount);
  stat(icon(5),'Food',`${v.food}/${vgLimit}`,v.food?'+1× · 1 per arrival':'No bonus · stock food',v.food>0);
  stat(icon(11),'Coats',`${v.coats}/${vgLimit}`,v.coats?'+1× · 1 per arrival':'No bonus · buy coats',v.coats>0);
  section.append(stats);
  const actions=vgNode('div','vg-pair');
  section.append(actions);
  const pantry=foodKinds.filter(k=>surplusFood[k]).map(k=>`<span class="vg-pantry">${icon(k)}${surplusFood[k]}</span>`).join(' ');
  vgCard(actions,{art:vgArt(icon(5),'vg-card-art'),title:'Stock food',price:vgPrice(`${v.food}/${vgLimit}`,'plain'),
    detail:v.food>=vgLimit?'Pantry is full':supply?`Moves up to 6 surplus · ${pantry}`:'No surplus food',
    enabled:supply>0&&v.food<vgLimit,action:()=>{donateFood(state);vgBack(true)},key:'food'});
  vgCard(actions,{art:vgArt(icon(11),'vg-card-art'),title:'Buy a coat',price:vgCost(coatPrice,state.cash>=coatPrice),
    detail:v.coats>=vgLimit?'Coat rack is full':state.cash<coatPrice?`Need $${coatPrice} · ${v.coats}/${vgLimit} ready`:`Warms one arrival · ${v.coats}/${vgLimit} ready`,
    enabled:state.cash>=coatPrice&&v.coats<vgLimit,action:()=>{buyCoat(state);vgBack(true)},key:'coat'});
  if(resourceOpen(state,11))vgCard(section,{art:vgArt(`${gameArt('pack')}<span class="vg-badge">${icon(11)}</span>`,'vg-card-art'),
    title:'Supply leather coats',detail:'Move up to six spare coats from the pack and depot',
    enabled:v.coats<vgLimit&&surplus(state,11)>0,action:()=>{donateCoats(state);vgBack(true)},key:'leather'});
}
function vgPips(level,max=3){
  max=Math.max(level,max);
  return `<span class="vg-pips" role="img" aria-label="Level ${level} of ${max}">${'<i class="vg-on"></i>'.repeat(level)}${'<i></i>'.repeat(max-level)}</span>`;
}
function vgHomes(root,focus){
  const homes=state.village.homes;
  const list=focus?[focus]:cabins;
  const section=vgSection(root,focus?'This cabin':'Housing',`${beds(state)} beds`,gameArt('build'));
  const rows=vgNode('div','vg-homes'+(focus?' vg-focus':''));
  section.append(rows);
  for(const site of list){
    const level=homes[site.cabin],tile=tiles.find(t=>t.site===site),locked=!level&&!tile;
    const heat=level?warm(state,site)?`<span class="vg-tag vg-warm">${vgArt(gameArt('flame'),'vg-tag-art')}Heated</span>`:'<span class="vg-tag vg-cold">Cold</span>':'';
    const status=level?`${homeBeds(level)} beds`:tile?'Ready to build':`Claim district ${site.cabin} first`;
    const card=vgNode('div','vg-home'+(level?'':' vg-unbuilt')+(locked?' vg-locked':''),
      `${vgArt(siteArt(site)+(locked?`<span class="vg-badge vg-lock">${gameArt('lock')}</span>`:''),'vg-home-art')}
      <span class="vg-home-info"><span class="vg-home-name">${vgEsc(site.name)}</span>
      <span class="vg-home-meta">${vgPips(level)}<span class="vg-home-beds">${status}</span></span>${heat}</span>`);
    rows.append(card);
    if(tile)vgCard(card,{art:vgArt(gameArt('build'),'vg-icon-art'),
      title:`${level?'Add beds':'Build'}<span class="vg-sr"> · ${vgEsc(site.name)}</span>`,
      detail:`${level?`${homeBeds(level)} → ${homeBeds(level+1)} beds`:`${homeBeds(1)} beds`} · walk to the price square`+(state.cash<tile.price?` · need $${tile.price}`:''),
      price:vgCost(tile.price,state.cash>=tile.price),enabled:true,action:()=>go(tile),key:'home'+site.cabin,className:'vg-home-action'});
    else if(focus&&level>=3)vgNote(card,'Fully upgraded.');
  }
}
function vgGearSection(root){
  const section=vgSection(root,'Settler gear','',gameArt('pack'));
  const pair=vgNode('div','vg-pair');
  section.append(pair);
  for(const gear of vgGear){
    const level=state.village[gear.key],price=upgradePrice(state,gear.key),max=level>=3;
    vgCard(pair,{art:vgArt(gameArt(gear.art),'vg-card-art'),title:`${gear.name} ${vgPips(level)}`,
      price:max?vgPrice('Max','now'):vgCost(price,state.cash>=price),
      detail:max?`${gear.detail} · fully upgraded`:state.cash<price?`Need $${price} · ${gear.detail}`:gear.detail,
      enabled:!max&&state.cash>=price,action:()=>{train(state,gear.key);vgBack(true)},key:'gear-'+gear.key});
  }
}
function villageMenu(cabin=null,restore=false){
  vgBack=again=>villageMenu(cabin,again);
  const root=cabin?vgOpen('cabin'+cabin.cabin,cabin.name,'',restore):townView('homes',restore);
  if(cabin){
    vgButton(root,'vg-back','‹ All homes',()=>villageMenu(),'homes');
    vgHomes(root,cabin);
  }else{
    vgGrowth(root);
    vgHomes(root,null);
  }
  vgSettle(root);
}

function crew(restore=false){
  const people=residents(state),ready=availableSettlers(state);
  vgBack=again=>crew(again);
  const root=townView('crew',restore);
  const gear=vgNode('details','vg-equipment',`<summary>${toolArt(1)} Crew tools & gear</summary>`);
  gear.open=!!vgMemory.crew?.gear;
  root.append(gear);
  vgCrewTools(gear);
  vgGearSection(gear);
  const free=vgSection(root,'Off duty',`${ready.length} ready · ${people.length} total`,gameArt('crew'));
  const chips=vgNode('div','vg-chips vg-ready');
  free.append(chips);
  for(const p of ready)vgChip(chips,p,p.trained?'Trained':'New');
  for(const p of people)if(p.arriving||p.k===-1&&p.returning)vgChip(chips,p,p.arriving?'Arriving':'Heading home');
  if(chips.childElementCount>6){
    const more=vgButton(free,'vg-more','',()=>setExpanded(!chips.classList.contains('expanded')),'more');
    function setExpanded(expanded){
      chips.classList.toggle('expanded',expanded);
      more.setAttribute('aria-expanded',String(expanded));
      more.textContent=expanded?'Show fewer settlers':`Show all ${chips.childElementCount} settlers`;
    }
    const focus=restore&&vgMemory.crew?.focus;
    setExpanded(!!focus&&[...chips.children].some((el,i)=>i>=6&&el.dataset.vgKey===focus));
  }
  if(!chips.childElementCount)vgNote(free,vgArrival());
  else vgNote(free,'Choose a settler to assign a job. Trained workers can switch for free.');
  let section=null,group=null;
  for(const job of jobs(state)){
    const name=vgGroups[job.k]||'Other';
    if(name!==group){group=name;section=vgSection(root,name,'',vgGroupArt[name]?gameArt(vgGroupArt[name]):'')}
    vgJobRow(section,job,people.filter(p=>!p.arriving&&vgHolds(p,job)));
  }
  vgSettle(root);
}
// Each gathering trade buys its own tools for every worker in it. The player's
// frontier tools stay personal, so the crew never gets a chainsaw.
function vgCrewTools(section){
  const grid=vgNode('div','vg-grid');
  section.append(grid);
  for(const k of [0,1,2]){
    const tool=crewTools[k],level=state.crewTools[k],price=crewToolPrice(state,k),max=price===Infinity;
    const name=tool.names[max?level:level+1],verb=k===2?'casting':'swing';
    const detail=max?`${crewSpeed[level]}× ${verb} speed · fully upgraded`:
      `${state.cash<price?`Need $${price} · `:''}${crewSpeed[level]}× → ${crewSpeed[level+1]}× ${verb} speed`;
    vgCard(grid,{art:vgArt(k<2?toolArt(Math.min(level+(max?0:1),2)):roleArt(2),'vg-card-art'),
      title:`${roles[k]} · ${name} ${vgPips(level,tool.fees.length)}`,
      price:max?vgPrice('Max','now'):vgCost(price,state.cash>=price),detail,
      enabled:!max&&state.cash>=price,action:()=>{upgradeCrewTool(state,k);vgBack(true)},key:'tools'+k});
  }
}
function vgJobRow(section,job,holders){
  const key=vgJobKey(job),h=state.heat;
  const row=vgNode('div','vg-job'+(job.locked?' vg-job-locked':''));
  const meta=holders.length?`${holders.length} working`:job.locked?vgEsc(job.locked):'Vacant';
  const head=vgNode('div','vg-job-head',
    `${vgJobArt(job)}<span class="vg-job-name">${vgEsc(job.title)}<span class="vg-job-meta">${meta}${job.locked?'':` · new hire <span class="vg-fee">$${job.fee}</span>`}</span></span>`);
  row.append(head);
  const actions=vgNode('div','vg-job-actions');
  head.append(actions);
  if(job.k===6)for(const p of holders){
    vgButton(actions,'vg-mini'+(p.paused?' vg-resume':''),p.paused?'Resume':'Pause',()=>{
      const clerk=vgFind(p.resident);
      if(clerk)clerk.paused=!clerk.paused;
      save();crew(true);
    },'pause'+p.resident).setAttribute('aria-label',`${p.paused?'Resume':'Pause'} ${p.name}`);
  }
  if(job.k===11&&(h.rail||holders.length)){
    vgButton(actions,'vg-mini'+(h.auto?'':' vg-resume'),h.auto?'Pause':'Resume',()=>{h.auto=!h.auto;save();crew(true)},'stoke')
      .setAttribute('aria-label',`${h.auto?'Pause':'Resume'} ${h.rail?'fuel rail':'stoker'}`);
  }
  if(!job.locked){
    const nobody=!vgCandidates(job).length;
    const add=vgButton(actions,'vg-mini vg-add','<span class="vg-plus" aria-hidden="true">+</span>Assign',()=>vgPick(key),'assign'+key);
    add.setAttribute('aria-label',`Assign ${job.title}`);
    add.disabled=nobody;
    if(nobody)add.title='Nobody available';
  }
  const people=vgNode('div','vg-chips vg-holders');
  for(const p of holders)vgChip(people,p,p.paused?'Paused':p.returning?'Heading home':p.outpost?.name??'');
  if(job.k===11&&h.rail)people.append(vgNode('span','vg-empty',`Fuel rail ${h.auto?'refills':'paused · will not refill'} the furnace`));
  else if(job.k===11&&holders.length&&!h.auto)people.append(vgNode('span','vg-empty','Paused · will not refill the furnace'));
  else if(!holders.length&&!job.locked)people.append(vgNode('span','vg-empty',vgEsc(vgDuties[job.k]||'')));
  if(people.childElementCount)row.append(people);
  section.append(row);
}
// Large picture with a few lines of text; replaces the plain lead in sub-views.
function vgHero(root,art,html){root.append(vgNode('div','vg-hero',`${art}<span class="vg-hero-text">${html}</span>`))}
// Choose who fills a job: free settlers first, then workers moved from other jobs.
function vgPick(key,restore=false){
  const job=vgFindJob(key);
  if(!job||job.locked)return vgBack(true);
  const back=vgBack,ready=availableSettlers(state);
  const movers=residents(state).filter(p=>vgWorking(p)&&!vgHolds(p,job));
  const root=vgOpen('pick'+key,`Assign ${job.title}`,'',restore===true);
  vgBackButton(root,'Back');
  vgHero(root,vgJobArt(job,'vg-hero-art'),
    `<strong class="vg-hero-title">${vgEsc(vgDuties[job.k]||job.title)}</strong><span class="vg-hero-sub">New hire ${vgPrice(`$${job.fee}`)} · trained settlers move ${vgPrice('Free','free')}</span>`);
  const done=p=>()=>{assign(state,vgFind(p.resident),job);back(true)};
  const card=(section,p,detail)=>{
    const cost=assignmentCost(state,p,job);
    vgCard(section,{art:vgPortrait(p,'vg-portrait vg-card-portrait'),title:vgEsc(p.name),price:vgCost(cost,state.cash>=cost),
      detail:detail+(state.cash<cost?` · need $${cost}`:''),enabled:state.cash>=cost,action:done(p),key:'p'+p.resident});
  };
  if(ready.length){
    const section=vgSection(root,'Ready to work',`${ready.length}`,gameArt('crew'));
    const grid=vgNode('div','vg-grid');
    section.append(grid);
    for(const p of ready)card(grid,p,p.trained?'Trained · off duty':'New settler · hire');
  }
  if(movers.length){
    const section=vgSection(root,'Move from another job',`${movers.length}`,gameArt('move'));
    const grid=vgNode('div','vg-grid');
    section.append(grid);
    for(const p of movers)card(grid,p,`Now ${vgEsc(vgRole(p))}`);
  }
  if(!ready.length&&!movers.length)vgNote(root,`Nobody is available. <span class="vg-live" data-vg-live="arrival">${vgArrival()}</span>`);
  vgSettle(root);
}
function vgPerson(id,restore=false){
  const p=vgFind(id),back=vgBack;
  if(!p)return back(true);
  const root=vgOpen('person'+id,p.name,'',restore===true);
  vgBackButton(root,'Back');
  const tags=[
    p.arriving?'<span class="vg-tag vg-cold">Arriving</span>':p.trained?'<span class="vg-tag vg-good">Trained</span>':'<span class="vg-tag">New settler</span>',
    p.paused?'<span class="vg-tag vg-warm">Paused</span>':'',
    p.returning?'<span class="vg-tag">Heading home</span>':''
  ].join('');
  vgHero(root,vgPortrait(p,'vg-portrait vg-hero-art'),
    `<strong class="vg-hero-title">${vgEsc(p.arriving?'On the way in':jobTitle(p))}</strong><span class="vg-hero-tags">${tags}</span>`);
  if(p.arriving){
    vgNote(root,`Coming in through the gate. Assign them once they reach town. <span class="vg-live" data-vg-live="arrival">${vgArrival()}</span>`);
    vgSettle(root);
    return;
  }
  const quick=vgNode('div','vg-quick');
  if(p.k===6)vgButton(quick,'vg-mini'+(p.paused?' vg-resume':''),`${vgArt(gameArt('market'),'vg-icon')}${p.paused?'Resume serving':'Pause serving'}`,()=>{
    const clerk=vgFind(id);
    if(clerk)clerk.paused=!clerk.paused;
    save();vgPerson(id,true);
  },'pause');
  if(p.k===11)vgButton(quick,'vg-mini'+(state.heat.auto?'':' vg-resume'),`${vgArt(gameArt('flame'),'vg-icon')}${state.heat.auto?'Pause stoking':'Resume stoking'}`,()=>{
    state.heat.auto=!state.heat.auto;save();vgPerson(id,true);
  },'stoke');
  if(quick.childElementCount)root.append(quick);
  const section=vgSection(root,p.k===-1?'Give a job':'Move to','',gameArt(p.k===-1?'crew':'move'));
  const grid=vgNode('div','vg-grid');
  section.append(grid);
  for(const job of jobs(state)){
    const current=vgHolds(p,job),cost=assignmentCost(state,p,job),afford=state.cash>=cost;
    const detail=current?'Current job':job.locked?vgEsc(job.locked):afford?vgEsc(vgDuties[job.k]||''):`Need $${cost}`;
    vgCard(grid,{art:vgJobArt(job,'vg-card-job'),title:vgEsc(job.title),detail,
      price:current?vgPrice('Now','now'):vgCost(cost,afford),
      enabled:!current&&!job.locked&&afford,action:()=>{assign(state,vgFind(id),job);back(true)},key:'job'+vgJobKey(job),
      className:current?'vg-current':''});
  }
  if(p.k!==-1)vgCard(root,{art:vgArt(siteArt(cabins[0]),'vg-card-art'),title:'Take off duty',price:vgPrice('Free','free'),
    detail:'Returns any load to the depot · rehire later for free',enabled:true,
    action:()=>{assign(state,vgFind(id),{k:-1});back(true)},key:'idle'});
  vgSettle(root);
}

function deliveryMenu(restore=false){
  const waiting=shortages(state),levels=state.village.priorities;
  vgBack=again=>deliveryMenu(again);
  const root=townView('supply',restore);
  const lanes=freightLanes(state);
  const section=vgSection(root,'Waiting for supplies',`${waiting.length}`,gameArt('cart'));
  for(const [index,entry] of waiting.entries()){
    const k=entry.resource,name=entry.site.name||`${goods[entry.site.k]} stall`;
    const picture=siteArt(entry.site);
    const lane=lanes.find(l=>l.k===k&&railSite(state,l.to)===entry.site);
    const level=lane?lanePriority(state,lane):levels[k];
    const service=lane?.mode==='paused'?'Paused':`${vgLevels[level]} priority`;
    const row=vgNode('div','vg-short',
      `${vgArt(picture+(k!=null?`<span class="vg-badge">${icon(k)}</span>`:''),'vg-short-art')}<span class="vg-short-text"><strong>${vgEsc(name)}</strong><span class="vg-short-why">${vgEsc(entry.reason)}${k!=null?` · ${service} · ${stock(state,k)} in stock`:''}</span></span>`);
    const actions=vgNode('div','vg-short-actions');
    row.append(actions);
    if(k!=null&&level<2&&lane?.mode!=='paused')vgButton(actions,'vg-mini vg-urgent','Make urgent',()=>{
      if(lane)setLanePriority(state,lane,2);else levels[k]=2;
      save();deliveryMenu(true);
    },'urgent'+index).setAttribute('aria-label',`Make ${goods[k]} urgent`);
    vgOption(actions,`${vgArt(gameArt('move'),'vg-icon')}<span class="vg-opt-title">Go</span>`,'',true,()=>go(entry.site),'go'+index)
      .setAttribute('aria-label',`Walk to ${name}`);
    section.append(row);
  }
  if(!waiting.length)vgNote(section,'Every building has what it needs.');
  const list=vgSection(root,'Delivery priority','',gameArt('road'));
  vgNote(list,'Set defaults here. Override individual routes in Build → Railway.');
  for(const [k,name] of goods.entries()){
    const open=resourceOpen(state,k);
    if(!open&&k>=townGoods.length)continue;
    const row=vgNode('div','vg-priority'+(open?'':' vg-locked'),
      `<span class="vg-priority-name">${vgArt(icon(k)+(open?'':`<span class="vg-badge vg-lock">${gameArt('lock')}</span>`),'vg-priority-art')}<span class="vg-priority-label">${vgEsc(name)}<span class="vg-priority-stock">${open?`${stock(state,k)} in stock`:'Not open yet'}</span></span></span>`);
    const group=vgNode('div','vg-seg');
    group.setAttribute('role','radiogroup');
    group.setAttribute('aria-label',`${name} priority`);
    vgLevels.forEach((label,level)=>{
      const choice=vgNode('label','vg-seg-option',`<input type="radio" name="vg-pri-${k}" value="${level}"><span class="vg-seg-text">${label}</span>`);
      const input=choice.firstElementChild;
      input.checked=levels[k]===level;
      input.dataset.vgKey=`pri${k}-${level}`;
      input.onchange=()=>{
        if(!input.checked)return;
        levels[k]=level;save();
        vgMemory.supply={scroll:vgScroller().scrollTop,focus:input.dataset.vgKey};
        deliveryMenu(true);
      };
      group.append(choice);
    });
    row.append(group);
    list.append(row);
  }
  vgSettle(root);
}
