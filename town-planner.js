// Town builder map: a still, pannable picture of the town painted with the world's own artwork.
// While a frame is painted the planner borrows the world camera and brush (c, cx, cy, scale, W, H,
// ratio), so terrain tiles, walls, roads, rails and buildings look exactly as they do in play.
// layout-ui.js decides what each mark means; this file draws, frames the view and routes input.
const townPlanner=(()=>{
  const MAX_SCALE=2.2,FAR=.5,TAP=8;
  // Remembered between visits to the same camp.
  const view={owner:null,x:0,y:0,scale:0};
  let ui=null;
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const projectX=p=>(p.x-p.y)*iso,projectY=p=>(p.x+p.y)/2;
  // Hit boxes in projected units around each mark's ground point: [left, top, right, bottom].
  const boxes={site:[-56,-104,56,16],fixed:[-70,-122,70,20],booth:[-58,-96,58,18],lot:[-83,-48,83,48],claim:[-46,-28,46,28]};
  function el(tag,className,text){
    const e=document.createElement(tag);
    if(className)e.className=className;
    if(text!==undefined)e.textContent=text;
    return e;
  }

  // ------------------------------------------------------------ camera
  function measure(){
    const s=state,pad=70;
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    const grow=(x,y)=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)};
    for(const [x,y] of [[west(s)-pad,north(s)-pad],[east(s)+pad,north(s)-pad],[east(s)+pad,south(s)+pad],[west(s)-pad,south(s)+pad]]){
      grow((x-y)*iso,(x+y)/2);
    }
    for(const m of ui.marks){const x=projectX(m),y=projectY(m);grow(x-90,y-130);grow(x+90,y+60)}
    ui.bounds={x0,x1,y0:y0-60,y1};
    const fit=Math.min(ui.w/(x1-x0),ui.h/(ui.bounds.y1-ui.bounds.y0));
    ui.fit=fit;ui.min=Math.min(.45,fit*.92);
  }
  function clampView(){
    const b=ui.bounds;
    view.scale=clamp(view.scale,ui.min,MAX_SCALE);
    view.x=clamp(view.x,b.x0,b.x1);view.y=clamp(view.y,b.y0,b.y1);
  }
  function fitTown(){
    const b=ui.bounds;
    view.scale=clamp(ui.fit,ui.min,MAX_SCALE);view.x=(b.x0+b.x1)/2;view.y=(b.y0+b.y1)/2;
    schedule();
  }
  function centerOn(m){
    view.x=projectX(m);view.y=projectY(m)-30;
    clampView();schedule();
  }
  // Zoom about a stage point so the ground under the cursor or fingers stays put.
  function zoomAt(factor,sx=ui.w/2,sy=ui.h/2){
    const wx=view.x+(sx-ui.w/2)/view.scale,wy=view.y+(sy-ui.h/2)/view.scale;
    view.scale=clamp(view.scale*factor,ui.min,MAX_SCALE);
    view.x=wx-(sx-ui.w/2)/view.scale;view.y=wy-(sy-ui.h/2)/view.scale;
    clampView();schedule();
  }
  function panBy(dx,dy){
    view.x+=dx/view.scale;view.y+=dy/view.scale;
    clampView();schedule();
  }
  function screenOf(m){
    return {x:(projectX(m)-view.x)*view.scale+ui.w/2,y:(projectY(m)-view.y)*view.scale+ui.h/2};
  }
  function resize(){
    if(!ui.stage.isConnected){unmount();return}
    const w=ui.stage.clientWidth,h=ui.stage.clientHeight;
    if(!w||!h||w===ui.w&&h===ui.h)return;
    ui.w=w;ui.h=h;
    ui.ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(3200000/(w*h)));
    ui.canvas.width=Math.round(w*ui.ratio);ui.canvas.height=Math.round(h*ui.ratio);
    measure();
    if(!ui.framed){
      ui.framed=true;
      if(view.owner!==state||!view.scale){
        view.owner=state;
        const b=ui.bounds;
        view.scale=clamp(Math.max(ui.fit,ui.w<500?.34:.22),ui.min,1.1);view.x=(b.x0+b.x1)/2;view.y=(b.y0+b.y1)/2;
      }
      if(ui.focus)centerOn(ui.focus);
    }
    clampView();render();
  }

  // ------------------------------------------------------------ painting
  function schedule(){
    if(ui&&!ui.frame)ui.frame=requestAnimationFrame(render);
  }
  // Borrow the world camera and brush for one synchronous frame.
  function withWorldView(paint){
    const saved=[c,W,H,scale,cx,cy,ratio];
    c=ui.ctx;W=ui.w;H=ui.h;scale=view.scale;cx=view.x;cy=view.y;ratio=ui.ratio;
    try{paint()}finally{[c,W,H,scale,cx,cy,ratio]=saved}
  }
  function diamond(px,py,r){
    const u=2*r*iso;
    c.beginPath();c.moveTo(px,py-r);c.lineTo(px+u,py);c.lineTo(px,py+r);c.lineTo(px-u,py);c.closePath();
  }
  const tones={
    open:{fill:'#ffe78566',stroke:'#b8862c',dash:[10,7]},
    target:{fill:'#1f7fc024',stroke:'#1f7fc0',dash:[10,7]},
    swap:{fill:'#1f7fc010',stroke:'#1f7fc099',dash:[4,6]},
    moving:{fill:'#1f7fc04d',stroke:'#1f7fc0',dash:[]}
  };
  function groundMarks(){
    const lw=Math.max(2,1.7/view.scale);
    for(const m of ui.marks){
      if(m.kind==='claim')continue;
      const px=projectX(m),py=projectY(m),tone=tones[m.tone];
      if(!visible(px,py))continue;
      if(tone){
        diamond(px,py,48);c.fillStyle=tone.fill;c.fill();
        c.setLineDash(tone.dash.map(v=>v*lw/2));c.strokeStyle=tone.stroke;c.lineWidth=lw;c.stroke();c.setLineDash([]);
      }
      if(m===ui.selected){
        diamond(px,py,52);c.fillStyle='#ffcf4a40';c.fill();
        c.strokeStyle=ink;c.lineWidth=lw*2.6;c.stroke();
        c.strokeStyle='#ffcf4a';c.lineWidth=lw*1.5;c.stroke();
      }
    }
  }
  function heatRing(){
    const r=heatRadius(state);
    if(!r||state.heat.level===3)return;
    const p=project(hearth);
    c.beginPath();c.ellipse(p.x,p.y,r*Math.SQRT2*iso,r/Math.SQRT2,0,0,Math.PI*2);
    c.fillStyle='#ff92300f';c.fill();
    c.setLineDash([12,9]);c.strokeStyle='#de641ccc';c.lineWidth=Math.max(2,1.6/view.scale);c.stroke();c.setLineDash([]);
  }
  // A planned building stands as a faint outline on its lot until it is bought.
  function ghost(site){
    c.globalAlpha*=.42;c.scale(buildingScale,buildingScale);
    if(site.plant!==undefined)buildingSprite(site.plant<3?workshop:industrialWorkshop,site.output);
    else if(site.cabin!==undefined)buildingSprite(drawCabin,1);
    else if(site===carShop)buildingSprite(carWorkshop);
    else if(fuelSites.includes(site))fuelStore(fuelSites.indexOf(site));
  }
  function addTrees(){
    const dx=W/scale/2+130,dy=H/scale/2+150;
    prepareView(cx,cy,dx,dy);
    const right=Math.floor((cx+dx)/chunkSpan),bottom=Math.floor((cy+dy)/chunkSpan);
    for(let col=Math.floor((cx-dx)/chunkSpan);col<=right;col++){
      for(let row=Math.floor((cy-dy)/chunkSpan);row<=bottom;row++){
        const chunk=worldChunks.get(gridKey(col,row));
        if(chunk)for(const home of chunk)if(home.k===0&&state.timers[home.slot]!==-1){
          const growing=state.timers[home.slot]>0?wildGrowth(state,home.slot):0;
          add(home,pine,home.slot%5,growing?saplingScale(growing):1);
        }
      }
    }
  }
  function buildScene(){
    scene.length=0;
    if(wallLevel!==expansionLots(state))rebuildWall();
    for(const g of gates)add(g,wall,g);
    addStreets();addTrees();
    for(const site of wildSites)if(site.post(state))add(site,paintOutpost,site.post(state),site.index);
    add(hearth,drawHearth);
    // Cabins share the cached building sprites; nothing animates while the map is open.
    for(const site of cabins){
      const level=state.village.homes[site.cabin];
      if(level)add(site,buildingSprite,drawCabin,level);
    }
    if(state.heat.shed)add(fuelSites[0],fuelStore,0);
    if(state.heat.bunker)add(fuelSites[1],fuelStore,1);
    add(depot,resourceDepot);
    for(const [i,p] of state.plants.entries())if(p)add(plots[i],processingHouse,i);
    if(state.shop)add(carShop,buildingSprite,carWorkshop);
    for(const b of state.counters)if(b.k!==null&&b.x!==undefined)add(b,buildingSprite,b.k<6?tradingPost:industrialStall,b.k);
    for(const m of ui.marks)if(m.ghost)add(m,ghost,m.ghost);
    scene.sort((a,b)=>a.depth-b.depth);
  }
  function render(){
    if(!ui)return;
    ui.frame=0;
    if(!ui.stage.isConnected){unmount();return}
    if(!ui.w)return;
    const g=ui.ctx,d=ui.ratio,s=view.scale*d;
    withWorldView(()=>{
      g.setTransform(1,0,0,1,0,0);
      g.fillStyle='#d3ebfb';g.fillRect(0,0,ui.canvas.width,ui.canvas.height);
      g.setTransform(s,0,0,s,(ui.w/2-view.x*view.scale)*d,(ui.h/2-view.y*view.scale)*d);
      g.lineJoin=g.lineCap='round';
      terrainCache.draw();
      for(const p of ponds){const q=project(p);if(visible(q.x,q.y))place(q.x,q.y,pond,p)}
      if(ui.heat)heatRing();
      groundMarks();
      buildScene();
      for(const o of scene){
        g.save();g.translate(o.x,o.y);
        const k=buildingScaleOf(o.fn);
        if(k&&k<1)g.scale(k,k);
        o.fn(o.arg,o.second);
        if(o.fn===processingHouse)workshopStock(o.arg);
        g.restore();
      }
      scene.length=0;
      for(const site of cabins)if(state.village.homes[site.cabin]&&!warm(state,site))chillMark(site);
      state.plants.forEach((p,i)=>{if(p&&!warm(state,plots[i]))chillMark(plots[i])});
      for(const b of state.counters)if(b.k!==null&&b.x!==undefined&&!warm(state,b))chillMark(b);
    });
    placeMarks();
  }

  // ------------------------------------------------------------ marks
  function makeMark(m){
    const b=el('button',`tp-mark tp-${m.kind} tp-tone-${m.tone||'plain'}`);
    b.type='button';b.disabled=!!m.disabled;
    b.setAttribute('aria-label',m.label);
    const tag=el('span','tp-tag');tag.setAttribute('aria-hidden','true');
    if(m.price!==undefined){
      const price=el('span','tp-price',`${m.from?'from ':''}$${m.price}`);
      if(m.dear)price.classList.add('tp-dear');
      tag.append(price);
    }else if(m.tone==='open')tag.append(el('span','tp-plus','+'));
    if(m.name)tag.append(el('span','tp-name',m.name));
    if(m.note)tag.append(el('small','',m.note));
    b.append(tag);
    m.button=b;ui.byButton.set(b,m);
    return b;
  }
  function placeMarks(){
    const s=view.scale;
    ui.stage.classList.toggle('tp-far',s<FAR);
    for(const m of ui.marks){
      const p=screenOf(m),box=boxes[m.kind];
      let left=box[0]*s,top=box[1]*s,w=(box[2]-box[0])*s,h=(box[3]-box[1])*s;
      if(w<44){left-=(44-w)/2;w=44}
      if(h<44){top-=(44-h)/(m.kind==='lot'||m.kind==='claim'?2:1);h=44}
      const st=m.button.style;
      st.width=w+'px';st.height=h+'px';
      st.transform=`translate(${(p.x+left).toFixed(1)}px,${(p.y+top).toFixed(1)}px)`;
    }
  }
  function select(key,center=false){
    const m=key===null||key===undefined?null:ui.marks.find(m=>m.key===key)??null;
    if(ui.selected)ui.selected.button.setAttribute('aria-pressed','false');
    ui.selected=m;
    if(m){m.button.setAttribute('aria-pressed','true');if(center)centerOn(m)}
    schedule();
    return m;
  }
  function pick(m){
    if(m?.disabled)return;
    select(m?.key);
    ui.onPick(m);
  }
  // Arrow keys hop to the nearest mark in that screen direction.
  function neighbor(from,dx,dy){
    const a=screenOf(from);
    let best=null,score=Infinity;
    for(const m of ui.marks){
      if(m===from||m.disabled)continue;
      const b=screenOf(m),vx=b.x-a.x,vy=b.y-a.y,along=vx*dx+vy*dy;
      if(along<=4)continue;
      const value=along+2*Math.abs(vx*dy-vy*dx);
      if(value<score){score=value;best=m}
    }
    return best;
  }
  function reveal(m){
    const p=screenOf(m),inset=Math.min(70,ui.w/4,ui.h/4);
    if(p.x<inset||p.x>ui.w-inset||p.y<inset||p.y>ui.h-inset)centerOn(m);
  }

  // ------------------------------------------------------------ input
  function stagePoint(e){
    const r=ui.stage.getBoundingClientRect();
    return {x:e.clientX-r.left,y:e.clientY-r.top};
  }
  function startPinch(){
    const [[a,A],[b,B]]=[...ui.pointers.entries()];
    const r=ui.stage.getBoundingClientRect(),mx=(A.x+B.x)/2-r.left,my=(A.y+B.y)/2-r.top;
    ui.press=null;ui.suppress=true;
    ui.pinch={a,b,r,d0:Math.max(12,Math.hypot(A.x-B.x,A.y-B.y)),s0:view.scale,
      wx:view.x+(mx-ui.w/2)/view.scale,wy:view.y+(my-ui.h/2)/view.scale};
  }
  function movePinch(){
    const P=ui.pinch,A=ui.pointers.get(P.a),B=ui.pointers.get(P.b);
    const mx=(A.x+B.x)/2-P.r.left,my=(A.y+B.y)/2-P.r.top;
    view.scale=clamp(P.s0*Math.max(12,Math.hypot(A.x-B.x,A.y-B.y))/P.d0,ui.min,MAX_SCALE);
    view.x=P.wx-(mx-ui.w/2)/view.scale;view.y=P.wy-(my-ui.h/2)/view.scale;
    clampView();schedule();
  }
  function bind(){
    const stage=ui.stage;
    stage.addEventListener('pointerdown',e=>{
      ui.suppress=false;
      if(e.target.closest('.tp-tools'))return;
      const pan=e.pointerType==='mouse'&&(e.button===1||e.button===2);
      if(!pan&&e.button!==0||ui.pointers.size>=2)return;
      ui.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(ui.pointers.size===2){startPinch();return}
      ui.press={id:e.pointerId,x:e.clientX,y:e.clientY,vx:view.x,vy:view.y,moved:false};
      if(pan){e.preventDefault();grab(e.pointerId)}
    });
    function grab(id){
      ui.press.moved=true;
      try{stage.setPointerCapture(id)}catch{}
      stage.classList.add('tp-grabbing');
    }
    stage.addEventListener('pointermove',e=>{
      const P=ui.pointers.get(e.pointerId);
      if(!P)return;
      P.x=e.clientX;P.y=e.clientY;
      if(ui.pinch){movePinch();return}
      const press=ui.press;
      if(press?.id!==e.pointerId)return;
      const dx=P.x-press.x,dy=P.y-press.y;
      if(!press.moved){
        if(Math.hypot(dx,dy)<TAP)return;
        grab(e.pointerId);
      }
      view.x=press.vx-dx/view.scale;view.y=press.vy-dy/view.scale;
      clampView();schedule();
    });
    function lift(e){
      if(!ui.pointers.delete(e.pointerId))return;
      if(ui.pinch){
        // Lifting one finger of a pinch keeps panning with the other, never taps.
        ui.pinch=null;
        const [rest]=ui.pointers.entries();
        if(rest){
          const [id,R]=rest;
          ui.press={id,x:R.x,y:R.y,vx:view.x,vy:view.y,moved:true};
        }
      }else if(ui.press?.id===e.pointerId){
        if(ui.press.moved)ui.suppress=true;
        ui.press=null;
      }
      if(!ui.pointers.size)stage.classList.remove('tp-grabbing');
    }
    stage.addEventListener('pointerup',lift);
    stage.addEventListener('pointercancel',lift);
    stage.addEventListener('lostpointercapture',lift);
    stage.addEventListener('contextmenu',e=>e.preventDefault());
    // A drag that ends over a mark or tool must not also press it.
    stage.addEventListener('click',e=>{
      if(!ui.suppress)return;
      ui.suppress=false;e.preventDefault();e.stopPropagation();
    },true);
    stage.addEventListener('click',e=>{
      if(e.target.closest('.tp-tools'))return;
      const b=e.target.closest('.tp-mark');
      pick(b?ui.byButton.get(b):null);
    });
    stage.addEventListener('wheel',e=>{
      e.preventDefault();
      const unit=e.deltaMode===1?18:e.deltaMode===2?ui.h:1,dx=e.deltaX*unit,dy=e.deltaY*unit,p=stagePoint(e);
      if(e.ctrlKey||e.metaKey){zoomAt(Math.exp(-clamp(dy,-60,60)*.01),p.x,p.y);return}
      if(e.shiftKey){panBy(dx||dy,0);return}
      // Mouse wheels step in notches; trackpads scroll in fine, often diagonal pixels.
      if(e.deltaMode||!dx&&Number.isInteger(dy)&&Math.abs(dy)>=50)ui.trackpad=0;
      else if(dx||!Number.isInteger(dy))ui.trackpad=e.timeStamp+800;
      if(e.timeStamp<ui.trackpad){ui.trackpad=e.timeStamp+800;panBy(dx,dy)}
      else zoomAt(Math.exp(-clamp(dy,-150,150)*.0022),p.x,p.y);
    },{passive:false});
    // Safari trackpad pinch.
    stage.addEventListener('gesturestart',e=>{e.preventDefault();ui.gesture=1});
    stage.addEventListener('gesturechange',e=>{
      e.preventDefault();
      if(ui.pointers.size)return;
      const p=stagePoint(e);zoomAt(e.scale/ui.gesture,p.x,p.y);ui.gesture=e.scale;
    });
    stage.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      const k=e.key,arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if(k==='+'||k==='='||e.code==='NumpadAdd')zoomAt(1.25);
      else if(k==='-'||k==='_'||e.code==='NumpadSubtract')zoomAt(.8);
      else if(k==='0'||e.code==='Numpad0')fitTown();
      else if(arrows[k]){
        const [dx,dy]=arrows[k],from=ui.byButton.get(e.target);
        if(from&&!e.shiftKey)neighbor(from,dx,dy)?.button.focus();
        else panBy(dx*90,dy*90);
      }else return;
      e.preventDefault();
    });
    ui.layer.addEventListener('focusin',e=>{
      const m=ui.byButton.get(e.target);
      if(m&&e.target.matches(':focus-visible'))reveal(m);
    });
  }
  function unmount(){
    if(!ui)return;
    if(ui.frame)cancelAnimationFrame(ui.frame);
    ui.watch.disconnect();
    ui=null;
  }

  // marks: [{key,x,y,kind:'site'|'fixed'|'booth'|'lot'|'claim',tone,name,note,price,from,dear,label,ghost,disabled}]
  // in reading order. onPick(mark|null) runs after a tap, click or Enter; null means open ground.
  function mount({marks,selected=null,focus=null,heat=false,label,onPick}){
    unmount();
    const stage=el('div','tp-stage');
    stage.tabIndex=0;
    stage.setAttribute('role','region');
    stage.setAttribute('aria-roledescription','map');
    stage.setAttribute('aria-label',`${label}. Drag or use arrow keys to pan, plus and minus to zoom, 0 to show the whole town. Tab to a lot, then use arrow keys to move between lots.`);
    const canvas=el('canvas','tp-canvas');canvas.setAttribute('aria-hidden','true');
    const layer=el('div','tp-marks');
    layer.setAttribute('role','group');layer.setAttribute('aria-label','Lots and buildings');
    const tools=el('div','tp-tools');
    for(const [name,text,act] of [['Zoom in','+',()=>zoomAt(1.3)],['Zoom out','−',()=>zoomAt(1/1.3)],['Show whole town','⤢',fitTown]]){
      const b=el('button','',text);b.type='button';b.title=name;b.setAttribute('aria-label',name);b.onclick=act;
      tools.append(b);
    }
    const hint=el('p','tp-hint',matchMedia('(pointer:coarse)').matches?'Drag to pan · pinch to zoom':'Drag to pan · scroll to zoom · Tab and arrows for lots');
    hint.setAttribute('aria-hidden','true');
    stage.append(canvas,layer,tools,hint);
    ui={stage,canvas,layer,ctx:canvas.getContext('2d'),marks,byButton:new WeakMap(),selected:null,focus:null,heat,onPick,
      pointers:new Map(),press:null,pinch:null,suppress:false,trackpad:0,gesture:1,frame:0,w:0,h:0,ratio:1,framed:false};
    for(const m of marks)layer.append(makeMark(m));
    ui.focus=marks.find(m=>m.key===focus)??null;
    select(selected);
    bind();
    ui.watch=new ResizeObserver(resize);ui.watch.observe(stage);
    return {element:stage,select:(key,center)=>ui?.stage===stage?select(key,center):null};
  }
  modal.addEventListener('close',()=>{if(ui&&(!modal.open||!ui.stage.isConnected))unmount()});
  return {mount};
})();
