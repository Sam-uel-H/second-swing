// Regression cases for the optional prior-cast constraint.
// Run with node --test lab/match-cast.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import '../docs/logic.js'

// Same scenario as Demo 1 from the separate fictional desk.
const focus={round:7,map:'Ridge',side:'defender',next:'teammate',ms:640,later:1690,cast:true}
const nearer={...focus,round:12,next:'opener',ms:730,later:null,cast:false}
const alike={...nearer,round:1,ms:1480,cast:true}
const rows=[focus,nearer,alike]
const strict={sameCast:true}
test('unchanged default picks the closest opposing outcome at +0.73s',()=>{
  assert.equal(Swing.compare(focus,rows,3),nearer)
})
test('a coach can explicitly require the same prior teammate cast flag',()=>{
  assert.equal(Swing.compare(focus,rows,3,strict),alike)
})
test('no eligible alternative gives an honest empty result',()=>{
  assert.equal(Swing.compare(focus,rows,1,strict),null)
})
test('false is a real flag and a friendly kill cannot substitute for a reply',()=>{
  const noCast={...focus,cast:false}
  const follow={...nearer,next:'follow',ms:640}
  assert.equal(Swing.compare(noCast,[noCast,alike,follow],3,strict),null)
})
test('matching never changes the underlying queue or the priority of map and side',()=>{
  const before=structuredClone(rows)
  const other={...alike,map:'Canyon',ms:641}
  const offSide={...alike,side:'attacker',ms:642}
  assert.equal(Swing.compare(focus,[...rows,other,offSide],3,strict),alike)
  assert.deepEqual(rows,before)
})
