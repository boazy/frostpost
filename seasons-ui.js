// Seasons journal page (seasons.js rules). Actions re-render the page. The open
// menu pauses play, so a running rush and the season clock hold still meanwhile.
const seasonTitles=[
  ['Feast table','Warm the hall','Busy stalls'],
  ['Fair buyer','Angler’s catch','Busy stalls'],
  ['Market rush','Showcase','Midnight crowds'],
  ['Fuel lantern','Builder’s lantern','Lantern supper']
];
function seasonArt(fest){
  if(fest===0)return siteArt(hearth,1);
  if(fest===1)return picture('season:thaw',()=>{
    oval(0,6,26,13,'#97bed4');oval(0,4,25,12,'#56bad0',ink);oval(-3,5,15,7,'#389bb9');
    oval(-22,-2,8,4,snow,'#8ab2cb');oval(21,10,7,3,snow,'#8ab2cb');
    place(4,-8,()=>{c.rotate(-.5);item(2)});
  },60,48,30);
  if(fest===2)return marketArt(1);
  return gameArt('lamp');
}
function seasonGoalDetail(s,g,i){
  const what=`${icon(g.k)} ${g.n} ${goods[g.k]}`;
  if(g.type===goalSell)return `Sell ${g.n} goods this season, at stalls or to traders`;
  if(g.type===goalRush)return `Sell ${g.n} goods within ${rushTime}s of starting. A miss just resets.`;
  if(g.type===goalSwap)return `Buys ${what} at $${g.price} each · market $${prices[g.k]}`;
  return `Hand over ${what}${goalAfterDusk(s,i)?' after dusk':''}`;
}
function seasonClaim(amount,text){
  if(!amount)return seasonMenu();
  save();sound.play('upgrade');seasonMenu(text);
}
function seasonGoalCard(s,g,i,fest){
  const done=g.got>=g.n;
  const card=inNode('article',`season-goal${g.claimed?' won':done?' ready':''}`,`<div class="season-goal-top"><strong>${seasonTitles[fest][i]}</strong><span class="season-pay">$${g.pay}</span></div>
    <small>${seasonGoalDetail(s,g,i)}</small>
    <progress value="${g.got}" max="${g.n}" aria-label="${seasonTitles[fest][i]}"></progress>
    <small class="season-count">${g.got} / ${g.n}${g.left>0?` · ${Math.ceil(g.left)}s left`:''}</small>`);
  if(g.claimed)card.append(inNode('small','season-done','Claimed'));
  else if(done)saveButton(card,`Claim $${g.pay}`,()=>seasonClaim(claimSeasonGoal(state,i),`+$${g.pay}`),true);
  else if(g.type===goalRush){
    if(!g.left)saveButton(card,`Start ${rushTime}s rush`,()=>{if(startRush(state,i)){save();modal.close()}},true);
  }else if(g.type!==goalSell){
    const ready=Math.min(g.n-g.got,tradeAvailable(s,g.k));
    if(goalAfterDusk(s,i)&&!seasonNight(s))saveButton(card,`Opens at dusk · ${clockText(18)}`,null).disabled=true;
    else{
      const label=g.type===goalSwap?`Sell ${ready} · +$${ready*g.price}`:`Hand over ${ready}`;
      saveButton(card,ready?label:stock(s,g.k)?'All held in reserve':`No ${goods[g.k]} in stock`,()=>{
        const n=handOver(state,i);
        if(n){save();sound.play('stack')}
        seasonMenu(n?`Handed over ${n} ${goods[g.k]}`:'');
      },!!ready).disabled=!ready;
    }
  }
  return card;
}
function seasonMenu(message=''){
  seasonTick(state,0,false);
  const s=state,z=s.seasons,plan=seasonOf(s),fest=z.index%4,sky=currentSky(s);
  const root=journalView('seasons','Seasons turn only while you play. Each brings new weather and a festival with fresh goals.');
  const page=inNode('div','season','');root.append(page);
  const weather=sky?`${sky.name}${sky.note?` · ${sky.note}`:''}`:forecast(s);
  page.append(inNode('section',`season-head season-${fest}`,`${seasonArt(fest)}<div><small>Year ${seasonYear(s)} · ${plan.name} · ${tradeHours(seasonLength-z.clock)} left</small>
    <strong>${plan.festival}</strong><small>${weather}</small></div>`));
  page.append(inNode('p','season-blurb',z.blessed?`Active: ${plan.blessing}.`:plan.blurb));
  if(message){const note=inNode('p','season-note',message);note.setAttribute('role','status');page.append(note)}
  const goals=inNode('div','season-goals','');page.append(goals);
  z.goals.forEach((g,i)=>goals.append(seasonGoalCard(s,g,i,fest)));
  const prize=festivalPrize(s);
  const reward=prize.relic?`${relicArt(prize.relic)}${prize.count} ${relicInfo[prize.relic].name}`:`${gameArt('gold')}$${prize.cash}`;
  const grand=inNode('section',`season-prize${festivalReady(s)?' ready':''}`,`<div><strong>Festival prize</strong><small>${z.grand?'Won this season':'Claim all three goals'}</small></div>
    <span class="season-reward">${reward}</span>${plan.blessing?`<small class="season-bless">${plan.blessing}</small>`:''}`);
  page.append(grand);
  if(festivalReady(s))saveButton(grand,'Claim prize',()=>{
    const won=claimFestival(state);
    seasonClaim(won,won?.relic?`+${won.count} ${relicInfo[won.relic].name}`:`+$${won?.cash}`);
  },true);
  const calendar=inNode('div','season-calendar','');
  seasonPlan.forEach((p,i)=>{
    const chip=inNode('span',i===fest?'now':'',`<b>${p.name}</b><small>${p.festival} · ${z.trophies[i]} won</small>`);
    if(i===fest)chip.setAttribute('aria-current','true');
    calendar.append(chip);
  });
  page.append(calendar);
  if(z.lastCash||z.lastRelic){
    const relic=z.lastRelic?` and ${relicInfo[relicKinds[z.lastRelic-1]].name.toLowerCase()}`:'';
    page.append(inNode('p','season-last',`Last festival paid $${z.lastCash}${relic} at the turn of the season. Finished goals are always paid.`));
  }
}
