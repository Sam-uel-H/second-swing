import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import {pipeline} from 'node:stream/promises'
import {readFileSync} from 'node:fs'
import {stream,envelopes,sample} from './synthetic.mjs'
import {buildReview,prepare} from './prepare.mjs'

async function fixture(t,bad=false){
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'swing-fixture-'))
  const file=path.join(folder,'events_123456_grid.jsonl.zst')
  t.after(()=>{fs.unlinkSync(file);fs.rmdirSync(folder)})
  const feed=envelopes()
  let i=0
  for(const e of feed.flatMap(f=>f.events))if(e.type==='team-won-round')e.actor={id:i++%2===0&&!bad?'blue':'red'}
  await pipeline(stream(feed),fs.createWriteStream(file,{flags:'wx'}))
  return file
}
test('one-step parser reproduces the invented file without exposing winner fields',async t=>{
  const file=await fixture(t)
  assert.deepEqual({...await buildReview([file]),synthetic:true},await sample())
})
test('reject duplicate input',async t=>{
  const file=await fixture(t)
  await assert.rejects(buildReview([file,file]),/series/)
})
test('reject incorrect winner totals',async t=>{
  await assert.rejects(buildReview([await fixture(t,true)]),/score check/)
})
test('reject empty folders and project output',async()=>{
  await assert.rejects(buildReview([]),/empty/)
  await assert.rejects(prepare('.'),/directory/)
})
test('offline practice button reproduces the parser output',async()=>{
  const js=readFileSync(new URL('../docs/practice.js',import.meta.url),'utf8')
  const code=vm.runInNewContext(js+'\nJSON.stringify(practiceFile())')
  assert.deepEqual(JSON.parse(code),await sample())
})
