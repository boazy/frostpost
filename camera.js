// Camera: smooth clamped zoom, free pan, touch gestures and the minimap in #viewfinder.
// game.js/art.js drive it through update(dt), drawMap(), follow(), cancel() and reset().
const camera=(()=>{
  const ZOOM_MIN=Math.log(.5),ZOOM_MAX=Math.log(2.25),TAP=9;
  const HELP='Camera · Mouse wheel or pinch: zoom · + / −: zoom · 0: reset zoom · '+
    'Right/middle-drag, Shift+drag or two fingers: pan · Home: recenter on you · '+
    'Click or drag the minimap to look around; tap your marker to recenter';
  const clampZoom=z=>Math.min(ZOOM_MAX,Math.max(ZOOM_MIN,z));
  const edge=[[bounds.west,bounds.north],[bounds.east,bounds.north],[bounds.east,bounds.south],[bounds.west,bounds.south]]
    .map(([x,y])=>project({x,y}));
  const minX=Math.min(...edge.map(p=>p.x)),maxX=Math.max(...edge.map(p=>p.x));
  const minY=Math.min(...edge.map(p=>p.y)),maxY=Math.max(...edge.map(p=>p.y));
  const spanX=maxX-minX,spanY=maxY-minY,aspect=spanX/spanY;

  // Zoom is the log of the multiplier applied to baseScale.
  let zoom=0,zoomTarget=0,free=false,fx=0,fy=0,ox=0,oy=0,anchor=null;
  const active=new Map();
  let pan=null,pinch=null,engaged=false,held=null,trackpadUntil=0,gestureScale=1;

  function heroView(){const h=project(expedition?.player??renderPosition(clock,hero));return {x:h.x,y:h.y-20}}
  function clampView(x,y){
    const w=unproject(x,y);
    if(expedition)return project({x:Math.max(-340,Math.min(820,w.x)),y:Math.max(-320,Math.min(320,w.y))});
    return project({x:Math.min(bounds.east,Math.max(bounds.west,w.x)),y:Math.min(bounds.south,Math.max(bounds.north,w.y))});
  }
  const worldAt=(sx,sy)=>({x:cx+(sx-W/2)/scale,y:cy+(sy-H/2)/scale});
  function lookAt(x,y,now){
    const p=clampView(x,y);
    free=true;anchor=null;fx=p.x;fy=p.y;
    if(now){cx=fx;cy=fy}
  }
  function zoomBy(factor,sx,sy){
    zoomTarget=clampZoom(zoomTarget+Math.log(factor));
    // Following keeps the hero centred; a free view zooms toward the cursor.
    if(free&&sx!==undefined){const p=worldAt(sx,sy);anchor={sx,sy,x:p.x,y:p.y}}
  }
  function follow(){
    if(free){const t=heroView();ox=cx-t.x;oy=cy-t.y;free=false}
    anchor=null;pan=null;
    if(!pinch)canvas.style.cursor='';
  }
  function recenter(){
    if(free)follow();
    else zoomTarget=0;
  }
  function cancel(){
    active.clear();pan=pinch=held=mapDrag=null;engaged=false;
    canvas.style.cursor='';
  }
  function reset(){
    cancel();zoom=zoomTarget=0;free=false;ox=oy=0;anchor=null;terrainAt=-Infinity;
  }

  // Main canvas gestures: one pointer walks (tap or joystick), pan buttons or two fingers move the view.
  function startPan(id){
    const P=active.get(id),p=worldAt(P.x,P.y);
    pan={id,sx:P.x,sy:P.y,x:p.x,y:p.y,moved:false};
  }
  function movePan(P){
    if(!pan.moved&&Math.hypot(P.x-pan.sx,P.y-pan.sy)<4)return;
    pan.moved=true;
    lookAt(pan.x-(P.x-W/2)/scale,pan.y-(P.y-H/2)/scale,true);
  }
  function startPinch(time){
    const [a,b]=active.keys(),A=active.get(a),B=active.get(b);
    // A second finger right after the first is a pinch, not a stop order.
    if(pointer&&!engaged&&held&&time-held.time<400){destination=held.destination;selected=held.selected}
    pointer=null;pan=null;held=null;anchor=null;zoomTarget=zoom;
    const mx=(A.x+B.x)/2,my=(A.y+B.y)/2,p=worldAt(mx,my);
    pinch={a,b,d0:Math.max(12,Math.hypot(A.x-B.x,A.y-B.y)),z0:zoom,mx,my,x:p.x,y:p.y,follow:!free};
  }
  function movePinch(){
    const A=active.get(pinch.a),B=active.get(pinch.b);
    const mx=(A.x+B.x)/2,my=(A.y+B.y)/2;
    zoom=zoomTarget=clampZoom(pinch.z0+Math.log(Math.max(12,Math.hypot(A.x-B.x,A.y-B.y))/pinch.d0));
    scale=baseScale*Math.exp(zoom);
    if(pinch.follow){
      if(Math.hypot(mx-pinch.mx,my-pinch.my)<14)return;
      const p=worldAt(mx,my);
      pinch.follow=false;pinch.x=p.x;pinch.y=p.y;
    }
    lookAt(pinch.x-(mx-W/2)/scale,pinch.y-(my-H/2)/scale,true);
  }
  function lift(e,tap){
    const id=e.pointerId;
    if(!active.delete(id))return;
    if(pointer?.id===id){
      const p=pointer;pointer=null;held=null;
      if(tap&&Math.hypot(p.dx,p.dy)<TAP){
        if(expedition)expedition.tap?.(worldAt(e.clientX,e.clientY));
        else go(pick(e.clientX,e.clientY));
      }
    }else if(pinch&&(pinch.a===id||pinch.b===id)){
      const rest=pinch.a===id?pinch.b:pinch.a;
      pinch=null;
      if(active.has(rest))startPan(rest);
    }else if(pan?.id===id)pan=null;
    if(!pan&&!pinch)canvas.style.cursor='';
  }
  canvas.addEventListener('pointerdown',e=>{
    if(expedition?.journey)return;
    canvas.focus({preventScroll:true});
    const mouse=e.pointerType==='mouse';
    const panButton=mouse&&(e.button===1||e.button===2||e.button===0&&e.shiftKey);
    if(!panButton&&e.button!==0||mouse&&active.size||active.size>=2)return;
    try{canvas.setPointerCapture(e.pointerId)}catch{}
    active.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(panButton){
      e.preventDefault();startPan(e.pointerId);canvas.style.cursor='grabbing';
    }else if(active.size===1){
      held={destination,selected,time:e.timeStamp};engaged=false;
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
      destination=selected=null;
    }else startPinch(e.timeStamp);
  });
  canvas.addEventListener('pointermove',e=>{
    const id=e.pointerId,P=active.get(id);
    if(!P)return;
    P.x=e.clientX;P.y=e.clientY;
    if(pointer?.id===id){
      pointer.dx=P.x-pointer.x;pointer.dy=P.y-pointer.y;
      if(!engaged&&Math.hypot(pointer.dx,pointer.dy)>TAP){engaged=true;held=null;follow()}
    }else if(pinch&&(pinch.a===id||pinch.b===id))movePinch();
    else if(pan?.id===id)movePan(P);
  });
  canvas.addEventListener('pointerup',e=>lift(e,true));
  canvas.addEventListener('pointercancel',e=>lift(e,false));
  canvas.addEventListener('lostpointercapture',e=>lift(e,false));
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()});
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    if(modal.open)return;
    const unit=e.deltaMode===1?18:e.deltaMode===2?H:1;
    let dx=e.deltaX*unit,dy=e.deltaY*unit;
    if(e.ctrlKey||e.metaKey){
      // Trackpad pinch arrives as ctrl+wheel.
      zoomBy(Math.exp(-Math.max(-60,Math.min(60,dy))*.01),e.clientX,e.clientY);
      return;
    }
    if(e.shiftKey){lookAt(cx+(dx||dy)/scale,cy,true);return}
    // Mouse wheels step in lines or whole notches; trackpads scroll in fine pixels, often diagonally.
    if(e.deltaMode||!dx&&Number.isInteger(dy)&&Math.abs(dy)>=50)trackpadUntil=0;
    else if(dx||!Number.isInteger(dy))trackpadUntil=e.timeStamp+800;
    if(e.timeStamp<trackpadUntil){trackpadUntil=e.timeStamp+800;lookAt(cx+dx/scale,cy+dy/scale,true)}
    else zoomBy(Math.exp(-Math.max(-150,Math.min(150,dy))*.0022),e.clientX,e.clientY);
  },{passive:false});
  // Safari trackpad pinch; touch pinches are handled by the pointer code above.
  canvas.addEventListener('gesturestart',e=>{e.preventDefault();gestureScale=1});
  canvas.addEventListener('gesturechange',e=>{
    e.preventDefault();
    if(active.size||modal.open)return;
    zoomBy(e.scale/gestureScale,e.clientX,e.clientY);gestureScale=e.scale;
  });
  // Keep iOS from zooming the page when a pinch starts on the HUD.
  document.addEventListener('gesturestart',e=>e.preventDefault());
  addEventListener('keydown',e=>{
    if(modal.open||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement)return;
    const k=e.key;
    if(k==='+'||k==='='||e.code==='NumpadAdd')zoomBy(1.25);
    else if(k==='-'||k==='_'||e.code==='NumpadSubtract')zoomBy(.8);
    else if(k==='0'||e.code==='Numpad0')zoomTarget=0;
    else if(k==='Home')recenter();
    else return;
    e.preventDefault();
  });

  // Viewfinder: minimap plus touch-sized camera buttons.
  const root=document.getElementById('viewfinder');
  const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  root.setAttribute('role','group');root.setAttribute('aria-label','Camera and minimap');
  root.innerHTML=`<canvas class="vf-map" role="img" aria-label="Minimap. ${HELP}" title="${HELP}"></canvas>`+
    `<div class="vf-tools">`+
    `<button type="button" class="vf-out" aria-label="Zoom out" title="Zoom out (− key, wheel or pinch)">${icon('<path d="M5 12h14"/>')}</button>`+
    `<button type="button" class="vf-in" aria-label="Zoom in" title="Zoom in (+ key, wheel or pinch)">${icon('<path d="M5 12h14M12 5v14"/>')}</button>`+
    `<button type="button" class="vf-home" aria-label="Recenter on you" aria-pressed="false" title="Recenter on you (Home) · press again to reset zoom (0)">${icon('<circle cx="12" cy="12" r="6.5"/><path d="M12 2v4.5M12 17.5V22M2 12h4.5M17.5 12H22"/><circle cx="12" cy="12" r="1.6" class="vf-dot"/>')}</button>`+
    `<button type="button" class="vf-toggle" aria-label="Minimap" aria-expanded="true" title="Show or hide the minimap">${icon('<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>')}</button>`+
    `</div>`;
  const map=root.querySelector('.vf-map'),mapCtx=map.getContext('2d');
  const terrain=document.createElement('canvas'),terrainCtx=terrain.getContext('2d');
  const forest=document.createElement('canvas'),forestCtx=forest.getContext('2d');
  let dotCounts,treePixels,treeOwner,treeCursor=0;
  const dirtyTrees=new Set();
  const homeButton=root.querySelector('.vf-home'),toggleButton=root.querySelector('.vf-toggle');
  const prefKey='frostpost-viewfinder';
  let collapsed=false;
  try{collapsed=localStorage.getItem(prefKey)==='hidden'}catch{}
  let room=true,mapShown=false,mapW=0,mapH=0,mr=0,ms=1,offX=0,offY=0,terrainAt=-Infinity,shownFree=null,mapDrag=null;

  const refocus=()=>canvas.focus({preventScroll:true});
  root.querySelector('.vf-in').onclick=()=>{zoomBy(1.3);refocus()};
  root.querySelector('.vf-out').onclick=()=>{zoomBy(1/1.3);refocus()};
  homeButton.onclick=()=>{recenter();refocus()};
  toggleButton.onclick=()=>{
    collapsed=!collapsed;
    try{localStorage.setItem(prefKey,collapsed?'hidden':'shown')}catch{}
    showMap();refocus();
  };
  function showMap(){
    mapShown=room&&!collapsed;
    map.hidden=!mapShown;toggleButton.hidden=!room;
    toggleButton.setAttribute('aria-expanded',String(mapShown));
  }
  function sizeMap(w,h){
    if(w===mapW&&h===mapH&&mr===ratio)return;
    mapW=w;mapH=h;mr=ratio;
    map.style.width=w+'px';map.style.height=h+'px';
    map.width=terrain.width=forest.width=Math.round(w*mr);map.height=terrain.height=forest.height=Math.round(h*mr);
    treeOwner=null;
    const pad=5*mr;
    ms=Math.min((map.width-2*pad)/spanX,(map.height-2*pad)/spanY);
    offX=(map.width-spanX*ms)/2-minX*ms;offY=(map.height-spanY*ms)/2-minY*ms;
    terrainAt=-Infinity;
  }
  // Sit below the balance column and above the footer and its tip line.
  const column=document.getElementById('money')?.parentElement,footer=document.querySelector('footer');
  function layout(){
    const vh=canvas.clientHeight||innerHeight,vw=canvas.clientWidth||innerWidth;
    const top=Math.round((column?column.getBoundingClientRect().bottom:12)+10);
    const bottom=(footer?footer.getBoundingClientRect().top:vh)-48;
    const avail=bottom-top;
    let w=Math.round(Math.min(228,Math.max(140,vw<600?vw*.42:vw*.2))),h=Math.round(w/aspect);
    room=true;
    if(h+58>avail){h=Math.floor(avail-58);w=Math.floor(h*aspect);room=w>=104}
    root.style.top=Math.max(8,Math.min(top,vh-52))+'px';
    if(room)sizeMap(w,h);
    showMap();
  }
  layout();
  addEventListener('resize',layout);
  if(window.ResizeObserver){
    const watch=new ResizeObserver(layout);
    if(column)watch.observe(column);
    if(footer)watch.observe(footer);
  }

  const toMap=o=>{const p=project(o);return {x:offX+p.x*ms,y:offY+p.y*ms}};
  // Bitmap pixel under a client point; the canvas border sits outside its content box.
  function mapPixel(e){
    const r=map.getBoundingClientRect();
    return {x:(e.clientX-r.left-map.clientLeft)*mr,y:(e.clientY-r.top-map.clientTop)*mr};
  }
  function mapLook(e){
    const p=mapPixel(e);
    lookAt((p.x-offX)/ms,(p.y-offY)/ms,false);
  }
  map.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();
    try{map.setPointerCapture(e.pointerId)}catch{}
    const p=mapPixel(e),h=toMap(hero);
    const onHero=Math.hypot(p.x-h.x,p.y-h.y)<16*mr;
    mapDrag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,onHero};
    if(!onHero)mapLook(e);
  });
  map.addEventListener('pointermove',e=>{
    if(mapDrag?.id!==e.pointerId)return;
    if(!mapDrag.moved&&Math.hypot(e.clientX-mapDrag.x,e.clientY-mapDrag.y)<5)return;
    mapDrag.moved=true;mapLook(e);
  });
  map.addEventListener('pointerup',e=>{
    if(mapDrag?.id!==e.pointerId)return;
    if(mapDrag.onHero&&!mapDrag.moved)follow();
    mapDrag=null;refocus();
  });
  map.addEventListener('pointercancel',()=>mapDrag=null);
  map.addEventListener('contextmenu',e=>e.preventDefault());

  function ellipse(g,o,r){
    const p=toMap(o);
    g.beginPath();g.ellipse(p.x,p.y,r*Math.SQRT2*iso*ms,r/Math.SQRT2*ms,0,0,Math.PI*2);
  }
  function outline(g,points){
    g.beginPath();
    points.forEach((o,i)=>{const p=toMap(o);i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y)});
    g.closePath();
  }
  function diamond(g,p,r,fill){
    g.beginPath();g.moveTo(p.x,p.y-r);g.lineTo(p.x+r*1.4,p.y);g.lineTo(p.x,p.y+r);g.lineTo(p.x-r*1.4,p.y);g.closePath();
    g.fillStyle=fill;g.fill();g.stroke();
  }
  function paintTerrain(){
    const g=terrainCtx;
    g.fillStyle='#6d8ca4';g.fillRect(0,0,terrain.width,terrain.height);
    g.beginPath();edge.forEach((p,i)=>i?g.lineTo(offX+p.x*ms,offY+p.y*ms):g.moveTo(offX+p.x*ms,offY+p.y*ms));g.closePath();
    g.fillStyle='#e6f3fa';g.fill();g.strokeStyle='#a7c4d6';g.lineWidth=mr;g.stroke();
    g.strokeStyle='#d2e3ee';g.lineWidth=Math.max(mr,44*ms);g.lineCap='round';
    for(const [x,y,u,v] of trails){
      const a=toMap({x,y}),b=toMap({x:u,y:v});
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
    }
    g.fillStyle='#8cc3e2';
    for(const p of ponds){ellipse(g,p,96);g.fill()}
    geoMinimap(g,toMap,ms);
  }
  // The minimap is a density raster, not a second pass over the forest.
  // Several trees can share a pixel, so cutting one must not erase its neighbors.
  function updateTree(n){
    const slot=n.slot,old=treePixels.get(slot);
    if(state.timers[slot]){
      if(old!==undefined){
        if(--dotCounts[old]===0)forestCtx.clearRect(old%map.width,Math.floor(old/map.width),1,1);
        treePixels.delete(slot);
      }
    }else if(old===undefined){
      const p=toMap(n),x=Math.floor(p.x),y=Math.floor(p.y),pixel=y*map.width+x;
      if(dotCounts[pixel]++===0)forestCtx.fillRect(x,y,1,1);
      treePixels.set(slot,pixel);
    }
  }
  function updateForest(){
    if(treeOwner!==state){
      treeOwner=state;treeCursor=0;dirtyTrees.clear();forestChanges.set(state,dirtyTrees);
      dotCounts=new Uint16Array(map.width*map.height);treePixels=new Map();
      forestCtx.clearRect(0,0,map.width,map.height);forestCtx.fillStyle='#467a66';
    }
    while(treeCursor<mappedTrees.length)updateTree(mappedTrees[treeCursor++]);
    for(const slot of dirtyTrees)updateTree(worldNode(slot));
    dirtyTrees.clear();
  }
  function buildingColor(b){
    if(b instanceof ForestLot)return b.post(state)?'#2f8354':'#ffd35c';
    if(b.cabin!==undefined)return '#23876e';
    if(b===depot)return '#4f87b8';
    if(b.plant!==undefined)return '#9a5f36';
    if(b===carShop)return '#c2463a';
    if(b.queue)return '#e8a72c';
    return '#7b6a58';
  }
  let mapAt=-Infinity;
  function drawMap(){
    if(free!==shownFree){
      shownFree=free;homeButton.classList.toggle('vf-free',free);homeButton.setAttribute('aria-pressed',String(free));
    }
    if(!mapShown||!mapW)return;
    const now=performance.now(),g=mapCtx;
    if(now-mapAt<200&&terrainAt!==-Infinity)return;
    mapAt=now;
    if(terrainAt===-Infinity){paintTerrain();terrainAt=now}
    updateForest();
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.setLineDash([]);
    g.drawImage(terrain,0,0);
    g.drawImage(forest,0,0);
    const dark=1-daylight(state);
    if(dark>.01){g.fillStyle=`rgba(14,28,66,${dark*.38})`;g.fillRect(0,0,map.width,map.height)}
    const top=north(state);
    for(const {x,y,w,h} of expansionLots(state)){
      outline(g,[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]);
      g.fillStyle='#fee7853a';g.fill();g.setLineDash([3*mr,2*mr]);g.strokeStyle='#b8862c';g.lineWidth=mr;g.stroke();g.setLineDash([]);
    }
    const bottom=south(state),left=west(state),right=east(state);
    outline(g,[{x:left,y:top},{x:right,y:top},{x:right,y:bottom},{x:left,y:bottom}]);
    g.fillStyle='#dccdaedd';g.fill();g.strokeStyle='#5b4330';g.lineWidth=1.4*mr;g.stroke();
    mapStreets(g,toMap,mr);
    mapRails(g,toMap,mr);
    const heat=heatRadius(state);
    if(heat>0){
      ellipse(g,hearth,heat);
      g.fillStyle='rgba(255,146,48,.24)';g.fill();g.strokeStyle='rgba(222,100,28,.9)';g.lineWidth=mr;g.stroke();
    }
    g.strokeStyle='#203749';g.lineWidth=.8*mr;
    eachBuilding(b=>{if(b!==hearth)diamond(g,toMap(b),2.6*mr,buildingColor(b))});
    for(const site of wildSites){
      const post=site.post(state);
      if(post)for(const sled of post.sleds)if(sled.moving||sled.homebound)diamond(g,toMap(sled),1.8*mr,'#d76431');
    }
    const f=toMap(hearth);
    g.beginPath();g.arc(f.x,f.y,3.2*mr,0,Math.PI*2);
    g.fillStyle=heat>0?'#ff8a2a':'#94a8b8';g.fill();g.strokeStyle='#4a2a18';g.lineWidth=mr;g.stroke();
    if(destination&&destination!==hero&&Number.isFinite(destination.x)){
      const d=toMap(destination);
      g.beginPath();g.arc(d.x,d.y,3*mr,0,Math.PI*2);g.strokeStyle='#ffcf3a';g.lineWidth=1.6*mr;g.stroke();
    }
    const h=toMap(hero),pulse=(now/1100)%1;
    g.beginPath();g.arc(h.x,h.y,(3.6+7*pulse)*mr,0,Math.PI*2);
    g.strokeStyle=`rgba(255,178,31,${1-pulse})`;g.lineWidth=1.5*mr;g.stroke();
    g.beginPath();g.arc(h.x,h.y,3.6*mr,0,Math.PI*2);
    g.fillStyle='#ffb21f';g.fill();g.strokeStyle='#203749';g.lineWidth=1.3*mr;g.stroke();
    // Keep the viewport frame visible even when the view is larger than the map.
    const m=1.5*mr;
    const x0=Math.max(m,offX+(cx-W/2/scale)*ms),x1=Math.min(map.width-m,offX+(cx+W/2/scale)*ms);
    const y0=Math.max(m,offY+(cy-H/2/scale)*ms),y1=Math.min(map.height-m,offY+(cy+H/2/scale)*ms);
    if(x1>x0&&y1>y0){
      g.strokeStyle='#203749';g.lineWidth=3*mr;g.strokeRect(x0,y0,x1-x0,y1-y0);
      g.strokeStyle='#fff';g.lineWidth=1.4*mr;g.strokeRect(x0,y0,x1-x0,y1-y0);
    }
  }

  function update(dt){
    const k=1-Math.exp(-dt*14);
    if(!pinch){
      zoom+=(zoomTarget-zoom)*k;
      if(Math.abs(zoomTarget-zoom)<1e-3)zoom=zoomTarget;
    }
    scale=baseScale*Math.exp(zoom);
    if(free){
      if(anchor){
        const p=clampView(anchor.x-(anchor.sx-W/2)/scale,anchor.y-(anchor.sy-H/2)/scale);
        cx=fx=p.x;cy=fy=p.y;
        if(zoom===zoomTarget)anchor=null;
      }else{cx+=(fx-cx)*k;cy+=(fy-cy)*k}
    }else{
      // Ease back onto the hero by decaying the offset, so a moving hero is still caught.
      const t=heroView(),d=Math.exp(-dt*6);
      ox*=d;oy*=d;
      if(Math.abs(ox)+Math.abs(oy)<.05)ox=oy=0;
      cx=t.x+ox;cy=t.y+oy;
    }
  }

  function inspect(site){
    const p=project(site);lookAt(p.x,p.y-35,false);zoomTarget=0;
  }
  return {update,drawMap,follow,cancel,reset,recenter,zoomBy,inspect};
})();
