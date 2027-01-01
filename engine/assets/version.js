// In fondo alla pagina: versione, data, motore ed eventuali personalizzazioni. Aprendola, che cosa è cambiato.
;(()=>{
 const data=JSON.parse(document.getElementById('data').textContent)
 const {versions=[],custom=[],release,engineVersion}=data,[last]=versions
 const name=v=>(typeof v==='number'?'v':'')+v,day=d=>d.split('-').reverse().join('/')
 const make=(parent,tag,text='')=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e}
 const list=(parent,rows)=>{const ul=make(parent,'ul');for(const row of rows)make(ul,'li',row)}
 const box=make(document.querySelector('main'),'details');box.id='versions'
 const engine='otore '+engineVersion+(custom.length?' + '+custom.length+(custom.length===1?' personalizzazione':' personalizzazioni'):'')
 const first=last?'Pagina '+name(last.version)+' · '+day(last.date):release?'Presentazione · '+release.version:''
 make(box,'summary',first?first+' · m'+engine:'M'+engine)
 const body=make(box,'div')
 make(body,'div').id='services'
 if(versions.length)make(body,'b','Che cosa è cambiato')
 for(const v of versions){make(body,'p',name(v.version)+' · '+day(v.date));list(body,v.changes)}
 if(custom.length){make(body,'b','Personalizzazioni rispetto al motore');list(body,custom)}
 if(!versions.length)make(body,'p',release?'Motore grafico · '+engineVersion:'Questa pagina non ha un elenco delle versioni.')
})()
