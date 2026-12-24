// Trail atlas: an illustrated sled route from Frostpost through every camp to a settlement.
// Rides are free. Camp supplies are spent on site once a checkpoint's work is done, never on departure.
// The atlas only travels; camps, sleds and rails are managed by the menus it hands over to.
(()=>{
const BIOMES={forest:'Forest',gorge:'Gorge',pass:'Mountain pass',lake:'Frozen lake',river:'River'};
const narrow=matchMedia('(max-width:600px)');
let shown=null,pick=null;

const src=html=>html.match(/src="([^"]*)"/)[1];
const r1=n=>Math.round(n*10)/10;
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html)e.innerHTML=html;return e}
function button(cls,html,action,enabled=true){
  const b=el('button',cls,html);b.type='button';b.disabled=!enabled;b.onclick=action;return b;
}
function seeded(text){
  let h=2166136261;for(const ch of text)h=Math.imul(h^ch.charCodeAt(0),16777619);
  return ()=>(h=Math.imul(h^h>>>15,2246822507)+1442695041>>>0)/4294967296;
}

// ---------------------------------------------------------------- route state
function survey(site){
  const camps=trailFor(site),p=trailProgress(state,site);
  const here=state.visiting??null,home=!here;
  const linked=!!branchLinked(state,site),reached=linked||!!trailReached(state,site);
  const sled=p.sled??[];
  const stops=[{kind:'home',name:'Frostpost',current:home,open:true,known:true,go:!home}];
  for(const camp of camps){
    const d=camp.data(state),current=here===camp;
    // Leaving Frostpost with an empty sled may still scout the first camp.
    const visit=!!canVisitTrail(state,camp)||home&&camp.index===0;
    stops.push({kind:'camp',camp,d,name:camp.title(state),current,open:!!d.open,known:current||visit||!!d.open,go:!current&&visit});
  }
  const end=here===site;
  stops.push({kind:'site',name:reached?site.name:'Unknown',current:end,open:reached,known:reached||end,go:!end&&reached});
  const legs=stops.length-1;
  const railed=Array.from({length:legs},(_,i)=>linked||i<(p.rail??0)||!!stops[i+1].d?.rail);
  return {
    site,camps,p,here,home,linked,reached,sled,stops,legs,railed,
    cur:stops.findIndex(s=>s.current),
    empty:!sled.some(n=>n>0),
    done:stops.filter(s=>s.kind==='camp'&&s.open).length,
    mountain:camps.some(c=>c.biome==='pass'||c.biome==='gorge'),
    river:camps.some(c=>c.biome==='river'||c.biome==='lake'),
    fish:camps.some(c=>c.biome==='lake'||c.biome==='river')
  };
}
// The next useful stop: the first unestablished checkpoint (or the destination) along open trail.
function frontier(r){
  if(r.p.replay)return r.p.replay.leg+1;
  if(r.reached&&r.home)return r.stops.length-1;
  let last=Math.max(r.cur,0);
  for(let i=last+1;i<r.stops.length;i++){
    const s=r.stops[i];
    if(!s.go)break;
    last=i;
    if(!s.open||s.kind==='site')return i;
  }
  return last;
}
function status(r,s){
  if(s.current)return 'You are here';
  if(s.kind==='home')return 'Home';
  if(s.kind==='site')return r.linked?'Rail connected':r.reached?'Discovered':'Undiscovered';
  return s.open?'Established':s.go?'Open trail':'Locked';
}

// ---------------------------------------------------------------- geometry
// Route axis u runs Frostpost → destination; lateral v is negative on the terrain side, labels sit opposite.
function plan(n,vertical){
  const step=vertical?112:Math.min(170,570/(n-1));
  const U=vertical?(n-1)*step+190:720,mid=vertical?112:178;
  const pad=(U-(n-1)*step)/2;
  const pts=Array.from({length:n},(_,i)=>({u:pad+i*step,v:mid+(i===0||i===n-1?0:(i%2?-1:1)*(vertical?16:24))}));
  const at=vertical?(u,v)=>[v,u]:(u,v)=>[u,v];
  const s=(u,v)=>at(u,v).map(r1).join(' ');
  return {vertical,U,mid,pts,at,s,W:vertical?360:720,H:vertical?U:300};
}
function legPath(g,a,b){
  const k=(b.u-a.u)/2;
  return `M${g.s(a.u,a.v)}C${g.s(a.u+k,a.v)} ${g.s(b.u-k,b.v)} ${g.s(b.u,b.v)}`;
}
function legPoint(a,b,t){
  const k=(b.u-a.u)/2,m=1-t;
  return {u:m*m*m*a.u+3*m*m*t*(a.u+k)+3*m*t*t*(b.u-k)+t*t*t*b.u,v:m*m*m*a.v+3*m*m*t*a.v+3*m*t*t*b.v+t*t*t*b.v};
}
// Catmull-Rom through route points; also returns screen samples so scenery can keep off the water.
function smooth(g,P){
  let d=`M${g.s(P[0].u,P[0].v)}`;const samples=[];
  for(let i=0;i<P.length-1;i++){
    const p0=P[i-1]??P[i],p1=P[i],p2=P[i+1],p3=P[i+2]??p2;
    const a={u:p1.u+(p2.u-p0.u)/6,v:p1.v+(p2.v-p0.v)/6},b={u:p2.u-(p3.u-p1.u)/6,v:p2.v-(p3.v-p1.v)/6};
    d+=`C${g.s(a.u,a.v)} ${g.s(b.u,b.v)} ${g.s(p2.u,p2.v)}`;
    for(let t=0;t<1;t+=.125){
      const m=1-t;
      samples.push(g.at(m*m*m*p1.u+3*m*m*t*a.u+3*m*t*t*b.u+t*t*t*p2.u,m*m*m*p1.v+3*m*m*t*a.v+3*m*t*t*b.v+t*t*t*p2.v));
    }
  }
  return {d,samples};
}
const near=(list,x,y,d)=>list.some(p=>(p[0]-x)**2+(p[1]-y)**2<d*d);

// ---------------------------------------------------------------- illustration
function peak(x,y,w,h,cls='ta-peak'){
  const cap=h*.34;
  return `<path class="${cls}" d="M${r1(x-w)} ${r1(y)}L${r1(x)} ${r1(y-h)}L${r1(x+w)} ${r1(y)}Z"/>`+
    `<path class="ta-cap" d="M${r1(x-w*cap/h)} ${r1(y-h+cap)}L${r1(x)} ${r1(y-h)}L${r1(x+w*cap/h)} ${r1(y-h+cap)}L${r1(x+w*.12)} ${r1(y-h+cap*.72)}L${r1(x-w*.1)} ${r1(y-h+cap*1.08)}Z"/>`;
}
const pine=(x,y,s)=>`<use href="#ta-pine" x="${r1(x-12*s)}" y="${r1(y-31*s)}" width="${r1(24*s)}" height="${r1(35*s)}"/>`;
const rock=(x,y,s)=>`<path class="ta-rock" d="M${r1(x-9*s)} ${r1(y)}q${r1(2*s)} ${r1(-9*s)} ${r1(9*s)} ${r1(-10*s)}q${r1(8*s)} ${r1(2*s)} ${r1(9*s)} ${r1(10*s)}Z"/>`;
const drift=(x,y,s)=>`<ellipse class="ta-drift" cx="${r1(x)}" cy="${r1(y)}" rx="${r1(16*s)}" ry="${r1(4*s)}"/>`;

function backdrop(r,g){
  const rand=seeded(r.p.bearing.name),out=[];
  out.push(`<rect class="ta-bg" width="${g.W}" height="${g.H}"/>`);
  for(let i=0;i<14;i++)out.push(drift(rand()*g.W,rand()*g.H,1.4+rand()*2));
  if(r.mountain){
    if(g.vertical)for(let y=58;y<g.H+30;y+=50+rand()*16){
      out.push(peak(28+rand()*14,y,24+rand()*8,40+rand()*20,'ta-peak ta-far'));
      out.push(peak(14+rand()*40,y+22,20+rand()*6,30+rand()*16));
    }else{
      for(let x=-20;x<g.W+40;x+=58+rand()*20)out.push(peak(x,g.mid-48,56+rand()*20,86+rand()*34,'ta-peak ta-far'));
      for(let x=10;x<g.W+40;x+=50+rand()*24)out.push(peak(x,g.mid-46,32+rand()*14,50+rand()*28));
    }
  }
  return out.join('');
}
// The river runs along the terrain side into any lake, then crosses the trail before a river camp
// and leaves the map; without a river camp it follows the trail to the far edge.
function crossing(r,g){
  const i=r.stops.findIndex(s=>s.kind==='camp'&&s.camp.biome==='river');
  return i>0?legPoint(g.pts[i-1],g.pts[i],.5):null;
}
function riverLine(r,g){
  const P=[],side=-46,rand=seeded(r.p.bearing.name+'river'),cross=crossing(r,g);
  P.push({u:-30,v:g.mid+side-8});
  for(const [i,p] of g.pts.entries()){
    const s=r.stops[i];
    if(i){
      const u=(g.pts[i-1].u+p.u)/2;
      if(cross&&s.camp?.biome==='river'){
        // Straight out of a lake there is no bank to swing back to first.
        if(r.stops[i-1].camp?.biome!=='lake')P.push({u:u-22,v:g.mid+side-4});
        P.push(cross,{u:u+18,v:(g.vertical?g.W:g.H)+30});
        break;
      }
      P.push({u,v:g.mid+side-10+rand()*20});
    }
    P.push({u:p.u,v:s.camp?.biome==='lake'?p.v:p.v+side-(i%2?6:0)});
    if(i===g.pts.length-1)P.push({u:g.U+30,v:g.mid+side+6});
  }
  const {d,samples}=smooth(g,P);
  return {samples,svg:`<path class="ta-river-bank" d="${d}"/><path class="ta-river" d="${d}"/><path class="ta-river-shine" d="${d}"/>`};
}
// Scattered terrain picks pines, rocks or drifts from the nearest checkpoint's biome.
function labelBox(g,p,big){
  const [x,y]=g.at(p.u,p.v);
  return g.vertical?[x+20,y-34,x+230,y+34]:[x-64,y+(big?10:16),x+64,y+(big?66:72)];
}
function scatter(r,g,avoid,water){
  const rand=seeded(r.p.bearing.name+(g.vertical?'v':'h')),items=[];
  const nodes=g.pts.map(p=>g.at(p.u,p.v));
  const boxes=r.stops.map((s,i)=>labelBox(g,g.pts[i],s.kind!=='camp'));
  for(let y=14;y<g.H+10;y+=26)for(let x=8;x<g.W;x+=26){
    if(rand()>.5)continue;
    const px=x+rand()*18-9,py=y+rand()*18-9;
    if(near(avoid,px,py,28)||near(water,px,py,24)||near(nodes,px,py,62))continue;
    if(boxes.some(([a,b,c,d])=>px>a-10&&px<c+10&&py>b-6&&py<d+36))continue; // keep labels legible
    if(r.mountain&&(g.vertical?px<58:py<g.mid-70))continue; // mountain flanks
    let best=0,dist=Infinity;
    nodes.forEach(([nx,ny],i)=>{const d=(nx-px)**2+(ny-py)**2;if(d<dist){dist=d;best=i}});
    const s=r.stops[best],biome=s.kind==='camp'?s.camp.biome:s.kind==='home'?'forest':r.mountain?'pass':'lake';
    const roll=rand(),size=.75+rand()*.45;
    if(biome==='forest'||biome==='river'&&roll<.6||biome==='lake'&&roll<.35)items.push([py,pine(px,py,size)]);
    else if(biome==='pass'||biome==='gorge')items.push([py,roll<.75?rock(px,py,size):pine(px,py,size*.85)]);
    else items.push([py,drift(px,py,size)]);
  }
  return items.sort((a,b)=>a[0]-b[0]).map(i=>i[1]).join('');
}
// A biome set piece around each checkpoint shows what the camp is up against.
function scenery(r,g,i){
  const s=r.stops[i],p=g.pts[i],c=s.camp,[x,y]=g.at(p.u,p.v),out=[];
  const off=(du,dv)=>g.at(p.u+du,p.v+dv);
  if(c.biome==='forest'){
    for(const [du,dv,k] of [[-30,-30,1],[26,-36,1.15],[-46,-12,.9],[44,-18,.95],[4,-46,.85]]){const [px,py]=off(du,dv);out.push([py,pine(px,py,k)])}
    if(!s.open){const [lx,ly]=off(42,2);out.push([ly,`<g class="ta-logs" transform="translate(${r1(lx)} ${r1(ly)}) rotate(-18)"><rect x="-13" y="-5" width="26" height="5" rx="2.5"/><rect x="-10" y="-10" width="22" height="5" rx="2.5"/></g>`])}
  }else if(c.biome==='gorge'){
    const a=legPoint(g.pts[i-1],p,.74),[cx,cy]=g.at(a.u,a.v);
    const rot=g.vertical?90:0;
    out.push([cy-60,`<g transform="translate(${r1(cx)} ${r1(cy)}) rotate(${rot})"><path class="ta-gorge" d="M-7 -46l8 12-6 12 9 10-7 12 6 12-6 12 5 10h8l-4-10 7-12-6-12 7-12-8-10 6-12-6-12z"/>`+
      (s.open?'<path class="ta-trestle" d="M-14 -6h28M-14 6h28M-10 -8v16M-3 -8v16M4 -8v16M11 -8v16"/>':'<path class="ta-trestle is-broken" d="M-14 -6h9M5 -6h9M-14 6h8M7 6h7M-11 -8v16M10 -8v16"/>')+'</g>']);
  }else if(c.biome==='pass'){
    for(const [du,dv,w,h] of [[-26,-30,24,48],[30,-34,28,58]]){const [px,py]=off(du,dv);out.push([py,peak(px,py,w,h)])}
    if(!s.open){const [bx,by]=off(36,4);out.push([by,rock(bx-6,by,1.1)+rock(bx+6,by+3,.9)+rock(bx,by-4,.8)])}
  }else if(c.biome==='lake'){
    out.push([y-40,`<ellipse class="ta-lake" cx="${r1(x)}" cy="${r1(y+2)}" rx="54" ry="24"/><path class="ta-river-shine" d="M${r1(x-34)} ${r1(y-6)}q14 -6 28 0M${r1(x+12)} ${r1(y+12)}q10 -4 20 0"/>`+
      `<ellipse class="ta-hole" cx="${r1(x+34)}" cy="${r1(y+6)}" rx="6" ry="3"/>`]);
  }
  return out;
}
function label(g,p,s,r,big){
  const [x,y]=g.at(p.u,p.v),words=s.name.split(' ');
  const lines=s.name.length>11&&words.length>1?[words.slice(0,-1).join(' '),words.at(-1)]:[s.name];
  const lx=g.vertical?x+(big?42:32):x,ly=g.vertical?y-(lines.length>1?14:6):y+(big?24:30);
  const anchor=g.vertical?'start':'middle';
  const spans=lines.map((t,k)=>`<tspan x="${r1(lx)}" dy="${k?15:0}">${t}</tspan>`).join('');
  return `<text class="ta-name" x="${r1(lx)}" y="${r1(ly)}" text-anchor="${anchor}">${spans}</text>`+
    `<text class="ta-state${s.current?' is-here':s.go||s.open?'':' is-locked'}" x="${r1(lx)}" y="${r1(ly+lines.length*15)}" text-anchor="${anchor}">${status(r,s)}</text>`;
}
function stopArt(r,s,i,arts){
  if(s.kind!=='camp'){
    const art=s.kind==='home'?arts.home:arts.site;
    return `<ellipse class="ta-ground" cx="0" cy="2" rx="38" ry="12"/><image href="${art}" x="-40" y="-60" width="80" height="66" preserveAspectRatio="xMidYMax meet"/>`;
  }
  let art=`<ellipse class="ta-ground" cx="0" cy="2" rx="27" ry="9"/>`;
  if(s.open)art+=`<g class="ta-smoke"><circle cx="9" cy="-30" r="3"/><circle cx="12" cy="-37" r="4"/><circle cx="10" cy="-45" r="5"/></g>`+
    `<path class="ta-cabin" d="M-14 3V-11h28V3Z"/><path class="ta-roof" d="M-18 -9L0 -24L18 -9Z"/><rect class="ta-door" x="-4" y="-6" width="8" height="9" rx="1"/>`+
    `<path class="ta-pole" d="M20 3V-26"/><path class="ta-flag" d="M20 -26h12l-3 4 3 4h-12Z"/>`;
  else if(s.go||s.current)art+=`<path class="ta-tent" d="M-15 3L-1 -21L13 3Z"/><path class="ta-door" d="M-1 3L-1 -21L4 3Z"/>`+
    `<path class="ta-pole" d="M19 4V-22"/><path class="ta-flag is-claim" d="M19 -22h11l-3 4 3 4h-11Z"/><path class="ta-fire" d="M-22 3l3-8 3 8Z"/>`;
  else art+=`<path class="ta-mound" d="M-17 3q4 -16 17 -16t17 16Z"/><image href="${arts.lock}" x="-11" y="-20" width="22" height="22"/>`;
  return art+`<circle class="ta-step" cx="-21" cy="-21" r="9"/><text class="ta-step-n" x="-21" y="-17.5" text-anchor="middle">${i}</text>`;
}
// The river camp's crossing: a plank bridge once established, ice floes until then.
function bridge(r,g){
  const s=r.stops.find(s=>s.kind==='camp'&&s.camp.biome==='river'),q=r.river&&crossing(r,g);
  if(!q)return '';
  const [x,y]=g.at(q.u,q.v);
  if(s.open)return `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${g.vertical?0:90})"><path class="ta-deck" d="M-10 -24h20v48h-20Z"/><path class="ta-trestle" d="M-10 -24v48M10 -24v48M-10 -16h20M-10 -8h20M-10 0h20M-10 8h20M-10 16h20"/></g>`;
  return `<ellipse class="ta-floe" cx="${r1(x-6)}" cy="${r1(y+5)}" rx="7" ry="3"/><ellipse class="ta-floe" cx="${r1(x+8)}" cy="${r1(y-6)}" rx="6" ry="3"/>`;
}
function mapSvg(r,g){
  const arts={home:src(siteArt(hearth)),site:src(destinationArt(r.site)),lock:src(gameArt('lock')),pine:src(gameArt('pine')),train:src(gameArt('train'))};
  const legs=r.stops.slice(1).map((s,i)=>legPath(g,g.pts[i],g.pts[i+1]));
  const samples=[];
  for(let i=0;i<legs.length;i++)for(let t=0;t<=1;t+=.05){const q=legPoint(g.pts[i],g.pts[i+1],t);samples.push(g.at(q.u,q.v))}
  const water=[],parts=[backdrop(r,g)];
  if(r.river){const river=riverLine(r,g);parts.push(river.svg);water.push(...river.samples)}
  const pieces=[];
  r.stops.forEach((s,i)=>{if(s.kind==='camp')pieces.push(...scenery(r,g,i))});
  parts.push(scatter(r,g,samples,water));
  parts.push(pieces.sort((a,b)=>a[0]-b[0]).map(p=>p[1]).join(''));
  parts.push(bridge(r,g));
  legs.forEach((d,i)=>{
    const known=r.stops[i+1].known;
    const stop=r.stops[i+1],a=g.pts[i],b=g.pts[i+1];
    const fork=stop.camp&&(surveyJob(state,stop.camp)??stop.d).fork;
    if(stop.camp&&known&&!r.railed[i]){
      const detour=`M${g.s(a.u,a.v)}Q${g.s((a.u+b.u)/2,(a.v+b.v)/2-82)} ${g.s(b.u,b.v)}`;
      parts.push(`<path class="ta-track-glow" d="${detour}"/><path class="ta-track${fork?.path==='loop'?' is-loop':' is-unknown'}" d="${detour}"/>`);
    }
    const track=!known||fork?.path==='loop'?' is-unknown':fork?.path==='dash'?' is-dash':'';
    parts.push(`<path class="ta-track-glow" d="${d}"/><path class="ta-track${track}" d="${d}"/>`);
    if(r.railed[i])parts.push(`<path class="ta-bed" d="${d}"/><path class="ta-ties" d="${d}"/><path class="ta-rails" d="${d}"/>`);
  });
  const lastRail=r.railed.lastIndexOf(true);
  if(lastRail>=0){
    const q=legPoint(g.pts[lastRail],g.pts[lastRail+1],.5),[tx,ty]=g.at(q.u,q.v);
    parts.push(`<image class="ta-train" href="${arts.train}" x="${r1(tx-25)}" y="${r1(ty-32)}" width="50" height="40"/>`);
  }
  r.stops.forEach((s,i)=>{
    const p=g.pts[i],[x,y]=g.at(p.u,p.v),big=s.kind!=='camp';
    const where=s.kind==='camp'?`Camp ${i}, ${BIOMES[s.camp.biome]??s.camp.biome}`:s.kind==='home'?'Home town':'Destination';
    const here=s.current?`<g transform="translate(0 ${big?-78:-52})"><g class="ta-here"><path d="M0 14C-4 8 -11 3 -11 -4a11 11 0 0 1 22 0c0 7 -7 12 -11 18Z"/><circle cx="0" cy="-4" r="4"/></g></g>`:'';
    parts.push(`<g class="ta-stop${s.current?' is-current':''}" data-i="${i}" role="button" tabindex="0" aria-label="${s.name}. ${where}. ${status(r,s)}." transform="translate(${r1(x)} ${r1(y)})">`+
      `<ellipse class="ta-ring" cx="0" cy="2" rx="${big?46:34}" ry="${big?16:13}"/>${stopArt(r,s,i,arts)}${here}<circle class="ta-hit" cx="0" cy="${big?-22:-8}" r="${big?40:30}"/></g>`);
  });
  r.stops.forEach((s,i)=>parts.push(label(g,g.pts[i],s,r,s.kind!=='camp')));
  return `<svg class="ta-svg" viewBox="0 0 ${g.W} ${g.H}" role="group" aria-label="${r.p.bearing.name} trail map">`+
    `<defs><symbol id="ta-pine" viewBox="0 0 70 103"><image href="${arts.pine}" width="70" height="103"/></symbol></defs>${parts.join('')}</svg>`;
}

// ---------------------------------------------------------------- panels
function cargo(r){
  const held=r.sled.map((n,k)=>n>0?`<span class="ta-good">${icon(k)}${n}</span>`:'').join('');
  return held||'<em>Empty</em>';
}
function stats(r){
  const box=el('div','ta-stats');
  const pips=r.camps.map((c,i)=>`<i class="${r.stops[i+1].open?'is-on':''}"></i>`).join('');
  const rails=r.railed.filter(Boolean).length;
  box.innerHTML=`<div class="ta-stat"><small>Camps</small><strong>${r.done}/${r.camps.length}</strong><span class="ta-pips">${pips}</span></div>`+
    (r.reached&&r.site instanceof Settlement?`<div class="ta-stat"><small>Rail laid</small><strong>${rails}/${r.legs}</strong><span class="ta-pips">${r.railed.map(on=>`<i class="is-rail${on?' is-on':''}"></i>`).join('')}</span></div>`:`<div class="ta-stat"><small>Runs</small><strong>${r.p.runs}</strong></div>`)+
    `<div class="ta-stat ta-sled"><small>Sled cargo</small><span class="ta-goods">${cargo(r)}</span></div>`+
    `<div class="ta-stat"><small>Guide</small><strong>${r.p.crew?'Hired':'None'}</strong></div>`;
  return box;
}
function chainText(site){return site.chains.map(chain=>chain.map(k=>goods[k]).join(' → ')).join(' · ')}
function travel(r,s){travelTo(s.kind==='home'?null:s.kind==='camp'?s.camp:r.site)}
function card(r,i){
  const s=r.stops[i],box=el('section','ta-card');
  const tag=(cls,text)=>`<span class="ta-tag ${cls}">${text}</span>`;
  const stateTag=s.current?tag('is-here','Here'):s.open?tag('is-done',s.kind==='camp'?'Established':s.kind==='site'?status(r,s):'Home'):s.go?tag('is-open','Open trail'):tag('','Locked');
  let head,body='',go,goNote='';
  if(s.kind==='home'){
    head=`<span class="ta-card-art">${siteArt(hearth)}</span><span class="ta-card-copy"><strong>Frostpost</strong>${stateTag}<small>Home town · Market, depot, trains and crew. Pack the sled at the depot before heading out.</small></span>`;
    go=s.current?'You are in Frostpost':'Return to Frostpost';goNote=s.current?'':'Always open · Free ride home';
  }else if(s.kind==='site'){
    const ruins=r.site instanceof Landmark;
    const detail=!r.reached?'Uncharted destination':ruins?'Abandoned site':chainText(r.site);
    head=`<span class="ta-card-art">${destinationArt(r.site)}</span><span class="ta-card-copy"><strong>${s.name}</strong>${stateTag}<small>${detail}</small></span>`;
    body=`<p>${!r.reached?`Establish all ${r.camps.length} camps to discover what lies beyond.`:ruins?r.p.salvageReady?'Search the site for salvage.':'Complete another survey to find more salvage.':r.linked?'The railway is connected: trains run the whole line.':'Settlement discovered. Sled here freely.'}</p>`;
    go=s.current?'You are here':`Sled to ${s.name}`;
    goNote=s.current?'':s.go?'Free ride':`${r.done}/${r.camps.length} camps established`;
  }else{
    const c=s.camp,d=s.d;
    head=`<span class="ta-card-copy"><strong><span class="ta-step-chip">${i}</span>${s.name}</strong>${tag('is-biome',BIOMES[c.biome]??c.biome)}${stateTag}<small>${c.objective}</small></span>`;
    if(c.work>0){
      const w=Math.min(d.work??0,c.work);
      body+=`<div class="ta-bar"><span style="width:${r1(w/c.work*100)}%"></span></div><p class="ta-fine">Objective ${s.open?'complete':`${Math.floor(w)}/${c.work}`} · Heat loss ${c.cold}%/s${state.settings.weather&&c.biome==='pass'?' · Blizzards: pack logs or charcoal':''}</p>`;
    }
    const supplies=c.cost.map(([k,n])=>{
      const available=trailAvailable(state,c,k);
      return `<span class="ta-good${s.open||available>=n?' is-met':''}">${icon(k)}${s.open?n:`${Math.min(available,n)}/${n}`}</span>`;
    }).join('');
    body+=`<div class="ta-supplies"><small>Camp supplies</small><span class="ta-goods">${supplies}</span><p class="ta-fine">${s.open?'Spent: checkpoint established.':'Spent on site to establish the checkpoint once the work is done.'}</p></div>`;
    const built=[d.kennel&&'Kennel',d.lodge&&(r.fish?'Fishery':'Hunting lodge'),d.rail&&'Rail stop'].filter(Boolean);
    body+=`<p class="ta-fine">${built.length?`${built.join(' · ')} · `:''}Trees ${d.trees} · ${r.fish?'Fish replenish':`Bears ${d.bears}`}</p>`;
    const plan=forkPlan(state,c),job=surveyJob(state,c);
    if(job&&!job.fork)body+=`<p>${r.p.replay?'Resurvey · ':''}${plan.dash} or ${plan.loop} · Find ${plan.material}</p><p class="ta-fine">Distress call: ${plan.call.title} · Bring ${trailCost(plan.call.cost)} for $${plan.call.pay}.</p>`;
    const fork=(job??d).fork;
    if(fork&&fork.path!=='original'){
      const path=fork.path==='loop'?plan.loop:fork.path==='dash'?plan.dash:fork.call;
      body+=`<p>${path} · ${fork.earned?`Found ${fork.earned} ${plan.material}`:fork.left?`${fork.left} stops left`:`Work ${job.work}/${plan.work}`}</p>`;
    }
    if(d.surveyed)body+='<p class="ta-fine">Survey markers placed · Cheaper rail crossing if this trail supports freight.</p>';
    const prev=r.stops[i-1];
    go=s.current?'You are here':`Sled to ${s.name}`;
    goNote=s.current?'':s.go?(r.home&&r.empty&&c.index===0?'Sled is empty: pack first, or scout ahead':'Free ride · supplies are spent at camp'):`Establish ${prev.name} first`;
  }
  box.innerHTML=`<div class="ta-card-head">${head}</div>${body}`;
  if(s.current&&s.camp)box.append(button('ta-go','Resume at camp',()=>modal.close()));
  else box.append(button('ta-go',`${go}${goNote?`<small>${goNote}</small>`:''}`,()=>travel(r,s),s.go));
  return box;
}
function actions(r){
  const row=el('div','ta-actions');
  const act=(art,label,note,action,cls='')=>row.append(button(`ta-act ${cls}`,`<span class="ta-act-art">${art}</span><span class="ta-act-copy">${label}<small>${note}</small></span>`,action));
  if(r.cur>=0)act(gameArt('crew'),'Sled & crew',`${r.empty?'Sled is empty':'Supplies loaded'} · ${r.p.crew?'Guide hired':'No guide'}`,()=>sledMenu(r.site),r.home&&r.empty?'is-hot':'');
  if(r.reached&&r.site instanceof Settlement)act(gameArt('train'),'Railway',`${r.railed.filter(Boolean).length}/${r.legs} legs laid`,()=>trailRailMenu(r.site));
  if(r.home&&r.p.runs&&!r.p.salvageReady&&!r.p.replay&&r.done===r.camps.length)
    act(gameArt('boots'),'Replay expedition',r.site instanceof Landmark?'Rare materials & fresh salvage':'Gather rare materials',()=>{
      if(startSurvey(state,r.site)){save();travelTo(r.camps[0])}
    });
  if(!r.home)act(siteArt(hearth),'Frostpost','Return home',()=>travelTo(null));
  act(gameArt('map'),'Other destinations','All routes',()=>settlementMenu());
  return row;
}

// ---------------------------------------------------------------- view
function render(){
  const site=shown,r=survey(site),g=plan(r.stops.length,narrow.matches);
  if(pick?.site!==site||!r.stops[pick.i])pick={site,i:frontier(r)};
  dialog(`${r.p.bearing.name} trail`,r.p.replay?`Resurvey ${r.p.replay.leg+1}/${r.camps.length} · Try either fork again. All camps and rails stay open.`:'Free sled rides. Choose a crossing at each camp. Only the final checkpoint reveals the destination.');
  const root=el('div','ta');
  root.append(stats(r));
  if(r.home&&r.empty&&!r.reached){
    const note=el('div','ta-note',`<span><strong>Pack the sled first.</strong> Supplies for the camps travel from Frostpost. You can still scout ${r.stops[1]?.name??'the trail'} empty-handed.</span>`);
    note.append(button('ta-note-go','Pack sled',()=>sledMenu(site)));
    root.append(note);
  }else if(r.cur<0)root.append(el('div','ta-note is-away',`<span>You are at <strong>${state.visiting instanceof TrailCamp?state.visiting.title(state):state.visiting.name}</strong>, off this trail. Frostpost is always one free ride away.</span>`));
  const map=el('div',`ta-map${g.vertical?' is-tall':''}${r.mountain?' is-mountain':''}${r.river?' is-river':''}`,mapSvg(r,g));
  root.append(map);
  root.append(el('div','ta-legend',`<span><i class="ta-key-track"></i>Sled trail</span><span><i class="ta-key-unknown"></i>Unscouted</span><span><i class="ta-key-rail"></i>Railway</span>${r.river?'<span><i class="ta-key-river"></i>River</span>':''}${r.mountain?'<span><i class="ta-key-peak"></i>Mountains</span>':''}`));
  const slot=el('div','ta-slot');
  root.append(slot,actions(r));
  $('#list').append(root);
  const stops=[...map.querySelectorAll('.ta-stop')];
  function select(i,focus){
    pick={site,i};
    for(const s of stops)s.classList.toggle('is-picked',+s.dataset.i===i);
    slot.replaceChildren(card(r,i));
    if(focus)stops[i].focus({preventScroll:true});
  }
  for(const s of stops){
    const i=+s.dataset.i;
    s.onclick=()=>{select(i);slot.scrollIntoView({block:'nearest'})};
    s.onkeydown=e=>{
      const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
      if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i);slot.querySelector('.ta-go:enabled')?.focus()}
      else if(step){e.preventDefault();select(Math.max(0,Math.min(stops.length-1,i+step)),true)}
    };
  }
  select(pick.i);
  (slot.querySelector('.ta-go:enabled')??stops[pick.i]).focus({preventScroll:true});
}
narrow.addEventListener('change',()=>{if(shown&&modal.open&&$('#list>.ta'))render()});
// Opening picks the next useful stop; a layout change while open keeps the current pick.
globalThis.trailAtlas=site=>{shown=site;pick=null;render()};
})();
