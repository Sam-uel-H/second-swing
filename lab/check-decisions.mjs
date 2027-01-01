// Deliberately constructed boundary cases, independent of historical games.
// No random sampling or input files. This measures rule fidelity, not benefit to players.
import assert from 'node:assert/strict'
import '../docs/logic.js'
const openings=[999,1000,1001,1999,2000,2001,2999,3000,3001,4999,5000,5001]
const kill=(time,killer,victim,by='them',vs='us')=>({time,killer,victim,by,vs})
const fixtures=[]
for(const ms of openings){
  for(const [name,answer] of [['opener',kill(ms,'Y','A')],['teammate',kill(ms,'Y','B')],['follow',kill(ms,'B','Y','us','them')]]){
    const gaps=name==='teammate'?[null,1,1000]:[null]
    for(const gap of gaps){
      const kills=[kill(0,'A','X','us','them'),answer]
      if(gap!==null)kills.push(kill(ms+gap,'Z','A'))
      const row=Swing.evaluate({kills,start:0,teams:['us','them'],us:'us',special:[],casts:[]})
      fixtures.push({row,ms,name,gap})
    }
  }
}
let checked=0
console.log('Invented exchanges | window | opener died | opener second | teammate then opener')
for(const window of [1,2,3,5]){
  const until=window*1000
  let second=0,later=0
  for(const {row,ms,name,gap} of fixtures){
    const expected=ms<=until?name:'quiet'
    const after=gap!==null && ms+gap<=until
    assert.equal(Swing.classify(row,window),expected)
    assert.equal(Swing.later(row,window),after?ms+gap:null)
    if(expected==='opener')second++
    if(after)later++
    checked++
  }
  const result=Swing.timeOnly(fixtures.map(f=>f.row),window)
  assert.deepEqual(result,{openerDied:second+later,second,later})
  console.log([fixtures.length,window+'s',second+later,second,later].join(' | '))
}
const at=delay=>Swing.drillMarks().map(mark=>Swing.callCheck(mark,delay,1600).result)
assert.deepEqual(at(250),['after','before'])
assert.deepEqual(at(600),['after','unclear'])
assert.deepEqual(at(900),['after','after'])
console.log('PASS '+checked+' constructed classifications across four windows. Same kill log, different exits at 250 ms. Second exit unresolved at 600 ms.')
