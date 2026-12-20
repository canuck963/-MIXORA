const {test}=require('node:test');
const assert=require('node:assert/strict');
const {applyPeakCeiling}=require('../assets/mix-core.js');
test('Float32 WAV samples remain strictly below the requested ceiling after attenuation',()=>{
 const samples=Float32Array.from(Array.from({length:4096},(_,i)=>Math.sin(i*.173)*(1.1+(i%19)/7)));
 const result=applyPeakCeiling({numberOfChannels:1,length:samples.length,sampleRate:48000,getChannelData:()=>samples},-1);
 assert.ok(result.gain<1);
 assert.ok(result.peakAfter<result.ceiling);
 let measuredPeak=0;for(const sample of samples){assert.ok(Number.isFinite(sample));assert.ok(Math.abs(sample)<=result.ceiling);measuredPeak=Math.max(measuredPeak,Math.abs(sample));}
 assert.equal(result.peakAfter,measuredPeak);
});
test('quiet Float32 WAV samples are not amplified and report the stored peak',()=>{
 const samples=Float32Array.from([.1,-.2,.05]),before=[...samples];
 const result=applyPeakCeiling({numberOfChannels:1,length:samples.length,sampleRate:44100,getChannelData:()=>samples},-1);
 assert.equal(result.gain,1);assert.deepEqual([...samples],before);assert.equal(result.peakAfter,Math.max(...samples.map(sample=>Math.abs(sample))));
});
