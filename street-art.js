// Player-built streets. Plank roads are painted into the cached terrain;
// lamps, split-rail fences and signposts are depth-sorted props. Lamp and
// fence art is packed into the renderer's forest atlas, while each sign label
// shares a cell in the small-sprite cache with other instances of that label.
const lampPostHeight=63,plankColors=['#c89462','#b8804f','#d4a06c','#a9744a'];
let lampArt,railArt;
function propPoly(points,color,width=1.4){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();fill(color,width?ink:null,width);
}
// A world-aligned square post, hw units from its centre, from height z0 to z1.
function propBlock(hw,z0,z1,top,left,right,width=1.4){
  const a=2*hw*iso,b=hw;
  propPoly([-a,-z0,0,b-z0,0,b-z1,-a,-z1],left,width);
  propPoly([0,b-z0,a,-z0,a,-z1,0,b-z1],right,width);
  propPoly([-a,-z1,0,-b-z1,a,-z1,0,b-z1],top,width);
}
function lampSprite(){
  if(!lampArt){lampArt=surface(36,92,18,84,3);paintSurface(lampArt,paintLamp)}
  return lampArt;
}
function railSprite(){
  if(!railArt){railArt=surface(56,54,28,36,3);paintSurface(railArt,paintRail)}
  return railArt;
}
function lampPost(){stamp(lampSprite())}
function railFence(s){
  if(s.axis==='y')c.scale(-1,1);
  stamp(railSprite());
}
function paintLamp(){
  oval(5,2,13,4.5,'#3b6da63d');
  propBlock(6,0,5,'#d9e3e9','#8d9eab','#aebdc7');
  oval(0,-5.4,6.4,3,snow);
  propBlock(2.4,5,52,'#c48a58','#7b4b30','#a5693f');
  line(-2.1,-12,-2.1,-47,'#d9a06a',1);
  for(const z of [15,45]){line(-4.16,-z,0,2.4-z,'#3a4654',1.6);line(0,2.4-z,4.16,-z,'#3a4654',1.6)}
  propBlock(4,52,55,'#55606c','#2d3742','#3f4a56');
  for(const [x,y] of [[-3.6,-49.9],[2.4,-49.4]])poly([x-1,y,x+1,y+.3,x,y+4],'#e6f6ff');
  // A soft halo keeps the glass reading as lit in daylight; night light comes from firelight.
  const halo=c.createRadialGradient(0,-lampPostHeight,2,0,-lampPostHeight,16);
  halo.addColorStop(0,'rgba(255,214,120,.6)');halo.addColorStop(1,'rgba(255,170,60,0)');
  c.fillStyle=halo;c.beginPath();c.arc(0,-lampPostHeight,16,0,Math.PI*2);c.fill();
  propBlock(3.4,55,70,'#fff1b8','#ffbe4d','#ffd97a',1.2);
  oval(0,-62,1.9,3.5,'#fff8dc');oval(0,-60.5,1,1.7,'#ff9d2e');
  line(0,-51.6,0,-66.6,ink,1.1);
  const A=2*5*iso;
  propPoly([-A,-70,0,-65,0,-78],'#33404d');
  propPoly([0,-65,A,-70,0,-78],'#4b5a69');
  propPoly([-A+2,-70.4,-1,-66.6,-.6,-76.4],snow,0);
  oval(0,-79.6,1.7,1.7,'#33404d');
}
function paintRail(){
  const ex=22*iso,ey=11;
  propPoly([-ex+2,-ey+3,ex+6,ey+1,ex+4,ey+5,-ex,-ey+7],'#3b6da62e',0);
  for(const u of [-22,0,22]){
    c.save();c.translate(u*iso,u/2);
    oval(1,1,6,2.4,snow);
    propBlock(1.6,0,17,'#c08654','#6e4329','#9a6440',1.2);
    c.restore();
  }
  // Hand-split rails sag a little between posts.
  for(const [top,zs] of [[false,[6,7.4,6.3]],[true,[12.6,11.6,13]]]){
    for(let i=0;i<2;i++){
      const u0=-22+22*i,u1=u0+22;
      const x0=u0*iso,y0=u0/2-zs[i],x1=u1*iso,y1=u1/2-zs[i+1];
      line(x0,y0,x1,y1,ink,4.2);line(x0,y0,x1,y1,'#a36a42',2.4);
      line(x0,y0-.7,x1,y1-.7,'#d9a06a',.9);
      if(top)line(x0+3,y0-2.1,x1-4,y1-2.1,snow,1.6);
    }
  }
  for(const u of [-22,0,22])oval(u*iso,u/2-17.6,2.6,1.4,snow);
}
function signpost(s){
  oval(4,1.5,10,3.5,'#3b6da63d');
  oval(0,1,6,2.4,snow);
  propBlock(1.9,0,47,'#c08654','#6e4329','#9a6440',1.2);
  oval(0,-47.6,2.2,1.2,snow);
  // The board faces the viewer along its axis; both shears read left to right.
  c.save();c.translate(0,-36);c.transform(iso,s.axis==='y'?-.5:.5,0,1,0,0);
  c.font='900 9px ui-rounded,system-ui,sans-serif';
  const tw=s.label?c.measureText(s.label).width:0,bw=Math.min(62,Math.max(26,tw+14));
  box(-bw/2,-7,bw,14,'#c8925a',3,ink);
  box(-bw/2+4,-5,bw-8,10,'#f1d4a2',2);
  box(-bw/2+1.5,-8.6,bw-3,3,snow,1.5);
  for(const x of [-bw/2+2.2,bw/2-2.2])oval(x,0,.9,.9,'#4a3224');
  if(tw){
    c.scale(Math.min(1,(bw-10)/tw),1);
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(s.label,0,.8);
  }
  c.restore();
}
function addStreets(){
  for(const s of state.streets.items){
    if(s.kind==='lamp')add(s,lampPost,s);
    else if(s.kind==='fence')add(s,railFence,s);
    else if(s.kind==='sign')add(s,signpost,s);
  }
}
const roadProbe={x:0,y:0};
function roadAt(x,y){
  roadProbe.x=x;roadProbe.y=y;
  return streetItem(state,roadProbe)?.kind==='road';
}
// Called from paintTerrain after the built-in paths, before stalls and ponds.
function paintRoads(){
  for(const s of state.streets.items)if(s.kind==='road'){
    const p=project(s);
    if(visible(p.x,p.y))roadTile(s);
  }
}
function roadTile(s){
  const {x,y}=s,d=streetSize,half=d/2;
  const w=roadAt(x-d,y),e=roadAt(x+d,y),n=roadAt(x,y-d),so=roadAt(x,y+d);
  // Planks lie across the direction of travel.
  const along=(w||e)!==(n||so)?(w||e?'x':'y'):s.axis;
  let h=Math.imul(Math.round(x/d),73856093)^Math.imul(Math.round(y/d),19349663);
  const next=()=>(h=Math.imul(h,1103515245)+12345|0)>>>16&255;
  floorTile(x-half,y-half,d,d,'#6b432d');
  const pitch=d/6;
  for(let i=0;i<6;i++){
    const r=next(),t=-half+i*pitch+.45,lag=(r>>2&3)*.35-.5;
    const u=t+pitch/2-.45,grain=(r>>4&7)-3.5;
    if(along==='x'){
      floorTile(x+t,y-half+.8+lag,pitch-.9,d-1.6,plankColors[r&3]);
      floorTile(x+t,y-half+.8+lag,.9,d-1.6,'#e4b88280');
      const a=project({x:x+u+grain*.25,y:y-12}),b=project({x:x+u+grain*.25,y:y+8+grain});
      line(a.x,a.y,b.x,b.y,'#93633f',.6);
      for(const v of [-half+3.4,half-3.4]){const q=project({x:x+u,y:y+v+lag});oval(q.x,q.y,.9,.55,'#4a3224')}
    }else{
      floorTile(x-half+.8+lag,y+t,d-1.6,pitch-.9,plankColors[r&3]);
      floorTile(x-half+.8+lag,y+t,d-1.6,.9,'#e4b88280');
      const a=project({x:x-12,y:y+u+grain*.25}),b=project({x:x+8+grain,y:y+u+grain*.25});
      line(a.x,a.y,b.x,b.y,'#93633f',.6);
      for(const v of [-half+3.4,half-3.4]){const q=project({x:x+v+lag,y:y+u});oval(q.x,q.y,.9,.55,'#4a3224')}
    }
  }
  // Log curbs and snow drifts close every side that does not continue the road.
  const curb='#5a3826',lip='#a06d47',drift='#f4fbfe';
  if(!n){floorTile(x-half,y-half,d,3,curb);floorTile(x-half,y-half+.6,d,1,lip)}
  if(!so){floorTile(x-half,y+half-3,d,3,curb);floorTile(x-half,y+half-2.4,d,1,lip)}
  if(!w){floorTile(x-half,y-half,3,d,curb);floorTile(x-half+.6,y-half,1,d,lip)}
  if(!e){floorTile(x+half-3,y-half,3,d,curb);floorTile(x+half-2.4,y-half,1,d,lip)}
  for(const [open,dx,dy] of [[n,0,-1],[so,0,1],[w,-1,0],[e,1,0]]){
    if(open)continue;
    for(let k=0;k<2;k++){
      const spread=(next()/255-.5)*30,q=project({x:x+dx*(half+2)+(dy?spread:0),y:y+dy*(half+2)+(dx?spread:0)});
      oval(q.x,q.y,4+next()/80,1.8,drift);
    }
  }
  for(let k=0;k<4;k++){
    const q=project({x:x+(next()/255-.5)*36,y:y+(next()/255-.5)*36}),r=1+next()/170;
    oval(q.x,q.y,r,r*.55,'#eef8fccc');
  }
}
// Minimap: plank roads under the buildings and lamps as warm dots.
function mapStreets(g,toMap,mr){
  const items=state.streets.items,half=streetSize/2;
  g.beginPath();
  for(const s of items)if(s.kind==='road'){
    const a=toMap({x:s.x-half,y:s.y-half}),b=toMap({x:s.x+half,y:s.y-half});
    const d=toMap({x:s.x+half,y:s.y+half}),e=toMap({x:s.x-half,y:s.y+half});
    g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineTo(d.x,d.y);g.lineTo(e.x,e.y);g.closePath();
  }
  g.fillStyle='#a8744a';g.fill();
  const r=1.3*mr;g.fillStyle='#ffc247';
  for(const s of items)if(s.kind==='lamp'){const p=toMap(s);g.fillRect(p.x-r,p.y-r,2*r,2*r)}
}
