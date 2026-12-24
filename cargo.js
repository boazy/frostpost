// Frostpost cargo art: customers with their purchases, stock piles and industry upgrades.
// Every sprite draws at its projected origin (y=0 on the ground) and faces right in local space.

const cgWOOD=['#f0bb7f','#d08c55','#9d5d3c'],cgOLD=['#c27f53','#9a5a3d','#70402f'];
const cgSTONE=['#c3ccd6','#9daab8','#7a8a9c'],cgRED=['#d0584a','#a8463c','#7f3229'],cgROOF='#a4644a',cgROPE='#7a6a55';

function cgIcon(k,x,y,s,a=0){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);item(k,1);c.restore()}
// Brick-stacked heap: each row holds one icon fewer and sits half an icon in.
function cgHeap(k,n,x0,x1,y,s,rows=9){
  const step=26*s*.8,cx=(x0+x1)/2;
  let r=0;
  for(let m=Math.floor((x1-x0-26*s)/step)+1;n>0&&m>0&&r<rows;r++,m--)
    for(let i=0;i<m&&n>0;i++,n--)cgIcon(k,cx+(i-(m-1)/2)*step,y-r*10*s,s,((i+r)%3-1)*.06);
  return r;
}
function cgPuffs(x,y,dir,n=3){
  for(let i=0;i<n;i++){const t=(elapsed*2.2+i/n)%1;oval(x+dir*t*12,y-t*3,1.5+t*3,1+t*1.6,`rgba(248,254,255,${.9*(1-t)})`)}
}

// ---------------------------------------------------------------- customers
function cgWalker(role,x,y,mv,k,tool,ph){
  const kid=role===10;
  place(x,y,actor,role,1,mv&&!tool,tool,ph);
  if(k!=null)cgIcon(k,x+(kid?6:8),y-(kid?12:16),kid?.44:.6);
}
function cgSled(x0,len,k,n,big,mv){
  const x1=x0+len,d=big?9:6;
  if(mv)cgPuffs(x0-2,-1,-1);
  for(const [dx,dy,col] of [[3,-3,'#7a8a9c'],[0,0,'#c3ccd6']]){
    for(let x=x0+3;x<x1;x+=big?9:8){line(x+dx,dy-1,x+dx,dy-d,ink,2.8);line(x+dx,dy-1,x+dx,dy-d,'#9a5a3d',1.2)}
    c.beginPath();c.moveTo(x0+dx,dy-1);c.lineTo(x1+dx,dy-1);c.quadraticCurveTo(x1+dx+7,dy-1,x1+dx+5,dy-d-2);
    c.strokeStyle=ink;c.lineWidth=3.6;c.stroke();c.strokeStyle=col;c.lineWidth=1.6;c.stroke();
  }
  poly([x0-1,-d-1,x1+1,-d-1,x1+4,-d-4,x0+2,-d-4],cgWOOD[0],ink);
  box(x0-1,-d-1.5,len+2,3,cgWOOD[1],1,ink);
  let from=x0+2;
  if(big){
    line(x0+1,-d-2,x0-4,-d-20,ink,3.4);line(x0+1,-d-2,x0-4,-d-20,'#9a5a3d',1.8);
    line(x0-5,-d-20,x0-1,-d-21,ink,3.4);
    box(x0+2,-d-14,8,11,'#a56537',3,ink);line(x0+2,-d-11,x0+10,-d-11,ink,1.2);line(x0+2,-d-6,x0+10,-d-6,ink,1.2);
    oval(x0+6,-d-14.5,3.6,1.4,'#f8feff');
    from=x0+11;
  }
  if(k!=null){
    const top=-d-6-(cgHeap(k,n,from,x1,-d-6,.52)-1)*5.2-4,mid=(from+x1)/2;
    c.beginPath();c.moveTo(from+1,-d-2);c.lineTo(mid,top);c.lineTo(x1-1,-d-2);c.strokeStyle=cgROPE;c.lineWidth=1.3;c.stroke();
  }else if(big){
    c.beginPath();c.ellipse((from+x1)/2,-d-3,(x1-from)/2,9,0,Math.PI,0);fill('#6f7f60',ink);
    for(const t of [.3,.7]){const x=from+(x1-from)*t;line(x,-d-3,x,-d-11,cgROPE,1.4)}
    oval((from+x1)/2,-d-11,(x1-from)*.3,1.6,'#f8feff');
  }else box(x0+4,-d-7,11,4,'#6f7f60',2,ink);
}
function cgDog(x,y,mv){
  const T=elapsed*13,s=mv?Math.sin(T):0,h=mv?-Math.abs(Math.cos(T))*1.4:Math.sin(elapsed*2.4)*.3;
  const leg=(u,v,col)=>{line(u,-7+h,v,0,ink,3.4);line(u,-7+h,v,0,col,1.8)};
  c.save();c.translate(x,y);
  oval(2,1,13,3.4,'#3b6da63d');
  leg(-5,-5+s*3,'#5e6b78');leg(5,5-s*3,'#5e6b78');
  c.beginPath();c.arc(-9,-14+h,3.4,Math.PI*.2,Math.PI*1.6);c.strokeStyle=ink;c.lineWidth=4.2;c.stroke();c.strokeStyle='#eef4f7';c.lineWidth=2.2;c.stroke();
  oval(0,-10+h,9,4.8,'#7b8a99',ink);oval(1,-8.3+h,6,2.2,'#eef4f7');
  line(4.5,-14+h,5.5,-6.5+h,'#c8463c',2.2);
  poly([7,-17+h,8.5,-22+h,10.8,-17+h],'#7b8a99',ink);
  oval(10,-15+h,4.2,3.6,'#7b8a99',ink);oval(13.4,-13.6+h,2.8,1.9,'#eef4f7',ink);
  oval(16,-14+h,1,1,ink);oval(10.8,-15.8+h,.8,.8,ink);
  leg(-4,-4-s*3,'#8c9aa8');leg(6,6+s*3,'#8c9aa8');
  c.restore();
}
function drawBuyer(b){
  const mv=!!b.moving,k=b.cargo>=0?b.cargo:null;
  const tool=b.serving?'serve':null,ph=b.serving?b.serving/.62:0;
  const lead=b.role===10&&b.type!=='Traveler'?8:b.role,mate=lead===8?9:8;
  c.save();c.scale(b.face<0?-1:1,1);c.lineCap='round';c.lineJoin='round';
  if(b.type==='Family'){
    cgWalker(mate,-22,-4,mv,k,null,0);
    cgWalker(lead,0,0,mv,k,tool,ph);
    cgWalker(10,-10,4,mv,k,null,0);
  }else if(b.type==='Sled merchant'){
    place(0,-5,cgSled,-44,28,k,b.order===50?7:4,false,mv);
    c.beginPath();c.moveTo(-11,-13);c.quadraticCurveTo(-6,-8,-2,-15);c.strokeStyle=cgROPE;c.lineWidth=1.4;c.stroke();
    cgWalker(lead,0,0,mv,null,tool,ph);
  }else if(b.type==='Caravan'){
    place(0,-7,cgSled,-44,48,k,8,true,mv);
    c.beginPath();c.moveTo(8,-15);c.lineTo(15,-17);c.strokeStyle=cgROPE;c.lineWidth=1.4;c.stroke();
    cgDog(22,-7,mv);
    cgWalker(lead,0,0,mv,null,tool,ph);
    cgWalker(mate,-26,3,mv,k,null,0);
  }else cgWalker(lead,0,0,mv,k,tool,ph);
  c.restore();
}

// ---------------------------------------------------------------- stock piles
// Twenty slots in five layers; each layer fills its back row before its front row.
const cgSlots=[[3,3],[3,2],[2,2],[2,1],[1,1]].flatMap(([back,front],l)=>
  [[back,3,-8],[front,-3,-4]].flatMap(([n,dx,dy])=>Array.from({length:n},(_,i)=>[(i-(n-1)/2)*15+dx,dy-l*6.2])));
function drawPile(k,count,limit){
  if(!(count>0))return;
  const n=limit>20?Math.min(20,Math.ceil(count/limit*20)):Math.min(20,count);
  oval(0,0,27,6,'#3b6da633');
  poly([-26,0,20,0,26,-6,-20,-6],cgOLD[0],ink);line(-22,-3,22,-3,cgOLD[2],1);
  for(let i=0;i<n;i++)cgIcon(k,cgSlots[i][0],cgSlots[i][1],.62,((i*7)%5-2)*.035);
}

// ---------------------------------------------------------------- industry upgrades
// Additions stand in the front aprons (beyond +x and +y of the building) so drawing them last never hides them behind walls.
function cgP(x,y,z=0){return [(x-y)*.866,(x+y)*.5-z]}
function cgF(pts,col,edge=ink){poly(pts.flatMap(p=>cgP(...p)),col,edge)}
function cgL(p,q,col=ink,w=2){const a=cgP(...p),b=cgP(...q);line(a[0],a[1],b[0],b[1],col,w)}
function cgStick(p,q,w,col){cgL(p,q,ink,w+2);cgL(p,q,col,w)}
function cgBlk(x0,y0,z0,x1,y1,z1,pal){
  cgF([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],pal[1]);
  cgF([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],pal[2]);
  cgF([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],pal[0]);
}
function cgLamp(x,y,z){
  const [u,v]=cgP(x,y,z);
  oval(u,v,7,6,`rgba(255,210,122,${.28+.08*Math.sin(elapsed*7+x)})`);
  box(u-2,v-3,4,6,'#ffd27a',1,ink);line(u-2.5,v-3.5,u+2.5,v-3.5,ink,2);
}
function cgSmoke(x,y,z){
  for(let i=0;i<4;i++){const t=(elapsed*.35+i/4)%1,[u,v]=cgP(x,y,z+t*18);oval(u+Math.sin(t*5+i)*3,v,2+t*4,1.6+t*3,`rgba(228,236,243,${.8*(1-t)})`)}
}
function cgFence(x0,x1,y,pal){
  for(let x=x0;x<=x1;x+=9.5)cgBlk(x-1,y-1,0,x+1,y+1,11,pal);
  for(const z of [4,8.5])cgStick([x0,y+1,z],[x1,y+1,z],1.6,pal[1]);
  cgL([x0,y+1,10],[x1,y+1,10],'#f8feff',2);
  cgStick([x1+4,y,0],[x1+4,y,22],1.8,pal[2]);cgStick([x1+4,y,21],[x1+4,y+5,21],1.2,pal[2]);
  cgLamp(x1+4,y+5,17);
}
function cgShed(x0,y0,x1,y1,pal){
  const h=13,r=6;
  cgF([[x0,y1,0],[x1,y1,0],[x1,y1,h],[x0,y1,h]],'#4a2f2a');
  for(let z=2.5,row=0;z<h-1;z+=3.6,row++)for(let x=x0+3+row%2*2;x<x1-2;x+=4){const [u,v]=cgP(x,y1,z);oval(u,v,2.2,2.2,'#e8b27a',ink);oval(u,v,.7,.7,'#b8744a')}
  for(const x of [x0,(x0+x1)/2,x1-2])cgBlk(x,y1-2,0,x+2,y1,h,pal);
  cgF([[x1,y0,0],[x1,y1,0],[x1,y1,h],[x1,y0,h+r]],pal[2]);
  for(let y=y0+3;y<y1;y+=3)cgL([x1,y,0],[x1,y,h+r*(y1-y)/(y1-y0)],'#5e3428',1);
  cgF([[x0-2,y0-1,h+r+.6],[x1+2,y0-1,h+r+.6],[x1+2,y1+3,h-1.5],[x0-2,y1+3,h-1.5]],cgROOF);
  for(let t=.3;t<1;t+=.25)cgL([x0-2,y0-1+(y1-y0+4)*t,h+r+.6-(r+2.1)*t],[x1+2,y0-1+(y1-y0+4)*t,h+r+.6-(r+2.1)*t],'#6e3f31',1);
  cgF([[x0-2,y0-1,h+r+1],[x1+2,y0-1,h+r+1],[x1+2,y0+5,h+r-2],[x0-2,y0+5,h+r-2]],'#f8feff');
}
function cgAnnex(x0,y0,x1,y1,pal){
  const h=17,r=6,ym=(y0+y1)/2;
  cgBlk(x0,y0,0,x1,y1,4,cgSTONE);
  cgBlk(x0,y0,4,x1,y1,h,pal);
  for(let x=x0+3;x<x1;x+=3)cgL([x,y1,4],[x,y1,h],'#9d5d3c',1);
  cgF([[x0+3,y1,4],[x0+7,y1,4],[x0+7,y1,13],[x0+3,y1,13]],'#4a2f2a');
  cgF([[x1,ym-2,8],[x1,ym+2,8],[x1,ym+2,12],[x1,ym-2,12]],'#ffd27a');
  cgF([[x1,y0,h],[x1,y1,h],[x1,ym,h+r]],pal[2]);
  cgF([[x0-2,y0-2,h],[x1+2,y0-2,h],[x1+2,ym,h+r],[x0-2,ym,h+r]],cgROOF);
  cgBlk(x1-4,y0+2,h+2,x1-2,y0+4,h+12,['#77879a','#516173','#38434f']);cgSmoke(x1-3,y0+3,h+13);
  cgF([[x0-2,ym,h+r],[x1+2,ym,h+r],[x1+2,y1+2,h],[x0-2,y1+2,h]],cgROOF);
  for(let t=.33;t<1;t+=.33)cgL([x0-2,ym+(y1+2-ym)*t,h+r*(1-t)],[x1+2,ym+(y1+2-ym)*t,h+r*(1-t)],'#6e3f31',1);
  cgF([[x0-2,ym,h+r+.6],[x1+2,ym,h+r+.6],[x1+2,ym+3,h+r-1.5],[x0-2,ym+3,h+r-1.5]],'#f8feff');
}
function cgTower(x0,y0,pal){
  const x1=x0+8,y1=y0+8,cx=x0+4,cy=y0+4;
  for(const [x,y] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1]])cgStick([x,y,0],[x,y,44],1.6,pal[2]);
  cgL([x0,y1,4],[x1,y1,32],pal[2],1.2);cgL([x1,y1,4],[x0,y1,32],pal[2],1.2);
  cgL([x1,y0,4],[x1,y1,32],pal[2],1.2);cgL([x1,y1,4],[x1,y0,32],pal[2],1.2);
  cgBlk(x0-1,y0-1,32,x1+1,y1+1,35,pal);
  cgStick([x0-1,y1+1,39],[x1+1,y1+1,39],1.2,pal[1]);cgStick([x1+1,y0-1,39],[x1+1,y1+1,39],1.2,pal[1]);
  cgF([[x0-2,y1+2,44],[x1+2,y1+2,44],[cx,cy,54]],cgROOF);
  cgF([[x1+2,y0-2,44],[x1+2,y1+2,44],[cx,cy,54]],'#6e3f31');
  cgStick([cx,cy,54],[cx,cy,64],1,'#36414d');
  const [u,v]=cgP(cx,cy,64),w=Math.sin(elapsed*4)*2;
  c.beginPath();c.moveTo(u,v);c.quadraticCurveTo(u+6,v+w,u+13,v+2-w);c.lineTo(u,v+5);fill('#c8463c',ink,1.5);
}
function cgBay(pal){
  cgBlk(44,-26,0,54,4,6,pal);
  for(let y=-22;y<4;y+=4)cgL([44,y,6],[54,y,6],'#7a4531',1);
  for(let y=-31;y<=8;y+=5)cgL([57,y,0],[69,y,0],'#825238',3);
  for(const x of [60,66]){cgL([x,-32,0],[x,8,0],ink,3.4);cgL([x,-32,.6],[x,8,.6],'#a3b6bf',1.4)}
  cgBlk(57,-35,0,69,-32,5,cgRED);
  cgBlk(46,-8,6,51,-3,11,cgWOOD);cgBlk(46.5,-2,6,50.5,2,9,cgWOOD);
  cgBlk(47,-21,6,49,-19,44,pal);
  cgStick([48,-20,32],[57,-20,42],1.2,pal[2]);cgStick([48,-20,42],[64,-20,42],2,pal[1]);
  const p=cgP(63,-20,42);
  c.save();c.translate(p[0],p[1]);c.rotate(Math.sin(elapsed*1.3)*.05);c.translate(-p[0],-p[1]);
  cgL([63,-20,42],[63,-20,26],cgROPE,1.3);cgBlk(61,-22,20,65,-18,26,cgWOOD);
  c.restore();
}
function industryTrim(kind,level,rail){
  const n=Math.max(0,Math.min(4,level|0));
  if(!n&&!rail)return;
  const pal=kind==='depot'?cgOLD:cgWOOD;
  c.save();if(kind==='depot')c.scale(.8,.8);c.lineCap='round';c.lineJoin='round';
  if(n>3)cgTower(-66,20,cgOLD);
  if(n>1)cgShed(-52,34,-28,46,pal);
  if(n>0)cgFence(-46,-8,54,cgOLD);
  if(rail)cgBay(cgOLD);
  if(n>2)cgAnnex(46,14,58,28,pal);
  c.restore();
}
