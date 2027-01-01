import {createInterface} from 'node:readline'
import {createZstdDecompress} from 'node:zlib'
import '../docs/logic.js'

function guard(ok,why){if(!ok)throw Error(why)}

// Join winning team to the verified sequence by finished game and round number.
// Retain only the win flag. Check BOTH final map scores, even for excluded rounds.
export async function attachResults(input,hand){
  const decoder=createZstdDecompress()
  input.on('error',err=>decoder.destroy(err))
  const rounds=new Map()
  let final,current
  for await(const line of createInterface({input:input.pipe(decoder),crlfDelay:Infinity})){
    if(!line.trim())continue
    const env=JSON.parse(line)
    guard(env.seriesId===hand.series,'series')
    for(const e of env.events){
      const kind=e.type
      if(e.includesFullState&&e.seriesState?.games)final=e.seriesState.games
      if(kind==='game-!started-round'||kind==='series-!started-game')current=null
      if(kind==='round-ended-freezetime'){
        guard(!current,'round boundary')
        const g=e.seriesState.games.at(-1),seg=g.segments.at(-1)
        current={map:g.id,round:seg.sequenceNumber,id:seg.id}
      }
      if(!current)continue
      if(kind==='team-won-round'){
        guard(!current.winner && e.actor?.id,'winner')
        current.winner=e.actor.id
      }
      if(kind==='game-ended-round'){
        guard(current.winner,'missing decision')
        const g=e.seriesState.games.find(g=>g.id===current.map)
        guard(g?.segments.some(r=>r.id===current.id&&r.sequenceNumber===current.round),'round key')
        if(!rounds.has(g.id))rounds.set(g.id,new Map())
        const table=rounds.get(g.id)
        guard(!table.has(current.round),'duplicate round')
        table.set(current.round,current.winner)
        current=null
      }
    }
  }
  const games=final?.filter(g=>g.finished)
  guard(!current&&games?.length===hand.maps,'finished maps')
  const winners=new Map()
  for(const [i,g] of games.entries()){
    const teams=g.teams, home=teams.filter(t=>/cloud9/i.test(t.name)), table=rounds.get(g.id)
    guard(teams.length===2&&home.length===1&&table?.size,'team identity')
    for(const [r,id] of table){
      guard(teams.some(t=>t.id===id),'unknown winner')
      winners.set((i+1)+'/'+r,id===home[0].id)
    }
    for(const t of teams)guard([...table.values()].filter(id=>id===t.id).length===Number(t.score),'score check')
  }
  guard(winners.size===hand.counts.completed,'round total')
  return hand.rows.map(r=>{
    const key=r.game+'/'+r.round
    guard(winners.has(key),'row join')
    const won=winners.get(key)
    winners.delete(key)
    return {...r,won}
  })
}

function stats(rows){
  const mates=rows.filter(r=>Swing.classify(r,3)==='teammate')
  const openers=rows.filter(r=>Swing.classify(r,3)==='opener')
  return {total:rows.length,opener:openers.length,mate:mates.length,
    fast:mates.filter(r=>r.ms<=1000).length,late:mates.filter(r=>Swing.later(r,3)!==null).length,
    mateWins:mates.filter(r=>r.won).length,openerWins:openers.filter(r=>r.won).length}
}
export function brief(rows){
  guard(rows.every(r=>['attacker','defender'].includes(r.side)&&typeof r.won==='boolean'&&typeof r.cast==='boolean'),'incomplete group')
  const x={all:stats(rows),attack:stats(rows.filter(r=>r.side==='attacker')),
    defense:stats(rows.filter(r=>r.side==='defender')),cast:stats(rows.filter(r=>r.cast)),none:stats(rows.filter(r=>!r.cast))}
  for(const k of Object.keys(x.all)){
    guard(x.attack[k]+x.defense[k]===x.all[k] && x.cast[k]+x.none[k]===x.all[k],'partition')
  }
  return x
}
