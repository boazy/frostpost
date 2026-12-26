function saveMessage(error){
  if(error.name==='QuotaExceededError')return 'Browser storage is full. Export your camp before freeing space.';
  if(error.name==='SecurityError')return 'Browser storage is blocked. Export your camp before leaving.';
  return error.message;
}
function saveFailure(message=saveError){
  dialog('Could not save','Your current camp is still open.');
  const note=inNode('p','save-error','');note.textContent=message;$('#list').append(note);
  saveButton($('#list'),'Export current camp',()=>downloadCamp(snapshot()));
}
function saveButton(parent,title,action,primary=false){
  const button=inNode('button',primary?'save-btn primary':'save-btn','');
  button.type='button';button.textContent=title;button.onclick=action;parent.append(button);
  return button;
}
function previewCamp(record,caption){
  const info=campPreview(record.state);
  const card=inNode('section','save-card',`<div class="save-head">${siteArt(cabins[0])}<div><small></small><strong></strong></div></div>
    <div class="save-stats"><b>Day ${info.day}</b><b>${gameArt('gold')}$${info.cash.toLocaleString()}</b><b>${gameArt('crew')}${info.population} residents</b></div>
    <small>${info.settlements}/2 settlements · ${info.charted}/8 charted</small>`);
  card.querySelector('strong').textContent=record.name;
  card.querySelector('small').textContent=`${caption} · ${new Date(record.savedAt).toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'})}`;
  return card;
}
function downloadCamp(record){
  const url=URL.createObjectURL(new Blob([JSON.stringify(record)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;a.download=`Frostpost-${record.name.replace(/[^\p{L}\p{N}_-]+/gu,'-')}-day-${record.state.day}.json`;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function savedRecord(slot,backup=false){
  const raw=book.storage.getItem(backup?slot.backup:slot.key);
  return raw===null?null:readRecord(JSON.parse(raw));
}
function savesMenu(){
  if(!save())return saveFailure();
  dialog('Saves','Each camp earns up to 8 hours of offline progress. Export a JSON file to move it to another browser.');
  const root=inNode('div','save-list','');$('#list').append(root);
  for(const slot of saveSlots){
    const active=slot===book.slot;
    const record=active?session:savedRecord(slot);
    const card=record?previewCamp(record,`Slot ${slot.number}${active?' · Playing':''}`):inNode('section','save-card',`<strong>Slot ${slot.number} · Empty</strong>`);
    if(active)card.classList.add('playing');
    const actions=inNode('div','save-actions','');card.append(actions);root.append(card);
    if(!record)saveButton(actions,'New camp',()=>nameCamp(slot),true);
    else{
      if(!active)saveButton(actions,'Play',()=>loadCamp(slot),true);
      saveButton(actions,'Rename',()=>nameCamp(slot,record));
      saveButton(actions,'Export',()=>downloadCamp(active?snapshot():record));
    }
    const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.hidden=true;
    input.onchange=async()=>{
      const file=input.files[0];if(!file)return;
      try{
        if(file.size>maxImportBytes)throw new Error('File too large');
        const imported=importRecord(await file.text());
        if(input.isConnected)confirmCamp(slot,imported,false);
      }catch{
        input.value='';
        if(!input.isConnected)return;
        const error=card.querySelector('.save-error')??inNode('p','save-error','');
        error.setAttribute('role','alert');error.textContent='Cannot read this save. Choose a valid Frostpost JSON file up to 4 MB. Nothing was replaced.';card.append(error);
      }
    };
    card.append(input);
    saveButton(actions,'Import',()=>input.click());
    const backup=savedRecord(slot,true);
    if(backup)saveButton(card,'Review backup',()=>confirmCamp(slot,backup,true));
  }
  saveButton(root,'‹ Settings',()=>$('#settings').click());
}
function nameCamp(slot,record){
  dialog(record?'Rename camp':'New camp',`Slot ${slot.number} · Choose a name for this camp.`);
  const form=inNode('form','save-name','<input aria-label="Camp name" type="text" required maxlength="32" pattern=".*\\S.*"><button class="save-btn primary"></button>');
  const field=form.querySelector('input');field.value=record?.name??slot.label;
  form.querySelector('button').textContent=record?'Rename':'Start camp';
  $('#list').append(form);field.select();
  const expected=book.storage.getItem(slot.key);
  form.onsubmit=e=>{
    e.preventDefault();
    if(!record)return replaceCamp(slot,saveRecord(field.value,newCamp()),null);
    try{
      const name=campName(field.value);
      if(slot===book.slot){
        const updated={...snapshot(),name};book.save(updated);session=updated;
      }else{
        if(book.storage.getItem(slot.key)!==expected)throw new Error('Camp changed in another tab. Try again.');
        book.storage.setItem(slot.key,JSON.stringify({...record,name}));
      }
      savesMenu();
    }catch(error){saveFailure(saveMessage(error))}
  };
  saveButton($('#list'),'Cancel',savesMenu);
}
function confirmCamp(slot,record,backup){
  const expected=book.storage.getItem(slot.key);
  dialog(backup?'Restore backup?':'Import camp?',expected===null?'Load this camp into the empty slot.':`The current contents of slot ${slot.number} will become its backup, replacing any earlier backup.`);
  const list=$('#list');
  if(expected!==null)list.append(previewCamp(readRecord(JSON.parse(expected)),'Replacing'));
  list.append(previewCamp(record,backup?'Backup':'From file'));
  saveButton(list,backup?'Restore and play':'Import and play',()=>{
    // Snapshots restore the exact moment shown, not the age of the file.
    replaceCamp(slot,saveRecord(record.name,record.state),expected);
  },true);
  saveButton(list,'Cancel',savesMenu);
}
function replaceCamp(slot,record,expected){
  try{
    if(slot!==book.slot&&!save())return saveFailure();
    book.replace(slot,record,expected);
    loadCamp(slot);
  }catch(error){saveFailure(saveMessage(error))}
}
function loadCamp(slot){
  try{
    session=book.activate(slot);saveError='';
    modal.close();resumeCamp(true);
  }catch(error){saveFailure(saveMessage(error))}
}
function installCamp(camp){
  state=camp;hero=camp.hero;clock=simulationClock(camp.timing);
  release();destination=selected=standing=focusPoint=upgradeSite=null;hold=elapsed=0;armed=false;
  effects.length=0;previous=null;resetTrails();camera.reset();refreshTiles();
  if(camp.visiting||expedition)arriveAt(camp.visiting??null);
}
// The worker owns only its private copy. A blocked worker (e.g. file://)
// can fall back to the same engine without applying partial work twice.
async function catchUpCamp(camp,seconds,progress){
  const snapshot=JSON.stringify(camp);
  if(seconds>=60&&location.protocol!=='file:'&&typeof Worker!=='undefined'){
    const scripts=[];
    for(const script of document.scripts){
      const src=script.getAttribute('src');
      if(src==='save-validation.js')break;
      if(src&&src!=='sound.js'&&src!=='performance.js')scripts.push(script.src);
    }
    let worker;
    try{
      const result=await new Promise((resolve,reject)=>{
        worker=new Worker('offline-worker.js');
        worker.onmessage=({data})=>{
          if(data.done!==undefined)progress.value=data.done;
          else resolve(data);
        };
        worker.onerror=reject;
        worker.postMessage({snapshot,seconds,scripts});
      });
      return {camp:populate(JSON.parse(result.snapshot)),report:result.report};
    }catch(error){console.warn('Background simulation unavailable; processing locally.',error)}
    finally{worker?.terminate()}
  }
  const copy=populate(JSON.parse(snapshot));
  // file:// browsers can refuse workers. Yield between batches so a long
  // absence doesn't freeze the tab and the progress indicator still paints.
  let report;
  for(let done=0;done<seconds;){
    const slice=offlineProgress(copy,Math.min(60,seconds-done));
    if(!report)report=slice;
    else{
      report.seconds+=slice.seconds;report.sold+=slice.sold;report.cash+=slice.cash;
      for(const k of goods.keys()){
        report.harvested[k]+=slice.harvested[k];report.produced[k]+=slice.produced[k];
      }
      report.stops=slice.stops;
    }
    done+=slice.seconds;
    if(progress)progress.value=done;
    if(done<seconds)await new Promise(resolve=>setTimeout(resolve,0));
  }
  return {camp:copy,report};
}
async function resumeCamp(opening){
  const until=Date.now();
  const seconds=book&&!saveError?Math.floor((until-session.savedAt)/1000):0;
  const process=seconds>0&&(opening||!modal.open||seconds>=30);
  const credit=Math.min(seconds,offlineLimit);
  let report=null,busy;
  catchingUp=true;
  try{
    if(process){
      if(modal.open)modal.close();
      if(seconds>=60){
        busy=inNode('dialog','save-busy',`<label>Updating your camp…<progress value="0" max="${credit}"></progress></label>`);
        busy.oncancel=e=>e.preventDefault();document.body.append(busy);busy.showModal();
      }
      const result=await catchUpCamp(session.state,credit,busy?.querySelector('progress'));
      session.state=result.camp;report=result.report;
    }
    if(opening||process)installCamp(session.state);
  }finally{
    busy?.remove();catchingUp=false;previous=null;
  }
  if(suspended&&report)storeSession(saveRecord(session.name,state,until));
  else if(!suspended)save();
  if(report&&seconds>=30){
    if(!expedition){hud();draw(0)}
    welcomeBack(report,seconds);
  }
}
function welcomeBack(report,away){
  const n=report.seconds,hours=Math.floor(n/3600),minutes=Math.floor(n%3600/60);
  const time=hours?`${hours}h ${minutes}m`:minutes?`${minutes}m ${n%60}s`:`${n}s`;
  dialog('Welcome back',`${time} of offline progress${away>offlineLimit?' · 8-hour limit reached':''}. Raids and storms were paused.`);
  const root=inNode('div','save-list',`<div class="save-totals"><strong>${gameArt('gold')}${report.cash<0?'−':'+'}$${Math.abs(report.cash).toLocaleString()}</strong><strong>${gameArt('market')}${report.sold.toLocaleString()} sold</strong></div>`);
  $('#list').append(root);
  for(const [title,amounts] of [['Harvested',report.harvested],['Produced',report.produced]]){
    if(!amounts.some(Boolean))continue;
    const section=inNode('section','save-card',`<strong>${title}</strong><div class="save-stats"></div>`);
    for(const [k,n] of amounts.entries())if(n)section.lastElementChild.append(inNode('b','',`${icon(k)} ${n.toLocaleString()} ${goods[k]}`));
    root.append(section);
  }
  if(report.stops.length){
    const list=inNode('section','save-card','<strong>Needs attention</strong>');
    let target=list;
    for(const [i,stop] of report.stops.entries()){
      if(i===3){
        target=inNode('details','','<summary>Show '+(report.stops.length-i)+' more</summary>');
        list.append(target);
      }
      const text=inNode('small','','');text.textContent=stop;target.append(text);
    }
    root.append(list);
  }
  if(!expedition)saveButton(root,'Review economy',()=>economyMenu());
  saveButton(root,'Continue',()=>modal.close(),true);
}
