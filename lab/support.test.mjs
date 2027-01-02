import test from 'node:test'
import assert from 'node:assert/strict'
import '../docs/logic.js'

// Independent reference for the original ranking. Verify the exact object even on ties.
function reference(focus,rows,seconds,sameCast) {
  const reply = row => ['opener','teammate'].includes(row.next) && row.ms!==null && row.ms<=1000*seconds
  const opposite = rows.filter(r=>reply(focus)&&reply(r)&&r.next!==focus.next)
  const pool = opposite.filter(r=>!sameCast||r.cast===focus.cast)
  const context = r=>2*Number(r.map===focus.map)+Number(r.side===focus.side)
  const pick = pool.slice().sort((a,b)=>context(b)-context(a)||
    Math.abs(focus.ms-a.ms)-Math.abs(focus.ms-b.ms))[0]??null
  return {total:opposite.length,eligible:pool.length,sameContext:pool.filter(r=>context(r)===3).length,pick}
}

const target={map:'Ridge',side:'defender',next:'teammate',cast:false,ms:640}
const other={...target,next:'opener',ms:1000}
test('same timing can hide a side change, and false flags still constrain the pool',()=>{
  const far={...other,ms:1001}
  const attack={...other,side:'attacker',ms:640}
  const rows=[target,attack,far,{...other,cast:true},{...other,map:'Lake'}]
  assert.deepEqual(Swing.comparisonSupport(target,rows,1,{sameCast:true}),
    {total:3,eligible:2,sameContext:0,pick:attack})
  assert.deepEqual(Swing.comparisonSupport(target,rows,2,{sameCast:true}),
    {total:4,eligible:3,sameContext:1,pick:far})
})
test('a missing cast match, a quiet window and a friendly follow-up stay distinct',()=>{
  const rows=[{...other,cast:true},{...other,next:'follow'}]
  assert.deepEqual(Swing.comparisonSupport(target,rows,1,{sameCast:true}),
    {total:1,eligible:0,sameContext:0,pick:null})
  for(const focus of [{...target,ms:1001},{...target,next:'follow'},{...target,ms:null,next:'quiet'}]){
    assert.deepEqual(Swing.comparisonSupport(focus,rows,1),{total:0,eligible:0,sameContext:0,pick:null})
  }
})
test('the chosen clip keeps input order on exact ties',()=>{
  const tie={...other,ms:280}
  for(const rows of [[other,tie],[tie,other]]){
    assert.equal(Swing.comparisonSupport(target,rows,1).pick,rows[0])
  }
})
test('counts, video selection and original ranking agree across windows and both victim roles',()=>{
  const rows=[]
  for(const side of ['defender','attacker'])for(const map of ['Lake','Ridge'])
    for(const cast of [false,true])for(const next of ['opener','teammate','follow'])
      for(const ms of [640,1000,1001,2000,3000,3001,5000])
        rows.push(Object.freeze({map,side,cast,next,ms}))
  Object.freeze(rows)
  for(const focus of rows)for(const seconds of [1,2,3,5])for(const sameCast of [true,false]){
    const expected=reference(focus,rows,seconds,sameCast)
    const got=Swing.comparisonSupport(focus,rows,seconds,{sameCast})
    assert.deepEqual(got,expected)
    assert.equal(got.pick,expected.pick)
    assert.equal(Swing.compare(focus,rows,seconds,{sameCast}),expected.pick)
  }
})
