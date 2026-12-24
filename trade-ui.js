// Trading post menu and the wandering trader's camp on the town map (trade.js rules).
// In-menu actions re-render the current tab; the menu pauses the game, so countdowns hold still.
let tradeTab='trader';
const traderPalettes=[
  {canopy:'#d9673f',stripe:'#f2a65a',coat:'#8a4b33',trim:'#f0c27a',gem:'#ffb545'},
  {canopy:'#5263b5',stripe:'#8fb4ea',coat:'#3d4f7d',trim:'#bfe7f3',gem:'#8fe3f5'},
  {canopy:'#4f8a77',stripe:'#a9cfb0',coat:'#4b5a63',trim:'#d3dde6',gem:'#c9d6e2'}
];
function tradeHours(seconds){
  const hours=Math.max(1,Math.ceil(seconds/10));
  return hours<24?`${hours}h`:`${(seconds/240).toFixed(1).replace(/\.0$/,'')} days`;
}
function paintRelic(kind){
  if(kind==='amber'){
    c.beginPath();c.moveTo(0,-16);c.bezierCurveTo(11,-6,14,4,9,11);c.quadraticCurveTo(0,17,-9,11);c.bezierCurveTo(-14,4,-11,-6,0,-16);
    fill('#e98f2e',ink,2);
    oval(-1,4,7,8,'#ffc85a');oval(1,5,3.4,4,'#ffe59a');
    oval(3,7,1.7,1.1,'#6b3519');line(1.5,6,-.5,4.6,'#6b3519',.8);line(4.5,6,6.4,4.6,'#6b3519',.8);
    line(-5,-3,-2.5,-9,'#fff6d4',2);
  }else if(kind==='crystal'){
    const prism=(x,y,h,w,a)=>{
      c.save();c.translate(x,y);c.rotate(a);
      poly([0,-h,w,-h+w,w,0,0,w*.7,-w,0,-w,-h+w],'#9fe8f7',ink);
      poly([0,-h,w,-h+w,w,0,0,w*.7],'#5cbbe0');line(-w*.45,-h+w*1.2,-w*.45,-w*.4,'#f2fdff',1.6);
      c.restore();
    };
    oval(0,12,13,3.5,'#3b6da633');
    prism(-8,11,15,4.5,-.42);prism(8,11,14,4.5,.42);prism(0,12,26,6,0);
  }else{
    poly([-14,0,2,-8,15,-1,-1,7],'#dfe8f0',ink);
    poly([-14,0,-1,7,-1,14,-14,7],'#9aaec2',ink);poly([-1,7,15,-1,15,6,-1,14],'#6f849b',ink);
    line(-9,-.5,5,-6.5,'#ffffff',1.6);
    for(const [x,y] of [[-10,6.5],[-4.5,9.5],[4,9.5],[11,5.5]])oval(x,y,1.2,1.2,'#e7f0f7',ink);
    poly([-1,-3.5,3,-1.5,-1,.5,-5,-1.5],'#8fe3f5');
  }
}
function relicArt(kind){return picture('relic:'+kind,()=>paintRelic(kind),40,40,22)}
// A sled stall under a striped canopy, the trader beside it and a lantern pole.
function paintTrader(kind){
  const p=traderPalettes[kind];
  oval(-8,3,56,10,'#3b6da633');
  line(-62,1,8,1,'#6a4330',3.2);
  c.beginPath();c.moveTo(8,1);c.quadraticCurveTo(17,0,14,-8);c.strokeStyle='#6a4330';c.lineWidth=3.2;c.stroke();
  for(const x of [-52,-24,2])line(x,0,x,-8,'#6a4330',2.4);
  box(-60,-15,64,9,'#a76a3e',3,ink);line(-56,-11,0,-11,'#d79a5a',1.5);
  c.beginPath();c.moveTo(-58,-14);c.lineTo(-58,-38);c.quadraticCurveTo(-28,-64,2,-38);c.lineTo(2,-14);c.closePath();fill(p.canopy,ink,2);
  for(const x of [-46,-28,-10]){
    c.beginPath();c.moveTo(x,-14);c.lineTo(x,-43+Math.abs(x+28)*.25);c.lineTo(x+7,-45+Math.abs(x+24)*.25);c.lineTo(x+7,-14);c.closePath();fill(p.stripe);
  }
  c.beginPath();c.moveTo(-58,-38);c.quadraticCurveTo(-28,-64,2,-38);c.strokeStyle=ink;c.lineWidth=2;c.stroke();
  oval(-28,-53,21,5,snow);oval(-42,-47,8,3,snow);
  box(-52,-30,16,15,'#c98a52',2,ink);line(-52,-23,-36,-23,'#8d5137',1.4);
  oval(-24,-22,7,8,'#9c6a44',ink);line(-31,-22,-17,-22,'#5e3b2a',1.4);
  box(-12,-27,12,12,'#e1a05d',2,ink);
  box(-34,-46,12,10,p.trim,2,ink);
  c.save();c.translate(-28,-41);
  poly([0,-4,4,0,0,4,-4,0],p.gem,ink);c.restore();
  // Trader.
  box(13,-14,5,14,'#36394f',2,ink);box(20,-14,5,14,'#36394f',2,ink);
  poly([9,-40,29,-40,32,-12,6,-12],p.coat,ink);
  line(7,-19,31,-19,p.trim,2.4);line(19,-40,19,-12,'#00000030',1.5);
  box(7,-40,24,6,p.trim,3,ink);
  oval(5,-27,4,6,p.coat,ink);oval(33,-27,4,6,p.coat,ink);
  oval(19,-47,7,7,'#f1c7a1',ink);oval(16.5,-47,.9,.9,ink);oval(21.5,-47,.9,.9,ink);
  if(kind===0){box(11,-60,16,10,'#7a5236',5,ink);c.beginPath();c.moveTo(27,-55);c.quadraticCurveTo(35,-52,33,-44);c.strokeStyle='#7a5236';c.lineWidth=4;c.stroke();oval(19,-58,7,2.5,'#a57a54')}
  else if(kind===1){box(10,-58,18,9,'#e7c35a',5,ink);box(14,-61,10,4,'#e7c35a',2,ink);oval(19,-54,3,2.4,'#fff6c2',ink)}
  else{box(11,-59,16,9,'#53646f',3,ink);oval(15.5,-51,3,2.4,'#8fe3f5',ink);oval(22.5,-51,3,2.4,'#8fe3f5',ink);line(18.5,-51,19.5,-51,ink,1.4)}
  // Lantern pole with the trader's pennant.
  line(40,1,40,-72,'#6a4330',3);poly([40,-72,58,-67,40,-62],p.canopy,ink);
  line(40,-56,47,-56,'#6a4330',2);line(47,-56,47,-52,ink,1.2);
  box(43,-52,8,10,'#ffd27a',2,ink);line(43,-47,51,-47,'#d08a2c',1);
}
function traderArt(kind){return picture('trader:'+kind,()=>paintTrader(kind),132,100,86)}
const traderSprites=[];
function traderSprite(kind){
  if(!traderSprites[kind]){
    const sprite=surface(132,100,70,86,3);
    paintSurface(sprite,paintTrader,kind);
    traderSprites[kind]=sprite;
  }
  return traderSprites[kind];
}
// Call from draw() with the world transform active, after the depth-sorted scene.
function drawTrader(s){
  const v=s.trade?.visit;
  if(!v)return;
  const p=project(v);
  if(!visible(p.x,p.y))return;
  const camp=v.phase==='camp',bob=camp?0:-Math.abs(Math.sin(elapsed*7))*2;
  c.save();c.translate(p.x,p.y+bob);
  stamp(traderSprite(v.kind));
  oval(47,-47,11,10,`rgba(255,210,122,${.22+.08*Math.sin(elapsed*5)})`);
  c.restore();
  if(!camp)return;
  const info=traderKinds[v.kind];
  text(`${info.name} · ${info.title}`,p.x-6,p.y-96,13,ink,snow);
  text(`Leaves in ${tradeHours(v.t)}`,p.x-6,p.y-81,11,'#3d5568',snow);
  if(!v.traded){
    const y=p.y-118+Math.sin(elapsed*4)*3;
    oval(p.x-6,y,9,9,'#ffd45a',ink);text('$',p.x-6,y+1,12,ink);
  }
}

// ---------------------------------------------------------------- menu helpers
function tradeRow(parent,art,title,detail,price=''){
  const row=inNode('div','trade-row',`<span class="trade-art">${art}</span><span class="trade-copy"><b>${title}</b><small>${detail}</small></span>${price?`<span class="trade-price">${price}</span>`:''}<span class="trade-acts"></span>`);
  parent.append(row);
  return row.querySelector('.trade-acts');
}
function tradeButton(parent,label,act,enabled=true,key='',kind=''){
  const b=inNode('button',`trade-btn ${kind}`,label);
  b.type='button';b.disabled=!enabled;b.dataset.trade=key||label;
  b.onclick=()=>{
    if(act()){save();sound.play(state.cash<tradeCash?'upgrade':'sale')}
    traderMenu(tradeTab,b.dataset.trade);
  };
  parent.append(b);
  return b;
}
let tradeCash=0;
function tradeSection(root,name,note=''){
  const section=inNode('section','trade-sec',name?`<h3>${name}${note?`<small>${note}</small>`:''}</h3>`:'');
  root.append(section);
  return section;
}
function tradeBar(done,total,cls=''){return `<span class="trade-bar ${cls}"><i style="width:${Math.min(100,100*done/Math.max(1,total)).toFixed(1)}%"></i></span>`}
function tradeChip(html,cls=''){return `<span class="trade-chip ${cls}">${html}</span>`}
function tradeSpare(s,k){
  const spare=tradeAvailable(s,k),held=stock(s,k);
  return spare?`${spare} spare`:held?'all reserved':'none in stock';
}

// ---------------------------------------------------------------- menu
function traderMenu(tab=tradeTab,focus=''){
  const s=state,t=s.trade??initTrade(s),tier=tradeTier(s),next=standingTiers[tier+1];
  tradeTab=tab;tradeCash=s.cash;
  dialog('Trading post',tradeUnlocked(s)?'Wanderers, bulk buyers and caravan masters. Every deal uses only stock above your reserves.':'Open a gate beyond the walls by claiming land, and traders will find the road to Frostpost.');
  const root=inNode('div','trade','');
  $('#list').append(root);
  const floor=standingTiers[tier];
  root.append(inNode('div','trade-head',
    `<div class="trade-standing"><b>${standingNames[tier]}</b><small>Guild standing ${t.standing}${next?` · ${next-t.standing} to ${standingNames[tier+1]}`:' · highest rank'}</small>${tradeBar(next?t.standing-floor:1,next?next-floor:1)}</div>`+
    `<div class="trade-relics">${relicKinds.map(k=>`<span class="trade-relic" title="${relicInfo[k].name}">${relicArt(k)}<b>${t.relics[k]}</b></span>`).join('')}<span class="trade-cash">$${s.cash.toLocaleString()}</span></div>`));
  if(t.unread){
    root.append(inNode('ul','trade-news',t.news.slice(0,Math.min(3,t.unread)).map(n=>`<li><small>Day ${n.day}</small>${n.text}</li>`).join('')));
    t.unread=0;
  }
  const v=t.visit,c=t.caravan;
  const tabs=inNode('div','trade-tabs','');
  for(const [key,label,badge] of [
    ['trader','Trader',v?.phase==='camp'?'●':''],
    ['wholesale','Wholesale',`${t.active.length}/${wholesaleSlots(s)}`],
    ['caravan','Caravans',tier<caravanTier?'':c?c.stage==='travel'?'↗':'…':''],
    ['relics','Relics',String(relicKinds.reduce((n,k)=>n+t.relics[k],0))]
  ]){
    const b=inNode('button','trade-tab',`${label}${badge?`<b>${badge}</b>`:''}`);
    b.type='button';b.setAttribute('aria-pressed',String(key===tab));b.dataset.trade='tab:'+key;
    b.onclick=()=>traderMenu(key,'tab:'+key);
    tabs.append(b);
  }
  root.append(tabs);
  if(tab==='trader')tradeTraderTab(root,s);
  else if(tab==='wholesale')tradeWholesaleTab(root,s);
  else if(tab==='caravan')tradeCaravanTab(root,s);
  else tradeRelicTab(root,s);
  const buttons=[...root.querySelectorAll('button:enabled')];
  if(focus)(buttons.find(b=>b.dataset.trade===focus)||buttons[0])?.focus({preventScroll:true});
}
function tradeTraderTab(root,s){
  const t=s.trade,v=t.visit;
  if(v?.phase!=='camp'){
    const kind=v?v.kind:traderNext(s),info=traderKinds[kind];
    const when=!tradeUnlocked(s)?'Waiting for an open road':v?v.phase==='coming'?'Pulling up outside the south gate now':'Packing up and heading down the road':`Expected in about ${tradeHours(t.wait)}`;
    root.append(inNode('div',`trade-card trade-k${kind} quiet`,
      `<span class="trade-portrait">${traderArt(kind)}</span><div class="trade-who"><b>${v?'':'Next · '}${info.name} the ${info.title.toLowerCase()}</b><small>${when}</small>`+
      `<span class="trade-wants">Likes ${info.wants.map(k=>icon(k)).join('')}</span></div>`));
    const lanterns=tradeSection(root,'Signal lantern','Spend 1 crystal to call a trader now');
    for(const [k,info] of traderKinds.entries()){
      const acts=tradeRow(lanterns,traderArt(k),`${info.name} · ${info.title}`,`Sells ${relicInfo[info.relic].name.toLowerCase()} · buys ${relicInfo[info.buysRelic].name.toLowerCase()}`);
      tradeButton(acts,`${relicArt('crystal')} Signal`,()=>summonTrader(s,k),!v&&tradeUnlocked(s)&&relicCount(s,'crystal')>0,'signal'+k);
    }
    return;
  }
  const info=traderKinds[v.kind];
  root.append(inNode('div',`trade-card trade-k${v.kind}`,
    `<span class="trade-portrait">${traderArt(v.kind)}</span><div class="trade-who"><b>${info.name} · ${info.title}</b><small>From ${info.from} · leaves in ${tradeHours(v.t)}</small><q>${info.line}</q></div>`));
  const buying=tradeSection(root,'Buying',v.appraised?'Appraised · prices +25%':'');
  for(const [i,w] of v.wants.entries()){
    const spare=tradeAvailable(s,w.k),lot=Math.min(10,w.left,spare);
    const acts=tradeRow(buying,icon(w.k),goods[w.k],`${w.left?`Wants ${w.left}`:'Satisfied'} · ${tradeSpare(s,w.k)}`,`$${w.price}<small>${(w.price/prices[w.k]).toFixed(1)}× market</small>`);
    tradeButton(acts,`Sell ${lot||''}`,()=>sellToTrader(s,i,10),lot>0,'sell'+i);
    tradeButton(acts,'All',()=>sellToTrader(s,i),Math.min(w.left,spare)>lot,'all'+i,'alt');
  }
  if(!v.appraised){
    const acts=tradeRow(buying,relicArt('crystal'),'Appraise the wares','Refill every want and raise their prices by a quarter');
    tradeButton(acts,'1 crystal',()=>appraise(s),relicCount(s,'crystal')>0,'appraise');
  }
  const selling=tradeSection(root,'Selling');
  for(const [i,o] of v.stock.entries()){
    if(o.relic){
      const acts=tradeRow(selling,relicArt(o.relic),relicInfo[o.relic].name,`${o.left} left · ${relicInfo[o.relic].use}`,`$${o.price}`);
      tradeButton(acts,'Buy',()=>buyFromTrader(s,i),o.left>0&&s.cash>=o.price,'buy'+i);
    }else{
      const acts=tradeRow(selling,icon(o.k),goods[o.k],`${o.left} left · delivered to the depot`,`$${o.price}`);
      const lot=Math.min(5,o.left,Math.floor(s.cash/o.price));
      tradeButton(acts,lot?`Buy ${lot}`:'Buy',()=>buyFromTrader(s,i,lot),lot>0,'buy'+i);
      tradeButton(acts,'Max',()=>buyFromTrader(s,i,Infinity),o.left>5&&s.cash>=o.price*6,'max'+i,'alt');
    }
  }
  const b=v.buyback;
  const acts=tradeRow(tradeSection(root,'Wants relics'),relicArt(b.relic),`Your ${relicInfo[b.relic].name.toLowerCase()}`,`Takes ${b.left} more · you hold ${relicCount(s,b.relic)}`,`$${b.price}`);
  tradeButton(acts,'Sell',()=>sellRelic(s),b.left>0&&relicCount(s,b.relic)>0,'relic');
}
function tradeWholesaleTab(root,s){
  const t=s.trade,slots=wholesaleSlots(s);
  const active=tradeSection(root,'Active contracts',`${t.active.length}/${slots} · buyers' wagons collect ${wholesaleRate*10} units an hour`);
  if(!t.active.length)active.append(inNode('p','trade-empty','No contracts signed. Pick one from the board below.'));
  for(const [i,c] of t.active.entries()){
    const urgent=c.left<120;
    const card=inNode('div',`trade-contract${c.premium?' premium':''}`,
      `<div class="trade-contract-top"><span class="trade-art">${icon(c.k)}</span><span class="trade-copy"><b>${c.n} ${goods[c.k]}</b><small>$${c.price} each · ${tradeSpare(s,c.k)}</small></span>${tradeChip(`${tradeHours(c.left)} left`,urgent?'urgent':'')}</div>`+
      `${tradeBar(c.done,c.n,'big')}<small class="trade-terms">${c.done}/${c.n} delivered · bonus $${c.bonus}${c.relic?` + ${relicArt(c.relic)}`:''} · forfeit $${c.penalty}</small><div class="trade-acts"></div>`);
    active.append(card);
    const acts=card.querySelector('.trade-acts');
    tradeButton(acts,c.auto?'Auto ✓':'Auto off',()=>{c.auto=!c.auto;c.flow=0;save();return false},true,'auto'+i,c.auto?'on':'alt');
    tradeButton(acts,'Deliver now',()=>deliverContract(s,c),tradeAvailable(s,c.k)>0,'deliver'+i);
    tradeButton(acts,`${relicArt('amber')} +1 day`,()=>sealDeadline(s,c),relicCount(s,'amber')>0,'seal'+i,'alt');
    tradeButton(acts,'Abandon',()=>abandonContract(s,i),true,'drop'+i,'danger');
  }
  const board=tradeSection(root,'Contract board',`New offers in ${tradeHours(t.boardIn)}`);
  for(const [i,c] of t.board.entries()){
    const card=inNode('div',`trade-contract offer${c.premium?' premium':''}`,
      `<div class="trade-contract-top"><span class="trade-art">${icon(c.k)}</span><span class="trade-copy"><b>${c.premium?'Premium · ':''}${c.n} ${goods[c.k]}</b><small>$${c.price} each (${(c.price/prices[c.k]).toFixed(1)}×) · ${tradeHours(c.time)} to deliver · ${tradeSpare(s,c.k)}</small></span></div>`+
      `<small class="trade-terms">Worth $${c.n*c.price+c.bonus} with bonus${c.relic?` + ${relicArt(c.relic)}`:''} · forfeit $${c.penalty} if late</small><div class="trade-acts"></div>`);
    board.append(card);
    const open=t.active.length<slots;
    tradeButton(card.querySelector('.trade-acts'),c.premium?`${relicArt('amber')} Seal & sign`:'Sign',()=>acceptContract(s,i),open&&(!c.premium||relicCount(s,'amber')>0),'sign'+i,c.premium?'gold':'');
  }
}
function tradeRisk(h){return tradeChip(`${Math.round(h*100)}% risk`,h>=.3?'urgent':h>=.18?'warn':'safe')}
function tradeManifest(c){return c.cargo.map(l=>tradeChip(`${icon(l.k)}×${l.n}`)).join('')}
function tradeCaravanTab(root,s){
  const t=s.trade,c=t.caravan,tier=tradeTier(s);
  if(!c&&tier<caravanTier){
    root.append(inNode('div','trade-card quiet',`<span class="trade-portrait">${gameArt('cart')}</span><div class="trade-who"><b>Caravan masters want references</b><small>Reach ${standingNames[caravanTier]} standing (${t.standing}/${standingTiers[caravanTier]}) by trading with wanderers and filling contracts.</small></div>`));
    return;
  }
  const wagons=t.wagons?` · reinforced wagons L${t.wagons}`:'';
  if(c){
    const r=caravanRoutes[c.route];
    if(c.stage==='travel'){
      root.append(inNode('div','trade-route travel',
        `<div class="trade-route-top"><b>On the road to ${r.to}</b>${tradeRisk(caravanHazard(s,c))}</div><small>${r.road}${c.escort?' · guarded':''}${wagons} · arrives in ${tradeHours(c.left)}</small>`+
        `<div class="trade-road"><span class="trade-sled" style="left:${(100*(1-c.left/c.travel)).toFixed(1)}%">${gameArt('cart')}</span></div>`+
        `<small class="trade-terms">Pays $${caravanPay(s,c)+c.deposit} and ${c.relics} ${relicArt(r.relic)} · a raid salvages $${Math.round(c.reward*.4)+c.deposit}</small>`));
      return;
    }
    const card=inNode('div','trade-route',
      `<div class="trade-route-top"><b>Loading for ${r.to}</b>${tradeChip(`${tradeHours(c.left)} left`,c.left<120?'urgent':'')}</div><small>Departs unguarded on its own if full at the deadline · deposit $${c.deposit} lost if not loaded in time</small>`);
    root.append(card);
    for(const [i,l] of c.cargo.entries()){
      const acts=tradeRow(card,icon(l.k),goods[l.k],`${l.loaded}/${l.n} loaded · ${tradeSpare(s,l.k)}${tradeBar(l.loaded,l.n)}`);
      tradeButton(acts,'Load',()=>loadCaravan(s,i),l.loaded<l.n&&tradeAvailable(s,l.k)>0,'load'+i);
    }
    const acts=inNode('div','trade-acts wide','');card.append(acts);
    const full=caravanLoaded(c);
    if(!full)tradeButton(acts,'Load everything',()=>loadCaravan(s),c.cargo.some(l=>l.loaded<l.n&&tradeAvailable(s,l.k)>0),'loadall');
    tradeButton(acts,`Depart · ${Math.round(caravanHazard(s,c,false)*100)}% risk`,()=>departCaravan(s,false),full,'go');
    tradeButton(acts,`Hire guards $${escortPrice(c)} · ${Math.round(caravanHazard(s,c,true)*100)}% risk`,()=>departCaravan(s,true),full&&s.cash>=escortPrice(c),'guard','gold');
    tradeButton(acts,`${relicArt('amber')} +1 day`,()=>sealDeadline(s,c),relicCount(s,'amber')>0,'seal','alt');
    return;
  }
  const offers=tradeSection(root,'Charters',`Routes change in ${tradeHours(t.caravanIn)}${wagons}`);
  if(!t.caravans.length)offers.append(inNode('p','trade-empty','The last caravan is resting. New charters arrive soon.'));
  for(const [i,o] of t.caravans.entries()){
    const r=caravanRoutes[o.route];
    const card=inNode('div','trade-route offer',
      `<div class="trade-route-top"><b>${r.to}</b>${tradeRisk(caravanHazard(s,o))}</div><small>${r.road} · ${tradeHours(o.travel)} away · load within ${tradeHours(tradeTimes.load)}</small>`+
      `<div class="trade-chips">${tradeManifest(o)}</div>`+
      `<div class="trade-reward">${tradeChip(`$${caravanPay(s,o)}`,'gold')}${tradeChip(`${relicArt(r.relic)}×${o.relics}`,'gold')}<small>+ deposit back</small></div><div class="trade-acts"></div>`);
    offers.append(card);
    tradeButton(card.querySelector('.trade-acts'),`Charter · $${o.deposit} deposit`,()=>acceptCaravan(s,i),s.cash>=o.deposit,'charter'+i);
  }
}
function tradeRelicTab(root,s){
  const t=s.trade;
  for(const kind of relicKinds){
    const info=relicInfo[kind];
    const card=inNode('div',`trade-relic-card ${kind}`,
      `<span class="trade-gem">${relicArt(kind)}<b>${t.relics[kind]}</b></span><div class="trade-copy"><b>${info.name}</b><small>${info.use}</small><small class="trade-source">${info.source} · ${t.found[kind]} found</small></div><div class="trade-acts"></div>`);
    root.append(card);
    const acts=card.querySelector('.trade-acts');
    if(kind==='amber')tradeButton(acts,'Contracts',()=>{tradeTab='wholesale';return false},true,'go-amber','alt');
    if(kind==='crystal')tradeButton(acts,'Traders',()=>{tradeTab='trader';return false},true,'go-crystal','alt');
    if(kind==='alloy'){
      tradeButton(acts,`Depot racks · ${rackPrice(s)} alloy<small>+${depotStep} space per resource</small>`,()=>{
        const done=buildRacks(s);
        if(done&&typeof refreshTiles==='function')refreshTiles();
        return done;
      },relicCount(s,'alloy')>=rackPrice(s),'racks');
      const price=wagonPrice(s);
      tradeButton(acts,price?`Reinforce wagons · ${price[0]} alloy + $${price[1]}<small>L${t.wagons}→${t.wagons+1}: −6% risk, +15% pay</small>`:'Wagons fully reinforced',()=>reinforceWagons(s),!!price&&relicCount(s,'alloy')>=price[0]&&s.cash>=price[1],'wagons');
    }
  }
  if(t.news.length)root.append(inNode('ul','trade-news log',t.news.map(n=>`<li><small>Day ${n.day}</small>${n.text}</li>`).join('')));
}
