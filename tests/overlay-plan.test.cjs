const {test}=require('node:test');
const assert=require('node:assert/strict');
const {plan}=require('../assets/mix-core.js');

test('overlay delay must start before the previous clip ends in output time',()=>{
  const first={id:'A',start:0,end:8};
  const valid={id:'B',start:0,end:4,overlay:true,delay:7.99};
  assert.ok(plan([first,valid],1).items[1].at<8);
  assert.throws(()=>plan([first,{...valid,delay:8}],1),/çıktı süresinden kısa olmalı/);
  assert.throws(()=>plan([first,{...valid,delay:8.01}],1),/çıktı süresinden kısa olmalı/);
});

test('overlay delay validation uses the previous clip duration after WSOLA stretch',()=>{
  const first={id:'A',start:0,end:8,stretchRate:1.25};
  const second={id:'B',start:0,end:3,overlay:true,delay:6.39};
  assert.ok(plan([first,second],1).items[1].at<6.4);
  assert.throws(()=>plan([first,{...second,delay:6.4}],1),/çıktı süresinden kısa olmalı/);
});
