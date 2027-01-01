const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const version=require('node:fs').readFileSync(path.join(root,'engine/VERSION'),'utf8').trim()
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 await Promise.all([1280,360].map(async width=>{
  const page=await browser.newPage({viewport:{width,height:820},reducedMotion:'reduce'})
  page.setDefaultTimeout(3000)
  const errors=[]
  page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  const open=async(file,hash='')=>{
   await page.goto('about:blank')
   await page.goto(pathToFileURL(path.resolve(root,file)).href+hash)
  }
  async function checkBar(){
   const bar=page.locator('dialog[open] .ps-detail-bar')
   assert.ok(await bar.evaluate(el=>{
    const close=el.querySelector('#close'),feedback=el.querySelector('.ps-open')
    const a=feedback.getBoundingClientRect(),b=close.getBoundingClientRect()
    return feedback.nextElementSibling===close && a.right<=b.left &&
     Math.abs(a.top+a.height/2-b.top-b.height/2)<2 &&
     el.getBoundingClientRect().right-b.right<24 && el.scrollWidth<=el.clientWidth
   }))
  }
  async function check(view,key,where='header'){
   await page.click(where+' .ps-open')
   const box=page.locator('#ps-feedback')
   assert.match(await box.textContent(),/Visual Skills, formato 2/)
   assert.equal(await box.locator('#ps-copy').isDisabled(),true)
   await box.locator('[data-vote=positive]').click()
   await box.locator('#ps-answers button').first().click()
   const skill=['scelta','scena'].includes(view)?'presentazioni-interattive':'ai-companion'
   const code=await box.locator('textarea').inputValue()
   const path=code.split(':').at(-1)
   assert.equal(code,['ps2',version,skill,view,key,'positive',path].join(':'))
   if(view==='dettaglio')assert.match(path,/^(mappa-0-0|luoghi-2-3)\.nodo-\d+\.zoom-1$/)
   if(view==='percorso')assert.equal(path,'passo-21-1')
   if(view==='scelta')assert.equal(path,'scelta-4')
   await box.locator('[data-vote=suggestion]').click()
   await box.getByText('Vorrei una disposizione diversa').click()
   assert.equal(await box.locator('textarea').inputValue(),['ps2',version,skill,view,'visivo-layout','suggestion',path].join(':'))
   await box.locator('[data-vote=negative]').click()
   assert.equal(await box.locator('textarea').inputValue(),'')
   await box.locator('#ps-answers button').first().click()
   await box.locator('#ps-copy').click()
   await box.locator('[role=status]').filter({hasText:/Copiato|selezionato/}).waitFor()
   assert.ok(await box.evaluate(el=>el.scrollWidth<=el.clientWidth))
   await page.keyboard.press('Escape')
   assert.equal(await box.isVisible(),false)
   return path
  }
  await open('docs/architecture/index.html','#mappa-0-0')
  await check('mappa','relazioni')
  await page.locator('#tree button').filter({hasText:'Dati privati'}).first().click()
  await checkBar()
  await check('dettaglio','anteprima','#lens')
  assert.ok(await page.locator('#lens').isVisible())
  await page.click('#close')
  await open('docs/architecture/index.html','#passo-21-1')
  await check('percorso','orientamento')
  assert.match(await page.textContent('#headline'),/aiutato/)
  for(let n=0;n<6;n++){
   await page.click('#next')
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  assert.match(await page.textContent('#label'),/Pareri diversi/)
  await open('examples/guida.html')
  await check('scena','ritmo')
  await page.click('#inspect')
  await checkBar()
  await page.click('#close')
  for(let i=0;i<3;i++)await page.click('#next')
  await check('scelta','decisione')
  assert.ok(await page.isDisabled('#next'))
  if(process.argv[2]){
   await open(path.resolve(process.argv[2],'conflitto.html'))
   await check('schema','relazioni')
   await page.click('.actor')
   await checkBar()
   await page.click('#close')
   await open(path.resolve(process.argv[2],'review-completa.html'),'#storia')
   await check('laboratorio','decisione')
   await open(path.resolve(process.argv[2],'museo.html'),'#luoghi-2-3')
   assert.equal(await check('luoghi','relazioni'),'luoghi-2-3')
   await page.locator('#ground .spot:visible').nth(1).click()
   await checkBar()
   assert.match(await check('dettaglio','ispezione','#lens'),/^luoghi-2-3\.nodo-2\.zoom-1$/)
   await page.click('#close')
   await page.locator('#cases button').first().click()
   assert.equal(await check('luoghi','relazioni'),'luoghi-0-0')
  }
  assert.deepEqual(errors,[])
  console.log(width,'feedback OK')
  await page.close()
 }))
 }finally{await browser.close()}
})()
