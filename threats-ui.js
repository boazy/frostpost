// Wildlife raiders at the town walls and the defense menu's wildlife panel
// (threats.js rules). Raiders are drawn in world space after the scene.
const wolfCoats=[['#9aa7b3','#5d6b78'],['#e3edf4','#6f89a1']];
function paintWolf(fur,dark,step){
  shadow(13);
  const a=Math.sin(step)*3;
  line(-9,-8,-11+a,0,dark,3);line(-5,-8,-3-a,0,dark,3);
  line(6,-8,4-a,0,dark,3);line(10,-8,12+a,0,dark,3);
  c.beginPath();c.moveTo(-11,-12);c.quadraticCurveTo(-21,-15,-24,-6+a*.4);c.strokeStyle=dark;c.lineWidth=4;c.stroke();
  oval(0,-12,13,6,fur,ink);
  poly([9,-16,19,-18,25,-12,18,-8,9,-9],fur,ink);
  poly([11,-17,13,-24,16,-17],dark,ink);
  oval(18,-14,1,1,ink);oval(25,-12,1.3,1.3,ink);
}
// Pack members pace around the raid point; bears pace on their own.
const wolfSpots=[[0,0],[-34,14],[30,18],[-8,32]];
// Brown fur sets the hungry bear apart from the white forest bears. The tint
// needs an isolated surface: a menu picture, or this scratch sprite in the world.
function hungryBear(t,fighting){
  grizzly(fighting,t,fighting?0:Math.sin(t*6)*.7);
  c.globalCompositeOperation='source-atop';
  c.fillStyle='rgba(126,78,44,.62)';c.fillRect(-60,-80,120,100);
  c.globalCompositeOperation='source-over';
}
let hungrySprite=null;
function paintRaiders(kind,t,fighting,isolated=false){
  const wolves=kind===0||kind===2;
  if(wolves){
    const [fur,dark]=wolfCoats[kind>>1],count=kind?4:3;
    for(let i=0;i<count;i++){
      const [x,y]=wolfSpots[i],sway=Math.sin(t*1.3+i*2.1)*10;
      c.save();c.translate(x+sway,y);
      if(Math.cos(t*1.3+i*2.1)<0)c.scale(-1,1);
      paintWolf(fur,dark,t*(fighting?14:7)+i);
      c.restore();
    }
    return;
  }
  const size=kind===3?1.45:1.15;
  c.save();c.translate(Math.sin(t*.9)*8,0);
  if(Math.cos(t*.9)<0)c.scale(-1,1);
  c.scale(size,size);
  if(kind!==1)grizzly(fighting,t,fighting?0:Math.sin(t*6)*.7);
  else if(isolated)hungryBear(t,fighting);
  else{
    hungrySprite??=surface(90,72,45,58,3);
    paintSurface(hungrySprite,()=>hungryBear(t,fighting));
    stamp(hungrySprite);
  }
  c.restore();
}
// A pulsing red ring marks raiders apart from ordinary wildlife.
function raidRing(x,y,kind){
  const r=(kind===3?62:kind===1?44:52)*(1+.06*Math.sin(elapsed*5));
  c.save();c.translate(x,y+8);c.scale(1,.5);
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);
  c.fillStyle='rgba(217,83,79,.14)';c.fill();
  c.setLineDash([9,7]);c.lineDashOffset=-elapsed*18;c.strokeStyle='rgba(190,52,48,.85)';c.lineWidth=3;c.stroke();
  c.restore();
}
function threatArt(kind){return picture('threat:'+kind,()=>{c.scale(.7,.7);paintRaiders(kind,.6,false,true)},90,70,52)}
function paws(x,y,t){
  for(let i=0;i<5;i++){
    const px=x-40+i*20,py=y+(i%2?6:-6),alpha=.35+.3*Math.sin(t*3-i);
    oval(px,py,4,3,`rgba(36,55,73,${alpha.toFixed(2)})`);
    oval(px+4,py-4,1.4,1.4,`rgba(36,55,73,${alpha.toFixed(2)})`);
  }
}
function threatStatus(s,e){
  if(e.swing>0)return 'Fighting';
  if(s.defense.walls[e.side]>=threatKinds[e.kind].need)return 'Wall holds';
  return s.defense.guards[e.side]?'Guard fighting':'Tap to defend';
}
function drawThreats(){
  const s=state,e=s.threats?.event;
  if(!e||!threatsOn(s))return;
  const p=project(e),info=threatKinds[e.kind];
  if(!visible(p.x,p.y))return;
  if(e.phase==='warning'){
    paws(p.x,p.y,elapsed);
    const y=p.y-40+Math.sin(elapsed*4)*3;
    oval(p.x,y,10,10,'#ffbf45',ink);text('!',p.x,y+1,14,ink);
    text(`${info.short} · ${Math.ceil(e.t)}s`,p.x,p.y-62,13,ink,snow);
    return;
  }
  const fighting=e.swing>0;
  raidRing(p.x,p.y,e.kind);
  c.save();c.translate(p.x,p.y);
  paintRaiders(e.kind,elapsed,fighting);
  c.restore();
  const top=p.y-(e.kind===3?96:e.kind===1?72:44);
  text(info.name,p.x,top-22,13,ink,snow);
  box(p.x-30,top-10,60,8,'#fff8df',4,ink);
  box(p.x-29,top-9,58*e.hp/e.max,6,'#d9534f',3);
  text(threatStatus(s,e),p.x,top+10,11,'#3d5568',snow);
}

// ---------------------------------------------------------------- defense menu
function threatRow(parent,art,title,detail){
  parent.append(inNode('div','threat-row art-action',`<span class="action-art">${art}</span><span class="action-copy"><b>${title}</b><small>${detail}</small></span>`));
}
function threatCounterText(need){return `Held by ${wallNames[need]}, or a guard on ${wallNames[need-1]}`}
function threatPanel(root){
  const s=state,t=s.threats,section=menuSection('Wildlife','threats',root);
  if(!threatsOn(s)){
    section.append(inNode('p','','Wildlife raids are off. Turn them back on in Settings.'));
    return;
  }
  const e=t.event;
  if(e){
    const info=threatKinds[e.kind],warning=e.phase==='warning';
    const detail=warning?`Arriving in ${Math.ceil(e.t)}s · ${threatStatus(s,e)==='Tap to defend'?'No defense on this side yet':threatStatus(s,e)}`:
      `${Math.ceil(e.hp)}/${e.max} strength · leaves in ${Math.ceil(e.t)}s · town works at ${Math.round(100*threatRate(s))}%`;
    option(`${warning?'Meet':'Fight'} the ${info.name.toLowerCase()} at the ${e.side} wall`,
      s.visiting?'Return to Frostpost first':detail,!s.visiting,()=>go(e),threatArt(e.kind),section);
  }else if(!t.known){
    section.append(inNode('p','','The woods are quiet. Raids begin only once you can build or staff a defense against them.'));
  }else section.append(inNode('p','','All quiet at the walls. Every raid is announced before it arrives.'));
  for(let i=0;i<t.known;i++){
    const info=threatKinds[i];
    threatRow(section,threatArt(i),info.name,`${threatCounterText(info.need)} · ${t.repelled[i]} driven off · $${info.bounty} bounty when you fight`);
  }
  if(t.known<threatKinds.length&&t.known){
    const left=2-t.repelled[t.known-1];
    threatRow(section,gameArt('map'),'Unknown tracks',left>0?`Drive off ${left} more ${threatKinds[t.known-1].name.toLowerCase()} ${left>1?'raids':'raid'} to learn what follows`:
      `New raiders appear once a wall or guard could answer them`);
  }
  for(const note of t.log)section.append(inNode('p','threat-log',`Day ${note.day} · ${note.text}`));
}
