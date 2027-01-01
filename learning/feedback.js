;(()=>{
 const [version,skill,template,aspects]=/*SETTINGS*/
 const team=template==='presentation.html'
 const modal=document.querySelector('dialog#lens')||document.querySelector('dialog')
 const box=document.createElement('dialog')
 box.id='ps-feedback'
 box.setAttribute('aria-labelledby','ps-title')
 box.innerHTML=`
 <style>
 .ps-detail-bar .ps-open{margin-left:auto}
 .ps-detail-bar #close{margin-left:0}
 .ps-detail-bar #heading{flex:1;min-width:0;overflow-wrap:anywhere}
 #lens .ps-detail-bar #crumb{flex:1;text-align:center;min-width:0;overflow-wrap:anywhere}
 @media(max-width:600px){
  .ps-detail-bar.row,.ps-detail-bar.strip{gap:6px;flex-wrap:wrap}
  .ps-detail-bar button{padding:9px 8px;font-size:13px}
  .ps-detail-bar #crumb,.ps-detail-bar #heading{order:1;flex-basis:100%!important;text-align:left!important}
 }

 #ps-feedback{width:min(94vw,480px);max-height:90dvh;padding:21px;border:1px solid var(--edge);border-radius:20px;overflow:auto;background:var(--card);color:var(--ink);font:16px/1.45 system-ui;box-sizing:border-box}
 #ps-feedback::backdrop{background:#102e36a1;backdrop-filter:blur(3px)}
 #ps-feedback section{display:grid;gap:12px;padding:0;background:none}
 #ps-feedback button{font:600 14px system-ui;white-space:normal;padding:11px;border:1px solid var(--edge);border-radius:12px;background:var(--card);color:var(--pine-ink)}
 #ps-feedback button:hover{background:var(--raise)}
 #ps-feedback button[aria-pressed=true],#ps-feedback #ps-copy{background:var(--solid);color:var(--on-solid)}
 #ps-feedback button:disabled{opacity:.5}
 #ps-feedback #ps-answers{display:grid;gap:6px}
 #ps-answers button{text-align:left}
 #ps-feedback small{font-size:14px;color:var(--muted);overflow-wrap:anywhere}
 #ps-feedback textarea{font:13px/1.4 monospace;width:100%;padding:9px;border:1px solid var(--edge);border-radius:9px;resize:none;box-sizing:border-box;background:var(--soft)}
 #ps-feedback [hidden]{display:none}
 </style>
 <section>
 <div style="display:flex;align-items:center;justify-content:space-between"><strong id="ps-title">Feedback su questa vista</strong><button id="ps-close">Chiudi</button></div>
 <small id="ps-where"></small>
 <div style="display:flex;gap:6px;flex-wrap:wrap"><button data-vote="negative">Problema</button><button data-vote="suggestion">Idea</button><button data-vote="positive">Da preservare</button></div>
 <small id="ps-help">Segnala un problema o suggerisci un miglioramento. Usa “Da preservare” solo se qualcosa ti ha aiutato e vuoi mantenerlo nelle prossime versioni.</small>
 <div id="ps-answers"></div>
 <small><b>ps2</b> · Visual Skills, formato 2. Il codice include la posizione nella pagina, senza titoli o indirizzi. Nessun invio automatico.</small>
 <textarea readonly rows="3" aria-label="Codice feedback" placeholder="Scegli un giudizio e il motivo"></textarea>
 <button id="ps-copy" disabled>Copia feedback</button>
 <small role="status"></small>
 </section>`
 document.body.append(box)
 const q=s=>box.querySelector(s),text=q('textarea'),copy=q('#ps-copy'),status=q('[role=status]')
 // Capture the opener before the browser moves focus into the modal.
 let opener=''
 document.addEventListener('click',event=>{
  if(modal?.open || box.open)return
  opener=''
  const button=event.target.closest('button')
  if(!button)return
  for(const [selector,type] of [['#tree .role,#scene .piece,#scene .bar,#board .actor,#ground .spot,#atlasField .card,#left,#right','nodo'],['#inspect button,#controls button,#more,#refs,#sources,#placeMore,#placeRefs,button#inspect','comando']]){
   const n=Array.from(document.querySelectorAll(selector)).filter(el=>el.getClientRects().length).indexOf(button)
   if(n>=0){opener='.'+type+'-'+(n+1);break}
  }
 },true)
 function position(){
  let root
  if(team)root=(S[i].choices?'scelta-':'scena-')+(i+1)
  else if(template==='shell.html')root=mode+'-'+(at()+1)
  else if(inAtlas())root=atlasView.position()
  else if(inPlaces())root=placeMark()
  else if(!$('story').hidden)root='lab-'+historyLog.length+'-'+comparison
  else if(overview)root='mappa-'+model+'-'+example
  else root='passo-'+(index+1)+'-'+(variant+1)
  if(!modal?.open)return root
  const level=team?1:template==='shell.html'?Math.max(1,detail.length):depth
  return root+opener+'.zoom-'+level
 }
 function context(){
  if(team)pause();else stop()
  const inspecting=modal?.open
  if(inspecting)return ['dettaglio','Dettaglio · '+(modal.querySelector('h2,#heading')?.textContent||''),modal.querySelector('.jsonLab')?'anteprima':'ispezione']
  if(team)return [S[i].choices?'scelta':'scena','Scena '+(i+1)+' · '+S[i].title,S[i].choices?'decisione':'ritmo']
  if(template==='shell.html')return [mode,labels[mode]+' · '+current().title,mode==='schema'?'relazioni':mode==='simula'?'decisione':'orientamento']
  if(inAtlas())return ['livelli',atlasView.name(),'relazioni']
  if(inPlaces())return ['luoghi',placeName(),'relazioni']
  if(!$('story').hidden)return ['laboratorio','Simulazione · '+parts[phase()],'decisione']
  if(overview)return ['mappa',panorama.layout[model].label+' · '+panorama.cases[example].label,'relazioni']
  return ['percorso',pages[index].title+' · '+pages[index].views[variant].label,'orientamento']
 }
 function clear(){text.value='';copy.disabled=true;status.textContent=''}
 function show(){
  const [view,where,first]=context()
  const path=position()
  q('#ps-where').textContent=where+' · '+path
  clear()
  const help=q('#ps-help')
  help.hidden=false
  const answers=q('#ps-answers')
  answers.replaceChildren()
  const votes=box.querySelectorAll('[data-vote]')
  for(const vote of votes){
   vote.setAttribute('aria-pressed','false')
   vote.onclick=()=>{
    clear()
    for(const b of votes)b.setAttribute('aria-pressed',String(b===vote))
    const sentiment=vote.dataset.vote
    answers.replaceChildren()
    help.hidden=true
    const make=(target,key)=>{
     const b=document.createElement('button')
     b.textContent=aspects[key][{positive:1,negative:2,suggestion:3}[sentiment]]
     b.onclick=()=>{
      for(const other of answers.querySelectorAll('button'))other.setAttribute('aria-pressed',String(b===other))
      text.value=['ps2',version,skill,view,key,sentiment,path].join(':')
      copy.disabled=false;status.textContent=''
      copy.scrollIntoView({block:'nearest'})
     }
     target.append(b)
    }
    make(answers,first)
    const title=document.createElement('strong')
    title.textContent='Aspetto visivo'
    answers.append(title)
    for(const k of ['visivo-layout','visivo-contrasto','visivo-icone'])make(answers,k)
    const more=document.createElement('details')
    more.innerHTML='<summary style="cursor:pointer;padding:8px 0">Altri aspetti</summary><div style="display:grid;gap:6px"></div>'
    answers.append(more)
    for(const k of ['orientamento','termini','relazioni','esito','ritmo','ritorno','lettura']){
     if(k!==first)make(more.lastElementChild,k)
    }
   }
  }
  box.showModal();box.scrollTop=0
 }
 copy.onclick=async()=>{
  text.focus();text.select()
  try{await navigator.clipboard.writeText(text.value);status.textContent='Copiato. '+(team?'Consegna il codice a chi cura la guida.':'Incollalo nella chat della skill.')}
  catch{status.textContent='Codice selezionato. Copialo manualmente.'}
 }
 q('#ps-close').onclick=()=>box.close()
 box.addEventListener('keydown',e=>e.stopPropagation())
 for(const target of [document.querySelector('header'),modal?.firstElementChild]){
  if(!target)continue
  const b=document.createElement('button')
  b.className='ps-open';b.textContent='Feedback';b.onclick=show
  const close=target.querySelector('#close')
  if(close)target.classList.add('ps-detail-bar')
  target.insertBefore(b,close)
 }
})()
