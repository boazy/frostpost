// Frostpost industrial district: goods icons, workshops, mines and miners.
// Buildings share the structures.js projection: +x/+y faces toward the viewer, ground centre at 0,0.
const industryArt=(()=>{
const K=.866,PI=Math.PI,TAU=PI*2;
const W=['#f0bb7f','#d08c55','#9d5d3c'],D=['#c27f53','#9a5a3d','#70402f'],PLX=['#f6c98f','#cf8f57','#dca46c'];
const ST=['#c3ccd6','#9daab8','#7a8a9c'],CUT=['#e4e9ee','#c3ccd6','#9daab8'],BR=['#d27b55','#ad5840','#7f3b2d'];
const IR=['#77879a','#516173','#38434f'],SIL=['#e1e8ee','#b9c6d0','#8e9cab'],TIN=['#a9b9c6','#7d8e9f','#91a2b0'];
const RED=['#d86a52','#b04a3c','#80332b'],GRN=['#86b893','#5e9270','#43704f'],COAL=['#4a4f5a','#2e323a','#22252b'];
const S=[snow,'#d9ecf8','#b1d0e8'],SH=['#a4644a','#6e3f31','#7f4a36'],SL=['#6d7f92','#47566a','#56677b'],ICE=['#e2f6fd','#b7def0','#93c4dc'];
const RUST=['#b98872','#8e5a48','#6a3f33'],DUSK=['#5a5f6b','#3a3d46','#26282e'],RAW=['#c9a07e','#a8805e','#8a664a'];
const GLOW='#ffd27a',FIRE='#ff8a3d',DARK='#3b2b28',GRAIN='#5b3428',ROPE='#7a6a55',END='#e8b27a',RING='#b8744a';
const P=(x,y,z=0)=>[(x-y)*K,(x+y)*.5-z],ID=p=>p,SWAP=p=>[p[1],p[0],p[2]];
const FP=(ax,f,s,z)=>ax==='y'?[s,f,z]:[f,s,z];
const pulse=(T,k=0)=>.6+.25*Math.sin(T*6+k);

function paint(col,edge=ink,w=2){c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}}
function F(pts,col,edge=ink){const a=[];for(const p of pts){const q=P(p[0],p[1],p[2]);a.push(q[0],q[1])}poly(a,col,edge)}
function L(p,q,col=ink,w=2){const a=P(...p),b=P(...q);line(a[0],a[1],b[0],b[1],col,w)}
function stick(p,q,w,col){L(p,q,ink,w+2);L(p,q,col,w)}
function fade(a,fn){c.save();c.globalAlpha*=Math.max(0,a);fn();c.restore()}
function blk(x0,y0,z0,x1,y1,z1,pal,edge=ink){
  F([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],pal[2],edge);
  F([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],pal[1],edge);
  F([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],pal[0],edge);
}
function fq(ax,f,s0,s1,z0,z1,col,edge=ink){F([FP(ax,f,s0,z0),FP(ax,f,s1,z0),FP(ax,f,s1,z1),FP(ax,f,s0,z1)],col,edge)}
function fl(ax,f,s0,z0,s1,z1,col,w=1.5){L(FP(ax,f,s0,z0),FP(ax,f,s1,z1),col,w)}
function plane(ax,x,y,z,fn){const p=P(x,y,z);c.save();c.translate(p[0],p[1]);if(ax==='y')c.transform(K,.5,0,-1,0,0);else c.transform(-K,.5,0,-1,0,0);fn();c.restore()}
function drum(x,y,z,r,h,side,top){
  const [sx,sy]=P(x,y,z),rx=r*1.22,ry=r*.71;
  c.beginPath();c.moveTo(sx-rx,sy-h);c.lineTo(sx-rx,sy);c.ellipse(sx,sy,rx,ry,0,PI,0,true);c.lineTo(sx+rx,sy-h);c.closePath();paint(side);
  oval(sx,sy-h,rx,ry,top,ink);
  return [sx,sy-h,rx,ry];
}
function hoop(sx,sy,rx,ry,col,w=1.8){c.beginPath();c.ellipse(sx,sy,rx,ry,0,0,PI);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function cyl(ax,x,y,z,len,r,bark=D){
  const ex=ax==='x'?x+len:x,ey=ax==='x'?y:y+len,a=P(x,y,z),b=P(ex,ey,z),nx=(ax==='x'?-.5:.5)*1.22*r,ny=K*1.22*r;
  plane(ax,x,y,z,()=>oval(0,0,r,r,bark[1],ink));
  poly([a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,b[0]-nx,b[1]-ny,a[0]-nx,a[1]-ny],bark[1]);
  line(a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,ink,2);line(a[0]-nx,a[1]-ny,b[0]-nx,b[1]-ny,ink,2);
  line(a[0]-nx*.5,a[1]-ny*.5,b[0]-nx*.5,b[1]-ny*.5,bark[0],Math.max(1,r*.42));
  plane(ax,ex,ey,z,()=>{oval(0,0,r,r,bark===D?END:bark[0],ink);oval(0,0,r*.2,r*.2,bark===D?RING:bark[2])});
}
function smoke(x,y,z,s=1,col='#e4ecf3',n=6,spd=.28){
  const [sx,sy]=P(x,y,z),T=elapsed*spd,a=[];
  for(let i=0;i<n;i++)a.push([(T+i/n)%1,i]);
  a.sort((u,v)=>v[0]-u[0]);
  for(const [p,i] of a){const r=(3+p*9)*s;fade(Math.min(1,(1-p)*1.8)*.85,()=>oval(sx+(p*18+Math.sin(p*5+i*2.1)*3)*s,sy-(3+p*46)*s,r,r*.86,col,'#9db3c7'))}
}
function flame(sx,sy,s,T){
  const f=Math.sin(T*13)*1.6,g=Math.sin(T*9.3+1)*1.4;
  c.save();c.translate(sx,sy);c.scale(s,s);
  fade(.3+.06*Math.sin(T*7),()=>oval(0,-4,14,7,'#ffb347'));
  poly([-7,0,-7+g,-8,-3,-5,f,-16,3,-7,6-g,-10,7,0],FIRE,ink);
  poly([-4,0,-3,-5,-.5,-3,f*.6,-10,2.5,-4,4,0],'#ffd85e');
  c.restore();
}
function wheel(ax,x,y,z,r,ang,rim=IR[1],spokes=6){
  plane(ax,x,y,z,()=>{
    c.rotate(ang);
    c.beginPath();c.arc(0,0,r,0,TAU);c.arc(0,0,r*.76,0,TAU,true);paint(rim);
    for(let i=0;i<spokes;i++){const a=i*TAU/spokes;line(Math.cos(a)*r*.2,Math.sin(a)*r*.2,Math.cos(a)*r*.8,Math.sin(a)*r*.8,rim,2.2)}
    oval(0,0,r*.24,r*.24,IR[2],ink);
  });
}
function drift(x,y,w){const [sx,sy]=P(x,y,0);oval(sx,sy,w,w*.42,S[1],ink);oval(sx-w*.15,sy-w*.1,w*.7,w*.24,snow)}
function pad(rx,ry){oval(3,8,rx,ry,'#2f5f8f24')}
function snowTop(x0,y0,x1,y1,z,h=2){blk(x0-.6,y0-.6,z,x1+.6,y1+.6,z+h,S)}
function bricks(ax,f,s0,s1,z0,z1){for(let z=z0+3,r=0;z<z1;z+=3,r++){fl(ax,f,s0,z,s1,z,BR[2],1);for(let s=s0+(r%2?2:5);s<s1-.5;s+=6)fl(ax,f,s,z-3,s,z,BR[2],1)}}
function stones(ax,f,s0,s1,z0,z1){for(let z=z0+4,r=0;z<z1;z+=4,r++){fl(ax,f,s0,z,s1,z,ST[2],1.1);for(let s=s0+(r%2?2.5:5.5);s<s1-.5;s+=6)fl(ax,f,s,z-4,s,z,ST[2],1.1)}}
function tex(ax,f,s0,s1,z0,z1,pal){
  if(pal===TIN)for(let s=s0+2;s<s1-.5;s+=2.4)fl(ax,f,s,z0+.5,s,z1-.5,'#5f6f80',1);
  else if(pal===BR)bricks(ax,f,s0,s1,z0,z1);
  else for(let z=z0+4.5;z<z1-.5;z+=4.5)fl(ax,f,s0,z,s1,z,GRAIN,1.1);
}
// Gable house, ridge along ax; the +u end wall and +v side wall face the viewer.
function house(ax,u0,u1,v0,v1,h,zr,pal,rp,deco){
  const M=ax==='x'?ID:SWAP,G=(pts,col,e)=>F(pts.map(M),col,e),Lm=(p,q,col,w)=>L(M(p),M(q),col,w);
  const vc=(v0+v1)/2,o=3,th=3,a=u0-o,b=u1+o,f=v1+o,k=v0-o,at=t=>[vc+(f-vc)*t,zr+(h-zr)*t];
  G([[u1,v0,0],[u1,v1,0],[u1,v1,h],[u1,vc,zr-th],[u1,v0,h]],pal[ax==='x'?2:1]);
  G([[u0,v1,0],[u1,v1,0],[u1,v1,h],[u0,v1,h]],pal[ax==='x'?1:2]);
  tex(ax==='x'?'x':'y',u1,v0,v1,0,h,pal);tex(ax==='x'?'y':'x',v1,u0,u1,0,h,pal);
  if(deco)deco();
  G([[a,k,h],[b,k,h],[b,vc,zr],[a,vc,zr]],S[1]);
  G([[b,k,h],[b,vc,zr],[b,f,h],[b,f,h-th],[b,vc,zr-th],[b,k,h-th]],rp[1]);
  G([[a,f,h],[b,f,h],[b,f,h-th],[a,f,h-th]],rp[1]);
  G([[a,f,h],[b,f,h],[b,vc,zr],[a,vc,zr]],rp[0]);
  for(let i=1;i<5;i++){const [v,z]=at(i/5);Lm([a,v,z],[b,v,z],rp[2],1.2)}
  const [sv,sz]=at(.42);G([[a-.6,vc,zr+.8],[b+.6,vc,zr+.8],[b+.6,sv,sz+.6],[a-.6,sv,sz+.6]],snow);
}
function win(ax,f,s0,s1,z0,z1,lit=true){
  fq(ax,f,s0-1.2,s1+1.2,z0-1.2,z1+1.2,DARK);fq(ax,f,s0,s1,z0,z1,lit?GLOW:'#35506b');
  if(lit)fade(.6+.15*Math.sin(elapsed*3+s0),()=>fq(ax,f,s0,s1,z0,(z0*2+z1)/3,'#ffad4f',null));
  fl(ax,f,(s0+s1)/2,z0,(s0+s1)/2,z1,DARK,1.6);fl(ax,f,s0,(z0+z1)/2,s1,(z0+z1)/2,DARK,1.6);
  fq(ax,f,s0-2,s1+2,z0-2.6,z0-1.2,snow);
}
function door(ax,f,s0,s1,z0,z1,pal=D){
  fq(ax,f,s0-1.4,s1+1.4,z0,z1+1.6,DARK);fq(ax,f,s0,s1,z0,z1,pal[1]);
  for(let s=s0+3;s<s1-.5;s+=3)fl(ax,f,s,z0+.4,s,z1-.4,pal[2],1.1);
  fl(ax,f,s0+.6,z0+3,s1-.6,z1-3,pal[2],2.2);
}
function lantern(x,y,z){
  const [sx,sy]=P(x,y,z),g=.85+Math.sin(elapsed*7+x)*.1;
  fade(.24*g,()=>oval(sx,sy+6,12,10,'#ffc65a'));
  box(sx-3,sy+1.5,6,7.5,GLOW,1.5,ink);box(sx-3.6,sy,7.2,2,'#36414d',1);box(sx-3.6,sy+9,7.2,2,'#36414d',1);
}
function barrel(x,y,z,r=5,h=11,side='#a8653b',top='#d39a63'){
  const [sx,sy,rx,ry]=drum(x,y,z,r,h,side,top);
  for(const q of[.25,.75])hoop(sx,sy+h*q,rx,ry,'#3d4855',2);
  oval(sx-.5,sy-.6,rx*.8,ry*.75,snow);
  return [sx,sy,rx,ry];
}
function crate(x,y,z,s=10,h=s*.85,pal=W){
  blk(x,y,z,x+s,y+s,z+h,pal);
  fl('y',y+s,x+1.2,z+1.6,x+s-1.2,z+h-1.6,pal[2],1.6);fl('x',x+s,y+1.2,z+1.6,y+s-1.2,z+h-1.6,GRAIN,1.6);
}
function sack(x,y,z,col){
  const [sx,sy]=P(x,y,z);
  c.beginPath();c.moveTo(sx-6,sy);c.quadraticCurveTo(sx-8.5,sy-9,sx-2.2,sy-11);c.lineTo(sx+2.2,sy-11);c.quadraticCurveTo(sx+8.5,sy-9,sx+6,sy);c.quadraticCurveTo(sx,sy+3,sx-6,sy);paint(col);
  line(sx-2.6,sy-10.6,sx+2.6,sy-10.6,'#7e4834',1.8);
}
function fish(sx,sy,ang,s=1){
  c.save();c.translate(sx,sy);c.rotate(ang);c.scale(s,s);
  pplPoly([-12,-4.5,-6.5,0,-12,4.5],'#1c8cac',ink,1.4);pplOval(0,0,8,3.6,'#62dbdc',ink,0,1.4);pplOval(4.6,-.8,1,1,ink);
  c.restore();
}
function slab(sx,sy,ang){
  c.save();c.translate(sx,sy);c.rotate(ang);
  pplLine(0,0,0,3,ROPE,1);pplPoly([-1.5,3,1.5,3,4.5,8,4,14,0,17,-4,14,-4.5,8],'#f0906a',ink,1.2);
  pplLine(0,5,0,15,'#ffc8a8',1.3);pplLine(-2.5,9,2.5,9,'#d9704c',.8);pplLine(-2.5,12,2.5,12,'#d9704c',.8);
  c.restore();
}
// Irregular boulder at ground point x,y with colour palette and ore vein.
function rock(x,y,s,pal,vein){const [a,b]=P(x,y,0);rockAt(a,b,s,pal,vein)}
function rockAt(a,b,s,pal,vein){
  poly([a-s,b,a-s*.85,b-s*.7,a-s*.35,b-s*1.15,a+s*.4,b-s*1.05,a+s*.95,b-s*.45,a+s,b,a+s*.3,b+s*.3,a-s*.5,b+s*.28],pal[1],ink);
  poly([a+s*.4,b-s*1.05,a+s*.95,b-s*.45,a+s,b,a+s*.3,b+s*.3,a+s*.1,b-s*.4],pal[2]);
  poly([a-s*.85,b-s*.7,a-s*.35,b-s*1.15,a+s*.4,b-s*1.05,a+s*.1,b-s*.4,a-s*.5,b-s*.35],pal[0]);
  poly([a-s*.7,b-s*.85,a-s*.35,b-s*1.15,a+s*.4,b-s*1.05,a+s*.15,b-s*.78,a-s*.3,b-s*.82],snow);
  if(vein){line(a-s*.6,b-s*.15,a+s*.15,b-s*.45,vein,1.6);line(a+s*.15,b-s*.45,a+s*.7,b-s*.05,vein,1.2)}
}
function heap(x,y,s,col,glint){
  const [a,b]=P(x,y,0);
  c.beginPath();c.moveTo(a-s,b);c.quadraticCurveTo(a-s*.4,b-s*.95,a,b-s*.9);c.quadraticCurveTo(a+s*.5,b-s*.85,a+s,b);c.quadraticCurveTo(a,b+s*.32,a-s,b);paint(col);
  for(let i=0;i<5;i++)pplOval(a+Math.sin(i*2.4)*s*.55,b-s*(.2+(i%3)*.2),1.6,1,glint);
}
function rails(ax,a0,a1,b){
  const M=ax==='x'?(u,v,z=0)=>[u,v,z]:(u,v,z=0)=>[v,u,z];
  for(let u=a0+2;u<a1;u+=4)L(M(u,b-3.5),M(u,b+3.5),'#6b4a33',2.4);
  for(const o of[-1.8,1.8]){L(M(a0,b+o,.6),M(a1,b+o,.6),ink,2.4);L(M(a0,b+o,.8),M(a1,b+o,.8),'#a3b6bf',1)}
}
function cart(ax,u,b,col,glint){
  const M=ax==='x'?(p,q,z)=>[p,q,z]:(p,q,z)=>[q,p,z],A=M(u,b-4,1.5),B=M(u+9,b+4,8);
  blk(Math.min(A[0],B[0]),Math.min(A[1],B[1]),1.5,Math.max(A[0],B[0]),Math.max(A[1],B[1]),8,IR);
  for(const d of[2,7]){const [sx,sy]=P(...M(u+d,b+4,1.8));pplOval(sx,sy,2,2,'#2b3038',ink,0,1)}
  const [sx,sy]=P(...M(u+4.5,b,8));
  for(const [dx,dy] of[[-3,0],[2,.5],[0,-2]])pplOval(sx+dx,sy+dy,3,2,col,ink,0,1);
  pplOval(sx+.5,sy-2.5,.9,.6,glint);
}
function chair(x,y,z,pal){
  for(const [dx,dy] of[[0,6.8],[6.8,6.8],[6.8,0]])blk(x+dx,y+dy,z,x+dx+1.2,y+dy+1.2,z+7,pal);
  blk(x,y,z+7,x+8,y+8,z+8.6,pal);
  blk(x,y,z+8.6,x+1.4,y+8,z+19,pal);fl('x',x+1.4,y+2,z+11,y+6,z+11,pal[2],1);fl('x',x+1.4,y+2,z+15,y+6,z+15,pal[2],1);
}
function rack(x0,x1,y,h){stick([x0,y,0],[x0,y,h],2,D[1]);stick([x1,y,0],[x1,y,h],2,D[1]);stick([x0-2,y,h],[x1+2,y,h],1.6,D[0])}
function coat(sx,sy,a,col){
  c.save();c.translate(sx,sy);c.rotate(a);
  pplLine(0,0,0,2,'#3b3f45',1);pplPoly([-3,2,3,2,7,5,6.5,9,4,7,4,17,-4,17,-4,7,-6.5,9,-7,5],col,ink,1.1);
  pplLine(0,3,0,17,'rgba(0,0,0,.3)',.9);pplOval(1.3,8,.7,.7,'#f0c060');pplOval(1.3,12,.7,.7,'#f0c060');
  c.restore();
}

// ---------------------------------------------------------------- workshops
function joinery(T){
  pad(86,42);drift(-46,-38,8);
  house('x',-40,8,-34,-4,30,50,W,SH,()=>{
    fq('y',-4,-31,-13,0,24,DARK);door('y',-4,-30,-22.2,0,23);door('y',-4,-21.8,-14,0,23);
    win('y',-4,-7,2,11,20);win('x',8,-27,-18,11,20);
  });
  drum(-30,-10,40,2.2,22,IR[2],IR[1]);smoke(-30,-10,62,.7);
  // treadle lathe
  blk(14,-28,0,24,-24,8,D);wheel('y',22,-24,13,6,T*4,D[2],5);
  blk(14,-27,8,24,-25,10,IR);
  // plank stock
  for(let l=0;l<3;l++)for(let b=0;b<3;b++)blk(-44,8+b*5,l*3,-24,12.5+b*5,l*3+2.6,PLX);
  snowTop(-44,8,-24,22.5,9,1.4);
  // workbench with vise and a plank being planed
  for(const [x,y] of[[14,4],[33,4],[14,13],[33,13]])blk(x,y,0,x+1.8,y+1.8,10,D);
  blk(12,3,10,36,16,12.5,W);
  const pl=Math.sin(T*3)*3;blk(16,6,12.5,32,10,14,PLX);blk(20+pl,6.5,14,25+pl,9.5,16.5,D);
  for(let i=0;i<3;i++){const t=(T*.9+i/3)%1,[sx,sy]=P(25+pl+t*6,8,16+t*4);fade(1-t,()=>pplOval(sx,sy,1.6,.8,'#f6d49c'))}
  blk(33,11,12.5,36,15,16,IR);
  chair(-14,6,0,W);
  {const [px,py]=P(22,28,0);c.save();c.translate(px,py);c.rotate(Math.sin(T*1.8)*.05);c.translate(-px,-py);L([16,24,0],[28,24,1.5],ink,2.4);L([16,31,0],[28,31,1.5],ink,2.4);chair(18,24,0,D);c.restore()}
  drift(40,0,7);
}
function kiln(x,y,r,h,T,ph){
  const [sx,sy,rx,ry]=drum(x,y,0,r,h,BR[1],BR[0]),dh=rx*.78;
  hoop(sx,sy+h*.5,rx,ry,BR[2],1.2);
  c.beginPath();c.ellipse(sx,sy,rx,dh,0,PI,TAU);c.ellipse(sx,sy,rx,ry,0,0,PI);paint(BR[0]);
  for(const t of[.35,.7]){const k=Math.sqrt(1-t*t);c.beginPath();c.ellipse(sx,sy-dh*t,rx*k,ry*k,0,0,PI);c.strokeStyle=BR[2];c.lineWidth=1.1;c.stroke()}
  oval(sx-2,sy-dh*.72,rx*.45,dh*.22,snow);oval(sx,sy-dh+1.5,3,1.4,'#1d1f24',ink);
  const ax=sx+rx*.15,by=sy+h+ry-1;
  c.beginPath();c.moveTo(ax-4.5,by);c.lineTo(ax-4.5,by-7);c.arc(ax,by-7,4.5,PI,0);c.lineTo(ax+4.5,by);c.closePath();paint('#2a1d1d');
  fade(pulse(T,ph),()=>{oval(ax,by-3,3.2,2.8,FIRE);oval(ax,by-2,1.8,1.4,'#ffd85e')});
  smoke(x,y,h+dh-1,.8,'#9aa4ae',6,.24+ph*.01);
}
function charcoal(T){
  pad(88,44);drift(-46,-34,8);
  kiln(-24,-22,14,12,T,0);kiln(10,-32,11,10,T,1.7);
  for(const [x,z] of[[-44,3],[-38,3],[-32,3],[-41,8.2],[-35,8.2],[-38,13.4]])cyl('y',x,12,z,18,3);
  kiln(-4,4,11,10,T,3.1);
  heap(28,14,15,'#2e323a','#6f7a8a');
  {const [sx,sy]=P(30,12,8);line(sx,sy,sx+6,sy-16,ink,4);line(sx,sy,sx+6,sy-16,'#c98a52',2);poly([sx-3,sy+3,sx+3,sy+3,sx+2,sy-2,sx-2,sy-2],'#8f9ea9',ink)}
  sack(16,30,0,'#3a3d46');sack(8,34,0,'#4a4f5a');
  drift(34,-6,7);
}
function press(T){
  pad(88,44);drift(-46,-36,8);
  house('y',-40,-6,-38,-6,28,44,TIN,SL,()=>{
    fq('x',-6,-34,-18,0,20,DARK);fade(.5,()=>fq('x',-6,-32,-20,0,10,'#ff9a3c',null));
    win('y',-6,-30,-20,13,21,false);
  });
  const k=(Math.sin(T*4)+1)/2;
  blk(10,-18,0,13,-15,46,IR);
  blk(12,-24,0,28,-10,10,COAL);fq('y',-10,15,25,4,8,'#1d1f24');
  stick([20,-17,20+k*10],[20,-17,44],2,SIL[1]);
  blk(16,-21,12+k*10,24,-13,20+k*10,SIL);
  blk(27,-18,0,30,-15,46,IR);blk(9,-19,44,31,-14,49,IR);
  wheel('x',31,-16,26,9,T*4);
  // conveyor of fresh briquettes into the bin
  for(const y of[0,16])blk(15,y,0,16.5,y+1.5,7,IR);
  blk(14,-10,7,25,26,9,COAL);
  for(let i=0;i<6;i++){const y=-9+((T*.5+i/6)%1)*33;blk(17,y,9,22,y+3.5,11.4,DUSK)}
  blk(12,26,0,27,38,9,D);heap(20,32,7,'#2e323a','#6f7a8a');
  sack(-32,14,0,'#5a5f6b');sack(-26,20,0,'#4a4f5a');sack(-36,22,0,'#3a3d46');
  drift(40,6,7);
}
function sausage(T){
  pad(86,42);drift(-46,-36,8);
  house('x',-40,6,-34,-4,28,48,RED,SH,()=>{
    door('y',-4,-31,-22,0,22);win('y',-4,-15,-5,11,20);win('x',6,-27,-15,11,20);
  });
  blk(-14,-14,34,-8,-8,58,BR);oval(...P(-11,-11,58),3.4,1.8,'#1d1414');smoke(-11,-11,58,.8,'#d9e0e6');
  // drying rail of links
  rack(12,38,-14,30);
  for(let x=15;x<37;x+=3.5){const [sx,sy]=P(x,-14,30);c.save();c.translate(sx,sy);c.rotate(Math.sin(T*1.7+x)*.07);pplLine(0,0,0,2,ROPE,1);for(let i=0;i<3;i++)pplOval(0,5+i*5.4,1.9,2.8,i%2?'#b84a3a':'#cf6448',ink,0,1);c.restore()}
  // grinder bench
  for(const [x,y] of[[12,6],[28,6],[12,16],[28,16]])blk(x,y,0,x+1.6,y+1.6,10,D);
  blk(10,5,10,31,18,12,W);
  drum(18,10,12,2.6,6,IR[1],IR[0]);drum(18,10,18,3.8,3,SIL[1],'#b84a3a');
  {const [gx,gy]=P(22,11,15),a=T*3;pplLine(gx,gy,gx+Math.cos(a)*5,gy+Math.sin(a)*3,ink,1.6);pplOval(gx+Math.cos(a)*5,gy+Math.sin(a)*3,1.3,1.3,'#c98a52',ink,0,1)}
  {const [sx,sy]=P(26,14,12);oval(sx,sy,5,2.4,'#e9f0f4',ink);for(const r of[3.6,2.2])pplOval(sx,sy-1,r,r*.48,null,'#c95a42',0,1.6)}
  barrel(-22,16,0);barrel(-32,24,0);
  drift(40,-2,6);
}
function vat(x,y,liquid,T){
  const [sx,sy,rx,ry]=drum(x,y,0,8,9,'#8a5a3a','#6b3f24');
  hoop(sx,sy+4,rx,ry,'#3d4855',1.6);oval(sx,sy+.6,rx*.8,ry*.75,liquid,ink);
  for(let i=0;i<3;i++){const t=(T*.7+i/3+x*.01)%1;fade(1-t,()=>pplOval(sx-4+i*4,sy+.5-t*2,.6+t,.5+t*.6,null,'#e9d7b5',0,.8))}
}
function tannery(T){
  pad(86,42);drift(-46,-38,8);
  house('y',-40,-10,-38,-8,26,44,D,SH,()=>{door('y',-10,-30,-20,0,21);win('x',-8,-35,-27,11,19);win('x',-8,-22,-15,11,19)});
  drum(-14,-25,36,2,18,IR[2],IR[1]);smoke(-14,-25,54,.6);
  vat(10,-22,'#7a5a2a',T);vat(6,-2,'#9a6a3a',T);vat(28,-14,'#6a7a3a',T);
  // hide stretched on a lashed frame
  rack(-36,-14,22,26);stick([-36,22,4],[-14,22,4],1.6,D[0]);
  plane('y',-25,22,15,()=>{
    const hp=[-8,-8,-4,-10,4,-10,8,-8,7,0,9,8,4,9,-4,9,-9,8,-7,0];
    for(let i=0;i<hp.length;i+=4)line(hp[i],hp[i+1],Math.sign(hp[i])*11,Math.sign(hp[i+1]||1)*11,ROPE,.8);
    poly(hp,'#c9965e',ink);poly([-5,-6,5,-6,4,5,-4,5],'#ddb07a');
  });
  // finished coats on a rail
  rack(14,38,24,26);
  for(const [x,col] of[[19,'#8a4f2c'],[26,'#6b3d24'],[33,'#a8693f']]){const [sx,sy]=P(x,24,26);coat(sx,sy,Math.sin(T*1.5+x)*.06,col)}
  drift(40,-2,6);
}
function fillets(T){
  pad(88,44);drift(-46,-38,8);
  const h0=30,h1=24,zr=y=>h0+(h1-h0)*(y+34)/36;
  F([[-40,-32,0],[4,-32,0],[4,-32,h0],[-40,-32,h0]],W[1]);for(let z=4.5;z<h0;z+=4.5)L([-40,-32,z],[4,-32,z],GRAIN,1.1);
  F([[-40,-32,0],[-40,0,0],[-40,0,h1],[-40,-32,h0]],W[2]);
  blk(-36,-30,0,-26,-20,8,ICE);blk(-35,-29,8,-27,-21,15,ICE);
  for(const [x,y] of[[-30,-15],[0,-15],[-30,-7],[0,-7]])blk(x,y,0,x+1.6,y+1.6,10,D);
  blk(-32,-17,10,2,-5,12,W);
  for(const x of[-26,-14]){const [sx,sy]=P(x,-11,12);fish(sx,sy-2,-.1,.7)}
  {const [sx,sy]=P(-4,-11,12);pplPoly([sx-5,sy-2,sx,sy-4,sx+6,sy-2,sx+1,sy],'#f0906a',ink,1);
   const a=Math.sin(T*5)*.3;pplLine(sx+6,sy-6,sx+6+Math.cos(a-1.2)*6,sy-6+Math.sin(a-1.2)*6,'#dfe8ee',1.6)}
  for(const [x,y] of[[-41,-1],[3,-1],[3,-33]])blk(x,y,0,x+2,y+2,zr(y+1),D);
  F([[-42,-34,h0+1],[6,-34,h0+1],[6,2,h1+1],[-42,2,h1+1]],TIN[0]);
  for(let x=-39;x<6;x+=3)L([x,-34,h0+1],[x,2,h1+1],TIN[2],1);
  F([[-42,2,h1+1],[6,2,h1+1],[6,2,h1-1],[-42,2,h1-1]],TIN[1]);F([[6,-34,h0+1],[6,2,h1+1],[6,2,h1-1],[6,-34,h0-1]],TIN[2]);
  F([[-42,-34,h0+2],[6,-34,h0+2],[6,-18,zr(-18)+1.6],[-42,-18,zr(-18)+1.6]],snow);
  // fillets drying in the yard
  rack(14,40,-10,28);
  for(let x=17;x<38;x+=4){const [sx,sy]=P(x,-10,28);slab(sx,sy,Math.sin(T*1.6+x)*.06)}
  crate(-30,10,0,10,7,ICE);for(const x of[-27,-23]){const [sx,sy]=P(x,15,7);fish(sx,sy,-.3,.5)}
  {const [sx,sy]=drum(-12,22,0,4,6,'#8a9aa8','#b9c6d0');oval(sx,sy,3.6,2,'#56bad0');fade(.6,()=>pplOval(sx,sy,1+((T*2)%1)*2.5,.6+((T*2)%1)*1.2,null,snow,0,.8))}
  {const g=T*.5,gx=Math.sin(g)*34,gy=-104+Math.cos(g*1.3)*6,fp=Math.sin(T*8)*2.5;pplLine(gx-6,gy+fp,gx,gy,ink,1.6);pplLine(gx,gy,gx+6,gy+fp,ink,1.6)}
  drift(40,6,7);
}
function cannery(T){
  pad(90,46);drift(-46,-40,9);
  blk(-42,-36,0,4,-4,32,BR);bricks('y',-4,-42,4,0,32);bricks('x',4,-36,-4,0,32);
  for(const s of[-38,-29,-20])win('y',-4,s,s+5,14,24);
  for(const s of[-31,-19])win('x',4,s,s+6,14,24);
  fq('y',-4,-9,1,0,18,DARK);
  blk(-43,-37,32,5,-3,34,BR);snowTop(-43,-37,5,-3,34,1.6);
  blk(-32,-28,35,-8,-16,43,TIN);snowTop(-32,-28,-8,-16,43,1.6);
  {const [sx,sy]=drum(-36,-30,34,3.4,44,IR[1],IR[0]);oval(sx,sy,2.4,1.2,'#151b22');smoke(-36,-30,78,.7,'#ffffff',6,.34)}
  // retort with a puffing relief valve
  blk(12,-30,0,16,-18,7,IR);blk(32,-30,0,36,-18,7,IR);cyl('x',10,-24,13,28,7,IR);
  {const t=(T*.8)%1;stick([26,-24,21],[26,-24,25],1.4,'#c0433a');if(t<.4)fade(1-t/.4,()=>{const [sx,sy]=P(26,-24,27);oval(sx+t*10,sy-t*20,3+t*10,2+t*6,'#ffffff','#9db3c7')})}
  // conveyor of cans out the door
  for(const y of[6,18])blk(-6,y,0,-4.5,y+1.5,7,IR);
  blk(-8,-4,7,0,28,9,COAL);
  for(let i=0;i<6;i++){const y=-2+((T*.4+i/6)%1)*28,[sx,sy]=drum(-4,y,9,1.8,3.4,'#b9c6d0','#dfe8ee');line(sx-2.2,sy+2,sx+2.2,sy+2,'#2f6fb0',1.6)}
  for(const [x,y,z] of[[12,8,0],[23,8,0],[17,10,8.5]]){crate(x,y,z,10);const [sx,sy]=P(x+5,y+10,z+4);pplRect(sx-3,sy-2,6,3.5,.6,'#2f6fb0',ink,.8)}
  barrel(-30,14,0);barrel(-38,22,0,5,11,'#8a9aa8','#b9c6d0');
  drift(40,-6,7);
}
function smelter(T){
  pad(88,44);drift(-46,-36,8);
  for(const [x,y,s] of[[22,-40,9],[32,-30,7],[13,-30,6]])rock(x,y,s,RUST,'#d87a3a');
  blk(-36,-32,0,-8,-4,24,ST);stones('y',-4,-36,-8,0,24);stones('x',-8,-32,-4,0,24);
  blk(-32,-28,24,-12,-8,46,ST);stones('y',-8,-32,-12,24,46);stones('x',-12,-28,-8,24,46);
  blk(-33,-29,46,-11,-7,50,IR);
  const [tx,ty]=P(-22,-18,50),g=pulse(T);
  fade(g,()=>oval(tx,ty,9,4.6,'#ff9a3c'));flame(tx,ty+1,.8,T);
  for(let i=0;i<6;i++){const t=(T*.8+i/6)%1;fade(1-t,()=>pplOval(tx+Math.sin(i*2.1+t*4)*7,ty-6-t*34,1.1,1.1,'#ffd27a'))}
  fq('y',-4,-25,-19,2,10,'#2a1d1d');fade(g,()=>fq('y',-4,-24,-20,2,8,'#ff9a3c',null));
  F([[-23.5,-4,.4],[-20.5,-4,.4],[-20.5,16,.4],[-23.5,16,.4]],'#4a3a35');fade(g,()=>F([[-23,-4,.6],[-21,-4,.6],[-21,16,.6],[-23,16,.6]],'#ffb347',null));
  for(let i=0;i<4;i++){const x=-38+i*8;blk(x,16,0,x+6,24,2.4,IR);fade(i===2?g:1,()=>F([[x+1,17,2.5],[x+5,17,2.5],[x+5,23,2.5],[x+1,23,2.5]],i<3?'#ff8a3d':'#9aa9b5',null))}
  // charging ramp
  F([[-12,-24,46],[-12,-18,46],[26,-18,0],[26,-24,0]],D[0]);
  for(let x=-8;x<26;x+=4){const z=46*(26-x)/38;L([x,-24,z],[x,-18,z],GRAIN,1)}
  for(const x of[0,13])stick([x,-18,0],[x,-18,46*(26-x)/38],1.6,D[1]);
  // blower feeding the tuyere
  {const [sx,sy,rx,ry]=drum(4,2,0,5,9,IR[1],IR[0]);stick([0,0,6],[-8,-8,12],2.4,IR[0]);plane('y',4,6,5,()=>{c.rotate(T*6);line(-3,0,3,0,ink,1.4);line(0,-3,0,3,ink,1.4)})}
  for(let l=0;l<4;l++)for(let i=0;i<3;i++){if(l%2)blk(20+i*5,10,l*2.4,23.5+i*5,24,l*2.4+2.4,SIL);else blk(20,10+i*5,l*2.4,34,13.5+i*5,l*2.4+2.4,SIL)}
  drift(40,-4,7);
}
function smithy(T){
  pad(88,44);drift(-46,-38,8);
  house('x',-40,4,-34,-6,26,46,D,SH,()=>{
    fq('y',-6,-34,-10,0,20,'#2a1d1d');
    blk(-32,-14,0,-20,-8,9,ST);fade(pulse(T),()=>{F([[-30,-13,9.2],[-22,-13,9.2],[-22,-9,9.2],[-30,-9,9.2]],'#ff8f3d',null);fq('y',-6,-34,-10,0,14,'#ff9a3c',null)});
    for(const x of[-17,-14]){const [sx,sy]=P(x,-6.2,18);pplLine(sx,sy,sx,sy+8,'#36414d',1.2)}
    win('x',4,-28,-18,11,19);
  });
  blk(-30,-16,30,-22,-8,62,BR);oval(...P(-26,-12,62),3.6,1.8,'#1d1414');smoke(-26,-12,62,.9,'#c9d2da');
  // tool rack
  rack(-40,-18,14,22);
  {const tool=(x,f)=>{const [sx,sy]=P(x,14,22);f(sx,sy)};
   tool(-35,(x,y)=>{pplLine(x,y,x,y+14,'#b07a46',1.6);pplPoly([x-5,y+2,x,y,x+5,y+2,x,y+1],'#9aa9b5',ink,1)});
   tool(-29,(x,y)=>{pplLine(x,y,x,y+10,'#b07a46',1.6);pplPoly([x-2.6,y+10,x+2.6,y+10,x+2,y+16,x,y+17,x-2,y+16],'#9aa9b5',ink,1)});
   tool(-23,(x,y)=>{pplPoly([x-1,y,x+1,y,x+3,y+15,x-3,y+15],'#c9d4dc',ink,1);pplRect(x-2,y-1,4,3,.5,'#b07a46',ink,.8)})}
  // trip hammer striking the anvil
  {const [ax,ay]=drum(18,8,0,5,7,D[1],END),lift=Math.max(0,Math.sin(T*6))**2*9,hx=ax+1,hy=ay-9-lift;
   pplPoly([ax-5,ay,ax+5,ay,ax+3,ay-3,ax-3,ay-3],'#3d4855',ink,1.2);pplRect(ax-2.5,ay-6,5,3,0,'#3d4855',ink,1.2);
   pplPoly([ax-8,ay-6,ax+6,ay-6,ax+11,ay-7.5,ax+6,ay-9,ax-8,ay-9],'#56657a',ink,1.2);pplLine(ax-5,ay-9.4,ax+1,ay-9.4,'#ff8a3d',1.6);
   const [px,py]=P(32,10,18);stick([32,10,0],[32,10,18],2,D[1]);
   pplLine(px,py,hx,hy-3,ink,3.4);pplLine(px,py,hx,hy-3,'#9a5a3d',1.8);pplRect(hx-3.5,hy-6,7,5,1,'#38434f',ink,1);
   if(lift<1.2)for(let i=0;i<5;i++){const a=-2.6+i*.5;pplLine(hx+Math.cos(a)*4,ay-9+Math.sin(a)*3,hx+Math.cos(a)*9,ay-9+Math.sin(a)*6,'#ffd27a',1)}}
  // grindstone
  blk(34,-14,0,36,-12,10,D);wheel('y',38,-12,13,5,T*8,'#b9c2cc',8);blk(40,-14,0,42,-12,10,D);
  {const [sx,sy]=P(38,-12,8);for(let i=0;i<3;i++){const t=(T*3+i/3)%1;fade(1-t,()=>pplLine(sx+t*5,sy+t*2,sx+t*7,sy+t*4,'#ffd27a',1))}}
  {const [sx,sy]=barrel(-6,22,0);fade(.4,()=>oval(sx+Math.sin(T*2)*2,sy-6,4,2.4,'#ffffff'))}
}
function stonecut(T){
  pad(88,44);drift(-46,-36,8);
  house('y',-42,-22,-42,-20,22,36,W,SL,()=>{door('y',-22,-36,-28,0,17);win('x',-20,-38,-31,9,16)});
  for(const [x,y,z] of[[6,-38,0],[17,-38,0],[28,-38,0],[11,-38,9],[22,-38,9],[16.5,-38,18]])blk(x,y,z,x+10,y+10,z+9,ST);
  snowTop(16.5,-38,26.5,-28,27,1.4);
  // tripod hoist lifting a block
  const top=[-6,-6,46],bz=6+(Math.sin(T*.8)+1)*8;
  stick([-18,-14,0],top,2,D[1]);stick([4,-16,0],top,2,D[1]);
  drum(-6,-6,34,2,5,IR[1],IR[0]);L([-6,-6,34],[-6,-6,bz+10],'#3b3f45',1.4);
  for(const [dx,dy] of[[-4,-4],[4,-4],[4,4],[-4,4]])L([-6,-6,bz+10],[-6+dx,-6+dy,bz+7],'#3b3f45',1);
  blk(-10,-10,bz,-2,-2,bz+7,CUT);
  stick([-8,8,0],top,2,D[1]);
  // frame saw biting a block
  blk(8,-6,0,34,12,12,ST);stones('y',12,8,34,0,12);fl('y',12,21,0,21,12,'#566272',1.6);
  const off=Math.sin(T*3)*4,sx0=21+off;
  stick([sx0,-10,12],[sx0,-10,22],1.4,D[0]);stick([sx0,16,12],[sx0,16,22],1.4,D[0]);stick([sx0,-11,22],[sx0,17,22],1.6,D[0]);
  L([sx0,-10,12.4],[sx0,16,12.4],'#dfe8ee',1.6);
  for(let i=0;i<4;i++){const t=(T*1.5+i/4)%1,[sx,sy]=P(21,12+t*4,12+t*6);fade(1-t,()=>pplOval(sx+t*4,sy,1.2+t*2,.8+t,'#eef3f6'))}
  for(const [x,y,z] of[[-42,8,0],[-32,8,0],[-42,18,0],[-37,13,8]])blk(x,y,z,x+9,y+9,z+8,CUT);
  snowTop(-37,13,-28,22,16,1.4);
  for(const [x,y,s] of[[4,24,3.4],[12,30,2.6],[-6,30,2.2]])rock(x,y,s,ST);
  drift(40,22,6);
}
function brickworks(T){
  pad(88,44);drift(-46,-38,8);
  blk(-42,-36,0,-4,-16,16,BR);bricks('y',-16,-42,-4,0,16);bricks('x',-4,-36,-16,0,16);
  blk(-42,-36,16,-4,-16,19,BR);snowTop(-42,-36,-4,-16,19,1.6);
  for(const s of[-38,-28,-18])plane('y',s+3,-16,0,()=>{
    c.beginPath();c.moveTo(-3,0);c.lineTo(-3,6);c.arc(0,6,3,PI,0,true);c.lineTo(3,0);c.closePath();paint('#2a1d1d',ink,1.4);
    fade(pulse(T,s),()=>oval(0,3,2.2,2.6,FIRE));
  });
  {const [sx,sy,rx,ry]=drum(-12,-30,19,6,52,BR[1],BR[0]);for(const v of[8,30])hoop(sx,sy+v,rx,ry,BR[2],1.4);oval(sx,sy,rx*.6,ry*.6,'#1d1414');}
  smoke(-12,-30,71,1,'#b9c2cc',7,.24);
  // drying shed with green bricks in hacks
  for(const [x,y] of[[8,-14],[40,-14]])blk(x,y,0,x+2,y+2,22,D);
  for(const y of[-10,-2,6]){blk(11,y,0,38,y+4,9,RAW);for(let x=13;x<38;x+=2.5)fl('y',y+4,x,.5,x,8.5,RAW[2],.8)}
  for(const [x,y] of[[8,10],[40,10]])blk(x,y,0,x+2,y+2,18,D);
  F([[6,-16,23],[43,-16,23],[43,13,19],[6,13,19]],SH[0]);F([[6,13,19],[43,13,19],[43,13,17],[6,13,17]],SH[1]);F([[43,-16,23],[43,13,19],[43,13,17],[43,-16,21]],SH[1]);
  for(let i=1;i<5;i++){const y=-16+i*29/5,z=23-i*.8;L([6,y,z],[43,y,z],SH[2],1.1)}
  F([[6,-16,23.8],[43,-16,23.8],[43,-2,22],[6,-2,22]],snow);
  // fired brick pallets and clay heap
  for(const [x,y] of[[-42,8],[-30,8],[-36,20]]){blk(x,y,0,x+10,y+8,2.5,D);blk(x,y,2.5,x+10,y+8,12,BR);bricks('y',y+8,x,x+10,2.5,12)}
  heap(18,28,11,'#a87b5a','#c99a72');
  {const [sx,sy]=P(20,28,9);line(sx,sy,sx+5,sy-14,ink,4);line(sx,sy,sx+5,sy-14,'#c98a52',2);poly([sx-3,sy+3,sx+3,sy+3,sx+2,sy-2,sx-2,sy-2],'#8f9ea9',ink)}
}
function tank(x,y,r,h,pal){
  const [sx,sy,rx,ry]=drum(x,y,0,r,h,pal[1],pal[0]);
  for(const q of[.3,.65])hoop(sx,sy+h*q,rx,ry,pal[2],1.4);
  hoop(sx,sy+h-2,rx,ry,'#f2c230',3);
  const lx=sx+rx*.55,ly=ry*.84;
  line(lx-1.6,sy+ly,lx-1.6,sy+h+ly,ink,1.2);line(lx+1.6,sy+ly,lx+1.6,sy+h+ly,ink,1.2);
  for(let v=3;v<h;v+=4)line(lx-1.6,sy+ly+v,lx+1.6,sy+ly+v,ink,1);
  oval(sx-1,sy-.4,rx*.8,ry*.72,snow);
}
function fuelworks(T){
  pad(90,46);drift(-46,-38,8);
  tank(-26,-24,13,30,SIL);tank(4,-36,9,24,['#e9d9a8','#c9b47a','#9a8550']);
  stick([-14,-22,22],[18,-18,22],3,IR[0]);stick([8,-30,18],[18,-20,30],3,IR[0]);
  {const [sx,sy,rx,ry]=drum(20,-16,0,4.5,70,IR[1],IR[0]);for(const v of[22,46])hoop(sx,sy+v,rx+3,ry+2,ink,1.4);flame(sx,sy-1,.7,T);smoke(20,-16,82,.7,'#7d8794',5,.3)}
  house('x',-44,-26,4,18,18,28,GRN,SL,()=>{door('y',18,-41,-35,0,14);win('x',-26,7,13,8,14)});
  // pump jack nodding on the right
  {const [px,py]=P(34,-4,18),a=Math.sin(T*1.5)*.28;
   stick([30,-4,0],[34,-4,18],2,IR[1]);stick([38,-4,0],[34,-4,18],2,IR[1]);
   c.save();c.translate(px,py);c.rotate(a);pplLine(-16,0,14,0,ink,4.4);pplLine(-16,0,14,0,'#c0433a',2.6);pplPoly([-16,-4,-20,-1,-20,5,-16,3],'#38434f',ink,1);c.restore();
   const hx=px-Math.cos(a)*18,hy=py-Math.sin(a)*18;pplLine(hx,hy+3,hx,py+16,'#3b3f45',1.2);pplOval(px,py,1.6,1.6,IR[0],ink,0,1)}
  // valve wheel and oil drums
  stick([4,4,0],[4,4,12],1.8,IR[1]);wheel('y',4,4.5,12,4,T*.8,'#c0433a',4);
  for(const [x,y,z] of[[14,12,0],[24,10,0],[19,21,0],[19,15,11]]){const [sx,sy,rx,ry]=drum(x,y,z,4.5,11,'#c0433a','#d9604f');for(const q of[.3,.7])hoop(sx,sy+11*q,rx,ry,'#7e2a24',1.2)}
  drift(40,24,6);
}
const SHOPS={6:joinery,7:charcoal,8:press,9:sausage,11:tannery,12:fillets,13:cannery,15:smelter,16:smithy,18:stonecut,19:brickworks,21:fuelworks};

// ---------------------------------------------------------------- mines
const ORE=[[RUST,'#d87a3a'],[ST,'#eef3f6'],[DUSK,'#14161a']];
function outcrop(i,T){
  const [pal,vein]=ORE[i];
  for(const [x,y,s] of[[-20,-24,24],[10,-26,17],[-34,2,15],[-4,-2,13],[18,6,19],[-14,20,11],[34,-8,10]])rock(x,y,s,pal,vein);
  stick([4,28,0],[4,28,20],1.4,D[0]);
  const [sx,sy]=P(4,28,20),w=Math.sin(T*3)*1.5;
  poly([sx,sy,sx+11,sy+2+w,sx,sy+6],'#e0503c',ink);
  drift(-38,30,7);drift(36,22,6);
}
function ironMine(T){
  for(const [x,y,s] of[[30,-40,9],[38,-30,7]])rock(x,y,s,RUST,'#d87a3a');
  house('x',-14,10,-46,-30,22,36,D,SH,()=>{door('y',-30,-8,0,0,17);win('x',10,-43,-36,10,17)});
  drum(-8,-44,30,2.2,20,IR[2],IR[1]);smoke(-8,-44,50,.8);
  blk(-10,-10,0,10,10,4,D);F([[-6,-6,4.1],[6,-6,4.1],[6,6,4.1],[-6,6,4.1]],'#1b1f26');
  const cz=6+(Math.sin(T*.6)+1)*18;
  stick([-10,-10,4],[-3,-3,62],2.4,D[1]);stick([10,-10,4],[3,-3,62],2.4,D[1]);stick([-10,10,4],[-3,3,62],2.4,D[1]);
  for(const z of[24,44])L([-8,-8,z],[8,-8,z],D[2],1.6);
  blk(-4,-4,cz,4,4,cz+9,IR);fq('y',4,-3,3,cz+1,cz+8,'#ffd27a');
  L([0,2,cz+9],[0,2,70],'#3b3f45',1.2);L([0,-30,20],[0,-6,78],'#3b3f45',1.2);
  blk(-5,-5,60,5,5,63,D);snowTop(-5,-5,5,5,63,1.2);
  wheel('x',0,-2,70,8,T*3);
  stick([10,10,4],[3,3,62],2.4,D[1]);
  for(const z of[24,44])L([8,-8,z],[8,8,z],D[2],1.6);
  rails('x',10,44,4);
  cart('x',14+(Math.sin(T*.5)+1)*10,4,'#a8644a','#e0a080');
  lantern(-10,10,20);
  rock(30,22,8,RUST,'#d87a3a');rock(40,16,6,RUST,'#d87a3a');
}
function quarry(T){
  const x0=-38,y0=-36,x1=16,y1=14,rim=[P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1)];
  c.save();c.beginPath();for(const p of rim)c.lineTo(p[0],p[1]);c.closePath();c.clip();
  F([[x0,y0,0],[x1,y0,0],[x1,y1,0],[x0,y1,0]],'#8fa3b5',null);
  for(let i=0;i<3;i++){
    const a=x0+i*7,b=y0+i*7,e=x1-i*7,g=y1-i*7,zt=-i*10,zb=zt-10;
    fq('y',b,a,e,zb,zt,ST[1]);fq('x',a,b,g,zb,zt,ST[2]);
    for(let s=a+5;s<e;s+=7)fl('y',b,s,zb,s,zt,ST[2],1);
    F([[a,b,zb],[e,b,zb],[e,g,zb],[a,g,zb]],i<2?ST[0]:'#a9c3d6');
    L([a,b+.5,zb+.2],[e,b+.5,zb+.2],snow,2.4);
  }
  for(let z=-9;z<0;z+=3)fl('y',y0,-20,z,-16,z,'#6b4a33',1.2);
  c.restore();
  c.beginPath();for(const p of rim)c.lineTo(p[0],p[1]);c.closePath();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
  L([x0,y0,.4],[x1,y0,.4],snow,3);L([x0,y0,.4],[x0,y1,.4],snow,3);
  // guyed derrick swinging blocks out of the pit
  L([30,-20,74],[44,-42,0],ROPE,1);
  stick([30,-20,0],[30,-20,74],2.6,D[1]);
  const a=PI*.95+Math.sin(T*.3)*.35,tx=30+Math.cos(a)*38,ty=-20+Math.sin(a)*38,bz=4+(Math.sin(T*.6)+1)*12;
  stick([30,-20,8],[tx,ty,52],2,D[0]);L([30,-20,74],[tx,ty,52],ROPE,1.2);
  L([tx,ty,52],[tx,ty,bz+7],'#3b3f45',1.2);blk(tx-4,ty-4,bz,tx+4,ty+4,bz+7,CUT);
  L([30,-20,74],[40,16,0],ROPE,1);
  for(const [x,y,z] of[[22,16,0],[32,16,0],[22,26,0],[27,21,8]])blk(x,y,z,x+9,y+9,z+8,CUT);
  snowTop(27,21,36,30,16,1.4);
}
function coalMine(T){
  poly([-92,10,-80,-22,-56,-50,-24,-70,8,-74,38,-58,62,-30,72,0,40,12,-30,14],'#8d97a6',ink);
  poly([-70,-10,-50,-36,-30,-30,-40,-6],'#6f7988');poly([20,-46,46,-34,52,-10,30,-20],'#6f7988');
  poly([-56,-50,-24,-70,8,-74,38,-58,28,-50,10,-58,-10,-54,-30,-58,-46,-44],snow,ink);
  line(-76,-12,-22,-28,'#1d1f24',3);line(14,-40,58,-24,'#1d1f24',3);line(-60,2,-36,-4,'#1d1f24',2);
  drum(-46,0,26,2.4,14,IR[2],IR[1]);smoke(-46,0,40,.7,'#9aa4ae');
  // timbered adit
  fq('y',-2,-12,4,0,20,'#12151a');fade(.25+.1*Math.sin(T*4),()=>fq('y',-2,-10,2,0,8,'#ffc65a',null));
  blk(-15,-2,0,-12,1,22,D);blk(4,-2,0,7,1,22,D);blk(-16,-2,20,8,1,24,D);snowTop(-16,-2,8,1,24,1.4);
  lantern(8,1,18);
  rails('y',-2,40,-4);
  cart('y',2+(Math.sin(T*.45)+1)*12,-4,'#26282e','#7fa3c8');
  // tipple chute dumping onto the heap
  for(const [x,y] of[[22,-8],[32,-8]])stick([x,y,0],[x,y,30],1.8,D[1]);
  blk(20,-10,28,34,-4,31,D);
  heap(28,18,15,'#26282e','#7fa3c8');
  stick([27,-4,29],[28,10,10],2.4,IR[0]);
  for(let i=0;i<3;i++){const t=(T*.9+i/3)%1,[sx,sy]=P(27+t,-4+t*14,29-t*19);pplOval(sx,sy,1.6,1.2,'#26282e',ink,0,.8)}
}

// ---------------------------------------------------------------- goods icons (k >= 6)
const ICONS={6:()=>{box(-11,-7,3,10,'#c98a4b',1,ink);box(-11,0,12,3,'#e0a465',1,ink);line(-9.5,3,-9.5,6.5,ink,2);line(-.5,3,-.5,6.5,ink,2);box(4,-3,9,2.5,'#e0a465',1,ink);line(6,0,6,6.5,ink,2);line(11,0,11,6.5,ink,2)},
  7:()=>{oval(-6,2,6,4,'#2e3038',ink);oval(4,1.5,6,4.5,'#3a3d46',ink);oval(-1,-3,5,3.5,'#2b2d33',ink);line(-8,0,-5,-1,'#7d8694',1);oval(5,0,1.4,1,FIRE)},
  8:()=>{for(const [x,y] of[[-8,1],[0,-1],[8,1]]){box(x-4,y-4.5,8,9,'#3b3f48',3,ink);line(x-2,y-1,x+2,y-1,'#6b7380',1);line(x-2,y+2,x+2,y+2,'#6b7380',1)}},
  9:()=>{for(const [x,col] of[[-13,'#b84a3a'],[-4,'#cf6448'],[5,'#b84a3a']]){box(x,-3,8,6,col,3,ink);line(x+2,-1.5,x+5,-1.5,'#f08a70',1)}oval(-4.5,0,1,1.4,'#e8d6a8');oval(4.5,0,1,1.4,'#e8d6a8')},
  10:()=>{poly([-12,-4,-7,-6,-3,-4,3,-4,7,-6,12,-4,10,0,12,5,6,4,0,6,-6,4,-12,5,-10,0],'#c9965e',ink);poly([-5,-2,5,-2,4,3,-4,3],'#ddb07a')},
  11:()=>{poly([-6,-6,-2,-6,0,-3,2,-6,6,-6,11,-1,8,1,6,-1,6,6,-6,6,-6,-1,-8,1,-11,-1],'#8a4f2c',ink);line(0,-3,0,6,'#5a3018',1);oval(1.8,-.5,.8,.8,'#f0c060');oval(1.8,3,.8,.8,'#f0c060')},
  12:()=>{poly([-12,2,-6,-4,4,-5,11,-2,9,3,-2,5],'#f0906a',ink);for(const x of[-5,0,5])line(x,-3,x-2,4,'#ffc8a8',1.2)},
  13:()=>{for(const x of[-6,6]){box(x-5,-5,10,11,'#9aa9b5',2,ink);box(x-5,-2,10,5,'#2f6fb0');oval(x,-5,5,1.8,'#c9d4dc',ink);oval(x,.5,2.6,1.2,'#62dbdc')}},
  14:()=>{poly([-12,4,-10,-3,-3,-6,5,-5,12,0,10,5,0,6],'#8e5a48',ink);poly([5,-5,12,0,10,5,4,2],'#6a3f33');oval(-4,0,2,1.4,'#d87a3a');oval(3,-1,1.4,1,'#c9d2da');oval(-8,2,1.2,.8,'#d87a3a')},
  15:()=>{poly([-12,6,-9,1,1,1,4,6],'#b9c6d0',ink);poly([0,6,3,1,10,1,13,6],'#b9c6d0',ink);poly([-6,1,-3,-5,6,-5,9,1],'#e1e8ee',ink);line(-2,-3,5,-3,'#ffffff',1)},
  16:()=>{line(-9,6,8,-5,ink,4);line(-9,6,8,-5,'#c98a4b',2.2);poly([3,-9,9,-3,12,-6,6,-12],'#8f9ea9',ink);line(-9,-5,8,6,ink,4);line(-9,-5,8,6,'#9aa9b5',2.2);oval(-9,-5,3.2,3.2,'#9aa9b5',ink);oval(-10.5,-6.5,1.3,1.3,'#5c6774')},
  17:()=>{poly([-12,5,-11,-2,-5,-5,1,-3,2,5],'#9daab8',ink);poly([0,5,2,-1,8,-4,12,0,12,5],'#c3ccd6',ink);line(-9,-1,-5,-3,snow,1.4)},
  18:()=>{for(const [x,y] of[[-6,2],[6,0]]){poly([x-6,y-3,x,y-6,x+6,y-3,x,y],'#e4e9ee',ink);poly([x-6,y-3,x,y,x,y+6,x-6,y+3],'#c3ccd6',ink);poly([x,y,x+6,y-3,x+6,y+3,x,y+6],'#9daab8',ink)}},
  19:()=>{box(-12,0,11,5,'#c4553a',1,ink);box(1,0,11,5,'#c4553a',1,ink);box(-6,-5,11,5,'#d86a52',1,ink)},
  20:()=>{poly([-12,4,-9,-2,-3,-4,1,1,-2,6],'#1f2228',ink);poly([0,5,2,-3,8,-6,12,0,9,6],'#2b2e36',ink);line(3,-2,7,-4,'#7fa3c8',1.2);line(-8,0,-5,-2,'#7fa3c8',1)},
  21:()=>{box(-12,-6,11,13,'#c0433a',2,ink);line(-12,-2,-1,-2,'#7e2a24',1.2);line(-12,3,-1,3,'#7e2a24',1.2);poly([-6.5,1,-4.5,-1,-5,-4,-3,-1,-4,1],'#ffd85e');box(2,-4,10,10,'#2f6a8f',2,ink);box(4,-7,4,3,'#2f6a8f',1,ink);line(4,-2,10,4,'#5d9fc4',1.4)}};
function item(k){const fn=ICONS[k];if(fn)fn()}

// ---------------------------------------------------------------- miners
const MINERS=[{hat:'#c8553a',rock:RUST,vein:'#d87a3a',chip:['#a8644a','#d08050']},
  {hat:'#e8c547',rock:ST,vein:'#eef3f6',chip:['#c3ccd6','#eef3f6']},
  {hat:'#3a3f47',rock:DUSK,vein:'#14161a',chip:['#26282e','#5a6070'],beam:true}];
// Pickaxe: grip at x,y, handle along local -y, pick tip toward local +x.
function pickaxe(x,y,a){
  c.save();c.translate(x,y);c.rotate(a);
  pplLine(0,3,0,-23,ink,4);pplLine(0,3,0,-23,'#b07a46',2.2);pplLine(-.4,1,-.4,-20,'#e0a66a',.7);
  pplPoly([-11,-17.5,-5,-22.4,0,-23.8,6,-23,12,-19,6,-20.6,0,-21,-5,-20.2],'#9aa9b5',ink,1.3);
  pplRect(-2,-25,4,5.5,.8,'#5c6774',ink,1);pplLine(-9,-18.6,-4,-21.6,snow,1);
  c.restore();
}
function chips(x,y,k,col){
  c.save();c.globalAlpha*=1-k;
  for(let i=0;i<5;i++){const a=-2.4+i*.5,d=3+k*11;pplRect(x+Math.cos(a)*d-1,y+Math.sin(a)*d*.8+k*k*10-1,2.2,2,.4,col[i%2],ink,.6)}
  c.restore();
}
// Overhead swing reusing the axe timing: wind-up, hang, strike at 0.78, recover.
function swing(p,chip){
  const up=-1.1,hit=2.15,R=24,x=1,y=-22.5;
  let b;
  if(p<.55)b=1.5-(1.5-up)*pplEase(p/.55);
  else if(p<.68)b=up-.12*Math.sin((p-.55)/.13*PI);
  else if(p<.78){const k=(p-.68)/.1;b=up+(hit-up)*k*k}
  else b=hit-.55*((p-.78)/.22);
  const dx=Math.sin(b),dy=-Math.cos(b);
  const pose={lean:(b-.5)*.08,stance:2.6,mood:1,farFront:true,breath:[1.45,1.4],far:[x+dx*6,y+dy*6],near:[x+dx*10,y+dy*10],front:()=>pickaxe(x,y,b)};
  if(p>.68&&p<.9)pose.back=()=>pplSwoosh(x,y,R,up,Math.min(b,hit),4,p<.78?1:1-(p-.78)/.12);
  if(p>.78&&p<.98){const k=(p-.78)/.2,ix=x+Math.sin(hit)*R,iy=y-Math.cos(hit)*R;pose.fx=()=>{pplImpact(ix,iy,k);chips(ix,iy,k,chip)}}
  return pose;
}
function helmet(x,y,m){
  c.beginPath();c.ellipse(x,y-2.4,6.4,5.6,0,PI,TAU);c.closePath();pplPaint(m.hat,ink,1.3);
  pplLine(x-6.6,y-2.2,x+8.4,y-2.6,ink,3);pplLine(x-6.2,y-2.2,x+8,y-2.6,m.hat,1.4);
  pplLine(x-2,y-7.4,x+2.5,y-7.6,'rgba(255,255,255,.45)',1.1);
  if(m.beam)fade(.22+.05*Math.sin(elapsed*5),()=>pplPoly([x+6,y-6.4,x+22,y-10,x+22,y-1,x+6,y-4.6],'#ffe28a'));
  pplOval(x+5.2,y-5.6,1.8,1.6,'#ffe9a0',ink,0,1);
}
function miningPose(phase,index,player){
  const m=MINERS[index];
  const pose=phase?{nod:0,...swing(phase,m.chip)}:{
    nod:0,lean:0,stance:1,breath:[.32,0],far:[4,-14],near:[5.4,-17.6],back:()=>pickaxe(5.4,-17.6,-.95)
  };
  if(!player){
    if(phase)pose.ground=()=>rockAt(24,1,7,m.rock,m.vein);
    pose.fx2=()=>helmet(1.6,-31+pose.nod,m);
  }
  return pose;
}
return {item,shop:k=>{const fn=SHOPS[k];if(fn)fn(elapsed)},mine:(i,open)=>{pad(90,46);open?[ironMine,quarry,coalMine][i](elapsed):outcrop(i,elapsed)},miningPose};
})();

function industrialItem(k){industryArt.item(k)}
function industrialWorkshop(output){industryArt.shop(output)}
function mineArt(index,open){industryArt.mine(index,open)}
