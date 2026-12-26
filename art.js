let c=ctx;
const ink='#243749',snow='#f8feff',icons=[];
function createIcons(){
  const sprite=document.createElement('canvas');
  sprite.width=64;sprite.height=44;
  c=sprite.getContext('2d');c.scale(2,2);
  for(let k=0;k<goods.length;k++){
    c.clearRect(0,0,32,22);place(16,11,item,k);icons.push(sprite.toDataURL());
    const image=document.createElement('canvas');
    image.width=64;image.height=44;image.getContext('2d').drawImage(sprite,0,0);
    stackIcons.push(image);
  }
  c=ctx;
}
function fill(color,edge,width=2){c.fillStyle=color;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}}
function box(x,y,w,h,color,r=0,edge){c.beginPath();c.roundRect(x,y,w,h,r);fill(color,edge)}
function oval(x,y,a,b,color,edge){c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);fill(color,edge)}
function poly(points,color,edge){c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();fill(color,edge)}
function line(x,y,u,v,color,width){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function text(str,x,y,size=14,color=ink,outline){c.font=`900 ${size}px ui-rounded,system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';if(outline){c.lineWidth=4;c.strokeStyle=outline;c.strokeText(str,x,y)}c.fillStyle=color;c.fillText(str,x,y)}
function place(x,y,fn,...args){c.save();c.translate(x,y);fn(...args);c.restore()}
function shadow(w){oval(5,1,w,w*.32,'#3b6da63d')}
// Render the five pine sizes once instead of redrawing hundreds of crowns each frame.
const trees=[];
function pine(variant,size=1){
  if(size!==1)c.scale(size,size);
  stamp(treeSprite(variant));
}
function saplingScale(seconds){return seconds>40?.28:seconds>20?.52:.76}
function treeSprite(variant){
  if(!trees[variant]){
    const sprite=surface(64,100,32,88,3);
    paintSurface(sprite,paintPine,.56+variant*.047);
    trees[variant]=sprite;
  }
  return trees[variant];
}
function paintPine(size){
  c.scale(size,size);shadow(34);
  box(-7,-35,14,37,'#794941',4,ink);box(-5,-31,5,30,'#be7950',2);
  for(let i=0;i<3;i++){
    c.save();c.translate(0,-20-22*i);c.scale(1-i*.17,1-i*.08);
    const tip=i===2?-51:-54;
    poly([0,tip,17,-26,36,-4,25,-5,30,3,13,1,7,8,-5,4,-15,7,-19,0,-34,1,-25,-9,-36,-7,-15,-32],'#166579','#255575');
    poly([0,tip-4,18,-29,35,-11,20,-13,26,-5,8,-8,2,-2,-9,-7,-19,-4,-20,-11,-35,-10,-17,-31],'#aad7ef','#508bb1');
    poly([0,tip-4,10,-31,22,-18,7,-21,1,-11,-10,-15,-23,-12,-18,-20,-33,-12,-15,-34],snow);
    c.restore();
  }
}
function item(k){
  if(k===0){box(-13,-5,26,11,'#a95e32',4,ink);line(-9,-2,7,-2,'#ee9c52',2);oval(10,0,5,6,'#ffcc79',ink);oval(10,0,2,3,'#cc783e')}
  if(k===1){line(-12,4,5,-3,'white',5);oval(3,-1,10,7,'#d64f4b',ink);oval(6,-1,5,5,'#ff9480');oval(6,-1,2,2,snow)}
  if(k===2){poly([-13,-5,-4,0,-13,6],'#1c8cac',ink);oval(2,0,10,6,'#62dbdc',ink);oval(7,-1,1.7,2,ink)}
  if(k===3){box(-14,-5,28,10,'#ffbf65',2,ink);line(-12,1,12,1,'#995728',2)}
  if(k===4){box(-11,-6,22,12,'#ac452b',4,ink);line(-7,0,6,-2,'#ff9d54',2)}
  if(k===5){box(-10,-6,20,14,'#2c90b7',5,ink);oval(0,-5,10,4,'#ffad37',ink)}
  if(k>=6)industrialItem(k);
}
const stackIcons=[];
function stack(k,count,batch=1){
  const image=stackIcons[k],full=Math.min(stackLimit,Math.floor(count/batch));
  for(let i=0;i<full;i++)c.drawImage(image,-16,-11-i*3.5,32,22);
  if(full<stackLimit&&count%batch){
    // Crop around the item, not its transparent left margin. Separate the
    // partial top from the pile so even a tenth is visible.
    const width=32*(count%batch)/batch;
    c.drawImage(image,32-width,0,width*2,44,-width/2,-11-full*3.5-(full?6:0),width,22);
  }
}
function drawPack(side,bag=state.bag){
  const batch=backpacks[state.backpack].batch;
  let kinds=0;
  for(const count of bag)if(count)kinds++;
  if(!kinds)return;
  const columns=Math.ceil(Math.sqrt(kinds*2)),rows=Math.ceil(kinds/columns);
  const size=Math.min(.9,3.5/columns,1.5/rows);
  // Start the first column clear of the body so the hero never covers a stack.
  c.save();c.translate(side*(10+16*size),-16);c.scale(size,size);
  let slot=0;
  bag.forEach((count,k)=>{
    if(!count)return;
    place(side*(slot%columns)*32,-Math.floor(slot/columns)*86,stack,k,count,batch);
    slot++;
  });
  c.restore();
}
// Hunters carry hides beside the meat. Shrink the row so every stack stays
// inside the cached actor bounds.
function drawLoads(a,side){
  const loads=[];
  if(a.load)loads.push(a.cargo??a.k,a.load);
  a.extra?.forEach((count,k)=>{if(count)loads.push(k,count)});
  if(!loads.length)return;
  const size=Math.min(1,4/loads.length);
  c.save();c.translate(18*side,-17);c.scale(size,size);
  for(let i=0;i<loads.length;i+=2)place(side*i*15,0,stack,loads[i],loads[i+1]);
  c.restore();
}
function pond(p){
  oval(0,0,111,62,'#97bed4');
  oval(0,-4,110,62,snow,'#8ab2cb');
  oval(0,-3,101,55,'#4281aa');
  oval(0,1,99,51,'#56bad0');
  oval(-7,1,76,39,'#389bb9');
  for(let i=0;i<state.fish[p.slot].count;i++){
    const x=(i%4-1.5)*39+Math.sin(elapsed+i)*10,y=(Math.floor(i/4)-1)*23+Math.cos(elapsed*1.2+i)*5;
    line(x-9,y-7,x+9,y-8,'#9edfea',1.8);
    place(x,y,item,2,1);
  }
  for(const [x,y] of [[-81,-26],[62,39],[-49,44],[54,-42]]){
    oval(x,y,13,6,'#658298',ink);oval(x-1,y-3,12,5,snow);
  }
}
function floorTile(x,y,w,h,color,edge){
  const a=project({x,y}),u=w*iso,v=h*iso;
  poly([a.x,a.y,a.x+u,a.y+w/2,a.x+u-v,a.y+(w+h)/2,a.x-v,a.y+h/2],color,edge);
}
// Fixed-size surfaces are shared across all instances, not per world object.
function surface(width,height,x,y,density){
  const image=document.createElement('canvas');
  image.width=width*density;image.height=height*density;
  const brush=image.getContext('2d');
  brush.setTransform(density,0,0,density,x*density,y*density);
  brush.lineJoin=brush.lineCap='round';
  return {image,brush,x,y,width,height,until:0};
}
function stamp(s){
  c.drawImage(s.image,-s.x,-s.y,s.width,s.height);
}
function paintSurface(s,fn,arg){
  const main=c;c=s.brush;c.save();
  try{
    c.clearRect(-s.x,-s.y,s.width,s.height);
    fn(arg);
  }finally{c.restore();c=main}
}
// Patrol positions and facing stay live. Only the repeated gait is quantized.
// Keep the rare rearing/strike animation at full frame rate.
const bearFrames=[],gaitFrames=32;
function gait(b){return Math.floor(b.phase*13*gaitFrames/(2*Math.PI))%gaitFrames}
function polarBear(b){
  if(b.face<0)c.scale(-1,1);
  if(b.engaged){grizzly(true,elapsed,0);return}
  stamp(bearSprite(gait(b)));
}
function bearSprite(frame){
  if(!bearFrames[frame]){
    const sprite=surface(76,60,36,49,3);
    paintSurface(sprite,()=>{
      const angle=frame*2*Math.PI/gaitFrames;
      grizzly(false,angle/2.1,Math.sin(angle));
    });
    bearFrames[frame]=sprite;
  }
  return bearFrames[frame];
}
// Smoke, steam and lanterns need fewer redraws than moving actors. Offset
// refresh times to avoid rerasterizing every building on the same frame.
const scenery=new Map();
function buildingSprite(fn,arg=0){
  let frames=scenery.get(fn);
  if(!frames){frames=[];scenery.set(fn,frames)}
  let s=frames[arg];
  if(!s){s=surface(210,222,105,161,2);frames[arg]=s}
  if(elapsed>=s.until||s.until>elapsed+.13){
    paintSurface(s,fn,arg);
    const fps=fn===workshop||fn===carWorkshop?15:9;
    const offset=(arg*.37+scenery.size*.23)%1;
    s.until=(Math.floor(elapsed*fps-offset)+1+offset)/fps;
  }
  stamp(s);
}
function resourceDepot(){
  c.save();c.scale(.8,.8);buildingSprite(storehouse);c.restore();
  industryTrim('depot',state.depot.level,state.depot.rail);
  box(-27,-32,54,19,'#6a3f2c',3,ink);
  text('DEPOT',0,-23,12,'#ffe9b3');
}
function processingHouse(i){
  const plant=state.plants[i],site=plots[i];
  buildingSprite(i<3?workshop:industrialWorkshop,site.output);
  industryTrim('plant',plant.speed,plant.rail);
}
function workshopStock(i){
  const plant=state.plants[i],site=plots[i];
  if(plant.input)place(-43,16,drawPile,site.input,plant.input,plantCap);
  if(plant.output)place(49,12,drawPile,site.output,plant.output,plantCap);
}
function industrialStall(k){
  tradingPost(3);
  box(-24,-58,48,23,'#ffe6ad',5,ink);
  place(0,-47,item,k,1);
  place(3,-21,item,k,1);
}
function stockGauge(x,y,amount,limit){
  const fraction=amount/limit;
  box(x-35,y,70,7,ink,3);
  if(amount)box(x-33,y+2,66*fraction,3,amount>=limit?'#ff7852':fraction>.75?'#ffcc4a':'#6ce1a4',2);
}
// Reuse a seamless field of snow flecks, independent of world dimensions.
const snowTiles=new Map();
function snowPatch(col,row){
  const key=gridKey(col&7,row&7);
  let tile=snowTiles.get(key);
  if(!tile){
    tile={light:new Path2D(),dark:new Path2D()};
    let seed=(key+13)*3571;
    const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
    for(let i=0;i<16;i++){
      const x=random()*256,y=random()*256,v=random(),path=v>.5?tile.light:tile.dark;
      path.moveTo(x+1+v*6,y);
      path.ellipse(x,y,1+v*6,.6+v*1.7,0,0,Math.PI*2);
    }
    snowTiles.set(key,tile);
  }
  c.save();c.translate(col*256,row*256);
  c.fillStyle='#f4fcff';c.fill(tile.light);
  c.fillStyle='#a9d4eb80';c.fill(tile.dark);
  c.restore();
}
const gates=[];
let wallLevel=-1;
function rebuildWall(){
  gates.length=0;wallLevel=expansionLots(state);
  const top=north(state),bottom=south(state),left=west(state),right=east(state);
  const openings=townGates(state);
  function edge(side,start,end,horizontal){
    const entrances=openings.filter(g=>g.side===side).sort((a,b)=>a.offset-b.offset);
    // One full fixed panel near the start of each side carries its watchtower.
    const target=start+(end-start)*.22;
    let host=null;
    function panel(offset,length,gate){
      if(side==='south'&&!gate&&state.counters.some(b=>b.k!==null&&Math.abs(b.x-offset)<48))return;
      const g={...gateAt(state,side,offset),dx:horizontal?length:0,dy:horizontal?0:length,side:gate?side:null,edge:side,tower:false,open:0};
      gates.push(g);
      if(!gate&&length>=44&&(!host||Math.abs(offset-target)<Math.abs(host.at-target)))host={g,at:offset};
    }
    let cursor=start;
    function fenceTo(stop){
      // The market has shorter panels to leave an opening at each booth.
      const step=side==='south'?44:88;
      while(cursor<stop){
        const length=Math.min(step,stop-cursor);
        panel(cursor+length/2,length,false);cursor+=length;
      }
    }
    for(const gate of entrances){
      fenceTo(gate.offset-gateWidth/2);
      panel(gate.offset,gateWidth,true);
      cursor=gate.offset+gateWidth/2;
    }
    fenceTo(end);
    if(host)host.g.tower=true;
  }
  edge('north',left,right,true);edge('south',left,right,true);
  edge('west',top,bottom,false);edge('east',top,bottom,false);
}
const fencePanels=new Map();
function openGate(g){return !!g.side}
// Tier and guard follow s.defense live; panel geometry stays cached.
function wallTier(g){return state.defense.walls[g.edge]}
function guardTower(g){return g.tower&&state.defense.guards[g.edge]}
function wall(g){
  const len=g.dx||g.dy,tier=wallTier(g);
  c.scale(g.dx?1:-1,1);
  if(g.open||openGate(g)){g.tier=tier;paintWall(g)}
  else stamp(fenceSprite(len,tier));
  if(guardTower(g)){c.scale(g.dx?1:-1,1);stamp(towerSprite())}
}
function fenceSprite(len,tier){
  const key=tier*100+len;
  let s=fencePanels.get(key);
  if(!s){
    s=surface(104,106,52,76,3);
    paintSurface(s,paintWall,{dx:len,open:0,tier});fencePanels.set(key,s);
  }
  return s;
}
let towerArt=null;
function towerSprite(){
  if(!towerArt){towerArt=surface(64,124,32,116,3);paintSurface(towerArt,paintTower)}
  return towerArt;
}
// Upgraded faces: height, fill, outline, seams, piers and trim per tier.
const wallStyles=[null,
  {h:30,face:'#a8693f',edge:'#513925',seam:'#d9a066',post:'#67432c',trim:'#3d3f44'},
  {h:34,face:'#a9b5bb',edge:'#4d5a63',seam:'#74838c',post:'#8a979f',trim:snow},
  {h:40,face:'#8f9ca7',edge:'#3c4852',seam:'#62707b',post:'#74818c',trim:'#454e58'},
  {h:44,face:'#6f8594',edge:'#26323b',seam:'#a7bccb',post:'#3f4d57',trim:'#cfdbe2'}
];
function paintWallFace(st,tier,end,v,gate){
  const h=st.h,ex=end*iso,ey=end*.5,vx=v*iso,vy=v*.5,span=v-end,dir=Math.sign(span);
  const at=(u,y)=>[u*iso,u*.5-y];
  poly([ex,ey-h,vx,vy-h,vx,vy,ex,ey],st.face,st.edge);
  if(tier===1){
    for(const y of [8,15,22])line(ex,ey-y,vx,vy-y,st.seam,1.4);
    for(let u=end+dir*8;dir*(v-u)>3;u+=dir*18){const [x,y]=at(u,2);line(x,y,x,y-h+4,st.trim,2)}
    for(let u=end;dir*(v-u)>2;u+=dir*7){const [x,y]=at(u,h);poly([x-2.5,y,x,y-6,x+2.5,y],'#c98e59',st.edge)}
  }else if(tier<4){
    const rows=tier===2?3:4,course=h/rows;
    for(let r=1;r<rows;r++)line(ex,ey-r*course,vx,vy-r*course,st.seam,1.2);
    for(let r=0;r<rows;r++)for(let u=end+dir*(r%2?6:12);dir*(v-u)>3;u+=dir*12){
      const [x,y]=at(u,r*course);line(x,y-1,x,y-course+1,st.seam,1.2);
    }
    if(tier===3){
      const [ax,ay]=at(end,h*.45),[bx,by]=at(v,h*.45);
      line(ax,ay,bx,by,st.trim,3.5);
      for(let u=end+dir*6;dir*(v-u)>2;u+=dir*14){const [x,y]=at(u,h+4);box(x-3,y-1,6,6,st.post,1,st.edge)}
    }
    line(ex,ey-h-1,vx,vy-h-1,snow,3);
  }else{
    for(let u=end+dir*11;dir*(v-u)>3;u+=dir*11){const [x,y]=at(u,1);line(x,y,x,y-h+2,st.seam,1.2)}
    for(const y of [6,h-6])for(let u=end+dir*5;dir*(v-u)>2;u+=dir*11){const [x,yy]=at(u,y);oval(x,yy,1.1,1.1,st.trim)}
    line(ex,ey-h,vx,vy-h,st.trim,2);
    for(let u=end+dir*5;dir*(v-u)>2;u+=dir*9){const [x,y]=at(u,h);poly([x-2,y,x,y-7,x+2,y],st.trim,st.edge)}
  }
  if(gate){box(vx-3,vy-h-3,6,h+3,st.post,1,st.edge)}
}
function paintWall(g){
  const len=g.dx||g.dy,tier=g.tier??0,st=wallStyles[tier];
  // Twin sliding leaves retract behind the fixed piers.
  if(openGate(g)){
    for(const x of [-37,37]){
      line(x,x*.58-36,x,x*.58-58,ink,3);
      poly([x,x*.58-58,x+14,x*.58-54,x,x*.58-47],'#fd9329',ink);
    }
  }
  for(const sign of [-1,1]){
    const end=len/2*sign;
    if(st){
      const v=end*g.open;
      if(Math.abs(end-v)>1)paintWallFace(st,tier,end,v,openGate(g));
      const x=end*iso,y=end*.5,h=st.h+6;
      box(x-6,y-h,12,h,st.post,2,st.edge);
      line(x-2,y-h+4,x-2,y-5,st.seam,2);
      oval(x,y-h,7,3.4,snow,'#6d8591');
      continue;
    }
    for(let j=0;j<5;j++){
      const v=end*(1-j*.2*(1-g.open));
      if(j&&g.open>.87)continue;
      const x=v*iso,y=v*.5;
      const h=j?28:37;
      box(x-5,y-h,10,h,j?'#99613e':'#67432c',2,'#513925');
      line(x-2,y-h+4,x-2,y-5,'#d39861',2);
      oval(x,y-h,6,3,snow,'#6d8591');
    }
    for(const y of [7,23]){
      const v=end*g.open;
      line(end*iso,end*.5-y,v*iso,v*.5-y,'#553621',5);
      line(end*iso,end*.5-y-1,v*iso,v*.5-y-1,'#cb8c56',2);
    }
  }
}
// A plank watchtower straddling the wall, with its posted guard and lamp.
function paintTower(){
  oval(0,3,26,8,'#3b6da63d');
  for(const s of [-1,1]){
    line(s*17,2,s*11,-64,'#5a3a26',5);line(s*17,1,s*11,-63,'#b47a4c',2.4);
  }
  for(const y of [-18,-42]){line(-15,y+4,13,y-10,'#6b452d',2.5);line(15,y+4,-13,y-10,'#6b452d',2.5)}
  box(-21,-70,42,8,'#8d5a37',2,ink);line(-19,-67,19,-67,'#d39861',1.6);
  for(const x of [-18,18])line(x,-70,x,-96,'#5a3a26',3);
  // Guard in a blue watch coat with a spear and lantern.
  box(-6,-90,12,18,'#3b6f9b',4,ink);oval(0,-95,5.5,5.5,'#f1c9a0',ink);
  box(-6.5,-101,13,5,'#7a4b30',2,ink);
  line(9,-74,9,-104,'#5a3a26',2);poly([9,-110,11.5,-104,6.5,-104],'#cfdbe2',ink);
  oval(-11,-80,3.4,3.4,'#ffd86b','#b4782e');
  box(-21,-84,42,3,'#b47a4c',1,'#5a3a26');
  poly([-26,-94,0,-113,26,-94],'#7a4b30',ink);
  poly([-24,-95,0,-111,0,-106,-20,-94],snow);
}
function paintTerrain(x,y,w,h){
  const top=north(state);
  c.fillStyle='#d3ebfb';c.fillRect(x,y,w,h);
  for(let col=Math.floor((x-8)/256);col*256<x+w+8;col++)
    for(let row=Math.floor((y-8)/256);row*256<y+h+8;row++)snowPatch(col,row);
  paintGeography(x,y,w,h);
  const bottom=south(state),left=west(state),width=east(state)-left;
  // A distant tile may still be inside the furnace halo but cannot contain
  // roads, market floors or claim strips beyond this margin.
  const right=left+width;
  if(x+w<(left-bottom)*iso-320||x>(right-top)*iso+320||y+h<(left+top)/2-320||y>(right+bottom)/2+320){
    paintSpurs();drawThaw();return;
  }
  floorTile(left,top,width,bottom-top,'#bcd6e2','#8fa7ba');
  floorTile(left+9,top+9,width-18,bottom-18-top,'#e3f1f3');
  drawThaw();
  floorTile(-32,top+8,64,bottom-top-8,'#d2c4ac');
  for(let y=48;y<bottom;y+=southDepth){
    floorTile(left+12,y,width-24,60,'#c3b298');
    for(let x=left+16;x<left+width-18;x+=12)floorTile(x,y+2,10,56,'#d4b998');
  }
  paintRoads();
  for(const b of state.counters){
    if(b.x===undefined)continue;
    const origin=project(b);
    if(!visible(origin.x,origin.y)&&!visible(origin.x-120,origin.y+70))continue;
    floorTile(b.x-30,b.y-24,60,182,'#c6ddea');
    for(let i=0;i<12;i++){
      const f=project({x:b.x+(i%2?6:-6),y:b.y+28+i*11});
      oval(f.x,f.y,3,2,'#98bdce');
    }
    floorTile(b.x-57,b.y-38,114,76,b.k===null?'#ccdde3':'#ae7951','#8395a2');
    if(b.k===null){const p=project(b);text('+',p.x,p.y,28,'#7794a6',snow)}
  }
  paintSpurs();
  paintRailway();
  c.setLineDash([9,6]);
  for(const lot of expansionLots(state))floorTile(lot.x+4,lot.y+4,lot.w-8,lot.h-8,'#fee78518','#b8862c');
  c.setLineDash([]);
}
function ground(){
  terrainCache.draw();
  for(const p of ponds){const pos=project(p);if(visible(pos.x,pos.y))place(pos.x,pos.y,pond,p)}
  drawGeoGround();
  for(const drop of state.drops){
    const p=project(drop);
    if(visible(p.x,p.y))place(p.x,p.y,item,drop.k);
  }
}
function visible(x,y){
  if(terrainView)return Math.abs(x-terrainView.x)<terrainView.r&&Math.abs(y-terrainView.y)<terrainView.r;
  return Math.abs(x-cx)<W/scale/2+130&&Math.abs(y-cy)<H/scale/2+150;
}
function label(x,y,k,count){
  box(x-38,y-13,76,26,'#fff8df',8,ink);
  place(x-19,y,item,k,1);text(count,x+14,y+1,13);
}
function marker(x,y){
  const dx=x-cx,dy=y-cy;
  const f=Math.max(1,Math.abs(dx)/(W/scale/2-24),Math.abs(dy)/Math.max(50,(H/2-110)/scale));
  x=cx+dx/f;y=cy+dy/f+Math.sin(elapsed*5)*4;
  c.save();c.translate(x,y);if(f>1)c.rotate(Math.atan2(dy,dx)-Math.PI/2);
  poly([-14,-15,-6,-15,-6,-24,6,-24,6,-15,14,-15,0,0],'#ffbf27',ink);
  c.restore();
}
function drawActor(a,role){
  const player=a===hero,k=a.action??role;
  const working=a.work>0;
  const tool=working?(k===2?'pole':k<2?'axe':'serve'):null;
  if(player)oval(0,0,19,10,'#ffca4166','#f48b1c');
  const phase=working?a.work/(k===6 ? .62 : duration(state,k,a)):0;
  const side=-(a.face||1);
  if(player)drawPack(side);
  else drawLoads(a,side);
  const catchSize=tool==='pole'?Math.min(toolTargets(state,a),state.fish[player?a.site:a.workingSite].count):0;
  actor(role,a.face||1,a.moving&&!working,a.serving?'serve':tool,a.serving?a.serving/.62:phase,k,catchSize,a.resident);
}
const prints=[],lastStep=new WeakMap();
function resetTrails(){prints.length=0}
function stepPrint(a){
  if(!a.moving)return;
  const previous=lastStep.get(a);
  if(previous&&distance(a,previous)<19)return;
  const angle=previous?Math.atan2(a.y-previous.y,a.x-previous.x):0;
  const foot=previous?-previous.foot:1;
  const print={x:a.x,y:a.y,foot,angle,time:elapsed};
  lastStep.set(a,print);
  if(inside(state,a)&& (Math.abs(a.x)<39||a.y>48))return;
  if(ponds.some(p=>distance(a,p)<88))return;
  prints.push(print);
}
function snowTrails(){
  stepPrint(hero);
  for(const w of state.workers)stepPrint(w);
  for(const person of state.village.idle)stepPrint(person);
  if(state.heat.stoker)stepPrint(state.heat.stoker);
  for(const p of state.leaving)stepPrint(p);
  while(prints.length&&(elapsed-prints[0].time>7||prints.length>240))prints.shift();
  for(const p of prints){
    const pos=project(p);
    if(!visible(pos.x,pos.y))continue;
    c.save();
    c.globalAlpha=.65*Math.min(1,(7-elapsed+p.time)/3);
    c.translate(pos.x,pos.y);c.scale(1,.58);c.rotate(p.angle+Math.PI/4);
    oval(0,p.foot*4,5,2.7,snow);oval(0,p.foot*4-1.4,5,2.7,'#779fbe');
    c.restore();
  }
}
function fallingTree(e){
  const t=Math.min(1,e.age/.54);
  c.save();c.globalAlpha=Math.min(1,(.86-e.age)/.32);
  c.rotate(e.direction*(t*t*1.57));
  pine(e.slot%5);
  c.restore();
  if(e.age>.4)for(let i=0;i<7;i++){
    const f=(e.age-.4)/.46;
    oval(e.direction*(20+i*8),-Math.sin(f*Math.PI)*(4+i*2),3+5*f,3+3*f,`rgba(255,255,255,${1-f})`);
  }
}
function choppingTree(tree,worker){
  const progress=worker.work/duration(state,0,worker);
  const direction=Math.sign(tree.x-tree.y-worker.x+worker.y)||1;
  c.rotate(direction*(progress*.19+Math.sin(elapsed*36)*.045));
  pine(tree.slot%5);
}
function pileAnchor(p,k){
  const pos=project(p);
  if(p===depot)pos.y-=16*buildingScale;
  else if(p.plant!==undefined){pos.x+=(k===p.input?-43:49)*buildingScale;pos.y+=3*buildingScale}
  else if(p.queue){pos.x+=30;pos.y-=8}
  else if(p===hero||p.k===7){pos.x-=18*(p.face||1);pos.y-=23}
  else pos.y-=15;
  return pos;
}
function drawEffects(){
  for(const e of effects){
    const start=e.start;
    if(e.to&&e.cue!=='splash'){
      const end=pileAnchor(e.to,e.k);
      const delay=e.cue==='timber'?.29:0;
      const total=Math.min(12,e.count);
      for(let i=0;i<total;i++){
        const t=(e.age-delay-i*.043)/.31;
        if(t>=0&&t<1)place(start.x+(end.x-start.x)*t,start.y+(end.y-start.y)*t-29*Math.sin(t*Math.PI),item,e.k,1);
      }
    }
    if(e.text){
      c.globalAlpha=Math.min(1,(1.35-e.age)*2);
      text(e.text,start.x,start.y-(e.cue==='sale'?33:68)-42*e.age,16,'#fff4a8',ink);c.globalAlpha=1;
    }
  }
}
function payments(){
  let target;
  for(const e of effects){
    if(e.cue!=='sale')continue;
    target??=$('#money').getBoundingClientRect();
    const p=project(e),sx=W/2+(p.x-cx)*scale,sy=H/2+(p.y-cy-26)*scale;
    const tx=target.left+target.width/2,ty=target.top+target.height/2;
    for(let i=0;i<Math.min(e.count+2,10);i++){
      const t=(e.age-i*.057)/.73;
      if(t<0||t>=1)continue;
      const x=sx+(tx-sx)*t+Math.sin(t*Math.PI)*(24-i*7);
      const y=sy+(ty-sy)*t-64*Math.sin(t*Math.PI);
      const w=3+5*Math.abs(Math.cos(t*11));
      oval(x,y,w,8,'#ffb91f','#945316');oval(x-1,y-2,w*.65,5,'#ffe873');
    }
  }
}
function fuelStore(index){
  c.save();c.scale(.79,.79);buildingSprite(storehouse);c.restore();
  if(!index)place(39,8,drawPile,0,16,20);
  else for(let i=0;i<12;i++)oval(23+(i*17%30),8-Math.floor(i/4)*7,6,5,'#45556b',ink);
}
function chillMark(p){
  const pos=project(p);
  c.save();c.translate(pos.x+47,pos.y-78*buildingScale);
  oval(0,0,10,10,'#215483',snow);
  for(let i=0;i<6;i++){
    line(0,0,0,-7,snow,1.5);line(0,-4,2,-6,snow,1);line(0,-4,-2,-6,snow,1);
    c.rotate(Math.PI/3);
  }
  c.restore();
}
const cutters=new Map();
const scene=[],drawPool=[];
// Chunk by projected home position so camera clipping is an axis-aligned
// lookup. Live positions still determine depth, facing and exact visibility.
function addWildlife(){
  const dx=W/scale/2+130+2*bearReach*iso,dy=H/scale/2+150+bearReach;
  prepareView(cx,cy,dx,dy);
  const right=Math.floor((cx+dx)/chunkSpan),bottom=Math.floor((cy+dy)/chunkSpan);
  for(let col=Math.floor((cx-dx)/chunkSpan);col<=right;col++){
    for(let row=Math.floor((cy-dy)/chunkSpan);row<=bottom;row++){
      const chunk=worldChunks.get(gridKey(col,row));
      if(!chunk)continue;
      for(const home of chunk){
        if(state.timers[home.slot]){
          if(home.k!==0||inside(state,home))continue;
          if(state.timers[home.slot]>0){
            add(home,pine,home.slot%5,saplingScale(wildGrowth(state,home.slot)));continue;
          }
          const x=(home.x-home.y)*iso,y=(home.x+home.y)/2;
          if(visible(x,y)){box(x-7,y-6,14,7,'#905138',2,ink);oval(x,y-6,7,4,'#e5ad63',ink)}
        }else if(home.k===1){
          const bear=live(state,home);add(bear,polarBear,bear);
        }else if(cutters.has(home.slot))add(home,choppingTree,home,cutters.get(home.slot));
        else add(home,pine,home.slot%5);
      }
    }
  }
}
function add(o,fn,arg,second){
  const p=o===arg?renderPosition(clock,o):o.name?locationOf(state,o):o;
  const x=(p.x-p.y)*iso,y=(p.x+p.y)/2;
  if(!visible(x,y))return;
  const entry=drawPool[scene.length]??={x:0,y:0,depth:0,fn:null,arg:null,second:null};
  entry.x=x;entry.y=y;entry.depth=fn===polarBear?y+42:y;
  entry.fn=fn;entry.arg=arg;entry.second=second;
  scene.push(entry);
}
// Lots sit about 107 world units apart and their positions are saved, so
// buildings are drawn smaller about their ground point instead of moved.
// The hearth stays full size; badges keep their size but follow the roofline.
const buildingScale=.85;
// World scale of a building drawing about its ground origin; 0 for anything else.
function buildingScaleOf(fn){
  return fn===resourceDepot||fn===processingHouse||fn===buildingSprite||fn===drawCabin||fn===fuelStore||fn===paintOutpost?buildingScale:fn===drawHearth?1:0;
}
function sceneOpacity(o,h){
  const k=buildingScaleOf(o.fn);
  return k&&o.y>h.y&&o.y<h.y+100*k&&Math.abs(o.x-h.x)<53*k ? .48 : 1;
}
function draw(dt){
  const h=project(renderPosition(clock,hero));
  camera.update(dt);
  c=worldRenderer?.begin()??ctx;
  const d=ratio*scale,tx=(W/2-cx*scale)*ratio,ty=(H/2-cy*scale)*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.save();
  ctx.setTransform(d,0,0,d,tx,ty);ctx.lineJoin=ctx.lineCap='round';
  if(c!==ctx){c.setTransform(d,0,0,d,tx,ty);c.lineJoin=c.lineCap='round'}
  const groundStart=meter?performance.now():0;
  ground();snowTrails();
  meter?.time('ground',groundStart);
  scene.length=0;
  if(wallLevel!==expansionLots(state))rebuildWall();
  for(const g of gates){
    const near=openGate(g)&&(distance(g,hero)<74||state.workers.some(w=>distance(g,w)<64)||state.village.idle.some(a=>distance(g,a)<64));
    g.open=Math.min(1,Math.max(0,g.open+dt*(near?5:-2.6)));
    add(g,wall,g);
  }
  addStreets();
  cutters.clear();
  if(hero.work&&hero.action===0)cutters.set(hero.site,hero);
  for(const w of state.workers)if(w.work&&w.action===0)cutters.set(w.workingSite,w);
  for(const e of effects)if(e.cue==='timber'&&e.age<.86)add(e,fallingTree,e);
  addWildlife();
  for(const site of wildSites){
    const post=site.post(state);
    if(!post)continue;
    add(site,paintOutpost,post,site.index);
    let parked=false;
    for(const sled of post.sleds){
      if(!sled.moving&&!sled.homebound){
        if(parked)continue;
        parked=true;
      }
      add(sled,paintFreightSled,sled);
    }
  }
  add(hearth,drawHearth);
  for(const site of cabins){
    const level=state.village.homes[site.cabin];
    if(level)add(site,drawCabin,level);
  }
  for(const person of state.village.idle)add(person,drawResident,person);
  if(state.heat.stoker)add(state.heat.stoker,drawActor,state.heat.stoker,11);
  if(state.heat.shed)add(fuelSites[0],fuelStore,0);
  if(state.heat.bunker)add(fuelSites[1],fuelStore,1);
  add(depot,resourceDepot);
  for(const [i,p] of state.plants.entries())if(p)add(plots[i],processingHouse,i);
  if(state.shop)add(carShop,buildingSprite,carWorkshop);
  for(const b of state.counters)if(b.k!==null){
    add(b,buildingSprite,b.k<6?tradingPost:industrialStall,b.k);
    for(const q of b.queue)add(q,drawBuyer,q);
  }
  for(const q of state.leaving)add(q,drawBuyer,q);
  for(const w of state.workers)add(w,drawActor,w,w.k);
  addTrains();
  c=ctx;
  scene.sort((a,b)=>a.depth-b.depth);
  const spriteStart=meter?performance.now():0;
  if(!worldRenderer?.draw(scene,h))for(const o of scene){
    c.save();c.translate(o.x,o.y);
    const k=buildingScaleOf(o.fn);
    if(k&&k<1)c.scale(k,k);
    c.globalAlpha=sceneOpacity(o,h);
    o.fn(o.arg,o.second);
    if(o.fn===processingHouse)workshopStock(o.arg);
    c.restore();
  }
  meter?.time('sprites',spriteStart);
  const lightStart=meter?performance.now():0;
  drawLighting();
  meter?.time('light',lightStart);
  drawTrader(state);
  drawThreats();
  for(const site of cabins)if(state.village.homes[site.cabin]&&!warm(state,site))chillMark(site);
  // Badge stacks hang from each building's scaled roofline.
  const stallGauge=-66*buildingScale,plantGauge=-82*buildingScale;
  for(const {site} of shortages(state)){
    const p=project(site);
    if(!visible(p.x,p.y))continue;
    const x=p.x-48,y=p.y+(site.queue?stallGauge-13:plantGauge-32);
    oval(x,y,9,9,'#ffbf45',ink);text('!',x,y,14,ink);
  }
  for(const person of state.village.idle){
    if(!person.arriving&&distance(hero,person)>76)continue;
    const p=project(renderPosition(clock,person));
    text(person.name.split(' ')[0],p.x,p.y-56,11,ink,snow);
  }
  for(const [i,d] of fuelSites.entries())if(i?state.heat.bunker:state.heat.shed){
    const p=project(d);text(d.name,p.x,p.y-83*buildingScale,13,ink,snow);
  }
  for(const b of state.counters)if(b.k!==null){
    const p=project(b),cap=stallCap(state,b);
    if(visible(p.x,p.y)){
      if(!warm(state,b))chillMark(b);
      if(b.stock)place(p.x+30,p.y+6,drawPile,b.k,b.stock,cap);
      if(b.packed)place(p.x-36,p.y+6,drawPile,b.k,b.packed,Math.max(b.queue[0]?.order||0,b.packed));
      label(p.x,p.y+stallGauge-12,b.k,`${b.stock}/${cap}`);
      stockGauge(p.x,p.y+stallGauge,b.stock,cap);
    }
    if(b.queue.length){
      const front=b.queue[0],buyer=project(renderPosition(clock,front));
      if(!visible(buyer.x,buyer.y))continue;
      const x=buyer.x-31,y=buyer.y-51;
      label(x,y,b.k,'×'+front.order);
      if(front.order>cap||b.packed){
        const ready=Math.min(front.order,b.packed+b.stock);
        stockGauge(x,y+12,ready,front.order);
        text(`${ready}/${front.order}`,x,y+26,11,ink,snow);
      }
    }
  }
  state.plants.forEach((plant,i)=>{
    if(!plant)return;
    const p=project(plots[i]);
    if(!visible(p.x,p.y))return;
    text(`${plots[i].name} · ${plantStored(plant)}/${plantCap}`,p.x,p.y+plantGauge-32,13,ink,snow);
    label(p.x-39,p.y+plantGauge-12,plots[i].input,plant.input);
    label(p.x+39,p.y+plantGauge-12,plots[i].output,plant.output);
    stockGauge(p.x,p.y+plantGauge,plantStored(plant),plantCap);
    if(!warm(state,plots[i]))chillMark(plots[i]);
  });
  if(state.shop){
    const p=project(carShop);
    const trains=state.cars.length;
    let parked=0;
    for(const car of state.cars)if(!car.job)parked++;
    text(`Rail shop · ${trains} ${trains===1?'train':'trains'}${parked?` · ${parked} parked`:''} · Lv ${state.fleetLevel+1}`,p.x,p.y-100*buildingScale,13,ink,snow);
  }
  if(state.built)for(const site of wildSites){
    const p=project(site);
    if(!visible(p.x,p.y))continue;
    const post=site.post(state);
    if(!post){
      place(p.x,p.y,priceTile,'Outpost from',wildPrices.build[0],state.cash>=wildPrices.build[0],0,selected===site);
    }else{
      text(site.name,p.x,p.y-111,14,ink,snow);
      const cap=wildCap(post);
      if(post.kind===wildDepot){
        text(`Depot · ${wildSum(post.stock)} stored · ${post.sleds.length}/3 sleds`,p.x,p.y-92,12,ink,snow);
      }else{
        const kinds=wildGoods(post.kind);
        kinds.forEach((k,i)=>label(p.x+(kinds.length>1?i*78-39:0),p.y-88,k,`${post.stock[k]}/${cap}`));
      }
    }
  }
  drawGeoLabels();
  const next=land[state.built];
  if(next&&remaining(state).length){
    const p=project(next);
    box(p.x-74,p.y-102,148,29,'#243749',7,snow);
    text(`North ${state.built+1} · $${next.cost}`,p.x,p.y-87,13,'#ffdc84');
  }
  for(const t of tiles)if(visibleTile(t)){
    const p=project(t);
    if(!visible(p.x,p.y))continue;
    place(p.x,p.y,priceTile,t.materials?'Claim north':t.title,t.price,affordable(state,t),standing===t?hold/.85:0,selected===t||standing===t);
    if(t.materials)label(p.x,p.y-70,t.materials.material,`×${t.materials.need}`);
  }
  if(visible(h.x,h.y))place(h.x,h.y,drawActor,hero,-1);
  if(focusPoint&&!hero.work){const pos=project(focusPoint);marker(pos.x,pos.y-(focusPoint.queue||focusPoint.name?110*buildingScale:focusPoint.k===0?85:55))}
  drawEffects();c.restore();payments();
  drawSnowAndStick();
  const mapStart=meter?performance.now():0;
  camera.drawMap();
  meter?.time('map',mapStart);
}
function drawSnowAndStick(){
  if(!expedition&&activeFront(state)){
    const heavy=state.weather.severity===2;
    c.save();
    c.fillStyle=heavy?'#aec8db55':'#dbe8f433';c.fillRect(0,0,W,H);
    c.strokeStyle='#ffffff99';c.lineWidth=1.6;c.beginPath();
    for(let i=0;i<(heavy?90:45);i++){
      const x=(i*379+elapsed*(280+i%7*27))%(W+80)-80,y=(i*197+elapsed*87)%H;
      c.moveTo(x,y);c.lineTo(x+(heavy?54:22),y+8);
    }
    c.stroke();c.restore();
  }
  const sky=expedition?null:currentSky(state);
  if(sky)drawSeasonSky(sky);
  const flakes=sky?skyFlakes[sky.snow]:60;
  for(let i=0;i<flakes;i++)oval((i*137+Math.sin(elapsed+i)*14)%W,(i*313+elapsed*(14+i%23))%H,1+i%2,1+i%2,'#ffffffad');
  if(pointer){const {x,y,dx,dy}=pointer,d=Math.max(1,Math.hypot(dx,dy)/36);oval(x,y,49,49,'#24405a44',snow);oval(x+dx/d,y+dy/d,18,18,'#ffcb4e',ink)}
}
// Screen-space seasonal light: fog, midnight sun, aurora ribbons after dusk
// and diamond-dust glints. Plain fills only, nothing allocated per frame.
const skyFlakes=[16,60,95];
function drawSeasonSky(sky){
  c.save();
  if(sky.fog){c.fillStyle='#eef6f83d';c.fillRect(0,0,W,H)}
  if(sky.sun){c.fillStyle='#ffd36a14';c.fillRect(0,0,W,H)}
  if(sky.thaw){c.fillStyle='#bfe6f01a';c.fillRect(0,0,W,H)}
  const dark=1-daylight(state);
  if(sky.aurora&&dark>.05){
    c.lineCap='round';
    for(let band=0;band<3;band++){
      c.globalAlpha=dark*(.2-band*.04);
      c.strokeStyle=band===1?'#b08cf0':'#7af0c0';c.lineWidth=26-band*7;
      c.beginPath();
      for(let x=-40;x<=W+40;x+=40){
        const y=H*(.1+band*.05)+Math.sin(x*.006+elapsed*.35+band*1.7)*H*.04;
        if(x<0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.stroke();
    }
    c.globalAlpha=1;
  }
  if(sky.glint){
    c.strokeStyle='#ffffffd0';c.lineWidth=1.2;c.beginPath();
    for(let i=0;i<24;i++){
      const twinkle=Math.sin(elapsed*3+i*2.3);
      if(twinkle<.4)continue;
      const x=(i*211+elapsed*9)%W,y=(i*367)%H,r=2+twinkle*2;
      c.moveTo(x-r,y);c.lineTo(x+r,y);c.moveTo(x,y-r);c.lineTo(x,y+r);
    }
    c.stroke();
  }
  c.restore();
}
