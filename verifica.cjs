// Apre una pagina a 390 e 1366 px, ne percorre le viste e segnala errori, scorrimento laterale, nomi spezzati, linee
// disordinate, linee che mancano senza avviso (quelle avvisate le elenca), riquadri che sembrano isolati, percorsi con salti,
// scene che si muovono, comandi del racconto che si spostano e, in tutti i temi, contrasto insufficiente.
// Uso: node verifica.cjs <pagina.html | indirizzo> [cartella-per-le-schermate]
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')

const TEMI=['light','dark','pastello','pastello-scuro','tecnico']
function guasti(){
 const out=[]
 if(document.documentElement.scrollWidth>innerWidth)out.push('scorrimento laterale')
 // Un nome può andare a capo tra le parole o dopo un trattino, mai dentro.
 for(const el of document.querySelectorAll('#tree .role b,#tree .role small,#scene .piece span,#scene .piece small,.actor b,.actor small,#ground .words b,#ground .words small,#atlasField .words b,#atlasField .words small')){
  if(!el.getClientRects().length)continue
  for(const node of el.childNodes){
   if(node.nodeType!==3)continue
   for(const word of node.textContent.matchAll(/[^\s-]+-?/g)){
    const range=document.createRange()
    range.setStart(node,word.index);range.setEnd(node,word.index+word[0].length)
    if(new Set([...range.getClientRects()].map(r=>Math.round(r.top))).size>1)out.push('nome spezzato: '+word[0])
   }
  }
 }
 // Vista luoghi: ogni linea deve trovare la strada e ogni passo deve restare fuori dal racconto fisso.
 const ground=document.getElementById('ground')
 if(ground?.getClientRects().length){
  if(ground.dataset.fault)out.push('percorso non trovato: '+ground.dataset.fault)
  const boxes=[...ground.querySelectorAll('.spot')].filter(e=>e.getClientRects().length).map(e=>[e.querySelector('b').textContent,e.getBoundingClientRect()])
  boxes.forEach(([name,a],i)=>boxes.slice(i+1).forEach(([other,b])=>{
   if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push('riquadri sovrapposti: '+name+' e '+other)
  }))
 }
 const field=document.getElementById('atlasField')
 if(field?.getClientRects().length){
  if(field.dataset.fault)out.push('percorso non trovato: '+field.dataset.fault)
  if(field.scrollWidth>field.clientWidth+1)out.push('mappa tagliata')
  const boxes=[...field.querySelectorAll('.card,.frameHead')].filter(e=>e.getClientRects().length).map(e=>[e.dataset.id,e.getBoundingClientRect()])
  boxes.forEach(([name,a],i)=>boxes.slice(i+1).forEach(([other,b])=>{
   if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push('riquadri sovrapposti: '+name+' e '+other)
  }))
  for(const e of field.querySelectorAll('.card .chip,.card b,.card small')){
   const a=e.getBoundingClientRect(),b=e.closest('.card').getBoundingClientRect()
   if(a.width&&(a.right>b.right+1||a.bottom>b.bottom+1))out.push('scritta fuori dal riquadro: «'+e.textContent+'» in '+e.closest('.card').dataset.id)
  }
  // Linee dei livelli: al massimo due curve, mai sotto un riquadro o un titolo, mai una sull'altra; a riposo nessun incrocio.
  const base=field.querySelector('.layer').getBoundingClientRect(),shut=[...field.querySelectorAll('.card,.frameHead,.zoneName')].filter(e=>e.getClientRects().length).map(e=>{
   let r=e.getBoundingClientRect();if(e.matches('.single .frameHead'))r=e.closest('.frame').getBoundingClientRect()
   return [e.dataset.id||e.textContent,r.left-base.left,r.top-base.top,r.right-base.left,r.bottom-base.top]
  })
  const all=[...field.querySelectorAll('.line[data-points]')].map(e=>({name:e.dataset.ends.replace(' ',' → '),kind:e.closest('.scene')?e.dataset.ends:e.parentNode.classList[1],added:e.parentNode.classList.contains('added'),ends:e.dataset.ends.split(' '),pts:e.dataset.points.split(' ').map(p=>p.split(',').map(Number)),frecce:[...e.parentNode.querySelectorAll('path[transform^=translate]')].map(f=>f.getAttribute('transform').match(/-?[\d.]+/g).slice(0,2).map(Number))}))
  // Il verso si legge dalle punte disegnate: a quale capo della linea stanno.
  const punta=(l,id)=>{const [x,y]=l.ends[0]===id?l.pts[0]:l.pts.at(-1);return l.frecce.some(f=>Math.hypot(f[0]-x,f[1]-y)<3)}
  const parts=l=>l.pts.slice(1).map((q,i)=>{const p=l.pts[i];return {v:p[0]===q[0],h:p[1]===q[1],x:[Math.min(p[0],q[0]),Math.max(p[0],q[0])],y:[Math.min(p[1],q[1]),Math.max(p[1],q[1])]}})
  // Due linee possono avere un tratto in comune solo se vanno tutte dallo stesso componente o tutte verso di lui, e nessuna è a doppio senso:
  // altrimenti ci si legge un collegamento che non esiste.
  const rami=(l,o)=>{
   for(const id of l.ends)if(l.kind===o.kind&&o.ends.includes(id)&&l.frecce.length===1&&o.frecce.length===1&&punta(l,id)===punta(o,id)){
    const [p,q]=[l,o].map(k=>(k.ends[0]===id?[...k.pts]:[...k.pts].reverse()).map(c=>[...c]))
    if(p[0]+''!==q[0]+'')continue
    while(p.length>1&&q.length>1){
     const [a,b]=[p,q].map(k=>[k[1][0]-k[0][0],k[1][1]-k[0][1]]),m=a.map(Math.abs),n=b.map(Math.abs)
     if(Math.sign(a[0])!==Math.sign(b[0])||Math.sign(a[1])!==Math.sign(b[1]))break
     const x=m[0]+m[1],y=n[0]+n[1],to=x<y?p[1]:q[1]
     if(x<=y)p.shift();else p[0]=[...to]
     if(y<=x)q.shift();else q[0]=[...to]
    }
    return [{pts:p},{pts:q}]
   }
   return [l,o]
  }
  all.forEach((l,i)=>{
   if(l.pts.length>4)out.push(`linea con ${l.pts.length-2} curve: `+l.name)
   for(const s of parts(l)){
    if(!s.v&&!s.h)out.push('linea obliqua: '+l.name)
    for(const [id,x,y,right,bottom] of shut){const m=l.ends.includes(id)?-2:3;if(s.x[1]>x-m&&s.x[0]<right+m&&s.y[1]>y-m&&s.y[0]<bottom+m)out.push(`linea ${l.name} ${m>0?'sotto o contro':'dentro'} «${id}»`)}
   }
   // Il confine tra le zone si passa solo dal varco.
   const muro=field.querySelector('.wall'),varco=muro&&(field.querySelector(`.card[data-id="${data.views.livelli.gate}"]`)||field.querySelector(`.nest[data-group="${data.views.livelli.gate}"]`))
   if(varco){
    const w=muro.getBoundingClientRect(),v=varco.getBoundingClientRect(),su=w.height>w.width,c=su?w.left+w.width/2-base.left:w.top+w.height/2-base.top,[lo,hi]=su?[v.top-base.top,v.bottom-base.top]:[v.left-base.left,v.right-base.left]
    for(const s of parts(l)){const [a,b]=su?[s.x,s.y]:[s.y,s.x];if(a[0]<c-1&&a[1]>c+1&&(b[0]<lo-1||b[1]>hi+1))out.push(`linea ${l.name} attraversa il confine fuori dal varco`)}
   }
   // Le linee aggiunte da una scelta possono incrociare le altre, ma non corrervi sopra né fermarsi contro.
   for(const o of all.slice(i+1)){const scelta=l.added||o.added,[m,n]=rami(l,o);for(const s of parts(m))for(const t of parts(n)){
    if(s.v===t.v){const a=s.v?'x':'y',b=s.v?'y':'x';if(Math.abs(s[a][0]-t[a][0])<(scelta?5:8)&&s[b][1]>t[b][0]&&s[b][0]<t[b][1])out.push(`tratto condiviso ambiguo o linee sovrapposte: ${l.name} e ${o.name}`)}
    else if(s.x[1]>t.x[0]&&s.x[0]<t.x[1]&&s.y[1]>t.y[0]&&s.y[0]<t.y[1]&&!scelta)out.push(`linee che si incrociano: ${l.name} e ${o.name}`)
    else if(scelta&&m===l&&s.x[1]>=t.x[0]&&s.x[0]<=t.x[1]&&s.y[1]>=t.y[0]&&s.y[0]<=t.y[1]){
     const [su,giu]=s.v?[s,t]:[t,s],x=su.x[0],y=giu.y[0];if(Math.min(x-giu.x[0],giu.x[1]-x,y-su.y[0],su.y[1]-y)<4)out.push(`linee che si toccano senza attraversarsi: ${l.name} e ${o.name}`)
    }
   }}
  })
 }
 // Il racconto fisso non può occupare più di metà schermo né tagliare i comandi.
 for(const panel of document.querySelectorAll('.tell')){
  const style=getComputedStyle(panel)
  if(!panel.getClientRects().length||!['sticky','fixed'].includes(style.position)||style.bottom==='auto')continue
  const r=panel.getBoundingClientRect()
  if(r.height>innerHeight/2+2)out.push('racconto più alto di metà schermo')
  const foot=panel.querySelector('footer')?.getBoundingClientRect()
  if(foot?.height&&foot.bottom>r.bottom+1)out.push('comandi tagliati nel racconto')
 }
 return out
}

// Tutte le linee, ricalcolate dai dati senza passare dal motore: ognuna è disegnata oppure è dichiarata sotto la mappa.
// Un riquadro con collegamenti ma senza linee lo dice da solo.
function mancanti(){
 const out={errori:[],avvisi:[]},field=document.getElementById('atlasField')
 if(!field?.getClientRects().length||field.querySelector('.scene'))return out
 const A=data.views.livelli,side=+location.hash.split('-')[1]||0,v=A.compare?.[side]?.id,di=x=>x&&typeof x==='object'?x[v]:x
 const linea=id=>{const l=[];for(;id;id=di(A.nodes[id].in))l.push(id);return l}
 const zona=id=>{const l=linea(id);return l.includes(A.gate)?null:l.map(k=>A.nodes[k].zone).find(Boolean)}
 const visti=new Set([...field.querySelectorAll('.card,.frameHead')].map(e=>e.dataset.id)),aperto=field.querySelector('.frameHead')?.dataset.id
 const coppie=(sel,k)=>new Set([...document.querySelectorAll(sel)].flatMap(e=>{const [a,b]=e.dataset[k].split(' ');return [a+' '+b,b+' '+a]}))
 const fatte=coppie('#atlasField .line[data-ends]','ends'),dette=coppie('#atlasMissing:not([hidden]) [data-missing]','missing'),nome=id=>data.actors[id][1],toccati=new Map(),normali=new Set()
 for(const [da,a,,piu={}] of A.links){
  if(piu.in&&piu.in!==v)continue
  const p=linea(da),q=linea(a)
  if(aperto&&!p.includes(aperto)&&!q.includes(aperto))continue
  const x=p.find(k=>visti.has(k)),y=q.find(k=>visti.has(k))
  if(!x||!y){out.errori.push(`componente assente dalla mappa: ${nome(x?a:da)}`);continue}
  if(x===y)continue
  const zx=zona(x),zy=zona(y),tratti=A.gate&&x!==A.gate&&y!==A.gate&&zx&&zy&&zx!==zy?[[x,A.gate],[A.gate,y]]:[[x,y]]
  for(const [s,t] of tratti){
   const testo=`${nome(s)} → ${nome(t)}`,tipo=piu.kind==='risk'?'a rischio':piu.kind==='new'?'nuova':piu.main?'principale':'',fatta=fatte.has(s+' '+t)
   for(const k of [s,t])toccati.set(k,toccati.get(k)||fatta)
   if(fatta)continue
   if(!dette.has(s+' '+t))out.errori.push(`linea che manca senza avviso: ${testo} (${tipo||'normale'})`)
   else if(tipo)out.avvisi.push(`${testo} (${tipo})`);else normali.add(testo)
  }
 }
 const manca=out.avvisi.length||normali.size
 if(normali.size&&!location.hash.includes('/+'))out.avvisi.push('normali: '+[...normali].join(', '))
 for(const [id,ha] of toccati){
  const riquadro=field.querySelector(`.card[data-id="${id}"]`),detto=riquadro?.querySelector('.aside')
  if(riquadro&&!ha&&!detto)out.errori.push('sembra isolato: '+nome(id))
  if(riquadro&&!ha&&detto)out.avvisi.push('riquadro senza linee, segnalato: '+nome(id))
  if(ha&&detto)out.errori.push('segnalato senza linee, ma ne ha: '+nome(id))
 }
 if(/linee principali/.test(document.getElementById('atlasHint')?.textContent)!==Boolean(manca))out.errori.push('la legenda non dice il vero sulle linee nascoste')
 return out
}
// Percorsi senza salti: ogni passo parte da un componente già raggiunto e segue un collegamento della mappa, oppure lo dichiara.
function continuita(){
 const out=[],A=data.views.livelli
 for(const [n,r] of (A.paths||[]).entries())for(const v of A.compare?.map(c=>c.id)||['']){
  const passi=Array.isArray(r.steps)?r.steps:r.steps[v],visti=new Set(),di=x=>x&&typeof x==='object'?x[v]:x,dentro=(id,box)=>{for(;id;id=di(A.nodes[id].in))if(id===box)return true;return false}
  passi.forEach((p,i)=>{
   const [da,a,,esito]=p,piu=typeof p.at(-1)==='object'?p.at(-1):{},dove=`percorso ${n+1}${v&&' '+v}, passo ${i+1}: ${data.actors[da][1]} → ${data.actors[a][1]}`
   if(i&&!piu.start&&!visti.has(da))out.push(dove+' parte da un componente mai raggiunto e non lo dichiara (start)')
   if(!piu.attempt&&!A.links.some(([x,y,,o={}])=>(!o.in||o.in===v)&&(dentro(x,da)&&dentro(y,a)||dentro(x,a)&&dentro(y,da))))out.push(dove+' non ha un collegamento in mappa e non lo dichiara (attempt)')
   visti.add(da);if(esito!=='stop')visti.add(a)
  })
 }
 return out
}
// La scena di un percorso: posti e linee non cambiano da un passo all'altro, e di ogni componente si leggono i gruppi.
function scena(){
 const s=document.querySelector('#atlasField .scene');if(!s?.getClientRects().length)return null
 const A=data.views.livelli,[n,side]=s.dataset.scene.split('-').map(Number),passo=[...document.querySelectorAll('#atlasProgress button')].findIndex(b=>b.hasAttribute('aria-current'))+1,v=A.compare?.[side]?.id,di=x=>x&&typeof x==='object'?x[v]:x,errori=[],base=s.getBoundingClientRect(),r=A.paths[n-1],passi=Array.isArray(r.steps)?r.steps:r.steps[v]
 const nomi=new Set([...s.querySelectorAll('.nest')].map(e=>e.dataset.group)),fasce=[...s.querySelectorAll('.zoneName')].map(e=>e.textContent.toLowerCase())
 for(const id of new Set(passi.flatMap(p=>[p[0],p[1]]))){
  if(!s.querySelector(`.card[data-id="${id}"]`)&&!nomi.has(id))errori.push('manca nella scena: '+data.actors[id][1])
  for(let g=di(A.nodes[id].in);g;g=di(A.nodes[g].in))if(!nomi.has(g)&&!fasce.includes(data.actors[g][1].toLowerCase()))errori.push(`non si legge il gruppo ${data.actors[g][1]} di ${data.actors[id][1]}`)
 }
 for(const e of s.querySelectorAll('.card'))for(const g of s.querySelectorAll('.nest')){const a=e.getBoundingClientRect(),b=g.getBoundingClientRect(),dentro=(()=>{for(let k=e.dataset.id;k;k=di(A.nodes[k].in))if(k===g.dataset.group)return true})(),tocca=a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;if(Boolean(dentro)!==tocca)errori.push(`${e.dataset.id} ${dentro?'fuori dal suo gruppo':'dentro il gruppo sbagliato'}`)}
 const fatte=new Set([...s.querySelectorAll('.wire:is(.past,.now) .line')].flatMap(e=>e.dataset.ends.split(' ')))
 for(const p of passi.slice(0,passo))for(const id of [p[0],p[1]])if(!fatte.has(id))errori.push('un passo già fatto non è disegnato: '+id)
 if(!s.querySelector('.wire.now'))errori.push('il passo attuale non è in evidenza')
 return {chiave:n+'-'+side,errori,forma:JSON.stringify([...s.querySelectorAll('.card,.nest')].map(e=>{const r=e.getBoundingClientRect();return [e.dataset.id||e.dataset.group,Math.round(r.left-base.left),Math.round(r.top-base.top)]}).concat([...s.querySelectorAll('.line')].map(e=>[e.dataset.ends,e.dataset.points]).sort()))}
}
const disegno=()=>({linee:Object.fromEntries([...document.querySelectorAll('#atlasField .line')].map(e=>[e.dataset.ends,e.dataset.points])),riquadri:[...document.querySelectorAll('#atlasField .card')].map(e=>[e.dataset.id,e.offsetLeft,e.offsetTop].join()).sort().join(' ')})

// Un elemento con la stessa posizione nella pagina, le stesse classi e lo stesso stato si controlla una volta sola per tema.
function contrasti(temi){
 const out=[],visti=window.contrastiVisti??=new Set()
 const firma=el=>{let s='';for(let e=el;e&&e!==document.documentElement;e=e.parentElement)s+=e.tagName+'#'+e.id+'.'+(e.getAttribute('class')||'')+[...e.attributes].filter(a=>/^(aria-(pressed|current|checked|selected|expanded)|disabled|style|stroke|open)$/.test(a.name)).map(a=>a.name+a.value).join()+'>';return s}
 // Contrasto: 4,5 per il testo (3 se grande), 3 per simboli e linee. Ciò che è attenuato o disattivato non conta.
 const canvas=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
 const cache=new Map(),rgba=color=>{
  if(!cache.has(color)){canvas.clearRect(0,0,1,1);canvas.fillStyle=color;canvas.fillRect(0,0,1,1);const d=canvas.getImageData(0,0,1,1).data;cache.set(color,[d[0],d[1],d[2],d[3]/255])}
  return cache.get(color)
 }
 const light=c=>{const [r,g,b]=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
 const ratio=(a,b)=>{const [x,y]=[light(a),light(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
 function ground_of(el){ // sfondo pieno più vicino; null se l'elemento è attenuato o ha uno sfondo sfumato
  let color=null
  for(let e=el;e;e=e.parentElement){
   if(!color&&e.matches('.band')){const c=rgba(getComputedStyle(e.querySelector('.tone')).backgroundColor);if(c[3]>.95)color=c.slice(0,3)}
   const s=getComputedStyle(e)
   if(+s.opacity<1||e.disabled||s.visibility==='hidden')return null
   if(!color){const c=rgba(s.backgroundColor);if(c[3]>.95)color=c.slice(0,3);else if(c[3]>.05)return null}
  }
  return color||[255,255,255]
 }
 const open=[...document.querySelectorAll('dialog[open]')].at(-1),area=open||document.body
 const elementi=[...area.querySelectorAll('*')].map(el=>{
  if(el.closest('.zone.gate')&&!el.closest('.spot')||!el.getClientRects().length)return
  const mark=el.matches('svg[stroke]')||el.matches('.line,.wires>path:not(.target)[stroke]')
  const words=!el.closest('svg')&&[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())
  if(!mark&&!words)return
  const f=firma(el);if(visti.has(f))return
  visti.add(f);return [el,mark]
 }).filter(Boolean)
 const primo=document.documentElement.dataset.theme
 if(elementi.length)for(const tema of temi){document.documentElement.dataset.theme=tema;for(const [el,mark] of elementi){
  const back=ground_of(mark?el.closest('svg').parentElement:el);if(!back)continue
  const s=getComputedStyle(el),color=rgba(mark?s.stroke:s.color)
  if(color[3]<.95||mark&&(+s.opacity<1||s.strokeDasharray==='4px, 4px'||el.closest('.todo')))continue
  const size=parseFloat(s.fontSize),need=mark||size>=24||size>=18.6&&+s.fontWeight>=700?3:4.5,got=ratio(color.slice(0,3),back)
  if(got<need-.05)out.push(`tema ${tema}, contrasto ${got.toFixed(1)} invece di ${need}: `+(mark?'simbolo o linea in '+(el.closest('[id]')?.id||'pagina'):'«'+el.textContent.trim().slice(0,30)+'»'))
 }}
 document.documentElement.dataset.theme=primo
 return out
}

// Dove stanno i comandi del racconto: devono restare lì per tutta la vista.
function comandi(){
 return [...document.querySelectorAll('#prev,#next,#placePrev,#placeNext,#atlasPrev,#atlasNext,#controls button:first-child,#controls .primary,#undo')].filter(e=>e.getClientRects().length)
  .map(e=>{const r=e.getBoundingClientRect(),right=innerWidth<=850&&e.classList.contains('primary');return [e.id||e.parentElement.id+(right?' avanti':' '+e.className),Math.round(right?r.right:r.left),Math.round(r.bottom)]})
}

async function percorri(page,controlla,errore){
 // Scegliere non toglie linee e non sposta riquadri.
 const uguale=async(prima,dove)=>{const ora=await page.evaluate(disegno);if(ora.riquadri!==prima.riquadri)errore(dove+': i riquadri si sono spostati');for(const k in prima.linee)if(ora.linee[k]!==prima.linee[k])errore(`${dove}: la linea ${k} è ${ora.linee[k]?'cambiata':'sparita'}`)}
 const each=async(selector,then)=>{
  for(let i=0;i<await page.locator(selector).count();i++){await page.locator(selector).nth(i).click();await then(i)}
 }
 const visible=selector=>page.locator(selector).isVisible()
 await controlla('ingresso')
 if(await page.locator('#tree').count()){ // profilo review
  if(await visible('#showMap')){
   await page.click('#showMap')
   await each('#scenarios button',c=>each('#options button',m=>controlla(`mappa ${c+1}.${m+1}`)))
  }
  if(await visible('#showReview')){
   await page.click('#showReview');await page.locator('#progress button').first().click()
   for(let n=1;n<200;n++){
    await controlla('passo '+n)
    if((await page.textContent('#next')).includes('Ricomincia'))break
    await page.click('#next')
   }
  }
  if(await page.locator('#showPlaces').count()&&await visible('#showPlaces')){
   await page.click('#showPlaces')
   await each('#cases button',async c=>{
    if(!c)return controlla('luoghi, mappa')
    for(let n=1;n<200;n++){
     await controlla(`luoghi ${c}.${n}`)
     if((await page.textContent('#placeNext')).includes('Ricomincia'))break
     await page.click('#placeNext')
    }
   })
  }
  if(await page.locator('#showAtlas').count()&&await visible('#showAtlas')){ // livelli: ogni componente in ogni versione, i percorsi, le schede
   await page.click('#showAtlas')
   for(const e of await page.evaluate(continuita))errore(e)
   const ferma=()=>page.waitForFunction(()=>document.getElementById('atlasField').dataset.phase==='still')
   const versioni=Math.max(1,await page.locator('#atlasSides button').count()),nomi=await page.evaluate(()=>['0',...Object.keys(data.views.livelli.nodes)])
   for(let v=0;v<versioni;v++)for(const id of nomi){
    if(await page.evaluate(([v,id])=>{location.hash='#livelli-'+v+'-'+id;return atlas.nodes[id]&&typeof atlas.nodes[id].in==='object'&&atlas.nodes[id].in?.[atlas.compare[v].id]===null},[v,id]))continue
    await page.waitForFunction(([v,id])=>location.hash==='#livelli-'+v+'-'+id,[v,id]);await ferma()
    await controlla(`livelli ${v} ${id}`)
    if(id==='0'||id===nomi[1]){for(const g of [2,1]){await page.locator('#atlasGrain button').nth(g).click();await controlla(`livelli ${v} ${id}, dettaglio ${g+1}`)}await page.locator('#atlasGrain button').nth(0).click()}
    const linee=page.locator('#atlasTell .joins button:is(.plain,.risk,.new)')
    if(await linee.count()){const prima=await page.evaluate(disegno);await linee.first().click();await uguale(prima,`collegamento ${v} ${id}`);await controlla(`collegamento ${v} ${id}`);await page.locator('.linkBar button').click()}
    // Un componente scelto mostra le sue linee, il resto si attenua.
    const foglie=page.locator('#atlasField .card:not(.group):not(.gate)')
    if(id!=='0')for(let k=0;k<await foglie.count();k++){const prima=await page.evaluate(disegno);await foglie.nth(k).click();await uguale(prima,`scelto ${v} ${id}, ${k+1}`);await controlla(`scelto ${v} ${id}, ${k+1}`);await page.keyboard.press('Escape')}
   }
   const schede=page.locator('#atlasTabs button')
   for(let t=1;t<await schede.count();t++){
    await schede.nth(t).click()
    if(!await visible('#atlasRoutes')){await controlla('scheda '+t);continue}
    for(let v=0;v<versioni;v++){
     if(versioni>1)await page.locator('#atlasSides button').nth(v).click()
     await each('#atlasRoutes button',async r=>{
      for(let n=1;n<200;n++){
       await ferma();await controlla(`percorso ${v} ${r+1}.${n}`)
       if((await page.textContent('#atlasNext')).includes('Ricomincia'))break
       await page.click('#atlasNext')
      }
     })
    }
   }
  }
  if(await visible('#showStory')){await page.click('#showStory');await controlla('simulazione')}
 }else if(await page.locator('#board').count()){ // formato base
  const views=async()=>{
   await controlla('vista')
   await each('#tabs button',i=>controlla('scheda '+(i+1)))
   for(let n=0;n<20&&await page.locator('#actions button').count();n++){
    await page.locator('#actions button').first().click();await controlla('scelta '+(n+1))
   }
  }
  if(await page.locator('#modes button').count())await each('#modes button',views)
  else await views()
 }else if(await page.locator('#mail').count()){ // presentazione
  for(let n=1;n<80;n++){
   await controlla('scena '+n)
   for(let c=0;await page.isDisabled('#next')&&c<await page.locator('#choices button').count();c++)
    await page.locator('#choices button').nth(c).click()
   if(await page.isDisabled('#next'))break
   await page.click('#next')
  }
 }else throw Error('pagina non riconosciuta: non è stata percorsa')
}

async function apri(browser,url,dir,width){
 const found=[],avvisate=[]
 const page=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce',ignoreHTTPSErrors:true})
 const nome=width+' px'
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>found.push(nome+' errore: '+e.message))
 const response=await page.goto(url)
 if(response&&!response.ok())throw Error(url+' risponde '+response.status())
 let n=0,fermi={},forme={}
 await percorri(page,async where=>{
  if(where==='vista')fermi={} // un'altra vista può avere altri comandi
  const linee=await page.evaluate(mancanti),quadro=await page.evaluate(scena)
  if(quadro){linee.errori.push(...quadro.errori);const prima=forme[quadro.chiave]??=quadro.forma;if(prima!==quadro.forma)linee.errori.push('la scena si è mossa da un passo all’altro')}
  for(const l of new Set(linee.avvisi))avvisate.push(`${nome} ${where}: non disegnata, ma avvisata: ${l}`)
  for(const fault of new Set([...linee.errori,...await page.evaluate(guasti),...await page.evaluate(contrasti,TEMI)]))found.push(`${nome} ${where}: ${fault}`)
  for(const [id,x,y] of await page.evaluate(comandi)){
   const before=fermi[id]
   if(before&&(Math.abs(before[0]-x)>1||Math.abs(before[1]-y)>1))found.push(`${nome} ${where}: il comando ${id} si è spostato da ${before} a ${[x,y]}`)
   fermi[id]=[x,y]
  }
  n++
  if(dir)await page.screenshot({path:path.join(dir,`${width}-${String(n).padStart(3,'0')}.png`),fullPage:true})
 },e=>found.push(nome+' '+e))
 await page.close()
 return [[nome+': '+n+' viste controllate',...avvisate].join('\n'),found]
}
async function verifica(browser,url,dir){
 const runs=await Promise.all([390,1366].map(w=>apri(browser,url,dir,w)))
 for(const [line] of runs)console.log(line)
 return runs.flatMap(r=>r[1])
}
module.exports=verifica

if(require.main===module)(async()=>{
 const [target,dir]=process.argv.slice(2)
 if(!target)throw Error('uso: node verifica.cjs <pagina.html | indirizzo> [cartella-schermate]')
 if(dir)fs.mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const found=await verifica(browser,/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href,dir)
  console.log(found.length?found.join('\n'):'Nessun problema')
  process.exitCode=found.length?1:0
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exit(2)})
