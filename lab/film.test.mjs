import test from 'node:test'
import assert from 'node:assert/strict'
import '../docs/logic.js'

test('time-only check is confined to immediate replies and respects the inclusive window',()=>{
  const [a,b]=Swing.teachingPair()
  const rounds=[a,b,{...b,next:'follow'}, {...b,next:'quiet',ms:null}]
  assert.deepEqual(Swing.timeOnly(rounds,2),{openerDied:1,second:1,later:0})
  assert.deepEqual(Swing.timeOnly(rounds,3),{openerDied:2,second:1,later:1})
  assert.equal(Swing.timeOnly([{...b,later:3001}],3).openerDied,0)
  assert.equal(Swing.timeOnly([{...b,later:3000}],3).openerDied,1)
  assert.equal(Swing.timeOnly([],3).openerDied,0)
})
test('a manual video anchor is independent from the round clock',()=>{
  const [,r]=Swing.teachingPair()
  assert.deepEqual(Swing.cues(r,3,5200,10000),[
    {id:'before',at:3200},{id:'first',at:5200},
    {id:'second',at:6800},{id:'later',at:8030}
  ])
  assert.equal(Swing.cues(r,2,5200,10000).length,3)
  assert.equal(Swing.cues(r,3,null,10000).length,0)
  assert.equal(Swing.cues(r,3,0,Infinity).length,0)
  assert.equal(Swing.cues(r,3,-1,5000).length,0)
})
test('a short clip never jumps past its duration or implies a missing death happened on screen',()=>{
  const [a,b]=Swing.teachingPair()
  assert.deepEqual(Swing.cues(b,3,1200,2800),[{id:'before',at:0},{id:'first',at:1200}])
  assert.deepEqual(Swing.cues(a,3,0,2500),[{id:'first',at:0},{id:'second',at:1600}])
  assert.deepEqual(Swing.cues({...b,ms:3100},3,0,5000),[{id:'first',at:0}])
  assert.deepEqual(Swing.cues(b,3,5000,5000),[])
})
