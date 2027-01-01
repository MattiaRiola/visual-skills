const {chromium}=require('playwright')
const assert=require('node:assert')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const folder=process.argv[2]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [1280,360]){
 const page=await browser.newPage({viewport:{width,height:820},reducedMotion:width===360?'reduce':'no-preference'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.setDefaultTimeout(2000)
 const open=file=>page.goto(pathToFileURL(path.resolve(folder,file+'.html')).href)
 const click=s=>page.click(s)
 const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await open('brief');await fits()
 assert.equal(await page.locator('#board:visible').count(),0)
 await click('#inspect button');await click('#zoom button');await click('#back');await click('#close')
 await click('#expand');assert((await page.inputValue('#requests textarea')).includes('schema'))
 await page.keyboard.press('Escape')
 await open('ripresa');await click('[data-mode=storia]');await click('footer .primary')
 assert.equal(await page.innerText('#heading'),'Immagine visibile')
 await open('conflitto');await fits();await page.waitForTimeout(300)
 await page.screenshot({path:path.join(folder,width+'.png'),fullPage:true})
 for(const tab of await page.locator('#tabs button').all()){
 await tab.click();await fits()
 await click('.actor');await click('#zoom button');await click('#zoom button')
 await page.keyboard.press('Escape');await click('#close')
 }
 await click('[data-mode=storia]');await click('#play');await click('#play')
 await click('footer .primary')
 await click('[data-mode=simula]');if(width===1280)await page.dragAndDrop('#node-task','#node-m')
 else {await click('#node-task');await click('#node-m')}
 await click('#actions button');await click('#node-d')
 await click('#actions button');assert.match(await page.innerText('#heading'),/accettato/)
 await click('footer button');await click('#actions button:last-child');assert.match(await page.innerText('#heading'),/rifiutato/)
 await page.reload();assert.match(await page.innerText('#heading'),/rifiutato/)
 await click('footer button:last-child');await click('#close')
 await click('footer button:nth-child(2)');await fits()
 assert.deepEqual(errors,[])
 console.log(width,'ok')
 }
 }finally{await browser.close()}
})()
