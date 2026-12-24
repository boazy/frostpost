// Ruins: the abandoned landmarks at the end of the alpine and lake trails, drawn with the shared projection, camera and art.
// ruins.js owns the rules; visitRuins returns the same {player,step,interact,tap,draw} contract as visitTrail.
// Static structures are cached per progress stage; fire, water, smoke, people and labels are drawn live.
const ruinsArt=(()=>{
const K=iso,TAU=Math.PI*2,DENSITY=2;
const STONE=['#d3dbe2','#a9b4c0','#7a8795'],GRIT=['#b5aaa4','#8c817b','#665d59'],OLD=['#b39270','#8f6e50','#6b503b'];
const DARK=['#8f6f58','#6c5242','#4d3a30'],ROOF=['#8a98a6','#6d7b89','#515d6a'],BRICK=['#cf8b70','#a9654f','#7e4838'];
const IRON=['#a9b6c2','#7d8a99','#566272'],RED=['#d76a52','#b5503e','#8c3a2e'],WHITE=['#f6f3ea','#dcd8cc','#b8b4a8'];
const ICE=['#eaf7fc','#c6e4f1','#9fcbe0'],CANVAS=['#f6eedb','#e5d9bf','#cbbd9f'],PLANK=['#f0c48c','#d7a06a','#b47a4c'];
const COAL=['#5d5e66','#43444b','#2c2d33'],BRASS=['#f2cf72','#cf9f3e','#9a6f25'];
const AMBER='#f2a33a',GLASS='#8fd3f0',TRODDEN='#dbe5eb',WATER=['#2c6a8e','#3d84aa','#7cc0dc'];
const ROLES=[0,1,2,6,7,8];

// ---------------------------------------------------------------- primitives (local world units, z up)
const X=(x,y)=>(x-y)*K,Y=(x,y,z=0)=>(x+y)/2-z;
function path(p){c.beginPath();for(let i=0;i<p.length;i+=3){const u=(p[i]-p[i+1])*K,v=(p[i]+p[i+1])/2-p[i+2];if(i)c.lineTo(u,v);else c.moveTo(u,v)}c.closePath()}
function face(p,col,edge=ink,w=1.3){path(p);fill(col,edge,w)}
function blk(x0,y0,z0,x1,y1,z1,pal,top=pal[0],w=1.3){
  face([x1,y0,z0,x1,y1,z0,x1,y1,z1,x1,y0,z1],pal[2],ink,w);
  face([x0,y1,z0,x1,y1,z0,x1,y1,z1,x0,y1,z1],pal[1],ink,w);
  face([x0,y0,z1,x1,y0,z1,x1,y1,z1,x0,y1,z1],top,ink,w);
}
function bar(x0,y0,z0,x1,y1,z1,col,w){const a=X(x0,y0),b=Y(x0,y0,z0),u=X(x1,y1),v=Y(x1,y1,z1);line(a,b,u,v,ink,w+2);line(a,b,u,v,col,w)}
// Ridge along x; `cut` is the share of the near slope still roofed, the rest shows bare rafters.
function gable(x0,y0,x1,y1,z,h,pal,end,cut=1){
  const m=(y0+y1)/2,xc=x0+(x1-x0)*cut;
  face([x0,y0,z,x1,y0,z,x1,m,z+h,x0,m,z+h],pal[0]);
  face([x1,y0,z,x1,y1,z,x1,m,z+h],end);
  for(let x=xc+7;x<x1;x+=11)bar(x,y1,z,x,m,z+h,'#6b503b',2);
  if(cut<=0)return;
  face([x0,y1,z,xc,y1,z,xc,m,z+h,x0,m,z+h],pal[1]);
  face([x0,m+(y1-m)*.3,z+h*.7,xc,m+(y1-m)*.3,z+h*.7,xc,m,z+h,x0,m,z+h],snow,null);
}
function gableY(x0,y0,x1,y1,z,h,pal,end){
  const m=(x0+x1)/2;
  face([x0,y0,z,x0,y1,z,m,y1,z+h,m,y0,z+h],pal[0]);
  face([x1,y0,z,x1,y1,z,m,y1,z+h,m,y0,z+h],pal[1]);
  face([x0,y1,z,x1,y1,z,m,y1,z+h],end);
  face([m+(x1-m)*.35,y0,z+h*.65,m+(x1-m)*.35,y1,z+h*.65,m,y1,z+h,m,y0,z+h],snow,null);
}
function cyl(x,y,r,z0,z1,side,top){
  const u=X(x,y),v0=Y(x,y,z0),v1=Y(x,y,z1),rx=r*1.2247,ry=r*.7071;
  c.beginPath();c.moveTo(u-rx,v1);c.lineTo(u-rx,v0);c.ellipse(u,v0,rx,ry,0,Math.PI,0,true);c.lineTo(u+rx,v1);c.closePath();fill(side,ink,1.3);
  c.beginPath();c.moveTo(u+rx*.35,v1+ry*.9);c.lineTo(u+rx*.35,v0+ry*.9);c.strokeStyle='#00000018';c.lineWidth=rx*.55;c.stroke();
  if(top)oval(u,v1,rx,ry,top,ink);
}
function dome(x,y,r,z,col){const u=X(x,y),v=Y(x,y,z);c.beginPath();c.ellipse(u,v,r*1.2247,r*1.05,0,Math.PI,TAU);c.closePath();fill(col,ink,1.3)}
// Ring in a vertical plane: axis 'x' keeps x fixed, 'y' keeps y fixed.
function ring(axis,x,y,z,R,col,w){
  c.beginPath();
  for(let i=0;i<=16;i++){const a=i/16*TAU,p=axis==='x'?[x,y+R*Math.cos(a)]:[x+R*Math.cos(a),y],u=X(p[0],p[1]),v=Y(p[0],p[1],z+R*Math.sin(a));if(i)c.lineTo(u,v);else c.moveTo(u,v)}
  c.strokeStyle=ink;c.lineWidth=w+2;c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function drift(x,y,a,b){const u=X(x,y),v=Y(x,y);oval(u,v,a,b,'#d4e5ef');oval(u,v-2,a*.92,b*.8,snow)}
function rock(x,y,s,pal=STONE){
  const u=X(x,y),v=Y(x,y);
  poly([u-s,v,u-s*.85,v-s*.7,u-s*.3,v-s*1.1,u+s*.45,v-s,u+s,v-s*.4,u+s,v,u+s*.3,v+s*.3,u-s*.5,v+s*.28],pal[1],ink);
  poly([u+s*.45,v-s,u+s,v-s*.4,u+s,v,u+s*.3,v+s*.3,u+s*.1,v-s*.4],pal[2]);
  poly([u-s*.7,v-s*.85,u-s*.3,v-s*1.1,u+s*.45,v-s,u+s*.15,v-s*.75,u-s*.3,v-s*.8],snow);
}
function crate(x,y,z,s,pal=PLANK){blk(x-s,y-s,z,x+s,y+s,z+s*1.6,pal);bar(x-s,y+s,z+s*.8,x+s,y+s,z+s*.8,pal[2],1.2)}
function glint(x,y,z,col,size=3){const u=X(x,y),v=Y(x,y,z);poly([u,v-size*2,u+size*.6,v-size*.6,u+size*2,v,u+size*.6,v+size*.6,u,v+size*2,u-size*.6,v+size*.6,u-size*2,v,u-size*.6,v-size*.6],col,ink)}
function icicles(x0,y0,x1,y1,z,n){for(let i=0;i<n;i++){const t=(i+.5)/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,u=X(x,y),v=Y(x,y,z);poly([u-2,v,u+2,v,u,v+5+i%3*3],'#e4f6fd','#7fb3cd')}}
function sack(x,y,z,col){const u=X(x,y),v=Y(x,y,z);oval(u,v-6,8,9,col,ink);line(u-4,v-14,u+4,v-14,ink,2)}
function rnd(n){const h=Math.sin(n*12.9898)*43758.5453;return h-Math.floor(h)}

// ---------------------------------------------------------------- structures: f is progress 0..1, loot marks unclaimed salvage
const PAINT=[
  // Hollowpine Sawmill
  [(f,loot)=>{
    blk(-120,-95,0,-25,-25,16,STONE);blk(-120,-95,16,-25,-25,66,OLD);
    face([-25,-80,26,-25,-60,26,-25,-60,50,-25,-80,50],'#3a2c26');
    gable(-122,-97,-23,-23,66,30,ROOF,OLD[1],.55);
    ring('x',-14,-60,40,30,'#8f6e50',5);for(let a=0;a<4;a++){const q=a/4*Math.PI;bar(-14,-60-30*Math.cos(q),40-30*Math.sin(q),-14,-60+30*Math.cos(q),40+30*Math.sin(q),'#8f6e50',2.5)}
    icicles(-14,-90,-14,-30,40,6);
    ring('y',-60,-20,24,22,'#c9d3dc',4);for(let a=0;a<12;a++){const q=a/12*TAU;glint(-60+25*Math.cos(q),-20,24+25*Math.sin(q),'#e7eef3',1.2)}
    if(f<1){c.globalAlpha=.75*(1-f);blk(-86,-24,0,-34,-14,50,ICE);c.globalAlpha=1}
    for(let i=0;i<Math.round(f*3);i++)ring('y',10+i*7,-30,14,12,'#dfe6ec',2.5);
    if(loot)crate(30,-6,0,12,IRON);
  },(f,loot)=>{
    blk(-110,-80,0,-30,0,46,DARK);blk(-110,-80,46,-30,0,82,OLD);
    face([-30,-56,52,-30,-28,52,-30,-28,76,-30,-56,76],'#33261f');
    for(let i=0;i<4;i++)bar(-30,-50+i*6,56+i%2*4,-12,-50+i*6,56+i%2*4,PLANK[1],3);
    gable(-112,-82,-28,2,82,26,ROOF,OLD[1],.8);
    face([-30,-84,0,-30,-80,0,-24,-80,40,-26,-84,44],'#00000022',null);
    const posts=Math.round(f*4);for(let i=0;i<posts;i++)bar(-100+i*22,10,0,-100+i*22,4,46,PLANK[1],4);
    if(posts<4)for(let i=0;i<4-posts;i++){const u=X(-100+(posts+i)*22,8),v=Y(-100+(posts+i)*22,8);line(u-4,v-1,u+4,v+1,'#c0433a',2)}
    if(loot){blk(10,-28,0,46,-4,14,PLANK);bar(16,-4,7,40,-4,7,'#7a4b33',1.5);blk(14,-26,14,42,-8,24,PLANK)}
  },f=>{
    blk(-120,-60,0,-50,-10,40,OLD);gable(-122,-62,-48,-8,40,20,ROOF,OLD[1],.3);
    const beams=6-Math.round(f*5);
    for(let i=0;i<beams;i++){const a=rnd(i+3)*30-15;bar(-70+i*6,-30+a,i*6+4,-10+i*4,20-a,i*4,i%2?OLD[1]:DARK[1],6)}
    for(let i=0;i<6-beams;i++)bar(10,40+i*7,i*2,70,40+i*7,i*2,OLD[1],5);
    drift(-40,10,30,10);
  }],
  // Skyglass Observatory
  [(f,loot)=>{
    cyl(-60,-60,48,0,70,'#c3ccd4','#9aa6b3');
    for(let z=14;z<70;z+=18)bar(-60+34,-60+34,z,-60+28,-60+40,z,'#a9b4c0',1);
    dome(-60,-60,50,70,'#e9eef2');
    face([-75,-12,70,-60,-12,70,-60,-12,124,-75,-12,118],'#2b3c4d',ink);
    bar(-66,-20,98,-30,10,136,'#8b98a6',8);bar(-30,10,136,-24,16,140,BRASS[1],9);
    if(f<1){c.globalAlpha=1-f;for(let i=0;i<5;i++){const u=X(-60,-60)+(rnd(i)*2-1)*40,v=Y(-60,-60,100+rnd(i+9)*20);oval(u,v,14,7,'#f4fbff','#a9cfe2')}c.globalAlpha=1}
    if(loot){crate(14,-8,0,12);for(let i=0;i<3;i++)glint(8+i*6,4,20,GLASS,3)}
  },(f,loot)=>{
    blk(-100,-70,0,-30,-20,40,STONE);gableY(-102,-72,-28,-18,40,22,ROOF,STONE[1]);
    blk(-50,-66,40,-38,-54,86,BRICK);
    for(const y of [-58,-36])face([-30,y,14,-30,y+10,14,-30,y+10,28,-30,y,28],f<1?'#dff1fa':'#ffd27a',ink);
    blk(-30,-28,0,-26,-20,30,DARK);
    if(loot)for(let i=0;i<4;i++){bar(0+i*6,-6,4,0+i*6,14,4,'#f3e6c6',6);oval(X(i*6,14),Y(i*6,14,4),3,3,'#d6c39d',ink)}
  },f=>{
    cyl(-50,-40,30,0,30,'#c3ccd4');dome(-50,-40,32,30,'#e9eef2');
    face([-22,-48,0,-22,-34,0,-22,-34,26,-22,-48,26],'#3a2c26');
    const h=1-f;if(h>0){const u=X(-24,-30),v=Y(-24,-30);c.beginPath();c.ellipse(u,v,56,24+30*h,0,Math.PI,TAU);c.closePath();fill(snow,'#a9cfe2',1.3);oval(u,v,56,10,'#e3eff6')}
    for(let i=0;i<Math.round(f*4);i++)drift(20+i*12,24+i*4,10,4);
  }],
  // Cinderfall Colliery
  [(f,loot)=>{
    const u=X(-70,-70),v=Y(-70,-70);
    poly([u-110,v+40,u-90,v-60,u-40,v-110,u+30,v-100,u+90,v-50,u+110,v+40],GRIT[1],ink);
    poly([u-90,v-60,u-40,v-110,u+30,v-100,u+20,v-80,u-40,v-86,u-70,v-50],snow);
    poly([u+30,v-100,u+90,v-50,u+110,v+40,u+60,v+40,u+50,v-40],GRIT[2]);
    box(u-26,v-46,52,56,'#1f1a18',6,ink);
    line(u-30,v+10,u-30,v-50,ink,8);line(u-30,v+10,u-30,v-50,OLD[1],5);line(u+30,v+10,u+30,v-50,ink,8);line(u+30,v+10,u+30,v-50,OLD[1],5);
    line(u-38,v-50,u+38,v-50,ink,9);line(u-38,v-50,u+38,v-50,OLD[0],6);
    for(let i=0;i<7;i++)if(rnd(i+20)>f*.8)glint(-70+(rnd(i)*2-1)*70,-70+(rnd(i+5)*2-1)*20,30+rnd(i+7)*50,AMBER,2.6);
    blk(-6,-30,6,24,-10,26,IRON);for(const x of [0,18])oval(X(x,-8),Y(x,-8,4),5,5,'#3c3d43',ink);
    for(let i=0;i<Math.round(f*5);i++)oval(X(-2+i*5,-22),Y(-2+i*5,-22,28),4,3,AMBER,ink);
    if(loot)for(let i=0;i<3;i++)glint(4+i*8,-20,38,'#ffd27a',3.5);
  },(f,loot)=>{
    for(const [x,y] of [[-100,-70],[-40,-70],[-100,-20],[-40,-20]])bar(x,y,0,x,y,40,DARK[1],4);
    blk(-104,-74,40,-36,-16,74,DARK);
    face([-50,-30,40,-30,-10,10,-26,-6,14,-46,-26,44],IRON[1]);
    const pile=1-f*.8;
    if(pile>0){const u=X(-50,-24),v=Y(-50,-24);c.beginPath();c.ellipse(u,v,46*pile+8,14,0,Math.PI,TAU);c.lineTo(u+46*pile+8,v);c.closePath();fill(COAL[1],ink,1.3);oval(u,v-14*pile,30*pile,6,snow)}
    for(let i=0;i<Math.round(f*4);i++)sack(10+i*12,-4+i%2*6,0,'#9c7a58');
    if(loot)for(let i=0;i<3;i++)sack(20+i*12,20,0,'#7d5c40');
  },f=>{
    const s=[-60,-40];
    face([-80,-60,0,-40,-60,0,-40,-20,0,-80,-20,0],'#22262c');face([-76,-56,0,-44,-56,0,-44,-24,0,-76,-24,0],'#b7dcec',null);
    bar(-90,-70,0,-60,-40,120,DARK[1],5);bar(-30,-70,0,-60,-40,120,DARK[1],5);bar(-90,-10,0,-60,-40,120,DARK[1],5);bar(-30,-10,0,-60,-40,120,DARK[1],5);
    ring('y',s[0],s[1],120,14,IRON[1],3);bar(-60,-40,120,-60,-40,0,'#b04e35',1.2);
    for(let i=0;i<Math.round(f*4);i++){const x=i%2?-36:-84,y=i<2?-64:-16;bar(x,y,0,x,y,22,PLANK[1],4)}
  }],
  // Saltreed Cannery
  [(f,loot)=>{
    blk(-150,-90,0,-30,-30,54,BRICK);
    for(let x=-140;x<-40;x+=24)face([x,-30,22,x+12,-30,22,x+12,-30,40,x,-30,40],f<1?'#33404d':'#3e5468',ink);
    gable(-152,-92,-28,-28,54,26,ROOF,BRICK[1],.42);
    blk(-130,-110,0,-112,-92,120,BRICK);oval(X(-121,-101),Y(-121,-101,120),11,6,'#2a2523',ink);
    blk(-60,-64,0,-34,-40,34,IRON);blk(-56,-60,34,-38,-44,46,IRON);
    for(let i=0;i<Math.round(f*3);i++)blk(-12,-36+i*2,i*5,12,-18+i*2,i*5+4,IRON);
    if(loot)crate(30,-10,0,12,IRON);
  },(f,loot)=>{
    const h=46*(1-f*.7);
    blk(-90,-60,0,-20,-10,h,ICE);
    for(let i=Math.round(f*4);i<4;i++)face([-20,-54+i*11,6+i%2*14,-20,-46+i*11,6+i%2*14,-20,-46+i*11,18+i%2*14,-20,-54+i*11,18+i%2*14],PLANK[1],ink);
    for(let i=0;i<Math.round(f*4);i++)crate(6+(i%2)*20,-6+Math.floor(i/2)*20,0,8);
    if(loot)for(let i=0;i<3;i++)glint(10+i*10,30,14,'#ffffff',2.5);
  }],
  // Lantern Isle Light
  [(f,loot)=>{
    for(let i=0;i<6;i++)cyl(-50,-50,26-i*1.5,i*24,i*24+24,i%2?WHITE[1]:RED[0]);
    cyl(-50,-50,22,144,148,IRON[1],IRON[0]);cyl(-50,-50,15,148,170,'#bfe6f5');
    for(let i=0;i<4;i++){const a=i/4*Math.PI-1.2;bar(-50+15*Math.cos(a),-50+15*Math.sin(a),148,-50+15*Math.cos(a),-50+15*Math.sin(a),170,IRON[2],1.2)}
    dome(-50,-50,17,170,RED[1]);
    const z=150-150*f;bar(-28,-28,160,-10,-10,z+22,'#7a6a55',1.2);if(f>0&&f<1)crate(-10,-10,z,8,PLANK);
    if(loot){crate(18,-8,0,12);for(let i=0;i<3;i++)glint(12+i*6,4,22,GLASS,3)}
  },(f,loot)=>{
    blk(-100,-70,0,-30,-20,40,WHITE);gable(-102,-72,-28,-18,40,24,RED,WHITE[1]);
    face([-30,-56,0,-30,-40,0,-30,-40,30,-30,-56,30],DARK[1],ink);
    if(f<1){c.globalAlpha=.9;blk(-30,-60,0,-22,-36,34*(1-f),ICE);c.globalAlpha=1}
    if(loot){sack(0,-10,0,'#4c4f57');sack(12,-4,0,'#4c4f57');blk(14,10,0,34,26,10,['#c49a6c','#9c7250','#6e4f35'])}
  },f=>{
    for(let i=0;i<6;i++)rock(-110+i*20,-40+i*8,13+rnd(i)*6,STONE);
    bar(-10,0,0,-10,0,46,IRON[2],3);blk(-16,-6,46,-4,6,54,IRON);
  }],
  // Mirewood Stilt Village
  [(f,loot)=>{
    for(const [x,y] of [[-120,-80],[-40,-80],[-120,-30],[-40,-30],[-80,-80],[-80,-30]])bar(x,y,0,x,y,30,DARK[1],4);
    blk(-124,-84,30,-36,-26,36,PLANK);blk(-120,-80,36,-40,-30,70,OLD);gable(-124,-84,-36,-26,70,32,DARK,OLD[1]);
    face([-40,-66,40,-40,-50,40,-40,-50,64,-40,-66,64],'#33261f');
    blk(-74,-58,0,-46,-34,24,IRON);const o=f*.9;face([-46,-54,2,-46,-38,2,-46+14*o,-38-10*o,22,-46+14*o,-54-10*o,22],'#2a2523',ink);
    if(f>0)oval(X(-46,-46),Y(-46,-46,12),8*f,6*f,AMBER);
    if(loot)for(let i=0;i<2;i++){crate(10+i*22,-10,0,10,PLANK);glint(10+i*22,-10,22,AMBER,3)}
  },(f,loot)=>{
    blk(-80,-60,0,-30,-20,34,DARK);gableY(-82,-62,-28,-18,34,18,ROOF,DARK[1]);
    face([-30,-48,0,-30,-34,0,-30,-34,24,-30,-48,24],'#2a2018');
    const h=1-f;if(h>0){const u=X(-24,-40),v=Y(-24,-40);c.beginPath();c.ellipse(u,v,34,8+22*h,0,Math.PI,TAU);c.closePath();fill(snow,'#a9cfe2',1.3)}
    if(loot)for(let i=0;i<3;i++){bar(0,-20+i*12,0,0,-20+i*12,24,DARK[1],2);for(let j=0;j<3;j++)oval(X(0,-20+i*12+j*3),Y(0,-20+i*12+j*3,20-j*5),2.5,4,'#a8452d',ink)}
  },f=>{
    for(const [x,y] of [[-80,-60],[-40,-60],[-80,-20],[-40,-20]])bar(x,y,0,x,y,34,DARK[1],3);
    blk(-84,-64,34,-36,-16,38,PLANK);blk(-78,-58,38,-42,-22,64,DARK);gableY(-82,-62,-38,-18,64,18,ROOF,DARK[1]);
    bar(-30,-28,0,-36,-28,36,OLD[1],2.5);bar(-30,-16,0,-36,-16,36,OLD[1],2.5);
    for(let i=0;i<1+Math.round(f*5);i++)bar(-31,-28,4+i*6,-31,-16,4+i*6,PLANK[0],2);
    for(let i=0;i<8;i++){const x=-110+rnd(i)*120,y=-90+rnd(i+30)*110;line(X(x,y),Y(x,y),X(x,y)+(rnd(i+2)-.5)*6,Y(x,y)-14-rnd(i+4)*10,'#b9a274',1.6)}
  }]
];
const SECRET=[1,2,3,0,4,0];   // 0 chest, 1 strongbox, 2 orrery, 3 lantern, 4 wreck
const SURVIVOR=[{x:-34,y:-12},{x:-26,y:-14},{x:-18,y:12},null,{x:-6,y:22},{x:-24,y:-8}];
function floe(f){return {x:120-60*f,y:-14}}
function trapped(site,o,f){const i=site.slot-landmarks[0].slot,off=SURVIVOR[i]??floe(f);return {x:o.x+off.x,y:o.y+off.y}}

// ---------------------------------------------------------------- cached stage sprites
// One canvas per structure slot; repainted only when its stage changes.
const sprites=new Map();let spriteSite=null;
const BOX={w:320,h:340,ox:170,oy:262};
function sprite(slot,stage,x,y,paint,f,loot){
  let s=sprites.get(slot);
  if(!s){const image=document.createElement('canvas');image.width=BOX.w*DENSITY;image.height=BOX.h*DENSITY;s={image,brush:image.getContext('2d'),stage:null};sprites.set(slot,s)}
  if(s.stage!==stage){
    s.stage=stage;
    const main=c;c=s.brush;c.save();
    try{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,s.image.width,s.image.height);c.setTransform(DENSITY,0,0,DENSITY,BOX.ox*DENSITY,BOX.oy*DENSITY);c.lineJoin=c.lineCap='round';paint(f,loot)}
    finally{c.restore();c=main}
  }
  c.drawImage(s.image,x-BOX.ox,y-BOX.oy,BOX.w,BOX.h);
}

// ---------------------------------------------------------------- terrain layout (built once per landmark)
const layouts=new Map();
function rng(text){let h=2166136261;for(const ch of text)h=Math.imul(h^ch.charCodeAt(0),16777619);h>>>=0;return ()=>(h=Math.imul(h^h>>>15,2246822507)+1442695041>>>0)/4294967296}
const LAKES=[null,null,null,
  [[310,-420],[760,-420],[760,420],[420,420],[350,220],[330,40]],
  [[-500,-400],[900,-400],[900,420],[-500,420],[-500,-400],[-340,-130],[-330,160],[-80,265],[330,260],[460,90],[430,-130],[250,-245],[-110,-265],[-340,-130],[-500,-400]],
  [[150,60],[330,60],[420,180],[320,300],[120,290]]
];
const MARSH=[[-60,-250,70,34],[420,-60,60,40],[-120,230,80,30]];
const TREES=[.55,.04,.28,.18,.06,.22],ROCKS=[.04,.24,.12,.04,.06,.02];
function inside(poly,x,y){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(yi>y!==yj>y&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit}return hit}
function segDist(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t)}
function layoutOf(site){
  let L=layouts.get(site);
  if(L)return L;
  const i=site.slot-landmarks[0].slot,r=rng(site.name),lake=LAKES[i],alpine=site.route==='alpine';
  const spots=[ruinCamp,ruinScrap,...site.objectives,site.secret];
  const roads=site.objectives.map(o=>[ruinCamp,o]);
  const items=[];
  const wet=(x,y)=>lake&&inside(lake,x,y)||i===5&&MARSH.some(([mx,my,a,b])=>((x-mx)/a)**2+((y-my)/b)**2<1);
  for(let x=-460;x<680;x+=62)for(let y=-380;y<380;y+=60){
    const p={x:x+r()*40,y:y+r()*40},roll=r();
    if(spots.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<(q===site.secret?50:q===ruinScrap?70:125))||roads.some(([a,b])=>segDist(p,a,b)<40))continue;
    const inPlay=p.x>-340&&p.x<520&&Math.abs(p.y)<275,dense=inPlay?1:1.6;
    if(wet(p.x,p.y)){if(i===5&&roll<.5)items.push({x:p.x,y:p.y,k:3,v:r()});continue}
    if(roll<TREES[i]*dense)items.push({x:p.x,y:p.y,k:0,v:Math.floor(r()*5)});
    else if(roll<(TREES[i]+ROCKS[i])*dense)items.push({x:p.x,y:p.y,k:1,v:8+r()*14});
    else if(roll<(TREES[i]+ROCKS[i])*dense+.03)items.push({x:p.x,y:p.y,k:2,v:r()});
  }
  if(alpine)for(let x=-560;x<760;x+=58)items.push({x,y:-345-r()*30,k:4,v:60+r()*90});
  for(const p of items){p.u=X(p.x,p.y);p.w=Y(p.x,p.y)}
  items.sort((a,b)=>a.w-b.w);
  const ice=lake&&new Path2D();
  if(ice){lake.forEach(([x,y],j)=>j?ice.lineTo(X(x,y),Y(x,y)):ice.moveTo(X(x,y),Y(x,y)));ice.closePath()}
  if(i===5)for(const [mx,my,a,b] of MARSH)ice.addPath?.(marshPath(mx,my,a,b));
  L={i,items,ice,roads,bg:alpine?(i===1?'#e9eff3':'#e1ebf0'):'#e7f0f5',cliff:alpine?(i===2?GRIT:STONE):null};
  layouts.set(site,L);return L;
}
function marshPath(x,y,a,b){const p=new Path2D();p.ellipse(X(x,y),Y(x,y),a*1.2,b*.7,0,0,TAU);return p}
function decor(L,p){
  if(!visible(p.u,p.w))return;
  switch(p.k){
    case 0:place(p.u,p.w,pine,p.v);break;
    case 1:rock(p.x,p.y,p.v,L.i===2?GRIT:STONE);break;
    case 2:{const u=p.u,v=p.w;box(u-6,v-8,12,9,DARK[1],3,ink);oval(u,v-8,6,3,'#e8b27a',ink);oval(u,v-9,4,2,snow);break}
    case 3:for(let j=0;j<5;j++)line(p.u+(j-2)*3,p.w,p.u+(j-2)*4+Math.sin(elapsed*1.3+p.v*9+j)*1.5,p.w-12-((j*7+p.v*10)%8),'#b9a274',1.6);break;
    case 4:{const u=p.u,v=p.w,h=p.v,pal=L.cliff;poly([u-46,v,u-30,v-h,u+8,v-h-14,u+40,v-h*.7,u+48,v],pal[1],ink);poly([u+8,v-h-14,u+40,v-h*.7,u+48,v,u+14,v],pal[2]);poly([u-30,v-h,u+8,v-h-14,u+30,v-h*.8,u+4,v-h*.86,u-20,v-h*.9],snow);break}
  }
}
function ground(L,site,open){
  if(L.ice){c.fillStyle='#cfe7f3';c.fill(L.ice);c.strokeStyle='#9fcbe0';c.lineWidth=2;c.stroke(L.ice)}
  if(L.i===3){
    const o=site.objectives[2],f=floe(0),u=X(o.x+f.x+10,o.y+f.y),v=Y(o.x+f.x+10,o.y+f.y);
    oval(u,v,120,52,WATER[0],'#9fcbe0');oval(u,v-2,100,40,WATER[1]);
    for(let j=0;j<3;j++)line(u-60+j*40+Math.sin(elapsed+j)*6,v-10+j*9,u-36+j*40+Math.sin(elapsed+j)*6,v-10+j*9,WATER[2],1.6);
  }
  c.lineCap='round';
  for(const [a,b] of L.roads){
    const u0=X(a.x,a.y),v0=Y(a.x,a.y),u1=X(b.x,b.y),v1=Y(b.x,b.y),mx=(u0+u1)/2+(v1-v0)*.15,my=(v0+v1)/2-(u1-u0)*.08;
    c.beginPath();c.moveTo(u0,v0);c.quadraticCurveTo(mx,my,u1,v1);c.strokeStyle=TRODDEN;c.lineWidth=20;c.stroke();
  }
  if(L.i===4){for(let j=0;j<8;j++){const x=440+j*14,y=180+j*16;rock(x,y,10+rnd(j)*5)}}
}

// ---------------------------------------------------------------- live pieces
function flame(u,v,s=1){
  const t=elapsed*9;
  poly([u-9*s,v,u-6*s,v-(14+Math.sin(t)*3)*s,u-s,v-8*s,u+2*s,v-(24+Math.sin(t*1.3)*4)*s,u+6*s,v-9*s,u+9*s,v-(15+Math.cos(t)*3)*s,u+10*s,v],'#f26b3a',ink);
  poly([u-5*s,v,u-2*s,v-(10+Math.sin(t*1.7)*2)*s,u+2*s,v-15*s,u+5*s,v-8*s,u+6*s,v],'#ffcf5a');
}
function campfire(x,y){
  const u=X(x,y),v=Y(x,y);
  for(let i=0;i<7;i++){const a=i/7*TAU;oval(u+Math.cos(a)*15,v+Math.sin(a)*8,5,3.6,STONE[2],ink)}
  line(u-10,v-2,u+10,v+3,ink,6);line(u-10,v-2,u+10,v+3,'#8f6e50',4);line(u-9,v+4,u+9,v-3,ink,6);line(u-9,v+4,u+9,v-3,'#a86f45',4);
  flame(u,v);
}
function campArt(site,d,ready){
  const u=X(ruinCamp.x,ruinCamp.y),v=Y(ruinCamp.x,ruinCamp.y);
  sprite('camp',ready?'r':'c',u,v,campPaint,ready);
  campfire(ruinCamp.x,ruinCamp.y);
}
function campPaint(ready){
  const T=(x,y,h,w)=>{face([x-w,y-w,0,x+w,y-w,0,x,y,h],CANVAS[0]);face([x+w,y-w,0,x+w,y+w,0,x,y,h],CANVAS[2]);face([x-w,y+w,0,x+w,y+w,0,x,y,h],CANVAS[1]);bar(x,y,h,x,y,h+8,DARK[1],2)};
  T(-60,-52,46,22);
  blk(26,-66,6,84,-46,20,PLANK);bar(20,-44,2,92,-44,2,DARK[2],3);bar(20,-68,2,92,-68,2,DARK[2],3);bar(84,-44,20,94,-44,32,DARK[2],3);
  blk(34,-62,20,58,-50,30,CANVAS);
  if(ready)for(let i=0;i<4;i++)crate(48+(i%2)*20,-20+Math.floor(i/2)*18,0,8);
}
function scrapPaint(n){
  for(let i=0;i<n;i++){const a=rnd(i+40)*40-20;bar(-30+i*4,-10+a*.4,i*3+2,20+i*2,10-a*.4,i*2+2,i%2?OLD[1]:DARK[0],5)}
  if(!n)drift(0,0,24,8);
}
function secretArt(site,d,open){
  const s=site.secret,u=X(s.x,s.y),v=Y(s.x,s.y),kind=SECRET[site.slot-landmarks[0].slot];
  drift(s.x,s.y,26,9);
  if(!d.secret){
    if(open&&Math.sin(elapsed*2.4+s.x)>.55)glint(s.x+4,s.y-4,8,'#ffffff',2.5);
    return;
  }
  if(kind===2){bar(s.x,s.y,0,s.x,s.y,14,BRASS[2],2);ring('y',s.x,s.y,20,9,BRASS[1],2);ring('x',s.x,s.y,20,9,BRASS[0],1.5);oval(u,v-20,3,3,AMBER,ink)}
  else if(kind===3){box(u-6,v-20,12,16,'#ffe9a8',3,ink);box(u-7,v-23,14,4,IRON[2],1,ink)}
  else if(kind===4){face([s.x-30,s.y-8,0,s.x+24,s.y-8,0,s.x+30,s.y,10,s.x-24,s.y,10],DARK[1]);for(let j=0;j<4;j++)bar(s.x-20+j*12,s.y-6,2,s.x-18+j*12,s.y-2,16,OLD[1],2)}
  else blk(s.x-10,s.y-7,0,s.x+10,s.y+7,12,kind===1?IRON:PLANK);
  if(d.secret===1)glint(s.x,s.y,26,'#ffd27a',3.5+Math.sin(elapsed*5));
}
function survivorBody(p,role,trapped){
  actor(role,p.face||-1,!!p.moving,null,0);
  if(trapped&&Math.sin(elapsed*3)>-.3){box(-9,-58,18,16,'#fff8df',6,ink);text('!',0,-50,13,'#c0433a')}
}
function survivorArt(p,role,trapped){place(X(p.x,p.y),Y(p.x,p.y),survivorBody,p,role,trapped)}
function heroBody(player){
  oval(0,1,17,9,'#ffca4166','#f48b1c');
  actor(-1,player.face||1,player.moving&&!player.tool,player.tool,player.tool?player.phase:0,player.act);
}
function heroArt(player){place(X(player.x,player.y),Y(player.x,player.y),heroBody,player)}

// ---------------------------------------------------------------- labels
const FONT='800 12px ui-rounded,system-ui,sans-serif',widths=new Map();
function measure(s){let w=widths.get(s);if(w===undefined){c.font=FONT;w=c.measureText(s).width;widths.set(s,w)}return w}
function chip(name,count,prog,u,v,rise,ls,target,ghost){
  const sx=(u-cx)*scale+W/2,sy=(v-rise-cy)*scale+H/2;
  if(sx<-140||sx>W+140||sy<-30||sy>H+30)return;
  const nw=measure(name),w=nw+20+(count?measure(count)+7:0)+(prog>=0?18:0),l=-w/2;
  c.save();c.translate(sx,sy);c.scale(ls,ls);
  c.beginPath();c.roundRect(l,-10.5,w,21,10.5);
  const paper=target?'#ffe9a8':ghost?'rgba(240,246,250,.82)':'rgba(255,250,236,.92)';
  if(ghost){c.fillStyle=paper;c.fill();c.setLineDash([3,3]);c.strokeStyle='#7d93a6';c.lineWidth=1.2;c.stroke();c.setLineDash([])}
  else fill(paper,target?'#b86d14':'rgba(36,55,73,.6)',target?1.8:1.2);
  poly([-4,10,4,10,0,14.5],paper);
  let x=l+10;
  if(prog>=0){
    oval(x+6,0,6.5,6.5,'#ffffff',ink);
    if(prog>0){c.beginPath();c.arc(x+6,0,6.5,-Math.PI/2,-Math.PI/2+TAU*prog);c.strokeStyle='#2fa36b';c.lineWidth=2.6;c.stroke()}
    x+=18;
  }
  c.font=FONT;c.textAlign='left';c.textBaseline='middle';c.fillStyle=ghost?'#5b7186':ink;c.fillText(name,x,.8);
  if(count){c.fillStyle='#2f6a8f';c.fillText(count,x+nw+7,.8)}
  c.restore();
}

// ---------------------------------------------------------------- frame
function overlay(L,site,view){
  const night=1-daylight(state);
  if(night>.01){c.globalAlpha=night*.42;c.fillStyle='#0d1d3a';c.fillRect(0,0,W,H);c.globalAlpha=1}
  if(night<=.05)return;
  c.globalCompositeOperation='lighter';
  glowAt(ruinCamp.x,ruinCamp.y,12,120*(.85+.15*Math.sin(elapsed*9)),night*.7);
  if(L.i===4&&view.open&&view.f[2]>0){const o=site.objectives[2];glowAt(o.x-10,o.y,56,70,night*.7)}
  c.globalCompositeOperation='source-over';c.globalAlpha=1;
}
let glow=null;
function glowAt(x,y,z,r,a){
  if(!glow){
    glow=document.createElement('canvas');glow.width=glow.height=128;
    const g=glow.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);
    grad.addColorStop(0,'rgba(255,196,110,1)');grad.addColorStop(.4,'rgba(255,150,70,.45)');grad.addColorStop(1,'rgba(255,120,40,0)');
    g.fillStyle=grad;g.fillRect(0,0,128,128);
  }
  const sx=(X(x,y)-cx)*scale+W/2,sy=(Y(x,y,z)-cy)*scale+H/2,R=r*scale;
  if(sx<-R||sx>W+R||sy<-R||sy>H+R)return;
  c.globalAlpha=a;c.drawImage(glow,sx-R,sy-R,R*2,R*2);
}
function wind(){
  c.lineCap='round';
  for(let i=0;i<24;i++){
    const x=(i*197.3+elapsed*(300+(i%7)*45))%(W+240)-120,y=(i*331.7+Math.sin(elapsed+i)*14)%H,len=24+(i%5)*12;
    c.globalAlpha=.3*(.5+(i%3)*.25);line(x,y,x+len,y+len*.08,'#ffffff',1+(i%2));
  }
  c.globalAlpha=1;
}
function smoke(x,y,z){
  for(let i=0;i<4;i++){const t=(elapsed*.5+i/4)%1,u=X(x,y)+Math.sin(elapsed+i)*4+t*14,v=Y(x,y,z)-t*46;c.globalAlpha=.55*(1-t);oval(u,v,4+t*10,3+t*7,'#e8eef2');c.globalAlpha=1}
}
// Static items are pre-sorted; the few moving or stateful pieces merge in by screen depth.
const live=[];let liveCount=0,frameL=null,frameView=null;
function queue(y,fn,a,b,cc){let e=live[liveCount];if(!e)e=live[liveCount]={};e.y=y;e.fn=fn;e.a=a;e.b=b;e.c=cc;liveCount++}
const STAGES=['0','1','2','3','4'];
function structure(o,i,stage){
  const L=frameL,view=frameView,f=stage==='x'?1:view.f[i],u=X(o.x,o.y),v=Y(o.x,o.y);
  if(!visible(u,v-80))return;
  if(L.i===3&&i===2)floeArt(o,f,view.rescue);
  else sprite(i,stage,u,v,PAINT[L.i][i],f,stage==='L');
  if(L.i===1&&i===1&&f>0)smoke(o.x-44,o.y-60,90);
  if(L.i===5&&i===1&&f>=1)smoke(o.x-55,o.y-40,56);
  if(L.i===4&&i===2&&f>0&&view.open)flame(X(o.x-10,o.y),Y(o.x-10,o.y,54),.4+.6*f);
}
function scrap(n){
  const left=Math.ceil((ruinScrapLogs-n)/2);
  sprite('scrap',STAGES[left]??String(left),X(ruinScrap.x,ruinScrap.y),Y(ruinScrap.x,ruinScrap.y),scrapPaint,left);
}
function drawRuins(site,player,view){
  const main=c;c=ctx;ctx.save();
  try{
    if(spriteSite!==site){sprites.clear();spriteSite=site}
    const L=layoutOf(site),{d,open,plan}=view;
    frameL=L;frameView=view;
    ctx.resetTransform();ctx.fillStyle=L.bg;ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale*ratio,0,0,scale*ratio,(W/2-cx*scale)*ratio,(H/2-cy*scale)*ratio);
    ctx.lineJoin=ctx.lineCap='round';
    ground(L,site,open);
    liveCount=0;
    for(let i=0;i<plan.length;i++){
      const o=plan[i],f=view.f[i];
      queue(Y(o.x,o.y),structure,o,i,!open?'x':f>=1?'L':STAGES[Math.round(f*4)]);
    }
    queue(Y(ruinCamp.x,ruinCamp.y),campArt,site,d,view.ready);
    queue(Y(ruinScrap.x,ruinScrap.y),scrap,d.scrap);
    queue(Y(site.secret.x,site.secret.y),secretArt,site,d,open);
    if(view.survivor)queue(Y(view.survivor.x,view.survivor.y)+1,survivorArt,view.survivor,ROLES[L.i],view.rescue===0);
    queue(Y(player.x,player.y)+2,heroArt,player);
    for(let a=1;a<liveCount;a++){const e=live[a];let b=a-1;while(b>=0&&live[b].y>e.y){live[b+1]=live[b];b--}live[b+1]=e}
    let j=0;const items=L.items;
    for(let k=0;k<liveCount;k++){
      const e=live[k];
      while(j<items.length&&items[j].w<=e.y)decor(L,items[j++]);
      e.fn(e.a,e.b,e.c);
    }
    while(j<items.length)decor(L,items[j++]);
    if(view.line){const o=plan[2],q=floe(view.f[2]);line(X(player.x,player.y)+6,Y(player.x,player.y,30),X(o.x+q.x,o.y+q.y),Y(o.x+q.x,o.y+q.y,8),'#f3e6c6',1.3)}
    if(destination){const p=project(destination);marker(p.x,p.y-85)}
    ctx.setTransform(ratio,0,0,ratio,0,0);
    overlay(L,site,view);
    labels(site,player,view);
    if(state.settings.weather&&(L.i===1||L.i===4))wind();
    drawSnowAndStick();
  }finally{ctx.restore();c=main}
}
function floeArt(o,f,rescue){
  const q=floe(f),x=o.x+q.x,y=o.y+q.y,u=X(x,y),v=Y(x,y)+Math.sin(elapsed*1.6)*1.5;
  poly([u-34,v,u-26,v-12,u+4,v-16,u+30,v-8,u+36,v+4,u+10,v+12,u-22,v+10],ICE[1],ink);
  poly([u-28,v-3,u-22,v-13,u+4,v-17,u+28,v-9,u+30,v-2,u+6,v+3],snow);
  if(rescue>0)return;
  line(u+20,v-6,u+20,v-36,ink,2.4);line(u+20,v-36,u+34,v-30,'#c0433a',2);
}
function labels(site,player,view){
  const ls=Math.min(1.2,Math.max(.86,Math.sqrt(scale))),{points,d,open,plan}=view;
  let near=null,best=72*72;
  for(const p of points){if(p.kind==='secret'&&!d.secret)continue;const dd=(player.x-p.x)**2+(player.y-p.y)**2;if(dd<best){best=dd;near=p}}
  for(const p of points){
    const u=X(p.x,p.y),v=Y(p.x,p.y),target=p===near;
    if(p.kind==='camp')chip(view.ready?'Claim salvage':'Sled camp','',-1,u,v,86,ls,target||view.ready,false);
    else if(p.kind==='scrap')chip('Scrap timber',String(ruinScrapLogs-d.scrap),-1,u,v,56,ls,target,d.scrap>=ruinScrapLogs);
    else if(p.kind==='secret'){if(d.secret)chip(site.secret.name,d.secret===1?'✓':'',-1,u,v,44,ls,target,d.secret===2)}
    else{
      const o=plan[p.i],f=view.f[p.i],rescued=o.rescue&&d.rescue===2;
      chip(o.name,open&&f>=1&&(!o.rescue||rescued)?'✓':'',open&&f<1?f:-1,u,v,p.i===0&&view.tall?190:96,ls,target,!open);
    }
  }
}
function menuArt(site){
  const i=site.slot-landmarks[0].slot;
  return picture('ruins'+site.slot,()=>{c.scale(.5,.5);PAINT[i][0](0,false)},210,180,125);
}
return {draw:drawRuins,menu:menuArt,trapped,floe};
})();
function ruinsPicture(site){return ruinsArt.menu(site)}

// ---------------------------------------------------------------- reward display
function ruinRewardRow([kind,n]){
  if(typeof kind==='number')return `<li>${icon(kind)}<span><strong>${n}</strong> ${goods[kind]}</span></li>`;
  if(kind==='cash')return `<li>${gameArt('gold')}<span><strong>$${n}</strong> salvage sale</span></li>`;
  return `<li>${relicArt(kind)}<span><strong>${n}</strong> ${relicInfo[kind].name}</span></li>`;
}
function ruinHaulText(haul){return haul.map(([kind,n])=>typeof kind==='number'?`${n} ${goods[kind]}`:kind==='cash'?`$${n}`:`${n} ${relicInfo[kind].name}`).join(' · ')}
const ruinSupplyNames={logs:'logs',fuel:'charcoal or logs',food:'rations (jerky, meat or fish)'};

// ---------------------------------------------------------------- the visit
function visitRuins(site){
  const t=trailProgress(state,site),d=ruinsData(state,site);
  const player={x:ruinCamp.x+60,y:ruinCamp.y+12,face:1,moving:false,phase:0,action:null,tool:null,act:null};
  const points=[{kind:'camp',...ruinCamp},{kind:'scrap',...ruinScrap},...site.objectives.map((o,i)=>({kind:'job',i,x:o.x,y:o.y})),{kind:'secret',x:site.secret.x,y:site.secret.y}];
  const at=kind=>points.find(p=>p.kind===kind),camp=at('camp'),scrapPoint=at('scrap'),jobs=points.filter(p=>p.kind==='job'),workPoints=[scrapPoint,...jobs];
  const seat={x:ruinCamp.x+26,y:ruinCamp.y+40,face:-1,moving:false};
  let survivor=null;
  const view={d,open:false,plan:null,f:[0,0,0],ready:false,rescue:0,survivor:null,points,line:false,tall:site.slot===landmarks[4].slot};
  travelHud.innerHTML=`<div class="branch-top"><output id="branchCash"></output><div class="branch-name">${site.name}<small id="branchTime"></small></div><button id="branchTravel">${gameArt('map')}Route</button></div>
    <div class="trail-vitals"></div><div class="branch-bottom"><button id="branchHint"></button><div class="branch-bar"><button id="trailSled">${gameArt('cart')}Sled</button><button id="ruinsCamp">${siteArt(hearth)}Camp</button><button id="ruinsTasks">${gameArt('build')}Search</button><button id="branchHome">${siteArt(cabins[0])}Frostpost</button></div></div>`;
  const hint=$('#branchHint'),vitals=$('.trail-vitals'),cash=$('#branchCash'),day=$('#branchTime');
  let until=0,note='',refresh=0,warned=-1;
  const notify=text=>{note=text;until=elapsed+2.4;refresh=0};
  const open=()=>ruinsOpen(state,site),plan=()=>ruinsPlan(state,site);
  const progress=i=>Math.min(1,d.work[i]/plan()[i].work);
  function placeSurvivor(){
    const o=plan()[2];
    if(d.rescue===2)survivor={...seat};
    else if(open()){const p=ruinsArt.trapped(site,o,progress(2));survivor={x:p.x,y:p.y,face:-1,moving:false}}
    else survivor=null;
  }
  placeSurvivor();
  function moveTo(p){release();camera.follow();destination=p;until=0;canvas.focus({preventScroll:true})}
  function scrapUseful(group){return group!=='food'&&d.scrap<ruinScrapLogs}
  function goal(){
    if(!open())return camp;
    if(d.rescue===1)return camp;
    const left=jobs.filter(p=>d.work[p.i]<plan()[p.i].work);
    const next=left.find(p=>ruinsAffordable(state,site,p.i));
    if(next)return next;
    if(left.length)return scrapUseful(plan()[left[0].i].cost[0])&&sledSpace(t,0)>0?scrapPoint:camp;
    return camp;
  }
  function costText(o,i){return o.cost&&!d.paid[i]?`Uses ${o.cost[1]} ${ruinSupplyNames[o.cost[0]]} from the sled (${ruinsSupply(t,o.cost[0])} packed)`:''}
  function claim(){
    const report=ruinsClaim(state,site);
    if(!report)return;
    sound.play('upgrade');save();placeSurvivor();refresh=0;
    dialog(report.first?`Discovery · ${site.name}`:`Salvage · ${site.name}`,
      `${report.first?site.lore+'<br>':''}${report.survivor} ${report.first?'will settle in Frostpost as soon as a bed is free.':'heads to Frostpost; newcomers will follow sooner.'}${report.secret?`<br>${site.secret.name} recovered.`:''}`,ruinsPicture(site));
    const list=document.createElement('ul');list.className='ruins-haul';list.innerHTML=report.haul.map(ruinRewardRow).join('');
    $('#list').append(list);
    $('#list').append(inNode('p','ruins-note','Goods wait in the Frostpost depot. Replay the expedition from the route map to search again.'));
    option('Back to camp','Rest by the fire',true,()=>{},siteArt(hearth));
    option('Route map',site.name,true,()=>trailAtlas(site),gameArt('map'));
  }
  function campMenu(){
    const ready=open()&&ruinsComplete(state,site);
    const lead=!open()?'Picked over. Replay the expedition from the route map to ready a fresh salvage run.':ready?`Everything is loaded. ${t.runs?'Salvage':'Discovery'}: ${ruinHaulText(ruinsHaul(state,site))}`:
      `${t.runs?'Salvage run':'First search'} · ${plan().filter((_,i)=>ruinsDone(state,site,i)).length}/3 done<br>Claim here when every task is finished. Rest by the fire to warm up.`;
    dialog(site.name,lead,ruinsPicture(site));
    if(ready)option(t.runs?'Load the salvage':'Claim the discovery',ruinHaulText(ruinsHaul(state,site)),true,claim,gameArt('gold'));
    else if(open()){const g=goal();if(g!==camp)option(label(g),'Walk to the next task',true,()=>moveTo(g),gameArt('move'))}
    option('Sled supplies','Swap cargo at a checkpoint or in Frostpost',true,()=>sledMenu(site),gameArt('cart'));
    option('Ruins journal','Landmarks found so far',true,ruinsJournal,gameArt('map'));
    option('Route map',open()?'Leave and return any time; progress is kept':'Replay the expedition',true,()=>trailAtlas(site),gameArt('map'));
  }
  function label(p){
    if(p.kind==='camp')return open()&&ruinsComplete(state,site)?'Claim salvage':'Sled camp';
    if(p.kind==='scrap')return 'Scrap timber';
    if(p.kind==='secret')return site.secret.name;
    return plan()[p.i].task;
  }
  function tasks(){
    dialog(`Search · ${site.name}`,open()?`${t.runs?'Salvage run '+(t.runs+1):'First search'} · Work persists if you leave.`:'Picked over. Replay the expedition for another salvage run.');
    const group=menuSection('Walk to','stock-grid');
    plan().forEach((o,i)=>{
      const f=progress(i),done=ruinsDone(state,site,i);
      const detail=!open()?'Searched':done?'Done':o.rescue&&d.rescue===1?`${ruinsSurvivor(state,site)} is following · Lead to the sled`:`${o.task} · ${d.work[i]}/${o.work}${costText(o,i)?' · '+costText(o,i):''}`;
      option(o.rescue?`Rescue · ${o.name}`:o.name,detail,open()&&!done&&f<1,()=>moveTo(jobs[i]),o.rescue?gameArt('crew'):gameArt('build'),group);
    });
    if(open())option('Scrap timber',`${ruinScrapLogs-d.scrap} logs left this run · Sled ${t.sled[0]} logs`,d.scrap<ruinScrapLogs,()=>moveTo(scrapPoint),icon(0),group);
    if(d.secret)option(site.secret.name,d.secret===1?'Found · Paid with this run':'Recovered',false,()=>{},gameArt('gold'),group);
    option(label(camp),open()&&ruinsComplete(state,site)?'Claim the haul':'Warm up and pack',true,()=>moveTo(camp),siteArt(hearth),group);
  }
  function use(p){
    if(p.kind==='camp')return campMenu();
    if(p.kind==='scrap'){if(d.scrap>=ruinScrapLogs)notify('Scrap picked clean this run');else if(sledSpace(t,0)<=0)notify('Sled full · Unpack something first');return}
    if(p.kind==='secret')return d.secret&&dialog(site.secret.name,d.secret===1?`Recovered with this run’s claim: ${ruinHaulText(site.secret.reward)}`:'Already recovered.',ruinsPicture(site));
    const o=plan()[p.i];
    if(!open())return notify('Already searched · Replay the expedition for fresh salvage');
    if(ruinsDone(state,site,p.i))return notify(`${o.name} · Done`);
    if(o.rescue&&d.rescue===1)return notify(`Lead ${ruinsSurvivor(state,site)} back to the sled`);
    if(!ruinsAffordable(state,site,p.i)){
      dialog(o.name,`${o.task}. Needs ${o.cost[1]} ${ruinSupplyNames[o.cost[0]]} from the sled; ${ruinsSupply(t,o.cost[0])} packed.`,o.rescue?gameArt('crew'):gameArt('build'));
      if(scrapUseful(o.cost[0]))option('Scrap timber',`${ruinScrapLogs-d.scrap} logs left by the camp`,sledSpace(t,0)>0,()=>moveTo(scrapPoint),icon(0));
      option('Pack the sled','Bring supplies from Frostpost',true,()=>sledMenu(site),gameArt('cart'));
      option('Return to Frostpost','Progress here is kept',true,()=>travelTo(null),siteArt(cabins[0]));
    }
  }
  function interact(){
    const p=points.find(q=>(q.kind!=='secret'||d.secret)&&distance(q,player)<53);
    if(p)use(p);else tasks();
  }
  $('#branchTravel').onclick=()=>trailAtlas(site);$('#branchHome').onclick=()=>travelTo(null);
  $('#trailSled').onclick=()=>sledMenu(site);$('#ruinsCamp').onclick=()=>moveTo(camp);$('#ruinsTasks').onclick=tasks;
  hint.onclick=()=>moveTo(goal());
  function clamp(p){p.x=Math.min(510,Math.max(-335,p.x));p.y=Math.min(268,Math.max(-268,p.y));return p}
  function tap(pos){
    let hit,best=1;
    for(const point of points){
      if(point.kind==='secret'&&!d.secret)continue;
      const q=project(point),dist=((q.x-pos.x)/65)**2+((q.y-pos.y-28)/77)**2;
      if(dist<best){best=dist;hit=point}
    }
    moveTo(hit??clamp(unproject(pos.x,pos.y)));
  }
  function workable(p){
    if(p===scrapPoint)return open()&&d.scrap<ruinScrapLogs&&sledSpace(t,0)>0;
    return open()&&d.work[p.i]<plan()[p.i].work&&ruinsAffordable(state,site,p.i);
  }
  const TOOLS={pick:['pick',site.slot===landmarks[2].slot?2:1],axe:['axe',3],pole:['pole',2],serve:['serve',null]};
  function step(dt){
    if(!ruinsSurvival(state,site,dt,distance(player,camp)<85)){
      travelTo(null,t.warmth<=0?'Your team got too cold.':'Your team ran out of food.');return;
    }
    const v=walkInput(),speed=222*(Math.min(t.food,t.warmth)<20?.75:1);
    if(v)destination=null;
    const end=v?clamp({x:player.x+v.x*100,y:player.y+v.y*100}):destination;
    player.moving=!!end&&walk(player,end,speed,dt,end.kind?34:0);
    // Opening a menu pauses both walkers. Wait for the slower survivor
    // before opening the sled, so one tap completes the escort.
    if(destination&&!player.moving&&!(destination===camp&&d.rescue===1)){
      const p=destination;destination=null;
      if(p.kind)use(p);
      if(modal.open||expedition!==self)return;
    }
    if(ruinsFind(state,site,player)){sound.play('upgrade');notify(`Found ${site.secret.name} · Paid with this run`);save()}
    if(survivor&&d.rescue===1){
      survivor.moving=walk(survivor,distance(player,camp)<55?camp:player,205,dt,38);
      if(distance(survivor,camp)<80&&ruinsDeliver(state,site)){
        survivor={...seat};sound.play('upgrade');save();
        notify(ruinsComplete(state,site)?`${ruinsSurvivor(state,site)} is safe · Claim at the sled`:`${ruinsSurvivor(state,site)} is safe by the fire`);
      }
    }
    const job=!player.moving&&workPoints.find(p=>distance(p,player)<49&&workable(p));
    const blocked=!player.moving&&!job&&jobs.find(p=>open()&&distance(p,player)<49&&d.work[p.i]<plan()[p.i].work);
    if(blocked&&warned!==blocked.i){warned=blocked.i;notify(`Needs ${plan()[blocked.i].cost[1]} ${ruinSupplyNames[plan()[blocked.i].cost[0]]}`)}
    if(!blocked)warned=-1;
    const action=job?job.kind+(job.i??''):null;
    if(player.action!==action){
      player.action=action;player.phase=0;
      const tool=job?job===scrapPoint?['axe',0]:TOOLS[plan()[job.i].tool]:[null,null];
      player.tool=tool[0];player.act=tool[1];
    }
    view.line=!!job&&job.i===2&&site.slot===landmarks[3].slot;
    if(!job)return;
    player.face=Math.sign(job.x-player.x-job.y+player.y)||1;
    player.phase+=dt*(t.crew?1.25:1);
    if(player.phase<1)return;
    player.phase-=1;
    if(job===scrapPoint){if(ruinsScavenge(state,site)){sound.play('chop');notify(`+2 logs on the sled · ${t.sled[0]}`)}return}
    const o=plan()[job.i];
    if(!ruinsWork(state,site,job.i))return;
    sound.play(o.tool==='axe'?'chop':o.tool==='pole'?'splash':o.tool==='serve'?'stack':'hammer');
    if(o.rescue&&d.rescue===1){
      const p=ruinsArt.trapped(site,o,1);survivor={x:p.x,y:p.y,face:-1,moving:false};
      notify(`${ruinsSurvivor(state,site)} is free · Lead them to the sled`);save();
    }else if(d.work[job.i]===o.work){notify(ruinsComplete(state,site)?'All salvage secured · Claim at the sled':`${o.name} secured`);save()}
  }
  function update(){
    const live=open();
    display(cash,`$${state.cash.toLocaleString()}`);
    display(day,live?`${t.runs?'Salvage run '+(t.runs+1):'First search'} · ${plan().filter((_,i)=>ruinsDone(state,site,i)).length}/3`:'Picked over');
    display(vitals,[['Heat',t.warmth],['Food',t.food]].map(([name,n])=>`<span class="${n<25?'low':''}">${name} ${Math.ceil(n)}%</span>`).join('')+`<span>Logs ${t.sled[0]}</span>`);
    const g=goal();
    let message=label(g);
    if(!live)message='Picked over · Route map to replay';
    else if(g===camp&&d.rescue===1)message=`Lead ${ruinsSurvivor(state,site)} to the sled`;
    else if(g===scrapPoint)message=`Scrap logs for ${plan().find((o,i)=>d.work[i]<o.work&&!ruinsAffordable(state,site,i)).name}`;
    else if(g===camp&&!ruinsComplete(state,site))message='Bring supplies by sled';
    else if(g.kind==='job')message+=` · ${d.work[g.i]}/${plan()[g.i].work}`;
    display(hint,until>elapsed?note:`${message} ›`);
  }
  const self={player,step,interact,tap,draw(now,dt){
    camera.update(dt);
    const o=open();
    view.open=o;view.plan=plan();view.rescue=d.rescue;view.survivor=o?survivor:null;
    for(let i=0;i<3;i++)view.f[i]=progress(i);
    view.ready=o&&ruinsComplete(state,site);
    if(survivor&&d.rescue===0&&o){const p=ruinsArt.trapped(site,view.plan[2],view.f[2]);survivor.x=p.x;survivor.y=p.y}
    ruinsArt.draw(site,player,view);
    if(now>=refresh){update();refresh=now+160}
  }};
  update();return self;
}
// Every landmark found so far, with its first discovery and what a replay still yields.
function ruinsJournal(){
  dialog('Ruins journal','Each landmark pays a one-time discovery, then a smaller find on every replay of its route.');
  for(const site of landmarks){
    const t=trailProgress(state,site),d=ruinsData(state,site);
    if(!t.runs&&!t.salvageReady)continue;
    const next=t.runs?site.finds[(t.runs-1)%site.finds.length]:site.first;
    option(site.name,`${t.runs} run${t.runs===1?'':'s'} · ${relicInfo[site.relic].name} · ${t.salvageReady?'Salvage ready':'Replay for'}: ${ruinHaulText(next)}${d.secret===2?' · Cache recovered':''}`,
      state.visiting!==site&&!state.visiting,()=>trailAtlas(site),ruinsPicture(site));
  }
  if(!landmarks.some(site=>trailProgress(state,site).runs||trailProgress(state,site).salvageReady))$('#list').append(inNode('p','ruins-note','No ruins found yet. Unnamed bearings on the route map lead to them.'));
}
