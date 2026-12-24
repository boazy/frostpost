// All voices share one context and three independent mix buses. No network assets.
const sound=(()=>{
  const key='frostpost-audio-v1';
  const levels={music:32,ambience:40,effects:65};
  let muted=false;
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    muted=saved?.muted===true;
    for(const name in levels)if(Number.isFinite(saved?.[name]))levels[name]=Math.max(0,Math.min(100,saved[name]));
  }catch{/* Storage may be unavailable in private browsing. */}
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  const buses={},last=new Map();
  let context,noise,nextNote=0,beat=0;
  function mix(){
    if(!context)return;
    for(const name in buses)buses[name].gain.setTargetAtTime(muted?0:levels[name]/100,context.currentTime,.018);
  }
  function volume(name,value){
    levels[name]=value;
    saveMix();
  }
  function saveMix(){
    try{localStorage.setItem(key,JSON.stringify({...levels,muted}))}catch{/* Keep this session's mix. */}
    mix();
  }
  function start(){
    if(!AudioEngine||document.hidden)return;
    if(!context){
      context=new AudioEngine();
      const limiter=context.createDynamicsCompressor();
      limiter.threshold.value=-13;limiter.ratio.value=6;limiter.connect(context.destination);
      for(const name in levels){
        const bus=context.createGain();bus.gain.value=muted?0:levels[name]/100;
        bus.connect(limiter);buses[name]=bus;
      }
      noise=context.createBuffer(1,context.sampleRate*3,context.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      wind();
    }
    if(context.state!=='running')context.resume().catch(()=>{});
  }
  for(const event of ['pointerdown','keydown','click'])addEventListener(event,start,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(!context)return;
    if(document.hidden)context.suspend().catch(()=>{});
    else start();
  });
  function wind(){
    const source=context.createBufferSource(),filter=context.createBiquadFilter();
    source.buffer=noise;source.loop=true;
    filter.type='bandpass';filter.frequency.value=410;filter.Q.value=.72;
    const gust=context.createOscillator(),range=context.createGain(),gain=context.createGain();
    gust.frequency.value=.067;range.gain.value=225;gain.gain.value=.26;
    gust.connect(range).connect(filter.frequency);
    source.connect(filter).connect(gain).connect(buses.ambience);
    gust.start();source.start();
  }
  function envelope(source,output,bus,at,length,amp,attack){
    const gain=context.createGain(),end=at+length;
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(amp,at+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,end);
    output.connect(gain).connect(bus);
    source.start(at);source.stop(end);
  }
  function tone(at,hz,end,length,amp,type='sine',bus=buses.effects,attack=.006){
    const osc=context.createOscillator();osc.type=type;
    osc.frequency.setValueAtTime(hz,at);osc.frequency.exponentialRampToValueAtTime(end,at+length);
    envelope(osc,osc,bus,at,length,amp,attack);
  }
  function rustle(at,hz,end,length,amp,q=1,bus=buses.effects,attack=.008){
    const src=context.createBufferSource(),filter=context.createBiquadFilter();
    src.buffer=noise;src.playbackRate.value=.88+Math.random()*.24;
    filter.type='bandpass';filter.Q.value=q;
    filter.frequency.setValueAtTime(hz,at);filter.frequency.exponentialRampToValueAtTime(end,at+length);
    src.connect(filter);envelope(src,filter,bus,at,length,amp,attack);
  }
  // Eight bars of alternating bass and plucked chords, with a sparse higher answer.
  const chords=[[50,57,62,66],[45,52,61,64],[47,54,59,62],[43,50,59,62],
                [50,57,62,66],[43,50,59,62],[45,52,61,64],[50,57,62,66]];
  const melody=[69,0,66,64,62,0,64,0,66,69,71,0,69,66,62,0,
                74,0,69,66,67,71,69,0,64,66,64,61,62,0,0,0];
  const picking=[0,2,1,3,0,1,2,1];
  const hz=midi=>440*2**((midi-69)/12);
  function music(now){
    if(nextNote<now)nextNote=now+.025;
    while(nextNote<now+.13){
      if(!muted&&levels.music){
        const f=hz(chords[Math.floor(beat/8)][picking[beat%8]]);
        tone(nextNote,f*1.004,f,1.1,beat%4===0?.19:.105,'triangle',buses.music);
        tone(nextNote,f*2,f*2,.27,.035,'sine',buses.music);
        const note=melody[beat/2];
        if(note)tone(nextNote,hz(note)*.996,hz(note),1.35,.098,'sine',buses.music,.12);
      }
      nextNote+=.36;beat=(beat+1)%64;
    }
  }
  // Cooldowns merge simultaneous multi-hits and overlapping crew sounds.
  function ready(name,period,now){
    if(now<(last.get(name)??0))return false;
    last.set(name,now+period);return true;
  }
  function proximity(point){
    if(!point||point===hero)return 1;
    return Math.max(0,1-distance(hero,point)/480)**2;
  }
  function play(cue,point){
    if(!context||context.state!=='running'||muted||!levels.effects)return;
    const t=context.currentTime,v=proximity(point);
    if(v<.02||!ready(cue,.09,t))return;
    switch(cue){
      case 'chainsaw':
        tone(t,91,148,.32,.095*v,'sawtooth',buses.effects,.04);
        tone(t,185,281,.29,.065*v,'triangle',buses.effects,.05);
        rustle(t,1300,2500,.32,.33*v,1,buses.effects,.05);break;
      case 'chop':
        rustle(t,2400,580,.12,.65*v);
        tone(t,230+Math.random()*35,78,.19,.34*v,'triangle');break;
      case 'timber':
        rustle(t,1600,130,.62,.65*v,1,buses.effects,.06);
        tone(t+.23,130,46,.4,.26*v,'triangle');break;
      case 'bear':
        rustle(t,320,115,.8,1.25*v,2,buses.effects,.095);
        tone(t,111,57,.67,.13*v,'sawtooth',buses.effects,.09);
        tone(t,116,60,.6,.16*v,'triangle',buses.effects,.08);break;
      case 'splash':
        rustle(t,3800,680,.48,.57*v,.65);
        for(let i=0;i<3;i++)tone(t+i*.048,350+i*110,840+i*140,.105,.12*v);break;
      case 'stack':
        tone(t,300,540,.095,.19*v,'triangle');tone(t+.065,440,770,.12,.13*v);break;
      case 'sale':
        tone(t,1318,1318,.32,.14*v);tone(t+.073,1760,1760,.46,.12*v);
        tone(t+.073,3520,3520,.19,.035*v);break;
      case 'hammer':
        tone(t,620,240,.12,.21*v,'triangle');rustle(t,3200,810,.13,.54*v);break;
      case 'upgrade':
        [587,740,880,1175].forEach((f,i)=>tone(t+.083*i,f,f,.6,.155*v,'triangle'));break;
      case 'whistle':
        if(!ready('train',7,t))return;
        for(const f of [523,659])tone(t,f*.94,f,.64,.085*v,'sine',buses.effects,.09);
        rustle(t,1350,600,.64,.13*v,1,buses.effects,.08);break;
    }
  }
  function update(s,paused,building){
    if(!context||context.state!=='running'||document.hidden)return;
    const now=context.currentTime;
    music(now);
    if(paused||muted)return;
    const h=s.hero;
    if(levels.effects){
      if(h.moving&&ready('step',.28,now)){
        rustle(now,1450,360,.21,.39,.6);tone(now,125,61,.11,.1,'triangle');
      }
      if(h.work&&h.action<2&&ready('swing',.48/(1+s.axe*.5),now))play(s.axe===3?'chainsaw':'chop');
      if(s.bears&&ready('nearbyBear',.4,now)){
        for(const home of localPacks){
          if(s.timers[home.slot]||!s.bears[home.slot]?.charging)continue;
          if(ready('warning',2.5,now))play('bear',s.bears[home.slot]);
          break;
        }
      }
      if(building&&ready('build',.25,now))play('hammer');
    }
    if(!levels.ambience)return;
    if(s.heat.seconds>0&&ready('fire',.18+Math.random()*.42,now)){
      const v=proximity(hearth);
      if(v>.04){
        rustle(now,460,150,.54,.38*v,.75,buses.ambience,.08);
        rustle(now+.14,2400,800,.08,.29*v,1,buses.ambience);
      }
    }
    const mill=s.plants[0];
    if(mill?.input>=2&&ready('saw',.58,now)){
      const v=proximity(locationOf(s,plots[0]));
      if(v>.02){
        rustle(now,900,1950,.56,.48*v,1.7,buses.ambience,.18);
        tone(now,116,143,.54,.066*v,'sawtooth',buses.ambience,.16);
      }
    }
    for(const car of s.cars)if(car.moving){
      const v=proximity(car);
      if(v>.02&&ready('rattle',.21,now)){
        for(const offset of [0,.073]){
          rustle(now+offset,1600,320,.14,.35*v,1,buses.ambience);
          tone(now+offset,320,145,.1,.12*v,'triangle',buses.ambience);
        }
      }
    }
  }
  function toggle(){muted=!muted;saveMix()}
  return {levels,volume,play,update,toggle,get muted(){return muted},supported:!!AudioEngine};
})();
