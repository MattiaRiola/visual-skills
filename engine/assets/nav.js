// Cronologia del browser. Ogni vista ha una chiave e un indirizzo: se cambia la chiave nasce una voce nuova, se cambia
// solo l'indirizzo (un passo del racconto) si aggiorna quella presente. Ciò che segue «/» sta sopra la vista (dettaglio,
// riquadro): chiudendolo si torna alla voce di prima invece di aggiungerne un'altra, così Indietro non lo riapre.
const nav=(()=>{
 let page=null,trail=[],pending=false,timer=0,asked=false,restoring=false
 const write=(how,url)=>{try{history[how+'State']({trail,y:scrollY},'',url)}catch{/* pagina incorporata: resta la navigazione interna */}}
 // Riquadri aperti oltre al dettaglio: feedback, richieste, cronologia della simulazione.
 const boxes=()=>[...document.querySelectorAll('dialog[open]:not([inert])')].filter(d=>d!==page.lens)
 function here(){
  const {key,hash}=page.where(),box=boxes().at(-1)
  return [box?key+'/!'+box.id:key,hash]
 }
 function sync(){
  if(!page||pending||restoring)return
  const [key,hash]=here(),last=trail.length-1,now=trail[last]
  if(key===now){if(location.hash!==hash)write('replace',hash);return}
  if(now.startsWith(key+'/')){
   let i=last
   while(i>=0&&trail[i].startsWith(key+'/'))i--
   if(trail[i]!==key)i++
   if(i<last){
    // history.go è asincrono: ciò che cambia nel frattempo si registra all'arrivo.
    // Se il ritorno non arrivasse mai, dopo qualche secondo si ricomincia a registrare (senza chiederne un altro).
    pending=true;timer=setTimeout(()=>{pending=false},4000)
    history.go(i-last);return
   }
   trail=[...trail.slice(0,last),key];write('replace',hash);return // pagina aperta già sul dettaglio
  }
  write('replace',location.hash)
  trail=[...trail,key].slice(-100);write('push',hash)
 }
 addEventListener('popstate',e=>{
  if(!page)return
  const own=pending
  pending=false;clearTimeout(timer)
  trail=e.state?.trail||[...trail,'']
  if(own)return sync()
  restoring=true
  try{boxes().forEach(d=>d.close());page.open(location.hash,Boolean(e.state))}finally{restoring=false}
  const [key,hash]=here(),y=e.state?.y
  trail=[...trail.slice(0,-1),key];write('replace',hash)
  if(y!==undefined)scrollTo({top:y,behavior:'instant'})
 })
 // Esc: un riquadro aperto si chiude da solo; il dettaglio e le viste salgono di un livello.
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!page||e.defaultPrevented||boxes().length)return
  e.preventDefault();page.up()
 })
 return {
  // page: {where() → {key, hash}, open(hash, dalla cronologia), up(), lens}
  start(p){
   const old=history.state
   page=p;try{history.scrollRestoration='manual'}catch{}
   const [key,hash]=here()
   trail=[...(old?.trail||[]).slice(0,-1),key];write('replace',hash)
   if(old?.y)addEventListener('load',()=>requestAnimationFrame(()=>scrollTo({top:old.y,behavior:'instant'})))
   new MutationObserver(()=>nav.mark()).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
   addEventListener('pagehide',()=>{if(!pending)write('replace',location.hash)})
  },
  // Da chiamare dopo ogni disegno: più cambiamenti insieme fanno una voce sola.
  mark(){if(!asked){asked=true;queueMicrotask(()=>{asked=false;sync()})}}
 }
})()
