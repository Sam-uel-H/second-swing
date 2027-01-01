// Single local step. Only supported series in a separate, authorized input folder.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createInterface} from 'node:readline/promises'
import {readSeries} from './extract.mjs'
import {auditFeed} from './audit.mjs'
import {attachResults} from './outcomes.mjs'

export async function buildReview(files){
  const parts=[],ids=new Set()
  for(const file of files){
    const part=await readSeries(file)
    if(ids.has(part.series)||path.basename(file)!=='events_'+part.series+'_grid.jsonl.zst')throw Error('series')
    ids.add(part.series)
    const a=await auditFeed(fs.createReadStream(file),part)
    if(a.disagreements||a.checked!==part.rows.length)throw Error('audit')
    await attachResults(fs.createReadStream(file),part)
    parts.push(part)
  }
  if(!parts.length)throw Error('empty')
  parts.sort((a,b)=>a.date.localeCompare(b.date)||String(a.series).localeCompare(String(b.series)))
  const totals={maps:0}
  for(const part of parts){
    totals.maps+=part.maps
    for(const [key,value] of Object.entries(part.counts))totals[key]=(totals[key]||0)+value
  }
  const rows=parts.flatMap((s,i)=>s.rows.map(r=>({...r,series:i+1,ref:String(s.series)})))
  if(rows.length>20000||rows.length+totals.ambiguous+totals.noKill+totals.opponentFirst!==totals.completed)throw Error('count')
  return {format:'swing-1',series:parts.length,totals,rows}
}
export async function prepare(input){
  if(!input?.trim())throw Error('empty')
  const dir=fs.realpathSync(input.trim().replace(/^"(.+)"$/,'$1'))
  const project=fs.realpathSync(new URL('..',import.meta.url))
  const rel=path.relative(project,dir)
  if(!rel||!(rel.startsWith('..'+path.sep)||path.isAbsolute(rel))||
     /onedrive|dropbox|google drive|[\\/]temp[\\/]|[\\/]\.git/i.test(dir))throw Error('directory')
  const out=path.join(dir,'review.private.json')
  if(fs.existsSync(out))throw Error('exists')
  const files=fs.readdirSync(dir).filter(n=>/^events_\d+_grid\.jsonl\.zst$/.test(n)).map(n=>path.join(dir,n))
  if(!files.every(f=>fs.lstatSync(f).isFile()))throw Error('file')
  const data=JSON.stringify(await buildReview(files))
  if(Buffer.byteLength(data)>6000000)throw Error('limit')
  fs.writeFileSync(out,data,{flag:'wx',mode:0o600})
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let input=process.argv[2]
  if(!input){
    const ask=createInterface({input:process.stdin,output:process.stdout})
    try{input=await ask.question('Paste the full path of an authorized, unsynced folder of original feeds outside this project: ')}
    finally{ask.close()}
  }
  try{
    await prepare(input)
    console.log('Checks passed. In the offline app, choose Open local review and select review.private.json in the input folder. Keep it private.')
  }catch(e){
    console.error(e.message==='exists'||e.code==='EEXIST'?'Review already exists. Use a fresh private folder.':
      'Could not prepare this review. Check the folder, supported file names, input integrity and size. No existing review replaced.')
    process.exitCode=1
  }
}
