if(panorama){
 $('map').querySelector('h1').textContent=panorama.title
 $('map').querySelector('aside small').textContent=panorama.conclusion
 panorama.cases.forEach((s,i)=>btn($('scenarios'),s.label,()=>{example=i;plot()}))
 new ResizeObserver(routeTree).observe($('tree'))
}
function plot(){
 hideTip()
 const scenario=panorama.cases[example],plan=panorama.layout[model],out=scenario.outcomes[model]
 const tree=$('tree'),before={}
 for(const b of tree.querySelectorAll('button'))before[b.id]=b.getBoundingClientRect()
 $('tryStory').hidden=!workshop||model!==workshop.model||example!==workshop.scenario
 $('situation').textContent=scenario.question
 $('options').replaceChildren()
 $('options').style.setProperty('--alternatives',Math.min(panorama.layout.length,3))
 panorama.layout.forEach((entry,i)=>{
  const b=btn($('options'),'',()=>{model=i;plot();$('options').children[i].focus({preventScroll:true})})
  b.innerHTML=symbol(entry.icon)
  add(b,'b',entry.label);add(b,'span',scenario.outcomes[i].summary)
  b.setAttribute('aria-pressed',i===model)
 })
 Array.from($('scenarios').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===example))
 $('outcome').textContent=out.summary;$('consequence').textContent=out.text
 $('trade').textContent=plan.trade;$('mapTitle').textContent=plan.heading
 state($('mapStatus'),out.notice)
 tree.replaceChildren()
 tree.style.setProperty('--columns',plan.columns)
 tree.style.minWidth=plan.columns>6?plan.columns*61+'px':''
 for(const [id,key,row,start,span] of plan.nodes.concat(out.tail||[])){
  const [k,title,role,explain]=data.actors[key]
  const b=btn(tree,'',()=>zoom(1,[title,k,explain||role,key]),'role')
  b.id='role-'+id;b.style.gridRow=row;b.style.gridColumn=start+' / span '+span
  b.innerHTML=sprite(k,portrait(title),data.emblems?.[key]);tip(b,title+' · '+role)
  const box=add(b,'div');add(box,'b',title);add(box,'small',role)
  if(row>1&&span===plan.columns)b.classList.add('end','wide')
  const flag=out.status?.[id]
  if(flag)b.classList.add(({alert:'failure',wait:'caution',idle:'idle',ok:'end'})[flag])
 }
 const changed=new Map(out.changes)
 tree.links=plan.links.concat(out.extra||[]).map(([a,b,k],i)=>[a,b,changed.get(i)||k,!out.inactive?.includes(i)])
 routeTree()
 if(!reduced&&Object.keys(before).length)for(const b of tree.querySelectorAll('button')){
  const old=before[b.id],r=b.getBoundingClientRect()
  b.animate([old?{transform:'translate('+(old.x-r.x)+'px,'+(old.y-r.y)+'px)'}:{opacity:0,transform:'scale(.85)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})
 }
 nav.mark()
}
function routeTree(){
 const tree=$('tree')
 if(!overview||!tree.links)return
 tree.querySelector('svg.wires')?.remove()
 const layer=svg('svg',{width:tree.clientWidth,height:tree.clientHeight,class:'wires'},tree)
 const out=panorama.cases[example].outcomes[model]
 tree.links.forEach(([a,b,k,hot],i)=>{
 const from=$('role-'+a),to=$('role-'+b)
 const x=from.offsetLeft+from.offsetWidth/2,y=from.offsetTop+from.offsetHeight,u=to.offsetLeft+to.offsetWidth/2,v=to.offsetTop
 const curve='M'+x+' '+y+' C'+x+' '+(y+12)+' '+u+' '+(v-12)+' '+u+' '+v
 const path=svg('path',{d:curve,stroke:hot?(out.status?.[b]==='alert'?'var(--bad-edge)':ink(k)):'var(--edge)',fill:'none','stroke-width':hot?2:1.3,'stroke-dasharray':hot?'none':'4 4'},layer)
 if(hot){
 const tip=path.getPointAtLength(path.getTotalLength()-.1)
 svg('path',{d:'M-4 -5L0 0L4 -5Z',transform:'translate('+tip.x+' '+tip.y+')',fill:ink(k)},layer)
 inspectLink(layer,path,k,from.querySelector('b').textContent,to.querySelector('b').textContent)
 packet(layer,path,k,-.08*(Number(to.style.gridRowStart)-2),.76)
 }
 })
 for(const [origin,id,type,note] of out.returns||[]){
 const dest=$('role-'+id),start=$('role-'+origin)
 const left=dest.offsetLeft+dest.offsetWidth/2<tree.clientWidth/2
 const red=type==='alert',c=red?'var(--bad-edge)':'var(--wait-edge)'
 const x=start.offsetLeft+start.offsetWidth/2,y=start.offsetTop+start.offsetHeight
 const u=dest.offsetLeft+(left?0:dest.offsetWidth),v=dest.offsetTop+dest.offsetHeight/2
 const edge=left?14:tree.clientWidth-14,dir=left?1:-1
 const d='M'+x+' '+y+' v10 H'+(edge+dir*6)+' Q'+edge+' '+(y+10)+' '+edge+' '+y+' V'+(v+10)+' Q'+edge+' '+v+' '+(edge+dir*10)+' '+v+' H'+u
 const path=svg('path',{d,stroke:c,'stroke-width':2.6,fill:'none',class:'flow'},layer)
 svg('path',{d:'M'+u+' '+v+' l'+(-dir*9)+' -5 v10Z',fill:c},layer)
 packet(layer,path,type,left?.25:0,.89)
 inspectLink(layer,path,type,null,null,'Interruzione → '+dest.querySelector('b').textContent+' · '+note)
 }
}
