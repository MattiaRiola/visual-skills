const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')

async function inspect(browser,width,file,dir,prefix){
 const tab=await browser.newPage({viewport:{width,height:860},reducedMotion:'reduce'})
 const errors=[]
 tab.on('pageerror',err=>errors.push(err.message))
 await tab.goto(pathToFileURL(path.resolve(file)).href)
 assert.deepEqual(errors,[])
 await tab.screenshot({path:path.join(dir,prefix+width+'.png'),fullPage:true})
 const facts=await tab.evaluate(async()=>{
  const text=id=>document.getElementById(id).textContent
  const children=id=>Array.from(document.getElementById(id).children)
  const detailFor=button=>{
   button.click()
   const description=text('detail')
   document.querySelector('#detail button').click()
   const reasoning=text('detail')
   document.querySelector('#detail button').click()
   const refs=Array.from(document.querySelectorAll('#detail a,#detail .fonte'),a=>[a.textContent,a.href||''])
   $('out').click();$('out').click();$('out').click()
   return {description,reasoning,refs}
  }
  const snapshots=[]
  const fit=()=>{if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+location.hash)}
  for(const s of children('scenarios')){
   s.click()
   for(let j=0;j<children('options').length;j++){
    children('options')[j].click()
    const nodes=Array.from(document.querySelectorAll('#tree button'),b=>[b.id,b.className,b.style.gridRow,b.style.gridColumn,b.textContent,detailFor(b)])
    const signals=Array.from(document.querySelectorAll('#tree .target'),e=>e.getAttribute('aria-label'))
    snapshots.push({nodes,signals,links:$('tree').links,info:['mapTitle','situation','outcome','consequence','trade','mapStatus'].map(text)})
    fit()
   }
  }
  $('showReview').click()
  const scenes=[]
  for(const anchor of children('progress')){
   anchor.click()
   for(let i=0;i<Math.max(1,children('choices').length);i++){
    children('choices')[i]?.click()
    scenes.push({info:['step','headline','text','label','caption','readStatus'].map(text),
     labels:Array.from(document.querySelectorAll('#scene .target'),e=>e.getAttribute('aria-label')),
     buttons:Array.from(document.querySelectorAll('#scene button'),b=>[b.textContent,b.className,detailFor(b)])})
    fit()
   }
  }
  const narrative=[]
  function record(){
   fit()
   narrative.push(['trail','count','storyText','moves','event','inbox','exchange','drafts'].map(text))
  }
  async function act(id){
   $(id).click()
   while(inFlight)await new Promise(r=>setTimeout(r,5))
   record()
  }
  $('showStory').click();record()
  for(const [j,i] of [[2,1],[0,0],[1,0]]){
   $('task'+j).click();await act('dev'+i)
  }
  async function pick(last=false){
   const actions=$('moves').querySelectorAll('button')
   actions[last?actions.length-1:0].click()
   while(inFlight)await new Promise(r=>setTimeout(r,5))
   record()
  }
  await pick();await act('dev0');await act('dev1')
  for(const b of $('compareModes').children){b.click();record()}
  await pick();await pick();await pick(true);await pick(true);await pick()
  return {snapshots,scenes,narrative,chapters:children('chapters').map(b=>b.textContent)}
 })
 assert.deepEqual(errors,[])
 await tab.close()
 return facts
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [1280,360]){
 const expected=await inspect(browser,width,process.argv[2],process.argv[4],'old')
 const actual=await inspect(browser,width,process.argv[3],process.argv[4],'new')
 assert.equal(actual.snapshots.length,12)
 assert.equal(actual.scenes.length,38)
 for(const key of Object.keys(expected))for(const [i,s] of expected[key].entries()){
  try{assert.deepEqual(actual[key][i],s)}catch(e){console.error(key,i);throw e}
 }
 console.log(width,'OK',actual.chapters.length,'chapters',actual.snapshots.length,'maps',actual.scenes.length,'views')
 }
 }finally{await browser.close()}
})()
