const {spawnSync}=require('node:child_process')
const path=require('node:path')
const fs=require('node:fs')
const root=path.resolve(__dirname,'..')
const scratch=path.join(root,'node_modules','.swing-run')
fs.mkdirSync(scratch,{recursive:true})
let failed=false
function check(label,args){
  const run=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',timeout:90000,
    env:{...process.env,NO_COLOR:'1',TEMP:scratch,TMP:scratch,TMPDIR:scratch}})
  const output=[run.stdout,run.stderr].join('\n')
  const tests=output.match(/# pass (\d+)/)?.[1], total=output.match(/# tests (\d+)/)?.[1]
  const success=run.status===0&&(!args.includes('--test')||Number(total)>0&&tests===total)
  console.log((success?'PASS  ':'FAIL  ')+label+(total?`   ${tests}/${total}`:''))
  if(label.startsWith('Screen'))for(const line of output.split(/\r?\n/)){
    if(/^(Dataset check|Default|Strict|1s):/.test(line))console.log('      '+line)
  }
  if(!success){
    failed=true
    if(/Missing #matchCast/.test(output))console.log('      Missing Match prior cast control')
    for(const hit of output.matchAll(/^not ok \d+ - (.+)$/gm))console.log('      '+hit[1])
    console.log('      Inspect with node '+args.filter(x=>!x.includes('reporter')).join(' '))
  }
}
console.log('SECOND SWING    /    Fictional tests    /    Node '+process.version)
check('Existing checks',['--test','--test-reporter=tap',...['test','review.test','stream.test','film.test','audit.test','call.test'].map(s=>'lab/'+s+'.mjs')])
check('Round winners and boundaries',['--test','--test-reporter=tap','lab/outcomes.test.mjs'])
check('Offline preparation and practice',['--test','--test-reporter=tap','lab/prepare.test.mjs'])
check('Match prior cast',['--test','--test-reporter=tap','lab/match-cast.test.mjs'])
check('Comparison evidence and ranking',['--test','--test-reporter=tap','lab/support.test.mjs'])
check('Wider window suggestion',['--test','--test-reporter=tap','lab/widen.test.mjs'])
check('Screen and video pairing',['lab/ui/match-cast.cjs'])
if(process.argv.includes('--full')){
  check('Coach decisions, 3 reps, priority queue',['lab/ui/coach.cjs'])
  check('Parser reproduction',['lab/check-example.mjs'])
  check('Review, keyboard and layout',['lab/ui/review.cjs'])
  check('Video timing and manual marks',['lab/ui/film.cjs'])
}
process.exitCode=failed?1:0
