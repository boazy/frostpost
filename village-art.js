// Frostpost village: settler cabins (levels 1-3), idle and arriving settlers, and the keepsakes hired settlers wear.
// World axes project as x -> (0.866, 0.5) and y -> (-0.866, 0.5); z rises straight up.
// drawCabin() draws relative to the projected ground centre supplied by place().
// People face right in local space with y=0 under the boots, on the same skeleton as actor() in people.js.
const villageArt=(()=>{
const K=.866,PI=Math.PI,TAU=PI*2;
const LOG=['#d9a36d','#b9784a','#8e5536'];        // round logs: highlight, lit (+y) face, shaded (+x) face
const OLD=['#b39270','#8f6e50','#6b503b'];        // silvered logs of the first hut
const HEWN=['#c28a5c','#a26844','#7a4b33'];       // squared logs of the homestead
const PLANK=['#f0c48c','#d7a06a','#b47a4c'];
const BARK=['#b47645','#87532f','#5e3826'];
const STONE=['#c3ccd6','#9daab8','#7a8a9c'];
const BRICK=['#d27b55','#ad5840','#7f3b2d'];
const IRON=['#a9b6c2','#7d8a99','#566272'];
const S=[snow,'#d9ecf8','#b1d0e8'];
const GRAIN='#5b3428',END='#e8b27a',RING='#b8744a',DARK='#4a2f2a',GLOW='#ffd27a',GLASS='#35506b',SHEEN='#5d7c99',ROPE='#7a6a55',ICE='#d3f0ff';
const ROOFS={
  bark:{top:'#8d6e52',edge:'#5e4634',line:'#6b523d',hi:'#a88766'},
  shingle:{top:'#a4644a',edge:'#6e3f31',line:'#7f4a36',hi:'#bf7b5c'},
  tin:{top:'#4f8a6e',edge:'#2f5a48',line:'#3b6e57',hi:'#86c4a2'}
};
const P=(x,y,z=0)=>[(x-y)*K,(x+y)*.5-z];
const FP=(ax,f,s,z)=>ax==='y'?[s,f,z]:[f,s,z];
const ID=p=>p,SWAP=p=>[p[1],p[0],p[2]];

function F(pts,col,edge=ink){const a=[];for(const p of pts){const q=P(p[0],p[1],p[2]);a.push(q[0],q[1])}poly(a,col,edge)}
function L(p,q,col=ink,w=2){const a=P(p[0],p[1],p[2]),b=P(q[0],q[1],q[2]);line(a[0],a[1],b[0],b[1],col,w)}
function stick(p,q,w,col){L(p,q,ink,w+2);L(p,q,col,w)}
function blk(x0,y0,z0,x1,y1,z1,pal,edge=ink){
  F([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],pal[2],edge);
  F([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],pal[1],edge);
  F([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],pal[0],edge);
}
// Vertical faces: ax 'y' is the plane y=f (s runs along x), ax 'x' is the plane x=f (s runs along y).
function fq(ax,f,s0,s1,z0,z1,col,edge=ink){F([FP(ax,f,s0,z0),FP(ax,f,s1,z0),FP(ax,f,s1,z1),FP(ax,f,s0,z1)],col,edge)}
function fl(ax,f,s0,z0,s1,z1,col,w=1.5){L(FP(ax,f,s0,z0),FP(ax,f,s1,z1),col,w)}
// Opens local 2D drawing on a vertical plane (u along the plane, v up); the caller restores.
function face(ax,x,y,z){const p=P(x,y,z);c.save();c.translate(p[0],p[1]);if(ax==='y')c.transform(K,.5,0,-1,0,0);else c.transform(-K,.5,0,-1,0,0)}
function alpha(k){const a=c.globalAlpha;c.globalAlpha=a*k;return a}
function night(){return 1-daylight(state)}

function drum(x,y,z,r,h,side,top){
  const [sx,sy]=P(x,y,z),rx=r*1.22,ry=r*.71;
  c.beginPath();c.moveTo(sx-rx,sy-h);c.lineTo(sx-rx,sy);c.ellipse(sx,sy,rx,ry,0,PI,0,true);c.lineTo(sx+rx,sy-h);c.closePath();pplPaint(side,ink,1.8);
  pplOval(sx,sy-h,rx,ry,top,ink,0,1.8);
  return [sx,sy-h,rx,ry];
}
// Log lying along x with its cut end facing +x.
function logX(x,y,z,len,r){
  const a=P(x,y,z),b=P(x+len,y,z),nx=-.5*1.22*r,ny=K*1.22*r;
  poly([a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,b[0]-nx,b[1]-ny,a[0]-nx,a[1]-ny],BARK[1]);
  line(a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,ink,1.8);line(a[0]-nx,a[1]-ny,b[0]-nx,b[1]-ny,ink,1.8);
  line(a[0]-nx*.45,a[1]-ny*.45,b[0]-nx*.45,b[1]-ny*.45,BARK[0],Math.max(1,r*.4));
  face('x',x+len,y,z);pplOval(0,0,r,r,END,ink,0,1.5);pplOval(0,0,r*.3,r*.3,RING);c.restore();
}
// Firewood stacked with the cut ends facing +y.
function woodpile(x0,x1,y0,y1,z0,z1){
  blk(x0,y0,z0,x1,y1,z1,BARK);
  const r=1.9;
  for(let row=0,z=z0+r;z<=z1-r+.4;row++,z+=r*1.72)for(let x=x0+r+(row%2)*r*.9;x<=x1-r+.2;x+=r*2.05){
    face('y',x,y1,z);pplOval(0,0,r,r*.95,END,ink,0,1.1);pplOval(.2,0,r*.32,r*.3,RING);c.restore();
  }
  blk(x0-.4,y0-.4,z1,x1+.4,y1+.4,z1+1.5,S);
}
function drift(x,y,w){const [sx,sy]=P(x,y,0);pplOval(sx,sy,w,w*.42,S[1],ink,0,1.4);pplOval(sx-w*.15,sy-w*.1,w*.7,w*.24,snow)}
// Trodden snow leading out from a door.
function path(x,y0,y1){
  const a=alpha(.7);
  for(let y=y0,i=0;y<y1;y+=3.4,i++){const [sx,sy]=P(x+Math.sin(i*1.9)*.8,y,0);pplOval(sx,sy,4.2,1.9,'#cfe0ee')}
  c.globalAlpha=a;
}
function pad(rx,ry){oval(2,5,rx,ry,'#3b6da622')}

// ---------------------------------------------------------------- walls, roofs, openings
// Gable roof geometry: ridge along x over the middle of the footprint, eave flush with the wall top.
function gableRoof(b,o,of,zr){
  const yb=b.y0-of,yf=b.y1+of,yc=(b.y0+b.y1)/2,ze=b.h;
  return {xa:b.x0-o,xb:b.x1+o,yb,yf,yc,ze,zr,
    front:y=>ze+(zr-ze)*(yf-y)/(yf-yc),back:y=>ze+(zr-ze)*(y-yb)/(yc-yb)};
}
// The +x end wall with its gable and the +y side wall, footing stones and corner treatment.
function walls(b,g,pal,gable,corner,chink){
  const {x0,x1,y0,y1,h,base}=b,top=y=>y>g.yc?g.front(y):g.back(y);
  fq('x',x1,y0,y1,0,h,pal[2]);
  F([[x1,y0,h],[x1,y1,h],[x1,y1,top(y1)],[x1,g.yc,g.zr],[x1,y0,top(y0)]],gable.col);
  if(gable.kind==='board'){
    for(let y=y0+3.2;y<y1-.8;y+=3.6){fl('x',x1,y,h,y,top(y)-.5,gable.line,1.1);fl('x',x1,y+.9,h+.4,y+.9,top(y+.9)-.9,gable.hi,.7)}
  }else{
    const run=(g.zr-g.ze);
    for(let z=h+4.5;z<g.zr-2;z+=4.5){
      const yf=Math.min(y1,g.yf-(z-g.ze)*(g.yf-g.yc)/run),yb=Math.max(y0,g.yb+(z-g.ze)*(g.yc-g.yb)/run);
      fl('x',x1,yb,z-1.5,yf,z-1.5,pal[0],.9);fl('x',x1,yb,z,yf,z,GRAIN,1.3);
    }
  }
  fl('x',x1,y0,h,y1,h,GRAIN,2.2);
  fq('y',y1,x0,x1,0,h,pal[1]);
  for(let z=base+4.6;z<h-.4;z+=4.6){
    if(chink){fl('y',y1,x0,z,x1,z,chink,1.4);fl('x',x1,y0,z,y1,z,chink,1.4);fl('y',y1,x0,z-.9,x1,z-.9,GRAIN,.8);fl('x',x1,y0,z-.9,y1,z-.9,GRAIN,.8)}
    else{fl('y',y1,x0,z-1.5,x1,z-1.5,pal[0],1);fl('x',x1,y0,z-1.5,y1,z-1.5,pal[0],.9);fl('y',y1,x0,z,x1,z,GRAIN,1.5);fl('x',x1,y0,z,y1,z,GRAIN,1.5)}
  }
  if(base){
    fq('y',y1,x0,x1,0,base,STONE[1]);fq('x',x1,y0,y1,0,base,STONE[2]);
    for(let x=x0+2.6,i=0;x<x1-.6;x+=4.2,i++)fl('y',y1,x,0,x+(i%2?.6:-.6),base,STONE[2],1);
    for(let y=y0+2.2,i=0;y<y1-.6;y+=4.2,i++)fl('x',x1,y,0,y+(i%2?.6:-.6),base,'#66768a',1);
  }
  if(corner==='round'){
    for(let z=base+2.3;z<h;z+=4.6)for(let i=0;i<3;i++){
      const p=P(i?x1+.6:x0-.6,i===2?y0-.6:y1+.6,z);pplOval(p[0],p[1],2.6,2.3,END,ink,0,1.4);pplOval(p[0],p[1],.9,.8,RING);
    }
  }else{
    for(const [ax,f,s] of [['y',y1,x0+1.2],['y',y1,x1-1.2],['x',x1,y0+1.2]])fq(ax,f,s-1.4,s+1.4,base,h,corner,ink);
  }
}
// One roof slope across u∈[a,b], rising from the eave (v1,z1) to the top edge (v0,z0); its +u end and eave face the camera.
function slope(ax,a,b,v0,z0,v1,z1,kind,th,mid,ice){
  const M=ax==='x'?ID:SWAP,R=ROOFS[kind];
  const G=(pts,col,e=ink)=>F(pts.map(M),col,e),Lm=(p,q,col,w)=>L(M(p),M(q),col,w);
  const at=s=>[v0+(v1-v0)*s,z0+(z1-z0)*s];
  G([[b,v0,z0],[b,v1,z1],[b,v1,z1-th],[b,v0,z0-th]],R.edge);
  G([[a,v1,z1],[b,v1,z1],[b,v1,z1-th],[a,v1,z1-th]],R.edge);
  G([[a,v0,z0],[b,v0,z0],[b,v1,z1],[a,v1,z1]],R.top);
  if(kind==='shingle'){
    for(let i=1;i<6;i++){const [v,z]=at(i/6);Lm([a,v,z],[b,v,z],R.line,1.2)}
    for(let i=0;i<6;i++){const [va,za]=at(i/6),[vb,zb]=at((i+1)/6);for(let u=a+(i%2?2:4.5);u<b-1;u+=5)Lm([u,va,za],[u,vb,zb],R.line,1)}
  }else if(kind==='tin'){
    for(let u=a+2;u<b-.6;u+=4){Lm([u,v1,z1],[u,v0,z0],R.line,1.6);Lm([u+.9,v1,z1],[u+.9,v0,z0],R.hi,.8)}
  }else{
    for(let u=a+1.6;u<b-.6;u+=3.4+Math.abs(Math.sin(u*7.3))*1.6){Lm([u,v1,z1],[u,v0,z0],R.line,1.4);Lm([u+1,v1,z1],[u+1,v0,z0],R.hi,.7)}
  }
  Lm([a,v1,z1-th*.5],[b,v1,z1-th*.5],R.line,1);
  if(mid>0){
    const e=u=>Math.min(1,mid+.07*Math.sin(u*.37+z0)+.04*Math.sin(u*1.13+v0)),pts=[[a-.8,v0,z0+th*.7],[b+.8,v0,z0+th*.7]],n=Math.ceil((b-a)/3);
    for(let i=0;i<=n;i++){const u=b+.8-(b-a+1.6)*i/n,[v,z]=at(e(u));pts.push([u,v,z+th*.45])}
    G(pts,snow);
    const [ve,zs]=at(e(b+.8));
    G([[b+.8,v0,z0+th*.7],[b+.8,ve,zs+th*.45],[b+.8,ve,zs-th*.6],[b+.8,v0,z0-th*.6]],S[2]);
  }
  if(ice)for(let u=a+2.4;u<b-1.5;u+=4.4){
    const len=2+Math.abs(Math.sin(u*12.9))*ice;
    G([[u-1,v1,z1-th],[u+1,v1,z1-th],[u,v1,z1-th-len]],ICE,null);Lm([u+.5,v1,z1-th-.4],[u,v1,z1-th-len+1],'#8fc3e3',.8);
  }
}
function roof(g,kind,mid,th,ice){
  F([[g.xb,g.yb,g.ze+1],[g.xb,g.yc,g.zr+th],[g.xb,g.yc,g.zr-th],[g.xb,g.yb,g.ze-th]],S[2]);
  F([[g.xb,g.yb,g.ze],[g.xb,g.yc,g.zr],[g.xb,g.yc,g.zr-th],[g.xb,g.yb,g.ze-th]],ROOFS[kind].edge);
  slope('x',g.xa,g.xb,g.yc,g.zr,g.yf,g.ze,kind,th,mid,ice);
}
// Masonry chimney rising through the roof; returns the flue mouth for smoke.
function chimney(g,x0,y0,x1,y1,top,pal,course){
  const zf=g.front(y1),zb=g.back(y0);
  F([[x1,y0,zb],[x1,g.yc,g.zr],[x1,y1,zf],[x1,y1,top],[x1,y0,top]],pal[2]);
  F([[x0,y1,zf],[x1,y1,zf],[x1,y1,top],[x0,y1,top]],pal[1]);
  for(let z=top-course,i=0;z>zf+.4;z-=course,i++){
    fl('y',y1,x0,z,x1,z,pal[2],1);
    for(let x=x0+(i%2?1.4:2.8);x<x1-.4;x+=course*1.6)fl('y',y1,x,z,x,Math.min(top,z+course),pal[2],1);
    fl('x',x1,y0,z,y1,z,'#5a3a30',.9);
  }
  blk(x0-.7,y0-.7,top,x1+.7,y1+.7,top+1.5,pal);
  F([[x0+.6,y0+.6,top+1.5],[x1-.6,y0+.6,top+1.5],[x1-.6,y1-.6,top+1.5],[x0+.6,y1-.6,top+1.5]],'#2a2024',null);
  L([x0-.4,y1+.4,zf+.6],[x1+.4,y1+.4,zf+.6],ink,4);L([x0-.4,y1+.4,zf+.6],[x1+.4,y1+.4,zf+.6],snow,2.4);
  return P((x0+x1)/2,(y0+y1)/2,top+1.5);
}
// Tin stovepipe with a rain cap; returns the cap for smoke.
function stovepipe(x,y,z0,z1,r){
  const [sx,sy]=P(x,y,z0),top=sy-(z1-z0),rx=r*1.2,ry=r*.62;
  pplOval(sx,sy,rx*1.9,ry*1.7,IRON[2],ink,0,1.3);
  c.beginPath();c.moveTo(sx-rx,top);c.lineTo(sx-rx,sy);c.ellipse(sx,sy,rx,ry,0,PI,0,true);c.lineTo(sx+rx,top);c.closePath();pplPaint(IRON[1],ink,1.5);
  pplLine(sx-rx*.4,sy-1,sx-rx*.4,top+1,IRON[0],1);
  for(const k of [.35,.7])pplLine(sx-rx,sy-(sy-top)*k,sx+rx,sy-(sy-top)*k,IRON[2],.9);
  pplPoly([sx-rx*2.1,top-1.6,sx+rx*2.1,top-1.6,sx,top-5.6],IRON[0],ink,1.3);
  pplLine(sx-rx*.8,top-.4,sx-rx*.8,top-1.6,ink,1);pplLine(sx+rx*.8,top-.4,sx+rx*.8,top-1.6,ink,1);
  return [sx,top-4];
}
function smoke(sx,sy,s,n){
  const f=(elapsed*.26)%1,i0=Math.ceil(n*(1-f))-1,a=c.globalAlpha;
  for(let j=0;j<n;j++){
    const i=(i0-j+n)%n,p=(f+i/n)%1,r=(2.4+p*8)*s;
    c.globalAlpha=a*Math.min(1,(1-p)*1.8)*.82;
    pplOval(sx+(p*15+Math.sin(p*5+i*2.1)*2.4)*s,sy-(2+p*44)*s,r,r*.86,'#e4ecf3','#9db3c7',0,1.5);
  }
  c.globalAlpha=a;
}
// Window on a vertical face; n is darkness 0..1 and lights the panes.
function win(ax,f,s0,s1,z0,z1,style,n,accent){
  const sm=(s0+s1)/2,zm=(z0+z1)/2,lit=n>.02?n*(.84+.09*Math.sin(elapsed*3.1+s0*1.7)+.05*Math.sin(elapsed*7.3+z0)):0;
  if(style==='shutter')for(let side=0;side<2;side++){
    const a=side?s1+1.1:s0-4.1,b=a+3;
    fq(ax,f,a,b,z0-.5,z1+.5,accent);
    fl(ax,f,a+1,z0,a+1,z1,'rgba(20,30,40,.35)',.8);fl(ax,f,a+2,z0,a+2,z1,'rgba(20,30,40,.35)',.8);
    fl(ax,f,a+.3,z0+.6,b-.3,z1-.6,'rgba(255,255,255,.28)',1);
    fq(ax,f,a-.2,b+.2,z1+.5,z1+1.4,snow,null);
  }
  fq(ax,f,s0-1.1,s1+1.1,z0-1.1,z1+1.1,DARK);
  if(style==='hide'){
    fq(ax,f,s0,s1,z0,z1,'#c99a5c',null);
    if(lit){const a=alpha(lit);fq(ax,f,s0,s1,z0,z1,'#ffbe5c',null);c.globalAlpha=a}
    for(let i=0;i<4;i++){const s=s0+.6+(s1-s0-1.2)*i/3;fl(ax,f,s,z1-.2,s,z1+.9,'#e8d5ae',.7);fl(ax,f,s,z0+.2,s,z0-.9,'#e8d5ae',.7)}
    fl(ax,f,s0+.8,zm+.6,s1-1,zm-.4,'rgba(90,55,30,.45)',.8);
  }else{
    fq(ax,f,s0,s1,z0,z1,GLASS,null);fq(ax,f,s0,sm,zm,z1,SHEEN,null);
    if(lit){
      const a=alpha(lit);fq(ax,f,s0,s1,z0,z1,GLOW,null);
      c.globalAlpha=a*lit*.75;fq(ax,f,s0,s1,z0,(z0*2+z1)/3,'#ffad4f',null);c.globalAlpha=a;
    }
    if(style==='curtain'){
      const w=(s1-s0)*.34;
      F([FP(ax,f,s0,z1),FP(ax,f,s0+w,z1),FP(ax,f,s0+w*.35,z0+1),FP(ax,f,s0,z0+1)],accent,null);
      F([FP(ax,f,s1,z1),FP(ax,f,s1-w,z1),FP(ax,f,s1-w*.35,z0+1),FP(ax,f,s1,z0+1)],accent,null);
      fl(ax,f,s0,z1-.4,s1,z1-.4,accent,1.2);
    }
    fl(ax,f,sm,z0,sm,z1,DARK,1.4);fl(ax,f,s0,zm,s1,zm,DARK,1.4);
  }
  fq(ax,f,s0-1.9,s1+1.9,z0-2.5,z0-1.1,snow);
}
function door(ax,f,s0,s1,z0,z1,col,grain){
  fq(ax,f,s0-1.3,s1+1.3,z0,z1+1.4,DARK);
  fq(ax,f,s0,s1,z0,z1,col);
  for(let i=1;i<4;i++){const s=s0+(s1-s0)*i/4;fl(ax,f,s,z0+.3,s,z1-.3,grain,1)}
  fl(ax,f,s0+.5,z0+2.4,s1-.5,z0+2.4,grain,2);fl(ax,f,s0+.5,z1-2.4,s1-.5,z1-2.4,grain,2);
  fl(ax,f,s0+.7,z0+2.4,s1-.7,z1-2.4,grain,1.5);
  const p=P(...FP(ax,f,s1-1.5,(z0+z1)/2));pplOval(p[0],p[1],.9,.9,'#e0b040',ink,0,.8);
}
// Lantern hanging from a hook at x,y,z (top), glowing after dark.
function lantern(x,y,z,n){
  const [sx,sy]=P(x,y,z),g=n*(.85+Math.sin(elapsed*6.3+x)*.1);
  pplLine(sx,sy,sx,sy+2,'#36414d',1.1);
  if(g>.02){const a=alpha(.3*g);pplOval(sx,sy+6.5,8,7,'#ffc65a');c.globalAlpha=a}
  pplPoly([sx-2.8,sy+3.4,sx+2.8,sy+3.4,sx+1.6,sy+1.8,sx-1.6,sy+1.8],'#36414d',ink,1);
  pplRect(sx-2.3,sy+3.4,4.6,5.6,1.2,g>.02?GLOW:'#9fb0bd',ink,1);
  if(g>.02){const a=alpha(g);pplRect(sx-1.2,sy+4.6,2.4,3.4,1,'#fff3c0');c.globalAlpha=a}
  pplLine(sx,sy+3.6,sx,sy+8.8,'#36414d',.8);
  pplRect(sx-2.8,sy+9,5.6,1.5,.7,'#36414d',ink,.8);
}
// Clothesline: rope between two world points with garments pegged at fractions along it.
function laundry(a,b,sag,items){
  const A=P(a[0],a[1],a[2]),B=P(b[0],b[1],b[2]),dx=B[0]-A[0],dy=B[1]-A[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
  c.beginPath();c.moveTo(A[0],A[1]);c.quadraticCurveTo((A[0]+B[0])/2,(A[1]+B[1])/2+sag*2,B[0],B[1]);
  c.strokeStyle=ink;c.lineWidth=2;c.stroke();c.strokeStyle=ROPE;c.lineWidth=1;c.stroke();
  for(let i=0;i<items.length;i+=3){
    const t=items[i],x=A[0]+dx*t,y=A[1]+dy*t+4*sag*t*(1-t);
    c.save();c.translate(x,y);c.rotate(Math.sin(elapsed*1.7+t*9)*.07);c.transform(ux,uy,0,1,0,0);
    garment(items[i+1],items[i+2]);
    c.restore();
  }
}
function peg(x){pplRect(x-.6,-1.4,1.2,2.8,.4,'#c98a4b',ink,.7)}
function garment(kind,col){
  const sw=Math.sin(elapsed*2.3+col.length)*.6;
  switch(kind){
    case 'shirt':
      pplPoly([-5,0,5,0,8,3.4,6.4,5.6,4.4,4.2,4.4+sw*.3,11,-4.4+sw*.3,11,-4.4,4.2,-6.4,5.6,-8,3.4],col,ink,1.2);
      pplLine(0,.4,0,10,'rgba(20,30,40,.25)',.8);pplPoly([-1.6,0,1.6,0,0,2],'rgba(255,255,255,.6)');
      peg(-3.4);peg(3.4);break;
    case 'johns':
      pplPoly([-4.4,0,4.4,0,4.8,7,5+sw,15,1.8+sw,15,.4,9,-.4,9,-1.8+sw,15,-5+sw,15,-4.8,7],col,ink,1.2);
      pplPoly([-4.4,0,-7.6,3.6,-6.6,6,-4.4,3.6],col,ink,1);pplPoly([4.4,0,7.6,3.6,6.6,6,4.4,3.6],col,ink,1);
      for(let y=2;y<8;y+=2.2)pplOval(0,y,.5,.5,'#f3e6cf');
      pplRect(-3.6,9.6,2.6,1.4,.4,'rgba(255,255,255,.35)');
      peg(-3);peg(3);break;
    case 'sock':
      pplPoly([-1.4,0,1.4,0,1.6,6,4.2+sw,7.4,4+sw,9.4,-.4,9,-1.6,7],col,ink,1);
      pplLine(-1.4,1.6,1.4,1.6,'#d9382b',1);peg(0);break;
    case 'quilt':
      pplRect(-6.5,0,13,11+sw*.3,.8,col,ink,1.2);
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)if((i+j)%2)pplRect(-6.5+i*4.33,j*3.67,4.33,3.67,0,['#f2c230','#e9f0f4','#3f9a5a'][(i+j*2)%3]);
      pplRect(-6.5,0,13,11+sw*.3,.8,null,ink,1.2);peg(-4.6);peg(4.6);break;
    case 'towel':
      pplRect(-2.8,0,5.6,9+sw*.3,.6,col,ink,1.1);pplLine(-2.6,6.4,2.6,6.4,'#d9382b',1);pplLine(-2.6,7.6,2.6,7.6,'#d9382b',.8);peg(0);break;
    case 'mitts':
      for(const m of [-2,2]){pplOval(m,3.6,1.8,2.8,col,ink,0,1);pplOval(m+1.2*Math.sign(m),2.2,.7,1,col,ink,0,.8);peg(m)}
      break;
  }
}
function pole(x,y,h){stick([x,y,0],[x,y,h],1.8,LOG[1]);stick([x-1.2,y+1.2,h+1.8],[x,y,h-.6],1.2,LOG[1]);stick([x+1.2,y-1.2,h+1.8],[x,y,h-.6],1.2,LOG[1])}
function chopBlock(x,y){
  const [sx,sy]=drum(x,y,0,3.6,4.6,BARK[1],END);
  c.beginPath();c.ellipse(sx,sy,2.6,1.4,0,0,TAU);c.strokeStyle=RING;c.lineWidth=.9;c.stroke();
  pplLine(sx+.8,sy-.6,sx+7,sy-9.4,ink,3.6);pplLine(sx+.8,sy-.6,sx+7,sy-9.4,'#d49a5e',2);
  pplPoly([sx-3.2,sy+.6,sx+2.2,sy-.6,sx+2.6,sy-3.6,sx-2.4,sy-3.2],'#aebdca',ink,1.1);pplLine(sx-2.8,sy,sx-2.1,sy-2.8,'#eef4f8',.9);
  pplOval(sx-1.2,sy-.6,1.6,.6,snow);
}
function barrel(x,y){
  const [sx,sy,rx,ry]=drum(x,y,0,3.8,9,'#a8653b','#d39a63');
  for(const q of [.22,.75])pplLine(sx-rx,sy+9*q,sx+rx,sy+9*q,'#3d4855',1.6);
  pplLine(sx-rx*.55,sy+8,sx-rx*.55,sy+1,'#c98a52',1.3);
  pplOval(sx-.4,sy-.6,rx*.8,ry*.75,snow,ink,0,1.2);
}
// Pair of snowshoes leaning on a +y wall at x.
function snowshoes(x,f){
  face('y',x,f,0);
  for(const m of [-1,1]){
    c.save();c.translate(m*1.6,6.4);c.rotate(-.12*m);
    pplOval(0,0,2.5,6.6,'#f3e6cf','#9a6a3e',0,1.4);
    for(let v=-4;v<=4;v+=2)pplLine(-2,v,2,v+1,'#c9a46a',.6);
    pplLine(0,-6.6,0,-9,'#9a6a3e',1.4);
    c.restore();
  }
  c.restore();
}

// ---------------------------------------------------------------- cabins
// Window and door layouts per level: [ax,f,s0,s1,z0,z1]; shared with cabinWindows() for night light.
const HUT={x0:-15,x1:11,y0:-10,y1:7,h:17,base:3};
const LODGE={x0:-18,x1:14,y0:-12,y1:9,h:21,base:4};
const HOME={x0:-19,x1:15,y0:-12,y1:10,h:26,base:5};
const WINDOWS=[
  [],
  [['y',HUT.y1,-12,-7,6,10.6]],
  [['y',LODGE.y1,-13.6,-9,9,14.5],['x',LODGE.x1,-4,.5,9,14.5],['x',LODGE.x1,-2.8,-.2,22,24.8]],
  [['y',HOME.y1,-16,-11.5,8.2,13.6],['y',HOME.y1,9.5,13.5,8.2,13.6],['x',HOME.x1,-4.5,.5,18.4,23.2],['x',HOME.x1,-2.6,-.4,27.2,30.4],['y',6.5,-7.4,-3.6,36,39.4]]
];
const GLOWS=WINDOWS.map(list=>list.map(w=>P(...FP(w[0],w[1],(w[2]+w[3])/2,(w[4]+w[5])/2))));
const HUT_ROOF=gableRoof(HUT,3,2,31),LODGE_ROOF=gableRoof(LODGE,3.5,2.5,38),HOME_ROOF=gableRoof(HOME,3.5,2.5,46);
const LOG_GABLE={kind:'log',col:OLD[2]},BOARD_GABLE={kind:'board',col:PLANK[2],line:GRAIN,hi:PLANK[1]},RED_GABLE={kind:'board',col:'#b5503e',line:'#7a2f26',hi:'#d06a52'};
const HUT_WASH=[.28,'johns','#c8413a',.58,'sock','#e9e2cf',.7,'sock','#b9c6d0',.86,'mitts','#c0582f'];
const LODGE_WASH=[.2,'shirt','#5a9bd0',.45,'towel','#e9f0f4',.62,'sock','#c8413a',.72,'sock','#c8413a',.88,'shirt','#e8dcc0'];
const HOME_WASH=[.24,'quilt','#c8413a',.55,'shirt','#e9f0f4',.74,'shirt','#3f7d5a',.9,'towel','#f2c230'];

function emptyLot(){
  pad(26,11);
  const pts=[[-14,-10],[10,-10],[10,7],[-14,7]];
  for(let i=0;i<4;i++){const p=pts[i],q=pts[(i+1)%4];L([p[0],p[1],4],[q[0],q[1],4],'#c9714d',1)}
  for(const p of pts){stick([p[0],p[1],0],[p[0],p[1],6],1.4,PLANK[1]);L([p[0],p[1],5.6],[p[0],p[1],6.4],'#d9382b',2)}
  logX(-9,1,1.8,13,1.8);logX(-8,5,1.8,13,1.8);logX(-8.5,3,4.8,12,1.8);
  L([-8,3,6.7],[3,3,6.7],ink,3.4);L([-8,3,6.7],[3,3,6.7],snow,2);
  drift(-12,9,6);drift(12,-6,5);
}

function hut(n){
  const b=HUT,g=HUT_ROOF,w=WINDOWS[1][0];
  pad(34,14);path(3,11,22);
  walls(b,g,OLD,LOG_GABLE,'round',null);
  // stretched pelt drying on the gable end
  face('x',b.x1,-5,8.2);
  pplOval(0,0,4.6,5.6,null,'#7a5a36',0,1.6);
  pplPoly([0,4.6,2.6,3,3.4,-1,2,-4.4,0,-3.6,-2,-4.4,-3.4,-1,-2.6,3],'#b98c5c',ink,1.1);
  pplOval(0,0,1.6,2.4,'#d6ad7a');
  for(const [u,v] of [[0,4.6],[3.4,-1],[-3.4,-1],[2,-4.4],[-2,-4.4]])pplLine(u,v,u*1.25,v*1.18,'#7a5a36',.6);
  c.restore();
  win(...w,'hide',n);
  door('y',b.y1,0,6,3,12.3,OLD[1],GRAIN);
  snowshoes(-3,b.y1+.2);
  roof(g,'bark',.82,2.2,0);
  const pipe=stovepipe(5,2,g.front(2),37,1.8);
  // split-log stoop
  blk(-1,7,0,7.5,10.5,1.9,OLD);
  face('y',-1,10.5,.95);pplOval(.5,0,.9,.9,END,ink,0,.8);c.restore();
  face('y',7.5,10.5,.95);pplOval(-.5,0,.9,.9,END,ink,0,.8);c.restore();
  woodpile(11.6,16,0,6,0,6);
  drift(-13.5,9,6);drift(12.6,-7,5);
  chopBlock(14,13);
  pole(24,-4,14);
  laundry([b.x1,b.y0,13.2],[24,-4,14.2],2.4,HUT_WASH);
  smoke(pipe[0],pipe[1],.7,5);
}

function lodge(n){
  const b=LODGE,g=LODGE_ROOF,W=WINDOWS[2];
  pad(42,17);path(0,18.5,29);
  walls(b,g,LOG,BOARD_GABLE,'round',null);
  win(...W[0],'shutter',n,'#4f7a5a');
  win(...W[1],'shutter',n,'#4f7a5a');
  win(...W[2],'glass',n);
  door('y',b.y1,-3,3.5,2.5,15.5,LOG[2],GRAIN);
  // bucksaw on pegs above the woodpile
  face('y',9.2,b.y1,12.4);
  pplLine(-3.6,0,3.6,0,'#9fb0bd',1.4);for(let u=-3.2;u<3.4;u+=1.1)pplLine(u,0,u+.5,-.8,'#566272',.6);
  pplLine(-3.4,-.4,-2.6,3.4,ink,2.2);pplLine(-3.4,-.4,-2.6,3.4,'#c98a4b',1.2);
  pplLine(3.4,-.4,2.6,3.4,ink,2.2);pplLine(3.4,-.4,2.6,3.4,'#c98a4b',1.2);pplLine(-2.6,3.2,2.6,3.2,ROPE,.9);
  c.restore();
  // wall lantern by the door
  L([5.4,b.y1,14.4],[5.4,b.y1+1.6,14.4],'#36414d',1.2);
  lantern(5.4,b.y1+1.6,14.4,n);
  roof(g,'shingle',.55,2.4,3);
  const flue=chimney(g,-14,-4,-9.5,.5,45,STONE,2.6);
  // log deck: split logs run back to the wall, cut ends showing along the front
  blk(-18,9,0,13,15.8,2.5,LOG);
  for(let x=-17,i=0;x<12.6;x+=2.4,i++){face('y',x,15.8,1.25);pplOval(0,0,1.1,1.05,END,ink,0,.8);c.restore()}
  for(let x=-15.6;x<12.6;x+=2.4)L([x,9.2,2.5],[x,15.6,2.5],LOG[2],.9);
  // bench under the window
  stick([-15,11,2.5],[-15,11,6.2],1,PLANK[2]);stick([-10,11,2.5],[-10,11,6.2],1,PLANK[2]);
  blk(-15.8,9.3,6.2,-9.2,12,7.2,PLANK);
  L([-15.4,10.6,7.6],[-9.6,10.6,7.6],snow,1.6);
  woodpile(6.4,12.6,9.4,12.4,2.5,9.4);
  // split-log steps
  blk(-2.8,15.8,0,3.4,18.4,1.3,LOG);
  // log railing either side of the steps
  for(const [xa,xb] of [[-17.4,-3.6],[4,12.6]]){
    stick([xa,15.2,2.5],[xb,15.2,7.6],.9,LOG[2]);
    stick([xa,15.2,8],[xb,15.2,8],2,LOG[1]);
    L([xa,15.2,9.4],[xb,15.2,9.4],snow,1.4);
  }
  for(const x of [-17.4,-3.6,4,12.6]){stick([x,15.2,2.5],[x,15.2,9.4],1.8,LOG[1]);const p=P(x,15.2,9.6);pplOval(p[0],p[1],1.9,1,snow,ink,0,1)}
  drift(15.2,-8,6);drift(-19.5,12.5,5);
  barrel(16.6,3.6);
  pole(19,8,13.4);pole(28,-6,14.2);
  laundry([19,8,12.6],[28,-6,13.4],2.2,LODGE_WASH);
  smoke(flue[0],flue[1],.82,6);
}

function homestead(n){
  const b=HOME,g=HOME_ROOF,W=WINDOWS[3];
  pad(48,19);path(-1,20.5,31);
  walls(b,g,HEWN,RED_GABLE,'#e8dcc0','#efe6d6');
  win(...W[0],'curtain',n,'#e9c46a');
  win(...W[1],'curtain',n,'#e9c46a');
  win(...W[2],'glass',n);
  win(...W[3],'glass',n);
  door('y',b.y1,-4,2.5,3,14.6,'#b5503e','#7a2f26');
  // evergreen wreath on the door
  face('y',-.75,b.y1,11.6);
  c.beginPath();c.arc(0,0,2.2,0,TAU);c.strokeStyle=ink;c.lineWidth=2.8;c.stroke();c.strokeStyle='#3f7a4a';c.lineWidth=1.7;c.stroke();
  for(let i=0;i<5;i++){const a=i*1.26+.4;pplOval(Math.cos(a)*2.2,Math.sin(a)*2.2,.45,.45,'#e04a3a')}
  pplPoly([-1.2,-2.6,1.2,-2.6,0,-1.6],'#d9382b',ink,.6);
  c.restore();
  // window boxes of spruce boughs
  for(const [x0,x1] of [[-16,-11.5],[9.5,13.5]]){
    blk(x0-.8,b.y1,5,x1+.8,b.y1+1.8,7,PLANK);
    for(let x=x0;x<=x1;x+=1.5){const p=P(x,b.y1+.9,7.2);pplOval(p[0],p[1]-.6,1.4,1.2,'#3f7a4a',ink,0,.8)}
    L([x0-.4,b.y1+.9,8.1],[x1+.4,b.y1+.9,8.1],snow,1.4);
  }
  roof(g,'tin',.45,2.4,0);
  // loft dormer on the front slope
  F([[-2,6.5,34.9],[-2,6.5,40],[-2,3.05,40]],'#8e3d30');
  F([[-9,6.5,34.9],[-2,6.5,34.9],[-2,6.5,40],[-5.5,6.5,43.6],[-9,6.5,40]],'#b5503e');
  for(let x=-8;x<-2.4;x+=1.6)fl('y',6.5,x,35,x,Math.min(40,43.4-Math.abs(x+5.5)*1.03),'#7a2f26',.8);
  win(...W[4],'curtain',n,'#e9c46a');
  F([[-9.7,7.4,39.6],[-5.5,7.4,44.2],[-5.5,.2,44.2],[-9.7,3.3,39.6]],ROOFS.tin.edge);
  F([[-5.5,7.4,44.2],[-1.3,7.4,39.6],[-1.3,3.3,39.6],[-5.5,.2,44.2]],ROOFS.tin.top);
  L([-3.4,7.4,41.9],[-3.4,1.8,41.9],ROOFS.tin.line,1.2);
  F([[-9.7,7.4,39.6],[-5.5,7.4,44.2],[-5.5,7.4,42.8],[-9.7,7.4,38.2]],ROOFS.tin.edge);
  F([[-5.5,7.4,44.2],[-1.3,7.4,39.6],[-1.3,7.4,38.2],[-5.5,7.4,42.8]],ROOFS.tin.edge);
  F([[-5.6,7.8,45],[-3.2,7.8,42.5],[-3.2,1.9,42.5],[-5.6,.3,45]],snow);
  F([[-5.6,7.8,45],[-7.8,7.8,42.6],[-7.8,1.9,42.6],[-5.6,.3,45]],S[1]);
  const flue=chimney(g,-16,-4,-11.5,1.5,54,BRICK,1.8);
  // open woodshed against the gable end
  woodpile(15.6,22.6,-10.4,.4,0,10.4);
  fq('x',23.5,-11,1,0,12.8,PLANK[2]);
  for(let y=-9;y<1;y+=2.4)fl('x',23.5,y,0,y,12.6,PLANK[1],.8);
  stick([23.5,1,0],[23.5,1,12.6],1.6,PLANK[1]);stick([15.6,1,0],[15.6,1,16.4],1.6,PLANK[1]);
  slope('y',-12.4,2,15,17.2,24.4,12.4,'shingle',1.8,.7,2);
  // covered porch with railings
  blk(-19,10,0,15,17.5,3,PLANK);
  for(let x=-17;x<15;x+=2.5)L([x,10.2,3],[x,17.3,3],PLANK[2],.8);
  blk(-3.6,17.5,0,2.2,20,1.5,PLANK);blk(-3.6,17.5,1.5,2.2,18.75,3,PLANK);
  for(const [xa,xb] of [[-18.6,-4.6],[3.2,14]]){
    for(let x=xa+2.2;x<xb-.8;x+=2.2)stick([x,17,4],[x,17,9.6],.7,PLANK[1]);
    stick([xa,17,4],[xb,17,4],1,PLANK[2]);stick([xa,17,9.6],[xb,17,9.6],1.5,PLANK[1]);
    L([xa,17,10.6],[xb,17,10.6],snow,1.5);
  }
  for(const x of [-4.6,3.2]){stick([x,17,3],[x,17,10.6],1.8,PLANK[1]);const p=P(x,17,10.9);pplOval(p[0],p[1],1.8,.9,snow,ink,0,1)}
  for(const x of [-18.6,14])stick([x,17,3],[x,17,21.6],1.9,PLANK[1]);
  slope('x',-19.6,15.6,12,25.6,17.8,23.6,'tin',2,.5,2.6);
  lantern(-.7,17.9,21.6,n);
  // sled resting by the west corner
  blk(-26,6,1,-22,12.6,2.2,['#d9614a','#b8453a','#8e3029']);
  L([-26.4,5.4,.4],[-26.4,13.4,.4],'#566272',1.4);L([-21.6,5.4,.4],[-21.6,13.4,.4],'#566272',1.4);
  L([-26.4,13.4,.4],[-26.4,14,2.2],'#566272',1.4);L([-21.6,13.4,.4],[-21.6,14,2.2],'#566272',1.4);
  L([-25.6,9.3,2.6],[-22.4,9.3,2.6],snow,1.8);
  drift(24.6,2.4,6);drift(-21,16.4,5);drift(16,-12.4,5);
  pole(-29,24,17);
  laundry([-18.6,17,18.6],[-29,24,17.6],2.6,HOME_WASH);
  smoke(flue[0],flue[1],.84,7);
}

function cabin(level){
  c.save();c.lineCap='round';c.lineJoin='round';
  const n=night();
  if(level>=3)homestead(n);else if(level===2)lodge(n);else if(level===1)hut(n);else emptyLot();
  c.restore();
}

// ---------------------------------------------------------------- settlers
const COATS=[['#3f7d5a','#2c5c42'],['#d9a03a','#a8741f'],['#2f8a8f','#1f6468'],['#8e3047','#66203a'],['#5a9bd0','#3d74a6'],['#7c8a3a','#5a6527'],
  ['#e0705a','#b24e3c'],['#6b4a8c','#4c3366'],['#e8dcc0','#bfae8c'],['#34528a','#233a66'],['#8a5a3a','#643f27'],['#5e6f82','#435162'],['#c0582f','#8e3c1f']];
const STYLES=['parka','great','capote','vest','plaid','cloak'];
const SHAPE={parka:[7.6,8.8,-9],great:[7.6,9.4,-3.5],capote:[7.8,9,-7.5],vest:[7,7.8,-11],plaid:[8,9,-10],cloak:[7.4,10.6,-4]};
const HATS=['beanie','ushanka','brim','bare','scarfhead','fur','bowler','earmuffs'];
const HAIRDO=['short','long','bun','braid','bald','curly','ponytail'];
const HAIR=['#2a2220','#4a3022','#6b4226','#9a4a26','#c46a2e','#d9b26a','#b9b2a6','#e6e2da'];
const SKIN=['#f7d2b0','#f1bd8f','#e0a679','#c98a5e','#a8693f','#7f4e2e'];
const SCARF=['#d9382b','#f2c230','#2f6fb0','#e9f0f4','#3f9a5a','#ee5f8f','#7a4fa0','#f08a3c','#22a39c'];
const ACCENT=['#fff1d8','#243749','#f2c230','#d9382b'];
const PANTS=['#41556e','#4f4237','#3a3f4a','#5b4636','#2f4d6e','#5a5f3a'];
const BOOTS=['#4b3329','#2f2a2e','#6b3d2b','#3f2c25','#5a3a2a'];
const MITTS=['#e6b04a','#d9382b','#f3e6cf','#3f9a5a','#7a5236','#2f6fb0','#ee5f8f'];
const HATC=['#3a4756','#c94a76','#2f6fb0','#e9b949','#5a3a26','#7a2f3f','#2f7a5a','#efe4cf'];
const FUR=['#8a6a4a','#5a4636','#d9cbb5','#3f3430','#b98c5c'];
const KNIT=['#e9dcc4','#9fb4c8','#c8a27a','#b9c48a','#d99b8a'];
const GEAR=['pack','bedroll','snowshoes','basket','fiddle','none'];
const GEARC=['#9a8a5e','#5f7a52','#8a5a3a','#b0563f','#4f6a8a'];
const TRINKETS=['cup','bell','pouch','charm','horn','key'];
const TRINKETC=['#e0b040','#c8743c','#efe4c8','#8a5a36','#b9c6d0','#4fae8a'];
const POSES=['cross','warm','mug','back','pockets'];
const BAGS=['carpet','trunk','bundle'];
const BEARDS=['full','mustache','chin','stubble'];
function hash(n,k){
  let h=Math.imul(n+0x632be5ab|0,0x9e3779b1)^Math.imul(k+0x2545f491|0,0x85ebca6b);
  h^=h>>>15;h=Math.imul(h,0xc2b2ae35);h^=h>>>13;h=Math.imul(h,0x27d4eb2f);h^=h>>>16;
  return (h>>>0)/4294967296;
}
const pick=(list,n,k)=>list[Math.floor(hash(n,k)*list.length)];
// Strided picks keep consecutive residents apart on the most visible traits.
const cycle=(list,n,step,off)=>list[((n*step+off)%list.length+list.length)%list.length];
const looks=new Map();
function look(seed){
  const n=seed|0;
  let L=looks.get(n);
  if(L)return L;
  const [coat,shade]=cycle(COATS,n,5,2),style=cycle(STYLES,n,5,1),hat=cycle(HATS,n,3,0),[W,H,hem]=SHAPE[style];
  let hairdo=pick(HAIRDO,n,9);
  if(hairdo==='bald'&&(hat==='scarfhead'||hat==='bare'&&hash(n,23)<.5))hairdo='short';
  const scarf=cycle(SCARF,n,4,1);
  let accent=pick(ACCENT,n,14);if(accent===scarf)accent=ink;
  const knit=pick(KNIT,n,24),mitt=pick(MITTS,n,25);
  L={coat,shade,style,W,H,hem,hat,hairdo,scarf,accent,knit,mitt,
    pattern:pick(['plain','stripe','dots'],n,15),
    pants:pick(PANTS,n,3),boot:pick(BOOTS,n,4),bootH:hash(n,5)<.35?6.6:5,
    skin:pick(SKIN,n,20),hair:cycle(HAIR,n,5,3),
    beard:hat!=='scarfhead'&&hash(n,7)<.4?pick(BEARDS,n,8):null,
    hatC:pick(HATC,n,18),hatT:hash(n,19)<.5?pick(FUR,n,26):scarf,fur:pick(FUR,n,27),pom:hash(n,28)<.55,
    sash:pick(SCARF,n,29),
    gear:pick(GEAR,n,11),gearC:pick(GEARC,n,12),bag:pick(BAGS,n,13),
    trinket:pick(TRINKETS,n,16),trinketC:pick(TRINKETC,n,17),
    pose:pick(POSES,n,10),tall:.97+hash(n,21)*.06,phase:hash(n,22)*TAU};
  L.arm=style==='vest'?{coat:knit,mitt}:L;
  looks.set(n,L);
  return L;
}

function torso(L){
  const {W,H,hem:h}=L,vest=L.style==='vest';
  pplCoatPath(L);pplPaint(vest?L.knit:L.coat);
  c.save();c.clip();
  pplOval(-W-2.2,-17,4.4,16,vest?'rgba(22,38,62,.18)':L.shade);
  pplHemLine(h,'rgba(22,38,62,.16)',3,-.6);
  switch(L.style){
    case 'parka':
      pplLine(3.8,-27,4.4,h+1,'rgba(36,55,73,.45)',.9);
      for(let y=-23;y<-12;y+=4)pplRect(4.2,y,2.6,1.2,.5,L.fur,ink,.7);
      pplRect(-3.6,-17.4,4.4,3.4,1,L.shade);pplLine(-3.6,-17.2,.8,-17.2,ink,.7);
      pplHemLine(h,L.fur,3.8,0);
      for(let x=-8;x<9;x+=1.8)pplLine(x,h-.6,x-.4,h+1.2,'rgba(70,50,30,.35)',.7);
      break;
    case 'great':
      pplPoly([1,-27.4,7,-27.4,4.2,-19],L.shade,ink,1);
      for(let y=-20;y<h-1;y+=3.6){pplOval(1.8,y,.75,.75,'#e0b040',ink,0,.5);pplOval(5.8,y,.75,.75,'#e0b040',ink,0,.5)}
      pplRect(-12,-15.4,24,2,0,'#2e2524');pplRect(2.4,-15.9,2.6,3,.5,'#e0b040',ink,.7);
      pplLine(-3.6,h,-3,-12,'rgba(10,20,40,.35)',1);
      break;
    case 'capote':
      pplRect(-14,h-5.2,28,1.3,0,'#3f9a5a');pplRect(-14,h-3.9,28,1.3,0,'#d9382b');pplRect(-14,h-2.6,28,1.3,0,'#f2c230');pplRect(-14,h-1.3,28,1.6,0,'#2f4d7a');
      pplLine(3.6,-26,4.6,h,'rgba(36,55,73,.35)',.9);
      pplRect(-12,-16.6,24,3,0,L.sash);pplLine(-12,-15.1,12,-15.1,'rgba(255,255,255,.3)',.7);
      break;
    case 'vest':
      pplPoly([-W-1,-27.6,-.6,-27.6,2.6,-19.4,5.8,-27.6,W+1,-27.6,W+2,h+1.6,-W-2,h+1.6],L.coat,ink,1.1);
      for(let y=-22;y<h;y+=3.2)pplLine(-W,y,W+1,y-1.2,'rgba(20,30,40,.2)',.8);
      for(let y=-17;y<h;y+=3)pplOval(3.4,y,.6,.6,'#e0b040',ink,0,.4);
      pplRect(-W,h-1.6,2*W+1,1.6,0,'rgba(20,30,40,.18)');
      break;
    case 'plaid':
      for(let x=-7;x<9;x+=3.6)pplLine(x,-30,x,2,'rgba(20,20,30,.38)',1.4);
      for(let y=-25;y<h;y+=4)pplLine(-12,y,12,y,'rgba(20,20,30,.38)',1.4);
      for(let x=-5.2;x<9;x+=3.6)pplLine(x,-30,x,2,'rgba(255,240,200,.28)',.5);
      pplRect(-12,-15.6,24,2.1,0,'#3a2a22');pplRect(-1,-16,2.6,2.9,.5,'#b9c6d0',ink,.7);
      break;
    case 'cloak':
      pplLine(4,-25,H-1,h,'rgba(30,10,40,.35)',1);
      pplLine(-2,-20,-4,h,'rgba(30,10,40,.25)',1);
      break;
  }
  pplLine(W-2,-25.4,H-2.6,h-1.2,'rgba(255,255,255,.2)',1.4);
  c.restore();
  pplCoatPath(L);pplPaint(null,ink,1.6);
  if(L.style==='cloak'){
    pplPoly([-W-1.6,-26.8,W+1.4,-27.2,W+3.2,-18,0,-16.4,-W-3.2,-18],L.shade,ink,1.3);
    for(let x=-W-2.6;x<W+3;x+=1.6){const y=-17.8+1.6*(1-(x/(W+3))**2);pplLine(x,y,x-.3,y+1.8,L.fur,.9)}
  }else if(L.style==='capote'){
    pplLine(-5,-14.2,-6.4,-7.6,ink,3);pplLine(-5,-14.2,-6.4,-7.6,L.sash,1.8);
    pplLine(-3.6,-14.2,-4.4,-8.6,ink,3);pplLine(-3.6,-14.2,-4.4,-8.6,L.sash,1.8);
  }
}
// Full scarf wrapped at the collar; the badge reuses its pattern for the back knot.
function scarfPattern(L,x0,x1,y0,y1){
  if(L.pattern==='stripe')for(let x=x0+1.6;x<x1;x+=2.8)pplLine(x,y0,x+.6,y1,L.accent,1.1);
  else if(L.pattern==='dots')for(let x=x0+1.4;x<x1;x+=2.4)pplOval(x,(y0+y1)/2+((x*7)%2?-.6:.6),.5,.5,L.accent);
}
function scarfWrap(L){
  pplRect(-4.8,-29.2,12,4.4,2,L.scarf,ink,1.4);
  c.save();c.clip();scarfPattern(L,-4.8,7.2,-29.2,-24.8);c.restore();
}
function neckBand(L){
  pplRect(-5.8,-27,4.4,3.4,1.5,L.scarf,ink,1.2);
  c.save();c.clip();scarfPattern(L,-5.8,-1.4,-27,-23.6);c.restore();
}
function scarfTail(L,T,moving){
  const m=moving?1:0,w=Math.sin(T*(moving?12:2.1)+L.phase);
  for(let k=0;k<2;k++){
    const ex=-8.2-m*3.4-k*1.4+w*(m?1:.3),ey=-18.6-m*3.6+k*1.2+w*(m?1.3:.3)*(k?-1:1),qx=-6.4-m*1.2-k*.6,qy=-23.4-m*.8;
    c.beginPath();c.moveTo(-3.6,-25.6);c.quadraticCurveTo(qx,qy,ex,ey);
    c.strokeStyle=ink;c.lineWidth=4.4;c.stroke();c.strokeStyle=L.scarf;c.lineWidth=2.6;c.stroke();
    if(L.pattern!=='plain'){c.setLineDash(L.pattern==='stripe'?[1,1.8]:[.1,2.2]);c.strokeStyle=L.accent;c.lineWidth=L.pattern==='stripe'?2.6:1.2;c.stroke();c.setLineDash([])}
    const dx=ex-qx,dy=ey-qy,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
    for(let i=-1;i<=1;i++)pplLine(ex-uy*i*.9,ey+ux*i*.9,ex+ux*1.6-uy*i*1.1,ey+uy*1.6+ux*i*1.1,L.scarf,.7);
  }
  pplOval(-3.6,-25.6,2,1.8,L.scarf,ink,0,1.2);
}
// Keepsake dangling from the belt at the back hip.
function trinket(L,T,moving){
  const sw=Math.sin(T*(moving?10.5:1.9)+L.phase)*(moving?.3:.07),col=L.trinketC;
  c.save();c.translate(-5.6,-14.6);c.rotate(sw);
  pplLine(0,0,0,2.2,'#3a2c24',.9);
  switch(L.trinket){
    case 'cup':
      c.beginPath();c.arc(2,3.8,1.3,-PI/2,PI/2);c.strokeStyle=ink;c.lineWidth=1.6;c.stroke();c.strokeStyle='#b9c6d0';c.lineWidth=.7;c.stroke();
      pplRect(-1.8,2.1,3.6,3.4,[.3,.3,1,1],'#b9c6d0',ink,1);pplLine(-1.4,2.6,1.4,2.6,'#eef4f8',.7);
      break;
    case 'bell':
      c.beginPath();c.moveTo(-1.6,5.6);c.quadraticCurveTo(-1.6,2,0,2);c.quadraticCurveTo(1.6,2,1.6,5.6);c.closePath();pplPaint(col,ink,1);
      pplOval(0,5.9,.7,.7,'#5a4636');pplLine(-.6,3,-.8,5,'rgba(255,255,255,.5)',.6);
      break;
    case 'pouch':
      pplRect(-2,2.2,4,4.4,1.6,col,ink,1);pplPoly([-2,2.4,2,2.4,1.4,4.2,-1.4,4.2],'rgba(20,20,30,.25)',ink,.7);pplOval(0,4,.5,.5,'#e0b040');
      break;
    case 'charm':
      pplPoly([-2.4,3.8,0,2.2,2.2,3.4,3,2.6,2.8,4.8,2.2,4.2,0,5.6],col,ink,.9);pplOval(-1.2,3.6,.4,.4,ink);
      break;
    case 'horn':
      c.beginPath();c.moveTo(-1.4,2.2);c.quadraticCurveTo(-2,6.6,2.6,6.4);c.lineTo(2.4,5.2);c.quadraticCurveTo(0,5,.8,2.2);c.closePath();pplPaint('#efe4c8',ink,1);
      pplRect(-1.8,1.8,3,1,.4,col,ink,.6);
      break;
    case 'key':
      c.beginPath();c.arc(0,3.2,1.2,0,TAU);c.strokeStyle=ink;c.lineWidth=1.6;c.stroke();c.strokeStyle=col;c.lineWidth=.8;c.stroke();
      pplLine(0,4.4,0,7.6,ink,1.6);pplLine(0,4.4,0,7.6,col,.8);pplLine(0,6.4,1.2,6.4,col,.8);pplLine(0,7.4,1,7.4,col,.8);
      break;
  }
  c.restore();
}
function backGear(L,gear,T,moving,arriving){
  const C=L.gearC;
  switch(gear){
    case 'pack':
      if(arriving){pplLine(-12.6,-15,-12.6,-11.4,'#36414d',.8);pplOval(-12.6,-10,2.4,2,'#36414d',ink,0,1)}
      pplRect(-13,-28.4,7.6,14,2.6,C,ink,1.4);
      pplRect(-12.4,-21,5,4.4,1.2,'rgba(20,20,30,.2)',ink,.8);
      pplPoly([-13,-28,-5.4,-28,-6,-23.4,-12.4,-23.4],'rgba(255,255,255,.18)',ink,.9);
      pplRect(-14.2,-32.4,9.6,4.4,2.2,'#b0563f',ink,1.2);
      pplLine(-11.6,-32.2,-11.6,-28.2,'#3a2c24',.9);pplLine(-7.4,-32.2,-7.4,-28.2,'#3a2c24',.9);
      break;
    case 'bedroll':
      c.beginPath();c.moveTo(-4.4,-29.4);c.quadraticCurveTo(-13.6,-27.4,-10.4,-13.6);
      c.strokeStyle=ink;c.lineWidth=6.6;c.stroke();c.strokeStyle=C;c.lineWidth=4.6;c.stroke();
      c.setLineDash([1.2,3]);c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=4.6;c.stroke();c.setLineDash([]);
      pplLine(-10.8,-26,-8,-24.2,'#3a2c24',1.2);pplLine(-12.4,-18.4,-9.4,-18,'#3a2c24',1.2);
      break;
    case 'snowshoes':
      for(const m of [0,1]){
        c.save();c.translate(-9.4-m*2.2,-25+m*.8);c.rotate(-.2-m*.12);
        pplOval(0,0,3.4,8.6,'#f3e6cf','#9a6a3e',0,1.5);
        for(let v=-6;v<=6;v+=2.4)pplLine(-2.6,v,2.6,v+1.2,'#c9a46a',.6);
        pplLine(0,8.6,0,11.4,'#9a6a3e',1.4);
        c.restore();
      }
      break;
    case 'basket':
      pplPoly([-14,-30,-5.6,-30,-6.4,-13.4,-13.2,-13.4],'#d6b07a',ink,1.3);
      for(let y=-27;y<-14;y+=3.2)pplLine(-13.8,y,-5.9,y,'#a8834e',.9);
      for(let x=-12;x<-6;x+=2)pplLine(x,-29.6,x+.1,-13.8,'#bf9a62',.6);
      pplOval(-11.4,-31,2.6,1.8,'#c98a4b',ink,0,1);pplLine(-8,-30,-6.2,-35,ink,2.2);pplLine(-8,-30,-6.2,-35,'#8a5a3a',1.2);
      break;
    case 'fiddle':
      c.save();c.translate(-9.6,-21);c.rotate(.22);
      pplRect(-1,-16,2,8,1,'#5a3226',ink,1.2);
      c.beginPath();c.ellipse(0,0,4,4.6,0,0,TAU);c.ellipse(0,-6,3,3.4,0,0,TAU);pplPaint('#5a3226',ink,1.4);
      pplOval(0,-3,3,7,'#5a3226');pplLine(-1.6,-6,-2,3,'rgba(255,255,255,.2)',.8);pplRect(-.8,-3.6,1.6,2.4,.6,'#e0b040',ink,.6);
      c.restore();
      break;
  }
}
function carriedBag(L,hx,hy,swing){
  c.save();c.translate(hx,hy);c.rotate(swing);
  c.beginPath();c.moveTo(-1.8,2);c.quadraticCurveTo(0,-1.8,1.8,2);c.strokeStyle=ink;c.lineWidth=2;c.stroke();c.strokeStyle='#5a3a2a';c.lineWidth=.9;c.stroke();
  if(L.bag==='trunk'){
    pplRect(-4.6,1.6,9.2,6.4,1,'#8a5a36',ink,1.3);
    pplLine(-2.2,1.8,-2.2,7.8,'#4a2f2a',1.1);pplLine(2.2,1.8,2.2,7.8,'#4a2f2a',1.1);
    pplRect(-.8,1.4,1.6,1.4,.3,'#e0b040',ink,.6);
  }else{
    pplRect(-4.2,1.6,8.4,6.4,[1.6,1.6,2.6,2.6],L.gearC,ink,1.3);
    for(let x=-2.8;x<4;x+=2.4){pplLine(x,2.6,x+1.2,4.6,L.accent,.7);pplLine(x+1.2,4.6,x,6.6,L.accent,.7)}
    pplLine(-4,2.6,4,2.6,'#3a2c24',1);
  }
  c.restore();
}
function bundleStick(L,hx,hy,T,moving){
  const b=moving?Math.sin(T*10.5+L.phase)*.8:0,ex=-11.4,ey=-33.8+b*.5;
  pplLine(hx,hy,ex,ey,ink,2.4);pplLine(hx,hy,ex,ey,'#c98a4b',1.2);
  c.save();c.translate(ex+.4,ey+1);c.rotate(b*.1);
  pplOval(0,3.4,4.4,3.8,L.gearC,ink,0,1.3);
  for(let i=0;i<5;i++)pplOval(-2.4+i*1.3,2.4+(i%2)*1.6,.45,.45,L.accent);
  pplPoly([-1.4,0,1.4,0,2.4,-1.8,-2.4,-1.8],L.gearC,ink,1);
  c.restore();
}
function backHair(L,x,y,sw){
  const hair=L.hair,d=L.hairdo;
  if(d!=='bald')pplOval(x-2.2,y-.6,4.6,5.4,hair,ink);
  switch(d){
    case 'long':
      c.beginPath();c.moveTo(x-4.4,y-3.6);c.quadraticCurveTo(x-8.2,y+2,x-6.6-sw*.6,y+8.6);c.lineTo(x-2.2-sw*.4,y+7.6);c.quadraticCurveTo(x-1.6,y+3,x-1,y+1);c.closePath();pplPaint(hair,ink,1.3);
      break;
    case 'braid':
      for(let i=0;i<4;i++)pplOval(x-4.8-i*.4-sw*i*.25,y+2.4+i*2.3,1.6,1.5,hair,ink,0,1);
      pplRect(x-7.3-sw*.9,y+10.4,2.4,1,.4,L.scarf,ink,.6);
      pplPoly([x-6.9-sw,y+11.4,x-5.3-sw,y+11.4,x-6.1-sw,y+13.2],hair,ink,.8);
      break;
    case 'ponytail':
      c.beginPath();c.moveTo(x-5,y-3.4);c.quadraticCurveTo(x-10-sw,y-1,x-8.2-sw*1.2,y+5.6);c.quadraticCurveTo(x-7.4,y+1.4,x-4.2,y-.6);c.closePath();pplPaint(hair,ink,1.2);
      pplOval(x-5.2,y-2.6,1.2,1.2,L.scarf,ink,0,.7);
      break;
    case 'bun':pplOval(x-4.8,y-4.6,2.7,2.5,hair,ink,0,1.3);break;
    case 'curly':for(let i=0;i<4;i++)pplOval(x-5.2+i*.4,y-3+i*2,2,2,hair,ink,0,1.1);break;
  }
}
function hatBack(L,x,y,sw){
  switch(L.hat){
    case 'ushanka':pplRect(x-6,y-2.4,4,8.6,2,L.hatT,ink,1.3);break;
    case 'scarfhead':
      pplOval(x-1,y-.2,7,7.4,L.hatC,ink);
      pplPoly([x-6.2,y+1.6,x-9.4-sw,y+5.4,x-7.6-sw,y+6.4,x-5.2,y+3.6],L.hatC,ink,1);
      break;
    case 'fur':pplOval(x-1.8,y-4.2,6.6,4.4,L.fur,ink);break;
  }
}
function frontHair(L,x,y){
  const hair=L.hair,d=L.hairdo,show=L.hat==='bare'||L.hat==='earmuffs';
  if(d==='bald'){
    if(show){pplOval(x-3.9,y+.2,1.8,2.6,hair,ink,0,1);c.beginPath();c.arc(x,y-1,4.4,3.7,4.5);c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1.1;c.stroke()}
    return;
  }
  if(!show){if(L.hat!=='scarfhead'&&L.hat!=='ushanka')pplPoly([x+.6,y-4.4,x+4.6,y-4,x+3.2,y-2.6,x+1.8,y-3.4,x+.8,y-2.4],hair,ink,.9);return}
  if(d==='curly'){
    for(let i=0;i<6;i++){const a=PI*1.05+i*.4;pplOval(x+Math.cos(a)*5.2,y-.8+Math.sin(a)*5.2,2.1,2,hair,ink,0,1)}
    return;
  }
  c.beginPath();c.moveTo(x-5.9,y+.8);c.bezierCurveTo(x-6.8,y-8,x+6.6,y-8.8,x+6.3,y-2.4);
  c.quadraticCurveTo(x+3.6,y-4.6,x+1.8,y-2.6);c.quadraticCurveTo(x-.4,y-4.2,x-2.4,y-1.8);c.quadraticCurveTo(x-3.6,y+.6,x-5.9,y+.8);c.closePath();
  pplPaint(hair,ink,1.3);
  pplLine(x-1,y-5.8,x+2.6,y-5.6,'rgba(255,255,255,.22)',1);
}
function hatFront(L,x,y){
  const C=L.hatC,T2=L.hatT;
  switch(L.hat){
    case 'beanie':
      pplToqueDome(x,y,C);
      for(let i=0;i<3;i++)pplLine(x-5.4+i*.2,y-5.2-i*1.6,x+5.2-i*.3,y-5.4-i*1.6,i===1?L.accent:'rgba(255,255,255,.2)',i===1?1.2:.8);
      pplRect(x-6.6,y-4.6,12.8,3.3,1.6,T2,ink,1.3);
      for(let u=x-5.4;u<x+5.6;u+=1.4)pplLine(u,y-4.2,u,y-1.7,'rgba(20,30,40,.22)',.6);
      if(L.pom)pplOval(x-.3,y-9.4,2.4,2.3,T2,ink,0,1.3);
      break;
    case 'ushanka':
      c.beginPath();c.moveTo(x-5.8,y-3);c.bezierCurveTo(x-6,y-11,x+6,y-11,x+5.8,y-3);c.closePath();pplPaint(C,ink,1.4);
      pplRect(x-6.9,y-6.2,13.6,4.4,2.2,T2,ink,1.3);
      for(let u=x-5.6;u<x+6;u+=1.6)pplLine(u,y-5.6,u-.4,y-2.6,'rgba(40,25,15,.3)',.7);
      pplRect(x-4.4,y-2.4,3.8,7.8,1.8,T2,ink,1.2);pplLine(x-2.6,y+5.4,x-2,y+7.8,'#3a2c24',.8);
      break;
    case 'brim':
      pplOval(x-.2,y-3.6,9.4,2.3,C,ink,0,1.4);
      c.beginPath();c.moveTo(x-4.6,y-3.8);c.lineTo(x-4.3,y-9.8);c.quadraticCurveTo(x,y-8.2,x+4.3,y-10);c.lineTo(x+4.6,y-3.8);c.closePath();pplPaint(C,ink,1.4);
      pplRect(x-4.6,y-5.8,9.2,1.9,0,T2);pplLine(x-4.6,y-5.8,x+4.6,y-5.8,ink,.8);
      c.beginPath();c.ellipse(x-.2,y-3.6,9.4,2.3,0,0,PI);pplPaint(C,ink,1.4);
      pplLine(x+2.2,y-9,x+2.6,y-6.4,'rgba(255,255,255,.25)',1);
      break;
    case 'bowler':
      c.beginPath();c.ellipse(x,y-3.6,5.4,5.6,0,PI,TAU);c.closePath();pplPaint(C,ink,1.4);
      pplRect(x-5.4,y-5,10.8,1.6,0,T2);
      pplOval(x,y-3.4,7.4,1.5,C,ink,0,1.3);
      pplLine(x+2,y-8,x+3.4,y-6,'rgba(255,255,255,.3)',1.1);
      break;
    case 'scarfhead':
      c.beginPath();c.ellipse(x+.4,y-1.8,6.4,4.8,-.12,PI,TAU);c.closePath();pplPaint(C,ink,1.3);
      c.beginPath();c.moveTo(x-6,y-1.4);c.lineTo(x-3.8,y+5);c.lineTo(x-.6,y+5.8);c.lineTo(x-1.4,y-1);c.closePath();pplPaint(C,ink,1.2);
      for(const [u,v] of [[-3,-3.6],[1.4,-4.4],[4,-2.8],[-3.6,2],[-1.8,-1.2]])pplOval(x+u,y+v,.6,.6,L.accent);
      pplPoly([x+1,y+6,x+3.6,y+8.6,x+1.8,y+8.8],C,ink,.9);pplOval(x+.8,y+5.8,1.5,1.2,C,ink,0,.9);
      break;
    case 'fur':
      pplRect(x-6.2,y-11.2,12.4,8.8,[4,4,1.6,1.6],L.fur,ink,1.4);
      for(let u=x-4.6;u<x+5;u+=1.8)pplLine(u,y-9.8,u-.5,y-3.4,'rgba(40,25,15,.3)',.8);
      pplLine(x-4,y-10.4,x+4,y-10.6,'rgba(255,255,255,.25)',1);
      break;
    case 'earmuffs':
      c.beginPath();c.ellipse(x-.6,y-1,5.6,6.8,-.35,PI*1.08,PI*1.98);c.strokeStyle=ink;c.lineWidth=2.8;c.stroke();c.strokeStyle=C;c.lineWidth=1.5;c.stroke();
      pplOval(x-2.8,y+.8,2.6,2.9,T2,ink,0,1.3);pplOval(x-3.2,y+.2,1,1.1,'rgba(255,255,255,.45)');
      break;
  }
}
function head(L,T,moving,s,mood){
  const x=1.6,y=-31,sw=moving?s:Math.sin(T*1.6+L.phase)*.3,hat=L.hat;
  backHair(L,x,y,sw);
  hatBack(L,x,y,sw);
  pplOval(x,y,5.6,5.9,L.skin,ink);
  if(hat!=='ushanka'&&hat!=='scarfhead'&&hat!=='earmuffs'){pplOval(x-2.8,y+.8,1.5,2,L.skin,ink,0,1.2);pplLine(x-2.9,y+.2,x-2.6,y+1.4,'rgba(180,90,60,.5)',.7)}
  frontHair(L,x,y);
  pplOval(x+3.3,y+2.3,1.5,1,'rgba(236,104,96,.45)');
  const ey=y-.1,blink=((T*.9+L.phase)%3.3)<.09;
  for(const ex of [x+1.5,x+4.3]){
    if(mood>1){c.beginPath();c.arc(ex,ey+.6,1,PI*1.15,PI*1.85);c.strokeStyle=ink;c.lineWidth=1.1;c.stroke()}
    else if(blink)pplLine(ex-.9,ey,ex+.9,ey,ink,1);
    else{pplOval(ex,ey,.9,1.25,ink);pplOval(ex+.3,ey-.5,.35,.35,'#ffffff')}
  }
  const beard=L.beard,bc=L.hair;
  if(beard==='full'){
    c.beginPath();c.moveTo(x-3.6,y);c.quadraticCurveTo(x-3.4,y+7.6,x+2.4,y+7.2);c.quadraticCurveTo(x+6,y+6,x+5.6,y+2.2);
    c.quadraticCurveTo(x+3.8,y+3.6,x+1.4,y+2.6);c.quadraticCurveTo(x-.8,y+1.6,x-1.4,y-.6);c.closePath();pplPaint(bc,ink,1.3);
    pplOval(x+4.1,y+2.3,2.1,1,bc,ink,0,1);
  }else{
    if(mood){c.beginPath();c.arc(x+3.8,y+2.6,1.3,.2,PI-.2);c.strokeStyle=ink;c.lineWidth=1;c.stroke()}
    else pplLine(x+3.2,y+3.4,x+4.4,y+3.3,'rgba(36,55,73,.7)',.9);
    if(beard==='mustache')pplOval(x+4.1,y+2.2,2.2,1,bc,ink,0,1);
    else if(beard==='chin')pplOval(x+3.4,y+4.8,1.6,1.8,bc,ink,0,1);
    else if(beard==='stubble'){const a=alpha(.45);for(let i=0;i<6;i++)pplOval(x+1+i*.8,y+4+(i%2)*.8,.3,.3,ink);c.globalAlpha=a}
  }
  hatFront(L,x,y);
  pplOval(x+5.5,y+1,1.4,1.2,L.skin,ink,0,1.2);
  pplOval(x+5.7,y+.9,.6,.5,'rgba(236,104,96,.6)');
}
function mug(T,L){
  pplRect(7,-24.6,3.8,3.8,[.4,.4,1.2,1.2],'#d9e3ea',ink,1);
  c.beginPath();c.arc(10.9,-22.7,1.2,-PI/2,PI/2);c.strokeStyle=ink;c.lineWidth=1.6;c.stroke();c.strokeStyle='#d9e3ea';c.lineWidth=.7;c.stroke();
  pplLine(7.4,-24,10.4,-24,'#6b3a1f',.9);
  for(let i=0;i<2;i++){
    const q=(T*.7+i*.5+L.phase)%1,a=alpha((1-q)*.6);
    pplLine(8.4+i*1.4+Math.sin(q*7+i)*1.1,-25.6-q*6,8.6+i*1.4+Math.sin(q*7+i+1)*1.1,-27-q*6,'#ffffff',1);
    c.globalAlpha=a;
  }
}

function resident(a){
  const L=look(a.resident),T=elapsed,moving=!!a.moving,arriving=!!a.arriving;
  const g=T*10.5+L.phase,s=moving?Math.sin(g):0,lift=Math.cos(g);
  const gear=arriving&&L.gear==='none'?'pack':L.gear,bundle=arriving&&L.bag==='bundle';
  const hang=(ang,l,x,y)=>[x+Math.sin(ang)*l,y+Math.cos(ang)*l];
  let near,far,farFront=false,lean,mood=0,pose=null,rate=.32,stance=moving?0:.8,tap=0;
  if(moving){
    lean=arriving?.11:.07;
    far=hang(s*.85,10,3.2,-24.4);
    near=bundle?[4.2,-21.6]:arriving?hang(-s*.3,10.6,-1.2,-24.2):hang(-s*.85,10.4,-1.2,-24.2);
  }else{
    lean=Math.sin(T*1.3+L.phase)*.012;
    pose=arriving?(bundle?'bundle':'pockets'):L.pose;
    switch(pose){
      case 'cross':far=[.4,-20.6];near=[6.4,-20.2];farFront=true;break;
      case 'warm':{const k=Math.sin(T*9+L.phase)*.7;far=[7.4+k,-24.2];near=[8.4-k,-25];farFront=true;mood=2;rate=1.05;tap=Math.max(0,Math.sin(T*3+L.phase))**8*2.2;break}
      case 'mug':far=[7.2,-21.4];near=[8.6,-21];farFront=true;mood=1;break;
      case 'back':far=[-3.6,-15.6];near=[-5.4,-15.8];lean=Math.sin(T*1.1+L.phase)*.03;break;
      case 'bundle':far=[4.6,-15.6];near=[4.2,-21.6];break;
      default:far=[4.4,-15.6];near=[-.8,-15.2];
    }
  }
  c.save();c.lineCap='round';c.lineJoin='round';
  shadow(10.5);
  c.scale((a.face||1)<0?-1:1,L.tall);
  if(arriving&&!moving&&!bundle)carriedBag(L,10.2,-8,0);
  pplLeg(-2.3,-2.3-stance-s*4.6,moving?Math.max(0,-lift)*2.6:0,L,true);
  pplLeg(2.3,2.3+stance+s*4.6,moving?Math.max(0,lift)*2.6:tap,L,false);
  const bob=moving?-Math.abs(lift)*(arriving?1.9:1.5):Math.sin(T*2.6+L.phase)*.35;
  c.save();
  c.translate(0,bob-12);c.rotate(lean);c.translate(0,12);
  backGear(L,gear,T,moving,arriving);
  pplArm(3.2,-24.4,far[0],far[1],L.arm,20,true);
  torso(L);
  scarfWrap(L);
  if(bundle)bundleStick(L,near[0],near[1],T,moving);
  head(L,T,moving,s,mood);
  trinket(L,T,moving);
  scarfTail(L,T,moving);
  if(farFront)pplMitt(far[0],far[1],L.arm,true);
  if(pose==='mug')mug(T,L);
  if(moving&&arriving&&!bundle)carriedBag(L,near[0],near[1],-s*.16);
  pplArm(-1.2,-24.2,near[0],near[1],L.arm,20,false);
  pplBreath(7,-28,T,rate,L.phase);
  c.restore();
  c.restore();
}

// Hired settlers keep their scarf and keepsake over the role outfit.
function badge(resident,moving){
  const L=look(resident);
  trinket(L,elapsed,moving);
  neckBand(L);
  scarfTail(L,elapsed,moving);
}

return {cabin,resident,badge,glows:level=>GLOWS[Math.max(0,Math.min(3,level|0))]};
})();

function drawCabin(level){villageArt.cabin(level)}
function drawResident(a){villageArt.resident(a)}
function drawBadge(resident,moving){villageArt.badge(resident,moving)}
// Screen offsets of a cabin's windows from its ground origin, for night light pools.
function cabinWindows(level){return villageArt.glows(level)}
