// Town defenses (defense.js): wall tiers and guard towers per side, then the
// threat panel. Purchases stay in the menu and re-render it.
const defenseSideNames={north:'North',east:'East',west:'West',south:'South (market)'};
const defenseWallArt=tier=>picture('wall'+tier,()=>paintWall({dx:88,open:0,tier}),104,112,84);
const defenseTowerArt=()=>picture('tower',paintTower,64,124,116);
function defenseCost(cash,need){
  return [`$${cash}`,...need.map(([k,n])=>`${icon(k)} ${buildingStock(state,k)}/${n} ${goods[k]}`)].join(' · ');
}
function defenseAct(key,act){
  if(act()){save();sound.play('upgrade')}
  defenseMenu(key);
}
function defenseMenu(focus=''){
  const strongest=Math.max(...defenseSides.map(side=>state.defense.walls[side]));
  dialog('Defenses',`$${state.cash.toLocaleString()} · Upgrade each side separately. Walls reduce storm exposure. Guards repel attacks automatically.`,defenseWallArt(strongest));
  const root=inNode('div','wild','');
  $('#list').append(root);
  if(state.threats.event)threatPanel(root);
  for(const side of defenseSides){
    const tier=state.defense.walls[side],next=wallCosts[tier];
    const section=wildSection(root,`${defenseSideNames[side]} · ${wallNames[tier]}`);
    if(next)wildButton(section,`Upgrade to ${wallNames[tier+1]}`,defenseCost(next.cash,next.need),defenseWallArt(tier+1),
      ()=>defenseAct('wall-'+side,()=>upgradeWall(state,side)),wallUpgradable(state,side),'wall-'+side);
    else wildInfo(section,defenseWallArt(tier),'Fully fortified','The strongest wall on the frontier');
    if(state.defense.guards[side])wildInfo(section,defenseTowerArt(),'Guard posted','Watches this side day and night and meets raiders here');
    else wildButton(section,'Post a guard',state.plants[0]?`Watchtower and guard, paid once · ${defenseCost(guardCost,[[3,guardPlanks]])}`:'Build the sawmill to cut a watchtower',
      defenseTowerArt(),()=>defenseAct('guard-'+side,()=>hireGuard(state,side)),guardAvailable(state,side),'guard-'+side);
  }
  if(!state.threats.event)threatPanel(root);
  wildFocus(root,focus);
}
