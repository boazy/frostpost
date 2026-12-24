// The branch and Frostpost share world projection, camera, input and drawing scale.
const settlementMap=(()=>{
const K=iso,TAU=Math.PI*2;
const ART=.8,DEPOT_ART=.64,FOLK=.82,TRAIN=.8;
const MINE_ART={14:0,17:1,20:2};

const LABEL_RISE={14:80,15:68,16:72,17:62,18:64,19:80,20:66,21:74,[-1]:76};
const PILE={14:[62,24],15:[62,14],16:[60,20],17:[66,32],18:[60,16],19:[62,20],20:[64,26],21:[62,18]};
const CREW={14:[[-70,12,1],[48,42,-1]],17:[[-72,24,1],[48,48,-1]],20:[[-66,26,1],[58,42,-1]]};
const RAIL={bumper:[-421,-37],length:1200};
const layouts=new Map();
function layoutOf(site){
  let layout=layouts.get(site);
  if(layout)return layout;
  const sites=[],order=site.plots.map(p=>p.k);
  for(const point of site.plots){
    const {x,y}=project(point);
    sites[point.k]=[x,y];
  }
  order.sort((a,b)=>sites[a][1]-sites[b][1]);
  const rock=site===settlements[0]?['#8c6a5c','#6e4d42','#b98872']:['#a9b4c0','#7f8c9a','#cfd7de'];
  const r=rng(site.name),wild=[];
  for(let x=-1450;x<1900;x+=87)for(let y=-1300;y<1300;y+=84){
    const pos={x:x+r()*41,y:y+r()*40};
    if(pos.x>-415&&pos.x<965&&Math.abs(pos.y)<335)continue;
    const p=project(pos);
    wild.push({...p,tree:r()<.66?Math.floor(r()*5):-1,radius:12+25*r()});
  }
  wild.sort((a,b)=>a.y-b.y);
  layout={sites,order,rock,wild};
  layouts.set(site,layout);return layout;
}
function anchor(layout,k){return layout.sites[k]}
function hit(site,post,p){
  const layout=layoutOf(site);
  if(post)for(const grove of branchGroves){
    const q=project(grove);
    if(post[grove.resource?'bears':'trees']&&Math.hypot(q.x-p.x,q.y-22-p.y)<52)return grove;
  }
  const front=post&&branchLinked(state,site)&&site.fronts[post.district];
  if(front){
    const f=project(front);
    if(Math.abs(p.x-f.x)<74&&p.y>f.y-70&&p.y<f.y+62)return front;
  }
  for(const point of site.plots){
    if(point.k!==-1&&(!post||point.district>post.district))continue;
    const [x,y]=anchor(layout,point.k);
    if(Math.abs(p.x-x)<78&&p.y>y-LABEL_RISE[point.k]-34&&p.y<y+38)return point;
  }
}
// ---------------------------------------------------------------- cached surfaces
let density=1;
const sprites=new Map();
function sprite(key,x,y,w,h,ox,oy,fps,paint){
  let s=sprites.get(key);
  if(!s||s.d!==density){
    const image=document.createElement('canvas');
    image.width=Math.ceil(w*density);image.height=Math.ceil(h*density);
    s={image,brush:image.getContext('2d'),d:density,until:-1,phase:(sprites.size*.37)%1};
    sprites.set(key,s);
  }
  const stale=s.until<0||fps&&(elapsed>=s.until||s.until>elapsed+1/fps);
  if(stale){
    const main=c;c=s.brush;c.save();
    try{
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,s.image.width,s.image.height);
      c.setTransform(density,0,0,density,ox*density,oy*density);c.lineJoin=c.lineCap='round';
      paint();
    }finally{c.restore();c=main}
    s.until=fps?(Math.floor(elapsed*fps-s.phase)+1+s.phase)/fps:Infinity;
  }
  c.drawImage(s.image,x-ox,y-oy,w,h);
}

// ---------------------------------------------------------------- terrain
function rng(text){let h=2166136261;for(const ch of text)h=Math.imul(h^ch.charCodeAt(0),16777619);h>>>=0;return ()=>(h=Math.imul(h^h>>>15,2246822507)+1442695041>>>0)/4294967296}
const diamond=(x,y,rx,ry)=>[x-rx*K,y,x,y-ry*.5,x+rx*K,y,x,y+ry*.5];
function roadPoint(a,b,t){
  const mx=(a.x+b.x)/2+(b.y-a.y)*.12,my=(a.y+b.y)/2-(b.x-a.x)*.06,u=1-t;
  return [u*u*a.x+2*u*t*mx+t*t*b.x,u*u*a.y+2*u*t*my+t*t*b.y];
}
function boulder(x,y,s,pal){
  poly([x-s,y,x-s*.85,y-s*.7,x-s*.35,y-s*1.15,x+s*.4,y-s*1.05,x+s*.95,y-s*.45,x+s,y,x+s*.3,y+s*.3,x-s*.5,y+s*.28],pal[1],ink);
  poly([x+s*.4,y-s*1.05,x+s*.95,y-s*.45,x+s,y,x+s*.3,y+s*.3,x+s*.1,y-s*.4],pal[0]);
  poly([x-s*.85,y-s*.7,x-s*.35,y-s*1.15,x+s*.4,y-s*1.05,x+s*.1,y-s*.4,x-s*.5,y-s*.35],pal[2]);
  poly([x-s*.7,y-s*.85,x-s*.35,y-s*1.15,x+s*.4,y-s*1.05,x+s*.15,y-s*.78,x-s*.3,y-s*.82],snow);
}
function lamp(x,y){
  oval(x+2,y+1,6,2.4,'#3b6da633');
  line(x,y,x,y-34,ink,4);line(x,y,x,y-34,'#4c5a68',2);
  oval(x,y-38,9,8,'rgba(255,198,90,.28)');
  box(x-3.5,y-42,7,8,'#ffd27a',1.5,ink);box(x-4.5,y-44,9,2.5,'#36414d',1);
}
function pondArt(x,y){
  poly(diamond(x,y,58,56),'#b9dceb','#7fb3cd');
  poly(diamond(x+4,y-2,40,38),'#d3ecf6');
  line(x-26,y-2,x-8,y-8,'#ffffff',2);line(x+6,y+6,x+22,y,'#ffffff',1.6);
  for(const [dx,dy] of[[-50,2],[44,4],[0,-26]])boulder(x+dx,y+dy,6,['#7f8c9a','#a9b4c0','#cfd7de']);
}
function rails(){
  const [bx,by]=RAIL.bumper,ex=bx+RAIL.length*K,ey=by+RAIL.length*.5,nx=-K*4,ny=.5*4;
  // timber platform on the far side of the siding
  const at=(d,o,z=0)=>[bx+(d+o)*K,by+(d-o)*.5-z];
  const top=[...at(-6,10,5),...at(96,10,5),...at(96,30,5),...at(-6,30,5)];
  poly([...at(-6,10,0),...at(96,10,0),...at(96,10,5),...at(-6,10,5)],'#9d5d3c',ink);
  poly(top,'#d4a06c',ink);
  for(let d=2;d<96;d+=8)line(...at(d,10,5),...at(d,30,5),'#b8804f',1.1);
  poly([bx-nx*2,by-ny*2-2,ex-nx*2,ey-ny*2-2,ex+nx*2,ey+ny*2+2,bx+nx*2,by+ny*2+2],'#c9c2bb');
  for(let d=4;d<RAIL.length;d+=8){const x=bx+d*K,y=by+d*.5;line(x-nx*1.6,y-ny*1.6,x+nx*1.6,y+ny*1.6,'#7a5a43',3)}
  for(const o of[-1,1]){line(bx+nx*o,by+ny*o-1,ex+nx*o,ey+ny*o-1,ink,2.6);line(bx+nx*o,by+ny*o-1.4,ex+nx*o,ey+ny*o-1.4,'#b7c6cf',1)}
  // buffer stop
  box(bx-12,by-16,22,8,'#c0433a',2,ink);line(bx-8,by-12,bx+6,by-12,'#f6efe4',2);
  line(bx-8,by-8,bx-8,by+2,ink,3);line(bx+6,by-8,bx+6,by+4,ink,3);
}
function terrain(layout,site,post){
  const district=post?.district??0,right=branchEdges[district],width=right+352;
  for(const p of layout.wild){
    if(!visible(p.x,p.y))continue;
    if(p.tree>=0)place(p.x,p.y,pine,p.tree);
    else boulder(p.x,p.y,p.radius,layout.rock);
  }
  if(site===settlements[1])pondArt(-50,137);
  floorTile(-352,-264,width,528,'#a9c6d3','#849eaf');
  floorTile(-345,-257,width-14,514,'#e7f1f5');
  floorTile(-333,-26,width-32,52,'#c9b69b');
  for(let i=0;i<=district;i++)floorTile(i*352-26,-249,52,490,'#daceb8');
  if(district<branchClaims.length){
    c.setLineDash([10,6]);floorTile(right+6,-254,340,508,'#f3cf7924','#b48334');c.setLineDash([]);
    for(let j=0;j<12;j++){
      const p=project({x:right+105+j%3*72,y:-210+j*38});
      if(j%3===0)place(p.x,p.y,pine,j%5);
      else boulder(p.x,p.y,12+j%4*6,layout.rock);
    }
  }
  for(let x=-308;x<right;x+=88){
    const a=project({x,y:-264}),b=project({x,y:264});
    place(a.x,a.y,wall,{dx:88});place(b.x,b.y,wall,{dx:88});
  }
  for(let y=-220;y<264;y+=88){
    const a=project({x:-352,y}),b=project({x:right,y});
    place(a.x,a.y,wall,{dy:88});
    if(Math.abs(y)>44||district===branchClaims.length)place(b.x,b.y,wall,{dy:88});
  }
  for(const x of [-300,right-55]){
    const p=project({x,y:-45});lamp(p.x,p.y);
  }
  if(post&&branchLinked(state,site))rails();
}

// ---------------------------------------------------------------- buildings
const activity=new WeakMap();
// Progress counters advance only while a site produces; a recent change means busy.
function busy(post,k){
  let a=activity.get(post);
  if(!a){a={seen:[],at:[]};activity.set(post,a)}
  const p=post.progress[k];
  if(a.seen[k]!==p){if(a.seen[k]!==undefined)a.at[k]=elapsed;a.seen[k]=p}
  return a.at[k]!==undefined&&elapsed>=a.at[k]&&elapsed-a.at[k]<.5;
}
function buildingArt(k,open){
  if(k<0){c.scale(DEPOT_ART,DEPOT_ART);storehouse();return}
  c.scale(ART,ART);
  if(MINE_ART[k]!==undefined)mineArt(MINE_ART[k],open);
  else industrialWorkshop(k);
}
function building(layout,k,open,active){
  const [x,y]=anchor(layout,k);
  sprite(`b:${k}:${open?1:0}`,x,y,180,182,90,132,active?10:0,()=>buildingArt(k,open));
}
// A staked-out lot with lumber and a faint outline of the workshop to come.
function lot(layout,k){
  const [x,y]=anchor(layout,k);
  poly(diamond(x,y+4,66,62),'#e7f1f8','#c3d6e5');
  c.save();c.globalAlpha=.26;sprite(`b:${k}:1`,x,y,180,182,90,132,0,()=>buildingArt(k,true));c.restore();
  const corners=[[x-62,y+4],[x,y-30],[x+62,y+4],[x,y+38]];
  c.setLineDash([5,4]);c.beginPath();corners.forEach(([u,v])=>c.lineTo(u,v-5));c.closePath();c.strokeStyle='#c0433a';c.lineWidth=1.6;c.stroke();c.setLineDash([]);
  for(const [u,v] of corners){line(u,v,u,v-11,ink,3.4);line(u,v,u,v-11,'#c98a52',1.8);poly([u,v-11,u+6,v-9,u,v-7],'#e0503c')}
  for(let i=0;i<3;i++)box(x-36+i*2,y+8-i*3.4,28,4,'#e2b07a',1,ink);
  oval(x-22,y+1,14,3,snow);
  line(x+24,y+18,x+24,y-6,ink,3.4);line(x+24,y+18,x+24,y-6,'#9a5a3d',1.8);
  box(x+10,y-22,28,17,'#fff3d6',3,ink);place(x+24,y-13.5,()=>{c.scale(.7,.7);item(k)});
}

// ---------------------------------------------------------------- stock, crew, train
function pile(layout,k,count){
  if(!(count>0))return;
  const [x,y]=anchor(layout,k),[dx,dy]=PILE[k];
  place(x+dx,y+dy,()=>{c.scale(.7,.7);drawPile(k,count,20)});
  const bx=x+dx+18,by=y+dy-22;
  oval(bx,by,11,10,'#fff8df',ink);text(String(count),bx,by+.5,13,ink);
}
function crew(layout,k,working,T){
  const [x,y]=anchor(layout,k),index=MINE_ART[k];
  for(const [i,[dx,dy,face]] of CREW[k].entries()){
    const phase=working?(T/1.15+i*.43)%1:0;
    place(x+dx,y+dy,()=>{c.scale(FOLK,FOLK);actor(i?0:11,face,false,'pick',phase,index)});
  }
}
const trainFacingSet=new WeakSet();
function heading(o){if(!trainFacingSet.has(o)){trainFacing.set(o,{x:0,y:0,code:0});trainFacingSet.add(o)}}
const engine={moving:false},wagon={moving:false,load:0,cargo:null};
function train(post){
  const t=post.train,level=Math.min(2,Math.max(0,state.fleetLevel|0));
  heading(engine);heading(wagon);
  let run=0;
  if(t){const go=t.duration-t.left;run=go*go*18}
  const [bx,by]=RAIL.bumper,gap=48*TRAIN;
  if(run<RAIL.length+40){
    engine.moving=wagon.moving=!!t;
    wagon.cargo=t?t.k:null;wagon.load=t?wagonCapacity(state)*Math.min(1,t.count/10):0;
    const at=d=>[bx+d*K,by+d*.5];
    const [wx,wy]=at(22+run),[ex,ey]=at(22+gap+run);
    place(wx,wy,()=>{c.scale(TRAIN,TRAIN);drawWagon(wagon,level)});
    place(ex,ey,()=>{c.scale(TRAIN,TRAIN);drawLocomotive(engine,level)});
  }
  if(t)trainChip(t);
}
function trainChip(t){
  const [bx,by]=RAIL.bumper,x=bx+62,y=by-8,label=t.left>0?`${Math.ceil(t.left)}s`:'unloading';
  c.font='900 14px ui-rounded,system-ui,sans-serif';
  const w=Math.max(76,52+c.measureText(label).width);
  box(x-w/2,y-13,w,26,'#fff8df',13,ink);
  place(x-w/2+14,y,()=>{c.scale(.62,.62);item(t.k)});
  text(String(t.count),x-w/2+32,y+.5,13,ink);
  text(label,x+w/2-(w-46)/2,y+.5,14,'#2f6a8f');
  const k=t.duration?1-t.left/t.duration:1;
  box(x-w/2+8,y+7,(w-16)*k,2.4,'#f2a33a',1);
}

// ---------------------------------------------------------------- labels
function workLabel(k){return k<0?'Depot':remoteWorks[k]?.name??goods[k]}
function chip(layout,k,opts){
  const [ax,ay]=anchor(layout,k),x=ax,y=ay-LABEL_RISE[k],name=workLabel(k);
  c.font='900 17px ui-rounded,system-ui,sans-serif';
  const tw=c.measureText(name).width,w=tw+(k<0?24:50),h=30,l=x-w/2;
  c.save();
  if(opts.ghost){c.globalAlpha=.92;box(l,y-h/2,w,h,'#eef4f8',15);c.setLineDash([4,3]);box(l,y-h/2,w,h,'rgba(0,0,0,0)',15,ink);c.setLineDash([])}
  else box(l,y-h/2,w,h,opts.target?'#ffe6a6':'#fff8df',15,opts.target?'#b86d14':ink);
  c.restore();
  if(k>=0){
    oval(l+17,y,12,12,'#ffffff',ink);
    if(opts.progress>0){c.beginPath();c.arc(l+17,y,12,-Math.PI/2,-Math.PI/2+TAU*opts.progress);c.strokeStyle='#2fa36b';c.lineWidth=3;c.stroke()}
    place(l+17,y,()=>{c.scale(.68,.68);item(k)});
  }
  text(name,l+(k<0?w/2:33+tw/2),y+1,17,opts.ghost?'#5b7186':ink);
  if(opts.badge){
    c.font='900 13px ui-rounded,system-ui,sans-serif';
    const bw=c.measureText(opts.badge).width+12;
    box(x+w/2-bw+6,y-h/2-12,bw,18,'#ffcf4a',9,ink);text(opts.badge,x+w/2-bw/2+6,y-h/2-3,13,ink);
  }
}
function flow(a,b,T){
  for(let i=0;i<3;i++){
    const [x,y]=roadPoint(a,b,(T*.32+i/3)%1);
    oval(x,y,3.6,2.4,'#f2a33a',ink);
  }
}

// ---------------------------------------------------------------- player
function hero(player,post){
  const index=MINE_ART[player.mining]??0,p=project(player);
  place(p.x,p.y,()=>{
    oval(0,1,17,9,'#ffca4166','#f48b1c');
    const axe=player.mining===0||player.mining===1;
    if(player.phase>0&&!axe)industryArt.miningPose(player.phase,index,false).ground();
    actor(-1,player.face,player.moving,axe?'axe':'pick',player.phase,axe?player.mining:index);
    if(post)drawPack(-player.face,post.pack);
  });
}
function frontier(site,post){
  const front=site.fronts[post.district];
  if(!front)return;
  const p=project(front),claim=front.claim,remaining=claim.rocks-post.cleared;
  if(!remaining){
    place(p.x,p.y,priceTile,'Claim',claim.price,state.cash>=claim.price,0,destination===front);
    return;
  }
  for(let i=0;i<remaining;i++){
    const x=p.x+12+i%3*19,y=p.y-4+Math.floor(i/3)*18;
    boulder(x,y,17,layoutOf(site).rock);
  }
  text(`Clear · ${post.cleared}/${claim.rocks}`,p.x+16,p.y-38,15,ink,snow);
}
function drawFrame(site,post,player){
  const layout=layoutOf(site),working=[];
  terrain(layout,site,post);
  if(!post){
    for(const [raw] of site.chains)building(layout,raw,false,false);
    const p=project(branchYard);
    place(p.x,p.y,priceTile,'Found camp',site.price,state.cash>=site.price,0,true);
  }else{
    for(const k of site.products)working[k]=post.built[k]&&(busy(post,k)||player.mining===k);
    for(const chain of site.chains)for(let i=1;i<chain.length;i++)if(working[chain[i]]){
      flow(project(branchPoint(site,chain[i-1])),project(branchPoint(site,chain[i])),elapsed);
    }
    for(const k of layout.order){
      if(k<0){building(layout,k,true,false);continue}
      if(remoteWorks[k].district>post.district)continue;
      if(post.built[k])building(layout,k,true,working[k]);else lot(layout,k);
      if(post.auto[k])crew(layout,k,working[k],elapsed);
      pile(layout,k,post.stock[k]);
    }
    if(branchLinked(state,site)){train(post);frontier(site,post)}
    for(const grove of branchGroves){
      const count=post[grove.resource?'bears':'trees'];
      if(!count)continue;
      const p=project(grove);
      if(grove.resource)place(p.x,p.y,grizzly,false,elapsed,0);
      else for(let i=0;i<Math.min(3,count);i++)place(p.x+i*20-16,p.y+i*6,pine,i);
      text(`${count} ${grove.resource?'bears':'trees'}`,p.x,p.y-(grove.resource?40:72),13,ink,snow);
    }
    for(const chain of site.chains)for(const k of chain){
      const work=remoteWorks[k];
      if(work.district>post.district)continue;
      const built=!!post.built[k],raw=k===chain[0];
      const badge=!built?`$${work.price}`:raw&&!post.auto[k]&&branchLinked(state,site)?`Crew $${work.price}`:'';
      chip(layout,k,{ghost:!built,target:built&&post.target[chain[0]]===k,progress:working[k]?post.progress[k]/work.seconds:0,badge});
    }
    chip(layout,-1,{});
  }
  hero(player,post);
  if(destination){const p=project(destination);marker(p.x,p.y-85)}
}
function draw(site,post,player){
  const main=c;c=ctx;ctx.save();
  try{
    density=2;
    ctx.resetTransform();ctx.fillStyle='#d3ebfb';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale*ratio,0,0,scale*ratio,(W/2-cx*scale)*ratio,(H/2-cy*scale)*ratio);
    ctx.lineJoin=ctx.lineCap='round';
    drawFrame(site,post,player);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    drawSnowAndStick();
  }finally{ctx.restore();c=main}
}
return {draw,hit};
})();
