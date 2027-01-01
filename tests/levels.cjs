// Mappa a livelli: profondità (anche a metà animazione), Indietro, Esc, ricerca, versioni, linee, percorsi, barra ferma.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const folder=process.argv[2],url=pathToFileURL(path.resolve(folder,'rifugio.html')).href
async function open(browser,{hash='',width=1366,height=800,...more}={}){
 const context=await browser.newContext({viewport:{width,height},...more}),page=await context.newPage()
 page.setDefaultTimeout(10000);page.errors=[];page.on('pageerror',e=>page.errors.push(e.message))
 page.is=async hash=>{
  await page.waitForFunction(h=>location.hash===h,hash).catch(()=>{throw Error('atteso '+hash+', trovato '+new URL(page.url()).hash)})
  await page.waitForTimeout(60);assert.equal(new URL(page.url()).hash,hash)
 }
 page.still=()=>page.waitForFunction(()=>document.getElementById('atlasField').dataset.phase!=='moving'&&document.querySelectorAll('.layer').length<=1)
 page.done=async()=>{assert.deepEqual(page.errors,[]);await context.close()}
 page.box=s=>page.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]},s)
 // Clic e pausa nello stesso istante: da qui il tempo dell'animazione lo decide la prova.
 page.freeze=action=>page.evaluate(a=>{
  if(a==='esc')document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));else document.querySelector(a).click()
  document.getAnimations().forEach(x=>x.pause())
 },action)
 page.time=async t=>{await page.evaluate(t=>document.getAnimations().forEach(a=>{a.currentTime=t}),t);await page.waitForTimeout(40)}
 page.play=()=>page.evaluate(()=>document.getAnimations().forEach(a=>a.play()))
 await page.goto('about:blank');await page.goto(url+hash);await page.still()
 return page
}
const near=(a,b,by=4)=>a.every((v,i)=>Math.abs(v-b[i])<=by)
const text=(page,s)=>page.textContent(s)

async function depth(browser,width){
 const page=await open(browser,{width}),tile='.layer:not(.ghost) [data-id=stazione]',skin='.layer:not(.ghost) .skin'
 const small=await page.box(tile)
 await page.freeze('#atlasField [data-id=stazione]')
 assert.equal(await page.evaluate(()=>document.getElementById('atlasField').dataset.dive),'in')
 await page.time(0);const start=await page.box(skin)
 assert(near(start,small,8),'il contenitore parte dal riquadro toccato: '+start+' / '+small)
 await page.time(150);const half=await page.box(skin)
 await page.screenshot({path:path.join(folder,`profondita-entra-${width}.png`)})
 await page.time(459);const big=await page.box(skin)
 assert(half[2]*half[3]>small[2]*small[3]*1.1&&half[2]*half[3]<big[2]*big[3]*.98,'a metà il riquadro è a metà strada')
 // Indirizzo, testo e percorso sono già quelli di arrivo: l'animazione non blocca.
 await page.is('#livelli-0-stazione');assert.equal(await text(page,'#atlasPath b'),'Stazione meteo')
 await page.play();await page.still()
 assert(await page.locator('.frame.came').count(),'il contenitore di arrivo resta evidenziato')
 // Uscita: la vista si richiude nel suo riquadro, che resta evidenziato e poi torna normale.
 await page.freeze('esc');assert.equal(await page.evaluate(()=>document.getElementById('atlasField').dataset.dive),'out')
 await page.time(230);await page.screenshot({path:path.join(folder,`profondita-esce-${width}.png`)})
 await page.time(459)
 assert(near(await page.box('.ghost .skin'),await page.box(tile),8),'il contenitore si richiude sul suo riquadro')
 await page.play();await page.still();await page.is('#livelli-0-0')
 assert.equal(await page.locator('.card.came').getAttribute('data-id'),'stazione')
 await page.waitForFunction(()=>!document.querySelector('.came'))
 await page.done()
}
async function interrupt(browser){
 const page=await open(browser)
 // Tre comandi di fila senza aspettare: vince l'ultimo e non restano strati né altezze bloccate.
 await page.evaluate(()=>{document.querySelector('[data-id=stazione]').click();document.querySelector('.layer:not(.ghost) [data-id=server]').click()})
 await page.waitForTimeout(90);await page.locator('#atlasPath button').first().click()
 await page.is('#livelli-0-0');await page.still()
 assert.equal(await page.locator('.layer .card').count(),4);assert.equal(await page.evaluate(()=>document.getElementById('atlasField').getAnimations().length),0)
 await page.done()
}
async function history(browser,width){
 const page=await open(browser,{width}),is=page.is,card=id=>page.locator(`.layer:not(.ghost) [data-id=${id}]`).click()
 await is('#livelli-0-0')
 await card('stazione');await page.still();await card('server');await page.still();await card('archivio');await is('#livelli-0-server/+archivio');assert.equal(await page.locator('.layer').count(),1)
 // Il primo tocco sceglie, il secondo lascia; il dettaglio si apre dal testo a lato. Esc toglie prima la scelta.
 await page.keyboard.press('Escape');await is('#livelli-0-server');await card('archivio');await is('#livelli-0-server/+archivio');await card('archivio');await is('#livelli-0-server');await card('archivio');await is('#livelli-0-server/+archivio');await page.click('#atlasTell .enter');await is('#livelli-0-archivio')
 await page.still();assert.equal(await page.locator('.frame.single .about').count(),1)
 // Indietro ritrova la mappa con il componente ancora scelto.
 await page.goBack();await is('#livelli-0-server/+archivio');await page.still();assert.equal(await page.locator('.card.came').getAttribute('data-id'),'archivio')
 await page.goForward();await is('#livelli-0-archivio')
 // Risalendo con Esc, col pulsante o col percorso in alto non restano voci che riportano giù.
 await page.keyboard.press('Escape');await is('#livelli-0-server')
 await page.click('#atlasUp');await is('#livelli-0-stazione')
 await page.goBack();await is('#livelli-0-0');await page.still()
 // Cambiare versione non aggiunge voci, e Indietro non la riporta com'era.
 await card('stazione');await page.still();await page.locator('#atlasSides button').nth(1).click();await is('#livelli-1-stazione')
 await page.goBack();await is('#livelli-1-0')
 // Dalla prima vista si esce.
 await page.goBack();await page.waitForURL('about:blank')
 await page.done()
}
async function find(browser){
 const page=await open(browser)
 await page.fill('#atlasQuery','ane');assert.match(await text(page,'#atlasFound'),/Vento.*Tutto il rifugio › Stazione meteo › Sensori/)
 // Tre livelli in un colpo solo: uno strato per volta, e il percorso dice subito dove si arriva.
 await page.evaluate(()=>{window.seen=[];new MutationObserver(list=>list.forEach(m=>m.addedNodes.forEach(n=>{if(n.classList?.contains('layer'))seen.push(n.querySelector('.frameHead')?.dataset.id||'')}))).observe(document.getElementById('atlasField'),{childList:true})})
 const from=Date.now();await page.keyboard.press('Enter');await page.is('#livelli-0-vento');await page.still()
 assert.deepEqual(await page.evaluate(()=>seen),['stazione','sensori','vento']);assert(Date.now()-from<2500,'il salto è breve')
 await page.goBack();await page.is('#livelli-0-0')
 await page.fill('#atlasQuery','zzz');assert.match(await text(page,'#atlasFound'),/Nessun componente/)
 await page.keyboard.press('Escape');assert.equal(await page.inputValue('#atlasQuery'),'');await page.is('#livelli-0-0')
 // Un componente della sola proposta porta alla sua versione, e la pagina lo dice.
 await page.fill('#atlasQuery','filtro');await page.keyboard.press('Enter');await page.is('#livelli-1-filtro');await page.still()
 assert.match(await text(page,'#atlasStrip'),/c’è solo in «Proposta»/)
 assert.match(await text(page,'.versus'),/Oggi.*Non c’è\. Chiunque arriva al pannello\./)
 await page.locator('#atlasSides button').first().click();await page.is('#livelli-0-server')
 assert.match(await text(page,'#atlasStrip'),/non c’è in «Oggi»/)
 await page.done()
}
async function lines(browser,width){
 const page=await open(browser,{hash:'#livelli-0-stazione',width})
 assert.equal(await page.locator('.packet').count(),0,'nella vista d’insieme non si muove niente')
 const sum=page.locator('.target[aria-label*="Sensori → Server"]')
 await sum.focus();await page.keyboard.press('Enter');await page.is('#livelli-0-stazione/+sensori.server')
 assert.equal(await page.locator('.passage').count(),3);assert.equal(await page.locator('.packet').count(),1)
 assert.match(await text(page,'#atlasTell'),/Vento→Raccolta/)
 await page.keyboard.press('Escape');await page.is('#livelli-0-stazione');assert.equal(await page.locator('.packet').count(),0)
 await page.locator('.target[aria-label*="Router ↔ Server"]').focus();await page.keyboard.press('Enter')
 assert.match(await text(page,'#atlasTell'),/Non protetto: password di fabbrica/)
 await page.goBack();await page.is('#livelli-0-stazione')
 // Si apre su Essenziale: nomi e stati, senza numeri sui riquadri; Tecnico aggiunge i dati.
 assert.equal(await page.locator('#atlasGrain [aria-pressed=true]').textContent(),'Essenziale');assert.equal(await page.locator('.count').count(),0)
 for(const t of await page.locator('.card').allTextContents())assert.doesNotMatch(t,/\d/)
 assert(await page.locator('[data-id=server] .holds svg').count()>2,'un gruppo mostra che cosa contiene')
 await page.locator('.layer [data-id=sensori]').click();await page.still();assert.equal(await page.locator('.card:not(.out) small').count(),0)
 // Le linee al passaggio del mouse non cambiano.
 const look=()=>page.evaluate(()=>document.querySelector('.layer').className+[...document.querySelectorAll('.wire')].map(w=>w.className.baseVal+getComputedStyle(w).opacity))
 const calm=await look();await page.hover('.layer [data-id=vento]');assert.equal(await look(),calm)
 // Scegliere un componente mostra le sue linee e attenua il resto; i collegamenti sono tutti nell'elenco.
 await page.locator('.layer [data-id=webcam]').click();await page.is('#livelli-0-sensori/+webcam')
 assert.equal(await page.locator('.choosing .card:not(.near)').count(),await page.locator('.card').count()-2)
 assert.equal(await page.locator('.wire.lit').count(),1);assert.match(await text(page,'#atlasTell'),/foto/)
 await page.keyboard.press('Escape');await page.is('#livelli-0-sensori')
 await page.locator('#atlasGrain button').nth(2).click();assert.equal(await page.locator('.card .tech').count(),2)
 await page.done()
}
const drawn=page=>page.evaluate(()=>({lines:Object.fromEntries([...document.querySelectorAll('#atlasField .line')].map(e=>[e.dataset.ends,e.dataset.points])),cards:JSON.stringify([...document.querySelectorAll('#atlasField .card')].map(e=>[e.dataset.id,e.offsetLeft,e.offsetTop]))}))
async function choosing(browser,width){
 // Scegliere un componente o una linea non toglie frecce e non sposta riquadri; quelle che mancavano si aggiungono.
 const touch=width<700,page=await open(browser,{width,hasTouch:touch,hash:'#livelli-1-server',reducedMotion:'reduce'}),field=page.locator('#atlasField'),before=await drawn(page)
 const same=async()=>{const now=await drawn(page);assert.equal(now.cards,before.cards,'riquadri fermi');for(const k in before.lines)assert.equal(now.lines[k],before.lines[k],'resta la linea '+k);return Object.keys(now.lines).length}
 const back=async()=>{await page.is('#livelli-1-server');assert.equal(await page.locator('.choosing,.lit,.touch').count(),0);assert.deepEqual(await drawn(page),before)}
 // Un punto vuoto: né riquadri né linee, dentro lo schermo.
 const free=()=>page.evaluate(()=>{const r=document.getElementById('atlasField').getBoundingClientRect(),low=Math.min(innerHeight,document.querySelector('.tell').getBoundingClientRect().top>r.top&&innerWidth<700?document.querySelector('.tell').getBoundingClientRect().top:innerHeight);for(let y=Math.max(r.top,90)+4;y<Math.min(r.bottom,low)-4;y+=7)for(let x=r.left+5;x<r.right-5;x+=9){const e=document.elementFromPoint(x,y);if(e&&e.closest('#atlasField')&&!e.closest('button,.target'))return [x,y]}})
 const choose=()=>page.locator('#atlasField [data-id=archivio]').click()
 await choose();await page.is('#livelli-1-server/+archivio');await same();assert(await page.locator('.lit').count()>1);assert(await page.locator('.wire:not(.lit)').count()>0)
 for(const o of await page.locator('.wire:not(.lit)').evaluateAll(l=>l.map(e=>+getComputedStyle(e).opacity)))assert(o>=.45&&o<1,'le altre linee restano visibili')
 let [x,y]=await free();touch?await page.touchscreen.tap(x,y):await page.mouse.click(x,y);await back()
 // Ritoccarlo lo lascia; Esc prima lascia, poi sale.
 await choose();await page.is('#livelli-1-server/+archivio');await choose();await back()
 await choose();await page.keyboard.press('Escape');await back();await page.keyboard.press('Escape');await page.is('#livelli-1-stazione');await page.still()
 await page.goto(url+'#livelli-1-server');await page.is('#livelli-1-server');await page.still()
 // Trascinare o scorrere non lascia la scelta.
 await choose();await page.is('#livelli-1-server/+archivio');[x,y]=await free()
 if(touch){const c=await page.context().newCDPSession(page);await c.send('Input.synthesizeScrollGesture',{x,y,yDistance:-120,gestureSourceType:'touch'});await page.waitForTimeout(150)}
 else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+40,y+30,{steps:4});await page.mouse.up()}
 await page.is('#livelli-1-server/+archivio');await page.keyboard.press('Escape');await back()
 // Una linea sola.
 await page.locator('#atlasField .target').first().focus();await page.keyboard.press('Enter');assert(await page.locator('.picked').count()>0);await same()
 ;[x,y]=await free();await page.mouse.click(x,y);await back()
 await page.done()
}
async function missing(browser){
 // Una linea senza posto si dice sotto la mappa e nell'elenco, il suo riquadro lo dice da solo, e toccandola si aggiunge.
 const page=await open(browser,{width:390}),row=page.locator('#atlasMissing')
 // Qui la linea verso la copia non trova mai posto a riposo.
 await page.evaluate(()=>{const real=lanes;window.lanes=(boxes,blocks,edges,w,h,more)=>real(boxes,blocks,more.cross?edges:edges.filter(e=>e.b!=='copia'),w,h,more);location.hash='#livelli-1-fuori'})
 await page.is('#livelli-1-fuori');await page.still()
 assert.match(await row.textContent(),/Non disegnate qui.*Router → Copia in valle/);assert.equal(await page.locator('.line[data-ends="router copia"]').count(),0)
 assert.match(await text(page,'#atlasHint'),/linee principali/);assert.equal(await page.locator('.card:has(.aside)').getAttribute('data-id'),'copia')
 assert.match(await page.locator('.joins button:has(.undrawn)').textContent(),/Router → Copia in valle.*Non disegnata sulla mappa/)
 const before=await drawn(page);await row.locator('button').click();await page.is('#livelli-1-fuori/+router.copia')
 const now=await drawn(page);for(const k in before.lines)assert.equal(now.lines[k],before.lines[k])
 assert.equal(await page.locator('.picked.added .line[data-ends="router copia"]').count(),1);assert.equal(await row.isVisible(),false)
 await page.keyboard.press('Escape');await page.is('#livelli-1-fuori');assert.equal(await row.isVisible(),true)
 // Dove tutto trova posto non c'è nessun avviso, e la ricerca delle disposizioni non lascia tracce.
 await page.evaluate(()=>{location.hash='#livelli-0-fuori'});await page.is('#livelli-0-fuori');await page.still();assert.equal(await row.isVisible(),false);assert.equal(await page.locator('.undrawn,.aside').count(),0)
 assert.doesNotMatch(await text(page,'#atlasHint'),/linee principali/)
 await page.done()
}
async function paths(browser,width){
 const page=await open(browser,{width,hash:'#percorso-2-1-1'})
 const spot=()=>page.evaluate(()=>['atlasPrev','atlasPlay','atlasNext'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [id==='atlasNext'&&innerWidth<=850?r.right:r.left,r.bottom].map(Math.round)}))
 const before=await spot(),scene=await drawn(page),cards=await page.locator('.scene .card').count()
 // Tutto il percorso è già in scena, con i gruppi e le zone; i passi cambiano solo l'evidenza.
 assert.equal(cards,4);assert.deepEqual(await page.locator('.nest').evaluateAll(l=>l.map(e=>e.dataset.group).sort()),['fuori','server','stazione'])
 assert.deepEqual(await page.locator('.scene .zoneName').allTextContents(),['Fuori','Al rifugio']);for(const t of await page.locator('.scene .card').allTextContents())assert.doesNotMatch(t,/\d/)
 for(const n of [2,3]){
  await page.click('#atlasNext');await page.is('#percorso-2-1-'+n)
  assert.deepEqual(await spot(),before,'comandi fermi');await page.still();assert.deepEqual(await spot(),before,'comandi fermi');assert.deepEqual(await drawn(page),scene,'scena ferma')
  assert.equal(await page.locator('.wire.past').count(),n-1);assert.equal(await page.locator('.wire.now').count(),1);assert.equal(await page.locator('.wire.todo').count(),3-n)
 }
 // Strada chiusa: la linea si ferma e il componente non viene raggiunto. Il tentativo è raccontato come tale.
 assert.equal(await page.locator('.halt').count(),1);assert.equal(await page.locator('.reached').count(),0);assert.match(await text(page,'.stepList .now'),/Tentativo.*Bloccato/)
 // La scheda di un componente non muove la scena né il passo; «Vedi nella mappa» e Indietro.
 await page.locator('.scene [data-id=filtro]').click();await page.is('#percorso-2-1-3/+filtro');assert.deepEqual(await drawn(page),scene);assert.match(await text(page,'#atlasTell .place'),/Al rifugio › Stazione meteo › Server/)
 await page.locator('#atlasTell .enter').click();await page.is('#livelli-1-filtro');await page.still();assert.equal(await page.locator('.scene').count(),0)
 await page.goBack();await page.is('#percorso-2-1-3/+filtro');await page.keyboard.press('Escape');await page.is('#percorso-2-1-3');assert.equal(await page.locator('.wire.now').count(),1)
 // Dall'elenco si va a un passo qualsiasi; l'altra versione tiene fermi i componenti comuni.
 await page.locator('.stepList button').first().click();await page.is('#percorso-2-1-1')
 await page.locator('.stepList button').nth(2).click();await page.is('#percorso-2-1-3');await page.still()
 const at=id=>page.evaluate(id=>{const e=document.querySelector(`.scene [data-id=${id}]`);return [e.offsetLeft,e.offsetTop]},id),mine=[await at('router'),await at('pannello')]
 await page.locator('#atlasTell .enter').click();await page.is('#percorso-2-0-1');await page.still();assert.deepEqual([await at('router'),await at('pannello')],mine,'componenti comuni fermi')
 await page.click('#atlasNext');await page.waitForSelector('.courier')
 assert.equal(await page.locator('.reached').count(),0,'il componente reagisce solo all’arrivo')
 await page.still();assert.equal(await page.locator('.reached.got-alert').count(),1);assert.equal(await page.locator('.courier').count(),0)
 // I passi non aggiungono voci.
 await page.locator('#atlasTabs button').nth(2).click();await page.is('#scheda-1');assert.equal(await page.locator('.block').count(),3)
 assert.equal(await page.locator('#atlasStage').isVisible(),false)
 await page.goBack();await page.is('#percorso-2-0-2')
 await page.locator('#atlasTabs button').nth(2).click();await page.locator('.block button').first().click();await page.is('#livelli-0-pannello')
 // Riproduci va avanti da solo, Pausa ferma.
 await page.evaluate(()=>{location.hash='#percorso-1-0-1'});await page.is('#percorso-1-0-1');await page.still()
 await page.click('#atlasPlay');await page.is('#percorso-1-0-2');await page.click('#atlasPlay')
 assert.match(await text(page,'#atlasPlay'),/Riproduci/)
 await page.done()
}
async function trunks(browser){
 // Un tratto in comune solo tra linee che partono tutte dallo stesso riquadro o ci arrivano tutte; mai con una a doppio senso.
 const page=await open(browser),share=await page.evaluate(()=>{
  const boxes={hub:{x:20,y:20,w:46,h:46},one:{x:160,y:150,w:120,h:46},two:{x:160,y:250,w:120,h:46}}
  const run=(l,m,more)=>{
   const got=lanes(boxes,[],[{key:'1',a:'hub',b:'one',kind:'plain',...l},{key:'2',a:'hub',b:'two',kind:'plain',...m}],300,320,{gap:44,...more}),[p,q]=['1','2'].map(k=>got.get(k)?.pts)
   if(!p||!q)return 'manca'
   const legs=t=>t.slice(1).map((b,i)=>[t[i],b]);let near=99
   for(const [a,b] of legs(p))for(const [c,d] of legs(q))for(const [u,v] of [['x','y'],['y','x']])if(a[u]===b[u]&&c[u]===d[u]&&Math.min(Math.max(a[v],b[v]),Math.max(c[v],d[v]))>Math.max(Math.min(a[v],b[v]),Math.min(c[v],d[v])))near=Math.min(near,Math.abs(a[u]-c[u]))
   return near
  }
  const out={there:true},into={back:true},both={there:true,back:true}
  return [run(out,into),run(into,out),run(out,both),run(both,out),run(both,both),run(out,both,{cross:true,apart:6})]
 })
 for(const near of share)assert(near==='manca'||near>=6,'nessun tratto in comune: '+share)
 await page.done()
}
async function calm(browser){
 const page=await open(browser,{reducedMotion:'reduce'})
 const layers=await page.evaluate(()=>{document.querySelector('[data-id=stazione]').click();return [document.querySelectorAll('.layer').length,document.getAnimations().length]})
 assert.deepEqual(layers,[1,0],'nessun movimento');assert.equal(await page.locator('.frame.came').count(),1)
 await page.keyboard.press('Escape');await page.is('#livelli-0-0');await page.waitForTimeout(1900)
 assert.equal(await page.locator('.card.came').getAttribute('data-id'),'stazione','l’evidenza resta')
 await page.done()
}
async function feedback(browser){
 for(const [hash,code] of [['#livelli-1-server','livelli-1-13'],['#percorso-2-0-2','percorsi-2-2'],['#scheda-2','schede-2']]){
  const page=await open(browser,{hash,reducedMotion:'reduce'});await page.locator('.ps-open').first().click()
  const at=await text(page,'#ps-where');assert(at.endsWith(code.startsWith('livelli')?'livelli-1-'+await page.evaluate(()=>Object.keys(data.views.livelli.nodes).indexOf('server')+1):code),at);await page.done()
 }
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await depth(browser,1366);await depth(browser,390) // a tempo fermato: da soli
  await Promise.all([interrupt(browser),history(browser,1366),find(browser)])
  await Promise.all([history(browser,390),lines(browser,1366),lines(browser,390)])
  await Promise.all([paths(browser,1366),paths(browser,390),calm(browser),feedback(browser),trunks(browser)])
  await Promise.all([missing(browser),choosing(browser,390),choosing(browser,1366)])
  console.log('livelli OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
