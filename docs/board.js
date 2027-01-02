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
  separate:'Review the fights independently. Mark the sightline and opponent in each view. No shared hold call assigned.',
  reject:'No drill assigned. Review the team call and both player views before changing the setup.'
}
const laterAt=(r)=>Swing.later(r,state.window)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let report=example(), imported=false, generation=0
function fresh(mode='home'){
  return {mode,observed:'',reps:[],keptScore:'',window:3,side:'all',map:'',selected:null,onlyLater:false,sameCast:false,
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
// A single aggregate report, isolated from practice rounds and local files.
// Arrays contain eligible openings, opener losses, teammate losses, in that order.
const teamReport = {"overview":{"total":232,"opener":30,"mate":20,"fast":11,"late":3,"mateWins":7,"openerWins":21},"context":[[104,9,10],[128,21,10],[90,11,11],[142,19,9]],"series":9,"maps":21,"rounds":442,"excluded":5,"opponent":205,"stable":true,"repeat":true}
const rate=(a,b)=>b?Number((100*a/b).toFixed(1))+'%':'—'
const promptList=[
  ['Timing','How fast did the teammate fall?','Start the review before first blood. If the player was already exposed, try calling who holds before the first peek.'],
  ['Side','Which side needs a closer look?','Check entry spacing on attack and the second peek on defense. Compare the same map and buy before changing a setup.'],
  ['Utility','How do rounds with a prior cast compare?','A teammate used an ability in the 2s before first blood. Did it cover the second angle? Check placement on film before judging the cast.'],
  ['Result','How often did Cloud9 win the round?','Use this to pick clips. Map and buy may also explain the gap.']
]
function breakdown(index,perReply=false){
  const {overview:o,context:c}=teamReport
  const [,question,tip]=promptList[index]
  const byGroup=index===1||index===2
  const labels=index===1?['Attack','Defense']:['Prior cast','No prior cast']
  const pairs=byGroup?c.slice(index===1?0:2,index===1?2:4).map(([total,a,b],i)=>[labels[i],b,perReply?a+b:total]):
    index===0?[['Within 1s',o.fast,o.mate],['After 1s to 3s',o.mate-o.fast,o.mate]]:
    [['Teammate fell',o.mateWins,o.mate],['Opener fell',o.openerWins,o.opener]]
  const metric=byGroup?'Teammate deaths per '+(perReply?'quick reply':'team opening'):index===0?'Share of teammate deaths in quick replies':'Round wins after a quick reply'
  const check=index===3&&teamReport.stable?'On attack and defense, Cloud9 won less often when the teammate fell. ':index===1&&c[0][2]===c[1][2]?'The same number fell on each side. Switch the denominator to see why the rates differ. ':''
  return `<h3>${question}</h3>
  <div class="bbMetric">${metric}</div>
  ${pairs.map(([label,count,total],i)=>`<div class="bbPair">
    <div><span>${label}</span><span>${total?count+' / '+total:'No sample'}</span><b>${rate(count,total)}</b></div>
    <div class="bbRail" aria-hidden="true"><i style="width:${total?count*100/total:0}%"></i></div></div>`).join('')}
  ${byGroup?`<div class="bbBase" role="group" aria-label="Denominator">
    ${['All openings','Quick replies'].map((x,i)=>`<button data-base="${i}" aria-pressed="${Boolean(i)===perReply}">${x}</button>`).join('')}</div>`:''}
  <p class="bbTip">${pairs.some(p=>p[2]<10)?'<b>Small sample. </b>':''}${check}${tip}</p>`
}
function teamOverview(){
 const o=teamReport.overview, n=o.mate+o.opener
 return `<div class="brief">
  <section class="bbTop">
    <div><div class="bbMeta"><span>Cloud9 Game Changers</span> <i></i> NA Split 2 · 2026</div>
    <h1 id="title" tabindex="-1">First blood. <em>Who falls next?</em></h1>
    <p class="bbLead">Cloud9 opened ${o.total} rounds with a kill. Opponents got the next kill within 3 seconds in ${n}.</p></div>
    <div class="bbCta"><button id="watchBoth" class="primary" aria-haspopup="dialog"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path fill="currentColor" d="M4 2L16 9 4 16Z"/></svg> Compare both views</button><small>7 s illustration · fictional footage</small></div>
  </section>
  <div class="bbGrid">
    <section class="bbStat" aria-label="Who fell second">
     <div class="bbHead"><span class="bbTag">Opening exchanges</span><span class="bbTime">0–3 s</span></div>
     <div class="bbHero"><strong>${rate(o.mate,n)}</strong><p>In <b>${o.mate} of ${n} quick replies</b>, a teammate was the next victim.</p></div>
     <div class="bbTicks" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${i<o.mate?'other':'first'}"></i>`).join('')}</div>
     <div class="bbLegend"><span class="warm">Teammate <b>${o.mate}</b></span><span class="sky">Opener <b>${o.opener}</b></span></div>
     <p class="bbSmall">Each mark is one reply, grouped by victim. Across all team openings, a teammate fell to a quick reply in <b>${o.mate}/${o.total} (${rate(o.mate,o.total)})</b>.</p>
     <div class="bbSource"><span>Official GRID events</span><span>${teamReport.series} series · ${teamReport.maps} maps · ${teamReport.rounds} rounds</span></div>
    </section>
    <section class="bbCompare" aria-label="Explore team comparisons">
     <div class="bbTabs" role="group" aria-label="Compare by">${[3,0,1,2].map(i=>`<button data-breakdown="${i}" aria-pressed="${i===3}" aria-controls="bbContent">${promptList[i][0]}</button>`).join('')}</div>
     <div id="bbContent" aria-live="polite" aria-atomic="true">${breakdown(3)}</div>
    </section>
  </div>
  <section class="bbPlan">
    <div class="bbLeadMark" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="22" height="18" rx="4"/><path d="M12 10l6 4-6 4z" fill="currentColor"/></svg></div>
    <div><div class="bbTag">First footage request</div><h2>Review both angles in ${o.late} rounds</h2>
    <p>In ${o.late} of ${o.opener+o.late} quick replies where the opener died within 3s, a teammate fell first. Were they in the same fight? Check both views and comms from 2s before the kill.</p></div>
    <button id="planToggle" aria-expanded="false" aria-controls="bbDrill">Plan a drill <span>+</span></button>
    <div id="bbDrill" hidden><div class="bbSteps">
      <div><strong>01 &nbsp; Sync both views</strong><p>Check for a shared fight. Review separate fights independently. Missing footage? Request both perspectives and comms.</p></div>
      <div><strong>02 &nbsp; Choose the cue</strong><p>Already out? Assign the second angle before contact. Still covered? Check whether there was time to stop. Missing comms or unclear timing? Request another view.</p></div>
      <div><strong>03 &nbsp; Run three reps</strong><p>Keep the setup fixed. Call who swings and who holds. Count how often the second player stays covered until the agreed cue.</p></div>
    </div><div class="bbDrillTools"><button id="bbCopy">Copy practice note</button><span id="bbCopied" role="status"></span><button id="browse" class="textbtn">${imported?'View loaded file':'Open fictional review desk'} →</button></div></div>
  </section>
  <div class="quickTools">
    <button id="try">Try blind review <span>→</span></button>
    <button id="exampleLoad" ${imported?'hidden':''}>Load practice file</button>
    ${imported?`<button id="openPriority" class="primary">View ${report.synthetic?'practice':'local'} queue · ${Swing.timeOnly(report.rows,3).later} priority</button>`:''}
    <button id="importHelp" aria-expanded="false" aria-controls="localHow">Using your own files?</button>
  </div>
  <div id="localHow" hidden>
   <p>Open a trusted offline copy. Run <code>node lab/prepare.mjs</code> with Node 26 in the project folder. Choose your authorized folder of supported event files, then open <b>review.private.json</b> using Open local review. Verify each cue against your own video.</p>
   <p>Only the desk uses your file. The historical summary stays fixed. The practice file contains seven invented rounds.</p>
  </div>
  <details class="bbMethod"><summary>Method, sample and limitations</summary>
    <ol class="process"><li><b>01 · Read events</b>Group by series, game and round.</li><li><b>02 · Check identities</b>Recount using the starting roster.</li><li><b>03 · Verify results</b>Match each map’s two final scores.</li><li><b>04 · Choose footage</b>Find the second victim, then check the film.</li></ol>
    <p>We analyzed all ${teamReport.series} Cloud9 series in the NA Game Changers Split 2 sample from the <a href="https://github.com/cloud9esports/stl-hackathon-2026-grid-starter" rel="noreferrer">official hackathon starter</a>. We counted ${teamReport.rounds} completed rounds, excluded ${teamReport.excluded} with unclear order or no kill and set aside ${teamReport.opponent} opponent openings. A quick reply means the enemy scored the very next kill within 3,000 ms, including the endpoint. A kill at exactly 1,000 ms is in the first timing group.</p>
    <p>Two counts on the same feed agree on the victim split. Winner events reconcile to both final scores on all ${teamReport.maps} maps. ${teamReport.repeat?`When we left out each series in turn, Cloud9’s win rate was lower after a teammate fell than after the opener fell in all ${teamReport.series} recalculations. These samples overlap. `:''}Side and utility each split the full sample separately. The groups are observational and may differ by economy, map or opposition. Events can be unrelated fights. Only film and communications can establish what a call could change.</p>
    <p>The team summary is historical. The blind exercise, practice videos and default review desk are fictional. You can open a separate authorized local review in the desk. Local imports never change this summary.</p>
  </details>
 </div>`
}
function handleBrief(b){
 if(!b.closest('.brief'))return false
 if(b.dataset.breakdown!==undefined||b.dataset.base!==undefined){
   const changing=b.dataset.breakdown!==undefined
   if(changing)for(const button of document.querySelectorAll('[data-breakdown]'))button.setAttribute('aria-pressed',String(b===button))
   const selected=document.querySelector('[data-breakdown][aria-pressed=true]')
   $('bbContent').innerHTML=breakdown(Number(selected.dataset.breakdown),b.dataset.base==='1')
   if(!changing)document.querySelector('[data-base][aria-pressed=true]').focus({preventScroll:true})
   return true
 }
 if(b.id==='watchBoth'){
   start('review')
   $('illustration').click()
   return true
 }
 if(b.id==='importHelp'){
   const panel=$('localHow')
   panel.hidden=!panel.hidden
   b.setAttribute('aria-expanded',String(!panel.hidden))
   if(!panel.hidden)panel.scrollIntoView({block:'nearest'})
   return true
 }
 if(b.id==='exampleLoad'){
   if(!imported){
     generation++
     report=validate(practiceFile())
     imported=true
     start('desk')
   }
   return true
 }
 if(b.id==='openPriority'&&imported){
   state=fresh('desk')
   state.onlyLater=true
   goQueue()
   return true
 }
 if(b.id==='planToggle'){
    const panel=$('bbDrill')
    panel.hidden=!panel.hidden
    b.setAttribute('aria-expanded',String(!panel.hidden))
    b.innerHTML=panel.hidden?'Plan a drill <span>+</span>':'Close plan <span>−</span>'
    if(!panel.hidden)panel.scrollIntoView({block:'nearest'})
    return true
 }
 if(b.id==='bbCopy'){
    const box=$('bbCopied')
    const note='Review both views from two seconds before first blood. If these were separate fights, review independently and skip the paired drill. Compare the last covered frame with the hold call. If already exposed, assign the second angle before contact. If unclear, get both views and comms. Run three reps with the same setup. Holds until the agreed cue ___ / 3. Next adjustment ___.'
    ;(async()=>{try{await navigator.clipboard.writeText(note);box.textContent='Practice note copied'}
      catch{if(!box.isConnected)return;box.innerHTML='<label>Copy manually<textarea readonly></textarea></label>';const area=box.querySelector('textarea');area.value=note;area.select()}})()
    return true
 }
 return false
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
  const locked=state.observed==='separate'||state.observed==='video'
  const canPractice=['prior','angle'].includes(selection)&&!locked
  return `<aside class="card decision">
    <div class="kicker">Practice note</div>
    <h2>${selection==='separate'?'Separate fights':selection==='reject'?'Hold the drill':selection==='video'?'Check the footage':selection==='prior'?'Call before contact':'Choose a rehearsal'}</h2>
    <p class="hint">${locked?'Reopen the video to change your observation.':state.observed?'Same engagement · check the cue against the exit.':initial?`First choice · ${initial[1]}. Keep it or change it.`:'Choose a focus, or skip the suggested drill.'}</p>
    ${locked?'':`<div class="pills">${[...choices,['reject','Skip drill'],...(selection==='prior'?[['prior','Call earlier']]:[])].map(([id,name])=>`<button data-action="${id}" aria-pressed="${id===selection}">${name}</button>`).join('')}</div>`}
    ${selection?`<p id="note">${notes[selection]}</p>
      ${canPractice?repPanel():''}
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
      <button id="toDesk">${lesson?imported?'Review loaded file':'Open fictional desk':'Return to review desk'} →</button></div>`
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
    ${state.saved?`<div id="saved" class="between card"><div><h2>Kept note</h2><p>${notes[state.saved]}${state.keptScore?' '+state.keptScore+'.':''}</p></div><button id="discard">Discard</button></div>`:''}
    ${queue(data)}
    <p class="hint sourceinfo">${t?`Whole file · ${t.completed} completed rounds across ${t.maps} maps and ${report.series} series. ${t.ambiguous} ambiguous, ${t.noKill} without kills, ${t.opponentFirst} opponent openings.`:
      'These fictional rounds are independent of the teaching pair. Open a local review to inspect your own compatible file.'}</p>`
}
function supportForSelection(){
  return Swing.comparisonSupport(state.selected,cohort(),state.window,{sameCast:state.sameCast})
}
function selectedPair({pick:contrast}=supportForSelection()){
  const focus=state.selected
  return contrast?[focus,contrast]:[focus]
}
function comparisonEvidence({total,eligible,sameContext,pick}){
  const focus=state.selected
  const wider=sameContext?null:Swing.widerMatch(focus,cohort(),state.window,{sameCast:state.sameCast})
  const differentMap=pick&&pick.map!==focus.map
  const differentSide=pick&&pick.side!==focus.side
  const restriction=differentMap&&differentSide?'Different map and different side':
    differentMap?'Different map':'Different side'
  const reason=!total?'No contrasting reply':!eligible?'No match for prior cast':
    !sameContext?restriction:sameContext===1?'One comparable round':'Same map and side'
  const tip=wider?`${wider.count} match${wider.count===1?'':'es'} on this map and side at ${wider.seconds}s.`:
    !total?'Try a broader search in the queue.':!eligible?'Turn off cast matching to compare.':
    !sameContext?(differentSide?`${sideName(focus.side)} vs ${sideName(pick.side)}. Verify the setup on video.`:'Check the setup before using this clip.'):
    sameContext===1?'Check the footage before generalizing.':'Compare both angles on video.'
  const metric=(n,label)=>`<div><b data-count>${n}</b><span>${label}</span></div>`
  return `<section class="supportBand${sameContext?'':' limited'}" aria-label="Comparison evidence">
    <div id="comparisonSupport" role="status" aria-atomic="true">
      <div class="supportCounts">${metric(total,focus.next==='teammate'?'Opener fell second':'Teammate fell second')}${state.sameCast?metric(eligible,'Same cast flag'):''}${metric(sameContext,'Same map &amp; side')}</div>
      <div class="supportVerdict"><strong>${reason}</strong><span>${tip}</span></div>
    </div>
    ${wider?`<button id="widen" data-window="${wider.seconds}" aria-describedby="comparisonSupport">Try ${wider.seconds}s →</button>`:''}
    <div class="supportWindows" role="group" aria-label="Reply window for selected round">
      <span>Reply window</span>
      <div>${[1,2,3,5].map(n=>`<button id="window${n}" data-window="${n}" aria-pressed="${state.window===n}" ${focus.ms>n*1000?'disabled title="Selected reply falls outside this window"':''}>${n}s</button>`).join('')}</div>
    </div>
  </section>`
}
function detail(){
  const support=supportForSelection()
  const pair=selectedPair(support)
  const [focus,contrast]=pair
  const nearest=state.sameCast?Swing.compare(focus,cohort(),state.window):contrast
  const gap=r=>Math.abs(r.ms-focus.ms)
  const changed=contrast&&nearest!==contrast
  const summary=!nearest?'Only one reply type is available in these filters.':
    !contrast?'No match with the same cast flag. Turn off matching to see the closest round.':
    changed&&gap(nearest)===gap(contrast)?`Different clip, same <b>${gap(contrast)} ms</b> gap after cast matching.`:
    changed?`Matching the prior cast changes the gap from <b>${gap(nearest)} ms</b> to <b>${gap(contrast)} ms</b>.`:
    state.sameCast?'The closest reply already matches the prior cast flag.':
    'Closest contrasting reply by map, side, then delay.'
  return `<div class="heading between"><div><div class="eyebrow">Selected round first · ${state.window}s window</div>
    <h1 id="title" tabindex="-1">${contrast?'Compare the replies':'Single round review'}</h1>
    <p class="lead" id="pairSummary" role="status">${summary}</p></div>
    <div class="actions">
      <button id="matchCast" aria-pressed="${state.sameCast}" aria-describedby="pairSummary comparisonSupport"><span aria-hidden="true">${state.sameCast?'✓':' '}</span>Match prior cast</button>
    ${contrast?'<button class="primary" id="mask">Run blind review</button>':''}<button id="back">← Queue</button></div></div>
    ${comparisonEvidence(support)}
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
  $('briefTab').setAttribute('aria-current',mode==='home'?'page':'false')
  $('lesson').setAttribute('aria-current',localMode||mode==='home'?'false':'page')
  document.querySelector('footer details').open=false
  $('view').innerHTML=mode==='home'?teamOverview():mode==='blind'?frozen():mode==='review'?review():mode==='desk'?desk():detail()
  if(focus) $(focus)?.focus({preventScroll:true})
  if(scroll||focus==='title')window.scrollTo(0,0)
}
function repText(){
  const held=state.reps.filter(Boolean).length
  return held+' of '+state.reps.length+' held until the cue'
}
function repPanel(){
  return `<section class="repPanel">
    <div class="between"><b>Practice · 3 reps</b><button id="undoRep" ${!state.reps.length?'disabled':''}>Undo</button></div>
    <div id="score" role="status">${state.reps.length?repText():'Log each attempt after practice.'}</div>
    <div class="repActions">${['held','early'].map((key,i)=>`<button data-rep="${key}" ${state.reps.length>=3?'disabled':''}>${i?'Swung early':'Held'}</button>`).join('')}</div>
  </section>`
}
function resetFilters(){
  Object.assign(state,{observed:'',reps:[],keptScore:'',selected:null,page:0,onlyLater:false,sameCast:false,pick:'',decision:'',confirmed:false,blindPair:null,saved:''})
}
function goQueue(){
  Object.assign(state,{mode:'desk',blindPair:null,pick:'',decision:'',confirmed:false})
  draw()
  const target=document.querySelector('.marked button')||$('onlyLater')
  target.focus({preventScroll:true})
  target.scrollIntoView({block:'center'})
}
function chooseFocus(value,observed=false){
  if(observed)state.observed=value
  if(observed||state.decision!==value)state.reps=[]
  if(observed){state.saved='';state.keptScore=''}
  if(state.confirmed && state.decision!==value)state.saved=''
  state.decision=value
  state.confirmed=state.saved===value&&Boolean(state.saved)
  document.querySelector('.decision').outerHTML=decision()
  ;(document.querySelector(`[data-action="${value}"]`)||$('copy'))?.focus({preventScroll:true})
}

async function copyNote(){
  // Only authored drill text can reach the clipboard. No report data or identifiers.
  const note=notes[state.decision]+(state.reps.length?' '+repText()+'.':'')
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
  if(handleBrief(b))return
  if(b.id==='undoRep'||b.dataset.rep){
    if(b.id==='undoRep')state.reps.pop()
    else if(state.reps.length<3)state.reps.push(b.dataset.rep==='held')
    if(state.confirmed)state.keptScore=state.reps.length?repText():''
    document.querySelector('.repPanel').outerHTML=repPanel()
    const target=b.id==='undoRep'||state.reps.length===3?'#undoRep':'[data-rep="'+b.dataset.rep+'"]'
    document.querySelector(target+':enabled')?.focus({preventScroll:true})
    if($('copied'))$('copied').textContent=''
    return
  }
  const d=b.dataset
  if(d.film!==undefined){
    const lesson=state.mode==='review'&&!state.blindPair
    const pair=lesson?Swing.teachingPair():state.blindPair||selectedPair()
    const row=pair[Number(d.film)]
    checkFilm({row,seconds:state.window,lesson,description:`${row.ref} · ${row.map} G${row.game} R${num(row)} · ${sideName(row.side)}`,
      onChoose:value=>{
        chooseFocus(value,true)
        document.querySelector('.decision').scrollIntoView({block:'nearest'})
      }})
    return
  }
  if(d.window){
    const seconds=Number(d.window)
    if(seconds===state.window||state.selected.ms>seconds*1000)return
    // Keep the target round and its map/side filters. A narrower window can
    // remove its later death, moving it out of the priority queue.
    Object.assign(state,{window:seconds,observed:'',reps:[],keptScore:'',saved:'',
      pick:'',decision:'',confirmed:false,blindPair:null})
    if(!laterAt(state.selected))state.onlyLater=false
    const replies=replyRows(cohort())
    const shown=state.onlyLater?replies.filter(laterAt):replies
    state.page=Math.floor(shown.indexOf(state.selected)/pageSize)
    const target='window'+seconds
    draw(target)
    $(target).scrollIntoView({block:'nearest'})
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
  if(d.row||['highlight','matchCast','shuffle','mask','again','reveal'].includes(b.id)){
    state.observed=''
    state.reps=[]
  }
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
      Object.assign(state,{sameCast:!state.sameCast,pick:'',decision:'',confirmed:false,saved:'',keptScore:'',blindPair:null})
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
      state.keptScore=state.reps.length?repText():''
      $('copied').textContent='Kept on the desk until you change filters or reset.'
      b.textContent='✓ Kept'
      b.setAttribute('aria-pressed','true')
      return
    case 'discard':
      state.saved=''
      state.keptScore=''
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
$('home').onclick=$('briefTab').onclick=()=>start('home')
$('lesson').onclick=()=>start('blind')
function openDesk(){
  const keep=state.saved,keptScore=state.keptScore
  if(!state.blindPair&&state.mode!=='detail'&&state.mode!=='desk')state=fresh()
  Object.assign(state,{mode:'desk',saved:keep,keptScore,pick:'',decision:'',confirmed:false,blindPair:null})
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
