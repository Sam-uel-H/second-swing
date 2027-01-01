/** Rehearse the complete input path without opening a match file. */
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {readFeed} from './extract.mjs'
import {auditFeed} from './audit.mjs'
import {envelopes,stream,sample} from './synthetic.mjs'

const invented=envelopes()
const result=await readFeed(stream(invented))
const checks=await auditFeed(stream(invented),result)
const fixture=JSON.parse(readFileSync(new URL('../docs/example.json',import.meta.url),'utf8'))
assert.deepEqual(fixture,await sample())
assert.equal(checks.disagreements,0)
assert.equal(checks.checked,result.rows.length)
const [a,b]=result.rows
const classification=seconds=>[a,b].map(r=>Swing.classify(r,seconds))
assert.deepEqual(classification(2),['opener','teammate'])
assert.deepEqual(classification(3),classification(2))
assert.equal(Swing.later(b,2),null)
assert.equal(Swing.later(b,3),2830)
console.log('Invented feed   /   Zstandard   /   '+result.counts.completed+' complete rounds')
console.log('Opening roster  /   '+checks.checked+' openings   /   '+checks.disagreements+' disagreements')
console.log('Window              1s     2s     3s     5s')
for(const [label,i] of [['Opener second',0],['Teammate second',1]])
  console.log(label.padEnd(15)+[1,2,3,5].map(s=>String(checks.totals[s][i]).padStart(7)).join(''))
for(const s of [2,3]){
  const later=Swing.later(b,s)
  console.log(s+'s   /   '+classification(s).join('  +  ')+'   /   A later '+(later===null?'outside window':later+' ms'))
}
console.log('PASS   Offline review file matches parser output')
