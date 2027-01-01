// Two authors, one independent task, two conflicting tasks and a product decision.
const {lines,work,who,parts,copy}=workshop
const tag=i=>workshop.modes[i]+'　 /　 '+workshop.case+'　 /　 Esempio simulato'
$('story').querySelector('h1').textContent=workshop.title
$('scheme').hidden=!panorama
let comparison=0
function celebrate(j){
 const out=$('out'+j)
 out.classList.remove('won');void out.offsetWidth;out.classList.add('won')
}
function exchange(){
 const box=$('exchange'),step=historyLog.length
 box.replaceChildren()
 const visible=step===5||step===6
 for(let i=0;i<2;i++){
 const ai=$('ai'+i)
 ai.hidden=comparison===2
 ai.innerHTML=sprite(comparison===1?'bot':'personal')
 add(ai,'b',comparison===1?'Coordina '+work[i+1][0]:'AI di '+who[i])
 }
 box.hidden=!visible;stage.classList.toggle('talking',visible)
 for(let i=0;i<2;i++)$('dev'+i).classList.toggle('speaker',!comparison&&step===5&&i===1)
 if(!visible)return
 if(comparison===0){
 lines.slice(0,step-4).forEach(([name,body],i)=>{
 const bubble=add(box,'div','','bubble'+(i?' reply':''))
 add(bubble,'b',name);add(bubble,'span',body)
 })
 }else{
 const system=add(box,'div','','machine')
 system.id='arbiter'
 system.innerHTML=sprite(comparison===1?'rule':'global')
 const content=add(system,'div')
 add(content,'b',workshop.processors[comparison-1][0])
 add(content,'span',workshop.processors[comparison-1][1])
 }
}
function compareAtConflict(i){
 comparison=i;exchange();connect();nav.mark()
 for(const j of [0,1])$('dev'+j).classList.toggle('interrupted',!i)
 $('story').querySelector('.tag').textContent=tag(i)
 const explanations=workshop.explanations
 $('difference').textContent=explanations[i]
 Array.from($('compareModes').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 message(i?'alert':'chat',i?copy.hypothesis:copy.agreement,true)
 if(!i){stage.querySelectorAll('.parcel').forEach(n=>n.remove())}
 if(i&&!reduced){
 const token=++epoch
 stage.querySelectorAll('.parcel').forEach(n=>n.remove())
 for(let j=1;j<=2;j++)fly('out'+j,'arbiter','file',workshop.messages[j-1],token)
 }
}
function speak(i){
 const [sender,words]=lines[i]
 advance({dialogue:true,text:sender+' · '+words},async t=>{
 message('chat',sender+' · '+(i?copy.replySubject:'Richiesta di chiarimento'))
 await fly('dev'+i,'dev'+(1-i),'chat',i?'Risposta':'Domanda',t)
 })
}

const stage=$('stage')
let historyLog=[],picked=-1,inFlight=false,epoch=0
const phase=()=>[0,0,0,1,2,2,2,3,4][historyLog.length]
const delivered=j=>historyLog.some(e=>e.id===j)
const count=()=>Math.min(historyLog.length,3)
function message(k,text,danger=false){
 const e=$('event');e.classList.toggle('problem',danger);e.innerHTML=symbol(k);add(e,'span',text)
}
function abortStory(){
 epoch++;inFlight=false;picked=-1
 stage.querySelectorAll('.parcel').forEach(n=>n.remove())
}
function openStory(){
 stop();hideTip();abortStory();$('reading').hidden=$('map').hidden=true;leavePlaces()
 $('story').hidden=false
 for(const name of ['showMap','showReview','showStory'])$(name).setAttribute('aria-pressed',name==='showStory')
 nav.mark()
 paintStory();window.scrollTo(0,0)
}
function connect(){
 if($('story').hidden)return
 const layer=$('threads'),r=stage.getBoundingClientRect()
 layer.replaceChildren()
 function join(a,b,on,bad=false){
 const f=$(a).getBoundingClientRect(),t=$(b).getBoundingClientRect()
 const x=f.left+f.width/2-r.left,y=f.bottom-r.top,u=t.left+t.width/2-r.left,v=t.top-r.top
 const d='M'+x+' '+y+' C'+x+' '+(y+18)+' '+u+' '+(v-18)+' '+u+' '+v
 const c=bad?'var(--bad-edge)':on?'var(--ok-edge)':'var(--edge)'
 svg('path',{d,fill:'none',stroke:c,'stroke-width':on?2.5:1.5,'stroke-dasharray':on?'none':'4 4'},layer)
 if(on)svg('path',{d:'M'+u+' '+v+'l-5 -7h10Z',fill:c},layer)
 }
 work.forEach((w,j)=>{
 join('task'+j,'dev'+w[2],delivered(j)||picked===j)
 if(comparison&&j===0)return
 join(comparison===2?'arbiter':'ai'+w[2],'out'+j,delivered(j),j>0&&phase()===2)
 })
 who.forEach((_,i)=>join('dev'+i,comparison===2?'arbiter':'ai'+i,work.some((w,j)=>w[2]===i&&delivered(j))))
}
new ResizeObserver(connect).observe(stage)
async function fly(a,b,k,label,token){
 if(token!==epoch)return
 const origin=$(a),target=$(b)
 const parcel=add(stage,'div','','parcel')
 parcel.innerHTML=symbol(k);add(parcel,'b',label)
 const r=stage.getBoundingClientRect()
 function point(node){const box=node.getBoundingClientRect();return 'translate('+(box.left-r.left+(box.width-parcel.offsetWidth)/2)+'px,'+(box.top-r.top+(box.height-parcel.offsetHeight)/2)+'px)'}
 parcel.style.left=parcel.style.top='0'
 if(!reduced)await parcel.animate([{transform:point(origin),opacity:.25},{opacity:1,offset:.24},{transform:point(target),opacity:1}],{duration:650,easing:'ease-in-out',fill:'forwards'}).finished.catch(()=>{})
 parcel.remove()
 if(token!==epoch)return
 target.classList.remove('sleep','hit');void target.offsetWidth;target.classList.add('hit')
}
async function advance(entry,run){
 if(inFlight)return
 stage.querySelectorAll('.parcel').forEach(n=>n.remove())
 const token=++epoch
 inFlight=true;picked=-1;$('storyText').inert=true
 $('moves').inert=true;$('inbox').inert=true;$('people').inert=true
 await run(token)
 if(epoch!==token)return
 historyLog.push(entry);inFlight=false;paintStory()
 if(entry.id===0)celebrate(0)
 if(phase()===4){celebrate(1);celebrate(2)}
 if(entry.dialogue)$('exchange').lastElementChild.classList.add('hit')
}
function selectTask(j){
 if(inFlight||delivered(j))return
 picked=j;highlight()
}
function highlight(){
 const owner=work[picked]?.[2]
 work.forEach((w,j)=>{$('task'+j).classList.toggle('selected',j===picked);$('task'+j).setAttribute('aria-pressed',j===picked)})
 who.forEach((name,i)=>{
 const b=$('dev'+i)
 const speaking=historyLog.length===4+i
 b.disabled=owner!==i&&!speaking;b.classList.toggle('receiver',owner===i||speaking)
 b.querySelector('b').textContent=speaking?(i?copy.respond:copy.ask):owner===i?'Consegna a '+name:name
 })
 if(picked>=0)message('ticket',work[picked][0]+' · Seleziona '+who[owner]+' per consegnare l’incarico.')
 connect()
}
function give(i){
 const j=picked
 if(j<0||work[j][2]!==i||delivered(j))return
 const [id,,owner,result]=work[j],name=who[i]
 advance({id:j,text:id+' · '+name+' ha ricevuto l’incarico. '+(j?'Bozza pronta.':copy.independentDone)},async t=>{
 message('ticket',id+' → '+name)
 await fly('task'+j,'dev'+i,'ticket',id,t)
 if(epoch!==t)return
 message('request',name+' passa il lavoro al suo assistente.')
 await fly('dev'+i,'ai'+i,'request',id,t)
 if(epoch!==t)return
 message('file',id+' · '+result)
 await fly('ai'+i,'out'+j,j?'file':'ok',j?'Bozza':'Verifica',t)
 })
}
function makeBoard(){
 work.forEach(([id,title,i],j)=>{
 const b=btn($('inbox'),'',()=>selectTask(j));b.id='task'+j
 const name=add(b,'b');name.innerHTML=symbol('ticket');add(name,'span',id)
 add(b,'span',title);add(b,'small','→ '+who[i])
 b.ondragstart=e=>{selectTask(j);e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move'}
 b.ondragend=()=>document.querySelectorAll('.over').forEach(n=>n.classList.remove('over'))
 const out=add($('drafts'),'div','','draft');out.id='out'+j
 })
 who.forEach((name,i)=>{
 const d=btn($('people'),'',()=>phase()===2&&historyLog.length===4+i?speak(i):give(i));d.id='dev'+i
 d.innerHTML=sprite('user',portrait(name));add(d,'b',name)
 d.ondragover=e=>{if(work[picked]?.[2]===i){e.preventDefault();d.classList.add('over')}}
 d.ondragleave=()=>d.classList.remove('over')
 d.ondrop=e=>{e.preventDefault();d.classList.remove('over');if(e.dataTransfer.getData('text/plain')===work[picked]?.[0])give(i)}
 const ai=add($('bots'),'div');ai.id='ai'+i;ai.className='helper'
 ai.innerHTML=sprite('personal');add(ai,'b','AI di '+name)
 })
}
function paintStory(){
 const p=phase(),n=count(),choice=historyLog[6]?.choice
 for(const id of ['inbox','people','moves','storyText'])$(id).inert=false
 $('trail').replaceChildren()
 parts.forEach((part,i)=>add($('trail'),'span',(i<p?'✓ ':i+1+' ')+part,i<p?'done':i===p?'now':''))
 $('count').textContent=n+' di 3 consegnati'
 $('undo').disabled=!historyLog.length;$('diary').disabled=!historyLog.length
 work.forEach(([id,title,i,result],j)=>{
 const sent=delivered(j),b=$('task'+j),out=$('out'+j)
 b.disabled=sent;b.draggable=!sent
 b.querySelector('small').textContent=(sent?'✓ ':'→ ')+who[i]
 const closed=sent&&(!j||p===4)
 b.classList.toggle('closed',closed)
 if(closed)b.querySelector('small').textContent='✓ Completato'
 const status=!sent?'empty':!j||p===4?'ready':p===2?'conflict':p===3?'waiting':''
 out.className='draft '+status
 const icon=!sent?'wait':status==='ready'?'ok':p===2?'alert':p===3?'test':'file'
 out.innerHTML=symbol(icon)
 add(out,'b',!sent?'In attesa':!j?result:p>=3?(work[choice+1][3]):result)
 add(out,'small',!sent?id:!j?copy.independentStatus:p===4?'Test superato':p===3?'Da verificare':p===2?(j===1?copy.leftResult:copy.rightResult):'Bozza · '+id)
 })
 who.forEach((name,i)=>{
 const active=work.some((w,j)=>i===w[2]&&delivered(j))
 for(const id of ['dev'+i,'ai'+i])$(id).classList.toggle('sleep',!active)
 $('dev'+i).classList.toggle('interrupted',p===2&&(i===0||historyLog.length>=5))
 })
 comparison=0;exchange();highlight()
 $('story').querySelector('.tag').textContent=tag(0)
 const text=$('storyText'),moves=$('moves');text.replaceChildren();moves.replaceChildren()
 const say=(title,body)=>{add(text,'div',parts[p]+' · '+(p+1)+'/5','tag');add(text,'h2',title);add(text,'p',body)}
 const action=(label,fn)=>btn(moves,label,fn,'primary')
 if(!p){
 say(n?'Consegna gli altri incarichi':copy.intro,copy.instructions)
 add(text,'small',copy.order)
 }else if(p===1){
 say('Ogni assistente ha finito la sua parte',copy.testQuestion)
 action(copy.testAction,()=>advance({text:copy.testResult},async t=>{
 message('test',copy.progress)
 await fly('out1','out2','test',copy.sample,t)
 if(epoch!==t)return
 message('alert',copy.rejection,true)
 await fly('out1','dev0','alert',copy.rejectionBadge,t)
 }))
 }else if(p===2&&historyLog.length===4){
 say(copy.question,copy.questionBody)
 action(copy.askAction,()=>speak(0))
 }else if(p===2&&historyLog.length===5){
 say(copy.answer,copy.answerBody)
 action(copy.replyAction,()=>speak(1))
 }else if(p===2){
 say(copy.comparison,copy.comparisonBody)
 const bar=add(text,'div','','compare');bar.id='compareModes'
 ;workshop.tabs.forEach((name,i)=>btn(bar,name,()=>compareAtConflict(i)))
 add(text,'small').id='difference'
 compareAtConflict(0)
 add(moves,'small',copy.decision)
 ;workshop.options.forEach((label,i)=>action(label,()=>advance({choice:i,text:label+' · '+(i?copy.correctFirst:copy.correctSecond)},async t=>{
 if(comparison)compareAtConflict(0)
 const owner=i?0:1
 message('chat',who[owner]+' riceve la regola da aggiornare.')
 await fly('dev'+owner,'ai'+owner,'chat','Regola',t)
 await fly('ai'+owner,'out'+(owner+1),'file','Correzione',t)
 })))
 }else if(p===3){
 say(copy.verify,choice?copy.firstEffect:copy.secondEffect)
 action('Ripeti la prova',()=>advance({text:choice?copy.negative:copy.positive},async t=>{
 message('test',copy.retest)
 await fly('out1','out2','test',copy.sample,t)
 await fly('out2','out1','ok','Conferma',t)
 }))
 }else{
 say(choice?copy.endFirst:copy.endSecond,copy.closing)
 if(panorama)action(copy.compare,toScheme)
 btn(moves,'Prova l’altra regola',()=>{historyLog=historyLog.slice(0,6);paintStory()})
 }
 if(historyLog.length!==6)message(p===2?'alert':p===4||historyLog.at(-1)?.id===0?'ok':n?'file':'ticket',historyLog.length===5?copy.waiting:historyLog.at(-1)?.text||'Inizia con uno dei tre ticket in alto.',p===2)
 connect()
}
// Riapre un confronto dal suo indirizzo: se la storia non è a quel punto la ricostruisce.
function openComparison(i){
 abortStory()
 if(historyLog.length!==6)historyLog=[...work.map(([id,,owner],j)=>({id:j,text:id+' · '+who[owner]+' ha ricevuto l’incarico.'})),
  {text:copy.testResult},...lines.map(([sender,words])=>({dialogue:true,text:sender+' · '+words}))]
 paintStory();compareAtConflict(i)
}
function toScheme(){model=workshop.model;example=workshop.scenario;switchScreen(true)}
$('scheme').onclick=toScheme
$('tryStory').onclick=$('showStory').onclick=openStory
$('again').onclick=()=>{abortStory();historyLog=[];paintStory()}
$('undo').onclick=()=>{abortStory();historyLog.pop();paintStory()}
$('diary').onclick=()=>{$('log').replaceChildren();historyLog.forEach(e=>add($('log'),'li',e.text));$('journal').showModal()}
makeBoard()
