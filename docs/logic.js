// Same window and counters in the CLI, tests and file:// demo.
(function (root) {
  function classify(row, seconds) {
    if (row.ms === null || row.ms > 1000 * seconds) return 'quiet'
    return row.next
  }
  function count(rows, seconds) {
    const c = {opener:0, teammate:0, follow:0, quiet:0, total:rows.length}
    for (const row of rows) c[classify(row, seconds)]++
    c.answers = c.opener + c.teammate
    return c
  }
  const LIMIT = 5000
  function evaluate(round) {
    const [one,two,third] = round.kills
    if (!one) return 'noKill'
    if (!Number.isFinite(one.time) || one.time<round.start || !round.teams.includes(one.by)
        || !round.teams.includes(one.vs) || one.by===one.vs || !one.killer || !one.victim) return 'ambiguous'
    if (round.special.some(t=>t <= Math.min(one.time+LIMIT,two?.time??Infinity))) return 'ambiguous'
    if (two && (!Number.isFinite(two.time) || two.time<=one.time || (third && third.time===two.time)
      || !round.teams.includes(two.by) || !round.teams.includes(two.vs) || two.by===two.vs
      || !two.killer || !two.victim || two.killer===one.victim || two.victim===one.victim)) return 'ambiguous'
    if (one.by!==round.us) return 'opponentFirst'
    const within=two && two.time-one.time<=LIMIT
    const next=!within ? 'quiet' : two.by===round.us ? 'follow' :
      two.victim===one.killer ? 'opener' : 'teammate'
    const sep = within && one.from && two.to ?
      Math.round(Math.hypot(two.to[0]-one.from[0],two.to[1]-one.from[1])/100) : null
    const later = next==='teammate' && round.kills.slice(2).find(k=>
      k.victim===one.killer && k.by===one.vs && k.time>two.time && k.time-one.time<=LIMIT)
    return {
      map:round.map, side:round.side, game:round.game, round:round.number,
      first:one.time-round.start, next, ms:within?two.time-one.time:null,
      distance:next==='teammate'?sep:null, later:later ? later.time-one.time : null,
      // teammate cast activity in last 2s up to first kill, not evidence of coverage.
      cast:round.casts.some(c=>c.by===round.us && c.player!==one.killer &&
        c.time>=one.time-2000 && c.time<one.time)
    }
  }
  // Build the two invented rounds from events, through the extractor's exact evaluator.
  function teachingPair(){
    const kill=(time,killer,victim,by='red',vs='blue')=>({time,killer,victim,by,vs})
    return [false,true].map(other=>{
      const start=0, first=12000,kills=[
        kill(first,'A','X','blue','red'),kill(first+1600,'Y',other?'B':'A')
      ]
      if(other) kills.push(kill(first+2830,'Z','A'))
      const row=evaluate({start,us:'blue',teams:['blue','red'],map:'Ridge',game:1,
        number:other?8:4,side:'defender',special:[],kills,
        casts:other?[]:[{time:first-1300,by:'blue',player:'B'}]})
      return {...row,ref:'Lesson',series:1}
    })
  }
  function later(row,seconds){
    return row.later!=null && row.later<=seconds*1000 ? row.later : null
  }
  function groups(rows,seconds){
    return [true,false].map(flag=>count(rows.filter(r=>r.cast===flag),seconds))
  }
  function comparisonSupport(row,rows,seconds,{sameCast=false}={}){
    const result={total:0,eligible:0,sameContext:0,pick:null}
    const kind=classify(row,seconds)
    if(!['opener','teammate'].includes(kind))return result
    const opposite=kind==='opener'?'teammate':'opener'
    // One pass keeps the evidence and the clip in sync. Map outranks side,
    // followed by reply gap. Strict comparison preserves input order on ties.
    let best=-1,bestGap=Infinity
    for(const candidate of rows){
      if(classify(candidate,seconds)!==opposite)continue
      result.total++
      if(sameCast&&candidate.cast!==row.cast)continue
      result.eligible++
      const score=2*Number(candidate.map===row.map)+Number(candidate.side===row.side)
      if(score===3)result.sameContext++
      const gap=Math.abs(candidate.ms-row.ms)
      if(score>best||(score===best&&gap<bestGap)){
        result.pick=candidate
        best=score
        bestGap=gap
      }
    }
    return result
  }
  function compare(row,rows,seconds,options){
    return comparisonSupport(row,rows,seconds,options).pick
  }
  function widerMatch(row,rows,seconds,options){
    const windows=[1,2,3,5]
    const current=windows.indexOf(seconds)
    if(current<0||!row||!Array.isArray(rows)||!Number.isInteger(row.ms)||row.ms<=0||
      !['opener','teammate'].includes(classify(row,seconds)))return null
    if(comparisonSupport(row,rows,seconds,options).sameContext)return null
    for(const wider of windows.slice(current+1)){
      const support=comparisonSupport(row,rows,wider,options)
      if(support.sameContext)return {seconds:wider,count:support.sameContext}
    }
    return null
  }
  // This counterfactual search is restricted to the same immediate-reply cohort.
  function timeOnly(rows,seconds){
    let second=0, after=0
    for(const r of rows){
      const type=classify(r,seconds)
      if(type==='opener') second++
      if(type==='teammate' && later(r,seconds)!==null) after++
    }
    return {openerDied:second+after,second,later:after}
  }
  // All times use integer milliseconds. Never guess an offset in an edited recording.
  function cues(row,seconds,anchor,duration){
    if(!Number.isSafeInteger(anchor)||!Number.isSafeInteger(duration)||anchor<0||anchor>=duration)return []
    const points=[]
    if(anchor) points.push({id:'before',at:Math.max(0,anchor-2000)})
    points.push({id:'first',at:anchor})
    const type=classify(row,seconds)
    if(['opener','teammate'].includes(type) && anchor+row.ms<duration){
      points.push({id:'second',at:anchor+row.ms})
      const after=later(row,seconds)
      if(type==='teammate'&&after!==null&&anchor+after<duration)points.push({id:'later',at:anchor+after})
    }
    return points
  }
  // Two fictional takes of the same event log. These are observation brackets, not tracking.
  function drillMarks(){
    return [{inside:-500,outside:-300},{inside:500,outside:700}]
  }
  function callCheck(marks,delay,reply){
    const {inside,outside}=marks||{}
    if(![inside,outside,delay,reply].every(Number.isSafeInteger)||
        delay<0||reply<=0||inside< -2000||outside>reply||inside>=outside)return {result:'invalid'}
    if(delay>=reply)return {result:'post'}
    if(delay<inside)return {result:'before',gap:inside-delay}
    if(delay>outside)return {result:'after',gap:delay-outside}
    return {result:'unclear'}
  }
  root.Swing={classify,count,evaluate,teachingPair,later,groups,compare,comparisonSupport,widerMatch,timeOnly,cues,drillMarks,callCheck}
})(globalThis)
