// Frostpost structures: trading posts, workshops and the starting storehouse.
// World axes project as x -> (0.866, 0.5) and y -> (-0.866, 0.5); z rises straight up.
// Every drawing is relative to the projected ground centre supplied by place().
const structureArt=(()=>{
const K=.866,PI=Math.PI;
const W=['#f0bb7f','#d08c55','#9d5d3c'];          // fresh timber: top, lit (+y) face, shaded (+x) face
const D=['#c27f53','#9a5a3d','#70402f'];          // weathered timber
const PLY=['#f6c98f','#eab57c','#b97a4b'];        // sawn boards running along y (end grain faces +y)
const PLX=['#f6c98f','#cf8f57','#dca46c'];        // sawn boards running along x (end grain faces +x)
const PAPER=['#efdcb2','#d6bd8c','#b79c6a'];
const ICE=['#e2f6fd','#b7def0','#93c4dc'];
const R=['#a4644a','#6e3f31','#7f4a36'];          // shingles: slope, edges, courses
const S=[snow,'#d9ecf8','#b1d0e8'];
const ST=['#c3ccd6','#9daab8','#7a8a9c'];
const IR=['#77879a','#516173','#38434f'];
const GRAIN='#5b3428',END='#e8b27a',RING='#b8744a',GLOW='#ffd27a',FIRE='#ff8a3d',ROPE='#7a6a55',DARK='#4a2f2a';
const P=(x,y,z=0)=>[(x-y)*K,(x+y)*.5-z];
const ID=p=>p,SWAP=p=>[p[1],p[0],p[2]];
const sway=(a,m=.07)=>Math.sin(elapsed*1.7+a*.7)*m;

function paint(col,edge=ink,w=2){c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}}
function F(pts,col,edge=ink){const a=[];for(const p of pts){const q=P(p[0],p[1],p[2]);a.push(q[0],q[1])}poly(a,col,edge)}
function L(p,q,col=ink,w=2){const a=P(p[0],p[1],p[2]),b=P(q[0],q[1],q[2]);line(a[0],a[1],b[0],b[1],col,w)}
function stick(p,q,w,col){L(p,q,ink,w+2);L(p,q,col,w)}
function fade(a,fn){c.save();c.globalAlpha*=a;fn();c.restore()}
function blk(x0,y0,z0,x1,y1,z1,pal,edge=ink){
  F([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],pal[2],edge);
  F([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],pal[1],edge);
  F([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],pal[0],edge);
}
// Vertical face helpers: ax 'y' is the plane y=f (s runs along x), ax 'x' is the plane x=f (s runs along y).
const FP=(ax,f,s,z)=>ax==='y'?[s,f,z]:[f,s,z];
function fq(ax,f,s0,s1,z0,z1,col,edge=ink){F([FP(ax,f,s0,z0),FP(ax,f,s1,z0),FP(ax,f,s1,z1),FP(ax,f,s0,z1)],col,edge)}
function fl(ax,f,s0,z0,s1,z1,col,w=1.5){L(FP(ax,f,s0,z0),FP(ax,f,s1,z1),col,w)}
// Draw in local 2D coordinates of a vertical plane (u along the plane, v up).
function plane(ax,x,y,z,fn){const p=P(x,y,z);c.save();c.translate(p[0],p[1]);if(ax==='y')c.transform(K,.5,0,-1,0,0);else c.transform(-K,.5,0,-1,0,0);fn();c.restore()}

function drum(x,y,z,r,h,side,top){
  const [sx,sy]=P(x,y,z),rx=r*1.22,ry=r*.71;
  c.beginPath();c.moveTo(sx-rx,sy-h);c.lineTo(sx-rx,sy);c.ellipse(sx,sy,rx,ry,0,PI,0,true);c.lineTo(sx+rx,sy-h);c.closePath();paint(side);
  oval(sx,sy-h,rx,ry,top,ink);
  return [sx,sy-h,rx,ry];
}
function hoop(sx,sy,rx,ry,col,w=1.8){c.beginPath();c.ellipse(sx,sy,rx,ry,0,0,PI);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function barrel(x,y,z,r=5,h=11,snowy=false){
  const [sx,sy,rx,ry]=drum(x,y,z,r,h,'#a8653b','#d39a63'),by=sy+h;
  for(const o of[-.45,.1,.6])line(sx+rx*o,by+ry*Math.sqrt(1-o*o)-1,sx+rx*o,sy+ry*Math.sqrt(1-o*o)+1,'#7e4834',1);
  line(sx-rx*.75,by-2,sx-rx*.75,sy+ry*.6,'#c98a52',1.6);
  for(const q of[.2,.78])hoop(sx,by-h*q,rx,ry,'#3d4855',2);
  line(sx-rx*.6,sy-ry*.35,sx+rx*.6,sy+ry*.35,'#b07447',1);
  if(snowy){oval(sx-.5,sy-.8,rx*.82,ry*.78,snow,ink);oval(sx-1.5,sy-1.6,rx*.4,ry*.3,'#ffffff')}
}
function crate(x,y,z,s=10,h=s*.85,pal=W){
  blk(x,y,z,x+s,y+s,z+h,pal);
  fl('y',y+s,x,z+h-1.8,x+s,z+h-1.8,pal[2],1.2);fl('y',y+s,x,z+1.8,x+s,z+1.8,pal[2],1.2);
  fl('y',y+s,x+1.2,z+1.8,x+s-1.2,z+h-1.8,pal[2],1.8);
  fl('x',x+s,y+1.2,z+1.8,y+s-1.2,z+h-1.8,GRAIN,1.8);
  fl('x',x+s,y,z+h-1.8,y+s,z+h-1.8,GRAIN,1.2);
}
function sack(x,y,z,col='#d8b98a'){
  const [sx,sy]=P(x,y,z);
  c.beginPath();c.moveTo(sx-6,sy);c.quadraticCurveTo(sx-8.5,sy-9,sx-2.2,sy-11);c.lineTo(sx+2.2,sy-11);c.quadraticCurveTo(sx+8.5,sy-9,sx+6,sy);c.quadraticCurveTo(sx,sy+3,sx-6,sy);paint(col);
  poly([sx-2.4,sy-10.8,sx-1,sy-14,sx+1.2,sy-14,sx+2.4,sy-10.8],col,ink);
  line(sx-2.6,sy-10.6,sx+2.6,sy-10.6,'#7e4834',1.8);
  line(sx-4,sy-3,sx+.5,sy-7,'#b8956a',1.2);line(sx+1,sy-2,sx+4,sy-5,'#b8956a',1.2);
}
function cyl(ax,x,y,z,len,r,bark=D){
  const ex=ax==='x'?x+len:x,ey=ax==='x'?y:y+len,a=P(x,y,z),b=P(ex,ey,z),nx=(ax==='x'?-.5:.5)*1.22*r,ny=K*1.22*r;
  plane(ax,x,y,z,()=>oval(0,0,r,r,bark[1],ink));
  poly([a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,b[0]-nx,b[1]-ny,a[0]-nx,a[1]-ny],bark[1]);
  line(a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,ink,2);line(a[0]-nx,a[1]-ny,b[0]-nx,b[1]-ny,ink,2);
  line(a[0]-nx*.5,a[1]-ny*.5,b[0]-nx*.5,b[1]-ny*.5,bark[0],Math.max(1,r*.42));
  line(a[0]+nx*.45,a[1]+ny*.45,b[0]+nx*.45,b[1]+ny*.45,bark[2],1);
  plane(ax,ex,ey,z,()=>{oval(0,0,r,r,END,ink);if(r>2.6){c.beginPath();c.arc(0,0,r*.58,0,PI*2);c.strokeStyle=RING;c.lineWidth=1;c.stroke()}oval(0,0,r*.16,r*.16,RING)});
}
function drift(x,y,w){const [sx,sy]=P(x,y,0);c.beginPath();c.ellipse(sx,sy,w,w*.42,0,0,PI*2);paint(S[1]);oval(sx-w*.15,sy-w*.1,w*.7,w*.24,snow)}
function snowTop(x0,y0,x1,y1,z,h=2.2){blk(x0-.6,y0-.6,z,x1+.6,y1+.6,z+h,S)}
function snowLine(p,q,w=3.2){L([p[0],p[1],p[2]+.6],[q[0],q[1],q[2]+.6],ink,w+2);L([p[0],p[1],p[2]+.6],[q[0],q[1],q[2]+.6],snow,w)}
function smoke(x,y,z,s=1,col='#e4ecf3',n=6,spd=.28){
  const [sx,sy]=P(x,y,z),T=elapsed*spd,a=[];
  for(let i=0;i<n;i++)a.push([(T+i/n)%1,i]);
  a.sort((u,v)=>v[0]-u[0]);
  for(const [p,i] of a){const r=(3+p*9)*s;fade(Math.min(1,(1-p)*1.8)*.85,()=>oval(sx+(p*18+Math.sin(p*5+i*2.1)*3)*s,sy-(3+p*50)*s,r,r*.86,col,'#9db3c7'))}
}
function fire(x,y,z,s=1){
  const [sx,sy]=P(x,y,z),T=elapsed,f=Math.sin(T*13)*1.6,g=Math.sin(T*9.3+1)*1.4;
  c.save();c.translate(sx,sy);c.scale(s,s);
  fade(.3+.06*Math.sin(T*7),()=>oval(0,-4,16,8,'#ffb347'));
  poly([-7,0,-7+g,-8,-3,-5,f,-16,3,-7,6-g,-10,7,0],FIRE,ink);
  poly([-4,0,-3,-5,-.5,-3,f*.6,-10,2.5,-4,4,0],'#ffd85e');
  c.restore();
}
function lantern(x,y,z){
  const [sx,sy]=P(x,y,z),g=.85+Math.sin(elapsed*7+x)*.1;
  fade(.24*g,()=>oval(sx,sy+6,12,10,'#ffc65a'));
  poly([sx-3.6,sy+1.5,sx+3.6,sy+1.5,sx+2.2,sy-1.5,sx-2.2,sy-1.5],'#36414d',ink);
  box(sx-3,sy+1.5,6,7.5,GLOW,1.5,ink);
  line(sx,sy+2.5,sx,sy+8,'#36414d',1.2);
  box(sx-3.6,sy+9,7.2,2,'#36414d',1);
}
function fish(sx,sy,ang,s=1,body='#62dbdc',fin='#1c8cac'){
  c.save();c.translate(sx,sy);c.rotate(ang);c.scale(s,s);
  poly([-12,-4.5,-6.5,0,-12,4.5],fin,ink);oval(0,0,8,3.6,body,ink);
  line(-3,-1.2,5,-1.2,'#a9f2f0',1.2);oval(4.6,-.8,1,1,ink);
  c.restore();
}
function strip(sx,sy,len,col,ang=0){
  c.save();c.translate(sx,sy);c.rotate(ang);
  poly([-2,0,2,0,2.4,len*.55,1,len,-1.6,len*.8,-2.3,len*.4],col,'#4a2018');
  line(-.3,1.5,.3,len-2.5,'#c9714d',1);
  c.restore();
}
function slab(sx,sy,ang=0){
  c.save();c.translate(sx,sy);c.rotate(ang);
  poly([-1.5,0,1.5,0,1,3,4.5,8,4,14,0,17,-4,14,-4.5,8,-1,3],'#e98a5c',ink);
  line(0,4,0,15,'#ffc29a',1.4);line(-2.5,8,-1,12,'#c9603a',1);line(2.5,8,1,12,'#c9603a',1);
  c.restore();
}
function ham(sx,sy,ang){
  c.save();c.translate(sx,sy);c.rotate(ang);
  line(0,0,0,5,'#f4ecdc',3.4);
  oval(0,14,6.6,8.6,'#b8473d',ink);oval(-1.8,12.5,3.2,5,'#e2725f');
  oval(0,6.8,4.4,2,'#f6d8c8',ink);line(-2,18,2,20,'#8c3129',1.2);
  c.restore();
}
function bowl(x,y,z,full){
  const [sx,sy]=P(x,y,z);
  c.beginPath();c.ellipse(sx,sy-2,5,4.2,0,0,PI);c.closePath();paint('#3f7fb0');
  oval(sx,sy-2,5,1.9,full?'#f4e2bd':'#d9e6ee',ink);
  if(full){oval(sx-1.6,sy-2.2,1.1,.6,'#f08a3c');oval(sx+1.8,sy-1.7,1,.6,'#f08a3c');oval(sx+.3,sy-2.6,.8,.5,'#7fb04a')}
}
function stones(ax,f,s0,s1,z0,z1){
  for(let z=z0+4;z<z1-.5;z+=4)fl(ax,f,s0,z,s1,z,ST[2],1.1);
  for(let z=z0,r=0;z<z1-.5;z+=4,r++)for(let s=s0+(r%2?2.5:5.5);s<s1-.5;s+=6)fl(ax,f,s,z,s,Math.min(z+4,z1),ST[2],1.1);
}
function door(ax,f,s0,s1,z0,z1,pal=D){
  fq(ax,f,s0-1.6,s1+1.6,z0,z1+1.8,DARK);
  fq(ax,f,s0,s1,z0,z1,pal[1]);
  const n=Math.max(2,Math.round((s1-s0)/3.5));
  for(let i=1;i<n;i++){const s=s0+(s1-s0)*i/n;fl(ax,f,s,z0+.4,s,z1-.4,pal[2],1.2)}
  for(const z of[z0+3.5,z1-3.5])fl(ax,f,s0+.6,z,s1-.6,z,pal[2],2.6);
  fl(ax,f,s0+.8,z0+3.5,s1-.8,z1-3.5,pal[2],2.6);
  const p=P(...FP(ax,f,s1-2.2,(z0+z1)/2));oval(p[0],p[1],1.3,1.3,'#2b3038');
}
function win(ax,f,s0,s1,z0,z1,lit=true){
  fq(ax,f,s0-4.6,s0-1.2,z0-.5,z1+.5,D[2]);fq(ax,f,s1+1.2,s1+4.6,z0-.5,z1+.5,D[2]);
  fl(ax,f,s0-4.2,(z0+z1)/2,s0-1.6,(z0+z1)/2,GRAIN,1.2);fl(ax,f,s1+1.6,(z0+z1)/2,s1+4.2,(z0+z1)/2,GRAIN,1.2);
  fq(ax,f,s0-1.2,s1+1.2,z0-1.2,z1+1.2,DARK);
  fq(ax,f,s0,s1,z0,z1,lit?GLOW:'#35506b');
  if(lit)fade(.7+.12*Math.sin(elapsed*3+s0),()=>fq(ax,f,s0,s1,z0,(z0*2+z1)/3,'#ffad4f',null));
  else fq(ax,f,s0,(s0+s1)/2,(z0+z1)/2,z1,'#5d7c99',null);
  const sm=(s0+s1)/2,zm=(z0+z1)/2;fl(ax,f,sm,z0,sm,z1,DARK,1.8);fl(ax,f,s0,zm,s1,zm,DARK,1.8);
  fq(ax,f,s0-2.4,s1+2.4,z0-2.8,z0-1.2,snow);
}
// Snow blanket on a slope running from (vc,zr) down to (f,ze), across u in [a,b].
function sheet(M,a,b,vc,f,zr,ze,th,mid){
  const at=s=>[vc+(f-vc)*s,zr+(ze-zr)*s],edge=u=>mid+.07*Math.sin(u*.37+zr)+.04*Math.sin(u*1.13);
  const pts=[[a-1,vc,zr+th],[b+1,vc,zr+th]],n=Math.ceil((b-a+2)/3);
  for(let i=0;i<=n;i++){const u=b+1-(b-a+2)*i/n,[v,z]=at(edge(u));pts.push([u,v,z+th*.5])}
  F(pts.map(M),snow);
  const [v2,z2]=at(edge(b+1));
  F([[b+1,vc,zr+th],[b+1,v2,z2+th*.5],[b+1,v2,z2-.6],[b+1,vc,zr-.6]].map(M),S[2]);
}
// Gable roof with its ridge along axis ax (u), sloping across v; the +v slope and +u gable face the viewer.
function roof(ax,u0,u1,v0,v1,ze,zr,o){
  const M=ax==='x'?ID:SWAP,G=(pts,col,e)=>F(pts.map(M),col,e),Lm=(p,q,col,w)=>L(M(p),M(q),col,w);
  const vc=(v0+v1)/2,a=u0-o,b=u1+o,f=v1+o,k=v0-o,th=3,at=s=>[vc+(f-vc)*s,zr+(ze-zr)*s];
  G([[a,k,ze],[b,k,ze],[b,vc,zr],[a,vc,zr]],S[1]);
  G([[b,k,ze+1],[b,vc,zr+th],[b,vc,zr-th],[b,k,ze-th]],S[2]);
  G([[b,k,ze],[b,vc,zr],[b,vc,zr-th],[b,k,ze-th]],R[1]);
  G([[b,vc,zr],[b,f,ze],[b,f,ze-th],[b,vc,zr-th]],R[1]);
  G([[a,f,ze],[b,f,ze],[b,f,ze-th],[a,f,ze-th]],R[1]);
  G([[a,f,ze],[b,f,ze],[b,vc,zr],[a,vc,zr]],R[0]);
  for(let i=2;i<6;i++){const [v,z]=at(i/6);Lm([a,v,z],[b,v,z],R[2],1.3)}
  for(let i=2;i<6;i++){const [va,za]=at(i/6),[vb,zb]=at((i+1)/6);for(let u=a+(i%2?2:5);u<b-1;u+=6)Lm([u,va,za],[u,vb,zb],R[2],1.1)}
  Lm([a,f,ze-th*.5],[b,f,ze-th*.5],'#8a5440',1);
  sheet(M,a,b,vc,f,zr,ze,th,.52);
  for(let u=a+3;u<b-2;u+=5.5){const len=3+Math.abs(Math.sin(u*12.9))*5;G([[u-1.2,f,ze-th],[u+1.2,f,ze-th],[u,f,ze-th-len]],'#d3f0ff',null);Lm([u+.6,f,ze-th-.5],[u,f,ze-th-len+1],'#8fc3e3',.8)}
}
// Gable end wall reaching up under the roof line.
function gable(ax,u1,v0,v1,h,zr,o,col,M){
  const vc=(v0+v1)/2,zw=zr-(zr-h)*(v1-vc)/(v1+o-vc)-1,G=(pts,c2,e)=>F(pts.map(M),c2,e);
  G([[u1,v0,h],[u1,v1,h],[u1,v1,zw],[u1,vc,zr],[u1,v0,zw]],col);
  for(let v=v0+3.5;v<v1-1;v+=4.5)L(M([u1,v,h]),M([u1,v,zr-(zr-zw)*Math.abs(v-vc)/(v1-vc)-.8]),GRAIN,1.2);
  L(M([u1,v0,h]),M([u1,v1,h]),GRAIN,2.6);
}
// Log cabin: walls, notched corners, foundation, decorations (doors etc.) and roof.
function cabin(ax,u0,u1,v0,v1,h,zr,o,pal,deco,base=5){
  const M=ax==='x'?ID:SWAP,G=(pts,col,e)=>F(pts.map(M),col,e),Lm=(p,q,col,w)=>L(M(p),M(q),col,w);
  const sideC=pal[ax==='x'?1:2],endC=pal[ax==='x'?2:1],sideF=ax==='x'?'y':'x',endF=ax==='x'?'x':'y';
  G([[u1,v0,0],[u1,v1,0],[u1,v1,h],[u1,v0,h]],endC);
  gable(ax,u1,v0,v1,h,zr,o,endC,M);
  G([[u0,v1,0],[u1,v1,0],[u1,v1,h],[u0,v1,h]],sideC);
  for(let z=base+6;z<h-.5;z+=6){
    Lm([u0,v1,z-1.8],[u1,v1,z-1.8],pal[0],1.1);Lm([u1,v0,z-1.8],[u1,v1,z-1.8],pal[0],1);
    Lm([u0,v1,z],[u1,v1,z],GRAIN,1.6);Lm([u1,v0,z],[u1,v1,z],GRAIN,1.6);
  }
  if(base){
    G([[u0,v1,0],[u1,v1,0],[u1,v1,base],[u0,v1,base]],ST[ax==='x'?1:2]);
    G([[u1,v0,0],[u1,v1,0],[u1,v1,base],[u1,v0,base]],ST[ax==='x'?2:1]);
    stones(sideF,v1,u0,u1,0,base);stones(endF,u1,v0,v1,0,base);
  }
  for(let z=base+3;z<h;z+=6)for(const q of[[u0,v1],[u1,v1],[u1,v0]]){const p=P(...M([q[0],q[1],z]));oval(p[0],p[1],3.2,2.8,END,ink);oval(p[0],p[1],1.1,1,RING)}
  if(deco)deco();
  roof(ax,u0,u1,v0,v1,h,zr,o);
}
function wheel(ax,x,y,z,r,ang,rim=IR[1],spokes=6){
  plane(ax,x,y,z,()=>{
    c.rotate(ang);
    c.beginPath();c.arc(0,0,r,0,PI*2);c.arc(0,0,r*.76,0,PI*2,true);paint(rim);
    for(let i=0;i<spokes;i++){const a=i*PI*2/spokes;line(Math.cos(a)*r*.2,Math.sin(a)*r*.2,Math.cos(a)*r*.8,Math.sin(a)*r*.8,rim,2.2)}
    oval(0,0,r*.24,r*.24,IR[2],ink);
  });
}
function blade(r,ang){
  c.rotate(ang);
  const pts=[],n=Math.max(12,Math.round(r*2.4));
  for(let i=0;i<n;i++){const a=i/n*PI*2;pts.push(Math.cos(a)*r,Math.sin(a)*r,Math.cos(a+.13)*(r-2.2),Math.sin(a+.13)*(r-2.2))}
  poly(pts,'#b9c8d4',ink);oval(0,0,r-3.2,r-3.2,'#e1eaf0');
  c.beginPath();c.arc(0,0,r*.58,.3,1.4);c.moveTo(Math.cos(PI+.3)*r*.58,Math.sin(PI+.3)*r*.58);c.arc(0,0,r*.58,PI+.3,PI+1.4);c.strokeStyle='#9fb0bd';c.lineWidth=1.4;c.stroke();
  oval(0,0,r*.2,r*.2,IR[1],ink);
}
function shadowPad(rx,ry){oval(3,8,rx,ry,'#2f5f8f24')}

// ---------------------------------------------------------------- trading post
function hangs(k){
  const hook=(x,len)=>{L([x,26,35.5],[x,26,35.5-len],'#3b3f45',1.2);return P(x,26,35.5-len)};
  if(k===0){
    hook(-25,4);hook(3,4);
    fq('y',26,-27,5,27.5,31.5,'#c9d5de');
    const pts=[];for(let x=-27,i=0;x<=5;x+=2,i++)pts.push(P(x,26,i%2?26.2:27.5));
    c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const p of pts)c.lineTo(p[0],p[1]);c.strokeStyle=ink;c.lineWidth=1.3;c.stroke();
    fq('y',26,-30.5,-27,25,33,D[1]);fq('y',26,5,8.5,25,33,D[1]);
    const p=hook(14,3);c.beginPath();c.ellipse(p[0],p[1]+6,5,6,0,0,PI*2);c.ellipse(p[0],p[1]+6,3,4,0,0,PI*2,true);paint('#c9a46a');
    line(p[0]-4,p[1]+3,p[0]+4,p[1]+9,'#9c7a46',1);
  }
  if(k===1)for(const x of[-27,-13,1])ham(...hook(x,2),sway(x));
  if(k===2)for(const x of[-28,-18,-8,2]){const p=hook(x,1.5);c.save();c.translate(p[0],p[1]);c.rotate(sway(x));line(0,0,0,19,ROPE,1);for(let j=0;j<3;j++)fish(0,6.5+j*6,PI/2,.6);c.restore()}
  if(k===3){
    const a=hook(-24,2);c.save();c.translate(a[0],a[1]);c.rotate(sway(1,.04));poly([-2.5,2,3,2,4.5,19,-1.5,21],'#c9d5de',ink);box(-3.5,-3,7,6,D[1],2,ink);oval(0,0,1.5,1.2,ink);c.restore();
    const b=hook(-8,2);c.save();c.translate(b[0],b[1]);c.rotate(sway(2,.04));poly([-1,0,1.5,0,1.5,14,10,14,10,16.5,-1,16.5],'#9aa9b5',ink);c.restore();
    const d=hook(8,10);c.save();c.translate(d[0],d[1]);c.rotate(sway(3,.05));poly([0,0,2.6,3.5,0,9,-2.6,3.5],'#e0a945',ink);c.restore();
  }
  if(k===4)for(const [xa,xb] of[[-31,-17],[-15,-1],[1,15]]){
    hook(xa,1);hook(xb,1);
    const pts=[];for(let i=0;i<=10;i++){const s=i/10;pts.push(P(xa+(xb-xa)*s,26,34.5-4*Math.sin(PI*s)))}
    c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const p of pts)c.lineTo(p[0],p[1]);c.strokeStyle=ROPE;c.lineWidth=1.2;c.stroke();
    for(const s of[.2,.4,.6,.8]){const p=P(xa+(xb-xa)*s,26,34.5-4*Math.sin(PI*s));strip(p[0],p[1],8+s*3,s===.4||s===.8?'#a54a2c':'#8e3b25',sway(xa+s*9,.1))}
  }
  if(k===5){
    for(const x of[-26,4]){hook(x,2);lantern(x,26,33.5)}
    for(const x of[-15,-6]){const p=hook(x,2);c.save();c.translate(p[0],p[1]);c.rotate(sway(x));poly([-1.5,0,1.5,0,4.5,10,0,12,-4.5,10],'#6f9a4c',ink);line(-2,1.5,2,1.5,'#c9714d',1.6);line(0,4,0,11,'#4f7a34',1);c.restore()}
  }
}
function counterGoods(k){
  const z=22;
  if(k===0){
    const [sx,sy]=drum(-24,17,z,4.6,5,D[1],END);
    c.beginPath();c.ellipse(sx,sy,3.4,1.9,0,0,PI*2);c.strokeStyle=RING;c.lineWidth=1;c.stroke();
    line(sx+1,sy-1,sx+9,sy-13,ink,5.4);line(sx+1,sy-1,sx+9,sy-13,'#d49a5e',3.2);
    poly([sx-5,sy+.5,sx+3,sy-1,sx+3.5,sy-5.5,sx-3.5,sy-5],'#aebdca',ink);line(sx-4.5,sy,sx-3.2,sy-4.6,'#eef4f8',1.2);
    cyl('x',-12,15,z+2,13,2);cyl('x',-12,18.5,z+2,13,2);cyl('x',-11,16.7,z+5.4,12,2);
    L([-6,14.5,z+.6],[-6,20,z+.6],'#c99a52',1.6);
  }
  if(k===1){
    blk(-31,13.5,z,-22,20,z+4,PAPER);L([-26.5,13.5,z+4],[-26.5,20,z+4],ROPE,1.2);L([-31,16.7,z+4],[-22,16.7,z+4],ROPE,1.2);fl('y',20,-26.5,z,-26.5,z+4,ROPE,1.2);
    blk(-29,14.5,z+4,-23,19,z+7,PAPER);L([-26,14.5,z+7],[-26,19,z+7],ROPE,1.2);
    blk(-16,13.5,z,4,20.5,z+1.6,W);
    const [mx,my]=P(-10,17,z+1.6);oval(mx,my-1.5,5.5,3.2,'#c0473d',ink);oval(mx-1,my-2.2,3,1.6,'#e8786a');oval(mx+3.4,my-1.6,1.4,1.4,'#f6d8c8');
    F([[-3,14.2,z+1.7],[2.5,14.2,z+1.7],[2.5,18.2,z+1.7],[-3,18.2,z+1.7]],'#c3d0da');
    stick([-3,16,z+2],[-8.5,15,z+2],1.6,'#5e3428');
  }
  if(k===2){
    blk(-31,13.5,z,-5,20.5,z+2,ICE);
    for(const [x,y] of[[-29,15],[-21,19],[-13,15.5],[-8,19.5]]){const p=P(x,y,z+2);oval(p[0],p[1],1.6,1,'#ffffff')}
    for(const x of[-25,-17,-9]){const p=P(x,17,z+2.4);fish(p[0],p[1],PI/6,.72)}
    crate(1,13.5,z,7,5,W);for(const x of[3,6]){const p=P(x,17,z+5);fish(p[0],p[1]-1,-PI/2.6,.45)}
  }
  if(k===3){
    F([[-31,14,z+.1],[-17,14,z+.1],[-17,18.5,z+.1],[-31,16.5,z+.1]],'#cfdae2');
    const pts=[];for(let s=0,i=0;s<=1;s+=1/12,i++)pts.push(P(-31+14*s,16.5+2*s+(i%2?.7:0),z+.1));
    c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(const p of pts)c.lineTo(p[0],p[1]);c.strokeStyle=ink;c.lineWidth=1.2;c.stroke();
    blk(-17,14,z,-12,19,z+1.8,D);
    F([[-9,13.5,z+.1],[-7.5,13.5,z+.1],[-7.5,20,z+.1],[-9,20,z+.1]],'#9aa9b5');F([[-9,18.5,z+.1],[0,18.5,z+.1],[0,20,z+.1],[-9,20,z+.1]],'#9aa9b5');
    blk(3,13.5,z,17,17,z+2,PLX);blk(4,17.5,z,16,21,z+2,PLX);blk(5,15,z+2,15.5,19,z+4,PLX);
  }
  if(k===4){
    for(const x of[-29,-22.5,-16]){const [sx,sy,rx,ry]=drum(x,17,z,2.7,6,'#a3442b','#c45d3c');drum(x,17,z+6,2.9,1.6,IR[1],IR[0]);line(sx-rx*.6,sy+4,sx-rx*.6,sy+8,'#ffd2b8',1.2)}
    blk(-9,13.5,z,4,19.5,z+2.6,['#b4573a','#8e3b25','#6e2c1c']);
    L([-6,13.5,z+2.6],[-6,19.5,z+2.6],ROPE,1.2);L([1,13.5,z+2.6],[1,19.5,z+2.6],ROPE,1.2);
    blk(-7,14.5,z+2.6,3,18.5,z+4.8,['#c4633f','#9c442b','#743222']);L([-2,14.5,z+4.8],[-2,18.5,z+4.8],ROPE,1.2);
    blk(7,14,z,15,19,z+1.2,W);
  }
  if(k===5){
    for(let i=0;i<3;i++)bowl(-28,17,z+i*2.2,false);
    bowl(-18,15.5,z,true);bowl(-10,18.5,z,true);
    const [bx,by]=P(0,16,z);oval(bx,by-3,6,3.6,'#d9923f',ink);line(bx-3,by-4.5,bx-1.5,by-2,'#f3c27a',1.3);line(bx,by-5,bx+1.5,by-2.5,'#f3c27a',1.3);line(bx+3,by-4.5,bx+4,by-2.5,'#f3c27a',1.3);
    const [jx,jy,rx]=drum(10,17,z,2.8,7,'#5d8fb5','#7aaad0');drum(10,17,z+7,1.5,2,'#5d8fb5','#2f4c66');
    c.beginPath();c.ellipse(jx+rx,jy+3.5,2.2,2.6,0,-PI/2,PI/2);c.strokeStyle=ink;c.lineWidth=1.6;c.stroke();
  }
}
function bayGoods(k){
  const z=4;
  if(k===0){
    cyl('y',27,-12,z+5.5,30,5.5);cyl('y',37.5,-12,z+5.5,30,5.5);cyl('y',32.2,-12,z+14.6,30,5.5);
    snowLine([32.2,-12,z+20.1],[32.2,18,z+20.1]);
    blk(40,8,z,42,10,z+9,D);
  }
  if(k===1){
    barrel(33,-8,z,5,11);
    const [sx,sy]=drum(29,8,z,7,12,D[1],END);
    c.beginPath();c.ellipse(sx,sy,5.6,3.2,0,0,PI*2);c.strokeStyle=RING;c.lineWidth=1;c.stroke();
    c.save();c.translate(sx-2,sy-2);c.rotate(-.35);line(-9,0,-4,0,'#f4ecdc',3);oval(2,0,8,5,'#b8473d',ink);oval(1,-1.5,5,2.2,'#e2725f');oval(-5.5,0,2,3,'#f6d8c8',ink);c.restore();
    poly([sx+4,sy+1,sx+11,sy-2,sx+11,sy-8,sx+4,sy-6],'#aebdca',ink);line(sx+10,sy-5,sx+15,sy-10,ink,4.4);line(sx+10,sy-5,sx+15,sy-10,'#6d3d2d',2.4);
  }
  if(k===2){
    const [sx,sy]=drum(32,-6,z,6,12,'#a8653b','#3d6f86');
    for(const q of[.2,.78])hoop(sx,sy+12-12*q,7.3,4.3,'#3d4855');
    for(const [dx,a] of[[-3,-1.9],[1,-1.35],[4,-1.7]])fish(sx+dx,sy-1,a,.5);
    blk(22,6,z,38,18,z+8,W);fl('y',18,23,z+1.5,37,z+6.5,W[2],1.6);fl('x',38,7,z+1.5,17,z+6.5,GRAIN,1.6);
    F([[23,7,z+8.1],[37,7,z+8.1],[37,17,z+8.1],[23,17,z+8.1]],ICE[0]);
    for(const [x,y] of[[26,12],[31,10],[34,14.5]]){const p=P(x,y,z+8.4);fish(p[0],p[1],PI/6+(x%3)*.2,.6)}
  }
  if(k===3){
    for(let l=0;l<4;l++){
      const z0=z+l*3.6;
      for(const y of[-10,2,14])blk(21.5,y,z0,38.5,y+2,z0+1,D);
      for(let b=0;b<3;b++)blk(22+b*5.4,-12,z0+1,27+b*5.4,18,z0+3.6,PLY);
    }
    L([24.5,-12,z+14.4],[24.5,18,z+14.4],'#ffe1b0',1);
  }
  if(k===4){
    const leg=(x,y)=>stick([x,y,z],[x,-3,z+25],2,D[1]);
    leg(24,-10);leg(36,-10);
    const [sx,sy]=drum(30,-3,z,3.6,4,IR[1],IR[2]);fade(.6+.2*Math.sin(elapsed*6),()=>oval(sx,sy,3,1.6,'#ff8a3d'));
    for(const [zr,len] of[[z+24,9],[z+15,7]]){
      stick([22,-3,zr],[38,-3,zr],1.6,D[0]);
      for(let x=24.5;x<36;x+=2.6){const p=P(x,-3,zr);strip(p[0],p[1],len+(x*7%3),x%5.2<2.6?'#8e3b25':'#a54a2c',sway(x,.05))}
    }
    leg(24,4);leg(36,4);
    smoke(30,-3,z+5,.45,'#d7dfe6',4,.4);
  }
  if(k===5){
    blk(22,-10,z,38,6,z+8,ST);stones('y',6,22,38,z,z+8);stones('x',38,-10,6,z,z+8);
    fq('y',6,26,34,z+.5,z+6,'#2a1c1c');
    fade(.75+.2*Math.sin(elapsed*9),()=>fq('y',6,27,33,z+.5,z+4,'#ff9a3c',null));
    const [sx,sy,rx,ry]=drum(30,-2,z+8,5.8,8,IR[2],IR[1]);
    oval(sx,sy+.4,rx*.8,ry*.75,'#f2dfb4',ink);
    for(let i=0;i<3;i++){const t=(elapsed*1.3+i/3)%1;fade(1-t,()=>oval(sx-3+i*3,sy-t*1.5,.8+t*1.2,.6+t,'#fff6e0',ink))}
    line(sx+rx*.4,sy-1,sx+rx+4,sy-9,ink,3.4);line(sx+rx*.4,sy-1,sx+rx+4,sy-9,'#9aa9b5',1.6);
    cyl('x',23,10,z+2.2,11,2.2);cyl('x',23,14.5,z+2.2,11,2.2);cyl('x',24,12.3,z+6,10,2.2);
    smoke(30,-2,z+17,.6,'#ffffff',5,.45);
  }
}
function post(k){
  k=Math.min(5,Math.max(0,k|0));
  const A=[['#7c9a4a','#56702f'],['#c4503f','#8c3129'],['#3796ab','#226a7c'],['#e0aa4c','#a8752a'],['#b8643a','#7d4026'],['#4a80b6','#30588a']][k],CR='#f1e4c4';
  shadowPad(66,30);
  drift(-44,-6,8);
  blk(-40,-25,0,40,25,4,W);
  for(let y=-25+6.25;y<25;y+=6.25)L([-40,y,4],[40,y,4],'#c07f4b',1.2);
  for(let x=-30;x<40;x+=20)fl('y',25,x,.6,x,3.4,W[2],1.2);
  F([[-40,-25,4.1],[12,-25,4.1],[6,-21,4.1],[-12,-18,4.1],[-34,-19,4.1]],S[1],null);
  // open-air back stock, dusted with snow
  crate(-37,-24.5,4,8.5);snowTop(-37,-24.5,-28.5,-16,11.2,1.6);
  crate(-27.5,-24,4,8);crate(-34,-23,11.2,7);snowTop(-34,-23,-27,-16,17.2,1.6);
  barrel(14,-20,4,4.4,9,true);barrel(25,-21,4,4.2,9,true);
  // back posts and covered stock
  for(const x of[-37,37])blk(x-2.2,-16.2,4,x+2.2,-11.8,46.5,D);
  barrel(-24,-6,4,5,12);crate(-13,-11,4,10);sack(0,-3,4);
  // counter
  blk(-33,13,4,18,21,19.5,D);
  for(let x=-29;x<18;x+=4.6)fl('y',21,x,6,x,19,GRAIN,1.2);
  fq('y',21,-33,18,4,6,D[2]);
  fl('y',21,-31,8,-12,17,D[2],2.6);fl('y',21,-10,17,9,8,D[2],2.6);
  blk(-34,12,19.5,19,22.5,22,W);
  fl('y',22.5,-34,20.8,19,20.8,'#ffd29c',1);
  drift(-30,24,6);
  counterGoods(k);
  bayGoods(k);
  // front posts, knee braces and eave beam
  for(const x of[-37,37]){blk(x-2.2,21.8,4,x+2.2,26.2,38.6,D);stick([x,24,27],[x+(x<0?8:-8),24,35.5],2,D[1])}
  blk(-44,24.5,35.5,44,27,38.4,D);
  hangs(k);
  stick([-37,26.2,31],[-37,29.5,31],1.4,'#36414d');lantern(-37,29.5,31);
  // canvas awning sloping down toward the customer
  const a=-45,b=45,y0=-16,y1=28,zb=47,zf=38,n=8,wd=(b-a)/n,zA=y=>zb+(zf-zb)*(y-y0)/(y1-y0);
  F([[b,y0,zb],[b,y1,zf],[b,y1,zf-1.6],[b,y0,zb-1.6]],A[1]);
  for(let i=0;i<n;i++){const xa=a+i*wd;F([[xa,y0,zb],[xa+wd,y0,zb],[xa+wd,y1,zf],[xa,y1,zf]],i%2?CR:A[0],null)}
  for(let i=1;i<n;i++){const x=a+i*wd;L([x,y0,zb],[x,y1,zf],'#2437492e',1.2)}
  F([[a,y0,zb],[b,y0,zb],[b,y1,zf],[a,y1,zf]],'#0000');
  sheet(ID,a,b,y0,y1,zb,zf,2.2,.6);
  const tab=(pt,col)=>{const pts=[];for(let j=0;j<=6;j++)pts.push(pt(j/6,0));for(let j=6;j>=0;j--)pts.push(pt(j/6,1.6+3*Math.sin(PI*j/6)));F(pts,col)};
  for(let j=0;j<4;j++){const ya=y0+j*11;tab((s,d)=>{const y=ya+11*s;return[b,y,zA(y)-d]},j%2?CR:A[1])}
  for(let i=0;i<n;i++){const xa=a+i*wd;tab((s,d)=>[xa+wd*s,y1,zf-d],i%2?CR:A[0])}
  for(const x of[-46,46]){L([x*.98,y1,zf-1],[x*1.02,y1+7,0],ROPE,1.2);blk(x*1.02-1,y1+6,0,x*1.02+1,y1+8,3,D)}
}

// ---------------------------------------------------------------- workshops
function sawmill(){
  const T=elapsed;
  shadowPad(88,44);
  drift(-46,-14,8);
  blk(-40,-30,0,18,6,3,D);
  for(let y=-24;y<6;y+=6)L([-40,y,3],[18,y,3],GRAIN,1.1);
  // inner faces of the back and left walls
  F([[-40,-30,3],[18,-30,3],[18,-30,40],[-40,-30,40]],'#a2603f');
  for(let x=-36;x<18;x+=4.5)L([x,-30,3],[x,-30,40],'#7a4531',1.2);
  F([[-40,-30,3],[-40,6,3],[-40,6,40],[-40,-30,40]],'#7f4a34');
  for(let y=-26;y<6;y+=4.5)L([-40,y,3],[-40,y,40],'#5e3428',1.2);
  fade(.3,()=>{F([[-40,-30,24],[18,-30,24],[18,-30,40],[-40,-30,40]],ink,null);F([[-40,-30,24],[-40,6,24],[-40,6,40],[-40,-30,40]],ink,null)});
  plane('y',-27,-29.8,25,()=>blade(6.5,0));plane('y',-14,-29.8,27,()=>blade(4.5,.4));
  for(const x of[6,9.5,13])F([[x,-26.5,3],[x+3,-26.5,3],[x+3,-29.6,32],[x,-29.6,32]],PLY[1]);
  stick([-39,-8,3],[-39,-1,30],1.6,D[0]);L([-39,-1,30],[-39,1,27],IR[2],1.8);
  // carriage, log and saw bench
  blk(-38,-6,3,-8,-4.5,5,IR);blk(-38,.5,3,-8,2,5,IR);
  blk(-36,-7,5,-14,3,10,W);
  blk(-33,-7,10,-31,-5,14,IR);blk(-20,-7,10,-18,-5,14,IR);
  cyl('x',-34,-2,16,27,6,D);
  // drive belt to the engine outside
  plane('y',-5,-10,14,()=>{oval(0,0,3,3,IR[1],ink);oval(0,0,1,1,ink)});
  L([-5,-10,14],[-5,-2,14],IR[2],2.2);
  L([-5,-10,17],[26,-10,24],'#3a2b26',2.2);L([-5,-10,11],[26,-10,8],'#3a2b26',2.2);
  blk(-11,-8,3,6,-2,10,D);
  plane('y',-5,-2,14,()=>blade(11.5,-T*14));
  blk(-11,-2,3,6,4,10,D);
  blk(6,-7,3,16,3,10,D);for(let x=8;x<16;x+=2.6)L([x,-7,10],[x,3,10],IR[2],1.4);
  blk(-3,-5.5,10,15,-2.5,12,PLY);blk(-3,-1.5,10,14,1.5,12,PLY);
  for(let i=0;i<8;i++){const p=(T*1.8+i/8)%1,q=P(-13-p*9,-2+p*8,13+p*6-p*p*14);fade(1-p,()=>oval(q[0],q[1],1.5,1.1,'#f0cf98'))}
  {const [sx,sy]=P(-8,6,3);oval(sx,sy-1,7,3,'#e5bd84',ink)}
  // open frame
  for(const y of[-30,-12])blk(16.3,y-1.7,3,19.7,y+1.7,37,D);
  blk(16.3,-31.7,37,19.7,7.7,40.5,D);
  for(const x of[-40,-11,18])blk(x-1.7,4.3,0,x+1.7,7.7,37,D);
  blk(-41.7,4.3,37,19.7,7.7,40.5,D);
  stick([-11,6,28],[-3,6,37],2,D[1]);stick([-11,6,28],[-19,6,37],2,D[1]);stick([18,6,28],[10,6,37],2,D[1]);stick([18,-12,28],[18,-4,37],2,D[1]);stick([18,-12,28],[18,-20,37],2,D[1]);
  gable('x',18,-30,6,40.5,58,4,D[2],ID);
  plane('x',18,-12,49,()=>{oval(0,0,3.2,3.2,DARK,ink);line(-3,0,3,0,D[1],1.4)});
  roof('x',-40,18,-30,6,40.5,58,4);
  // steam engine
  const [bx,by,brx,bry]=drum(31,-22,0,7,24,IR[1],IR[0]);
  for(const zz of[7,16])hoop(bx,by+24-zz,brx,bry,IR[2],2);
  for(let i=-2;i<=2;i++)oval(bx+i*brx*.38,by+24-7+bry*Math.sqrt(1-(i*.38)**2)-1.2,.7,.7,IR[2]);
  fq('y',-15,28,34,2.5,9,'#2b3038');
  fade(.7+.25*Math.sin(T*11),()=>fq('y',-15,29,33,3,7.5,'#ff9a3c',null));
  drum(31,-22,24,3.8,3,IR[1],IR[0]);
  drum(31,-22,27,2.6,49,IR[2],IR[1]);
  {const [sx,sy,rx,ry]=drum(31,-22,76,3.9,2.6,IR[2],'#2b3038');oval(sx,sy,rx*.6,ry*.6,'#151b22')}
  stick([27,-17,20],[26,-12,12],1.8,IR[2]);
  blk(22,-14,0,30,-10,9,IR);
  wheel('y',26,-10,16,8.5,T*5);
  blk(22,-10,0,30,-6,9,IR);
  plane('y',26,-6,16,()=>oval(0,0,1.6,1.6,IR[0],ink));
  // yard: log pile, sawdust heap, lumber stack
  for(const [x,zz] of[[-41,5],[-31,5],[-21,5],[-36,13.6],[-26,13.6],[-31,22.2]])cyl('y',x,10,zz,24,5);
  snowLine([-31,10,27.2],[-31,34,27.2],3.4);snowLine([-36,10,18.4],[-36,22,18.4],2.4);snowLine([-26,18,18.4],[-26,34,18.4],2.4);
  blk(-47,30,0,-45,32,13,D);blk(-16,30,0,-14,32,13,D);
  {
    const [sx,sy]=P(3,24,0);
    c.beginPath();c.moveTo(sx-16,sy);c.quadraticCurveTo(sx-7,sy-14,sx+1,sy-12);c.quadraticCurveTo(sx+10,sy-10,sx+16,sy);c.quadraticCurveTo(sx,sy+6,sx-16,sy);paint('#dcae72');
    c.beginPath();c.moveTo(sx-10,sy-5);c.quadraticCurveTo(sx-4,sy-12,sx+2,sy-10);c.quadraticCurveTo(sx-2,sy-7,sx-10,sy-5);paint('#f0cf98',null);
    for(const [dx,dy] of[[-6,-9],[3,-10],[-1,-6],[8,-5]])oval(sx+dx,sy+dy,1.6,.9,snow);
    line(sx+5,sy-8,sx+14,sy-24,ink,4);line(sx+5,sy-8,sx+14,sy-24,'#c98a52',2.2);
    poly([sx+2,sy-4,sx+8,sy-7,sx+7,sy-12,sx+2,sy-10],'#9aa9b5',ink);
  }
  for(let l=0;l<3;l++){
    const z0=l*3.8;
    for(const x of[20,31,41])blk(x,13.5,z0,x+2,32.5,z0+1,D);
    for(let b=0;b<4;b++)blk(18,14+b*4.6,z0+1,44,18+b*4.6,z0+3.8,PLX);
  }
  snowTop(18,14,44,31.8,11.4,1.8);
  drift(44,-2,7);
  smoke(31,-22,79,1.3,'#d2dbe3',7,.3);
}
function smokehouse(){
  const T=elapsed;
  shadowPad(88,44);
  drift(-40,-36,9);
  cabin('y',-32,0,-34,4,44,66,4,D,()=>{
    blk(-25,0,0,-7,4,5,ST);
    fq('y',0,-24.6,-7.4,5,29.8,DARK);
    fq('y',0,-23,-9,5,28,'#2a1d1d');
    fade(.5+.15*Math.sin(T*5),()=>fq('y',0,-22,-10,5,12,'#ff8f3d',null));
    for(const x of[-19.5,-13.5]){const p=P(x,0,26);line(p[0],p[1],p[0],p[1]+3,'#1a1212',1);fish(p[0],p[1]+10,PI/2,.7,'#6b463b','#4a302a')}
    fq('x',-9,0,11,5,28,D[2]);
    for(let s=2.75;s<11;s+=2.75)fl('x',-9,s,5.4,s,27.6,GRAIN,1.1);
    fl('x',-9,.8,8.5,10.2,8.5,GRAIN,2.4);fl('x',-9,.8,24.5,10.2,24.5,GRAIN,2.4);fl('x',-9,.8,8.5,10.2,24.5,GRAIN,2.4);
    fq('y',0,-19,-11,50,57,'#3a2a26');
    for(let z=51.6;z<57;z+=1.8)fl('y',0,-19,z,-11,z-1,D[1],1.4);
    fq('x',4,-25,-13,17,27,DARK);fq('x',4,-24,-14,18,26,D[1]);fl('x',4,-19,18,-19,26,GRAIN,1.2);
    for(const x of[-31,-27.5]){const p=P(x,.2,36);oval(p[0],p[1],1,1,'#2b3038');line(p[0],p[1],p[0],p[1]+3,ROPE,1);fish(p[0],p[1]+10,PI/2+sway(x,.05),.62)}
    stick([-27,0,22],[-27,3.5,22],1.4,'#36414d');lantern(-27,3.5,22);
  });
  // ridge cupola venting smoke
  blk(-19,-20,59,-11,-12,71,D);
  fq('y',-12,-18,-12,61.5,69.5,'#2d2120');fq('x',-11,-19,-13,61.5,69.5,'#2d2120');
  for(let z=62.5;z<69.5;z+=1.8){fl('y',-12,-18,z+1,-12,z,D[0],1.4);fl('x',-11,-19,z+1,-13,z,D[1],1.4)}
  {const p=P(-11,-12,61);oval(p[0],p[1],6,2.6,snow,ink)}
  roof('y',-20,-12,-19,-11,71,77,2);
  // drying racks over a smudge pit
  const legs=y=>{for(const x of[13,39])stick([x,y,0],[x,-13,32],2.2,D[1])};
  legs(-22);
  stick([11,-17,21],[41,-17,21],1.6,D[0]);
  for(let x=15;x<38;x+=3){const p=P(x,-17,21);strip(p[0],p[1],7+(x*7%3),x%2?'#8e3b25':'#a54a2c',sway(x,.05))}
  {
    const [sx,sy]=P(26,-13,0);
    for(let i=0;i<9;i++){const a=i/9*PI*2;oval(sx+Math.cos(a)*9,sy+Math.sin(a)*5,2.6,1.9,ST[1],ink)}
    oval(sx,sy,6.5,3.4,'#3a2a26');
    fade(.55+.2*Math.sin(T*6),()=>{oval(sx-2,sy,2.4,1.2,'#ff8a3d');oval(sx+2.5,sy+.5,2,1,'#ffb347')});
  }
  stick([11,-13,32],[41,-13,32],1.8,D[0]);
  for(let x=16;x<38;x+=4.4){const p=P(x,-13,32);slab(p[0],p[1],sway(x,.04))}
  snowLine([11,-13,33.4],[41,-13,33.4],2.4);
  stick([11,-9,21],[41,-9,21],1.6,D[0]);
  for(let x=16.5;x<38;x+=3){const p=P(x,-9,21);strip(p[0],p[1],7+(x*5%3),x%2?'#a54a2c':'#8e3b25',sway(x+1,.05))}
  legs(-4);
  for(const x of[13,39]){const p=P(x,-13,32.5);oval(p[0],p[1]-1,3.2,1.8,snow,ink)}
  smoke(26,-13,3,.55,'#d7dfe6',5,.32);
  // firewood, chopping block, catch baskets
  blk(-47,8,0,-45,10,17,D);blk(-47,28,0,-45,30,17,D);
  for(const [x,zz] of[[-44,2.8],[-38.5,2.8],[-33,2.8],[-27.5,2.8],[-41.2,8],[-35.7,8],[-30.2,8],[-38.5,13.2],[-33,13.2]])cyl('y',x,10,zz,18,2.8);
  snowLine([-38.5,10,16.4],[-38.5,28,16.4],2.4);snowLine([-33,10,16.4],[-33,28,16.4],2.4);
  {
    const [sx,sy]=drum(-14,22,0,5,7,D[1],END);
    c.beginPath();c.ellipse(sx,sy,3.6,2,0,0,PI*2);c.strokeStyle=RING;c.lineWidth=1;c.stroke();
    line(sx-1,sy,sx-9,sy-11,ink,5);line(sx-1,sy,sx-9,sy-11,'#d49a5e',3);
    poly([sx+4,sy+1,sx-3,sy-.5,sx-3,sy-5,sx+3.5,sy-5],'#aebdca',ink);
    cyl('x',-24,26,1.8,6,1.8);cyl('x',-6,30,1.8,5,1.8);
  }
  barrel(17,14,0,5,11,true);
  {
    const [sx,sy,rx,ry]=drum(30,20,0,6,7,'#c79a5a','#8e6a3a');
    for(let i=1;i<4;i++)hoop(sx,sy+7-i*1.8,rx,ry,'#a77a43',1);
    for(const [dx,a] of[[-4,-2],[0,-1.4],[4,-1.8]])fish(sx+dx,sy-1,a,.5);
  }
  drift(6,4,8);drift(-6,6,6);
  smoke(-15,0,56,.55,'#e1e8ee',4,.32);
  smoke(-15,-16,76,1.3,'#d9e2ea',8,.22);
}
function kitchen(){
  const T=elapsed;
  shadowPad(88,44);
  drift(-44,-28,8);
  cabin('x',-38,14,-32,2,34,56,5,W,()=>{
    win('y',2,-33,-24,13,24,true);
    blk(-19.5,2,0,-5.5,6,5,ST);
    door('y',2,-18,-7,5,27);
    fq('y',2,-1.4,11.4,11.6,24.4,DARK);fq('y',2,0,10,13,23,'#3a2722');
    fade(.8,()=>fq('y',2,0,10,13,17.5,'#ffb760',null));
    for(const x of[2.5,7]){const p=P(x,2,22.5);line(p[0],p[1],p[0],p[1]+3,'#1a1212',1);oval(p[0],p[1]+5,2.4,2,'#1f1717')}
    blk(-1.5,2,11,11.5,6.5,13,W);
    bowl(3,4.5,13,true);bowl(8.5,4.2,13,false);
    for(const x of[.5,9.5])stick([x,6,13],[x,9.6,25.6],1.2,D[1]);
    F([[-1.4,2,24.4],[11.4,2,24.4],[11.4,10,26.5],[-1.4,10,26.5]],D[0]);
    F([[-1.4,10,26.5],[11.4,10,26.5],[11.4,10,25.2],[-1.4,10,25.2]],D[2]);
    F([[-.8,3,25.2],[10.8,3,25.2],[10.8,9.4,26.9],[-.8,9.4,26.9]],snow,null);
    for(const x of[-21.5,-3.5]){const p=P(x,2.4,31);line(p[0],p[1],p[0],p[1]+2.5,ROPE,1);poly([p[0]-1.5,p[1]+2.5,p[0]+1.5,p[1]+2.5,p[0]+4,p[1]+11,p[0],p[1]+13,p[0]-4,p[1]+11],'#6f9a4c',ink);line(p[0],p[1]+5,p[0],p[1]+12,'#4f7a34',1)}
    stick([-20.5,2,26],[-20.5,5.5,26],1.4,'#36414d');lantern(-20.5,5.5,26);
  });
  // stone chimney on the gable end
  blk(14,-22,0,24,-8,36,ST);stones('y',-8,14,24,0,36);stones('x',24,-22,-8,0,36);
  snowTop(14,-22,24,-8,36,1.8);
  blk(16,-19,37.8,22.5,-11,70,ST);stones('y',-11,16,22.5,38,70);stones('x',22.5,-19,-11,38,70);
  blk(15,-20,70,23.5,-10,72.5,['#8e9cab','#6f7f91','#56657a']);
  {const p=P(19.25,-15,72.5);oval(p[0],p[1],4.4,2.4,'#151b22');oval(p[0]-.5,p[1]-1.6,6.5,1.6,snow,ink)}
  // firewood beside the chimney
  for(const [y,zz] of[[-26,2.6],[-21,2.6],[-16,2.6],[-11,2.6],[-23.5,7.4],[-18.5,7.4],[-13.5,7.4],[-21,12.2],[-16,12.2]])cyl('x',26,y,zz,8,2.6);
  snowLine([26,-21,14.8],[34,-21,14.8],2.2);snowLine([26,-16,14.8],[34,-16,14.8],2.2);
  barrel(-43,7,0,4.6,10,true);
  // trestle table and bench
  for(const [x,y] of[[-35,13],[-15,13],[-35,20],[-15,20]])blk(x,y,0,x+2,y+2,15,D);
  blk(-37,11.5,15,-11,22.5,17,W);fl('y',22.5,-37,16,-11,16,'#ffd29c',1);
  bowl(-32,15,17,true);bowl(-25,19,17,true);
  {const [bx,by]=P(-19,15,17);oval(bx,by-3,5.5,3.3,'#d9923f',ink);line(bx-2.5,by-4.3,bx-1,by-2,'#f3c27a',1.3);line(bx+.5,by-4.6,bx+2,by-2.3,'#f3c27a',1.3)}
  {const [jx,jy,rx]=drum(-14,18.5,17,2.6,6.5,'#5d8fb5','#7aaad0');drum(-14,18.5,23.5,1.4,1.8,'#5d8fb5','#2f4c66');c.beginPath();c.ellipse(jx+rx,jy+3.2,2,2.4,0,-PI/2,PI/2);c.strokeStyle=ink;c.lineWidth=1.6;c.stroke()}
  {const [sx,sy,rx,ry]=drum(-2,11,0,4.6,6,'#c79a5a','#8e6a3a');for(let i=1;i<3;i++)hoop(sx,sy+6-i*2,rx,ry,'#a77a43',1);for(const [dx,a] of[[-2.5,-1.8],[2,-1.4]])fish(sx+dx,sy-1,a,.45)}
  for(const x of[-36,-14])blk(x,25,0,x+2,27,8,D);
  blk(-37,24,8,-11,28,10,W);F([[-36,24.5,10.1],[-20,24.5,10.1],[-21,27.5,10.1],[-35,27.5,10.1]],snow,null);
  // chowder cauldron on a tripod
  const apex=[20,22,38];
  stick([11,14,0],apex,2,D[1]);stick([30,15,0],apex,2,D[1]);
  cyl('x',13,21,1.8,14,1.8);cyl('y',19.5,15,1.8,13,1.8);
  fire(20,22,1.5,.9);
  {
    const [sx,sy,rx,ry]=drum(20,22,10,7,10,IR[2],IR[1]);
    const a=P(...apex);line(a[0],a[1],sx,sy-10,'#36414d',1.6);
    c.beginPath();c.ellipse(sx,sy,rx,10,0,PI,PI*2);c.strokeStyle=ink;c.lineWidth=1.6;c.stroke();
    oval(sx,sy+.5,rx*.82,ry*.75,'#f2dfb4',ink);
    oval(sx-2.5,sy+.3,1.2,.7,'#f08a3c');oval(sx+2.2,sy+1.4,1.1,.6,'#f08a3c');oval(sx+.5,sy-.8,.9,.5,'#7fb04a');
    for(let i=0;i<3;i++){const t=(T*1.2+i/3)%1;fade(1-t,()=>oval(sx-4+i*4,sy+.5-t*1.4,.8+t*1.3,.6+t,'#fff6e0',ink))}
    line(sx+rx*.3,sy,sx+rx+5,sy-10,ink,3.4);line(sx+rx*.3,sy,sx+rx+5,sy-10,'#9aa9b5',1.6);
  }
  stick([20,33,0],apex,2,D[1]);
  {const p=P(...apex);oval(p[0],p[1]-1,3,1.8,snow,ink)}
  drift(-8,8,6);drift(36,0,7);
  smoke(20,22,21,.7,'#ffffff',5,.45);
  smoke(19.25,-15,73,1.2,'#dce4eb',7,.26);
}
function store(){
  const T=elapsed;
  shadowPad(90,46);
  drift(-46,-30,9);
  cabin('x',-40,22,-32,8,36,58,5,W,()=>{
    win('y',8,-35,-28,16,24,false);win('y',8,13,19,16,24,false);
    for(const s of[-33.3,-31.5,-29.7])fl('y',8,s,16,s,24,'#2b3038',1.2);
    for(const s of[14.5,16,17.5])fl('y',8,s,16,s,24,'#2b3038',1.2);
    fq('y',8,-19,9,4.5,32,DARK);
    door('y',8,-17,-5,5,30);door('y',8,-5,7,5,30);
    for(const z of[10,25])fl('y',8,-16.6,z,6.6,z,'#36414d',2);
    for(const s of[-6.5,-3.5]){const p=P(s,8,17.5);oval(p[0],p[1],1.3,1.3,'#2b3038')}
    fq('y',8,-19.5,9.5,30,33,D[1]);
    door('x',22,-17,-7,38.5,50);
    stick([-21,8,24],[-21,11,24],1.4,'#36414d');lantern(-21,11,24);
  });
  // hoist beam, pulley and hanging crate
  blk(22,-13.5,52,33,-10.5,55,D);
  wheel('y',31.5,-12,50.5,2.6,T*.6,IR[1],4);
  L([31.5,-12,53],[22,-4,30],ROPE,1.2);blk(21.5,-5,29,23,-3,31,IR);
  for(const [y,zz] of[[-29.5,2.5],[-24.5,2.5],[-27,7.3],[-22,7.3],[-24.5,12.1]])cyl('x',23,y,zz,8,2.5);
  snowLine([23,-24.5,14.6],[31,-24.5,14.6],2.2);
  {
    const pv=P(31.5,-12,48),a=Math.sin(T*1.3)*.035;
    c.save();c.translate(pv[0],pv[1]);c.rotate(a);c.translate(-pv[0],-pv[1]);
    L([31.5,-12,48],[31.5,-12,33.5],ROPE,1.4);
    L([31.5,-12,33.5],[28,-16,29],ROPE,1.2);L([31.5,-12,33.5],[35.5,-8,29],ROPE,1.2);L([31.5,-12,33.5],[28,-8,29],ROPE,1.2);
    crate(27.5,-16,22,8,7);
    c.restore();
  }
  stick([25,-12,58],[25,-12,77],1.5,D[2]);
  {
    const p=P(25,-12,77),w1=Math.sin(T*4)*2,w2=Math.sin(T*4+1.3)*2.5;
    c.beginPath();c.moveTo(p[0],p[1]+1);c.quadraticCurveTo(p[0]+8,p[1]-1+w1,p[0]+18,p[1]+3+w2);c.quadraticCurveTo(p[0]+8,p[1]+6+w1,p[0],p[1]+8);paint('#c8463c');
    oval(p[0],p[1],1.6,1.6,'#e0aa4c',ink);
  }
  // loading dock and ramp
  blk(-21,8,0,11,17,4.6,W);for(let x=-17;x<11;x+=4)L([x,8,4.6],[x,17,4.6],'#c07f4b',1.1);
  F([[11,17,0],[11,24,0],[11,17,4.6]],W[2]);
  F([[-17,17,4.6],[11,17,4.6],[11,24,0],[-17,24,0]],W[0]);
  for(let y=19;y<24;y+=2.4)L([-17,y,4.6*(24-y)/7],[11,y,4.6*(24-y)/7],'#c07f4b',1.1);
  // yard stock
  crate(-47,12,0,10);crate(-46.5,12.5,8.5,9,8);snowTop(-46.5,12.5,-37.5,21.5,16.5,1.6);
  crate(-36,13,0,10);
  crate(-45,24,0,10);snowTop(-45,24,-35,34,8.5,1.6);
  sack(-27,15,0);sack(-24,20,0,'#cfae7e');sack(-30,21,0,'#e1c494');
  barrel(20,20,0,5,11,true);barrel(31,17,0,5,11,true);barrel(29,28,0,5,11,true);
  drift(26,6,7);drift(-42,4,6);drift(14,34,6);
}
return {post,shop:k=>k===4?smokehouse():k===5?kitchen():sawmill(),store};
})();

function tradingPost(k){structureArt.post(k)}
function workshop(k){structureArt.shop(k)}
function storehouse(){structureArt.store()}
