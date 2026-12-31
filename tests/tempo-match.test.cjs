const {test}=require('node:test');
const assert=require('node:assert/strict');
const {analyzeTempo,estimateTempo,tempoMatch,snapRangeToBeats,energeticEntry,energeticDropEntry,alignOverlayPair,emotionalFade}=require('../assets/tempo.js');
const {suggestions,plan}=require('../assets/mix-core.js');

function pulseBuffer(rate,bpm,seconds=12,offbeatStrength=0){
  const length=rate*seconds, left=new Float32Array(length), right=new Float32Array(length);
  const pulse=(time,strength)=>{
    const from=Math.round(time*rate),to=Math.min(length,from+Math.round(.04*rate));
    right.fill(strength,from,to);
  };
  for(let t=1;t<seconds-0.2;t+=60/bpm){
    pulse(t,.7);
    if(offbeatStrength>0)pulse(t+30/bpm,offbeatStrength);
  }
  return {sampleRate:rate,length,numberOfChannels:2,getChannelData:i=>i?right:left};
}

function energyLiftBuffer(rate=48000,seconds=12,ambiguous=false){
  const length=rate*seconds,right=new Float32Array(length);
  const pulse=(time,strength)=>{
    const from=Math.round(time*rate),to=Math.min(length,from+Math.round(.04*rate));
    right.fill(strength,from,to);
  };
  for(let time=1;time<seconds-.2;time+=.5){
    const strength=time<4?.1:.7;
    pulse(time,strength);
    if(ambiguous)pulse(time+.25,strength);
  }
  return {sampleRate:rate,length,numberOfChannels:1,getChannelData:()=>right,duration:seconds};
}

function sampleRateEnergyLiftBuffer(rate, frequency=5500) {
  const seconds=12,length=rate*seconds,data=new Float32Array(length);
  const pulse=(time,strength)=>{
    const from=Math.round(time*rate),to=Math.min(length,from+Math.round(.04*rate));
    data.fill(strength,from,to);
  };
  for(let time=1;time<seconds-.2;time+=.5)pulse(time,.1);
  const phase=-Math.PI/2;
  for(let i=Math.round(4*rate);i<length;i++)
    data[i]+=.15*Math.sin(2*Math.PI*frequency*i/rate+phase);
  return {sampleRate:rate,length,numberOfChannels:1,getChannelData:()=>data,duration:seconds};
}

function emotionalRampBuffer(rate=48000,seconds=12,riseAt=2.5){
  const length=rate*seconds,data=new Float32Array(length);
  for(let i=0;i<length;i++){
    const time=i/rate,amplitude=time<riseAt?.01:.1;
    data[i]=amplitude*Math.sin(2*Math.PI*440*time);
  }
  return {sampleRate:rate,length,numberOfChannels:1,getChannelData:()=>data,duration:seconds};
}

test('energetic drop chooses a sustained lift only on a confident beat grid',()=>{
  const buffer=energyLiftBuffer();
  const result=energeticDropEntry(buffer,0,12);
  assert.ok(result);
  assert.equal(result.bpm,120);
  assert.ok(Math.abs(result.start-4)<.03);
  assert.ok(result.confidence>=.7);
  assert.ok(result.energyRatio>=1.5);
  assert.equal(energeticDropEntry(pulseBuffer(48000,120),0,12),null,
    'uniform energy must keep the original entry');
  assert.equal(energeticDropEntry(energyLiftBuffer(48000,12,true),0,12),null,
    'ambiguous beat/offbeat grids must not move the entry');
});

test('energetic RMS profile is sample-rate invariant and rejects non-finite source samples',()=>{
  const results=[44100,48000,96000].map(rate=>{
    const result=energeticDropEntry(sampleRateEnergyLiftBuffer(rate),0,12);
    assert.ok(result,'drop should be detected at '+rate+' Hz');
    assert.equal(result.bpm,120);
    assert.ok(Math.abs(result.start-4)<.03,'drop should use the same beat at '+rate+' Hz');
    return result;
  });
  for(const result of results.slice(1)){
    assert.ok(Math.abs(result.energyRatio-results[0].energyRatio)<.02,
      'RMS energy ratio should not depend on the decoded sample rate');
  }
  const invalid=sampleRateEnergyLiftBuffer(44100);
  invalid.getChannelData(0)[Math.floor(2.25*44100)]=NaN;
  assert.equal(energeticDropEntry(invalid,0,12),null,
    'invalid source samples must use the safe original-entry fallback');

  const overflow=sampleRateEnergyLiftBuffer(44100);
  overflow.getChannelData(0)[Math.floor(2.25*44100)]=1e30;
  assert.equal(energeticDropEntry(overflow,0,12),null,
    'extreme finite samples must not overflow the energy prefix');
});

test('energetic drop returns a safe fallback for inaccessible or incomplete AudioBuffer channels',()=>{
  const throwing=energyLiftBuffer();
  throwing.getChannelData=()=>{throw new Error('detached AudioBuffer');};
  assert.doesNotThrow(()=>assert.equal(energeticDropEntry(throwing,0,12),null));

  const missing=energyLiftBuffer();
  missing.getChannelData=undefined;
  assert.equal(energeticDropEntry(missing,0,12),null);

  const short=energyLiftBuffer();
  short.getChannelData=()=>new Float32Array(100);
  assert.equal(energeticDropEntry(short,0,12),null);

  const noChannels=energyLiftBuffer();
  noChannels.numberOfChannels=0;
  assert.equal(energeticDropEntry(noChannels,0,12),null);
});

test('Energetic suggestion uses the sustained beat-aligned lift while other plans stay independent',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const source=fs.readFileSync('assets/studio.js','utf8');
  const select=source.slice(source.indexOf('function selectedSuggestion'),source.indexOf('for(let i=0;i<3;i++)'));
  const buffer=energyLiftBuffer();
  const values={startA:0,endA:12,startB:0,endB:12};
  const scope=vm.createContext({
    tracks:{A:{buffer},B:{buffer}},
    $:id=>({value:values[id]}),
    MixCore:{suggestions},
    ...require('../assets/tempo.js')
  });
  vm.runInContext(select,scope);
  const energetic=scope.selectedSuggestion(1);
  assert.ok(Math.abs(energetic.clips[1].start-4)<.03);
  assert.equal(energetic.clips[1].end,12);
  assert.match(energetic.description,/enerji yükselişi/);
  assert.match(energetic.description,/120 BPM/);
  assert.equal(scope.selectedSuggestion(0).clips[1].start,0);
  assert.equal(scope.selectedSuggestion(2).clips[1].start,0);
});

test('tempo analysis exposes a bounded confidence and regular beat positions',()=>{
  for(const rate of [44100,48000])for(const bpm of [72,100,128,160]){
    const analysis=analyzeTempo(pulseBuffer(rate,bpm),0,12);
    assert.ok(analysis);
    assert.equal(analysis.bpm,bpm);
    assert.ok(analysis.confidence>=.8&&analysis.confidence<=1);
    assert.ok(analysis.regularIntervals>=5);
    assert.ok(analysis.beats.length>=4);
    assert.ok(Math.abs(analysis.beats[1]-analysis.beats[0]-60/bpm)<.025);
  }
});


test('tempo analysis safely rejects unavailable or malformed AudioBuffer channels',()=>{
  const valid=pulseBuffer(48000,120);
  const throwing={...valid,getChannelData(){throw new Error('detached buffer');}};
  assert.equal(analyzeTempo(throwing,0,12),null);
  assert.equal(estimateTempo(throwing,0,12),null);

  const noChannels={...valid,numberOfChannels:0};
  assert.equal(analyzeTempo(noChannels,0,12),null);
  const invalidCount={...valid,numberOfChannels:1.5};
  assert.equal(analyzeTempo(invalidCount,0,12),null);
  const shortChannel={...valid,getChannelData:()=>new Float32Array(100)};
  assert.equal(analyzeTempo(shortChannel,0,12),null);

  const healthy=analyzeTempo(valid,0,12);
  assert.ok(healthy);
  assert.equal(healthy.bpm,120,'valid AudioBuffer analysis remains unchanged');
});

test('tempo match picks the closest usable half, normal or double-time grid',()=>{
  const direct=tempoMatch(120,100);
  assert.equal(direct.recommended.id,'normal');
  assert.equal(direct.recommended.rate,1.2);
  assert.equal(direct.hasInRange,true);

  const half=tempoMatch(128,90);
  assert.equal(half.recommended.id,'half');
  assert.ok(Math.abs(half.recommended.rate-128/180)<1e-12);
  assert.equal(half.recommended.targetBpm,64);

  const outside=tempoMatch(100,150);
  assert.equal(outside.hasInRange,false);
  assert.equal(outside.recommended,null,
    'an out-of-range rate must never be exposed as an applicable recommendation');
  assert.equal(outside.nearestCandidate.id,'double');
  assert.equal(outside.nearestCandidate.inRange,false);
});

test('tempo match rejects invalid BPM or rate boundaries',()=>{
  for(const [a,b,min,max] of [[0,100,.7,1.3],[181,100,.7,1.3],[100,NaN,.7,1.3],[100,Infinity,.7,1.3],[100,100,0,1],[100,100,1,.5]])
    assert.equal(tempoMatch(a,b,min,max),null);
});

test('beat snapping aligns only nearby selection edges and preserves valid duration',()=>{
  const buffer=pulseBuffer(48000,120);
  const snapped=snapRangeToBeats(buffer,5.95,9.05);
  assert.ok(snapped);
  assert.equal(snapped.bpm,120);
  assert.equal(snapped.snappedStart,true);
  assert.equal(snapped.snappedEnd,true);
  assert.ok(Math.abs(snapped.start-6.0)<.011);
  assert.ok(Math.abs(snapped.end-9.0)<.011);
  assert.ok(snapped.end-snapped.start>=.15);
  assert.equal(snapRangeToBeats(buffer,4.2,9.8),null);
  const oneEdge=snapRangeToBeats(buffer,5.95,9.8);
  assert.ok(oneEdge);
  assert.equal(oneEdge.snappedStart,true);
  assert.equal(oneEdge.snappedEnd,false);
  assert.equal(oneEdge.end,9.8);
});

function mixedTempoBuffer(){
  const rate=48000,length=rate*30,right=new Float32Array(length);
  const pulse=time=>{
    const from=Math.round(time*rate),to=Math.min(length,from+Math.round(.04*rate));
    right.fill(.7,from,to);
  };
  for(let time=1;time<11;time+=60/72)pulse(time);
  for(let time=19;time<29;time+=.5)pulse(time);
  return {sampleRate:rate,length,numberOfChannels:1,getChannelData:()=>right};
}

test('beat snap reports the BPM of the edge it actually aligned when the other window is ambiguous',()=>{
  const result=snapRangeToBeats(mixedTempoBuffer(),6.04,24.04);
  assert.ok(result);
  assert.equal(result.snappedStart,false);
  assert.equal(result.snappedEnd,true);
  assert.equal(result.bpm,120);
  assert.ok(Math.abs(result.end-24)<.03);
});

test('beat snapping rejects invalid ranges, tolerance and quiet material',()=>{
  const buffer=pulseBuffer(48000,120);
  for(const args of [[buffer,-1,5],[buffer,2,1],[buffer,0,12.1],[buffer,0,0.1],[buffer,1,5,NaN],[buffer,1,5,-.1],[buffer,1,5,1.1]])
    assert.equal(snapRangeToBeats(...args),null);
  const quiet={sampleRate:48000,length:48000*8,numberOfChannels:1,getChannelData:()=>new Float32Array(48000*8)};
  assert.equal(snapRangeToBeats(quiet,1,7),null);
});
test('both studio pages expose opt-in beat snap buttons and bind their own range selector',()=>{
  const fs=require('node:fs');
  for(const [page,selector] of [['Remix.html','sel'],['remix.html','selection']]){
    const html=fs.readFileSync(page,'utf8');
    assert.match(html,/id="tempoA"/);assert.match(html,/id="tempoB"/);assert.match(html,/id="snapA"/);assert.match(html,/id="snapB"/);
    assert.ok(html.includes('bindBeatSnapControls('+selector+')'));
  }
});
test('beat snap UI updates only the chosen source and leaves it unchanged when no beat is found',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const controls={snapA:{},snapB:{},startA:{value:'5.95'},endA:{value:'9.05'},startB:{value:'4.2'},endB:{value:'9.8'}};
  let message='';
  const scope=vm.createContext({$:id=>controls[id],tracks:{A:{buffer:pulseBuffer(48000,120)},B:{buffer:pulseBuffer(48000,120)}},note:value=>message=value});
  vm.runInContext(fs.readFileSync('assets/tempo.js','utf8'),scope);
  vm.runInContext('bindBeatSnapControls(id=>({start:Number($("start"+id).value),end:Number($("end"+id).value)}))',scope);
  controls.snapA.onclick();
  assert.equal(controls.startA.value,'6.00');assert.equal(controls.endA.value,'9.00');
  controls.snapB.onclick();
  assert.equal(controls.startB.value,'4.2');assert.equal(controls.endB.value,'9.8');
  assert.match(message,/Kesit değişmedi/);
});


test('tempo estimator keeps the main pulse when quieter syncopated attacks are present',()=>{
  const buffer=pulseBuffer(48000,120,12,.15);
  const analysis=analyzeTempo(buffer,0,12);
  assert.ok(analysis);
  assert.equal(analysis.bpm,120);
  assert.equal(analysis.ambiguous,false);
  assert.ok(analysis.confidence>.75);
  assert.equal(estimateTempo(buffer,0,12),120);
});

test('tempo estimator reports half/double-time ambiguity instead of guessing',()=>{
  const buffer=pulseBuffer(48000,72);
  const analysis=analyzeTempo(buffer,0,12);
  assert.ok(analysis);
  assert.equal(analysis.bpm,72);
  assert.equal(analysis.ambiguous,true);
  assert.deepEqual(analysis.candidateBpms,[72,144]);
  assert.equal(estimateTempo(buffer,0,12),null);
  assert.equal(snapRangeToBeats(buffer,5.95,9.05),null,
    'ambiguous tempo must not silently move a selection edge');
});

test('tempo estimator rejects an equally strong beat/offbeat grid as ambiguous',()=>{
  const buffer=pulseBuffer(48000,120,12,.7);
  const analysis=analyzeTempo(buffer,0,12);
  assert.ok(analysis);
  assert.equal(analysis.ambiguous,true);
  assert.ok(analysis.confidence<.58);
  assert.equal(estimateTempo(buffer,0,12),null);
});

test('DJ BPM control explains ambiguous half/double tempo and avoids auto confidence',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const controls={tempoA:{},tempoB:{}};
  let message='';
  const buffer=pulseBuffer(48000,72);
  const scope=vm.createContext({
    $:id=>controls[id],
    tracks:{A:{buffer}},
    note:value=>{message=value;}
  });
  vm.runInContext(fs.readFileSync('assets/tempo.js','utf8'),scope);
  vm.runInContext('bindTempoControls(()=>({start:0,end:12}))',scope);
  controls.tempoA.onclick();
  assert.match(message,/belirsiz/i);
  assert.match(message,/144/);
  assert.match(message,/otomatik hizalama yapılmadı/i);
});

test('live DJ deck uses the shared confidence-aware tempo analyzer',()=>{
  const html=require('node:fs').readFileSync('index.html','utf8');
  assert.match(html,/<script src="assets\/tempo\.js"><\/script>/);
  assert.match(html,/function estimateDeckTempo\(buffer\)/);
  assert.match(html,/analyzeTempo\(buffer,0,Math\.min\(buffer\.duration,30\)\)/);
  assert.match(html,/tempo\??\.ambiguous/);
});


function steppedPulseBuffer(lifts = [], transientAt = null) {
  const rate = 48000, seconds = 12, length = rate * seconds;
  const right = new Float32Array(length);
  const pulse = (time, strength) => {
    const from = Math.round(time * rate);
    const to = Math.min(length, from + Math.round(.04 * rate));
    right.fill(strength, from, to);
  };
  for (let time = 1; time < seconds - .2; time += .5) {
    let strength = .1;
    for (const lift of lifts) if (time >= lift.at) strength = lift.level;
    pulse(time, strength);
  }
  if (transientAt !== null) pulse(transientAt, .95);
  return {sampleRate:rate,length,numberOfChannels:1,getChannelData:()=>right,duration:seconds};
}

test('energetic entry rejects a single loud transient without a sustained follow-through',()=>{
  const buffer=steppedPulseBuffer([],3);
  assert.equal(energeticDropEntry(buffer,0,12),null);
});

test('energetic entry skips an isolated transient and finds the later sustained lift',()=>{
  const result=energeticDropEntry(steppedPulseBuffer([{at:6,level:.7}],3),0,12);
  assert.ok(result);
  assert.ok(Math.abs(result.start-6)<.03);
  assert.ok(result.confirmationRatio>=1.5);
});

test('energetic entry chooses the first sustained rise instead of a louder later section',()=>{
  const result=energeticDropEntry(steppedPulseBuffer([
    {at:4,level:.4},{at:8,level:.8}
  ]),0,12);
  assert.ok(result);
  assert.ok(Math.abs(result.start-4)<.03);
});

test('applied WSOLA tempo rate attaches only to B clips in all three suggestions',()=>{const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync('assets/studio.js','utf8');const select=source.slice(source.indexOf('function selectedSuggestion'),source.indexOf('for(let i=0;i<3;i++)')),buffer=energyLiftBuffer(),values={startA:0,endA:12,startB:0,endB:12};const scope=vm.createContext({tracks:{A:{buffer},B:{buffer}},$:id=>({value:values[id]}),MixCore:{suggestions},MixoraWsola:{MAX_DURATION_SECONDS:30},appliedTempoRate:1.2,...require('../assets/tempo.js')});vm.runInContext(select,scope);for(let i=0;i<3;i++){const s=scope.selectedSuggestion(i);assert.equal(s.clips.find(c=>c.id==='B').stretchRate,1.2);assert.equal(s.clips.find(c=>c.id==='A').stretchRate,undefined);}});
test('Remix Studio exposes opt-in WSOLA controls and prepared preview/export buffers',()=>{const fs=require('node:fs'),html=fs.readFileSync('Remix.html','utf8'),studio=fs.readFileSync('assets/studio.js','utf8');assert.match(html,/assets\/wsola\.js/);assert.match(html,/prepareStretchedBuffers\(list,ctx(?:,controller\?\.signal)?\)/);assert.match(html,/prepareStretchedBuffers\(clips,off\)/);assert.match(studio,/id="analyzeTempoMatch"/);assert.match(studio,/id="applyTempoMatch"/);assert.match(studio,/stretchAudioBufferAsync/);});


test('WSOLA tempo UI rejects excerpts that exceed the mobile output-buffer budget',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),source=fs.readFileSync('assets/studio.js','utf8');
 const start=source.indexOf('function validateTempoStretchBudget');
 const end=source.indexOf('function resetTempoMatch',start);
 assert.ok(start>=0&&end>start,'budget guard must remain a standalone helper');
 const scope=vm.createContext({MixoraWsola:{MAX_DURATION_SECONDS:30,MAX_OUTPUT_BYTES:24*1024*1024}});
 vm.runInContext(source.slice(start,end)+';this.validateBudget=validateTempoStretchBudget;',scope);
 const normal={sampleRate:48000,length:48000*30,duration:30,numberOfChannels:2};
 assert.doesNotThrow(()=>scope.validateBudget(normal,0,20,1.2));
 const large={sampleRate:96000,length:96000*30,duration:30,numberOfChannels:2};
 assert.throws(()=>scope.validateBudget(large,0,30,.8),/24 MiB/);
 assert.throws(()=>scope.validateBudget(normal,0,31,1),/geçersiz/);
});


test('cinematic overlay drift uses B effective BPM after WSOLA tempo matching',()=>{
  const a=pulseBuffer(48000,120),b=pulseBuffer(48000,100);
  assert.equal(alignOverlayPair(a,0,12,b,1,12,4.8,.10,1),null,
    'un-stretched 100 BPM B must not be treated as a 120 BPM match');
  const aligned=alignOverlayPair(a,0,12,b,1,12,4.8,.10,1.2);
  assert.ok(aligned,'1.20x WSOLA should bring B from 100 to 120 BPM');
  assert.equal(aligned.aBpm,120);
  assert.equal(aligned.sourceBBpm,100);
  assert.equal(aligned.bBpm,120);
  assert.equal(aligned.stretchRate,1.2);
  assert.equal(aligned.start,1);
  assert.equal(aligned.delay,5);
  assert.ok(aligned.driftSeconds<.001);
  assert.ok(aligned.overlapSeconds>6.9);
  assert.equal(alignOverlayPair(a,0,12,b,1,12,4.8,.10,1.1),null,
    'a rate that leaves excessive beat drift must still fall back');
  for(const rate of [.79,1.251,NaN,Infinity])
    assert.equal(alignOverlayPair(a,0,12,b,1,12,4.8,.10,rate),null);
});

test('cinematic suggestion passes its applied WSOLA rate into overlay alignment',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const source=fs.readFileSync('assets/studio.js','utf8');
  const select=source.slice(source.indexOf('function selectedSuggestion'),source.indexOf('for(let i=0;i<3;i++)'));
  const a={...pulseBuffer(48000,120),duration:12};
  const b={...pulseBuffer(48000,100),duration:12};
  const values={startA:0,endA:12,startB:1,endB:12};
  const scope=vm.createContext({
    tracks:{A:{buffer:a},B:{buffer:b}},
    $:id=>({value:values[id]}),
    MixCore:{suggestions},
    MixoraWsola:{MAX_DURATION_SECONDS:30},
    appliedTempoRate:1.2,
    ...require('../assets/tempo.js')
  });
  vm.runInContext(select,scope);
  const cinematic=scope.selectedSuggestion(2);
  assert.equal(cinematic.clips[1].stretchRate,1.2);
  assert.equal(cinematic.clips[1].start,1);
  assert.match(cinematic.description,/120\/120 BPM/);
  assert.match(cinematic.description,/B kaynak 100 BPM × 1\.20/);
  assert.doesNotMatch(cinematic.description,/varsayılan giriş korundu/);
});


test('emotional fade rejects corrupt PCM and invalid ranges without poisoning the transition plan',()=>{
  const rate=48000,seconds=8,data=new Float32Array(rate*seconds);
  for(let i=0;i<data.length;i++){
    const time=i/rate,amplitude=time<1?.01:time<2?.012:.08;
    data[i]=amplitude*Math.sin(2*Math.PI*440*time);
  }
  const buffer={sampleRate:rate,length:data.length,numberOfChannels:1,getChannelData:()=>data};
  assert.ok(emotionalFade(buffer,0,8,4),'clean sustained rise should remain detectable');
  data[Math.floor(3*rate)]=1e30;
  assert.equal(emotionalFade(buffer,0,8,4),null,'extreme finite PCM must fall back to the default fade');
  data[Math.floor(3*rate)]=NaN;
  assert.equal(emotionalFade(buffer,0,8,4),null,'non-finite PCM must fall back to the default fade');
  assert.equal(emotionalFade(buffer,-1,8,4),null,'negative source ranges must be rejected');
  assert.equal(emotionalFade(buffer,0,9,4),null,'ranges beyond the decoded buffer must be rejected');
  const unavailable={...buffer,getChannelData(){throw new Error('channel data unavailable')}};
  assert.equal(emotionalFade(unavailable,0,8,4),null,'channel access failures must use the safe fallback');
  assert.equal(emotionalFade({...buffer,numberOfChannels:0},0,8,4),null,'buffers without channels must be rejected');
});

test('emotional transition fade is converted from B source time to WSOLA output time',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const source=fs.readFileSync('assets/studio.js','utf8');
  const select=source.slice(source.indexOf('function selectedSuggestion'),source.indexOf('for(let i=0;i<3;i++)'));
  const buffer=emotionalRampBuffer();
  const values={startA:0,endA:12,startB:0,endB:12};
  for(const rate of [0.8,1,1.2]){
    const scope=vm.createContext({
      tracks:{A:{buffer},B:{buffer}},
      $:id=>({value:values[id]}),
      MixCore:{suggestions},
      MixoraWsola:{MAX_DURATION_SECONDS:30},
      appliedTempoRate:rate,
      ...require('../assets/tempo.js')
    });
    vm.runInContext(select,scope);
    const emotional=scope.selectedSuggestion(0);
    assert.ok(Math.abs(emotional.fade-2.5/rate)<.001,
      'fade must use output seconds at WSOLA rate '+rate);
    const timeline=plan(emotional.clips,emotional.fade);
    assert.ok(Math.abs(timeline.items[1].at+emotional.fade-12)<.001,
      'the B energy rise must meet the end of the A-to-B crossfade at rate '+rate);
  }
});

test('energetic entry safely preserves the original start for malformed or detached buffers',()=>{
  const buffer={sampleRate:48000,length:48000*8,numberOfChannels:1,
    getChannelData:()=>new Float32Array(48000*8)};
  const start=1,end=7;
  assert.equal(energeticEntry({...buffer,getChannelData(){throw new Error('detached')}} ,start,end),start);
  assert.equal(energeticEntry({...buffer,numberOfChannels:0},start,end),start);
  assert.equal(energeticEntry({...buffer,getChannelData:()=>new Float32Array(20)},start,end),start);
  assert.equal(energeticEntry({...buffer,getChannelData:()=>{throw new Error('unavailable')}},start,end),start);
  const corrupt=new Float32Array(48000*8);
  corrupt.fill(.1,Math.floor(2*48000));
  corrupt[Math.floor(2.01*48000)]=1e30;
  assert.equal(energeticEntry({...buffer,getChannelData:()=>corrupt},start,end),start);
  assert.equal(energeticEntry(buffer,-1,end),0);
});

test('energetic entry keeps the existing quiet-intro detection for valid audio',()=>{
  const rate=48000,length=rate*8,data=new Float32Array(length);
  data.fill(.12,Math.floor(1.5*rate));
  const buffer={sampleRate:rate,length,numberOfChannels:1,getChannelData:()=>data};
  assert.ok(Math.abs(energeticEntry(buffer,0,8)-1.47)<.001);
});


test('tempo match status reports the weaker excerpt measurement coverage',()=>{
  const source=require('node:fs').readFileSync('assets/studio.js','utf8');
  assert.match(source,/const coverage=Math\.round\(Math\.min\(a\.confidence,b\.confidence\)\*100\)/);
  assert.match(source,/Ölçüm kapsaması %'\+coverage/);
});

test('tempo comparison UI safely reports when no candidate is inside the allowed rate range',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const controls={tempoA:{},tempoB:{},tempoCompare:{},tempoCompareResult:{
    children:[],replaceChildren(){this.children=[];},append(node){this.children.push(node);}
  }};
  const document={createElement:()=>({textContent:''}),querySelector:()=>({append(){}})};
  const a=pulseBuffer(48000,100),b=pulseBuffer(48000,150);
  const scope=vm.createContext({document,$:id=>controls[id],tracks:{A:{buffer:a},B:{buffer:b}},note:()=>{}});
  vm.runInContext(fs.readFileSync('assets/tempo.js','utf8'),scope);
  vm.runInContext('bindTempoControls(()=>({start:0,end:12}))',scope);
  assert.doesNotThrow(()=>controls.tempoCompare.onclick());
  const text=controls.tempoCompareResult.children.map(node=>node.textContent).join(' ');
  assert.match(text,/Hiçbir seçenek ±30% güvenli hız aralığında değil/);
  assert.match(text,/yalnızca bilgi amaçlı/);
  assert.doesNotMatch(text,/★ Önerilen/);
});

test('three remix cards expose distinct source ranges and transition geometry',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const source=fs.readFileSync('assets/studio.js','utf8');
  const start=source.indexOf('function formatSuggestionDetails');
  const end=source.indexOf('for(let i=0;i<3;i++)',start);
  assert.ok(start>=0&&end>start,'the shared suggestion summary formatter must exist');
  const scope=vm.createContext({});
  vm.runInContext(source.slice(start,end),scope);
  const emotional=scope.formatSuggestionDetails({fade:2.5,clips:[
    {id:'A',start:0,end:12},{id:'B',start:0,end:12}
  ]});
  const energetic=scope.formatSuggestionDetails({fade:.25,clips:[
    {id:'A',start:0,end:12},{id:'B',start:4,end:12}
  ]});
  const cinematic=scope.formatSuggestionDetails({fade:2,clips:[
    {id:'A',start:0,end:12},{id:'B',start:0,end:12,overlay:true,delay:4.8}
  ]});
  assert.ok(emotional.includes('B 0.0–12.0 sn · sıralı geçiş · geçiş 2.5 sn'));
  assert.ok(energetic.includes('B 4.0–12.0 sn · sıralı geçiş · geçiş 0.3 sn'));
  assert.ok(cinematic.includes('bindirme +4.8 sn · geçiş 2.0 sn'));
  assert.equal(new Set([emotional,energetic,cinematic]).size,3,
    'the three alternatives must be distinguishable by source range or transition geometry');
  assert.equal(source.split('details.textContent=formatSuggestionDetails(s)').length-1,2,
    'preview and apply must display the same generated suggestion summary');
  assert.ok(source.includes('card.append(title,details,preview,apply)'));
});

test('cinematic suggestion always overlaps short selected excerpts instead of delaying B past A',()=>{
  const cases=[{a:60,b:1,max:.85},{a:8,b:.3,max:.15},{a:.5,b:.5,max:.35}];
  for(const item of cases){
    const s=suggestions(90,90,{A:{start:0,end:item.a},B:{start:0,end:item.b}})[2];
    const timeline=plan(s.clips,s.fade);
    assert.equal(s.clips[1].overlay,true);
    assert.ok(s.clips[1].delay>=0&&s.clips[1].delay<=item.max+1e-9);
    assert.ok(timeline.items[1].at<timeline.items[0].at+timeline.items[0].dur,'B must begin before A ends');
    const overlap=timeline.items[0].at+timeline.items[0].dur-timeline.items[1].at;
    assert.ok(overlap>=.149,'retain approximately 150 ms overlap for short excerpts');
  }
});


test('cinematic beat alignment is capped to preserve a real output-time overlap',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const source=fs.readFileSync('assets/studio.js','utf8');
  const start=source.indexOf('function selectedSuggestion');
  const end=source.indexOf('function formatSuggestionDetails',start);
  assert.ok(start>=0&&end>start);
  const ranges={A:{start:0,end:10},B:{start:0,end:8}};
  const scope=vm.createContext({
    tracks:{A:{buffer:{duration:10}},B:{buffer:{duration:8}}},
    $:id=>({value:ranges[id.slice(-1)].start===0
      ?(id.startsWith('start')?0:ranges[id.slice(-1)].end)
      :ranges[id.slice(-1)].start}),
    MixCore:{suggestions:()=>[null,null,{name:'Sinematik',description:'test',fade:2,clips:[
      {id:'A',start:0,end:10,overlay:false},
      {id:'B',start:0,end:8,overlay:true,delay:3.85}
    ]}]},
    alignOverlayPair:()=>({start:0.2,delay:9,aBpm:120,bBpm:120,sourceBBpm:120,stretchRate:1,driftSeconds:0,confidence:.9})
  });
  vm.runInContext(source.slice(start,end),scope);
  const result=scope.selectedSuggestion(2);
  assert.equal(result.clips[1].start,.2);
  assert.ok(Math.abs(result.clips[1].delay-7.85)<1e-9,
    'beat alignment must not move B beyond the 150 ms overlap budget');
  const timeline=plan(result.clips,result.fade);
  assert.ok(timeline.items[1].at<timeline.items[0].at+timeline.items[0].dur);
  assert.ok(timeline.items[0].at+timeline.items[0].dur-timeline.items[1].at>=.149);
});
