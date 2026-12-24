// Town streets planner (Build → Streets): a north-up grid editor for roads, fences, lamps, signs and
// extra gates. All rules, prices and refunds live in editStreet(); this file only draws and routes input.
function streetMenu(){streetPlanner.open()}
const streetPlanner=(()=>{
  const S=streetSize,NS='http://www.w3.org/2000/svg';
  const icons={
    road:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 5v3m0 3v3m0 3v2"/>',
    fence:'<path d="M5 21V7l2-3 2 3v14M15 21V7l2-3 2 3v14M3 10h18M3 16h18"/>',
    lamp:'<path d="M12 22V10M8 22h8M9 4h6l-1 6h-4z"/><path d="M5 7H3m18 0h-2M6 2l1.5 1.5M18 2l-1.5 1.5"/>',
    sign:'<path d="M12 22V13M4 5h16v8H4zM7 9h10"/>',
    gate:'<path d="M3 21V4m18 17V4M3 8h18M7.5 8v13m4.5-13v13m4.5-13v13"/>',
    erase:'<path d="M4 15 13 6l6 6-6 6H7zM9 10l6 6M13 21h8"/>',
    pan:'<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3m12-6 3 3-3 3"/>'
  };
  const tools=[
    {kind:'road',name:'Road',drag:true,hint:'Tap or drag to pave squares. Walking on roads is 50% faster. Roads may run under buildings but not across ponds.'},
    {kind:'fence',name:'Fence',drag:true,hint:'Drag along a row to build low fences. Settlers can still walk past them.'},
    {kind:'lamp',name:'Lamp',hint:'Tap a free square. Lamps light the streets at night.'},
    {kind:'sign',name:'Sign',hint:'Type a label, then tap a free square.'},
    {kind:'gate',name:'Gate',hint:'Tap a dashed slot on the north, west or east wall. The south wall belongs to the market.'},
    {kind:'erase',name:'Erase',drag:true,hint:'Tap or drag over items, or tap an extra gate, to remove them. Refunds half the price.'},
    {kind:'pan',name:'Look',hint:'Drag to look around. Tap anything to see what it is.'}
  ];
  const names={road:'Road',lamp:'Lamp',fence:'Fence',sign:'Sign'};
  // Remembered between visits.
  const view={tool:'road',axis:'auto',lastAxis:'x',label:'',zoom:0,center:null};
  let ui=null;

  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const tool=()=>tools.find(t=>t.kind===view.tool);
  const refund=kind=>Math.floor(streetCosts[kind]/2);
  const cellKey=c=>c.i+','+c.j;
  const cellOf=p=>({i:Math.round(p.x/S),j:Math.round(p.y/S)});
  const centerOf=c=>({x:c.i*S,y:c.j*S});
  function html(tag,cls,text){
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!==undefined)e.textContent=text;
    return e;
  }
  function svg(tag,attrs,parent){
    const e=document.createElementNS(NS,tag);
    for(const k in attrs)e.setAttribute(k,attrs[k]);
    parent?.append(e);
    return e;
  }
  function describe(item){return item.kind==='sign'?`Sign “${item.label}”`:names[item.kind]}
  function plural(n,word){return `${n} ${word}${n===1?'':'s'}`}

  function open(){
    finishStroke(true);
    dialog('Town streets',matchMedia('(pointer:coarse)').matches?'Two fingers to pan or pinch to zoom.':'Right-drag to pan · Ctrl+scroll to zoom · Arrow keys and Space to build');
    const root=html('div','st');
    ui={root,pointers:new Map,stroke:null,press:null,pinch:null,frame:0,cursor:null,hover:null,lastCash:state.cash};

    const bar=html('div','st-tools');
    bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Street tools');
    ui.toolButtons=tools.map(t=>{
      const b=html('button','st-tool');
      b.type='button';
      b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[t.kind]}</svg>`;
      b.append(html('span','st-tool-name',t.name),html('small','',t.kind==='erase'?'½ back':t.kind==='pan'?'Free':`$${streetCosts[t.kind]}`));
      b.onclick=()=>pickTool(t.kind);
      bar.append(b);
      return b;
    });
    ui.options=html('div','st-options');

    const status=html('div','st-status');
    ui.cash=html('output','st-cash',`$${state.cash}`);ui.cash.setAttribute('aria-label','Coins');
    ui.msg=html('div','st-msg');ui.msg.setAttribute('role','status');ui.msg.setAttribute('aria-live','polite');
    ui.tip=html('div','st-hover');ui.tip.setAttribute('aria-hidden','true');
    status.append(ui.cash,ui.msg,ui.tip);

    const stage=html('div','st-stage');
    ui.scroller=html('div','st-scroll');
    ui.scroller.tabIndex=0;
    ui.scroller.setAttribute('role','application');
    ui.scroller.setAttribute('aria-label','Street plan. Arrow keys move the cursor, Enter or Space uses the tool, Shift with arrows paints roads, fences or erases, R turns fences, plus and minus zoom.');
    const compass=html('div','st-compass');compass.setAttribute('aria-hidden','true');
    compass.innerHTML='<svg viewBox="0 0 20 20"><path d="M10 2l5 14-5-3-5 3z"/></svg>';
    compass.append(html('span','','N'));
    const zoom=html('div','st-zoom');
    for(const [label,text,act] of [['Zoom in','+',()=>setZoom(ui.zoom*1.3)],['Zoom out','−',()=>setZoom(ui.zoom/1.3)],
      ['Show whole town','⤢',fitTown],['Center on the furnace','◎',()=>{const p=locationOf(state,hearth);centerOn(p)}]]){
      const b=html('button','',text);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=act;
      zoom.append(b);
    }
    stage.append(ui.scroller,compass,zoom);

    ui.legend=html('div','st-legend');
    const actions=html('div','st-actions');
    const back=html('button','st-back','Back to Build');back.type='button';back.onclick=()=>buildingMenu();
    const done=html('button','st-done','Done · Play');done.type='button';done.onclick=()=>modal.close();
    actions.append(back,done);

    root.append(bar,ui.options,status,stage,ui.legend,actions);
    $('#list').append(root);
    pickTool(view.tool,true);
    buildMap();
    bindInput();
    say('Pick a tool, then tap or drag on the map.','info');
    // A dialog view switch (Back to Build) keeps the modal open, so only a real close ends the stroke here.
    modal.addEventListener('close',()=>finishStroke(true),{once:true});
  }

  function buildMap(){
    const s=state,left=west(s),right=east(s),top=north(s),bottom=south(s),pad=S*2;
    ui.x0=left-pad;ui.y0=top-pad;ui.w=right-left+pad*2;ui.h=bottom-top+pad*2;
    ui.grid=new Set(streetGrid(s).map(p=>cellKey(cellOf(p))));
    const map=ui.svg=svg('svg',{viewBox:`${ui.x0} ${ui.y0} ${ui.w} ${ui.h}`,class:'st-map','aria-hidden':'true'});
    const defs=svg('defs',{},map);
    const hatch=svg('pattern',{id:'st-hatch',width:10,height:10,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'},defs);
    svg('rect',{width:10,height:10,class:'st-hatch-bg'},hatch);
    svg('line',{x1:0,y1:0,x2:0,y2:10,class:'st-hatch-line'},hatch);
    const glow=svg('radialGradient',{id:'st-glow'},defs);
    svg('stop',{offset:'0%','stop-color':'#ffd76a','stop-opacity':.85},glow);
    svg('stop',{offset:'100%','stop-color':'#ffd76a','stop-opacity':0},glow);

    svg('rect',{x:ui.x0,y:ui.y0,width:ui.w,height:ui.h,class:'st-out'},map);
    svg('rect',{x:left,y:top,width:right-left,height:bottom-top,class:'st-town'},map);
    let cells='';
    for(const key of ui.grid){
      const [i,j]=key.split(',').map(Number);
      cells+=`M${i*S-S/2} ${j*S-S/2}h${S}v${S}h${-S}z`;
    }
    svg('path',{d:cells,class:'st-cells'},map);
    for(const p of ponds)svg('ellipse',{cx:p.x,cy:p.y,rx:140,ry:112,class:'st-pond'},map);
    ui.roads=svg('g',{},map);
    ui.blocked=svg('path',{class:'st-blocked'},map);
    const town=svg('g',{},map);
    ui.buildings=[];
    for(const plot of townPlots){
      if(!plotOpen(s,plot)||isBuilt(s,s.layout.occupants.get(plot)))continue;
      svg('rect',{x:plot.x-40,y:plot.y-40,width:80,height:80,rx:8,class:'st-plot'},town);
      ui.buildings.push({x:plot.x,y:plot.y,w:80,h:80,name:'Empty plot'});
    }
    eachBuilding((site,w,h)=>{
      if(site instanceof ForestLot||site instanceof Crossing)return;
      const p=locationOf(s,site),bw=Math.round(w*1.6),bh=Math.round(h*1.25);
      const name=site.name||(site.k!=null?`${goods[site.k]} stall`:'Stall');
      svg('rect',{x:p.x-bw/2,y:p.y-bh/2,width:bw,height:bh,rx:9,class:site===hearth?'st-bld st-fire':'st-bld'},town);
      svg('text',{x:p.x,y:p.y,class:'st-bld-name'},town).textContent=name.length>13?name.slice(0,12)+'…':name;
      ui.buildings.push({x:p.x,y:p.y,w:bw,h:bh,name});
    });
    ui.props=svg('g',{},map);
    svg('rect',{x:left,y:top,width:right-left,height:bottom-top,class:'st-wall'},map);
    svg('text',{x:0,y:bottom+36,class:'st-wall-note'},map).textContent='Market wall';
    ui.gates=svg('g',{},map);
    ui.cursorLayer=svg('g',{},map);
    ui.scroller.append(map);

    const sc=ui.scroller,fit=Math.min(sc.clientWidth/ui.w,sc.clientHeight/ui.h);
    const coarse=matchMedia('(pointer:coarse)').matches;
    ui.fit=fit;ui.minZoom=Math.min(fit,.3);ui.maxZoom=2.4;
    applyZoom(view.zoom||clamp(Math.max(fit,coarse ? .8 : .85),ui.minZoom,1.3));
    const c=view.center&&inside(s,view.center)?view.center:{x:(left+right)/2,y:(top+bottom)/2};
    centerOn(c);
    renderAll();
  }

  // ---------------------------------------------------------------- view
  function applyZoom(z){
    ui.zoom=view.zoom=clamp(z,ui.minZoom,ui.maxZoom);
    ui.svg.style.width=ui.w*ui.zoom+'px';ui.svg.style.height=ui.h*ui.zoom+'px';
  }
  function toWorld(cx,cy){
    const r=ui.svg.getBoundingClientRect();
    return {x:ui.x0+(cx-r.left)/ui.zoom,y:ui.y0+(cy-r.top)/ui.zoom};
  }
  // Scroll so world point p appears at (sx,sy) inside the scroller.
  function scrollWorldTo(p,sx,sy){
    const sc=ui.scroller;
    const ox=Math.max(0,(sc.clientWidth-ui.w*ui.zoom)/2),oy=Math.max(0,(sc.clientHeight-ui.h*ui.zoom)/2);
    sc.scrollLeft=ox+(p.x-ui.x0)*ui.zoom-sx;
    sc.scrollTop=oy+(p.y-ui.y0)*ui.zoom-sy;
  }
  function centerOn(p){scrollWorldTo(p,ui.scroller.clientWidth/2,ui.scroller.clientHeight/2)}
  function setZoom(z,ax,ay){
    const r=ui.scroller.getBoundingClientRect();
    ax??=r.left+ui.scroller.clientWidth/2;ay??=r.top+ui.scroller.clientHeight/2;
    const p=toWorld(ax,ay);
    applyZoom(z);
    scrollWorldTo(p,ax-r.left,ay-r.top);
  }
  function fitTown(){
    const sc=ui.scroller;
    ui.fit=Math.min(sc.clientWidth/ui.w,sc.clientHeight/ui.h);
    ui.minZoom=Math.min(ui.fit,.3);
    applyZoom(ui.fit);
    centerOn({x:ui.x0+ui.w/2,y:ui.y0+ui.h/2});
  }
  function reveal(p){
    const sc=ui.scroller,r=sc.getBoundingClientRect(),q=ui.svg.getBoundingClientRect(),m=S*ui.zoom;
    const x=q.left+(p.x-ui.x0)*ui.zoom-r.left,y=q.top+(p.y-ui.y0)*ui.zoom-r.top;
    if(x<m)sc.scrollLeft+=x-m;else if(x>sc.clientWidth-m)sc.scrollLeft+=x-sc.clientWidth+m;
    if(y<m)sc.scrollTop+=y-m;else if(y>sc.clientHeight-m)sc.scrollTop+=y-sc.clientHeight+m;
  }

  // ---------------------------------------------------------------- rendering
  function renderAll(){
    if(!ui?.root.isConnected)return;
    renderItems();renderGates();renderBlocked();renderLegend();renderCash();drawCursor();
  }
  function schedule(){
    if(ui.frame)return;
    ui.frame=requestAnimationFrame(()=>{ui.frame=0;renderAll()});
  }
  function renderItems(){
    ui.roads.replaceChildren();ui.props.replaceChildren();
    for(const item of state.streets.items){
      const {x,y}=item;
      if(item.kind==='road'){
        svg('rect',{x:x-S/2,y:y-S/2,width:S,height:S,class:'st-road'},ui.roads);
        continue;
      }
      const g=svg('g',{transform:`translate(${x} ${y})`,class:'st-'+item.kind},ui.props);
      if(item.kind==='fence'){
        if(item.axis==='y')g.setAttribute('transform',`translate(${x} ${y}) rotate(90)`);
        svg('line',{x1:-21,y1:-3,x2:21,y2:-3},g);
        svg('line',{x1:-21,y1:4,x2:21,y2:4},g);
        for(const px of [-19,0,19])svg('rect',{x:px-3,y:-8,width:6,height:16,rx:1.5},g);
      }else if(item.kind==='lamp'){
        svg('circle',{r:30,fill:'url(#st-glow)'},g);
        svg('circle',{r:8,class:'st-lamp-post'},g);
        svg('circle',{r:4.5,class:'st-lamp-light'},g);
      }else if(item.kind==='sign'){
        const label=String(item.label??''),bw=clamp(label.length*6.3+12,26,88);
        svg('line',{x1:0,y1:4,x2:0,y2:18,class:'st-sign-post'},g);
        svg('rect',{x:-bw/2,y:-13,width:bw,height:19,rx:3,class:'st-sign-board'},g);
        svg('text',{y:-3.5,class:'st-sign-text'},g).textContent=label;
      }
    }
  }
  function sameSlot(a,b){return a.side===b.side&&a.offset===b.offset}
  function renderGates(){
    ui.gates.replaceChildren();
    const gates=townGates(state);
    if(view.tool==='gate')for(const slot of gateSlots(state)){
      if(gates.some(g=>sameSlot(g,slot)))continue;
      const g=svg('g',{transform:`translate(${slot.x} ${slot.y})`},ui.gates);
      svg('circle',{r:16,class:'st-slot'},g);
      svg('path',{d:'M-7 0h14M0-7v14',class:'st-slot-plus'},g);
    }
    for(const gate of gates){
      const turn=gate.side==='west'||gate.side==='east'?' rotate(90)':'';
      const cls=gate.extra?view.tool==='erase'?'st-gate st-extra st-removable':'st-gate st-extra':'st-gate';
      const g=svg('g',{transform:`translate(${gate.x} ${gate.y})${turn}`,class:cls},ui.gates);
      svg('rect',{x:-27,y:-8,width:54,height:16,rx:4},g);
      svg('path',{d:'M-14-8v16M0-8v16M14-8v16'},g);
    }
  }
  function renderBlocked(){
    const kind=['road','fence','lamp','sign'].includes(view.tool)?view.tool:null;
    let d='';
    if(kind)for(const key of ui.grid){
      const [i,j]=key.split(',').map(Number),p={x:i*S,y:j*S};
      if(!streetItem(state,p)&&streetBlock(state,p,kind))d+=`M${p.x-S/2} ${p.y-S/2}h${S}v${S}h${-S}z`;
    }
    ui.blocked.setAttribute('d',d);
  }
  function renderLegend(){
    const count={road:0,fence:0,lamp:0,sign:0};
    for(const item of state.streets.items)count[item.kind]++;
    const extra=townGates(state).filter(g=>g.extra).length;
    ui.legend.replaceChildren();
    for(const [cls,text] of [['road',plural(count.road,'road square')],['fence',plural(count.fence,'fence')],
      ['lamp',plural(count.lamp,'lamp')],['sign',plural(count.sign,'sign')],['gate',plural(extra,'extra gate')],['blocked','Blocked for this tool']]){
      const row=html('span','st-key');
      row.append(html('i','st-key-'+cls),text);
      ui.legend.append(row);
    }
  }
  function renderCash(){
    const cash=state.cash,el=ui.cash;
    el.textContent=`$${cash}`;
    if(cash!==ui.lastCash){
      el.classList.remove('st-up','st-down');
      void el.offsetWidth;
      el.classList.add(cash>ui.lastCash?'st-up':'st-down');
      ui.lastCash=cash;
    }
    tools.forEach((t,i)=>ui.toolButtons[i].classList.toggle('st-short',t.kind in streetCosts&&state.cash<streetCosts[t.kind]));
  }
  function say(text,tone){
    ui.msg.textContent=text;
    ui.msg.className='st-msg st-'+tone;
  }

  // ---------------------------------------------------------------- tools
  function pickTool(kind,initial){
    view.tool=kind;
    tools.forEach((t,i)=>ui.toolButtons[i].setAttribute('aria-pressed',String(t.kind===kind)));
    ui.scroller.classList.toggle('st-tap',!tool().drag);
    ui.scroller.classList.toggle('st-grab',kind==='pan');
    renderOptions();
    if(!initial){renderGates();renderBlocked();drawCursor()}
  }
  function renderOptions(){
    const box=ui.options,t=tool();
    box.replaceChildren(html('p','st-hint',t.hint));
    ui.labelInput=null;
    if(t.kind==='fence'){
      const seg=html('div','st-seg');
      seg.setAttribute('role','group');seg.setAttribute('aria-label','Fence direction');
      for(const [axis,text,title] of [['auto','Follow drag','Turn with the drag direction'],['x','─ East–west','Always run east–west'],['y','│ North–south','Always run north–south']]){
        const b=html('button','',text);b.type='button';b.title=title;
        b.setAttribute('aria-pressed',String(view.axis===axis));
        b.onclick=()=>{view.axis=axis;renderOptions()};
        seg.append(b);
      }
      box.append(seg);
    }else if(t.kind==='sign'){
      const label=html('label','st-label');
      const input=ui.labelInput=html('input');
      input.type='text';input.maxLength=12;input.value=view.label;input.placeholder='Sign text';
      input.autocomplete='off';input.spellcheck=false;input.enterKeyHint='done';
      const count=html('span','st-count',`${view.label.length}/12`);
      input.oninput=()=>{view.label=input.value;count.textContent=`${input.value.length}/12`};
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ui.scroller.focus({preventScroll:true})}};
      label.append(html('span','st-label-name','Label'),input,count);
      box.append(label);
    }else if(t.kind==='gate'){
      box.append(html('span','st-note',`${plural(gateSlots(state).filter(s=>!townGates(state).some(g=>sameSlot(g,s))).length,'free slot')} · $${streetCosts.gate} each`));
    }
  }

  // ---------------------------------------------------------------- hit tests
  function nearest(list,p,radius){
    let best,range=radius;
    for(const item of list){
      const d=Math.hypot(item.x-p.x,item.y-p.y);
      if(d<range){best=item;range=d}
    }
    return best;
  }
  const gateRadius=()=>Math.max(30,22/ui.zoom);
  function gateAtPoint(p){return nearest(townGates(state),p,gateRadius())}
  function buildingAt(p){return ui.buildings.find(b=>Math.abs(b.x-p.x)<=b.w/2&&Math.abs(b.y-p.y)<=b.h/2)}
  function pondAt(p){return ponds.some(q=>Math.hypot((p.x-q.x)/140,(p.y-q.y)/112)<1)}
  function lookAt(p){
    const gate=gateAtPoint(p);
    if(gate)return gate.extra?`Extra ${gate.side} gate · Erase refunds $${refund('gate')}`:`Permanent ${gate.side} gate`;
    const c=cellOf(p),cell=centerOf(c),item=ui.grid.has(cellKey(c))&&streetItem(state,cell);
    if(item)return `${describe(item)} · Erase refunds $${refund(item.kind)}`;
    const b=buildingAt(p);
    if(b)return b.name+' · roads may pass underneath';
    if(pondAt(p))return 'Frozen pond · nothing can be built here';
    if(!ui.grid.has(cellKey(c)))return 'Outside the town grid';
    const why=streetBlock(state,cell,'lamp');
    return why?`Empty square · props blocked: ${why}`:'Empty square';
  }
  function preview(p){
    const kind=view.tool;
    if(kind==='pan')return {text:lookAt(p),ok:true};
    if(kind==='gate'){
      const slot=nearest(gateSlots(state),p,gateRadius());
      if(!slot)return {text:'Point at a wall slot',ok:false};
      const gate=townGates(state).find(g=>sameSlot(g,slot));
      if(gate)return {slot,text:gate.extra?'Gate already open':'Permanent gate',ok:false};
      const blocked=streetBlock(state,slot,kind);
      if(blocked)return {slot,text:blocked,ok:false};
      return {slot,text:state.cash<streetCosts.gate?`Need $${streetCosts.gate}`:`Open a gate · $${streetCosts.gate}`,ok:state.cash>=streetCosts.gate};
    }
    if(kind==='erase'&&!streetItem(state,centerOf(cellOf(p)))){
      const gate=gateAtPoint(p);
      if(gate)return gate.extra?{slot:gate,text:`Remove gate · +$${refund('gate')}`,ok:true}:{slot:gate,text:'Permanent gate',ok:false};
    }
    const c=cellOf(p),cell=centerOf(c);
    if(!ui.grid.has(cellKey(c)))return {text:'Outside the town grid',ok:false};
    const item=streetItem(state,cell);
    if(kind==='erase')return {cell,text:item?`Remove ${describe(item).toLowerCase()} · +$${refund(item.kind)}`:'Nothing to remove',ok:!!item};
    if(item)return {cell,text:`${describe(item)} here`,ok:false};
    const why=streetBlock(state,cell,kind);
    if(why)return {cell,text:why,ok:false};
    if(state.cash<streetCosts[kind])return {cell,text:`Need $${streetCosts[kind]}`,ok:false};
    return {cell,text:`${names[kind]} · $${streetCosts[kind]}`,ok:true};
  }
  function drawCursor(){
    ui.cursorLayer.replaceChildren();
    const p=ui.hover||ui.cursor;
    if(!p){ui.tip.textContent='';return}
    const info=preview(p),cls=info.ok?'st-cursor':'st-cursor st-no';
    ui.tip.textContent=info.text;
    if(info.slot)svg('circle',{cx:info.slot.x,cy:info.slot.y,r:22,class:cls},ui.cursorLayer);
    else{
      const c=centerOf(cellOf(p));
      svg('rect',{x:c.x-S/2,y:c.y-S/2,width:S,height:S,rx:4,class:cls},ui.cursorLayer);
    }
  }

  // ---------------------------------------------------------------- editing
  function newEdit(kind){return {tool:kind,cash:state.cash,done:0,fails:0,error:''}}
  function record(edit,error){
    if(error){edit.fails++;edit.error=error}
    else{edit.done++;schedule()}
  }
  function report(edit){
    if(edit.done)streetChanged();
    renderAll();
    if(view.tool==='gate')renderOptions();
    if(!edit.done){if(edit.error)say(edit.error,'bad');return}
    const n=edit.done,delta=state.cash-edit.cash;
    const text={road:`Paved ${plural(n,'road square')}`,fence:`Built ${plural(n,'fence')}`,lamp:'Lamp lit',
      sign:'Sign put up',gate:'New gate opened',erase:`Removed ${plural(n,'item')}`}[edit.tool];
    const money=delta<0?` · −$${-delta}`:delta>0?` · +$${delta} refund`:'';
    if(edit.fails)say(`${text}${money} · ${edit.fails} skipped: ${edit.error}`,'warn');
    else say(text+money,'good');
  }
  // One drag-painted cell; skips repeats and squares that already hold the same thing.
  function paint(edit,c){
    if(c.gate){
      const key='g'+c.gate.side+c.gate.offset;
      if(edit.seen.has(key))return;
      edit.seen.add(key);
      return record(edit,editStreet(state,'erase',c.gate));
    }
    const key=cellKey(c);
    if(edit.seen.has(key)||!ui.grid.has(key))return;
    edit.seen.add(key);
    const p=centerOf(c),item=streetItem(state,p);
    if(edit.tool==='erase'){if(item)record(edit,editStreet(state,'erase',p));return}
    if(item){
      if(item.kind!==edit.tool||edit.tool==='fence'&&item.axis!==c.axis)record(edit,`${describe(item)} already here · erase it first`);
      return;
    }
    record(edit,editStreet(state,edit.tool,p,c.axis||'x',''));
  }
  // 4-connected cells from a (exclusive) to b, so dragged roads never join only at corners.
  function* gridLine(a,b){
    let {i,j}=a,ix=0,iy=0;
    const di=Math.sign(b.i-i),dj=Math.sign(b.j-j),ni=Math.abs(b.i-i),nj=Math.abs(b.j-j);
    while(ix<ni||iy<nj){
      if((ix+.5)/ni<(iy+.5)/nj){i+=di;ix++;yield {i,j,axis:'x'}}
      else{j+=dj;iy++;yield {i,j,axis:'y'}}
    }
  }
  function extraGateNear(p){
    if(streetItem(state,centerOf(cellOf(p))))return;
    const gate=nearest(townGates(state).filter(g=>g.extra),p,Math.max(26,18/ui.zoom));
    return gate&&{side:gate.side,offset:gate.offset,x:gate.x,y:gate.y};
  }
  function startStroke(id,p,touch){
    const kind=view.tool,c=cellOf(p);
    const edit=ui.stroke={...newEdit(kind),id,seen:new Set,pending:[],live:!touch,ended:false,last:c};
    const gate=kind==='erase'&&extraGateNear(p);
    if(gate)edit.pending.push({gate});
    edit.pending.push({...c,axis:kind!=='fence'?'x':view.axis==='auto'?null:view.axis});
    // A touch waits briefly so a second finger can turn it into a pinch without painting.
    if(touch)edit.timer=setTimeout(()=>{edit.live=true;flush(edit)},110);
    flush(edit);
  }
  function extendStroke(p){
    const edit=ui.stroke,c=cellOf(p);
    if(edit.tool==='erase'){const gate=extraGateNear(p);if(gate)edit.pending.push({gate})}
    if(c.i!==edit.last.i||c.j!==edit.last.j){
      edit.live=true;
      const auto=edit.tool==='fence'&&view.axis==='auto';
      for(const step of gridLine(edit.last,c)){
        if(auto){
          for(const q of edit.pending)if(q.axis===null)q.axis=step.axis;
          view.lastAxis=step.axis;
        }
        edit.pending.push({i:step.i,j:step.j,axis:edit.tool!=='fence'?'x':auto?step.axis:view.axis});
      }
      edit.last=c;
    }
    flush(edit);
  }
  function flush(edit){
    if(!edit.live)return;
    while(edit.pending.length){
      const c=edit.pending[0];
      if(c.axis===null){
        // A fence tap has no drag direction; reuse the last one.
        if(!edit.ended)return;
        c.axis=view.lastAxis;
      }
      edit.pending.shift();
      paint(edit,c);
    }
  }
  function finishStroke(discard){
    const edit=ui?.stroke;
    if(!edit)return;
    ui.stroke=null;clearTimeout(edit.timer);
    if(discard&&!edit.live)edit.pending.length=0;
    edit.ended=edit.live=true;
    flush(edit);
    if(ui.root.isConnected)report(edit);
    else if(edit.done)streetChanged();
  }
  function tap(p){
    const kind=view.tool;
    if(kind==='pan')return say(lookAt(p),'info');
    if(kind==='gate'){
      const slot=nearest(gateSlots(state),p,gateRadius());
      if(!slot)return say('Tap a dashed slot on the north, west or east wall.','bad');
      const gate=townGates(state).find(g=>sameSlot(g,slot));
      if(gate)return say(gate.extra?'This gate is already open · use Erase to close it.':'Permanent gate · always open.','bad');
      const edit=newEdit('gate');
      record(edit,editStreet(state,'gate',slot));
      return report(edit);
    }
    const c=cellOf(p),cell=centerOf(c);
    if(!ui.grid.has(cellKey(c)))return say('Pick a square inside the walls.','bad');
    const item=streetItem(state,cell);
    if(item)return say(`${describe(item)} already here · use Erase to clear it.`,'bad');
    const label=view.label.trim();
    if(kind==='sign'&&!label){
      say('Type a label for the sign first.','bad');
      ui.labelInput?.focus();
      return;
    }
    const edit=newEdit(kind);
    record(edit,editStreet(state,kind,cell,'x',kind==='sign'?label:''));
    report(edit);
  }

  // ---------------------------------------------------------------- input
  function bindInput(){
    const sc=ui.scroller;
    sc.addEventListener('pointerdown',down);
    sc.addEventListener('pointermove',move);
    sc.addEventListener('pointerup',e=>up(e,false));
    sc.addEventListener('pointercancel',e=>up(e,true));
    sc.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!ui.pointers.size){ui.hover=null;drawCursor()}});
    sc.addEventListener('contextmenu',e=>e.preventDefault());
    sc.addEventListener('wheel',e=>{
      if(!e.ctrlKey&&!e.metaKey)return;
      e.preventDefault();
      setZoom(ui.zoom*Math.exp(-e.deltaY*.0025),e.clientX,e.clientY);
    },{passive:false});
    sc.addEventListener('scroll',()=>{
      const r=sc.getBoundingClientRect();
      view.center=toWorld(r.left+sc.clientWidth/2,r.top+sc.clientHeight/2);
    },{passive:true});
    sc.addEventListener('keydown',key);
  }
  function down(e){
    const sc=ui.scroller,r=sc.getBoundingClientRect();
    // Leave native scrollbars alone.
    if(e.clientX-r.left>sc.clientLeft+sc.clientWidth||e.clientY-r.top>sc.clientTop+sc.clientHeight)return;
    if(e.pointerType==='mouse'&&e.button>2)return;
    e.preventDefault();
    sc.focus({preventScroll:true});
    sc.setPointerCapture(e.pointerId);
    ui.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(e.pointerType!=='mouse'){ui.hover=null;ui.cursor=null}
    if(ui.pointers.size===2){
      finishStroke(true);ui.press=null;
      const [a,b]=[...ui.pointers.values()];
      ui.pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,zoom:ui.zoom,world:toWorld((a.x+b.x)/2,(a.y+b.y)/2)};
      return;
    }
    if(ui.pointers.size>2||ui.pinch)return;
    const panButton=e.pointerType==='mouse'&&e.button!==0;
    if(tool().drag&&!panButton)startStroke(e.pointerId,toWorld(e.clientX,e.clientY),e.pointerType==='touch');
    else ui.press={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,tap:!panButton};
  }
  function move(e){
    const pt=ui.pointers.get(e.pointerId);
    if(!pt){
      if(e.pointerType==='mouse'){ui.hover=toWorld(e.clientX,e.clientY);ui.cursor=null;drawCursor()}
      return;
    }
    const dx=e.clientX-pt.x,dy=e.clientY-pt.y;
    pt.x=e.clientX;pt.y=e.clientY;
    if(ui.pinch){
      if(ui.pointers.size<2)return;
      const [a,b]=[...ui.pointers.values()],p=ui.pinch,r=ui.scroller.getBoundingClientRect();
      applyZoom(p.zoom*(Math.hypot(a.x-b.x,a.y-b.y)||1)/p.d);
      scrollWorldTo(p.world,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);
      return;
    }
    if(ui.stroke?.id===e.pointerId){
      const p=toWorld(e.clientX,e.clientY);
      extendStroke(p);
      if(e.pointerType==='mouse'){ui.hover=p;drawCursor()}
      return;
    }
    const press=ui.press;
    if(press?.id!==e.pointerId)return;
    if(!press.moved&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)press.moved=true;
    if(press.moved){ui.scroller.scrollLeft-=dx;ui.scroller.scrollTop-=dy}
  }
  function up(e,cancelled){
    if(!ui.pointers.delete(e.pointerId))return;
    if(ui.pinch){
      if(ui.pointers.size>=2)return;
      ui.pinch=null;
      // The remaining finger keeps panning but never taps.
      const [rest]=ui.pointers;
      if(rest)ui.press={id:rest[0],x:rest[1].x,y:rest[1].y,moved:true,tap:false};
      return;
    }
    if(ui.stroke?.id===e.pointerId)return finishStroke(cancelled);
    const press=ui.press;
    if(press?.id!==e.pointerId)return;
    ui.press=null;
    if(!cancelled&&press.tap&&!press.moved)tap(toWorld(e.clientX,e.clientY));
  }
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  function key(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='+'||e.key==='='){e.preventDefault();return setZoom(ui.zoom*1.3)}
    if(e.key==='-'||e.key==='_'){e.preventDefault();return setZoom(ui.zoom/1.3)}
    if(e.key==='r'||e.key==='R'){
      if(view.tool!=='fence')return;
      view.axis=view.axis==='y'?'x':view.axis==='x'?'auto':'y';
      renderOptions();
      return say(view.axis==='auto'?'Fences follow the drag direction':view.axis==='x'?'Fences run east–west':'Fences run north–south','info');
    }
    const step=arrows[e.key];
    if(!step&&e.key!=='Enter'&&e.key!==' ')return;
    e.preventDefault();
    ui.hover=null;
    if(!ui.cursor){
      const r=ui.scroller.getBoundingClientRect();
      ui.cursor=centerOf(cellOf(toWorld(r.left+ui.scroller.clientWidth/2,r.top+ui.scroller.clientHeight/2)));
      if(step){drawCursor();return}
    }
    if(step){
      const from=cellOf(ui.cursor),to={
        i:clamp(from.i+step[0],Math.ceil(ui.x0/S),Math.floor((ui.x0+ui.w)/S)),
        j:clamp(from.j+step[1],Math.ceil(ui.y0/S),Math.floor((ui.y0+ui.h)/S))
      };
      ui.cursor=centerOf(to);
      reveal(ui.cursor);
      if(e.shiftKey&&tool().drag){
        const axis=step[0]?'x':'y';
        if(view.tool==='fence'&&view.axis==='auto')view.lastAxis=axis;
        const edit={...newEdit(view.tool),seen:new Set};
        const fence=view.tool==='fence'?view.axis==='auto'?axis:view.axis:'x';
        paint(edit,{...from,axis:fence});paint(edit,{...to,axis:fence});
        if(edit.done||edit.error)report(edit);
      }
      return drawCursor();
    }
    if(e.repeat)return;
    if(tool().drag){
      const edit={...newEdit(view.tool),seen:new Set},p=ui.cursor;
      const gate=view.tool==='erase'&&extraGateNear(p);
      if(gate)paint(edit,{gate});
      else paint(edit,{...cellOf(p),axis:view.tool==='fence'?view.axis==='auto'?view.lastAxis:view.axis:'x'});
      if(!edit.done&&!edit.error)say(view.tool==='erase'?'Nothing to remove here.':'Already built here.','info');
      else report(edit);
    }else tap(ui.cursor);
    drawCursor();
  }

  return {open};
})();
