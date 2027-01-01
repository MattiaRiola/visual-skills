// Vista livelli: gruppi che si aprono fino al singolo componente. Le linee si raggruppano sul livello visibile.
const atlasView=atlas&&(()=>{
const field=$('atlasField'),tellBox=$('atlasTell'),panel=dock($('atlasStage').querySelector('.tell'))
const sides=atlas.compare||[{id:'',label:''}],nodes=atlas.nodes,routes=atlas.paths||[],sheets=atlas.sheets||[]
const words={ok:'a posto',wait:'da migliorare',alert:'da sistemare',new:'nuovo o cambiato',idle:'spento',stop:'bloccato',...atlas.words}
const outcomes={ok:'Va bene',wait:'Attenzione',alert:'Rischio: passa',stop:'Bloccato'}
for(const k in outcomes)if(atlas.words?.[k])outcomes[k]=atlas.words[k]
const ids=Object.keys(nodes)
// Dove si trova il lettore. node '' è la mappa intera.
const S={tab:'map',side:0,node:'',grain:1,sel:'',pick:'',route:0,step:0,card:''}
const versioned=(v,side=S.side)=>v&&typeof v==='object'?v[sides[side].id]:v
const parentOf=(id,side)=>{const p=versioned(nodes[id].in,side);return p===undefined?'':p}
const exists=(id,side)=>!id||Object.hasOwn(nodes,id)&&parentOf(id,side)!==null
const title=id=>id?data.actors[id][1]:atlas.root
const childrenOf=(id,side)=>ids.filter(k=>parentOf(k,side)===id)
// Dal livello più alto al componente, compreso.
function lineage(id,side){const list=[];while(id){list.unshift(id);id=parentOf(id,side)}return list}
const inside=(id,box,side)=>!box||lineage(id,side).includes(box)
const leaves=(id,side)=>{const c=childrenOf(id,side);return c.length?c.flatMap(k=>leaves(k,side)):[id]}
const stateOf=(id,side)=>versioned(nodes[id].state,side)
const chip=(k,text)=>{const e=document.createElement('span');e.className='chip is-'+k;e.innerHTML=stateMark(k);add(e,'span',text);return e}
// Lo stato che pesa di più nel gruppo, lui compreso. I conteggi stanno solo nel pannello.
function summary(id,side){
 const states=[id,...descendants(id,side)].map(k=>stateOf(k,side)),k=['alert','wait','new','ok','idle'].find(k=>states.includes(k))
 return k?[k,words[k]]:null
}
const descendants=(id,side)=>childrenOf(id,side).flatMap(k=>[k,...descendants(k,side)])

// Zone: il fondo su cui stanno i componenti. Il varco sta sul confine tra le due.
const zones=atlas.zones||[],gate=atlas.gate
const zoneOf=(id,side)=>{const line=lineage(id,side);if(!zones.length||line.includes(gate))return null;return line.map(k=>nodes[k].zone).filter(Boolean).at(-1)??null}

// --- Collegamenti ----------------------------------------------------------
const links=atlas.links.map(([from,to,text,more={}])=>({from,to,text,...more}))
const live=side=>links.filter(l=>!l.in||l.in===sides[side].id)
// Riquadro che rappresenta un componente quando è aperto `node`: sé stesso, il gruppo che lo contiene o quello aperto.
function seatOf(id,node,side){
 const line=lineage(id,side)
 if(!node)return line[0]
 const i=line.indexOf(node)
 if(i>=0)return line[i+1]||node
 const open=lineage(node,side)
 return line.find(k=>!open.includes(k))||id
}
const worst=list=>list.some(l=>l.kind==='risk')?'risk':list.some(l=>l.kind==='new')?'new':'plain'
// Con un varco, chi cambia zona passa da lì: il collegamento compare sui due tratti, prima e dopo.
function legs(a,b,side){
 const p=zoneOf(a,side),q=zoneOf(b,side)
 return gate&&a!==gate&&b!==gate&&p&&q&&p!==q&&exists(gate,side)?[[a,gate],[gate,b]]:[[a,b]]
}
function bundles(node,side){
 const found=new Map()
 for(const l of live(side)){
  if(!inside(l.from,node,side)&&!inside(l.to,node,side))continue
  const x=seatOf(l.from,node,side),y=seatOf(l.to,node,side)
  if(x===y)continue
  for(const [a,b] of legs(x,y,side)){
   const back=found.has(b+'.'+a),key=back?b+'.'+a:a+'.'+b
   if(!found.has(key))found.set(key,{key,a,b,list:[],there:false,back:false})
   const one=found.get(key);one.list.push(l);one[back?'back':'there']=true
  }
 }
 return [...found.values()].map(b=>({...b,kind:worst(b.list)}))
}
// Prima i rischi, le novità e il flusso principale; le altre linee si disegnano dove c'è posto.
const atRest=b=>b.kind!=='plain'||b.list.some(l=>l.main)
const touches=(b,id,side)=>b.list.some(l=>inside(l.from,id,side)||inside(l.to,id,side))

// --- Posti -----------------------------------------------------------------
// Disposizioni possibili, dalla più promettente. Tutte le righe hanno le stesse colonne e i posti valgono per tutte le
// versioni, così il confronto è alla pari. Con `lead` il componente con più linee importanti sta da solo, in cima o in fondo
// al gruppo; per un componente aperto da solo, i vicini si dividono sopra e sotto.
function layouts(node,columns,lead,more){
 // 'mid': il varco sta nel corridoio centrale, così le righe lontane lo raggiungono senza curve in più.
 const mid=lead==='mid';if(mid){lead='';if(columns%2||!gate||!node||node===gate)return []}
 const all=new Map(),weight=new Map()
 sides.forEach((_,v)=>{
  if(!exists(node,v))return
  for(const k of childrenOf(node,v))all.set(k,{id:k,child:true,zone:zoneOf(k,v)})
  for(const b of bundles(node,v)){
   for(const k of [b.a,b.b])if(k!==node&&!all.has(k))all.set(k,{id:k,child:false,zone:zoneOf(k,v)})
   const old=weight.get(b.key)||[b.a,b.b,0,[]];old[2]=Math.max(old[2],atRest(b)?3:1);if(atRest(b))old[3][v]=b.kind+Number(b.there)+Number(b.back);weight.set(b.key,old)
  }
 })
 // Un vicino può essere figlio in un'altra versione: vince il figlio.
 const v0=Math.max(0,sides.findIndex((_,v)=>exists(node,v))),items=[...all.values()],strips=[]
 const own=node?zoneOf(node,v0):null,kids=items.filter(i=>i.child&&i.id!==gate),near=z=>items.filter(i=>!i.child&&i.id!==gate&&(i.zone??null)===z)
 const need=n=>Math.ceil(n/columns)
 const busy=id=>[...weight.values()].filter(([a,b,w])=>w===3&&(a===id||b===id)).length,hub=lead&&node&&kids.length&&[...kids].sort((a,b)=>busy(b.id)-busy(a.id))[0]
 if(lead&&(kids.length?!hub||busy(hub.id)<3||kids.length<3:lead==='bottom'||need(items.length-1)<3))return []
 let row=0
 const strip=(kind,zone,list,rows)=>{
  if(!rows)return
  const s={kind,zone,from:row,rows};strips.push(s);row+=rows
  for(const it of list)it.slots=[...(it.slots||[]),...Array.from({length:rows*columns},(_,i)=>[s.from+Math.floor(i/columns),i%columns])]
 }
 const frame=z=>{
  if(!hub)return strip('frame',z,kids,Math.max(1,need(kids.length)))
  const rest=kids.filter(k=>k!==hub),from=row,rows=need(rest.length)
  if(lead==='top')row++
  strip('frame',z,rest,rows);strips.at(-1).from=from;strips.at(-1).rows=rows+1
  hub.slots=[[lead==='top'?from:from+rows,(columns-1)/2]];row=from+rows+1
 }
 const around=z=>{const n=near(z);strip('tiles',z,n,kids.length||!lead?Math.min(1,n.length):Math.ceil(need(n.length)/2));frame(z);strip('tiles',z,n,need(n.length))}
 const order=zones.length?zones.map(z=>z[0]):[null]
 order.forEach((z,i)=>{
  if(!node){const list=kids.filter(k=>(k.zone??null)===z);strip('tiles',z,list,need(list.length))}
  else if(z===own)around(z)
  else strip('tiles',z,near(z),need(near(z).length))
  if(i||!gate)return
  if(node&&own===null)around(null)
  else if(all.has(gate)){strip('gate',null,[all.get(gate)],1);if(mid)all.get(gate).slots=[[row-1,(columns-1)/2]]}
 })
 // Un componente aperto da solo occupa la riga della cornice: è lui il centro delle linee.
 if(node&&!kids.length){const f=strips.find(s=>s.kind==='frame');items.push({id:node,slots:[[f.from,(columns-1)/2]]})}
 const placed=items.filter(i=>i.slots),few=placed.length<10,child=new Set(items.filter(i=>i.child).map(i=>i.id))
 return arrange(placed,[...weight.values()],columns,strips.find(s=>s.kind==='frame')?.from,few&&more?40:14).slice(more?4:0,more?few?24:8:4).map(({at,cost})=>({strips,at,child,columns,hub:hub?.id,cost:cost+3*row+columns}))
}
const plans=new Map(),RANK={risk:100,new:60,plain:60}
const rank=b=>atRest(b)?RANK[b.kind]:5
// Prova le disposizioni disegnandole fuori vista, in tutte le versioni, e tiene quella che lascia fuori meno linee importanti.
// È un generatore: in anticipo si lavora a pezzetti, senza bloccare la pagina; se serve subito si va fino in fondo.
const planName=node=>node+'|'+(narrow()?2:field.clientWidth>760)
function planFor(node){
 const name=planName(node);if(!plans.has(name))for(const _ of underway(node,name));
 return plans.get(name)
}
// Il lavoro già cominciato si riprende da dove era arrivato.
const begun=new Map()
function underway(node,name){if(!begun.has(name))begun.set(name,planning(node));return begun.get(name)}
function* planning(node){
 const wide=field.clientWidth>760,name=planName(node)
 const counts=sides.map((_,v)=>exists(node,v)?(node||!zones.length?childrenOf(node,v).length:Math.max(...zones.map(z=>childrenOf(node,v).filter(k=>zoneOf(k,v)===z[0]).length))):0),most=Math.max(...counts)
 let best=null,tried=0,first=[]
 // Se nessuna delle prime va bene, si cerca più a lungo.
 for(const more of [false,true]){
 if(more&&!best?.lost)break
 const list=[]
 for(const c of narrow()?[2]:wide&&(more&&most>4||[4,7,8].includes(most))?[3,4]:[3])for(const lead of more&&!narrow()?['','mid','top','bottom']:['','top','bottom']){list.push(...layouts(node,c,lead,more));yield}
 list.sort((a,b)=>a.cost-b.cost)
 // Sul telefono, se manca qualcosa, si prova un corridoio centrale più largo: ci stanno più linee separate.
 if(narrow()&&more)list.splice(0,list.length,...[...first.slice(0,8),...list].map(p=>({...p,gap:40,cost:p.cost+2})));else first=list
 for(const plan of list){
  const probe=add(field,'div','','probe'),now=[S.side,S.grain]
  let lost=0,left=0,ugly=0
  const score=()=>lost*10+left*4+ugly+.3*plan.cost
  sides.forEach((_,v)=>{
   // Già peggiore della migliore: inutile provare le altre versioni.
   if(!exists(node,v)||best&&score()>=best.score)return
   S.side=v;S.grain=1
   const layer=build(node,plan);probe.replaceChildren(layer.el)
   const {boxes,blocks,W,H,frame,single}=measure(layer),want=resting(layer,single),found=lanes(boxes,blocks,want,W,H,{gap:gapOf(layer),frame})
   for(const b of want)found.has(b.key)?ugly+=found.get(b.key).base*(b.extra?.3:1):atRest(b)?lost+=b.prio:left++
   lost+=20*alone(want,found).size
  })
  ;[S.side,S.grain]=now;probe.remove()
  if(!best||score()<best.score)best={score:score(),lost,left,plan}
  if(++tried>2&&!best.lost&&(!best.left||tried>5))break
  yield
 }}
 plans.set(name,best.plan)
}
const gapOf=layer=>layer.gap||(narrow()?28:44)
// Senza una scelta si disegnano tutte le linee che stanno in ordine. In una vista fitta quelle normali vengono dopo.
const RANKED=12
const resting=(layer,single)=>layer.lines.map(b=>({...b,prio:rank(b),direct:!single,extra:layer.lines.length>RANKED&&!atRest(b)}))
// Riquadri con collegamenti in questa vista, ma nessuno disegnato.
const alone=(lines,found)=>{const has=new Set(lines.filter(b=>found.has(b.key)).flatMap(b=>[b.a,b.b]));return new Set(lines.flatMap(b=>[b.a,b.b]).filter(id=>!has.has(id)))}
function measure(layer){
 const base=layer.el.getBoundingClientRect(),W=layer.el.clientWidth,H=layer.el.clientHeight,rect=e=>{const r=e.getBoundingClientRect();return {x:r.x-base.x,y:r.y-base.y,w:r.width,h:r.height}}
 const boxes={},single=layer.frame.classList.contains('single')
 for(const [id,e] of layer.seats)if(e.getClientRects().length){boxes[id]=rect(id===layer.node&&single?layer.frame:e);if(id===gate&&e!==layer.head)boxes[id].upright=true}
 const text=e=>{const g=document.createRange();g.selectNodeContents(e);return rect(g)}
 // Il muro si passa solo dal varco: una linea che lo attraversa altrove direbbe che si entra senza passare di lì.
 const wall=layer.el.querySelector('.wall'),door=boxes[gate],walls=[];if(wall&&door){const {y,h}=rect(wall);walls.push({x:0,y,w:door.x-10,h},{x:door.x+door.w+10,y,w:W-door.x-door.w-10,h})}
 return {boxes,blocks:[...[...layer.el.querySelectorAll('.zoneName')].map(text),...walls],W,H,single,frame:layer.frame!==layer.el&&!single?rect(layer.frame):null}
}

// --- Disegno di un livello -------------------------------------------------
const place=r=>{const o=field.getBoundingClientRect();return {x:r.x-o.x,y:r.y-o.y,w:r.width,h:r.height}}
function card(parent,id,out){
 const [icon,name,role]=data.actors[id],kids=childrenOf(id,S.side)
 // Un gruppo si apre; un componente si sceglie, e toccato di nuovo si lascia. Da solo si apre dal testo a lato.
 const b=btn(parent,'',()=>kids.length&&(!out||S.sel===id)?go(id):choose(S.sel===id?'':id),'card'+(out?' out':'')+(kids.length?' group':''))
 b.dataset.id=id
 b.innerHTML='<span class="portrait">'+figure(icon,portrait(name))+'</span>'
 const w=add(b,'span','','words');add(w,'b',name)
 if(S.grain>1&&!out)add(w,'small',role)
 if(S.grain>2&&nodes[id].tech&&!out)add(w,'small',nodes[id].tech,'tech')
 const s=summary(id,S.side)
 if(s&&!out)w.append(chip(...s))
 // Che cosa contiene: le stesse figure che si trovano entrando.
 if(kids.length&&!out){
  const h=add(b,'span','','holds');h.setAttribute('aria-hidden','true')
  h.innerHTML=kids.slice(0,8).map(k=>figure(data.actors[k][0],portrait(title(k)))).join('')
 }
 return b
}
const narrow=()=>field.clientWidth<700
function build(node,plan=planFor(node)){
 const el=document.createElement('div'),seats=new Map(),kids=childrenOf(node,S.side),lines=bundles(node,S.side)
 const small=narrow(),{strips,at,child,columns,hub}=plan
 el.className='layer'+(node?'':' whole')
 el.style.setProperty('--columns',columns);if(plan.gap)el.style.setProperty('--gap',plan.gap+'px')
 const known=new Set(kids);for(const l of lines)known.add(l.a).add(l.b)
 known.delete(node)
 let frame=null,head=null,skin=null,band=null,bandZone
 const inBand=z=>{
  if(band&&bandZone===z)return band
  bandZone=z;band=add(el,'div','','band');const tone=add(band,'div','','tone')
  const n=zones.findIndex(k=>k[0]===z);if(n>=0){tone.classList.add('tint'+n);add(band,'div',zones[n][1],'zoneName tint'+n)}
  return band
 }
 for(const s of strips){
  const here=[...known].filter(k=>at[k]&&at[k][0]>=s.from&&at[k][0]<s.from+s.rows&&(s.kind!=='frame'||child.has(k)))
  if(s.kind==='gate'){
   if(!here.length)continue
   band=null;const row=add(el,'div','','wallRow row');add(row,'div','','wall');const c=card(row,gate,Boolean(node));{const mid=at[gate][1]%1;c.style.gridColumn=small||mid?'1/-1':at[gate][1]+1;c.classList.toggle('lead',!small&&Boolean(mid))}c.classList.add('gate');seats.set(gate,c);continue
  }
  if(s.kind==='frame'){
   frame=add(inBand(s.zone),'div','','frame');skin=add(frame,'div','','skin');head=add(frame,'div','','frameHead')
   const [icon,name,role,note]=data.actors[node]
   head.innerHTML='<span class="portrait">'+figure(icon,portrait(name))+'</span>'
   const w=add(head,'span','','words');add(w,'b',name);if(S.grain>1||!kids.length)add(w,'small',role)
   const k=summary(node,S.side);if(k)w.append(chip(...k))
   seats.set(node,head);head.tabIndex=-1;head.dataset.id=node
   if(!kids.length){
    frame.classList.add('single')
    add(frame,'p',note,'about');if(S.grain>2&&nodes[node].tech)add(frame,'p',nodes[node].tech,'tech')
    continue
   }
  }else if(!here.length)continue
  const row=add(s.kind==='frame'?frame:inBand(s.zone),'div','',s.kind==='frame'?'row inner':'row')
  const rows=[...new Set(here.map(k=>at[k][0]))].sort((a,b)=>a-b)
  here.sort((a,b)=>at[a][0]-at[b][0]||at[a][1]-at[b][1])
  here.forEach((k,i)=>{
   const c=card(row,k,!child.has(k));seats.set(k,c)
   c.style.gridColumn=k===hub?'1/-1':at[k][1]+1;c.style.gridRow=rows.indexOf(at[k][0])+1;c.classList.toggle('lead',k===hub)
  })
 }
 if(!frame){frame=el;skin=add(el,'div','','skin');head=document.createElement('div')}
 return {el,node,frame,skin,head,seats,lines,gap:plan.gap}
}
const colour={risk:'var(--bad-edge)',new:'var(--blue-edge)',plain:'var(--wire)',ok:'var(--ok-edge)',wait:'var(--wait-edge)',alert:'var(--bad-edge)',stop:'var(--bad-edge)'}
const arrow=(from,to,c,parent)=>svg('path',{d:'M-9 -6L0 0L-9 6Z',fill:c,transform:`translate(${to.x} ${to.y}) rotate(${Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI})`},parent)
const shortly=l=>{const t=[...new Set(l.list.map(x=>x.text.split(/[,(]/)[0].trim()))],three=t.slice(0,3).join(', ');return (three.length>46?three.slice(0,44).trim()+'…':three)+(t.length>3?' e altro':'')}
// Due fogli sopra e sotto i riquadri: le linee e ciò che ci viaggia.
function sheetsFor(layer){
 layer.el.querySelectorAll('.wires,.flying,.says').forEach(e=>e.remove())
 const wires=svg('svg',{class:'wires'},layer.el),flying=svg('svg',{class:'flying'},layer.el)
 for(const s of [wires,flying]){s.setAttribute('width',layer.el.clientWidth);s.setAttribute('height',layer.el.clientHeight)}
 Object.assign(layer,{wires,flying,paths:new Map()});delete field.dataset.fault
}
function stroke(layer,l,pts,kind){
 const c=colour[kind],g=svg('g',{class:'wire '+kind},layer.wires)
 const path=svg('path',{d:softCorners(pts),class:'line',stroke:c,fill:'none','data-points':pts.map(p=>Math.round(p.x)+','+Math.round(p.y)).join(' '),'data-ends':l.a+' '+l.b},g)
 if(l.there)arrow(pts.at(-2),pts.at(-1),c,g)
 if(l.back)arrow(pts[1],pts[0],c,g)
 const one={group:g,path,size:path.getTotalLength(),link:l,pts};layer.paths.set(l.key,one);return one
}
function wire(layer){
 sheetsFor(layer)
 const {boxes,blocks,single,frame,W,H}=measure(layer),gap=gapOf(layer),route=(list,more)=>lanes(boxes,blocks,list,W,H,{gap,frame,...more})
 // Le linee a riposo si calcolano una volta: scegliere qualcosa non le toglie e non le sposta.
 if(!layer.base){const want=resting(layer,single);layer.base=route(want);layer.alone=alone(want,layer.base)}
 let found=layer.base
 const extra=layer.lines.filter(b=>!found.has(b.key)&&(S.sel?touches(b,S.sel,S.side):b.key===S.pick)).map(b=>({...b,prio:rank(b)}))
 // Le altre sue si aggiungono: possono incrociare le presenti e, se serve, correrci vicino, mai sopra.
 for(const how of [{apart:9},{apart:6},{apart:5,snug:true}]){const todo=extra.filter(b=>!found.has(b.key));if(todo.length)found=route(todo,{cross:true,fixed:found,...how})}
 // Ciò che non ha trovato posto si dice sotto la mappa e nell'elenco, mai in silenzio.
 layer.missing=layer.lines.filter(b=>!found.has(b.key));tellMissing(layer)
 for(const l of layer.lines){
  const lane=found.get(l.key);if(!lane)continue
  const one=stroke(layer,l,lane.pts,l.kind);if(!layer.base.has(l.key))one.group.classList.add('added')
  const hit=svg('path',{d:one.path.getAttribute('d'),stroke:'transparent','stroke-width':16,fill:'none',tabindex:0,role:'button',class:'target','aria-label':lineName(l)+': '+shortly(l)},one.group)
  hit.onclick=()=>pick(l.key);hit.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(l.key)}}
 }
 // La scritta di un riquadro senza linee va all'angolo dove non ne copre una.
 for(const e of layer.el.querySelectorAll('.card>.aside')){
  const covers=()=>{const o=layer.el.getBoundingClientRect(),r=e.getBoundingClientRect();return [...layer.paths.values()].some(l=>l.pts.slice(1).some((q,i)=>{const p=l.pts[i];return Math.max(p.x,q.x)>r.left-o.x-3&&Math.min(p.x,q.x)<r.right-o.x+3&&Math.max(p.y,q.y)>r.top-o.y-3&&Math.min(p.y,q.y)<r.bottom-o.y+3}))}
  if(!['','left','up','up left'].some(c=>{e.className='aside '+c;return !covers()}))e.className='aside'
 }
 mark()
 const chosen=layer.paths.get(S.pick);if(chosen)say_(layer,chosen,boxes,blocks,W)
}
// Prima quelle importanti e quelle dei riquadri rimasti senza linee; le altre si aprono con un tocco.
function tellMissing(layer){
 const list=layer.missing,box=$('atlasMissing'),first=list.filter(b=>atRest(b)||layer.alone.has(b.a)||layer.alone.has(b.b)),rest=list.filter(b=>!first.includes(b))
 const name=(to,b)=>{const one=btn(to,'',()=>pick(b.key),b.kind);one.dataset.missing=b.a+' '+b.b;if(b.kind==='risk')one.innerHTML=stateMark('alert');add(one,'span',lineName(b))}
 const open=box.querySelector('details')?.open&&box.dataset.node===layer.node
 box.replaceChildren();box.hidden=!list.length;box.dataset.node=layer.node
 if(first.length||rest.length&&rest.length<4){add(box,'span','Non disegnate qui, per spazio:');for(const b of [...first,...(rest.length<4?rest:[])])name(box,b)}
 if(rest.length>3){const more=add(box,'details');more.open=Boolean(open);add(more,'summary',first.length?'Altre linee non disegnate qui':'Alcune linee non sono disegnate qui, per spazio: ecco quali');const names=add(more,'div','','names');for(const b of rest)name(names,b)}
 $('atlasHint').textContent=list.length?'Qui vedi le linee principali: scegli un componente per vedere anche le altre sue.':'Scegli un componente o una linea per saperne di più.'
 // Un riquadro con collegamenti ma senza linee lo dice da solo.
 for(const [id,e] of layer.seats){e.querySelector(':scope>.aside')?.remove();if(layer.alone.has(id)&&!layer.lines.some(b=>(b.a===id||b.b===id)&&!list.includes(b)))add(e,'span','linee elencate sotto','aside')}
 flag()
}
function flag(){
 const lost=new Set((shown?.missing||[]).map(b=>b.key))
 tellBox.querySelectorAll('.joins [data-key]').forEach(e=>{e.querySelector('.undrawn')?.remove();if(lost.has(e.dataset.key))add(e,'small','Non disegnata sulla mappa','undrawn')})
}
// Che cosa passa, a parole, accanto alla linea scelta: solo dove non copre un riquadro.
function say_(layer,w,boxes,blocks,W){
 const e=add(layer.el,'div',shortly(w.link),'says'),a=e.offsetWidth,b=e.offsetHeight,solid=[...Object.values(boxes),...blocks];let best=null
 for(let n=8;n<w.size-8;n+=6){
  const p=w.path.getPointAtLength(n)
  for(const [dx,dy] of [[0,0],[a/2+9,0],[-a/2-9,0],[0,b/2+7],[0,-b/2-7]]){
   const x=p.x+dx-a/2,y=p.y+dy-b/2;if(x<6||x+a>W-6||y<4)continue
   if(solid.some(r=>x<r.x+r.w+3&&x+a>r.x-3&&y<r.y+r.h+3&&y+b>r.y-3))continue
   const score=Math.abs(n/w.size-.5)+(dx||dy?0:.6);if(!best||score<best.score)best={score,x,y}
  }
 }
 if(best)Object.assign(e.style,{left:best.x+'px',top:best.y+'px'});else e.remove()
}
const lineName=l=>title(l.a)+(l.there&&l.back?' ↔ ':l.back?' ← ':' → ')+title(l.b)
// Il collegamento scelto: solo su quello viaggia un messaggio. Il componente scelto resta pieno, il resto si attenua.
function mark(){
 const layer=shown,near=new Set(S.pick?S.pick.split('.'):[])
 if(S.sel){near.add(S.sel);for(const l of layer.lines)if(touches(l,S.sel,S.side))near.add(l.a).add(l.b)}
 for(const [key,w] of layer.paths){const on=S.sel?touches(w.link,S.sel,S.side):key===S.pick;w.group.classList.toggle('lit',on);w.group.classList.toggle('picked',key===S.pick);if(on)w.group.parentNode.append(w.group)}
 const w=layer.paths.get(S.pick)
 if(w)packet(svg('g',{class:'packet'},layer.flying),w.path,w.link.list[0].signal||'request',0)
 layer.el.classList.toggle('choosing',Boolean(S.sel||S.pick))
 for(const [id,e] of layer.seats){e.classList.toggle('touch',S.pick?near.has(id):id===S.sel);e.classList.toggle('near',near.has(id))}
}
// Un tocco su un punto vuoto lascia la scelta; trascinare no.
let pressed=null
field.addEventListener('pointerdown',e=>{pressed=[e.clientX,e.clientY]})
field.addEventListener('click',e=>{
 const far=pressed&&Math.hypot(e.clientX-pressed[0],e.clientY-pressed[1])>8;pressed=null
 if(far||e.target.closest('button,.target'))return
 if(S.tab==='map'&&(S.sel||S.pick)){S.pick='';choose('')}
 if(S.tab==='paths'&&S.card)openCard('')
})

// --- Profondità ------------------------------------------------------------
let shown=null,journey=0,running=[]
const move=(e,frames,options)=>{const a=e.animate(frames,{fill:'both',easing:'cubic-bezier(.3,.05,.2,1)',...options});running.push(a);return a}
function settle(){
 for(const a of running)a.cancel()
 running=[];field.querySelectorAll('.layer').forEach(e=>{if(e!==shown?.el)e.remove()})
}
// Trasformazione che porta il rettangolo `a` su `b`, senza deformare.
const carry=(a,b)=>{const s=Math.min(b.w/a.w,b.h/a.h,6);return `translate(${b.x+b.w/2-(a.x+a.w/2)*s}px,${b.y+b.h/2-(a.y+a.h/2)*s}px) scale(${s})`}
// Entrando, il riquadro toccato si allarga fino a diventare il contenitore; uscendo, il contenitore si richiude nel riquadro.
function dive(old,next,ms){
 const deeper=inside(next.node,old.node,S.side),seat=deeper?old.seats.get(next.node):next.seats.get(old.node)
 const ghost=old.el
 ghost.classList.add('ghost');ghost.inert=true;ghost.setAttribute('aria-hidden','true')
 const tall=[old.height,next.el.offsetHeight]
 move(field,tall.map(h=>({height:h+'px'})),{duration:ms})
 if(!seat){ // il componente ha cambiato gruppo tra una versione e l'altra
  move(ghost,[{opacity:1},{opacity:0}],{duration:ms/2});move(next.el,[{opacity:0},{opacity:1}],{duration:ms});return
 }
 const small=place(seat.getBoundingClientRect()),big=place((deeper?next:old).frame.getBoundingClientRect())
 const scene=deeper?next:old,rest=[...scene.el.querySelectorAll('.row,.zoneName,.about,p.tech,.wires,.flying')],tones=[...scene.el.querySelectorAll('.tone')]
 const box=r=>({left:r.x-big.x+'px',top:r.y-big.y+'px',width:r.w+'px',height:r.h+'px'})
 const h=place(scene.head.isConnected?scene.head.getBoundingClientRect():scene.frame.getBoundingClientRect())
 // Il contenuto esce dal riquadro piccolo e ci rientra, qualunque sia la sua posizione.
 const k=Math.min(small.w/big.w,small.h/big.h),held=new Map(rest.map(e=>{const r=place(e.getBoundingClientRect());return [e,`translate(${(r.x-big.x-big.w/2)*k+small.x+small.w/2-r.x}px,${(r.y-big.y-big.h/2)*k+small.y+small.h/2-r.y}px) scale(${k})`]}))
 const slip=`translate(${small.x-h.x}px,${small.y-h.y}px)`,away=carry(small,big)
 field.dataset.dive=deeper?'in':'out'
 for(const e of tones)move(e,deeper?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],{duration:ms*(deeper?1:.7)})
 if(deeper){
  ghost.style.zIndex=0;next.el.style.zIndex=1
  move(ghost,[{transform:'none',opacity:1},{opacity:.5,offset:.45},{transform:away,opacity:0}],{duration:ms})
  move(next.skin,[box(small),box({...big})],{duration:ms})
  if(next.head.isConnected)move(next.head,[{transform:slip},{transform:'none'}],{duration:ms})
  for(const e of rest)move(e,[{opacity:0,transform:held.get(e)},{opacity:.35,offset:.3},{opacity:1,transform:'none'}],{duration:ms})
 }else{
  ghost.style.zIndex=1;next.el.style.zIndex=0
  move(next.el,[{transform:away,opacity:0},{opacity:.6,offset:.5},{transform:'none',opacity:1}],{duration:ms})
  move(old.skin,[box({...big}),box(small)],{duration:ms})
  if(old.head.isConnected)move(old.head,[{transform:'none',opacity:1},{opacity:1,offset:.8},{transform:slip,opacity:0}],{duration:ms})
  for(const e of rest)move(e,[{opacity:1,transform:'none'},{opacity:.35,offset:.7},{opacity:0,transform:held.get(e)}],{duration:ms})
  move(ghost,[{opacity:1},{opacity:1,offset:.85},{opacity:0}],{duration:ms})
 }
}
// I posti di ciò che si può aprire da qui si calcolano prima, a pezzetti: così l'ingresso parte subito.
let idle=0
function prepare(node){
 clearTimeout(idle)
 const kids=childrenOf(node,S.side),many=k=>childrenOf(k,S.side).length,groups=kids.filter(many)
 // Prima i gruppi, poi i gruppi dentro i gruppi, infine i componenti.
 const todo=[...groups,...groups.flatMap(k=>childrenOf(k,S.side).filter(many)),...kids.filter(k=>!many(k))].filter(k=>!plans.has(planName(k)))
 let work=null,at=field.clientWidth,name=''
 const next=()=>{
  if(shown?.node!==node||field.clientWidth!==at)return
  if(!work){const one=todo.shift();if(!one)return;name=planName(one);if(!plans.has(name))work=underway(one,name)}
  if(!work||plans.has(name)||work.next().done)work=null
  idle=setTimeout(next,12)
 }
 idle=setTimeout(next,400)
}
// Livelli da attraversare: prima si risale fino al gruppo in comune, poi si scende.
function walk(from,to){
 const a=lineage(from,S.side),b=lineage(to,S.side);let n=0
 while(n<a.length&&a[n]===b[n])n++
 const up=[];for(let i=a.length-1;i>=n;i--)up.push(a[i-1]||'')
 return [...up,...b.slice(n)]
}
function clearCame(){field.querySelectorAll('.came').forEach(e=>e.classList.remove('came'))}
let glow=0
// Componente di partenza o di arrivo: resta evidenziato un momento; con movimento ridotto finché non si cambia vista.
function came(id){
 clearCame();clearTimeout(glow)
 const seat=shown.seats.get(id);if(!seat)return
 const e=seat===shown.head?shown.frame:seat
 e.classList.add('came')
 if(!reduced)glow=setTimeout(clearCame,1500)
}
function put(node,last){
 const old=shown
 if(old)old.height=old.el.offsetHeight
 shown=build(node)
 field.append(shown.el)
 if(old&&old.el.isConnected)old.el.classList.add('ghost')
 shown.width=field.clientWidth
 if(last)wire(shown)
 return old
}
// Porta la mappa a `node`. Un nuovo comando interrompe il viaggio in corso e riparte da dove si trova.
async function travel(node,{quick=false}={}){
 const mine=++journey,focus=field.contains(document.activeElement)
 clearCame();settle()
 if(shown?.scene){shown.el.remove();shown=null}
 const from=shown?.node,stops=!shown||quick||!exists(from,S.side)?[node]:walk(from,node)
 if(!stops.length)stops.push(node)
 const still=reduced||!shown||quick||from===node,list=still?[node]:stops
 field.dataset.phase='moving'
 const ms=list.length===1?460:Math.max(210,780/list.length)
 let before=from
 for(let i=0;i<list.length;i++){
  before=still?stops.at(-2)??from:shown?.node
  $('atlasStage').hidden=S.tab!=='map' // le misure servono a mappa visibile
  const old=put(list[i],i===list.length-1)
  if(i===list.length-1&&focus)(inside(node,before,S.side)?shown.head:shown.seats.get(before)||shown.head).focus({preventScroll:true})
  if(!still&&old){
   dive(old,shown,ms)
   await Promise.allSettled(running.map(a=>a.finished))
   if(mine!==journey)return false
  }
  settle()
 }
 delete field.dataset.dive;field.dataset.phase='still'
 const start=still&&from!==undefined&&from!==node&&exists(from,S.side)?seatOf(from,node,S.side):before
 if(from!==undefined&&from!==node)came(shown.seats.has(start)&&start!==node?start:node)
 prepare(node)
 return true
}

// --- Testo accanto alla mappa ----------------------------------------------
function comparison(box,id){
 if(sides.length<2||!nodes[id].note&&!nodes[id].state&&sides.every((_,i)=>exists(id,i)))return
 const two=add(box,'div','','versus')
 sides.forEach((s,i)=>{
  const one=add(two,'div','',i===S.side?'now':'');add(one,'b',s.label)
  if(!exists(id,i)){add(one,'span','Non c’è. '+(versioned(nodes[id].note,i)||''));return}
  const k=stateOf(id,i),note=versioned(nodes[id].note,i);if(k)one.append(chip(k,words[k]))
  add(one,'span',note||(k?'':i?'Resta com’è.':'Nessun problema trovato.'))
 })
}
function guardOf(l){
 if(l.kind==='risk')return ['alert','Non protetto'+(l.guard?': '+l.guard:'')]
 if(l.guard)return ['ok','Protetto: '+l.guard]
 return l.kind==='new'?['new','Nuovo, senza rischi segnalati']:['','Nessun rischio segnalato']
}
function describe(box,l){
 const e=add(box,'div','','passage '+(l.kind||''))
 const way=add(e,'div','','ends')
 btn(way,title(l.from),()=>show(l.from));add(way,'span','→');btn(way,title(l.to),()=>show(l.to))
 add(e,'p',l.text)
 const [k,text]=guardOf(l);if(k)e.append(chip(k,text));else add(e,'small',text)
}
// Dal pannello: un componente già sulla mappa si sceglie, gli altri si raggiungono.
const show=id=>shown.seats.has(id)&&id!==S.node?choose(id):go(id)
function header(told,tag,close){
 const bar=add(told,'div','','linkBar');add(bar,'div',tag,'tag')
 if(close)btn(bar,'✕',close).setAttribute('aria-label','Chiudi')
}
// I totali contano i componenti dentro il gruppo, una volta sola: lo stato del gruppo stesso è detto a parte.
function tally(told,id){
 const list=(id?descendants(id,S.side):ids.filter(k=>exists(k,S.side))).filter(k=>!childrenOf(k,S.side).length),box=document.createElement('div');box.className='tally'
 for(const k of ['alert','wait','new']){
  const who=list.filter(i=>stateOf(i,S.side)===k);if(!who.length)continue
  const d=add(box,'details'),s=add(d,'summary');s.append(chip(k,who.length+' '+words[k]))
  const p=add(d,'div','','who');for(const i of who)btn(p,title(i),()=>show(i))
 }
 if(box.children.length){add(told,'h3',id?'Dentro il gruppo':'In tutto');told.append(box)}
}
function joins(told,list){
 if(!list.length)return
 add(told,'h3','Collegamenti')
 const box=add(told,'div','','joins')
 for(const b of list){const one=btn(box,'',()=>pick(b.key),b.kind);one.dataset.key=b.key;add(one,'b',lineName(b));add(one,'small',shortly(b))}
 flag()
}
function seen(told,id){
 const found=routes.map((r,i)=>[r,i]).filter(([r])=>stepsOf(r).some(s=>s[0]===id||s[1]===id));if(!found.length)return
 add(told,'h3','Vedilo nei percorsi');const box=add(told,'div','','joins')
 for(const [r,i] of found)btn(box,r.label,()=>openRoute(i,stepsOf(r).findIndex(s=>s[0]===id||s[1]===id)))
}
function tellMap(){
 tellBox.replaceChildren()
 const told=add(tellBox,'div','','told');told.setAttribute('aria-live','polite')
 const l=S.pick&&bundles(S.node,S.side).find(b=>b.key===S.pick),id=S.sel||S.node
 if(l){
  header(told,l.list.length>1?l.list.length+' collegamenti':'Collegamento',()=>pick(''));add(told,'h2',lineName(l))
  for(const one of [...l.list].sort((a,b)=>(b.kind==='risk')-(a.kind==='risk')))describe(told,one)
  return
 }
 if(!id){
  const side=sides[S.side]
  add(told,'p',atlas.text)
  if(side.lines){add(told,'h2',side.heading||side.label);const ul=add(told,'ul');side.lines.forEach(t=>add(ul,'li',t))}
  tally(told,'');joins(told,bundles('',S.side))
  if(atlas.refs)btn(told,'Fonti ↗',()=>zoom(3,null))
  return
 }
 const [,name,role,note]=data.actors[id],kids=childrenOf(id,S.side)
 header(told,kids.length?'Gruppo · '+kids.length+' componenti':'Componente',S.sel?()=>choose(''):null);add(told,'h2',name)
 if(S.sel){add(told,'small',role);btn(told,kids.length?'Entra in '+name+' →':'Apri il dettaglio di '+name+' →',()=>go(id),'enter')}
 if(kids.length||S.sel)add(told,'p',note)
 comparison(told,id)
 if(S.grain>2&&nodes[id].tech)add(told,'p',nodes[id].tech,'tech')
 if(kids.length)tally(told,id)
 if(S.sel){
  const list=live(S.side).filter(l=>inside(l.from,id,S.side)!==inside(l.to,id,S.side)&&(!S.node||inside(l.from,S.node,S.side)||inside(l.to,S.node,S.side)))
  if(list.length){add(told,'h3','Collegamenti');for(const one of list.sort((a,b)=>(b.kind==='risk')-(a.kind==='risk')))describe(told,one)}
 }else joins(told,bundles(id,S.side))
 seen(told,id)
}
function crumbs(){
 const box=$('atlasPath');box.replaceChildren()
 const list=['',...lineage(S.node,S.side)]
 list.forEach((id,i)=>{const li=add(box,'li');if(i===list.length-1)add(li,'b',title(id)).setAttribute('aria-current','location');else btn(li,title(id),()=>go(id))})
 $('atlasUp').disabled=!S.node
 box.scrollLeft=box.scrollWidth
}
// Con un collegamento aperto sul telefono il testo diventa un pannello fisso: la linea scelta resta in vista.
function follow(){
 panel.keep(()=>{
  if(!inAtlas()||S.tab!=='map'&&S.tab!=='paths'||S.tab==='map'&&!S.pick&&!S.sel)return null
  const list=[...field.querySelectorAll('.layer:not(.ghost) .picked .line,.layer:not(.ghost) .touch,.choosing .near,.scene .wire.now .line,.scene .card.now')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect())
  return list.length?[Math.min(...list.map(r=>r.top))-($('atlasBar').offsetHeight+12),Math.max(...list.map(r=>r.bottom))+6]:null
 })
}
function paint(){
 const tab=S.tab
 $('atlas').classList.toggle('picked',tab==='map'&&Boolean(S.pick||S.sel));$('atlas').classList.toggle('onPath',tab==='paths')
 Array.from($('atlasTabs').children).forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===String(tab)))
 {const strip=$('atlasTabs'),on=strip.querySelector('[aria-pressed=true]');if(on)strip.scrollLeft=on.offsetLeft-strip.offsetLeft-20}
 $('atlasStage').hidden=$('atlasBar').hidden=typeof tab==='number';$('atlasSheet').hidden=typeof tab!=='number'
 $('atlasRoutes').hidden=$('atlasDeck').hidden=tab!=='paths'
 $('atlasStrip').hidden=tab!=='paths'&&!notice
 $('atlasUp').hidden=$('atlasPath').hidden=$('atlasGrain').hidden=tab==='paths';if(tab==='paths')$('atlasMissing').hidden=true
 field.classList.toggle('asScene',tab==='paths')
 for(const [box,n] of [['atlasSides',S.side],['atlasGrain',S.grain-1]])Array.from($(box).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
 crumbs();nav.mark()
}
let notice=''
function say(text){notice=text;if(S.tab!=='paths'){$('atlasStrip').replaceChildren();if(text)add($('atlasStrip'),'span',text)}}
function toMap(){halt();S.tab='map'}
// Apre un componente o un gruppo: '' è la mappa intera.
function go(id,{quick=false,pick='',sel=''}={}){
 hideTip();closeFound();toMap()
 if(!exists(id,S.side)){
  const other=sides.findIndex((_,i)=>exists(id,i));if(other<0)return
  S.side=other;say(title(id)+' c’è solo in «'+sides[other].label+'»: la mappa mostra quella versione.')
 }else say('')
 S.node=id;S.pick=pick;S.sel=sel
 const trip=travel(id,{quick});tellMap();paint();follow()
 const top=$('atlasBar').getBoundingClientRect().top
 if(!quick&&(top<0||field.getBoundingClientRect().top<0))$('atlasStage').scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'})
 return trip
}
function pick(key){
 S.pick=S.pick===key?'':key;S.sel='';refreshLines()
}
// Sceglie un componente senza aprirlo: compaiono tutte le sue linee.
function choose(id){S.sel=id;S.pick='';refreshLines()}
function refreshLines(){hideTip();clearCame();wire(shown);tellMap();paint();follow()}
function setSide(n){
 if(n===S.side)return
 if(S.tab==='paths'){S.side=n;S.card=S.card&&exists(S.card,n)?S.card:'';return openRoute(S.route,Math.min(S.step,stepsOf(routes[S.route]).length-1),S.card)}
 const old=new Map([...shown.seats].map(([id,e])=>[id,[e.getBoundingClientRect(),stateOf(id,S.side)]]))
 const line=lineage(S.node,S.side);S.side=n;S.pick='';S.sel=''
 const lost=exists(S.node,n)?'':title(S.node)
 while(!exists(S.node,n)){line.pop();S.node=line.at(-1)||''}
 say(lost&&lost+' non c’è in «'+sides[n].label+'»: sei risalito a '+title(S.node)+'.')
 travel(S.node,{quick:true});tellMap();paint()
 for(const [id,e] of shown.seats){
  const [r,k]=old.get(id)||[],now=e.getBoundingClientRect()
  if(e.classList.contains('card')&&(!r||k!==stateOf(id,n)))e.classList.add('changed')
  if(!reduced)move(e,[r?{transform:`translate(${r.x-now.x}px,${r.y-now.y}px)`}:{opacity:0,transform:'scale(.8)'},{opacity:1,transform:'none'}],{duration:320,fill:'none'})
 }
}
function setGrain(n){S.grain=n;travel(S.node,{quick:true});tellMap();paint()}

// --- Percorsi --------------------------------------------------------------
let playing=false,reading=0,courier=null
const stepsOf=(r,side=S.side)=>Array.isArray(r.steps)?r.steps:r.steps[sides[side].id]
// Un passo: [da, a, testo, esito, simbolo, {start, attempt}], gli ultimi due facoltativi.
const readStep=s=>{const more=typeof s.at(-1)==='object'?s.at(-1):{},[from,to,text,outcome,signal]=s;return {from,to,text,outcome,signal:typeof signal==='string'?signal:'request',...more}}
function halt(){clearTimeout(reading);playing=false;courier?.cancel();courier=null;$('atlasPlay').textContent='▶ Riproduci'}
function hold(){if(!playing)return;clearTimeout(reading);playing=false;courier?.pause();$('atlasPlay').textContent='▶ Riproduci'}

// La scena: solo i componenti del percorso, dentro i loro gruppi. Si disegna una volta e resta ferma per tutti i passi.
const scenes=new Map()
const spread=(steps,side)=>steps.flatMap((t,i)=>{const e=readStep(t);return legs(e.from,e.to,side).map(([a,b])=>({step:i,a,b,outcome:e.outcome}))})
function sceneSides(r){ // versioni che condividono i posti: se hanno in comune almeno metà dei componenti
 const who=sides.map((_,v)=>new Set(spread(stepsOf(r,v),v).flatMap(e=>[e.a,e.b]))),all=new Set(who.flatMap(w=>[...w])),same=[...all].filter(id=>who.every(w=>w.has(id))&&new Set(sides.map((_,v)=>String(parentOf(id,v)))).size===1)
 return same.length*2>=all.size?sides.map((_,v)=>v):[S.side]
}
function planScene(n){
 const r=routes[n],W=field.clientWidth,down=W<700,used=sceneSides(r),name=[n,used.length>1?'tutte':S.side,W].join('|')
 if(scenes.has(name))return scenes.get(name)
 // Distanza dalla partenza; chi riparte da un altro punto sta accanto a dove arriva.
 const rankOf=new Map(),versions=used.map(v=>{
  const edges=new Map(),here=new Set()
  for(const e of spread(stepsOf(r,v),v)){
   for(const k of [e.a,e.b])for(const p of lineage(k,v))here.add(p)
   if(!edges.has(e.a+'.'+e.b))edges.set(e.a+'.'+e.b,{key:e.a+'.'+e.b,a:e.a,b:e.b,there:true,back:false,kind:e.a+'.'+e.b})
   if(!rankOf.has(e.a))rankOf.set(e.a,rankOf.has(e.b)?rankOf.get(e.b):rankOf.size?1:0)
   if(!rankOf.has(e.b))rankOf.set(e.b,rankOf.get(e.a)+1)
  }
  return {here,edges:[...edges.values()]}
 })
 // L'albero dei gruppi. Un gruppo con lo stesso nome della zona non si ripete: basta la fascia.
 const all=new Map(used.flatMap((v,i)=>[...versions[i].here].map(id=>[id,v]))),label=id=>zones.find(z=>z[0]===id)?.[1]||'',ends=new Set([...rankOf.keys()])
 const tree=(id,zone)=>{
  const kids=[...all.keys()].filter(k=>parentOf(k,all.get(k))===id).flatMap(k=>tree(k,zone)).sort((a,b)=>a.rank-b.rank)
  if(kids.length&&!ends.has(id)&&!parentOf(id,all.get(id))&&title(id).toLowerCase()===label(zone).toLowerCase())return kids
  return [{id,kids:kids.length?kids:null,rank:Math.min(...kids.map(k=>k.rank),rankOf.get(id)??99)}]
 }
 const tops=[...all.keys()].filter(id=>!parentOf(id,all.get(id))),of=z=>tops.filter(id=>id!==gate&&(nodes[id].zone??null)===z).flatMap(id=>tree(id,z)).sort((a,b)=>a.rank-b.rank)
 const areas=(zones.length?zones:[[null,'']]).map(([id,title])=>({id,title,kids:of(id)})).filter(a=>a.kids.length),door=gate&&all.has(gate)?tree(gate)[0]:null
 if(door&&!areas.some(a=>a.id===zones[0][0]))areas.unshift({id:zones[0][0],title:zones[0][1],kids:[]})
 // Misure vere di riquadri e titoli, prese fuori vista.
 const probe=add(field,'div','','probe'),heights=new Map(),titles={}
 const put=(id,v)=>{const b=pathCard(probe,id,r,v);b.style.position='absolute';return b}
 for(const [id,v] of all){const h=pathHead(probe,id);titles[id]=Math.ceil(h.getBoundingClientRect().width)+2}
 const sizes=w=>{if(!heights.has(w)){const h={};for(const id of all.keys()){h[id]=0;for(const v of used)if(exists(id,v)){const b=put(id,v);b.style.width=w+'px';h[id]=Math.max(h[id],Math.ceil(b.getBoundingClientRect().height))}}heights.set(w,h)}return heights.get(w)}
 const plan=sceneFor({areas,gate:door,versions,W,down,sizes,titles,widths:down?[168,152,140,128,116]:[176,160,146,134,124,116]});probe.remove()
 plan.sides=used;plan.versions=versions
 scenes.set(name,plan);return plan
}
function pathHead(parent,id){const h=add(parent,'div','','frameHead mini');h.dataset.group=id;h.innerHTML=figure(data.actors[id][0],portrait(title(id)));add(h,'b',title(id));return h}
function pathCard(parent,id,r,side){
 const b=btn(parent,'',()=>openCard(S.card===id?'':id),'card');b.dataset.id=id;b.innerHTML='<span class="portrait">'+figure(data.actors[id][0],portrait(title(id)))+'</span>'
 const w=add(b,'span','','words'),where=versioned(r.where?.[id],side);add(w,'b',title(id));if(where)add(w,'small',where,'where');return b
}
function drawScene(){
 const r=routes[S.route],plan=planScene(S.route),at=plan.sides.indexOf(S.side),{here}=plan.versions[at],el=document.createElement('div'),seats=new Map()
 el.className='layer scene'+(plan.wall===null?'':' walled')+(field.clientWidth<700?' down':'');el.style.height=plan.height+'px'
 el.dataset.scene=(S.route+1)+'-'+S.side
 const fit=(e,b)=>{Object.assign(e.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px'});if(b.h)e.style.height=b.h+'px';return e},down=field.clientWidth<700,W=field.clientWidth
 plan.bands.forEach((b,i)=>{
  const n=zones.findIndex(z=>z[0]===b.id),e=fit(add(el,'div','','band'),down?{x:0,y:b.from,w:W,h:b.to-b.from}:{x:b.from,y:0,w:b.to-b.from,h:plan.height});add(e,'div','',n<0?'tone':'tone tint'+n)
  if(b.title)add(e,'div',b.title,'zoneName tint'+n)
 })
 if(plan.wall!==null)fit(add(el,'div','','wall'),down?{x:0,y:plan.wall-4,w:W,h:8}:{x:plan.wall-4,y:0,w:8,h:plan.height})
 for(const id in plan.frames)if(here.has(id)){const f=fit(add(el,'div','','nest'),plan.frames[id]);f.dataset.group=id;f.classList.toggle('deep',lineage(id,S.side).length%2===0);fit(pathHead(el,id),plan.heads[id]).style.height='';seats.set(id,f)}
 for(const id in plan.boxes)if(here.has(id))seats.set(id,fit(pathCard(el,id,r,S.side),plan.boxes[id]))
 field.querySelectorAll('.layer,.probe').forEach(e=>e.remove());settle()
 field.append(el);shown={el,scene:[S.route,S.side].join('|'),seats,width:field.clientWidth,node:null}
 sheetsFor(shown);field.dataset.phase='still'
 for(const e of plan.versions[at].edges){
  const lane=plan.found[at].get(e.key);let pts=lane?.pts
  if(!pts){field.dataset.fault=e.key;const p=plan.boxes[e.a]||plan.frames[e.a],q=plan.boxes[e.b]||plan.frames[e.b];pts=[{x:p.x+p.w/2,y:p.y+p.h/2},{x:q.x+q.w/2,y:q.y+q.h/2}]} // si vede comunque, e verifica.cjs lo segnala
  stroke(shown,{...e,list:[]},pts,'plain')
 }
}
const cross=(to,p)=>{const x=svg('g',{class:'halt',transform:`translate(${p.x} ${p.y})`},to);svg('circle',{r:10,fill:'var(--bad-edge)',stroke:'var(--card)','stroke-width':2},x);svg('path',{d:'M-4 -4l8 8m0-8l-8 8',stroke:'var(--card)','stroke-width':2.6,'stroke-linecap':'round'},x);return x}
// Colora la scena per il passo n: fatto, attuale, futuro. Posti e linee non cambiano.
function light(n){
 const list=stepsOf(routes[S.route]).map(readStep),runs=spread(stepsOf(routes[S.route]),S.side),past=runs.filter(e=>e.step<n),now=runs.filter(e=>e.step===n)
 shown.flying.replaceChildren()
 for(const [key,w] of shown.paths){
  const mine=runs.filter(e=>e.a+'.'+e.b===key),on=mine.some(e=>e.step===n),last=mine.filter(e=>e.step<=n).at(-1),kind=last?last.outcome:'plain'
  w.group.setAttribute('class','wire '+(on?'now ':last?'past ':'todo ')+'is-'+kind)
  for(const p of w.group.children)p.setAttribute(p.classList.contains('line')?'stroke':'fill',colour[kind])
  const shut=last&&last.outcome==='stop'&&last===mine.filter(e=>e.step===last.step).at(-1)
  if(!w.whole)w.whole=w.path.getAttribute('d')
  w.stop=0;w.path.setAttribute('d',w.whole)
  if(shut){ // la strada è chiusa: la linea si ferma prima dell'arrivo
   w.stop=Math.max(8,w.size-17);const d=[];for(let l=0;l<=w.stop;l+=3){const p=w.path.getPointAtLength(l);d.push((l?'L':'M')+p.x+' '+p.y)}
   const end=w.path.getPointAtLength(w.stop);w.path.setAttribute('d',d.join(''));w.end=end;if(!on)cross(shown.flying,end).classList.add('past')
  }
  if(on)w.group.parentNode.append(w.group)
 }
 const met=new Set(past.filter(e=>e.outcome!=='stop').flatMap(e=>[e.a,e.b]).concat(past.map(e=>e.a)))
 const lit=new Set(now.flatMap(e=>[e.a,e.b])),{from}=list[n]
 for(const [id,e] of shown.seats){
  e.classList.remove('reached','held','got-ok','got-wait','got-alert','got-stop')
  e.classList.toggle('now',lit.has(id));e.classList.toggle('touch',id===from||lit.has(id)&&id!==now.at(-1).b);e.classList.toggle('met',met.has(id));e.classList.toggle('todo',!met.has(id)&&!lit.has(id));e.classList.toggle('open',id===S.card)
 }
 return now
}
function openCard(id){S.card=id;for(const [k,e] of shown.seats)e.classList.toggle('open',k===id);tellPath();paint();follow()}
function openRoute(r,n=0,card=''){
 const again=S.tab==='paths'
 halt();hideTip();S.tab='paths';S.route=r;S.pick='';S.sel='';S.card=card;notice=''
 Array.from($('atlasRoutes').children).forEach((b,i)=>i===r?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))
 $('atlasStage').hidden=$('atlasRoutes').hidden=false
 const strip=$('atlasRoutes'),now=strip.children[r];strip.scrollLeft=now.offsetLeft-strip.offsetLeft-20
 $('atlasProgress').replaceChildren()
 stepsOf(routes[r]).forEach((s,i)=>btn($('atlasProgress'),'',()=>{halt();S.card='';showStep(i)}).setAttribute('aria-label','Passo '+(i+1)))
 const head=$('atlasStrip');head.replaceChildren();add(head,'b',routes[r].label);if(routes[r].text)add(head,'small',routes[r].text)
 journey++;clearCame();$('atlas').classList.add('onPath');field.classList.add('asScene');drawScene()
 showStep(n)
 if(!again)window.scrollTo(0,0)
}
let arrived=false
// Il racconto: tutti i passi, con quello attuale aperto. Oppure la scheda di un componente, che non muove la scena.
function tellPath(){
 const r=routes[S.route],list=stepsOf(r).map(readStep),n=S.step;tellBox.replaceChildren()
 const told=add(tellBox,'div','','told')
 if(S.card){
  const id=S.card,[,name,role,note]=data.actors[id],up=lineage(id,S.side).slice(0,-1).map(title),zone=zones.find(z=>z[0]===zoneOf(id,S.side))?.[1]
  header(told,'Componente',()=>openCard(''));add(told,'h2',name);add(told,'small',[...(zone&&zone.toLowerCase()!==up[0]?.toLowerCase()?[zone]:[]),...up].join(' › '),'place')
  const where=versioned(r.where?.[id]);if(where)add(told,'p',where)
  add(told,'p',note===role?role:role+'. '+note);comparison(told,id)
  btn(told,'Vedi nella mappa →',()=>{go(id);window.scrollTo(0,0)},'enter');return
 }
 add(told,'div','Passo '+(n+1)+' di '+list.length+(sides.length>1?' · '+sides[S.side].label:''),'tag')
 const steps=add(told,'ol','','stepList')
 list.forEach((e,i)=>{
  const li=add(steps,'li','',i===n?'now':i<n?'past':'todo'),b=btn(li,'',()=>{halt();showStep(i)});add(b,'b',title(e.from)+' → '+title(e.to));if(i===n)b.setAttribute('aria-current','step')
  if(i!==n)return
  const body=add(li,'div','','stepBody');body.setAttribute('aria-live','polite')
  if(e.start)add(body,'small','Riparte da un altro punto: '+e.start,'turn')
  if(e.attempt)add(body,'small','Tentativo, non un collegamento previsto: '+e.attempt,'turn')
  add(body,'p',e.text);const result=add(body,'div','','outcome');result.hidden=!arrived;state(result,[{ok:'ok',stop:'ok',wait:'wait',alert:'danger'}[e.outcome],outcomes[e.outcome]])
 })
 if(n===list.length-1&&sides.length>1){const other=(S.side+1)%sides.length;btn(told,'Vedi lo stesso percorso in «'+sides[other].label+'» →',()=>{S.side=other;openRoute(S.route)},'enter')}
}
async function showStep(n){
 const list=stepsOf(routes[S.route]),{text,outcome,signal}=readStep(list[n]),mine=++journey
 clearTimeout(reading);courier?.cancel();courier=null;S.step=n;arrived=false
 Array.from($('atlasProgress').children).forEach((b,j)=>{b.classList.toggle('past',j<n);if(j===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})
 $('atlasPrev').disabled=!n;$('atlasNext').textContent=n===list.length-1?'↺ Ricomincia':'Avanti →'
 const now=light(n);tellPath();paint();follow()
 field.dataset.phase='moving'
 const lines=now.map(e=>shown.paths.get(e.a+'.'+e.b)),line=lines.at(-1),seatB=shown.seats.get(now.at(-1).b),long=l=>l===line&&l.stop||l.size
 if(!reduced){
  const g=svg('g',{class:'courier','aria-hidden':'true'},shown.flying)
  svg('rect',{x:-13,y:-13,width:26,height:26,rx:8,fill:'var(--card)',stroke:ink(signal),'stroke-width':1.6},g)
  svg('path',{d:shapes[signal],transform:'translate(-9.5 -9.5) scale(.6)',fill:'none',stroke:ink(signal),'stroke-width':2.8,'stroke-linecap':'round','stroke-linejoin':'round'},g)
  const whole=lines.reduce((n,l)=>n+long(l),0),frames=Array.from({length:61},(_,k)=>{
   let at=whole*k/60,i=0;while(i<lines.length-1&&at>long(lines[i]))at-=long(lines[i++])
   const p=lines[i].path.getPointAtLength(Math.min(at,long(lines[i])));return {transform:`translate(${p.x}px,${p.y}px)`}
  })
  const run=courier=g.animate(frames,{duration:Math.max(750,Math.min(1900,whole*4)),easing:'ease-in-out',fill:'both'})
  try{await run.finished}catch{return}
  if(courier!==run||mine!==journey||S.tab!=='paths')return
  courier=null;g.remove()
 }
 if(outcome==='stop'){cross(shown.flying,line.end);seatB.classList.add('held')}else seatB.classList.add('reached','got-'+outcome)
 arrived=true;const result=tellBox.querySelector('.outcome');if(result)result.hidden=false
 field.dataset.phase='still'
 if(playing)reading=setTimeout(()=>{if(S.step<list.length-1)showStep(S.step+1);else halt()},Math.max(2600,text.length*45))
}
function nextStep(){const n=stepsOf(routes[S.route]).length;halt();S.card='';showStep((S.step+1)%n)}
$('atlasNext').onclick=nextStep
$('atlasPrev').onclick=()=>{if(S.step){halt();S.card='';showStep(S.step-1)}}
$('atlasPlay').onclick=()=>{
 if(playing)return hold()
 playing=true;$('atlasPlay').textContent='Ⅱ Pausa'
 if(courier?.playState==='paused')courier.play()
 else if(field.dataset.phase==='still')showStep(S.step===stepsOf(routes[S.route]).length-1?0:S.step+1)
}
document.addEventListener('keydown',e=>{
 if(!inAtlas()||S.tab!=='paths'||e.target.matches('input')||document.querySelector('dialog[open]:not([inert])')||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowRight')nextStep()
 if(e.key==='ArrowLeft')$('atlasPrev').click()
})

// --- Schede ----------------------------------------------------------------
function openSheet(n){
 halt();hideTip();S.tab=n;S.pick='';S.sel=''
 const sheet=sheets[n],box=$('atlasSheet');box.replaceChildren()
 add(box,'h2',sheet.title);if(sheet.text)add(box,'p',sheet.text,'lead')
 const grid=add(box,'div','','blocks')
 for(const b of sheet.blocks){
  const e=add(grid,'article','','block'+(b.wide?' wide':'')+(b.state?' is-'+b.state:'')),top=add(e,'div','','blockHead')
  if(b.icon)top.innerHTML='<span class="portrait">'+figure(b.icon)+'</span>'
  add(top,'h3',b.title)
  if(b.tag)add(top,'span',b.tag,'stamp');else if(b.state)top.append(chip(b.state,words[b.state]))
  if(b.text)add(e,'p',b.text)
  if(b.items){const ul=add(e,'ul');b.items.forEach(t=>add(ul,'li',t))}
  if(b.rows){const dl=add(e,'dl');for(const [k,t] of b.rows){add(dl,'dt',k);add(dl,'dd',t)}}
  if(b.node)btn(e,'Vedi sulla mappa: '+title(b.node)+' →',()=>{go(b.node);window.scrollTo(0,0)})
 }
 paint();window.scrollTo(0,0)
}

// --- Ricerca ---------------------------------------------------------------
const query=$('atlasQuery'),foundBox=$('atlasFound')
const plain=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
function closeFound(){foundBox.hidden=true;query.value=''}
query.oninput=()=>{
 const q=plain(query.value.trim());foundBox.replaceChildren();foundBox.hidden=q.length<2
 if(q.length<2)return
 const hits=ids.map(id=>{const [,name,role,note]=data.actors[id],n=plain(name);return [id,n.startsWith(q)?0:n.includes(q)?1:plain(role).includes(q)?2:plain(note+' '+(nodes[id].tech||'')).includes(q)?3:9]}).filter(h=>h[1]<9).sort((a,b)=>a[1]-b[1]).slice(0,8)
 for(const [id] of hits){
  const side=exists(id,S.side)?S.side:sides.findIndex((_,i)=>exists(id,i)),up=lineage(id,side).slice(0,-1).map(title)
  const b=btn(foundBox,'',()=>go(id));add(b,'b',title(id));add(b,'small',[atlas.root,...up].join(' › ')+(side===S.side?'':' · solo in '+sides[side].label))
 }
 if(!hits.length)add(foundBox,'small','Nessun componente trovato.')
}
query.onkeydown=e=>{
 if(e.key==='Enter')foundBox.querySelector('button')?.click()
 if(e.key==='Escape'&&query.value){e.preventDefault();closeFound()}
}
$('atlasFind').addEventListener('keydown',e=>{if(e.key==='Escape'&&!foundBox.hidden){e.preventDefault();closeFound();query.focus()}})
document.addEventListener('pointerdown',e=>{if(!$('atlasFind').contains(e.target))foundBox.hidden=true})

// --- Comandi fissi ---------------------------------------------------------
$('atlasTitle').textContent=atlas.title
for(const [tab,label,fn] of [['map','Mappa',()=>go(S.node)],...(routes.length?[['paths','Percorsi',()=>openRoute(S.route,S.step<stepsOf(routes[S.route]).length?S.step:0)]]:[]),...sheets.map((s,i)=>[i,s.label,()=>openSheet(i)])]){
 const b=btn($('atlasTabs'),label,fn);b.dataset.tab=tab
}
if($('atlasTabs').children.length<2)$('atlasTabs').hidden=true
if(sides.length>1)sides.forEach((s,i)=>btn($('atlasSides'),s.label,()=>setSide(i)));else $('atlasSides').hidden=true
;['Essenziale','Normale','Tecnico'].forEach((t,i)=>btn($('atlasGrain'),t,()=>setGrain(i+1)))
routes.forEach((r,i)=>{const b=btn($('atlasRoutes'),'',()=>openRoute(i));if(r.icon)b.innerHTML=symbol(r.icon);add(b,'span',r.label)})
$('atlasUp').onclick=()=>go(parentOf(S.node)||'')
{
 const key=$('atlasKey'),kinds=new Set(links.map(l=>l.kind)),used=new Set(ids.flatMap(id=>sides.map((_,i)=>stateOf(id,i))))
 for(const k of ['alert','wait','ok','new','idle'])if(used.has(k))key.append(chip(k,words[k]))
 if(kinds.has('risk'))add(key,'span','linea non protetta','stroke risk')
 if(kinds.has('new'))add(key,'span','linea nuova','stroke new')
 add(key,'span','','hint').id='atlasHint'
 if(atlas.legend)add(key,'span',atlas.legend)
}
new ResizeObserver(()=>{
 if(!inAtlas()||!shown||!field.clientWidth||shown.width===field.clientWidth)return
 if(S.tab==='paths')openRoute(S.route,S.step,S.card);else travel(S.node,{quick:true})
}).observe(field)

function close(){halt();$('atlas').hidden=true;$('showAtlas').setAttribute('aria-pressed',false)}
function enter(){
 if(inAtlas())return
 stop();hideTip();leavePlaces();if(workshop)abortStory()
 overview=false;$('story').hidden=$('map').hidden=$('reading').hidden=true;$('atlas').hidden=false
 for(const name of ['showMap','showReview','showStory','showPlaces','showAtlas'])$(name).setAttribute('aria-pressed',name==='showAtlas')
 window.scrollTo(0,0)
}
// #livelli-versione-componente[/+da.a], #percorso-n-versione-passo, #scheda-n. Tornando indietro resta la versione scelta.
function open(hash,again){
 const fresh=!inAtlas();enter()
 const [root,...over]=hash.split('/'),[,kind,a,b,c]=root.match(/^#(livelli|percorso|scheda)-([0-9]+)(?:-([\w-]+?))?(?:-([0-9]+))?$/)||[]
 if(kind==='scheda'&&sheets[a-1])return openSheet(a-1)
 if(kind==='percorso'&&routes[a-1]){
  if(sides[b]&&!again)S.side=+b
  const card=over.find(o=>/^\+[\w-]+$/.test(o)&&o!=='+fonti')?.slice(1)
  return openRoute(a-1,stepsOf(routes[a-1])[c-1]?c-1:0,card&&exists(card,S.side)?card:'')
 }
 const id=kind==='livelli'?root.replace(/^#livelli-[0-9]+-/,''):'0'
 if(kind==='livelli'&&sides[a]&&(!again||fresh))S.side=+a
 const node=Object.hasOwn(nodes,id)?id:'',key=over.find(o=>o.includes('.'))?.slice(1),one=over.find(o=>/^\+[\w-]+$/.test(o)&&o!=='+fonti')?.slice(1)
 go(node,{quick:fresh,pick:key&&exists(node,S.side)&&bundles(node,S.side).some(l=>l.key===key)?key:'',sel:one&&exists(one,S.side)&&one!==node?one:''})
 if(S.sel&&!shown.seats.has(S.sel))choose('')
 if(over.includes('+fonti')&&atlas.refs)zoom(3,null)
}
function where(){
 if(S.tab==='paths')return {key:'percorso-'+(S.route+1)+(S.card?'/+scheda':''),hash:'#percorso-'+(S.route+1)+'-'+S.side+'-'+(S.step+1)+(S.card?'/+'+S.card:'')}
 if(S.tab!=='map')return {key:'scheda-'+(S.tab+1),hash:'#scheda-'+(S.tab+1)}
 const chosen=S.pick||S.sel,over=chosen?'/+'+chosen:''
 // Passare da una scelta all’altra non aggiunge voci: Indietro la chiude.
 return {key:['livelli',...lineage(S.node,S.side)].join('/')+(chosen?'/+scelta':''),hash:'#livelli-'+S.side+'-'+(S.node||'0')+over}
}
$('showAtlas').onclick=()=>{if(!inAtlas()){enter();S.tab==='paths'?openRoute(S.route,S.step,S.card):S.tab==='map'?go(S.node,{quick:true}):openSheet(S.tab)}}
return {
 open,close,where,hold,
 up(){if(S.tab==='paths'){if(S.card)openCard('')}else if(S.tab==='map'){if(S.pick)pick('');else if(S.sel)choose('');else if(S.node)go(parentOf(S.node)||'')}},
 name:()=>S.tab==='paths'?routes[S.route].label+' · passo '+(S.step+1):S.tab==='map'?title(S.node):sheets[S.tab].label,
 page:()=>({...atlas,refs:atlas.refs||[],name:atlas.root,caption:atlas.title}),
 // Posizione per il feedback: solo numeri, nessun nome.
 position:()=>S.tab==='paths'?`percorsi-${S.route+1}-${S.step+1}`:S.tab==='map'?`livelli-${S.side}-${ids.indexOf(S.node)+1}`:`schede-${S.tab+1}`
}
})()
