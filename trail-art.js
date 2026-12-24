// Trail camps: the wilderness stops between Frostpost and its mines, drawn with the shared projection, camera and art.
// drawTrail(camp,player) paints the whole viewport after camera.update(dt). expedition.js owns taps, input and the HUD;
// every label sits inside its tap zone (within 55 px of project(point), at most 90 px above it).
const trailArt=(()=>{
const K=iso,PI=Math.PI,TAU=PI*2,DENSITY=2;
const RAIL_Y=-58,SLED={x:-262,y:178},PLATFORM={x:-30,y:RAIL_Y-26},GORGE_D=92,PASS_DROP=210;
const CLEAR={fire:105,cache:64,kennel:80,lodge:94,exit:52,food:84,wood:74,work:62};
const CFG={
  forest:{bg:'#e1ebf0',tree:.46,edge:.92,out:.82,rock:.03,bush:.07,snag:.02,drift:.1,title:'Fallen pines'},
  lake:{bg:'#e7f0f5',tree:.08,edge:.5,out:.4,rock:.03,bush:.06,snag:.01,drift:.1,title:'Ice fishing'},
  river:{bg:'#e4eef3',tree:.12,edge:.62,out:.48,rock:.06,bush:.06,snag:.02,drift:.1,title:'River crossing'},
  gorge:{bg:'#e6ecf0',tree:.09,edge:.45,out:.36,rock:.12,bush:.04,snag:.05,drift:.08,title:'Broken trestle'},
  pass:{bg:'#e9eff3',tree:.025,edge:.12,out:.1,rock:.15,bush:.02,snag:.02,drift:.18,title:'Rockslide'}
};
const ROCK=[['#c59a86','#8c6a5c','#684a40'],['#d3dbe2','#a9b4c0','#7a8795']];   // light, mid, dark: Ironpeak, Slatefall
const WALL=[['#b4938a','#93766d','#6e5550'],['#b8c2cc','#939faf','#6f7b8a']];
const WOOD=['#e2ae78','#c48550','#9a5d38'],OLD=['#b39270','#8f6e50','#6b503b'],BARK=['#a86f45','#7f4f30','#5a3825'];
const PLANK=['#f0c48c','#d7a06a','#b47a4c'],CANVAS=['#f6eedb','#e5d9bf','#cbbd9f'],RED=['#d0634c','#b5503e','#8c3a2e'];
const END='#e8b27a',RING='#b8744a',ICE=['#e6f5fb','#c6e4f1','#9fcbe0'],WATER=['#2c6a8e','#3d84aa','#7cc0dc'];
const TRODDEN='#dde6ec',TRODDEN_EDGE='#c8d6df',SHADE='#3b6da633',ROPE='#b04e35',NEEDLE='#2f6b5e';
const POSTS=[-80,-29,22],DY0=-86,DY1=28;

const clamp01=v=>v<0?0:v>1?1:v;
function rng(text){let h=2166136261;for(const ch of text)h=Math.imul(h^ch.charCodeAt(0),16777619);h>>>=0;return ()=>(h=Math.imul(h^h>>>15,2246822507)+1442695041>>>0)/4294967296}
const amp=y=>clamp01((Math.abs(y)-90)/160);
function trailY(x){const b=x>-230&&x<170?Math.sin(PI*(x+230)/400)**2:0;return 38*b+Math.sin(x*.011+1.3)*5+Math.sin(x*.029)*2.5}

// ---------------------------------------------------------------- primitives (world units, z up)
function M(x,y,z){c.moveTo((x-y)*K,(x+y)*.5-z)}
function T(x,y,z){c.lineTo((x-y)*K,(x+y)*.5-z)}
function seg(x0,y0,z0,x1,y1,z1,col,w){c.beginPath();M(x0,y0,z0);T(x1,y1,z1);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function beam(x0,y0,z0,x1,y1,z1,w,col){seg(x0,y0,z0,x1,y1,z1,ink,w+2);seg(x0,y0,z0,x1,y1,z1,col,w)}
function quad(x0,y0,z0,x1,y1,z1,x2,y2,z2,x3,y3,z3,col,edge,w=1.3){c.beginPath();M(x0,y0,z0);T(x1,y1,z1);T(x2,y2,z2);T(x3,y3,z3);c.closePath();fill(col,edge,w)}
function blk(x0,y0,z0,x1,y1,z1,pal,w=1.3,edge=ink){
  quad(x1,y0,z0,x1,y1,z0,x1,y1,z1,x1,y0,z1,pal[2],edge,w);
  quad(x0,y1,z0,x1,y1,z0,x1,y1,z1,x0,y1,z1,pal[1],edge,w);
  quad(x0,y0,z1,x1,y0,z1,x1,y1,z1,x0,y1,z1,pal[0],edge,w);
}
function ell(x,y,a,b,col,edge,w=1.3){c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);fill(col,edge,w)}
function tri(x0,y0,x1,y1,x2,y2,col,edge,w=1.2){c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.lineTo(x2,y2);c.closePath();fill(col,edge,w)}
function at(x,y,z=0){return (x-y)*K}
function up(x,y,z=0){return (x+y)*.5-z}
// A felled log; the cut end nearer the camera shows its rings.
function logAt(x0,y0,z0,x1,y1,z1,r,bark=BARK,snowy=true){
  seg(x0,y0,z0,x1,y1,z1,ink,r*2+2.2);seg(x0,y0,z0,x1,y1,z1,bark[1],r*2);
  seg(x0,y0,z0+r*.45,x1,y1,z1+r*.45,bark[0],r*.75);
  if(snowy)seg(x0,y0,z0+r*.95,x1,y1,z1+r*.95,snow,r*.7);
  const near=x1+y1>x0+y0,ex=near?x1:x0,ey=near?y1:y0,ez=near?z1:z0;
  ell(at(ex,ey),up(ex,ey,ez),r*1.02,r*.92,END,ink,1.2);ell(at(ex,ey),up(ex,ey,ez),r*.42,r*.38,RING);
}
function plane(){c.save();c.transform(K,.5,-K,.5,0,0)}
function pineAt(x,y,v,k){const s=treeSprite(v);c.drawImage(s.image,x-s.x*k,y-s.y*k,s.width*k,s.height*k)}
function stump(x,y,s){
  ell(x+2,y+1,8*s,3*s,SHADE);
  c.beginPath();c.moveTo(x-5*s,y);c.lineTo(x-5*s,y-6*s);c.ellipse(x,y-6*s,5*s,2.4*s,0,PI,0,false);c.lineTo(x+5*s,y);c.ellipse(x,y,5*s,2.4*s,0,0,PI,false);fill(BARK[1],ink,1.2);
  ell(x,y-6*s,5*s,2.4*s,END,ink,1.1);ell(x,y-6*s,2*s,1*s,RING);ell(x-1.5*s,y-6.6*s,2.4*s,1*s,snow);
}
function smoke(x,y,s,n,spd,rise){
  const t=elapsed*spd,f=t-Math.floor(t),base=c.globalAlpha;
  for(let i=0;i<n;i++){
    const p=(f+i/n)%1,r=(2.5+p*8)*s;
    c.globalAlpha=base*Math.min(1,(1-p)*1.6)*Math.min(1,p*8)*.8;
    ell(x+(p*p*22+Math.sin(p*5+i*2.1)*2.5)*s,y-(2+p*rise)*s,r,r*.85,'#e8eef4','#a8bccd',1);
  }
  c.globalAlpha=base;
}
function tongue(w,h,t,seed,col,edge){
  const a=Math.sin(t*12.3+seed)*h*.14,b=Math.sin(t*8.9+seed*1.7)*h*.12,d=Math.sin(t*6.1+seed*.6)*w*.25;
  c.beginPath();c.moveTo(-w,0);c.bezierCurveTo(-w*1.05,-h*.35,-w*.75+b,-h*.5,-w*.55+b,-h*.72);
  c.quadraticCurveTo(-w*.2,-h*.55,d+a,-h);c.quadraticCurveTo(w*.15,-h*.6,w*.5-b,-h*.66);
  c.bezierCurveTo(w*.75,-h*.45,w*1.05,-h*.3,w,0);c.quadraticCurveTo(0,h*.18,-w,0);fill(col,edge,1.4);
}
function flame(x,y,s){
  const t=elapsed;c.save();c.translate(x,y);c.scale(s,s);
  ell(0,0,10,3.6,'#ff6a2a');
  tongue(10,22+4*Math.sin(t*11),t,0,'#e2462c',ink);tongue(7.4,17+3*Math.sin(t*13),t+1.7,1,'#ff8a3d');
  tongue(4.8,12+2.4*Math.sin(t*15),t+3.1,2,'#ffd85e');ell(0,-2.5,2.6,2.8,'#fff4c2');
  c.restore();
}
function sparks(x,y,n,rise){
  const base=c.globalAlpha;
  for(let i=0;i<n;i++){
    const p=(elapsed*(.6+(i%4)*.11)+i*.618)%1,s=2*(1-p)+.6;
    c.globalAlpha=base*(1-p);c.fillStyle=i%3?'#ffd36b':'#ff8a3d';
    c.fillRect(x+Math.sin(p*6+i*2.4)*7*p+p*6-s/2,y-p*rise-s/2,s,s);
  }
  c.globalAlpha=base;
}
function drift(x,y,s){ell(x,y,s,s*.42,'#d5e3ec');ell(x-s*.18,y-s*.1,s*.72,s*.25,'#f5f9fc')}

// ---------------------------------------------------------------- cached frames
function slot(w,h,ox,oy){return {w,h,ox,oy,image:null,brush:null,rev:NaN,until:-1,phase:Math.random()}}
function sprite(s,x,y,fps,rev,paint,a,b,k=1){
  if(!s.image){
    s.image=document.createElement('canvas');
    s.image.width=Math.ceil(s.w*DENSITY);s.image.height=Math.ceil(s.h*DENSITY);s.brush=s.image.getContext('2d');
  }
  if(s.rev!==rev||s.until<0||fps&&(elapsed>=s.until||s.until>elapsed+1/fps)){
    const main=c;c=s.brush;c.save();
    try{
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,s.image.width,s.image.height);
      c.setTransform(DENSITY,0,0,DENSITY,s.ox*DENSITY,s.oy*DENSITY);c.lineJoin=c.lineCap='round';
      paint(a,b);
    }finally{c.restore();c=main}
    s.rev=rev;s.until=fps?(Math.floor(elapsed*fps-s.phase)+1+s.phase)/fps:Infinity;
  }
  c.drawImage(s.image,x-s.ox*k,y-s.oy*k,s.w*k,s.h*k);
}
function flipped(s,x,y,fps,rev,paint,a,b){c.save();c.translate(x,y);c.scale(-1,1);sprite(s,0,0,fps,rev,paint,a,b);c.restore()}

// Boulders, shrubs, reeds and snags are painted once and stamped at any size.
const rockSlots=[[],[]],bushSlots=[],reedSlots=[],snagSlots=[];
function rockPaint(v,pi){
  const pal=ROCK[pi],s=20,a=1+(v*37%10)/40,b=1-(v*53%10)/55;
  ell(4,3,s*1.2,s*.36,SHADE);
  poly([-s*a,0,-s*.85*a,-s*.7*b,-s*.35*a,-s*1.15*b,s*.4*a,-s*1.05*b,s*.95*a,-s*.45*b,s*a,0,s*.3*a,s*.3,-s*.5*a,s*.28],pal[1],ink);
  poly([s*.4*a,-s*1.05*b,s*.95*a,-s*.45*b,s*a,0,s*.3*a,s*.3,s*.1*a,-s*.4*b],pal[2]);
  poly([-s*.85*a,-s*.7*b,-s*.35*a,-s*1.15*b,s*.4*a,-s*1.05*b,s*.1*a,-s*.4*b,-s*.5*a,-s*.35*b],pal[0]);
  if(v%3!==2)line(-s*.2*a,-s*.3*b,s*.25*a,-s*.62*b,pal[2],1.2);
  poly([-s*.7*a,-s*.85*b,-s*.35*a,-s*1.15*b,s*.4*a,-s*1.05*b,s*.15*a,-s*.8*b,-s*.3*a,-s*.84*b],snow);
}
function rockAt(x,y,v,size,pi){sprite(rockSlots[pi][v]??=slot(64,50,32,36),x,y,0,0,rockPaint,v,pi,size/20)}
function bushPaint(v){
  ell(3,2,17,5,SHADE);
  for(let i=0;i<6;i++){const a=-2.4+i*.5+v*.1;line(0,0,Math.cos(a)*14,Math.sin(a)*12-2,'#6b4a3a',1.4)}
  ell(-4,-6,9,6,'#cfe1ec',ink,1.2);ell(5,-5,8,5.5,'#d9e9f2',ink,1.2);ell(0,-10,8,6,snow,ink,1.2);
  ell(-2,-11.5,4.5,2,'#ffffff');
  if(v)for(let i=0;i<4;i++)ell(-6+i*4,-6+(i%2)*3,1.4,1.4,'#c8413a');
}
function reedPaint(v){
  ell(2,1,11,3.4,SHADE);
  for(let i=0;i<7;i++){
    const x=-7+i*2.3+(v*i%3),h=14+(i*5+v*3)%9,lean=(i-3)*.9;
    line(x,0,x+lean,-h,'#8a7a4a',1.4);
    if(i%2===v%2){ell(x+lean,-h+3,1.4,3.4,'#6b4128',ink,.8);line(x+lean,-h,x+lean,-h-2.5,'#8a7a4a',1)}
    else line(x+lean,-h,x+lean*1.8+2,-h+5,'#b9a46a',1.1);
  }
  ell(0,-1,9,2.6,snow);
}
function snagPaint(v){
  ell(4,1,12,3.5,SHADE);
  box(-3,-46,6,46,'#8d8279',2,ink);box(-2,-44,2,42,'#b3a89c',1);
  line(0,-30,10,-38,ink,3.4);line(0,-30,10,-38,'#8d8279',1.8);
  line(0,-22,-9,-30-v*2,ink,3.4);line(0,-22,-9,-30-v*2,'#8d8279',1.8);
  line(0,-38,-6,-44,ink,3);line(0,-38,-6,-44,'#8d8279',1.4);
  ell(0,-46,3.6,1.6,snow);ell(7,-37,3,1.2,snow);ell(-7,-29,3,1.2,snow);
}

// ---------------------------------------------------------------- huskies
const COATS=[['#6f8394','#53677a','#c8553d'],['#b9764c','#93583a','#3f8f85'],['#3f4a5a','#2c3542','#e0a23a'],['#c3ccd4','#98a5b0','#c8553d'],['#59626f','#3d4551','#e0a23a'],['#8a6a4a','#6b4f36','#3f8f85'],['#d9dde2','#aab4bd','#7a4fa0'],['#4a3a30','#30251f','#c8553d']];
function leg(x0,y0,x1,y1,col){line(x0,y0,x1,y1,ink,3.8);line(x0,y0,x1,y1,col,2.3)}
function dogHead(x,y,coat,dark,t,pant,asleep){
  tri(x-3,y-2.6,x-1.6,y-10,x+1,y-3.6,dark,ink);
  tri(x,y-3.4,x+2.6,y-10.6,x+4.6,y-3,coat,ink);tri(x+2.1,y-4.4,x+2.7,y-8.4,x+3.7,y-4.2,'#e9a0a4');
  ell(x+1.5,y,5.2,4.6,coat,ink,1.2);
  ell(x+3,y+1.5,3.6,2.6,'#ffffff');ell(x+2.4,y-2.6,1,.7,'#ffffff');
  if(pant)ell(x+6.4,y+3.9+Math.sin(t*12)*.4,1.1,1.8,'#e7798a',ink,.8);
  ell(x+6.4,y+1.2,3.2,2.2,'#ffffff',ink,1.1);ell(x+9.3,y+.5,1.1,.9,ink);
  if(asleep)line(x+2.6,y-1,x+4.6,y-.8,ink,1);else ell(x+3.7,y-1,.9,1,ink);
}
// One husky facing screen-right with its feet at the origin. Pose 0 stands, 1 sits, 2 lies down.
function dogPaint(i,pose){
  const C=COATS[i%COATS.length],coat=C[0],dark=C[1],band=C[2],t=elapsed+i*1.7;
  const wag=Math.sin(t*(pose?3:10))*(pose===2?1:3),pant=pose<2&&Math.sin(t*.7+i)>-.3;
  if(pose===0){
    ell(1,.5,13,3.2,SHADE);
    leg(-7,-8,-8.5,0,dark);leg(7,-8,8.5,0,dark);
    c.beginPath();c.moveTo(-9,-12);c.quadraticCurveTo(-16,-17,-11+wag,-21.5);
    c.strokeStyle=ink;c.lineWidth=5;c.stroke();c.strokeStyle=coat;c.lineWidth=3.2;c.stroke();ell(-11+wag,-21.5,1.6,1.4,'#ffffff');
    ell(0,-11,10.5,5.6,coat,ink,1.2);ell(1.5,-8.3,7.5,2.5,'#ffffff');ell(-1,-14.2,7,2.3,dark);
    leg(-5,-8,-5,0,coat);leg(6,-8,6.5,0,coat);ell(-4.6,0,2,1,'#ffffff');ell(7,0,2,1,'#ffffff');
    line(5,-15.5,6.5,-6.5,band,2.4);line(-6,-16,5,-15.5,band,1.8);
    dogHead(9.5,-17,coat,dark,t,pant,false);
  }else if(pose===1){
    ell(0,.5,11,3,SHADE);
    c.beginPath();c.moveTo(-8,-2);c.quadraticCurveTo(-15,-1,-14,-6+wag*.3);
    c.strokeStyle=ink;c.lineWidth=5;c.stroke();c.strokeStyle=coat;c.lineWidth=3.2;c.stroke();
    leg(3,-9,3.5,0,dark);
    ell(-4,-5,6.5,5,coat,ink,1.2);
    c.beginPath();c.ellipse(0,-11.5,9.5,5.6,-1,0,TAU);fill(coat,ink,1.2);
    ell(3.6,-12,2.8,5.2,'#ffffff');
    leg(5.6,-9,6,0,coat);ell(6.5,0,2,1,'#ffffff');ell(-1,-.6,3.2,1.3,coat,ink,1);
    line(1.5,-17,6.5,-11,band,2.4);
    dogHead(6.5,-22,coat,dark,t,pant,false);
  }else{
    ell(0,.5,15,3.4,SHADE);
    c.beginPath();c.moveTo(-11,-2);c.quadraticCurveTo(-13,1.5,-4+wag*.3,1);
    c.strokeStyle=ink;c.lineWidth=5;c.stroke();c.strokeStyle=coat;c.lineWidth=3.2;c.stroke();
    ell(-1,-4.6,11.5,4.6,coat,ink,1.2);ell(-2,-7.4,8,1.9,dark);ell(1,-2.4,8,1.6,'#ffffff');
    ell(11,-.8,3.4,1.4,'#ffffff',ink,1);ell(8.5,.2,3.4,1.4,'#ffffff',ink,1);
    dogHead(9,-7,coat,dark,t,false,Math.sin(t*.3+i)<.4);
  }
}

// ---------------------------------------------------------------- structures
function tentPaint(){
  const x0=-18,x1=18,y0=-13,y1=13,h=12,R=30,zr=y=>R-(R-h+1)*(y/(y1+2));
  ell(3,4,38,15,SHADE);
  beam(x0-5,0,0,x0-5,0,R+2,1.4,BARK[1]);
  c.beginPath();M(x1,y0,0);T(x1,y1,0);T(x1,y1,h);T(x1,0,R);T(x1,y0,h);c.closePath();fill(CANVAS[2],ink,1.3);
  c.beginPath();M(x1,-6,0);T(x1,6,0);T(x1,0,21);c.closePath();fill('#5a4636',ink,1);
  tri(at(x1,-6),up(x1,-6),at(x1,-1),up(x1,-1,19),at(x1,-9),up(x1,-9,9),CANVAS[1],ink,1);
  tri(at(x1,6),up(x1,6),at(x1,1),up(x1,1,19),at(x1,9),up(x1,9,9),CANVAS[1],ink,1);
  quad(x0,y1,0,x1,y1,0,x1,y1,h,x0,y1,h,CANVAS[1],ink);
  quad(x0-2,y1+2,h-1,x1+2,y1+2,h-1,x1+2,0,R,x0-2,0,R,CANVAS[0],ink);
  for(let x=x0+6;x<x1;x+=6)seg(x,y1+2,h-1,x,0,R,'#ddd1b6',1);
  quad(x0-2,5,zr(5),x1+2,5,zr(5),x1+2,0,R,x0-2,0,R,snow,ink,1);
  beam(x0-5,0,R+.6,x1+5,0,R+.6,1.4,BARK[0]);
  beam(x1+5,0,0,x1+5,0,R+2,1.4,BARK[1]);
  for(const x of [x0+4,x1-4]){seg(x,y1+2,h-1,x,y1+12,0,'#8a7a66',.9);beam(x,y1+12,0,x,y1+12,3,.8,BARK[0])}
  beam(x0+8,4,zr(4),x0+8,4,zr(4)+12,2.4,'#56606c');
  smoke(at(x0+8,4),up(x0+8,4,zr(4)+13),.8,5,.28,44);
  blk(x1+5,y1-1,0,x1+15,y1+7,6,BARK);
  for(let i=0;i<3;i++)ell(at(x1+7+i*3.6,y1+7),up(x1+7+i*3.6,y1+7,1.8+(i%2)*2.4),1.8,1.6,END,ink,.8);
  ell(at(x1+10,y1+3),up(x1+10,y1+3,6.6),6,2,snow);
}
const RING_STONES=Array.from({length:10},(_,i)=>{const a=i/10*TAU+.3;return [Math.cos(a)*13,Math.sin(a)*13,3.6+(i*7%3)*.7]});
function stones(back,frozen){
  for(const [x,y,r] of RING_STONES)if(back===(x+y<0)){
    ell(at(x,y),up(x,y,1.5),r*1.2,r*.8,frozen?'#a3aebb':'#9aa3ad',ink,1.1);ell(at(x,y)-1,up(x,y,2.6),r*.6,r*.34,'#ccd3da');
    if(frozen)ell(at(x,y),up(x,y,3.4),r*.8,r*.32,snow);
  }
}
function firePaint(lit){
  ell(0,2,28,11,SHADE);
  ell(0,0,19,9,lit?'#6b5446':'#c3d1db');ell(0,0,12,5.6,lit?'#3d2e28':'#aab5bd');
  stones(true,!lit);
  if(lit){
    for(let i=0;i<5;i++){const a=i/5*TAU+.25,x=Math.cos(a)*8,y=Math.sin(a)*8;if(x+y<0)beam(x,y,0,0,0,14,2.2,BARK[1])}
    flame(0,-1,.85);
    for(let i=0;i<5;i++){const a=i/5*TAU+.25,x=Math.cos(a)*8,y=Math.sin(a)*8;if(x+y>=0)beam(x,y,0,x*.2,y*.2,11,2.2,BARK[0])}
    sparks(0,-14,6,46);
  }else{
    logAt(-7,-1,1.6,6,-1,1.6,2.2,['#5d4a41','#3b2e29','#251d1a'],true);
    ell(0,-2,7,2.6,snow);
  }
  stones(false,!lit);
  beam(-12,-8,0,0,0,30,1.3,BARK[1]);beam(10,-11,0,0,0,30,1.3,BARK[1]);
  line(0,-30,0,-19,'#4a4f5a',1.1);
  c.beginPath();c.moveTo(-5.5,-19);c.lineTo(5.5,-19);c.lineTo(4.5,-12);c.quadraticCurveTo(0,-9.5,-4.5,-12);c.closePath();fill('#3a3f4a',ink,1.2);
  ell(0,-19,5.5,1.6,lit?'#c9d3dc':'#e9f0f4',ink,1);
  beam(2,12,0,0,0,30,1.3,BARK[0]);
  if(lit)smoke(0,-34,.7,5,.32,40);
  logAt(-2,24,3,18,24,3,3.2);
  logAt(22,-22,3,24,-4,3,3);
}
function claimPaint(){
  ell(0,2,30,12,SHADE);
  const pts=[[-30,-24],[28,-24],[28,22],[-30,22]];
  c.setLineDash([4,3]);c.beginPath();for(const [x,y] of pts)T(x,y,5);c.closePath();c.strokeStyle='#c0433a';c.lineWidth=1.4;c.stroke();c.setLineDash([]);
  for(const [x,y] of pts){beam(x,y,0,x,y,10,1.4,PLANK[1]);tri(at(x,y),up(x,y,10),at(x,y)+6,up(x,y,8.5),at(x,y),up(x,y,7),'#e0503c')}
  ell(0,0,15,7,'#c3d1db');stones(true,true);ell(0,0,8,3.6,snow);stones(false,true);
  logAt(-20,10,3,-6,14,3,3.4,['#8a5d8a','#6b4569','#4e3150'],false);
  blk(8,8,0,18,16,10,['#c49a5e','#a07a44','#7f5f35']);ell(at(13,12),up(13,12,10.5),6,2,snow);
  beam(-18,-14,0,-18,-14,24,1.6,PLANK[2]);
  box(at(-18,-14)-12,up(-18,-14,32),24,12,'#f1d4a2',2,ink);
  text('CLAIM',at(-18,-14),up(-18,-14,26),7,ink);
}
function cachePaint(stock){
  ell(2,3,32,12,SHADE);
  for(const [x,y] of [[-9,-9],[9,-9],[-9,9],[9,9]]){
    beam(x,y,0,x,y,30,2.6,BARK[1]);seg(x,y,12,x,y,19,ink,6.2);seg(x,y,12,x,y,19,'#c9d3db',4.4);seg(x,y,17.6,x,y,18.4,'#eef4f8',4.4);
  }
  blk(-14,-14,28,14,14,31,PLANK);
  blk(-11,-11,31,11,11,47,OLD);
  for(let z=35;z<47;z+=4){seg(11,-11,z,11,11,z,'#5b3428',1);seg(-11,11,z,11,11,z,'#5b3428',1)}
  quad(11,-5,31,11,5,31,11,5,43,11,-5,43,'#6b503b',ink,1);
  quad(11,-11,47,11,11,47,11,0,58,11,0,58,OLD[2],ink);
  quad(-13,14,45.5,13,14,45.5,13,0,58,-13,0,58,'#7b5a3e',ink);
  quad(-13,7,51.7,13,7,51.7,13,0,58,-13,0,58,snow,ink,1);
  for(let i=0;i<5;i++)seg(-12+i*6,14.2,45,-12+i*6+.4,14.2,41.5-(i%2),'#e6f6ff',1.4);
  beam(-4,25,0,-4,14,31,1.3,BARK[0]);beam(5,25,0,5,14,31,1.3,BARK[0]);
  for(let k=1;k<5;k++){const t=k/5;seg(-4,25-11*t,31*t,5,25-11*t,31*t,BARK[0],1.4)}
  let slot=0;
  for(let k=0;k<stock.length&&slot<3;k++)if(stock[k]>0){
    const [x,y]=PILE_AT[slot++];
    c.save();c.translate(at(x,y),up(x,y));c.scale(.55,.55);drawPile(k,stock[k],20);c.restore();
  }
}
const PILE_AT=[[-32,24],[26,30],[-6,40]];
function doghouse(x,y){
  ell(at(x,y)+2,up(x,y)+2,15,5,SHADE);
  blk(x-7,y-6,0,x+7,y+6,9,RED,1.2);
  c.beginPath();M(x+7,y-6,9);T(x+7,y+6,9);T(x+7,y,15);c.closePath();fill(RED[2],ink,1.2);
  c.beginPath();M(x+7,y-3,0);T(x+7,y+3,0);T(x+7,y+3,5);T(x+7,y,7.6);T(x+7,y-3,5);c.closePath();fill('#2e2630',ink,1);
  quad(x-8.5,y+8,8,x+8.5,y+8,8,x+8.5,y,15.5,x-8.5,y,15.5,'#7b4b36',ink,1.2);
  quad(x-8.5,y+3.4,12.3,x+8.5,y+3.4,12.3,x+8.5,y,15.5,x-8.5,y,15.5,snow,ink,1);
  ell(at(x+11,y),up(x+11,y),5,2,'#e8c46a');line(at(x+9,y-2),up(x+9,y-2)-1,at(x+13,y+1),up(x+13,y+1)-1,'#c99a3a',1);
}
function kennelPaint(){
  ell(0,4,46,16,SHADE);
  for(const [x,y] of [[-34,22],[-4,28],[26,26],[40,4]])beam(x,y,0,x,y,7,1.2,OLD[1]);
  seg(-34,22,6,-4,28,5,'#6b5a48',1.1);seg(-4,28,5,26,26,5,'#6b5a48',1.1);seg(26,26,5,40,4,6,'#6b5a48',1.1);
  doghouse(-24,-8);doghouse(2,-24);doghouse(16,8);
  for(const [x,y] of [[-14,20],[10,22]]){ell(at(x,y),up(x,y),4,1.8,'#56606c',ink,1);ell(at(x,y),up(x,y)-.6,2.8,1,'#a9774a')}
  blk(28,-16,0,40,-6,6,['#f0d48a','#d8b464','#b8913f']);ell(at(34,-11),up(34,-11,6.4),6,2,snow);
}
function rackPaint(fish){
  for(const y of [16,36]){beam(-30,y-3,0,-30,y,22,1.4,BARK[1]);beam(-30,y+3,0,-30,y,22,1.4,BARK[1])}
  beam(-30,14,21,-30,38,21,1.6,BARK[0]);
  if(fish)for(let y=19;y<35;y+=3.2){
    const x=at(-30,y),z=up(-30,y,20);
    line(x,z,x,z+3,'#6b5a48',.8);ell(x,z+7,1.8,4.2,y%2?'#e58c5a':'#b9c6d0',ink,.9);tri(x-2,z+11,x+2,z+11,x,z+8.6,'#8a5a3a',ink,.8);
  }else{
    quad(-30,18,4,-30,34,4,-30,34,19,-30,18,19,'#c9a070',ink,1.2);
    for(let y=20;y<34;y+=3)seg(-30,y,4,-30,y,19,'#a07a50',.8);
    seg(-30,26,6,-30,26,17,'#7a5a3a',1);
  }
}
function lodgePaint(fish){
  c.save();c.scale(1.45,1.45);villageArt.cabin(fish?1:2);c.restore();
  rackPaint(fish);
  if(!fish){
    const x=at(14,13)+0,y=up(14,13,38);
    line(x,y,x-7,y-8,'#efe4c8',1.8);line(x,y,x+7,y-8,'#efe4c8',1.8);line(x-4,y-4,x-7,y-3,'#efe4c8',1.4);line(x+4,y-4,x+7,y-3,'#efe4c8',1.4);
  }else for(let i=0;i<2;i++){const x=24+i*7,y=-24;blk(x-3,y-3,0,x+3,y+3,8,['#c48a58','#a5693f','#7b4b30']);ell(at(x,y),up(x,y,8.4),4.2,1.6,snow)}
}
function platformPaint(name){
  ell(4,6,60,20,SHADE);
  blk(-55,-12,0,55,12,6,PLANK);
  for(let x=-47;x<55;x+=8)seg(x,-12,6,x,12,6,PLANK[2],.8);
  seg(-55,12,6,55,12,6,'#f8feff',2);
  blk(-8,-9,6,4,1,14,WOOD);blk(6,-8,6,15,0,12,PLANK);ell(at(-2,-4),up(-2,-4,14.6),6,2,snow);
  beam(-34,-8,6,-34,-8,30,1.4,BARK[1]);beam(-14,-8,6,-14,-8,30,1.4,BARK[1]);
  c.save();c.translate(at(-24,-8),up(-24,-8,34));c.transform(1,.5*0+.58,0,1,0,0);
  box(-18,-6,36,12,'#6a3f2c',2,ink);c.font='900 6.5px ui-rounded,system-ui,sans-serif';c.fillStyle='#ffe9b3';c.textAlign='center';c.textBaseline='middle';
  c.fillText(name.length>14?name.slice(0,13)+'…':name,0,.4);c.restore();
  c.save();c.translate(at(44,-6),up(44,-6,6));c.scale(.62,.62);lampPost();c.restore();
}
function exitPaint(label){
  ell(4,3,26,9,SHADE);
  for(let i=0;i<4;i++)ell(at(12,-14),up(12,-14,3+i*5),7-i*1.4,4-i*.6,i%2?'#a9b4c0':'#8d97a6',ink,1.1);
  ell(at(12,-14),up(12,-14,21),2.5,1,snow);
  beam(-8,12,0,-8,12,40,1.2,'#d23f34');
  const x=at(-8,12),y=up(-8,12,40),w=Math.sin(elapsed*7)*2;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+7,y+1+w,x+14,y+3+w*1.5);c.lineTo(x,y+8);c.closePath();fill('#f2c230',ink,1);
  signpost(label);
}
function sledPaint(kinds){
  ell(at(30,0)+3,up(30,0)+3,40,12,SHADE);
  for(const y of [-8,8]){
    c.beginPath();M(-2,y,1);T(46,y,1);c.quadraticCurveTo(at(56,y),up(56,y,1),at(55,y),up(55,y,11));
    c.strokeStyle=ink;c.lineWidth=3.6;c.stroke();c.strokeStyle=y<0?'#6a4330':'#8d5137';c.lineWidth=2;c.stroke();
    if(y<0)for(const x of [6,18,30,42])beam(x,y,1,x,y,9,1.1,'#a76a3e');
  }
  quad(2,-9,9,46,-9,9,46,9,9,2,9,9,'#be7950',ink);
  blk(7,-7,9,40,7,19,['#6aa5aa','#4d8a92','#3d7078']);
  seg(15,7,9,15,7,19,'#e9d7b0',1.4);seg(30,7,9,30,7,19,'#e9d7b0',1.4);
  for(const x of [6,18,30,42])beam(x,8,1,x,8,9,1.1,'#a76a3e');
  beam(1,-8,9,-3,-8,27,1.3,'#794941');beam(1,8,9,-3,8,27,1.3,'#794941');beam(-3,-9,27,-3,9,27,1.8,'#794941');
  for(let i=0;i<kinds.length;i++)if(kinds[i]>=0){c.save();c.translate(at(14+i*11,0),up(14+i*11,0,23));c.scale(.42,.42);item(kinds[i]);c.restore()}
}
function denPaint(occupied){
  ell(2,4,40,13,SHADE);
  for(const [x,y,s,v] of [[-22,-10,15,1],[16,-20,17,3],[-4,-24,19,0]])c.save(),c.translate(at(x,y),up(x,y)),c.scale(s/20,s/20),rockPaint(v,0),c.restore();
  c.beginPath();c.ellipse(4,-6,12,9,0,PI,0,false);c.lineTo(16,0);c.lineTo(-8,0);c.closePath();fill('#2a2628',ink,1.4);
  ell(4,-1,12,3,'#4a3e3e');
  for(const [x,y,s,v] of [[-20,14,11,4],[24,6,12,5]])c.save(),c.translate(at(x,y),up(x,y)),c.scale(s/20,s/20),rockPaint(v,0),c.restore();
  if(occupied){line(-6,6,2,8,'#efe4c8',1.8);ell(-6,6,1.4,1,'#efe4c8');ell(2,8,1.4,1,'#efe4c8')}
  else ell(4,-1,10,3,snow,'#b6cddd',1);
}
function lumberPaint(n){
  ell(4,4,32,10,SHADE);
  for(let i=0;i<n;i++){const layer=i>>1,side=i&1;blk(-22,side?1:-8,layer*3.4,12,side?8:-1,layer*3.4+3.2,PLANK,1.1)}
  if(n)ell(at(-5,0),up(-5,0,(n+1>>1)*3.4+.6),14,2.6,snow);
  beam(20,6,0,22,10,9,1.2,OLD[1]);beam(24,6,0,22,10,9,1.2,OLD[1]);beam(20,16,0,22,12,9,1.2,OLD[1]);beam(24,16,0,22,12,9,1.2,OLD[1]);
  beam(22,4,9,22,18,9,1.8,PLANK[1]);
}

// ---------------------------------------------------------------- layout: geometry, scatter and paths (once per camp)
const I_TREE=0,I_ROCK=1,I_BUSH=2,I_REEDS=3,I_STUMP=4,I_SNAG=5,I_GROVE=6,I_WAND=7,I_FLAG=8,I_ICE=9;
const F_DRIFT=0,F_SASTRUGI=1,F_PATCH=2,F_DEBRIS=3,F_TWIG=4;
const LAKE=[-130,-1100,-120,-420,-95,-300,-70,-230,-35,-175,45,-115,100,-55,145,20,190,80,250,102,310,88,360,50,385,0,392,-60,420,-140,470,-230,520,-330,560,-440,580,-1100];
const LAKE_HOLES=[[150,-190,15],[305,-168,19],[338,-58,10],[120,-330,22],[440,-300,17]];
const TRUNKS=[[195,28,240,62,4.2],[175,-70,208,58,7],[236,-84,286,36,5.6],[265,56,214,-56,8],[302,-62,252,44,6.2]];
const ICE_HOLES=[[196,-14],[236,-26],[272,-6],[208,24],[250,18],[286,36]];
function inPoly(p,x,y){
  let inside=false;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const xi=p[i],yi=p[i+1],xj=p[j],yj=p[j+1];
    if(yi>y!==yj>y&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
  }
  return inside;
}
function segDist(px,py,x0,y0,x1,y1){
  const dx=x1-x0,dy=y1-y0,t=clamp01(((px-x0)*dx+(py-y0)*dy)/(dx*dx+dy*dy||1));
  return Math.hypot(px-x0-dx*t,py-y0-dy*t);
}
function polyDist(p,x,y){let d=Infinity;for(let i=0;i<p.length-2;i+=2)d=Math.min(d,segDist(x,y,p[i],p[i+1],p[i+2],p[i+3]));return d}
function smoothPath(p){
  const path=new Path2D(),n=p.length/2;
  path.moveTo((p[0]+p[2])/2,(p[1]+p[3])/2);
  for(let i=1;i<=n;i++){const a=i%n*2,b=(i+1)%n*2;path.quadraticCurveTo(p[a],p[a+1],(p[a]+p[b])/2,(p[a+1]+p[b+1])/2)}
  path.closePath();return path;
}
function screenLine(path,fn,from,to,step,first){
  for(let v=from;v<=to;v+=step){const [x,y,z]=fn(v);const X=(x-y)*K,Y=(x+y)*.5-z;if(first&&v===from)path.moveTo(X,Y);else path.lineTo(X,Y)}
}
const scratch=[0,0,0];
function P3(x,y,z){scratch[0]=x;scratch[1]=y;scratch[2]=z;return scratch}

// Keep only the active scene's paths and sprite canvases, not all twenty camps.
let currentLayout;
function layoutOf(camp){
  const bearing=trailProgress(state,camp.site).bearing;
  if(currentLayout?.camp===camp&&currentLayout.bearing===bearing)return currentLayout;
  const biome=camp.biome,cfg=CFG[biome],fish=camp.food===2;
  const pts={};
  for(const p of trailPoints(camp))pts[p.kind]=p;
  const atp={};
  for(const k in pts)atp[k]={x:(pts[k].x-pts[k].y)*K,y:(pts[k].x+pts[k].y)/2};
  const list=trailFor(camp.site),nx=list?.[camp.index+1];
  const L={camp,bearing,title:camp.title(state),biome,cfg,fish,pts,at:atp,bg:cfg.bg,pi:fish?1:0,next:nx?nx.title(state):'Trail end',
    exitSlot:slot(140,96,40,72),platformSlot:slot(150,110,75,72),tags:{},deck:null};
  geometry(L);paths(L);scatter(L);
  currentLayout=L;return L;
}
function geometry(L){
  const b=L.biome;
  if(b==='lake'){
    L.lakePath=smoothPath(LAKE);L.water=(x,y)=>inPoly(LAKE,x,y);
    const r=rng('ice'+L.title);
    L.polish=new Path2D();L.cracks=new Path2D();
    for(let i=0;i<14;i++){const x=40+r()*420,y=-300+r()*360;if(L.water(x,y))L.polish.ellipse(x,y,50+r()*70,5+r()*7,-.5+r()*.3,0,TAU)}
    for(let i=0;i<16;i++){
      let x=60+r()*360,y=-280+r()*340;if(!L.water(x,y))continue;
      L.cracks.moveTo(x,y);
      for(let j=0;j<5;j++){x+=(r()-.3)*40;y+=(r()-.5)*34;if(!L.water(x,y))break;L.cracks.lineTo(x,y)}
    }
  }else if(b==='river'||b==='gorge'){
    if(b==='river'){
      L.left=y=>290+amp(y)*(Math.sin(y*.006+.7)*22+Math.sin(y*.017)*7);
      L.right=y=>380+amp(y)*(Math.sin(y*.005+2.1)*20+Math.sin(y*.015+1)*6);
      L.deck={x0:258,x1:412,z:5};
      const f=L.pts.food;L.pond={x:f.x-8,y:f.y-6,r:74};
    }else{
      L.left=y=>270+amp(y)*(Math.sin(y*.007+.3)*26+Math.sin(y*.019+2)*8);
      L.right=y=>395+amp(y)*(Math.sin(y*.006+1.7)*24+Math.sin(y*.021)*7);
      L.deck={x0:252,x1:414,z:0};
    }
    const Lf=L.left,Rf=L.right,ys=-1400,ye=1400;
    const band=new Path2D();
    band.moveTo(Lf(ys),ys);for(let y=ys;y<=ye;y+=25)band.lineTo(Lf(y),y);for(let y=ye;y>=ys;y-=25)band.lineTo(Rf(y),y);band.closePath();
    L.band=band;
    const leftTop=y=>P3(Lf(y),y,0),rightTop=y=>P3(Rf(y),y,0);
    L.lipL=new Path2D();screenLine(L.lipL,leftTop,ys,ye,25,true);
    L.lipR=new Path2D();screenLine(L.lipR,rightTop,ys,ye,25,true);
    if(b==='river'){
      const ch=new Path2D();
      ch.moveTo(Lf(ys)+14,ys);for(let y=ys;y<=ye;y+=25)ch.lineTo(Lf(y)+14+Math.sin(y*.03)*4,y);for(let y=ye;y>=ys;y-=25)ch.lineTo(Rf(y)-12+Math.sin(y*.027+1)*4,y);ch.closePath();
      L.channel=ch;
      L.bank=new Path2D();screenLine(L.bank,leftTop,ys,ye,25,true);screenLine(L.bank,y=>P3(Lf(-y),-y,-9),ys,ye,25,false);L.bank.closePath();
      const p=L.pond,pond=new Path2D(),pr=rng('pond');
      for(let i=0;i<=24;i++){const a=i/24*TAU,r=p.r*(.85+(i%24?pr()*.18:.1));i?pond.lineTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.82):pond.moveTo(p.x+r,p.y)}
      pond.closePath();L.pondPath=pond;
      const r=rng('flow');L.streaks=new Float32Array(30*3);L.floes=new Float32Array(8*4);
      for(let i=0;i<30;i++){L.streaks[i*3]=.15+r()*.7;L.streaks[i*3+1]=r();L.streaks[i*3+2]=10+r()*18}
      for(let i=0;i<8;i++){L.floes[i*4]=.2+r()*.6;L.floes[i*4+1]=r();L.floes[i*4+2]=7+r()*9;L.floes[i*4+3]=r()*TAU}
    }else{
      const D=GORGE_D;
      L.interior=new Path2D();screenLine(L.interior,leftTop,ys,ye,25,true);screenLine(L.interior,y=>P3(Rf(-y),-y,0),ys,ye,25,false);L.interior.closePath();
      L.face=new Path2D();screenLine(L.face,leftTop,ys,ye,25,true);screenLine(L.face,y=>P3(Lf(-y),-y,-D),ys,ye,25,false);L.face.closePath();
      L.strata=new Path2D();
      for(const fr of [.24,.46,.7,.88]){screenLine(L.strata,y=>P3(Lf(y),y,-D*fr+Math.sin(y*.04+fr*9)*3),ys,ye,20,true)}
      L.ledges=new Path2D();
      const r=rng('ledge');
      for(let i=0;i<80;i++){const y=ys+r()*(ye-ys),z=-D*(.15+r()*.7),len=14+r()*30;L.ledges.moveTo(...xy(Lf(y),y,z));L.ledges.lineTo(...xy(Lf(y+len),y+len,z-len*.05))}
      L.icicles=new Path2D();
      for(let y=ys;y<ye;y+=14){const [x0,y0]=xy(Lf(y),y,0),[x1,y1]=xy(Lf(y+6),y+6,0),m=xy(Lf(y+3),y+3,-5-(Math.abs(Math.sin(y*1.7))*7));L.icicles.moveTo(x0,y0);L.icicles.lineTo(m[0],m[1]);L.icicles.lineTo(x1,y1);L.icicles.closePath()}
      L.creek=new Path2D();screenLine(L.creek,y=>P3((Lf(y)+Rf(y))/2+8+Math.sin(y*.02)*14,y,-D),ys,ye,20,true);
      L.east=new Path2D();L.east.moveTo(Rf(ys),ys);for(let y=ys;y<=ye;y+=25)L.east.lineTo(Rf(y),y);L.east.lineTo(2800,ye);L.east.lineTo(2800,ys);L.east.closePath();
    }
  }else if(b==='pass'){
    const nw=L.nw=x=>-265+Math.sin(x*.012+.4)*8+Math.sin(x*.031)*4;
    const nh=L.nh=x=>82+Math.sin(x*.008+1.1)*24+Math.sin(x*.023+.3)*12;
    const se=L.se=x=>292+Math.sin(x*.01+2)*8,xs=-1600,xe=1800;
    L.lift=(x,y)=>nh(x)+(nw(x)-y)*.35;
    L.terrace=new Path2D();screenLine(L.terrace,x=>P3(x,nw(x),nh(x)),xs,xe,25,true);screenLine(L.terrace,x=>P3(-x+xs+xe,-1700,L.lift(-x+xs+xe,-1700)),xs,xe,50,false);L.terrace.closePath();
    L.wall=new Path2D();screenLine(L.wall,x=>P3(x,nw(x),nh(x)),xs,xe,20,true);screenLine(L.wall,x=>P3(-x+xs+xe,nw(-x+xs+xe),0),xs,xe,20,false);L.wall.closePath();
    L.strata=new Path2D();
    for(const fr of [.22,.45,.68])screenLine(L.strata,x=>P3(x,nw(x),nh(x)*fr+Math.sin(x*.05+fr*7)*3),xs,xe,20,true);
    L.lip=new Path2D();screenLine(L.lip,x=>P3(x,nw(x),nh(x)),xs,xe,20,true);
    L.ledges=new Path2D();L.cracks=new Path2D();
    const r=rng('pass');
    for(let i=0;i<120;i++){const x=xs+r()*(xe-xs),fr=.2+r()*.6,len=12+r()*30,z=nh(x)*fr;L.ledges.moveTo(...xy(x,nw(x),z));L.ledges.lineTo(...xy(x+len,nw(x+len),z+len*.06))}
    for(let i=0;i<90;i++){const x=xs+r()*(xe-xs),fr=r()*.6;L.cracks.moveTo(...xy(x,nw(x),nh(x)*fr));L.cracks.lineTo(...xy(x+3,nw(x+3),nh(x)*(fr+.15+r()*.2)))}
    L.scar=new Path2D();screenLine(L.scar,x=>P3(x,nw(x),nh(x)-3),170,300,10,true);screenLine(L.scar,x=>P3(470-x,nw(470-x),4+Math.sin(x)*2),190,280,10,false);L.scar.closePath();
    L.valley=new Path2D();screenLine(L.valley,x=>P3(x,se(x),-PASS_DROP),xs,xe,25,true);L.valley.lineTo(...xy(xe,1800,-PASS_DROP));L.valley.lineTo(...xy(xs,1800,-PASS_DROP));L.valley.closePath();
    L.cliff=new Path2D();screenLine(L.cliff,x=>P3(x,se(x),0),xs,xe,20,true);screenLine(L.cliff,x=>P3(-x+xs+xe,se(-x+xs+xe),-PASS_DROP),xs,xe,20,false);L.cliff.closePath();
    L.haze=new Path2D();screenLine(L.haze,x=>P3(x,se(x),-PASS_DROP*.45),xs,xe,20,true);screenLine(L.haze,x=>P3(-x+xs+xe,se(-x+xs+xe),-PASS_DROP),xs,xe,20,false);L.haze.closePath();
    L.edge=new Path2D();screenLine(L.edge,x=>P3(x,se(x),0),xs,xe,20,true);
    L.cliffStrata=new Path2D();for(const fr of [.2,.38,.6])screenLine(L.cliffStrata,x=>P3(x,se(x),-PASS_DROP*fr+Math.sin(x*.04+fr*5)*4),xs,xe,20,true);
    L.peaks=[];
    L.range=new Path2D();
    {const y=-1100;let first=true;for(let x=-1700;x<=2000;x+=60){const lift=L.lift(x,y)+120+Math.abs(Math.sin(x*.013))*120+Math.sin(x*.041)*30;const p=xy(x,y,lift);first?L.range.moveTo(...p):L.range.lineTo(...p);first=false}
     L.range.lineTo(...xy(2000,y,0));L.range.lineTo(...xy(-1700,y,0));L.range.closePath()}
    for(const [x,H,hw] of [[-760,300,260],[-420,380,300],[-80,330,250],[240,420,320],[560,350,270],[900,400,300],[1220,320,260]]){
      const y=-650,[bx,by]=xy(x,y,L.lift(x,y)),lit=new Path2D(),dark=new Path2D(),cap=new Path2D(),rocks=new Path2D();
      lit.moveTo(bx-hw,by);lit.lineTo(bx-hw*.55,by-H*.45);lit.lineTo(bx-hw*.3,by-H*.62);lit.lineTo(bx,by-H);lit.lineTo(bx+hw*.08,by-H*.5);lit.lineTo(bx+hw*.12,by);lit.closePath();
      dark.moveTo(bx,by-H);dark.lineTo(bx+hw*.4,by-H*.6);dark.lineTo(bx+hw*.62,by-H*.45);dark.lineTo(bx+hw*.95,by);dark.lineTo(bx+hw*.12,by);dark.lineTo(bx+hw*.08,by-H*.5);dark.closePath();
      cap.moveTo(bx,by-H);cap.lineTo(bx+hw*.4,by-H*.6);cap.lineTo(bx+hw*.28,by-H*.56);cap.lineTo(bx+hw*.16,by-H*.66);cap.lineTo(bx+hw*.05,by-H*.58);cap.lineTo(bx-hw*.08,by-H*.7);cap.lineTo(bx-hw*.22,by-H*.6);cap.lineTo(bx-hw*.3,by-H*.62);cap.closePath();
      for(let i=0;i<4;i++){const u=-.4+i*.27,v=.2+(i%2)*.12;rocks.moveTo(bx+hw*u,by-H*v);rocks.lineTo(bx+hw*(u+.06),by-H*(v+.18));rocks.lineTo(bx+hw*(u+.1),by-H*v);rocks.closePath()}
      L.peaks.push({lit,dark,cap,rocks,x:bx,y:by-H});
    }
  }
}
function xy(x,y,z){return [(x-y)*K,(x+y)*.5-z]}
function gapAt(L,x,y){return L.left&&x>L.left(y)-4&&x<L.right(y)+4}
function paths(L){
  const b=L.biome,land=new Path2D(),ice=new Path2D(),tracks=new Path2D();
  let mode=-1;
  const lines=[[],[],[]];
  const flush=()=>{
    const pts=lines[0];
    if(pts.length>2){
      const path=mode===1?ice:land;
      path.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)path.lineTo(pts[i],pts[i+1]);
      for(let o=1;o<3;o++){const q=lines[o];tracks.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)tracks.lineTo(q[i],q[i+1])}
    }
    lines[0]=[];lines[1]=[];lines[2]=[];
  };
  for(let x=-1300;x<=1500;x+=10){
    const y=trailY(x),gap=L.deck?x>L.deck.x0+2&&x<L.deck.x1-2:false;
    const m=gap?2:L.water&&L.water(x,y)?1:0;
    if(m!==mode){if(mode>=0&&mode<2)lines[0].push(x,y),lines[1].push(x,y-7),lines[2].push(x,y+7);flush();mode=m}
    if(m<2){lines[0].push(x,y);lines[1].push(x,y-7);lines[2].push(x,y+7)}
  }
  flush();
  L.trail=land;L.iceTrail=ice;L.tracks=tracks;
  const branches=new Path2D(),segs=[];
  for(const [k,sx0,bend] of [['kennel',-110,-16],['food',70,34],['lodge',20,14],['cache',-150,-10]]){
    const p=L.pts[k],x0=sx0,y0=trailY(sx0),mx=(x0+p.x)/2+bend,my=(y0+p.y)/2;
    branches.moveTo(x0,y0);branches.quadraticCurveTo(mx,my,p.x,p.y);
    segs.push(x0,y0,mx,my,mx,my,p.x,p.y);
  }
  L.branches=branches;L.segs=segs;
  const ties=new Path2D(),rails=new Path2D(),cause=new Path2D();
  const d=L.deck;
  let open=false;
  for(let x=-1300;x<=1500;x+=9){
    const inGap=d&&x>d.x0&&x<d.x1;
    if(inGap){open=false;continue}
    ties.moveTo(x,RAIL_Y-9);ties.lineTo(x,RAIL_Y+9);
  }
  for(const o of [-4.5,4.5]){
    if(d){rails.moveTo(-1300,RAIL_Y+o);rails.lineTo(d.x0,RAIL_Y+o);rails.moveTo(d.x1,RAIL_Y+o);rails.lineTo(1500,RAIL_Y+o)}
    else{rails.moveTo(-1300,RAIL_Y+o);rails.lineTo(1500,RAIL_Y+o)}
  }
  if(L.water){let on=false;for(let x=-200;x<=700;x+=10){const w=L.water(x,RAIL_Y);if(w&&!on){cause.moveTo(x-12,RAIL_Y);on=true}else if(!w&&on){cause.lineTo(x+12,RAIL_Y);on=false}}}
  L.ties=ties;L.rails=rails;L.cause=cause;
}
function blocked(L,x,y){
  if(Math.abs(y-trailY(x))<36||Math.abs(y-RAIL_Y)<17)return 1;
  for(const k in CLEAR){const p=L.pts[k],r=CLEAR[k];if((x-p.x)*(x-p.x)+(y-p.y)*(y-p.y)<r*r)return 1}
  if(x>-292&&x<-74&&y>146&&y<212||x>-100&&x<40&&y>-110&&y<-60)return 1;
  const s=L.segs;for(let i=0;i<s.length;i+=4)if(segDist(x,y,s[i],s[i+1],s[i+2],s[i+3])<17)return 1;
  const b=L.biome;
  if(b==='lake'){const d=polyDist(LAKE,x,y);if(L.water(x,y))return d<24?2:1;if(d<14)return 2}
  else if(b==='river'){
    const a=L.left(y),e=L.right(y);if(x>a-14&&x<e+12)return 1;
    const p=L.pond,dd=Math.hypot(x-p.x,(y-p.y)/.82);if(dd<p.r*1.02)return dd>p.r*.8?2:1;if(dd<p.r*1.18)return 2;
  }
  else if(b==='gorge'){if(x>L.left(y)-16&&x<L.right(y)+14)return 1}
  else if(b==='forest'){if(x>150&&x<325&&y>-100&&y<100)return 1}
  else if(b==='pass'){if(x>150&&x<330&&y>-175&&y<85)return 1}
  return 0;
}
function scatter(L){
  const r=rng(L.title+L.biome),cfg=L.cfg,items=[],flats=[],minis=[],b=L.biome;
  const add=(x,y,k,v,s,lift=0)=>items.push({x:(x-y)*K,y:(x+y)/2-lift,k,v,s});
  const flat=(x,y,k,v,s,lift=0)=>flats.push({x:(x-y)*K,y:(x+y)/2-lift,k,v,s});
  for(let gx=-1150;gx<1350;gx+=46)for(let gy=-1050;gy<1050;gy+=46){
    const x=gx+(r()-.5)*42,y=gy+(r()-.5)*42,roll=r(),v=Math.floor(r()*6),s=r();
    const inside=x>-345&&x<510&&y>-275&&y<275,edge=!inside&&x>-480&&x<650&&y>-410&&y<410;
    let lift=0;
    if(b==='pass'){
      const base=L.nw(x),edgeY=L.se(x);
      if(y>base-24&&y<base+14)continue;
      if(y<base)lift=L.lift(x,y);
      else if(y>edgeY-14){if(y>edgeY+24&&roll<.5)minis.push((x-y)*K,(x+y)/2+PASS_DROP,v%5);continue}
    }
    if(!lift){
      const code=blocked(L,x,y);
      if(code===2&&roll<.5)add(x,y,I_REEDS,v%3,.8+s*.5);
      if(code)continue;
    }
    if(r()<cfg.drift*(lift?.5:1))flat(x+r()*20,y+r()*20,b==='pass'&&r()<.6?F_SASTRUGI:F_DRIFT,0,10+r()*22,lift);
    const pt=inside?cfg.tree:edge?cfg.edge:cfg.out;
    let p=roll;
    if(p<pt){add(x,y,I_TREE,v%5,.82+s*.38,lift);continue}p-=pt;
    if(p<cfg.rock){add(x,y,I_ROCK,v,7+s*(b==='pass'||b==='gorge'?22:13),lift);continue}p-=cfg.rock;
    if(p<cfg.bush){add(x,y,I_BUSH,v&1,.8+s*.4,lift);continue}p-=cfg.bush;
    if(p<cfg.snag){add(x,y,I_SNAG,v&1,.8+s*.35,lift);continue}p-=cfg.snag;
    if(b==='forest'&&p<.06)add(x,y,I_STUMP,0,.9+s*.4);
  }
  // A small grove by the woodpile; the nearest trees fall first.
  const w=L.pts.wood,grove=[];
  for(let i=0;i<9;i++){
    const a=PI*(.56+i/8*.88),rad=34+(i%3)*16+r()*10;
    let x=w.x+Math.cos(a)*rad,y=w.y+Math.sin(a)*rad;
    const ty=trailY(x);if(Math.abs(y-ty)<26)y=ty+(y<ty?-26:26);
    grove.push([x,y,Math.hypot(x-w.x,y-w.y)]);
  }
  grove.sort((p,q)=>q[2]-p[2]).forEach(([x,y],i)=>add(x,y,I_GROVE,i,1));
  add(w.x-14,w.y+30,I_STUMP,0,1.1);
  if(b==='lake'){
    for(const [x,y,s] of LAKE_HOLES)add(x+s+6,y-4,I_FLAG,0,1);
    for(let x=100,i=0;x<520;x+=14,i++){const y=-250+(x-100)*.28+Math.sin(x*.07)*12;if(L.water(x,y))add(x+r()*6,y+r()*8,I_ICE,i%4,6+r()*6)}
    for(let x=0;x<420;x+=44){const y=trailY(x);for(const o of [-27,27])if(L.water(x,y+o))add(x+(o>0?22:0),y+o,I_WAND,0,1)}
    for(let i=0;i<40;i++){const x=40+r()*420,y=-300+r()*380;if(L.water(x,y)&&!blocked({...L,biome:'forest',segs:L.segs,pts:L.pts},x,y))flat(x,y,F_PATCH,0,10+r()*24)}
  }
  if(b==='pass'){
    for(let i=0;i<26;i++){const x=140+r()*190,y=-262+r()*100;add(x,y,I_ROCK,i%6,4+r()*6)}
    for(let i=0;i<30;i++)flat(150+r()*170,-250+r()*120,F_DEBRIS,i%2,2+r()*3);
    for(let x=-340;x<700;x+=70)add(x,trailY(x)+(x/70&1?27:-27),I_WAND,1,1);
  }
  if(b==='forest')for(let i=0;i<24;i++){const x=-340+r()*840,y=trailY(x)+(r()<.5?-1:1)*(28+r()*20);flat(x,y,F_TWIG,i%3,1)}
  for(let x=480;x<900;x+=55){const y=trailY(x)+((x/55|0)%2?27:-27);if(!gapAt(L,x,y))add(x,y,I_WAND,b==='pass'?1:0,1)}
  items.sort((p,q)=>p.y-q.y);
  const n=items.length;
  L.n=n;L.ix=new Float32Array(n);L.iy=new Float32Array(n);L.ik=new Uint8Array(n);L.iv=new Uint8Array(n);L.is=new Float32Array(n);
  items.forEach((o,i)=>{L.ix[i]=o.x;L.iy[i]=o.y;L.ik[i]=o.k;L.iv[i]=o.v;L.is[i]=o.s});
  const m=flats.length;
  L.fn=m;L.fx=new Float32Array(m);L.fy=new Float32Array(m);L.fk=new Uint8Array(m);L.fv=new Uint8Array(m);L.fs=new Float32Array(m);
  flats.forEach((o,i)=>{L.fx[i]=o.x;L.fy[i]=o.y;L.fk[i]=o.k;L.fv[i]=o.v;L.fs[i]=o.s});
  L.minis=new Float32Array(minis);
  const sr=rng('slide');
  L.slide=[];
  if(b==='pass'){
    for(let i=0;i<16;i++){const x=172+sr()*130,y=-130+sr()*175,s=9+sr()*14;L.slide.push({x,y,s,v:i%6,d:Math.abs(y-trailY(x))})}
    L.slide.sort((p,q)=>p.d-q.d);
  }
}

// ---------------------------------------------------------------- per-frame view and data
let vx0=0,vx1=0,vy0=0,vy1=0,activeCamp=null,lastT=0,dt=0;
function viewRect(){const hw=W/scale/2,hh=H/scale/2;vx0=cx-hw-70;vx1=cx+hw+70;vy0=cy-hh-8;vy1=cy+hh+120}
const PR=48,prints=new Float32Array(PR*5);let printHead=0,lastPX=NaN,lastPY=NaN,lastFoot=1;
function track(player){
  if(isNaN(lastPX)){lastPX=player.x;lastPY=player.y;return}
  const dx=player.x-lastPX,dy=player.y-lastPY;
  if(dx*dx+dy*dy<324)return;
  const i=printHead*5;lastFoot=-lastFoot;
  prints[i]=player.x;prints[i+1]=player.y;prints[i+2]=Math.atan2(dy,dx);prints[i+3]=lastFoot;prints[i+4]=elapsed;
  printHead=(printHead+1)%PR;lastPX=player.x;lastPY=player.y;
}
function drawPrints(){
  for(let j=0;j<PR;j++){
    const i=j*5,age=elapsed-prints[i+4];
    if(!prints[i+4]||age>8||age<0)continue;
    const x=(prints[i]-prints[i+1])*K,y=(prints[i]+prints[i+1])/2;
    if(x<vx0||x>vx1||y<vy0||y>vy1)continue;
    c.save();c.globalAlpha=.6*Math.min(1,(8-age)/3);c.translate(x,y);c.scale(1,.58);c.rotate(prints[i+2]+PI/4);
    ell(0,prints[i+3]*4,5,2.7,snow);ell(0,prints[i+3]*4-1.4,5,2.7,'#8faac2');c.restore();
  }
}

// ---------------------------------------------------------------- ground
function groundUnder(L,d,f,storm){
  const b=L.biome;
  if(b==='lake'){
    plane();
    c.fillStyle=ICE[1];c.fill(L.lakePath);
    c.save();c.clip(L.lakePath);
    c.fillStyle=ICE[0];c.fill(L.polish);
    c.strokeStyle='#8fbfd6';c.lineWidth=1.3;c.stroke(L.cracks);
    c.translate(-1.5,-1);c.strokeStyle='#eef8fc';c.lineWidth=.8;c.stroke(L.cracks);
    c.restore();
    c.strokeStyle='#f3f8fb';c.lineWidth=10;c.stroke(L.lakePath);c.strokeStyle='#9cc3d6';c.lineWidth=2;c.stroke(L.lakePath);
    for(const [x,y,r] of LAKE_HOLES)hole(x,y,r,false);
    if(d.rail){c.lineCap='butt';c.strokeStyle='#7d8791';c.lineWidth=34;c.stroke(L.cause);c.strokeStyle='#b5bcc3';c.lineWidth=28;c.stroke(L.cause);c.lineCap='round'}
    c.restore();
  }else if(b==='river'){
    plane();
    c.fillStyle=ICE[1];c.fill(L.band);
    c.fillStyle=WATER[1];c.fill(L.channel);
    c.save();c.clip(L.channel);
    const S=L.streaks,Lf=L.left,Rf=L.right;
    c.strokeStyle=WATER[2];c.lineWidth=2;c.beginPath();
    for(let i=0;i<30;i++){const y=(S[i*3+1]*2800+elapsed*40)%2800-1400,x=Lf(y)+(Rf(y)-Lf(y))*S[i*3];c.moveTo(x,y);c.lineTo(x+1.5,y+S[i*3+2])}
    c.stroke();
    const F=L.floes;
    for(let i=0;i<8;i++){
      const y=(F[i*4+1]*2800+elapsed*22)%2800-1400,x=Lf(y)+(Rf(y)-Lf(y))*F[i*4],r=F[i*4+2],a=F[i*4+3];
      c.beginPath();for(let k=0;k<6;k++){const q=a+k*TAU/6,rr=r*(.75+((k*7+i)%4)*.1);k?c.lineTo(x+Math.cos(q)*rr,y+Math.sin(q)*rr):c.moveTo(x+Math.cos(q)*rr,y+Math.sin(q)*rr)}
      c.closePath();fill(ICE[0],ICE[2],1.4);ell(x-1,y-1,r*.45,r*.35,snow);
    }
    c.restore();
    c.fillStyle=ICE[1];c.fill(L.pondPath);
    c.strokeStyle='#f3f8fb';c.lineWidth=8;c.stroke(L.pondPath);c.strokeStyle='#9cc3d6';c.lineWidth=1.8;c.stroke(L.pondPath);
    c.restore();
    c.fillStyle='#a9b8c3';c.fill(L.bank);c.strokeStyle=ink;c.lineWidth=1.2;c.stroke(L.bank);
    c.strokeStyle=snow;c.lineWidth=4;c.stroke(L.lipL);c.stroke(L.lipR);
    c.strokeStyle='#9cb5c6';c.lineWidth=1.2;c.stroke(L.lipR);
    const base=c.globalAlpha;
    for(let i=0;i<7;i++){
      const p=(elapsed*.05+i/7)%1,y=-260+i*80,x=(L.left(y)+L.right(y))/2;
      c.globalAlpha=base*.22*Math.sin(p*PI);ell(at(x,y)+p*30,up(x,y)-p*40,16+p*20,8+p*8,'#ffffff');
    }
    c.globalAlpha=base;
  }else if(b==='gorge'){
    const pal=WALL[L.pi];
    c.fillStyle='#5b6878';c.fill(L.interior);
    c.strokeStyle='#a9d2e6';c.lineWidth=7;c.stroke(L.creek);c.strokeStyle='#e3f3fa';c.lineWidth=2.4;c.stroke(L.creek);
    c.fillStyle=pal[1];c.fill(L.face);
    c.strokeStyle=pal[2];c.lineWidth=1.6;c.stroke(L.strata);
    c.strokeStyle='#e8f1f6';c.lineWidth=2.4;c.stroke(L.ledges);
    c.fillStyle='rgba(40,52,70,.22)';c.fill(L.face);
    c.fillStyle='#eaf6fb';c.fill(L.icicles);
    const base=c.globalAlpha;
    for(let i=0;i<6;i++){
      const y=-300+((i*130+elapsed*9)%780),x=(L.left(y)+L.right(y))/2;
      c.globalAlpha=base*.3;ell(at(x,y),up(x,y,-GORGE_D+8),34,9,'#eef4f8');
    }
    c.globalAlpha=base;
    trestleLow(L,f);
    plane();c.fillStyle=L.bg;c.fill(L.east);c.restore();
    c.strokeStyle=snow;c.lineWidth=5;c.stroke(L.lipL);c.stroke(L.lipR);
    c.strokeStyle='#9fb4c3';c.lineWidth=1.2;c.stroke(L.lipR);
  }else if(b==='pass'){
    c.fillStyle='#d4dfe8';c.fill(L.range);
    const pal=WALL[0];
    for(const p of L.peaks){
      c.fillStyle='#e4edf3';c.fill(p.lit);c.fillStyle='#b5c3d0';c.fill(p.dark);
      c.fillStyle=pal[2];c.globalAlpha=.55;c.fill(p.rocks);c.globalAlpha=1;
      c.fillStyle=snow;c.fill(p.cap);
      c.strokeStyle='#8ea0b2';c.lineWidth=1.4;c.stroke(p.lit);c.stroke(p.dark);
      if(storm||Math.sin(elapsed*.3+p.x)>0)smoke(p.x,p.y+8,1.6,4,.18,10);
    }
    c.fillStyle='#eef4f8';c.fill(L.terrace);
    c.fillStyle=pal[1];c.fill(L.wall);
    c.fillStyle='#b7a39a';c.fill(L.scar);
    c.strokeStyle=pal[2];c.lineWidth=1.6;c.stroke(L.strata);c.lineWidth=1.2;c.stroke(L.cracks);
    c.strokeStyle='#eef5f9';c.lineWidth=2.6;c.stroke(L.ledges);
    c.strokeStyle=ink;c.lineWidth=1.4;c.stroke(L.wall);
    c.strokeStyle=snow;c.lineWidth=6;c.stroke(L.lip);
    const fd=L.pts.food,fx=fd.x+4;
    c.beginPath();M(fx-20,L.nw(fx-20),0);T(fx-20,L.nw(fx-20),20);c.quadraticCurveTo(at(fx,L.nw(fx)),up(fx,L.nw(fx),40),at(fx+20,L.nw(fx+20)),up(fx+20,L.nw(fx+20),20));T(fx+20,L.nw(fx+20),0);c.closePath();fill('#2a2628',ink,1.4);
    c.fillStyle='#c9d7e1';c.fill(L.valley);
    const mn=L.minis;
    c.globalAlpha=.7;for(let i=0;i<mn.length;i+=3){const x=mn[i],y=mn[i+1];if(x>vx0&&x<vx1&&y>vy0&&y<vy1)pineAt(x,y,mn[i+2],.45)}c.globalAlpha=1;
    c.fillStyle=WALL[1][1];c.fill(L.cliff);
    c.strokeStyle=WALL[1][2];c.lineWidth=1.4;c.stroke(L.cliffStrata);
    c.fillStyle='rgba(201,215,225,.75)';c.fill(L.haze);
    c.strokeStyle=snow;c.lineWidth=6;c.stroke(L.edge);c.strokeStyle='#9fb4c3';c.lineWidth=1.2;c.stroke(L.edge);
  }
}
function hole(x,y,r,fishing){
  c.beginPath();c.arc(x,y,r+5,0,TAU);fill('#dcf0f8','#a9cfe2',1.2);
  c.beginPath();c.arc(x,y,r,0,TAU);fill(WATER[0],'#1f4f6c',1.2);
  c.beginPath();c.arc(x-r*.2,y-r*.2,r*.6,0,TAU);fill(WATER[1]);
  const p=(elapsed*.6+x*.01)%1;
  c.globalAlpha=1-p;c.beginPath();c.arc(x,y,r*(.2+p*.7),0,TAU);c.strokeStyle=WATER[2];c.lineWidth=1;c.stroke();c.globalAlpha=1;
  if(fishing){for(let i=0;i<5;i++){const a=i*1.3;c.beginPath();c.ellipse(x+Math.cos(a)*(r+8),y+Math.sin(a)*(r+8),3,2,a,0,TAU);fill(ICE[0],ICE[2],.8)}}
}
function flats(L){
  const n=L.fn,X=L.fx,Y=L.fy,Kk=L.fk,S=L.fs,pal=ROCK[L.pi];
  for(let i=0;i<n;i++){
    const x=X[i],y=Y[i];
    if(x<vx0||x>vx1||y<vy0||y>vy1)continue;
    const s=S[i];
    switch(Kk[i]){
      case F_DRIFT:drift(x,y,s);break;
      case F_SASTRUGI:c.beginPath();c.moveTo(x-s,y);c.quadraticCurveTo(x,y-s*.3,x+s,y+s*.12);c.strokeStyle='#cfdce6';c.lineWidth=1.6;c.stroke();
        c.beginPath();c.moveTo(x-s*.7,y+3);c.quadraticCurveTo(x,y+3-s*.25,x+s*.8,y+4);c.strokeStyle='#f6fafc';c.lineWidth=1.2;c.stroke();break;
      case F_PATCH:ell(x,y,s,s*.42,'#eef7fb');ell(x+s*.2,y+s*.1,s*.5,s*.18,'#ffffff');break;
      case F_DEBRIS:ell(x,y,s,s*.6,pal[L.fv[i]+1],ink,.8);ell(x-s*.3,y-s*.3,s*.5,s*.25,pal[0]);break;
      case F_TWIG:line(x-8,y,x+8,y-3,'#6b4a3a',1.4);line(x,y-1.5,x+4,y-6,'#6b4a3a',1);ell(x+5,y-6,3.4,1.8,NEEDLE);ell(x+5,y-7,2.4,1,snow);break;
    }
  }
}
function groundPaths(L,d){
  plane();
  c.lineJoin='round';
  for(const [k,r] of [['fire',70],['cache',34],['kennel',48],['lodge',52]]){
    const p=L.pts[k];c.beginPath();c.arc(p.x,p.y,r,0,TAU);c.fillStyle='rgba(208,222,231,.45)';c.fill();
  }
  c.strokeStyle=TRODDEN_EDGE;c.lineWidth=20;c.stroke(L.branches);
  c.strokeStyle=TRODDEN;c.lineWidth=14;c.stroke(L.branches);
  c.strokeStyle=TRODDEN_EDGE;c.lineWidth=50;c.stroke(L.trail);
  c.strokeStyle=TRODDEN;c.lineWidth=43;c.stroke(L.trail);
  c.strokeStyle='rgba(150,180,200,.45)';c.lineWidth=2.2;c.stroke(L.iceTrail);
  c.strokeStyle='#bccbd7';c.lineWidth=1.8;c.stroke(L.tracks);
  c.setLineDash([1.5,6]);c.strokeStyle='#c4d2dd';c.lineWidth=3.4;c.stroke(L.trail);c.setLineDash([]);
  if(d.rail){
    c.translate(-1.5,-1.5);
    c.lineCap='butt';c.strokeStyle='#6f5240';c.lineWidth=3.6;c.stroke(L.ties);c.lineCap='round';
    c.strokeStyle=ink;c.lineWidth=2.6;c.stroke(L.rails);c.strokeStyle='#b7c6cf';c.lineWidth=1;c.stroke(L.rails);
  }
  c.restore();
}

// ---------------------------------------------------------------- objectives
function trestleLow(L,f){
  const D=GORGE_D,mid=clamp01(f/.35);
  bent(300,0,false);
  if(f<.2){
    c.save();c.globalAlpha=1-f*5;
    logAt(316,-74,-D+3,348,-12,-D+4,2.6,OLD,true);logAt(326,10,-D+3,342,-40,-D+10,2.4,OLD,true);logAt(310,-30,-D+2,352,-22,-D+3,2.2,OLD,true);
    c.restore();
  }
  if(mid>0){
    const top=-D+D*mid;bent(333,top,true);
    if(mid<1){beam(333,30,-D,333,30,top+10,1.2,PLANK[2]);for(let z=-D+8;z<top+8;z+=8)seg(333,27,z,333,33,z,PLANK[2],1)}
  }
  bent(366,0,false);
}
function bent(x,top,fresh){
  const pal=fresh?WOOD:OLD,z0=-GORGE_D;
  for(let j=0;j<3;j++)beam(x,POSTS[j],z0,x,POSTS[j],top,2.6,pal[1]);
  for(let z=z0;z<top-4;z+=30){
    const z2=Math.min(top,z+30);
    for(let j=0;j<2;j++){seg(x,POSTS[j],z,x,POSTS[j+1],z2,pal[2],1.6);seg(x,POSTS[j+1],z,x,POSTS[j],z2,pal[2],1.6)}
    beam(x,POSTS[0]-3,z2,x,POSTS[2]+3,z2,1.6,pal[0]);
  }
}
function deckSlab(xa,xb,z,pal){
  if(xb<=xa+.5)return;
  quad(xa,DY1,z-5,xb,DY1,z-5,xb,DY1,z,xa,DY1,z,pal[1],ink,1.2);
  quad(xa,DY0,z,xb,DY0,z,xb,DY1,z,xa,DY1,z,pal[0],ink,1.2);
  c.beginPath();for(let x=xa+5;x<xb;x+=5){M(x,DY0,z);T(x,DY1,z)}c.strokeStyle=pal[2];c.lineWidth=.7;c.stroke();
}
function deckEnd(x,z,pal){quad(x,DY0,z-5,x,DY1,z-5,x,DY1,z,x,DY0,z,pal[2],ink,1.2)}
function stringers(xa,xb,z,pal){if(xb>xa)for(let j=0;j<3;j++)beam(xa,POSTS[j],z-3,xb,POSTS[j],z-3,2.2,pal[1])}
function railsOver(xa,xb,z,col){
  c.beginPath();for(let x=xa+3;x<xb;x+=9){M(x,RAIL_Y-9,z);T(x,RAIL_Y+9,z)}c.strokeStyle='#6f5240';c.lineWidth=3;c.stroke();
  for(const o of [-4.5,4.5]){seg(xa,RAIL_Y+o,z+1.5,xb,RAIL_Y+o,z+1.5,ink,2.6);seg(xa,RAIL_Y+o,z+1.5,xb,RAIL_Y+o,z+1.5,col,1)}
}
function railings(xa,xb,z,k,pal){
  const end=xa+(xb-xa)*k;
  for(const y of [DY0+2,DY1-1]){
    for(let x=xa+2;x<end;x+=16)beam(x,y,z,x,y,z+11,1.2,pal[1]);
    if(end>xa+2)beam(xa+2,y,z+10,end,y,z+10,1.3,pal[0]);
  }
}
function trestleDeck(L,f,rail){
  const z=0;
  deckSlab(252,300,z,OLD);
  const s1=clamp01((f-.35)/.15),s2=clamp01((f-.45)/.15),p1=clamp01((f-.6)/.18),p2=clamp01((f-.78)/.17);
  if(s1<1){for(let j=0;j<3;j++){beam(300,POSTS[j],-3,309,POSTS[j],-6,2,OLD[1]);beam(309,POSTS[j],-6,315,POSTS[j]+3,-34,2,OLD[1])}}
  stringers(300,300+33*s1,z,WOOD);stringers(333,333+33*s2,z,WOOD);
  deckSlab(300,300+33*p1,z,PLANK);deckSlab(333,333+33*p2,z,PLANK);
  if(p1<1)deckEnd(p1>0?300+33*p1:300,z,p1>0?PLANK:OLD);else if(p2<1)deckEnd(p2>0?333+33*p2:333,z,PLANK);
  deckSlab(366,414,z,OLD);
  if(f<.95){
    railsOver(252,300,z,'#a8876f');railsOver(366,414,z,'#a8876f');
    for(const o of [-4.5,4.5]){c.beginPath();M(300,RAIL_Y+o,1.5);c.quadraticCurveTo(at(318,RAIL_Y+o),up(318,RAIL_Y+o,-4),at(314,RAIL_Y+o+4),up(314,RAIL_Y+o+4,-48));c.strokeStyle=ink;c.lineWidth=2.6;c.stroke();c.strokeStyle='#a8876f';c.lineWidth=1;c.stroke()}
  }else railsOver(252,414,z,rail?'#b7c6cf':'#a8876f');
  railings(252,414,z,clamp01((f-.95)/.05),WOOD);
}
function bridge(L,f,rail){
  const z=L.deck.z;
  if(f<.08){
    for(const [x,y] of [[284,-30],[284,30],[386,-30],[386,30]]){beam(x,y,0,x,y,12,1.3,PLANK[1]);seg(x,y,11,x,y,9,'#e0503c',3)}
    c.beginPath();M(284,0,8);c.quadraticCurveTo(at(335,0),up(335,0,-2),at(386,0),up(386,0,8));c.strokeStyle='#8a6a4a';c.lineWidth=1.4;c.stroke();
  }
  const crib=['#a57a52','#7f5a3c','#5e4029'];
  if(f>=.04)blk(276,DY0+4,-9,292,DY1-4,z-5,crib);
  for(const [x,t0] of [[318,.1],[352,.25]]){
    const h=clamp01((f-t0)/.15);if(!h)continue;
    plane();c.beginPath();c.ellipse(x,(DY0+DY1)/2,13,62,0,0,TAU);fill('#dcf0f8',ICE[2],1.4);c.restore();
    blk(x-7,DY0+6,-9,x+7,DY1-6,-9+(z+4)*h,crib);
    for(let y=DY0+12;y<DY1-8;y+=12)ell(at(x,y),up(x,y,-9+(z+4)*h+1),3,1.6,ROCK[1][1],ink,.8);
  }
  const ae=clamp01((f-.38)/.08);if(ae)blk(378,DY0+4,-9,392,DY1-4,-9+(z+4)*ae,crib);
  stringers(258,258+60*clamp01((f-.45)/.1),z,WOOD);stringers(318,318+34*clamp01((f-.52)/.08),z,WOOD);stringers(352,352+60*clamp01((f-.58)/.08),z,WOOD);
  const k=clamp01((f-.64)/.31);
  if(k>0){deckSlab(258,258+154*k,z,PLANK);if(k<1)deckEnd(258+154*k,z,PLANK)}
  if(rail&&k>=1)railsOver(258,412,z,'#b7c6cf');
  railings(258,412,z,clamp01((f-.95)/.05),WOOD);
}
function iceWork(L,f){
  const n=f>=1?6:Math.round(f*6);
  plane();
  for(let i=0;i<6;i++){
    const [x,y]=ICE_HOLES[i];
    if(i<n)hole(x,y,7.5,false);
    else{line(x-4,y-4,x+4,y+4,'#b45a4a',1.6);line(x-4,y+4,x+4,y-4,'#b45a4a',1.6)}
  }
  c.restore();
  for(let i=0;i<n;i++){
    const [x,y]=ICE_HOLES[i],up_=Math.sin(elapsed*.8+i*2.3)>.55;
    beam(x+9,y-2,0,x+9,y-2,8,1,'#8e5536');beam(x+4,y-2,8,x+14,y-2,8,1,'#8e5536');
    const fx=at(x+9,y-2),fy=up(x+9,y-2,up_?19:9);
    line(fx,up(x+9,y-2,8),fx,fy,'#5b3428',1.2);tri(fx,fy,fx+6,fy+2,fx,fy+4.5,up_?'#e0503c':'#f2c230',ink,.8);
  }
  if(n<6){const [x,y]=ICE_HOLES[n];seg(x+6,y+8,1,x-10,y+14,1,ink,3);seg(x+6,y+8,1,x-10,y+14,1,'#8d97a6',1.6);beam(x-10,y+12,1,x-10,y+17,1,1.4,'#c0433a')}
  const fish=Math.floor(f*10);
  for(let i=0;i<fish;i++){const x=at(214+i%5*6,48+(i/5|0)*6),y=up(214+i%5*6,48+(i/5|0)*6);ell(x,y,4,1.8,i%2?'#e58c5a':'#9fb3c2',ink,.8);tri(x-4,y,x-7,y-2,x-7,y+2,'#7a8b99')}
}
function shanty(open){
  ell(at(300,-24)+3,up(300,-24)+3,24,9,SHADE);
  seg(288,-34,1,316,-34,1,ink,2.6);seg(288,-14,1,316,-14,1,ink,2.6);
  blk(290,-32,2,312,-16,22,['#d0634c','#b5503e','#8c3a2e']);
  quad(289,-14,21,313,-14,21,313,-24,29,289,-24,29,'#5a4636',ink);
  quad(289,-17,23.4,313,-17,23.4,313,-24,29,289,-24,29,snow,ink,1);
  quad(312,-27,4,312,-21,4,312,-21,17,312,-27,17,'#6b3a2e',ink,1);
  beam(296,-22,26,296,-22,36,1.6,'#56606c');
  if(open)smoke(at(296,-22),up(296,-22,37),.6,4,.3,36);
}
function windbreak(){
  for(const x of [182,204,226])beam(x,-44,0,x,-44,18,1.2,BARK[1]);
  quad(182,-44,3,226,-44,3,226,-44,17,182,-44,17,'#c9573b',ink,1.2);
  seg(182,-44,8,226,-44,8,'#f1e4cf',2.4);
}
function trunk(i,cutK){
  const [x0,y0,x1,y1,r]=TRUNKS[i],near=x0+y0>x1+y1;
  const plate=()=>{
    const sx=at(x0,y0),sy=up(x0,y0,r*1.4),R=r*2.6;
    for(let k=0;k<7;k++){const a=k/7*TAU;line(sx,sy,sx+Math.cos(a)*R*1.2,sy+Math.sin(a)*R*1.05,'#5a4030',1.4)}
    ell(sx,sy,R,R*.95,'#6d5444',ink,1.3);ell(sx-R*.2,sy-R*.25,R*.6,R*.45,'#86684f');
    c.beginPath();c.ellipse(sx,sy,R,R*.95,0,PI*1.05,PI*1.95);c.strokeStyle=snow;c.lineWidth=3;c.stroke();
  };
  if(!near)plate();
  logAt(x0,y0,r*1.1,x1,y1,r*.8,r,BARK,true);
  for(let k=0;k<3;k++){
    const t=.5+k*.17,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t,z=r*1.6;
    beam(x,y,z,x+(k%2?6:-5),y+(k%2?-5:6),z+9,1.1,BARK[1]);
    const sx=at(x+(k%2?6:-5),y+(k%2?-5:6)),sy=up(0,0,z+9)+(x+y+(k%2?1:1))*.5;
    ell(sx,sy,6,3.4,NEEDLE,ink,1);ell(sx-1,sy-1.6,4.4,1.8,snow);
  }
  const tx=at(x1,y1),ty=up(x1,y1,r);
  ell(tx,ty,9,5,NEEDLE,ink,1.1);ell(tx-1,ty-2,6,2.4,snow);
  if(near)plate();
  if(cutK>0){
    const mx=(x0+x1)/2,my=(y0+y1)/2;
    seg(mx,my,r*.4,mx,my,r*.4+r*2*cutK,'#3a2a20',1.6);
    ell(at(mx,my)+4,up(mx,my)+3,4+cutK*6,1.6+cutK*2,'#e8c48a');
  }
}
function rounds(n){
  const ox=300,oy=80;
  if(!n)return;
  ell(at(ox,oy)+4,up(ox,oy)+3,26,8,SHADE);
  let i=0;
  for(let row=0;row<4&&i<n;row++)for(let k=0;k<4-row&&i<n;k++,i++){
    const x=ox-14+k*8+row*4,z=3.4+row*6.2;
    seg(x,oy-8,z,x,oy,z,ink,8);seg(x,oy-8,z,x,oy,z,BARK[1],6);
    ell(at(x,oy),up(x,oy,z),3.6,3.3,END,ink,1);ell(at(x,oy),up(x,oy,z),1.4,1.2,RING);
  }
}
function slideWall(n){
  for(let i=0;i<n;i++){const x=176+(i%8)*16,y=60+((i>>3)&1)*-2,z=(i>>3)*7;blk(x-6,y-5,z,x+7,y+5,z+7,ROCK[0],1.1)}
}

// ---------------------------------------------------------------- characters
const bears=[{a:0,b:{face:1,engaged:false,phase:0}},{a:PI,b:{face:-1,engaged:false,phase:0}}];
const DOGS=[[72,-9],[72,9],[100,-9],[100,9],[130,0]];
const KENNEL_DOGS=[[16,8,15.5,2,1],[-12,14,0,2,-1],[30,-10,0,1,-1]];
const dogSlots=Array.from({length:8},()=>slot(56,44,24,34));
function dogPose(i,excited){
  if(excited)return 0;
  const h=Math.sin(Math.floor((elapsed+i*7.3)/9)*12.9898+i*78.233)*43758.5453;
  const v=h-Math.floor(h);
  return v<.4?0:v<.72?1:2;
}
function playerArt(L,player,d,f){
  const p=(player.x-player.y)*K,q=(player.x+player.y)/2,kind=player.action,b=L.biome;
  let tool=null,act=null,catchSize=0;
  if(kind==='wood'){tool='axe';act=0}
  else if(kind==='food'){if(L.fish){tool='pole';act=2;catchSize=1}else{tool='axe';act=1}}
  else if(kind==='work'){
    if(b==='forest'){tool='axe';act=0}
    else if(b==='pass'){tool='pick';act=1}
    else if(b==='lake'){tool='pole';act=2;catchSize=1}
    else{tool='axe';act=3}
  }else if(kind==='cache')tool='serve';
  const moving=player.moving&&!tool;
  c.save();c.translate(p,q);
  oval(0,1,17,9,'#ffca4166','#f48b1c');
  actor(-1,player.face||1,moving,tool,tool?player.phase:0,act,catchSize);
  c.restore();
}

// ---------------------------------------------------------------- draw list
const E_TENT=1,E_FIRE=2,E_CACHE=3,E_KENNEL=4,E_LODGE=5,E_PLATFORM=6,E_EXIT=7,E_SLED=8,E_DOG=9,E_KDOG=10,E_BEAR=11,E_PLAYER=12,E_GUIDE=13,E_DEN=14,E_TRUNK=15,E_ROUNDS=16,E_BOULDER=17,E_WALL=18,E_SHANTY=19,E_BREAK=20,E_LUMBER=21;
const pool=[];let count=0;
function push(y,kind,a=0){let e=pool[count];if(!e)e=pool[count]={y:0,kind:0,a:0};e.y=y;e.kind=kind;e.a=a;count++}
function sortPool(){for(let i=1;i<count;i++){const e=pool[i];let j=i-1;while(j>=0&&pool[j].y>e.y){pool[j+1]=pool[j];j--}pool[j+1]=e}}
const S={tent:slot(110,130,52,112),fire:slot(90,110,44,80),claim:slot(110,90,52,60),cache:slot(140,120,70,84),kennel:slot(140,100,66,62),
  lodge:[slot(200,200,96,150),slot(200,200,96,150)],sled:slot(120,80,30,56),den:slot(110,80,52,50),lumber:slot(90,60,40,36)};
const sledKinds=[-1,-1,-1];
function ghost(L,k,paintSlot,fps,paint,arg,r){
  const p=L.at[k];
  plane();c.translate(L.pts[k].x,L.pts[k].y);
  c.setLineDash([5,4]);c.beginPath();c.rect(-r,-r*.8,r*2,r*1.6);c.strokeStyle='#c0433a';c.lineWidth=1.6;c.stroke();c.setLineDash([]);
  c.restore();
  for(const [u,v] of [[-r,-r*.8],[r,-r*.8],[r,r*.8],[-r,r*.8]]){const x=p.x+at(u,v),y=p.y+up(u,v);line(x,y,x,y-11,ink,3.2);line(x,y,x,y-11,'#c98a52',1.6);tri(x,y-11,x+6,y-9,x,y-7,'#e0503c')}
  c.save();c.globalAlpha=.24;sprite(paintSlot,p.x,p.y,fps,arg?1:0,paint,arg);c.restore();
}
function drawEntry(L,e,d,f,player,prog){
  const A=L.at;
  switch(e.kind){
    case E_TENT:{const p=L.pts.fire;sprite(S.tent,A.fire.x+at(-46,-20),A.fire.y+up(-46,-20),8,0,tentPaint);break}
    case E_FIRE:if(d.open)sprite(S.fire,A.fire.x,A.fire.y,14,1,firePaint,true);else sprite(S.claim,A.fire.x,A.fire.y,0,0,claimPaint);break;
    case E_CACHE:{
      let rev=0;const st=d.stock;for(let k=0;k<st.length;k++)rev=rev*31+(st[k]|0)>>>0;
      if(d.open)sprite(S.cache,A.cache.x,A.cache.y,0,rev,cachePaint,st);else ghost(L,'cache',S.cache,0,cachePaint,st,22);
      break;
    }
    case E_KENNEL:if(d.kennel)sprite(S.kennel,A.kennel.x,A.kennel.y,0,1,kennelPaint);else if(d.open)ghost(L,'kennel',S.kennel,0,kennelPaint,0,36);break;
    case E_LODGE:{const s=S.lodge[L.fish?1:0];if(d.lodge)sprite(s,A.lodge.x,A.lodge.y,6,1,lodgePaint,L.fish);else if(d.open)ghost(L,'lodge',s,0,lodgePaint,L.fish,40);break}
    case E_PLATFORM:sprite(L.platformSlot,at(PLATFORM.x,PLATFORM.y),up(PLATFORM.x,PLATFORM.y),0,0,platformPaint,L.title);break;
    case E_EXIT:sprite(L.exitSlot,A.exit.x,A.exit.y,10,0,exitPaint,L.exitSign);break;
    case E_SLED:{
      const sl=prog?.sled;let rev=0;
      sledKinds[0]=sledKinds[1]=sledKinds[2]=-1;
      if(sl)for(let n=0;n<3;n++){let best=-1;for(let k=0;k<sl.length;k++)if(sl[k]>0&&k!==sledKinds[0]&&k!==sledKinds[1]&&(best<0||sl[k]>sl[best]))best=k;sledKinds[n]=best;rev=rev*41+best+1}
      const x=at(SLED.x,SLED.y),y=up(SLED.x,SLED.y);
      c.beginPath();M(SLED.x+56,SLED.y,6);T(SLED.x+128,SLED.y,8);c.strokeStyle=ROPE;c.lineWidth=1.6;c.stroke();
      for(let i=0;i<4;i++){const [dx,dy]=DOGS[i];seg(SLED.x+dx-14,SLED.y,7,SLED.x+dx-6,SLED.y+dy,8,ROPE,1)}
      sprite(S.sled,x,y,0,rev,sledPaint,sledKinds);
      break;
    }
    case E_DOG:{
      const [dx,dy]=DOGS[e.a],x=SLED.x+dx,y=SLED.y+dy,excited=Math.hypot(player.x-x,player.y-y)<110;
      const pose=dogPose(e.a,excited);
      sprite(dogSlots[e.a],at(x,y),up(x,y),8,pose,dogPaint,e.a,pose);break;
    }
    case E_KDOG:{
      const [dx,dy,z,pose,face]=KENNEL_DOGS[e.a],k=L.pts.kennel,x=at(k.x+dx,k.y+dy),y=up(k.x+dx,k.y+dy,z);
      if(face>0)sprite(dogSlots[5+e.a],x,y,6,pose,dogPaint,5+e.a,pose);else flipped(dogSlots[5+e.a],x,y,6,pose,dogPaint,5+e.a,pose);
      break;
    }
    case E_BEAR:{const B=bears[e.a];c.save();c.translate(B.sx,B.sy);if(B.hit)c.translate(Math.sin(elapsed*40)*1.2,0);c.scale(.82,.82);polarBear(B.b);c.restore();break}
    case E_DEN:sprite(S.den,A.food.x,A.food.y,0,d.bears>0?1:0,denPaint,d.bears>0);break;
    case E_PLAYER:playerArt(L,player,d,f);break;
    case E_GUIDE:{const g=L.pts.fire;c.save();c.translate(A.fire.x+at(34,-14),A.fire.y+up(34,-14));actor(7,-1,false,null,0);c.restore();break}
    case E_TRUNK:trunk(e.a,e.a===L.cutting?L.cutK:0);break;
    case E_ROUNDS:rounds(Math.floor(f*10));break;
    case E_BOULDER:{const r=L.slide[e.a];rockAt(at(r.x,r.y),up(r.x,r.y),r.v,r.s,0);break}
    case E_WALL:slideWall(Math.floor(f*L.slide.length));break;
    case E_SHANTY:shanty(f>=1);break;
    case E_BREAK:windbreak();break;
    case E_LUMBER:{const n=Math.ceil((1-f)*8),p=L.pts.work;sprite(S.lumber,at(p.x-30,p.y+42),up(p.x-30,p.y+42),0,n,lumberPaint,n);break}
  }
}
function drawItem(L,i,trees){
  const x=L.ix[i],y=L.iy[i];
  if(x<vx0||x>vx1||y<vy0||y>vy1)return;
  const v=L.iv[i],s=L.is[i];
  switch(L.ik[i]){
    case I_TREE:pineAt(x,y,v,s);break;
    case I_ROCK:rockAt(x,y,v,s,L.pi);break;
    case I_BUSH:sprite(bushSlots[v]??=slot(44,30,22,22),x,y,0,0,bushPaint,v,0,s);break;
    case I_REEDS:sprite(reedSlots[v]??=slot(34,34,17,28),x,y,0,0,reedPaint,v,0,s);break;
    case I_STUMP:stump(x,y,s);break;
    case I_SNAG:sprite(snagSlots[v]??=slot(36,60,16,52),x,y,0,0,snagPaint,v,0,s);break;
    case I_GROVE:if(v<trees)pineAt(x,y,2+v%3,1);else stump(x,y,1.1);break;
    case I_WAND:line(x,y,x,y-17,ink,2.8);line(x,y,x,y-17,v?'#d23f34':'#8e5536',1.4);if(v)line(x,y-8,x,y-12,snow,1.4);else{tri(x-4,y-13,x,y-21,x+4,y-13,NEEDLE,ink,.9)}ell(x,y,3,1.2,'#d5e3ec');break;
    case I_FLAG:{line(x,y,x,y-20,ink,2.4);line(x,y,x,y-20,'#5b3428',1.2);const w=Math.sin(elapsed*6+x)*1.6;c.beginPath();c.moveTo(x,y-20);c.quadraticCurveTo(x+5,y-19+w,x+10,y-18+w);c.lineTo(x,y-14);c.closePath();fill('#e0503c',ink,.8);break}
    case I_ICE:{const tilt=(v-1.5)*.35;c.save();c.translate(x,y);c.rotate(tilt);poly([-s,0,-s*.8,-s*1.2,s*.6,-s*1.4,s,0],ICE[1],'#7fb0c9');poly([-s*.8,-s*1.2,s*.6,-s*1.4,s*.3,-s*1.05,-s*.6,-s*.95],ICE[0]);c.restore();break}
  }
}
function frame(L,camp,d,f,player,prog,storm){
  const b=L.biome,A=L.at;
  groundUnder(L,d,f,storm);
  flats(L);
  groundPaths(L,d);
  if(b==='lake')iceWork(L,f);
  if(L.fish){const p=L.pts.food;plane();
    const base=c.globalAlpha;c.globalAlpha=base*.28;
    for(let i=0;i<4;i++){const a=elapsed*(.45+i*.07)+i*1.6,r=26+i*7,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;c.save();c.translate(x,y);c.rotate(a+PI/2);ell(0,0,7,2.6,'#1f4a66');tri(-7,0,-11,-3,-11,3,'#1f4a66');c.restore()}
    c.globalAlpha=base;hole(p.x,p.y,12,true);c.restore();
    blk(p.x+16,p.y-14,0,p.x+24,p.y-6,9,['#9fb3c2','#7f93a3','#5f7383']);
  }
  if(b==='gorge')trestleDeck(L,f,d.rail);
  else if(b==='river')bridge(L,f,d.rail);
  drawPrints();
  count=0;
  push(A.fire.y+up(-46,-20),E_TENT);push(A.fire.y,E_FIRE);
  push(A.cache.y,E_CACHE);push(A.kennel.y,E_KENNEL);push(A.lodge.y,E_LODGE);
  if(d.rail)push(up(PLATFORM.x,PLATFORM.y),E_PLATFORM);
  push(A.exit.y,E_EXIT);push(up(SLED.x,SLED.y),E_SLED);
  for(let i=0;i<DOGS.length;i++)push(up(SLED.x+DOGS[i][0],SLED.y+DOGS[i][1]),E_DOG,i);
  if(d.kennel)for(let i=0;i<KENNEL_DOGS.length;i++){const k=L.pts.kennel;push(up(k.x+KENNEL_DOGS[i][0],k.y+KENNEL_DOGS[i][1])+.5,E_KDOG,i)}
  if(!L.fish){
    push(A.food.y-6,E_DEN);
    const n=Math.min(2,d.bears|0),fd=L.pts.food,hunting=player.action==='food';
    for(let i=0;i<n;i++){
      const B=bears[i];B.hit=hunting&&i===0;
      if(!B.hit){B.a+=dt*.24;B.b.phase+=dt*3.2}
      const x=fd.x+18+Math.cos(B.a)*52,y=fd.y+24+Math.sin(B.a)*30;
      if(B.hit)B.b.face=player.x-player.y<x-y?-1:1;else B.b.face=-Math.sin(B.a)*52-Math.cos(B.a)*30>=0?1:-1;
      B.sx=at(x,y);B.sy=up(x,y);push(B.sy,E_BEAR,i);
    }
  }
  if(prog?.crew)push(A.fire.y+up(34,-14),E_GUIDE);
  if(b==='forest'){
    const N=TRUNKS.length,done=f>=1?N:Math.floor(f*N);
    L.cutting=done;L.cutK=f*N-done;
    for(let i=done;i<N;i++){const t=TRUNKS[i];push(up((t[0]+t[2])/2,(t[1]+t[3])/2),E_TRUNK,i)}
    push(up(300,80),E_ROUNDS);
  }else if(b==='pass'){
    const N=L.slide.length,done=f>=1?N:Math.floor(f*N);
    for(let i=done;i<N;i++){const r=L.slide[i];push(up(r.x,r.y),E_BOULDER,i)}
    push(up(240,62),E_WALL);
  }else if(b==='lake'){
    if(f>=.3)push(up(204,-44),E_BREAK);
    if(f>=.65)push(up(300,-16),E_SHANTY);
  }else if(f<1)push(up(L.pts.work.x-30,L.pts.work.y+42),E_LUMBER);
  push((player.x+player.y)/2,E_PLAYER);
  sortPool();
  const n=L.n,trees=Math.min(9,d.trees|0);
  let j=0;
  for(let i=0;i<count;i++){
    const e=pool[i];
    while(j<n&&L.iy[j]<=e.y)drawItem(L,j++,trees);
    drawEntry(L,e,d,f,player,prog);
  }
  while(j<n)drawItem(L,j++,trees);
}

// ---------------------------------------------------------------- night, weather and labels
let glow=null;
function glowImage(){
  if(glow)return glow;
  glow=document.createElement('canvas');glow.width=glow.height=128;
  const g=glow.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'rgba(255,196,110,1)');grad.addColorStop(.4,'rgba(255,150,70,.45)');grad.addColorStop(1,'rgba(255,120,40,0)');
  g.fillStyle=grad;g.fillRect(0,0,128,128);return glow;
}
function glowAt(x,y,z,r,a){
  const X=(x-cx)*scale+W/2,Y=(y-z-cy)*scale+H/2,R=r*scale;
  if(X<-R||X>W+R||Y<-R||Y>H+R)return;
  c.globalAlpha=a;c.drawImage(glowImage(),X-R,Y-R,R*2,R*2);
}
function overlay(L,d,storm){
  const night=1-daylight(state),dark=night*.42+(storm?.12:0);
  if(dark>.01){c.globalAlpha=dark;c.fillStyle=storm&&night<.5?'#5d6f82':'#0d1d3a';c.fillRect(0,0,W,H);c.globalAlpha=1}
  if(night>.05){
    c.globalCompositeOperation='lighter';
    const A=L.at,fl=.85+.15*Math.sin(elapsed*9);
    if(d.open){glowAt(A.fire.x,A.fire.y,12,120*fl,night*.7);glowAt(A.fire.x+at(-28,-20),A.fire.y+up(-28,-20),10,40,night*.5)}
    if(d.lodge)glowAt(A.lodge.x,A.lodge.y,26,70,night*.45);
    if(d.rail)glowAt(at(PLATFORM.x+44,PLATFORM.y-6),up(PLATFORM.x+44,PLATFORM.y-6),40,46,night*.6);
    if(L.biome==='lake'&&d.work>=.65*L.camp.work)glowAt(at(300,-24),up(300,-24),14,40,night*.4);
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
  }
}
function wind(storm){
  const n=storm?70:26,base=storm?.55:.3;
  c.lineCap='round';
  for(let i=0;i<n;i++){
    const sp=(storm?520:300)+(i%7)*45,x=(i*197.3+elapsed*sp)%(W+240)-120,y=(i*331.7+Math.sin(elapsed+i)*14)%H,len=24+(i%5)*12;
    c.globalAlpha=base*(.5+(i%3)*.25);line(x,y,x+len,y+len*.08,'#ffffff',1+(i%2));
  }
  c.globalAlpha=1;
}
const KINDS=['wood','food','kennel','cache','fire','lodge','work','exit'];
const RISE={fire:84,cache:82,kennel:64,lodge:88,work:66,exit:78,food:62,wood:84};
const FONT='800 12px ui-rounded,system-ui,sans-serif';
function tagOf(L,k,d,f){
  let rev,name,count='',ghostly=false,icons=null,prog=-1;
  const t=L.tags[k]??={rev:NaN,name:'',count:'',w:0,nw:0,ghost:false,icons:[],prog:-1};
  switch(k){
    case 'fire':rev=d.open?1:0;name=d.open?L.title:'Claim site';break;
    case 'cache':{
      rev=d.open?1:0;name='Cache';ghostly=!d.open;icons=[];
      for(let i=0;i<d.stock.length;i++)if(d.stock[i]>0&&icons.length<6){icons.push(i,d.stock[i]);rev=rev*37+i*101+d.stock[i]>>>0}
      break;
    }
    case 'kennel':rev=d.kennel?1:0;name='Kennel';ghostly=!d.kennel;break;
    case 'lodge':rev=d.lodge?1:0;name=L.fish?'Fishery':'Hunting lodge';ghostly=!d.lodge;break;
    case 'work':rev=Math.round(f*100);name=L.cfg.title;count=f>=1?'✓':rev+'%';prog=f;break;
    case 'exit':rev=0;name='→ '+L.next;break;
    case 'food':rev=L.fish?-1:d.bears|0;name=L.fish?'Fishing hole':'Bear den';if(!L.fish)count=String(d.bears|0);break;
    case 'wood':rev=d.trees|0;name='Timber';count=String(d.trees|0);break;
  }
  if(t.rev===rev&&t.ghost===ghostly)return t;
  c.font=FONT;
  t.rev=rev;t.name=name;t.count=count;t.ghost=ghostly;t.prog=prog;t.icons=icons??t.icons.length?icons??[]:t.icons;
  if(!icons)t.icons.length=0;
  t.nw=c.measureText(name).width;
  let w=t.nw+20;
  if(count)w+=c.measureText(count).width+7;
  if(prog>=0)w+=18;
  for(let i=0;i<t.icons.length;i+=2)w+=19+c.measureText(String(t.icons[i+1])).width;
  t.w=w;return t;
}
function labels(L,d,f,player){
  let near=null,best=72*72;
  for(const k of KINDS){const p=L.pts[k],dx=player.x-p.x,dy=player.y-p.y,dd=dx*dx+dy*dy;if(dd<best){best=dd;near=k}}
  const ls=Math.min(1.2,Math.max(.86,Math.sqrt(scale)));
  for(const k of KINDS)if(k!==near)tag(L,k,d,f,ls,false);
  if(near)tag(L,near,d,f,ls*1.06,true);
}
function tag(L,k,d,f,ls,target){
  if((k==='kennel'||k==='lodge')&&!d.open&&k!==L.marker)return;
  const t=tagOf(L,k,d,f),a=L.at[k],X=(a.x-cx)*scale+W/2,Y=(a.y-RISE[k]-cy)*scale+H/2;
  if(X<-120||X>W+120||Y<-30||Y>H+30)return;
  c.save();c.translate(X,Y);c.scale(ls,ls);
  const w=t.w,l=-w/2;
  c.beginPath();c.roundRect(l,-10.5,w,21,10.5);
  if(t.ghost){c.fillStyle='rgba(240,246,250,.78)';c.fill();c.setLineDash([3,3]);c.strokeStyle='#7d93a6';c.lineWidth=1.2;c.stroke();c.setLineDash([])}
  else fill(target?'#ffe9a8':'rgba(255,250,236,.9)',target?'#b86d14':'rgba(36,55,73,.6)',target?1.8:1.2);
  tri(-4,10,4,10,0,14.5,target?'#ffe9a8':t.ghost?'rgba(240,246,250,.78)':'rgba(255,250,236,.9)');
  let x=l+10;
  if(t.prog>=0){
    ell(x+6,0,6.5,6.5,'#ffffff',ink,1.1);
    if(t.prog>0){c.beginPath();c.arc(x+6,0,6.5,-PI/2,-PI/2+TAU*t.prog);c.strokeStyle='#2fa36b';c.lineWidth=2.6;c.stroke()}
    x+=18;
  }
  c.font=FONT;c.textAlign='left';c.textBaseline='middle';c.fillStyle=t.ghost?'#5b7186':ink;c.fillText(t.name,x,.8);x+=t.nw;
  if(t.count){x+=7;c.fillStyle='#2f6a8f';c.fillText(t.count,x,.8);x+=c.measureText(t.count).width}
  for(let i=0;i<t.icons.length;i+=2){
    x+=4;c.save();c.translate(x+6,0);c.scale(.4,.4);item(t.icons[i]);c.restore();x+=15;
    c.fillStyle='#2f6a8f';const s=String(t.icons[i+1]);c.fillText(s,x,.8);x+=c.measureText(s).width;
  }
  c.restore();
}

// ---------------------------------------------------------------- entry point
function guideSurvey(L,player,plan){
  const job=surveyJob(state,L.camp),fork=job?.fork;
  L.marker=null;
  if(!fork||job.work>=plan.work)return;
  L.marker=fork.left?surveyPoint(plan,fork):'work';
  const p=L.at[L.marker],x=(p.x-cx)*scale+W/2,y=(p.y-cy)*scale+H/2;
  c.save();
  c.beginPath();c.moveTo(((player.x-player.y)*K-cx)*scale+W/2,((player.x+player.y)/2-cy)*scale+H/2);
  c.lineTo(x,y);c.lineWidth=4;c.strokeStyle='#355264';c.setLineDash([5,8]);c.lineDashOffset=-elapsed*22;c.stroke();
  c.lineWidth=2;c.strokeStyle='#ffde73';c.stroke();c.setLineDash([]);
  c.beginPath();c.ellipse(x,y,26+Math.sin(elapsed*5)*3,13,0,0,PI*2);c.strokeStyle='#374452';c.lineWidth=6;c.stroke();
  c.strokeStyle='#ffcf48';c.lineWidth=3;c.stroke();c.restore();
}
function drawTrail(camp,player,plan){
  const main=c;c=ctx;ctx.save();
  try{
    const L=layoutOf(camp);
    if(activeCamp!==camp){activeCamp=camp;prints.fill(0);lastPX=NaN;lastT=elapsed}
    dt=Math.min(.1,Math.max(0,elapsed-lastT));lastT=elapsed;
    L.exitSign??={axis:'x',label:L.next.length>12?L.next.split(' ')[0]:L.next};
    const prog=trailProgress(state,camp.site),d=camp.data(state);
    const f=clamp01(d.work/camp.work),storm=trailStorm(state,camp,prog);
    track(player);
    ctx.resetTransform();ctx.fillStyle=L.bg;ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale*ratio,0,0,scale*ratio,(W/2-cx*scale)*ratio,(H/2-cy*scale)*ratio);
    ctx.lineJoin=ctx.lineCap='round';
    viewRect();
    frame(L,camp,d,f,player,prog,storm);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    overlay(L,d,storm);
    guideSurvey(L,player,plan);
    const job=surveyJob(state,camp);
    labels(L,d,job&&d.open?job.work/plan.work:f,player);
    if(state.settings.weather&&L.biome==='pass')wind(storm);
    drawSnowAndStick();
  }finally{ctx.restore();c=main}
}
return {draw:drawTrail};
})();
function drawTrail(camp,player,plan){trailArt.draw(camp,player,plan)}
