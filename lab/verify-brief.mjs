// Authorized, local-only reproduction. Emits no statistics, names, locations or raw errors.
import fs from 'node:fs'
import path from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {readSeries} from './extract.mjs'
import {auditFeed} from './audit.mjs'
import {attachResults,brief} from './outcomes.mjs'
const check=ok=>{if(!ok)throw Error()}
let step='input directory'
try{
  check(process.argv.length===3)
  const dir=fs.realpathSync(process.argv[2])
  const rel=path.relative(process.cwd(),dir)
  check((rel.startsWith('..'+path.sep)||path.isAbsolute(rel))&&!/onedrive|[\\/]temp[\\/]|[\\/]\.git/i.test(dir))
  const source=fs.readFileSync(new URL('../docs/board.js',import.meta.url),'utf8')
  const expected=JSON.parse(source.match(/^const teamReport = (.+)$/m)[1])
  const files=fs.readdirSync(dir).filter(s=>/^events_\d+_grid\.jsonl\.zst$/.test(s))
  step='catalog size'
  check(files.length===expected.series&&files.length>1)
  const ids=new Set(),sets=[]
  let maps=0,rounds=0,excluded=0,opponent=0
  for(const name of files){
    step='series integrity'
    const full=path.join(dir,name)
    check(fs.lstatSync(full).isFile())
    const hand=await readSeries(full)
    check(!ids.has(hand.series)&&name==='events_'+hand.series+'_grid.jsonl.zst')
    ids.add(hand.series)
    maps+=hand.maps
    rounds+=hand.counts.completed
    excluded+=hand.counts.noKill+hand.counts.ambiguous
    opponent+=hand.counts.opponentFirst
    step='roster recount'
    const audit=await auditFeed(fs.createReadStream(full),hand)
    check(audit.checked===hand.rows.length&&audit.disagreements===0)
    step='winner join and final scores'
    sets.push(await attachResults(fs.createReadStream(full),hand))
  }
  step='comparison with team brief'
  const x=brief(sets.flat())
  const lower=g=>g.mate>0&&g.opener>0&&g.mateWins*g.opener<g.openerWins*g.mate
  const result={
    overview:x.all,context:[x.attack,x.defense,x.cast,x.none].map(g=>[g.total,g.opener,g.mate]),
    maps,rounds,series:sets.length,excluded,opponent,stable:lower(x.attack)&&lower(x.defense),
    repeat:sets.every((_,i)=>lower(brief(sets.filter((_,j)=>j!==i).flat()).all))
  }
  check(x.all.total+excluded+opponent===rounds&&isDeepStrictEqual(result,expected))
  console.log('PASS team brief matches completed scores, opening counts, comparisons and sensitivity checks.')
}catch{
  console.error('STOP at '+step+'. Check the pinned catalog and local inputs. Details withheld.')
  process.exitCode=1
}
