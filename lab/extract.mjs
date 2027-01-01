/** Local-only review of completed C9 GC series. Requires Node with zstd support.
 *  Run on a dedicated non-synced folder. No network, player IDs or raw event output.
 */
import fs from 'node:fs'
import path from 'node:path'
import {createInterface} from 'node:readline'
import {createZstdDecompress} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import '../docs/logic.js'

const special = new Set(['player-selfkilled-player','player-revived-player','player-selfrevived-player'])
function point(game, id) {
  const xy=game.teams?.flatMap(t=>t.players||[]).find(p=>p.id===id)?.position
  return Number.isFinite(xy?.x) && Number.isFinite(xy?.y) ? [xy.x,xy.y] : null
}
export const evaluate=globalThis.Swing.evaluate

export function readSeries(file) {
  return readFeed(fs.createReadStream(file))
}

export async function readFeed(stream) {
  const decoder=createZstdDecompress()
  stream.on('error',e=>decoder.destroy(e))
  const lines=createInterface({input:stream.pipe(decoder),crlfDelay:Infinity})
  let round, finalState, sessionCount=0, series, seq=-1, date, discarded=0
  const rounds=[], keys=new Set()
  for await (const line of lines) {
    if (!line.trim()) continue
    const env=JSON.parse(line)
    series ??= env.seriesId
    if (!series || series!==env.seriesId || !Number.isSafeInteger(env.sequenceNumber) ||
        env.sequenceNumber<=seq) throw Error('Mixed or unordered session. Isolate a single valid feed.')
    seq=env.sequenceNumber
    const time=Date.parse(env.occurredAt)
    if (!Number.isFinite(time)) throw Error('Unusable clock')
    for (const e of env.events) {
      const s=e.seriesState, t=e.type
      if(t==='grid-started-feed') {sessionCount++;date=env.occurredAt.slice(0,10)}
      if (e.includesFullState && s?.games) finalState=s
      if (t==='series-!started-game' || t==='game-!started-round') {
        if (round) discarded++
        round=undefined
      }
      if (/-(?:!killed|!revived|!selfkilled|!selfrevived|!ended|!won)-/.test(t))
        throw Error('Correction requires explicit review')
      if (t==='round-ended-freezetime') {
        if(round) throw Error('Missing round end')
        const g=s.games.at(-1), r=g.segments.at(-1)
        const teams=g.teams.map(v=>v.id)
        const home=g.teams.filter(q=>/cloud9/i.test(q.name))
        if(home.length!==1 || teams.length!==2 || !r.id || !g.id) throw Error('Expected one Cloud9 team per map')
        const side=r.teams.find(v=>v.id===home[0].id)?.side
        if (!['attacker','defender'].includes(side)) throw Error('Unknown side')
        round={id:r.id, mapId:g.id,teams,us:home[0].id,side,map:g.map.name,
          number:r.sequenceNumber,start:time,kills:[],casts:[],special:[]}
      }
      if(!round) continue
      if (t==='player-used-ability') round.casts.push({time,player:e.actor.id,by:e.actor.state.teamId})
      if(special.has(t)) round.special.push(time)
      if(t==='player-killed-player') {
        const g=s.games.find(x=>x.id===round.mapId)
        if(!g || !g.segments?.some(r=>r.id===round.id)) throw Error('Kill outside current round')
        if(time<round.start || time<round.kills.at(-1)?.time)
          throw Error('Kill clock moved backwards within a round')
        round.kills.push({time,killer:e.actor.id,victim:e.target.id,
          by:e.actor.state.teamId,vs:e.target.state.teamId,
          from:point(g,e.actor.id),to:point(g,e.target.id)})
      }
      if(t==='team-won-round') round.decided=true
      if(t==='game-ended-round') {
        if(!round.decided || !s.games.some(g=>g.id===round.mapId && g.segments?.some(r=>r.id===round.id)))
          throw Error('Missing round result')
        const key=round.mapId+'/'+round.id
        if(keys.has(key)) throw Error('Duplicate round')
        keys.add(key)
        rounds.push(round)
        round=undefined
      }
    }
  }
  if(sessionCount!==1 || round || !finalState?.finished || !finalState.valid)
    throw Error('Incomplete or invalid series. Review before inclusion.')
  const games=finalState.games.filter(g=>g.finished)
  const counts={completed:0,ambiguous:0,noKill:0,opponentFirst:0,discarded}
  const rows=[]
  for(const r of rounds) {
    r.game=games.findIndex(g=>g.id===r.mapId)+1
    if(!r.game) {counts.discarded++;continue}
    counts.completed++
    const result=evaluate(r)
    if(typeof result==='string') counts[result]++
    else rows.push(result)
  }
  if(!games.length || new Set(games.map(g=>g.id)).size!==games.length)
    throw Error('Missing or duplicate completed map')
  for(const game of games){
    const score=game.teams.reduce((sum,t)=>sum+Number(t.score),0)
    const completed=rounds.filter(r=>r.mapId===game.id).length
    if(!completed || score!==completed)throw Error('Round count differs from final scores')
  }
  return {series,date,counts,rows,maps:games.length}
}

async function run() {
  const dir=fs.realpathSync(process.argv[2])
  const files=fs.readdirSync(dir).filter(f=>/^events_\d+_grid\.jsonl\.zst$/.test(f))
  if (!files.length) throw Error('No matching feeds')
  const sessions=[]
  for (const file of files) sessions.push(await readSeries(path.join(dir,file)))
  if (new Set(sessions.map(x=>x.series)).size!==sessions.length) throw Error('Duplicate series')
  sessions.sort((a,b)=>a.date.localeCompare(b.date) || String(a.series).localeCompare(String(b.series)))
  const rows=sessions.flatMap((s,i)=>s.rows.map(r=>({...r,series:i+1,ref:String(s.series)})))
  const totals={maps:0}
  for(const s of sessions){
    totals.maps+=s.maps
    for(const [k,v] of Object.entries(s.counts))totals[k]=(totals[k]||0)+v
  }
  console.log('Audited',sessions.length,'series',totals)
  const replies=rows.filter(r=>['teammate','opener'].includes(Swing.classify(r,3)))
  const overlaps=replies.filter(r=>Swing.later(r,3)!==null)
  console.log('3s later opener deaths among teammate replies',overlaps.length,
    'of',replies.filter(r=>r.next==='teammate').length)
  const groups={}
  for(const side of ['all','attacker','defender']) {
    const cohort=rows.filter(r=>side==='all'||r.side===side)
    for(const w of [1,2,3,5]) groups[side+' '+w+'s']=Swing.count(cohort,w)
    for(const [label,subset] of [
      ['first six',cohort.filter(r=>r.series<=6)],['remaining',cohort.filter(r=>r.series>6)],
      ['prior cast',cohort.filter(r=>r.cast)],['no prior cast',cohort.filter(r=>!r.cast)]])
      groups[side+' '+label]=Swing.count(subset,3)
  }
  console.table(groups)
  const others=rows.filter(r=>Swing.classify(r,3)==='teammate' && r.distance!==null)
  console.log('Teammate answers with XY distance',others.length,'of which >=20m',others.filter(r=>r.distance>=20).length)
  if (process.argv.includes('--review')) {
    const rel=path.relative(process.cwd(),dir)
    if(!rel || (!rel.startsWith('..'+path.sep) && !path.isAbsolute(rel)) || /onedrive/i.test(dir))
      throw Error('Choose a private folder outside your repo and synced folders')
    const out=path.join(dir,'review.private.json')
    fs.writeFileSync(out,JSON.stringify({format:'swing-1',series:sessions.length,totals,rows}),{flag:'wx'})
    console.log('Review written beside the feeds. Keep this private.')
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  run().catch(e=>{console.error(e instanceof SyntaxError?'Cannot parse feed':e.message);process.exitCode=1})
