// Racconto fisso: schermi bassi, testi lunghi, rotazione, dettagli e pulsante Feedback.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const folder=process.argv[2]
const LUNGO='Questo testo è molto lungo e serve a provare che il racconto scorre al suo interno. '.repeat(9)
const casi=[['review-completa','#passo-5-1','#reading','#scene','#text','#next'],['conflitto','#storia-1','#layout','#board','#body','footer .primary'],
 ['conflitto','#simula-0','#layout','#board','#body',null],['museo','#luoghi-1-2','#places','#ground .touch','#placeText','#placeNext']]
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await Promise.all([[390,844],[390,664],[360,600]].map(async([width,height])=>{
   for(const [file,hash,root,drawing,text,next] of casi){
    const where=`${width}x${height} ${file}${hash}`
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
    page.setDefaultTimeout(4000)
    const errors=[];page.on('pageerror',e=>errors.push(e.message))
    await page.goto(pathToFileURL(path.resolve(folder,file+'.html')).href+hash)
    const look=()=>page.evaluate(([root,drawing])=>{
     const tell=document.querySelector(root+' .tell'),r=tell.getBoundingClientRect(),aside=tell.querySelector('aside')
     const d=[...document.querySelectorAll(drawing)].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect())
     return {sticky:getComputedStyle(tell).position,top:r.top,bottom:r.bottom,height:r.height,more:tell.classList.contains('more'),
      scroll:aside.scrollHeight-aside.clientHeight,drawTop:Math.min(...d.map(x=>x.top)),drawBottom:Math.max(...d.map(x=>x.bottom)),
      wide:document.documentElement.scrollWidth<=innerWidth}
    },[root,drawing])
    const good=async()=>{
     const s=await look()
     assert.equal(s.sticky,'fixed',where);assert.ok(s.wide,where)
     assert.ok(s.height<=height/2+2&&s.bottom<=height+1,where+' racconto fuori misura '+JSON.stringify(s))
     // Il disegno sta sopra il racconto; se non ci sta tutto, si vede dall'inizio.
     assert.ok(s.drawBottom<=s.top+2||(s.drawTop>=-1&&s.drawTop<=14),where+' disegno coperto '+JSON.stringify(s))
     return s
    }
    await good()
    if(next){await page.click(next);await good()}
    // Testo lungo: si scorre dentro il pannello, che lo segnala, e i comandi restano visibili.
    await page.evaluate(([q,t])=>{document.querySelector(q).textContent=t},[text,LUNGO])
    await page.evaluate(q=>document.querySelector(q+' .tell aside').dispatchEvent(new Event('scroll')),root)
    const long=await look()
    assert.ok(long.scroll>20&&long.more&&long.height<=height/2+2,where+' testo lungo '+JSON.stringify(long))
    if(next)assert.ok(await page.evaluate(q=>{const e=[...document.querySelectorAll(q)].find(e=>e.getClientRects().length),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))},next),where)
    await page.evaluate(q=>{const a=document.querySelector(q+' .tell aside');a.scrollTop=a.scrollHeight},root)
    await page.waitForFunction(q=>!document.querySelector(q+' .tell').classList.contains('more'),root)
    // Tornando in cima il pulsante Feedback è libero, e il suo pannello sta sopra il racconto.
    await page.evaluate(()=>scrollTo(0,0))
    const top=q=>page.evaluate(q=>{const e=document.querySelector(q),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+Math.min(r.height/2,60)))},q)
    assert.ok(await top('header .ps-open'),where+' Feedback coperto')
    await page.click('header .ps-open');assert.ok(await top('#ps-feedback'),where);await page.click('#ps-close')
    await page.click(drawing==='#board'?(hash==='#simula-0'?'#inspect button':'.actor'):drawing==='#scene'?'#scene .piece':'#ground .spot');assert.ok(await top('#lens'),where+' dettaglio coperto');await page.click('#close')
    // La fine dell'articolo si raggiunge scorrendo.
    await page.evaluate(()=>scrollTo(0,1e6))
    const end=await page.evaluate(q=>[document.querySelector(q+' article').getBoundingClientRect().bottom,document.querySelector(q+' .tell').getBoundingClientRect().top],root)
    assert.ok(end[0]<=end[1]+2,where+' articolo coperto a fondo pagina '+end)
    // Rotazione e ritorno.
    await page.setViewportSize({width:height,height:width});await page.waitForTimeout(120)
    const side=await look()
    assert.ok(side.wide&&side.bottom<=width+1&&side.top>=0,where+' ruotato '+JSON.stringify(side))
    await page.setViewportSize({width,height});await page.waitForTimeout(120)
    const back=await look();assert.ok(back.height<=height/2+2&&back.wide,where)
    // Su schermo largo il racconto torna al suo posto.
    assert.deepEqual(errors,[],where)
    await page.close()
   }
  }))
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  await page.goto(pathToFileURL(path.resolve(folder,'review-completa.html')).href+'#passo-5-1')
  assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('#reading .tell')).display),'contents')
  console.log('racconto OK')
 }finally{await browser.close()}
})()
