// Wilderness geography beyond the largest town walls: rivers that divide the
// wilds, frozen lakes with fishing holes, mountains and cliffs that block
// walking, bridges built on site and sled roads between outposts.
// Shapes are fixed world data. Saves keep bridge tiers, construction
// deliveries and roads in s.geo, and lake fish in s.fish.
function geoRandom(seed){
  return ()=>{
    seed=seed+0x6d2b79f5|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
// Catmull-Rom through control points, returned as flat [x,y,...] about `step` apart.
function geoSmooth(points,step){
  const out=[],last=points.length-1;
  for(let i=0;i<last;i++){
    const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(last,i+2)];
    const n=Math.max(1,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/step));
    for(let j=0;j<n;j++){
      const t=j/n,t2=t*t,t3=t2*t;
      for(let a=0;a<2;a++)out.push(.5*(2*p1[a]+(p2[a]-p0[a])*t+(2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*t2+(3*p1[a]-p0[a]-3*p2[a]+p3[a])*t3));
    }
  }
  out.push(points[last][0],points[last][1]);
  return out;
}
const geoRivers=[
  {name:'Kettle River',hw:40,points:[[3080,-1540],[2600,-1580],[2250,-1640],[1900,-1760],[1450,-1800],[1000,-1760],[500,-1840],[0,-1880],
    [-500,-1820],[-950,-1760],[-1400,-1700],[-1750,-1560],[-1960,-1250],[-2040,-850],[-2000,-400],[-1960,0],[-2020,400],[-2080,800],
    [-2200,1200],[-2450,1560],[-2750,1720],[-3080,1800]]},
  {name:'Dawnrun',hw:34,points:[[2080,-1010],[2060,-700],[2020,-350],[2040,0],[2070,350],[1980,750],[1820,1150],[1650,1550],
    [1480,1950],[1380,2350],[1320,2700],[1300,3080]]}
].map((river,index)=>{
  const pts=geoSmooth(river.points,30),n=pts.length/2,nx=new Float32Array(n),ny=new Float32Array(n);
  for(let i=0;i<n;i++){
    const a=Math.max(0,i-1),b=Math.min(n-1,i+1);
    const tx=pts[2*b]-pts[2*a],ty=pts[2*b+1]-pts[2*a+1],d=Math.hypot(tx,ty)||1;
    nx[i]=-ty/d;ny[i]=tx/d;
  }
  return {index,name:river.name,hw:river.hw,pts,nx,ny};
});
// Fords are natural shallows: slow, but nothing is ever cut off. Bridge sites
// start as open water and take materials delivered on site.
class Crossing {
  constructor(index,name,river,x,y,ford){
    const r=geoRivers[river],n=r.pts.length/2;
    let best=0,range=Infinity;
    for(let i=0;i<n;i++){
      const d=(r.pts[2*i]-x)**2+(r.pts[2*i+1]-y)**2;
      if(d<range){range=d;best=i}
    }
    const cx=r.pts[2*best],cy=r.pts[2*best+1],nx=r.nx[best],ny=r.ny[best],out=r.hw+26;
    Object.assign(this,{index,name,river,ford,x:cx,y:cy,nx,ny,tx:ny,ty:-nx,hw:r.hw,half:ford?42:16});
    this.banks=[{x:cx-nx*out,y:cy-ny*out},{x:cx+nx*out,y:cy+ny*out}];
  }
  toJSON(){return {crossing:this.index}}
}
const geoCrossings=[
  ['Kettle Narrows',0,0,-1880],['Spruce Bend',0,-1870,-1400],['Frostwind Crossing',0,-1965,-60],['Lynx Ferry',0,2250,-1640],
  ['Kettle Shallows',0,1450,-1800,true],['Westwater Ford',0,-2080,800,true],
  ['Dawn Bridge',1,2040,40],['Birch Crossing',1,1650,1550],['Otter Shallows',1,1320,2720,true]
].map(([name,river,x,y,ford],i)=>new Crossing(i,name,river,x,y,!!ford));
const geoBridgeSites=geoCrossings.filter(c=>!c.ford);
const bridgeTiers=[
  {name:'Footbridge',cash:40,need:[[0,24]],about:'Walkers cross at full pace'},
  {name:'Sled bridge',cash:120,need:[[0,30],[3,30]],about:'Freight sleds cross without the ford'},
  {name:'Rail trestle',cash:320,need:[[3,40],[18,24],[15,12]],about:'Unlock direct trains to Frostpost at outposts across the river'}
];
// Lake shorelines wobble around an ellipse. Ice is solid ground.
const geoLakes=[
  {name:'Mirror Lake',x:-1150,y:2560,rx:400,ry:230,seed:3,holes:[[-1100,2420],[-1250,2440],[-1000,2430],[-1300,2540],[-1020,2560],[-1160,2660],[-1400,2600],[-860,2600]]},
  {name:'Glass Lake',x:1150,y:-2470,rx:430,ry:240,seed:7,holes:[[1140,-2310],[1000,-2330],[1270,-2320],[960,-2440],[1300,-2450],[1130,-2560],[860,-2520],[1420,-2500]]},
  {name:'Ottertail Lake',x:2560,y:1000,rx:300,ry:200,seed:11,holes:[[2450,930],[2600,900],[2700,1020],[2480,1060],[2580,1100],[2380,1010]]}
];
function lakeShore(lake,angle){
  const k=lake.seed;
  return 1+.07*Math.sin(3*angle+k)+.04*Math.sin(5*angle+2*k)+.025*Math.sin(9*angle+3*k);
}
function lakeInside(lake,x,y,margin=0){
  const u=(x-lake.x)/lake.rx,v=(y-lake.y)/lake.ry;
  return Math.hypot(u,v)<lakeShore(lake,Math.atan2(v,u))+margin/Math.min(lake.rx,lake.ry);
}
// Fishing holes are appended after every legacy and wild resource slot.
const geoHoleCap=8,geoHoleRefill=5;
const geoHoles=[];
for(const [i,lake] of geoLakes.entries())for(const [x,y] of lake.holes){
  const hole={x,y,k:2,lake:i,slot:nodes.length};
  nodes.push(hole);geoHoles.push(hole);
}
// Peaks hide the ground behind them on screen, so that ground is rock too:
// nothing can stand where the drawing would cover it.
const geoRanges=[
  {name:'Lynx Teeth',high:true,r:86,h:150,seed:5,points:[[1450,-1180],[1800,-1120],[2080,-1060],[2400,-1110],[2760,-1180]]},
  {name:'Raven Spine',high:true,r:80,h:140,seed:9,points:[[-1520,-2240],[-1220,-2470],[-900,-2700]]},
  {name:'Greywall Cliffs',high:false,r:62,h:58,seed:2,points:[[-1180,640],[-1330,910],[-1480,1180],[-1620,1460],[-1700,1720]]},
  {name:'Hollow Crags',high:false,r:58,h:50,seed:4,points:[[640,2720],[820,2860],[990,2980]]}
];
const geoPeaks=[];
for(const range of geoRanges){
  const random=geoRandom(range.seed*7919),pts=geoSmooth(range.points,8),peaks=[];
  let travelled=0,next=0;
  for(let i=2;i<pts.length;i+=2){
    travelled+=Math.hypot(pts[i]-pts[i-2],pts[i+1]-pts[i-1]);
    if(travelled<next&&i<pts.length-2)continue;
    const tx=pts[i]-pts[i-2],ty=pts[i+1]-pts[i-1],d=Math.hypot(tx,ty)||1;
    const r=range.r*(.82+random()*.36),h=range.h*(.72+random()*.5),side=(random()-.5)*range.r*.4;
    peaks.push({x:pts[i]-ty/d*side,y:pts[i+1]+tx/d*side,r,h,high:range.high,range,seed:Math.floor(random()*1e6)});
    // Lower foothills step down toward the viewer on alternate peaks.
    if(peaks.length%2===0){
      const f=.7*r;
      peaks.push({x:pts[i]+f*.6,y:pts[i+1]+f*.6,r:r*.58,h:h*.46,high:range.high,range,seed:Math.floor(random()*1e6)});
    }
    next=travelled+range.r*(range.high?1.05:1.1);
  }
  for(const p of peaks){p.L=p.h*Math.SQRT2;geoPeaks.push(p)}
  range.peaks=peaks;
}
function peakHit(p,x,y,pad){
  const dx=x-p.x,dy=y-p.y,r=p.r+pad;
  if(dx*dx+dy*dy<r*r)return true;
  const along=-(dx+dy)*Math.SQRT1_2;
  if(along<=0||along>p.L+pad)return false;
  const across=Math.abs(dx-dy)*Math.SQRT1_2;
  return across<(p.high?p.r*(1-along/p.L):p.r*.8)+pad;
}
// A sparse 32-unit grid lists the shapes that may touch each cell. Cells
// also carry a class: clear for any pad up to 16, solid water, or mixed.
const geoCell=32,geoDim=192,geoOrigin=-3072,geoPad=7;
const geoIndex=new Int32Array(geoDim*geoDim),geoCells=[null],geoKind=new Uint8Array(geoDim*geoDim);
const GEO_OPEN=-1,GEO_WATER=-2,GEO_ROCK=-3;
function geoMark(x0,y0,x1,y1,shape){
  const c0=Math.max(0,Math.floor((x0-geoOrigin)/geoCell)),c1=Math.min(geoDim-1,Math.floor((x1-geoOrigin)/geoCell));
  const r0=Math.max(0,Math.floor((y0-geoOrigin)/geoCell)),r1=Math.min(geoDim-1,Math.floor((y1-geoOrigin)/geoCell));
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
    const i=r*geoDim+c;
    if(!geoIndex[i]){geoIndex[i]=geoCells.length;geoCells.push([])}
    geoCells[geoIndex[i]].push(shape);
  }
}
for(const river of geoRivers){
  const p=river.pts,pad=river.hw+16;
  for(let i=0;i+3<p.length;i+=2){
    const seg={type:1,ax:p[i],ay:p[i+1],bx:p[i+2],by:p[i+3],hw:river.hw};
    geoMark(Math.min(seg.ax,seg.bx)-pad,Math.min(seg.ay,seg.by)-pad,Math.max(seg.ax,seg.bx)+pad,Math.max(seg.ay,seg.by)+pad,seg);
  }
}
for(const c of geoCrossings){
  const span=c.half+c.hw+20;
  geoMark(c.x-span,c.y-span,c.x+span,c.y+span,{type:2,crossing:c});
}
for(const p of geoPeaks){
  p.type=3;
  const reach=p.r+16,back=p.L*Math.SQRT1_2;
  geoMark(p.x-back-reach,p.y-back-reach,p.x+reach,p.y+reach,p);
}
for(const lake of geoLakes){
  const rx=lake.rx*1.16+16,ry=lake.ry*1.16+16;
  geoMark(lake.x-rx,lake.y-ry,lake.x+rx,lake.y+ry,{type:4,lake});
}
function segmentGap(f,x,y){
  const dx=f.bx-f.ax,dy=f.by-f.ay,len=dx*dx+dy*dy;
  const t=len?Math.max(0,Math.min(1,((x-f.ax)*dx+(y-f.ay)*dy)/len)):0;
  return Math.hypot(f.ax+dx*t-x,f.ay+dy*t-y);
}
const geoEdge={west:bounds.west+12,east:bounds.east-12,north:bounds.north+12,south:bounds.south-12};
// Open ground, open water, rock, or the index of the crossing underfoot.
function geoAt(x,y,pad=0){
  if(x<geoEdge.west||x>geoEdge.east||y<geoEdge.north||y>geoEdge.south)return GEO_ROCK;
  const i=((y-geoOrigin)>>5)*geoDim+((x-geoOrigin)>>5),kind=geoKind[i];
  if(kind===0)return GEO_OPEN;
  if(kind===1)return GEO_WATER;
  return geoExact(geoCells[geoIndex[i]],x,y,pad);
}
function geoExact(list,x,y,pad){
  let wet=false;
  for(const f of list){
    if(f.type===3){if(peakHit(f,x,y,pad))return GEO_ROCK}
    else if(f.type===1&&!wet&&segmentGap(f,x,y)<f.hw+pad)wet=true;
  }
  if(!wet)return GEO_OPEN;
  for(const f of list)if(f.type===2){
    const c=f.crossing,dx=x-c.x,dy=y-c.y;
    if(Math.abs(dx*c.tx+dy*c.ty)<c.half-pad&&Math.abs(dx*c.nx+dy*c.ny)<c.hw+14+pad)return c.index;
  }
  return GEO_WATER;
}
function geoLakeAt(x,y,margin=0){
  const list=geoCells[geoIndex[Math.floor((y-geoOrigin)/geoCell)*geoDim+Math.floor((x-geoOrigin)/geoCell)]];
  if(list)for(const f of list)if(f.type===4&&lakeInside(f.lake,x,y,margin))return f.lake;
  return null;
}
// Classify each listed cell from its centre: 23 units reach its corners.
for(let i=0;i<geoDim*geoDim;i++){
  if(!geoIndex[i])continue;
  const list=geoCells[geoIndex[i]],x=geoOrigin+(i%geoDim+.5)*geoCell,y=geoOrigin+(Math.floor(i/geoDim)+.5)*geoCell;
  if(geoExact(list,x,y,40)===GEO_OPEN)continue;
  const solid=list.every(f=>f.type!==2&&f.type!==3)&&list.some(f=>f.type===1&&segmentGap(f,x,y)<f.hw-24);
  geoKind[i]=solid?1:2;
}
// Resources keep clear of water, rock and lake ice.
function geoClear(x,y,margin){
  const c0=Math.max(0,Math.floor((x-margin-geoOrigin)/geoCell)),c1=Math.min(geoDim-1,Math.floor((x+margin-geoOrigin)/geoCell));
  const r0=Math.max(0,Math.floor((y-margin-geoOrigin)/geoCell)),r1=Math.min(geoDim-1,Math.floor((y+margin-geoOrigin)/geoCell));
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
    const list=geoCells[geoIndex[r*geoDim+c]];
    if(list)for(const f of list){
      if(f.type===1?segmentGap(f,x,y)<f.hw+margin:f.type===3?peakHit(f,x,y,margin):f.type===4&&lakeInside(f.lake,x,y,margin))return false;
    }
  }
  return true;
}
// No geography reaches into the valley around the town.
function geoInside(p){return p.x>valley.west&&p.x<valley.east&&p.y>valley.north&&p.y<valley.south}
const geoSpeed={walk:{road:1.3,ford:.4,bridge:1,rail:1},sled:{road:1.8,ford:.3,bridge:1,rail:1},train:{road:1,ford:0,bridge:0,rail:1}};
function geoBridge(s,c){return s.geo.bridges[c.index]}
function geoOpen(s,code,mode){
  if(code===GEO_OPEN)return true;
  if(code<0)return false;
  const c=geoCrossings[code];
  if(c.ford)return mode!=='train';
  const tier=s.geo?.bridges[code]?.tier??0;
  return mode==='train'?tier>=3:mode==='sled'?tier>=2:tier>=1;
}
function geoCrossFactor(s,c,mode){
  if(c.ford)return geoSpeed[mode].ford;
  const tier=geoBridge(s,c).tier;
  if(mode==='sled'?tier<2:tier<1)return 0;
  return tier>=3?geoSpeed[mode].rail:geoSpeed[mode].bridge;
}
// Sampled line of sight. With `fixed`, every crossing counts as water so that
// graph legs pay the crossing's own pace. Shapes are padded except near the ends.
function geoLine(s,a,b,mode,fixed=false){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),n=Math.ceil(d/11),near=Math.ceil(14*n/d);
  for(let i=1;i<=n;i++){
    const x=a.x+dx*i/n,y=a.y+dy*i/n;
    if(x<geoEdge.west||x>geoEdge.east||y<geoEdge.north||y>geoEdge.south)return false;
    const cell=((y-geoOrigin)>>5)*geoDim+((x-geoOrigin)>>5),kind=geoKind[cell];
    if(kind===0)continue;
    if(kind===1)return false;
    const code=geoExact(geoCells[geoIndex[cell]],x,y,i<near||n-i<near?0:geoPad);
    if(code===GEO_OPEN)continue;
    if(fixed||code<0||!geoOpen(s,code,mode))return false;
  }
  return true;
}
// Graph nodes: both banks of every crossing, the ground around each range's
// ends, every wilderness site and four road heads outside the largest walls.
const geoHeads=[{x:0,y:-900,name:'Frostpost'},{x:990,y:-120,name:'Frostpost'},{x:-990,y:-120,name:'Frostpost'},{x:0,y:1300,name:'Frostpost'}];
let geoGraph=null;
function geoNodes(){
  if(geoGraph)return geoGraph;
  const nodes=[],add=(x,y)=>{nodes.push({x,y});return nodes.length-1};
  for(const c of geoCrossings)c.nodes=c.banks.map(b=>add(b.x,b.y));
  for(const range of geoRanges){
    const ends=[range.points[0],range.points[range.points.length-1]];
    for(const [ex,ey] of ends)for(let k=0;k<8;k++){
      const ax=Math.cos(k*Math.PI/4),ay=Math.sin(k*Math.PI/4);
      for(let d=range.r+30;d<range.r+420;d+=15){
        const x=ex+ax*d,y=ey+ay*d,code=geoAt(x,y,geoPad+8);
        if(code===GEO_ROCK&&geoAt(x,y,0)!==GEO_ROCK)continue;
        if(code===GEO_OPEN&&!nodes.some(n=>(n.x-x)**2+(n.y-y)**2<40**2))add(x,y);
        if(code!==GEO_ROCK)break;
      }
    }
  }
  const sites=wildSites.map(site=>add(site.x,site.y)),heads=geoHeads.map(h=>add(h.x,h.y));
  const n=nodes.length,links=nodes.map(()=>[]);
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    if(!geoLine(null,nodes[i],nodes[j],'walk',true))continue;
    const d=distance(nodes[i],nodes[j]);
    links[i].push(j,d);links[j].push(i,d);
  }
  const bank=new Map();
  for(const c of geoCrossings){bank.set(c.nodes[0],c);bank.set(c.nodes[1],c)}
  geoGraph={nodes,links,sites,heads,bank};
  return geoGraph;
}
// Road edges and the cells they pave, rebuilt when the road list changes.
const geoRoadCache=new WeakMap();
function geoRoadInfo(s){
  let info=geoRoadCache.get(s);
  if(info?.rev===s.geo.rev)return info;
  const g=geoNodes(),edges=new Set(),cells=new Set();
  const find=(x,y)=>g.nodes.findIndex(n=>Math.abs(n.x-x)<2&&Math.abs(n.y-y)<2);
  for(const road of s.geo.roads){
    const p=road.pts;
    for(let i=0;i+3<p.length;i+=2){
      const a=find(p[i],p[i+1]),b=find(p[i+2],p[i+3]);
      if(a>=0&&b>=0)edges.add(Math.min(a,b)*1024+Math.max(a,b));
      const d=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]),n=Math.ceil(d/8);
      for(let j=0;j<=n;j++){
        const x=p[i]+(p[i+2]-p[i])*j/n,y=p[i+1]+(p[i+3]-p[i+1])*j/n;
        cells.add(gridKey(Math.floor(x/geoCell),Math.floor(y/geoCell)));
      }
    }
  }
  info={rev:s.geo.rev,edges,cells};
  geoRoadCache.set(s,info);
  return info;
}
function geoOnRoad(s,p){
  return !!s.geo?.roads.length&&geoRoadInfo(s).cells.has(gridKey(Math.floor(p.x/geoCell),Math.floor(p.y/geoCell)));
}
// The nearest point `mode` can stand on, searched in rings around p.
function geoEscape(s,p,mode){
  if(geoOpen(s,geoAt(p.x,p.y),mode))return p;
  for(let r=12;r<=360;r+=12)for(let k=0;k<24;k++){
    const x=p.x+Math.cos(k*Math.PI/12)*r,y=p.y+Math.sin(k*Math.PI/12)*r;
    if(geoAt(x,y)===GEO_OPEN)return {x,y};
  }
  return p;
}
function geoTargets(s,b,mode){
  if(b instanceof Crossing)return geoOpen(s,b.index,mode)?[b,...b.banks]:b.banks;
  return [geoEscape(s,b,mode)];
}
// Links from a free point into the graph. A point on a crossing joins both banks.
function geoLinks(s,p,mode,out){
  const g=geoNodes(),code=geoAt(p.x,p.y);
  out.length=0;
  if(code>=0){
    const c=geoCrossings[code],f=geoCrossFactor(s,c,mode);
    if(f)for(const i of c.nodes)out.push(i,distance(p,g.nodes[i])/f);
    return out;
  }
  for(let i=0;i<g.nodes.length;i++)if(geoLine(s,p,g.nodes[i],mode,true))out.push(i,distance(p,g.nodes[i]));
  return out;
}
const geoStartLinks=[],geoEndLinks=[];
// Dijkstra over the graph from p. Returns travel cost (distance over pace) per node.
function geoSearch(s,p,mode,roads){
  const g=geoNodes(),n=g.nodes.length,dist=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-2),done=new Uint8Array(n);
  const info=roads&&s.geo.roads.length?geoRoadInfo(s):null,road=geoSpeed[mode].road;
  geoLinks(s,p,mode,geoStartLinks);
  for(let i=0;i<geoStartLinks.length;i+=2){
    const v=geoStartLinks[i];
    if(geoStartLinks[i+1]<dist[v]){dist[v]=geoStartLinks[i+1];prev[v]=-1}
  }
  for(;;){
    let u=-1,best=Infinity;
    for(let i=0;i<n;i++)if(!done[i]&&dist[i]<best){best=dist[i];u=i}
    if(u<0)break;
    done[u]=1;
    const links=g.links[u],paved=info&&(v=>info.edges.has(Math.min(u,v)*1024+Math.max(u,v)));
    for(let i=0;i<links.length;i+=2){
      const v=links[i];
      if(done[v])continue;
      const cost=best+links[i+1]/(paved&&paved(v)?road:1);
      if(cost<dist[v]){dist[v]=cost;prev[v]=u}
    }
    const c=g.bank.get(u);
    if(c){
      let f=geoCrossFactor(s,c,mode);
      if(f){
        const v=c.nodes[0]===u?c.nodes[1]:c.nodes[0];
        if(!c.ford&&paved&&paved(v))f=Math.max(f,road);
        const cost=best+distance(g.nodes[u],g.nodes[v])/f;
        if(!done[v]&&cost<dist[v]){dist[v]=cost;prev[v]=u}
      }
    }
  }
  return {dist,prev};
}
// Leg pace from node u to v, matching geoSearch.
function geoLegPace(s,u,v,mode,info){
  const g=geoNodes(),c=g.bank.get(u),road=info&&info.edges.has(Math.min(u,v)*1024+Math.max(u,v));
  if(c&&c===g.bank.get(v)){
    const f=geoCrossFactor(s,c,mode);
    return !c.ford&&road?Math.max(f,geoSpeed[mode].road):f;
  }
  return road?geoSpeed[mode].road:1;
}
// A planned way through the wilds: points [x,y,pace,...] after the start, the
// total cost in distance over pace, and whether it rides a rail trestle.
// Cached per geography revision; most trips repeat between the same places.
const geoRoutes=new WeakMap();
function geoRoute(s,a,b,mode='walk',roads=true){
  let cache=geoRoutes.get(s);
  if(!cache||cache.rev!==s.geo.rev){cache={rev:s.geo.rev,map:new Map()};geoRoutes.set(s,cache)}
  const key=`${mode}${+roads}|${Math.round(a.x)},${Math.round(a.y)}|${b instanceof Crossing?'c'+b.index:Math.round(b.x)+','+Math.round(b.y)}`;
  const known=cache.map.get(key);
  if(known)return known;
  if(cache.map.size>400)cache.map.clear();
  const route=geoPlan(s,a,b,mode,roads);
  cache.map.set(key,route);
  return route;
}
function geoPlan(s,a,b,mode,roads){
  const start=geoEscape(s,a,mode),ends=geoTargets(s,b,mode),pts=[];
  let cost=0;
  if(start!==a){pts.push(start.x,start.y,.5);cost+=distance(a,start)/.5}
  const finish=(end,route)=>{route.end=end;return route};
  // Short hops never gain from a road detour.
  if(geoInside(start)&&ends.every(geoInside)||!(roads&&s.geo.roads.length)||ends.every(e=>distance(start,e)<400)){
    let direct=null;
    for(const e of ends)if(geoLine(s,start,e,mode,true)&&(!direct||distance(start,e)<distance(start,direct)))direct=e;
    if(direct){
      pts.push(direct.x,direct.y,1);
      return finish(direct,{pts,cost:cost+distance(start,direct),rail:false});
    }
  }
  const g=geoNodes(),{dist,prev}=geoSearch(s,start,mode,roads);
  let best=Infinity,end=null,via=-1;
  for(const e of ends){
    if(geoLine(s,start,e,mode,true)&&distance(start,e)<best){best=distance(start,e);end=e;via=-1}
    geoLinks(s,e,mode,geoEndLinks);
    for(let i=0;i<geoEndLinks.length;i+=2){
      const v=geoEndLinks[i],total=dist[v]+geoEndLinks[i+1];
      if(total<best){best=total;end=e;via=v}
    }
  }
  if(!end){
    // Unreachable for this mode: head straight on and let the ground stop us.
    const e=ends[0];
    pts.push(e.x,e.y,1);
    return finish(e,{pts,cost:cost+distance(start,e)*4,rail:false});
  }
  const chain=[];
  for(let v=via;v>=0;v=prev[v])chain.push(v);
  chain.reverse();
  const info=roads&&s.geo.roads.length?geoRoadInfo(s):null;
  let rail=false;
  for(let i=0;i<chain.length;i++){
    const v=chain[i],p=g.nodes[v];
    let pace=1;
    if(i){
      pace=geoLegPace(s,chain[i-1],v,mode,info);
      const c=g.bank.get(v);
      if(mode==='train'&&c&&c===g.bank.get(chain[i-1]))rail=true;
    }else{
      const c=geoAt(start.x,start.y);
      if(c>=0)pace=geoCrossFactor(s,geoCrossings[c],mode)||1;
    }
    pts.push(p.x,p.y,pace);
  }
  const last=chain.length?geoAt(end.x,end.y):GEO_OPEN;
  pts.push(end.x,end.y,last>=0?geoCrossFactor(s,geoCrossings[last],mode)||1:1);
  return finish(end,{pts,cost:cost+best,rail});
}
// Live walkers (the player and town crews outside the walls) ask once per step
// for the next point toward b. Planned points are kept per walker until the
// goal or the geography changes.
const geoTrips=new WeakMap();
function geoWaypoint(s,a,b){
  if(geoInside(a)&&geoInside(b)||geoLine(s,a,b,'walk'))return b;
  if(distance(a,b)<96&&!geoOpen(s,geoAt(b.x,b.y),'walk'))return b;
  let trip=geoTrips.get(a);
  const fresh=()=>{
    const route=geoRoute(s,a,b,'walk'),pts=[];
    for(let i=0;i<route.pts.length;i+=3)pts.push({x:route.pts[i],y:route.pts[i+1]});
    trip={x:b.x,y:b.y,rev:s.geo.rev,pts,i:0,lost:0};geoTrips.set(a,trip);
  };
  if(!trip||trip.x!==b.x||trip.y!==b.y||trip.rev!==s.geo.rev)fresh();
  // Knocked off the plan: replan, but not on every step while blocked.
  else if(trip.i<trip.pts.length&&!geoLine(s,a,trip.pts[trip.i],'walk')&&++trip.lost>=20)fresh();
  const pts=trip.pts;
  while(trip.i<pts.length&&(distance(a,pts[trip.i])<3||trip.i<pts.length-1&&geoLine(s,a,pts[trip.i+1],'walk')))trip.i++;
  return trip.i<pts.length?pts[trip.i]:b;
}
// Pace for a live walker: slow in fords, faster on wilderness roads.
function geoPace(s,p){
  if(geoInside(p))return 1;
  const code=geoAt(p.x,p.y);
  if(code>=0&&geoCrossings[code].ford)return geoSpeed.walk.ford;
  return geoOnRoad(s,p)?geoSpeed.walk.road:1;
}
// Blocks a step into water or rock. Someone already stranded (an older save)
// may always step out.
function geoBlocked(s,a,p){
  if(geoInside(p)||geoOpen(s,geoAt(p.x,p.y),'walk'))return false;
  return geoOpen(s,geoAt(a.x,a.y),'walk');
}
// Turn a blocked manual step along the obstacle instead of stopping dead.
function geoSlide(s,a,p){
  const dx=p.x-a.x,dy=p.y-a.y;
  for(const turn of [.6,-.6,1.2,-1.2]){
    const cos=Math.cos(turn),sin=Math.sin(turn),k=Math.cos(turn)**.5;
    const x=a.x+(dx*cos-dy*sin)*k,y=a.y+(dx*sin+dy*cos)*k;
    if(geoOpen(s,geoAt(x,y),'walk')){p.x=x;p.y=y;return true}
  }
  return false;
}
function geoMode(a){return a.stock?'sled':'walk'}
// Travel cost between two places for comparing sled destinations.
function geoTrip(s,a,b){return geoRoute(s,a,b,'sled').cost}
// Fishing holes within radius, for player and crew searches.
function geoFish(p,radius,out){
  for(const hole of geoHoles)if((hole.x-p.x)**2+(hole.y-p.y)**2<=(radius+60)**2)out.push(hole);
}
function geoTick(s,economy){
  for(const hole of geoHoles){
    const pool=s.fish[hole.slot];
    if(pool.count>=geoHoleCap)continue;
    pool.refill+=economy;
    if(pool.refill>=geoHoleRefill){pool.count++;pool.refill-=geoHoleRefill}
  }
}
// ---------------------------------------------------------------- bridges
function atCrossing(s,c){return !s.visiting&&distance(s.hero,c)<=c.hw+96}
function bridgeNeed(b){return b.build?bridgeTiers[b.build-1].need:[]}
function bridgeProgress(b){
  if(!b.build)return 0;
  let got=0,need=0;
  for(const [i,[,n]] of bridgeNeed(b).entries()){got+=b.got[i]??0;need+=n}
  return need?got/need:0;
}
// Depot outposts near a bridge site can supply staged materials.
function bridgeDepots(s,c){
  return wildSites.filter(site=>site.post(s)?.kind===wildDepot&&distance(site,c)<=700);
}
function bridgeStock(s,c,k){
  let n=s.bag[k];
  for(const site of bridgeDepots(s,c))n+=site.post(s).stock[k];
  return n;
}
function startBridge(s,c){
  const b=!c.ford&&geoBridge(s,c),tier=b&&bridgeTiers[b.tier];
  if(!tier||b.build||!atCrossing(s,c)||s.cash<tier.cash)return false;
  s.cash-=tier.cash;b.build=b.tier+1;b.got=tier.need.map(()=>0);s.geo.paint++;
  return true;
}
function supplyBridge(s,c,emit){
  const b=!c.ford&&geoBridge(s,c);
  if(!b?.build||!atCrossing(s,c))return 0;
  let total=0;
  for(const [i,[k,n]] of bridgeNeed(b).entries()){
    let want=n-b.got[i];
    const take=(from,field,source)=>{
      const m=Math.min(want,from[field]);
      if(m<=0)return;
      from[field]-=m;b.got[i]+=m;want-=m;total+=m;emit(source,c,k,m);
    };
    take(s.bag,k,s.hero);
    for(const site of bridgeDepots(s,c))take(site.post(s).stock,k,site);
  }
  if(!total)return 0;
  s.geo.paint++;
  if(bridgeNeed(b).every(([,n],i)=>b.got[i]>=n)){
    b.tier=b.build;b.build=0;b.got=[];s.geo.rev++;
    emit(c,null,0,0,`${bridgeTiers[b.tier-1].name} open · ${c.name}`,'upgrade');
  }
  return total;
}
// ---------------------------------------------------------------- roads
const roadPrice=length=>Math.ceil(length/100)*5;
function roadEnd(s,end){return end<0?null:wildSites[end]}
function roadLinks(s,site){
  return s.geo.roads.filter(r=>r.a===site.index||r.b===site.index);
}
function roadLength(pts){
  let d=0;
  for(let i=0;i+3<pts.length;i+=2)d+=Math.hypot(pts[i+2]-pts[i],pts[i+3]-pts[i+1]);
  return d;
}
// The plain sled way between a built outpost and Frostpost or another outpost,
// ignoring roads already built.
function roadPlan(s,site,other){
  let route;
  if(other){
    route=geoRoute(s,site,other,'sled',false);
  }else{
    for(const head of geoHeads){
      const option=geoRoute(s,site,head,'sled',false);
      if(!route||option.cost<route.cost)route=option;
    }
  }
  const pts=[site.x,site.y];
  for(let i=0;i<route.pts.length;i+=3)pts.push(route.pts[i],route.pts[i+1]);
  const length=roadLength(pts);
  return {pts,length,price:roadPrice(length)};
}
function roadOptions(s,site){
  if(!site.post(s))return [];
  const linked=new Set(roadLinks(s,site).map(r=>r.a===site.index?r.b:r.a));
  const ends=[-1,...wildSites.filter(o=>o!==site&&o.post(s)).map(o=>o.index)].filter(e=>!linked.has(e));
  return ends.map(end=>({end,...roadPlan(s,site,roadEnd(s,end))}));
}
function buildRoad(s,site,end){
  if(!atWildSite(s,site)||!site.post(s))return false;
  const plan=roadOptions(s,site).find(o=>o.end===end);
  if(!plan||s.cash<plan.price)return false;
  s.cash-=plan.price;
  s.geo.roads.push({a:site.index,b:end,pts:plan.pts.map(v=>Math.round(v*100)/100),price:plan.price});
  s.geo.rev++;s.geo.paint++;
  clearRoad(s,plan.pts);
  return true;
}
// A road clears the timber along its line. Its stumps are not replanted.
const roadTrees=[];
function clearRoad(s,pts){
  for(let i=0;i+3<pts.length;i+=2){
    const d=Math.hypot(pts[i+2]-pts[i],pts[i+3]-pts[i+1]),n=Math.ceil(d/24);
    for(let j=0;j<=n;j++){
      const p={x:pts[i]+(pts[i+2]-pts[i])*j/n,y:pts[i+1]+(pts[i+3]-pts[i+1])*j/n};
      if(geoInside(p))continue;
      roadTrees.length=0;nearbySites(0,p,30,roadTrees);
      for(const tree of roadTrees)if(!s.timers[tree.slot]&&distance(tree,p)<20){s.timers[tree.slot]=-1;forestChanged(s,tree.slot)}
    }
  }
}
function removeRoad(s,site,road){
  const i=s.geo.roads.indexOf(road);
  if(i<0||!atWildSite(s,site)||road.a!==site.index&&road.b!==site.index)return false;
  s.geo.roads.splice(i,1);s.cash+=road.price??roadPrice(roadLength(road.pts));
  s.geo.rev++;s.geo.paint++;
  return true;
}
// ---------------------------------------------------------------- saves
// A saved trip leg that runs through water or rock predates the geography.
function geoTrusted(s,path,mode){
  for(let i=3;i<path.length;i+=3){
    const a={x:path[i-3],y:path[i-2]},b={x:path[i],y:path[i+1]};
    if(!(geoInside(a)&&geoInside(b))&&!geoLine(s,a,b,mode))return false;
  }
  return true;
}
function initGeography(s){
  const geo=s.geo??={};
  geo.rev??=0;geo.paint??=0;geo.roads??=[];geo.bridges??=[];
  for(const c of geoCrossings){
    if(c.ford){geo.bridges[c.index]=null;continue}
    const b=geo.bridges[c.index]??={};
    b.tier??=0;b.build??=0;b.got??=[];
  }
  for(const hole of geoHoles)s.fish[hole.slot]??={count:geoHoleCap,refill:0};
  // Older saves may aim at resources that now lie under water or rock.
  for(const w of s.workers){
    if(w.plan?.slot!==undefined&&!worldNode(w.plan.slot)){delete w.plan;w.work=0}
    else if(w.outpost&&w.plan?.path&&!geoTrusted(s,w.plan.path,'walk'))delete w.plan;
    if(w.workingSite!==undefined&&!worldNode(w.workingSite))delete w.workingSite;
  }
  for(const site of wildSites){
    const post=site.post(s);
    if(post)for(const sled of post.sleds)if(sled.trip?.path&&!geoTrusted(s,sled.trip.path,'sled'))delete sled.trip;
  }
  const h=s.hero;
  if(h.site!==undefined&&!worldNode(h.site)){delete h.site;h.work=0}
  if(h.block!=null&&!worldNode(h.block))h.block=null;
  return s;
}
