// The original valley has append-only slot numbers. Beyond it, a resource's
// slot comes from its chunk and cell, never the order in which we visited it.
const frontierSpan=384,firstOuterSlot=4096,slotsPerChunk=80;
const outerChunks=new Map(),worldChunks=new Map(),chunkSpan=256;
const worldIso=Math.sqrt(3)/2;
const mappedTrees=[],forestChanges=new WeakMap();
function forestChanged(s,slot){forestChanges.get(s)?.add(slot)}
function indexWorldHome(home){
  if(home.k===2||home.trail)return;
  if(home.k===0)mappedTrees.push(home);
  const x=(home.x-home.y)*worldIso,y=(home.x+home.y)/2;
  addToCell(worldChunks,gridKey(Math.floor(x/chunkSpan),Math.floor(y/chunkSpan)),home);
}
for(const home of nodes)indexWorldHome(home);
function outerChunk(col,row){
  const key=gridKey(col,row),cached=outerChunks.get(key);
  if(cached)return cached;
  const chunk=[];
  outerChunks.set(key,chunk);
  const left=col*frontierSpan,top=row*frontierSpan;
  if(left>=valley.west&&left+frontierSpan<=valley.east&&top>=valley.north&&top+frontierSpan<=valley.south)return chunk;
  const base=firstOuterSlot+((row+8)*16+col+8)*slotsPerChunk;
  let seed=Math.imul(base+513,0x9e3779b1)>>>0;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  function placeHome(x,y,k,cell){
    if(x<bounds.west+24||x>bounds.east-24||y<bounds.north+24||y>bounds.south-24)return;
    if(x>valley.west-42&&x<valley.east+42&&y>valley.north-42&&y<valley.south+42)return;
    if(wildSites.some(site=>(site.x-x)**2+(site.y-y)**2<92**2))return;
    // Woods and dens keep off water, ice and rock, and out from behind peaks.
    if(!geoClear(x,y,k?90:28))return;
    const home={x,y,k,slot:base+cell};
    chunk[cell]=home;
    const size=k?160:64;
    addToCell(k?bearCells:treeCells,gridKey(Math.floor(x/size),Math.floor(y/size)),home);
    indexWorldHome(home);
  }
  // One roaming den in a clearing, with a meandering open route between woods.
  const denX=left+122+random()*140,denY=top+122+random()*140;
  const pack=3+Math.floor(random()*4),density=.45+random()*.47;
  for(let i=0;i<pack;i++){
    const angle=i*2*Math.PI/pack;
    placeHome(denX+Math.cos(angle)*60,denY+Math.sin(angle)*60,1,64+i);
  }
  for(const site of wildSites)if(site.remote&&!site.lake){
    for(let i=0;i<4;i++){
      const x=site.x+130+i%2*48,y=site.y+64+Math.floor(i/2)*48;
      if(x>=left&&x<left+frontierSpan&&y>=top&&y<top+frontierSpan)placeHome(x,y,1,70+i);
    }
  }
  for(let i=0;i<64;i++){
    const x=left+(i%8)*48+15+random()*18,y=top+Math.floor(i/8)*48+15+random()*18;
    if(random()>density||(x-denX)**2+(y-denY)**2<126**2)continue;
    if(wildSites.some(s=>s.remote&&!s.lake&&(x-s.x-154)**2+(y-s.y-88)**2<100**2))continue;
    if(Math.abs(Math.sin(x/254+Math.sin(y/178)*.4))<.13)continue;
    placeHome(x,y,0,i);
  }
  return chunk;
}
function outerHome(slot){
  const index=slot-firstOuterSlot,chunk=Math.floor(index/slotsPerChunk);
  return outerChunk(chunk%16-8,Math.floor(chunk/16)-8)[index%slotsPerChunk];
}
function prepareArea(x,y,r){
  if(x-r>=valley.west&&x+r<=valley.east&&y-r>=valley.north&&y+r<=valley.south)return;
  const x1=Math.min(7,Math.floor((x+r)/frontierSpan)),y1=Math.min(7,Math.floor((y+r)/frontierSpan));
  for(let i=Math.max(-8,Math.floor((x-r)/frontierSpan));i<=x1;i++){
    for(let j=Math.max(-8,Math.floor((y-r)/frontierSpan));j<=y1;j++)outerChunk(i,j);
  }
}
// Cull by the projected diamond, including patrol movement at the edge of the screen.
function prepareView(x,y,rx,ry){
  const reach=rx/(2*worldIso)+ry;
  const u=y+x/(2*worldIso),v=y-x/(2*worldIso);
  const x1=Math.min(7,Math.floor((u+reach)/frontierSpan)),y1=Math.min(7,Math.floor((v+reach)/frontierSpan));
  for(let i=Math.max(-8,Math.floor((u-reach)/frontierSpan));i<=x1;i++){
    for(let j=Math.max(-8,Math.floor((v-reach)/frontierSpan));j<=y1;j++){
      if(Math.abs((i-j)*frontierSpan*worldIso-x)>rx+frontierSpan*worldIso||Math.abs((i+j+1)*frontierSpan/2-y)>ry+frontierSpan/2)continue;
      outerChunk(i,j);
    }
  }
}

// Keep the fast indexed runtime representation. Persist only altered slots and
// interactive bear poses. Merely panning over a den never changes the save.
function compactTimers(){
  const changes=[];
  for(const key of Object.keys(this)){
    const slot=Number(key),value=this[slot];
    if(value&&!(value===-1&&nodes[slot]?.trail))changes.push(slot,value);
  }
  return {changes};
}
function compactBears(){
  const saved={};
  for(const key of Object.keys(this)){
    const b=this[key];
    if(b.at===undefined)continue;
    const p=b.rest??b;
    saved[key]={x:p.x,y:p.y,phase:p.phase,at:b.at,face:p.face};
  }
  return saved;
}
function restoreWorld(s){
  const changes=s.timers.changes;
  if(changes){
    s.timers=Array(nodes.length).fill(0);
    for(const n of paths)s.timers[n.slot]=-1;
    for(let i=0;i<changes.length;i+=2)s.timers[changes[i]]=changes[i+1];
  }
  s.patrolTime??=0;
  s.bears??={};
  for(const key of Object.keys(s.bears)){
    const b=s.bears[key];
    if(changes)s.bears[key]={...worldNode(Number(key)),...b};
    else if(b.at===undefined&&!s.timers[key]&&!s.bears.toJSON)b.at=s.patrolTime;
  }
  for(const n of byKind[1])s.bears[n.slot]??={...n,phase:n.slot*2.4,face:1};
  Object.defineProperty(s.timers,'toJSON',{value:compactTimers,configurable:true});
  Object.defineProperty(s.bears,'toJSON',{value:compactBears,configurable:true});
}
