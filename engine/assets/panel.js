// Racconto fisso: misura lo spazio coperto dai comandi e dal pannello (stile .deck e .tell), segnala il testo da scorrere
// e porta il disegno nella parte libera.
const fixedParts=()=>[...document.querySelectorAll('.deck,.tell')].filter(e=>e.getClientRects().length&&getComputedStyle(e).position==='fixed')
function reserve(){
 const covered=Math.max(0,...fixedParts().map(e=>e.offsetHeight))
 document.body.style.paddingBottom=covered?covered+10+'px':''
 document.documentElement.style.scrollPaddingBottom=covered?covered+8+'px':''
}
const covering=new ResizeObserver(reserve)
document.querySelectorAll('.deck,.tell').forEach(e=>covering.observe(e))
function dock(panel){
 const body=panel.querySelector('aside')
 let area=null
 function place(){ // 'bottom' pannello fisso, 'side' testo che resta accanto al disegno, niente: testo nel flusso
  if(fixedParts().includes(panel))return 'bottom'
  return body.getClientRects().length&&getComputedStyle(body).position==='sticky'?'side':''
 }
 const measure=()=>panel.classList.toggle('more',body.scrollHeight-body.scrollTop-body.clientHeight>6)
 // Sposta la pagina quanto basta: se il disegno non ci sta tutto, vince la parte alta.
 // Con lo schermo ruotato disegno e racconto partono insieme.
 function align(smooth){
  const where=place(),box=where&&area?.()
  if(!box)return
  const floor=innerHeight-8-Math.max(0,...fixedParts().map(e=>e.offsetHeight))
  let by=Math.max(0,box[1]-floor)
  if(box[0]-by<8)by=box[0]-8
  if(where==='side'&&innerHeight<=500)by=panel.parentElement.getBoundingClientRect().top-6
  if(Math.abs(by)>4)scrollBy({top:by,behavior:smooth&&!reduced?'smooth':'auto'})
 }
 new ResizeObserver(measure).observe(body)
 body.addEventListener('scroll',measure)
 let width=innerWidth
 addEventListener('resize',()=>{measure();if(innerWidth!==width){width=innerWidth;requestAnimationFrame(()=>align())}})
 // La testata si completa dopo il primo disegno: qui la posizione iniziale è definitiva.
 addEventListener('load',()=>align())
 return {place,keep(get){area=get;body.scrollTop=0;reserve();measure();align(document.readyState==='complete')}}
}
