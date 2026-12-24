// Rivers, bridges, lakes and roads (geography.js): the overview under Wilderness,
// on-site bridge construction, and map layers for the wilderness survey.
// Panels reuse the wilderness classes (wilderness.css) for a consistent look.
let geoPick=null,geoNote=null;
const geoProject=(x,y)=>`${((x-y)*iso).toFixed(0)},${((x+y)/2).toFixed(0)}`;
let geoStatic='';
// Lakes, rivers and peaks never change; bridges and roads follow the save.
function geoSvg(){
  if(!geoStatic){
    let out='';
    for(const lake of geoLakes){
      const pts=[];
      for(let i=0;i<36;i++){const a=i*Math.PI/18,f=lakeShore(lake,a);pts.push(geoProject(lake.x+Math.cos(a)*lake.rx*f,lake.y+Math.sin(a)*lake.ry*f))}
      out+=`<polygon class="geo-lake" points="${pts.join(' ')}"/>`;
    }
    for(const river of geoRivers){
      const p=river.pts,n=p.length/2,left=[],right=[];
      for(let i=0;i<n;i+=2){
        left.push(geoProject(p[2*i]+river.nx[i]*river.hw,p[2*i+1]+river.ny[i]*river.hw));
        right.unshift(geoProject(p[2*i]-river.nx[i]*river.hw,p[2*i+1]-river.ny[i]*river.hw));
      }
      out+=`<polygon class="geo-river" points="${left.concat(right).join(' ')}"/>`;
    }
    for(const p of [...geoPeaks].sort((a,b)=>a.x+a.y-b.x-b.y)){
      const x=(p.x-p.y)*iso,y=(p.x+p.y)/2,w=p.r*1.2,h=p.h*1.4;
      out+=`<polygon class="geo-peak${p.high?' high':''}" points="${(x-w).toFixed(0)},${y.toFixed(0)} ${x.toFixed(0)},${(y-h).toFixed(0)} ${(x+w).toFixed(0)},${y.toFixed(0)}"/>`;
    }
    geoStatic=out;
  }
  let roads='';
  for(const road of state.geo.roads){
    const pts=[];
    for(let i=0;i<road.pts.length;i+=2)pts.push(geoProject(road.pts[i],road.pts[i+1]));
    roads+=`<polyline class="geo-road" points="${pts.join(' ')}"/>`;
  }
  const marks=geoCrossings.map(c=>{
    const x=((c.x-c.y)*iso).toFixed(0),y=((c.x+c.y)/2).toFixed(0);
    return `<circle class="geo-cross ${c.ford?'ford':'tier'+geoBridge(state,c).tier}" cx="${x}" cy="${y}" r="60"/>`;
  }).join('');
  return geoStatic+roads+marks;
}
// Crossings a planned road passes, bank to bank.
function geoVia(pts){
  const via=[],near=(i,b)=>Math.abs(pts[i]-b.x)<2&&Math.abs(pts[i+1]-b.y)<2;
  for(let i=0;i+3<pts.length;i+=2){
    const c=geoCrossings.find(c=>near(i,c.banks[0])&&near(i+2,c.banks[1])||near(i,c.banks[1])&&near(i+2,c.banks[0]));
    if(c)via.push(c);
  }
  return via;
}
function geoTierName(c){
  if(c.ford)return 'Ford';
  const b=geoBridge(state,c);
  return b.tier?bridgeTiers[b.tier-1].name:'Open water';
}
function geoCrossText(c){
  if(c.ford)return 'Walkers wade at 40% pace, sleds at 30%';
  const tier=geoBridge(state,c).tier;
  return ['Bridge site · No crossing yet','Walkers cross · Sleds use a ford','Walkers and sleds cross','Enable direct freight trains at outposts across the river'][tier];
}
function geoAway(c){
  const d=distance(state.visiting?locationOf(state,hearth):hero,c);
  if(!state.visiting&&atCrossing(state,c))return 'You are here';
  return `${d<1000?Math.round(d/10)*10:(d/1000).toFixed(1)+'k'} steps ${state.visiting?'from Frostpost':'away'}`;
}
function geoArtFor(c){return c.ford?gameArt('boots'):gameArt('build')}
// Every on-site action re-checks proximity and reports on the refreshed panel.
function crossingRun(c,key,act,done){
  const ok=atCrossing(state,c)&&act();
  if(ok)save();
  geoNote={c,ok,text:ok?done():atCrossing(state,c)?'That did not work. Check cash and materials.':'Walk back to this crossing first.'};
  crossingMenu(c,key);
}
function crossingMenu(c,focus=''){
  const near=atCrossing(state,c),river=geoRivers[c.river].name;
  if(c.ford){
    const root=wildView(c.name,`<strong>Natural ford · ${river}</strong><br>${geoCrossText(c)}`,gameArt('boots'));
    const others=wildSection(root,'Bridge sites on this river');
    for(const site of geoBridgeSites.filter(b=>b.river===c.river))
      wildButton(others,site.name,`${geoTierName(site)} · ${geoAway(site)}`,geoArtFor(site),()=>crossingMenu(site),true);
    geoNav(root,c);
    return;
  }
  const b=geoBridge(state,c),cash=`$${state.cash.toLocaleString()}`;
  const root=wildView(c.name,`<strong>${geoTierName(c)} · ${river}</strong><br>${geoCrossText(c)} · ${cash}`,gameArt('build'));
  const note=geoNote?.c===c?geoNote:null;
  geoNote=null;
  if(note){
    const status=inNode('p',`wild-status${note.ok?'':' failed'}`,note.text);
    status.setAttribute('role','status');root.append(status);
  }
  if(!near)root.append(inNode('p','wild-note',`${geoAway(c)}<br>${state.visiting?'Return to Frostpost, then walk here.':'Build on site: walk to either bank with materials.'}`));
  if(b.build){
    const tier=bridgeTiers[b.build-1],f=bridgeProgress(b),section=wildSection(root,`Building ${tier.name.toLowerCase()} · ${Math.round(f*100)}%`);
    section.append(inNode('div','geo-progress',`<span style="width:${(f*100).toFixed(1)}%"></span>`));
    let ready=0;
    for(const [i,[k,n]] of tier.need.entries()){
      const left=n-b.got[i],pack=state.bag[k],staged=bridgeStock(state,c,k)-pack;
      if(left>0)ready+=Math.min(left,pack+staged);
      wildInfo(section,icon(k),`${goods[k]} · ${b.got[i]}/${n}`,left<=0?'Delivered':`Pack ${pack}${staged?` · Nearby depots ${staged}`:''}`);
    }
    wildButton(section,'Deliver materials',!near?'Walk to the crossing first':ready?`Hand over ${ready} from your pack and nearby depot outposts`:'Bring the missing materials',gameArt('pack'),
      ()=>crossingRun(c,'deliver',()=>supplyBridge(state,c,emit)>0,()=>{
        const now=geoBridge(state,c);
        return now.build?`Delivered · ${Math.round(bridgeProgress(now)*100)}% built`:`${bridgeTiers[now.tier-1].name} open`;
      }),near&&ready>0,'deliver');
  }else if(b.tier<bridgeTiers.length){
    const tier=bridgeTiers[b.tier],section=wildSection(root,b.tier?'Upgrade':'Build');
    const need=tier.need.map(([k,n])=>`${n} ${goods[k]}`).join(' · ');
    wildButton(section,`Start ${tier.name.toLowerCase()} · $${tier.cash}`,!near?'Walk to the crossing first':state.cash<tier.cash?`Need $${tier.cash}`:`${tier.about}. Then deliver ${need}.`,gameArt('build'),
      ()=>crossingRun(c,'deliver',()=>startBridge(state,c),()=>`Construction started · Deliver ${need}`),near&&state.cash>=tier.cash,'start');
  }
  const ladder=wildSection(root,'Bridge levels');
  bridgeTiers.forEach((tier,i)=>{
    const done=b.tier>i,now=b.build===i+1;
    wildInfo(ladder,done?gameArt('build'):icon(tier.need[tier.need.length-1][0]),`${tier.name}${done?' · Built':now?' · Under way':''}`,
      `${tier.about} · $${tier.cash} + ${tier.need.map(([k,n])=>`${n} ${goods[k]}`).join(', ')}`);
  });
  const depots=bridgeDepots(state,c);
  if(depots.length)wildInfo(ladder,wildPicture(wildDepot),'Supplies nearby',`${depots.map(s=>s.name).join(', ')} can hand over staged materials`);
  geoNav(root,c);
  if(focus)wildFocus(root,focus);
}
function geoNav(root,c){
  const nav=inNode('section','wild-sec','');
  root.append(nav);
  if(!atCrossing(state,c))option('Walk there',state.visiting?'Return to Frostpost first':'The panel opens on arrival',!state.visiting,()=>go(c),gameArt('boots'),nav);
  option('Show on map','Center the camera here',!state.visiting,()=>camera.inspect(c),gameArt('map'),nav);
  wildButton(nav,'Rivers & roads','All crossings',gameArt('back'),()=>{geoPick=c;geographyMenu()},true,'all');
}
// Whole-map overview: crossings as pins, outposts as dots, roads and lakes listed.
function geographyMenu(){
  const built=geoBridgeSites.filter(c=>geoBridge(state,c).tier).length;
  const root=wildernessView(geographyMenu,`${built}/${geoBridgeSites.length} bridges · ${state.geo.roads.length} roads · $${state.cash.toLocaleString()}<br>Wade a ford or build a bridge on site.`);
  if(!geoCrossings.includes(geoPick))geoPick=geoCrossings.reduce((a,b)=>distance(hero,b)<distance(hero,a)?b:a);
  const corners=[[bounds.west,bounds.north],[bounds.east,bounds.north],[bounds.east,bounds.south],[bounds.west,bounds.south]];
  const x0=(bounds.west-bounds.south)*iso,x1=(bounds.east-bounds.north)*iso,y0=(bounds.west+bounds.north)/2,y1=(bounds.east+bounds.south)/2;
  const pct=o=>[((o.x-o.y)*iso-x0)/(x1-x0)*100,((o.x+o.y)/2-y0)/(y1-y0)*100];
  const at=o=>{const [x,y]=pct(o);return `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%`};
  const map=inNode('div','wild-map wide geo-map',`<svg viewBox="${x0.toFixed(0)} ${y0.toFixed(0)} ${(x1-x0).toFixed(0)} ${(y1-y0).toFixed(0)}" preserveAspectRatio="none" aria-hidden="true">
    <polygon class="wild-land" points="${corners.map(([x,y])=>geoProject(x,y)).join(' ')}"/>${geoSvg()}</svg>`);
  map.style.setProperty('--ratio',((x1-x0)/(y1-y0)).toFixed(3));
  map.setAttribute('role','group');map.setAttribute('aria-label','Rivers, bridges and roads');
  map.insertAdjacentHTML('beforeend',`<span class="geo-town" style="${at(locationOf(state,hearth))}" title="Frostpost"></span>`);
  for(const site of wildSites)if(site.post(state))map.insertAdjacentHTML('beforeend',`<span class="geo-post" style="${at(site)}" title="${site.name}"></span>`);
  if(!state.visiting){
    const [x,y]=pct(hero);
    map.insertAdjacentHTML('beforeend',`<span class="wild-you" style="left:${Math.min(97,Math.max(3,x)).toFixed(2)}%;top:${Math.min(96,Math.max(4,y)).toFixed(2)}%" title="You"></span>`);
  }
  const card=inNode('section','wild-card','');
  const pins=geoCrossings.map(c=>{
    const b=inNode('button',`geo-pin ${c.ford?'ford':'tier'+geoBridge(state,c).tier}`,`<span>${c.ford?'≈':geoBridge(state,c).tier||'·'}</span>`);
    b.type='button';b.style.cssText=at(c);b.title=c.name;
    b.setAttribute('aria-label',`${c.name}, ${geoTierName(c)}, ${geoAway(c)}`);
    b.onclick=()=>choose(c,true);
    map.append(b);
    return b;
  });
  root.append(map,card);
  function choose(c,reveal){
    geoPick=c;
    pins.forEach((pin,i)=>pin.setAttribute('aria-pressed',geoCrossings[i]===c));
    const b=!c.ford&&geoBridge(state,c);
    const progress=b?.build?`<div class="geo-progress"><span style="width:${(bridgeProgress(b)*100).toFixed(1)}%"></span></div>`:'';
    card.innerHTML=`<div class="wild-head">${geoArtFor(c)}<div><strong>${c.name}</strong> <span class="wild-tag">${geoRivers[c.river].name}</span><small>${geoTierName(c)}${b?.build?` · Building ${bridgeTiers[b.build-1].name.toLowerCase()} ${Math.round(bridgeProgress(b)*100)}%`:''}<br>${geoCrossText(c)}<br>${geoAway(c)}</small></div></div>${progress}`;
    const actions=inNode('div','wild-sec','');card.append(actions);
    if(atCrossing(state,c))wildButton(actions,'Manage crossing',c.ford?'Ford details':'Start, upgrade and deliver materials',gameArt('build'),()=>crossingMenu(c),true,'manage');
    else option('Walk there',state.visiting?'Return to Frostpost first':'The panel opens on arrival',!state.visiting,()=>go(c),gameArt('boots'),actions);
    option('Show on map','Center the camera here',!state.visiting,()=>camera.inspect(c),gameArt('map'),actions);
    if(reveal)card.firstElementChild.scrollIntoView({block:'nearest'});
  }
  choose(geoPick);
  const roads=wildSection(root,'Roads');
  const name=end=>end<0?'Frostpost':wildSites[end].name;
  for(const road of state.geo.roads)wildInfo(roads,gameArt('cart'),`${name(road.a)} – ${name(road.b)}`,`${Math.round(roadLength(road.pts)/10)*10} steps · Sleds 80% faster`);
  if(!state.geo.roads.length)wildInfo(roads,gameArt('cart'),'No roads yet','Build roads at an outpost to link Frostpost or other outposts. Sleds run 80% faster on them.');
  const lakes=wildSection(root,'Frozen lakes');
  geoLakes.forEach((lake,i)=>{
    const holes=geoHoles.filter(h=>h.lake===i),fish=holes.reduce((n,h)=>n+state.fish[h.slot].count,0);
    const hut=wildSites.find(s=>s.lake===i);
    wildInfo(lakes,icon(2),`${lake.name} · ${fish} fish`,`${holes.length} holes · Fish through the ice${hut?` or build an ice fishing hut at ${hut.name}`:''}`);
  });
}
