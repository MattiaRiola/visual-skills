// Scelta del tema: vale per tutte le pagine dello stesso sito. Senza una scelta si segue il dispositivo.
;(()=>{
 const THEMES={light:'Chiaro',dark:'Scuro',pastello:'Pastello chiaro','pastello-scuro':'Pastello scuro',tecnico:'Tecnico'}
 const root=document.documentElement,device=matchMedia('(prefers-color-scheme:dark)'),KEY='pagine-tema'
 const chosen=()=>{try{const t=localStorage.getItem(KEY);return Object.hasOwn(THEMES,t)?t:''}catch{return now}}
 let now=''
 const box=document.createElement('div'),swatch=t=>`<span class="swatch${t?'':' both'}"${t?` data-theme="${t}"`:''}><i></i><i></i>${t?'<i></i>':''}</span>`
 box.id='temi'
 box.innerHTML='<button id="tema" aria-haspopup="menu" aria-expanded="false" aria-label="Tema" title="Tema"><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4a12 12 0 1 0 0 24c3 0 3-2 2-4s0-4 3-4h3q4 0 4-5Q27 4 16 4ZM10 16v.1M13 10v.1M20 10v.1"/></svg></button><div role="menu" aria-label="Tema" hidden>'+
  ['',...Object.keys(THEMES)].map(t=>`<button role="menuitemradio" tabindex="-1" data-choice="${t}">${swatch(t)}${THEMES[t]||'Come il dispositivo'}</button>`).join('')+'</div>'
 const button=box.firstChild,menu=box.lastChild,rows=[...menu.children]
 function show(){
  root.dataset.theme=now||(device.matches?'dark':'light')
  for(const row of rows)row.setAttribute('aria-checked',row.dataset.choice===now)
 }
 function open(yes,back){
  menu.hidden=!yes;button.setAttribute('aria-expanded',yes)
  if(yes)rows.find(r=>r.dataset.choice===now).focus();else if(back)button.focus()
 }
 button.onclick=()=>open(menu.hidden,true)
 menu.onclick=e=>{
  const row=e.target.closest('button');if(!row)return
  now=row.dataset.choice
  try{now?localStorage.setItem(KEY,now):localStorage.removeItem(KEY)}catch{}
  show();open(false,true)
 }
 box.addEventListener('keydown',e=>{
  if(menu.hidden)return
  const at=rows.indexOf(document.activeElement),to={ArrowDown:at+1,ArrowUp:at-1,Home:0,End:-1}[e.key]
  if(e.key==='Escape')open(false,true);else if(to!==undefined)rows.at(to%rows.length).focus();else{if(e.key.startsWith('Arrow'))e.preventDefault();e.stopPropagation();return}
  e.preventDefault();e.stopPropagation()
 })
 box.addEventListener('focusout',e=>{if(e.relatedTarget&&!box.contains(e.relatedTarget))open(false)})
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!box.contains(e.target))open(false)})
 device.addEventListener('change',show)
 addEventListener('storage',e=>{if(e.key===KEY||e.key===null){now=chosen();show()}})
 now=chosen();show()
 document.querySelector('header').append(box)
})()
