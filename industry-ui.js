// Town production chains and their workshops.
const inChains=[
  ['Forest','Furniture',[0,3,6]],
  ['Forest','Fuel briquettes',[0,7,8]],
  ['Bears','Sausages',[1,9]],
  ['Bears','Leather coats',[10,11]],
  ['Fishing','Canned fish',[2,12,13]]
].map(([group,name,steps])=>({group,name,steps}));
const inPlantTip='Workshops take inputs from your pack: walk in carrying them.';

function inSite(k){return plots[producer[k]]}
function inStatus(site){
  if(state.plants[site.plant])return {kind:'built',text:'Built'};
  const tile=tiles.find(t=>t.site===site);
  if(tile)return {kind:'buy',tile,text:`For sale · $${tile.price??site.price}`};
  return {kind:'locked',text:requirement(state,site)||'Not available yet'};
}
function inFlow(steps){
  return `<span class="in-flow">${steps.map(k=>`<span class="in-step">${icon(k)}<span class="in-n">${state.warehouse[k]??0}</span></span>`).join('<span class="in-arrow">›</span>')}</span>`;
}
function inNode(tag,className,html){
  const el=document.createElement(tag);
  el.className=className;el.innerHTML=html;
  return el;
}
function inView(title,lead,art){
  dialog(title,lead,art);
  const root=inNode('div','in','');
  $('#list').append(root);
  return root;
}
// In-menu navigation keeps the dialog open; world actions use option(), which closes it first.
function inButton(parent,html,action,enabled=true,key=''){
  const b=inNode('button','in-row',html);
  b.type='button';b.disabled=!enabled;b.onclick=action;b.dataset.inKey=key;
  parent.append(b);
  return b;
}
function inOption(parent,label,detail,enabled,action,art){
  option(label,detail,enabled,action,art,parent);
}
function inFocus(root,key){
  const buttons=[...root.querySelectorAll('button:not(:disabled)')];
  (buttons.find(b=>b.dataset.inKey===key)||buttons[0])?.focus();
}
function inTag(kind,text){return `<span class="in-tag in-${kind}">${text}</span>`}

function industryMenu(focus){
  const root=inView('Industry','Choose a production chain. Numbers show depot stock.');
  inButton(root,'‹ Back to Build',buildingMenu).classList.add('in-back');
  let section;
  for(const [n,chain] of inChains.entries()){
    if(section?.dataset.group!==chain.group){
      section=inNode('section','in-group',`<h3 class="in-h">${chain.group}</h3>`);
      section.dataset.group=chain.group;root.append(section);
    }
    const sites=chain.steps.map(inSite).filter(Boolean);
    const built=sites.filter(s=>inStatus(s).kind==='built').length;
    const next=sites.find(s=>inStatus(s).kind!=='built');
    const status=next&&inStatus(next);
    const tag=!next?inTag('built','Complete'):status.kind==='buy'?inTag('buy',`$${status.tile.price??next.price}`):inTag('locked',`${built}/${sites.length}`);
    const detail=!next?`${sites.length} built`:status.kind==='buy'?`Next: ${next.name}`:`Next: ${next.name} · ${status.text}`;
    inButton(section,`${siteArt(next??sites.at(-1))}<span class="in-copy"><span class="in-top"><span class="in-name">${chain.name}</span>${tag}</span>${inFlow(chain.steps)}<small>${detail}</small></span>`,()=>inChain(n),true,String(n));
  }
  inFocus(root,focus);
}

function inChain(n,focus){
  const chain=inChains[n];
  const root=inView(`${chain.group} · ${chain.name}`,inFlow(chain.steps));
  for(const k of chain.steps){
    const site=inSite(k);
    if(!site){
      root.append(inNode('p','in-note',`${icon(k)} ${goods[k]}: gathered by hand or by your crew.`));
      continue;
    }
    const status=inStatus(site);
    const tag=inTag(status.kind,status.kind==='locked'?'Locked':status.kind==='buy'?`$${status.tile.price}`:'Built');
    inButton(root,`${siteArt(site)}<span class="in-copy"><span class="in-top"><span class="in-name">${site.name}</span>${tag}</span><small>2 ${icon(site.input)} → 1 ${icon(k)} ${goods[k]}</small>${status.kind==='locked'?`<small>${status.text}</small>`:''}</span>`,()=>inDetail(n,site),true,site.name);
  }
  root.append(inNode('p','in-note',inPlantTip));
  inButton(root,'‹ All chains',()=>industryMenu(String(n))).classList.add('in-back');
  inFocus(root,focus);
}


function inDetail(n,site){
  const k=site.output,status=inStatus(site);
  const lines=[];
  if(status.kind==='built'){
    const p=state.plants[site.plant];
    lines.push(plantStorage(p),`${icon(site.input)} ${p.input} queued · ${icon(k)} ${p.output} ready`,`Speed ${p.speed}/4${p.rail?' · Rail linked':''}`,warm(state,site)?'Heated':'Cold · 65% speed. A lit district furnace heats the whole town.');
  }
  if(status.kind==='built')lines.push(`${icon(k)} depot ${state.warehouse[k]}/${depotCap(state)}`);
  else lines.push(status.text);
  lines.push(`2 ${goods[site.input]} → 1 ${goods[k]}. ${inPlantTip}`);
  const root=inView(site.name,lines.join('<br>'),siteArt(site));
  if(status.kind==='built'){
    inOption(root,'Walk here','Deliver from your pack',true,()=>go(site),roleArt(-1));
    inOption(root,`Take ${goods[site.input]}`,'Collect inputs from the depot',state.warehouse[site.input]>0&&packRoom(state,site.input)>0,()=>go(depot,site.input),icon(site.input));
    inOption(root,'Depot','Unload all carried goods that fit',true,()=>go(depot),siteArt(depot));
    const c=state.counters[marketLane[k]];
    if(c)inOption(root,'Go to counter',c.k===null?'Counter idle':`Selling ${goods[c.k]}`,c.k!==null,()=>go(c),marketArt(c.k??k));
  }else if(status.kind==='buy'){
    inOption(root,`<span>$${status.tile.price}</span>Build ${site.name}`,'Walk to the price square',true,()=>go(status.tile),gameArt('build'));
  }
  if(status.kind==='built'||status.kind==='buy'){
    const lot=state.layout.plotOf(site);
    inOption(root,'Manage plot',lot.label,true,()=>plotMenu(lot),gameArt('layout'));
    if(status.kind==='built'&&state.shop)inOption(root,'Railway','Manage deliveries and connections',true,()=>railMenu(),gameArt('train'));
  }
  if(inside(state,locationOf(state,site)))inOption(root,'Show on map','',true,()=>camera.inspect(site),gameArt('map'));
  inButton(root,'‹ Back',()=>inChain(n,site.name)).classList.add('in-back');
  inFocus(root);
}
