import fs from 'node:fs'
import {createInterface} from 'node:readline'
import {createZstdDecompress} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import {readSeries} from './extract.mjs'

function counters(){
  return {checked:0,excluded:0,disagreements:0,answers:0,teammate:0,deadOpenerLater:0,
    totals:{1:[0,0],2:[0,0],3:[0,0],5:[0,0]}}
}

// Second pass uses round-start rosters and event IDs, independently of kill team fields.
// The source, clock and completed maps are shared. Agreement is a consistency check.
export async function auditFeed(stream,hand,result=counters()){
  const rounds=[], maps=new Map()
  let current,lastGames
  const input=createZstdDecompress()
  stream.on('error',error=>input.destroy(error))
  const lines=createInterface({input:stream.pipe(input),crlfDelay:Infinity})
  for await(const line of lines){
    if(!line.trim())continue
    const env=JSON.parse(line)
    if(env.seriesId!==hand.series)throw Error('Series differs across passes')
    const at=Date.parse(env.occurredAt)
    for(const e of env.events){
      const kind=e.type
      if(e.includesFullState && e.seriesState?.games)lastGames=e.seriesState.games
      if(kind==='round-ended-freezetime'){
        const map=e.seriesState.games.at(-1)
        const home=map.teams.find(q=>/cloud9/i.test(q.name))
        if(!home?.players?.length)throw Error('Missing opening roster')
        current={map:map.id,round:map.segments.at(-1).sequenceNumber,start:at,
          us:new Set(home.players.map(p=>p.id)),kills:[],special:[],casts:[]}
      }
      if(!current)continue
      if(kind==='series-!started-game'||kind==='game-!started-round'){current=null;continue}
      if(kind==='game-ended-round'){rounds.push(current);current=null;continue}
      if(kind==='player-used-ability')current.casts.push({id:e.actor.id,at})
      if(kind==='player-killed-player')current.kills.push({k:e.actor.id,v:e.target.id,at})
      if(['player-selfkilled-player','player-selfrevived-player','player-revived-player'].includes(kind))
        current.special.push(at)
    }
  }
  for(const map of lastGames||[])if(map.finished)maps.set(map.id,maps.size+1)
  const observed=new Map(hand.rows.map(row=>[row.game+'/'+row.round,row]))
  if(observed.size!==hand.rows.length)result.disagreements++
  const previous=result.checked
  for(const {map,round,start,us,kills,special,casts} of rounds){
    if(!maps.has(map))continue
    const [a,b,c]=kills
    const sameTeam=k=>us.has(k.k)===us.has(k.v)
    if(!a || sameTeam(a) || special.some(t=>t<=a.at+5000&&(!b||t<=b.at)) ||
        (b&&(sameTeam(b)||b.at<=a.at||c?.at===b.at||b.k===a.v||b.v===a.v))){
      result.excluded++
      continue
    }
    if(!us.has(a.k))continue
    const key=maps.get(map)+'/'+round
    const row=observed.get(key)
    result.checked++
    if(!row){result.disagreements++;continue}
    observed.delete(key)
    const gap=b?b.at-a.at:Infinity
    const utility=casts.some(p=>us.has(p.id)&&p.id!==a.k&&a.at>p.at&&a.at-p.at<=2000)
    const subsequent=gap<=5000&&us.has(b.v)&&b.v!==a.k?
      kills.slice(2).find(d=>d.v===a.k&&!us.has(d.k)&&d.at>b.at&&d.at-a.at<=5000):null
    const after=subsequent?subsequent.at-a.at:null
    if(row.first!==a.at-start || row.ms!==(gap<=5000?gap:null) ||
      row.cast!==utility||row.later!==after)result.disagreements++
    for(const limit of [1,2,3,5]){
      const reply=gap<=1000*limit && us.has(b.v)
      const label=gap>1000*limit?'quiet':!reply?'follow':b.v===a.k?'opener':'teammate'
      if(Swing.classify(row,limit)!==label)result.disagreements++
      if(!reply)continue
      result.totals[limit][Number(a.k!==b.v)]++
      if(limit===3){
        result.answers++
        if(a.k!==b.v){
          result.teammate++
          if(after!==null&&after<=3000)result.deadOpenerLater++
        }
      }
    }
  }
  result.disagreements+=observed.size
  if(result.checked-previous!==hand.rows.length)result.disagreements++
  return result
}

async function audit(folder){
  const result=counters(),seen=new Set()
  const files=fs.readdirSync(folder).filter(n=>/^events_\d+_grid\.jsonl\.zst$/.test(n))
  if(!files.length)throw Error('No matching feeds')
  for(const file of files){
    const full=path.join(folder,file),hand=await readSeries(full)
    if(seen.has(hand.series))throw Error('Duplicate series')
    seen.add(hand.series)
    await auditFeed(fs.createReadStream(full),hand,result)
  }
  console.log(result)
  if(result.disagreements || !result.checked)process.exitCode=1
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2]){console.error('Usage: node lab/audit.mjs FOLDER');process.exitCode=1}
  else audit(process.argv[2]).catch(e=>{console.error(e instanceof SyntaxError?'Cannot parse feed':e.message);process.exitCode=1})
}
