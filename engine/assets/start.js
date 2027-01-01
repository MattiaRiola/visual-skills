// L'indirizzo dice la vista e, dopo «/», ciò che è aperto sopra: #passo-5-1/ada/+dettaglio
// Contano come viste scheda, caso, alternativa, confronto e dettaglio; i passi del racconto no.
const LEVELS={2:'+dettaglio',3:'+fonti'}
function rootOf(){
 if(inAtlas())return atlasView.where()
 if(inPlaces())return {key:'luoghi-'+(caseIndex+1),hash:'#'+placeMark()}
 if(!$('story').hidden){const at='storia'+(comparison?'-confronto-'+comparison:'');return {key:at,hash:'#'+at}}
 if(overview)return {key:'mappa-'+model+'-'+example,hash:'#mappa-'+model+'-'+example}
 return {key:'passo',hash:'#passo-'+(index+1)+'-'+(variant+1)}
}
// Elementi senza identificativo: le barre di un grafico, contate da 1.
function partName(part){
 if(part[3])return part[3]
 return '+barra-'+(pages[index].views[variant].bars.findIndex(b=>b[0]===part[0])+1)
}
function partOf(name){
 const bar=name.match(/^\+barra-(\d+)$/),b=bar&&!overview&&!inPlaces()&&pages[index]?.views[variant].bars?.[bar[1]-1]
 if(b)return [b[0],null,b[2]]
 if(!Object.hasOwn(data.actors,name))return null
 const [kind,title,role,note]=data.actors[name];return [title,kind,note||role,name]
}
function whereNow(){
 const root=rootOf(),over=depth?levels.map(l=>'/'+(l===1?partName(selected):LEVELS[l])).join(''):''
 return {key:root.key+over,hash:root.hash+over}
}
let ready=false
function openRoot(root){
 const [,name,a,b]=root.match(/^#(passo|mappa|luoghi|storia-confronto)-(\d+)(?:-(\d+))?$/)||[]
 if(name==='passo'&&pages[a-1]?.views[b-1]){index=a-1;variant=b-1;return switchScreen(false)}
 if(name==='mappa'&&panorama?.layout[a]&&panorama.cases[b]){model=+a;example=+b;return switchScreen(true)}
 if(name==='luoghi'&&places&&(a==='0'&&b==='0'||places.cases[a-1]?.steps[b-1]))return openPlaces(a-1,Math.max(0,b-1))
 if(workshop&&(root==='#storia'||name==='storia-confronto'&&(a==='1'||a==='2'))){
  if(!ready||$('story').hidden)openStory()
  if(name)return openComparison(+a)
  if(comparison)compareAtConflict(0)
  return
 }
 if(ready)return // indirizzo sconosciuto: si resta dove si è
 const first=Object.keys(data.views)[0]
 if(first==='luoghi')openPlaces(-1,0)
 else if(first==='livelli')atlasView.open('')
 else if(first==='simula')openStory()
 else switchScreen(first==='schema')
}
// `again`: si torna a una voce della cronologia, non a un indirizzo scritto a mano.
function openAt(hash,again){
 if(atlas&&/^#(livelli|percorso|scheda)-/.test(hash)){if(depth)zoom(0);ready=true;return atlasView.open(hash,again)}
 const [root,...rest]=hash.split('/')
 if(depth)zoom(0)
 if(!ready||root!==rootOf().hash)openRoot(root)
 ready=true
 const known={'+dettaglio':2,'+fonti':3},part=rest[0]&&!known[rest[0]]?partOf(rest.shift()):null
 const wanted=[...(part?[1]:[]),...rest.map(r=>known[r])]
 if(!wanted.length||wanted.some(l=>!l||l===2&&!here().why))return
 levels=wanted.slice(0,-1);zoom(wanted.at(-1),part)
}
openAt(location.hash)
nav.start({lens,open:openAt,where:whereNow,up(){
 if(depth)$('out').click()
 else if(inAtlas())atlasView.up()
 else if(inPlaces()&&caseIndex>=0)pickCase(-1)
}})
installRequests(()=>{
 stop()
 const position=inAtlas()?atlasView.name():inPlaces()?placeName():!$('story').hidden?workshop.title+' · '+parts[phase()]:overview?
 panorama.cases[example].label+' · '+panorama.layout[model].label:pages[index].title+' · '+pages[index].views[variant].label
 return {allowed:['schema','storia','simula','detail'],available:Object.keys(data.views),title:data.title,position:position+' · '+data.source}
})
