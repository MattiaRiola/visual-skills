const $=q=>document.querySelector(q),S=story.scenes,N=story.nodes;
document.title=$('#brand').textContent=story.name;$('#record').textContent=story.record;
const release=story.release
function versionInfo(scene){
 const lines=['Motore grafico · '+story.engineVersion]
 for(const [name,version] of Object.entries(release?.services||{})){
  lines.push(name+' · '+version+(scene.services?.includes(name)?' · in questa scena':''))
 }
 $('#services').replaceChildren(...lines.map(line=>{
  const row=document.createElement('div')
  row.textContent=line
  return row
 }))
}
let inspected='',i=0,t=0,last=0,auto=false,run=false,phase=-1,answers=[];
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
function historyAt(end){return [story.initial,...S.slice(0,end).map((s,j)=>answers[j]||s.state)].filter(Boolean)}
function pause(){run=false;document.body.classList.add('paused');$('#play').textContent=t>=1?'Rivedi':'Riprendi'}
function start(){if(t>=1){show(i);return}run=true;last=performance.now();document.body.classList.remove('paused');$('#play').textContent='Pausa'}
function inspect(key){
 pause();const s=S[i];$('#heading').textContent=key?N[key][0]:'Dietro le quinte';
 const body=$('#detail');body.replaceChildren();
 const text=document.createElement('p');text.textContent=key?N[key][2]:s.detail;body.append(text);
 for(const [name,value] of [[N[s.from][0],N[s.from][2]],[N[s.to][0],N[s.to][2]],['Cronologia',historyAt(i+(t>=1?1:0)).join(' → ')]]){
 const d=document.createElement('details'),l=document.createElement('summary');l.textContent=name;d.append(l,value);body.append(d)}
 if(!$('dialog').open)$('dialog').showModal();inspected=key||'+quinte';nav.mark()
}
function show(index){
 i=index;answers.length=i;nav.mark();t=0;phase=-1;const s=S[i];
 versionInfo(s)
 $('#phase').textContent=s.phase;$('#phase').classList.toggle('old',s.phase.startsWith('AS IS'));
 $('#count').textContent=(i+1)+' / '+S.length;$('h1').textContent=s.title;$('#intro').textContent=s.intro;
 $('#route').textContent=N[s.from][0]+' → '+N[s.to][0]+' · '+s.kind;$('#message').textContent=s.message;
 for(const [sel,key] of [['#left',s.from],['#right',s.to]]){
 const el=$(sel),n=N[key]
 el.innerHTML=sprite(n[1],n[3]);el.append(n[0]);el.title=n[2];el.onclick=()=>inspect(key)}
 const mail=$('#mail').cloneNode(false)
 $('#mail').replaceWith(mail);mail.innerHTML=symbol(s.signal);tip(mail,s.kind+' · '+s.message)
 $('#status').classList.remove('done')
 $('#prev').disabled=!i;$('#next').disabled=!!s.choices||i===S.length-1;
 $('#choices').replaceChildren();$('#feedback').textContent='';$('#state').textContent=historyAt(i).at(-1);
 frame();if(!reduced||auto)start();else{t=1;frame();pause()}
}
function frame(){
 const s=S[i],p=t<.28?0:t<1?1:2;
 $('progress').value=(i+t)/S.length;$('#mail').style.transform='translateX('+((reduced?0:Math.min(1,t/.28)-.5)*94)+'%)';
 if(p===phase)return;phase=p;$('#mail').hidden=p!==0;
 $('#left').className='node '+(p===0?'busy':'idle');$('#right').className='node '+(p===1?'busy':p===2&&s.choices?'you':'idle');
 $('#status').textContent=p===0?'Invio in corso…':p===1?N[s.to][0]+' · '+s.work:s.choices?'Tocca a te · '+N[s.to][0]:i===S.length-1?'Percorso concluso':'Passaggio completato';
 if(p!==2)return;
 if(!s.choices && i===S.length-1){$('#status').classList.add('done');$('#status').textContent='✓ Percorso concluso'}
 if(s.state)$('#state').textContent=s.state;
 for(const c of s.choices||[]){
 const b=document.createElement('button');b.textContent=c.label;b.onclick=()=>{
 if(!c.ok){$('#feedback').textContent='⚠ '+c.result;return}answers[i]=c.result;$('#state').textContent=c.result;
 $('#choices').replaceChildren();$('#feedback').textContent='';$('#next').disabled=i===S.length-1;$('#status').textContent='✓ Scelta registrata';$('#status').classList.add('done');$('#right').className='node'};
 $('#choices').append(b)}
}
function tick(now){
 if(run){t=Math.min(1,t+Math.min(100,now-last)/Math.max(5000,S[i].intro.length*65));frame();
 if(t===1){pause();if(auto&&!S[i].choices&&i<S.length-1)show(i+1)}}
 last=now;requestAnimationFrame(tick)
}
$('#auto').onclick=()=>{auto=!auto;$('#auto').textContent=auto?'Automatico':'Manuale';$('#auto').setAttribute('aria-pressed',auto);if(auto&&!run){if(t<1)start();else if(!$('#next').disabled)show(i+1)}};
$('#play').onclick=()=>run?pause():start();$('#prev').onclick=()=>show(i-1);$('#next').onclick=()=>show(i+1);$('#reset').onclick=()=>show(0);
$('#inspect').onclick=()=>inspect();$('#close').onclick=()=>$('dialog').close();$('dialog').onclose=()=>{if(!$('dialog').open)inspected='';nav.mark()};
document.onvisibilitychange=()=>{if(document.hidden)pause()};
document.onkeydown=e=>{if($('dialog').open||e.altKey||e.metaKey)return;if(e.key==='ArrowRight')$('#next').click();if(e.key==='ArrowLeft')$('#prev').click()};
// L'indirizzo dice scena e componente aperto: #scena-3/lettore. Le scene sono passi, non viste.
function openAt(hash){
 const [root,part]=hash.split('/'),n=root.match(/^#scena-(\d+)$/)?.[1]
 if($('dialog').open)$('dialog').close()
 inspected=''
 if(!S[n-1]){if(phase<0)show(0)}
 else if(phase<0||n-1!==i){
  // Le scelte già fatte non stanno nell'indirizzo: vale quella che fa proseguire.
  answers=S.slice(0,n-1).map((s,j)=>answers[j]||s.choices?.find(c=>c.ok).result)
  show(n-1)
 }
 let key='';try{key=decodeURIComponent(part||'')}catch{}
 if(key==='+quinte')inspect()
 else if(key&&[S[i].from,S[i].to].includes(key))inspect(key)
}
openAt(location.hash)
nav.start({lens:$('dialog'),open:openAt,up:()=>{if($('dialog').open)$('dialog').close()},where(){
 const over=$('dialog').open&&inspected?'/'+(inspected==='+quinte'?inspected:encodeURIComponent(inspected)):''
 return {key:'scena'+over,hash:'#scena-'+(i+1)+over}
}})
requestAnimationFrame(tick)
