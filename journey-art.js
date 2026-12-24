// Journey cutscene art: a husky sled team crossing the snow toward the chosen settlement.
// drawJourney(canvas,progress,destination) paints one frame; progress 0..1 spans ~2.7 s.
(()=>{
const TAU=Math.PI*2,ink='#243749',far='#3a5266',warm='#ffd77a';
const looks={
  frost:{sky:['#86bcd8','#cfe5ee','#ffe8c8'],sun:'#fff3d2',glow:'255,214,150',back:'#b9d3e1',range:'#94b6ca',mid:'#c5dfea',tree:'#7fa6bb'},
  iron:{sky:['#5f7fab','#b4a9c2','#f7c7a3'],sun:'#ffe2bc',glow:'255,172,122',back:'#a3b1c9',range:'#6f84a3',mid:'#adbfd0',tree:'#6f8aa3'},
  slate:{sky:['#8ca6b8','#c3d2db','#eef1ec'],sun:'#f7f7ec',glow:'238,242,232',back:'#b3c3cd',range:'#7d8f9c',mid:'#b9c9d2',tree:'#82999f'}
};
const dogs=[
  {x:188,far:1,coat:'#6f8394',dark:'#53677a',band:'#c8553d'},
  {x:264,far:1,coat:'#b9764c',dark:'#93583a',band:'#3f8f85'},
  {x:172,coat:'#3f4a5a',dark:'#2c3542',band:'#e0a23a'},
  {x:248,coat:'#c3ccd4',dark:'#98a5b0',band:'#c8553d'},
  {x:324,coat:'#59626f',dark:'#3d4551',band:'#e0a23a'}
];
let g,W,H,S,T,glow;
const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
const mod=(a,n)=>(a%n+n)%n;
function paint(color,edge,lw){g.fillStyle=color;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=lw;g.stroke()}}
function poly(p,color,edge,lw){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();paint(color,edge,lw)}
function oval(x,y,a,b,color,edge,lw){g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);paint(color,edge,lw)}
function rect(x,y,w,h,r,color,edge,lw){g.beginPath();g.roundRect(x,y,w,h,r);paint(color,edge,lw)}
function seg(x,y,u,v,color,lw){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=lw;g.stroke()}
function beam(x,y,u,v,color,lw){seg(x,y,u,v,ink,lw+1.6);seg(x,y,u,v,color,lw)}
function halo(x,y,r,rgb,a){
  const gr=g.createRadialGradient(x,y,0,x,y,r);
  gr.addColorStop(0,`rgba(${rgb},${a})`);gr.addColorStop(1,`rgba(${rgb},0)`);
  g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
}
function pine(x,y,h,col,edge,lw){
  const w=h*.4;
  if(edge)rect(x-w*.1,y-h*.16,w*.2,h*.18,1,'#794941',edge,lw);
  for(let i=0;i<3;i++){
    const ty=y-h*(.12+.27*i),tw=w*(1-.24*i),th=h*(.46-.04*i);
    poly([x,ty-th,x+tw,ty,x-tw,ty],col,edge,lw);
    poly([x,ty-th,x+tw*.46,ty-th*.52,x+tw*.16,ty-th*.44,x-tw*.12,ty-th*.58,x-tw*.46,ty-th*.5],'rgba(250,254,255,.9)');
  }
}

function sky(L,hz){
  const gr=g.createLinearGradient(0,0,0,hz);
  gr.addColorStop(0,L.sky[0]);gr.addColorStop(.62,L.sky[1]);gr.addColorStop(1,L.sky[2]);
  g.fillStyle=gr;g.fillRect(0,0,W,hz+2);
  const sx=W*.24,sy=hz-S*.16;
  halo(sx,sy,S*.5,L.glow,.5);
  oval(sx,sy,S*.042,S*.042,L.sun);
  for(let i=0;i<4;i++){
    const span=W*1.5,s=S*(.05+.04*rnd(i+9)),x=mod(rnd(i)*span-T*S*.03,span)-W*.25,y=H*(.06+.13*rnd(i+4));
    g.fillStyle='rgba(255,255,255,.5)';g.beginPath();
    g.ellipse(x,y,s,s*.42,0,0,TAU);g.ellipse(x-s*.7,y+s*.12,s*.6,s*.3,0,0,TAU);
    g.ellipse(x+s*.7,y+s*.1,s*.7,s*.32,0,0,TAU);g.ellipse(x+s*.1,y-s*.22,s*.5,s*.38,0,0,TAU);g.fill();
  }
}
function range(off,base,height,step,seed,color,shade){
  const j0=Math.floor(off/step)-1,j1=Math.ceil((off+W)/step)+1,peaks=[];
  const valley=j=>base-height*.2*rnd(j*3+seed);
  g.beginPath();g.moveTo(-4,base+2);
  for(let j=j0;j<=j1;j++){
    const x=j*step-off,vy=valley(j),px=x+step*(.35+.3*rnd(j*7+seed)),py=base-height*(.45+.55*rnd(j*11+seed));
    g.lineTo(x,vy);g.lineTo(px,py);
    peaks.push([x,vy,px,py,x+step,valley(j+1),.26+.1*rnd(j+seed)]);
  }
  g.lineTo(W+4,base+2);g.closePath();paint(color);
  for(const [lx,ly,px,py,rx,ry,f] of peaks){
    poly([px,py,rx,ry,px+(rx-px)*.25,base],shade);
    const ax=px+(lx-px)*f,ay=py+(ly-py)*f,bx=px+(rx-px)*f,by=py+(ry-py)*f,d=(by-py)*.3;
    poly([px,py,bx,by,bx+(ax-bx)*.33,by+(ay-by)*.33-d*.2,bx+(ax-bx)*.55,by+(ay-by)*.55+d*.5,bx+(ax-bx)*.78,by+(ay-by)*.78-d*.1,ax,ay],'#f1f8fc');
  }
}
function hills(L,hz,off){
  const y=x=>hz-S*(.035+.022*Math.sin((x+off)/S*2.1+1)+.014*Math.sin((x+off)/S*5.3));
  g.beginPath();g.moveTo(0,hz+2);
  for(let i=0;i<=40;i++){const x=W*i/40;g.lineTo(x,y(x))}
  g.lineTo(W,hz+2);g.closePath();paint(L.mid);
  const sp=S*.03;
  for(let j=Math.floor(off/sp)-1;j<=Math.ceil((off+W)/sp)+1;j++){
    if(rnd(j+77)<.45)continue;
    const x=j*sp-off+rnd(j)*sp*.6;
    pine(x,y(x)+S*.008,S*(.022+.02*rnd(j+5)),L.tree);
  }
}
function field(hz,gy){
  const gr=g.createLinearGradient(0,hz,0,H);
  gr.addColorStop(0,'#dfecf3');gr.addColorStop(.35,'#f2f9fc');gr.addColorStop(1,'#ffffff');
  g.fillStyle=gr;g.fillRect(0,hz,W,H-hz);
  g.fillStyle='rgba(128,168,200,.16)';
  for(let i=0;i<14;i++){
    const d=((i+.5)/14)**1.6,y=hz+(H-hz)*d,f=(y-hz)/(gy-hz),w=S*.16*(.25+d),span=W+w*2;
    g.beginPath();g.ellipse(mod(rnd(i)*span-T*S*.55*f,span)-w,y,w,S*.004*(1+d*3),0,0,TAU);g.fill();
  }
}
function groves(L,y,off){
  const sp=S*.1,lw=S*.0018;
  for(let j=Math.floor(off/sp)-1;j<=Math.ceil((off+W)/sp)+1;j++){
    if(rnd(j+31)<.45)continue;
    const x=j*sp-off+rnd(j+2)*sp*.5,n=1+Math.floor(rnd(j+8)*3);
    oval(x+S*.01,y+S*.004,S*(.022+.012*n),S*.008,'rgba(120,160,195,.2)');
    for(let k=0;k<n;k++)pine(x+(k-n/2)*S*.016,y+(k%2)*S*.004,S*(.04+.03*rnd(j*5+k)),'#1f6d7d',ink,lw);
  }
}
function trail(nx,ny,fx,fy){
  const cx=(nx+fx)/2+W*.06,cy=ny+(fy-ny)*.65,l=[],r=[];
  for(let i=0;i<=24;i++){
    const t=i/24,u=1-t,x=u*u*nx+2*u*t*cx+t*t*fx,y=u*u*ny+2*u*t*cy+t*t*fy;
    const tx=2*u*(cx-nx)+2*t*(fx-cx),ty=2*u*(cy-ny)+2*t*(fy-cy),m=Math.hypot(tx,ty)||1,w=S*(.05*u+.004*t);
    l.push(x-ty/m*w,y+tx/m*w*.35);r.push(x+ty/m*w,y-tx/m*w*.35);
  }
  g.beginPath();g.moveTo(l[0],l[1]);
  for(let i=2;i<l.length;i+=2)g.lineTo(l[i],l[i+1]);
  for(let i=r.length-2;i>=0;i-=2)g.lineTo(r[i],r[i+1]);
  g.closePath();paint('rgba(130,170,202,.2)');
}

function smoke(x,y,seed){
  for(let i=0;i<4;i++){
    const a=mod(T*.45+i/4+seed*.37,1);
    oval(x+a*12+Math.sin(a*6+seed)*2,y-a*26-2,1.8+a*4.5,1.8+a*4.5,`rgba(240,244,248,${.6*(1-a)})`);
  }
}
function cabin(x,y,w,h,wall,lw,seed){
  rect(x+w*.2,y-h-w*.34,w*.13,w*.3,.8,'#7a6a63',far,lw*.8);
  rect(x-w/2,y-h,w,h,1.2,wall,far,lw);
  for(let ly=y-h+4;ly<y-1;ly+=4)seg(x-w/2+1.5,ly,x+w/2-1.5,ly,'rgba(50,25,15,.28)',.8);
  rect(x-w*.34,y-h*.6,w*.2,h*.6,1,'#5e3a2a',far,lw*.7);
  halo(x+w*.2,y-h*.5,w*.42,'255,200,110',.35*glow);
  rect(x+w*.08,y-h*.68,w*.24,h*.34,1,warm,far,lw*.7);
  poly([x-w/2-3,y-h+1.5,x,y-h-w*.45,x+w/2+3,y-h+1.5],'#f6fbff',far,lw);
  seg(x-w/2-2,y-h+1.5,x+w/2+2,y-h+1.5,'#a9c6d8',1.4);
  smoke(x+w*.265,y-h-w*.36,seed);
}
function frostpost(lw){
  halo(0,-18,95,'255,190,110',.3*glow);
  oval(0,3,138,13,'#eef7fb');
  pine(-124,5,46,'#1f6d7d',far,lw);pine(-106,7,34,'#1f6d7d',far,lw);pine(118,6,42,'#1f6d7d',far,lw);pine(134,4,30,'#1f6d7d',far,lw);
  cabin(-60,-6,30,18,'#9b5e40',lw,1);cabin(-6,-7,56,28,'#a8674a',lw,2);cabin(48,-6,28,17,'#8d5137',lw,3);
  for(let x=-98;x<=98;x+=7){
    if(Math.abs(x)<12)continue;
    const h=12+rnd(x)*3;
    poly([x-3.4,3,x-3.4,-h,x,-h-4,x+3.4,-h,x+3.4,3],'#9a5d3f',far,lw*.8);
  }
  rect(-9,-11,18,14,1,'#5a3a2a',far,lw);
  beam(-11,3,-11,-20,'#8d5137',2.4);beam(11,3,11,-20,'#8d5137',2.4);beam(-14,-19,14,-19,'#8d5137',2.4);
  halo(0,-14,9,'255,200,110',.6*glow);oval(0,-14,1.8,1.8,warm);
  beam(76,3,78,-40,'#8d5137',2);beam(90,3,88,-40,'#8d5137',2);beam(77,-14,89,-28,'#8d5137',1.4);
  rect(71,-45,24,5,1,'#9a5d3f',far,lw);rect(74,-56,18,11,1,'#a8674a',far,lw);
  poly([71,-55,83,-63,95,-55],'#f6fbff',far,lw);
  beam(83,-62,83,-86,'#6a4330',1.4);
  const f=k=>Math.sin(T*9-k)*1.8;
  poly([83,-86,91,-85+f(1),99,-86+f(2),99,-78+f(2),91,-77+f(1),83,-78],'#c8553d',far,lw*.8);
}
function ironpeak(lw){
  poly([-142,4,-112,-40,-86,-58,-60,-106,-40,-94,-18,-150,6,-118,26,-132,56,-80,82,-68,112,-30,142,4],'#5d7189',far,lw);
  poly([-18,-150,-6,4,-60,4,-40,-94],'#6d829b');poly([26,-132,40,4,6,-118],'#6d829b');
  poly([-34,-118,-18,-150,-2,-127,-8,-121,-14,-129,-21,-115,-28,-124],'#f4f9fc');
  poly([15,-117,26,-132,40,-108,32,-111,27,-103,21,-113],'#f4f9fc');
  poly([-70,-91,-60,-106,-48,-99,-54,-95,-60,-99,-64,-89],'#f4f9fc');
  oval(0,3,142,12,'#eef7fb');
  pine(-126,5,34,'#1f6d7d',far,lw);pine(132,5,40,'#1f6d7d',far,lw);
  g.beginPath();g.moveTo(-54,1);g.lineTo(-54,-13);g.arc(-40,-13,14,Math.PI,0);g.lineTo(-26,1);g.closePath();paint('#1d2734',far,lw);
  beam(-52,1,-52,-18,'#8d5137',2.4);beam(-28,1,-28,-18,'#8d5137',2.4);beam(-56,-19,-24,-19,'#8d5137',2.4);
  halo(-22,-13,10,'255,200,110',.7*glow);oval(-22,-13,2,2,warm,far,lw*.6);
  seg(-40,2,64,2,'#5a4636',1.3);
  for(let x=-36;x<64;x+=7)seg(x,.5,x+2,3.5,'#5a4636',1.1);
  rect(-18,-9,17,8,1.5,'#6d7883',far,lw);oval(-13,-9.5,3,2,'#3d4752');oval(-7,-10,3.2,2.2,'#4b5662');
  oval(-14,0,2,2,ink);oval(-5,0,2,2,ink);
  seg(44,-60,-27,-18,'#3d4b5a',.8);
  beam(28,2,44,-58,'#8d5137',2);beam(60,2,44,-58,'#8d5137',2);beam(44,2,44,-58,'#794941',1.6);
  beam(32,-16,56,-16,'#8d5137',1.5);beam(37,-36,51,-36,'#8d5137',1.5);
  g.beginPath();g.arc(44,-60,8,0,TAU);paint('#a76a3e',far,lw);
  for(let i=0;i<3;i++){const a=T*3+i*Math.PI/3;seg(44-Math.cos(a)*7,-60-Math.sin(a)*7,44+Math.cos(a)*7,-60+Math.sin(a)*7,far,1)}
  oval(44,-60,2,2,far);
  cabin(-96,0,26,16,'#8d5137',lw,1);cabin(88,0,30,18,'#9b5e40',lw,2);cabin(116,1,22,14,'#a8674a',lw,3);
}
function slatefall(lw){
  poly([-142,4,-120,-50,-82,-94,-30,-118,20,-112,62,-80,98,-46,142,4],'#8ea3b2',far,lw);
  poly([-82,-94,-30,-118,20,-112,30,-104,8,-101,-14,-108,-36,-102,-58,-92],'#f4f9fc');
  const benches=[[-12,-100,42],[-36,-78,66],[-60,-54,90],[-84,-28,114]];
  poly([30,-102,40,-98,40,4,30,4],'#5f707d',far,lw);
  for(const [x,y,w] of benches){
    rect(x,y,w,24,1.5,'#6e7f8c',far,lw);
    seg(x+3,y+10,x+w-3,y+10,'#5a6a77',1);seg(x+3,y+17,x+w-3,y+17,'#5a6a77',1);
    for(let k=1;k<w/14;k++)seg(x+k*14,y+3,x+k*14-2,y+23,'rgba(70,85,98,.5)',.8);
    rect(x-1,y-1,w+2,3.5,1.5,'#f3f8fb');
  }
  oval(0,3,142,12,'#eef7fb');
  pine(-134,5,36,'#1f6d7d',far,lw);pine(136,5,30,'#1f6d7d',far,lw);
  rect(86,-6,28,7,1,'#66798a',far,lw);rect(88,-12,24,6,1,'#738696',far,lw);rect(91,-18,18,6,1,'#66798a',far,lw);rect(91,-19.5,18,2.5,1,'#f3f8fb');
  beam(70,3,70,-82,'#8d5137',2.2);beam(70,-28,12,-88,'#8d5137',2);
  seg(70,-82,12,-88,'#3d4b5a',.8);
  const hx=12+Math.sin(T*1.7)*4;
  seg(12,-88,hx,-50,'#3d4b5a',.8);
  rect(hx-10,-50,20,5,1,'#5d6d79',far,lw);
  cabin(-104,1,26,16,'#8d5137',lw,1);cabin(-74,2,22,14,'#a8674a',lw,2);cabin(118,1,26,16,'#9b5e40',lw,3);
}

function leg(x,y,a,b,color,sock){
  const kx=x+Math.sin(a)*9,ky=y+Math.cos(a)*9,px=kx+Math.sin(b)*9,py=ky+Math.cos(b)*9;
  seg(x,y,kx,ky,ink,6.6);seg(kx,ky,px,py,ink,5.2);
  seg(x,y,kx,ky,color,4.6);seg(kx,ky,px,py,sock,3.4);
  oval(px+1,py,2.8,1.8,sock,ink,1.2);
}
function husky(d,ph){
  const lift=Math.max(0,Math.sin(ph))*3.2,by=-21-lift,tilt=Math.cos(ph)*.07;
  const legs=(side,color,sock)=>{
    const o=side*.5,h=ph+o+Math.PI*.9,f=ph+o;
    leg(-13,by+4-13*tilt,Math.sin(h)*.75,Math.sin(h)*.75+.55*(.5+.5*Math.cos(h)),color,sock);
    leg(13,by+3+13*tilt,Math.sin(f)*.85,Math.sin(f)*.85-.6*(.5+.5*Math.cos(f)),color,sock);
  };
  g.save();g.translate(0,by);g.rotate(tilt);
  const wag=Math.sin(ph*.5)*2;
  g.beginPath();g.moveTo(-16,-5);g.bezierCurveTo(-25,-8,-26,-17,-18,-16+wag);
  g.strokeStyle=ink;g.lineWidth=6;g.stroke();g.strokeStyle=d.coat;g.lineWidth=4.2;g.stroke();
  oval(-18,-16+wag,2,1.8,'#ffffff');
  g.restore();
  legs(1,d.dark,'#cfd8e0');
  g.save();g.translate(0,by);g.rotate(tilt);
  g.beginPath();g.ellipse(0,0,19.5,10.5,0,0,TAU);g.fillStyle=d.coat;g.fill();
  g.save();g.clip();oval(2,7,18,6.5,'#ffffff');oval(-3,-7,14,4.5,d.dark);g.restore();
  g.strokeStyle=ink;g.lineWidth=1.6;g.stroke();
  seg(10,-9,12,9,d.band,3.2);seg(-9,-10,10,-10,d.band,2.6);oval(-7,-11,1.6,1.6,'#e9d7b0',ink,.8);
  g.restore();
  legs(0,d.coat,'#ffffff');
  g.save();g.translate(20,by-8);g.rotate(-tilt*1.5+Math.sin(ph)*.05);g.scale(1.12,1.12);
  oval(-3,3,8,8,d.coat,ink,1.5);
  poly([0,-6,2,-17,7,-7],d.dark,ink,1.4);
  poly([4,-6,8,-18,12,-6],d.coat,ink,1.4);poly([6.5,-8,8,-14,9.8,-8],'#e9a0a4');
  oval(6,-2,9.5,8,d.coat,ink,1.5);
  oval(8,1.5,6.5,4.8,'#ffffff');oval(6.5,-6.2,1.7,1.2,'#ffffff');
  oval(15,6+Math.sin(ph*2)*.8,2.2,3,'#e7798a',ink,1);
  oval(14,1.5,6.5,4,'#ffffff',ink,1.4);
  oval(19.6,.4,1.9,1.5,ink);
  oval(9,-3.4,1.6,1.9,ink);oval(9.5,-4.1,.6,.6,'#ffffff');
  oval(6.5,2,2,1.2,'rgba(240,140,150,.5)');
  g.restore();
  return by;
}
function sled(){
  const runner=(dx,dy,color)=>{
    g.beginPath();g.moveTo(-6+dx,-4+dy);g.lineTo(120+dx,-4+dy);g.quadraticCurveTo(142+dx,-4+dy,138+dx,-24+dy);
    g.strokeStyle=ink;g.lineWidth=4.2;g.stroke();g.strokeStyle=color;g.lineWidth=2.4;g.stroke();
  };
  runner(6,-5,'#6a4330');
  for(const x of [44,72,100,124])beam(x,-5,x,-15,'#a76a3e',1.8);
  rect(34,-18,94,5,2,'#be7950',ink,1.6);
  rect(46,-40,60,23,8,'#4d8a92',ink,1.6);rect(52,-37,40,6,3,'#6aa5aa');
  seg(62,-40,65,-17,'#e9d7b0',1.6);seg(86,-40,89,-17,'#e9d7b0',1.6);
  rect(100,-33,22,16,2,'#c58a52',ink,1.6);seg(102,-25,120,-25,'#8d5137',1.2);
  beam(124,-17,128,-36,'#794941',1.4);
  halo(129,-31,16,'255,200,110',.45);
  rect(126.5,-34,5,6,1.5,warm,ink,1.2);
  runner(0,0,'#8d5137');
}
function rider(bob){
  g.save();g.translate(16,-6+bob);
  const w=k=>Math.sin(T*11-k)*2.2;
  poly([0,-39,-12,-38+w(1),-24,-40+w(2),-31,-36+w(3),-23,-33+w(2),-11,-33+w(1),0,-34],'#3f8f85',ink,1.4);
  beam(-2,-18,-3,-1,'#3d4b63',5);beam(5,-18,7,-1,'#3d4b63',5);
  oval(-2,-.5,4.6,2.6,'#6a4330',ink,1.3);oval(8,-.5,4.6,2.6,'#6a4330',ink,1.3);
  rect(-8,-40,17,27,7,'#c9573b',ink,1.6);
  seg(-6,-20,8,-20,'#8d3c2b',1.6);rect(-8.5,-16,18,3.5,1.7,'#f1e4cf',ink,1.1);
  oval(3,-47,8.2,8.2,'#c9573b',ink,1.6);oval(0,-55.5,2.6,2.6,'#f1e4cf',ink,1.1);
  oval(5.2,-47,6.3,6.3,'#f1e4cf',ink,1.2);
  oval(6.6,-47,4.4,4.7,'#f2c49b');
  oval(8.6,-48,.9,1.1,ink);oval(7,-45.8,1.4,.9,'rgba(230,120,120,.55)');
  rect(2,-44.6,9.5,3.8,1.9,'#3f8f85',ink,1);
  g.restore();
}
function rig(bob){
  rider(bob);
  g.beginPath();g.moveTo(38,-15);g.quadraticCurveTo(35,-30,28,-40);
  g.strokeStyle=ink;g.lineWidth=4.2;g.stroke();g.strokeStyle='#a76a3e';g.lineWidth=2.4;g.stroke();
  beam(18,-33+bob,26,-38+bob,'#c9573b',4.4);
  oval(27.5,-39+bob,3.3,2.9,'#e0a23a',ink,1.2);
}
function team(x0,gy,sc){
  const sledBob=-Math.abs(Math.sin(T*5.5))*1.2,riderBob=Math.sin(T*TAU*1.6)*1.1;
  g.save();g.translate(x0,gy);g.scale(sc,sc);g.lineCap='round';g.lineJoin='round';
  seg(-x0/sc,1,4,1,'rgba(110,150,185,.35)',1.4);seg(-x0/sc,5,8,5,'rgba(110,150,185,.35)',1.4);
  oval(66,1,74,5,'rgba(90,130,170,.22)');
  const phs=dogs.map((d,i)=>T*TAU*3+i*1.3);
  for(let i=0;i<dogs.length;i++){
    const d=dogs[i],s=d.far?.9:1,lift=Math.max(0,Math.sin(phs[i]));
    oval(d.x+2,(d.far?-10:4)+1,18*s*(1-lift*.2),3.4*s,'rgba(90,130,170,.22)');
  }
  g.save();g.translate(0,sledBob);g.rotate(Math.sin(T*7)*.012);
  sled();rig(riderBob);
  g.restore();
  const body=[];
  const dog=i=>{
    const d=dogs[i],s=d.far?.9:1,y=d.far?-10:4;
    g.save();g.translate(d.x,y);g.scale(s,s);body[i]=husky(d,phs[i]);g.restore();
    return [d.x-7*s,y+(body[i]-11)*s];
  };
  const rings=[dog(0),dog(1)];
  g.beginPath();g.moveTo(138,-17+sledBob);g.lineTo(158,-20);g.lineTo(234,-20);g.lineTo(304,-21);
  g.strokeStyle='#b04e35';g.lineWidth=1.8;g.stroke();
  seg(rings[0][0],rings[0][1],dogs[0].x-26,-20,'#b04e35',1.3);seg(rings[1][0],rings[1][1],dogs[1].x-26,-20,'#b04e35',1.3);
  for(const i of [2,3,4]){
    const [rx,ry]=dog(i);
    if(i<4)seg(rx,ry,dogs[i].x-22,-20,'#b04e35',1.3);
    else seg(rx,ry,304,-21,'#b04e35',1.6);
  }
  g.restore();
}
function spray(x0,gy,sc){
  const emit=dogs.map(d=>[d.x-14,d.far?-11:3,6]);emit.push([-4,-1,10]);
  const life=.5,grav=S*1.1;
  for(let e=0;e<emit.length;e++){
    const [lx,ly,n]=emit[e],ex=x0+lx*sc,ey=gy+ly*sc;
    for(let k=0;k<n;k++){
      const born=k/n*life+e*.07,cycle=Math.floor((T-born)/life),age=T-born-cycle*life,a=age/life,seed=e*97+k*13+cycle*7;
      const vx=-S*(.3+.25*rnd(seed)),vy=S*(.1+.14*rnd(seed+1)),r=sc*(1.1+1.8*rnd(seed+2))*(1-a*.5);
      const x=ex+vx*age,y=Math.min(ey,ey-(vy*age-.5*grav*age*age));
      oval(x,y,r,r,`rgba(255,255,255,${.95*(1-a)})`,`rgba(120,160,195,${.5*(1-a)})`,sc*.6);
    }
  }
}
function drifts(off){
  const sp=S*.45;
  for(let j=Math.floor(off/sp)-1;j<=Math.ceil((off+W)/sp)+1;j++){
    const x=j*sp-off+rnd(j)*sp*.5,y=H*(.9+.05*rnd(j+3)),rx=sp*(.32+.2*rnd(j+4)),ry=S*(.026+.02*rnd(j+5));
    oval(x,y-ry*.18,rx,ry,'rgba(150,190,215,.32)');
    oval(x,y+ry*.08,rx*.98,ry,'#ffffff');
    if(rnd(j+6)>.55){
      const b=y-ry*.9;
      seg(x-rx*.2,b+ry*.3,x-rx*.24,b-ry*1.4,'#6a4330',S*.003);seg(x-rx*.23,b-ry*.6,x-rx*.36,b-ry*1.2,'#6a4330',S*.002);
      seg(x-rx*.1,b+ry*.3,x-rx*.04,b-ry*.9,'#6a4330',S*.0025);
    }
  }
}
function snowfall(){
  g.fillStyle='rgba(255,255,255,.85)';g.beginPath();
  for(let i=0;i<46;i++){
    const d=rnd(i+101),r=S*.0018*(1+2*d);
    const x=mod(rnd(i)*W-T*S*(.08+.3*d)+Math.sin(T*1.4+i)*S*.01,W+r*2)-r;
    const y=mod(rnd(i+57)*H+T*S*(.05+.07*d),H+r*2)-r;
    g.moveTo(x+r,y);g.arc(x,y,r,0,TAU);
  }
  g.fill();
}

globalThis.drawJourney=function(canvas,progress,destination){
  g=canvas.getContext('2d');W=canvas.width;H=canvas.height;
  if(!W||!H)return;
  const p=Math.min(1,Math.max(0,+progress||0)),key=/iron|pinewatch|gorge|whitecap/i.test(destination)?'iron':/slate|reed lake|breakwater/i.test(destination)?'slate':'frost',L=looks[key];
  S=Math.min(W,H);T=p*2.7;glow=.55+.45*p;
  const hz=H*.5,gy=H*.7,travel=T*S*.55;
  g.save();
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  g.shadowColor='transparent';g.shadowBlur=0;g.setLineDash([]);g.lineCap='round';g.lineJoin='round';
  sky(L,hz);
  const mtn=Math.min(H*.2,S*.35);
  range(travel*.015,hz,mtn*.8,S*.16,3,L.back,'rgba(60,85,115,.08)');
  range(travel*.03,hz,mtn*.62,S*.22,17,L.range,'rgba(40,60,90,.14)');
  hills(L,hz,travel*.12);
  field(hz,gy);
  const sc=Math.min(W*.9/372,H*.26/110),x0=(W-372*sc)/2+(p-.5)*W*.06;
  const sx=W*(H>W?.66:.74)-p*W*.05,k=Math.min(W*(.0015+.0006*p),H*(.0011+.0005*p));
  trail(x0+300*sc,gy+3*sc,sx,hz+S*.008);
  g.save();g.translate(sx,hz+S*.01);g.scale(k,k);
  const lw=1.4;
  if(key==='iron')ironpeak(lw);else if(key==='slate')slatefall(lw);else frostpost(lw);
  g.restore();
  groves(L,hz+(gy-hz)*.3,travel*.3);
  team(x0,gy,sc);
  spray(x0,gy,sc);
  drifts(travel*1.8);
  snowfall();
  const v=g.createRadialGradient(W/2,H*.55,S*.3,W/2,H*.55,Math.max(W,H)*.78);
  v.addColorStop(0,'rgba(20,40,70,0)');v.addColorStop(1,'rgba(20,40,70,.14)');
  g.fillStyle=v;g.fillRect(0,0,W,H);
  g.restore();
};
})();
