// Opaque tiles with a one-pixel gutter for filtering across chunk edges.
// All coordinates are projected world coordinates, independent of camera pan.
const terrainCache=(()=>{
  const pixels=384,tiles=new Map(),limit=40;
  let span=0,layout,owner,booths=-1,streets=-1,rails=null,tracksShown=true,geo=-1;
  function paint(tile,x,y){
    const prev=c,d=pixels/span;
    c=tile.brush;c.setTransform(d,0,0,d,1-x*d,1-y*d);
    terrainView={x:x+span/2,y:y+span/2,r:span/2+132};
    try{paintTerrain(x-2,y-2,span+4,span+4)}finally{terrainView=null;c=prev}
  }
  function draw(){
    const w=W/scale,h=H/scale;
    // At most six tiles per axis, even at the widest zoom.
    const size=Math.max(128,Math.ceil(Math.max(w,h)/320)*64);
    const lots=expansionLots(state);
    let mask=0;
    for(let i=0;i<state.counters.length;i++)if(state.counters[i].k!==null)mask|=1<<i;
    const changed=span!==size||owner!==state;
    // Tracks are painted into the tiles: repaint on a new network or toggle.
    const shown=state.railway?.showTracks!==false,net=railNetwork(state);
    // Bridges and wilderness roads are painted into the tiles as well.
    const roads=state.geo.paint;
    if(changed||layout!==lots||booths!==mask||streets!==state.streets.revision||rails!==net||tracksShown!==shown||geo!==roads){
      for(const tile of tiles.values()){
        tile.valid=false;
      }
      span=size;owner=state;layout=lots;booths=mask;streets=state.streets.revision;rails=net;tracksShown=shown;geo=roads;
    }
    const left=cx-w/2,top=cy-h/2,thaw=firelight.terrainKey();
    if(thaw===null){paintTerrain(left,top,w,h);return}
    const startX=Math.floor(left/span),startY=Math.floor(top/span);
    for(let row=startY;row*span<top+h;row++)for(let column=startX;column*span<left+w;column++){
      const key=gridKey(column,row),x=column*span,y=row*span;
      let tile=tiles.get(key);
      if(tile)tiles.delete(key);
      else if(tiles.size===limit){
        const old=tiles.keys().next().value;
        tile=tiles.get(old);tiles.delete(old);tile.valid=false;
      }else{
        const image=document.createElement('canvas');
        image.width=image.height=pixels+2;
        tile={image,brush:image.getContext('2d',{alpha:false})};
        tile.brush.lineJoin=tile.brush.lineCap='round';
      }
      tiles.set(key,tile);
      const half=span/2;
      const heat=thaw&&firelight.touchesThaw(x+half,y+half,half+2,half+2)?thaw:0;
      if(!tile.valid||tile.heat!==heat){
        paint(tile,x,y);tile.x=x;tile.y=y;tile.valid=true;tile.heat=heat;
      }
      // Draw the backing to pixel-aligned edges to avoid transparent seams.
      const d=scale*ratio,x0=Math.round((x-left)*d),y0=Math.round((y-top)*d);
      const x1=Math.round((x+span-left)*d),y1=Math.round((y+span-top)*d);
      c.save();c.resetTransform();c.drawImage(tile.image,1,1,pixels,pixels,x0,y0,x1-x0,y1-y0);c.restore();
    }
  }
  return {draw};
})();
let terrainView=null;
// ---------------------------------------------------------------- wilderness geography
// Rivers, lakes and peaks are fixed, so their projected outlines are built
// once. Bridges and roads repaint with the cached tiles (state.geo.paint).
// Peaks are painted into the ground: the ground they hide is rock
// (geography.js), so nothing can stand behind a drawing.
const geoArt=(()=>{
  const P=(x,y,z=0)=>[(x-y)*iso,(x+y)/2-z];
  let shapes=null,roadsFor=null,roadPaths=null;
  function bbox(points,pad=0){
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(let i=0;i<points.length;i+=2){
      x0=Math.min(x0,points[i]);x1=Math.max(x1,points[i]);y0=Math.min(y0,points[i+1]);y1=Math.max(y1,points[i+1]);
    }
    return {x0:x0-pad,y0:y0-pad,x1:x1+pad,y1:y1+pad};
  }
  const meets=(b,x,y,w,h)=>b.x0<x+w&&b.x1>x&&b.y0<y+h&&b.y1>y;
  function outline(points){
    const path=new Path2D();
    for(let i=0;i<points.length;i+=2)i?path.lineTo(points[i],points[i+1]):path.moveTo(points[i],points[i+1]);
    path.closePath();
    return path;
  }
  // A river band between two offsets of the centreline, as projected points.
  function band(river,from,to,inner,outer){
    const p=river.pts,out=[];
    for(let i=from;i<=to;i++)out.push(...P(p[2*i]+river.nx[i]*outer,p[2*i+1]+river.ny[i]*outer));
    for(let i=to;i>=from;i--)out.push(...P(p[2*i]+river.nx[i]*inner,p[2*i+1]+river.ny[i]*inner));
    return out;
  }
  const RIVER=[[13,'#a8c8dc'],[6,'#eff8fc'],[1,'#2c6a91'],[-2,'#3584b0'],[-.38,'#479dc6'],[-.72,'#62b4d7']];
  function buildRivers(){
    const chunks=[];
    for(const river of geoRivers){
      const n=river.pts.length/2,random=geoRandom(river.index*31+7);
      for(let from=0;from<n-1;from+=11){
        const to=Math.min(n-1,from+12),layers=[];
        for(const [o,color] of RIVER){
          const w=o<0&&o>-1?river.hw*(1+o):river.hw+o;
          layers.push([outline(band(river,from,to,-w,w)),color]);
        }
        // Ice shelves cling to the banks; floes drift in the current.
        const shelf=new Path2D(),floes=[];
        for(const side of [-1,1])for(let i=from;i<to;i++){
          const k=Math.sin(i*.7+side*2+river.index)+Math.sin(i*.23+side);
          if(k<.35)continue;
          const w=3+k*5,a=river.hw-1,pts=[];
          for(const j of [i,i+1])pts.push(...P(river.pts[2*j]+river.nx[j]*a*side,river.pts[2*j+1]+river.ny[j]*a*side));
          for(const j of [i+1,i])pts.push(...P(river.pts[2*j]+river.nx[j]*(a-w)*side,river.pts[2*j+1]+river.ny[j]*(a-w)*side));
          shelf.addPath(outline(pts));
        }
        for(let i=from;i<to;i+=2)if(random()<.45){
          const off=(random()-.5)*river.hw*1.1,[x,y]=P(river.pts[2*i]+river.nx[i]*off,river.pts[2*i+1]+river.ny[i]*off);
          floes.push(x,y,3+random()*6,1.6+random()*2.4);
        }
        chunks.push({box:bbox(band(river,from,to,-river.hw-14,river.hw+14),4),layers,shelf,floes});
      }
    }
    return chunks;
  }
  function lakeRing(lake,margin,scale=1){
    const out=[];
    for(let i=0;i<72;i++){
      const a=i*Math.PI/36,f=lakeShore(lake,a)*scale;
      out.push(...P(lake.x+Math.cos(a)*(lake.rx*f+margin),lake.y+Math.sin(a)*(lake.ry*f+margin)));
    }
    return out;
  }
  function buildLakes(){
    return geoLakes.map((lake,i)=>{
      const random=geoRandom(lake.seed*101),cracks=new Path2D(),drifts=[];
      for(let j=0;j<9;j++){
        let a=random()*Math.PI*2,r=random()*.5,x=lake.x+Math.cos(a)*lake.rx*r,y=lake.y+Math.sin(a)*lake.ry*r;
        cracks.moveTo(...P(x,y));
        const heading=random()*Math.PI*2;
        for(let k=0;k<4;k++){
          const turn=heading+(random()-.5)*1.4,len=24+random()*44;
          x+=Math.cos(turn)*len;y+=Math.sin(turn)*len;
          if(!lakeInside(lake,x,y,-18))break;
          cracks.lineTo(...P(x,y));
        }
      }
      for(let j=0;j<7;j++){
        const a=random()*Math.PI*2,r=.25+random()*.55,[x,y]=P(lake.x+Math.cos(a)*lake.rx*r,lake.y+Math.sin(a)*lake.ry*r);
        drifts.push(x,y,10+random()*22,3+random()*5);
      }
      const label=P(lake.x,lake.y+lake.ry*.62);
      return {lake,box:bbox(lakeRing(lake,18),6),shore:outline(lakeRing(lake,18)),lip:outline(lakeRing(lake,8)),edge:outline(lakeRing(lake,0)),
        ice:outline(lakeRing(lake,-5)),sheen:outline(lakeRing(lake,0,.62)),cracks,drifts,label};
    });
  }
  function buildPeaks(){
    return geoPeaks.map(p=>{
      const [bx,by]=P(p.x,p.y),rx=p.r*1.2247,ry=p.r*.7071,random=geoRandom(p.seed);
      const ax=bx+(random()-.5)*rx*.3,ay=by-p.h;
      return {p,bx,by,rx,ry,ax,ay,seed:p.seed,box:{x0:bx-rx-6,x1:bx+rx+6,y0:ay-6,y1:by+ry+6}};
    }).sort((a,b)=>a.by-b.by);
  }
  function build(){
    shapes={rivers:buildRivers(),lakes:buildLakes(),peaks:buildPeaks()};
    let box=null;
    for(const list of [shapes.rivers,shapes.lakes,shapes.peaks])for(const o of list){
      box=box?{x0:Math.min(box.x0,o.box.x0),y0:Math.min(box.y0,o.box.y0),x1:Math.max(box.x1,o.box.x1),y1:Math.max(box.y1,o.box.y1)}:{...o.box};
    }
    shapes.box=box;
  }
  function paintLake(o){
    c.fillStyle='#a9c9dc';c.fill(o.shore);
    c.fillStyle='#f3fafd';c.fill(o.lip);
    c.fillStyle='#9cc8de';c.fill(o.edge);
    c.fillStyle='#cfe8f3';c.fill(o.ice);
    c.fillStyle='#c0e0ee';c.fill(o.sheen);
    c.lineWidth=2.4;c.strokeStyle='#9fc7db';c.stroke(o.cracks);
    c.lineWidth=1;c.strokeStyle='#eefaff';c.stroke(o.cracks);
    for(let i=0;i<o.drifts.length;i+=4)oval(o.drifts[i],o.drifts[i+1],o.drifts[i+2],o.drifts[i+3],'#e9f6fbcc');
    c.save();c.font='italic 800 16px ui-rounded,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#7ea7bf';c.fillText(o.lake.name,o.label[0],o.label[1]);c.restore();
  }
  function paintRiver(o){
    for(const [path,color] of o.layers){c.fillStyle=color;c.fill(path)}
    c.fillStyle='#e8f5fb';c.fill(o.shelf);c.lineWidth=1;c.strokeStyle='#9fc9de';c.stroke(o.shelf);
    for(let i=0;i<o.floes.length;i+=4)oval(o.floes[i],o.floes[i+1],o.floes[i+2],o.floes[i+3],'#dcf0f8','#8dbfd8');
  }
  function paintPeak(o){
    const {bx,by,rx,ry,ax,ay}=o,random=geoRandom(o.seed+1);
    oval(bx+rx*.28,by+ry*.3,rx*1.04,ry*.82,'#3b6da626');
    if(!o.p.high){
      // Flat-topped bluff with sheer faces.
      const h=o.p.h,k=.78,j=()=>(random()-.5)*6;
      const L=[bx-rx,by],F=[bx+j(),by+ry],R=[bx+rx,by];
      const Lt=[bx-rx*k+j(),by-h+j()],Ft=[F[0]+j(),by+ry*k-h],Rt=[bx+rx*k+j(),by-h+j()],Bt=[bx+j(),by-ry*k-h];
      poly([...L,...F,...Ft,...Lt],'#9aa8b5',ink);
      poly([...F,...R,...Rt,...Ft],'#6c7b8c',ink);
      for(let i=1;i<4;i++){
        const t=i/4+(random()-.5)*.08;
        line(L[0]+(F[0]-L[0])*t,L[1]+(F[1]-L[1])*t-2,Lt[0]+(Ft[0]-Lt[0])*t,Lt[1]+(Ft[1]-Lt[1])*t+h*.35,'#7f8d9b',1.4);
        line(F[0]+(R[0]-F[0])*t,F[1]+(R[1]-F[1])*t-2,Ft[0]+(Rt[0]-Ft[0])*t,Ft[1]+(Rt[1]-Ft[1])*t+h*.4,'#55636f',1.4);
      }
      poly([...Lt,...Ft,...Rt,...Bt],'#f4fbff',ink);
      poly([Lt[0],Lt[1],Ft[0],Ft[1],Rt[0],Rt[1],Rt[0],Rt[1]+5,Ft[0],Ft[1]+7,Lt[0],Lt[1]+6],'#d6e7f2');
      for(let i=0;i<6;i++){
        const t=.1+i*.16,[x0,y0]=i<3?[Lt[0]+(Ft[0]-Lt[0])*t*2,Lt[1]+(Ft[1]-Lt[1])*t*2]:[Ft[0]+(Rt[0]-Ft[0])*(t*2-1),Ft[1]+(Rt[1]-Ft[1])*(t*2-1)];
        poly([x0-2,y0+5,x0+2,y0+5,x0,y0+10+random()*5],'#e9f6fb');
      }
      oval(bx-rx*.4,by+ry*.55,rx*.45,ry*.28,'#f1f8fc');oval(bx+rx*.35,by+ry*.5,rx*.4,ry*.25,'#e3eff6');
      return;
    }
    const fx=bx+(ax-bx)*.2,fy=by+ry*.88,L=[bx-rx,by-ry*.08],R=[bx+rx,by-ry*.08];
    poly([...L,ax,ay,fx,fy,bx-rx*.58,by+ry*.64],'#a3b3c2',ink);
    poly([fx,fy,ax,ay,...R,bx+rx*.62,by+ry*.62],'#6e8197',ink);
    for(let i=0;i<3;i++){
      const t=.45+i*.17+random()*.06,u=.2+random()*.5;
      const x0=fx+(ax-fx)*t,y0=fy+(ay-fy)*t,x1=x0+(R[0]-x0)*u,y1=y0+(R[1]-y0)*u*.8;
      line(x0,y0,x1,y1+4,'#5a6c80',1.3);
    }
    line(fx,fy,ax,ay,'#55687c',1.2);
    // Snow cap with a ragged hem, brighter on the lit face.
    const t=.36+random()*.14,teeth=3;
    const at=(x,y,f)=>[ax+(x-ax)*f,ay+(y-ay)*f];
    const cap=[ax,ay,...at(L[0],L[1],t)];
    for(let i=1;i<=teeth;i++){
      const f=t*(1+(i%2?.35:-.05)*(.6+random()*.4)),u=i/(teeth+1),ex=L[0]+(fx-L[0])*u,ey=L[1]+(fy-L[1])*u;
      cap.push(...at(ex,ey,f));
    }
    cap.push(...at(fx,fy,t*1.1));
    poly(cap,snow,'#a9c6d8');
    const shade=[ax,ay,...at(fx,fy,t*1.1)];
    for(let i=1;i<=teeth;i++){
      const f=t*(1+(i%2?-.05:.32)*(.6+random()*.4)),u=i/(teeth+1),ex=fx+(R[0]-fx)*u,ey=fy+(R[1]-fy)*u;
      shade.push(...at(ex,ey,f));
    }
    shade.push(...at(R[0],R[1],t*.86));
    poly(shade,'#d2e3ef','#93b2c6');
    // Drifted snow softens the foot of the mountain.
    c.beginPath();c.moveTo(...L);
    c.ellipse(bx,by,rx*1.03,ry*.94,0,Math.PI,0,true);
    for(let i=8;i>=0;i--)c.lineTo(bx-rx+2*rx*i/8,by-ry*.12+Math.sin(i*1.9+o.seed)*3-(i%2)*ry*.1);
    c.closePath();fill('#f1f8fc','#b7d2e2',1.2);
  }
  // Bridge and ford art in crossing space: u runs bank to bank, v along the river.
  function crossingPoint(cr,u,v,z=0){return P(cr.x+cr.nx*u+cr.tx*v,cr.y+cr.ny*u+cr.ty*v,z)}
  function quad(cr,u0,v0,u1,v1,z,color,edge,width=1.4){
    poly([...crossingPoint(cr,u0,v0,z),...crossingPoint(cr,u1,v0,z),...crossingPoint(cr,u1,v1,z),...crossingPoint(cr,u0,v1,z)],color,edge,width);
  }
  function seg(cr,u0,v0,z0,u1,v1,z1,color,width){
    const a=crossingPoint(cr,u0,v0,z0),b=crossingPoint(cr,u1,v1,z1);line(a[0],a[1],b[0],b[1],color,width);
  }
  function post(cr,u,v,z0,z1,color='#8e5536'){seg(cr,u,v,z0,u,v,z1,ink,4);seg(cr,u,v,z0,u,v,z1,color,2.2)}
  function paintFord(cr){
    const hw=cr.hw;
    quad(cr,-hw-2,-34,hw+2,34,0,'#7cc0dc99');
    for(let i=-2;i<=2;i++)seg(cr,-hw+4,i*12,0,hw-4,i*12+4,0,'#d8f1fa',1.2);
    let i=0;
    for(let u=-hw+5;u<hw;u+=11,i++){
      const [x,y]=crossingPoint(cr,u,i%2?7:-7);
      oval(x+1,y+2,7,3.6,'#3b6da633');oval(x,y,6.5,3.6,'#8b98a5',ink);oval(x-.6,y-1.2,4.2,1.8,snow);
    }
    for(const side of [-1,1]){
      post(cr,side*(hw+10),-22,0,16,'#b9784a');post(cr,side*(hw+10),22,0,16,'#b9784a');
      const [fx,fy]=crossingPoint(cr,side*(hw+10),-22,16);poly([fx,fy,fx+9,fy+3,fx,fy+6],'#4f9bd1',ink);
    }
  }
  function stakes(cr){
    const L=cr.hw+12;
    c.setLineDash([5,5]);seg(cr,-L,0,0,L,0,0,'#ffffffb0',2);c.setLineDash([]);
    for(const u of [-L,L])for(const v of [-12,12]){
      post(cr,u,v,0,15,'#d7a06a');
      const [x,y]=crossingPoint(cr,u,v,15);poly([x,y,x+8,y+2,x,y+5],'#e2553a',ink);
    }
  }
  function sides(cr,w){
    const a=crossingPoint(cr,0,w),b=crossingPoint(cr,0,-w);
    return a[1]<b[1]?[w,-w]:[-w,w];
  }
  function deck(cr,tier,u0,u1,full){
    const L=cr.hw+16,hw=cr.hw;
    if(tier===1){
      const w=6,[far,near]=sides(cr,w);
      if(full)for(const v of [far,near]){post(cr,-L,v,0,18);post(cr,L,v,0,18)}
      c.beginPath();c.moveTo(...crossingPoint(cr,u0,far,15));c.quadraticCurveTo(...crossingPoint(cr,(u0+u1)/2,far,7),...crossingPoint(cr,u1,far,15));
      c.strokeStyle='#7a6a55';c.lineWidth=1.6;c.stroke();
      for(let u=u0,i=0;u<u1;u+=5,i++)quad(cr,u,-w,Math.min(u1,u+4.2),w,2,i%3?'#d7a06a':'#b47a4c',ink,.9);
      c.beginPath();c.moveTo(...crossingPoint(cr,u0,near,15));c.quadraticCurveTo(...crossingPoint(cr,(u0+u1)/2,near,7),...crossingPoint(cr,u1,near,15));
      c.strokeStyle='#7a6a55';c.lineWidth=1.6;c.stroke();
      for(let u=u0+8;u<u1-4;u+=12)seg(cr,u,near,3,u,near,11,'#7a6a55',1);
      return;
    }
    const rail=tier===3,w=rail?15:13,z=4,[far,near]=sides(cr,w);
    for(const u of [-hw*.42,hw*.42])if(u>=u0-4&&u<=u1+4){
      if(rail){quad(cr,u-6,-w-2,u+6,w+2,0,'#8a96a3',ink);quad(cr,u-6,-w-2,u+6,w+2,3,'#a9b5c1',ink)}
      else for(const v of [-w+2,w-2])post(cr,u,v,-2,z,'#6b503b');
    }
    const rails=(v,col)=>{for(let u=u0;u<=u1;u+=12)seg(cr,u,v,z,u,v,z+10,col,rail?1.6:2.2);seg(cr,u0,v,z+10,u1,v,z+10,col,rail?1.8:2.4)};
    rails(far,rail?'#56606e':'#87532f');
    quad(cr,u0,-w,u1,w,z,rail?'#6e4e38':'#c99a66',ink);
    for(let u=u0+3;u<u1;u+=rail?6:4.5)seg(cr,u,-w+1,z,u,w-1,z,rail?'#4c3526':'#a77b52',rail?2:1);
    if(rail)for(const v of [-5,5]){seg(cr,u0,v,z,u1,v,z,ink,2.6);seg(cr,u0,v,z,u1,v,z,'#a9b6c2',1.3)}
    else for(let u=u0;u<u1-12;u+=24)seg(cr,u,near,z,u+12,near,z+10,'#87532f',1.2);
    rails(near,rail?'#56606e':'#87532f');
    if(full)for(const u of [-L,L])for(const v of [far,near])post(cr,u,v,0,rail?16:18,rail?'#56606e':'#6b503b');
  }
  function paintCrossing(cr){
    if(cr.ford){paintFord(cr);return}
    const b=geoBridge(state,cr),L=cr.hw+16;
    if(!b.tier&&!b.build){stakes(cr);return}
    if(b.tier)deck(cr,b.tier,-L,L,true);
    if(b.build){
      // The next deck grows bank to bank as materials arrive.
      const f=bridgeProgress(b),u1=-L+2*L*f;
      if(!b.tier)stakes(cr);
      if(f>0)deck(cr,b.build,-L,u1,false);
      const w=b.build===1?8:16;
      post(cr,u1,-w,-2,24,'#d7a06a');post(cr,u1,w,-2,24,'#d7a06a');seg(cr,u1,-w,22,u1,w,22,'#d7a06a',2);
      const [px,py]=crossingPoint(cr,-L-16,w+10);
      for(let i=0;i<3;i++)box(px-12+i*3,py-4-i*4,22,4,['#d9a36d','#b9784a','#f0c48c'][i],2,ink);
    }
  }
  function roads(){
    if(roadsFor===state.geo.paint&&roadPaths)return roadPaths;
    roadsFor=state.geo.paint;
    roadPaths=state.geo.roads.map(road=>{
      const pts=[],posts=[];
      for(let i=0;i<road.pts.length;i+=2)pts.push(...P(road.pts[i],road.pts[i+1]));
      const path=new Path2D();
      for(let i=0;i<pts.length;i+=2)i?path.lineTo(pts[i],pts[i+1]):path.moveTo(pts[i],pts[i+1]);
      let walked=0;
      for(let i=2;i<road.pts.length;i+=2){
        const ax=road.pts[i-2],ay=road.pts[i-1],d=Math.hypot(road.pts[i]-ax,road.pts[i+1]-ay);
        for(let t=(180-walked%180);t<d;t+=180){
          const f=t/d,x=ax+(road.pts[i]-ax)*f+(road.pts[i+1]-ay)/d*14,y=ay+(road.pts[i+1]-ay)*f-(road.pts[i]-ax)/d*14;
          if(!geoInside({x,y}))posts.push(...P(x,y));
        }
        walked+=d;
      }
      return {path,posts,box:bbox(pts,24)};
    });
    return roadPaths;
  }
  function paintRoad(r){
    c.lineWidth=21;c.strokeStyle='#b9ccd8';c.stroke(r.path);
    c.lineWidth=15;c.strokeStyle='#e1ebf0';c.stroke(r.path);
    for(const dy of [-3.5,3.5]){c.save();c.translate(0,dy);c.lineWidth=1.6;c.strokeStyle='#bfd0dc';c.stroke(r.path);c.restore()}
    for(let i=0;i<r.posts.length;i+=2){
      const x=r.posts[i],y=r.posts[i+1];
      oval(x+2,y+1,4,1.6,'#3b6da633');line(x,y,x,y-15,ink,4);line(x,y,x,y-15,'#b9784a',2);
      box(x-2.5,y-19,5,5,'#f08a3e',1.5,ink);
    }
  }
  function paint(x,y,w,h){
    if(!shapes)build();
    if(!meets(shapes.box,x,y,w,h)&&!state.geo.roads.length)return;
    for(const o of shapes.lakes)if(meets(o.box,x,y,w,h))paintLake(o);
    for(const o of shapes.rivers)if(meets(o.box,x,y,w,h))paintRiver(o);
    for(const r of roads())if(meets(r.box,x,y,w,h))paintRoad(r);
    for(const cr of geoCrossings){
      const [px,py]=P(cr.x,cr.y);
      if(px+90>x&&px-90<x+w&&py+70>y&&py-60<y+h)paintCrossing(cr);
    }
    for(const o of shapes.peaks)if(meets(o.box,x,y,w,h))paintPeak(o);
  }
  // Per frame: fishing holes and glints drifting downstream.
  function hole(n){
    const [x,y]=P(n.x,n.y),pool=state.fish[n.slot],count=pool.count;
    oval(x,y,16,8.5,'#eaf6fb','#9cc4d8');
    oval(x,y+1,11,5.6,'#1f5a7e',ink);
    oval(x-2,y,7,3,'#2f7aa3');
    for(let i=0;i<Math.min(3,count);i++){
      const a=elapsed*1.7+i*2.1+n.slot,fx=x+Math.cos(a)*5,fy=y+1+Math.sin(a)*2;
      oval(fx,fy,2.6,1.1,'#9edfea');
    }
    line(x+13,y-1,x+13,y-17,ink,2.6);line(x+13,y-1,x+13,y-17,'#b9784a',1.2);
    if(count)poly([x+13,y-17,x+22,y-14+Math.sin(elapsed*5+n.slot),x+13,y-11],'#f08a3e',ink);
    if((n.x-hero.x)**2+(n.y-hero.y)**2<190**2)text(`${count}/${geoHoleCap}`,x,y-24,11,ink,snow);
  }
  function ground(){
    for(const n of geoHoles){
      const x=(n.x-n.y)*iso,y=(n.x+n.y)/2;
      if(visible(x,y))hole(n);
    }
    let drawn=0;
    c.lineWidth=1.6;c.strokeStyle='#bfe9f6';c.beginPath();
    for(const river of geoRivers){
      const p=river.pts,n=p.length/2;
      for(let i=0;i+4<n&&drawn<70;i+=3){
        const [x,y]=P(p[2*i],p[2*i+1]);
        if(!visible(x,y))continue;
        const t=(elapsed*.35+i*.37)%1,j=i+3,off=Math.sin(i*1.3)*river.hw*.5;
        const ax=p[2*i]+(p[2*j]-p[2*i])*t+river.nx[i]*off,ay=p[2*i+1]+(p[2*j+1]-p[2*i+1])*t+river.ny[i]*off;
        const [sx,sy]=P(ax,ay),[ex,ey]=P(ax+(p[2*j]-p[2*i])*.18,ay+(p[2*j+1]-p[2*i+1])*.18);
        c.moveTo(sx,sy);c.lineTo(ex,ey);drawn++;
      }
    }
    c.stroke();
  }
  function labels(){
    for(const cr of geoCrossings){
      const [x,y]=P(cr.x,cr.y);
      if(!visible(x,y))continue;
      const near=(cr.x-hero.x)**2+(cr.y-hero.y)**2<520**2;
      if(cr.ford){if(near)text(`${cr.name} · Ford`,x,y-40,12,ink,snow);continue}
      const b=geoBridge(state,cr);
      text(cr.name,x,y-66,13,ink,snow);
      if(b.build){
        const f=bridgeProgress(b);
        text(`Building ${bridgeTiers[b.build-1].name.toLowerCase()} · ${Math.round(f*100)}%`,x,y-50,11,ink,snow);
        stockGauge(x,y-42,Math.round(f*100),100);
      }else{
        const next=bridgeTiers[b.tier];
        text(b.tier?bridgeTiers[b.tier-1].name:`Bridge site · ${next.name} $${next.cash}`,x,y-50,11,ink,snow);
      }
    }
  }
  // Static features for the minimap, which paints its terrain once.
  function minimap(g,toMap,ms){
    g.save();g.lineJoin=g.lineCap='round';
    for(const lake of geoLakes){
      g.beginPath();
      for(let i=0;i<36;i++){
        const a=i*Math.PI/18,f=lakeShore(lake,a),p=toMap({x:lake.x+Math.cos(a)*lake.rx*f,y:lake.y+Math.sin(a)*lake.ry*f});
        i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y);
      }
      g.closePath();g.fillStyle='#bfe0ee';g.fill();g.strokeStyle='#8fbcd4';g.lineWidth=1;g.stroke();
    }
    for(const river of geoRivers){
      g.beginPath();
      for(let i=0;i<river.pts.length;i+=6){
        const p=toMap({x:river.pts[i],y:river.pts[i+1]});
        i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y);
      }
      g.strokeStyle='#6fb2d6';g.lineWidth=Math.max(1.4,river.hw*1.7*ms);g.stroke();
    }
    for(const p of [...geoPeaks].sort((a,b)=>a.x+a.y-b.x-b.y)){
      const q=toMap(p),w=Math.max(1.6,p.r*1.2*ms),h=Math.max(2.4,p.h*ms);
      g.beginPath();g.moveTo(q.x-w,q.y);g.lineTo(q.x,q.y-h);g.lineTo(q.x+w,q.y);g.closePath();
      g.fillStyle=p.high?'#7d8ea0':'#93a1ae';g.fill();
      if(p.high){g.beginPath();g.moveTo(q.x-w*.4,q.y-h*.6);g.lineTo(q.x,q.y-h);g.lineTo(q.x+w*.4,q.y-h*.6);g.closePath();g.fillStyle='#f4fbff';g.fill()}
    }
    g.restore();
  }
  return {paint,ground,labels,minimap};
})();
function paintGeography(x,y,w,h){geoArt.paint(x,y,w,h)}
function drawGeoGround(){geoArt.ground()}
function drawGeoLabels(){geoArt.labels()}
function geoMinimap(g,toMap,ms){geoArt.minimap(g,toMap,ms)}
