import assert from 'node:assert/strict'
import test from 'node:test'
import {evaluate} from './extract.mjs'

test('same opener, same 4v4, two different second victims',()=>{
  const pair=Swing.teachingPair()
  assert.equal(pair.length,2)
  for(const r of pair){
    assert.equal(r.map,pair[0].map)
    assert.equal(r.side,pair[0].side)
    assert.equal(r.ms,1600)
  }
  for(const window of [2,3]){
    assert.deepEqual(pair.map(r=>Swing.classify(r,window)),['opener','teammate'])
  }
  assert.deepEqual(pair.map(r=>Swing.later(r,2)),[null,null])
  assert.deepEqual(pair.map(r=>Swing.later(r,3)),[null,2830])
  assert.equal(Swing.evaluate,evaluate)
})
test('seconds are inclusive, cast groups separate their reply and opening counts',()=>{
  const [x,y]=Swing.teachingPair()
  const g=Swing.groups([x,y,{...x,ms:3000},{...x,ms:3001}],3)
  assert.equal(g[0].answers+g[1].answers,3)
  assert.equal(g[0].total+g[1].total,4)
  assert.equal(Swing.groups([],3)[0].answers,0)
})
test('contrast prioritizes map then side then timing and never substitutes a duplicate',()=>{
  const [x,y]=Swing.teachingPair()
  const near={...y,map:'Other'}, wrongSide={...y,side:'attacker'}, exact={...y,ms:2300}
  assert.equal(Swing.compare(x,[x,near,wrongSide,exact],3),exact)
  assert.equal(Swing.compare(x,[x,{...x}],3),null)
  assert.equal(Swing.compare(x,[x,exact],2),null)
})
