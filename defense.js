// Per-side walls and guard watchtowers. Threats read s.defense; nothing here
// ticks, and nothing here is ever destroyed or downgraded.
const defenseSides=['north','east','west','south'];
const wallNames=['Timber palisade','Reinforced planks','Stone wall','Fortified stone','Steel bastion'];
// wallCosts[t-1] raises one side from tier t-1 to t.
const wallCosts=[
  {cash:60,need:[[3,40]]},
  {cash:180,need:[[17,60],[3,20]]},
  {cash:400,need:[[18,40],[15,20]]},
  {cash:900,need:[[15,40],[16,16]]}
];
const guardCost=150,guardPlanks=30;
function initDefense(s){
  const d=s.defense??={},walls={},guards={};
  for(const side of defenseSides){
    const t=d.walls?.[side];
    walls[side]=Number.isInteger(t)?Math.max(0,Math.min(wallCosts.length,t)):0;
    guards[side]=d.guards?.[side]===true;
  }
  d.walls=walls;d.guards=guards;
  return d;
}
function defenseHas(s,cash,need){return s.cash>=cash&&need.every(([k,n])=>buildingStock(s,k)>=n)}
function defensePay(s,cash,need){
  s.cash-=cash;
  for(const [k,n] of need)spend(s,k,n);
}
function wallCost(s,side){return wallCosts[s.defense.walls[side]]??null}
function wallUpgradable(s,side){
  const t=wallCost(s,side);
  return !!t&&defenseHas(s,t.cash,t.need);
}
function upgradeWall(s,side){
  if(!wallUpgradable(s,side))return false;
  const t=wallCost(s,side);
  defensePay(s,t.cash,t.need);s.defense.walls[side]++;
  return true;
}
// The tower is cut at the sawmill, so guards open with it.
function guardAvailable(s,side){
  return !!s.plants[0]&&!s.defense.guards[side]&&defenseHas(s,guardCost,[[3,guardPlanks]]);
}
function hireGuard(s,side){
  if(!guardAvailable(s,side))return false;
  defensePay(s,guardCost,[[3,guardPlanks]]);s.defense.guards[side]=true;
  return true;
}
