// Scena di un percorso: tutti i componenti coinvolti, dentro i loro gruppi, con le zone e il varco sul confine.
// Il percorso va da sinistra a destra; sul telefono dall'alto in basso (`down`). Qui si calcolano solo posti e linee.
//
// areas: [{id, title, kids}] le zone nell'ordine del flusso; gate: il varco, tra le prime due, o null.
// Un elemento è {id, kids, rank}: con `kids` è un gruppo con cornice e titolo. `rank` è la distanza dalla partenza.
// versions: per ogni versione {here: componenti presenti, edges: linee}. I posti valgono per tutte le versioni date.
// sizes(larghezza) → id → altezza del riquadro; titles: id → larghezza del titolo.
function sceneFor({areas,gate,versions,W,down,sizes,titles,widths}){
 const PAD=down?8:12,HEAD=down?27:31,EDGE=down?8:14,CROSS=down?30:28
 const kidsOf=new Map(),scan=list=>list.forEach(n=>{if(n.kids){if(n.kids.length>1)kidsOf.set(n.id,n.kids.length);scan(n.kids)}})
 for(const a of areas){if(a.kids.length>1)kidsOf.set('@'+a.id,a.kids.length);scan(a.kids)}
 if(gate)scan([gate])
 // Come si dispongono gli elementi di un gruppo: in fila secondo il flusso, uno accanto all'altro, o su due file.
 const SHAPES={flow:list=>[...new Set(list.map(n=>n.rank))].sort((a,b)=>a-b).map(r=>list.filter(n=>n.rank===r)),
  queue:list=>list.map(n=>[n]),pile:list=>[list],back:list=>[[...list].reverse()],
  snake:list=>{const n=Math.ceil(list.length/2),top=list.slice(0,n),low=list.slice(n).reverse();while(low.length<n)low.unshift(null);return top.map((t,i)=>[t,low[i]].filter(Boolean))},
  double:list=>{const n=Math.ceil(list.length/2);return list.slice(0,n).map((t,i)=>[t,list[n+i]].filter(Boolean))}}
 const names=[...kidsOf.keys()],choices=names.map(id=>kidsOf.get(id)>2?['flow','queue','pile','back','snake','double']:['flow','queue','pile','back'])
 let combos=[{}];names.forEach((id,i)=>{combos=combos.flatMap(c=>choices[i].map(s=>({...c,[id]:s}))).slice(0,4000)})

 // Misure e posti. `m` è la direzione del flusso, `c` quella trasversale.
 function place(shape,cardW,gap){
  const tall=sizes(cardW),boxes={},frames={},heads={}
  const size=(n)=>{
   if(!n.kids)return down?{m:tall[n.id],c:cardW}:{m:cardW,c:tall[n.id]}
   const inner=pack(n.kids,shape[n.id]||'flow'),least=titles[n.id]+2*PAD
   const w=(down?inner.c:inner.m)+2*PAD,h=(down?inner.m:inner.c)+HEAD+PAD
   return {m:down?h:Math.max(w,least),c:down?Math.max(w,least):h,inner}
  }
  function pack(list,how){
   const lines=SHAPES[how](list).map(l=>l.map(n=>({n,s:size(n)})))
   const gaps=(a,b)=>gap*([...a,...b].some(x=>x.n.kids)?.72:1)
   const rows=lines.map(l=>({l,m:Math.max(...l.map(x=>x.s.m)),c:l.reduce((t,x)=>t+x.s.c,0)+CROSS*(l.length-1)}))
   let m=0;rows.forEach((r,i)=>{if(i)m+=gaps(rows[i-1].l,r.l);r.at=m;m+=r.m})
   return {rows,m,c:Math.max(...rows.map(r=>r.c))}
  }
  const rect=(m,c,s)=>down?{x:c,y:m,w:s.c,h:s.m}:{x:m,y:c,w:s.m,h:s.c}
  function put(p,m,c,room){
   for(const r of p.rows){
    const alone=r.l.length===1&&r.l[0].n.kids&&down
    let at=c+(room-(alone?room:r.c))/2
    for(const x of r.l){if(alone)x.s={...x.s,c:room};settle(x.n,x.s,m+r.at+(r.m-x.s.m)/2,at);at+=x.s.c+CROSS}
   }
  }
  function settle(n,s,m,c){
   const box=rect(m,c,s);if(!n.kids){boxes[n.id]=box;return}
   frames[n.id]=box;heads[n.id]={x:box.x+PAD,y:box.y+5,w:titles[n.id],h:HEAD-9}
   if(down)put(s.inner,m+HEAD,c+PAD,s.c-2*PAD);else put(s.inner,m+PAD+(s.m-2*PAD-s.inner.m)/2,c+HEAD,s.c-HEAD-PAD)
  }
  // Le zone una dopo l'altra, con il varco a cavallo del confine tra le prime due.
  const parts=[],TOP=26,gateSize=gate&&size(gate);let m=down?0:0
  areas.forEach((a,i)=>{
   if(i===1&&gate)parts.push({gate:true})
   parts.push({a,p:a.kids.length?pack(a.kids,shape['@'+a.id]||'flow'):null})
  })
  if(gate&&areas.length<2)parts.push({gate:true})
  let room=0;for(const x of parts)room=Math.max(room,x.gate?gateSize.c:x.p?x.p.c:0)
  const over=down?W-2*EDGE:room,bands=[];let wall=null,from=0
  parts.forEach((x,i)=>{
   if(x.gate){m+=i?gap*.72:10;x.at=m;wall=m+gateSize.m/2;if(bands.length)bands.at(-1).to=wall;from=wall;m+=gateSize.m;return}
   const before=parts[i-1]
   if(before&&!before.gate){m+=EDGE;bands.at(-1).to=m;from=m}
   m+=before?.gate?(down?gap*.72+14:gap*.72):EDGE+(down?TOP-6:0)
   x.at=m;if(x.p)m+=x.p.m;bands.push({id:x.a.id,title:x.a.title,from})
  })
  if(parts.at(-1)?.gate){m+=EDGE;if(!bands.length)bands.push({from:0})}else m+=EDGE+4
  bands.at(-1).to=m
  const cross=down?EDGE:TOP+8
  for(const x of parts)if(x.gate)settle(gate,gateSize,x.at,cross+(over-gateSize.c)/2);else if(x.p)put(x.p,x.at,cross,over)
  return {boxes,frames,heads,bands,wall,m,c:down?Math.max(W,room+2*EDGE):cross+room+EDGE+4}
 }

 // Quanto è buona una disposizione, prima di provare le linee: strade corte, nel verso giusto, scena compatta.
 const mid=r=>({x:r.x+r.w/2,y:r.y+r.h/2})
 function guess(p){
  let sum=down?p.m*.014:p.c*.006+Math.max(0,p.c-380)*.03
  const at={...p.frames,...p.boxes}
  for(const v of versions)for(const e of v.edges){
   const a=mid(at[e.a]),b=mid(at[e.b]),dm=down?b.y-a.y:b.x-a.x,dc=Math.abs(down?b.x-a.x:b.y-a.y)
   sum+=(Math.abs(dm)+dc)/110+(dm<-8?3:dm<8?(down?.8:1.5):0)+(dc>6&&Math.abs(dm)>8?.7:0)+(!down&&Math.abs(dm)<8&&b.y<a.y?1.2:0)
  }
  return sum
 }
 const start=down?30:36,ready=[];let least=null
 for(const shape of combos){
  for(const w of widths){ // la larghezza più comoda che ci sta
   const p=place(shape,w,start),used=down?p.c:p.m;if(!least||used<least.used)least={shape,w,p,used,cost:0};if(used>W+.5)continue
   ready.push({shape,w,p,used,cost:guess(p)+(widths[0]-w)*.03});break
  }
 }
 if(!ready.length)ready.push(least) // schermo strettissimo: la meno larga
 ready.sort((a,b)=>a.cost-b.cost)
 let best=null,tried=0
 for(const r of ready.slice(0,26)){
  let p=r.p
  if(!down){ // lo spazio che avanza allarga i corridoi, poi centra la scena
   const wider=place(r.shape,r.w,start+10).m-p.m,gap=start+Math.min(46,(W-p.m)/wider*10);p=place(r.shape,r.w,gap)
   const rest=W-p.m
   if(rest>1){
    const move=o=>Object.values(o).forEach(b=>{b.x+=rest/2});move(p.boxes);move(p.frames);move(p.heads)
    p.bands.forEach((b,i)=>{b.from=i?b.from+rest/2:0;b.to=i===p.bands.length-1?W:b.to+rest/2});if(p.wall!==null)p.wall+=rest/2
   }
  }
  const height=down?p.m:p.c,found=[];let lost=0,ugly=0
  const door=gate&&(p.frames[gate.id]||p.boxes[gate.id]),walls=p.wall===null||!door?[]:down?[{x:0,y:p.wall-4,w:door.x-10,h:8},{x:door.x+door.w+10,y:p.wall-4,w:W-door.x-door.w-10,h:8}]:[{x:p.wall-4,y:0,w:8,h:door.y-10},{x:p.wall-4,y:door.y+door.h+10,w:8,h:height-door.y-door.h-10}]
  versions.forEach((v,i)=>{
   const boxes={},shut=[],hollow=new Set(),lines=[]
   for(const id of v.here){if(p.boxes[id])boxes[id]=p.boxes[id];else if(p.frames[id]){lines.push(p.frames[id]);shut.push(p.heads[id])}}
   for(const e of v.edges)for(const k of [e.a,e.b])if(!boxes[k]){boxes[k]=p.frames[k];hollow.add(k)}
   const how={gap:down?28:44,frames:p.wall===null?lines:[...lines,down?{x:0,y:p.wall,w:W,h:0,near:12}:{x:p.wall,y:0,w:0,h:height,near:12}],hollow},jobs=v.edges.map(e=>({...e,prio:60}))
   let got=lanes(boxes,[...shut,...walls,...zoneTitles(p,down)],jobs,W,height,how)
   if(got.size<jobs.length){const other=lanes(boxes,[...shut,...walls,...zoneTitles(p,down)],jobs,W,height,{...how,cross:true});lost+=jobs.length-got.size;if(other.size>got.size){got=other;lost+=10*(jobs.length-got.size)}else lost+=10*(jobs.length-got.size)}
   for(const l of got.values())ugly+=l.base;found[i]=got
  })
  const score=lost*20+ugly+r.cost*.6;if(!best||score<best.score)best={score,lost,...p,height,cardW:r.w,found}
  if(++tried>=7&&!best.lost)break
 }
 return best
}
const zoneTitles=(p,down)=>p.bands.filter(b=>b.title).map((b,i)=>down?{x:8,y:b.from+(i?6:7),w:b.title.length*8.6,h:14}:{x:b.from+12,y:9,w:b.title.length*8.6,h:14})
