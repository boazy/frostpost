// A forecast locks in its severity. Losing the means to prepare cancels it;
// upgrading during the warning can never turn snowfall into a blizzard.
const winterFronts=[
  {name:'Snowstorm',duration:30,extraFuel:.25,slowdown:.1},
  {name:'Blizzard',duration:40,extraFuel:.5,slowdown:.25}
];
// Seasonal skies are gentle and never hazards: they turn only during play
// (seasons.js), fade during a storm and two of them help the town.
const skies=[
  {name:'Clear frost',snow:1},
  {name:'Light snow',snow:2},
  {name:'Diamond dust',snow:1,glint:true},
  {name:'Meltwater',snow:0,thaw:true,note:'Ponds refill twice as fast'},
  {name:'Valley fog',snow:0,fog:true},
  {name:'Long light',snow:0,sun:true,note:'Fires burn a quarter slower'},
  {name:'Aurora',snow:1,aurora:true}
];
const skyTurn=daySeconds/2;
function currentSky(s){return activeFront(s)?null:skies[s.seasons.sky]}
function turnSky(s,options){
  const z=s.seasons;
  z.sky=options[Math.floor(seasonRandom(z)*options.length)];
  z.skyLeft=skyTurn;
}
function skyTick(s,dt,options){
  const z=s.seasons;
  if((z.skyLeft-=dt)<=0)turnSky(s,options);
}
function initSurvival(s){
  s.settings??={};
  s.settings.wildlife??=true;
  s.settings.weather??=true;
  s.weather??={wait:120,warning:0,remaining:0,severity:0,storms:0};
  initDefense(s);
  initThreats(s);
}
function setHazard(s,kind,enabled){
  s.settings[kind]=enabled;
  if(enabled)return;
  if(kind==='wildlife')clearThreat(s);
  else clearWeather(s);
}
function clearWeather(s){
  Object.assign(s.weather,{wait:120,warning:0,remaining:0,severity:0});
}
function winterReadiness(s){
  if(!s.plants[0]||s.heat.level<1)return 0;
  // One stove log covers even a full blizzard. Don't count locked supplies.
  if(burnTime(s)<60&&!manualLogs(s)&&!canBuyCoal(s)&&!localFuels.some(f=>canFuel(s,f)))return 0;
  // A steam furnace can burn bought coal. A stocked woodshed makes it
  // practical to ride out a blizzard even if the switches freeze.
  return s.heat.level>=2&&s.heat.shed?2:1;
}
function winterTick(s,dt,away){
  const w=s.weather;
  if(!s.settings.weather)return;
  if(w.remaining>0){
    w.remaining-=dt;
    if(w.remaining<=0){w.storms++;clearWeather(s);w.wait=daySeconds}
    return;
  }
  if(away||s.threats.event)return;
  const ready=winterReadiness(s);
  if(w.warning>0){
    if(ready<w.severity){clearWeather(s);return}
    w.warning=Math.max(0,w.warning-dt);
    if(!w.warning)w.remaining=winterFronts[w.severity-1].duration;
  }else if(ready&&((w.wait-=dt/seasonStormGap(s))<=0)){
    w.severity=w.storms%2?ready:1;
    w.warning=30;
  }
}
function activeFront(s){return s.weather.remaining>0?winterFronts[s.weather.severity-1]:null}
function exposure(s){
  const w=s.defense.walls;
  return 1-(w.north+w.east+w.south+w.west)/20;
}
function stormRate(s){
  const front=activeFront(s);
  return front?1-front.slowdown*exposure(s):1;
}
function fuelRate(s){
  const front=activeFront(s);
  return front?1+front.extraFuel*exposure(s):1;
}
function frozenSwitches(s){return s.weather.remaining>0&&s.weather.severity===2&&!s.heat.seconds}
function forecast(s){
  const w=s.weather;
  if(!s.settings.weather)return 'Bad weather off';
  if(!w.severity)return winterReadiness(s)?skies[s.seasons.sky].name:`${skies[s.seasons.sky].name} · No storms until you have a sawmill and iron stove`;
  const front=winterFronts[w.severity-1];
  const when=w.warning?`in ${Math.ceil(w.warning)}s`:`· ${Math.ceil(w.remaining)}s left`;
  return `${front.name} ${when}`;
}
