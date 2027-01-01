const data=JSON.parse(document.getElementById('data').textContent)
const {schema:panorama,storia:guide=[],simula:workshop,luoghi:places,livelli:atlas}=data.views
const sources=data.sources
const portrait=name=>data.portraits?.[name]||''
const chapters=[...new Set(guide.map(p=>p.chapter))]
const pages=guide.map(p=>({...p,body:p.text,deep:p.detail,ch:chapters.indexOf(p.chapter),views:p.variants}))
const overviewPage=panorama?{...panorama,deep:panorama.detail}:null
let model=0,example=0,overview=false
document.title=data.title
// Etichette neutre, adatte anche a una spiegazione; il JSON può cambiarle con `labels`.
const ui={guided:'Lettura guidata →',read:'Leggi passo per passo →',outcome:'Esito',trade:'Cosa comporta',end:'Fine del percorso',
 places:'Luoghi e percorsi',levels:'Mappa a livelli',whole:'Mappa',absent:'Non compaiono in questo caso: ',stop:'non permesso',
 sources:'Fonti di questo passaggio. I collegamenti web si aprono online. Dei documenti locali trovi titolo e sezione.',...data.labels}
document.querySelector('header small').textContent=data.subtitle||data.title
document.querySelector('header .push').textContent=data.date||''
function state(el,info){
 el.hidden=!info
 el.className='notice '+(info?.[0]||'')
 el.textContent=info?(info[0]==='danger'?'⚠  ':info[0]==='wait'?'Ⅱ  ':'✓  ')+info[1]:''
}
const $=id=>document.getElementById(id)
function add(parent,tag,text='',cls=''){const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e}
function btn(parent,label,fn,cls=''){const b=add(parent,'button',label,cls);b.onclick=fn;return b}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let index=0,variant=0,timer,depth=0,selected
const scene=$('scene'),lens=$('lens'),detail=$('detail')
function art(parent,k,label,emblem){const box=add(parent,'div');box.innerHTML=sprite(k,portrait(label),emblem)}
// Dove si trova il lettore: da qui dettaglio e fonti prendono i contenuti.
const inPlaces=()=>!$('places').hidden
const inAtlas=()=>!$('atlas').hidden
function here(){
 if(inAtlas())return atlasView.page()
 if(inPlaces())return placePage()
 if(overview)return {...overviewPage,name:'Mappa',caption:$('consequence').textContent}
 return {...pages[index],name:chapters[pages[index].ch],caption:pages[index].views[variant].caption}
}
// Livelli aperti uno sull'altro: 1 elemento, 2 dettaglio, 3 fonti. Uscendo si ripercorrono al contrario.
let levels=[]
function zoom(level,part=selected){hideTip()
 levels=level?[...levels.filter(l=>l<level),level]:[]
 stop();depth=level;selected=part;nav.mark()
 if(!level){
 if(!reduced&&lens.open){
 const box=lens.getBoundingClientRect()
 const ghost=lens.cloneNode(true)
 ghost.removeAttribute('id');ghost.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'))
 ghost.inert=true;ghost.setAttribute('aria-hidden','true')
 Object.assign(ghost.style,{position:'fixed',margin:0,top:box.y+'px',left:box.x+'px',width:box.width+'px',height:box.height+'px',pointerEvents:'none'})
 document.body.append(ghost)
 ghost.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.42)'}],{duration:180}).onfinish=()=>ghost.remove()
 }
 lens.close();return
}
 const p=here(),v=p
 detail.replaceChildren()
 $('crumb').textContent=p.name+' / '+['','Elemento','Dettaglio','Fonti'][level]
 $('out').textContent=level===1?inPlaces()?'← Mappa':'← Scena':'← Indietro'
 add(detail,'h2',level===1?part[0]:level===2?p.why:'Fonti del passaggio').id='zoomTitle'
 if(level===1){
 const box=add(detail,'div','','row')
 if(part[1])art(box,part[1],part[0],data.emblems?.[part[3]])
 add(box,'p',part[2])
 add(detail,'small',v.caption)
 if(p.why)btn(detail,'Approfondisci · '+p.why+' →',()=>zoom(2),'primary')
 else btn(detail,'Apri le fonti →',()=>zoom(3),'primary')
 if(inPlaces())seenIn(detail,part[3])
 }else if(level===2){
 add(detail,'p',p.deep)
 add(detail,'small','Nella scena · '+v.caption)
 btn(detail,'Apri le fonti →',()=>zoom(3),'primary')
 }else{
 add(detail,'small',ui.sources)
 for(const key of p.refs){
 const [title,path,note]=sources[key],a=add(detail,path?'a':'div',title+(path?' ↗':''),path?'':'fonte')
 if(path){a.href=path;a.target='_blank';a.rel='noopener noreferrer'}
 add(a,'small',note)
 }
 }
 if(!lens.open){
 const r=document.activeElement.getBoundingClientRect()
 lens.showModal()
 if(!reduced)lens.animate([{transform:'scale(.25)',opacity:.2},{transform:'scale(1)',opacity:1}],{duration:280})
 lens.style.transformOrigin=(r.x+r.width/2-lens.getBoundingClientRect().x)+'px '+(r.y+r.height/2-lens.getBoundingClientRect().y)+'px'
 }
 if(!reduced)detail.animate([{transform:'scale(.89)',opacity:.2},{transform:'scale(1)',opacity:1}],{duration:260})
 lens.scrollTop=0;$('out').focus()
}
function switchScreen(on){
 if(workshop)abortStory()
 leavePlaces()
 $('story').hidden=true;$('showStory').setAttribute('aria-pressed',false)
 stop();overview=on;$('map').hidden=!on;$('reading').hidden=on
 $('showMap').setAttribute('aria-pressed',on);$('showReview').setAttribute('aria-pressed',!on)
 window.scrollTo(0,0)
 if(on)plot();else render()
}

$('showMap').hidden=$('sources').hidden=!panorama
$('showReview').hidden=$('read').hidden=!guide.length
$('showReview').textContent=ui.guided;$('read').textContent=ui.read
$('outcomeLabel').textContent=ui.outcome;$('tradeLabel').textContent=ui.trade
$('showStory').hidden=$('tryStory').hidden=!workshop
$('showPlaces').hidden=!places;$('showPlaces').textContent=ui.places
$('showAtlas').hidden=!atlas;$('showAtlas').textContent=ui.levels
// Chiude le viste con una mappa propria: luoghi e livelli.
function leavePlaces(){if(places)closePlaces();if(atlas)atlasView.close()}
$('showMap').onclick=()=>switchScreen(true)
$('showReview').onclick=$('read').onclick=()=>switchScreen(false)
$('sources').onclick=()=>zoom(3,null)
$('close').onclick=()=>zoom(0)
$('out').onclick=()=>zoom(levels.at(-2)||0)
lens.oncancel=e=>{e.preventDefault();$('out').click()}
// L'evento arriva dopo: nel frattempo il dettaglio può essersi già riaperto.
lens.onclose=()=>{if(depth&&!lens.open)zoom(0)}
lens.onclick=e=>{if(e.target===lens)zoom(0)}
