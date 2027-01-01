'use strict'
// The caller supplies only the current video and anchor. No filenames, frames or annotations persist.
function callPanel(host,{lesson,reply,getMedia}){
  const waits=[0,250,600,900]
  let delay=250
  let manual={}
  host.innerHTML=`<div class="callTools">
    <div><b>When is “hold” heard?</b> <small>${lesson?'Assumed delay from first blood · pauses both takes':'Assumed delay after first blood'}</small></div>
    <div class="toggle" role="group" aria-label="Assumed call delay">${waits.map(ms=>
      `<button type="button" data-delay="${ms}">${ms} ms</button>`).join('')}</div>
    <button id="seekCall">Jump to call</button></div>
    <div class="bounds" aria-live="polite" aria-atomic="true"></div>
    <div class="trackKey" hidden><span>First blood</span><span>Exit range</span><span>“Hold” heard</span></div>
    ${lesson?'':`<div class="actions marks">
      <button data-mark="inside">Mark in cover</button>
      <button data-mark="outside">Mark exposed</button>
      <button data-mark="clear" class="textbtn">Clear marks</button>
      <span id="markTime"></span>
    </div>`}
    <p class="hint">${lesson?'Fictional takes. The exit falls between the last marked frame in cover and the first marked frame exposed.':
      'Mark one exit from −2s to the reply. Pick B in cover, then exposed. Playhead times may fall between frames.'}
    Acting on a call also takes time.</p>`
  const find=s=>host.querySelector(s)
  const all=s=>host.querySelectorAll(s)
  const offset=ms=>(ms<0?'−':'+')+Math.abs(ms)+' ms'
  function answer(marks){
    const {result,gap}=Swing.callCheck(marks,delay,reply)
    if(result==='invalid')return ['unresolved',
      marks.inside==null||marks.outside==null?'Choose both frames':'Recheck frame order or range']
    if(result==='post')return ['unresolved','Call at or after B fell']
    if(result==='unclear')return ['unresolved','Inside the range · uncertain']
    return [result,result==='before'?`At least ${gap} ms before exit`:`At least ${gap} ms after exit`]
  }
  // Both teaching clips share one time scale. Expand the axis for distant manual marks.
  function track(marks){
    const {inside,outside}=marks
    const {result}=Swing.callCheck(marks,delay,reply)
    if(result==='invalid'||result==='post')return ''
    const start=Math.min(-750,inside-100),end=Math.max(1100,outside+100)
    const at=ms=>(ms-start)*100/(end-start)+'%'
    return `<div class="exitTrack" aria-hidden="true">
      <span class="exitSpan" style="left:${at(inside)};right:${100-(outside-start)*100/(end-start)}%"></span>
      <span class="bloodTick" style="left:${at(0)}"></span>
      <span class="heardTick" style="left:${at(delay)}"></span></div>`
  }
  function output(marks,i){
    const [kind,label]=answer(marks)
    const clock=key=>Number.isSafeInteger(marks[key])?offset(marks[key]):'—'
    return `<article class="bound result-${kind}"><div>${lesson?`Take 0${i+1}`:'Your marks'} · ${clock('inside')} to ${clock('outside')}</div>${track(marks)}<b>${label}</b></article>`
  }
  function show(){
    const {video,anchor}=getMedia()
    const ready=video&&anchor!==null&&Number.isFinite(video.duration)
    const seek=find('#seekCall')
    seek.disabled=!ready||delay>=reply||anchor+delay>=video.duration*1000
    for(const b of all('[data-mark]'))b.disabled=!ready
    for(const b of all('[data-delay]'))b.setAttribute('aria-pressed',String(+b.dataset.delay===delay))
    find('.bounds').innerHTML=(lesson?Swing.drillMarks():[manual]).map(output).join('')
    find('.trackKey').hidden=!find('.exitTrack')
    updateTime()
  }
  function updateTime(){
    const t=find('#markTime')
    if(!t)return
    const {video,anchor}=getMedia()
    t.textContent=!video||anchor===null?'':'Playhead '+offset(Math.round(video.currentTime*1000)-anchor)
  }
  for(const b of all('[data-delay]'))b.onclick=()=>{
    delay=Number(b.dataset.delay)
    show()
    // Synchronize only the authored teaching pair. Never move a coach's manual playhead.
    if(lesson)find('#seekCall').click()
  }
  find('#seekCall').onclick=()=>{
    const {video,anchor}=getMedia()
    if(!video||anchor===null)return
    video.pause()
    video.currentTime=(anchor+delay)/1000
  }
  for(const b of all('[data-mark]'))b.onclick=()=>{
    const {video,anchor}=getMedia()
    if(!video||anchor===null)return
    video.pause()
    if(b.dataset.mark==='clear')manual={}
    else manual[b.dataset.mark]=Math.round(video.currentTime*1000)-anchor
    show()
  }
  function reset(){manual={};delay=250;show()}
  show()
  return {reset,updateTime}
}
