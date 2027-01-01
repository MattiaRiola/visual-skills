function jsonDemo(title){
 const personal=title===data.actors.jc[1]
 if(!personal&&title!==data.actors.jp[1])return
 const sample=personal?PRIVATE_EXAMPLE:TEAM_EXAMPLE
 const nodes=NODE_EXAMPLE
 const lab=add(detail,'section','','jsonLab')
 add(lab,'b',personal?'Un file completo · Companion essenziale':'Un estratto reale · Biblioteca, scena 3')
 add(lab,'small',personal?'Ogni coppia associa un nome a un valore. Le graffe raggruppano i campi e le parentesi quadre indicano una lista.':'Dentro scenes ogni elemento racconta un evento. Qui vedi cinque campi della terza scena. I nomi brevi rimandano ai personaggi definiti in nodes.')
 const code=add(lab,'pre')
 const desc=add(lab,'div')
 const preview=add(lab,'div','','preview')
 preview.setAttribute('aria-live','polite')
 const toggle=add(lab,'button','','primary')
 const note=add(lab,'small','Prova locale. Il pulsante simula il risultato dopo la rigenerazione. Nessun file viene modificato.')
 let alt=false
 function update(){
  const target=personal?sample.views.essenziale[0]:sample
  const key=personal?'text':'message'
  target[key]=alt?(personal?'Nessuna copia disponibile.':'Riserva l’ultima copia per il lettore A.'):original
  const lines=JSON.stringify(sample,null,2).split('\n')
  code.replaceChildren()
  lines.forEach((line,i)=>{
   if(line.includes('"'+key+'":'))add(code,'mark',line)
   else code.append(line)
   if(i<lines.length-1)code.append('\n')
  })
  desc.textContent=personal?'title dà il titolo alla pagina. goal con valore brief apre una sintesi. Dentro views, essenziale contiene una scheda con il proprio titolo e il testo evidenziato.':'from e to indicano chi invia e chi riceve. signal sceglie il simbolo del documento. message contiene la richiesta e state descrive il registro dopo la scrittura.'
  preview.replaceChildren()
  add(preview,'small','Anteprima semplificata')
  if(personal){
   add(preview,'small',sample.title)
   add(preview,'b',target.title)
   add(preview,'div',target.text)
  }else{
   const flow=add(preview,'div','','flowSample')
   for(const id of [target.from,target.to]){
    if(id===target.to){const icon=add(flow,'span','','packet');icon.innerHTML=symbol(target.signal);icon.append(' →')}
    const el=add(flow,'span');el.innerHTML=sprite(nodes[id][1]);el.append(nodes[id][0])
   }
   add(preview,'b',target.message)
   add(preview,'small','Registro · '+target.state)
  }
  toggle.textContent=alt?'Ripristina esempio':personal?'Prova a cambiare text':'Prova a cambiare message'
 }
 const original=personal?sample.views.essenziale[0].text:sample.message
 toggle.onclick=()=>{alt=!alt;update()}
 update()
}
