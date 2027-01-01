// Parti comuni alle viste luoghi e livelli.
// Stati: simbolo e parola insieme, il colore è solo un aiuto.
const stateMarks={work:'M16 11a5 5 0 1 0 .01 0M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8',
 wait:shapes.wait,ok:'M5 17l8 8L27 8',alert:'M16 5v14M16 26v.5',idle:'M6 16h20',new:'M16 4v24M4 16h24'}
const stateMark=k=>`<svg class="mark ${k}" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="${stateMarks[k]}"/></svg>`
// Linee che girano attorno ai riquadri di un disegno: `selector` dice che cosa non si attraversa.
function router(ground,selector){
const CELL=6
let solid=[]
const rect=e=>{const r=e.getBoundingClientRect(),o=ground.getBoundingClientRect();return {x:r.x-o.x,y:r.y-o.y,w:r.width,h:r.height}}
const inside=(p,r,m=0)=>p.x>r.x-m&&p.x<r.x+r.w+m&&p.y>r.y-m&&p.y<r.y+r.h+m
const shown=e=>e.getClientRects().length>0
// Griglia dei costi: un riquadro non si attraversa, sfiorarlo costa, i bordi della mappa restano liberi.
function field(){
 const W=Math.floor(ground.clientWidth/CELL),H=Math.floor(ground.clientHeight/CELL),cost=new Float32Array(W*H).fill(1)
 const paint=(r,m,v)=>{
  for(let y=Math.max(0,Math.floor((r.y-m)/CELL));y<=Math.min(H-1,(r.y+r.h+m)/CELL);y++)
   for(let x=Math.max(0,Math.floor((r.x-m)/CELL));x<=Math.min(W-1,(r.x+r.w+m)/CELL);x++)
    if(inside({x:(x+.5)*CELL,y:(y+.5)*CELL},r,m))cost[y*W+x]=Math.max(cost[y*W+x],v)
 }
 solid=[...ground.querySelectorAll(selector)].filter(shown).map(rect)
 for(const r of solid){paint(r,9,2);paint(r,2,1e6)}
 for(let y=0;y<H;y++)for(const x of [0,1,W-2,W-1])cost[y*W+x]=Math.max(cost[y*W+x],x&&x<W-1?4:1e6)
 return {W,H,cost,paint}
}
// A* ortogonale: costa allungare, curvare e ripassare su una linea già tracciata. null se non c'è strada.
function trace(f,a,b,fromAt=.5,toAt=.5){
 const {W,H,cost}=f,A=rect(a),B=rect(b),D=[[1,0],[0,1],[-1,0],[0,-1]]
 const at=(r,part)=>Math.floor((r.y+r.h/2)/CELL)*W+Math.floor((r.x+r.w*part)/CELL)
 const start=at(A,fromAt),goal=at(B,toAt),gx=goal%W,gy=Math.floor(goal/W),best=new Map(),from=new Map(),heap=[]
 const push=(k,v)=>{let i=heap.push([v,k])-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}}
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[i][0]<=heap[c][0])break;[heap[c],heap[i]]=[heap[i],heap[c]];i=c}}return top}
 for(let d=0;d<4;d++){best.set(start*4+d,0);push(start*4+d,0)}
 let end=-1
 while(heap.length){
  const [,k]=pop(),cell=k>>2,dir=k&3,g=best.get(k)
  if(cell===goal){end=k;break}
  const x=cell%W,y=Math.floor(cell/W)
  for(let d=0;d<4;d++){
   if(d===(dir+2)%4)continue
   const u=x+D[d][0],v=y+D[d][1]
   if(u<0||v<0||u>=W||v>=H)continue
   const n=v*W+u,p={x:(u+.5)*CELL,y:(v+.5)*CELL},step=inside(p,A,3)||inside(p,B,3)?1:cost[n]
   if(step>=1e6)continue
   const total=g+step+(d===dir?0:7),key=n*4+d
   if(total<(best.get(key)??1e9)){best.set(key,total);from.set(key,k);push(key,total+Math.abs(u-gx)+Math.abs(v-gy))}
  }
 }
 if(end<0)return null
 let pts=[]
 for(let k=end;k!==undefined;k=from.get(k)){const c=k>>2;pts.unshift({x:(c%W+.5)*CELL,y:(Math.floor(c/W)+.5)*CELL})}
 // Taglia le parti sotto i due riquadri: la linea parte e arriva sul bordo.
 const i=pts.findLastIndex(p=>inside(p,A)),j=pts.findIndex((p,n)=>n>i&&inside(p,B))
 if(i<0||j<0)return null
 const edge=(p,q,r)=>p.x===q.x?{x:q.x,y:q.y>r.y+r.h/2?r.y+r.h+1:r.y-1}:{x:q.x>r.x+r.w/2?r.x+r.w+1:r.x-1,y:q.y}
 pts=[edge(pts[i],pts[i+1],A),...pts.slice(i+1,j),edge(pts[j],pts[j-1],B)]
 for(const p of pts.slice(1,-1))f.paint({x:p.x,y:p.y,w:0,h:0},7,9)
 return pts.filter((p,n)=>!n||n===pts.length-1||!((pts[n-1].x===p.x&&p.x===pts[n+1].x)||(pts[n-1].y===p.y&&p.y===pts[n+1].y)))
}
function curve(pts){
 let d='M'+pts[0].x+' '+pts[0].y
 for(let i=1;i<pts.length-1;i++){
  const b=pts[i],near=q=>{const l=Math.hypot(q.x-b.x,q.y-b.y),r=Math.min(7,l/2);return {x:b.x+(q.x-b.x)*r/l,y:b.y+(q.y-b.y)*r/l}}
  const p=near(pts[i-1]),q=near(pts[i+1])
  d+=` L${p.x} ${p.y} Q${b.x} ${b.y} ${q.x} ${q.y}`
 }
 return d+` L${pts.at(-1).x} ${pts.at(-1).y}`
}
return {rect,inside,shown,field,trace,curve,solids:()=>solid}
}
