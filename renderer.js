// The world is one ordered stream of instanced quads. Evergreen art and the
// bear gait live on the GPU; unique animated drawings share a scratch atlas.
// Neither the terrain nor the HUD needs to be uploaded as a viewport texture.
const worldRenderer=(()=>{
  const layer=document.createElement('canvas');
  const gl=layer.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,failIfMajorPerformanceCaveat:true});
  if(!gl)return null;
  // Let the browser composite independent GPU surfaces. Copying the entire
  // WebGL framebuffer back to a 2D canvas forces a sync on some drivers.
  const layered=CSS.supports('mix-blend-mode','plus-lighter');
  const floor=document.createElement('canvas'),shade=document.createElement('canvas'),glow=document.createElement('canvas');
  const floorCtx=layered?floor.getContext('2d',{alpha:false}):null;
  if(layered){
    for(const surface of [floor,layer,shade,glow]){
      surface.style.cssText='position:absolute;inset:0;pointer-events:none';
      surface.setAttribute('aria-hidden','true');
      canvas.before(surface);
    }
    shade.style.mixBlendMode='multiply';glow.style.mixBlendMode='plus-lighter';
  }
  function begin(){
    if(!layered)return ctx;
    const display=ready?'':'none';
    if(floor.style.display!==display)floor.style.display=layer.style.display=display;
    if(!ready){shade.style.display=glow.style.display='none';return ctx}
    if(floor.width!==canvas.width||floor.height!==canvas.height){
      floor.width=canvas.width;floor.height=canvas.height;
    }
    ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
    return floorCtx;
  }
  const vertex=`#version 300 es
    layout(location=0) in vec4 rect;
    layout(location=1) in vec4 texRect;
    layout(location=2) in vec2 style;
    uniform vec2 center, projection;
    out vec2 uv;
    flat out vec2 material;
    void main(){
      vec2 corner=vec2(gl_VertexID & 1,gl_VertexID >> 1);
      gl_Position=vec4((rect.xy-center+rect.zw*corner)*projection,0.,1.);
      uv=texRect.xy+texRect.zw*corner;
      material=style;
    }`;
  const fragment=`#version 300 es
    precision highp float;
    uniform sampler2D forest, actors, buildings, works, people, residents, walls;
    in vec2 uv;
    flat in vec2 material;
    out vec4 color;
    void main(){
      vec4 pixel;
      if(material.x==0.)pixel=texture(forest,uv);
      else if(material.x==1.)pixel=texture(actors,uv);
      else if(material.x==2.)pixel=texture(buildings,uv);
      else if(material.x==3.)pixel=texture(works,uv);
      else if(material.x==4.)pixel=texture(people,uv);
      else if(material.x==5.)pixel=texture(residents,uv);
      else pixel=texture(walls,uv);
      color=pixel*material.y;
    }`;
  const size=2048,stride=10;
  const sheet=document.createElement('canvas');
  sheet.width=size;sheet.height=512;
  const brush=sheet.getContext('2d');
  let program,center,projection,ready=false;
  let data=new Float32Array(1024*stride);
  const frames=new Map();
  // One persistent cell per building site: the depot, three plants,
  // three stalls, a rail shop and two fuel stores.
  const cell=448,buildingSize=2048,cache=[];
  const scratch=surface(224,224,112,164,2);
  // The southern district gets its own compact atlas on first visit.
  const worksCell=288,worksSize=7*worksCell;
  let worksBrush;
  function shader(type,source){
    const obj=gl.createShader(type);
    gl.shaderSource(obj,source);gl.compileShader(obj);
    gl.attachShader(program,obj);gl.deleteShader(obj);
  }
  function texture(unit,name){
    const tex=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program,name),unit);
    return tex;
  }
  // Bounded GPU pose pages. Keep the most recent frames and never overwrite
  // a sprite referenced by the current batch, even in an unusually busy town.
  const peoplePage={unit:4,name:'people',w:168,h:110,entries:new Map()};
  const residentPage={unit:5,name:'residents',w:84,h:80,entries:new Map()};
  let frameId=0,owner;
  function resetPage(page){
    page.entries.clear();
    page.density=0;
    texture(page.unit,page.name);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  }
  function init(){
    ready=false;
    if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<size)return;
    program=gl.createProgram();
    shader(gl.VERTEX_SHADER,vertex);shader(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      console.warn('WebGL unavailable; using Canvas 2D:',gl.getProgramInfoLog(program));return;
    }
    gl.useProgram(program);
    center=gl.getUniformLocation(program,'center');projection=gl.getUniformLocation(program,'projection');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<3;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2?2:4,gl.FLOAT,false,stride*4,i*16);
      gl.vertexAttribDivisor(i,1);
    }
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    function packer(width,height,unit){
      const atlas=document.createElement('canvas');atlas.width=width;atlas.height=height;
      const pen=atlas.getContext('2d');
      let x=0,y=0,line=0;
      function pack(sprite){
        const w=sprite.image.width,h=sprite.image.height;
        if(x+w+4>width){y+=line;x=0;line=0}
        if(y+h+4>height)throw new RangeError('Full sprite atlas');
        pen.drawImage(sprite.image,x+2,y+2);
        frames.set(sprite,{x:(x+2)/width,y:(y+2)/height,w:w/width,h:h/height,unit});
        x+=w+4;line=Math.max(line,h+4);
      }
      pack.upload=()=>{
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      };
      return pack;
    }
    texture(0,'forest');
    const pack=packer(size,size,0);
    for(let i=0;i<5;i++)pack(treeSprite(i));
    for(let i=0;i<gaitFrames;i++)pack(bearSprite(i));
    pack(lampSprite());pack(railSprite());
    pack.upload();
    // Every wall tier for each panel length, then the guard tower: 6 x 4 cells.
    texture(6,'walls');
    const walls=packer(1896,1342,6);
    for(let tier=0;tier<wallStyles.length;tier++)for(const len of [14,44,58,88])walls(fenceSprite(len,tier));
    walls(towerSprite());
    walls.upload();
    cache.length=0;
    resetPage(peoplePage);resetPage(residentPage);
    worksBrush=null;
    texture(3,'works');
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    texture(2,'buildings');
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,buildingSize,buildingSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    texture(1,'actors');
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,sheet.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    ready=true;
  }
  layer.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false});
  layer.addEventListener('webglcontextrestored',init);
  init();

  // Bounds relative to each drawing's ground origin, including smoke and tools.
  const sizes=new Map([
    [drawActor,[72,94,144,110]],[drawBuyer,[84,61,168,85]],
    [drawCabin,[64,132,128,176]],[drawResident,[42,66,84,80]],
    [drawLocomotive,[36,64,72,86]],[drawWagon,[28,38,56,54]],[polarBear,[41,60,82,74]],
    [wall,[49,88,98,120]],
    [paintFreightSled,[96,68,192,108]],
    [drawHearth,[86,172,172,215]],[fallingTree,[99,100,198,145]],
    [choppingTree,[62,96,124,114]],[signpost,[32,66,64,76]]
  ]);
  let count,x,y,rowHeight,usedWidth,usedHeight;
  function building(o,opacity){
    let slot,revision=0;
    if(o.fn===resourceDepot){
      slot=0;
      revision=state.depot.level*2+Number(state.depot.rail);
    }else if(o.fn===processingHouse){
      slot=o.arg<3?6+o.arg:32+o.arg-3;
      const p=state.plants[o.arg];
      revision=p.speed*2+Number(p.rail);
    }else if(o.fn===buildingSprite){
      slot=o.arg===carWorkshop?12:o.arg===industrialStall?44+marketLane[o.second]:9+o.second%3;
      revision=o.second??0;
    }else if(o.fn===paintOutpost){
      slot=16+o.second;revision=o.arg.kind;
    }else if(o.fn===fuelStore)slot=13+o.arg;
    else if(o.fn===drawCabin)slot=Math.min(3,o.arg);
    else if(o.fn===drawHearth){
      slot=4;revision=state.heat.level*2+Number(state.heat.seconds>0);
    }else return false;
    const south=slot>=16;
    if(south&&!worksBrush){
      worksBrush=surface(224,224,112,164,worksCell/224);
      gl.activeTexture(gl.TEXTURE3);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,worksSize,worksSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.activeTexture(gl.TEXTURE1);
    }
    const image=south?worksBrush:scratch,columns=south?7:4;
    const local=south?slot-16:slot,px=local%columns,py=Math.floor(local/columns);
    const entry=cache[slot]??={};
    if(entry.owner!==state||entry.revision!==revision||elapsed>=entry.until){
      const prev=c;c=image.brush;
      c.save();c.clearRect(-image.x,-image.y,image.width,image.height);
      try{o.fn(o.arg,o.second)}finally{c.restore();c=prev}
      gl.activeTexture(south?gl.TEXTURE3:gl.TEXTURE2);
      gl.texSubImage2D(gl.TEXTURE_2D,0,px*image.image.width,py*image.image.height,gl.RGBA,gl.UNSIGNED_BYTE,image.image);
      meter?.upload(image.image.width,image.image.height);
      gl.activeTexture(gl.TEXTURE1);
      const rate=slot===4?30:o.fn===processingHouse||slot===12?15:9;
      const offset=(slot*.37)%1;
      entry.until=(Math.floor(elapsed*rate-offset)+1+offset)/rate;
      entry.owner=state;entry.revision=revision;
    }
    // Cells keep full-size detail; the quad applies the world building scale.
    const uvSize=south?1/columns:cell/buildingSize,k=buildingScaleOf(o.fn);
    quad(o.x-image.x*k,o.y-image.y*k,image.width*k,image.height*k,px*uvSize,py*uvSize,uvSize,uvSize,south?3:2,opacity);
    if(o.fn===processingHouse)stockLayer(o,opacity,k);
    return true;
  }
  // The workshop and its piles have independent lifetimes. Repaint this
  // shallow strip only on inventory changes, not on every animation frame.
  const pileStrip=surface(164,60,82,36,2);
  function stockLayer(o,opacity,k){
    const i=o.arg,p=state.plants[i];
    if(!p.input&&!p.output)return;
    const revision=p.input*32+p.output,entry=cache[64+i]??={};
    const x=i%5*332,y=4*cell+Math.floor(i/5)*124;
    if(entry.owner!==state||entry.revision!==revision){
      paintSurface(pileStrip,workshopStock,i);
      gl.activeTexture(gl.TEXTURE2);
      gl.texSubImage2D(gl.TEXTURE_2D,0,x+2,y+2,gl.RGBA,gl.UNSIGNED_BYTE,pileStrip.image);
      meter?.upload(pileStrip.image.width,pileStrip.image.height);
      gl.activeTexture(gl.TEXTURE1);
      entry.owner=state;entry.revision=revision;
    }
    quad(o.x-pileStrip.x*k,o.y-pileStrip.y*k,pileStrip.width*k,pileStrip.height*k,(x+2)/buildingSize,(y+2)/buildingSize,pileStrip.image.width/buildingSize,pileStrip.image.height/buildingSize,2,opacity);
  }
  function quad(left,top,w,h,u,v,du,dv,dynamic,alpha){
    const i=count++*stride;
    data[i]=left;data[i+1]=top;data[i+2]=w;data[i+3]=h;
    data[i+4]=u;data[i+5]=v;data[i+6]=du;data[i+7]=dv;
    data[i+8]=dynamic;data[i+9]=alpha;
  }
  function flush(){
    if(!count)return;
    if(usedHeight){
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,usedWidth,usedHeight,gl.RGBA,gl.UNSIGNED_BYTE,sheet);
      meter?.upload(usedWidth,usedHeight);
      brush.clearRect(0,0,usedWidth,usedHeight);
      usedWidth=usedHeight=0;
    }
    gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*stride);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
    meter?.batch(count);
    count=x=y=rowHeight=0;
  }
  const brushes=new Map();
  function configurePage(page,density){
    if(page.density===density)return;
    page.density=density;
    page.pitchX=page.w*density+4;page.pitchY=page.h*density+4;
    page.columns=Math.floor(size/page.pitchX);
    page.capacity=page.columns*Math.floor(size/page.pitchY);
    page.entries.clear();brushes.clear();
  }
  function pose(o,opacity){
    const a=o.arg,fn=o.fn;
    if(fn===signpost)return paged(residentPage,`sign:${a.axis}:${a.label}`,o,opacity);
    if(fn===drawLocomotive||fn===drawWagon){
      // Wheels and chuffs loop over one wheel turn; a waiting engine breathes
      // steam on the idle cycle and a standing wagon has a single frame.
      const moving=!!a.moving,engine=fn===drawLocomotive;
      const phase=moving?Math.floor(elapsed*11*16/(2*Math.PI))%16:engine?Math.floor(elapsed*10)%24:0;
      const key=engine?`e:${o.second}:${trainCode(a)}:${moving}:${phase}`:
        `g:${o.second}:${trainCode(a)}:${wagonFill(a)&&a.cargo}:${wagonFill(a)}:${moving}:${phase}`;
      return paged(peoplePage,key,o,opacity);
    }
    if(fn!==drawResident&&fn!==drawBuyer&&fn!==drawActor)return false;
    // Unique tool strokes and handoffs keep the full display frame rate.
    if(a.work||a.serving||a.arriving)return false;
    const page=fn===drawResident?residentPage:peoplePage;
    const moving=!!a.moving,face=a.face<0?-1:1;
    // Walking poses repeat with the original 10.5 rad/s gait. The idle
    // cycle follows breathing; the sprite's world position is never rounded.
    const phase=moving?Math.floor(elapsed*10.5*16/(2*Math.PI))%16:Math.floor(elapsed*10)%24;
    let key;
    if(fn===drawBuyer){
      key=`b:${a.type}:${a.role}:${a.cargo??-1}:${a.order===50}`;
    }else if(fn===drawResident){
      key=`r:${a.resident}`;
    }else{
      key=`w:${o.second}:${a.resident}:${a.cargo}:${a.load}:${a.extra?.[10]||0}`;
    }
    key+=`:${face}:${moving}:${phase}`;
    return paged(page,key,o,opacity);
  }
  function paged(page,key,o,opacity){
    const a=o.arg,fn=o.fn,entries=page.entries,d=page.density;
    let entry=entries.get(key);
    const [ox,oy,w,h]=sizes.get(fn);
    if(!entry){
      let slot=entries.size;
      if(slot===page.capacity){
        const oldest=entries.keys().next().value;
        const previous=entries.get(oldest);
        if(previous.frame===frameId)return false;
        slot=previous.slot;entries.delete(oldest);
      }
      entry={slot,u:(slot%page.columns*page.pitchX+2)/size,v:(Math.floor(slot/page.columns)*page.pitchY+2)/size};
      let image=brushes.get(fn);
      if(!image){
        const pad=2/d;
        image=surface(w+2*pad,h+2*pad,ox+pad,oy+pad,d);
        brushes.set(fn,image);
      }
      const prev=c;c=image.brush;
      c.save();c.clearRect(-image.x,-image.y,image.width,image.height);
      try{fn(a,o.second)}finally{c.restore();c=prev}
      gl.activeTexture(gl.TEXTURE0+page.unit);
      gl.texSubImage2D(gl.TEXTURE_2D,0,entry.u*size-2,entry.v*size-2,gl.RGBA,gl.UNSIGNED_BYTE,image.image);
      meter?.upload(image.image.width,image.image.height);
      gl.activeTexture(gl.TEXTURE1);
    }else entries.delete(key);
    entry.frame=frameId;
    entries.set(key,entry);
    quad(o.x-ox,o.y-oy,w,h,entry.u,entry.v,w*d/size,h*d/size,page.unit,opacity);
    return true;
  }
  function dynamic(o,opacity,density){
    const [ox,oy,w,h]=sizes.get(o.fn);
    density=Math.min(density,(sheet.height-4)/h);
    const width=Math.ceil(w*density),height=Math.ceil(h*density);
    if(x+width+4>size){x=0;y+=rowHeight;rowHeight=0}
    if(y+height+4>sheet.height)flush();
    const left=x+2,top=y+2;
    usedWidth=Math.max(usedWidth,x+width+4);
    usedHeight=Math.max(usedHeight,y+height+4);
    brush.save();
    brush.setTransform(density,0,0,density,left+ox*density,top+oy*density);
    o.fn(o.arg,o.second);
    brush.restore();
    quad(o.x-ox,o.y-oy,w,h,left/size,top/sheet.height,w*density/size,h*density/sheet.height,1,opacity);
    x+=width+4;rowHeight=Math.max(rowHeight,height+4);
  }
  function draw(entries,player){
    if(!ready)return false;
    frameId++;
    if(owner!==state){owner=state;peoplePage.entries.clear();residentPage.entries.clear()}
    if(layer.width!==canvas.width||layer.height!==canvas.height){
      layer.width=canvas.width;layer.height=canvas.height;
    }
    gl.viewport(0,0,layer.width,layer.height);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(center,cx,cy);gl.uniform2f(projection,2*scale/W,-2*scale/H);
    const needed=(entries.length+plots.length)*stride;
    if(data.length<needed){
      data=new Float32Array(needed*2);
      gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    }
    const density=Math.min(3,Math.max(1,scale*ratio));
    const tier=Math.ceil(density);
    configurePage(peoplePage,tier);configurePage(residentPage,tier);
    count=x=y=rowHeight=usedWidth=usedHeight=0;
    const main=c;c=brush;brush.lineJoin=brush.lineCap='round';
    try{
      for(const o of entries){
        const a=o.arg;
        let sprite,flip=false;
        if(o.fn===pine)sprite=trees[a];
        else if(o.fn===lampPost)sprite=lampArt;
        else if(o.fn===railFence){sprite=railArt;flip=a.axis==='y'}
        else if(o.fn===polarBear&&!a.engaged){sprite=bearFrames[gait(a)];flip=a.face<0}
        else if(o.fn===wall&&!a.open&&!openGate(a)){
          sprite=fenceSprite(a.dx||a.dy,wallTier(a));flip=!a.dx;
        }
        const uv=sprite&&frames.get(sprite);
        if(!uv){
          const opacity=sceneOpacity(o,player);
          if(!building(o,opacity)&&!pose(o,opacity))dynamic(o,opacity,density);
          continue;
        }
        const k=o.fn===pine&&o.second!==undefined?o.second:1;
        quad(o.x+(flip?sprite.x:-sprite.x)*k,o.y-sprite.y*k,flip?-sprite.width:sprite.width*k,sprite.height*k,uv.x,uv.y,uv.w,uv.h,uv.unit,1);
        if(o.fn===wall&&guardTower(a)){
          const t=towerArt,tv=frames.get(t);
          quad(o.x-t.x,o.y-t.y,t.width,t.height,tv.x,tv.y,tv.w,tv.h,6,1);
        }
      }
      flush();
    }finally{c=main}
    if(!layered){main.save();main.setTransform(1,0,0,1,0,0);main.drawImage(layer,0,0);main.restore()}
    return true;
  }
  return {draw,begin,lights:layered?{shade,glow}:null,get active(){return ready}};
})();
