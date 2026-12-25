// Wandering traders, rare relics, wholesale and caravan contracts (state and rules only).
// trade-ui.js draws the menu and the trader camp. Every sale draws only stock above the
// player's reserves (forSale) and never units a train or porter has already claimed.
const relicKinds=['amber','crystal','alloy'];
const relicInfo={
  amber:{name:'Amber',price:55,source:'Forest trails · Ilka · Gullhaven and Pinecrest caravans',use:'Seals premium contracts and buys extra days on any deadline'},
  crystal:{name:'Crystal',price:80,source:'Mountain passes and lakes · Odo · Saltmere and Ember Ford caravans',use:'Signals the trader you want and appraises a visit for richer prices'},
  alloy:{name:'Alloy',price:70,source:'Gorges and rivers · Vesna · Ironhold caravans',use:'Reinforces caravan wagons and adds depot racks'}
};
const traderKinds=[
  {name:'Ilka',title:'Amber peddler',from:'the resin woods',relic:'amber',buysRelic:'crystal',wants:[1,4,10,9,11,5],sells:[10,1],
    line:'Smoked meat and warm coats fetch more than gold up north.'},
  {name:'Odo',title:'Crystal prospector',from:'the high passes',relic:'crystal',buysRelic:'alloy',wants:[2,7,12,8,13,16],sells:[14,20,17],
    line:'Fuel and tinned fish keep a mine alive. I pay for both.'},
  {name:'Vesna',title:'Salvage tinker',from:'the drowned ruins',relic:'alloy',buysRelic:'amber',wants:[0,3,6,15,19,18],sells:[15,16],
    line:'Timber and iron rebuild what the ice took. Name your load.'}
];
const standingTiers=[0,6,16,32,56],standingNames=['Stranger','Known','Trusted','Partner','Guildmaster'];
const caravanRoutes=[
  {to:'Pinecrest',road:'Old logging trail',hazard:.12,relic:'amber'},
  {to:'Gullhaven',road:'Cliff road',hazard:.18,relic:'amber'},
  {to:'Saltmere',road:'Frozen sound',hazard:.24,relic:'crystal'},
  {to:'Ironhold',road:'Bandit ridge',hazard:.32,relic:'alloy'},
  {to:'Ember Ford',road:'Wolf valley',hazard:.4,relic:'crystal'}
];
const tradeTimes={arrive:10,leave:10,first:45,board:240,caravanOffer:480,load:720};
const wholesaleRate=.5,wagonCosts=[[2,60],[3,120],[4,200]];

function initTrade(s){
  const t=s.trade??={};
  t.relics??={amber:0,crystal:0,alloy:0};
  t.found??={amber:0,crystal:0,alloy:0};
  t.seed??=Math.floor(Math.random()*4294967296)>>>0;
  t.standing??=0;t.turn??=0;t.wait??=tradeTimes.first;t.visit??=null;
  t.board??=[];t.boardIn??=0;t.active??=[];
  t.caravans??=[];t.caravan??=null;t.caravanIn??=0;
  t.wagons??=0;t.racks??=0;t.news??=[];t.unread??=0;
  return t;
}
function tradeRandom(t){
  let x=t.seed=(t.seed+0x6D2B79F5)>>>0;
  x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);
  return ((x^x>>>14)>>>0)/4294967296;
}
function tradePick(t,list){return list[Math.floor(tradeRandom(t)*list.length)]}
function tradeTier(s){
  let tier=0;
  while(tier+1<standingTiers.length&&s.trade.standing>=standingTiers[tier+1])tier++;
  return tier;
}
function tradeStanding(s,delta){s.trade.standing=Math.max(0,s.trade.standing+delta)}
function tradeNote(s,text){
  const t=s.trade;
  t.news.unshift({day:s.day??1,text});t.news.length=Math.min(t.news.length,6);t.unread++;
}
// A south gate lets the hero meet caravans outside the market wall.
function tradeUnlocked(s){return s.built>0||s.territory.south>0}
function tradeOpenGoods(s,list=goods.keys()){return [...list].filter(k=>resourceOpen(s,k))}
function tradeAvailable(s,k){
  return Math.max(0,Math.min(forSale(s,k),s.bag[k]+s.warehouse[k]-freightClaimed(s,'d'+k)));
}
// Sales leave the reserve floor intact, unlike construction's spend().
function tradeTake(s,k,n){
  n=Math.min(n,tradeAvailable(s,k));
  const carried=Math.min(n,s.bag[k]);
  s.bag[k]-=carried;s.warehouse[k]-=n-carried;
  return n;
}
function relicCount(s,kind){return s.trade.relics[kind]??0}
function giveRelic(s,kind,count=1){
  if(!relicKinds.includes(kind)||!Number.isSafeInteger(count)||count<=0)return 0;
  const t=s.trade??initTrade(s);
  t.relics[kind]+=count;t.found[kind]+=count;
  tradeNote(s,`Found ${count} ${relicInfo[kind].name.toLowerCase()}`);
  return count;
}
function spendRelic(s,kind,n=1){
  if(relicCount(s,kind)<n)return false;
  s.trade.relics[kind]-=n;
  return true;
}

// ---------------------------------------------------------------- wandering traders
function traderSpot(s){return {x:-210,y:south(s)+100}}
function traderNext(s){return s.trade.turn%traderKinds.length}
function traderCamp(s){return 150+20*tradeTier(s)}
function startVisit(s,kind){
  const t=s.trade,tier=tradeTier(s),info=traderKinds[kind],spot=traderSpot(s);
  let wanted=tradeOpenGoods(s,info.wants);
  if(wanted.length<3)wanted=[...new Set([...wanted,...tradeOpenGoods(s,[0,1,2])])];
  const wants=[];
  while(wants.length<3&&wanted.length){
    const k=wanted.splice(Math.floor(tradeRandom(t)*wanted.length),1)[0];
    const n=Math.max(3,Math.round((80+30*tier)/prices[k]));
    wants.push({k,n,left:n,price:Math.max(prices[k]+1,Math.round(prices[k]*(1.6+tradeRandom(t)*.5+.05*tier)))});
  }
  const k=tradePick(t,info.sells);
  const stock=[
    {relic:info.relic,left:1+(tier>=2)+(tier>=4),price:Math.round(relicInfo[info.relic].price*(1-.06*tier))},
    {k,left:10+5*tier,price:Math.ceil(prices[k]*1.35)}
  ];
  t.visit={trader:true,name:info.title,kind,phase:'coming',t:tradeTimes.arrive,x:spot.x,y:spot.y+600,wants,stock,
    buyback:{relic:info.buysRelic,left:3,price:Math.round(relicInfo[info.buysRelic].price*1.15)},appraised:false,traded:false};
  t.turn++;
}
function traderPlace(s,v){
  const spot=traderSpot(s),away=v.phase==='coming'?v.t/tradeTimes.arrive:v.phase==='leaving'?1-v.t/tradeTimes.leave:0;
  v.x=spot.x;v.y=spot.y+600*away*away;
}
// The camped trader under world point p, for map taps.
function traderAt(s,p){
  const v=s.trade?.visit;
  if(v?.phase!=='camp')return null;
  const dx=(p.x-p.y-v.x+v.y)*Math.sqrt(3)/2,dy=(p.x+p.y-v.x-v.y)/2;
  return Math.abs(dx)<58&&dy>-80&&dy<20?v:null;
}
function traderTraded(s,v){
  if(!v.traded){v.traded=true;tradeStanding(s,1)}
}
// Sell up to n units of want i to the camped trader.
function sellToTrader(s,i,n=Infinity){
  const v=s.trade.visit,w=v?.phase==='camp'&&v.wants[i];
  if(!w)return 0;
  const units=tradeTake(s,w.k,Math.min(n,w.left));
  if(!units)return 0;
  w.left-=units;recordSale(s,w.k,units,units*w.price);traderTraded(s,v);
  return units;
}
function buyFromTrader(s,i,n=1){
  const v=s.trade.visit,o=v?.phase==='camp'&&v.stock[i];
  if(!o)return 0;
  const units=Math.min(n,o.left,Math.floor(s.cash/o.price));
  if(units<=0)return 0;
  s.cash-=units*o.price;o.left-=units;
  if(o.relic)s.trade.relics[o.relic]+=units;
  else returnCargo(s,o.k,units);
  traderTraded(s,v);
  return units;
}
function sellRelic(s,n=1){
  const v=s.trade.visit,b=v?.phase==='camp'&&v.buyback;
  if(!b)return 0;
  const units=Math.min(n,b.left,relicCount(s,b.relic));
  if(units<=0)return 0;
  s.trade.relics[b.relic]-=units;b.left-=units;s.cash+=units*b.price;traderTraded(s,v);
  return units;
}
// Crystal appraisal: once per visit, every want refills and pays a quarter more.
function appraise(s){
  const v=s.trade.visit;
  if(v?.phase!=='camp'||v.appraised||!spendRelic(s,'crystal'))return false;
  v.appraised=true;
  for(const w of v.wants){w.left+=w.n;w.price=Math.round(w.price*1.25)}
  return true;
}
// Crystal signal lantern: call a chosen trader to the road now.
function summonTrader(s,kind){
  const t=s.trade;
  if(t.visit||!tradeUnlocked(s)||!traderKinds[kind]||!spendRelic(s,'crystal'))return false;
  t.turn=t.turn-traderNext(s)+kind;
  startVisit(s,kind);
  return true;
}

// ---------------------------------------------------------------- wholesale contracts
function wholesaleSlots(s){return tradeTier(s)>=3?3:2}
function makeContract(s,premium,used){
  const t=s.trade,tier=tradeTier(s);
  const pool=tradeOpenGoods(s).filter(k=>!used.has(k));
  if(!pool.length)return null;
  const k=tradePick(t,pool);used.add(k);
  let n=Math.max(6,Math.round((140+90*tier)*(premium?1.6:1)/prices[k]));
  if(n>20)n=Math.round(n/5)*5;
  const price=Math.max(prices[k]+1,Math.round(prices[k]*(premium?1.7:1.3+.05*tier)));
  return {k,n,done:0,price,bonus:Math.round(n*price*.25),penalty:Math.max(10,Math.round(n*prices[k]*.15)),
    time:premium?720:600,premium,relic:premium?tradePick(t,['crystal','alloy']):null,auto:true,flow:0};
}
function refreshBoard(s){
  const t=s.trade,used=new Set(t.active.map(c=>c.k)),premium=tradeTier(s)>=1;
  t.board=[makeContract(s,false,used),makeContract(s,false,used),makeContract(s,premium,used)].filter(Boolean);
  t.boardIn=tradeTimes.board;
}
function acceptContract(s,i){
  const t=s.trade,c=t.board[i];
  if(!c||t.active.length>=wholesaleSlots(s)||c.premium&&!spendRelic(s,'amber'))return false;
  t.board.splice(i,1);c.left=c.time;t.active.push(c);
  return true;
}
function deliverContract(s,c,max=Infinity){
  const units=tradeTake(s,c.k,Math.min(max,c.n-c.done));
  if(units){c.done+=units;recordSale(s,c.k,units,units*c.price)}
  if(units&&c.done===c.n)finishContract(s,c);
  return units;
}
function finishContract(s,c){
  const t=s.trade;
  t.active.splice(t.active.indexOf(c),1);
  s.cash+=c.bonus;tradeStanding(s,c.premium?3:2);
  if(c.relic)t.relics[c.relic]++;
  tradeNote(s,`${goods[c.k]} contract filled · +$${c.bonus} bonus${c.relic?` · +1 ${relicInfo[c.relic].name.toLowerCase()}`:''}`);
}
function failContract(s,c,why){
  const t=s.trade;
  t.active.splice(t.active.indexOf(c),1);
  s.cash=Math.max(0,s.cash-c.penalty);tradeStanding(s,-2);
  tradeNote(s,`${goods[c.k]} contract ${why} · −$${c.penalty} forfeit`);
}
function abandonContract(s,i){
  const c=s.trade.active[i];
  if(!c)return false;
  failContract(s,c,'abandoned');
  return true;
}
// Amber seal: one more day on a contract or a caravan's loading window.
function sealDeadline(s,c){
  if(!c||c.left===undefined||c.stage==='travel'||!spendRelic(s,'amber'))return false;
  c.left+=240;
  return true;
}

// ---------------------------------------------------------------- caravans
const caravanTier=1;
function makeCaravan(s,route){
  const t=s.trade,tier=tradeTier(s),count=tier>=2?3:2;
  const pool=tradeOpenGoods(s),cargo=[];
  while(cargo.length<count&&pool.length){
    const k=pool.splice(Math.floor(tradeRandom(t)*pool.length),1)[0];
    cargo.push({k,n:Math.max(5,Math.round((220+140*tier)/count/prices[k])),loaded:0});
  }
  const value=cargo.reduce((sum,c)=>sum+c.n*prices[c.k],0),r=caravanRoutes[route];
  const hazard=Math.min(.5,r.hazard+tradeRandom(t)*.06);
  const reward=Math.round(value*(1.5+hazard*2.2));
  return {route,stage:'offer',cargo,reward,deposit:Math.max(10,Math.round(reward*.1)),hazard,
    relics:tier>=3?2:1,travel:150+Math.round(tradeRandom(t)*120),escort:false};
}
function refreshCaravans(s){
  const t=s.trade,safe=Math.floor(tradeRandom(t)*2),risky=2+Math.floor(tradeRandom(t)*3);
  t.caravans=[makeCaravan(s,safe),makeCaravan(s,risky)];
  t.caravanIn=tradeTimes.caravanOffer;
}
function escortPrice(c){return Math.round(c.reward*.12)}
function caravanHazard(s,c,escort=c.escort){return Math.max(.03,c.hazard*(escort?.5:1)-.06*s.trade.wagons)}
function caravanPay(s,c){return Math.round(c.reward*(1+.15*s.trade.wagons))}
function caravanLoaded(c){return c.cargo.every(l=>l.loaded>=l.n)}
function acceptCaravan(s,i){
  const t=s.trade,c=t.caravans[i];
  if(!c||t.caravan||tradeTier(s)<caravanTier||s.cash<c.deposit)return false;
  s.cash-=c.deposit;c.stage='loading';c.left=tradeTimes.load;
  t.caravan=c;t.caravans=[];
  return true;
}
function loadCaravan(s,line){
  const c=s.trade.caravan;
  if(c?.stage!=='loading')return 0;
  let total=0;
  for(const [i,l] of c.cargo.entries())if(line===undefined||line===i){
    const n=tradeTake(s,l.k,l.n-l.loaded);
    l.loaded+=n;total+=n;
  }
  return total;
}
function departCaravan(s,escort){
  const c=s.trade.caravan;
  if(c?.stage!=='loading'||!caravanLoaded(c)||escort&&s.cash<escortPrice(c))return false;
  if(escort)s.cash-=escortPrice(c);
  c.escort=!!escort;c.stage='travel';c.left=c.travel;
  return true;
}
function resolveCaravan(s){
  const t=s.trade,c=t.caravan,r=caravanRoutes[c.route];
  t.caravan=null;t.caravanIn=60;
  if(tradeRandom(t)<caravanHazard(s,c)){
    const pay=Math.round(c.reward*.4)+c.deposit;
    s.cash+=pay;tradeStanding(s,1);
    tradeNote(s,`Caravan raided on ${r.road} · salvaged $${pay}`);
    return false;
  }
  const pay=caravanPay(s,c)+c.deposit;
  s.cash+=pay;t.relics[r.relic]+=c.relics;tradeStanding(s,3);
  tradeNote(s,`Caravan reached ${r.to} · +$${pay} · +${c.relics} ${relicInfo[r.relic].name.toLowerCase()}`);
  return true;
}
function missCaravan(s){
  const t=s.trade,c=t.caravan;
  t.caravan=null;t.caravanIn=60;
  for(const l of c.cargo)returnCargo(s,l.k,l.loaded);
  tradeStanding(s,-2);
  tradeNote(s,`${caravanRoutes[c.route].to} caravan left without you · $${c.deposit} deposit lost`);
}

// ---------------------------------------------------------------- relic workshop
function rackPrice(s){return 2+s.trade.racks}
function buildRacks(s){
  if(!spendRelic(s,'alloy',rackPrice(s)))return false;
  s.trade.racks++;s.depot.level++;
  return true;
}
function wagonPrice(s){return wagonCosts[s.trade.wagons]??null}
function reinforceWagons(s){
  const price=wagonPrice(s);
  if(!price||s.cash<price[1]||!spendRelic(s,'alloy',price[0]))return false;
  s.cash-=price[1];s.trade.wagons++;
  return true;
}

// ---------------------------------------------------------------- economy step
function fillContracts(s,dt,offline){
  const t=s.trade;
  for(let i=t.active.length-1;i>=0;i--){
    const c=t.active[i];
    if(c.auto){
      c.flow=Math.min(c.flow+wholesaleRate*dt,5);
      const units=Math.floor(c.flow);
      if(units){c.flow-=units;if(deliverContract(s,c,units)&&c.done>=c.n)continue}
    }
    if(!offline&&(c.left-=dt)<=0)failContract(s,c,'expired');
  }
}
function traderTick(s,dt,offline=false){
  const t=s.trade;
  if(!t||!tradeUnlocked(s))return;
  if(offline)return fillContracts(s,dt,true);
  const v=t.visit;
  if(v){
    v.t-=dt;
    if(v.t<=0){
      if(v.phase==='coming'){v.phase='camp';v.t=traderCamp(s)}
      else if(v.phase==='camp'){v.phase='leaving';v.t=tradeTimes.leave}
      else{t.visit=null;t.wait=Math.max(90,200-15*tradeTier(s))+tradeRandom(t)*60}
    }
    if(t.visit)traderPlace(s,v);
  }else if((t.wait-=dt)<=0)startVisit(s,traderNext(s));
  if((t.boardIn-=dt)<=0)refreshBoard(s);
  fillContracts(s,dt,false);
  // Standing controls new offers, never cargo or deposits already entrusted to us.
  const c=t.caravan;
  if(!c){if(tradeTier(s)>=caravanTier&&(t.caravanIn-=dt)<=0)refreshCaravans(s)}
  else if((c.left-=dt)<=0){
    if(c.stage==='travel')resolveCaravan(s);
    else if(caravanLoaded(c))departCaravan(s,false);
    else missCaravan(s);
  }
}
// A short HUD badge for the market button, or '' when nothing needs attention.
function tradeNotice(s){
  const t=s.trade;
  if(!t)return '';
  if(t.visit?.phase==='camp')return `${t.visit.name} in town`;
  if(t.active.some(c=>c.left<60&&c.done<c.n)||t.caravan?.stage==='loading'&&t.caravan.left<60)return 'Contract due';
  return t.unread?'Trade news':'';
}
