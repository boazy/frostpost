// Frostpost wilderness: logging camps, hunting lodges and the husky freight sleds that haul their stock home.
// Outposts share the structures.js projection: +x/+y faces toward the viewer, ground centre at 0,0, inside x±105, y -140..57.
// Sleds face right in local space (flipped by sled.face) with the runners on y=0, inside x±95, y -66..38.
const wildSprites=(()=>{
const K=.866,PI=Math.PI;
const LOG=['#d9a36d','#b9784a','#8e5536'],OLD=['#b39270','#8f6e50','#6b503b'],PLANK=['#f0c48c','#d7a06a','#b47a4c'];
const BARKLOG=['#b47645','#87532f','#5e3826'],CANVAS=['#efe4c8','#d6c39d','#b09a74'],IRON=['#a9b6c2','#7d8a99','#566272'];
const BED=['#6b4f3c','#a26844','#7a4b33'],S=[snow,'#d9ecf8','#b1d0e8'];
const BARK={top:'#8d6e52',hi:'#a88766',edge:'#5e4634'},SHINGLE={top:'#a4644a',hi:'#bf7b5c',edge:'#6e3f31'};
const GRAIN='#5b3428',END='#e8b27a',RING='#b8744a',DARK='#3b2b28',GLOW='#ffd27a',GLASS='#35506b',ROPE='#7a6a55',BONE='#efe2c4';
const PINE=['#4aa58f','#2f7d6d'],HIDE=['#c49a6c','#9c7250'],MEAT=['#c8463c','#f3c9b6'],FUR='#eef4f7',STRAP='#c8463c';
const P=(x,y,z=0)=>[(x-y)*K,(x+y)*.5-z];
const FP=(ax,f,s,z)=>ax==='y'?[s,f,z]:[f,s,z];

// ---------------------------------------------------------------- projection helpers
function F(pts,col,edge=ink,w=2){
  c.beginPath();
  for(let i=0;i<pts.length;i++){const q=P(pts[i][0],pts[i][1],pts[i][2]);if(i)c.lineTo(q[0],q[1]);else c.moveTo(q[0],q[1])}
  c.closePath();fill(col,edge,w);
}
function L(p,q,col=ink,w=2){const a=P(p[0],p[1],p[2]),b=P(q[0],q[1],q[2]);line(a[0],a[1],b[0],b[1],col,w)}
function stick(p,q,w,col){L(p,q,ink,w+2);L(p,q,col,w)}
function blk(x0,y0,z0,x1,y1,z1,pal,w=2){
  F([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],pal[2],ink,w);
  F([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],pal[1],ink,w);
  F([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],pal[0],ink,w);
}
function fq(ax,f,s0,s1,z0,z1,col,edge=ink,w=2){F([FP(ax,f,s0,z0),FP(ax,f,s1,z0),FP(ax,f,s1,z1),FP(ax,f,s0,z1)],col,edge,w)}
function fl(ax,f,s0,z0,s1,z1,col,w=1.1){L(FP(ax,f,s0,z0),FP(ax,f,s1,z1),col,w)}
// Local u runs along the wall, v straight up. Callers restore.
function onPlane(ax,x,y,z){const p=P(x,y,z);c.save();c.translate(p[0],p[1]);if(ax==='y')c.transform(K,.5,0,-1,0,0);else c.transform(-K,.5,0,-1,0,0)}
function disc(ax,x,y,z,r,col,core){onPlane(ax,x,y,z);pplOval(0,0,r,r,col,ink,0,1.3);if(core)pplOval(0,0,r*.3,r*.3,core);c.restore()}
function cyl(ax,x,y,z,len,r,bark=LOG){
  const ex=ax==='x'?x+len:x,ey=ax==='x'?y:y+len,a=P(x,y,z),b=P(ex,ey,z),nx=(ax==='x'?-.5:.5)*1.22*r,ny=K*1.22*r;
  disc(ax,x,y,z,r,bark[1]);
  poly([a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,b[0]-nx,b[1]-ny,a[0]-nx,a[1]-ny],bark[1]);
  line(a[0]+nx,a[1]+ny,b[0]+nx,b[1]+ny,ink,1.6);line(a[0]-nx,a[1]-ny,b[0]-nx,b[1]-ny,ink,1.6);
  line(a[0]-nx*.45,a[1]-ny*.45,b[0]-nx*.45,b[1]-ny*.45,bark[0],Math.max(1,r*.4));
  disc(ax,ex,ey,z,r,END,RING);
}
function drum(x,y,z,r,h,side,top){
  const [sx,sy]=P(x,y,z),rx=r*1.22,ry=r*.71;
  c.beginPath();c.moveTo(sx-rx,sy-h);c.lineTo(sx-rx,sy);c.ellipse(sx,sy,rx,ry,0,PI,0,true);c.lineTo(sx+rx,sy-h);c.closePath();fill(side,ink,1.6);
  pplOval(sx,sy-h,rx,ry,top,ink,0,1.6);
  return [sx,sy-h];
}
let still=false;
function night(){return still?0:1-daylight(state)}
function smoke(x,y,z,s=1,n=5){
  const [sx,sy]=P(x,y,z);
  for(let i=0;i<n;i++){
    const t=(elapsed*.32+i/n+x*.017)%1;
    oval(sx+(Math.sin(t*5+i)*2.5+t*9)*s,sy-t*32*s,(2+t*5)*s,(1.6+t*4)*s,`rgba(232,239,245,${(.85*(1-t)).toFixed(2)})`);
  }
}
function lantern(x,y,z){
  const [sx,sy]=P(x,y,z),g=night()*(.85+Math.sin(elapsed*6.3+x)*.1);
  pplLine(sx,sy,sx,sy+2,'#36414d',1.1);
  if(g>.02){const a=c.globalAlpha;c.globalAlpha=a*.3*g;pplOval(sx,sy+6.5,9,8,'#ffc65a');c.globalAlpha=a}
  pplPoly([sx-2.8,sy+3.4,sx+2.8,sy+3.4,sx+1.6,sy+1.8,sx-1.6,sy+1.8],'#36414d',ink,1);
  pplRect(sx-2.3,sy+3.4,4.6,5.6,1.2,g>.02?GLOW:'#9fb0bd',ink,1);
  pplRect(sx-2.8,sy+9,5.6,1.5,.7,'#36414d',ink,.8);
}
function pane(ax,f,s0,s1,z0,z1){
  fq(ax,f,s0-.9,s1+.9,z0-.9,z1+.9,LOG[2],ink,1.4);
  fq(ax,f,s0,s1,z0,z1,GLASS,ink,1);
  const n=night();
  if(n>.05){const a=c.globalAlpha;c.globalAlpha=a*n;fq(ax,f,s0,s1,z0,z1,GLOW,null);c.globalAlpha=a}
  const m=(s0+s1)/2,h=(z0+z1)/2;
  fl(ax,f,m,z0,m,z1,LOG[2],1.2);fl(ax,f,s0,h,s1,h,LOG[2],1.2);
}
function door(ax,f,s0,s1,z0,z1,col=PLANK[2]){
  fq(ax,f,s0-1,s1+1,z0,z1+1,LOG[2],ink,1.4);
  fq(ax,f,s0,s1,z0,z1,col,ink,1.2);
  for(let s=s0+2;s<s1-.5;s+=2.4)fl(ax,f,s,z0+.5,s,z1-.5,GRAIN,.9);
  const [hx,hy]=P(...FP(ax,f,s1-1.4,z0+(z1-z0)*.45));pplOval(hx,hy,.8,.8,IRON[2]);
}
function pipe(x,y,z,len){
  const [sx,sy]=P(x,y,z);
  pplRect(sx-1.8,sy-len,3.6,len,.6,IRON[1],ink,1.2);pplRect(sx-2.6,sy-len-2,5.2,2.4,.6,IRON[2],ink,1);
  smoke(x,y,z+len+2,.9,5);
}
// Log or plank house with the gable on its +x end and the ridge along x.
function cabin(x0,y0,x1,y1,h,rise,pal,roof,zb=0){
  const ym=(y0+y1)/2,o=4,top=zb+h+rise,eave=zb+h-1,ey=y1+o;
  fq('x',x1,y0,y1,zb,zb+h,pal[2]);fq('y',y1,x0,x1,zb,zb+h,pal[1]);
  for(let z=zb+4;z<zb+h;z+=4){fl('x',x1,y0,z,y1,z,GRAIN);fl('y',y1,x0,z,x1,z,GRAIN)}
  F([[x1,y0,zb+h],[x1,y1,zb+h],[x1,ym,top]],pal[2]);
  for(let z=zb+h+4;z<top-3;z+=4){const w=(top-z)/rise*(y1-y0)/2;fl('x',x1,ym-w,z,ym+w,z,GRAIN)}
  if(pal!==PLANK)for(let z=zb+2,i=0;z<zb+h;z+=4,i++){const [sx,sy]=P(i%2?x1:x1+1.4,i%2?y1+1.4:y1,z);pplOval(sx,sy,2.1,1.8,END,ink,0,1)}
  F([[x0-o,y0-o,eave],[x1+o,y0-o,eave],[x1+o,ym,top],[x0-o,ym,top]],roof.edge);
  F([[x0-o,ym,top],[x1+o,ym,top],[x1+o,ey,eave],[x0-o,ey,eave]],roof.top);
  for(let t=.3;t<.95;t+=.3){const y=ym+(ey-ym)*t,z=top-(top-eave)*t;L([x0-o+.6,y,z],[x1+o-.6,y,z],roof.edge,1.1)}
  F([[x1+o,y0-o,eave],[x1+o,ym,top],[x1+o,ey,eave],[x1+o,ey,eave-2.2],[x1+o,ym,top-2.2],[x1+o,y0-o,eave-2.2]],roof.hi,ink,1.4);
  const sy=ym+(ey-ym)*.42,sz=top-(top-eave)*.42;
  F([[x0-o,ym-.6,top+1.4],[x1+o,ym-.6,top+1.4],[x1+o,sy,sz+.8],[x0-o,sy,sz+.8]],snow,S[2],1.2);
  return [ym,top];
}
function clearing(){
  oval(2,10,100,44,'#3b6da61c');
  oval(0,6,90,36,'#eef5f9');
  pplOval(-6,22,34,7,'#dbe8f1');pplOval(30,-8,26,6,'#dbe8f1');
}
function stump(x,y,r){
  const [sx,sy]=drum(x,y,0,r,2.6+r*.5,BARKLOG[1],END);
  pplOval(sx,sy,r*.35,r*.2,RING);pplOval(sx-r*.3,sy-.6,r*.6,r*.28,snow);
}
function sapling(x,y,z,s){
  const [sx,sy]=P(x,y,z),w=Math.sin(elapsed*1.3+x*.7)*.7*s;
  pplLine(sx,sy,sx,sy-3*s,GRAIN,1.4);
  pplPoly([sx+w*.6,sy-12*s,sx+4.6*s,sy-3*s,sx-4.6*s,sy-3*s],PINE[1],ink,1);
  pplPoly([sx+w,sy-15.5*s,sx+3.4*s+w*.5,sy-8*s,sx-3.4*s+w*.5,sy-8*s],PINE[0],ink,1);
  pplPoly([sx+w,sy-15.5*s,sx+1.8*s+w,sy-11.6*s,sx-1.6*s+w,sy-12*s],snow);
}
function signpost(x,y,k){
  stick([x,y,0],[x,y,17],1.6,LOG[1]);
  const [sx,sy]=P(x,y,17);
  pplRect(sx-10,sy-8,20,12,2.5,PLANK[1],ink,1.4);pplLine(sx-8,sy-4.6,sx+8,sy-4.6,PLANK[2],1);
  cgIcon(k,sx,sy-2,.5);
  pplOval(sx-3,sy-8,6,1.4,snow);
}

// ---------------------------------------------------------------- shared upgrades
const BEDS=[];
for(let j=0;j<3;j++)for(let i=0;i<4;i++)BEDS.push([-62+i*6.6,21+j*9,BEDS.length]);
BEDS.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
function nursery(n){
  const x0=-66,x1=-38,y0=16,y1=44;
  for(const [x,y] of [[x0,y0],[x1,y0],[x0,y1]])stick([x,y,0],[x,y,9],1.2,LOG[1]);
  stick([x0,y0,6.5],[x1,y0,6.5],1,LOG[0]);stick([x0,y0,6.5],[x0,y1,6.5],1,LOG[0]);
  blk(x0+2,y0+2,0,x1-2,y1-2,3,BED,1.4);
  for(let x=x0+6;x<x1-3;x+=6.6)L([x,y0+3,3],[x,y1-3,3],'#56402f',1.2);
  for(const [x,y,k] of BEDS){
    if(k<n)sapling(x,y,3,.82);
    else{const [sx,sy]=P(x,y,3);pplOval(sx,sy,2.2,1.1,'#56402f');pplOval(sx-.4,sy-.4,1.2,.5,'#f3f8fb')}
  }
  stick([x1,y1,0],[x1,y1,9],1.2,LOG[1]);
  stick([x0,y1,6.5],[x1,y1,6.5],1,LOG[0]);stick([x1,y0,6.5],[x1,y1,6.5],1,LOG[0]);
  for(const [x,y] of [[x0,y1],[x1,y1],[x1,y0]]){const [sx,sy]=P(x,y,9);pplOval(sx,sy-.4,1.8,1,snow)}
}
// Forester's ridge tent with a spade and a bundle of seedlings.
function forester(x,y){
  const x0=x-8,x1=x+8,h=12,w=7;
  F([[x0,y-w,0],[x1,y-w,0],[x1,y,h],[x0,y,h]],CANVAS[2],ink,1.6);
  F([[x0,y,h],[x1,y,h],[x1,y+w,0],[x0,y+w,0]],CANVAS[1],ink,1.6);
  L([x0+5,y+.6,h-1],[x0+5,y+w-.4,.6],CANVAS[2],1);L([x0+10,y+.6,h-1],[x0+10,y+w-.4,.6],CANVAS[2],1);
  F([[x1,y-w,0],[x1,y+w,0],[x1,y,h]],CANVAS[0],ink,1.6);
  F([[x1,y-2.6,0],[x1,y+2.6,0],[x1,y,h*.62]],DARK,ink,1.2);
  F([[x1,y+2.6,0],[x1+2.4,y+5.4,0],[x1,y,h*.62]],CANVAS[1],ink,1.2);
  F([[x0,y,h+.8],[x1,y,h+.8],[x1,y+2.6,h-3.2],[x0,y+2.6,h-3.2]],snow,S[2],1);
  stick([x1,y,h-1],[x1,y,h+4],1.2,LOG[1]);
  L([x1,y,h+1],[x1+9,y-4,0],ROPE,1);
  const sx=x1+3,sy=y+8;
  F([[sx-1.6,sy,0],[sx+1.6,sy,0],[sx+1.6,sy,4],[sx-1.6,sy,4]],IRON[0],ink,1.2);
  stick([sx,sy,4],[sx,sy,15],1.1,LOG[1]);stick([sx-2,sy,15],[sx+2,sy,15],1.1,LOG[1]);
  const [bx,by]=P(x+2,y+11,0);
  pplOval(bx,by-3,4.4,3.4,'#b89a6a',ink,0,1.2);pplLine(bx-3.6,by-4.8,bx+3.6,by-4.8,ROPE,1.2);
  for(const d of [-2,1.5]){pplLine(bx+d,by-5,bx+d*1.3,by-9,GRAIN,1);pplPoly([bx+d*1.3,by-13,bx+d*1.3+2.4,by-7.5,bx+d*1.3-2.4,by-7.5],PINE[0],ink,.9)}
}
function doghouse(x,y,roof){
  const x0=x,x1=x+11,y0=y,y1=y+10,h=7,r=6,xm=x+5.5;
  fq('x',x1,y0,y1,0,h,PLANK[2],ink,1.4);fq('y',y1,x0,x1,0,h,PLANK[1],ink,1.4);
  F([[x0,y1,h],[x1,y1,h],[xm,y1,h+r]],PLANK[1],ink,1.4);
  fl('y',y1,x0,2.5,x1,2.5,PLANK[2],.9);fl('y',y1,x0+.8,5,x1-.8,5,PLANK[2],.9);
  onPlane('y',xm,y1,0);c.beginPath();c.moveTo(-2.8,0);c.lineTo(-2.8,4);c.arc(0,4,2.8,PI,0,true);c.lineTo(2.8,0);c.closePath();fill(DARK,ink,1.2);c.restore();
  F([[x0-1.4,y0-1,h-.4],[x0-1.4,y1+1,h-.4],[xm,y1+1,h+r],[xm,y0-1,h+r]],roof.edge,ink,1.4);
  F([[xm,y0-1,h+r],[xm,y1+1,h+r],[x1+1.4,y1+1,h-.4],[x1+1.4,y0-1,h-.4]],roof.top,ink,1.4);
  F([[xm,y0-1,h+r+.8],[xm,y1+1,h+r+.8],[xm+2.6,y1+1,h+r-1.8],[xm+2.6,y0-1,h+r-1.8]],snow,S[2],1);
}
function curledDog(x,y,coat,dark){
  const [sx,sy]=P(x,y,0),br=1+Math.sin(elapsed*2.2+x)*.05,wag=Math.sin(elapsed*3.1)*.6;
  pplOval(sx+1,sy+.5,10,3,'#3b6da633');
  pplOval(sx-6.4,sy-3.6+wag,3.4,2.6,coat,ink,0,1.2);pplOval(sx-7.8,sy-4.1+wag,1.5,1.2,FUR);
  pplOval(sx,sy-3.6*br,7.6,4.4*br,coat,ink,0,1.4);
  pplOval(sx+.5,sy-1.5,5.6,1.5,FUR);pplOval(sx-1,sy-6*br,4.6,1.5,dark);
  pplOval(sx+6.4,sy-2.8,3.7,3.1,coat,ink,0,1.2);
  pplPoly([sx+4.6,sy-4.8,sx+5.2,sy-8.4,sx+6.8,sy-5.4],dark,ink,1);pplPoly([sx+6.8,sy-5.2,sx+8,sy-8.2,sx+8.8,sy-4.8],coat,ink,1);
  pplOval(sx+6.2,sy-2.2,2,1.4,FUR);
  pplOval(sx+8.8,sy-1.9,2.5,1.6,FUR,ink,0,1);pplOval(sx+11,sy-2.2,.8,.7,ink);
  pplLine(sx+6,sy-3.6,sx+7.6,sy-3.4,ink,.9);
  pplOval(sx+8,sy+.1,2.2,1,FUR,ink,0,.8);
}
// Sled station: two doghouses, a resting spare husky on its stake and a feed bowl.
function kennels(){
  doghouse(42,-31,BARK);doghouse(56,-31,BARK);
  const [kx,ky]=P(44,-12,0);
  pplLine(kx,ky,kx,ky-5,IRON[2],1.6);
  c.save();c.setLineDash([1.4,1.2]);pplLine(kx,ky-2,kx+9,ky,IRON[1],1);c.restore();
  curledDog(50,-12,'#8a96a3','#5f6b78');
  const [bx,by]=P(62,-15,0);
  pplOval(bx,by-1,3.4,1.7,'#5d7c99',ink,0,1.1);pplOval(bx,by-1.6,2.4,.9,'#c27f53');
}

// ---------------------------------------------------------------- logging camp
const PILE=[];
for(let r=0;r<3;r++)for(let i=0;i<5-r;i++)PILE.push([6+r*2.4+i*4.8,2.7+r*4.2]);
function logPile(n){
  stick([11,3,.8],[11,28,.8],1.6,BARKLOG[2]);stick([33,3,.8],[33,28,.8],1.6,BARKLOG[2]);
  stick([22,2.4,0],[22,2.4,15],1.4,BARKLOG[1]);
  for(let i=0;i<n;i++)cyl('x',8,PILE[i][0],PILE[i][1],28,2.6);
  stick([22,28.6,0],[22,28.6,15],1.4,BARKLOG[1]);
  if(n>9){const [sx,sy]=P(22,15,16.6);pplOval(sx,sy,11,2,snow)}
}
function woodshed(){
  const x0=6,x1=30,y0=-56,y1=-40,hb=17,hf=12;
  fq('y',y0,x0,x1,0,hb,LOG[2]);
  F([[x1,y0,0],[x1,y1,0],[x1,y1,hf],[x1,y0,hb]],PLANK[2]);
  for(let y=y0+4;y<y1-1;y+=4)L([x1,y,.5],[x1,y,hb-(y-y0)/(y1-y0)*(hb-hf)-.5],GRAIN,1);
  blk(x0+1,y0+2,0,x1-1,y1-3,10,[LOG[0],END,BARKLOG[1]],1.6);
  for(let z=1.8,r=0;z<10;z+=3.4,r++)for(let x=x0+2.6+(r%2)*1.8;x<x1-1.5;x+=3.6){const [sx,sy]=P(x,y1-3,z);pplOval(sx,sy,1.5,1.3,END,RING,0,.8)}
  stick([x0,y1,0],[x0,y1,hf],1.6,LOG[1]);stick([x1,y1,0],[x1,y1,hf],1.6,LOG[1]);
  F([[x0-2,y0-2,hb+1],[x1+2,y0-2,hb+1],[x1+2,y1+3,hf-.6],[x0-2,y1+3,hf-.6]],BARK.top);
  F([[x0-2,y0-2,hb+2],[x1+2,y0-2,hb+2],[x1+2,y0+9,hb-1.6],[x0-2,y0+9,hb-1.6]],snow,S[2],1.2);
  F([[x0-2,y1+3,hf-.6],[x1+2,y1+3,hf-.6],[x1+2,y1+3,hf-2.6],[x0-2,y1+3,hf-2.6]],BARK.hi,ink,1.3);
}
function chopBlock(x,y){
  const [sx,sy]=drum(x,y,0,4,6,BARKLOG[1],END);
  pplOval(sx,sy,1.3,.8,RING);
  pplLine(sx+1,sy-1,sx+9,sy-9,ink,3.4);pplLine(sx+1,sy-1,sx+9,sy-9,'#c98a4b',1.7);
  pplPoly([sx-2.4,sy-2.6,sx+2.4,sy-.6,sx+1.6,sy+1.2,sx-2.6,sy+.2],IRON[0],ink,1);
  const [wx,wy]=P(x+7,y+4,0);
  pplPoly([wx-3,wy,wx+3,wy-1.6,wx+3.6,wy+.8,wx-2.4,wy+2],END,ink,1);pplPoly([wx-6,wy+2.6,wx-1,wy+1.4,wx-.6,wy+3.8,wx-5.6,wy+4.6],LOG[1],ink,1);
}
function sawbuck(x,y){
  for(const xx of [x,x+12]){stick([xx,y-4,0],[xx,y+4,11],1.2,LOG[2]);stick([xx,y+4,0],[xx,y-4,11],1.2,LOG[2])}
  cyl('x',x-4,y,8.8,20,2.4);
  const [sx,sy]=P(x+13,y+6,0);
  pplLine(sx-7,sy-12,sx+3,sy,ink,3);pplLine(sx-7,sy-12,sx+3,sy,'#c98a4b',1.4);
  pplLine(sx-6,sy-11,sx-6+7,sy-11+1,IRON[1],1.2);
}
function hungSaw(x,y0,y1,z){
  const a=P(x+.4,y0,z),b=P(x+.4,y1,z);
  c.beginPath();c.moveTo(a[0],a[1]);c.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+4,b[0],b[1]);
  c.strokeStyle=ink;c.lineWidth=4;c.stroke();c.strokeStyle=IRON[0];c.lineWidth=2.4;c.stroke();
  pplLine(a[0],a[1],a[0]+1.8,a[1]-3,'#c98a4b',2.2);pplLine(b[0],b[1],b[0]+1.8,b[1]-3,'#c98a4b',2.2);
}
function derrick(){
  const bx=42,by=10,h=58,tx=20,ty=15,tz=50,sw=Math.sin(elapsed*1.2)*1.6;
  L([bx,by,h],[64,18,0],ROPE,1);L([bx,by,h],[44,42,0],ROPE,1);
  stick([bx,by,0],[bx,by,h],2.4,LOG[1]);
  stick([bx,by,16],[tx,ty,tz],1.8,LOG[0]);
  L([bx,by,h-1],[tx,ty,tz+1],ROPE,1.1);
  const [px,py]=P(tx,ty,tz),[lx,ly]=P(tx+sw*.5,ty,26.4);
  pplLine(px,py,lx,ly,ROPE,1.1);pplOval(px,py+1.6,2,2,IRON[1],ink,0,1);
  pplLine(lx,ly,lx-3,ly+3.4,IRON[2],1.2);pplLine(lx,ly,lx+3,ly+3.4,IRON[2],1.2);
  cyl('x',tx-9+sw,ty,24,18,2.6);
  const [ax,ay]=P(bx,by,h);pplOval(ax,ay-.6,2.4,1.3,snow,ink,0,1);
}
function loggingCamp(post,f){
  const lv=post.level|0;
  if(post.forester)forester(-70,-14);
  if(post.nursery)nursery(post.saplings|0);
  if(lv>=1)woodshed();
  const [ym,top]=cabin(-46,-42,-10,-16,20,14,LOG,lv>=1?SHINGLE:BARK);
  door('y',-16,-38,-30,0,14);pane('y',-16,-24,-16,8,14);pane('x',-10,-25,-19,7,13);
  hungSaw(-10,-41,-29,14);
  lantern(-27,-15.4,18.5);
  pipe(-20,ym,top-1,9);
  sawbuck(-36,4);
  chopBlock(-14,18);
  if(post.sleds.length)kennels();
  logPile(f(0,PILE.length));
  if(lv>=2)derrick();
  signpost(6,48,0);
  stump(56,30,3.6);stump(-8,62,3.2);
}

// ---------------------------------------------------------------- hunting lodge
const PELT=[-3,6,-5,8.4,-4.6,4,-4,-2,-5.6,-6,-2,-5,0,-7.4,2,-5,5.6,-6,4,-2,4.6,4,5,8.4,3,6,0,7.6];
const LACE=[[-5,8.4,-5.5,6],[-4.6,4,-5.5,4],[-4,-2,-5.5,-2],[-5.6,-6,-5.5,-6],[0,-7.4,0,-6],[5.6,-6,5.5,-6],[4,-2,5.5,-2],[4.6,4,5.5,4],[5,8.4,5.5,6],[0,7.6,0,6]];
function pelt(s){
  c.save();c.scale(s,s);
  pplPoly(PELT,HIDE[0],ink,1.2);pplOval(0,0,2.6,4.6,HIDE[1]);
  c.restore();
}
function antlers(sx,sy){
  c.beginPath();
  for(const k of [-1,1]){
    c.moveTo(sx+k*1.4,sy);c.quadraticCurveTo(sx+k*7.5,sy-.5,sx+k*9,sy-8);
    c.moveTo(sx+k*4.6,sy-1.2);c.lineTo(sx+k*4.6,sy-5.6);c.moveTo(sx+k*7.4,sy-2.8);c.lineTo(sx+k*9.4,sy-5);
  }
  c.strokeStyle=ink;c.lineWidth=3;c.stroke();c.strokeStyle=BONE;c.lineWidth=1.5;c.stroke();
  pplOval(sx,sy+.6,2.2,2.6,BONE,ink,0,1);
}
function snowshoes(sx,sy){
  for(const [d,a] of [[-2,-.2],[2.4,.16]]){
    pplOval(sx+d,sy-7,2.8,6.6,'#c98a4b',ink,a,1.2);pplOval(sx+d,sy-7,1.6,5,'#e9d7b0',null,a);
    pplLine(sx+d-1.4,sy-7,sx+d+1.4,sy-7,GRAIN,.8);
  }
}
function raisedCache(){
  const x0=14,x1=28,y0=-54,y1=-40,h=22;
  for(const [x,y] of [[x0+1,y0+1],[x1-1,y0+1],[x0+1,y1-1],[x1-1,y1-1]]){stick([x,y,0],[x,y,h],2,LOG[1]);stick([x,y,7],[x,y,12],2.8,IRON[0])}
  stick([x0+1,y1-1,2],[x1-1,y1-1,h-2],1,LOG[2]);
  blk(x0-2,y0-2,h,x1+2,y1+2,h+2,PLANK,1.6);
  cabin(x0+1,y0+1,x1-1,y1-1,11,8,OLD,BARK,h+2);
  door('y',y1-1,x0+4,x0+10,h+2,h+10,PLANK[1]);
  for(const x of [x0+4,x0+10])stick([x,y1+9,0],[x,y1+1.6,h+2],1,LOG[0]);
  for(let z=4;z<h;z+=4.5){const t=z/(h+2),y=y1+9-t*7.4;L([x0+4,y,z],[x0+10,y,z],LOG[2],1.2)}
}
function smokehouse(){
  const x0=26,x1=38,y0=-20,y1=-8;
  const [ym,top]=cabin(x0,y0,x1,y1,12,7,PLANK,BARK);
  door('y',y1,x0+3,x0+8,0,9,BARKLOG[2]);
  const g=.55+.25*Math.sin(elapsed*5),[ex,ey]=P(x0+5.5,y1,0);
  const a=c.globalAlpha;c.globalAlpha=a*g;pplRect(ex-2.4,ey-1.6,4.8,1.4,.6,'#ff8a3d');c.globalAlpha=a;
  smoke((x0+x1)/2,ym,top,1.1,6);
}
function lookout(x,y){
  const b=7,t=5,h=40,r=t+3;
  stick([x-b,y-b,0],[x-t,y-t,h],1.8,LOG[2]);stick([x+b,y-b,0],[x+t,y-t,h],1.8,LOG[1]);stick([x-b,y+b,0],[x-t,y+t,h],1.8,LOG[1]);
  stick([x-b+.6,y+b,3],[x+t,y+t,h-3],1,LOG[2]);stick([x+b,y+b-.6,3],[x+t,y-t,h-3],1,LOG[2]);
  stick([x+b,y+b,0],[x+t,y+t,h],1.8,LOG[1]);
  for(let z=5;z<h;z+=5){const k=z/h,u=b-(b-t)*k;L([x-u+1.5,y+u,z],[x+u-1.5,y+u,z],LOG[2],1)}
  blk(x-t-2,y-t-2,h,x+t+2,y+t+2,h+2,PLANK,1.6);
  for(const [px,py] of [[x-t,y-t],[x+t,y-t],[x-t,y+t]])stick([px,py,h+2],[px,py,h+10],1,LOG[1]);
  stick([x-t,y-t,h+7],[x+t,y-t,h+7],.9,LOG[0]);stick([x-t,y-t,h+7],[x-t,y+t,h+7],.9,LOG[0]);
  stick([x+t,y+t,h+2],[x+t,y+t,h+10],1,LOG[1]);
  stick([x-t,y+t,h+7],[x+t,y+t,h+7],.9,LOG[0]);stick([x+t,y-t,h+7],[x+t,y+t,h+7],.9,LOG[0]);
  const ap=[x,y,h+17];
  F([[x-r,y-r,h+10],[x+r,y-r,h+10],ap],BARK.edge,ink,1.4);
  F([[x+r,y-r,h+10],[x+r,y+r,h+10],ap],BARK.top,ink,1.4);
  F([[x-r,y+r,h+10],[x+r,y+r,h+10],ap],BARK.hi,ink,1.4);
  F([[x+r*.45,y+r*.45,h+13.4],[x+r*.45,y-r*.45,h+13.4],ap],snow,S[2],1);
  F([[x-r*.45,y+r*.45,h+13.4],[x+r*.45,y+r*.45,h+13.4],ap],snow,S[2],1);
  stick([x,y,h+17],[x,y,h+25],.8,LOG[2]);
  const [fx,fy]=P(x,y,h+25),wv=k=>Math.sin(elapsed*7-k)*1.2;
  pplPoly([fx,fy,fx+5,fy+1+wv(1),fx+9,fy+2+wv(2),fx+4.6,fy+4+wv(1),fx,fy+4],'#c8553d',ink,1);
}
function hideFrames(n){
  const y=26;
  for(let i=0;i<3;i++){
    const x0=-32+i*14,x1=x0+11;
    stick([x0,y,0],[x0,y,17],1.3,LOG[1]);stick([x1,y,0],[x1,y,17],1.3,LOG[1]);
    stick([x0-1.4,y,15],[x1+1.4,y,15],1.2,LOG[0]);stick([x0-.8,y,3],[x1+.8,y,3],1.2,LOG[0]);
    if(i<n){
      onPlane('y',(x0+x1)/2,y,9);
      for(const [u,v,p,q] of LACE)pplLine(u*.95,v*.74,p,q,ROPE,.7);
      c.scale(.95,.74);pplPoly(PELT,HIDE[0],ink,1.3);pplOval(0,0,2.4,4.4,HIDE[1]);
      c.restore();
    }
    const [sx,sy]=P(x0,y,17);pplOval(sx,sy-.4,1.6,.9,snow);
  }
}
function meatRack(n){
  const xa=14,xb=40,y=12,h=24;
  stick([xa,y-5,0],[xa,y,h+2],1.5,LOG[2]);stick([xb,y-5,0],[xb,y,h+2],1.5,LOG[2]);
  stick([xa-2,y,h],[xb+2,y,h],1.6,LOG[0]);
  for(let i=0;i<n;i++){
    const [sx,sy]=P(xa+3.5+i*(xb-xa-7)/7,y,h);
    c.save();c.translate(sx,sy);c.rotate(Math.sin(elapsed*1.6+i*1.3)*.07);
    pplLine(0,0,0,3.4,ROPE,1);
    pplPoly([-2.4,3,2.4,3,3,8.6,1.2,12.6,-2,12.2,-3,8],MEAT[0],ink,1);
    pplLine(-1.8,5.6,2,6.4,MEAT[1],1.1);pplLine(-1.4,9.2,1.8,9.8,MEAT[1],.9);
    c.restore();
  }
  stick([xa,y+5,0],[xa,y,h+2],1.5,LOG[1]);stick([xb,y+5,0],[xb,y,h+2],1.5,LOG[1]);
  const [sx,sy]=P(xa,y,h+2);pplOval(sx+4,sy+2,5,1.2,snow);
}
function hidePile(n){
  if(!n)return;
  const [sx,sy]=P(20,36,0);
  pplOval(sx,sy,9,2.6,'#3b6da633');
  for(let i=0;i<n;i++)cgIcon(10,sx+(i%2?1:-1),sy-4-i*3.6,.56,(i%3-1)*.06);
}
function huntingLodge(post,f,cap){
  const lv=post.level|0;
  if(lv>=2)lookout(-72,-30);
  if(post.forester)forester(-70,-14);
  if(post.nursery)nursery(post.saplings|0);
  raisedCache();
  const [ym,top]=cabin(-44,-42,-14,-18,18,13,OLD,lv>=1?SHINGLE:BARK);
  door('y',-18,-35,-28,0,13);pane('x',-14,-36,-30,7,12);
  const [ax,ay]=P(-13.6,-30,20.5);antlers(ax,ay);
  onPlane('x',-13.6,-24,10);pelt(.8);c.restore();
  const [sx,sy]=P(-23,-16.6,0);snowshoes(sx,sy);
  lantern(-38,-17.4,16);
  pipe(-36,ym,top-1,8);
  if(lv>=1)smokehouse();
  if(post.sleds.length)kennels();
  hideFrames(f(10,3));
  meatRack(f(1,8));
  hidePile(Math.floor(Math.min(1,(post.stock[10]||0)/cap)*5));
  signpost(6,48,1);
  stump(56,30,3.6);stump(-8,62,3);
}
// ---------------------------------------------------------------- ice fishing hut
function fishShape(sx,sy,s,a=0){
  c.save();c.translate(sx,sy);c.rotate(a);c.scale(s,s);
  pplPoly([3.6,0,7,-2.6,7,2.6],'#5f97b3',ink,1);
  pplOval(0,0,4.6,2.2,'#8cc3da',ink,0,1);
  pplLine(-1.6,-.6,1.8,-.6,'#d7eef6',.8);pplOval(-2.8,-.5,.6,.6,ink);
  c.restore();
}
function iceHole(x,y){
  const [sx,sy]=P(x,y,0);
  pplOval(sx,sy,9,4.6,'#eaf6fb',S[2],0,1.2);pplOval(sx,sy+.6,6.4,3,'#1f5a7e',ink,0,1);pplOval(sx-1.4,sy,3.6,1.4,'#3a86ad');
  stick([x+7,y-4,0],[x+7,y-4,13],1,LOG[1]);
  const [fx,fy]=P(x+7,y-4,13),wv=Math.sin(elapsed*5+x)*.8;
  pplPoly([fx,fy,fx+6,fy+1.6+wv,fx,fy+3.6],'#f08a3e',ink,1);
}
function fishRack(n){
  const xa=12,xb=38,y=14,h=20;
  stick([xa,y-4,0],[xa,y,h+2],1.4,LOG[2]);stick([xb,y-4,0],[xb,y,h+2],1.4,LOG[2]);
  stick([xa-2,y,h],[xb+2,y,h],1.4,LOG[0]);
  for(let i=0;i<n;i++){
    const [sx,sy]=P(xa+3+i*(xb-xa-6)/7,y,h);
    pplLine(sx,sy,sx,sy+3,ROPE,.9);
    fishShape(sx,sy+8,.9,PI/2+Math.sin(elapsed*1.4+i)*.08);
  }
  stick([xa,y+4,0],[xa,y,h+2],1.4,LOG[1]);stick([xb,y+4,0],[xb,y,h+2],1.4,LOG[1]);
  const [sx,sy]=P(xa,y,h+2);pplOval(sx+5,sy+2,6,1.2,snow);
}
function fishBarrel(n){
  const [tx,ty]=drum(-30,30,0,6,10,BARKLOG[1],'#2d5770');
  pplLine(tx-7,ty+5,tx+7,ty+5,IRON[2],1.2);
  for(let i=0;i<Math.min(4,n);i++)fishShape(tx-4+i*2.6,ty-1-i%2*2,.62,-1.1+i*.7);
}
function iceHut(post,f){
  const lv=post.level|0;
  pplOval(30,26,58,20,'#cfe8f3',S[2],0,1.2);pplOval(26,24,40,13,'#c0e0ee');
  if(lv>=2)lookout(-72,-30);
  for(const y of [-40,-14])stick([-46,y,1],[-6,y,1],1.8,LOG[2]);
  const [ym,top]=cabin(-44,-40,-10,-14,17,12,PLANK,lv>=1?SHINGLE:BARK,3);
  door('y',-14,-36,-29,3,15);pane('x',-10,-33,-25,9,15);
  lantern(-30,-13.4,20);
  pipe(-22,ym,top-1,8);
  stick([-6,-6,0],[-1,-18,24],1.2,IRON[1]);
  if(post.sleds.length)kennels();
  fishRack(f(2,8));
  if(lv>=1)iceHole(52,6);
  iceHole(26,24);
  fishBarrel(f(2,4));
  signpost(6,48,2);
}
function outpost(post){
  const cap=Math.max(1,wildCap(post));
  const f=(k,n)=>{const v=post.stock[k]||0;return v>0?Math.min(n,Math.max(1,Math.ceil(v/cap*n))):0};
  c.save();c.lineCap='round';c.lineJoin='round';
  clearing();
  if(post.kind===wildDepot){
    c.save();c.translate(-10,-7);c.scale(.84,.84);storehouse();c.restore();
    kennels();
    for(let i=0;i<=post.level;i++){
      const x=-22+i*15;
      blk(x,38,0,x+13,51,12,PLANK,1.5);
      L([x,51,1],[x+13,51,11],OLD[2],1.5);
      L([x+13,51,1],[x,51,11],OLD[2],1.5);
    }
    lantern(-32,41,20);
  }else if(post.kind===1)huntingLodge(post,f,cap);
  else if(post.kind===wildHut)iceHut(post,f);
  else loggingCamp(post,f);
  c.restore();
}

// ---------------------------------------------------------------- freight sled
const TEAM=[
  {x:-1,far:1,coat:'#6f8394',dark:'#4e6174'},{x:35,far:1,coat:'#b9764c',dark:'#93583a'},
  {x:4,far:0,coat:'#c3ccd4',dark:'#98a5b0'},{x:40,far:0,coat:'#3f4a5a',dark:'#2c3542'},
  {x:74,far:0,coat:'#8a96a3',dark:'#5f6b78'}
];
const GANG=-11;
function dogLeg(u,by,a,col,mv){
  const fx=u+Math.sin(a)*4.6,fy=-.4-(mv?Math.max(0,Math.cos(a))*1.8:0);
  pplLine(u,by+2,fx,fy,ink,3.6);pplLine(u,by+2,fx,fy,col,2);pplOval(fx+.7,fy,1.6,1,FUR,ink,0,.8);
}
// Husky facing right with paws on y=0; returns the body line for harness attachment.
function husky(d,ph,mv){
  pplOval(1,.5,12,2.4,'#3b6da62e');
  const lie=!mv,by=lie?-6+Math.sin(elapsed*2.2+d.x)*.25:-11-Math.abs(Math.cos(ph))*1.8;
  const wag=Math.sin(lie?elapsed*4+d.x:ph*.5)*.25;
  if(lie)pplOval(-4,-2.4,4.6,2.6,d.dark,ink,0,1.2);
  else{dogLeg(-6,by,ph+PI,d.dark,mv);dogLeg(7,by,ph,d.dark,mv)}
  c.save();c.translate(-9,by-3);c.rotate(wag);
  c.beginPath();c.arc(-1,-1.4,3.4,PI*.2,PI*1.6);c.strokeStyle=ink;c.lineWidth=4.2;c.stroke();c.strokeStyle=d.coat;c.lineWidth=2.2;c.stroke();
  pplOval(1.2,-3.6,1.4,1.2,FUR);
  c.restore();
  pplOval(0,by,10,5,d.coat,ink,0,1.4);
  pplOval(1,by+2.2,6.6,2,FUR);pplOval(-1,by-2.6,6.6,1.8,d.dark);
  pplLine(6,by-4,7,by+3.6,STRAP,2);pplLine(-6,by-4.4,6,by-4.4,STRAP,1.6);
  if(lie){pplOval(8,-1,3.6,1.4,FUR,ink,0,1);pplOval(10.4,-.6,3.6,1.4,FUR,ink,0,1)}
  else{dogLeg(-5,by,ph,d.coat,mv);dogLeg(8,by,ph+PI,d.coat,mv)}
  const hy=by-(lie?5:7),nod=mv?Math.sin(ph)*.6:0;
  pplPoly([5,by-3,9,hy-2,13,hy+1,10,by+1],d.coat);
  pplOval(12,hy+nod,4.4,3.8,d.coat,ink,0,1.3);
  pplPoly([9.6,hy-2.6+nod,10.4,hy-7+nod,12.2,hy-3.2+nod],d.dark,ink,1);pplPoly([11.6,hy-3+nod,13,hy-7.2+nod,14.4,hy-2.6+nod],d.coat,ink,1);
  pplOval(12.6,hy+1.4+nod,3,1.6,FUR);
  pplOval(15.4,hy+1.2+nod,3,1.9,FUR,ink,0,1);pplOval(18,hy+.6+nod,.9,.8,ink);
  pplOval(12.6,hy-1+nod,.8,.8,ink);
  if(mv)pplOval(15.8,hy+3.4+nod+Math.sin(ph*2)*.3,.9,1.5,'#e7798a',ink,0,.6);
  return by;
}
function placeDog(d,i,mv){
  const s=d.far?.88:1,y=d.far?-4:0,ph=elapsed*14+i*1.7;
  c.save();c.translate(d.x,y);c.scale(s,s);const by=husky(d,ph,mv);c.restore();
  const hx=d.x-6*s,hy=y+(by-4.4)*s,cx=d.x+7*s,cy=y+(by-4)*s;
  pplLine(hx,hy,d.x-13,GANG,'#b04e35',1.1);
  if(d.x<70)pplLine(cx,cy,d.x+12,GANG,'#b04e35',1);
  if(mv&&!d.far)cgPuffs(d.x-7,-1,-1,2);
}
function load(s){
  const kinds=[];let total=0;
  for(let k=0;k<s.stock.length;k++)if(s.stock[k]>0){kinds.push(k);total+=s.stock[k]}
  if(!total){
    if(s.homebound)for(const r of [3.4,2.4])pplOval(-48,-14,r*1.6,r*.8,null,ROPE,0,1.2);
    return;
  }
  kinds.sort((a,b)=>s.stock[b]-s.stock[a]);
  const h=6+14*Math.min(1,total/20);
  pplRect(-74,-12-h,52,h+1,5,'#6f7f60',ink,1.4);
  pplRect(-71,-10-h,30,2.4,1.2,'#8b9b78');
  for(const x of [-62,-46,-32])pplLine(x,-11.6,x+2,-12-h,ROPE,1.3);
  pplLine(-73,-12-h*.45,-23,-12-h*.55,ROPE,1.2);
  pplOval(-50,-12-h,18,1.6,snow);
  for(let j=0;j<Math.min(2,kinds.length);j++)cgIcon(kinds[j],-38-j*20,-16-h,.62,j?-.08:.06);
}
function musher(mv){
  const T=elapsed,bob=mv?Math.sin(T*11)*.6:Math.sin(T*2.4)*.3,fl=k=>mv?Math.sin(T*12-k)*1.6:0;
  c.save();c.translate(-80,-4+bob);
  pplLine(-1,-14,-3,-1,ink,5.6);pplLine(3,-14,4,-1,ink,5.6);
  pplLine(-1,-14,-3,-1,'#3d4b63',4);pplLine(3,-14,4,-1,'#3d4b63',4);
  pplOval(-2.4,-.6,3.6,2,'#6a4330',ink,0,1.1);pplOval(5,-.6,3.6,2,'#6a4330',ink,0,1.1);
  pplPoly([-1,-33,-8,-32+fl(1),-12,-34+fl(2),-8,-29+fl(1),-1,-29],'#3f8f85',ink,1.1);
  pplRect(-6,-31,13,19,6,'#c9573b',ink,1.4);
  pplRect(-6.4,-15,13.8,3.4,1.7,'#f1e4cf',ink,1);
  pplLine(3,-26,9,-21.6,ink,5.2);pplLine(3,-26,9,-21.6,'#c9573b',3.6);
  pplOval(9.6,-21.4,2.4,2.2,'#e0a23a',ink,0,1);
  pplOval(1.6,-36,6.4,6.4,'#c9573b',ink,0,1.4);
  pplOval(3.6,-36,5,5,'#f1e4cf',ink,0,1.1);
  pplOval(4.6,-36,3.4,3.7,'#f2c49b');
  pplOval(6,-36.8,.8,1,ink);pplOval(5,-34.6,1.2,.7,'rgba(230,120,120,.55)');
  pplRect(1,-33.4,8,3,1.5,'#3f8f85',ink,1);
  c.restore();
}
function sledLantern(){
  const g=night()*(.85+Math.sin(elapsed*6.3)*.1);
  pplLine(-22,-12,-19,-25,ink,2.6);pplLine(-22,-12,-19,-25,'#9a5a3d',1.2);
  pplLine(-19,-25,-16,-25,'#36414d',1.2);pplLine(-16,-25,-16,-23,'#36414d',1);
  if(g>.02){const a=c.globalAlpha;c.globalAlpha=a*.3*g;pplOval(-16,-19,9,8,'#ffc65a');c.globalAlpha=a}
  pplRect(-18.2,-23,4.4,5.4,1.2,g>.02?GLOW:'#9fb0bd',ink,1);
}
function freightSled(s){
  const mv=!!s.moving,shake=mv?Math.sin(elapsed*9)*.4:0;
  c.save();if(s.face<0)c.scale(-1,1);c.lineCap='round';c.lineJoin='round';
  oval(-6,2,84,6,'#3b6da62e');
  if(mv){cgPuffs(-78,-1,-1,3);cgPuffs(-24,-1,-1,2)}
  for(let i=0;i<2;i++)placeDog(TEAM[i],i,mv);
  pplLine(-15,-10.6,68,GANG,ink,2.8);pplLine(-15,-10.6,68,GANG,'#b04e35',1.4);
  c.save();c.translate(0,shake);
  for(const [dx,dy,col] of [[3,-3,'#7a8a9c'],[0,0,'#c3ccd6']]){
    for(let x=-74;x<-22;x+=10){pplLine(x+dx,dy-1,x+dx,dy-9,ink,2.8);pplLine(x+dx,dy-1,x+dx,dy-9,'#9a5a3d',1.2)}
    c.beginPath();c.moveTo(-90+dx,dy-1);c.lineTo(-24+dx,dy-1);c.quadraticCurveTo(-13+dx,dy-1,-15+dx,dy-12);
    c.strokeStyle=ink;c.lineWidth=3.6;c.stroke();c.strokeStyle=col;c.lineWidth=1.6;c.stroke();
  }
  poly([-79,-9,-20,-9,-17,-12,-76,-12],cgWOOD[0],ink);
  box(-79,-9.6,60,3,cgWOOD[1],1,ink);
  load(s);
  sledLantern();
  pplLine(-76,-17,-22,-17,ink,2.6);pplLine(-76,-17,-22,-17,'#9a5a3d',1.2);
  c.beginPath();c.moveTo(-76,-10);c.quadraticCurveTo(-76,-20,-70.6,-25.4);c.strokeStyle=ink;c.lineWidth=3.6;c.stroke();c.strokeStyle='#9a5a3d';c.lineWidth=1.8;c.stroke();
  musher(mv);
  c.restore();
  for(let i=2;i<TEAM.length;i++)placeDog(TEAM[i],i,mv);
  c.restore();
}

// ---------------------------------------------------------------- picker stills
const SAMPLES=[
  {kind:0,level:2,stock:[16],nursery:true,saplings:7,forester:false,sleds:[]},
  {kind:1,level:1,stock:[0,9,0,0,0,0,0,0,0,0,10],sleds:[]},
  {kind:wildDepot,level:3,stock:[]},
  {kind:wildHut,level:1,stock:[0,0,24],sleds:[]}
];
function preview(kind){still=true;try{outpost(SAMPLES[kind])}finally{still=false}}
return {outpost,sled:freightSled,preview};
})();

function wildPicture(kind){return picture('wild'+kind,()=>wildSprites.preview(kind),214,204,144)}
function paintOutpost(post){wildSprites.outpost(post)}
function paintFreightSled(sled){wildSprites.sled(sled)}
