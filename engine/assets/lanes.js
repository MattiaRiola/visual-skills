// Vista livelli: disposizione in colonne e linee ordinate. Una linea ha al massimo due curve, non passa sotto un riquadro
// e non ne incrocia un'altra; se non ci sta la mappa lo dice.

// --- Disposizione ----------------------------------------------------------
// items: {id, slots:[[riga,colonna],…]}; edges: [a, b, peso, tipo in ogni versione]. Cerca i posti che rendono le linee corte e dirette.
// Riparte da più disposizioni di partenza, sempre le stesse, e restituisce le migliori: quella giusta si sceglie provando le linee.
function arrange(items,edges,columns,head,tries=14){
 const best=new Map();let seed=7
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 for(let n=0;n<(items.length>5?tries:8);n++){
  const start=n?items.map(it=>({...it,slots:it.slots.map(s=>[random(),s]).sort((x,y)=>x[0]-y[0]).map(x=>x[1])})):items,found=settleIn(start,edges,columns,head)
  const name=JSON.stringify(found.at);if(!best.has(name))best.set(name,found)
 }
 return [...best.values()].sort((x,y)=>x.cost-y.cost)
}
function settleIn(items,edges,columns,head){
 const at={},taken=new Map(),name=s=>s[0]*64+s[1]*2
 for(const it of items){
  const s=it.slots.find(s=>!taken.has(name(s)));at[it.id]=s;taken.set(name(s),it.id)
 }
 const links=edges.filter(([a,b])=>at[a]&&at[b])
 // Coppie di linee che possono incrociarsi: quelle senza un estremo in comune.
 const pairs=[];links.forEach(([a,b,w],i)=>{for(const [c,d,v] of links.slice(i+1))if(a!==c&&a!==d&&b!==c&&b!==d)pairs.push([a,b,c,d,.8*Math.min(w,v)])})
 const byId=new Map(items.map(it=>[it.id,{can:new Set(it.slots.map(name))}]))
 const count={};for(const [a,b,w] of links)if(w>1)for(const k of [a,b])count[k]=(count[k]||0)+1
 const hubs=new Set(Object.keys(count).filter(k=>count[k]>2))
 const free=(p,q)=>{ // nessuno in mezzo, sulla stessa riga o colonna
  const flat=p[0]===q[0],k=flat?1:0,lo=Math.min(p[k],q[k]),hi=Math.max(p[k],q[k])
  for(let i=lo+1;i<hi;i++)if(taken.has(flat?p[0]*64+i*2:i*64+p[1]*2))return false
  return true
 }
 // `head`: prima riga dentro la cornice. Il titolo sta sopra la prima colonna, e lì una linea dall'alto non scende dritta.
 const one=(p,q)=>(Math.min(p[0],q[0])<head&&Math.max(p[0],q[0])>=head&&(p[0]>q[0]?p:q)[1]===0?1.3:0)+bare(p,q)
 const bare=(p,q)=>{
  const dr=Math.abs(p[0]-q[0]),dc=Math.abs(p[1]-q[1])
  if((!dr||!dc)&&free(p,q))return .3*(dr+dc)
  if(dr===1)return 1+.35*dc
  if(!dr)return 2+.3*dc
  if(!dc)return 2.8+.3*dr // stessa colonna con qualcuno in mezzo
  if(dc<=1)return 1.6+.3*dr
  return 4+dr+dc
 }
 const side=(a,b,c)=>Math.sign((b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]))
 const cost=()=>{
  let sum=0
  const far=new Map()
  for(const [a,b,w,kinds] of links){
   const h=hubs.has(a)?a:hubs.has(b)?b:'',p=at[a],q=at[b],dr=Math.abs(p[0]-q[0])
   // Chi ha tante linee le manda in un tronco nel corridoio: costa poco, ma ogni tipo di linea in più ne vuole un altro.
   if(h&&w>1&&dr>1){sum+=w*1.1;kinds.forEach((k,v)=>{const name=h+v+(at[h===a?b:a][0]>at[h][0]);if(k)far.set(name,(far.get(name)||new Set()).add(k+(h===a)))})}
   else sum+=w*one(p,q)
  }
  for(const set of far.values())sum+=(set.size-1)*(columns===2?7:2)
  for(const x of pairs){
   const A=at[x[0]],B=at[x[1]],C=at[x[2]],D=at[x[3]]
   if(side(A,B,C)*side(A,B,D)<0&&side(C,D,A)*side(C,D,B)<0)sum+=x[4]
  }
  // A parità di linee, prima le righe alte e il centro.
  for(const it of items){const s=at[it.id];sum+=.08*Math.abs(s[1]-(columns-1)/2)+.05*Math.abs(s[0])}
  return sum
 }
 let best=cost()
 for(let round=0;round<12;round++){
  let better=false
  for(const it of items)for(const s of it.slots){
   const old=at[it.id],other=taken.get(name(s))
   if(other===it.id||other&&!byId.get(other).can.has(name(old)))continue
   const put=(x,y)=>{at[it.id]=x;taken.delete(name(old));taken.delete(name(s));taken.set(name(x),it.id);if(other){at[other]=y;taken.set(name(y),other)}}
   put(s,old)
   const now=cost()
   if(now<best-1e-6){best=now;better=true}
   else{at[it.id]=old;taken.delete(name(s));taken.set(name(old),it.id);if(other){at[other]=s;taken.set(name(s),other)}}
  }
  if(!better)break
 }
 return {at,cost:best}
}

// --- Linee -----------------------------------------------------------------
// `frames`: cornici da attraversare ma non da seguire; `hollow`: gruppi che sono un estremo, ma dentro cui si può passare.
// Un collegamento con `extra` si disegna solo dove resta posto, dopo gli altri; prima, però, ogni riquadro ne ha almeno uno.
// boxes: id → {x,y,w,h}; blocks: altri rettangoli da non toccare; edges: {key,a,b,kind,there,back,prio,direct}.
// `direct` esclude i giri attorno (resta permesso uscire e rientrare dallo stesso corridoio); un riquadro `upright` si attacca solo sopra e sotto. Opzioni: `cross` permette gli
// incroci, `fixed` sono linee già disegnate, `gap` è lo spazio tra le colonne,
// `frame` la cornice, che si attraversa ma non si percorre. Restituisce key → {pts,…}.
// Due linee dello stesso tipo possono avere un tronco comune solo se escono tutte dallo stesso riquadro o ci arrivano tutte;
// una a doppio senso resta sempre da sola: altrimenti si leggerebbe un collegamento che non esiste.
// `snug`: ultimo tentativo per le linee aggiunte, più vicine ai riquadri ma sempre staccate dalle altre linee.
// Una linea senza posto fa spostare quelle che la bloccano; se non basta, resta fuori chi ha `prio` minore.
function lanes(boxes,blocks,edges,width,height,{cross=false,fixed=new Map(),gap=44,frame=null,frames=frame?[frame]:[],hollow=new Set(),apart=9,snug=false}={}){
 const CLEAR=snug?4:gap>40?9:8,APART=apart,INSET=12,HARD=1e6
 // Corridoio allargato sul telefono: tre linee affiancate, con attacchi un po' più corti.
 const wider=gap>28&&gap<=40,stub=snug?8:wider?10:14
 const pair=gap>40?8:5,tail=gap>40?13:9
 const solid=[...Object.entries(boxes).filter(([id])=>!hollow.has(id)),...blocks.map(b=>['',b])].map(([id,{x,y,w,h}])=>({id,x,y,w,h}))
 const flat=side=>side==='l'||side==='r',out=side=>side==='l'||side==='t'?-1:1
 const ends=(r,side)=>side==='l'?r.x:side==='r'?r.x+r.w:side==='t'?r.y:r.y+r.h
 const segments=pts=>pts.slice(1).map((q,i)=>{const p=pts[i],v=p.x===q.x;return v?{v,at:p.x,lo:Math.min(p.y,q.y),hi:Math.max(p.y,q.y)}:{v,at:p.y,lo:Math.min(p.x,q.x),hi:Math.max(p.x,q.x)}})
 function clear(list,a,b){
  for(const s of list){
   if(s.at<5||s.lo<3||s.at>(s.v?width:height)-5||s.hi>(s.v?height:width)-3)return false
   for(const f of frames){const [p,q,u,w]=s.v?[f.x,f.x+f.w,f.y,f.y+f.h]:[f.y,f.y+f.h,f.x,f.x+f.w];if((Math.abs(s.at-p)<(f.near||6)||Math.abs(s.at-q)<(f.near||6))&&s.hi>u&&s.lo<w)return false}
   for(const r of solid){
    const m=r.id&&(r.id===a||r.id===b)?-.5:CLEAR
    if(s.v?s.at>r.x-m&&s.at<r.x+r.w+m&&s.hi>r.y-m&&s.lo<r.y+r.h+m:s.at>r.y-m&&s.at<r.y+r.h+m&&s.hi>r.x-m&&s.lo<r.x+r.w+m)return false
   }
  }
  return true
 }
 // Attacchi possibili su un lato; sui lati lunghi anche davanti ai corridoi ai fianchi dell'altro riquadro.
 function ports(r,side,o){
  const h=flat(side),size=h?r.h:r.w,from=h?r.y:r.x,edge=size<60?10:INSET,room=Math.max(0,size-2*edge)
  const list=(snug?[.5,.35,.65,.15,.85,0,1]:size<60?[.5,0,1]:[.5,.35,.65,.2,.8]).map(f=>[Math.round(from+edge+room*f),Math.abs(f-.5)])
  if(!h)for(const x of [o.x-gap/2,o.x+o.w+gap/2].flatMap(x=>[x,x-pair,x+pair,...(wider?[x-9,x+9]:[]),...(snug?[x-10,x-7,x-3,x+3,x+7,x+10]:[])]))if(x>=from+edge&&x<=from+size-edge)list.push([Math.round(x),Math.abs((x-from)/size-.5)*.5])
  return list
 }
 // Tutte le forme con al massimo due curve tra due riquadri.
 function* shapes_(A,B,tight){
  for(const [s,t] of [['b','t'],['t','b'],['r','l'],['l','r']]){ // dritta
   const h=flat(s);if((ends(B,t)-ends(A,s))*out(s)<12)continue
   const lo=Math.max(h?A.y:A.x,h?B.y:B.x)+INSET,hi=Math.min(h?A.y+A.h:A.x+A.w,h?B.y+B.h:B.x+B.w)-INSET
   if(hi<lo)continue
   const ma=h?A.y+A.h/2:A.x+A.w/2,mb=h?B.y+B.h/2:B.x+B.w/2,all=[ma,mb,(lo+hi)/2];for(let c=lo;c<=hi;c+=5)all.push(c)
   for(const c of all){const k=Math.round(c);if(k>=lo-1&&k<=hi+1)yield [h?[{x:ends(A,s),y:k},{x:ends(B,t),y:k}]:[{x:k,y:ends(A,s)},{x:k,y:ends(B,t)}],s,t,Math.min(Math.abs(k-ma)/(h?A.h:A.w)+Math.abs(k-mb)/(h?B.h:B.w),1)]}
  }
  for(const s of 'tbrl')for(const t of 'tbrl'){
   const h=flat(s),e=ends(A,s),d=ends(B,t),P=ports(A,s,B),Q=ports(B,t,A)
   if(h!==flat(t)){ // una curva
    for(const [p,f] of P)for(const [q,g] of Q)if((q-e)*out(s)>=stub&&(p-d)*out(t)>=stub)yield [h?[{x:e,y:p},{x:q,y:p},{x:q,y:d}]:[{x:p,y:e},{x:p,y:q},{x:d,y:q}],s,t,f+g]
    continue
   }
   const mids=[]
   if(s!==t){if((d-e)*out(s)<2*tail+2)continue;const lo=Math.min(e,d)+tail,hi=Math.max(e,d)-tail;mids.push((lo+hi)/2);for(let m=lo;m<=hi;m+=snug?3:6)mids.push(m);for(let m=hi;m>lo&&m>hi-12;m-=4)mids.push(m)}
   else for(let m=tail+1;m<=(tight?gap-tail:64);m+=4)mids.push((out(s)>0?Math.max(e,d):Math.min(e,d))+m*out(s))
   for(const [p,f] of P)for(const [q,g] of Q){
    if(Math.abs(p-q)<16)continue
    for(const m0 of mids){const m=Math.round(m0);yield [h?[{x:e,y:p},{x:m,y:p},{x:m,y:q},{x:d,y:q}]:[{x:p,y:e},{x:p,y:m},{x:q,y:m},{x:q,y:d}],s,t,f+g+(s===t?1.5:0)]}
   }
  }
 }
 const long=pts=>pts.slice(1).reduce((n,q,i)=>n+Math.abs(q.x-pts[i].x)+Math.abs(q.y-pts[i].y),0)
 const around=pts=>{const x=pts.map(p=>p.x),y=pts.map(p=>p.y);return [Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y)]}
 function options(e){
  const {a,b,direct}=e,A=boxes[a],B=boxes[b],list=[]
  // Prima si scartano le strade che toccano un riquadro, senza creare nulla: sono quasi tutte.
  const walls=solid.map(r=>{const m=r.id&&(r.id===a||r.id===b)?-.5:CLEAR;return [r.x-m,r.x+r.w+m,r.y-m,r.y+r.h+m]})
  const hits=pts=>{
   for(let i=1;i<pts.length;i++){
    const p=pts[i-1],q=pts[i],x0=Math.min(p.x,q.x),x1=Math.max(p.x,q.x),y0=Math.min(p.y,q.y),y1=Math.max(p.y,q.y)
    for(const w of walls)if(x1>w[0]&&x0<w[1]&&y1>w[2]&&y0<w[3])return true
   }
   return false
  }
  for(const [pts,s,t,off] of shapes_(A,B,direct)){
   if(A.upright&&flat(s)||B.upright&&flat(t)||hits(pts))continue
   list.push({pts,s,t,base:long(pts)/90+(pts.length-2)*1.3+off*1.4})
  }
  // Dalla più corta: bastano le prime libere.
  const good=[]
  for(const o of list.sort((x,y)=>x.base-y.base)){
   const parts=segments(o.pts);if(!clear(parts,a,b))continue
   if(good.push({...e,...o,parts,area:around(o.pts)})>=(snug?900:260))break
  }
  return good
 }
 // Il tronco comune: punto condiviso su un riquadro, stesso tipo e stesso verso.
 const headAt=(l,end)=>Boolean(end?l.there:l.back)
 function shared(l,m){
  if(l.kind!==m.kind||Boolean(l.there)===Boolean(l.back)||Boolean(m.there)===Boolean(m.back))return null
  for(const i of [0,1])for(const j of [0,1]){
   if((i?l.b:l.a)!==(j?m.b:m.a)||headAt(l,i)!==headAt(m,j))continue
   const p=l.pts.at(-i),q=m.pts.at(-j);if(p.x===q.x&&p.y===q.y)return [i?[...l.pts].reverse():l.pts,j?[...m.pts].reverse():m.pts]
  }
  return null
 }
 // Quanto si disturbano due linee: HARD se non possono stare insieme.
 function clash(l,m){
  const p=l.area,q=m.area;if(p[0]-q[1]>16||q[0]-p[1]>16||p[2]-q[3]>16||q[2]-p[3]>16)return 0
  let x=l.parts,y=m.parts;const both=shared(l,m)
  if(both){
   let [p,q]=both.map(t=>t.slice())
   while(p.length>1&&q.length>1){
    const dx=Math.sign(p[1].x-p[0].x),dy=Math.sign(p[1].y-p[0].y)
    if(dx!==Math.sign(q[1].x-q[0].x)||dy!==Math.sign(q[1].y-q[0].y))break
    const a=Math.abs(p[1].x-p[0].x+p[1].y-p[0].y),b=Math.abs(q[1].x-q[0].x+q[1].y-q[0].y),n=Math.min(a,b),to={x:p[0].x+dx*n,y:p[0].y+dy*n}
    if(a===n)p.shift();else p[0]=to
    if(b===n)q.shift();else q[0]=to
   }
   if(p.length<2||q.length<2)return HARD
   x=segments(p);y=segments(q)
  }
  let sum=0
  for(let i=0;i<x.length;i++)for(let j=0;j<y.length;j++){
   if(both&&!i&&!j)continue
   const s=x[i],t=y[j]
   if(s.v===t.v){const d=Math.abs(s.at-t.at);if(d<16&&s.hi>t.lo-4&&s.lo<t.hi+4){if(d<APART)return HARD;sum+=.5}}
   else if(s.at>t.lo-3&&s.at<t.hi+3&&t.at>s.lo-3&&t.at<s.hi+3){
    // Un incrocio si attraversa per intero: fermarsi contro un'altra linea sembrerebbe una diramazione.
    if(!cross||!both&&Math.min(s.at-t.lo,t.hi-s.at,t.at-s.lo,s.hi-t.at)<5)return HARD;sum+=2.6
   }
  }
  return sum
 }
 const jobs=edges.filter(e=>boxes[e.a]&&boxes[e.b]).map(e=>({prio:1,...e})).map(e=>({...e,options:options(e),blame:0})).filter(e=>e.options.length)
 const more=jobs.filter(e=>e.extra);jobs.splice(0,jobs.length,...jobs.filter(e=>!e.extra))
 jobs.sort((x,y)=>y.prio-x.prio||x.options.length-y.options.length)
 let drawn=new Map([...fixed].map(([k,l])=>[k,{...l,prio:Infinity}])),best=null
 const weigh=()=>jobs.reduce((n,e)=>n+(drawn.has(e.key)?drawn.get(e.key).base/1000:e.prio),0)
 const keep=()=>{const now=weigh();if(!best||now<best.now-1e-9)best={now,drawn:new Map(drawn)}}
 const queue=[...jobs]
 for(let round=0;queue.length&&round<30+10*jobs.length;round++){
  const e=queue.shift();let pick=null
  for(const o of e.options){
   if(pick&&o.base>=pick.score)break
   let score=o.base;const hit=[],l=o
   for(const [k,m] of drawn){
    const c=clash(l,m)
    if(c<HARD)score+=c
    else{if(m.prio===Infinity){score=Infinity;break}hit.push(k);score+=(m.prio>e.prio?10:6)+5*jobs.find(j=>j.key===k).blame}
    if(pick&&score>=pick.score)break
   }
   if(score<(pick?.score??Infinity))pick={score,l,hit}
  }
  if(!pick)continue
  for(const k of pick.hit){drawn.delete(k);const j=jobs.find(j=>j.key===k);j.blame++;queue.push(j)}
  drawn.set(e.key,pick.l);keep()
 }
 drawn=best?best.drawn:drawn
 // Chi è rimasto fuori riprova, poi ognuna cerca una strada migliore con le altre ferme.
 for(const e of [...jobs.filter(e=>!drawn.has(e.key)),...jobs]){
  const old=drawn.get(e.key);drawn.delete(e.key);let pick=null
  for(const o of e.options){
   if(pick&&o.base>=pick.score)break
   let score=o.base;for(const m of drawn.values()){score+=clash(o,m);if(score>=HARD)break}
   if(score<HARD&&(!pick||score<pick.score))pick={score,l:o}
  }
  if(pick||old)drawn.set(e.key,pick?pick.l:old)
 }
 // Le altre: prima una per ogni riquadro rimasto senza linee, poi tutte quelle che trovano posto, dalla più corta.
 const best_=(e,others)=>{let pick=null;for(const o of e.options){if(pick&&o.base>=pick.score)break;let score=o.base;for(const m of others.values()){score+=clash(o,m);if(score>=HARD)break}if(score<HARD&&(!pick||score<pick.score))pick={score,l:o}}return pick?.l}
 if(more.length){
  more.sort((x,y)=>x.options[0].base-y.options[0].base)
  const seen=()=>new Set([...drawn.values()].flatMap(l=>[l.a,l.b])),bare=()=>{const has=seen();return [...new Set(more.flatMap(e=>[e.a,e.b]))].filter(id=>!has.has(id))}
  for(const id of bare()){
   if(seen().has(id))continue
   const mine=more.filter(e=>e.a===id||e.b===id);let done=false
   for(const e of mine){const l=best_(e,drawn);if(l){drawn.set(e.key,l);done=true;break}}
   // Se tutto è occupato, una linea già disegnata può cambiare strada.
   if(!done)search:for(const e of mine)for(const o of e.options.slice(0,90)){
    const hit=[];for(const [k,m] of drawn)if(clash(o,m)>=HARD&&hit.push(k)>1)break
    const job=hit.length===1&&!fixed.has(hit[0])&&jobs.find(j=>j.key===hit[0]);if(!job)continue
    const next=new Map(drawn);next.delete(hit[0]);next.set(e.key,o);const l=best_(job,next)
    if(l){next.set(job.key,l);drawn=next;break search}
   }
  }
  for(const e of more)if(!drawn.has(e.key)){const l=best_(e,drawn);if(l)drawn.set(e.key,l)}
 }
 // Attacchi distribuiti con regolarità: una linea o un tronco solo sta al centro del lato, più attacchi a distanze uguali.
 for(let round=0;round<3;round++)for(const id in boxes)for(const side of 'tblr'){
  const h=flat(side),c=h?'y':'x',groups=new Map()
  for(const [key,l] of drawn)for(const end of [0,1])if((end?l.b:l.a)===id&&(end?l.t:l.s)===side){const at=l.pts.at(-end)[c];groups.set(at,[...(groups.get(at)||[]),[key,end]])}
  const r=boxes[id],start=h?r.y:r.x,size=h?r.h:r.w;let i=0
  for(const [at,list] of [...groups].sort((x,y)=>x[0]-y[0])){
   const to=Math.round(start+size*++i/(groups.size+1));if(to===at||list.some(([k])=>fixed.has(k)))continue
   const next=new Map()
   for(const [key,end] of list){
    const l=drawn.get(key),pts=l.pts.map(p=>({...p}))
    if(pts.length===2){const o=boxes[end?l.a:l.b],lo=(h?o.y:o.x)+INSET-2,hi=(h?o.y+o.h:o.x+o.w)-INSET+2;if(to<lo||to>hi)break;pts[0][c]=pts[1][c]=to}
    else{const e=end?pts.length-1:0,n=end?e-1:1;pts[e][c]=pts[n][c]=to;if(pts.length===4&&Math.abs(pts[0][c]-pts[3][c])<16)break}
    if(pts.slice(1).some((q,j)=>Math.abs(q.x-pts[j].x)+Math.abs(q.y-pts[j].y)<tail))break
    const parts=segments(pts);if(!clear(parts,l.a,l.b))break
    next.set(key,{...l,pts,parts,area:around(pts)})
   }
   if(next.size<list.length)continue
   const now=new Map([...drawn,...next]),noise=all=>[...next.keys()].reduce((n,k)=>n+[...all].reduce((m,[o,x])=>o===k?m:m+clash(all.get(k),x),0),0)
   if(noise(now)<=noise(drawn)+.6&&noise(now)<HARD)drawn=now
  }
 }
 return drawn
}
const softCorners=(pts,r=9)=>pts.map((p,i)=>{
 if(!i)return 'M'+p.x+' '+p.y
 const q=pts[i+1];if(!q)return 'L'+p.x+' '+p.y
 const o=pts[i-1],a=Math.hypot(p.x-o.x,p.y-o.y),b=Math.hypot(q.x-p.x,q.y-p.y),k=Math.min(r,a/2,b/2)
 return `L${p.x+(o.x-p.x)*k/a} ${p.y+(o.y-p.y)*k/a}Q${p.x} ${p.y} ${p.x+(q.x-p.x)*k/b} ${p.y+(q.y-p.y)*k/b}`
}).join('')
