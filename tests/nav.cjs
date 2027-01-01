// Cronologia del browser ed Esc su tutti i formati, da file; comandi fermi; tema; versione in fondo.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const folder=process.argv[2]
const at=file=>pathToFileURL(path.resolve(folder,file+'.html')).href
async function open(browser,file,{hash='',width=1366,height=800,...more}={}){
 const context=await browser.newContext({viewport:{width,height},...more}),page=await context.newPage()
 page.setDefaultTimeout(5000);page.errors=[]
 page.on('pageerror',e=>page.errors.push(e.message))
 page.is=async hash=>{
  await page.waitForFunction(h=>location.hash===h,hash).catch(()=>{throw Error('atteso '+hash+', trovato '+new URL(page.url()).hash)})
  // La cronologia si assesta dopo un ritorno: qui l'indirizzo è già quello definitivo.
  await page.waitForTimeout(60);assert.equal(new URL(page.url()).hash,hash)
 }
 // Fuori dalla pagina: goBack può rispondere prima che il cambio di documento sia finito.
 page.leaves=async()=>{await page.goBack();await page.waitForURL('about:blank')}
 page.done=async()=>{assert.deepEqual(page.errors,[]);await context.close()}
 await page.goto('about:blank');await page.goto(at(file)+hash)
 return page
}
const lens=page=>page.locator('#lens').isVisible()

async function review(browser,width){
 const page=await open(browser,'review-completa',{width}),is=page.is
 await is('#mappa-0-0')
 await page.locator('#options button').nth(2).click();await is('#mappa-2-0')
 await page.locator('#scenarios button').nth(1).click();await is('#mappa-2-1')
 // Dettaglio a tre livelli: Indietro li risale uno per volta.
 await page.locator('#tree .role').first().click()
 const one=await page.evaluate(()=>location.hash);assert.match(one,/^#mappa-2-1\/\w+$/)
 const name=await page.textContent('#zoomTitle')
 await page.locator('#detail .primary').click();await is(one+'/+dettaglio')
 await page.locator('#detail .primary').click();await is(one+'/+dettaglio/+fonti')
 await page.goBack();await is(one+'/+dettaglio')
 await page.goBack();await is(one);assert.equal(await page.textContent('#zoomTitle'),name)
 await page.goForward();await is(one+'/+dettaglio');await page.goBack()
 await page.goBack();await is('#mappa-2-1');assert.equal(await lens(page),false)
 // Chiudere con ✕ o Esc non lascia una voce che riapre il dettaglio.
 await page.locator('#tree .role').first().click();await page.locator('#detail .primary').click();await is(one+'/+dettaglio')
 await page.keyboard.press('Escape');await is(one)
 await page.keyboard.press('Escape');await is('#mappa-2-1');assert.equal(await lens(page),false)
 await page.locator('#tree .role').first().click();await page.locator('#detail .primary').click();await page.click('#close');await is('#mappa-2-1')
 // I passi non contano: dopo cinque Avanti, un solo Indietro torna alla mappa.
 await page.click('#showReview');await is('#passo-1-1')
 for(let n=0;n<5;n++)await page.click('#next')
 const step=await page.evaluate(()=>location.hash)
 await page.click('#tema');await page.click('[data-choice=tecnico]');assert.equal(await page.evaluate(()=>location.hash),step)
 await page.click('#tema');await page.keyboard.press('Escape');assert.equal(await page.isVisible('[role=menu]'),false);assert.equal(await page.evaluate(()=>location.hash),step)
 await page.click('#showStory');await is('#storia')
 await page.goBack();await is(step)
 await page.goBack();await is('#mappa-2-1')
 await page.goBack();await is('#mappa-2-0')
 await page.goBack();await is('#mappa-0-0')
 // Dalla prima vista si esce.
 await page.leaves()
 await page.done()
}
async function addresses(browser){
 for(const [file,hash,check] of [
  ['review-completa','#mappa-2-1/'+'X','#lens'],['review-completa','#passo-3-1/+dettaglio/+fonti','#lens'],
  ['review-completa','#storia-confronto-2','#arbiter'],['museo','#luoghi-1-3/cust','#lens'],['conflitto','#schema-1/task/+fonti',null],
  ['guida','#scena-4','#choices button'],['guida','#scena-5/+quinte','dialog[open]']]){
  let target=hash
  if(hash.endsWith('/X')){
   const page=await open(browser,file,{hash:hash.slice(0,-2)})
   target=hash.slice(0,-1)+await page.evaluate(()=>panorama.layout[2].nodes[0][1]);await page.done()
  }
  const page=await open(browser,file,{hash:target,reducedMotion:'reduce'})
  if(check){await page.locator(check).first().waitFor();await page.is(target)}
  // Ricaricare riapre la stessa vista; poi Esc chiude e un solo Indietro esce: nessuna trappola.
  await page.reload();if(check){await page.locator(check).first().waitFor();await page.is(target)}
  for(const _ of target.split('/').slice(1))await page.keyboard.press('Escape')
  await page.waitForTimeout(80);assert.equal(await page.locator('dialog[open]').count(),0,target)
  await page.leaves()
  await page.done()
 }
 const page=await open(browser,'review-completa',{hash:'#niente-9-9/x'});await page.is('#mappa-0-0');await page.done()
}
async function places(browser){
 const page=await open(browser,'museo',{width:390,reducedMotion:'reduce'}),is=page.is
 await is('#luoghi-0-0')
 await page.locator('#cases button').nth(1).click();await page.click('#placeNext');await page.click('#placeNext');await is('#luoghi-1-3')
 await page.click('#ground [data-id=res]');const card=await page.evaluate(()=>location.hash)
 assert.match(card,/^#luoghi-1-3\/\w+$/)
 // Dal componente a un altro caso: Indietro torna al componente.
 await page.locator('#detail button').filter({hasNotText:/fonti|Approfondisci/}).last().click()
 assert.equal(await lens(page),false)
 await page.goBack();await is(card);assert.equal(await lens(page),true)
 await page.goBack();await is('#luoghi-1-3')
 // Esc sale dal caso alla mappa intera, Indietro ci ritorna.
 await page.keyboard.press('Escape');await is('#luoghi-0-0')
 await page.keyboard.press('Escape');await is('#luoghi-0-0')
 await page.goBack();await is('#luoghi-1-3')
 // Un riquadro si chiude con Indietro e con Esc senza cambiare vista.
 await page.click('#expand');await page.goBack();await is('#luoghi-1-3');assert.equal(await page.locator('#requests').isVisible(),false)
 await page.evaluate(()=>scrollTo(0,0));await page.click('header .ps-open');await page.keyboard.press('Escape')
 await page.waitForTimeout(80);await is('#luoghi-1-3')
 await page.goBack();await is('#luoghi-0-0');await page.done()
}
async function base(browser){
 let page=await open(browser,'conflitto',{hash:''});const is=page.is
 await is('#schema-0');await page.locator('#tabs button').nth(1).click();await is('#schema-1')
 await page.locator('.actor').first().click();const card=await page.evaluate(()=>location.hash)
 await page.click('#zoom button');await page.goBack();await is(card);await page.goBack();await is('#schema-1')
 await page.click('[data-mode=storia]');await page.click('footer .primary');await page.click('footer .primary');await is('#storia-2')
 await page.goBack();await is('#schema-1');await page.goForward();await is('#storia-2')
 await page.goBack();await page.goBack();await is('#schema-0');await page.leaves();await page.done()
 page=await open(browser,'guida',{reducedMotion:'reduce'})
 await page.is('#scena-1');for(let n=0;n<2;n++)await page.click('#next')
 await page.click('#left');assert.match(await page.evaluate(()=>location.hash),/^#scena-3\/./)
 await page.goBack();await page.is('#scena-3');assert.equal(await page.locator('dialog[open]').count(),0)
 await page.click('#inspect');await page.keyboard.press('Escape');await page.is('#scena-3')
 await page.leaves();await page.done()
}
// Testi e disegni di altezza diversa: i comandi restano allo stesso punto, su telefono, PC e con lo schermo ruotato.
async function still(browser,[width,height]){
 for(const [file,hash,next,text,drawing] of [['review-completa','#passo-1-1','#next','#text','#scene'],['museo','#luoghi-1-1','#placeNext','#placeText','#ground'],
  ['conflitto','#storia-0','#controls .primary','#body','#board'],['guida','#scena-1','#next','#intro','#map']]){
  const page=await open(browser,file,{hash,width,height,reducedMotion:'reduce'}),where=`${width}x${height} ${file}`
  const spot=()=>page.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return [innerWidth<=850?r.right:r.left,r.top].map(Math.round)},next)
  const first=await spot()
  for(let n=0;n<4;n++){
   assert.deepEqual(await spot(),first,where+' passo '+n)
   if(await page.isDisabled(next))break
   await page.click(next)
  }
  for(const [q,css] of [[text,'padding-bottom:300px'],[drawing,'min-height:1400px'],[drawing,'min-height:0;height:60px;overflow:hidden']]){
   await page.evaluate(([q,css])=>{const e=document.querySelector(q);e.style.cssText+=';'+css},[q,css])
   await page.waitForTimeout(40);assert.deepEqual(await spot(),first,where+' '+q+' '+css)
   await page.evaluate(()=>scrollTo(0,1e6));await page.waitForTimeout(40);assert.deepEqual(await spot(),first,where+' in fondo')
  }
  // In fondo la versione non resta sotto i comandi.
  assert.ok(await page.evaluate(()=>{const s=document.querySelector('#versions summary').getBoundingClientRect();return s.bottom<=innerHeight-Math.max(...fixedParts().map(e=>e.offsetHeight))+1}),where+' versione coperta')
  await page.done()
 }
}
async function theme(browser){
 const page=await open(browser,'museo',{colorScheme:'dark'}),now=()=>page.evaluate(()=>document.documentElement.dataset.theme)
 assert.equal(await now(),'dark')
 await page.emulateMedia({colorScheme:'light'});await page.waitForFunction(()=>document.documentElement.dataset.theme==='light')
 assert.equal(await page.getAttribute('[data-choice=""]','aria-checked'),'true')
 const back=()=>page.evaluate(()=>getComputedStyle(document.body).backgroundColor),seen=new Set()
 for(const name of ['light','dark','pastello','pastello-scuro','tecnico']){
  await page.click('#tema');await page.click(`[data-choice=${name}]`);assert.equal(await now(),name);seen.add(await back())
  await page.reload();assert.equal(await now(),name)
 }
 assert.equal(seen.size,5)
 // Da tastiera: frecce, Invio, e il fuoco torna sul pulsante. «Come il dispositivo» rimette in moto l'automatismo.
 await page.focus('#tema');await page.keyboard.press('Enter');await page.keyboard.press('Home');await page.keyboard.press('Enter')
 assert.equal(await now(),'light');assert.equal(await page.evaluate(()=>document.activeElement.id),'tema')
 await page.emulateMedia({colorScheme:'dark'});await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark')
 await page.done()
}
async function version(browser){
 let page=await open(browser,'versioni')
 assert.match(await page.textContent('#versions summary'),/^Pagina v3 · 31\/12\/2026 · motore \d+\.\d+\.\d+ \+ 2 personalizzazioni$/)
 await page.click('#versions summary')
 const text=await page.innerText('#versions');for(const part of ['Aggiunto il confronto','v1 · 01/12/2026','Legenda a parte'])assert.ok(text.includes(part),text)
 await page.done()
 page=await open(browser,'conflitto');assert.match(await page.textContent('#versions summary'),/^Motore \d+\.\d+\.\d+$/);await page.done()
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const jobs=[()=>review(browser,1366),()=>review(browser,390),()=>addresses(browser),()=>places(browser),()=>base(browser),
   ()=>still(browser,[390,844]),()=>still(browser,[360,640]),()=>still(browser,[844,390]),()=>still(browser,[1366,768]),()=>theme(browser),()=>version(browser)]
  await Promise.all([0,1,2].map(async()=>{for(let job;job=jobs.shift();)await job()}))
  console.log('navigazione OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
