// Wildlife raids on the town walls (state and rules only). threats-ui.js draws
// the raiders and the defense panel. Raids are temporary and never destroy
// anything: while one lasts, town production slows (threatRate) and nearby
// outposts stop sending crews and sleds out (wildSpooked). Resource bears in
// the forest are separate animals and are never touched here.
//
// Each kind arrives in order, only once the player can actually answer it on
// some side: a wall at its tier, a guard on a wall one tier lower, or the
// cash and stock to buy either right now. New kinds are announced a grace
// period before their first raid, and every raid gives a warning first.
const threatKinds=[
  {name:'Wolf pack',short:'Wolves',need:1,hp:6,raid:100,penalty:.15,bounty:12,day:3,
    sign:'Wolf tracks circle the {side} wall'},
  {name:'Hungry bear',short:'Bear',need:2,hp:12,raid:120,penalty:.25,bounty:25,day:5,hungry:true,
    sign:'A starving bear has been seen near the {side} wall'},
  {name:'Winter wolves',short:'Winter wolves',need:3,hp:18,raid:140,penalty:.3,bounty:45,day:8,
    sign:'Long-legged winter wolves trail the herds past the {side} wall'},
  {name:'Great ice bear',short:'Ice bear',need:4,hp:28,raid:160,penalty:.4,bounty:80,day:12,
    sign:'Huge white tracks cross the ice beyond the {side} wall'}
];
const threatTimes={grace:300,warn:45,retry:60,gap:360,spread:360};
const threatReach=90,threatOut=120;

function threatsOn(s){return s.settings?.wildlife!==false}
function initThreats(s){
  const t=s.threats??={};
  t.seed??=Math.floor(Math.random()*4294967296)>>>0;
  t.known??=0;t.fresh??=null;t.wait??=threatTimes.retry;
  t.repelled??=threatKinds.map(()=>0);
  t.log??=[];t.event??=null;
  while(t.repelled.length<threatKinds.length)t.repelled.push(0);
  if(t.event&&(!threatKinds[t.event.kind]||!defenseSides.includes(t.event.side)||!threatsOn(s)))t.event=null;
  if(t.event)threatPlace(s,t.event);
  return t;
}
// Called when wildlife is switched off: raiders vanish at once and nothing
// lingers. Switching back on restarts the quiet period.
function clearThreat(s){
  const t=s.threats;
  if(!t)return;
  t.event=null;t.wait=Math.max(t.wait,threatTimes.grace);
}
function threatRandom(t){
  let x=t.seed=(t.seed+0x6D2B79F5)>>>0;
  x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);
  return ((x^x>>>14)>>>0)/4294967296;
}
function threatNote(s,text){
  const t=s.threats;
  t.log.unshift({day:s.day??1,text});t.log.length=Math.min(t.log.length,5);
}
// The cheapest way this side can stop the kind now, or '' if none.
function threatCounter(s,side,kind){
  const need=threatKinds[kind].need,wall=s.defense.walls[side],guard=s.defense.guards[side];
  if(wall>=need)return 'wall';
  if(guard&&wall>=need-1)return 'guard';
  if(wall===need-1&&wallUpgradable(s,side))return 'upgrade';
  if(wall>=need-1&&guardAvailable(s,side))return 'hire';
  return '';
}
function threatSides(s,kind){return defenseSides.filter(side=>threatCounter(s,side,kind))}
// Progress gates for introducing kind i: the day, the previous kind fought off
// twice and, above all, a counter the player can use right now.
function threatReady(s,i){
  const t=s.threats,info=threatKinds[i];
  if(!info||t.known!==i||(s.day??1)<info.day||!s.built)return false;
  if(i&&t.repelled[i-1]<2)return false;
  return threatSides(s,i).length>0;
}
function threatSide(s,p){
  const cy=(north(s)+south(s))/2,dx=p.x,dy=p.y-cy;
  if(Math.abs(dx)>Math.abs(dy))return dx<0?'west':'east';
  return dy<0?'north':'south';
}
// The two nearest outposts on the raided side; remote ones are too far to notice.
function threatPosts(s,side){
  const town=locationOf(s,hearth);
  return wildSites.filter(site=>site.post(s)&&threatSide(s,site)===side)
    .sort((a,b)=>distance(a,town)-distance(b,town)).slice(0,2).map(site=>site.index);
}
function threatPlace(s,e){
  const g=gateAt(s,e.side,e.offset),n=gateNormal(e.side);
  e.x=g.x+n.x*threatOut;e.y=g.y+n.y*threatOut;
}
function threatStart(s,kind,side){
  const t=s.threats,info=threatKinds[kind];
  const span=side==='north'||side==='south'?[west(s),east(s)]:[north(s),south(s)];
  const mid=(span[0]+span[1])/2,half=(span[1]-span[0])/2-80;
  const offset=Math.round(mid+(threatRandom(t)*2-1)*Math.max(0,half)*.6);
  t.event={threat:true,kind,side,name:info.name,offset,phase:'warning',t:threatTimes.warn,hp:info.hp,max:info.hp,
    posts:[],hero:0,swing:0,x:0,y:0};
  threatPlace(s,t.event);
}
function threatPick(s){
  const t=s.threats;
  if(t.fresh!==null){
    const kind=t.fresh,sides=threatSides(s,kind);
    if(!sides.length)return null;
    t.fresh=null;
    return [kind,sides];
  }
  // Newer kinds come more often; an empty village pantry draws hungry bears.
  const starving=!(s.village?.food>0),weight=i=>(i+1)*(starving&&threatKinds[i].hungry?3:1);
  const options=[];
  let total=0;
  for(let i=0;i<t.known;i++){
    const sides=threatSides(s,i);
    if(sides.length){options.push([i,sides]);total+=weight(i)}
  }
  let roll=threatRandom(t)*total;
  for(const option of options)if((roll-=weight(option[0]))<0)return option;
  return null;
}
function threatSchedule(t){t.wait=threatTimes.gap+threatRandom(t)*threatTimes.spread}
// Damage per second from the wall and a posted guard on the raided side.
function threatDefense(s,e){
  const info=threatKinds[e.kind],wall=s.defense.walls[e.side];
  let dps=0;
  if(wall>=info.need)dps+=info.hp/30*(1+wall-info.need);
  if(s.defense.guards[e.side])dps+=info.hp/(wall>=info.need-1?40:80);
  return dps;
}
function heroStrike(s){return 1+s.axe}
function heroSwing(s){return 1.2/toolSpeed(s,s.hero)}
function threatEnd(s,e,repelled,emit){
  const t=s.threats,info=threatKinds[e.kind];
  t.event=null;threatSchedule(t);
  if(!repelled){threatNote(s,`The ${info.short.toLowerCase()} moved on from the ${e.side} wall`);return}
  t.repelled[e.kind]++;
  const bounty=e.hero?info.bounty:0;
  s.cash+=bounty;
  threatNote(s,`${info.name} driven off the ${e.side} wall${bounty?` · +$${bounty} bounty`:''}`);
  emit(e,null,0,0,bounty?`${info.short} driven off · +$${bounty}`:`${info.short} driven off`);
}
function threatTick(s,dt,emit,away){
  const t=s.threats;
  if(!t||!threatsOn(s)){if(t?.event)clearThreat(s);return}
  const e=t.event;
  if(e){
    threatPlace(s,e);
    if(e.phase==='warning'){
      // Losing every way to answer a raid during its warning calls it off.
      if(!threatCounter(s,e.side,e.kind)){t.event=null;t.wait=threatTimes.retry;return}
      if((e.t-=dt)>0)return;
      e.phase='raid';e.t=threatKinds[e.kind].raid;e.posts=threatPosts(s,e.side);
      return;
    }
    let damage=threatDefense(s,e)*dt;
    const h=s.hero;
    if(!away&&(h.x-e.x)**2+(h.y-e.y)**2<=threatReach**2&&!wallBetween(s,h,e)){
      e.swing+=dt;
      const swing=heroSwing(s);
      if(e.swing>=swing){
        e.swing-=swing;e.hero++;damage+=heroStrike(s);
        h.face=Math.sign(e.x-h.x-e.y+h.y)||h.face;
      }
    }else e.swing=0;
    e.hp=Math.max(0,e.hp-damage);
    if(e.hp<=0)threatEnd(s,e,true,emit);
    else if((e.t-=dt)<=0)threatEnd(s,e,false,emit);
    return;
  }
  // Countdowns pause while the hero is away or a storm is forecast or blowing.
  if(away||s.weather?.warning>0||s.weather?.remaining>0)return;
  if((t.wait-=dt)>0)return;
  if(threatReady(s,t.known)){
    const kind=t.known++,side=threatSides(s,kind)[0];
    t.fresh=kind;t.wait=threatTimes.grace;
    threatNote(s,`${threatKinds[kind].sign.replace('{side}',side)}. Expect raids within a few hours.`);
    return;
  }
  const pick=threatPick(s);
  if(!pick){t.wait=threatTimes.retry;return}
  const [kind,sides]=pick;
  threatStart(s,kind,sides[Math.floor(threatRandom(t)*sides.length)]);
}
// Global production multiplier while raiders are at the wall.
function threatRate(s){
  const e=s.threats?.event;
  if(e?.phase!=='raid'||!threatsOn(s))return 1;
  const info=threatKinds[e.kind],holds=s.defense.walls[e.side]>=info.need;
  return 1-info.penalty*(holds?.25:1)*(s.defense.guards[e.side]?.5:1);
}
// Outpost crews stay home and sleds wait while raiders prowl their side.
function wildSpooked(s,site){
  const e=s.threats?.event;
  return e?.phase==='raid'&&e.posts.includes(site.index);
}
// The raid under world point p, for map taps.
function threatAt(s,p){
  const e=s.threats?.event;
  return e&&distance(e,p)<60?e:null;
}
// A short HUD label, or '' when all is quiet.
function threatNotice(s){
  const e=s.threats?.event;
  if(!e||!threatsOn(s))return '';
  const info=threatKinds[e.kind];
  return e.phase==='warning'?`${info.short} · ${e.side} in ${Math.ceil(e.t)}s`:`${info.short} at the ${e.side} wall`;
}
