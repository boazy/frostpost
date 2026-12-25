// Each camp and its timestamp are one localStorage write. Inactive camps keep
// their own clocks. A backup is a snapshot, not another running economy.
class SaveSlot {
  constructor(number){this.number=number}
  get key(){return `frostpost-camp-${this.number}`}
  get backup(){return `${this.key}-backup`}
  get label(){return `Camp ${this.number}`}
  static fromKey(key){return saveSlots.find(slot=>slot.key===key)}
}
const saveSlots=[1,2,3].map(n=>new SaveSlot(n));
const activeCampKey='frostpost-active',saveFormat='frostpost',saveVersion=2;
const maxImportBytes=4*1024*1024;
function campName(name){
  if(typeof name!=='string'||!name.trim()||name.trim().length>32)throw new Error('Use a camp name of 1–32 characters.');
  return name.trim();
}
function saveRecord(name,state,savedAt=Date.now()){
  return {format:saveFormat,version:saveVersion,name:campName(name),savedAt,state};
}
function readRecord(data){
  if(data?.format!==saveFormat||data.version!==saveVersion)throw new Error('Unsupported save version.');
  if(!Number.isSafeInteger(data.savedAt)||data.savedAt<0||!data.state)throw new Error('Invalid save data.');
  data.name=campName(data.name);
  return data;
}
function importRecord(text){
  if(text.length>maxImportBytes)throw new Error('This file is too large. Choose a Frostpost JSON save.');
  const data=JSON.parse(text);
  if(data?.format!==undefined){
    const record=readRecord(data);
    record.state=decodeCamp(record.state);
    return record;
  }
  return saveRecord('Imported camp',decodeCamp(data));
}
function campPreview(s){
  return {day:s.day,cash:s.cash,population:population(s),settlements:s.outposts.filter(Boolean).length,
    charted:s.trails.filter(t=>t.legacy||t.completed===t.camps.length).length};
}
class SaveBook {
  constructor(storage){
    this.storage=storage;
    this.slot=SaveSlot.fromKey(storage.getItem(activeCampKey))??saveSlots[0];
    this.current=storage.getItem(this.slot.key);
  }
  open(){
    if(this.current!==null){
      const record=readRecord(JSON.parse(this.current));
      record.state=populate(record.state);
      return record;
    }
    // Leave the original untouched. Pre-slots saves did not record time away.
    const previous=this.storage.getItem('frostpost-frontier');
    const old=previous===null&&this.storage.getItem('frostpost-v1');
    const camp=previous!==null?populate(JSON.parse(previous)):old?decodeCamp(JSON.parse(old)):newCamp();
    return saveRecord('Frostpost',camp);
  }
  save(record){
    // A background tab must never replace a newer session's progress.
    if(this.storage.getItem(this.slot.key)!==this.current)throw new Error('This camp changed in another tab. Export this session or reload.');
    const text=JSON.stringify(record);
    this.storage.setItem(this.slot.key,text);
    this.current=text;
  }
  activate(slot){
    const text=this.storage.getItem(slot.key);
    if(!text)throw new Error('This slot is empty.');
    const record=readRecord(JSON.parse(text));
    record.state=populate(record.state);
    this.storage.setItem(activeCampKey,slot.key);
    this.slot=slot;this.current=text;
    return record;
  }
  replace(slot,record,expected){
    const text=JSON.stringify(record);
    if(this.storage.getItem(slot.key)!==expected)throw new Error('This slot changed. Reopen Saves and try again.');
    // If quota prevents the backup, do not even attempt the overwrite.
    if(expected!==null)this.storage.setItem(slot.backup,expected);
    this.storage.setItem(slot.key,text);
    if(slot===this.slot)this.current=text;
  }
}
