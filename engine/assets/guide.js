const tell=dock($('reading').querySelector('.tell'))
function draw(){
 const p=pages[index],v=p.views[variant]
 $('label').textContent=v.label;$('caption').textContent=v.caption
 scene.replaceChildren();hideTip()
 const warning=v.notice
 state($('readStatus'),warning)
 if(v.bars){
  const graph=add(scene,'div','','chart')
  for(const [text,width,info] of v.bars){
   const b=btn(graph,text+' ＋',()=>zoom(1,[text,null,info]),'bar')
   add(b,'i').style.width=width+'%'
  }
  return
 }
 const cols=v.columns,points=[],routes=v.links
 const canvas=svg('svg',{viewBox:'0 0 1000 600',preserveAspectRatio:'none'},scene)
 cols.forEach((group,i)=>{
  group.forEach((id,j)=>{
   const [glyph,label,role,note]=data.actors[id]
   const x=cols.length===1?50:cols.length===2?24+i*52:16+i*34,y=group.length===1?50:group.length===2?23+j*54:17+j*33
   const n=points.length;points.push([x*10,y*6-12])
 const b=btn(scene,'',()=>zoom(1,[label,glyph,note,id]),'piece'+(routes.some(r=>r[1]===n&&r[3])?' warn':''))
 b.style.left=x+'%';b.style.top=y+'%';art(b,glyph,label,data.emblems?.[id]);tip(b,label+' · '+(role));if(warning?.[0]==='danger'&&b.classList.contains('warn'))b.classList.add('failure');add(b,'span',label);if(role!==label)add(b,'small',role)
 if(group.length===3)b.querySelector('svg').style.width='36%'
 })
 })
 routes.forEach(([a,b,k,warn],i)=>{
 const [x,y]=points[a],[u,t]=points[b],color=warn?(warning?.[0]==='danger'?'var(--bad-edge)':'var(--wait-edge)'):ink(k)
 const path='M'+x+' '+y+' L'+u+' '+t
 const line=svg('path',{d:path,stroke:color,'stroke-width':3,class:'flow',fill:'none'},canvas)
 const dx=u-x,dy=t-y
 svg('path',{d:'M-14 -12L5 0L-14 12Z',fill:color,transform:'translate('+(x+dx*.69)+' '+(y+dy*.69)+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')'},canvas)
 const names=[...scene.querySelectorAll('.piece span')].map(e=>e.textContent)
 inspectLink(canvas,line,k,names[a],names[b])
 packet(canvas,line,k,.12*i,' '+(1000/scene.clientWidth)+' '+(600/scene.clientHeight))

 })
}
new ResizeObserver(()=>{if(!overview&&scene.clientWidth&&pages.length)draw()}).observe(scene)
function render(){
 const p=pages[index]
 $('step').textContent='Passo '+(index+1)+' di '+pages.length+' · '+chapters[p.ch]
 $('headline').textContent=p.title;$('text').textContent=p.body
 $('choices').replaceChildren()
 if(p.views.length>1)p.views.forEach((v,j)=>btn($('choices'),v.label,()=>{stop();variant=j;refresh()}))
 for(const [key,n] of [['chapters',p.ch],['progress',index]])Array.from($(key).children).forEach((b,j)=>{
 if(j===n)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
 b.classList.toggle('past',j<n)
 })
 $('prev').disabled=index===0&&variant===0
 $('next').textContent=index===pages.length-1&&variant===p.views.length-1?'↺ Ricomincia':'Avanti →'
 $('upcoming').textContent=pages[index+1]?'Poi · '+pages[index+1].title:ui.end
 refresh()
}
function refresh(){
 $('next').textContent=index===pages.length-1&&variant===pages[index].views.length-1?'↺ Ricomincia':'Avanti →'
 const p=pages[index]
 $('prev').disabled=index===0&&variant===0
 $('upcoming').textContent=variant+1<p.views.length?'Poi · '+p.views[variant+1].label:pages[index+1]?'Poi · '+pages[index+1].title:ui.end
 $('step').textContent='Passo '+(index+1)+' di '+pages.length+' · '+chapters[p.ch]+(p.views.length>1?' · Vista '+(variant+1)+'/'+p.views.length:'')
 Array.from($('choices').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===variant))
 draw();follow()
 nav.mark()
}
function stop(){if(places)holdPlaces();if(atlas)atlasView.hold();clearTimeout(timer);timer=null;$('play').textContent='▶ Riproduci'}
// Sul telefono tiene il disegno del passo sopra il racconto fisso.
function follow(){tell.keep(()=>[scene.getBoundingClientRect().top,$('caption').getBoundingClientRect().bottom])}
function go(i){stop();index=i;variant=0;render()}
function auto(){
 $('play').textContent='Ⅱ Pausa'
 timer=setTimeout(()=>{
 if(variant+1<pages[index].views.length){variant++;refresh()}
 else if(index+1<pages.length){index++;variant=0;render()}
 else return stop()
 auto()
 },variant?8500:15000)
}
chapters.forEach((c,j)=>btn($('chapters'),(j+1)+' · '+c,()=>go(pages.findIndex(p=>p.ch===j))))
pages.forEach((p,j)=>{const b=btn($('progress'),'',()=>go(j));b.title=p.title;b.setAttribute('aria-label',p.title)})
$('play').onclick=()=>timer?stop():auto()
$('prev').onclick=()=>{
 stop()
 if(variant){variant--;refresh()}
 else if(index){index--;variant=pages[index].views.length-1;render()}
}
$('next').onclick=()=>{
 stop()
 if(variant+1<pages[index].views.length){variant++;refresh()}
 else go((index+1)%pages.length)
}
$('refs').onclick=()=>zoom(3,null);$('more').onclick=()=>zoom(2,null)
document.onkeydown=e=>{if(!$('story').hidden||inPlaces()||inAtlas()||overview||lens.open||e.altKey||e.ctrlKey||e.metaKey)return
if(e.key==='ArrowRight')$('next').click()
if(e.key==='ArrowLeft')$('prev').click()}
