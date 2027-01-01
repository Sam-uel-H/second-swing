'use strict'
// A media session is scoped to one dialog. No file names or source URLs enter saved notes.
function checkFilm({row,seconds,lesson,description,onChoose}){
  const dialog=document.getElementById('film')
  const mate=row.next==='teammate'
  const question=lesson?'Did B have 1.60 seconds to stop?':mate?'Had B left cover by first blood?':'Could A break line of sight after first blood?'
  dialog.className=lesson?'lessonFilm':'reviewFilm'
  const actions=`<div id="response">
      <span class="label" id="decisionPrompt">${mate?'Were they in the same fight?':'What will you rehearse?'}</span>
      <div class="filmOptions">${mate?
        `<button data-same>Same fight</button>
        <button data-observation="separate">Separate fights</button>
        <button data-observation="prior" hidden>Call before contact</button>
        <button data-observation="angle" hidden>Hold on first blood</button>
        <button data-change hidden>Recheck</button>`:
        `<button data-observation="exit">Rehearse the exit</button>`}
        <button data-observation="video">Need another view</button>
      </div>
    </div>`
  dialog.innerHTML=`<div class="between">
    <div><div class="kicker" id="clipLabel"></div><h2 id="filmTitle">${question}</h2></div>
    <button id="closeFilm" autofocus>Close</button></div>
    <div class="filmGrid">
      <div>
        ${lesson?`<div class="takeButtons" role="group" aria-label="Film takes">
          <button data-cut="both" aria-pressed="true">Both</button><button data-cut="left" aria-pressed="false">Take 01</button><button data-cut="right" aria-pressed="false">Take 02</button>
        </div>`:''}
        <div id="mediaBox"></div>
        <div class="filmButtons">
          ${lesson?`<div class="playbar">
            <button class="primary" id="playDrill" disabled>Play drill</button>
            <input type="range" min="0" max="7000" step="10" value="0" aria-label="Drill time" id="scrub" disabled>
            <output id="stamp">−2.00s</output>
          </div>`:`<div class="trim" hidden>
            <button id="fullVideo">Full controls</button>
            <input id="fineTime" type="range" aria-label="Fine seek from first blood" step="10">
            <output id="fineStamp"></output>
          </div>`}
          <div class="actions" id="cueList"></div>
        </div>
        <p id="clipStatus" role="status"></p>
      </div>
      ${lesson?`<section class="callPanel"></section>${actions}
        <details><summary>How to read the film</summary>
          <p>Two fictional versions of the same seven seconds. Follow the center of B across the dashed edge. Each range runs from an in-cover frame to an exposed frame. B crosses before first blood in take one and after in take two. The actual exit time is unknown between the marks. The reply window filters jumps, while the video plays in full. A possible earlier call still needs video and communications review.</p></details>`:
        `<div class="filmGuide">
          <p class="hint" id="clipDescription"></p>
          <input id="movie" type="file" accept="video/mp4,video/webm" hidden>
          <div class="actions"><button id="chooseFilm">Open local video</button>
          <button id="mark" disabled>Mark first blood here</button></div>
          ${mate?'<section class="callPanel"></section>':''}
          <p class="hint">Your clip stays local and closes with this view. Pauses and edits can shift the cues.</p>
        </div>${actions}`}
    </div>`
  const get=id=>dialog.querySelector('#'+id)
  const status=get('clipStatus'),buttons=get('cueList'),mark=get('mark')
  let video,objectURL,anchor=null
  const call=mate?callPanel(dialog.querySelector('.callPanel'),{lesson,reply:row.ms,getMedia:()=>({video,anchor})}):null
  get('clipLabel').textContent=lesson?'Fictional R08 · Same kills, two different swings':description
  if(!lesson)get('clipDescription').textContent='Find this round and pause at first blood, '+(row.first/1000).toFixed(3)+'s after barrier drop. Mark it to line up the replies.'
  for(const button of dialog.querySelectorAll('[data-cut]')){
    button.onclick=()=>{
      get('mediaBox').dataset.cut=button.dataset.cut
      for(const c of dialog.querySelectorAll('button[data-cut]'))c.setAttribute('aria-pressed',String(c===button))
    }
  }
  function confirmEngagement(same){
    if(!mate)return
    get('decisionPrompt').textContent=same?'Same fight · choose a cue':'Were they in the same fight?'
    for(const b of dialog.querySelectorAll('[data-same],[data-observation=separate]'))b.hidden=same
    for(const b of dialog.querySelectorAll('[data-change],[data-observation=prior],[data-observation=angle]'))b.hidden=!same
  }
  if(mate){
    dialog.querySelector('[data-same]').onclick=()=>{
      confirmEngagement(true)
      dialog.querySelector('[data-observation=prior]').focus({preventScroll:true})
    }
    dialog.querySelector('[data-change]').onclick=()=>{
      confirmEngagement(false)
      dialog.querySelector('[data-same]').focus({preventScroll:true})
    }
  }
  function release(){
    confirmEngagement(false)
    if(video){
      video.onerror=video.onloadedmetadata=null
      video.pause()
      video.removeAttribute('src')
      video.load()
      video.remove()
      video=null
    }
    if(objectURL)URL.revokeObjectURL(objectURL)
    objectURL=null
    anchor=null
    buttons.replaceChildren()
    if(mark){mark.disabled=true;get('fineTime').parentNode.hidden=true}
    call?.reset()
  }
  function showCues(){
    call?.reset()
    const points=Swing.cues(row,seconds,anchor,Math.floor(video.duration*1000))
    const code={before:'Lead-in',first:'First blood',second:(mate?'B':'A')+' +'+sec(row.ms),
      later:'A +'+sec(row.later||0)}
    buttons.replaceChildren()
    if(!points.length){
      status.textContent='Mark a frame before the recording ends.'
      return
    }
    if(!lesson){
      const fine=get('fineTime')
      fine.parentNode.hidden=false
      fine.min=Math.max(-2000,-anchor)
      fine.max=Math.min(5000,Math.floor(video.duration*1000)-anchor-1)
      fine.value=0
      get('fineStamp').textContent='+0.00s'
      video.controls=false
      get('fullVideo').textContent='Full controls'
    }
    for(const {id,at} of points){
      const b=document.createElement('button')
      b.dataset.cue=id
      b.textContent=code[id]
      b.onclick=()=>{
        video.pause()
        // The +2.83s mark sits between frames in the 30 fps illustration.
        video.currentTime=(lesson?Math.ceil(at*30/1000)/30:at/1000)
      }
      buttons.append(b)
    }
    const missing=!points.some(c=>c.id==='second')||
      (Swing.later(row,seconds)!==null&&!points.some(c=>c.id==='later'))
    status.textContent=missing?'The clip ends before all events. Only available jumps are shown.':
      lesson?'':'First blood marked at '+sec(anchor)+'. Check alignment on video.'
  }
  function load(source){
    release()
    const v=document.createElement('video')
    video=v
    v.setAttribute('aria-label',lesson?'Two fictional takes of the same second angle drill':'Selected local recording')
    v.controls=!lesson
    v.playsInline=true
    v.muted=true
    v.preload='auto'
    v.disableRemotePlayback=true
    get('mediaBox').replaceChildren(v)
    status.textContent='Reading clip…'
    v.onerror=()=>{
      release()
      if(lesson)get('playDrill').disabled=get('scrub').disabled=true
      status.textContent='Unable to play this clip. Use a browser-supported MP4 or WebM.'
    }
    v.onseeked=v.ontimeupdate=()=>{
      if(video!==v||anchor===null)return
      call?.updateTime()
      const value=Math.round(v.currentTime*1000)-anchor
      const fine=get('fineTime')
      fine.value=value
      const shown=(value<0?'−':'+')+(Math.abs(value)/1000).toFixed(2)+'s'
      get('fineStamp').textContent=shown
      fine.setAttribute('aria-valuetext',shown+' relative to first blood')
    }
    v.onloadedmetadata=()=>{
      if(!Number.isFinite(v.duration)||v.duration<=0){
        release()
        status.textContent='Choose a video with a known duration.'
        return
      }
      if(lesson){
        anchor=2000
        showCues()
        v.currentTime=2
      }else{
        mark.disabled=false
        status.textContent='Pause at the opening kill, then mark it.'
      }
    }
    if(lesson){
      const play=get('playDrill'),scrub=get('scrub')
      const sync=()=>{
        if(v!==video)return
        const ms=Math.round(v.currentTime*1000)
        scrub.value=ms
        get('stamp').textContent=(ms<2000?'−':'+')+(Math.abs(ms-2000)/1000).toFixed(2)+'s'
        scrub.setAttribute('aria-valuetext',get('stamp').textContent+' relative to first blood')
        play.textContent=v.ended?'Replay':v.paused?'Play drill':'Pause'
      }
      v.onloadeddata=()=>{play.disabled=scrub.disabled=false;sync()}
      v.onpause=v.onplay=v.ontimeupdate=v.onended=v.onseeked=sync
      play.onclick=async()=>{
        if(!v.paused){v.pause();return}
        try{await v.play()}catch{if(v===video)status.textContent='Unable to play. Use the event buttons or scrub the clip.'}
      }
      scrub.oninput=()=>{v.pause();v.currentTime=scrub.valueAsNumber/1000}
      v.src='hold-call.mp4'
    }
    else{
      objectURL=URL.createObjectURL(source)
      v.src=objectURL
    }
  }
  if(!lesson){
    get('mediaBox').textContent='Choose an authorized MP4 or WebM'
    get('chooseFilm').onclick=()=>get('movie').click()
    get('movie').onchange=e=>{
      const file=e.target.files[0]
      e.target.value=''
      if(file)load(file)
    }
    get('fullVideo').onclick=()=>{
      video.controls=!video.controls
      get('fullVideo').textContent=video.controls?'Hide controls':'Full controls'
    }
    get('fineTime').oninput=e=>{
      video.pause()
      video.currentTime=(anchor+e.target.valueAsNumber)/1000
    }
    mark.onclick=()=>{
      video.pause()
      const current=Math.round(video.currentTime*1000)
      if(current>=Math.floor(video.duration*1000)){
        status.textContent='Select a frame before the end. Previous jumps are unchanged.'
        return
      }
      anchor=current
      confirmEngagement(false)
      showCues()
    }
  }
  let choice
  for(const b of dialog.querySelectorAll('[data-observation]')){
    b.onclick=()=>{choice=b.dataset.observation;dialog.close()}
  }
  get('closeFilm').onclick=()=>dialog.close()
  dialog.onclose=()=>{
    release()
    dialog.replaceChildren()
    dialog.onclose=null
    if(choice)onChoose(choice)
  }
  dialog.showModal()
  if(lesson)load()
}
