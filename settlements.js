// Settlement identity and production order stay independent of the town plot grid.
class Settlement {
  constructor(slot,name,price,chains){
    this.slot=slot;this.name=name;this.price=price;this.chains=chains;
    this.products=chains.flat();
  }
  post(s){return s.outposts[this.slot]}
  toJSON(){return this.slot}
}
const settlements=[new Settlement(0,'Ironpeak Mine',180,[[14,15,16],[20,21]]),new Settlement(1,'Slatefall Quarry',145,[[17,18,19]])];
const remoteWorks=[
  [14,'Iron mine',0],[15,'Smelter',90],[16,'Smithy',140],
  [17,'Stone quarry',1],[18,'Stonecutter',72],[19,'Brickworks',98],
  [20,'Coal mine',2],[21,'Refinery',120]
].reduce((works,[k,name,value])=>{
  const site=settlements.find(site=>site.products.includes(k));
  const chain=site.chains.find(line=>line.includes(k)),input=chain[chain.indexOf(k)-1];
  works[k]={site,chain,name,input,district:chain.indexOf(k),mine:input===undefined?value:null,price:input===undefined?65:value,seconds:input===undefined?2:3};
  return works;
},[]);
const localCapacity=20,dispatcherPrice=80;
const branchClaims=[{name:'Mill terrace',rocks:4,price:45},{name:'Upper ridge',rocks:6,price:85}];
const branchYard={x:-210,y:0,k:-1},branchStart={x:-146,y:10};
const branchEdges=[176,528,880];
for(const site of settlements){
  const rows=site.chains.length===2?[-132,132]:[-80];
  site.plots=[branchYard,...site.chains.flatMap((chain,row)=>chain.map((k,i)=>({
    k,x:i*352,y:i===2?-40:rows[row],district:i
  })))];
  site.fronts=branchClaims.map((claim,i)=>({x:branchEdges[i]-35,y:0,claim}));
}
function branchPoint(site,k){return site.plots.find(p=>p.k===k)}
function branchBounds(post,p){
  p.x=Math.max(-332,Math.min(branchEdges[post?.district??0]-12,p.x));
  p.y=Math.max(-245,Math.min(245,p.y));
  return p;
}
function switchLocalTrade(s,site){
  const post=site.post(s);
  if(s.visiting!==site||!post)return false;
  post.localTrade=!post.localTrade;return true;
}
function toggleDispatcher(s,site){
  const post=site.post(s);
  if(s.visiting!==site||!post||post.localTrade)return false;
  if(!post.dispatch)return hireDispatcher(s,site);
  post.paused=!post.paused;return true;
}
function initSettlements(s){
  s.outposts??=[];
  if(Number.isInteger(s.visiting))s.visiting=settlements[s.visiting];
  initTrails(s);
  for(const site of settlements){
    const post=site.post(s);
    if(!post)continue;
    // Old saves own the ground under every workshop they already paid for.
    post.district??=Math.max(...site.products.filter(k=>post.built[k]).map(k=>remoteWorks[k].district));
    post.cleared??=0;
    post.pack??=inventory();
    post.sales??=0;post.tradeTime??=0;
  }
}
function clearBranch(s,site){
  const post=site.post(s),claim=branchClaims[post?.district];
  if(s.visiting!==site||!branchLinked(s,site)||!claim||post.cleared>=claim.rocks)return false;
  post.cleared++;return true;
}
function expandBranch(s,site){
  const post=site.post(s),claim=branchClaims[post?.district];
  if(s.visiting!==site||!branchLinked(s,site)||!claim||post.cleared<claim.rocks||s.cash<claim.price)return false;
  s.cash-=claim.price;post.district++;post.cleared=0;
  return true;
}
function unloadBranch(s,site){
  const post=site.post(s);
  if(s.visiting!==site||!post)return 0;
  let count=0;
  for(const [k] of site.chains){
    const n=Math.min(post.pack[k],localCapacity-post.stock[k]);
    post.stock[k]+=n;post.pack[k]-=n;count+=n;
  }
  return count;
}
function foundSettlement(s,site){
  if(s.visiting!==site||!trailReached(s,site)||site.post(s)||!s.cars.length||!s.depot.rail||s.cash<site.price)return false;
  const post={built:[],auto:[],stock:inventory(),progress:inventory(),target:[],train:null,dispatch:false,turn:0,express:false,delivered:0,
    district:0,cleared:0,pack:inventory(),sales:0,tradeTime:0,trees:6,bears:3};
  for(const [raw] of site.chains){post.built[raw]=true;post.target[raw]=raw}
  s.cash-=site.price;s.outposts[site.slot]=post;
  return true;
}
function buildRemote(s,k){
  const {site,price,input,chain}=remoteWorks[k],post=site.post(s);
  if(s.visiting!==site||!branchLinked(s,site)||!post||post.district<remoteWorks[k].district||s.cash<price)return false;
  if(input===undefined){
    if(post.auto[k])return false;
    post.auto[k]=true;
  }else{
    if(post.built[k]||!post.built[input])return false;
    post.built[k]=true;post.target[chain[0]]=k;
  }
  s.cash-=price;return true;
}
function setRemoteProduct(s,k){
  const {site,chain}=remoteWorks[k],post=site.post(s);
  if(s.visiting!==site||!post?.built[k])return false;
  post.target[chain[0]]=k;return true;
}
function mineResource(s,k){
  const work=remoteWorks[k],post=work.site.post(s);
  if(s.visiting!==work.site||!post||work.mine===null)return 0;
  const n=Math.min(2,packCap(s)-post.pack[k]);
  post.pack[k]+=n;economyHarvest(s,k,n);return n;
}
function hireDispatcher(s,site){
  const post=site.post(s);
  if(s.visiting!==site||!branchLinked(s,site)||!post||post.dispatch||s.cash<dispatcherPrice)return false;
  s.cash-=dispatcherPrice;post.dispatch=true;return true;
}
const expressCost=[[16,3],[19,4]];
function upgradeBranch(s,site){
  const post=site.post(s);
  if(s.visiting!==site||!branchLinked(s,site)||!post||post.express||expressCost.some(([k,n])=>stock(s,k)<n))return false;
  for(const [k,n] of expressCost)spend(s,k,n);
  post.express=true;return true;
}
// Reserves live at home. Ship protected inputs there before refining the rest.
function remoteFloor(s,k){
  const floor=s.reserves[k];
  return floor===null?Infinity:Math.max(0,floor-stock(s,k));
}
function remoteSurplus(s,post,k){
  const raw=remoteWorks[k].chain[0];
  return post.target[raw]<=k?post.stock[k]:Math.min(post.stock[k],remoteFloor(s,k));
}
function dispatchBranch(s,site){
  return s.visiting===site&&loadBranchTrain(s,site);
}
function loadBranchTrain(s,site){
  const post=site.post(s);
  if(!post||!branchLinked(s,site)||post.train)return false;
  const products=site.products;
  for(let offset=0;offset<products.length;offset++){
    const index=(post.turn+offset)%products.length,k=products[index];
    if(!post.stock[k])continue;
    const count=Math.min(remoteSurplus(s,post,k),post.express?20:10,freightFree(s,'d'+k));
    if(count<=0)continue;
    const duration=post.express?5:10;
    post.stock[k]-=count;post.turn=(index+1)%products.length;
    post.train={k,count,duration,left:duration};return true;
  }
  return false;
}
function settlementTick(s,dt,emit){
  for(const site of settlements){
    const post=site.post(s);
    if(!post)continue;
    const train=post.train;
    if(train){
      train.left=Math.max(0,train.left-dt);
      if(!train.left){
        const k=train.k,n=Math.min(train.count,freightFree(s,'d'+k));
        if(n>0){
          s.warehouse[k]+=n;post.delivered+=n;train.count-=n;
          emit(depot,null,k,0,`+${n} ${goods[k]}`,'whistle');
        }
        if(!train.count)post.train=null;
      }
    }
    for(const k of site.products){
      if(!post.built[k]||post.stock[k]>=localCapacity)continue;
      const {input,chain,seconds}=remoteWorks[k];
      if(input===undefined){
        if(!post.auto[k])continue;
      }else if(post.target[chain[0]]<k||post.stock[input]-remoteFloor(s,input)<2)continue;
      post.progress[k]+=dt;
      if(post.progress[k]<seconds)continue;
      post.progress[k]-=seconds;
      if(input===undefined){
        const dug=Math.min(localCapacity,post.stock[k]+2)-post.stock[k];
        post.stock[k]+=dug;economyHarvest(s,k,dug);
      }else{post.stock[input]-=2;post.stock[k]++;economyUse(s,input,2);economyProduce(s,k,1)}
    }
    if(post.localTrade){
      post.tradeTime+=dt;
      if(post.tradeTime>=6){
        post.tradeTime-=6;
        for(const [raw] of site.chains){
          const k=post.target[raw];
          if(post.stock[k]<=remoteFloor(s,k))continue;
          post.stock[k]--;post.sales+=prices[k];
          recordSale(s,k,1,prices[k]);
        }
      }
    }else if(post.dispatch&&!post.paused&&!post.train)loadBranchTrain(s,site);
  }
}
