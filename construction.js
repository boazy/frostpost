// Frostpost construction art: the railcar workshop and the arcade-style price tiles.
// World axes project as x -> (0.866, 0.5) and y -> (-0.866, 0.5); z rises straight up.
// Both drawings are relative to the projected ground centre supplied by place().
const constructionArt=(()=>{
const K=.866,PI=Math.PI;
const WALL=['#dca26b','#bd7f50','#93593a'];       // vertical board siding: top, lit (+y) face, shaded (+x) face
const W=['#f0bb7f','#d08c55','#9d5d3c'];
const D=['#c27f53','#9a5a3d','#70402f'];
const PLX=['#f6c98f','#cf8f57','#dca46c'];
const TRP=['#f7ecd2','#eadbb8','#cdb98f'];        // painted trim boards
const RED=['#e47a64','#c4503f','#97382d'];
const TEAL=['#8fd3c4','#4f9d91','#2f6b66'];
const TIN=['#93a8bb','#5f7387','#71869a'];        // tin roof: slope, edges, seams
const TIE=['#9a7458','#7a5843','#5e4335'];
const LAMP=['#4c5a68','#3a4652','#2b343d'];
const S=[snow,'#d9ecf8','#b1d0e8'];
const ST=['#c3ccd6','#9daab8','#7a8a9c'];
const IR=['#77879a','#516173','#38434f'];
const TRIM='#f3e4c2',GRAIN='#6b3d2b',GLOW='#ffd27a',FIRE='#ff9a3c',DARK='#4a2f2a',BRASS='#e5b04e',ROPE='#7a6a55';
// Shed footprint, wall height, ridge height, eave overhang and ridge line.
const X0=-36,X1=12,Y0=-30,Y1=2,H=28,ZR=46,O=4,VC=-14;
const P=(x,y,z=0)=>[(x-y)*K,(x+y)*.5-z];
const zs=y=>ZR-(ZR-H)*Math.abs(y-VC)/(Y1+O-VC);   // height of the main roof surface above y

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
// Vertical faces: ax 'y' is the plane y=f (s runs along x), ax 'x' is the plane x=f (s runs along y).
const FP=(ax,f,s,z)=>ax==='y'?[s,f,z]:[f,s,z];
function fq(ax,f,s0,s1,z0,z1,col,edge=ink){F([FP(ax,f,s0,z0),FP(ax,f,s1,z0),FP(ax,f,s1,z1),FP(ax,f,s0,z1)],col,edge)}
function fl(ax,f,s0,z0,s1,z1,col,w=1.5){L(FP(ax,f,s0,z0),FP(ax,f,s1,z1),col,w)}
function plane(ax,x,y,z,fn){const p=P(x,y,z);c.save();c.translate(p[0],p[1]);if(ax==='y')c.transform(K,.5,0,-1,0,0);else c.transform(-K,.5,0,-1,0,0);fn();c.restore()}

function drum(x,y,z,r,h,side,top){
  const [sx,sy]=P(x,y,z),rx=r*1.22,ry=r*.71;
  c.beginPath();c.moveTo(sx-rx,sy-h);c.lineTo(sx-rx,sy);c.ellipse(sx,sy,rx,ry,0,PI,0,true);c.lineTo(sx+rx,sy-h);c.closePath();paint(side);
  oval(sx,sy-h,rx,ry,top,ink);
  return [sx,sy-h,rx,ry];
}
// Horizontal cylinder running along +x; only its +x end cap faces the viewer.
function cylX(x,y,z,len,r,pal){
  const a=P(x,y,z),b=P(x+len,y,z),nx=-.61*r,ny=K*1.22*r;
  plane('x',x,y,z,()=>oval(0,0,r,r,pal[2],ink));
  poly([a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,b[0]-nx,b[1]-ny,a[0]-nx,a[1]-ny],pal[1]);
  line(a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,ink,2);line(a[0]-nx,a[1]-ny,b[0]-nx,b[1]-ny,ink,2);
  line(a[0]-nx*.5,a[1]-ny*.5,b[0]-nx*.5,b[1]-ny*.5,pal[0],Math.max(1,r*.42));
  line(a[0]+nx*.45,a[1]+ny*.45,b[0]+nx*.45,b[1]+ny*.45,pal[2],1);
  plane('x',x+len,y,z,()=>oval(0,0,r,r,pal[1],ink));
}
// Band around a cylinder along x: the visible half circle of the plane x.
function band(x,y,z,r,col,w=1.8){plane('x',x,y,z,()=>{c.beginPath();c.arc(0,0,r,-PI/4,PI*.75);c.strokeStyle=ink;c.lineWidth=w+1.6;c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke()})}
function wheel(ax,x,y,z,r,ang,rim=IR[1],spokes=6){
  plane(ax,x,y,z,()=>{
    c.rotate(ang);
    c.beginPath();c.arc(0,0,r,0,PI*2);c.arc(0,0,r*.74,0,PI*2,true);paint(rim);
    for(let i=0;i<spokes;i++){const a=i*PI*2/spokes;line(Math.cos(a)*r*.2,Math.sin(a)*r*.2,Math.cos(a)*r*.78,Math.sin(a)*r*.78,rim,1.8)}
    oval(0,0,r*.26,r*.26,IR[2],ink);
  });
}
function drift(x,y,w){const [sx,sy]=P(x,y,0);c.beginPath();c.ellipse(sx,sy,w,w*.42,0,0,PI*2);paint(S[1]);oval(sx-w*.15,sy-w*.1,w*.7,w*.24,snow)}
function snowTop(x0,y0,x1,y1,z,h=2.2){blk(x0-.6,y0-.6,z,x1+.6,y1+.6,z+h,S)}
function smoke(x,y,z,s=1,col='#e4ecf3',n=6,spd=.28){
  const [sx,sy]=P(x,y,z),T=elapsed*spd,a=[];
  for(let i=0;i<n;i++)a.push([(T+i/n)%1,i]);
  a.sort((u,v)=>v[0]-u[0]);
  for(const [p,i] of a){const r=(3+p*9)*s;fade(Math.min(1,(1-p)*1.8)*.85,()=>oval(sx+(p*18+Math.sin(p*5+i*2.1)*3)*s,sy-(3+p*50)*s,r,r*.86,col,'#9db3c7'))}
}
function lantern(x,y,z){
  const [sx,sy]=P(x,y,z),g=.85+Math.sin(elapsed*7+x)*.1;
  fade(.24*g,()=>oval(sx,sy+6,12,10,'#ffc65a'));
  poly([sx-3.6,sy+1.5,sx+3.6,sy+1.5,sx+2.2,sy-1.5,sx-2.2,sy-1.5],'#36414d',ink);
  box(sx-3,sy+1.5,6,7.5,GLOW,1.5,ink);
  line(sx,sy+2.5,sx,sy+8,'#36414d',1.2);
  box(sx-3.6,sy+9,7.2,2,'#36414d',1);
}

// ---------------------------------------------------------------- shed interior (seen through the open bay)
function interior(){
  const T=elapsed;
  F([[X0,Y0,0],[X1,Y0,0],[X1,Y1,0],[X0,Y1,0]],'#6a4d3a',null);
  fq('y',Y0,X0,X1,0,H,'#7c4d36',null);
  for(let x=X0+3;x<X1;x+=4)fl('y',Y0,x,0,x,H,'#5f3826',1.1);
  fq('x',X0,Y0,Y1,0,H,'#5c3a2b',null);
  // workbench, forge and anvil along the back wall
  blk(-11,-30,0,-4,-26.5,6.4,D);L([-10.5,-26.5,5],[-4.5,-26.5,5],GRAIN,1);
  blk(-8,-29,6.4,-6,-27,8,IR);
  blk(-3,-30,0,4,-25.5,6.2,ST);
  fq('y',-25.5,-1.6,2.6,1.4,5,DARK);
  fade(.75+.25*Math.sin(T*11)*Math.sin(T*4.3),()=>fq('y',-25.5,-1,2,1.8,4.4,FIRE,null));
  fade(.3+.1*Math.sin(T*9),()=>{const [sx,sy]=P(.5,-24,3);oval(sx,sy,9,5,'#ffb347')});
  blk(6,-24.5,0,8,-22.5,3,IR);blk(4.8,-25,3,9.6,-22,4.6,IR);
}
function track(){
  F([[-30,-21.8,0],[50,-21.8,0],[50,-6.2,0],[-30,-6.2,0]],'#c6d5e1',null);
  for(let x=-30;x<49;x+=5.2)blk(x,-21.5,0,x+2.2,-6.5,1.2,TIE);
  for(let x=-27;x<49;x+=10.4){const [sx,sy]=P(x,-14+Math.sin(x)*4,.4);oval(sx,sy,2.4,1,snow)}
  for(const y of[-18,-10]){L([-30,y,1.9],[49,y,1.9],ink,3.6);L([-30,y,2.3],[49,y,2.3],'#b4c4cf',1.6)}
  for(const y of[-18,-10]){const [sx,sy]=P(49,y,2.4);oval(sx-.5,sy,2.6,1.3,snow,'#9db3c7')}
}
function shopWheelsets(){
  for(const x of[-2,6]){
    wheel('y',x,-19.4,5.8,3.2,0);
    L([x,-19.4,5.8],[x,-8.6,5.8],IR[2],2.2);
    wheel('y',x,-8.6,5.8,3.2,0);
  }
  // warm forge light and the shadow under the lintel
  fade(.2+.05*Math.sin(elapsed*6),()=>fq('x',X1,-22,-6,0,23,'#ffb04a',null));
  fade(.32,()=>fq('x',X1,-22,-6,16,23,ink,null));
}

// ---------------------------------------------------------------- shed walls
function pane(s0,s1,z0,z1){
  const f=Y1;
  fq('y',f,s0-1.3,s1+1.3,z0-1.3,z1+1.3,TRIM);
  fq('y',f,s0,s1,z0,z1,GLOW);
  fade(.6+.15*Math.sin(elapsed*3.1+s0),()=>fq('y',f,s0,s1,z0,(z0+z1)/2,'#ffa24a',null));
  const sm=(s0+s1)/2;fl('y',f,sm,z0,sm,z1,DARK,1.4);
  for(const t of[1/3,2/3]){const z=z0+(z1-z0)*t;fl('y',f,s0,z,s1,z,DARK,1.2)}
  fq('y',f,s0-2.2,s1+2.2,z0-2.8,z0-1.3,snow);
}
// Sliding barn door pushed aside along its overhead rail.
function leaf(s0,s1){
  const x=X1+1.2,z1=24.6;
  fq('x',x,s0,s1,.6,z1,RED[2]);
  for(let s=s0+1.8;s<s1-.5;s+=1.8)fl('x',x,s,1.2,s,z1-.6,'#7a2c24',1);
  for(const z of[2,12.6,z1-1.4])fl('x',x,s0+.6,z,s1-.6,z,TRIM,1.8);
  fl('x',x,s0+.8,2,s1-.8,12.6,TRIM,1.6);fl('x',x,s0+.8,12.6,s1-.8,z1-1.4,TRIM,1.6);
  for(const s of[s0+1.6,s1-1.6]){const [sx,sy]=P(x,s,z1+1.2);oval(sx,sy,1.2,1.2,IR[1],ink)}
}
function shell(){
  const ex=X1;
  // gable end with the open bay
  fq('x',ex,Y0,-22,0,H,WALL[2]);fq('x',ex,-6,Y1,0,H,WALL[2]);fq('x',ex,-22,-6,23,H,WALL[2]);
  F([[ex,Y0,H],[ex,Y1,H],[ex,Y1,zs(Y1)-1],[ex,VC,ZR],[ex,Y0,zs(Y0)-1]],WALL[2]);
  for(let y=Y0+2;y<Y1-.5;y+=3.6){const z0=y>-22.5&&y<-5.5?23:3;fl('x',ex,y,z0,y,zs(y)-1.5,GRAIN,1.2)}
  fl('x',ex,Y0,H,Y1,H,GRAIN,2);
  fq('x',ex,Y0,-22,0,3,ST[2]);fq('x',ex,-6,Y1,0,3,ST[2]);
  blk(X1-1.2,Y0-.8,0,X1+.8,Y0+1.2,H,TRP);
  fq('x',ex+.2,-23.4,-22,0,24.6,TRP[2]);fq('x',ex+.2,-6,-4.6,0,24.6,TRP[2]);fq('x',ex+.2,-23.4,-4.6,23,24.6,TRP[1]);
  // wheel emblem over the bay
  plane('x',ex+.3,VC,35.4,()=>{oval(0,0,5.6,5.6,W[1],ink);oval(0,0,4.6,4.6,'#6e3226')});
  wheel('x',ex+.4,VC,35.4,4.1,elapsed*.4,BRASS,8);
  // long lit wall with windows and a side door
  fq('y',Y1,X0,X1,0,H,WALL[1]);
  for(let x=X0+2;x<X1-.5;x+=3.6){fl('y',Y1,x,3,x,H,GRAIN,1.3);fl('y',Y1,x+.7,3,x+.7,H-.5,'#e2b07c',.8)}
  fl('y',Y1,X0,H-.5,X1,H-.5,GRAIN,2);
  fq('y',Y1,X0,X1,0,3,ST[1]);
  for(let x=X0+3;x<X1;x+=6)fl('y',Y1,x,0,x,3,ST[2],1);
  pane(-30,-25,13,20);pane(-20,-15,13,20);
  fq('y',Y1,-10.8,-3.2,0,19,TRP[1]);fq('y',Y1,-10,-4,0,18,RED[1]);
  for(let x=-8.5;x<-4.5;x+=1.5)fl('y',Y1,x,.5,x,17.5,'#8e3429',1);
  {const [sx,sy]=P(-5.3,Y1,9);oval(sx,sy,1.1,1.1,BRASS,ink)}
  blk(-11,Y1,0,-3,Y1+3,1.6,ST);
  stick([-13,Y1,22],[-13,Y1+2.5,22],1.2,'#36414d');lantern(-13,Y1+2.5,21.5);
  blk(X0-.8,Y1-1.2,0,X0+1.2,Y1+.8,H,TRP);blk(X1-1.2,Y1-1.2,0,X1+.8,Y1+.8,H,TRP);
  // overhead rail and the two pushed-aside leaves
  L([ex+1.6,Y0-1.5,26.3],[ex+1.6,Y1+1.5,26.3],ink,3.6);L([ex+1.6,Y0-1.5,26.5],[ex+1.6,Y1+1.5,26.5],IR[0],1.6);
  leaf(-30.6,-23.4);leaf(-4.6,2.6);
}

// ---------------------------------------------------------------- roof, chimney, ventilator
function sheet(a,b,vc,f,zr,ze,th,mid){
  const at=s=>[vc+(f-vc)*s,zr+(ze-zr)*s],edge=u=>mid+.07*Math.sin(u*.37+zr)+.04*Math.sin(u*1.13);
  const pts=[[a-1,vc,zr+th],[b+1,vc,zr+th]],n=Math.ceil((b-a+2)/3);
  for(let i=0;i<=n;i++){const u=b+1-(b-a+2)*i/n,[v,z]=at(edge(u));pts.push([u,v,z+th*.5])}
  F(pts,snow);
  const [v2,z2]=at(edge(b+1));
  F([[b+1,vc,zr+th],[b+1,v2,z2+th*.5],[b+1,v2,z2-.6],[b+1,vc,zr-.6]],S[2]);
}
function tinRoof(){
  const a=X0-O,b=X1+O,f=Y1+O,k=Y0-O,ze=H,zr=ZR,th=2.6;
  F([[a,k,ze],[b,k,ze],[b,VC,zr],[a,VC,zr]],S[1]);
  F([[b,k,ze],[b,VC,zr],[b,VC,zr-th],[b,k,ze-th]],TIN[1]);
  F([[b,VC,zr],[b,f,ze],[b,f,ze-th],[b,VC,zr-th]],TIN[1]);
  F([[a,f,ze],[b,f,ze],[b,f,ze-th],[a,f,ze-th]],TIN[1]);
  F([[a,f,ze],[b,f,ze],[b,VC,zr],[a,VC,zr]],TIN[0]);
  for(let u=a+3;u<b-1;u+=4){L([u,f,ze],[u,VC,zr],TIN[2],1.4);L([u+.9,f,ze],[u+.9,VC,zr],'#c3d2de',.8)}
  sheet(a,b,VC,f,zr,ze,th,.5);
  L([b,k,ze-th*.5],[b,VC,zr-th*.5],TRIM,1.4);L([b,VC,zr-th*.5],[b,f,ze-th*.5],TRIM,1.4);
  for(let u=a+3;u<b-2;u+=5.5){const len=3+Math.abs(Math.sin(u*12.9))*5;F([[u-1.2,f,ze-th],[u+1.2,f,ze-th],[u,f,ze-th-len]],'#d3f0ff',null);L([u+.6,f,ze-th-.5],[u,f,ze-th-len+1],'#8fc3e3',.8)}
}
function chimney(){
  const x0=-28,x1=-23,y0=-8,y1=-3,top=56;
  F([[x1,y0,zs(y0)],[x1,y1,zs(y1)],[x1,y1,top],[x1,y0,top]],ST[2]);
  F([[x0,y1,zs(y1)],[x1,y1,zs(y1)],[x1,y1,top],[x0,y1,top]],ST[1]);
  for(let z=top-3.5,r=0;z>zs(y1)+1;z-=3.5,r++){fl('y',y1,x0,z,x1,z,ST[2],1);const s=r%2?x0+1.8:x0+3.4;fl('y',y1,s,z,s,z+3.5,ST[2],1)}
  for(let z=top-3.5;z>zs(y0)+1;z-=3.5)fl('x',x1,y0,z,y1,z,'#66768a',1);
  blk(x0-.8,y0-.8,top,x1+.8,y1+.8,top+1.8,IR);
  const [sx,sy]=P((x0+x1)/2,(y0+y1)/2,top+1.8);oval(sx,sy,3.4,1.9,'#1d232b');
}
function ventilator(){
  const x0=-9,x1=-1,y0=-18,y1=-10,top=53,rz=top+5.5,a=x0-1.6,b=x1+1.6,k=y0-1.8,f=y1+1.8;
  F([[x1,y0,zs(y0)],[x1,VC,ZR],[x1,y1,zs(y1)],[x1,y1,top],[x1,VC,rz-.8],[x1,y0,top]],WALL[2]);
  F([[x0,y1,zs(y1)],[x1,y1,zs(y1)],[x1,y1,top],[x0,y1,top]],WALL[1]);
  for(let z=top-1.6;z>zs(y1)+1.2;z-=1.8)fl('y',y1,x0+.8,z,x1-.8,z-.7,GRAIN,1.1);
  for(let z=top-1.6;z>ZR+.8;z-=1.8)fl('x',x1,y0+1,z,y1-1,z,GRAIN,1);
  F([[a,k,top],[b,k,top],[b,VC,rz],[a,VC,rz]],S[1]);
  F([[b,k,top],[b,VC,rz],[b,VC,rz-1.2],[b,k,top-1.2]],TIN[1]);
  F([[b,VC,rz],[b,f,top],[b,f,top-1.2],[b,VC,rz-1.2]],TIN[1]);
  F([[a,f,top],[b,f,top],[b,VC,rz],[a,VC,rz]],snow);
  // weathervane: an arrow swinging in the wind
  const m=(x0+x1)/2;L([m,VC,rz],[m,VC,rz+8],ink,1.6);
  const [sx,sy]=P(m,VC,rz+6.5),sw=Math.cos(Math.sin(elapsed*.7)*1.2);
  poly([sx-6*sw,sy+.8,sx+4*sw,sy-.8,sx+4*sw,sy-2,sx+7*sw,sy,sx+4*sw,sy+2,sx+4*sw,sy+.8,sx-6*sw,sy+2.4,sx-7.5*sw,sy+3.2,sx-7.5*sw,sy],'#3b4652',null);
  oval(sx,sy,1,1,BRASS,ink);
}

// ---------------------------------------------------------------- yard, new car and locomotive
function yard(){
  for(let l=0;l<3;l++){
    const z0=l*3.4;
    for(const x of[-38,-32,-27])blk(x,9,z0,x+1.6,19.6,z0+.9,D);
    for(let b=0;b<3;b++)blk(-40,9+b*3.6,z0+.9,-25,12.4+b*3.6,z0+3.4,PLX);
  }
  snowTop(-40,9,-25,19.8,10.2,1.6);
  for(let i=0;i<3;i++){const [sx,sy,rx,ry]=drum(-14,13,i*1.9,4,1.9,IR[1],IR[0]);oval(sx,sy,rx*.36,ry*.36,IR[2],ink)}
  {const [sx,sy]=P(-14,13,5.7);oval(sx-.4,sy-.4,3.4,1.4,snow)}
  // lamp post beside the bay
  stick([18,-26,0],[18,-26,26],1.6,D[1]);stick([18,-26,25],[18,-21.5,25],1.2,D[1]);
  lantern(18,-21.5,24.4);
}
function flatcar(){
  for(const x of[19.5,26.5])wheel('y',x,-19.6,5.8,3.2,0);
  blk(18,-18.5,4.5,28,-9.5,7.2,IR);
  blk(16.6,-20,7.2,29.4,-8,9.6,W);
  for(let x=18.8;x<29;x+=2.2)L([x,-20,9.6],[x,-8,9.6],GRAIN,1);
  fl('y',-8,16.8,8.4,29.2,8.4,RED[1],1.8);
  for(let l=0;l<2;l++)for(let b=0;b<3;b++)blk(18.4,-18.6+b*3.4,9.6+l*2.6,27.6,-15.2+b*3.4,12.2+l*2.6,PLX);
  for(const x of[20.4,25.6]){L([x,-18.6,14.8],[x,-8.3,14.8],ROPE,1.4);L([x,-8.3,14.8],[x,-8.3,9.6],ROPE,1.4)}
  for(const [x,y] of[[29,-19.6],[17,-8.4],[29,-8.4]])stick([x,y,9.6],[x,y,16],1.2,D[1]);
  for(const x of[19.5,26.5])wheel('y',x,-8.4,5.8,3.2,0);
  stick([29.4,-14,6.4],[31,-14,6.4],1.2,IR[2]);
}
function locomotive(){
  const T=elapsed;
  for(const x of[35,41.5])wheel('y',x,-19.6,6.8,4.2,0,IR[1],8);
  blk(31,-19,7.5,47,-9,10.5,IR);
  blk(46.5,-19.5,6.5,48,-8.5,10.5,RED);
  // cab
  blk(30.5,-19.5,10.5,37,-8.5,25,RED);
  fq('y',-8.5,32,35.6,15.5,22.5,DARK);fq('y',-8.5,32.6,35,16.2,21.8,GLOW);
  fade(.5+.2*Math.sin(T*5),()=>fq('y',-8.5,32.6,35,16.2,18.8,'#ffa24a',null));
  fl('y',-8.5,30.6,13,36.9,13,BRASS,1.6);
  fq('x',37,-18.6,-16,19.5,23,DARK);fq('x',37,-18,-16.6,20,22.4,GLOW);
  blk(29.6,-20.6,25,37.9,-7.4,26.4,LAMP);snowTop(29.8,-20.4,37.7,-7.6,26.4,1.3);
  // boiler, bands and smokebox
  cylX(37,-14,15.2,7,4.6,TEAL);
  for(const x of[39,42.4])band(x,-14,15.2,4.7,BRASS);
  cylX(44,-14,15.2,2.6,4.9,IR);
  plane('x',46.6,-14,15.2,()=>{oval(0,0,3.4,3.4,'#3a4450',ink);oval(.8,.8,.7,.7,BRASS)});
  // steam dome and flared stack
  drum(40,-14,18.8,1.9,3.4,BRASS,'#f7d483');
  {const [sx,sy]=P(40,-14,22.2);oval(sx,sy-.6,1.8,1.3,'#f7d483',ink)}
  drum(43.5,-14,19.4,1.5,5,IR[2],IR[1]);
  {
    const [sx,sy]=P(43.5,-14,24.4);
    poly([sx-1.9,sy,sx-4.4,sy-5.5,sx+4.4,sy-5.5,sx+1.9,sy],IR[1],ink);
    line(sx-3.8,sy-4.6,sx+3.8,sy-4.6,BRASS,1.4);
    oval(sx,sy-5.5,4.4,1.7,'#20262e',ink);
  }
  // headlamp with a soft beam
  blk(44.8,-15.4,19.6,47.2,-12.6,23.4,LAMP);
  plane('x',47.2,-14,21.5,()=>oval(0,0,1.3,1.3,GLOW,ink));
  fade(.28+.08*Math.sin(T*3),()=>{const [sx,sy]=P(48.5,-14,21.5);oval(sx+2,sy+1,6,4,'#ffe08a')});
  // near side running gear
  blk(43,-9,4.8,46.5,-7.4,9.4,IR);
  for(const x of[35,41.5])wheel('y',x,-8.4,6.8,4.2,0,RED[1],8);
  stick([35,-7.6,5.4],[41.5,-7.6,5.4],1.2,IR[0]);
  // cowcatcher
  F([[48,-19.5,7.4],[48,-19.5,3.2],[51.2,-14,3.2],[48,-14,7.4]],RED[2]);
  F([[48,-14,7.4],[51.2,-14,3.2],[48,-8.5,3.2],[48,-8.5,7.4]],RED[1]);
  for(const t of[.3,.6])L([48,-14+5.5*t,7.4],[51.2-3.2*t,-14+5.5*t,3.2],'#7a2c24',1.1);
}
function workshop(){
  shadow();
  drift(-44,-34,8);drift(10,-36,6);
  interior();
  track();
  shopWheelsets();
  shell();
  tinRoof();
  chimney();
  ventilator();
  yard();
  flatcar();
  locomotive();
  drift(-38,24,6);drift(6,22,6);drift(-4,-36,5);
  smoke(-25.5,-5.5,58,1.05,'#d2dbe3',7,.28);
  smoke(43.5,-14,30.5,.72,'#f2f6f9',5,.42);
}
function shadow(){oval(4,10,64,30,'#2f5f8f24')}

// ---------------------------------------------------------------- price tiles
const TW=41,TH=24;
function diamond(s=1,dy=0){c.beginPath();c.moveTo(0,dy-TH*s);c.lineTo(TW*s,dy);c.lineTo(0,dy+TH*s);c.lineTo(-TW*s,dy);c.closePath()}
function money(price){
  const n=Math.max(0,Math.round(price));
  return '$'+(n>=1e4?`${Math.round(n/100)/10}k`:n);
}
function label(str,y,size,maxWidth,color,outline){
  c.font=`900 ${size}px ui-rounded,system-ui,sans-serif`;
  const w=c.measureText(str).width;
  if(w>maxWidth){size*=maxWidth/w;c.font=`900 ${size}px ui-rounded,system-ui,sans-serif`}
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  c.lineWidth=Math.max(3.5,size*.28);c.strokeStyle=outline;c.strokeText(str,0,y);
  c.fillStyle=color;c.fillText(str,0,y);
}
function tile(title,price,affordable,progress,focused){
  const T=elapsed,p=Math.max(0,Math.min(1,progress||0)),pulse=Math.sin(T*6);
  c.save();
  c.lineJoin='round';
  // plate edge, body and gold heart
  diamond(1,3);c.fillStyle=affordable?'rgba(28,104,74,.32)':'rgba(66,92,118,.26)';c.fill();
  diamond();c.fillStyle=affordable?`rgba(126,230,178,${focused?.62:.5})`:`rgba(186,201,216,${focused?.66:.55})`;c.fill();
  if(affordable){diamond(.58);c.fillStyle=`rgba(255,214,102,${.26+.1*pulse})`;c.fill()}
  // hold progress rises from the bottom corner
  if(p>0){
    c.save();diamond();c.clip();
    const top=TH-2*TH*p;
    c.fillStyle=affordable?'rgba(46,190,112,.82)':'rgba(116,138,160,.62)';c.fillRect(-TW,top,TW*2,TH*2);
    line(-TW,top,TW,top,'rgba(255,255,255,.9)',2.2);
    c.restore();
  }
  // dashed outline, marching faster while the player stands on it
  diamond();c.setLineDash([7,5]);c.lineDashOffset=-T*(focused?20:6);
  c.lineWidth=5.6;c.strokeStyle=affordable?'#1f5a40':'#566c82';c.stroke();
  c.lineWidth=3;c.strokeStyle=affordable?'#ffc93c':'#e9f0f6';c.stroke();
  c.setLineDash([]);
  if(focused){diamond(1.14);c.lineWidth=2.4;c.strokeStyle=`rgba(255,255,255,${.55+.3*pulse})`;c.stroke()}
  // price on the plate
  label(money(price),1,21,60,affordable?'#13603b':'#4c6378',snow);
  // name tag pinned above the plate
  const ty=-33+(focused?Math.sin(T*5)*2:0);
  c.font='900 15px ui-rounded,system-ui,sans-serif';
  const w=Math.min(118,c.measureText(title).width+16);
  const edge=affordable?ink:'#8da3b6';
  poly([-5,ty+8,5,ty+8,0,TH*-1+1],edge);
  c.beginPath();c.roundRect(-w/2,ty-6.5,w,19,8);c.fillStyle=edge;c.fill();
  c.beginPath();c.roundRect(-w/2,ty-9.5,w,19,8);fill(affordable?'#fff8df':'#e4eef3',edge,2);
  let size=15;const tw=c.measureText(title).width;if(tw>w-10){size*=(w-10)/tw;c.font=`900 ${size}px ui-rounded,system-ui,sans-serif`}
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=affordable?ink:'#4f667b';c.fillText(title,0,ty+.5);
  c.restore();
}
return {workshop,tile};
})();

function carWorkshop(){constructionArt.workshop()}
function priceTile(title,price,affordable,progress,focused){constructionArt.tile(title,price,affordable,progress,focused)}
