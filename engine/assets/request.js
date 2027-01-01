// The page only prepares a prompt. Sending it remains a user action.
function installRequests(context){
 const titles={essenziale:'Sintesi',schema:'Schema',storia:'Storia',simula:'Simulazione',detail:'Approfondimento'}
 const open=document.createElement('button'),modal=document.createElement('dialog')
 open.id='expand';open.textContent='＋ Esplora'
 document.querySelector('header').append(open)
 modal.id='requests'
 modal.setAttribute('aria-label','Esplora diversamente')
 modal.innerHTML='<form method="dialog" style="padding:20px;display:grid;gap:14px"><div class="row"><strong>Esplora diversamente</strong><button class="push">Chiudi</button></div><small>Prepara una richiesta da incollare nella chat dell’agente. La pagina non invia dati.</small><div class="row"></div><textarea aria-label="Richiesta" rows="6" readonly style="width:100%;font:inherit;padding:10px;box-sizing:border-box"></textarea><button type="button" class="primary">Copia richiesta</button><small role="status"></small></form>'
 document.body.append(modal)
 const area=modal.querySelector('textarea'),options=modal.querySelectorAll('.row')[1],status=modal.querySelector('[role=status]')
 open.onclick=()=>{
  const {available,title,position,allowed}=context()
  options.replaceChildren()
  for(const [key,name] of Object.entries(titles)){
   if(available.includes(key)||(allowed&&!allowed.includes(key)))continue
   const b=document.createElement('button')
   b.textContent=name;b.type='button'
   b.onclick=()=>{
    for(const child of options.children)child.setAttribute('aria-pressed',child===b)
    const action=key==='detail'?'Approfondisci questo punto':'Aggiungi la modalità '+key+' a questo punto'
    // Il percorso del file compare solo nelle pagine aperte dal disco; da web basta l'indirizzo.
    const where=location.protocol==='file:'?'File locale '+location.href:'Pagina '+location.origin+location.pathname
    area.value='Usa la skill ai-companion. '+action+' del Companion «'+title+'» ('+position+'). Aggiorna la stessa pagina conservando le altre viste. '+where
    status.textContent=''
   }
   options.append(b)
  }
  options.firstChild.click()
  modal.showModal()
 }
 modal.querySelector('.primary').onclick=async()=>{
  area.focus();area.select()
  try{await navigator.clipboard.writeText(area.value);status.textContent='Richiesta copiata. Incollala nella chat dell’agente.'}
  catch{status.textContent='Testo selezionato. Usa il comando Copia del dispositivo.'}
 }
}
