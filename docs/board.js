'use strict'
// This fictional set is independent of the two-round teaching exercise.
function example(){
  const rows=[]
  const outcomes=[
    ['o1480','f380','t1740','q','o2200','f1350','t640+1690','o3900','q','f2450','q','o730'],
    ['q','t4600','q','f4550','q','o2710','q','q','q','f3280'],
    ['f1840','t1710','o1250','q','t2700','f1300','o920','q','t2470','f3960','q','q']
  ]
  outcomes.forEach((series,i)=>series.forEach((item,k)=>{
    const [ms,later]=item.slice(1).split('+').map(Number)
    rows.push({
      map:['Ridge','Harbor','Ridge'][i],side:i===0?'defender':'attacker',game:1,
      round:k+1,series:i+1,ref:'Demo '+(i+1),first:12500+(rows.length*6741)%48000,
      ms:ms||null,next:({o:'opener',t:'teammate',f:'follow',q:'quiet'})[item[0]],
      cast:k%3===0,distance:item[0]==='t'?24-k:null,later:later||null
    })
  }))
  return {rows,series:3,synthetic:true}
}

function validate(v) {
  const int=x=>Number.isSafeInteger(x)&&x>=0
  const positive=x=>int(x)&&x>0
  const validRow=r=>
    r && typeof r.map==='string' && r.map.trim() && r.map.length<50 &&
    typeof r.ref==='string' && /^\d{1,24}$/.test(r.ref) &&
    ['attacker','defender'].includes(r.side)&&int(r.first)&&positive(r.game)&&
    positive(r.series)&&r.series<=v.series&&positive(r.round)&&typeof r.cast==='boolean'&&
    (r.distance===null||int(r.distance)) &&
    (r.later===null || (r.next==='teammate'&&int(r.later)&&r.later>r.ms&&r.later<=5000)) &&
    ((r.next==='quiet'&&r.ms===null)||(['opener','teammate','follow'].includes(r.next)&&positive(r.ms)&&r.ms<=5000))
  if(!v||v.format!=='swing-1'||!v.totals||(v.synthetic!==undefined&&typeof v.synthetic!=='boolean')||
     !int(v.series)||!['maps','completed','ambiguous','noKill','opponentFirst'].every(k=>int(v.totals[k]))||
     !Array.isArray(v.rows)||v.rows.length>20000||!v.rows.every(validRow)||
     v.rows.length+v.totals.opponentFirst+v.totals.ambiguous+v.totals.noKill!==v.totals.completed||
     new Set(v.rows.map(r=>[r.ref,r.game,r.round].join('/'))).size!==v.rows.length)
    throw Error('Invalid review')
  return v
}
const $=id=>document.getElementById(id)
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const sec=ms=>(ms/1000).toFixed(ms%10?3:2)+'s'
const sideName=side=>side==='attacker'?'Attack':'Defense'
const num=r=>String(r.round).padStart(2,'0')
const locator=r=>`${esc(r.ref)} · ${esc(r.map)} G${r.game} R${num(r)} · ${sideName(r.side)}`
const percent=(a,b)=>b?Math.round(a*100/b)+'%':'—'
const choices=[
  ['exit','Opener exit','Watch the opener’s path back to cover.'],
  ['angle','Second angle','Check whether a teammate was already committed.'],
  ['video','Need video','Request both perspectives before deciding.']
]
const notes={
  exit:'Run three opening duels. On first blood, A breaks line of sight while a partner covers the exit. Check whether A reached cover before the reply.',
  angle:'Run three paired peeks. On first blood, call “hold”. Check on video whether B could still stop or was already committed.',
  video:'Review both player perspectives from two seconds before first blood to five seconds after. Mark when the second angle was committed and which cover was available.',
  prior:'Before contact, name who swings and who holds. Run three reps. Check whether the call comes before B leaves cover.',
  reject:'No drill assigned. Review the team call and both player views before changing the setup.'
}
const laterAt=(r)=>Swing.later(r,state.window)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let report=example(), imported=false, generation=0
function fresh(mode='home'){
  return {mode,window:3,side:'all',map:'',selected:null,onlyLater:false,sameCast:false,
    blindPair:null,pick:'',decision:'',confirmed:false,saved:'',page:0}
}
let state=fresh()
function start(mode){
  state=fresh(mode)
  draw('title')
}
function question(){
  return `<div class="choice-list">${choices.map(([id,name,desc],i)=>`
    <button data-pick="${id}" aria-pressed="${state.pick===id}">
      <span class="key">0${i+1}</span><span><strong>${name}</strong><small>${desc}</small></span>
    </button>`).join('')}</div>
    <button class="primary" id="reveal" ${!state.pick?'disabled':''}>Reveal both rounds <span>→</span></button>`
}
// This renderer intentionally takes no round objects. Nothing past first blood enters the DOM.
function teamOverview(){
  return `<div class="stage landing">
    <section class="pitch">
      <div class="kicker">VALORANT · Post-match film room</div>
      <h1 id="title" tabindex="-1">First blood.<br><em>Now what?</em></h1>
      <p class="lead">The opener dies within three seconds. Do you review their exit or a teammate’s angle? Test the call on two fictional rounds.</p>
      <button id="try" class="primary">Try blind review <span>→</span></button>
      <button class="textbtn" id="browse">Explore the review desk →</button>
      <p class="practiceLabel">Fictional practice · No login needed</p>
    </section>
    <section class="card finding" aria-labelledby="finding-title">
  <div class="between sourcehead"><span class="eyebrow">Cloud9 Game Changers</span><span class="label">NA Split 2 · 2026</span></div>
  <h2 id="finding-title">Who took the reply?</h2>
  <p class="hint">Official GRID events · 9 series · 21 maps · 442 completed rounds</p>
  <div class="measure"><strong class="warm">40%</strong><p>In <b>20 of 50 quick replies</b>, the opponent killed a teammate of the opener.</p></div>
  <div class="bar" aria-hidden="true"><i style="flex:20"></i><i style="flex:30"></i></div>
  <div class="between legend"><b class="warm">Teammate · 20</b><b class="sky">Opener · 30</b></div>
  <p class="basis">That’s <b>20 of 232 team openings (8.6%)</b>. A quick reply means the opponent scored the very next kill within 3 seconds.</p>
  <div class="firstwatch"><strong>Request both views for 3 rounds</strong>
    <p>Among quick replies, 33 openers died within 3s. Only 30 died second. In the other 3, check whether the teammate had left cover before the hold call. If so, rehearse assigning the angle before contact.</p></div>
  <details><summary>How we counted</summary>
    <p>We checked completed rounds against final scores and counted only clear Cloud9 opening kills. Two passes on the same historical feed agreed on who fell next. Simultaneous or ambiguous starts and rounds without a kill are excluded. Kills can occur in different fights. Film and comms are needed to judge the call.</p>
    <p>Source · <a href="https://github.com/cloud9esports/stl-hackathon-2026-grid-starter" rel="noreferrer">Official hackathon starter</a>. Only team totals are shown. The practice rounds are separate fictional examples.</p>
  </details>
</section>
  </div>`
}
function frozen(){
  return `<div class="stage">
    <section class="pitch">
      <div class="kicker">Freeze frame · First blood</div>
      <h1 id="title" tabindex="-1">What would you check first?</h1>
      <p class="lead">Pick a focus for both rounds. There’s no grade.</p>${question()}
    </section>
    <section class="freeze card" aria-label="Identical opening state in both rounds">
      <div class="between"><b class="eyebrow">BOTH ROUNDS</b><span class="frozen">Ⅱ &nbsp; 0.00s</span></div>
      <div class="score" aria-label="Five versus four"><span>5</span><small>v</small>4</div>
      <div class="rosters">
        ${['ABCDE','XYZVW'].map((ids,i)=>`<div class="squad"><small>${i?'Opponent':'Our side'}</small>
          <div>${[...ids].map(id=>`<span class="player ${id==='X'?'out':id==='A'?'opener':''}">${id}</span>`).join('')}</div></div>`).join('')}
      </div>
      <div class="frozenEvent"><b>A</b> eliminated <s>X</s> &nbsp;·&nbsp; First blood</div>
      <div class="hint">${state.blindPair?'A and X are role labels for this review.':'Fictional pair · Ridge · Defense'}</div>
    </section>
  </div>`
}

function windowSwitch(windows){
  return `<div class="windows"><span class="label">Reply window</span><div class="toggle" role="group" aria-label="Reply window">
    ${windows.map(n=>`<button data-time="${n}" aria-pressed="${state.window===n}">${n}s</button>`).join('')}</div></div>`
}
function axis(){
  const n=state.window
  return `<div class="ticks" aria-hidden="true"><span>0 · First blood</span>${Array.from({length:n},(_,i)=>`<span>+${i+1}s</span>`).join('')}</div>`
}
function flag(r){
  return `<span class="cast ${r.cast?'yes':''}">${r.cast?'Prior teammate cast':'No prior teammate cast'}</span>`
}
function lane(r,lesson){
  const mate=r.next==='teammate', later=laterAt(r)
  const width=x=>x/(state.window*10)
  const title=mate?'Teammate B':'Opener A'
  // Imported reviews contain victim roles only. Never infer killer names.
  const action=lesson?(mate?'Y killed B':'Y killed A'):(mate?'B fell':'A fell')
  return `<article class="lane ${mate?'mate':'direct'}">
    <div class="between idrow">
      <div><span class="rid">${lesson?'R'+num(r):locator(r)}</span>
      <strong>${title} fell second</strong></div>${flag(r)}
    </div>
    <div class="rail" aria-hidden="true" style="--step:${100/state.window}%;--end:${width(r.ms)}%;--time:${r.ms}ms">
      <i class="start"></i><i class="travel"></i><i class="death">×</i>
      ${later?`<i class="late" style="--end:${width(later)}%;--time:${later}ms">×</i>`:''}
    </div>
    <div class="events">
      <span class="first">${lesson?'A killed X':`First blood ${sec(r.first)}`} <b>5v4</b></span>
      <span class="second" style="--time:${r.ms}ms"><strong>+${sec(r.ms)}</strong> ${action} <b>4v4</b></span>
      ${later?`<span class="also" style="--time:${later}ms"><strong>+${sec(later)}</strong> ${lesson?'Z killed A':'A fell later'}</span>`:''}
    </div>
  </article>`
}

function decision(){
  const selection=state.decision
  const initial=choices.find(v=>v[0]===state.pick)
  return `<aside class="card decision">
    <div class="kicker">Practice note</div>
    <h2>${selection==='reject'?'Hold the drill':selection==='video'?'Check the footage':selection==='prior'?'Call before contact':'Choose a rehearsal'}</h2>
    <p class="hint">${initial?`First choice · ${initial[1]}. Keep it or change it.`:'Choose a focus, or skip the suggested drill.'}</p>
    <div class="pills">${[...choices,['reject','Skip drill'],...(selection==='prior'?[['prior','Call earlier']]:[])].map(([id,name])=>`<button data-action="${id}" aria-pressed="${id===selection}">${name}</button>`).join('')}</div>
    ${selection?`<p id="note">${notes[selection]}</p>
      <div class="actions"><button id="keep" aria-pressed="${state.confirmed}">${state.confirmed?'✓ Kept':'Keep note'}</button>
      <button id="copy" class="primary">Copy note</button></div><div id="copied" role="status">${state.confirmed?'Kept on the desk until you change filters or reset.':''}</div>`:
      '<p class="empty">Select the exit, the second angle or a footage check to draft a note.</p>'}
  </aside>`
}
function timing(pair,lesson){
  const [a,b]=pair
  const close=b?`${a.map===b.map?'Same map':'Different maps'} · ${a.side===b.side?'same side':'different sides'} · ${a.ms===b.ms?'identical reply time':Math.abs(a.ms-b.ms)+' ms apart'}${!lesson?' · '+(a.cast===b.cast?'same prior cast flag':'prior cast differs'):''}`:'No contrasting reply here. Try another map, side or window.'
  return `<div class="card timing">
    <div class="between timingHead"><div><h2>From first blood</h2><p class="hint">${close}</p></div>
      <button id="replay">${reduced.matches?'Step through':'▶ &nbsp; Replay'}</button></div>
    <div id="lanes">${axis()}${pair.map(r=>lane(r,lesson)).join('')}</div>
    <div class="hint footline between"><span>${lesson?'<strong>Could B still stop?</strong> See both takes at the same instant.':'Prior cast · another teammate cast in the 2s before first blood.'}</span>
      <div class="actions">${lesson?'<button id="illustration" data-film="1" aria-haspopup="dialog">▶ &nbsp; Test the hold call</button>':
        pair.map((r,i)=>`<button data-film="${i}" aria-label="Check video for ${locator(r)}">${pair.length>1?(i?'Lower':'Upper')+' · ':''}R${num(r)} video</button>`).join('')}</div></div>
  </div>`
}
function review(){
  const lesson=!state.blindPair
  const pair=lesson?Swing.teachingPair():state.blindPair
  const n=state.window
  const both=pair.every(r=>r.next==='opener'||laterAt(r))
  const sameTime=pair[0].ms===pair[1].ms
  const text=both?`Filter by “A died within ${n}s” and both rounds match. A died second in only one.`:
    `Only one opener death falls inside ${n}s. The second victims are still A and B.`
  return `<section class="heading between">
    <div><div class="eyebrow">${lesson?'Fictional example · Ridge · Defense':'Selected comparison · Role labels'}</div>
      <h1 id="title" tabindex="-1">${sameTime?'Same 4v4. Different second victim.':'Two replies. Different second victims.'}</h1>
      <p class="lead" id="lessonText">${lesson?
          `Opener died within ${n}s <strong>${both?2:1} of 2</strong> <span>Opener died second <strong>1 of 2</strong></span>`:text}</p>
    </div>${lesson?windowSwitch([2,3,5]):''}</section>
    <section class="reviewGrid">${timing(pair,lesson)}${decision()}</section>
    <div class="between after"><button class="textbtn" id="again">↻ &nbsp; Start blind review again</button>
      <button id="toDesk">${lesson?'Find similar rounds':'Return to review desk'} →</button></div>`
}

function cohort(){
  return report.rows.filter(r=>(state.side==='all'||state.side===r.side)&&(!state.map||state.map===r.map))
}
function replyRows(data){
  return data.filter(r=>['opener','teammate'].includes(Swing.classify(r,state.window)))
}
const pageSize=10
function queue(data){
  const replies=replyRows(data)
  const late=replies.filter(laterAt)
  const shown=state.onlyLater?late:replies
  const visible=shown.slice(state.page*pageSize,(state.page+1)*pageSize)
  return `<section class="card queue">
    <div class="between"><h2>Review queue <small>${shown.length}</small></h2>
      <button id="onlyLater" aria-pressed="${state.onlyLater}">Teammate first, opener later · ${late.length}</button></div>
    <p class="hint">First blood is measured from barrier drop. Reply times start at first blood. Use the game and round to find the footage.</p>
    ${!shown.length?`<div class="empty">${state.onlyLater?'No later opener deaths here. Clear the queue filter.':'No immediate replies. Widen the window or reset the filters.'}</div>`:
      `<div class="table"><table>
        <thead><tr><th>Round</th><th>First blood</th><th>Reply</th><th>Second victim</th><th>Opener later</th><th>Prior cast</th><th>Review</th></tr></thead>
        <tbody>${visible.map((r,i)=>`<tr class="${r===state.selected?'marked':''}">
          <td>${locator(r)}</td><td>${sec(r.first)}</td><td>+${sec(r.ms)}</td>
          <td class="${r.next==='teammate'?'warm':'sky'}">${r.next==='teammate'?'Teammate':'Opener'}</td>
          <td>${laterAt(r)?'+'+sec(laterAt(r)):'—'}</td><td>${r.cast?'Yes':'No'}</td>
          <td><button data-row="${i+state.page*pageSize}" aria-label="Review ${locator(r)}">Compare</button></td></tr>`).join('')}</tbody>
      </table></div>`}
    ${shown.length>pageSize?`<div class="between pages"><button id="prev" ${state.page?'':'disabled'}>← Previous</button>Page ${state.page+1} of ${Math.ceil(shown.length/pageSize)}<button id="next" ${(state.page+1)*pageSize>=shown.length?'disabled':''}>Next →</button></div>`:''}
  </section>`
}
function priority(c,lookup,n){
  if(!imported)return ''
  let heading='No immediate replies',action='Try another window or broaden the filters.'
  if(c.answers){
    action='Choose All replies to inspect an individual exchange.'
    if(lookup.later){
      heading=`Watch first · ${lookup.later} of ${lookup.openerDied} cases`
      action=`The opener died by ${n}s, but a teammate fell first. Choose <b>Review later deaths</b>. Check that teammate’s last frame in cover. If they were already exposed when the hold call came, assign the angle before contact and rehearse it.`
    }else if(!lookup.openerDied){
      heading='No opener deaths among these replies'
    }else{
      heading='Every opener who died in this window fell second'
    }
  }
  return `<aside id="priority"><h3>${heading}</h3><p>${action}</p>
    ${c.total?`<p>Across this view, a teammate took the reply in ${c.teammate} of ${c.total} openings (${(100*c.teammate/c.total).toFixed(1)}%).</p>`:''}</aside>`
}
function context(data,c,lookup){
  const groups=Swing.groups(data,state.window)
  return `<section class="card context">
    <div class="between"><h2>Utility before first blood</h2><span class="label">−2s to 0s</span></div>
    <p class="hint">Did another teammate cast an ability in the preceding two seconds?</p>
    <div class="cohorts">${groups.map((g,i)=>`<div class="cohort"><div class="between">
      <strong>${i?'Without a prior cast':'With a prior cast'}</strong>
      <small>${!g.total?'No openings':!g.answers?'No replies':g.answers<10?'Small sample':g.answers+' replies'}</small></div>
      <p>${g.total?`${g.answers}/${g.total} openings drew a reply`:'No rounds in this group'}</p>
      <div class="tokens">${g.answers?`<span class="sky">Opener ${g.opener}/${g.answers}</span><span class="warm">Teammate ${g.teammate}/${g.answers}</span>`:'No reply split available'}</div></div>`).join('')}</div>
    <p class="hint">Victim counts use replies only. Check whether utility covered the exit. Cast timing alone cannot establish effect.</p>
      ${priority(c,lookup,state.window)}
  </section>`
}
function desk(){
  const data=cohort(), n=state.window
  const c=Swing.count(data,n)
  const lookup=Swing.timeOnly(data,n)
  const maps=[...new Set(report.rows.map(r=>r.map))].sort()
  const t=report.totals
  return `<section class="between heading">
    <div><div class="eyebrow">${report.synthetic?'Fictional round log':'Private team review'}</div>
      <h1 id="title" tabindex="-1">Who died second?</h1>
      <p id="scope" class="lead">${c.total} opening kills · ${c.answers} immediate replies within ${n}s</p></div>
    <div class="controls">
      <label>Side<select id="side">${[['all','Both sides'],['attacker','Attack'],['defender','Defense']].map(([s,name])=>`<option value="${s}" ${state.side===s?'selected':''}>${name}</option>`).join('')}</select></label>
      <label>Map<select id="map"><option value="">All maps</option>${maps.map(m=>`<option ${m===state.map?'selected':''} value="${esc(m)}">${esc(m)}</option>`).join('')}</select></label>
      ${windowSwitch([1,2,3,5])}
    </div></section>
    <div class="summaryGrid">
    <article class="card summary">
      <div class="eyebrow">5v4 → 4v4</div>
      <div class="headline"><strong>${percent(c.teammate,c.answers)}</strong>
      <p>${c.answers?`In <b>${c.teammate} of ${c.answers} replies</b>, a different teammate fell second.`:'No replies. Broaden the filters to compare rounds.'}</p></div>
      <div class="bar"><i style="width:${c.answers?c.teammate/c.answers*100:0}%"></i><i style="width:${c.answers?c.opener/c.answers*100:0}%"></i></div>
      <div class="between"><span class="warm">Teammate · ${c.teammate}</span><span class="sky">Opener · ${c.opener}</span></div>
      <p class="hint">${c.follow} friendly follow-ups · ${c.quiet} without a second kill inside ${n}s.</p>
      <div class="callout">
        <div class="label">Among these replies</div>
        <div class="clockCheck"><span>Opener died by ${n}s <strong>${lookup.openerDied}</strong></span>
          <span>Opener died second <strong>${lookup.second}</strong></span></div>
        <p>${c.teammate?`In <b>${lookup.later} of ${c.teammate}</b> teammate deaths, the opener also fell within ${n}s.`:'No teammate-first replies in this view.'}</p>
      </div>
      <div class="actions"><button id="highlight" class="primary" ${lookup.later?'':'disabled'}>Review later deaths</button>
      <button id="shuffle" ${c.opener&&c.teammate?'':'disabled'}>Blind pair</button>
      <button id="jump" class="textbtn" ${c.answers?'':'disabled'}>All replies</button></div>
    </article>
    ${context(data,c,lookup)}</div>
    ${state.saved?`<div id="saved" class="between card"><div><h2>Kept note</h2><p>${notes[state.saved]}</p></div><button id="discard">Discard</button></div>`:''}
    ${queue(data)}
    <p class="hint sourceinfo">${t?`Whole file · ${t.completed} completed rounds across ${t.maps} maps and ${report.series} series. ${t.ambiguous} ambiguous, ${t.noKill} without kills, ${t.opponentFirst} opponent openings.`:
      'These fictional rounds are independent of the teaching pair. Open a local review to inspect your own compatible file.'}</p>`
}
function selectedPair(){
  const focus=state.selected
  const contrast=Swing.compare(focus,cohort(),state.window,{sameCast:state.sameCast})
  return contrast?[focus,contrast]:[focus]
}
function detail(){
  const pair=selectedPair()
  const [focus,contrast]=pair
  const nearest=state.sameCast?Swing.compare(focus,cohort(),state.window):contrast
  const gap=r=>Math.abs(r.ms-focus.ms)
  const changed=contrast&&nearest!==contrast
  const summary=!nearest?'Only one reply type is available in these filters.':
    !contrast?'No match with the same cast flag. Turn off matching to see the closest round.':
    changed?`Matching the prior cast changes the gap from <b>${gap(nearest)} ms</b> to <b>${gap(contrast)} ms</b>.`:
    state.sameCast?'The closest reply already matches the prior cast flag.':
    'Closest contrasting reply by map, side, then delay.'
  return `<div class="heading between"><div><div class="eyebrow">Selected round first · ${state.window}s window</div>
    <h1 id="title" tabindex="-1">${contrast?'Compare the replies':'Single round review'}</h1>
    <p class="lead" id="pairSummary" role="status">${summary}</p></div>
    <div class="actions">
    <button id="matchCast" aria-pressed="${state.sameCast}" aria-describedby="pairSummary"><span aria-hidden="true">${state.sameCast?'✓':' '}</span>Match prior cast</button>
    ${contrast?'<button class="primary" id="mask">Run blind review</button>':''}<button id="back">← Queue</button></div></div>
    <section class="reviewGrid">${timing(pair,false)}${decision()}</section>
    <p class="hint sourceinfo">A and B are local roles for each round. Start the video at barrier drop and seek to the first-kill time. Verify both angles before assigning a drill.</p>`
}
function draw(focus,scroll=false){
  $('error').textContent=''
  const {mode}=state
  const localMode=mode==='desk'||mode==='detail'||state.blindPair
  $('badge').textContent=mode==='home'?'Team finding':!localMode||!imported?'Fictional demo':report.synthetic?'Synthetic file':'Private file'
  $('clear').hidden=!imported
  $('desk').setAttribute('aria-current',localMode?'page':'false')
  $('lesson').setAttribute('aria-current',localMode?'false':'page')
  document.querySelector('footer details').open=false
  $('view').innerHTML=mode==='home'?teamOverview():mode==='blind'?frozen():mode==='review'?review():mode==='desk'?desk():detail()
  if(focus) $(focus)?.focus({preventScroll:true})
  if(scroll||focus==='title')window.scrollTo(0,0)
}
function resetFilters(){
  Object.assign(state,{selected:null,page:0,onlyLater:false,sameCast:false,pick:'',decision:'',confirmed:false,blindPair:null,saved:''})
}
function goQueue(){
  Object.assign(state,{mode:'desk',blindPair:null,pick:'',decision:'',confirmed:false})
  draw()
  const target=document.querySelector('.marked button')||$('onlyLater')
  target.focus({preventScroll:true})
  target.scrollIntoView({block:'center'})
}
function chooseFocus(value){
  if(state.confirmed && state.decision!==value)state.saved=''
  state.decision=value
  state.confirmed=state.saved===value
  document.querySelector('.decision').outerHTML=decision()
  document.querySelector(`[data-action="${value}"]`).focus({preventScroll:true})
}

async function copyNote(){
  // Only authored drill text can reach the clipboard. No report data or identifiers.
  const note=notes[state.decision]
  const box=$('copied')
  if(!box||!note)return
  try{
    await navigator.clipboard.writeText(note)
    box.textContent='Note copied'
  }catch{
    if(!box.isConnected)return
    box.innerHTML='<label>Copy this note manually<textarea readonly></textarea></label>'
    const area=box.querySelector('textarea')
    area.value=note
    area.select()
  }
}
function replay(){
  const lanes=$('lanes')
  if(reduced.matches){
    const hidden=lanes.classList.toggle('step')
    $('replay').textContent=hidden?'Show replies':'Step through'
    return
  }
  lanes.classList.remove('playing')
  void lanes.offsetWidth
  lanes.classList.add('playing')
}
$('view').addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b || b.disabled)return
  const d=b.dataset
  if(d.film!==undefined){
    const lesson=state.mode==='review'&&!state.blindPair
    const pair=lesson?Swing.teachingPair():state.blindPair||selectedPair()
    const row=pair[Number(d.film)]
    checkFilm({row,seconds:state.window,lesson,description:`${row.ref} · ${row.map} G${row.game} R${num(row)} · ${sideName(row.side)}`,
      onChoose:value=>{
        chooseFocus(value)
        document.querySelector('.decision').scrollIntoView({block:'nearest'})
      }})
    return
  }
  if(d.time){
    state.window=Number(d.time)
    resetFilters()
    draw()
    document.querySelector(`[data-time="${d.time}"]`).focus({preventScroll:true})
    return
  }
  if(d.pick){
    state.pick=d.pick
    for(const btn of document.querySelectorAll('[data-pick]'))btn.setAttribute('aria-pressed',String(btn===b))
    $('reveal').disabled=false
    return
  }
  if(d.action)return chooseFocus(d.action)
  if(d.row){
    const rows=replyRows(cohort())
    state.selected=(state.onlyLater?rows.filter(laterAt):rows)[Number(d.row)]
    Object.assign(state,{mode:'detail',sameCast:false,decision:'',pick:'',confirmed:false})
    draw('title')
    return
  }
  switch(b.id){
    case 'try':return start('blind')
    case 'browse':return start('desk')
    case 'reveal':
      Object.assign(state,{mode:'review',decision:state.pick,confirmed:false})
      return draw('title')
    case 'matchCast':
      Object.assign(state,{sameCast:!state.sameCast,pick:'',decision:'',confirmed:false,saved:'',blindPair:null})
      draw('matchCast')
      $('matchCast').scrollIntoView({block:'nearest'})
      return
    case 'back':return goQueue()
    case 'shuffle':{
      const candidates=replyRows(cohort())
      state.sameCast=false
      state.selected=candidates[Math.floor(Math.random()*candidates.length)]
      state.page=Math.floor(candidates.indexOf(state.selected)/pageSize)
      state.onlyLater=false
    }
    // fall through
    case 'mask':{
      const pair=selectedPair()
      if(pair.length!==2)return goQueue()
      if(Math.random()<.5)pair.reverse()
      state.blindPair=pair
    }
    // fall through
    case 'again':
      Object.assign(state,{mode:'blind',pick:'',decision:'',confirmed:false})
      return draw('title')
    case 'toDesk':return state.blindPair?goQueue():openDesk()
    case 'copy':return copyNote()
    case 'keep':
      state.confirmed=true
      state.saved=state.decision
      $('copied').textContent='Kept on the desk until you change filters or reset.'
      b.textContent='✓ Kept'
      b.setAttribute('aria-pressed','true')
      return
    case 'discard':
      state.saved=''
      return draw('title')
    case 'replay':return replay()
    case 'highlight':
      state.selected=replyRows(cohort()).find(laterAt)
      state.sameCast=false
      state.mode='detail'
      state.onlyLater=true
      state.page=0
      return draw('title')
    case 'jump':
    case 'onlyLater':
      state.onlyLater=b.id==='onlyLater'&&!state.onlyLater
      state.page=0
      state.selected=null
      return goQueue()
    case 'prev':case 'next':
      state.page+=b.id==='next'?1:-1
      state.selected=null
      return goQueue()
  }
})
$('view').addEventListener('change',e=>{
  const id=e.target.id
  if(id==='map'||id==='side'){
    state[id]=e.target.value
    resetFilters()
    draw(id)
  }
})
$('home').onclick=()=>start('home')
$('lesson').onclick=()=>start('blind')
function openDesk(){
  const keep=state.saved
  if(!state.blindPair&&state.mode!=='detail'&&state.mode!=='desk')state=fresh()
  Object.assign(state,{mode:'desk',saved:keep,pick:'',decision:'',confirmed:false,blindPair:null})
  draw('title')
}
$('desk').onclick=openDesk
$('load').onclick=()=>$('file').click()
$('clear').onclick=()=>{
  generation++
  report=example()
  imported=false
  start('home')
}
$('file').onchange=async()=>{
  const f=$('file').files[0]
  if(!f)return
  const request=++generation
  $('file').value=''
  try{
    if(f.size>6000000)throw Error()
    const next=validate(JSON.parse(await f.text()))
    if(request!==generation)return
    report=next
    imported=true
    start('desk')
  }catch{
    if(request===generation)$('error').textContent='Cannot open this file. Select an unmodified swing-1 review JSON. The current source is unchanged.'
  }
}
draw()
