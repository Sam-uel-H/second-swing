import assert from 'node:assert/strict'
import test from 'node:test'
import {readFeed,evaluate} from './extract.mjs'
import {sample,stream,envelopes} from './synthetic.mjs'

test('compressed invented feed reconciles and yields replayable rows',async()=>{
  const result=await sample()
  assert.equal(result.synthetic,true)
  assert.deepEqual(result.totals,{completed:7,opponentFirst:1,ambiguous:1,noKill:0,discarded:0,maps:1})
  const [a,b]=result.rows
  assert.deepEqual([a.ms,b.ms,b.later,a.cast,b.cast],[1600,1600,2830,true,false])
  assert.deepEqual(Swing.count(result.rows,3),{opener:2,teammate:1,answers:3,follow:1,quiet:1,total:5})
  assert.deepEqual(Swing.count(result.rows,5),{opener:2,teammate:2,answers:4,follow:1,quiet:0,total:5})
})
for(const [cause,mutate,pattern] of [
  ['invalid session',e=>e.at(-1).events[0].seriesState.valid=false,/invalid series/],
  ['non-monotone envelope',e=>e[3].sequenceNumber=3,/unordered session/],
  ['foreign series',e=>e[1].seriesId='other',/Mixed/],
  ['withdrawn kill',e=>e[3].events[0].type='player-!killed-player',/explicit review/],
  ['incorrect score',e=>e.at(-1).events[0].seriesState.games[0].teams[0].score++,/Round count/],
  ['clock error',e=>e[3].occurredAt='invalid',/Unusable clock/],
  ['unfinished round',e=>e[5].events.pop(),/Missing round end/]
]){
  test('reject '+cause,async()=>{
    const e=envelopes()
    mutate(e)
    await assert.rejects(readFeed(stream(e)),pattern)
  })
}
test('rolled-back game start before a completed round cannot add a result',async()=>{
  const e=envelopes()
  e[1].events.unshift({type:'series-!started-game'})
  assert.equal((await readFeed(stream(e))).counts.completed,7)
})
test('same timestamp for second and third kills is ambiguous',()=>{
  const a={time:100,killer:'a',victim:'x',by:'us',vs:'them'}
  const b={time:101,killer:'y',victim:'b',by:'them',vs:'us'}
  assert.equal(evaluate({teams:['us','them'],start:0,us:'us',special:[],kills:[a,b,{...b,victim:'a'}]}),'ambiguous')
})
test('reply sets are nested and the opener identity stays fixed as the window expands',()=>{
  for(let ms=1;ms<=5000;ms++){
    for(const next of ['opener','teammate','follow']){
      const row={next,ms}
      const labels=[1,2,3,5].map(n=>Swing.classify(row,n))
      const expected=(ms<=1000?0:ms<=2000?1:ms<=3000?2:3)
      assert.deepEqual(labels,Array(expected).fill('quiet').concat(Array(4-expected).fill(next)))
    }
  }
})
