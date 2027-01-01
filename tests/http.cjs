// Genera le pagine in una cartella temporanea, la serve via HTTP e apre le pagine a 390 e 1366 px.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const verifica=require('../verifica.cjs')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const root=path.resolve(__dirname,'..'),demo=path.resolve(process.argv[2]),site=path.join(demo,'pagine')
fs.mkdirSync(site,{recursive:true})
const publish=(skill,file,name,...flags)=>{
 const source=path.join(site,name+'.json')
 fs.copyFileSync(path.join(demo,file),source)
 execFileSync('python3',['-B',path.join(root,'skills',skill,'scripts/build.py'),source,...flags])
}
publish('presentazioni-interattive','guida.json','biblioteca')
publish('ai-companion','conflitto.json','conflitto','--mode','completo')
publish('ai-companion','review-completa.json','festival')
publish('ai-companion','museo.json','museo')
// Mappa con stato «ok» su nodi stretti e nomi lunghi: a 390 px non devono spezzarsi.
const stretti=['Agente-archivio','Agente-biblioteca','Coordinatore']
fs.writeFileSync(path.join(demo,'stretti.json'),JSON.stringify({profile:'review',title:'Nodi stretti',goal:'structure',
 actors:Object.fromEntries(stretti.map((n,i)=>['a'+i,['bot',n,'infrastruttura','Nodo di prova.']])),
 sources:{s:['Prova','prova.md','Nodi stretti']},
 views:{schema:{title:'Nodi',conclusion:'Prova',why:'Perché',detail:'Prova.',refs:['s'],
  layout:[{label:'A',icon:'bot',heading:'Tre nodi',trade:'Nessuno.',columns:6,
   nodes:stretti.map((n,i)=>['n'+i,'a'+i,1,1+i*2,2]),links:[]}],
  cases:[{label:'Riuscito',question:'Si leggono i nomi?',outcomes:[{summary:'Sì',text:'Tutti completati.',
   notice:['ok','Completato'],status:{n0:'ok',n1:'ok',n2:'ok'}}]}]}}}))
publish('ai-companion','stretti.json','stretti')
;(async()=>{
 const server=http.createServer((req,res)=>{
  const file=path.join(site,path.basename(new URL(req.url,'http://x').pathname))
  if(!fs.existsSync(file)){res.writeHead(404);return res.end()}
  res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(fs.readFileSync(file))
 })
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const base='http://127.0.0.1:'+server.address().port+'/'
 const browser=await chromium.launch({channel:'chrome'})
 try{
  // Due pagine alla volta: ognuna apre già quattro schede.
  const nomi=['festival','museo','conflitto','stretti','biblioteca']
  await Promise.all([0,1].map(async()=>{for(let name;name=nomi.shift();)assert.deepEqual(await verifica(browser,base+name+'.html'),[],name)}))
  for(const width of [390,1366]){
   const page=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'})
   page.setDefaultTimeout(4000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url())
   const shot=name=>page.screenshot({path:path.join(demo,'http-'+name+'-'+width+'.png'),fullPage:true})
   await page.goto(base+'conflitto.html');await fits();await shot('conflitto')
   await page.click('#expand')
   const request=await page.inputValue('#requests textarea')
   assert.ok(request.includes('Pagina '+base+'conflitto.html'),request)
   assert.ok(request.includes('conflitto.json'),request)
   assert.doesNotMatch(request,/File locale|file:|#/)
   await page.goto(base+'biblioteca.html');await fits();await shot('biblioteca')
   await page.click('#next');await fits()
   await page.goto(base+'festival.html');await fits();await shot('festival')
   await page.click('#sources');await fits();await shot('fonti')
   assert.ok(await page.locator('#detail .fonte').count()>0)
   for(const href of await page.locator('a').evaluateAll(a=>a.map(e=>e.getAttribute('href'))))
    assert.match(href||'',/^https?:/)
   assert.deepEqual(errors,[])
   console.log(width,'HTTP OK')
   await page.close()
  }
 }finally{await browser.close();server.close()}
})()
