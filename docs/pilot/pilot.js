'use strict'
const el=id=>document.getElementById(id)
const orders=[['logA','queueB'],['queueA','logB'],['logB','queueA'],['queueB','logA']]
const order=orders[Math.floor(Math.random()*orders.length)]
const results=[]
let started,active=false,timer,hidden=false,answers,played=false
function screen(id){
  for(const section of document.querySelectorAll('main section'))section.hidden=section.id!==id
  el(id).tabIndex=-1
  el(id).focus({preventScroll:true})
  window.scrollTo(0,0)
}
function ready(){el('begin').disabled=!(el('adult').checked&&el('role').value)}
el('adult').onchange=el('role').onchange=ready
function begin(){
  const slot=order[results.length]
  const data=sets[slot.at(-1)]
  const method=slot.slice(0,-1)
  const log=method==='log'
  el('number').textContent='Search '+(results.length+1)+' / 2 · '+(log?'Kill log':'Review queue')
  el('key').textContent=log?'Our team is A–E. Enemies are V–Z. Killer → victim. Times are seconds from round start. A dash means no second kill within 5s.':'Second Swing queue · Read the number after R. Reply times start at first blood. Only enemy replies within 3s are shown.'
  const table=document.createElement('table')
  table.className=method
  const row=table.createTHead().insertRow()
  const titles=log?['Round','First kill','Second kill']:['Round','First blood','Reply','Second victim','Opener later','Prior cast']
  for(const title of titles){
    const th=document.createElement('th')
    th.textContent=title
    th.scope='col'
    row.append(th)
  }
  const body=table.createTBody()
  for(const cells of data[method]){
    const tr=body.insertRow()
    cells.forEach((v,i)=>{
      const td=tr.insertCell()
      td.textContent=v
      if(!log&&i===3)td.dataset.role=v
    })
  }
  el('list').replaceChildren(table)
  el('answer').reset()
  el('error').textContent=''
  el('clock').textContent='90s'
  answers={slot,errors:0}
  screen('task')
  window.scrollTo(0,el('task').getBoundingClientRect().top)
  started=performance.now()
  active=true
  timer=setInterval(()=>{
    const left=90000-(performance.now()-started)
    el('clock').textContent=Math.max(0,Math.ceil(left/1000))+'s'
    if(left<=0)finish(false)
  },100)
}
function finish(ok){
  if(!active)return
  clearInterval(timer)
  active=false
  const elapsed=performance.now()-started
  ok=ok&&elapsed<90000
  const seconds=ok?Math.round(elapsed/100)/10:90
  results.push({...answers,ok,seconds})
  const first=results.length===1
  el(first?'firstResult':'secondResult').textContent=(ok?'Correct pair.':'Time limit reached. This search counts as incomplete.')+' '+(first?'':'The timed searches are over.')
  screen(first?'pause':'before')
}
document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)hidden=true})
el('begin').onclick=el('again').onclick=begin
el('answer').onsubmit=e=>{
  e.preventDefault()
  if(!active)return
  if(performance.now()-started>=90000)return finish(false)
  const rows=sets[answers.slot.at(-1)].queue
  const matches=(id,label)=>rows.some(r=>r[3]===label&&Number(r[0].match(/R(\d+)/)[1])===el(id).valueAsNumber)
  if(matches('opener','Opener')&&matches('mate','Teammate'))return finish(true)
  answers.errors++
  el('error').textContent='That pair misses at least one condition. Try again.'
  el('opener').focus()
}
const clip=el('clip')
const unavailable=()=>{el('videoError').textContent='If playback fails, choose “Could not view video” below.'}
function seek(t){
  clip.pause()
  clip.currentTime=t
  if(clip.error)unavailable()
}
clip.onerror=unavailable
function reviewReady(){
  const failed=el('after').value==='Could not view video'
  const changed=el('changed')
  if(failed)changed.value='Could not view video'
  else if(changed.value==='Could not view video')changed.value=''
  changed.disabled=failed
  el('show').disabled=!(failed||(played&&el('after').value&&changed.value))
}
clip.onseeked=clip.ontimeupdate=clip.onloadeddata=()=>{
  if(!el('film').hidden&&!clip.seeking&&clip.readyState>=2&&clip.currentTime>=2.59){
    played=true
    el('videoError').textContent=''
    reviewReady()
  }
}
clip.onplay=()=>el('toggle').textContent='Pause'
clip.onpause=()=>el('toggle').textContent='Play'
el('initial').onchange=()=>el('watch').disabled=!el('initial').value
el('watch').onclick=()=>{screen('film');seek(2)}
el('first').onclick=()=>seek(2)
el('cue').onclick=()=>seek(2.6)
el('replay').onclick=()=>{seek(0);clip.play().catch(unavailable)}
el('toggle').onclick=()=>clip.paused?clip.play().catch(unavailable):clip.pause()
el('after').onchange=el('changed').onchange=reviewReady
el('show').onclick=()=>{
  clip.pause()
  const flags=[hidden?'tab hidden during search':'',el('interrupted').checked?'repeat, help or interruption':'',innerWidth<671?'compact screen':''].filter(Boolean)
  const report=['Second Swing pilot v1 · 18+ · '+el('role').value,
    ...results.map(r=>r.slot+' | '+(r.ok?'correct':'timeout')+' | '+r.seconds+'s | '+r.errors+' incorrect'),
    'Session flags | '+(flags.join(', ')||'none'),
    'Hold call before film | '+el('initial').value,
    'After film | '+el('after').value+(played?'':' (playback unconfirmed)'),
    'Changed advice | '+el('changed').value,
    'Would use again | '+el('use').value,
    'Feedback | '+(el('note').value.trim().replace(/\s+/g,' ')||'None'),
    el('consent').checked?'Permission | Anonymous totals and unattributed paraphrase in the public hackathon submission only. No quotes.':'Permission | Private feedback only.']
  el('summary').value=report.join('\n')
  el('status').textContent=''
  screen('finish')
}
el('edit').onclick=()=>screen('film')
el('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(el('summary').value)
    el('status').textContent='Copied. Paste into a private reply if you want to share.'
  }catch{
    el('summary').focus()
    el('summary').select()
    el('status').textContent='Use your device’s Copy command, then paste into a private reply.'
  }
}
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
for(const input of document.querySelectorAll('input,select,textarea')){
  if(input.tagName==='SELECT')input.selectedIndex=0
  else if(input.type==='checkbox')input.checked=false
  else input.value=''
}
ready()
