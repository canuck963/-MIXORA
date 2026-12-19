const {test}=require('node:test');
const assert=require('node:assert/strict');
const {applyPeakCeiling}=require('../assets/mix-core.js');

test('Float32 WAV samples remain strictly below the requested ceiling after attenuation', () => {
  const samples = Float32Array.from(
    Array.from({length: 4096}, (_, index) => Math.sin(index * 0.173) * (1.1 + (index % 19) / 7))
  );
  const buffer = {
    numberOfChannels: 1,
    length: samples.length,
    sampleRate: 48000,
    getChannelData: () => samples
  };
  const result = applyPeakCeiling(buffer, -1);
  assert.ok(result.gain < 1, 'hot source must be attenuated');
  assert.ok(result.peakAfter < result.ceiling, 'the mathematical target keeps a rounding margin');
  for (const sample of samples) {
    assert.ok(Number.isFinite(sample));
    assert.ok(Math.abs(sample) <= result.ceiling,
      'Float32 rounding must not push a rendered sample above the requested ceiling');
  }
});

test('quiet Float32 WAV samples are not amplified by the peak ceiling', () => {
  const samples = Float32Array.from([0.1, -0.2, 0.05]);
  const before = [...samples];
  const result = applyPeakCeiling({
    numberOfChannels: 1,
    length: samples.length,
    sampleRate: 44100,
    getChannelData: () => samples
  }, -1);
  assert.equal(result.gain, 1);
  assert.deepEqual([...samples], before);
});
