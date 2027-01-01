import test from 'node:test'
import assert from 'node:assert/strict'
import {readFeed} from './extract.mjs'
import {envelopes,stream} from './synthetic.mjs'
import {auditFeed} from './audit.mjs'

test('roster pass independently counts the invented opening set at four windows',async()=>{
  const events=envelopes(),input=await readFeed(stream(events))
  const result=await auditFeed(stream(events),input)
  assert.equal(result.checked,5)
  assert.equal(result.excluded,1)
  assert.equal(result.disagreements,0)
  assert.deepEqual(result.totals,{1:[0,0],2:[1,1],3:[2,1],5:[2,2]})
  assert.deepEqual([result.answers,result.teammate,result.deadOpenerLater],[3,1,1])
})

test('a single-kill round must count in both passes',async()=>{
  const events=envelopes()
  events.splice(4,1)
  const input=await readFeed(stream(events))
  assert.equal(input.rows[0].next,'quiet')
  const result=await auditFeed(stream(events),input)
  assert.equal(result.checked,input.rows.length)
  assert.equal(result.disagreements,0)
})

test('the roster detects an implementation error or missing result',async()=>{
  const events=envelopes(),input=await readFeed(stream(events))
  input.rows[1].later=null
  assert.ok((await auditFeed(stream(events),input)).disagreements>0)
  input.rows.splice(1,1)
  assert.ok((await auditFeed(stream(events),input)).disagreements>0)
})

test('same labels with different milliseconds or cast flags still need review',async()=>{
  const events=envelopes(),input=await readFeed(stream(events))
  input.rows[1].ms+=9
  assert.ok((await auditFeed(stream(events),input)).disagreements>0)
  input.rows[1].ms-=9
  input.rows[0].cast=false
  assert.ok((await auditFeed(stream(events),input)).disagreements>0)
})

test('a reversed death sequence cannot silently move an opener out of the window',async()=>{
  const events=envelopes()
  const kills=events.filter(e=>e.events[0].type==='player-killed-player')
  kills[4].occurredAt=kills[2].occurredAt
  await assert.rejects(readFeed(stream(events)),/clock moved backwards/)
})

test('final score reconciliation checks individual maps even if the total matches',async()=>{
  const events=envelopes()
  const games=events.at(-1).events[0].seriesState.games
  games[0].teams[0].score--
  games.push({id:'unused',finished:true,teams:[{score:1},{score:0}]})
  await assert.rejects(readFeed(stream(events)),/Round count/)
})
