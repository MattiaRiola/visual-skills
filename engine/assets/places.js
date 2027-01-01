// Vista luoghi: contenitori dentro zone, linee che girano attorno ai riquadri, casi a passi sulla stessa mappa.
const ground=$('ground'),spots={},boxes={},hostOf={}
const placeActor=id=>{const [kind,name,role,note]=data.actors[id];return {kind,name,role,note}}
const placeIds=p=>(p.groups||[]).flatMap(g=>g.actors)
const zoneOf=id=>id===places.gate?null:boxes[hostOf[id]||id].place.zone
const STOP='var(--bad-edge)'

// --- Contenitori -----------------------------------------------------------
function spot(parent,id,cls){
 const a=placeActor(id),emblem=data.emblems?.[id]
 const b=btn(parent,'',()=>zoom(1,[a.name,a.kind,a.note,id]),'spot '+cls)
 b.innerHTML='<span class="portrait">'+figure(a.kind,portrait(a.name))+(emblem?symbol(emblem).replace('<svg','<svg class="emblem"'):'')+'</span>'
 const words=add(b,'span','','words');add(words,'b',a.name);add(words,'small',a.role)
 b.dataset.id=id;spots[id]=b
 return b
}
function container(parent,place){
 const n=placeIds(place).length
 const box=add(parent,'div','','place'+(n?n===1?' pair':'':' solo'))
 spot(box,place.actor,'head')
 for(const g of place.groups||[]){
  const set=add(box,'div','','group')
  if(g.label)add(set,'div',g.label,'label')
  const grid=add(set,'div','','parts')
  for(const id of g.actors){spot(grid,id,'part');hostOf[id]=place.actor}
 }
 boxes[place.actor]={box,place}
}
function buildGround(){
 places.zones.forEach(([key,name],i)=>{
  if(i===1&&places.gate){
   const line=add(ground,'div','','zone gate')
   add(line,'i','','wall');const box=add(line,'div','','place solo');spot(box,places.gate,'head');add(line,'i','','wall far')
  }
  const zone=add(ground,'section','','zone tint'+i);zone.setAttribute('aria-label',name)
  add(zone,'div',name,'zoneName')
  const row=add(zone,'div','','spots'),list=places.places.filter(p=>p.zone===key),sizes=list.map(p=>placeIds(p).length)
  // Un contenitore molto più pieno degli altri prende la colonna larga, gli altri si impilano accanto.
  const big=Math.max(...sizes),rest=sizes.reduce((a,b)=>a+b,0)-big
  if(list.length>2&&big>4&&big>=rest){
   row.classList.add('main')
   container(add(row,'div','','wide'),list[sizes.indexOf(big)])
   const side=add(row,'div','','side')
   list.forEach((p,j)=>{if(j!==sizes.indexOf(big))container(side,p)})
  }else{
   const line=Math.min(4,list.length),widths=sizes.map(n=>n===1?2:Math.max(1,.3+Math.min(3,n)*.85))
   row.style.setProperty('--row',list.length>4?`repeat(${line},minmax(0,1fr))`:widths.map(w=>`minmax(0,${w}fr)`).join(' '))
   list.forEach(p=>container(row,p))
   if(list.length%2)row.classList.add('odd')
  }
 })
}

// --- Percorsi --------------------------------------------------------------
buildGround()
const wires=svg('svg',{class:'wires'},ground),flying=svg('svg',{class:'flying','aria-hidden':'true'},ground)
const {rect,inside,shown,field,trace,curve,solids}=router(ground,'.spot,.label,.zoneName,.wall')
// Se non c'è strada il passo resta leggibile con una linea dritta, e la mappa lo dichiara: verifica.cjs lo segnala.
function straight(a,b){
 ground.dataset.fault=[ground.dataset.fault,a.dataset.id+' → '+b.dataset.id].filter(Boolean).join(', ')
 const A=rect(a),B=rect(b)
 return [{x:A.x+A.w/2,y:A.y+A.h/2},{x:B.x+B.w/2,y:B.y+B.h/2}]
}
function badge(k,stop){
 const g=svg('g',{class:'badge'},flying),c=stop?STOP:ink(k)
 svg('rect',{x:-12,y:-12,width:24,height:24,rx:7,fill:'var(--card)',stroke:c,'stroke-width':1.6},g)
 svg('path',{d:shapes[k],transform:'translate(-8.5 -8.5) scale(.53)',fill:'none',stroke:c,'stroke-width':2.9,'stroke-linecap':'round','stroke-linejoin':'round'},g)
 return g
}
const putAt=(g,p)=>g.setAttribute('transform',`translate(${p.x} ${p.y})`)

let trips=[],taken=[],laid=''
// Un'etichetta di stato può allungare un riquadro: se succede le linee vanno ricalcolate.
const signature=()=>[...ground.querySelectorAll('.spot')].filter(shown).map(e=>Object.values(rect(e)).map(Math.round)).join()
function clearTrips(){
 wires.replaceChildren();flying.replaceChildren();trips=[];taken=[]
 delete ground.dataset.fault
 for(const n of Object.values(spots))n.classList.remove('touch','pass')
}
// Prepara le linee di un passo. Con un varco, chi cambia zona passa sempre da lì.
function lay(moves){
 clearTrips()
 for(const s of [wires,flying]){s.setAttribute('width',ground.clientWidth);s.setAttribute('height',ground.clientHeight)}
 laid=signature()
 if(!moves.length)return
 const f=field(),pairs={},gate=places.gate
 trips=moves.map(([a,b,k,text,stop])=>{
  const pair=[a,b].sort().join(),again=pairs[pair]||0;pairs[pair]=again+1
  const cross=Boolean(gate)&&a!==gate&&b!==gate&&zoneOf(a)!==zoneOf(b)
  const legs=(cross?[[a,gate],[gate,b]]:[[a,b]]).map(([p,q])=>{
   // Aggancio spostato a destra nei riquadri, dove di solito non c'è testo.
   const at=e=>e.classList.contains('part')?.82-.24*(again%3):.5
   const pts=trace(f,spots[p],spots[q],at(spots[p]),at(spots[q]))||straight(spots[p],spots[q])
   const color=stop?STOP:ink(k),group=svg('g',{class:'leg'},wires)
   const path=svg('path',{d:curve(pts),class:'line',stroke:color,fill:'none'},group)
   return {group,path,limit:path.getTotalLength(),color}
  })
  return {a,b,k,text,stop,legs,cross}
 })
 for(const m of trips)for(const leg of m.legs){
  if(m.stop){ // si ferma sul bordo di ciò che non può raggiungere
   const goal=hostOf[m.b]||m.b,wall=rect(goal===(hostOf[m.a]||m.a)||goal===gate?spots[m.b]:boxes[goal].box)
   let end=Math.max(4,leg.limit-4)
   for(let l=0;l<leg.limit;l+=3)if(inside(leg.path.getPointAtLength(l),wall)){end=Math.max(8,l-4);break}
   let d='';for(let l=0;l<=end;l+=3){const p=leg.path.getPointAtLength(l);d+=(l?'L':'M')+p.x+' '+p.y}
   leg.path.setAttribute('d',d);leg.limit=leg.path.getTotalLength();leg.path.style.strokeDasharray='5 5'
  }else{
   const tail=leg.path.getPointAtLength(leg.limit-6),end=leg.path.getPointAtLength(leg.limit)
   svg('path',{d:'M-8 -5.5L0 0L-8 5.5Z',fill:leg.color,transform:`translate(${end.x} ${end.y}) rotate(${Math.atan2(end.y-tail.y,end.x-tail.x)*180/Math.PI})`},leg.group)
  }
  inspectLink(leg.group,leg.path,m.k,'','',tripName(m)+' · '+m.text+(m.stop?' · '+ui.stop:''))
 }
}
const tripName=m=>placeActor(m.a).name+' → '+placeActor(m.b).name
const within=p=>({x:Math.max(14,Math.min(ground.clientWidth-14,p.x)),y:p.y})
// Punto della linea più libero, dove il simbolo resta senza coprire i nomi.
function restingPoint(m){
 const o=ground.getBoundingClientRect(),texts=[...ground.querySelectorAll('.words b,.words small,.label,.zoneName')].filter(shown).flatMap(e=>{
  const g=document.createRange();g.selectNodeContents(e)
  return [...g.getClientRects()].map(r=>({x:r.x-o.x,y:r.y-o.y,w:r.width,h:r.height}))
 })
 let win=null
 for(const leg of m.legs)for(let l=Math.min(10,leg.limit/2);l<=Math.max(leg.limit-8,leg.limit/2);l+=5)
  for(const [u,v] of leg.limit<40?[[19,0],[-19,0],[0,17],[0,-17]]:[[0,0],[16,0],[-16,0],[0,14],[0,-14]]){
   const q=leg.path.getPointAtLength(l),p={x:q.x+u,y:q.y+v}
   let free=20-(u||v?5:0);for(const r of solids())free=Math.min(free,8+Math.hypot(Math.max(r.x-p.x,0,p.x-r.x-r.w),Math.max(r.y-p.y,0,p.y-r.y-r.h)))
   if(texts.some(r=>inside(p,r,13)))free-=40
   for(const t of taken)free=Math.min(free,Math.hypot(p.x-t.x,p.y-t.y)-14)
   const score=free-Math.abs(l/leg.limit-.5)*3
   if(!win||score>win.score)win={score,p}
  }
 return within(win.p)
}
function settle(m){
 m.legs.forEach(l=>l.group.classList.remove('todo'))
 if(m.stop){
  const last=m.legs.at(-1),p=last.path.getPointAtLength(last.limit),g=svg('g',{class:'halt'},flying)
  svg('circle',{r:11,fill:STOP,stroke:'var(--card)','stroke-width':2},g);svg('path',{d:'M-4.5 -4.5l9 9m0-9l-9 9',stroke:'var(--card)','stroke-width':2.6,'stroke-linecap':'round'},g)
  putAt(g,p);taken.push(p)
 }
 const p=restingPoint(m);taken.push(p);putAt(badge(m.k,m.stop),p)
 if(m.cross)spots[places.gate].classList.add('pass')
 spots[m.a].classList.add('touch');if(!m.stop)spots[m.b].classList.add('touch')
}
let ride=null,frozen=false
// Ogni simbolo viaggia una volta sola, uno dopo l'altro, e si ferma. Con movimento ridotto si vede subito la fine.
function travel(moves,{onMove,onArrive,onEnd}){
 ride=null;frozen=false;lay(moves)
 if(reduced||!trips.length){trips.forEach(settle);onEnd();return}
 trips.forEach(m=>m.legs.forEach(l=>l.group.classList.add('todo')))
 let i=0,leg=0,gone=0,last=0,g=null
 const speed=Math.max(.16,trips.reduce((s,m)=>s+m.legs.reduce((t,l)=>t+l.limit,0),0)/4200),token=ride={}
 const tick=now=>{
  if(ride!==token)return
  const dt=last?Math.min(now-last,60):0;last=now
  if(!frozen){
   const m=trips[i],l=m.legs[leg]
   if(!g){g=badge(m.k,m.stop);g.classList.add('go');spots[m.a].classList.add('touch');l.group.classList.remove('todo');onMove(i)}
   gone=Math.min(l.limit,gone+dt*speed)
   putAt(g,within(l.path.getPointAtLength(gone)))
   if(gone>=l.limit){
    gone=0
    if(++leg<m.legs.length){spots[places.gate].classList.add('pass');m.legs[leg].group.classList.remove('todo')}
    else{g.remove();g=null;settle(m);if(!m.stop)onArrive(m.b);leg=0;if(++i>=trips.length){ride=null;onEnd();return}}
   }
  }
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
function setState(id,info){
 const n=spots[id],small=n.querySelector('small')
 const targets=[n,boxes[id]?.box].filter(Boolean)
 for(const t of targets)t.classList.remove(...Object.keys(stateMarks).map(k=>'is-'+k))
 small.className='';small.textContent=''
 if(!info){small.textContent=placeActor(id).role;return}
 for(const t of targets)t.classList.add('is-'+info[0])
 small.className='state';small.innerHTML=stateMark(info[0]);add(small,'span',info[1])
}

// --- Casi e passi ----------------------------------------------------------
const placePanel=dock($('places').querySelector('.tell'))
let caseIndex=-1,stepIndex=0,playing=false,reading=0
const caseOf=()=>places.cases[caseIndex]
const stepOf=()=>caseOf()?.steps[stepIndex]
const involved=places.cases.map(c=>{
 const ids=new Set()
 for(const s of c.steps){
  for(const id in s.status)ids.add(id)
  for(const [a,b] of s.moves||[]){ids.add(a);ids.add(b);if(places.gate&&zoneOf(a)!==zoneOf(b))ids.add(places.gate)}
 }
 return ids
})
const caseTabs=[null,...places.cases].map((c,i)=>{
 const b=btn($('cases'),'',()=>pickCase(i-1))
 if(c?.icon)b.innerHTML=symbol(c.icon)
 add(b,'span',c?c.label:ui.whole);if(c)b.title=c.title
 return b
})
$('cases').style.setProperty('--tabs',caseTabs.length>5?Math.ceil(caseTabs.length/2):caseTabs.length)
function placePage(){
 const s=stepOf()||places
 return {...s,deep:s.detail,name:caseOf()?.label||ui.whole,caption:s.title}
}
const placeName=()=>caseOf()?caseOf().title+' · '+stepOf().title:places.title
const placeMark=()=>caseIndex<0?'luoghi-0-0':'luoghi-'+(caseIndex+1)+'-'+(stepIndex+1)
function haltPlay(){clearTimeout(reading);playing=false;$('placePlay').textContent='▶ Riproduci'}
// Pausa vera: ferma il simbolo dov'è e l'attesa di lettura.
function holdPlaces(){if(playing){haltPlay();frozen=true}}
function closePlaces(){haltPlay();ride=null;$('places').hidden=true;$('showPlaces').setAttribute('aria-pressed',false)}
function openPlaces(c=caseIndex,s=stepIndex){
 stop();hideTip();if(workshop)abortStory()
 if(atlas)atlasView.close()
 overview=false;$('story').hidden=$('map').hidden=$('reading').hidden=true;$('places').hidden=false
 for(const name of ['showMap','showReview','showStory','showPlaces','showAtlas'])$(name).setAttribute('aria-pressed',name==='showPlaces')
 window.scrollTo(0,0);pickCase(c,s)
}
$('showPlaces').onclick=()=>openPlaces()
function pickCase(c,s=0){
 haltPlay();ride=null;hideTip();clearTrips()
 caseIndex=c;stepIndex=s
 const ids=involved[c],whole=c<0
 caseTabs.forEach((b,j)=>j===c+1?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))
 $('places').classList.toggle('inCase',!whole)
 $('placeBar').hidden=whole;$('caseList').hidden=!whole
 for(const id in spots)setState(id,whole?places.status?.[id]:null)
 for(const [id,n] of Object.entries(spots))n.classList.toggle('away',!whole&&n.classList.contains('part')&&!ids.has(id))
 const absent=[]
 for(const [id,{box,place:p}] of Object.entries(boxes)){
  const out=!whole&&!ids.has(id)&&!placeIds(p).some(k=>ids.has(k))
  box.classList.toggle('away',out);if(out)absent.push(placeActor(id).name)
 }
 for(const g of ground.querySelectorAll('.group'))g.classList.toggle('away',!whole&&!g.querySelector('.part:not(.away)'))
 const note=$('placeNote');note.replaceChildren()
 if(absent.length)add(note,'span',ui.absent+absent.join(', ')+'.')
 const more=whole?places.note:caseOf().note
 if(more)add(note,'span',more)
 if(!whole){
  $('placeProgress').replaceChildren()
  caseOf().steps.forEach((s,j)=>{const b=btn($('placeProgress'),'',()=>{haltPlay();showStep(j)});b.title=s.title;b.setAttribute('aria-label','Passo '+(j+1)+': '+s.title)})
  showStep(s);return
 }
 $('placeStep').textContent=ui.whole;tellStep(places)
 $('trip').replaceChildren();add($('trip'),'span','Seleziona un elemento per esplorarlo')
 state($('placeStatus'),null)
 placePanel.keep(()=>null)
}
function tellStep(s){
 $('placeHead').textContent=s.title;$('placeText').textContent=s.text
 $('placeMore').hidden=!s.why
 nav.mark()
}
places.cases.forEach((c,i)=>{
 const b=btn($('caseList'),'',()=>pickCase(i))
 if(c.icon)b.innerHTML=symbol(c.icon)
 const t=add(b,'span');add(t,'b',c.title);if(c.text)add(t,'small',c.text)
})
function showStep(n){
 hideTip();clearTimeout(reading)
 const steps=caseOf().steps,s=steps[n],before=steps[n-1]?.status||{},now=s.status||{},moves=s.moves||[]
 stepIndex=n
 $('placeStep').textContent='Passo '+(n+1)+' di '+steps.length+' · '+caseOf().title
 tellStep(s);state($('placeStatus'),null)
 Array.from($('placeProgress').children).forEach((b,j)=>{b.classList.toggle('past',j<n);if(j===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})
 $('placePrev').disabled=!n;$('placeNext').textContent=n===steps.length-1?'↺ Ricomincia':'Avanti →'
 const lines=$('trip');lines.replaceChildren()
 if(!moves.length)add(lines,'span','In questo passo non viaggia niente')
 for(const [a,b,k,text,stop] of moves){
  const row=add(lines,'span','','move'+(stop?' stop':''));row.innerHTML=stop?'<i aria-hidden="true">✕</i>':symbol(k)
  const t=add(row,'span');add(t,'b',tripName({a,b}));t.append(' '+text+(stop?' · '+ui.stop:''))
 }
 // Ciò che era già vero resta visibile mentre il messaggio viaggia; il resto arriva con lui.
 for(const id in spots)setState(id,now[id]&&before[id]?.join()===now[id].join()?now[id]:null)
 ground.dataset.phase='moving'
 travel(moves,{
  onMove:i=>Array.from(lines.children).forEach((e,j)=>e.classList.toggle('now',i===j)),
  onArrive:id=>{if(now[id])setState(id,now[id])},
  onEnd(){
   Array.from(lines.children).forEach(e=>e.classList.remove('now'))
   for(const id in now)setState(id,now[id])
   state($('placeStatus'),s.notice)
   if(laid!==signature())redraw()
   followTrip();ground.dataset.phase='still';queue()
  }})
 followTrip()
}
function redraw(){lay(stepOf()?.moves||[]);trips.forEach(settle)}
function followTrip(){
 placePanel.keep(()=>{
  if(!inPlaces()||caseIndex<0)return null
  const list=[...wires.querySelectorAll('.line'),...ground.querySelectorAll('.touch,[class*=is-]:not(.is-idle)'),...trips.filter(m=>m.stop).map(m=>spots[m.b])].filter(shown).map(e=>e.getBoundingClientRect())
  return list.length?[Math.min(...list.map(r=>r.top))-4,Math.max(...list.map(r=>r.bottom))+4]:null
 })
}
function queue(){
 if(!playing)return
 const s=stepOf();clearTimeout(reading)
 reading=setTimeout(()=>{if(stepIndex<caseOf().steps.length-1)showStep(stepIndex+1);else haltPlay()},Math.max(3500,(s.title.length+s.text.length)*42))
}
$('placePlay').onclick=()=>{
 if(playing)return holdPlaces()
 playing=true;$('placePlay').textContent='Ⅱ Pausa'
 if(ride)frozen=false
 else if(stepIndex===caseOf().steps.length-1)showStep(0)
 else queue()
}
$('placePrev').onclick=()=>{haltPlay();if(stepIndex)showStep(stepIndex-1)}
$('placeNext').onclick=()=>{haltPlay();showStep((stepIndex+1)%caseOf().steps.length)}
$('placeMore').onclick=()=>zoom(2,null)
$('placeRefs').onclick=()=>zoom(3,null)
// Nel dettaglio di un elemento: i casi in cui compare.
function seenIn(box,id){
 const list=places.cases.map((c,i)=>[c,i]).filter(([,i])=>involved[i].has(id))
 if(!list.length)return
 add(box,'small','Vedilo nei casi')
 for(const [c,i] of list)btn(box,c.title,()=>{
  zoom(0);pickCase(i,Math.max(0,c.steps.findIndex(s=>s.status?.[id]||s.moves?.some(m=>m[0]===id||m[1]===id))))
 })
}
document.addEventListener('keydown',e=>{
 if(!inPlaces()||caseIndex<0||document.querySelector('dialog[open]:not([inert])')||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowRight')$('placeNext').click()
 if(e.key==='ArrowLeft')$('placePrev').click()
})
// Una parola di stato può cambiare l'altezza durante il viaggio: ci pensa onEnd. Il passo riparte solo se cambia la larghezza.
let groundWidth=0
new ResizeObserver(()=>{
 const width=ground.clientWidth
 if(!width)return
 const wider=groundWidth&&width!==groundWidth;groundWidth=width
 if(caseIndex<0)return
 if(!ride){if(laid!==signature())redraw()}
 else if(wider){haltPlay();showStep(stepIndex)}
}).observe(ground)
