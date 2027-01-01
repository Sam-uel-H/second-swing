/** In-memory fixtures. No real event downloads, files, teams or players. */
import { Readable } from 'node:stream'
import { zstdCompressSync } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import { readFeed } from './extract.mjs'

export function envelopes(){
  const output=[]
  const send=(ms,...events)=>output.push({
    seriesId:'123456', sequenceNumber:output.length+1,
    occurredAt:new Date(Date.UTC(2000,0,1)+ms).toISOString(),events
  })
  const team=(name,id,players,score)=>({name,id,score,players:[...players].map(id=>({id}))})
  const teams=[team('Fictional Cloud9 fixture','blue','ABCDE',4),team('Example','red','VWXYZ',3)]
  const game={id:'g',map:{name:'Canyon'},teams,finished:false}
  const player=id=>({id,state:{teamId:'ABCDE'.includes(id)?'blue':'red'}})
  send(0,{type:'grid-started-feed'})
  // Cases include a three-second boundary, follow-up, opponent opener and a tied timestamp.
  const cases=[
    [[0,'AX'],[1600,'YA']],
    [[0,'AX'],[1600,'YB'],[2830,'ZA']],
    [[0,'AX'],[3000,'YA']],
    [[0,'AX'],[3001,'YB']],
    [[0,'AX'],[740,'BY']],
    [[0,'YA'],[1600,'BX']],
    [[0,'AX'],[0,'YA']]
  ]
  cases.forEach((kills,i)=>{
    const base=100000*(i+1)
    const segment={id:'r'+i,sequenceNumber:i+1,teams:[{id:'blue',side:'defender'},{id:'red',side:'attacker'}]}
    const seriesState={games:[{...game,segments:[segment]}]}
    send(base,{type:'round-ended-freezetime',seriesState})
    if(i%2===0)send(base+10000,{type:'player-used-ability',actor:player('B')})
    kills.forEach(([delay,ids])=>send(base+12000+delay,{
      type:'player-killed-player',actor:player(ids[0]),target:player(ids[1]),seriesState
    }))
    send(base+60000,{type:'team-won-round'},{type:'game-ended-round',seriesState})
  })
  send(900000,{type:'tournament-ended-series',includesFullState:true,
    seriesState:{games:[{...game,finished:true}],valid:true,finished:true}})
  return output
}
export function stream(events){
  const text=events.map(v=>JSON.stringify(v)).join('\n')+'\n'
  const buf=zstdCompressSync(Buffer.from(text))
  return Readable.from([buf.subarray(0,7),buf.subarray(7)])
}
export async function sample(){
  const result=await readFeed(stream(envelopes()))
  return {format:'swing-1',synthetic:true,series:1,totals:{...result.counts,maps:result.maps},
    rows:result.rows.map(row=>({...row,ref:result.series,series:1}))}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await sample(),null,2))
