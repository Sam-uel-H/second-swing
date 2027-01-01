import test from 'node:test'
import assert from 'node:assert/strict'
import {envelopes,stream} from './synthetic.mjs'
import {readFeed} from './extract.mjs'
import {attachResults,brief} from './outcomes.mjs'

function example() {
  const events=envelopes()
  let i=0
  for(const event of events.flatMap(e=>e.events))if(event.type==='team-won-round'){
    event.actor={id:(i++%2===0?'blue':'red')}
  }
  return events
}
const check=async events=>attachResults(stream(events),await readFeed(stream(events)))
test('joins only eligible openings to winners while reconciling every round',async()=>{
  const rows=await check(example())
  assert.deepEqual(rows.map(r=>r.won),[true,false,true,false,true])
  const x=brief(rows)
  assert.deepEqual(x.all,{total:5,opener:2,mate:1,fast:0,late:1,mateWins:0,openerWins:2})
  assert.equal(x.defense.total,5)
  assert.equal(x.attack.total,0)
  assert.equal(x.cast.opener+x.none.opener,2)
})
test('inclusive 1s and 3s cutoffs, only enemy replies enter outcomes',()=>{
  const row={next:'teammate',cast:false,side:'attacker',won:true,later:null}
  const x=brief([1000,1001,3000,3001].map(ms=>({...row,ms})).concat({...row,ms:50,next:'follow'}))
  assert.equal(x.attack.mate,3)
  assert.equal(x.attack.fast,1)
  assert.equal(x.attack.mateWins,3)
  assert.equal(x.none.total,5)
  assert.equal(x.all.opener,0)
})
for(const what of ['score mismatch','missing winner','duplicate winner','unknown winner','wrong round key']){
  test('reject '+what,async()=>{
    const events=example(),group=events.find(e=>e.events[0].type==='team-won-round')
    if(what==='score mismatch')group.events[0].actor.id='red'
    if(what==='missing winner')delete group.events[0].actor
    if(what==='unknown winner')group.events[0].actor.id='green'
    if(what==='duplicate winner')group.events.unshift(group.events[0])
    if(what==='wrong round key'){
      const hand=await readFeed(stream(events))
      hand.rows[0].round=999
      await assert.rejects(attachResults(stream(events),hand));return
    }
    await assert.rejects(check(events))
  })
}
