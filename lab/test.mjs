import assert from 'node:assert/strict'
import test from 'node:test'
import {evaluate} from './extract.mjs'
const opening={time:13000,killer:'A',victim:'X',by:'us',vs:'them',from:[0,0]}
const reply={time:14600,killer:'Y',victim:'A',by:'them',vs:'us',to:[300,400]}
const run=(two=reply,more=[],overrides={})=>evaluate({
  map:'Practice', game:1, side:'attacker', number:1, start:10000, teams:['us','them'], us:'us',
  casts:[],special:[],kills:[opening,two,...more],...overrides
})
test('opener gets returned by identity',()=>assert.equal(run().next,'opener'))
test('a teammate goes down instead and XY units turn into metres',()=>{
  const r=run({...reply,victim:'B'})
  assert.equal(r.distance,5);assert.equal(r.next,'teammate')
})
test('opener can die later without being second',()=>{
  const r=run({...reply,victim:'B'},[{...reply,time:15830}])
  assert.equal(r.later,2830);assert.equal(r.next,'teammate')
})
test('a friendly follow-up cannot become an immediate opponent reply',()=>{
  const r=run({...opening,time:14200,victim:'Z'},[reply])
  assert.equal(r.next,'follow')
})
test('an opening by the other team is excluded',()=>assert.equal(run(reply,[],{us:'them'}),'opponentFirst'))
test('equal timestamps are excluded',()=>assert.equal(run({...reply,time:13000}),'ambiguous'))
test('an earlier self-death makes the order ambiguous',()=>assert.equal(run(reply,[],{special:[12000]}),'ambiguous'))
test('a dead player getting the next kill is reviewed separately',()=>assert.equal(run({...reply,killer:'X'}),'ambiguous'))
test('the upper time limit is inclusive',()=>{
  assert.equal(Swing.classify(run({...reply,time:16000}),3),'opener')
  assert.equal(Swing.classify(run({...reply,time:16001}),3),'quiet')
})
test('no second kill is quiet',()=>assert.equal(run(reply,[],{kills:[opening]}).next,'quiet'))
test('prior teammate cast must be inside window and before first kill',()=>{
  const cast={by:'us',player:'B',time:11000}
  assert.equal(run(reply,[],{casts:[cast]}).cast,true)
  for(const c of [{time:10999},{player:'A'},{time:13000},{by:'them'}])
    assert.equal(run(reply,[],{casts:[{...cast,...c}]}).cast,false)
})
test('separate reply denominator from opening denominator',()=>{
  const rows=[run(),run({...reply,victim:'B'}),run({...reply,time:16100}),run({...opening,victim:'Z',time:14100})]
  assert.deepEqual(Swing.count(rows,3),{total:4,opener:1,teammate:1,quiet:1,follow:1,answers:2})
})
