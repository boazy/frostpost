// Frostpost railway art. Shared track, switch stands and loading platforms are
// painted once into the terrain cache; locomotives and their wagons are small
// isometric models seen along the track, sorted with the rest of the scene.
const railGauge=6;

// The network shown on the ground, or null when the player hides tracks.
function shownRailNetwork(){
  if(state.railway?.showTracks===false)return null;
  const net=railNetwork(state);
  return net.segments.length?net:null;
}

// ---------------------------------------------------------------- track layout
// Static projected paths per network object; a new network means new geometry.
const railLayouts=new WeakMap();
function railLayout(net){
  let layout=railLayouts.get(net);
  if(!layout){layout=buildRailLayout(net);railLayouts.set(net,layout)}
  return layout;
}
function railKey(p){return Math.round(p.x)+','+Math.round(p.y)}
// World rectangle from `from` to `to` along u, `half` either side, appended
// with one winding so overlapping pieces union under the nonzero rule.
function railQuad(path,x,y,ux,uy,from,to,half){
  const nx=-uy,ny=ux;
  let p=project({x:x+ux*from+nx*half,y:y+uy*from+ny*half});path.moveTo(p.x,p.y);
  p=project({x:x+ux*to+nx*half,y:y+uy*to+ny*half});path.lineTo(p.x,p.y);
  p=project({x:x+ux*to-nx*half,y:y+uy*to-ny*half});path.lineTo(p.x,p.y);
  p=project({x:x+ux*from-nx*half,y:y+uy*from-ny*half});path.lineTo(p.x,p.y);
  path.closePath();
}
// How far the rail on side n runs past a joint: through a straight joint it
// continues, an outer corner rail meets its partner beyond the joint, and a
// rail facing a branch stops where it reaches the crossing rail.
function railReach(joint,dx,dy,nx,ny){
  if(joint.arms.length<2)return 0;
  let inner=false;
  for(const w of joint.arms){
    const dot=w.x*dx+w.y*dy;
    if(dot>.99)continue;
    if(dot<-.9)return 0;
    if(w.x*nx+w.y*ny>.5)inner=true;
  }
  return inner?-railGauge:railGauge;
}
function buildRailLayout(net){
  // The network already splits tracks at junctions and shared platforms.
  const segments=net.segments.map(({a,b})=>{
    const len=distance(a,b);
    return {a,b,ux:(b.x-a.x)/len,uy:(b.y-a.y)/len,len};
  });
  const joints=new Map();
  function joint(p){
    const k=railKey(p);
    let j=joints.get(k);
    if(!j){j={x:p.x,y:p.y,arms:[]};joints.set(k,j)}
    return j;
  }
  for(const s of segments){
    s.from=joint(s.a);s.from.arms.push({x:s.ux,y:s.uy});
    s.to=joint(s.b);s.to.arms.push({x:-s.ux,y:-s.uy});
  }
  const g=railGauge,edge=new Path2D(),bed=new Path2D(),gravel=new Path2D(),drift=new Path2D();
  const ties=new Path2D(),tieTops=new Path2D(),rails=new Path2D();
  let seed=7;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  for(const s of segments){
    const {a,ux,uy,len}=s,nx=-uy,ny=ux;
    const shared=j=>j.arms.length>1;
    for(const [path,half] of [[edge,g+9],[bed,g+7.5]]){
      railQuad(path,a.x,a.y,ux,uy,shared(s.from)?-half:-5,len+(shared(s.to)?half:5),half);
    }
    for(let t=3;t<len;t+=7){
      for(const side of [-1,1]){
        const off=side*(g+2.5+rand()*4),p=project({x:a.x+ux*(t+rand()*5)+nx*off,y:a.y+uy*(t+rand()*5)+ny*off});
        const r=.8+rand()*1.1,path=rand()<.55?drift:gravel;
        path.moveTo(p.x+r,p.y);path.ellipse(p.x,p.y,r,r*.6,0,0,Math.PI*2);
      }
    }
    const count=Math.max(1,Math.round(len/12)),step=len/count;
    for(let i=0;i<count;i++){
      const t=(i+.5)*step,x=a.x+ux*t,y=a.y+uy*t;
      railQuad(ties,x,y,ux,uy,-2.3,2.3,g+4.5);
      railQuad(tieTops,x,y,ux,uy,-2.3,-.9,g+3.8);
    }
    for(const side of [-1,1]){
      const sx=nx*side,sy=ny*side;
      const start=railReach(s.from,ux,uy,sx,sy),end=railReach(s.to,-ux,-uy,sx,sy);
      const p=project({x:a.x-ux*start+sx*g,y:a.y-uy*start+sy*g});
      const q=project({x:s.b.x+ux*end+sx*g,y:s.b.y+uy*end+sy*g});
      rails.moveTo(p.x,p.y);rails.lineTo(q.x,q.y);
    }
  }
  // Buffer stops close every dead end.
  const buffers=[];
  for(const j of joints.values())if(j.arms.length===1)buffers.push({x:j.x,y:j.y,ux:-j.arms[0].x,uy:-j.arms[0].y});
  // Switch stands sit in the quadrant with the fewest tracks, nearest the viewer first.
  const switches=net.junctions.map(p=>{
    const arms=joints.get(railKey(p))?.arms??[];
    let best,score=Infinity;
    for(const [qx,qy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
      let n=0;
      for(const w of arms)if(w.x*qx>.5||w.y*qy>.5)n++;
      if(n<score){score=n;best=[qx,qy]}
    }
    return {x:p.x+best[0]*(g+12),y:p.y+best[1]*(g+12)};
  });
  // Loading platforms run along the track on the side facing their building.
  const platforms=[],deck=new Path2D(),deckEdge=new Path2D(),planks=new Path2D(),safety=new Path2D(),stopKeys=new Set();
  for(const stop of net.stops){
    const k=railKey(stop);
    if(stopKeys.has(k))continue;
    stopKeys.add(k);
    let ux=1,uy=0,best=Infinity;
    for(const s of segments){
      const t=Math.max(0,Math.min(s.len,(stop.x-s.a.x)*s.ux+(stop.y-s.a.y)*s.uy));
      const d=Math.hypot(s.a.x+s.ux*t-stop.x,s.a.y+s.uy*t-stop.y);
      if(d<best){best=d;ux=s.ux;uy=s.uy}
    }
    const home=locationOf(state,stop.site),nx=-uy,ny=ux;
    const side=(home.x-stop.x)*nx+(home.y-stop.y)*ny<0?-1:1;
    const expanded=stop.site===carShop?!!state.railway.station:state.plants[stop.site.plant]?.platform;
    const px=nx*side,py=ny*side,inner=g+9.5,outer=g+(expanded?29:21);
    // railQuad spans ±half, so centre the deck between its inner and outer edges.
    const mid=(inner+outer)/2,cx=stop.x+px*mid,cy=stop.y+py*mid;
    railQuad(deckEdge,cx,cy,ux,uy,-23,23,(outer-inner)/2+1.2);
    railQuad(deck,cx,cy,ux,uy,-22,22,(outer-inner)/2);
    for(let t=-18;t<22;t+=5.5){
      const p=project({x:cx+ux*t-px*(mid-inner),y:cy+uy*t-py*(mid-inner)}),q=project({x:cx+ux*t+px*(outer-mid),y:cy+uy*t+py*(outer-mid)});
      planks.moveTo(p.x,p.y);planks.lineTo(q.x,q.y);
    }
    const e0=project({x:stop.x+px*(inner+1.5)-ux*21,y:stop.y+py*(inner+1.5)-uy*21});
    const e1=project({x:stop.x+px*(inner+1.5)+ux*21,y:stop.y+py*(inner+1.5)+uy*21});
    safety.moveTo(e0.x,e0.y);safety.lineTo(e1.x,e1.y);
    platforms.push({x:cx,y:cy,ux,uy,px,py,expanded});
  }
  return {segments,joints,edge,bed,gravel,drift,ties,tieTops,rails,buffers,switches,platforms,deck,deckEdge,planks,safety};
}

// ---------------------------------------------------------------- ground paint
// Painted into terrain tiles from paintTerrain; terrainCache repaints tiles
// when the network object or the showTracks flag changes.
const spurLayouts=new WeakMap();
function paintSpurs(){
  const net=shownRailNetwork();
  if(!net||!state.wild.posts.length)return;
  let entry=spurLayouts.get(net);
  if(!entry||entry.rev!==state.geo.rev){
    const segments=[];
    for(const site of wildSites){
      if(!site.post(state)?.rail)continue;
      const points=outpostLine(state,site);
      if(!points)continue;
      for(let i=1;i<points.length;i++)segments.push({a:points[i-1],b:points[i]});
    }
    entry={rev:state.geo.rev,layout:segments.length?buildRailLayout({segments,stops:[],junctions:[]}):null};
    spurLayouts.set(net,entry);
  }
  if(entry.layout)paintRailLayout(entry.layout);
}
function paintRailway(){
  const net=shownRailNetwork();
  if(net)paintRailLayout(railLayout(net));
}
function paintRailLayout(l){
  c.fillStyle='#82776c';c.fill(l.edge);
  c.fillStyle='#b5a796';c.fill(l.bed);
  c.fillStyle='#8f8378';c.fill(l.gravel);
  c.fillStyle='#eef7fb';c.fill(l.drift);
  c.fillStyle='#5a3826';c.fill(l.deckEdge);
  c.fillStyle='#b98252';c.fill(l.deck);
  c.strokeStyle='#8a5a3a';c.lineWidth=.8;c.stroke(l.planks);
  c.strokeStyle='#ffcf4a';c.lineWidth=2.2;c.stroke(l.safety);
  c.fillStyle='#6b4330';c.fill(l.ties);
  c.fillStyle='#a8714c';c.fill(l.tieTops);
  c.strokeStyle=ink;c.lineWidth=3;c.stroke(l.rails);
  c.strokeStyle='#cfdde4';c.lineWidth=1.2;c.stroke(l.rails);
  for(const p of l.platforms)platformCrates(p);
  for(const b of l.buffers)bufferStop(b);
  for(const s of l.switches)switchStand(s);
}
// Upright world-aligned block: visible faces are those facing +x+y in world.
function railBlock(x,y,ux,uy,from,to,half,low,high,top,side){
  const nx=-uy,ny=ux;
  const corner=(t,h,z)=>{const p=project({x:x+ux*t+nx*h,y:y+uy*t+ny*h});return [p.x,p.y-z]};
  const face=(t0,h0,t1,h1,color)=>{
    const a=corner(t0,h0,low),b=corner(t1,h1,low),d=corner(t1,h1,high),e=corner(t0,h0,high);
    poly([a[0],a[1],b[0],b[1],d[0],d[1],e[0],e[1]],color,ink);
  };
  if(ux+uy>0)face(to,-half,to,half,side);else face(from,-half,from,half,side);
  if(nx+ny>0)face(from,half,to,half,side);else face(from,-half,to,-half,side);
  const a=corner(from,half,high),b=corner(to,half,high),d=corner(to,-half,high),e=corner(from,-half,high);
  poly([a[0],a[1],b[0],b[1],d[0],d[1],e[0],e[1]],top,ink);
}
function bufferStop(b){
  const p=project(b);
  if(!visible(p.x,p.y))return;
  railBlock(b.x,b.y,b.ux,b.uy,1,4,railGauge+2.5,0,5,'#9a5a3d','#70402f');
  railBlock(b.x,b.y,b.ux,b.uy,1.5,3.5,railGauge+1.5,5,8,'#e2574a','#a8463c');
}
function platformCrates(f){
  const p=project(f);
  if(!visible(p.x,p.y))return;
  if(f.expanded)railBlock(f.x+6*f.ux,f.y+6*f.uy,f.ux,f.uy,-5,5,5,0,10,'#9ec8ce','#417488');
  for(const [t,h,s] of [[-13,2,4],[-7,3,3],[14,1,3.5]]){
    const x=f.x+f.ux*t+f.px*h,y=f.y+f.uy*t+f.py*h;
    railBlock(x,y,f.ux,f.uy,-s,s,s,0,s*1.7,'#f0bb7f','#b77648');
  }
}
function switchStand(s){
  const p=project(s);
  if(!visible(p.x,p.y))return;
  const {x,y}=p;
  oval(x+1,y,6,2.4,'#3b6da63d');
  box(x-3.5,y-3,7,4,'#5a3826',1.5,ink);
  line(x,y-2,x,y-14,ink,2.8);line(x,y-2,x,y-14,'#8c9aa8',1.2);
  line(x+1,y-3,x+7,y-8,ink,2.2);line(x+1,y-3,x+7,y-8,'#c8463c',1);
  oval(x,y-17,4.2,4.2,'#ffcf4a',ink);
  line(x-2.6,y-17,x+2.6,y-17,ink,1.6);
}

// ---------------------------------------------------------------- minimap
function mapRails(g,toMap,mr){
  const net=shownRailNetwork();
  if(!net)return;
  g.beginPath();
  for(const {a,b} of net.segments){const p=toMap(a),q=toMap(b);g.moveTo(p.x,p.y);g.lineTo(q.x,q.y)}
  g.lineCap='square';g.strokeStyle='#4b3a31';g.lineWidth=2.4*mr;g.stroke();
  g.setLineDash([1.6*mr,1.6*mr]);g.strokeStyle='#e9eef0';g.lineWidth=1*mr;g.stroke();
  g.setLineDash([]);g.lineCap='butt';
  const r=1.5*mr;g.fillStyle='#ffcf4a';g.strokeStyle='#203749';g.lineWidth=.8*mr;
  for(const s of net.stops){const p=toMap(s);g.fillRect(p.x-r,p.y-r,2*r,2*r);g.strokeRect(p.x-r,p.y-r,2*r,2*r)}
}

// ---------------------------------------------------------------- trains
// Heading code per engine or wagon: 0 +x, 1 -x, 2 +y, 3 -y. Bit 0 shows the
// rear end to the camera; bit 1 mirrors the x-axis model onto the y axis.
const trainFacing=new WeakMap();
function trainCode(o){return trainFacing.get(o)?.code??0}
function steerTrain(o,p){
  let f=trainFacing.get(o);
  if(!f){
    let axis='x',best=Infinity;
    const net=railNetwork(state);
    for(const {a,b} of net.segments){
      const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1;
      const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len));
      const d=Math.hypot(a.x+dx*t-p.x,a.y+dy*t-p.y);
      if(d<best){best=d;axis=Math.abs(dx)>=Math.abs(dy)?'x':'y'}
    }
    const ahead=(o.face??1)>0;
    f={x:p.x,y:p.y,code:axis==='x'?(ahead?0:1):(ahead?3:2)};
    trainFacing.set(o,f);
    return;
  }
  const dx=p.x-f.x,dy=p.y-f.y;
  if(Math.abs(dx)+Math.abs(dy)<.02)return;
  f.code=Math.abs(dx)>=Math.abs(dy)?(dx>0?0:1):(dy>0?2:3);
  f.x=p.x;f.y=p.y;
}
// Running trains only: idle engines are parked inside the shop and a train
// waiting for its departure slot stays hidden in the station.
function addTrains(){
  const level=Math.min(2,Math.max(0,state.fleetLevel|0));
  for(const car of state.cars){
    if(!car.job||car.waiting)continue;
    const head=renderPosition(clock,car);
    steerTrain(car,head);
    add(car,drawLocomotive,car,level);
    for(const part of trainParts(state,car,head)){steerTrain(part,part);add(part,drawWagon,part,level)}
  }
}
function wagonFill(w){
  return w.load>0?Math.max(1,Math.min(6,Math.round(6*w.load/wagonCapacity(state)))):0;
}

// Local model space: x along the train (front +x), y across it, z up.
let trainDir=1;
function tx(x,y){return (x*trainDir-y)*iso}
function ty(x,y,z){return (x*trainDir+y)/2-z}
function tpoly(points,color,edge=ink){
  c.beginPath();
  for(let i=0;i<points.length;i+=3){
    const sx=tx(points[i],points[i+1]),sy=ty(points[i],points[i+1],points[i+2]);
    i?c.lineTo(sx,sy):c.moveTo(sx,sy);
  }
  c.closePath();
  if(edge)fill(color,edge,1.3);else{c.fillStyle=color;c.fill()}
}
// The camera sees the +y side, the top and whichever end faces world +x.
function tbox(x0,x1,y0,y1,z0,z1,top,side,end=side){
  const xe=trainDir>0?x1:x0;
  tpoly([x0,y1,z0,x1,y1,z0,x1,y1,z1,x0,y1,z1],side);
  tpoly([xe,y0,z0,xe,y1,z0,xe,y1,z1,xe,y0,z1],end);
  tpoly([x0,y0,z1,x1,y0,z1,x1,y1,z1,x0,y1,z1],top);
}
function tline(x0,y0,z0,x1,y1,z1,color,width){line(tx(x0,y0),ty(x0,y0,z0),tx(x1,y1),ty(x1,y1,z1),color,width)}
// Cross-section circle (y,z) at x; build the path, then style it untransformed.
function tring(x,zc,r,from=0,to=Math.PI*2){
  c.save();c.transform(-iso,.5,0,-1,tx(x,0),ty(x,0,zc));
  c.beginPath();c.arc(0,0,r,from,to);c.restore();
}
// Horizontal cylinder along x, outlined between its silhouette tangents.
function tcylinder(x0,x1,zc,r,body,cap,shine){
  const k=r*Math.SQRT1_2;
  tpoly([x0,k,zc-k,x1,k,zc-k,x1,-k,zc+k,x0,-k,zc+k],body);
  tring(trainDir>0?x1:x0,zc,r);fill(cap,ink,1.3);
  if(shine)tline(x0+1,-r*.3,zc+r*.95,x1-1,-r*.3,zc+r*.95,shine,1.6);
}
function tband(x,zc,r,color){tring(x,zc,r+.3,-Math.PI/4,Math.PI*.75);c.strokeStyle=color;c.lineWidth=1.6;c.stroke()}
// Vertical stack: chimney or dome standing on the boiler.
function tstack(x,z0,z1,r,body,top){
  const sx=tx(x,0),rx=r*1.22,ry=r*.71;
  oval(sx,ty(x,0,z0),rx,ry,body,ink);
  box(sx-rx,ty(x,0,z1),rx*2,z1-z0,body);
  line(sx-rx,ty(x,0,z1),sx-rx,ty(x,0,z0),ink,1.3);line(sx+rx,ty(x,0,z1),sx+rx,ty(x,0,z0),ink,1.3);
  oval(sx,ty(x,0,z1),rx,ry,top,ink);
}
function twheel(x,r,spin,rim,spokes){
  const sx=tx(x,7),sy=ty(x,7,r);
  const plane=()=>{c.save();c.transform(trainDir*iso,trainDir*.5,0,-1,sx,sy)};
  plane();c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.restore();fill(rim,ink,1.2);
  plane();c.beginPath();c.arc(0,0,r*.68,0,Math.PI*2);c.restore();fill('#3d4a58');
  plane();c.beginPath();
  for(let i=0;i<spokes;i++){const a=spin+i*Math.PI*2/spokes;c.moveTo(0,0);c.lineTo(Math.cos(a)*r*.72,Math.sin(a)*r*.72)}
  c.restore();c.strokeStyle=rim;c.lineWidth=1;c.stroke();
  oval(sx,sy,1.2,1.2,'#e0aa4c',ink);
}
const enginePaint=[
  {boiler:'#40505f',cap:'#566878',cab:['#d08c55','#a56537'],roof:['#7a4531','#5b3428'],trim:'#e0aa4c'},
  {boiler:'#2f6b5a',cap:'#3f8770',cab:['#4c9a80','#2f6b5a'],roof:['#4a5866','#38434f'],trim:'#e0aa4c'},
  {boiler:'#a8463c',cap:'#c8574a',cab:['#d8604f','#a8463c'],roof:['#4a5866','#38434f'],trim:'#ffd27a'}
];
function trainPose(o){
  const code=trainCode(o);
  trainDir=code&1?-1:1;
  c.save();c.lineCap=c.lineJoin='round';
  if(code&2)c.scale(-1,1);
}
function drawLocomotive(car,level){
  const paint=enginePaint[level]??enginePaint[0],moving=!!car.moving;
  const spin=moving?elapsed*11:0;
  trainPose(car);
  tpoly([-27,-10,0,29,-10,0,29,10,0,-27,10,0],'#3b6da63d',null);
  tbox(-25,24,-6,6,2,7,'#4a5866','#2b3540');
  for(const x of [-13,-2,9])twheel(x,5,spin,'#8c9aa8',6);
  twheel(19,3.2,spin*1.5,'#8c9aa8',4);
  const pin=a=>[Math.cos(a)*2.2,Math.sin(a)*2.2];
  const [rx,rz]=pin(spin);
  tline(-13+rx,7.6,5+rz,9+rx,7.6,5+rz,ink,2.4);tline(-13+rx,7.6,5+rz,9+rx,7.6,5+rz,'#cfdde4',1);
  tbox(-25,25,-8.5,8.5,9,11,'#566878','#38434f');
  const cab=()=>{
    const bunker=()=>{tbox(-28,-23,-7,7,11,17,paint.cab[0],paint.cab[1]);oval(tx(-25.5,0),ty(-25.5,0,18),5,2.4,'#2b2f36',ink)};
    if(trainDir>0)bunker();
    tbox(-23,-8,-8,8,11,28,paint.cab[0],paint.cab[1]);
    tpoly([-20,8,18,-12,8,18,-12,8,25,-20,8,25],'#ffe3a0');
    if(trainDir>0)for(const y of [-6,1.5])tpoly([-8,y,21,-8,y+4.5,21,-8,y+4.5,25,-8,y,25],'#ffe3a0');
    tbox(-25,-6,-9.5,9.5,28,30.5,paint.roof[0],paint.roof[1]);
    if(trainDir<0)bunker();
  };
  const front=()=>{
    const cowcatcher=()=>{
      tbox(23,26,-8,8,5,9,'#d8604f','#a8463c');
      tpoly([26,-6,1,30,0,1,26,6,1,26,6,5,26,-6,5],'#77879a');
    };
    const smokebox=()=>tcylinder(19,23,17,7.4,'#2b3540','#38434f');
    const boiler=()=>{
      tcylinder(-8,19,17,7,paint.boiler,paint.cap,'#ffffff55');
      for(const x of [-2,6,13])tband(x,17,7,paint.trim);
    };
    const tops=()=>{
      tstack(5,22.5,27,3.2,paint.trim,'#fff0a0');
      if(level===2)tstack(-3,22.8,26,2.6,paint.trim,'#fff0a0');
      tstack(17,22.5,31,2.6,'#2b3540','#38434f');
      oval(tx(17,0),ty(17,0,31),3.7,2.2,'#38434f',ink);oval(tx(17,0),ty(17,0,31),2.2,1.2,'#1c252e');
    };
    if(trainDir>0){
      boiler();smokebox();
      tring(23.2,17,3.4);fill('#38434f',ink,1);
      cowcatcher();tops();
      const lx=tx(24,0),ly=ty(24,0,26);
      oval(lx,ly,6,5,'rgba(255,214,122,.32)');box(lx-2.5,ly-2.5,5,5,'#ffd27a',1.5,ink);
    }else{cowcatcher();smokebox();boiler();tops()}
  };
  if(trainDir>0){cab();front()}else{front();cab()}
  // Chuffs share the wheel period so cached frames loop without a seam.
  if(moving)for(let i=0;i<3;i++){
    const t=(spin/(Math.PI*2)+i/3)%1;
    oval(tx(17-t*20,0),ty(17-t*20,0,33+t*11),2.4+t*4.6,1.8+t*3.4,`rgba(248,254,255,${.92*(1-t)})`);
  }else for(let i=0;i<2;i++){
    const t=(elapsed/2.4+i/2)%1;
    oval(tx(17,0)+t*3,ty(17,0,33+t*8),1.6+t*2.4,1.2+t*1.8,`rgba(248,254,255,${.6*(1-t)})`);
  }
  c.restore();
}
const wagonPaint=[
  {wall:['#c27f53','#a56537'],plank:'#7a4531',trim:'#fdc77a'},
  {wall:['#c27f53','#9a5a3d'],plank:'#70402f',trim:'#516173'},
  {wall:['#c8574a','#a8463c'],plank:'#7f3229',trim:'#516173'}
];
// Two rows of three load icons; the back row fills first so cargo reads at a glance.
const wagonSlots=[[0,-3.5],[-10,-3.5],[10,-3.5],[0,3.5],[-10,3.5],[10,3.5]];
function drawWagon(w,level){
  const paint=wagonPaint[level]??wagonPaint[0],spin=w.moving?elapsed*11:0;
  trainPose(w);
  tpoly([-19,-10,0,19,-10,0,19,10,0,-19,10,0],'#3b6da63d',null);
  for(const x of [-1,1]){tline(x*17,0,7,x*20.5,0,7,ink,2.6);oval(tx(x*20.5,0),ty(x*20.5,0,7),1.5,1.5,'#77879a',ink)}
  tbox(-17,17,-6,6,2,6,'#4a5866','#2b3540');
  for(const x of [-12,-6,6,12])twheel(x,3.4,spin*2,'#8c9aa8',4);
  tbox(-17,17,-8,8,7,9,'#5b3428','#4a2f22');
  tbox(-17,17,-8,8,9,19,'#4a2f22',paint.wall[1],paint.wall[0]);
  // Inner floor inside the rim, and plank or rib detail on the visible side.
  tpoly([-15.5,-6.5,19,15.5,-6.5,19,15.5,6.5,19,-15.5,6.5,19],'#6b4330',null);
  for(const z of [12.5,15.8])tline(-16.5,8,z,16.5,8,z,paint.plank,1);
  if(level)for(const x of [-17,-6,6,17])tline(x,8,9.3,x,8,18.7,paint.trim,1.8);
  tline(-17,8,18.4,17,8,18.4,level===2?'#ffd27a':paint.trim,1.3);
  const n=wagonFill(w);
  if(n&&w.cargo!=null){
    const slots=wagonSlots.slice(0,n).sort((p,q)=>p[0]*trainDir+p[1]-q[0]*trainDir-q[1]);
    for(const [x,y] of slots)cgIcon(w.cargo,tx(x,y),ty(x,y,21),.46,((x+y)%3)*.04);
  }
  c.restore();
}
