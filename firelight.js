// Frostpost firelight: the camp hearth (campfire -> district furnace), thawed earth around it and day/night light.
// World axes project as x -> (0.866, 0.5) and y -> (-0.866, 0.5); z rises straight up.
// drawHearth() draws relative to the projected hearth ground point supplied by place().
const firelight=(()=>{
const K=.866,PI=Math.PI,TAU=PI*2;
const STONE=['#ccd3da','#a3aebb','#76838f'];
const BRICK=['#c9714f','#b25a40','#863f30'];
const IRON=['#7d8a99','#566272','#3a4450'];
const BARK=['#b47645','#87532f','#5e3826'];
const CHAR=['#5d4a41','#3b2e29','#251d1a'];
const COPPER=['#eaa468','#bd6f3d','#8c4b2b'];
const S=[snow,'#d9ecf8','#b1d0e8'];
const END='#e8b27a',RING='#b8744a',SOOT='#231b19',ASH='#a8a19a',GLASS='#ffd27a';
const P=(x,y,z=0)=>[(x-y)*K,(x+y)*.5-z];
// Where the flame, hanging lantern and chimney mouth sit for each furnace level (screen offsets).
const SPOTS=[
  {fire:[0,-8],lamp:null,top:null},
  {fire:[-2,-11],lamp:P(0,-20,12),top:P(-2,-3,53)},
  {fire:[-13,-3],lamp:P(-13,-1,40),top:P(-13,-9,64)},
  {fire:[1.7,-4],lamp:P(-14,-4,31),top:P(-14,-14,92)}
];
const edgeAt=a=>1+.07*Math.sin(3*a+1.3)+.05*Math.sin(7*a+.4)+.035*Math.sin(13*a+2.2);
const EDGE=Array.from({length:56},(_,i)=>edgeAt(i/56*TAU));
// Fixed ground detail scattered around the hearth; revealed only where the snow has melted.
const PATCHES=(()=>{
  let s=29;const r=()=>(s=s*16807%2147483647)/2147483647;
  const out=[];
  for(let i=0;i<300;i++){
    const a=r()*TAU,d=640*Math.sqrt(r()),x=hearth.x+Math.cos(a)*d,y=hearth.y+Math.sin(a)*d;
    out.push({px:(x-y)*K,py:(x+y)/2,d,e:edgeAt(a),kind:Math.floor(r()*6),w:2+r()*4,v:r()});
  }
  return out.sort((p,q)=>p.py-q.py);
})();
const fx={owner:null,stamp:0,level:0,fire:0,ember:0,thaw:0,target:0,burst:0,lamp:0};

function sync(){
  if(fx.owner===state&&fx.stamp===elapsed)return;
  const heat=state.heat,R=heatRadius(state),want=R>0?Math.min(1,.45+heat.seconds/40):0;
  const d=daylight(state);
  fx.lamp=Math.min(1,Math.max(0,(1-d)*1.7-.25));fx.target=R;
  if(fx.owner!==state){
    Object.assign(fx,{owner:state,stamp:elapsed,level:heat.level,fire:want,ember:R>0?1:0,thaw:R,burst:0});
    return;
  }
  const dt=Math.min(.25,Math.max(0,elapsed-fx.stamp));fx.stamp=elapsed;
  fx.fire+=(want-fx.fire)*Math.min(1,dt*(want>fx.fire?2.5:.8));
  fx.ember=R>0?1:Math.max(0,fx.ember-dt*.07);
  fx.thaw+=(R-fx.thaw)*Math.min(1,dt*(R>fx.thaw?.5:.12));
  if(Math.abs(R-fx.thaw)<.5)fx.thaw=R;
  if(heat.level!==fx.level){fx.level=heat.level;fx.burst=1}
  fx.burst=Math.max(0,fx.burst-dt*.8);
}
const level=()=>Math.max(0,Math.min(3,state.heat.level|0));

// ---- drawing primitives (projected solids, same conventions as structures.js) ----
function F(pts,col,edge=ink){const a=[];for(const p of pts){const q=P(p[0],p[1],p[2]);a.push(q[0],q[1])}poly(a,col,edge)}
function L(p,q,col=ink,w=2){const a=P(p[0],p[1],p[2]),b=P(q[0],q[1],q[2]);line(a[0],a[1],b[0],b[1],col,w)}
function stick(p,q,w,col,hi){L(p,q,ink,w+2.2);L(p,q,col,w);if(hi)L(p,q,hi,Math.max(.8,w*.32))}
function fade(a,fn){c.save();c.globalAlpha*=a;fn();c.restore()}
function blk(x0,y0,z0,x1,y1,z1,pal,edge=ink){
  F([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],pal[2],edge);
  F([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],pal[1],edge);
  F([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],pal[0],edge);
}
function snowTop(x0,y0,x1,y1,z,h=2){blk(x0-.6,y0-.6,z,x1+.6,y1+.6,z+h,S)}
function drum(x,y,z,r,h,side,top,edge=ink){
  const [sx,sy]=P(x,y,z),rx=r*1.22,ry=r*.71;
  c.beginPath();c.moveTo(sx-rx,sy-h);c.lineTo(sx-rx,sy);c.ellipse(sx,sy,rx,ry,0,PI,0,true);c.lineTo(sx+rx,sy-h);c.closePath();fill(side,edge);
  oval(sx,sy-h,rx,ry,top,edge);
  return [sx,sy-h,rx,ry];
}
function hoop(sx,sy,rx,ry,col,w=1.6){c.beginPath();c.ellipse(sx,sy,rx,ry,0,0,PI);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function plane(ax,x,y,z,fn){const p=P(x,y,z);c.save();c.translate(p[0],p[1]);if(ax==='y')c.transform(K,.5,0,-1,0,0);else c.transform(-K,.5,0,-1,0,0);fn();c.restore()}
function cyl(ax,x,y,z,len,r,bark,end=END){
  const ex=ax==='x'?x+len:x,ey=ax==='x'?y:y+len,a=P(x,y,z),b=P(ex,ey,z),nx=(ax==='x'?-.5:.5)*1.22*r,ny=K*1.22*r;
  plane(ax,x,y,z,()=>oval(0,0,r,r,bark[1],ink));
  poly([a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,b[0]-nx,b[1]-ny,a[0]-nx,a[1]-ny],bark[1]);
  line(a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,ink,2);line(a[0]-nx,a[1]-ny,b[0]-nx,b[1]-ny,ink,2);
  line(a[0]-nx*.5,a[1]-ny*.5,b[0]-nx*.5,b[1]-ny*.5,bark[0],Math.max(1,r*.42));
  plane(ax,ex,ey,z,()=>{oval(0,0,r,r,end,ink);if(r>2.2)oval(0,0,r*.28,r*.28,end===END?RING:'#ff6a2a')});
}
// Horizontal mortar courses with staggered joints on a vertical face.
function courses(ax,f,s0,s1,z0,z1,col,step=4){
  const at=(s,z)=>ax==='y'?[s,f,z]:[f,s,z];
  let row=0;
  for(let z=z0;z<z1-.6;z+=step,row++){
    if(z>z0)L(at(s0,z),at(s1,z),col,1);
    const zt=Math.min(z1,z+step);
    for(let s=s0+(row%2?step*1.1:step*2.2);s<s1-1;s+=step*2.2)L(at(s,z),at(s,zt),col,1);
  }
}
function icicles(x0,y0,x1,y1,n,len=4){
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,l=len*(.6+.4*Math.sin(i*2.7+1));
    poly([x-1.3,y,x+1.3,y,x,y+l],'#eef9ff','#8fb3cb');
  }
}
function drift(sx,sy,w){oval(sx,sy,w,w*.42,S[1],'#9fbdd2');oval(sx-w*.15,sy-w*.1,w*.68,w*.24,snow)}
function scorch(r,frozen){
  oval(2,2,r*1.32,r*.76,'#2f5f8f22');
  oval(0,0,r*1.2,r*.69,frozen?'#c3d1db':'#5d4639');
  oval(0,0,r*.82,r*.47,frozen?'#a9b3ba':'#3d2e28');
}
function lamp(p,on){
  const [sx,sy]=p;
  line(sx,sy-3,sx,sy+1.5,'#36414d',1.2);
  poly([sx-3.6,sy+2.5,sx+3.6,sy+2.5,sx+2.2,sy-.5,sx-2.2,sy-.5],'#36414d',ink);
  box(sx-3,sy+2.5,6,7.5,on?GLASS:'#5d6873',1.5,ink);
  if(on)oval(sx,sy+6,1.3,2.1,'#fff3c4');
  line(sx,sy+3.5,sx,sy+9,'#36414d',1.1);
  box(sx-3.6,sy+10,7.2,2,'#36414d',1);
}

// ---- fire, sparks and smoke ----
function tongue(w,h,T,seed,col,edge){
  const a=Math.sin(T*12.3+seed)*h*.14,b=Math.sin(T*8.9+seed*1.7)*h*.12,d=Math.sin(T*6.1+seed*.6)*w*.25;
  c.beginPath();c.moveTo(-w,0);
  c.bezierCurveTo(-w*1.05,-h*.35,-w*.75+b,-h*.5,-w*.55+b,-h*.72);
  c.quadraticCurveTo(-w*.2,-h*.55,d+a,-h);
  c.quadraticCurveTo(w*.15,-h*.6,w*.5-b,-h*.66);
  c.bezierCurveTo(w*.75,-h*.45,w*1.05,-h*.3,w,0);
  c.quadraticCurveTo(0,h*.18,-w,0);
  fill(col,edge,1.6);
}
function flame(sx,sy,s,amt,seed=0){
  if(amt<.04)return;
  const T=elapsed,k=s*(.5+.5*amt);
  c.save();c.translate(sx,sy);c.scale(k,k);
  oval(0,0,10,3.6,'#ff6a2a');
  tongue(10,22+4*Math.sin(T*11+seed),T,seed,'#e2462c',ink);
  tongue(7.4,17+3*Math.sin(T*13+seed),T+1.7,seed+1,'#ff8a3d');
  tongue(4.8,12+2.4*Math.sin(T*15+seed),T+3.1,seed+2,'#ffd85e');
  oval(0,-2.5,2.6,2.8,'#fff4c2');
  c.restore();
}
function embers(sx,sy,rx,ry,amt){
  if(amt<.03)return;
  const base=c.globalAlpha;
  for(let i=0;i<7;i++){
    const a=i*2.4,x=sx+Math.cos(a)*rx*(.3+(i%3)*.25),y=sy+Math.sin(a)*ry*(.3+(i%3)*.25);
    c.globalAlpha=base*amt*(.55+.45*Math.sin(elapsed*(2.1+i*.37)+i));
    oval(x,y,1.8,1.1,i%2?'#ff5a2a':'#ffb347');
  }
  c.globalAlpha=base;
}
function sparks(sx,sy,n,rise,spread,amt){
  if(amt<.05)return;
  const base=c.globalAlpha;
  for(let i=0;i<n;i++){
    const p=(elapsed*(.6+(i%4)*.11)+i*.618)%1,sz=2.2*(1-p)+.6;
    c.globalAlpha=base*(1-p)*amt;c.fillStyle=i%3?'#ffd36b':'#ff8a3d';
    c.fillRect(sx+Math.sin(p*6+i*2.4)*spread*p+p*8-sz/2,sy-p*rise-sz/2,sz,sz);
  }
  c.globalAlpha=base;
}
// Puffs drift right and swell; drawn oldest first without allocating.
function smoke(sx,sy,s,amt,col,edge,n=6,spd=.28,rise=52){
  if(amt<.03)return;
  const T=elapsed*spd,f=T-Math.floor(T),i0=(Math.ceil((1-f)*n)-1+n)%n,base=c.globalAlpha;
  for(let j=0;j<n;j++){
    const i=(i0-j+n)%n,p=(f+i/n)%1,r=(3+p*10)*s;
    c.globalAlpha=base*Math.min(1,(1-p)*1.8)*Math.min(1,p*8)*.85*amt;
    oval(sx+(p*p*26+Math.sin(p*5+i*2.1)*3)*s,sy-(2+p*rise)*s,r,r*.86,col,edge);
  }
  c.globalAlpha=base;
}
const coal=()=>state.heat.burning==='Coal';
function plume(p,s,amt,n){
  if(coal())smoke(p[0],p[1],s,amt,'#8d97a3','#66717d',n,.3,58);
  else smoke(p[0],p[1],s,amt,'#e4ecf3','#9db3c7',n,.28,52);
}
// After the fire dies, a thin grey thread keeps rising while the embers cool.
function wisp(p){if(fx.fire<.2&&fx.ember>.05)smoke(p[0],p[1],.6,fx.ember*.7,'#c9d3dc','#a3b5c4',4,.22,40)}

// ---- level 0: campfire ----
const RING0=Array.from({length:11},(_,i)=>{const a=i/11*TAU+.35,r=12.5+Math.sin(i*3.1)*.8;return {x:Math.cos(a)*r,y:Math.sin(a)*r,w:4+Math.sin(i*1.7)*1.1,shade:i%3}}).sort((a,b)=>a.x+a.y-b.x-b.y);
const STICKS=Array.from({length:5},(_,i)=>{const a=i/5*TAU+.25;return [Math.cos(a)*8.5,Math.sin(a)*8.5]});
function stone(s,cold,amt){
  const [sx,sy]=P(s.x,s.y,0);
  oval(sx,sy-2.2,s.w*1.25,s.w*.85,STONE[s.shade],ink);
  oval(sx-1.2,sy-3.4,s.w*.6,s.w*.35,STONE[0]);
  if(amt>.05&&s.x+s.y<0)fade(.45*amt,()=>oval(sx,sy-1,s.w,s.w*.5,'#ff9a4a'));
  if(cold)oval(sx-.4,sy-2.2-s.w*.5,s.w*.85,s.w*.38,snow);
}
function campfire(){
  const amt=fx.fire,cold=amt<.05,frozen=cold&&fx.ember<.1;
  scorch(17,frozen);
  for(const [y,z] of [[-22,2.3],[-17.4,2.3],[-19.7,6.3]])cyl('x',-3,y,z,13,2.3,BARK);
  L([-3,-19.7,9],[10,-19.7,9],snow,2.6);
  for(const s of RING0)if(s.x+s.y<0)stone(s,frozen,amt);
  oval(0,0,10.5,6,cold?ASH:'#4a342b');
  embers(0,0,9,5,Math.max(amt,fx.ember*.8));
  if(cold){
    cyl('x',-7,-1,1.6,13,2.2,CHAR,fx.ember>.1?'#7a3a26':'#4a3a34');
    cyl('y',-1,-7,1.6,13,2.2,CHAR,fx.ember>.1?'#7a3a26':'#4a3a34');
  }else{
    for(const [x,y] of STICKS)if(x+y<0){stick([x,y,0],[x*.45,y*.45,8],2.6,BARK[1]);stick([x*.45,y*.45,8],[0,0,16],2.2,CHAR[0])}
    flame(0,-1,.95,amt);
    for(const [x,y] of STICKS)if(x+y>=0){stick([x,y,0],[x*.45,y*.45,8],2.6,BARK[1],BARK[0]);stick([x*.45,y*.45,8],[x*.15,y*.15,13],2.2,CHAR[0])}
  }
  for(const s of RING0)if(s.x+s.y>=0)stone(s,frozen,amt);
  cyl('y',-20,3,3,13,3,BARK);
  const [tx,ty]=drum(15,11,0,4.4,6,BARK[1],END);
  c.beginPath();c.ellipse(tx,ty,2.4,1.4,0,0,TAU);c.strokeStyle=RING;c.lineWidth=1;c.stroke();
  line(tx-1,ty-1,tx-9,ty-12,'#8e5a36',2.4);poly([tx-11,ty-15,tx-5,ty-14,tx-7,ty-9,tx-12,ty-10],IRON[0],ink);
  if(frozen){oval(tx,ty-.5,3.6,1.8,snow);drift(-18,10,7);drift(14,-12,6)}
  sparks(0,-14,6,46,7,amt);
  plume([0,-18],.8,amt*.7,5);wisp([0,-6]);
}

// ---- level 1: iron stove on a flagstone pad ----
function ironStove(){
  const amt=fx.fire,cold=amt<.05,frozen=cold&&fx.ember<.1;
  scorch(22,frozen);
  stick([-16,-24,0],[-16,-24,12],1.8,BARK[2]);stick([0,-24,0],[0,-24,14],1.8,BARK[2]);
  for(const [y,z] of [[-22.5,2.3],[-18.3,2.3],[-20.4,6.4],[-22.5,10.4]])cyl('x',-15,y,z,14,2.2,BARK);
  L([-15,-22.5,12.9],[-1,-22.5,12.9],snow,2.4);
  L([0,-24,13.5],[0,-20,13.5],'#36414d',1.6);
  lamp(SPOTS[1].lamp,fx.lamp>.3);
  blk(-17,-15,0,17,15,3,STONE);
  for(const s of [-6,6])L([s,-15,3],[s,15,3],STONE[2],1);
  L([-17,0,3],[17,0,3],STONE[2],1);L([-6,8,3],[17,8,3],STONE[2],1);
  for(const [x,y] of [[-5,-5],[5,-5],[-5,5],[5,5]])stick([x,y,3],[x*.8,y*.8,7],1.6,IRON[2]);
  drum(0,0,6,7,3,IRON[2],IRON[1]);
  const [sx,sy]=P(0,0,0);
  oval(sx,sy-14,11,9.5,IRON[1],ink);
  if(amt>.05)fade(.25*amt*(.85+.15*Math.sin(elapsed*9)),()=>oval(sx+1,sy-13,9,7.5,'#ff5a2a'));
  oval(sx-4.5,sy-17,3,5,IRON[0]);
  oval(sx-2,sy-11,4.6,3.9,cold?SOOT:'#ffb347',ink);
  if(!cold){fade(amt,()=>oval(sx-2,sy-10.4,3,2.4,'#ffe07a'));flame(sx-2,sy-8.8,.22,amt,4)}
  else embers(sx-2,sy-11,3,2,fx.ember);
  for(const o of [-2,0,2])line(sx-2+o,sy-14.4,sx-2+o,sy-7.6,IRON[2],1);
  drum(0,0,21,7.5,2.5,IRON[2],IRON[0]);
  const [px,py]=drum(-2,-3,23.5,2.6,26,IRON[1],IRON[0]);
  hoop(px,py+13,3.2,1.8,IRON[2],1.6);
  poly([px-6,py-1,px,py-6,px+6,py-1],IRON[2],ink);line(px-2,py,px-2,py-2,ink,1.2);line(px+2,py,px+2,py-2,ink,1.2);
  const [kx,ky]=drum(3,3,23.5,3.6,4.5,'#3b4652','#56626f');
  line(kx+4,ky+2,kx+8,ky-1,ink,2.4);line(kx+4,ky+2,kx+8,ky-1,'#56626f',1.2);
  c.beginPath();c.ellipse(kx,ky-1,3.4,4,0,PI,0);c.strokeStyle=ink;c.lineWidth=1.4;c.stroke();
  if(frozen){oval(kx,ky,3.3,1.6,snow);oval(px,py-3.5,4.6,1.6,snow);icicles(sx-9,sy-19,sx+9,sy-19,5,3);drift(-19,12,7)}
  else if(amt>.05)smoke(kx+8,ky-1,.45,amt*.8,'#f6f9fb','#c3d3df',4,.5,30);
  const [bx,by]=drum(12,9,3,3.2,5,IRON[1],SOOT);
  line(bx+1,by,bx+7,by-14,'#4b5562',1.6);
  sparks(SPOTS[1].top[0],SPOTS[1].top[1],4,30,5,amt*.7);
  plume(SPOTS[1].top,.9,amt,6);wisp(SPOTS[1].top);
}

// ---- level 2: steam furnace with brick firebox and boiler ----
function mouth(s){c.beginPath();c.moveTo(-5*s,0);c.lineTo(-5*s,5*s);c.arc(0,5*s,5*s,PI,0,true);c.lineTo(5*s,0);c.closePath()}
function steamFurnace(){
  const amt=fx.fire,cold=amt<.05,frozen=cold&&fx.ember<.1;
  scorch(24,frozen);
  // short brick stack at the back
  blk(-17,-13,0,-9,-5,62,BRICK);
  courses('y',-5,-17,-9,0,62,BRICK[2],5);courses('x',-9,-13,-5,0,62,'#6c3126',5);
  for(const z of [30,52])blk(-17.5,-13.5,z,-8.5,-4.5,z+1.6,IRON);
  blk(-18,-14,60,-8,-4,64,IRON);F([[-16,-12,64],[-10,-12,64],[-10,-6,64],[-16,-6,64]],SOOT);
  if(amt>.05)fade(.7*amt,()=>F([[-15,-11,64],[-11,-11,64],[-11,-7,64],[-15,-7,64]],'#ff7a3a',null));
  if(frozen)snowTop(-18,-14,-8,-4,64,1.6);
  L([-13,-5,41],[-13,-1,41],'#36414d',1.8);
  lamp(SPOTS[2].lamp,fx.lamp>.3);
  // coal scuttle behind the firebox
  blk(6,-22,0,18,-14,6,IRON);
  for(let i=0;i<6;i++){const [x,y]=P(8+i*1.7,-19+(i%2)*2.4,6.6);oval(x,y,2.2,1.4,i%2?'#2c2a2e':'#3d3a40',ink)}
  // firebox
  blk(-17,-13,0,13,11,14,BRICK);
  courses('y',11,-17,13,0,14,BRICK[2],3.5);courses('x',13,-13,11,0,14,'#6c3126',3.5);
  plane('y',-4,11,1.2,()=>{
    mouth(1.15);fill(SOOT,ink);
    if(!cold){
      c.save();mouth(1.1);c.clip();
      c.fillStyle='#ff9a3c';c.globalAlpha*=amt;c.fillRect(-6,0,12,6);
      c.scale(1,-1);flame(0,0,.42,amt,2);
      c.restore();
    }
    for(const u of [-3,0,3])line(u,.4,u,3,IRON[2],1.2);
  });
  if(cold)embers(-13,1,4,1.6,fx.ember);
  F([[-10.2,11,1.2],[-10.2,19,1.2],[-10.2,19,12],[-10.2,11,12]],IRON[1]);
  if(amt>.05)fade(.35*amt,()=>F([[-10.2,11,1.2],[-10.2,19,1.2],[-10.2,19,12],[-10.2,11,12]],'#ff9a4a',null));
  L([-10.2,17.5,6],[-10.2,18.5,6],IRON[2],2.2);
  F([[13,-4,2],[13,4,2],[13,4,6],[13,-4,6]],IRON[1]);
  // boiler on saddles
  for(const x of [-5,8])blk(x-1.5,-4,14,x+1.5,2,17,IRON);
  cyl('x',-8,-1,22,20,7,['#8f9cab','#5f6b7b','#3f4955'],'#6b7786');
  for(const x of [-4,1,6]){const a=P(x,-1,29.5);oval(a[0],a[1],.9,.9,IRON[2])}
  plane('x',12,-1,22,()=>{oval(0,0,3.2,3.2,'#f3ead2',ink);const a=.4+amt*1.6+Math.sin(elapsed*7)*.08*amt;line(0,0,Math.cos(a)*2.4,Math.sin(a)*2.4,'#c33',1.2)});
  const [dx,dy]=drum(1,-1,28.5,2.8,4,IRON[1],IRON[0]);
  stick([1,-1,32.5],[1,-1,35.5],1.2,COPPER[1]);
  if(frozen){oval(dx,dy,3,1.4,snow);snowTop(-17,-13,13,11,14,1.8);icicles(...P(-17,11,14),...P(13,11,14),8,4)}
  else{
    const puff=Math.max(0,Math.sin(elapsed*1.1))**6;
    smoke(dx,dy-4,.55,amt*puff,'#f8fbfd','#c3d3df',4,.6,34);
  }
  // shovel in a coal heap on the front corner
  const [hx,hy]=P(13,15,0);
  poly([hx-11,hy+2,hx-7,hy-5,hx-1,hy-7,hx+6,hy-4,hx+10,hy+2],'#2f2c31',ink);
  for(let i=0;i<5;i++)oval(hx-6+i*3.2,hy-3+(i%2)*2,1.5,1,'#5a5660');
  line(hx+1,hy-4,hx+7,hy-19,'#8e5a36',2.2);poly([hx-2,hy-1,hx+3,hy-1,hx+3.5,hy-6,hx-1.5,hy-6],IRON[0],ink);
  sparks(SPOTS[2].top[0],SPOTS[2].top[1],6,40,6,amt);
  plume(SPOTS[2].top,1.15,amt,7);wisp(SPOTS[2].top);
}

// ---- level 3: district furnace ----
function districtFurnace(){
  const amt=fx.fire,cold=amt<.05,frozen=cold&&fx.ember<.1;
  scorch(26,frozen);
  blk(-22,-20,0,22,20,5,STONE);
  for(const y of [-6,8])L([-22,y,5],[22,y,5],STONE[2],1);
  for(const x of [-8,7])L([x,-20,5],[x,20,5],STONE[2],1);
  courses('y',20,-22,22,0,5,STONE[2],2.5);
  // tall stack
  blk(-20,-20,5,-8,-8,88,BRICK);
  courses('y',-8,-20,-8,5,88,BRICK[2],6);courses('x',-8,-20,-8,5,88,'#6c3126',6);
  for(const z of [26,50,72])blk(-20.6,-20.6,z,-7.4,-7.4,z+1.8,IRON);
  blk(-21.5,-21.5,88,-6.5,-6.5,92,IRON);
  F([[-18.5,-18.5,92],[-9.5,-18.5,92],[-9.5,-9.5,92],[-18.5,-9.5,92]],SOOT);
  if(amt>.05)fade(.75*amt*(.8+.2*Math.sin(elapsed*6)),()=>F([[-17.5,-17.5,92],[-10.5,-17.5,92],[-10.5,-10.5,92],[-17.5,-10.5,92]],'#ff6a2a',null));
  if(frozen)snowTop(-21.5,-21.5,-6.5,-6.5,92,1.8);
  L([-14,-8,32.5],[-14,-4,32.5],'#36414d',1.8);
  lamp(SPOTS[3].lamp,fx.lamp>.3);
  stick([0,-3,31],[-9,-12,42],4.2,IRON[1],IRON[0]);
  // riveted boiler and firebox
  const [bx,by]=P(5,3,5),h=28,[tx,ty,rx,ry]=drum(5,3,5,14,h,IRON[1],IRON[0]);
  line(bx-rx*.55,by+ry*.82,bx-rx*.55,ty+ry*.82,'#9aa8b6',3);
  for(const q of [.12,.5,.88]){
    const y=by-h*q;hoop(bx,y,rx,ry,IRON[2],2.2);
    for(let i=1;i<8;i++){const a=i/8*PI;oval(bx+Math.cos(a)*rx,y+Math.sin(a)*ry-1.6,.8,.8,'#9aa8b6')}
  }
  if(amt>.05)fade(.18*amt,()=>oval(bx,by+ry-6,rx*.8,ry*1.1,'#ff5a2a'));
  const top=ty;drum(5,3,5+h,8,3,IRON[2],IRON[0]);
  c.beginPath();c.ellipse(tx,top-3,9.8,7,0,PI,0);fill(IRON[0],ink);oval(tx-3,top-6,2.6,1.6,'#a9b6c4');
  stick([5,3,h+12],[5,3,h+16],1.3,COPPER[1]);
  // gauge
  oval(bx-9,by-21,3.8,3.8,'#f3ead2',ink);
  {const a=PI*.8+amt*PI*1.1+Math.sin(elapsed*9)*.06*amt;line(bx-9,by-21,bx-9+Math.cos(a)*2.8,by-21+Math.sin(a)*2.8,'#c33',1.2)}
  // firebox door with glowing slots
  const fy=by+ry-19;
  box(bx-9,fy-1,18,15,IRON[2],3,ink);box(bx-7,fy+1,14,11,IRON[1],2,ink);
  for(let i=0;i<3;i++){
    const glow=cold?(fx.ember>.1?'#7a3a26':SOOT):(Math.sin(elapsed*(5+i)+i*2)>0?'#ffd85e':'#ff9a3c');
    box(bx-5+i*3.8,fy+3,2.4,6.5,glow,1,ink);
  }
  oval(bx+5,fy+7,1.2,1.2,'#c9d2dc');
  if(amt>.05)fade(.55*amt,()=>oval(bx,by+ry+1.5,12,3,'#ff9a4a'));
  // heating mains run off into the ground toward the camp
  stick([5,17,13],[5,23,13],3,COPPER[1],COPPER[0]);stick([5,23,13],[5,23,0],3,COPPER[1],COPPER[0]);
  stick([19,3,16],[25,3,16],3,COPPER[1],COPPER[0]);stick([25,3,16],[25,3,0],3,COPPER[1],COPPER[0]);
  for(const p of [P(5,23,1),P(25,3,1)])oval(p[0],p[1],4,2,IRON[2],ink);
  // coal heap with shovel on the plinth
  const [hx,hy]=P(19,-8,5);
  poly([hx-10,hy+3,hx-6,hy-5,hx,hy-8,hx+6,hy-5,hx+10,hy+3],'#2f2c31',ink);
  for(let i=0;i<5;i++)oval(hx-6+i*3,hy-3+(i%2)*2,1.5,1,'#5a5660');
  line(hx-2,hy-5,hx-7,hy-20,'#8e5a36',2.2);poly([hx-4,hy-1,hx+1,hy-1,hx+.5,hy-6,hx-4.5,hy-6],IRON[0],ink);
  if(frozen){
    oval(tx,top-5,7,3.4,snow);
    for(const [p,q] of [[P(5,17,13),P(5,23,13)],[P(19,3,16),P(25,3,16)]])icicles(p[0],p[1]+2,q[0],q[1]+2,3,3.5);
    drift(-24,16,8);drift(22,14,6);
  }else{
    const puff=Math.max(0,Math.sin(elapsed*.9+1))**8;
    smoke(tx,top-16,.6,amt*puff,'#f8fbfd','#c3d3df',4,.6,34);
    const leak=P(25,3,9);smoke(leak[0],leak[1],.35,amt*.6,'#f8fbfd','#c3d3df',3,.7,22);
  }
  sparks(SPOTS[3].top[0],SPOTS[3].top[1],8,52,8,amt);
  plume(SPOTS[3].top,1.5,amt,8);wisp(SPOTS[3].top);
}

// A ring of kicked-up snow and sparkles when the hearth is upgraded.
function burst(){
  const b=fx.burst,t=1-b,base=c.globalAlpha;
  for(let i=0;i<12;i++){
    const a=i/12*TAU,r=22+t*28,[x,y]=P(Math.cos(a)*r,Math.sin(a)*r,t*6);
    c.globalAlpha=base*b*.9;oval(x,y,5+t*8,3.5+t*5,snow,'#b6cddd');
  }
  for(let i=0;i<7;i++){
    const a=i*2.1+t*2,[x,y]=P(Math.cos(a)*16,Math.sin(a)*16,12+t*40+i*4),s=2.5+2*b;
    c.globalAlpha=base*b;poly([x,y-s*2,x+s*.5,y-s*.5,x+s*2,y,x+s*.5,y+s*.5,x,y+s*2,x-s*.5,y+s*.5,x-s*2,y,x-s*.5,y-s*.5],'#ffe58a');
  }
  c.globalAlpha=base;
}
const furnaceArt=[campfire,ironStove,steamFurnace,districtFurnace];
function preview(tier){
  sync();
  furnaceArt[tier]();
}
function hearthArt(){
  preview(level());
  if(fx.burst>0)burst();
}

// ---- thawed earth ----
const hearthCenter=project(hearth);
function touchesThaw(x,y,halfWidth,halfHeight){
  return Math.abs(hearthCenter.x-x)<=halfWidth+fx.thaw*1.41&&Math.abs(hearthCenter.y-y)<=halfHeight+fx.thaw*.82;
}
function thaw(){
  sync();
  const R=fx.thaw;
  if(R<3)return;
  if(terrainView){
    if(!touchesThaw(terrainView.x,terrainView.y,terrainView.r,terrainView.r))return;
  }else if(!touchesThaw(cx,cy,W/scale/2,H/scale/2))return;
  const p=project(hearth);
  c.save();c.translate(p.x,p.y);c.scale(1.2247,.7071);
  const g=c.createRadialGradient(0,0,0,0,0,R*1.15);
  g.addColorStop(0,'#5b3f2b');g.addColorStop(.3,'#6f4e35');g.addColorStop(.58,'#87664a');
  g.addColorStop(.7,'#94755a');g.addColorStop(.77,'#6f5c4e');g.addColorStop(.84,'rgba(152,160,164,.85)');
  g.addColorStop(.92,'rgba(200,220,232,.55)');g.addColorStop(1,'rgba(214,236,250,0)');
  c.fillStyle=g;c.beginPath();
  for(let i=0;i<EDGE.length;i++){
    const a=i/EDGE.length*TAU,r=R*1.12*EDGE[i];
    if(i)c.lineTo(Math.cos(a)*r,Math.sin(a)*r);else c.moveTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  c.closePath();c.fill();
  c.restore();
  const sheen=fx.fire>.1&&fx.lamp>.4?'#f0b878':'#c4e3f0';
  for(const pt of PATCHES){
    const q=pt.d/(R*pt.e);
    if(q>1.05||pt.d<36||!visible(pt.px,pt.py))continue;
    const x=pt.px,y=pt.py,w=pt.w;
    if(q>.86){if(pt.v<.7){oval(x,y,w*2.2,w*.9,'#cfe0ea');oval(x-w*.3,y-w*.25,w*1.5,w*.5,'#f4fbff')}}
    else if(q>.66&&pt.kind>2){oval(x,y,w*2.4,w*.85,'#5f7f95');oval(x-w*.5,y-w*.2,w*1.2,w*.3,sheen)}
    else if(pt.kind===0){oval(x,y,w,w*.6,'#7f7770','#4c443e');oval(x-w*.25,y-w*.2,w*.5,w*.28,'#a9a198')}
    else if(pt.kind===1){
      const col=pt.v>.5?'#9b9448':'#6f7a3a';
      line(x,y,x-3,y-5,col,1.4);line(x,y,x,y-6.5,col,1.4);line(x,y,x+3.2,y-4.6,col,1.4);
    }
    else if(pt.kind===2)oval(x,y,w*1.3,w*.6,'#4b3424');
    else if(pt.kind===3){line(x-w,y,x+w,y-1,'#5e3826',1.5);line(x-w*.2,y-.5,x+w*.4,y-w*.6,'#5e3826',1.1)}
    else if(pt.kind===4)oval(x,y,w*.9,w*.5,'#3f2c20');
    else {oval(x,y,w*.8,w*.4,'#a87d56');oval(x+w,y+1,w*.5,w*.3,'#a87d56')}
  }
  // Meltwater steams along the edge while the thaw is still spreading.
  const grow=Math.min(1,(fx.target-R)/40);
  if(grow>.05){
    const base=c.globalAlpha;
    for(let i=0;i<16;i++){
      const a=i/16*TAU+.2,r=R*.98*edgeAt(a),dx=Math.cos(a)*r,dy=Math.sin(a)*r,x=p.x+(dx-dy)*K,y=p.y+(dx+dy)/2;
      if(!visible(x,y))continue;
      const t=(elapsed*.45+i*.37)%1;
      c.globalAlpha=base*(1-t)*Math.min(1,t*4)*.4*grow;
      oval(x+t*6,y-t*22,5+t*7,3+t*4,'#ffffff');
    }
    c.globalAlpha=base;
  }
}

// ---- night, moonlight and warm light sources ----
let shade,shadeCtx;
function terrainKey(){
  sync();
  if(fx.thaw!==fx.target)return null;
  return fx.thaw*2+Number(fx.fire>.1&&fx.lamp>.4);
}
// A small set of radial masks replaces two gradient builds per light per frame.
const masks=new Map();
function lightMask(color){
  if(masks.has(color))return masks.get(color);
  const image=document.createElement('canvas');
  image.width=image.height=256;
  const brush=image.getContext('2d'),g=brush.createRadialGradient(128,128,0,128,128,128);
  const rgb=color||'0,0,0';
  g.addColorStop(0,`rgb(${rgb})`);g.addColorStop(color ? .4 : .45,`rgba(${rgb},${color ? .45 : .55})`);
  g.addColorStop(1,`rgba(${rgb},0)`);
  brush.fillStyle=g;brush.fillRect(0,0,256,256);masks.set(color,image);return image;
}
const lights=[];
// x,y world-projected; r radius; s darkness removed (0..1); col additive rgb; a additive alpha; q vertical squash.
function light(x,y,r,s,col,a,q){lights.push(x,y,r,s,col,a,q)}
const WARM='255,138,48',CORE='255,214,120',EMBER='255,84,40',LAMP='255,196,90',WINDOW='255,180,90';
function gatherLights(lampOn){
  lights.length=0;
  const hp=project(hearth),lv=level(),sp=SPOTS[lv],f=fx.fire;
  const fl=.92+.05*Math.sin(elapsed*17)+.03*Math.sin(elapsed*29+1);
  const fxp=hp.x+sp.fire[0],fyp=hp.y+sp.fire[1];
  if(fx.thaw>3)light(hp.x,hp.y,fx.thaw*1.22,.3*Math.max(f,fx.ember*.3),WARM,.12*f,.58);
  if(f>.02){
    light(fxp,fyp,(95+lv*30)*fl*(.6+.4*f),.97*f,WARM,.5*f,.62);
    light(fxp,fyp-4,(28+lv*6)*fl,0,CORE,.55*f,1);
  }
  if(fx.ember>.02&&f<.3)light(fxp,fyp,34,.5*fx.ember,EMBER,.35*fx.ember*(.8+.2*Math.sin(elapsed*2.3)),.62);
  if(sp.top&&f>.02)light(hp.x+sp.top[0],hp.y+sp.top[1],26+lv*4,.45*f,EMBER,.4*f,1);
  if(lampOn<.02)return;
  for(const s of state.streets.items)if(s.kind==='lamp'){
    const p=project(s),y=p.y-lampPostHeight,fl=.94+.04*Math.sin(elapsed*11+s.x)+.02*Math.sin(elapsed*23+s.y);
    light(p.x,y,96*fl,.85*lampOn,LAMP,.44*lampOn,.78);
    light(p.x,y,14,0,CORE,.5*lampOn,1);
    light(p.x,p.y+4,70*fl,.35*lampOn,WARM,.12*lampOn,.5);
  }
  if(sp.lamp)light(hp.x+sp.lamp[0],hp.y+sp.lamp[1]+6,62,.75*lampOn,LAMP,.42*lampOn,.75);
  // Lamp and window offsets follow the world building scale.
  const k=buildingScale;
  {
    const p=project(depot);
    light(p.x-16.6*k,p.y-14.4*k,58,.7*lampOn,LAMP,.38*lampOn,.75);
    light(p.x+6*k,p.y-10*k,46,.35*lampOn,WINDOW,.16*lampOn,.6);
  }
  state.plants.forEach((plant,i)=>{
    if(!plant)return;
    const p=project(plots[i]),o=[[0,-18],[-26.4,-28.5],[-22.5,-28]][i]||[0,-28];
    light(p.x+o[0]*k,p.y+o[1]*k,70,.7*lampOn,LAMP,.36*lampOn,.75);
    light(p.x+12*k,p.y-12*k,60,.35*lampOn,WINDOW,.16*lampOn,.6);
  });
  for(const b of state.counters)if(b.k!==null){
    const p=project(b);
    light(p.x-57.6*k,p.y-29.5*k,62,.7*lampOn,LAMP,.38*lampOn,.75);
    if(b.k===5){light(p.x-45*k,p.y-28*k,40,.5*lampOn,LAMP,.3*lampOn,.75);light(p.x-19*k,p.y-13*k,40,.5*lampOn,LAMP,.3*lampOn,.75)}
    light(p.x+4*k,p.y-14*k,56,.35*lampOn,WINDOW,.16*lampOn,.6);
  }
  if(state.shop){
    const p=project(carShop);
    light(p.x-15.2*k,p.y-19.8*k,62,.7*lampOn,LAMP,.38*lampOn,.75);
    light(p.x+8*k,p.y-14*k,60,.35*lampOn,WINDOW,.16*lampOn,.6);
  }
  for(const [i,site] of fuelSites.entries())if(i?state.heat.bunker:state.heat.shed){
    const p=project(site);
    light(p.x-21.9*k,p.y-19*k,58,.7*lampOn,LAMP,.36*lampOn,.75);
  }
  const h=project(renderPosition(clock,hero));
  light(h.x,h.y-16,62,.7*lampOn,LAMP,.3*lampOn,.7);
  for(const w of state.workers){const p=project(renderPosition(clock,w));light(p.x,p.y-16,44,.55*lampOn,LAMP,.22*lampOn,.7)}
  if(state.heat.stoker){const p=project(state.heat.stoker);light(p.x,p.y-16,44,.55*lampOn,LAMP,.22*lampOn,.7)}
  for(const site of cabins)if(state.village.homes[site.cabin]){
    const p=project(site),windows=cabinWindows(state.village.homes[site.cabin]);
    for(const [dx,dy] of windows)light(p.x+dx*k,p.y+dy*k,34,.52*lampOn,WINDOW,.27*lampOn,.72);
  }
}
function lighting(){
  sync();
  const d=daylight(state),n=1-d,dark=n*n*(3-2*n),tw=Math.sin(PI*d)**2;
  const A=.8*dark,T=.42*tw*(1-dark*.6),evening=state.clock>=12;
  const layers=worldRenderer?.active&&worldRenderer.lights;
  if(layers){
    const display=A+T<.015?'none':'';
    if(layers.shade.style.display!==display)layers.shade.style.display=layers.glow.style.display=display;
  }
  if(A+T<.015)return;
  const lampOn=Math.min(1,(dark+tw*.6)*1.5);
  gatherLights(lampOn);
  const k=Math.min(.5,900/W),ow=Math.ceil(W*k),oh=Math.ceil(H*k);
  if(!shade){shade=worldRenderer?.lights?.shade??document.createElement('canvas');shadeCtx=shade.getContext('2d')}
  if(shade.width!==ow||shade.height!==oh){shade.width=ow;shade.height=oh}
  const o=shadeCtx;
  o.setTransform(1,0,0,1,0,0);o.globalCompositeOperation='source-over';o.globalAlpha=1;o.clearRect(0,0,ow,oh);
  if(A>0){
    // Moonlight falls from the upper right: cooler and brighter there, deep blue below.
    const g=o.createRadialGradient(ow*.85,-oh*.2,0,ow*.85,-oh*.2,Math.hypot(ow,oh)*1.1);
    g.addColorStop(0,'#5d82c4');g.addColorStop(.5,'#2f4b88');g.addColorStop(1,'#1b2c5c');
    o.globalAlpha=A;o.fillStyle=g;o.fillRect(0,0,ow,oh);
  }
  if(T>0){
    const g=o.createLinearGradient(0,0,0,oh);
    if(evening){g.addColorStop(0,'#ff8a55');g.addColorStop(1,'#ffc27c')}
    else {g.addColorStop(0,'#ffa0b6');g.addColorStop(1,'#ffd6a2')}
    o.globalAlpha=T;o.fillStyle=g;o.fillRect(0,0,ow,oh);
  }
  o.globalAlpha=1;o.globalCompositeOperation='destination-out';
  for(let i=0;i<lights.length;i+=7){
    const s=lights[i+3];
    if(s<.01)continue;
    const sx=(W/2+(lights[i]-cx)*scale)*k,sy=(H/2+(lights[i+1]-cy)*scale)*k,rr=lights[i+2]*scale*k;
    if(sx<-rr||sy<-rr||sx>ow+rr||sy>oh+rr)continue;
    o.setTransform(1,0,0,lights[i+6],sx,sy);
    o.globalAlpha=s;o.drawImage(lightMask(null),-rr,-rr,rr*2,rr*2);
  }
  const main=c;
  if(layers){
    const image=layers.glow;
    if(image.width!==ow||image.height!==oh){image.width=ow;image.height=oh}
    c=image.getContext('2d');c.clearRect(0,0,ow,oh);
  }else{
    c.save();c.setTransform(ratio,0,0,ratio,0,0);c.globalAlpha=1;c.globalCompositeOperation='multiply';
    c.drawImage(shade,0,0,W,H);c.restore();
  }
  c.save();c.globalCompositeOperation='lighter';
  if(layers)c.setTransform(scale*k,0,0,scale*k,(W/2-cx*scale)*k,(H/2-cy*scale)*k);
  // Lift the blacks into moonlit blue so ink lines read as night, not void.
  if(dark>.02){c.fillStyle=`rgba(36,56,104,${.16*dark})`;c.fillRect(cx-W/scale/2,cy-H/scale/2,W/scale,H/scale)}
  const glow=Math.min(1,dark*1.1+tw*.5),vw=W/scale/2,vh=H/scale/2;
  if(glow>.02)for(let i=0;i<lights.length;i+=7){
    const a=lights[i+5]*glow,r=lights[i+2]*.85,x=lights[i],y=lights[i+1];
    if(a<.01||Math.abs(x-cx)>vw+r||Math.abs(y-cy)>vh+r)continue;
    c.save();c.translate(x,y);c.scale(1,lights[i+6]);
    c.globalAlpha=a;c.drawImage(lightMask(lights[i+4]),-r,-r,r*2,r*2);
    c.restore();
  }
  c.restore();c=main;
}
return {hearth:hearthArt,preview,thaw,lighting,terrainKey,touchesThaw};
})();

function drawHearth(){firelight.hearth()}
function drawThaw(){firelight.thaw()}
function drawLighting(){firelight.lighting()}
