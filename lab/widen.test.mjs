import test from 'node:test'
import assert from 'node:assert/strict'
import '../docs/logic.js'

const focus={round:7,map:'Ridge',side:'defender',next:'teammate',ms:640,later:1690,cast:true}
const nearer={...focus,round:12,next:'opener',ms:730,later:null,cast:false}
const alike={...nearer,round:1,ms:1480,cast:true}

test('Demo 1 R07 recommends the first same-context match at 2s',()=>{
  const rows=[focus,nearer,alike]
  const before=structuredClone(rows)
  assert.deepEqual(Swing.widerMatch(focus,rows,1,{sameCast:true}),{seconds:2,count:1})
  assert.deepEqual(rows,before)
})

test('an existing same-map and same-side match does not recommend widening',()=>{
  const current={...alike,round:13,ms:1000}
  assert.equal(Swing.widerMatch(focus,[focus,nearer,current],1,{sameCast:true}),null)
})

test('exact window boundaries, sameCast, false flags, and context are respected',()=>{
  const noCastFocus={...focus,cast:false}
  const sameCast={...nearer,round:20,ms:2000,cast:false}
  const otherCast={...nearer,round:21,ms:1001,cast:true}
  const wrongMap={...sameCast,round:22,map:'Harbor'}
  const wrongSide={...sameCast,round:23,side:'attacker'}
  const rows=[noCastFocus,otherCast,wrongMap,wrongSide,sameCast]
  assert.deepEqual(Swing.widerMatch(noCastFocus,rows,1,{sameCast:true}),{seconds:2,count:1})
  assert.deepEqual(Swing.widerMatch(noCastFocus,rows,1),{seconds:2,count:2})
  assert.equal(Swing.widerMatch(noCastFocus,[noCastFocus,{...sameCast,ms:2001}],1,{sameCast:true}).seconds,3)
})

test('out-of-window focus, invalid focus, and no matching contrast return null',()=>{
  const future={...alike,ms:2000}
  assert.equal(Swing.widerMatch({...focus,ms:1001},[focus,future],1,{sameCast:true}),null)
  assert.equal(Swing.widerMatch({...focus,next:'follow'},[focus,future],1,{sameCast:true}),null)
  assert.equal(Swing.widerMatch({...focus,ms:NaN},[focus,future],1,{sameCast:true}),null)
  assert.equal(Swing.widerMatch(focus,[focus,{...future,map:'Harbor'},{...future,side:'attacker'}],1,{sameCast:true}),null)
  assert.equal(Swing.widerMatch(focus,[focus,nearer],1,{sameCast:true}),null)
  assert.equal(Swing.widerMatch(focus,[focus,alike],2,{sameCast:true}),null)
})

test('the recommendation is independent of candidate input order',()=>{
  const candidates=[{...alike,round:30,ms:1500},{...alike,round:31,ms:1750}]
  assert.deepEqual(Swing.widerMatch(focus,[focus,...candidates],1,{sameCast:true}),{seconds:2,count:2})
  assert.deepEqual(Swing.widerMatch(focus,[focus,...candidates.reverse()],1,{sameCast:true}),{seconds:2,count:2})
})

test('a real fallback remains selected until the reviewer widens the window',()=>{
  const attack={...alike,side:'attacker',round:7,ms:920}
  const rows=[focus,nearer,alike,attack]
  const options=Object.freeze({sameCast:true})
  assert.equal(Swing.compare(focus,rows,1,options),attack)
  assert.deepEqual(Swing.widerMatch(focus,rows,1,options),{seconds:2,count:1})
  assert.equal(Swing.compare(focus,rows,1,options),attack)
  assert.equal(Swing.compare(focus,rows,2,options),alike)
  assert.equal(Swing.widerMatch(focus,rows,1),null)
})

test('an invalid delay cannot trigger a recommendation',()=>{
  for(const ms of [0,-1,0.5]){
    assert.equal(Swing.widerMatch({...focus,ms},[alike],1),null)
  }
})
