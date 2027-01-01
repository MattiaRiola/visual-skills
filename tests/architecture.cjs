const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const url=pathToFileURL(path.resolve(__dirname,'../docs/architecture/index.html')).href
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [1280,360]){
  const page=await browser.newPage({viewport:{width,height:840},reducedMotion:width===360?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(4000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url+'#mappa-0-0')
  for(const name of ['Dati privati','Dati guida']){
   await page.locator('#tree button').filter({hasText:name}).first().click()
   const lab=page.locator('#lens .jsonLab'),code=lab.locator('mark'),output=lab.locator('.preview')
   const original=[await code.textContent(),await output.textContent()]
   await lab.locator('button').click()
   assert.notEqual(await code.textContent(),original[0])
   assert.notEqual(await output.textContent(),original[1])
   await lab.locator('button').click()
   assert.deepEqual([await code.textContent(),await output.textContent()],original)
   await page.click('#close')
  }
  await page.goto('about:blank')
  await page.goto(url+'#passo-18-1')
  const label=()=>page.textContent('#label')
  assert.match(await label(),/Prima/)
  assert.equal(await page.locator('.failure').count(),1)
  await page.click('#choices button:last-child')
  assert.match(await label(),/Ora/)
  assert.equal(await page.locator('.failure').count(),0)
  if(width===1280)assert.ok(await page.locator('#scene').evaluate(el=>el.getAnimations({subtree:true}).length>0))
  await page.click('#prev')
  for(let i=0;i<7;i++){
   if(i)await page.click('#next')
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert.ok(await page.locator('#scene .piece').count()>=2)
  }
  assert.match(await label(),/decisione/)
  await page.click('#refs')
  assert.match(await page.textContent('#lens'),/Prima osservazione/)
  await page.click('#close')
  assert.deepEqual(errors,[])
  console.log(width,'OK')
  await page.close()
 }
 }finally{await browser.close()}
})()
