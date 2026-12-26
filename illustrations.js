// Transparent stills of the same buildings, outfits and tools seen on the map.
// Capture once per appearance, never from the live viewport or actor texture.
const illustrations=new Map();
function picture(key,draw,width=40,height=40,baseline=20){
  let html=illustrations.get(key);
  if(!html){
    const density=Math.min(4,192/Math.max(width,height));
    const frame=surface(width,height,width/2,baseline,density);
    paintSurface(frame,draw);
    html=`<img class="game-art" alt="" draggable="false" src="${frame.image.toDataURL()}">`;
    illustrations.set(key,html);
  }
  return html;
}
function siteArt(site,level){
  if(site.plant!==undefined){
    const paint=site.plant<3?workshop:industrialWorkshop;
    return picture(site,()=>paint(site.output),192,176,124);
  }
  if(site.cabin!==undefined){
    const tier=level??Math.max(1,state.village.homes[site.cabin]);
    return picture('home'+tier,()=>drawCabin(tier),142,164,122);
  }
  if(site===hearth){
    const tier=level??state.heat.level;
    return picture('heat'+tier,()=>firelight.preview(tier),tier?142:98,tier?158:92,tier?119:59);
  }
  if(site===depot)return picture(site,storehouse,188,166,114);
  if(site===carShop)return picture(site,carWorkshop,198,176,124);
  if(fuelSites.includes(site))return picture(site,()=>fuelStore(fuelSites.indexOf(site)),154,142,101);
  if(site.queue)return marketArt(site.k);
  return gameArt('gate');
}
function marketArt(k){
  return picture('stall'+k,()=>k<6?tradingPost(k):industrialStall(k),150,128,85);
}
function visitorArt(type){
  const group=type.name!=='Traveler';
  return picture(type,()=>drawBuyer({role:8,type:type.name,order:type.orders[0][0]}),group?124:48,group?70:53,group?57:47);
}
function personArt(p){
  const role=p.k;
  return picture(`person:${p.resident}:${role}:${role===0||role===1?state.crewTools[role]:0}`,()=>{
    if(role===-1)drawResident({resident:p.resident,face:1});
    else actor(role,1,false,null,0,role,0,p.resident);
  },32,36,44);
}
function roleArt(k){
  const tier=k===-1?state.axe:k<2?state.crewTools[k]:0,saw=k<2&&tier===3;
  return picture(`role:${k}:${tier}`,()=>place(saw?-9:0,0,actor,k,1,false,null,0,k),saw?58:48,52,47);
}
function toolArt(tier){
  return picture('tool'+tier,()=>{
    if(tier===3)pplSaw(-8,11,.85,0,0);
    else {const s=[1.55,1.25,1][tier];c.scale(s,s);pplAxe(-8/s,10/s,.67,tier)}
  });
}
function packArt(tier){
  return picture('bag'+tier,()=>{
    const color=['#bd7f4b','#4b9482','#b04e35','#3b6f9b'][tier];
    box(-6,-17,12,12,'#915133',4,ink);box(-4,-15,8,6,'#efbd75',2);
    box(-16,0,32,14,'#a76a3e',3,ink);box(-13,-11,26,28,color,5,ink);
    box(-9,4,18,11,'#e1a05d',3,ink);line(-7,8,7,8,'#8d5137',1.6);
    box(-13,-12,26,12,'#f3b968',4,ink);
    for(const x of [-7,7]){box(x-2,-11,4,14,'#915133',1,ink);box(x-1.6,-3,3.2,4,'#ffde72',1)}
    if(tier>0){box(-15,-16,30,7,'#c0dce7',3,ink);for(const x of [-8,8])line(x,-16,x,-10,ink,2)}
    if(tier>1)for(const x of [-16,16])line(x,-10,x,9,'#6a4330',2.8);
    if(tier===3)poly([0,5,3,9,0,13,-3,9],'#fff0a0',ink);
  });
}
function gameArt(key){
  if(key==='pack')return packArt(state.backpack);
  if(key==='axe')return toolArt(state.axe);
  if(key==='market')return marketArt(1);
  if(key==='lamp')return picture(key,paintLamp,44,87,80);
  if(key==='gate')return picture(key,()=>paintWall({dx:88,side:'north',open:.34}),104,112,84);
  if(key==='pine')return picture(key,()=>paintPine(.72),70,103,90);
  if(key==='cart')return picture(key,()=>drawWagon({load:0},1),60,54,38);
  if(key==='train')return picture(key,()=>{
    place(15-38*iso,-19,drawWagon,{load:0},1);
    place(15,0,drawLocomotive,{},1);
  },100,80,58);
  if(key==='crew')return picture(key,()=>{
    place(-11,4,actor,0,1,false,null,0);place(11,4,actor,2,-1,false,null,0);
    place(0,10,actor,7,1,false,null,0);
  },49,39,42);
  return picture(key,()=>paintBadge(key));
}
function paintBadge(key){
  const amber='#ffbe42',red='#ce5d41',blue='#91c4dc',pineGreen='#4d9581',wood='#b77648';
  switch(key){
    case 'gold':
      for(const [x,y] of [[5,11],[5,6],[5,1],[5,-4]]){
        box(x-12,y-4,24,10,'#e38a23',5,ink);oval(x,y-4,12,5,'#ffde62',ink);
      }
      oval(-6,4,11,12,amber,ink);oval(-6,4,8,9,'#ffde69','#d68629');
      poly([-6,-2,-2,4,-6,10,-10,4],'#de8625');break;
    case 'build':
      c.rotate(-.17);for(const y of [4,11]){box(-16,y,30,7,wood,1,ink);line(-13,y+2,12,y+2,'#f7bd74',1.6)}
      c.rotate(.94);box(-3,-12,6,29,'#ebad5c',2,ink);box(-12,-14,22,9,blue,2,ink);
      box(8,-15,5,11,'#cce9f5',1,ink);line(-10,-12,5,-12,snow,1.6);break;
    case 'boots':
      for(const x of [-8,5]){c.save();c.translate(x,x*.42);poly([-7,-11,4,-11,4,2,11,6,11,12,-7,12],wood,ink);box(-8,-14,13,7,snow,2,ink);line(-7,11,11,11,ink,3);line(-3,-3,4,-3,amber,2);line(-3,1,4,1,amber,2);c.restore()}break;
    case 'road':
      c.rotate(.52);for(let y=-14;y<14;y+=7){box(-13,y,26,7,wood,1,ink);line(-9,y+2,9,y+2,'#efbd7e',1);for(const x of [-10,10])oval(x,y+3,1,1,ink)}break;
    case 'layout':
      for(let y=-1;y<=1;y+=2)for(let x=-1;x<=1;x+=2){box(x*8-7,y*8-7,14,14,x===y?pineGreen:blue,3,ink);line(x*8-4,y*8-4,x*8+4,y*8-4,snow,1.5)}break;
    case 'map':
      poly([-16,-11,-6,-16,6,-11,16,-16,16,11,6,16,-6,11,-16,16],'#ffe0a2',ink);
      for(const x of [-6,6])line(x,x<0?-15:-11,x,x<0?10:15,wood,1.5);
      poly([-6,-5,6,-5,0,8],red,ink);oval(0,-6,7,7,red,ink);oval(0,-6,3,3,snow);break;
    case 'flame':
      poly([-2,-17,7,-9,8,-2,13,-6,14,6,9,13,0,17,-10,13,-14,5,-11,-6,-7,0,-2,-9],red,ink);
      poly([0,-6,7,6,4,13,-4,13,-7,7],amber);break;
    case 'lock':
      box(-10,-17,20,26,blue,8,ink);box(-5,-12,10,18,snow,5,ink);box(-14,-4,28,21,amber,4,ink);
      line(-10,-1,10,-1,'#ffeb91',2);oval(0,5,3,3,ink);line(0,6,0,11,ink,3);break;
    case 'journal':
      c.rotate(-.14);
      box(-14,-15,28,33,'#8b4c32',3,ink);
      box(-11,-13,24,28,'#fff2c9',2,ink);
      box(-14,-17,27,28,'#bd7348',3,ink);
      line(-8,-16,-8,10,'#78442e',2);
      poly([-4,11,3,11,3,18,-.5,15,-4,18],red,ink);
      poly([2,-12,8,-4,5,-4,10,3,-5,3,-1,-4,-4,-4],snow,ink);
      break;
    case 'medal':
      poly([-13,-17,-3,-17,7,2,-4,2],red,ink);
      poly([3,-17,13,-17,4,2,-7,2],blue,ink);
      oval(0,6,12,12,'#e19726',ink);oval(0,5,10,10,'#ffe071','#a86627');
      poly([0,-3,2,2,8,2,4,6,5,12,0,9,-5,12,-4,6,-8,2,-2,2],amber,'#9d652a');
      break;
    case 'shield':
      poly([-15,-12,0,-17,15,-12,13,5,8,12,0,17,-8,12,-13,5],blue,ink);
      poly([-11,-9,0,-13,11,-9,9,4,0,13,-9,4],pineGreen,ink);
      line(0,-10,0,9,amber,3);line(-7,-3,7,-3,amber,3);break;
    case 'settings':
      for(let i=0;i<8;i++){c.rotate(Math.PI/4);box(-4,-17,8,10,blue,2,ink)}
      oval(0,0,13,13,blue,ink);oval(0,0,6,6,snow,ink);break;
    case 'restart':
      c.beginPath();c.arc(0,1,12,-2.45,2.8);c.strokeStyle=ink;c.lineWidth=7;c.stroke();c.strokeStyle=red;c.lineWidth=3;c.stroke();
      poly([-15,-15,-16,0,-1,-4],red,ink);break;
    case 'move':
      for(let i=0;i<4;i++){c.rotate(Math.PI/2);line(0,0,0,-12,ink,4);poly([0,-18,6,-10,-6,-10],blue,ink)}break;
    case 'remove':
      box(-11,-9,22,25,red,3,ink);box(-5,-16,10,6,blue,2,ink);box(-14,-12,28,6,blue,2,ink);
      for(const x of [-5,0,5])line(x,-1,x,11,'#ffdfbc',2);break;
    case 'back':poly([-17,0,-2,-14,-2,-6,15,-6,15,6,-2,6,-2,14],blue,ink);break;
    case 'speed':poly([2,-18,-14,3,-2,3,-7,18,15,-5,3,-5,9,-18],amber,ink);break;
  }
}
