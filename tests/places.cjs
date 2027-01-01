// Vista luoghi: percorsi, casi, animazione, pausa, dettagli, ancora e segnalazione dei guasti.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const verifica=require('../verifica.cjs')
const url=pathToFileURL(path.resolve(process.argv[2],'museo.html')).href
// Difetti che si vedono solo sul disegno: linee sopra i nomi, percorso sotto il racconto, simboli in moto a fine passo.
function difetti(){
 const out=[],ground=document.getElementById('ground'),o=ground.getBoundingClientRect(),shown=e=>e.getClientRects().length
 if(document.documentElement.scrollWidth>innerWidth)out.push('scorrimento laterale')
 if(ground.dataset.fault)out.push('percorso '+ground.dataset.fault)
 const words=[...ground.querySelectorAll('.words b,.words small,.zoneName')].filter(shown).map(e=>{const r=document.createRange();r.selectNodeContents(e);return [e.textContent,r.getBoundingClientRect()]})
 for(const line of ground.querySelectorAll('.line'))for(let l=0;l<line.getTotalLength();l+=4){
  const p=line.getPointAtLength(l),hit=words.find(([,r])=>p.x+o.x>r.left+1&&p.x+o.x<r.right-1&&p.y+o.y>r.top+1&&p.y+o.y<r.bottom-1)
  if(hit){out.push('linea sopra «'+hit[0]+'»');break}
 }
 const tell=document.querySelector('#places .tell'),style=getComputedStyle(tell)
 const lines=[...ground.querySelectorAll('.line')].map(e=>e.getBoundingClientRect())
 if(lines.length&&tell.getClientRects().length&&style.position==='fixed'){
  const top=Math.min(...lines.map(r=>r.top)),bottom=Math.max(...lines.map(r=>r.bottom)),limit=tell.getBoundingClientRect().top
  if(bottom>limit+1&&top>12)out.push('percorso sotto il racconto')
 }
 if(ground.querySelector('.go,.todo'))out.push('passo non concluso')
 return out
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const open=async(viewport,reduced,hash='')=>{
  const page=await browser.newPage({viewport,reducedMotion:reduced?'reduce':'no-preference'})
  page.setDefaultTimeout(9000);page.errors=[]
  page.on('pageerror',e=>page.errors.push(e.message))
  await page.goto(url+hash);return page
 }
 const still=page=>page.waitForFunction(()=>document.getElementById('ground').dataset.phase==='still')
 try{
  // Ogni passo, su schermi diversi, con movimento ridotto.
  await Promise.all([[390,844],[390,664],[360,740],[844,390],[768,1024],[1100,768],[1366,768]].map(async([width,height])=>{
   const page=await open({width,height},true)
   const found=[]
   for(let c=0;c<4;c++){
    await page.locator('#cases button').nth(c).click()
    for(let n=1;;n++){
     for(const f of await page.evaluate(difetti))found.push(`${width}x${height} caso ${c}.${n}: ${f}`)
     if(!c||(await page.textContent('#placeNext')).includes('Ricomincia'))break
     await page.click('#placeNext')
    }
   }
   assert.deepEqual(found,[]);assert.deepEqual(page.errors,[])
   await page.close()
  }))
  for(const width of [1366,390]){ // in fila: contano i tempi dell'animazione
   const page=await open({width,height:800},false,'#luoghi-1-3')
   assert.equal(await page.textContent('#placeHead'),'Ines controlla e scrive')
   // Il simbolo viaggia una volta sola; la pausa lo ferma dov'è.
   await page.click('#placePlay')
   await page.waitForFunction(()=>{if(!document.querySelector('#ground .go[transform]'))return false;document.getElementById('placePlay').click();return true})
   const spot=()=>page.locator('#ground .go').getAttribute('transform')
   const before=await spot();await page.waitForTimeout(400)
   assert.equal(await spot(),before)
   assert.equal(await page.textContent('#placePlay'),'▶ Riproduci')
   await page.click('#placePlay');await still(page)
   assert.equal(await page.locator('#ground .go').count(),0)
   assert.equal(await page.locator('#ground .badge').count(),2)
   assert.match(await page.locator('[data-id=quad] .state').textContent(),/integro/)
   const quiet=()=>page.evaluate(()=>[...document.querySelectorAll('#ground .badge')].map(e=>e.getAttribute('transform')).join())
   const end=await quiet();await page.waitForTimeout(300);assert.equal(await quiet(),end)
   // La riproduzione passa da sola al passo dopo.
   await page.waitForFunction(()=>location.hash==='#luoghi-1-4',null,{timeout:15000})
   await page.click('#placePlay')
   // Clic veloci e cambio di caso a metà strada.
   for(let i=0;i<5;i++)await page.click('#placeNext')
   await page.locator('#cases button').nth(2).click();await page.click('#placeNext');await still(page)
   assert.equal(await page.locator('#ground .halt').count(),1)
   assert.match(await page.textContent('#trip'),/non permesso/)
   assert.match(await page.locator('[data-id=reg] .state').textContent(),/non raggiunto/)
   // Dettaglio, fonti, ritorno, salto a un altro caso.
   await page.click('#ground [data-id=cust]')
   assert.match(await page.textContent('#detail'),/Non ha la chiave/)
   await page.getByRole('button',{name:'Apri le fonti →'}).click()
   assert.match(await page.textContent('#detail'),/Manuale dei prestiti/)
   await page.click('#out');assert.equal(await page.textContent('#zoomTitle'),'Teo')
   await page.locator('#detail button').filter({hasText:'Chi raggiunge'}).click()
   assert.equal(await page.locator('#lens').isVisible(),false)
   await page.locator('#cases button').nth(1).click();await page.click('#placeNext')
   await page.click('#placeMore');assert.match(await page.textContent('#detail'),/sigillo rotto/)
   await page.getByRole('button',{name:/fonti/}).click();await page.click('#out');await page.click('#out')
   assert.equal(await page.locator('#lens').isVisible(),false)
   // Tastiera e rotazione.
   await page.keyboard.press('ArrowRight');assert.equal(new URL(page.url()).hash,'#luoghi-1-3')
   await page.setViewportSize({width:800,height:width===390?390:900});await still(page)
   await page.waitForTimeout(200);assert.deepEqual(await page.evaluate(difetti),[])
   assert.deepEqual(page.errors,[])
   await page.close()
  }
  // Ancore: valida, mappa intera, fuori intervallo.
  for(const [hash,title] of [['#luoghi-3-2','L’ufficio chiede se durerà'],['#luoghi-0-0','Il quadro si ferma in tre posti'],['#luoghi-9-9','Il quadro si ferma in tre posti']]){
   const page=await open({width:390,height:844},true,hash)
   assert.equal(await page.textContent('#placeHead'),title);await page.close()
  }
  // Una linea senza strada resta visibile ma viene dichiarata, e verifica.cjs la segnala.
  const broken={newPage:async o=>{
   const page=await browser.newPage(o)
   await page.addInitScript(()=>addEventListener('DOMContentLoaded',()=>{
    const wall=document.createElement('div');wall.className='label'
    wall.style.cssText='position:absolute;inset:0;width:100%;max-width:none;visibility:hidden'
    document.getElementById('ground').append(wall)
   }))
   return page
  }}
  const log=console.log;console.log=()=>{}
  const found=await verifica(broken,url).finally(()=>{console.log=log})
  assert.ok(found.some(f=>/percorso non trovato: .+ → /.test(f)),found.join('\n'))
  assert.ok(found.every(f=>!/errore/.test(f)),found.join('\n'))
  console.log('luoghi OK')
 }finally{await browser.close()}
})()
