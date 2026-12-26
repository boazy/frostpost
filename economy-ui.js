// Field journal: economy dashboard. The game pauses while the menu is open,
// so each view is a single snapshot of the ledger in economy.js.
let economyLongView=false;
const econSupply=k=>producer[k]>=0?`Make more at the ${plots[producer[k]].name}.`:
  k<3?`Hire more ${roles[k].toLowerCase()}s or open a wilderness camp.`:
  k===10?'Hunters bring hides with every bear. Hire more hunters.':
  `Build up ${remoteWorks[k]?.site.name??'its settlement'} and ship it home.`;
const econSupplyMenu=k=>producer[k]>=0?['Industry',()=>industryMenu()]:k<3||k===10?['Crew',()=>crew()]:['Travel',()=>settlementMenu()];
const econReserves=['Reserves',()=>$('#reserves').click()];
const econCrew=['Crew',()=>crew()];

// Returns {group, title, fix, open:[label, action]}, or null once the site is gone.
function econIssue(s,{kind,index}){
  const K=economyKind;
  if(kind===K.idle){
    const n=availableSettlers(s).length;
    return {group:'Idle crew',title:n?`${n} settler${n>1?'s':''} without a job`:'Settlers were waiting for work',
      fix:'Hire them as gatherers, porters, clerks or a stoker.',open:econCrew};
  }
  if(kind===K.crew){
    if(index>2)return null;
    const fix=['No trees are left within reach. Claim more land, or move loggers to a wilderness camp.',
      'No bears are left near town. Claim more land, or open a hunting lodge in the wilderness.',
      'The ponds are fished out and refill slowly. Build an ice fishing hut in the wilderness.'][index];
    return {group:'Idle crew',title:`${roles[index]}s stand idle`,fix,open:['Wilderness',()=>wildMenu()]};
  }
  if(kind===K.wildCrew||kind===K.wildFull){
    const site=wildSites[index];
    if(!site?.post(s))return null;
    const open=['Wilderness',()=>wildMenu(site)];
    return kind===K.wildCrew?{group:'Idle crew',title:`${site.name} has nothing left in range`,
      fix:'Extend its range, plant a nursery with a forester, or move the crew.',open}:
      {group:'Storage',title:`${site.name} storage is full`,fix:'Its crew stops when storage fills. Upgrade the sled team, set a relay route or raise storage.',open};
  }
  if(kind===K.depot){
    if(!goods[index])return null;
    return {group:'Storage',title:`Depot full of ${goods[index]} · ${s.warehouse[index]}/${depotCap(s)}`,
      fix:'Deliveries wait outside. Upgrade the depot, sell more or feed a workshop.',open:['Buildings',()=>buildingsMenu()]};
  }
  if(kind>=K.plantFull&&kind<=K.plantHaul){
    const site=plots[index];
    if(!site||!s.plants[index])return null;
    const k=kind===K.plantFull?site.output:site.input;
    if(kind===K.plantFull){
      const full=s.warehouse[k]>=depotCap(s);
      return {group:'Storage',title:`${site.name} is full of ${goods[k]}`,
        fix:full?`Its output has nowhere to go: the depot is full of ${goods[k]}.`:'Collect it faster: hire a porter or lay rail to the workshop.',
        open:full?['Buildings',()=>buildingsMenu()]:econCrew};
    }
    if(kind===K.plantStarved)return {group:'Supply',title:`${site.name} is out of ${goods[k]}`,fix:econSupply(k),open:econSupplyMenu(k)};
    if(kind===K.plantReserve)return {group:'Reserves',title:`Your ${goods[k]} reserve idles the ${site.name}`,
      fix:'Only stock above a reserve is processed. Lower it to keep the workshop running.',open:econReserves};
    return {group:'Hauling',title:`${site.name} waits for ${goods[k]} deliveries`,
      fix:'The depot has stock but nobody brings it. Hire a porter, lay rail or raise its supply priority.',open:['Supplies',()=>deliveryMenu()]};
  }
  if(kind>=K.stallEmpty&&kind<=K.stallHaul||kind===K.clerk){
    const b=s.counters[index],k=b?.k;
    if(k==null||!boothNames[index])return null;
    const stall=`${boothNames[index]} stall`;
    if(kind===K.clerk)return {group:'Market',title:`Customers queue at the ${stall}`,
      fix:'Without a clerk, nobody serves them while you are elsewhere or away.',open:econCrew};
    if(kind===K.stallEmpty)return {group:'Supply',title:`${stall} sold out of ${goods[k]}`,fix:econSupply(k),open:econSupplyMenu(k)};
    if(kind===K.stallReserve)return {group:'Reserves',title:`Your ${goods[k]} reserve keeps the ${stall} empty`,
      fix:'Only stock above a reserve is sold. Lower it to serve waiting customers.',open:econReserves};
    return {group:'Hauling',title:`${stall} waits for ${goods[k]}`,
      fix:'Customers queue while the depot has stock. Hire a porter or lay market rail.',open:['Supplies',()=>deliveryMenu()]};
  }
  if(kind===K.haulBusy)return {group:'Hauling',title:'Every porter and train is busy',
    fix:'Goods wait for pickup. Hire another porter, add a locomotive or lay rail on busy routes.',open:econCrew};
  if(kind===K.haulNone)return {group:'Hauling',title:'Nobody hauls goods between buildings',
    fix:'Workshops and stalls rely on your own trips. Hire a porter to move goods for you.',open:econCrew};
  if(kind===K.fuel)return {group:'Heat',title:'The furnace is out of fuel',
    fix:'Cold workshops and stalls run at 65% speed. Stock logs, hire a stoker or lay a fuel rail.',open:['Furnace',()=>furnaceMenu()]};
  if(kind===K.settleFull){
    const site=remoteWorks[index]?.site,post=site?.post(s);
    if(!post)return null;
    const fix=post.localTrade?'Local trade sells slowly. Switch to train dispatch to ship more home.':
      !post.dispatch?'Hire a dispatcher to ship goods home, or switch on local trade.':
      post.paused?'Its dispatcher is paused. Resume shipments to free space.':
      'Trains cannot keep up. Buy express service or use it further along the chain.';
    return {group:'Storage',title:`${site.name} is full of ${goods[index]}`,fix,open:['Travel',()=>settlementMenu()]};
  }
  return null;
}

const econRate=n=>!n?'–':n<9.95?n.toFixed(1):Math.round(n).toLocaleString();
const econMoney=n=>`$${Math.round(n).toLocaleString()}`;
function econTime(seconds){
  const m=Math.floor(seconds/60);
  return m?`${m} min`:`${Math.floor(seconds)} s`;
}

function economyMenu(){
  const page=journalView('economy','Rates cover recent play and time away.'+(state.economy.estimated?' Earlier totals are estimated from recorded sales.':''));
  const root=inNode('div','econ','');
  page.append(root);
  const t=economyTotals(state);
  root.append(inNode('div','econ-totals',`
    <div class="econ-tile econ-now">${gameArt('gold')}<strong>${econMoney(economyIncomeRate(state))}<small>/min</small></strong><small>Sales now</small></div>
    <div class="econ-tile"><strong>${econMoney(t.revenue)}</strong><small>Earned all-time</small></div>
    <div class="econ-tile"><strong>${Math.round(t.harvested).toLocaleString()}</strong><small>Harvested</small></div>
    <div class="econ-tile"><strong>${Math.round(t.produced).toLocaleString()}</strong><small>Produced</small></div>`));
  econBottlenecks(root);
  const chart=inNode('section','econ-card econ-chart','');
  root.append(chart);
  econChart(chart);
  econGoods(root);
}

function econBottlenecks(root){
  const now=economyScan(state,[]),items=[];
  for(const issue of economyIssues(state)){
    const text=econIssue(state,issue);
    if(text)items.push({...text,now:now.includes(issue.id)});
  }
  const section=inNode('section','econ-card econ-issues',`<h3>Bottlenecks${items.length?` <b>${items.length}</b>`:''}</h3>`);
  root.append(section);
  if(!items.length){
    section.append(inNode('small','econ-clear',state.economy.clock<40?'Watching for recurring shortages. The first results take 40 seconds of play.':'Nothing has held production back in recent checks.'));
    return;
  }
  let target=section;
  for(const [i,item] of items.sort((a,b)=>b.now-a.now).entries()){
    if(i===5){
      target=inNode('details','econ-more',`<summary>Show ${items.length-i} more</summary>`);
      section.append(target);
    }
    const row=inNode('article',`econ-issue${item.now?'':' easing'}`,
      `<div><span class="econ-tag">${item.group}</span>${item.now?'':'<span class="econ-tag easing">Easing</span>'}<strong></strong><small></small></div>`);
    row.querySelector('strong').textContent=item.title;
    row.querySelector('small').textContent=item.fix;
    const [label,action]=item.open;
    const button=inNode('button','econ-go',`${label} ›`);
    button.type='button';button.onclick=action;
    button.setAttribute('aria-label',`${label}: ${item.title}`);
    row.append(button);
    target.append(row);
  }
}

function econChart(section){
  const long=economyLongView,bars=economyHistory(state,long);
  let max=0,total=0,away=false;
  for(const b of bars){max=Math.max(max,b.revenue);total+=b.revenue;away||=b.away>=.5&&b.seconds>0}
  const width=bars.length*10,scale=max?92/max:0;
  const rects=bars.map((b,i)=>{
    if(!b.seconds)return '';
    const h=b.revenue?Math.max(2,b.revenue*scale):1;
    return `<rect x="${i*10+1}" y="${100-h}" width="8" height="${h}" class="${b.away>=.5?'away':''}${b.revenue?'':' empty'}"/>`;
  }).join('');
  const span=long?'20 min':'minute',range=long?'8 hours':'30 minutes';
  section.innerHTML=`<h3>Revenue <small>${econMoney(total)} in the last ${range}</small></h3>
    <div class="econ-range" role="group" aria-label="Revenue period"></div>
    <figure><span class="econ-max">${econMoney(max)} per ${span}</span>
    <svg viewBox="0 0 ${width} 100" preserveAspectRatio="none" role="img" aria-label="${econMoney(total)} earned in the last ${range}, at most ${econMoney(max)} per ${span}">
    <line x1="0" y1="100" x2="${width}" y2="100"/>${rects}</svg>
    <figcaption><span>${long?'8 h ago':'30 min ago'}</span>${away?'<span class="econ-key"><i></i>Away</span>':''}<span>Now</span></figcaption></figure>`;
  if(!max)section.querySelector('figure').replaceChildren(inNode('small','econ-clear','No sales in this period. Serve customers at a stall or assign a clerk.'));
  const group=section.querySelector('.econ-range');
  for(const [label,value] of [['30 min',false],['8 hours',true]]){
    const b=inNode('button','',label);
    b.type='button';b.setAttribute('aria-pressed',String(value===long));
    b.onclick=()=>{if(economyLongView===value)return;economyLongView=value;econChart(section);section.querySelector('[aria-pressed=true]').focus({preventScroll:true})};
    group.append(b);
  }
}

function econGoods(root){
  const seconds=economyWindow(state),cap=depotCap(state),rows=[];
  for(const k of goods.keys()){
    const made=economyRate(state,'made',k),used=economyRate(state,'used',k),sold=economyRate(state,'sold',k),held=state.warehouse[k];
    if(!made&&!used&&!sold&&!held)continue;
    const net=made-used-sold,trend=Math.abs(net)<.05?'':net>0?'up':'down';
    rows.push(`<tr><th scope="row"><span class="econ-good">${icon(k)}<span>${goods[k]}</span></span></th><td class="made">${econRate(made)}</td><td class="used">${econRate(used)}</td><td class="sold">${econRate(sold)}</td>`+
      `<td class="held${held>=cap?' full':''}"><span class="${trend}" aria-label="${trend?`${trend==='up'?'Rising':'Falling'} ${econRate(Math.abs(net))} per minute`:'Steady'}"></span>${held.toLocaleString()}</td></tr>`);
  }
  const note=seconds<economyMinute?`Measuring · ${econTime(seconds)} of play so far`:`Per minute over the last ${econTime(seconds)}`;
  const section=inNode('section','econ-card econ-goods',`<h3>Goods flow <small>${note}</small></h3>`);
  section.append(rows.length?inNode('table','',`<thead><tr><th scope="col">Good</th><th scope="col">Made</th><th scope="col">Used</th><th scope="col">Sold</th><th scope="col">Depot</th></tr></thead><tbody>${rows.join('')}</tbody>`):
    inNode('small','econ-clear','Harvest, process or sell goods to see their rates here.'));
  root.append(section);
}
