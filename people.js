// Frostpost characters: actor() for the player, crew and customers; grizzly() for bears.
// Sprites face right in local space; y=0 is the ground under the boots.

const PPL_LOOKS=[
  // -1 player: iconic orange parka, fur-ruffed hood, striped red scarf
  {coat:'#ff8a21',shade:'#d4601b',trim:'#fff1d8',pants:'#2f4d6e',boot:'#6b3d2b',mitt:'#d9382b',hair:'#8a4b26',skin:'#f7c79b',hat:'hood',W:7.4,H:8.8,hem:-10},
  // 0 logger: buffalo-plaid mackinaw, knit toque, bushy beard
  {coat:'#c43a32',shade:'#8f2626',trim:'#2a2326',pants:'#41556e',boot:'#4b3329',mitt:'#e6b04a',hair:'#6b3a1f',skin:'#f1bd8f',hat:'toque',hatC:'#3a4756',hatT:'#e6b04a',beard:'#7b4524',W:8.2,H:9,hem:-10},
  // 1 hunter: fringed buckskin, coonskin cap
  {coat:'#b88452',shade:'#8b5c35',trim:'#e2bd8b',pants:'#5b4636',boot:'#3f2c25',mitt:'#7a5236',hair:'#3b2a22',skin:'#e7ad80',hat:'coon',hatC:'#7a5236',W:7.2,H:8.6,hem:-9},
  // 2 angler: yellow oilskin slicker, sou'wester, tall rubber boots
  {coat:'#f2c230',shade:'#c58f1c',trim:'#fbe27a',pants:'#36586a',boot:'#2f6150',mitt:'#2f6150',hair:'#c9783c',skin:'#f6c69a',hat:'souwester',W:7.4,H:9.4,hem:-8,bootH:7.5},
  // 6 clerk: white shirt, burgundy vest, green eyeshade, bow tie
  {coat:'#f2eee4',shade:'#c9cdd2',trim:'#7c2f48',pants:'#4c5160',boot:'#2f2a2e',mitt:'#f6c69a',hair:'#3a2a22',skin:'#f6c69a',hat:'visor',W:6.8,H:7.8,hem:-11},
  // 7 porter: voyageur capote, sash, long red toque, pack frame
  {coat:'#4f7f97',shade:'#365f75',trim:'#d23f34',pants:'#4f4237',boot:'#5a3a2a',mitt:'#9a6a3e',hair:'#2e2520',skin:'#dca275',hat:'voyageur',hatC:'#d23f34',W:7.8,H:8.8,hem:-9},
  // 8 customer: plum cloak, shawl, kerchief, fur muff
  {coat:'#7d4b8c',shade:'#5b3468',trim:'#f3e6cf',pants:'#4a3a52',boot:'#3c2a2a',mitt:'#f3e6cf',hair:'#a65a2e',skin:'#f8cda4',hat:'kerchief',hatC:'#e9b949',W:7,H:10.5,hem:-2.5},
  // 9 customer: navy greatcoat, top hat, whiskers, cane
  {coat:'#2f4f7a',shade:'#213a5c',trim:'#e5b54d',pants:'#2b3442',boot:'#2a2326',mitt:'#3a3030',hair:'#c9c3b8',skin:'#efb88e',hat:'tophat',hatC:'#2a2b33',beard:'#d6d0c4',W:7.6,H:9,hem:-4},
  // 10 customer: kid in a teal snowsuit and pompom hat
  {coat:'#22a39c',shade:'#137671',trim:'#fff1d8',pants:'#22a39c',boot:'#7a3e5e',mitt:'#ee5f8f',hair:'#6b3a1f',skin:'#f8cda4',hat:'pompom',hatC:'#ee5f8f',W:6.8,H:7.6,hem:-9,kid:true},
  // 11 stoker: charcoal coat, ochre cap and leather apron
  {coat:'#37434c',shade:'#232a32',trim:'#fcaa31',pants:'#433d34',boot:'#312e32',mitt:'#bc7839',hair:'#47342c',skin:'#e5ad87',hat:'toque',hatC:'#df7529',hatT:'#ffd383',W:8,H:9,hem:-9},
];

function pplPaint(col,edge,w){if(col){c.fillStyle=col;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=w||1.5;c.stroke()}}
function pplOval(x,y,a,b,col,edge,rot,w){c.beginPath();c.ellipse(x,y,a,b,rot||0,0,Math.PI*2);pplPaint(col,edge,w)}
function pplRect(x,y,w,h,r,col,edge,lw){c.beginPath();c.roundRect(x,y,w,h,r);pplPaint(col,edge,lw)}
function pplPoly(p,col,edge,w){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();pplPaint(col,edge,w)}
function pplLine(x,y,u,v,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function pplWood(x,y,u,v,w){pplLine(x,y,u,v,ink,w+1.6);pplLine(x,y,u,v,'#c98a4b',w)}
function pplLimb(x,y,u,v,b,col,w,dim){
  const l=Math.hypot(u-x,v-y)||1,kx=(x+u)/2-(v-y)/l*b,ky=(y+v)/2+(u-x)/l*b;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(kx,ky,u,v);
  c.strokeStyle=ink;c.lineWidth=w+3;c.stroke();
  c.strokeStyle=col;c.lineWidth=w;c.stroke();
  if(dim){c.strokeStyle='rgba(22,38,62,.22)';c.stroke()}
}
function pplEase(k){return k*k*(3-2*k)}

// ---------- tools and effects ----------
// Tool tier: 0 hatchet, 1 iron axe, 2 double axe, 3 chainsaw. The player (-1) uses
// the frontier tools; loggers and hunters use their own trade's tier, which stops at 2.
function pplTier(r){
  if(typeof state!=='object'||!state)return 0;
  return Math.max(0,Math.min(3,(r===-1?state.axe:state.crewTools?.[r])|0));
}
// Point (u,v) of a tool frame translated to x,y and rotated by a.
function pplAt(x,y,a,u,v){const s=Math.sin(a),o=Math.cos(a);return [x+u*o-v*s,y+u*s+v*o]}
// Axes: grip at x,y, handle along local -y, blade toward local +x.
function pplAxe(x,y,a,tier){
  c.save();c.translate(x,y);c.rotate(a);
  if(tier===0){
    pplLine(0,2.5,0,-14.5,ink,3.6);pplLine(0,2.5,0,-14.5,'#b77a43',2);
    pplLine(-1.5,1.6,1.5,.8,'#6b4a2c',1);
    pplPoly([-1.8,-15,1.2,-16,5.4,-17.8,5.8,-11.8,1.4,-12.8,-1.8,-12.6],'#8f9ea9',ink,1.3);
    pplLine(4.9,-16.6,5.1,-12.8,'#dfe8ee',1);
  }else if(tier===1){
    pplLine(0,3,0,-21,ink,4);pplLine(0,3,0,-21,'#c98a4b',2.2);pplLine(-.4,1,-.4,-18,'#ecb578',.7);
    pplPoly([-2.8,-21.2,1.4,-22.4,7.2,-25.4,7.8,-16.4,1.8,-18,-2.8,-17.6],'#a9bfcf',ink,1.4);
    pplLine(6.5,-23.8,7,-17.6,snow,1.3);
    pplRect(-2.4,-20.6,1.4,2.6,.4,'#6f8494');
  }else{
    pplLine(0,4,0,-27,ink,4.4);pplLine(0,4,0,-27,'#9c5a2e',2.6);pplLine(-.5,1,-.5,-24,'#d9925a',.7);
    for(let v=3;v>-3;v-=1.7)pplLine(-1.5,v,1.5,v-.9,'#c23a30',1.3);
    for(const m of [1,-1])pplPoly([1.4*m,-28,6.4*m,-31.2,9.8*m,-30.6,9.2*m,-19,6*m,-19.4,1.4*m,-22.6],'#cfe0ea',ink,1.4);
    pplLine(8.6,-29.6,8.2,-20.2,snow,1.4);pplLine(-8.6,-29.6,-8.2,-20.2,snow,1.4);
    pplRect(-1.9,-28.6,3.8,6.6,.8,'#e0a63a',ink,1);
  }
  c.restore();
}
// Chainsaw: rear grip at x,y, bar along local -y, front handle at local (-9,-7.7); run 0..1 drives chain, shake and exhaust.
function pplSaw(x,y,a,run,T){
  const j=Math.sin(T*97)*.45*run;
  c.save();c.translate(x+j,y-j*.6);c.rotate(a);
  pplRect(-.6,-28,5,20,2.5,'#c3ced6',ink,1.4);
  pplLine(1.9,-24,1.9,-10,'#eef3f6',.8);
  c.save();c.setLineDash([1.4,1.2]);c.lineDashOffset=-T*80*run;
  c.beginPath();c.roundRect(-1.2,-28.6,6.2,21.2,3.1);c.strokeStyle=ink;c.lineWidth=1.4;c.stroke();c.restore();
  pplOval(1.9,-25.4,1.1,1.1,'#8a98a3',ink,0,.8);
  c.beginPath();c.moveTo(-2.6,0);c.quadraticCurveTo(-1,4.2,1.6,-.4);c.strokeStyle=ink;c.lineWidth=3.2;c.stroke();c.strokeStyle='#2c3644';c.lineWidth=1.6;c.stroke();
  pplRect(-6,-13,9.6,12,[3,3,2,2],'#ee7a2a',ink,1.5);
  pplRect(-6,-6.2,9.6,2.6,0,'#2c3644');
  pplRect(-4.6,-11.4,4.6,2.6,.6,'#ffe2a0');
  pplOval(2,-3,1.3,1.3,'#8a98a3',ink,0,.9);
  pplRect(-7.4,-1.4,2.2,2.6,.6,'#2c3644',ink,.9);
  c.beginPath();c.moveTo(-5.4,-2.6);c.quadraticCurveTo(-12.4,-7.4,-5.6,-13.4);c.strokeStyle=ink;c.lineWidth=3.4;c.stroke();c.strokeStyle='#2c3644';c.lineWidth=1.8;c.stroke();
  pplRect(-8.4,-15,7.2,1.8,.6,'#2c3644',ink,1);
  c.restore();
  const [ex,ey]=pplAt(x,y,a,-3,-.5);
  for(let i=0;i<2;i++){
    const q=(T*(1.2+run*2.4)+i*.5)%1;
    pplOval(ex-q*4,ey-q*10,1+q*2.4,.9+q*2,`rgba(205,214,224,${(1-q)*(.25+run*.4)})`);
  }
}
function pplChip(x,y,rot,alpha){
  c.save();c.globalAlpha=Math.max(0,alpha);c.translate(x,y);c.rotate(rot);
  pplRect(-1.4,-.8,2.8,1.6,.5,'#f0b56d',ink,.8);
  c.restore();
}
// One strike's burst of wood chips, k 0..1 since contact.
function pplChips(x,y,k,n){
  for(let i=0;i<n;i++){
    const h=Math.sin(i*12.9+1)*.5+.5,vx=(i%3-1.3)*5-h*10,vy=-8-h*10-(i%2)*3;
    pplChip(x+vx*k,Math.min(-.5,y+vy*k+26*k*k),i*1.7+k*(6+i),1-k*k*k);
  }
}
// Continuous chainsaw spray thrown back and down from the bar.
function pplSpray(x,y,T){
  for(let i=0;i<9;i++){
    const q=(T*3.1+i*.618)%1,h=Math.sin(i*12.9)*.5+.5;
    pplChip(x-q*(8+h*13),Math.min(-.5,y-q*(5+h*6)+q*q*20),i+q*9,1-q);
  }
}
function pplImpact(x,y,k){
  c.save();c.globalAlpha=1-k*k;
  for(let i=0;i<5;i++){
    const a=-2.6+i*.62,d=2.5+k*5;
    pplLine(x+Math.cos(a)*d,y+Math.sin(a)*d,x+Math.cos(a)*(d+3),y+Math.sin(a)*(d+3),ink,1.2);
  }
  c.restore();
}
// Motion trail behind a swinging head; angles use the tool convention (0 up, +pi/2 forward).
function pplSwoosh(x,y,R,from,to,w,alpha){
  if(to<=from)return;
  c.save();c.globalAlpha=Math.max(0,alpha);
  c.beginPath();c.arc(x,y,R,from-Math.PI/2,to-Math.PI/2);
  c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=w;c.stroke();
  c.strokeStyle='rgba(110,165,215,.55)';c.lineWidth=w*.4;c.stroke();
  c.restore();
}
// Caught fish hung by the mouth at x,y, nose up.
function pplFish(x,y,rot){
  c.save();c.translate(x,y);c.rotate(rot);c.translate(-5,0);
  pplPoly([-4,0,-7.2,-2.7,-7.2,2.7],'#5f8fb0',ink,1);
  pplOval(0,0,5,2.4,'#8fc0d8',ink,0,1.2);
  c.beginPath();c.ellipse(0,.6,4.2,1.4,0,0,Math.PI);pplPaint('#e9f3f7');
  pplLine(-3,-.2,3,-.2,'#e98a8a',.9);
  pplOval(3,-.7,.55,.55,ink);
  c.restore();
}
function pplCatch(x,y,n,T,spin,alpha){
  c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(spin);
  for(let i=0;i<n;i++){const o=i-(n-1)/2;pplFish(o*2.6,Math.abs(o)*.8,-Math.PI/2+o*.3+Math.sin(T*14+i*2)*.22)}
  c.restore();
}
function pplRod(x,y,a,bend){
  const dx=Math.sin(a),dy=-Math.cos(a);
  const bx=x-dx*4,by=y-dy*4,tx=x+dx*27+bend*.5,ty=y+dy*27+bend*1.4;
  c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(x+dx*13,y+dy*13+bend*.3,tx,ty);
  c.strokeStyle=ink;c.lineWidth=3;c.stroke();c.strokeStyle='#a86a36';c.lineWidth=1.5;c.stroke();
  pplLine(bx,by,x+dx*2.5,y+dy*2.5,ink,3.8);pplLine(bx,by,x+dx*2.5,y+dy*2.5,'#e0b47a',2.2);
  pplOval(x-dx*1.5-dy*1.8,y-dy*1.5+dx*1.8,1.7,1.7,'#9fb4c4',ink,0,1.1);
  pplOval(tx,ty,.9,.9,'#e8423a');
  return [tx,ty];
}
function pplRipples(x,y,T,dip){
  c.save();c.strokeStyle='#3f8fc4';c.lineWidth=1;
  for(let i=0;i<2;i++){
    const q=(T*(.7+dip*1.6)+i*.5)%1,r=2.5+q*(7+dip*3);
    c.globalAlpha=(1-q)*.75;c.beginPath();c.ellipse(x,y,r,r*.45,0,0,Math.PI*2);c.stroke();
  }
  c.restore();
  if(dip>.5)for(let i=0;i<3;i++){
    const q=(T*2.6+i/3)%1;
    pplOval(x+(i-1)*4.5*q,y-1.5-Math.sin(q*Math.PI)*6,.9,.9,'#bfeefa','#2f7fb0',0,.6);
  }
}
function pplBobber(x,y,dip,water){
  c.save();
  if(water){c.beginPath();c.rect(x-6,y-14,12,14);c.clip()}
  const v=y+dip*3.4;
  pplLine(x,v-5,x,v-7,ink,1.1);
  pplOval(x,v-2.6,2.3,2.6,'#e8423a');
  c.beginPath();c.ellipse(x,v-2.6,2.3,2.6,0,0,Math.PI);pplPaint(snow);
  pplOval(x,v-2.6,2.3,2.6,null,ink,0,1.2);
  pplOval(x-.8,v-3.7,.6,.7,'rgba(255,255,255,.85)');
  c.restore();
}
function pplFishLine(tx,ty,fx,fy,dip,water,T){
  if(water)pplRipples(fx,fy,T,dip);
  const ey=fy-7+dip*3.4;
  c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo((tx+fx)/2+1,(ty+ey)/2+4*(1-dip),fx,ey);
  c.strokeStyle='#2e4256';c.lineWidth=.9;c.stroke();
  pplBobber(fx,fy,dip,water);
}
function pplBreath(x,y,T,rate,seed){
  const k=((T*rate+seed)%1+1)%1;
  if(k>.45)return;
  const q=k/.45;
  c.save();c.globalAlpha=(1-q)*.75;
  pplOval(x+2+q*5,y-q*3,1.1+q*2,1+q*1.6,'#ffffff','rgba(120,160,195,.6)',0,.8);
  pplOval(x+4+q*7.5,y-1-q*4.5,.7+q*1.4,.6+q*1.1,'#ffffff');
  c.restore();
}

// ---------- pose: hand targets, lean, layered tool callbacks ----------
function pplPose(L,r,T,p,busy,tool,moving,s,action,catchSize){
  const own=r>=-1&&r<=1,tier=own?pplTier(r):0;
  const hang=(a,l,x,y)=>[x+Math.sin(a)*l,y+Math.cos(a)*l];
  const P={lean:moving?.07:Math.sin(T*1.3+r)*.01,stance:moving?0:.8,mood:0,nod:0,farFront:false,breath:[.32,r*.29+.4],
    near:hang(moving?-s*.85:-.12,10.4,-1.2,-24.2),far:hang(moving?s*.85:.16,10,3.2,-24.4)};
  if(r===9&&busy!=='serve')P.front=()=>{
    const [x,y]=P.near;
    pplLine(x+.4,y-1.4,x+2.4,.4,ink,2.8);pplLine(x+.4,y-1.4,x+2.4,.4,'#4a3226',1.4);
    pplOval(x+.2,y-2,1.4,1.2,L.trim,ink,0,1);
  };
  if(moving){
    if(tool==='axe'||!tool&&own){
      if(tier===3){P.near=[4,-15.5];P.front=()=>pplSaw(4,-15.5,2.05+s*.1,.15,T)}
      else{P.near=[5.4,-17.6];P.back=()=>pplAxe(5.4,-17.6,-.95,tier)}
    }else if(tool==='pole'){
      P.near=[5.4,-17.6];
      P.back=()=>{const t=pplRod(5.4,-17.6,-.8,0);pplFishLine(t[0],t[1],t[0]+Math.sin(T*7)*2,t[1]+11,0,false,T)};
    }
    return P;
  }
  if(!busy){
    // Crew who own the tools keep the current tier in hand while idle.
    if(own){
      if(tier===0){P.near=[1.6,-14.2];P.front=()=>pplAxe(1.6,-14.2,2.45+Math.sin(T*1.6+r)*.05,0)}
      else if(tier===1){
        Object.assign(P,{near:[9.4,-23.8],far:[9.8,-25],farFront:true,lean:.04});
        P.front=()=>{c.save();c.translate(9.4,-23.8);c.scale(-1,1);pplAxe(0,0,Math.PI+.12,1);c.restore()};
      }else if(tier===2){P.near=[5.4,-17.6];P.back=()=>pplAxe(5.4,-17.6,-.95,2)}
      else{P.near=[3.6,-15.4];P.front=()=>pplSaw(3.6,-15.4,2.05,.12,T)}
    }
    if(r===8){P.near=[6.6,-16.6];P.far=[8,-17];P.fx=()=>{pplOval(7.4,-16.8,3.6,2.7,L.trim,ink,0,1.3);pplLine(5.2,-18.4,9.4,-18.6,'rgba(160,120,90,.5)',1)}}
    if(r===7){P.near=[.4,-19.4];P.far=[5,-20]}
    return P;
  }
  if(busy==='axe'){
    // One swing per phase; impact lands at 0.78 so it reads just before the haul arrives.
    const wood=action===0;
    if(tier===3){
      // Chainsaw: braced cutting stance, bar sinks through the cut while the chain runs.
      let a,push=2.5,run=1;
      if(p<.15){const k=pplEase(p/.15);a=1.15+.47*k;push*=k;run=.3+.7*k}
      else if(p>.88){const k=pplEase((p-.88)/.12);a=1.95-.8*k;push*=1-k;run=1-.7*k}
      else a=1.62+.33*(p-.15)/.73;
      const gx=-.5+push,gy=-16.5;
      Object.assign(P,{lean:.12+push*.02,stance:3.2,mood:1,farFront:true,breath:[1.2,r*.31],
        near:[gx,gy],far:pplAt(gx,gy,a,-9,-7.7),front:()=>pplSaw(gx,gy,a,run,T)});
      if(wood&&p>=.15&&p<=.9){const [sx,sy]=pplAt(gx,gy,a,4.4,-19);P.fx=()=>pplSpray(sx,sy,T)}
    }else{
      const up=[-.55,-1,-1.5][tier],hit=[1.85,2.05,2.3][tier],R=[15,23,26.5][tier],G=[[2,4.5],[6,9.5],[6,10.5]][tier];
      let b;
      if(p<.55)b=1.5-(1.5-up)*pplEase(p/.55);
      else if(p<.68)b=up-.12*Math.sin((p-.55)/.13*Math.PI);
      else if(p<.78){const k=(p-.68)/.1;b=up+(hit-up)*k*k}
      else b=hit-.55*((p-.78)/.22);
      const x=1,y=-22.5,dx=Math.sin(b),dy=-Math.cos(b);
      Object.assign(P,{lean:(b-.5)*(.06+tier*.02),stance:2+tier*.4,mood:1,farFront:true,breath:[1.45,r*.31-.8],
        far:[x+dx*G[0],y+dy*G[0]],near:[x+dx*G[1],y+dy*G[1]],front:()=>pplAxe(x,y,b,tier)});
      if(p>.68&&p<.9)P.back=()=>pplSwoosh(x,y,R,up,Math.min(b,hit),2+tier*2,p<.78?1:1-(p-.78)/.12);
      if(p>.78&&p<.98){
        const k=(p-.78)/.2,ix=x+Math.sin(hit)*R,iy=y-Math.cos(hit)*R;
        P.fx=()=>{pplImpact(ix,iy,k);if(wood)pplChips(ix,iy,k,4+tier*2)};
      }
    }
  }else if(busy==='pole'){
    // cast, wait, nibble, bite, reel the catch up the line, hold it, toss it to the pack.
    const H=[7,-17.5],W=[34,4],G=[12,-27],n=catchSize;
    let a=.95+Math.sin(T*1.7)*.03,bend=1,dip=0,cast=1,fish=null,toss=-1,grab=0,splash=false;
    if(p<.1){
      const k=p/.1;
      a=k<.45?.95-1.7*pplEase(k/.45):-.75+1.7*(1-(1-(k-.45)/.55)**2);
      cast=k<.55?0:(k-.55)/.45;P.lean=k<.45?-.08*k/.45:-.08+.14*(k-.45)/.55;
    }else if(p<.52){if(p>.38)dip=.45*Math.max(0,Math.sin(T*7))**6}
    else if(p<.62){
      a=1.12+Math.sin(T*22)*.04;bend=5+Math.sin(T*25)*1.5;dip=1;P.lean=-.12;P.mood=3;
      P.fx2=()=>text('!',2,-47+Math.sin(T*12),12,'#ffd23a',ink);
    }else if(p<.9){
      const q=Math.min(1,(p-.62)/.18),e=pplEase(q);
      a=.3+.82*(1-e)+Math.sin(T*(q<1?20:3))*.03;bend=q<1?6-4*e:2;P.lean=-.12+.1*e;P.mood=2;splash=q<.35;
      const hx=H[0]+Math.sin(a)*27+bend*.5,hy=H[1]-Math.cos(a)*27+bend*1.4+7;
      if(q<.7){const m=pplEase(q/.7);fish=[W[0]+(hx-W[0])*m,W[1]+(hy-W[1])*m-Math.sin(m*Math.PI)*6]}
      else{grab=pplEase((q-.7)/.3);fish=[hx+(G[0]-hx)*grab,hy+(G[1]-hy)*grab]}
    }else{toss=(p-.9)/.1;a=.3;bend=1.2;P.mood=2;grab=1-pplEase(toss)}
    const dx=Math.sin(a),dy=-Math.cos(a),fx0=H[0]+dx*5,fy0=H[1]+dy*5;
    Object.assign(P,{near:H,far:[fx0+(G[0]-fx0)*grab,fy0+(G[1]-fy0)*grab],farFront:true,stance:1.2});
    P.front=()=>{
      const [tx,ty]=pplRod(H[0],H[1],a,bend);
      if(fish){
        if(splash)pplRipples(W[0],W[1],T,1);
        pplLine(tx,ty,fish[0],fish[1],'#2e4256',.9);
        pplBobber(fish[0]+(tx-fish[0])*.4,fish[1]+(ty-fish[1])*.4+2.6,0,false);
        pplCatch(fish[0],fish[1],n,T,0,1);
      }else if(toss>=0){
        const lx=tx+Math.sin(T*4),ly=ty+11;
        pplLine(tx,ty,lx,ly-4.6,'#2e4256',.9);pplBobber(lx,ly,0,false);
        pplCatch(G[0]+(-12-G[0])*toss,G[1]+(-12-G[1])*toss-Math.sin(toss*Math.PI)*10,n,T,toss*5,1-toss*toss);
      }else{
        let fx=W[0],fy=W[1]+(dip?0:Math.sin(T*3)*.5);
        if(cast<1){
          const hx=tx+Math.sin(T*9)*1.2,hy=ty+9,q=pplEase(cast);
          fx=hx+(W[0]-hx)*q;fy=hy+(W[1]-hy)*q-Math.sin(q*Math.PI)*14;
        }
        pplFishLine(tx,ty,fx,fy,dip,cast>=1,T);
      }
    };
  }else if(busy==='serve'){
    const k=.5+.5*Math.sin(T*3.2),hx=11+k*2.5,hy=-19-k*1.5;
    Object.assign(P,{near:[hx,hy],far:[5.4,-14.4],nod:Math.sin(T*3.2)*.6,mood:2,lean:.04+k*.04});
    P.fx=r>=8?()=>{
      pplOval(hx+.6,hy-2.6,2,2,'#ffcf32','#bc7013',0,1);
      const g=(T*2)%1;if(g<.3)pplLine(hx+3.4,hy-5.6,hx+4.6,hy-6.8,'#fff3a8',1);
    }:()=>{
      c.save();c.translate(hx+1,hy-3.4);c.rotate(-.3);
      pplRect(-2.2,-2.8,4.8,5.4,.6,'#fff7e0',ink,1);pplLine(-1,-1.2,1.6,-1.2,'#9aa6b2',.6);pplLine(-1,.4,1.6,.4,'#9aa6b2',.6);
      c.restore();
    };
  }
  return P;
}

// ---------- body parts ----------
function pplLeg(hx,fx,lift,L,back){
  const fy=-lift,bh=L.bootH||5;
  pplLimb(hx,-12.5,fx,fy-3.2,-.9,L.pants,4.2,back);
  pplRect(fx-3.1,fy-bh,7.6,bh,[2,2.6,1.3,1.3],L.boot,ink);
  pplLine(fx-2.2,fy-bh+1.2,fx+2,fy-bh+1.2,'rgba(255,255,255,.25)',1);
  if(back)pplRect(fx-3.1,fy-bh,7.6,bh,[2,2.6,1.3,1.3],'rgba(22,38,62,.22)');
}
function pplMitt(x,y,L,far){
  pplOval(x,y,2.3,2.2,L.mitt,ink,0,1.3);
  pplOval(x+1.3,y-1.2,.9,1,L.mitt,ink,0,.9);
  if(far)pplOval(x,y,2.3,2.2,'rgba(22,38,62,.18)');
}
function pplArm(sx,sy,hx,hy,L,r,far){
  const dx=hx-sx,dy=hy-sy,b=dx>=0?1.7:dy>0?1.2:-1.7;
  pplLimb(sx,sy,hx,hy,b,L.coat,3.7,far);
  const cuff=r===-1||r===8||r===10?L.trim:r===6?'#c8414f':null;
  if(cuff){const k=r===6?.42:.78;pplOval(sx+dx*k,sy+dy*k,r===6?1.6:2.1,r===6?1.6:2.1,cuff,ink,0,1)}
  pplMitt(hx,hy,L,far);
}
function pplCoatPath(L){
  const W=L.W,H=L.H,h=L.hem;
  c.beginPath();
  c.moveTo(-W+2,-27.6);
  c.quadraticCurveTo(-W-.6,-27.2,-W-.4,-22.5);
  c.lineTo(-H,h);
  c.quadraticCurveTo(0,h+2.2,H,h);
  c.lineTo(W+.4,-22.5);
  c.quadraticCurveTo(W+.6,-27.2,W-2,-27.6);
  c.quadraticCurveTo(0,-29,-W+2,-27.6);
  c.closePath();
}
function pplHemLine(h,col,w,dy){
  c.beginPath();c.moveTo(-14,h-1.2+dy);c.quadraticCurveTo(0,h+1+dy,14,h-1.2+dy);
  c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function pplBackGear(L,r,T,moving){
  if(r===-1){
    c.beginPath();
    for(let i=0;i<=6;i++){
      const u=i/6,x=-3-u*(moving?11:8),y=-26+u*(moving?1:6)+Math.sin(T*(moving?13:4)-u*4)*u*(moving?2.2:1);
      i?c.lineTo(x,y):c.moveTo(x,y);
    }
    c.strokeStyle=ink;c.lineWidth=5.2;c.stroke();
    c.strokeStyle='#d9382b';c.lineWidth=3.2;c.stroke();
    c.setLineDash([1.4,2.8]);c.strokeStyle='#ffd9a0';c.stroke();c.setLineDash([]);
  }else if(r===2){
    pplRect(-12.6,-19.4,6.2,6.6,1.5,'#c99a55',ink,1.3);
    pplLine(-12,-16.6,-7,-16.6,'#9a6d36',.8);pplLine(-12,-14.6,-7,-14.6,'#9a6d36',.8);
    pplRect(-13,-20.4,7,1.8,.6,'#a87a3e',ink,1);
  }else if(r===7){
    pplWood(-10.6,-8,-11.4,-40,2);pplWood(-6.4,-10,-6.9,-41,2);
    for(const y of [-37.5,-31,-24.5])pplWood(-11.4,y,-6.6,y-.4,1.6);
    pplLine(-11.6,-35.6,-6.4,-33,'#e8d5ae',.8);pplLine(-11.6,-29,-6.4,-26.6,'#e8d5ae',.8);
  }
}
function pplTorso(L,r){
  const W=L.W,H=L.H,h=L.hem;
  pplCoatPath(L);pplPaint(L.coat);
  c.save();c.clip();
  pplOval(-W-2.2,-17,4.4,16,L.shade);
  pplHemLine(h,'rgba(22,38,62,.16)',3,-.6);
  switch(r){
    case -1:
      pplLine(3.6,-27,4.2,h+1,'rgba(36,55,73,.5)',.9);
      pplRect(3.3,-23.6,1.6,2.6,.5,'#ffd27a',ink,.8);
      pplRect(-2.8,-18.6,5,3.6,1,L.shade);pplLine(-2.8,-18.4,2.2,-18.4,ink,.8);
      pplHemLine(h,L.trim,3.4,0);
      break;
    case 0:
      for(const x of [-6.5,-3,.5,4,7.5])pplLine(x,-30,x,2,'rgba(36,14,20,.42)',1.5);
      for(const y of [-24.5,-20,-15.5,-11])pplLine(-12,y,12,y,'rgba(36,14,20,.42)',1.5);
      for(const x of [-4.8,2.2])pplLine(x,-30,x,2,'rgba(255,190,150,.25)',.6);
      pplRect(-12,-15.6,24,2.3,0,'#3a2a22');pplRect(3,-16,2.6,3,.5,'#e6b04a',ink,.7);
      break;
    case 1:
      pplLine(3.8,-26,4.6,h+1,'rgba(90,55,30,.6)',1);
      pplLine(-6,-27.6,6.6,-14.8,ink,3);pplLine(-6,-27.6,6.6,-14.8,'#5e3a25',1.7);
      pplRect(-12,-15.4,24,2,0,'#5e3a25');
      pplRect(-6.2,-15.6,4.2,4.2,1,'#8a5a36',ink,1);
      break;
    case 2:
      pplLine(4,-27,4.8,h+1,'rgba(130,90,10,.6)',1);
      for(const y of [-23,-19.2,-15.4])pplOval(5.6,y,.8,.8,ink);
      pplLine(-12,-14,12,-14.6,'rgba(130,90,10,.45)',1);
      pplLine(5.4,-25,7,-12,'rgba(255,255,255,.45)',1.2);
      break;
    case 6:
      pplPoly([-5.8,-26,7,-26,7.6,-14,4.6,-12,1.6,-14,-6.8,-14],L.trim,ink,1);
      for(const y of [-22,-18.6,-15.4])pplOval(5,y,.7,.7,'#e5b54d');
      c.beginPath();c.moveTo(5.2,-17.6);c.quadraticCurveTo(2.6,-15.2,.2,-16.8);c.strokeStyle='#e5b54d';c.lineWidth=.7;c.stroke();
      break;
    case 7:
      pplRect(-12,-17,24,3.4,0,L.trim);pplLine(-12,-15.3,12,-15.3,'#f2c230',.8);
      pplLine(-3,-27.6,-2,-17,ink,2.8);pplLine(-3,-27.6,-2,-17,'#6b4a2e',1.6);
      pplLine(4,-26,5.6,-17,'rgba(255,255,255,.25)',1);
      break;
    case 8:
      pplLine(4.6,-26,H-1.4,h,'rgba(30,10,40,.4)',1);
      pplLine(5.6,-26,H-.4,h,L.trim,2.2);
      pplHemLine(h,L.trim,3.2,0);
      break;
    case 9:
      pplPoly([1,-27.4,6.8,-27.4,4,-18.6],L.shade,ink,1);
      for(const y of [-21,-16.6,-12.2])for(const x of [1.4,5.4])pplOval(x,y,.75,.75,L.trim,ink,0,.5);
      pplLine(-4,h,-4,-12,'rgba(10,20,40,.4)',1);
      break;
    case 10:
      pplLine(3.6,-27,4,h+1,'rgba(10,60,60,.5)',.9);
      pplRect(-12,-21.6,24,2.4,0,'#fff1d8');
      pplHemLine(h,L.shade,2.4,-.2);
      break;
  }
  pplLine(W-2,-25.4,H-2.6,h-1.2,'rgba(255,255,255,.2)',1.4);
  c.restore();
  pplCoatPath(L);pplPaint(null,ink,1.6);
  switch(r){
    case -1:
      pplLine(-7.4,-10.6,-9.8,-19.4,ink,2.8);pplLine(-7.4,-10.6,-9.8,-19.4,'#c98a4b',1.3);
      pplPoly([-11.2,-20.4,-8,-21.2,-7.8,-18,-10.6,-17.8],'#a9bfcf',ink,1);
      break;
    case 1:
      for(let x=-7.6;x<=7.8;x+=1.7){
        const y=h+1.1*(1-(x/H)**2);
        pplLine(x,y,x-.5,y+2.6,ink,2.3);pplLine(x,y,x-.5,y+2.6,L.trim,1);
      }
      break;
    case 7:
      for(const [x,u] of [[-5.6,-6.8],[-4,-4.6]]){
        pplLine(x,-14.4,u,-7.4,ink,3.2);pplLine(x,-14.4,u,-7.4,L.trim,1.8);
        pplLine(u-.8,-7,u+.8,-7,'#f2c230',1.4);
      }
      break;
  }
}
function pplCollar(L,r){
  switch(r){
    case -1:
      pplRect(-4.8,-28.8,12,4.4,2,'#d9382b',ink,1.4);
      pplLine(-1,-28.2,-1.4,-24.8,'#ffd9a0',1.2);pplLine(3,-28.2,2.6,-24.8,'#ffd9a0',1.2);
      break;
    case 6:
      pplPoly([-.6,-27.8,3.4,-27,1.4,-25.4],'#ffffff',ink,1);
      pplPoly([3.4,-26.8,.8,-28.4,.8,-25.2],L.trim,ink,1);pplPoly([3.4,-26.8,6,-28.4,6,-25.2],L.trim,ink,1);
      pplOval(3.4,-26.8,.8,.8,L.trim,ink,0,.8);
      break;
    case 8:
      pplPoly([-7.8,-27.2,7.6,-27.6,8.8,-21.4,4.6,-18.4,-.4,-21.4,-8.6,-20],'#c9634a',ink,1.3);
      for(let x=-7;x<8;x+=1.8)pplLine(x,-20.6-(x>0?x*.25:0),x-.2,-19-(x>0?x*.25:0),'#9a4434',.7);
      break;
    case 9:pplOval(3.4,-26.4,2.4,2.6,'#f7f3ea',ink,0,1.1);break;
    default:pplOval(1.6,-27,5.4,1.9,L.shade,ink,0,1.3);
  }
}
function pplToqueDome(x,y,col){
  c.beginPath();c.moveTo(x-6,y-2.6);c.bezierCurveTo(x-6.2,y-10.4,x+6,y-10.4,x+5.8,y-2.8);c.closePath();
  pplPaint(col,ink,1.5);
}
function pplHatBack(L,x,y,T,sw){
  switch(L.hat){
    case 'hood':
      pplOval(x-1.6,y-.6,8.4,8.8,L.coat,ink);
      pplOval(x-4.4,y-1,3.6,6,L.shade);
      break;
    case 'kerchief':
      pplOval(x-1,y,7,7.4,L.hatC,ink);
      for(const [u,v] of [[-4.6,-2.4],[-2.2,3.4],[-5.4,3],[-1.6,-5.4],[-6.4,.4]])pplOval(x+u,y+v,.7,.7,'#fff5d8');
      break;
    case 'pompom':
      pplPoly([x-5.2,y-2.6,x-2.4,y-1.8,x-3.2,y+4.4,x-5.4,y+3.6],L.hatC,ink,1.3);
      pplLine(x-4.2,y+4.2,x-4,y+7.4,'#fff1d8',.9);
      break;
    case 'coon':
      pplOval(x-2.2,y-.6,4.6,5.4,L.hair,ink);
      for(let i=4;i>=0;i--)pplOval(x-5.2-i*1.1+sw*i*.35,y-4+i*2.6,2.7-i*.18,2.5-i*.15,i%2?'#4a3022':'#b98c5c',ink,0,1.2);
      break;
    case 'voyageur':
      pplOval(x-2.2,y-.6,4.6,5.4,L.hair,ink);
      c.beginPath();c.moveTo(x-1,y-8.2);c.quadraticCurveTo(x-9-sw,y-11.4,x-11-sw,y-2.6);
      c.lineTo(x-8.2-sw*.6,y-2.8);c.quadraticCurveTo(x-7,y-7.2,x-2.6,y-5);c.closePath();pplPaint(L.hatC,ink);
      pplOval(x-11-sw,y-1.6,1.7,2,'#f2c230',ink,0,1.1);
      break;
    default:pplOval(x-2.2,y-.6,4.6,5.4,L.hair,ink);
  }
}
function pplHatFront(L,x,y){
  switch(L.hat){
    case 'hood':{
      const cx=x+.7,cy=y+.3,rx=6.6,ry=7;
      for(let i=0;i<11;i++){const a=i/11*Math.PI*2+.3;pplOval(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,2.1,2.1,ink)}
      c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);c.strokeStyle=ink;c.lineWidth=4.4;c.stroke();
      for(let i=0;i<11;i++){const a=i/11*Math.PI*2+.3;pplOval(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,1.5,1.5,L.trim)}
      c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);c.strokeStyle=L.trim;c.lineWidth=2.8;c.stroke();
      c.beginPath();c.ellipse(x-1.6,y-.6,7.4,7.8,0,3.6,4.4);c.strokeStyle='rgba(255,255,255,.4)';c.lineWidth=1.3;c.stroke();
      break;
    }
    case 'toque':
      pplToqueDome(x,y,L.hatC);
      for(let i=0;i<4;i++){const u=x-3.6+i*2.4;pplLine(u,y-4.4,u+.3*(i-1.5),y-7.6,'rgba(255,255,255,.18)',1)}
      pplRect(x-6.6,y-4.6,12.8,3.3,1.6,'#2b3643',ink,1.3);
      pplOval(x-.3,y-9.2,2.3,2.2,L.hatT,ink,0,1.3);
      break;
    case 'coon':
      pplRect(x-5.9,y-9,12,6.8,[4.5,4.5,1.5,1.5],L.hatC,ink);
      for(let i=0;i<5;i++)pplLine(x-4+i*2.2,y-7.8,x-4.6+i*2.2,y-5.4,'#5a3a26',1);
      pplRect(x-5.9,y-3.8,12,1.8,.8,'#5a3a26');
      break;
    case 'souwester':
      pplOval(x-1.2,y-3.2,9.6,2.4,L.coat,ink,-.16);
      c.beginPath();c.moveTo(x-5.4,y-2.6);c.bezierCurveTo(x-5.4,y-10,x+5.4,y-10,x+5.4,y-2.8);c.closePath();pplPaint(L.coat,ink);
      pplLine(x,y-7.6,x+.4,y-3.2,L.shade,1);
      c.beginPath();c.ellipse(x-1.2,y-3.2,9.6,2.4,-.16,0,Math.PI);pplPaint(L.coat,ink);
      pplLine(x-2.6,y-1.2,x+2,y+5.6,'#7a5a1e',.9);
      break;
    case 'visor':
      c.beginPath();c.ellipse(x-.3,y-2.2,5.9,4.6,0,Math.PI,Math.PI*2);c.closePath();pplPaint(L.hair,ink,1.3);
      pplLine(x+1,y-6.4,x+1.4,y-3,'rgba(255,255,255,.25)',.8);
      pplLine(x-5.6,y-3,x+5,y-3.6,'#2f8f5a',1.6);
      pplPoly([x+2,y-5.2,x+10.2,y-3.6,x+9.6,y-1.8,x+2.6,y-2.6],'rgba(64,196,120,.82)',ink,1.2);
      break;
    case 'voyageur':
      pplToqueDome(x,y,L.hatC);
      pplRect(x-6.6,y-4.6,12.8,3.2,1.5,'#f3e6cf',ink,1.3);pplLine(x-6,y-3,x+5.6,y-3,L.hatC,.8);
      break;
    case 'kerchief':
      c.beginPath();c.ellipse(x+.4,y-2.4,6,3.6,-.12,Math.PI,Math.PI*2);c.closePath();pplPaint(L.hatC,ink,1.3);
      pplOval(x+3,y-2.2,2.2,.9,L.hair);
      pplPoly([x+1.4,y+6,x+4.4,y+8.8,x+2.4,y+9.2],L.hatC,ink,1);pplPoly([x+1,y+6,x-.8,y+9.2,x-2,y+8],L.hatC,ink,1);
      pplOval(x+1.2,y+5.8,1.7,1.3,L.hatC,ink,0,1);
      break;
    case 'tophat':
      pplOval(x-.2,y-3.8,7.4,1.8,L.hatC,ink);
      pplRect(x-4.5,y-11,9,7.4,[1.4,1.4,0,0],L.hatC,ink);
      pplRect(x-4.5,y-5.4,9,1.6,0,'#8b2e3a');
      pplLine(x+2.6,y-10,x+2.6,y-6.4,'rgba(255,255,255,.3)',1.2);
      c.beginPath();c.ellipse(x-.2,y-3.8,7.4,1.8,0,0,Math.PI);pplPaint(L.hatC,ink);
      break;
    case 'pompom':
      pplToqueDome(x,y,L.hatC);
      pplLine(x-4.6,y-5.8,x+4.6,y-6,'#fff1d8',1.4);
      pplRect(x-6.2,y-4.2,12.2,2.8,1.4,'#c94a76',ink,1.2);
      pplOval(x-.2,y-9.4,2.6,2.4,'#fff1d8',ink,0,1.3);
      break;
  }
}
function pplHead(L,r,T,P,moving,s){
  const x=1.6,y=-31+P.nod,hat=L.hat,sw=moving?s:Math.sin(T*1.6+r)*.3;
  pplHatBack(L,x,y,T,sw);
  pplOval(x,y,5.6,5.9,L.skin,ink);
  if(hat!=='hood'&&hat!=='kerchief'&&hat!=='pompom'){
    pplOval(x-2.8,y+.8,1.5,2,L.skin,ink,0,1.2);
    pplLine(x-2.9,y+.2,x-2.6,y+1.4,'rgba(180,90,60,.5)',.7);
  }
  pplOval(x+3.3,y+2.3,1.5,1,'rgba(236,104,96,.45)');
  const ey=y-.1,blink=((T*.9+r*.61)%3.3)<.09;
  for(const ex of [x+1.5,x+4.3]){
    if(P.mood===1){pplLine(ex-.9,ey-.4+(ex>x+3?0:-.3),ex+.9,ey-.4+(ex>x+3?-.3:0),ink,1.3)}
    else if(P.mood===2){c.beginPath();c.arc(ex,ey+.6,1,Math.PI*1.15,Math.PI*1.85);c.strokeStyle=ink;c.lineWidth=1.1;c.stroke()}
    else if(P.mood===3){pplOval(ex,ey,1.1,1.5,ink);pplOval(ex+.3,ey-.6,.4,.4,'#ffffff')}
    else if(blink)pplLine(ex-.9,ey,ex+.9,ey,ink,1);
    else{pplOval(ex,ey,.9,1.25,ink);pplOval(ex+.3,ey-.5,.35,.35,'#ffffff')}
  }
  if(r!==0&&r!==4&&r!==9){
    if(P.mood===1)pplLine(x+2.8,y+3.4,x+4.8,y+3.2,ink,1.2);
    else if(P.mood===2){c.beginPath();c.arc(x+3.8,y+2.4,1.4,.2,Math.PI-.2);c.strokeStyle=ink;c.lineWidth=1;c.stroke()}
    else if(P.mood===3)pplOval(x+4,y+3.4,.9,1.1,ink);
    else pplLine(x+3.2,y+3.4,x+4.4,y+3.3,'rgba(36,55,73,.7)',.9);
  }
  if(r===0){
    c.beginPath();c.moveTo(x-3.6,y);c.quadraticCurveTo(x-3.4,y+7.6,x+2.4,y+7.2);c.quadraticCurveTo(x+6,y+6,x+5.6,y+2.2);
    c.quadraticCurveTo(x+3.8,y+3.6,x+1.4,y+2.6);c.quadraticCurveTo(x-.8,y+1.6,x-1.4,y-.6);c.closePath();pplPaint(L.beard,ink,1.3);
    pplLine(x-1,y+4.4,x,y+6,'rgba(255,200,150,.3)',.8);
    pplOval(x+4.1,y+2.3,2.1,1,'#5e331b',ink,0,1);
  }else if(r===9){
    pplOval(x-1.4,y+2.6,2.4,3,L.beard,ink,0,1.2);
    pplOval(x+4,y+2.3,2.3,1,L.beard,ink,0,1.1);
  }
  pplHatFront(L,x,y);
  pplOval(x+5.5,y+1,L.kid?1.1:1.4,L.kid?1:1.2,L.skin,ink,0,1.2);
  pplOval(x+5.7,y+.9,.6,.5,'rgba(236,104,96,.6)');
}

// action: resource being worked (0 tree, 1 bear, 2 fish); only trees throw wood chips.
function actor(role,face,moving,tool,phase,action=null,catchSize=0,resident){
  // Saved roles 3–5 belonged to the retired processing crew.
  const r=role,L=PPL_LOOKS[r>=6?r-2:r+1],T=elapsed;
  const p=Math.max(0,Math.min(1,+(phase??.5)||0)),busy=moving?null:tool||null;
  const g=T*10.5+r*1.3,s=moving?Math.sin(g):0,lift=Math.cos(g);
  c.save();c.lineCap='round';c.lineJoin='round';
  shadow(L.kid?8:10.5);
  const k=L.kid?.84:1;c.scale(face<0?-k:k,k);
  const P=tool==='pick'?industryArt.miningPose(p,action,r===-1):pplPose(L,r,T,p,busy,tool,moving,s,action,catchSize);
  if(P.ground)P.ground();
  pplLeg(-2.3,-2.3-P.stance-s*4.6,moving?Math.max(0,-lift)*2.6:0,L,true);
  pplLeg(2.3,2.3+P.stance+s*4.6,moving?Math.max(0,lift)*2.6:0,L,false);
  const bob=moving?-Math.abs(lift)*1.5:Math.sin(T*2.6+r)*.35;
  c.save();
  c.translate(0,bob-12);c.rotate(P.lean);c.translate(0,12);
  pplBackGear(L,r,T,moving);
  if(P.back)P.back();
  pplArm(3.2,-24.4,P.far[0],P.far[1],L,r,true);
  pplTorso(L,r);
  if(r===11){
    pplPoly([-4,-23,6,-23,8,-8,-6,-8],'#955434',ink,1.2);
    pplLine(-5,-15,7,-15,'#ffd15c',2);
    pplRect(0,-21,4,3,.8,'#cb7841',ink,1);
  }
  pplCollar(L,r);
  pplHead(L,r,T,P,moving,s);
  if(P.front)P.front();
  if(P.farFront)pplMitt(P.far[0],P.far[1],L,true);
  pplArm(-1.2,-24.2,P.near[0],P.near[1],L,r,false);
  if(P.fx)P.fx();
  if(r!==4)pplBreath(7,-28+P.nod,T,P.breath[0],P.breath[1]);
  if(P.fx2)P.fx2();
  if(resident!==undefined)drawBadge(resident,moving);
  c.restore();
  c.restore();
}

function grizzly(hit,T,stride){
  const h=hit;
  const fur='#f8fcff',muz='#dce8ee';
  c.save();c.lineCap='round';c.lineJoin='round';
  shadow(25);
  if(h)c.translate(Math.sin(T*47)*1.2,0);
  const rear=h?.14+Math.sin(T*10)*.03:0,br=Math.sin(T*2.1);
  c.translate(-14,0);c.rotate(-rear);c.translate(14,0);
  const hx=h?1:Math.sin(T*1.2)*.8,hy=h?-2.4:Math.sin(T*.9)*.6+br*.2,ear=h?1.6:0;
  const leg=(x,top,col,lift)=>{
    pplRect(x-4.2,top,8.6,-top-lift,[3,3,2,2],col,ink,1.8);
    pplOval(x+.8,-1.8-lift,5,2.4,col,ink,0,1.6);
    for(let i=0;i<3;i++)pplLine(x+3.4+i*.2,-2.6-lift+i*1.1,x+5.8+i*.2,-2.2-lift+i*1.1,'#efe2c8',.8);
  };
  const lift=Math.max(0,stride)*3,drop=Math.max(0,-stride)*3;
  leg(-14+stride*3,-17,'#99b4cd',lift);leg(7-stride*3,-15,'#99b4cd',h?1.5:drop);
  leg(-10-stride*3,-15,'#e4f1fb',drop);leg(12+stride*3,-17,'#e4f1fb',h?2.4:lift);
  c.translate(0,-Math.abs(stride)*1.5);

  const U=new Path2D(),add=(x,y,a,b)=>{const q=new Path2D();q.ellipse(x,y,a,b,0,0,Math.PI*2);U.addPath(q)};
  const tuft=pts=>{const q=new Path2D();q.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)q.lineTo(pts[i],pts[i+1]);q.closePath();U.addPath(q)};
  add(-5,-23,16.5,13.5);add(3,-31+br*.4,10.5,9.5);add(8,-21,8.5,10.5);
  add(12+hx,-30.4+hy+ear,3,2.9);add(17.6+hx,-31.2+hy+ear,2.8,2.7);
  add(17+hx,-24+hy,8.4,7.4);add(12.5+hx,-21.5+hy,6,6.6);add(23.5+hx,-22+hy,5.2,3.9);
  add(-21.6,-27,2.5,2.2);
  tuft([-14,-11,-12,-7.4,-10,-10.4]);tuft([-6,-10,-4,-6.8,-2,-9.6]);tuft([2,-10.2,4,-7.2,5.6,-10]);
  tuft([-21.4,-18,-24,-15.2,-20.2,-13.6]);tuft([-3,-35,-1.6,-39.6,1,-36]);tuft([6,-38.6,9.4,-41,8.6,-37]);
  c.strokeStyle=ink;c.lineWidth=3.4;c.stroke(U);c.fillStyle=fur;c.fill(U);

  c.save();c.clip(U);
  pplOval(-4,-9.4,20,6,'#afc9e1');
  pplOval(-19,-20,5,11,'#d0e2f1');
  pplOval(1,-34,14,6.4,'#fff9e8');pplOval(4,-36,8,4.4,'#ffffff');
  for(const [x,y] of [[-15,-30],[-11,-33],[-6,-35],[-1,-37],[4,-39],[9,-37.5],[-3,-31],[3,-33.4],[8,-33],[-9,-29.6],[13,-33]])
    pplLine(x,y,x+1.6,y+2.6,'#c0d5e8',1.2);
  pplOval(23.5+hx,-22+hy,5.2,3.9,muz);pplOval(22+hx,-19.2+hy,5,1.6,'#abc6d9');
  pplOval(18.2+hx,-30.6+hy+ear,1.4,1.3,'#a0b6c9');
  pplOval(14+hx,-16+hy,8,3,'#b7d0e6');
  c.restore();

  c.strokeStyle=ink;c.lineWidth=1.2;
  c.beginPath();c.ellipse(-10.6,-18,7.6,9,0,-2.3,1.2);c.stroke();
  c.beginPath();c.ellipse(11,-20,5.4,8,0,-1.6,1.4);c.stroke();
  c.beginPath();c.moveTo(10.6+hx,-28+hy);c.quadraticCurveTo(7.6+hx,-22+hy,10+hx,-15.6+hy);c.stroke();
  pplLine(19.4+hx,-25.2+hy,24.6+hx,-25.4+hy,'rgba(36,55,73,.5)',1);

  pplOval(28.4+hx,-23.2+hy,2.2,1.6,'#2a2226',ink,0,1);pplOval(27.8+hx,-23.8+hy,.6,.4,'rgba(255,255,255,.7)');
  if(h){
    pplLine(19.6+hx,-27.4+hy,21.8+hx,-26.2+hy,ink,1.3);pplLine(21.8+hx,-26.2+hy,19.6+hx,-25+hy,ink,1.3);
    pplPoly([21+hx,-20.2+hy,28.6+hx,-21+hy,27.6+hx,-15.4+hy,21.6+hx,-16.2+hy],'#4a1c22',ink,1.2);
    pplPoly([23.2+hx,-20.4+hy,24+hx,-18.6+hy,24.8+hx,-20.5+hy],'#fff6e8');
    pplPoly([26+hx,-20.8+hy,26.6+hx,-19+hy,27.4+hx,-20.9+hy],'#fff6e8');
    pplOval(24.4+hx,-16.2+hy,3.8,1.7,muz,ink,0,1.2);
    pplOval(24.4+hx,-17.2+hy,1.8,.8,'#d96a6a');
    for(let i=0;i<3;i++){const a=-.5+i*.4;pplLine(31+hx+Math.cos(a)*2,-18+hy+Math.sin(a)*2,31+hx+Math.cos(a)*5,-18+hy+Math.sin(a)*5,ink,1.2)}
    for(let i=0;i<3;i++){
      const q=(T*1.8+i/3)%1;
      c.save();c.globalAlpha=1-q;
      pplOval(-6+i*6+q*4,-36-q*12,1.8,1.1,'#f8fcff',ink,q*4,.8);
      c.restore();
    }
  }else{
    pplOval(21.2+hx,-26+hy,1.1,1.3,ink);pplOval(21.5+hx,-26.5+hy,.4,.4,'#ffffff');
    pplLine(19.6+hx,-28.2+hy,22.4+hx,-27.8+hy,'rgba(36,55,73,.6)',1);
    c.beginPath();c.moveTo(27+hx,-20.4+hy);c.quadraticCurveTo(24.6+hx,-18.6+hy,22+hx,-19.4+hy);c.strokeStyle=ink;c.lineWidth=1.1;c.stroke();
  }
  c.restore();
}
