function journalView(key,lead){
  dialog('Field journal','');
  $('#menu-title').append(inNode('small','journal-sky',seasonLabel(state)));
  const journal=inNode('div','journal','');
  const nav=inNode('nav','journal-tabs','');
  nav.setAttribute('aria-label','Field journal');
  for(const [id,title,art,open,ready] of [
    ['economy','Economy','gold',economyMenu,false],
    ['achievements','Milestones','medal',achievementMenu,achievementNotice(state)],
    ['seasons','Seasons','pine',seasonMenu,seasonNotice(state)]
  ]){
    const button=inNode('button','',`${gameArt(art)}${title}${ready?'<b aria-label="Reward ready">!</b>':''}`);
    button.type='button';button.dataset.journal=id;
    if(id===key)button.setAttribute('aria-current','page');
    else button.onclick=()=>{open();$('#list [aria-current=page]')?.focus({preventScroll:true})};
    nav.append(button);
  }
  const page=inNode('div','journal-page','');
  journal.append(nav);
  if(lead)journal.append(inNode('p','journal-lead',lead));
  journal.append(page);$('#list').append(journal);$('#list').scrollTop=0;
  return page;
}
function achievementMenu(message=''){
  achievementTick(state);
  const a=state.achievements,rank=campRank(state),next=campRanks[rank+1];
  const root=journalView('achievements','Earn bronze, silver and gold for each goal. Your best progress stays with this camp.');
  const progress=next?`${next.at-a.medals} more for ${next.name} · ${relicArt(next.relic)} ${next.amount} ${relicInfo[next.relic].name}`:'All milestones complete';
  const top=inNode('section','medal-banner',`${gameArt('medal')}<div><strong>${campRanks[rank].name}</strong><small>${a.medals} / ${milestones.length*3} medals · ${progress}</small></div>`);
  root.append(top);
  function collect(track){
    const amount=claimMedals(state,track);
    if(!amount)return;
    save();sound.play('upgrade');
    const promoted=campRank(state)>rank;
    achievementMenu(`+$${amount.toLocaleString()}${promoted?' · Rank up! Relics added to the trading post.':''}`);
  }
  if(a.ready)saveButton(top,`Claim all (${a.ready})`,()=>collect(),true);
  if(message){const note=inNode('p','medal-note',message);note.setAttribute('role','status');root.append(note)}
  const cards=inNode('div','medal-grid','');root.append(cards);
  for(const m of milestones.slice().sort((x,y)=>y.pending(state)-x.pending(state)||x.medals(state)-y.medals(state))){
    const best=a.best[m.slot],claimed=a.claimed[m.slot],target=m.targets[Math.min(2,claimed)],pending=m.pending(state);
    const pips=m.targets.map((_,i)=>`<i class="${i<claimed?'won':i<claimed+pending?'lit':''}"></i>`).join('');
    const card=inNode('article',`medal-card${pending?' ready':''}`,`<div class="medal-title">${gameArt(m.art)}<strong>${m.title}</strong><span class="medal-pips" aria-label="${claimed} of 3 claimed">${pips}</span></div>
      <small>${m.goal} · ${Math.min(best,target).toLocaleString()} / ${target.toLocaleString()}</small>
      <progress value="${Math.min(target,best)}" max="${target}" aria-label="${m.goal}"></progress>`);
    if(pending){
      const prize=medalPrizes.slice(claimed,claimed+pending).reduce((total,n)=>total+n,0);
      saveButton(card,`Claim $${prize}`,()=>collect(m),true).setAttribute('aria-label',`Claim $${prize} for ${m.title}`);
    }else card.append(inNode('small','medal-next',claimed===3?'Gold earned':`${['Bronze','Silver','Gold'][claimed]} · $${medalPrizes[claimed]}`));
    cards.append(card);
  }
}
