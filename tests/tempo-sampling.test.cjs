const {test}=require('node:test');
const assert=require('node:assert/strict');
const {analyzeTempo}=require('../assets/tempo.js');

function highFrequencyPulseBuffer(rate,bpm=120,seconds=12,frequency=5500){
  const length=rate*seconds;
  const data=new Float32Array(length);
  const burstSamples=Math.round(rate*.035);
  for(let beat=1;beat<seconds-.2;beat+=60/bpm){
    const from=Math.round(beat*rate);
    for(let i=0;i<burstSamples&&from+i<length;i++){
      const envelope=Math.min(1,(i+1)/Math.max(1,Math.round(rate*.002)));
      data[from+i]=.65*envelope*Math.sin(2*Math.PI*frequency*i/rate);
    }
  }
  return {sampleRate:rate,length,numberOfChannels:1,getChannelData:()=>data};
}

test('pulse RMS uses a sample-rate-normalized bounded sampling density',()=>{
  const results=[44100,48000,96000].map(rate=>{
    const result=analyzeTempo(highFrequencyPulseBuffer(rate),0,12);
    assert.ok(result,'high-frequency beat attacks should remain measurable at '+rate+' Hz');
    assert.equal(result.bpm,120);
    assert.ok(result.confidence>=.7);
    assert.ok(result.beats.length>=8);
    return result;
  });
  const reference=results[0];
  for(const result of results.slice(1)){
    assert.ok(Math.abs(result.confidence-reference.confidence)<.08,
      'confidence should not materially change with decoded sample rate');
    assert.ok(Math.abs(result.beats[0]-reference.beats[0])<.025,
      'first detected beat should remain aligned across sample rates');
  }
});

test('non-finite samples in one RMS frame do not poison the remaining pulse envelope',()=>{
  const buffer=highFrequencyPulseBuffer(44100);
  const damagedStart=Math.round(2.5*buffer.sampleRate);
  const damagedEnd=damagedStart+Math.round(buffer.sampleRate*.01);
  buffer.getChannelData().fill(Number.NaN,damagedStart,damagedEnd);

  const result=analyzeTempo(buffer,0,12);
  assert.ok(result,'valid attacks outside the damaged frame should remain analyzable');
  assert.equal(result.bpm,120);
  assert.ok(result.beats.length>=6);
  assert.ok(result.beats.every(Number.isFinite));
});

test('extreme finite PCM outliers cannot overflow the RMS envelope',()=>{
  const buffer=highFrequencyPulseBuffer(44100);
  const damagedStart=Math.round(3.25*buffer.sampleRate);
  const damagedEnd=damagedStart+Math.round(buffer.sampleRate*.01);
  buffer.getChannelData().fill(1e30,damagedStart,damagedEnd);

  const result=analyzeTempo(buffer,0,12);
  assert.ok(result,'valid attacks outside the corrupt frame should remain analyzable');
  assert.equal(result.bpm,120);
  assert.ok(result.beats.length>=6);
  assert.ok(result.beats.every(Number.isFinite));
});
