function add(parent,tag,text='',cls=''){const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e}
function btn(parent,label,fn,cls=''){const b=add(parent,'button',label,cls);b.onclick=fn;return b}
const $=id=>document.getElementById(id)
const data=JSON.parse($('data').textContent)
const labels={essenziale:'Sintesi',schema:'Schema',storia:'Storia',simula:'Simulazione'}
const states={ok:'✓ Completato',wait:'Ⅱ In attesa',alert:'⚠ Conflitto',idle:'Inattivo'}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const story=dock(document.querySelector('.tell'))
const paths={}, board=$('board'),lens=$('lens')
let mode=Object.keys(data.views)[0],timer,detail=[],drawn=false
for(const key of Object.keys(data.views)){
 paths[key]=[0]
 if(Object.keys(data.views).length>1)btn($('modes'),labels[key],()=>{mode=key;draw()}).dataset.mode=key
}
const at=()=>paths[mode][paths[mode].length-1]
const current=()=>data.views[mode][at()]
function jump(i){if(mode==='simula')paths[mode].push(i);else paths[mode]=[i];draw()}
function stop(){clearTimeout(timer);timer=null;if($('play'))$('play').textContent='▶ Riproduci'}
function play(){
 $('play').textContent='Ⅱ Pausa'
 timer=setTimeout(()=>{jump(at()+1);if(at()+1<data.views[mode].length)play()},10000)
}
function inspect(key){
 stop()
 if(typeof hideTip==='function')hideTip()
 detail.push(key)
 const f=current(),box=$('zoom')
 box.replaceChildren()
 const actor=data.actors[key]
 add(box,'h2',key===':refs'?'Fonti':actor?actor[1]:f.title).id='zoomTitle'
 if(key===':refs'){
  for(const id of f.refs){
   const [label,url]=data.sources[id],e=add(box,url?'a':'p',label)
   if(url){e.href=url;e.target='_blank';e.rel='noopener noreferrer';add(e,'small',url)}
  }
 }else{
  if(actor)add(box,'div').innerHTML=portrait(key)
  add(box,'p',actor?actor[3]||actor[2]:f.detail)
  if(actor&&f.detail)btn(box,'Approfondisci →',()=>inspect(':detail'))
  if(f.refs?.length)btn(box,'Fonti →',()=>inspect(':refs'))
 }
 if(!lens.open)lens.showModal()
 if(!reduced)box.animate([{transform:'scale(.88)',opacity:.2},{transform:'scale(1)',opacity:1}],{duration:220})
 lens.scrollTop=0;$('back').focus();nav.mark()
}
function up(){detail.pop();if(detail.length)inspect(detail.pop());else lens.close()}
$('back').onclick=up
$('close').onclick=()=>{detail=[];lens.close()}
lens.oncancel=e=>{e.preventDefault();up()}
// L'evento arriva dopo: nel frattempo il dettaglio può essersi già riaperto.
lens.onclose=()=>{if(!lens.open)detail=[];nav.mark()}
function portrait(id){
 const peers=Object.keys(data.actors).filter(key=>data.actors[key][0]==='user')
 return sprite(data.actors[id][0],['','alt','third'][peers.indexOf(id)%3]||'')
}
function wires(){
 if(board.hidden||!board.clientWidth)return
 board.querySelector('.wires')?.remove()
 const layer=svg('svg',{class:'wires',width:board.scrollWidth,height:board.clientHeight},board)
 const bounds=board.getBoundingClientRect()
 bounds.x-=board.scrollLeft

 for(const [i,[a,b,k,label]] of (current().edges||[]).entries()){
  const l=$('node-'+a).getBoundingClientRect(),r=$('node-'+b).getBoundingClientRect()
  let x=l.left+l.width/2-bounds.left,u=r.left+r.width/2-bounds.left
  const down=r.top>l.bottom,up=r.bottom<l.top
  const y=(down?l.bottom:up?l.top:l.top+l.height/2)-bounds.top
  const v=(down?r.top:up?r.bottom:r.top+r.height/2)-bounds.top
  const mid=(y+v)/2
  let d
  if(!up&&!down){
   const sign=Math.sign(u-x)
   x+=sign*l.width/2;u-=sign*r.width/2
   const high=Math.min(l.top,r.top)-bounds.top-15
   d='M'+x+' '+y+' V'+high+' H'+u+' V'+v
  }else if(up||Math.abs($('node-'+a).parentElement.dataset.row-$('node-'+b).parentElement.dataset.row)>1){
   const side=x+u>board.scrollWidth?board.scrollWidth-14:14,s=down?12:-12
   d='M'+x+' '+y+' v'+s+' H'+side+' V'+(v-s)+' H'+u+' V'+v
  }else d='M'+x+' '+y+' C'+x+' '+mid+' '+u+' '+mid+' '+u+' '+v
  const path=svg('path',{d,stroke:ink(k),fill:'none','stroke-width':2.2},layer)
  const tipY=v+(up?8:-8)
  svg('path',{d:'M'+u+' '+v+' L'+(u-5)+' '+tipY+' h10Z',fill:ink(k)},layer)
  const from=data.actors[a][1],to=data.actors[b][1]
  inspectLink(layer,path,k,from,to,from+' → '+to+' · '+(label||payload[k]))
  packet(layer,path,k,i,.88,mode!=='schema')
 }
}
function draw(){
 stop();drawn=true
 if(typeof hideTip==='function')hideTip()
 const frames=data.views[mode],f=current(),i=at(),sim=mode==='simula'
 document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',mode===b.dataset.mode))
 const tabs=$('tabs'),actions=$('actions'),foot=$('controls'),inspectors=$('inspect')
 for(const e of [tabs,actions,foot,inspectors,board,$('chart')])e.replaceChildren()
 if(!sim&&frames.length>1)frames.forEach((frame,j)=>{
  const b=btn(tabs,frame.title,()=>jump(j))
  if(i===j)b.setAttribute('aria-current','step')
  if(mode==='schema'&&frame.summary)add(b,'small',frame.summary)
 })
 $('marker').textContent=labels[mode]+(sim?' · Passaggio '+paths[mode].length:' · '+(i+1)+' / '+frames.length)
 $('heading').textContent=f.title;$('body').textContent=f.text
 board.hidden=!f.nodes?.length
 board.classList.toggle('loop',mode==='schema')
 $('guide').textContent=f.choices?.some(c=>c[3])?'Trascina l’incarico o seleziona prima il ticket e poi il destinatario.':board.hidden?'Percentuali':sim?'Attiva i personaggi evidenziati o scegli un’azione.':'Seleziona un elemento o passa sui collegamenti.'
 $('figure').hidden=board.hidden&&!f.chart?.length
 $('layout').classList.toggle('plain',$('figure').hidden)
 let pending
 function select(choice){
  pending=choice
  board.querySelectorAll('.actor').forEach(node=>node.classList.toggle('drop',node.id==='node-'+choice[3]))
  $('guide').textContent=choice[0]+' → seleziona '+data.actors[choice[3]][1]
 }
 function activate(id,choice){
  if(pending?.[3]===id)return jump(pending[1])
  if(!choice)return inspect(id)
  if(choice[3])return select(choice)
  jump(choice[1])
 }
 for(const [row,ids] of (f.nodes||[]).entries()){
  const lane=add(board,'div','','lane');lane.dataset.row=row;lane.style.setProperty('--size',ids.length)
  for(const id of ids){
   const [,name,role]=data.actors[id],state=f.status?.[id]
   const choice=f.choices?.find(c=>c[2]===id)
   const b=btn(lane,'',()=>activate(id,choice),'actor '+(state||'')+(choice?' trigger':''))
   b.id='node-'+id;b.innerHTML=portrait(id)
   add(b,'b',name);add(b,'small',role)
   if(state)add(b,'span',states[state])
   if(choice)btn(inspectors,name+' ＋',()=>inspect(id))
   tip(b,choice?choice[0]:name+' · '+role)
   if(choice?.[3]){
    b.draggable=true
    b.ondragstart=e=>{select(choice);e.dataTransfer.setData('text/plain',id)}
   }
   b.ondragover=e=>{if(pending?.[3]===id)e.preventDefault()}
   b.ondrop=e=>{
    e.preventDefault()
    if(pending?.[3]===id&&pending[2]===e.dataTransfer.getData('text/plain'))jump(pending[1])
   }
  }
 }
 for(const [label,value] of f.chart||[]){
  const bar=add($('chart'),'div',label+' · '+value+'%')
  add(bar,'i').style.width=value+'%'
 }
 if(f.detail)btn(inspectors,'Approfondisci',()=>inspect(':detail'))
 if(f.refs?.length)btn(inspectors,'Fonti ↗',()=>inspect(':refs'))
 for(const [label,dest] of f.choices||[])btn(actions,label,()=>jump(dest),'primary')
 if(sim){
  btn(foot,'← Indietro',()=>{paths[mode].pop();draw()}).disabled=paths[mode].length===1
  btn(foot,'↺ Ricomincia',()=>{paths[mode]=[0];draw()})
  if(paths[mode].length>1)btn(foot,'Cronologia',()=>{
   stop();detail=[':log'];const box=$('zoom');box.replaceChildren();add(box,'h2','Cronologia').id='zoomTitle'
   paths[mode].forEach((n,j)=>add(box,'p',(j+1)+' · '+frames[n].title));lens.showModal();nav.mark()
  })
 }else if(frames.length>1){
  btn(foot,'← Indietro',()=>jump(i-1)).disabled=!i
  if(mode==='storia'){const b=btn(foot,'▶ Riproduci',()=>timer?stop():play(),'play');b.id='play';b.disabled=i===frames.length-1}
  btn(foot,i===frames.length-1?'↺ Ricomincia':f.action||'Avanti →',()=>jump((i+1)%frames.length),'primary')
 }
 nav.mark()
 // Racconto fisso solo dove si procede a passi accanto a un disegno.
 $('layout').classList.toggle('steps',(mode==='storia'||sim)&&!board.hidden)
 wires()
 story.keep(()=>{if(!$('layout').classList.contains('steps'))return null;const r=board.getBoundingClientRect();return [r.top,r.bottom]})
}
new ResizeObserver(wires).observe(board)
$('title').textContent=document.title=data.title;$('intro').textContent=data.intro
// L'indirizzo dice vista e passo, poi il dettaglio aperto: #schema-1/ada/+dettaglio
const spot=()=>'#'+mode+'-'+paths[mode].join('.')
const levels={':detail':'+dettaglio',':refs':'+fonti'}
const above=()=>detail[0]===':log'?'':detail.map(k=>'/'+(levels[k]||k)).join('')
function openAt(hash){
 const [root,...rest]=hash.split('/'),before=spot()
 const match=root.match(/^#([a-z]+)-(\d+(?:\.\d+)*)$/)
 if(match&&Object.hasOwn(data.views,match[1])){
  const path=match[2].split('.').map(Number),frames=data.views[match[1]]
  const valid=match[1]==='simula'?path[0]===0&&path.every((n,i)=>!i||frames[path[i-1]]?.choices?.some(c=>c[1]===n)):path.length===1&&frames[path[0]]
  if(valid){mode=match[1];paths[mode]=path}
 }
 if(lens.open){lens.close();detail=[]}
 if(!drawn||spot()!==before)draw()
 const f=current(),keys=rest.map(part=>Object.keys(levels).find(k=>levels[k]===part)||part)
 if(keys.length&&keys.every(k=>k===':detail'?f.detail:k===':refs'?f.refs?.length:f.nodes?.flat().includes(k))){
  detail=keys.slice(0,-1);inspect(keys.at(-1))
 }
}
installRequests(()=>{stop();return {available:Object.keys(data.views),title:data.title,position:labels[mode]+' · '+current().title+' · '+data.source}})
openAt(location.hash)
// Nella storia e nella simulazione i passi non sono viste: si percorrono con Avanti e Indietro della pagina.
nav.start({lens,open:openAt,up:()=>{if(lens.open)up()},
 where:()=>({key:(mode==='storia'||mode==='simula'?mode:mode+'-'+at())+(above()||(lens.open?'/+registro':'')),hash:spot()+above()})})
