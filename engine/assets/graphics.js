const shapes={
 user:'M16 3a5 5 0 1 0 .01 0M5 28v-3c0-10 22-10 22 0v3Z',
 team:'M11 5a4 4 0 1 0 .01 0M22 5a4 4 0 1 0 .01 0M2 26v-3c0-8 17-8 17 0v3ZM20 17q10-1 10 9h-8',
 bot:'M5 8h22v18H5zM16 8V3m-2 0h4M10 15v2m12-2v2m-9 4h6M2 14v6m28-6v6',
 personal:'M3 5h24v18H14l-7 5v-5H3zM15 9a3 3 0 1 0 .01 0M9 19q6-7 12 0',
 global:'M12 3h8v8h-8zM16 11v6M6 22v-5h20v5M3 22h6v6H3zM23 22h6v6h-6zM13 22h6v6h-6zM16 17v5',
 project:'M3 9l13-6 13 6-13 6ZM3 15l13 6 13-6M3 21l13 6 13-6',
 session:'M3 5h26v22H3zM3 11h26M7 8h1m4 0h1M9 15l4 4-4 4m8 0h6',
 ticket:'M3 6h26v7a3 3 0 0 0 0 6v7H3v-7a3 3 0 0 0 0-6ZM20 10v2m0 3v2m0 3v2M8 13h7m-7 5h4',
 file:'M7 3h12l7 7v19H7ZM19 3v8h7M12 16h9m-9 5h9',
 git:'M8 4a3 3 0 1 0 .01 0M24 7a3 3 0 1 0 .01 0M8 22a3 3 0 1 0 .01 0M8 10v12M24 13c0 8-16 2-16 9',
 service:'M12 9l-8 7 8 7m8-14 8 7-8 7M18 5l-4 22',
 specialist:'M20 5a8 8 0 0 0-10 10L3 23l6 6 8-9a8 8 0 0 0 10-10l-6 6-6-6Z',
 review:'M13 3a10 10 0 1 0 .01 0M20 20l9 9M8 13l4 4 6-7',
 rule:'M16 3l11 4v8q0 9-11 14Q5 24 5 15V7ZM10 15l4 4 8-9',
 machine:'M3 4h26v18H3zM16 22v6m-7 0h14M9 10l4 4-4 4m8-1h5',
 queue:'M4 6h1m5 0h18M4 15h1m5 0h13M4 24h1m5 0h8M23 24h6m-3-3 3 3-3 3',
 lock:'M6 13h20v15H6ZM10 13V9a6 6 0 0 1 12 0v4M16 19v4',
 alert:'M16 3L2 28h28ZM16 12v7m0 4v.5',
 chat:'M3 5h26v18H14l-7 5v-5H3ZM9 12h14M9 17h8',
 hand:'M3 10h25l-6-6m6 18H3l6 6',
 test:'M10 3h12m-9 0v10L5 26q-1 3 3 3h16q4 0 3-3l-8-13V3M10 20h12',
 wait:'M6 4h20M6 28h20M8 4q0 8 8 12-8 4-8 12M24 4q0 8-8 12 8 4 8 12',
 key:'M21 3a8 8 0 1 1-3 15L8 28H3v-6l11-10a8 8 0 0 1 7-9M23 9v1',
 ok:'M16 3a13 13 0 1 0 .01 0M9 16l5 5 9-11',
 jira:'M4 4h24v24H4zM10 9v13m6-13v8m6-8v10'
}
// Luoghi e cose di casa: [sagoma piena, dettagli a tratto, tinta]. La sagoma distingue il tipo anche senza colore.
const sites={
 phone:['M10 2h12a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Z','M14 5.5h4M14 26.5h4M10.5 9h11v13.5h-11Z','var(--fig-blue)'],
 pc:['M2 6h17v13H2ZM22 4h8v24h-8Z','M10.5 19v5M6 24.5h9M25 8h2M25 11.5h2M26 23v.5','var(--fig-violet)'],
 server:['M4 4h24v10H4ZM4 18h24v10H4Z','M8 9h1M12 9h1M20 9h4M8 23h1M12 23h1M20 23h4M16 14v4','var(--fig-teal)'],
 router:['M3 17h26v9H3Z','M7 17V6M25 17V6M8 21.5h1M13 21.5h1M19 21.5h5M11.5 11.5q4.5-4.5 9 0M14 14.3q2-2 4 0','var(--fig-gold)'],
 cloud:['M9 26a6.5 6.5 0 0 1-1-12.9 8.5 8.5 0 0 1 16-1.5A7 7 0 0 1 23 26Z','M12 14q1-3.5 4.5-4','var(--fig-violet)'],
 disk:['M5 8q0-5 11-5t11 5v16q0 5-11 5T5 24Z','M5 8q0 5 11 5t11-5M5 16q0 5 11 5t11-5','var(--fig-sky)'],
 handheld:['M6 7h20a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5Z','M10 7v18M22 7v18M5.5 13.5v5M3.8 16h3.4M26.5 13v.1M26.5 19v.1','var(--fig-rust)'],
 game:['M10 8h12c4 0 6 3 7 8l1.5 7c.7 4-3.5 5-5.5 2L21.5 20h-11L7 25c-2 3-6.2 2-5.5-2L3 16c1-5 3-8 7-8Z','M10.5 11v6M7.5 14h6M20 15.5v.1M24 12.5v.1','var(--fig-violet)'],
 film:['M3 6h26v20H3Z','M9 6v20M23 6v20M3 12.5h6M3 19.5h6M23 12.5h6M23 19.5h6','var(--fig-gold)'],
 home:['M4 15L16 4l12 11v13H4Z','M13 28v-8h6v8','var(--fig-gold)'],
 globe:['M16 3a13 13 0 1 0 .01 0Z','M3 16h26M16 3q-8 13 0 26M16 3q8 13 0 26M5.5 9h21M5.5 23h21','var(--fig-blue)'],
 tv:['M3 6h26v17H3Z','M11 28h10M16 23v5M7 10h6','var(--fig-violet)'],
 spy:['M9 13l2-8h10l2 8ZM3 13h26v2.5H3Z','M6 21a4 4 0 1 0 8 0 4 4 0 1 0-8 0M18 21a4 4 0 1 0 8 0 4 4 0 1 0-8 0M14 20.5q2-1.5 4 0','var(--fig-grey)'],
 factory:['M3 28V15l8-5v5l8-5v5h10v13Z','M8 21h3M14.5 21h3M21 21h3M24 15V5h3v10','var(--fig-sky)'],
 door:['M7 3h18v26H7Z','M11 7h10v18H11ZM18.5 16v.1M4 29h24','var(--fig-gold)'],
 wifi:['M16 21a3.5 3.5 0 1 0 .01 0Z','M3 12q13-11 26 0M7.5 16.5q8.5-7 17 0M11.5 20q4.5-3 9 0','var(--fig-teal)'],
 wall:['M3 6h26v20H3Z','M3 12.6h26M3 19.3h26M12 6v6.6M21 6v6.6M8 12.6v6.7M16.5 12.6v6.7M25 12.6v6.7M12 19.3V26M21 19.3V26','var(--fig-rust)'],
 wand:['M4 25L20 9l3 3L7 28Z','M25 3v4M23 5h4M12 4v3M10.5 5.5h3M27 15v3M25.5 16.5h3','var(--fig-violet)'],
 signpost:['M7 4h16l5 4-5 4H7ZM25 15H9l-5 4 5 4h16Z','M16 12v3M16 23v6M11 29h10','var(--fig-gold)'],
 music:['M5 24a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM19 21a4 4 0 1 0 8 0 4 4 0 1 0-8 0Z','M13 24V7l14-3v17M13 11.5l14-3','var(--fig-violet)'],
 brain:['M16 6q-4-4-8-1-5 1-4 6-3 4 0 8 0 6 6 6 4 4 6-1ZM16 6q4-4 8-1 5 1 4 6 3 4 0 8 0 6-6 6-4 4-6-1Z','M16 6v18M9 11q3 0 3 3M23 11q-3 0-3 3M8 19q3 1 5-1M24 19q-3 1-5-1','var(--fig-rust)'],
 folder:['M3 7h9l3 3h14v17H3Z','M3 14h26','var(--fig-gold)'],
 coins:['M4 9q0-4 8-4t8 4v14q0 4-8 4t-8-4Z','M4 9q0 4 8 4t8-4M4 14q0 4 8 4t8-4M4 18.5q0 4 8 4t8-4M24 12q4 1 4 3v7q0 3-4 4','var(--fig-gold)'],
 chart:['M4 5h24v22H4Z','M9 22v-6M14 22V11M19 22v-4M24 22V9','var(--fig-blue)'],
 gear:['M13 3h6l1 4 3 2 4-1 3 5-3 3 0 0 3 3-3 5-4-1-3 2-1 4h-6l-1-4-3-2-4 1-3-5 3-3-3-3 3-5 4 1 3-2Z','M16 11.5a4.5 4.5 0 1 0 .01 0','var(--fig-grey)'],
 filter:['M4 5h24L19 17v8l-6 4V17Z','M9 10h14','var(--fig-sky)'],
 play:['M16 3a13 13 0 1 0 .01 0Z','M13 10l9 6-9 6Z','var(--fig-violet)'],
 search:['M13 4a9 9 0 1 0 .01 0Z','M20 20l8 8M9 11q2-3 5-3','var(--fig-blue)'],
 magnet:['M5 4h7v13a4 4 0 0 0 8 0V4h7v13a11 11 0 0 1-22 0Z','M5 10h7M20 10h7','var(--fig-rust)'],
 disc:['M16 3a13 13 0 1 0 .01 0Z','M16 12a4 4 0 1 0 .01 0M8 13q1-4 5-5','var(--fig-violet)'],
 headphones:['M4 18h6v10H4ZM22 18h6v10h-6Z','M6 18v-3a10 10 0 0 1 20 0v3','var(--fig-blue)'],
 download:['M4 21h24v7H4Z','M16 3v14M10 12l6 6 6-6M23 24.5v.1','var(--fig-teal)'],
 bridge:['M2 19h28v4H2Z','M8 19V7M24 19V7M8 8q8 14 16 0M2 14l6-6M30 14l-6-6M16 19v-4M8 23v5M24 23v5','var(--fig-sky)'],
 link:['M7 11h7a5 5 0 0 1 0 10H7a5 5 0 0 1 0-10ZM18 11h7a5 5 0 0 1 0 10h-7a5 5 0 0 1 0-10Z','M10 16h12','var(--fig-teal)'],
 mic:['M11 7a5 5 0 0 1 10 0v8a5 5 0 0 1-10 0Z','M6 14q0 9 10 9t10-9M16 23v5M11 28h10','var(--fig-rust)'],
 photo:['M4 5h24v22H4Z','M4 23l8-9 6 7 4-4 6 6M21 11a1.5 1.5 0 1 0 .01 0','var(--fig-sky)'],
 sync:['M9 16a7 7 0 1 0 14 0 7 7 0 1 0-14 0Z','M4 14a12 12 0 0 1 22-5M26 3v6h-6M28 18a12 12 0 0 1-22 5M6 29v-6h6','var(--fig-teal)'],
 bank:['M3 12L16 4l13 8ZM4 24h24v4H4Z','M8 12v12M13 12v12M19 12v12M24 12v12','var(--fig-gold)'],
 compass:['M16 3a13 13 0 1 0 .01 0Z','M21 11l-3 7-7 3 3-7Z','var(--fig-teal)'],
 gauge:['M3 23a13 13 0 0 1 26 0Z','M16 22l5-7M7 21h2M16 13v-1M23 21h2','var(--fig-rust)'],
 receipt:['M7 3h18v26l-3-2-3 2-3-2-3 2-3-2-3 2Z','M11 9h10M11 14h10M11 19h6','var(--fig-paper)'],
 container:['M3 9l13-6 13 6v14l-13 6-13-6Z','M3 9l13 6 13-6M16 15v14M9.5 6l13 6','var(--fig-blue)'],
 patch:['M5 20L20 5q3-3 6 0l1 1q3 3 0 6L12 27q-3 3-6 0l-1-1q-3-3 0-6Z','M12 13l7 7M15 15v.1M15 18.5v.1M18 15v.1','var(--fig-rust)'],
 tablet:['M5 3h22v26H5Z','M8 6h16v18H8ZM15 26.5h2','var(--fig-blue)'],
 visor:['M4 10h24v13h-8l-3-4h-2l-3 4H4Z','M4 13q-2 0-2 3t2 3M28 13q2 0 2 3t-2 3M8 14h4','var(--fig-grey)'],
 printer:['M4 12h24v12H4Z','M9 12V4h14v8M9 19h14v9H9ZM24 15.5v.1','var(--fig-teal)'],
 bulb:['M11 22q0-3-3-6a9 9 0 1 1 16 0q-3 3-3 6Z','M12 25h8M13 28h6M16 22v-7M13 13l3 2 3-2','var(--fig-gold)'],
 blind:['M4 5h24v17H4Z','M3 5h26M4 9.2h24M4 13.5h24M4 17.7h24M25 22v6','var(--fig-sky)'],
 speaker:['M7 8q0-4 9-4t9 4v16q0 4-9 4t-9-4Z','M7 8q0 4 9 4t9-4M12 18h.1M16 19h.1M20 18h.1M12 22.5h.1M16 23.5h.1M20 22.5h.1','var(--fig-blue)'],
 snow:['M16 3a13 13 0 1 0 .01 0Z','M16 7v18M8.2 11.5l15.6 9M23.800 11.5l-15.6 9M13 8.5l3 2 3-2M13 23.5l3-2 3 2','var(--fig-sky)'],
 plug:['M8 11h16v5q0 7-8 7t-8-7Z','M12 11V4M20 11V4M16 23v6','var(--fig-gold)'],
 vacuum:['M16 3a13 13 0 1 0 .01 0Z','M7 11h18M16 15.5a4 4 0 1 0 .01 0M12 7h8','var(--fig-grey)'],
 paw:['M16 16q6 0 7 6 0 5-7 4-7 1-7-4 1-6 7-6ZM7 11a2.5 3 0 1 0 .01 0ZM12.5 5a2.5 3 0 1 0 .01 0ZM19.5 5a2.5 3 0 1 0 .01 0ZM25 11a2.5 3 0 1 0 .01 0Z','M0 0','var(--fig-rust)'],
 washer:['M5 3h22v26H5Z','M5 9h22M16 12.5a6.5 6.5 0 1 0 .01 0M10 19q3-2 6 0t6 0M9 6h4M22 6h.1','var(--fig-sky)'],
 bell:['M6 23q3-3 3-10a7 7 0 0 1 14 0q0 7 3 10Z','M13 26q3 3 6 0M16 6V3','var(--fig-gold)']
}
for(const [k,[body,lines]] of Object.entries(sites))shapes[k]=body+lines
shapes.request='M3 5h26v18H15l-7 5v-5H3zM10 14h12m-5-5 5 5-5 5'
// I colori stanno in theme.css, così disegni e linee seguono il tema.
const hues={user:'blue',team:'blue',personal:'violet',bot:'violet',global:'violet',specialist:'violet',review:'violet',alert:'rust',wait:'amber',lock:'amber',ticket:'amber',file:'amber',chat:'blue',test:'blue',key:'amber'}
const ink=k=>'var(--k-'+(hues[k]||'green')+')'
function symbol(k){return '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="'+ink(k)+'" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[k]+'"/></svg>'}
// La figura senza base: la usa sprite, e da sola sta nei riquadri piccoli.
function drawing(k,name=''){
 const teal='var(--fig-teal)',violet='var(--fig-violet)',gold='var(--fig-gold)',blue='var(--fig-blue)'
 const color=({bot:teal,personal:blue,global:violet,specialist:gold,review:'var(--fig-rust)',session:'var(--fig-sky)',project:blue,ticket:gold,rule:teal,alert:'var(--fig-red)',wait:gold,lock:'var(--fig-orange)'})[k]||teal
 const emblem=(type,x,y,w)=>'<g transform="translate('+x+' '+y+') scale('+w/32+')" fill="none" stroke="var(--fig-ink)" stroke-width="2.8"><path d="'+shapes[type]+'"/></g>'
 const person=(other)=>`<g class="breath"><path d="M43 87V73q0-20 29-20t29 20v14q-29 12-58 0" fill="${other?'#93aff0':'#81b3af'}"/><circle cx="72" cy="39" r="25" fill="#ffdbbb"/><path d="${other?'M46 39Q37 24 54 16L50 9Q75 16 84 9Q104 15 98 41L90 27Q74 37 53 29Z':'M46 39Q39 8 69 8t30 30Q86 34 81 23 72 36 46 39'}" fill="${other?'#915438':'#495e61'}"/><path d="M62 41v4m20-4v4M67 52q5 5 10 0" fill="none" stroke-width="3"/>${other?'<g fill="none"><circle cx="62" cy="43" r="8"/><circle cx="82" cy="43" r="8"/><path d="M70 43h4"/></g>':''}</g>`
 const robot=(type,paint)=>`<g class="bot"><rect x="37" y="58" width="70" height="21" rx="10" fill="${paint}"/><rect x="49" y="49" width="46" height="40" rx="13" fill="${paint}"/><path d="M72 21V10"/><circle cx="72" cy="8" r="5" fill="${paint}"/><rect x="31" y="20" width="82" height="36" rx="14" fill="#79969b"/><rect x="37" y="17" width="70" height="42" rx="15" fill="${paint}"/><rect x="44" y="25" width="56" height="26" rx="11" fill="#294748"/><g fill="#f3fff5" stroke="none"><rect x="57" y="31" width="7" height="13" rx="3"/><rect x="80" y="31" width="7" height="13" rx="3"/></g>${emblem(type==='bot'?'ok':type,60,62,24)}${type==='personal'?'<path d="M34 33Q31 3 72 4T110 33M110 46Q110 61 88 60" fill="none" stroke-width="5"/><rect x="99" y="29" width="14" height="23" rx="5" fill="#608fd1"/>':type==='global'?'<path d="M48 18L41 2 61 10 72 1 83 10 103 2 96 18Z" fill="#ffc650"/>':type==='review'?'<circle cx="94" cy="44" r="17" fill="#b9eceea8"/><path d="M105 56l17 17" stroke-width="7"/>':''}</g>`
 let item
 if(sites[k])item='<g transform="translate(26 3) scale(2.9)" stroke-width="1.1"><path d="'+sites[k][0]+'" fill="'+sites[k][2]+'"/><path d="'+sites[k][1]+'" fill="none"/></g>'
 else if(k==='user')item=name==='third'?person(false).replace('#81b3af','#c7adf7').replace('#495e61','#a08266').replace('#ffdbbb','#be865d'):person(name==='alt')
 else if(k==='team'||k==='specialist')item='<g transform="translate(-10 16) scale(.74)">'+(k==='team'?person(false):robot('specialist',gold))+'</g><g transform="translate(48 28) scale(.71)">'+(k==='team'?person(true):robot('review',violet))+'</g>'
 else if(['personal','global','bot','review'].includes(k))item=robot(k,color)
 else if(k==='project')item=`<path d="M19 80V25L50 9 80 25V80L50 95Z" fill="${blue}"/><path d="M19 25L50 41 80 25M50 41V95M68 78V46L96 32 124 46V78L96 92Z" fill="${teal}"/><path d="M68 46L96 60 124 46M96 60V92M28 42l13 7m-13 6 13 7m-13 6 13 7" fill="none"/>`
 else if(k==='session'||k==='machine')item=`<path d="M56 88H90M73 87V70" stroke-width="7"/><rect x="24" y="9" width="96" height="66" rx="8" fill="${color}"/><rect x="31" y="17" width="82" height="49" rx="4" fill="var(--fig-screen)"/>${k==='machine'?emblem('test',52,21,40):'<path d="M44 31l12 10-12 10m21 0h24" stroke-width="5" fill="none"/>'}`
 else if(k==='ticket'||k==='file')item='<g transform="rotate(-12 72 55)" fill="'+color+'"><path transform="translate(27 4) scale(2.85)" stroke-width="1" d="'+shapes[k]+'"/></g>'
 else if(k==='rule')item='<path d="M72 5l39 14v27Q111 76 72 94 33 76 33 46V19Z" fill="'+teal+'"/><path d="M52 48l14 14 26-31" fill="none" stroke-width="8"/>'
 else if(k==='service')item='<rect x="26" y="14" width="92" height="74" rx="11" fill="var(--fig-slate)"/><path d="M28 31h88M37 23h2m7 0h2" stroke-width="4"/>'+emblem('service',48,35,48)
 else item='<g transform="translate(26 3) scale(2.9)"><path d="'+shapes[k]+'" '+(['git','hand','queue'].includes(k)?'fill="none" stroke="var(--open)"':'fill="'+color+'"')+' stroke-width="1.5"/></g>'
 return [item,color]
}
const inked='stroke="var(--draw)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"'
function sprite(k,name='',emblem=''){
 const [item,color]=drawing(k,name)
 // Emblema: dice di che cosa si occupa un robot uguale agli altri.
 const mark=emblem?`<g transform="translate(88 50)"><rect width="52" height="52" rx="12" fill="var(--card)"/><path transform="translate(6 6) scale(1.25)" d="${shapes[emblem]}" fill="none" stroke="${ink(emblem)}" stroke-width="2.8"/></g>`:''
 return `<svg viewBox="0 0 145 122" aria-hidden="true"><g ${inked}><ellipse cx="72" cy="99" rx="66" ry="22" fill="#204039" opacity=".09" stroke="none"/><path d="M6 80v12l66 29 67-29V80" fill="${color}"/><path d="M6 80 72 52 139 80 72 109Z" fill="var(--tile)"/><path d="M72 109v12" fill="none"/><ellipse cx="72" cy="85" rx="33" ry="10" stroke="none" fill="#193935" opacity=".14"/>${item}${mark}</g></svg>`
}
function figure(k,name=''){return `<svg viewBox="18 0 110 98" aria-hidden="true"><g ${inked}>${drawing(k,name)[0]}</g></svg>`}
const payload={request:'Richiesta di lavoro',ticket:'Incarico',chat:'Richiesta di confronto',alert:'Conflitto segnalato',test:'Test richiesto',file:'Modifica',git:'Versione del codice',ok:'Esito positivo',hand:'Consegna',key:'Autorizzazione',lock:'Accesso negato',queue:'Ordine di esecuzione',review:'Prove da verificare',wait:'Attesa',rule:'Regola applicata',user:'Assegnazione'}
const hint=document.createElement('div')
hint.id='hint';hint.hidden=true;hint.setAttribute('role','tooltip');document.body.append(hint)
function hideTip(){hint.hidden=true}
function tip(el,text){
 el.setAttribute('aria-description',text)
 const show=e=>{
 const r=el.getBoundingClientRect(),x=e.clientX||r.left+r.width/2,y=e.clientY||r.top
 hint.textContent=text;hint.hidden=false
 hint.style.left=Math.max(6,Math.min(innerWidth-hint.offsetWidth-6,x-hint.offsetWidth/2))+'px'
 hint.style.top=(y>hint.offsetHeight+22?y-hint.offsetHeight-14:y+17)+'px'
 }
 el.addEventListener('pointerenter',show);el.addEventListener('pointerleave',hideTip)
 el.addEventListener('focus',show);el.addEventListener('blur',hideTip)
 el.addEventListener('click',e=>el.tagName==='BUTTON'?hideTip():show(e))
}
document.addEventListener('pointerdown',hideTip,true)
window.addEventListener('scroll',hideTip,true)
document.addEventListener('keydown',hideTip)
function inspectLink(canvas,path,k,from,to,override){
 const text=override||from+' → '+to+' · '+payload[k]
 const hit=svg('path',{d:path.getAttribute('d'),stroke:'transparent','stroke-width':20,'vector-effect':'non-scaling-stroke',fill:'none',tabindex:0,role:'img','aria-label':text,class:'target'},canvas)
 tip(hit,text)
}
function svg(tag,attrs,parent){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e}
function packet(canvas,path,k,delay,size=1,once=false){
 const g=svg('g',{'aria-hidden':'true','pointer-events':'none'},canvas)
 const badge=svg('g',{transform:'scale('+size+')'},g)
 svg('rect',{x:-14,y:-14,width:28,height:28,rx:8,fill:'var(--card)',stroke:ink(k),'stroke-width':1.4},badge)
 svg('path',{d:shapes[k],transform:'translate(-10 -10) scale(.625)',fill:'none',stroke:ink(k),'stroke-width':2.8,'stroke-linecap':'round','stroke-linejoin':'round'},badge)
 const length=path.getTotalLength()
 const frames=Array.from({length:41},(_,i)=>{
 const t=i/40, f=t<.30?t*1.5:t<.70?.45+(t-.30)*.25:.55+(t-.70)*1.5
 const pt=path.getPointAtLength(length*f)
 return {transform:'translate('+pt.x+'px,'+pt.y+'px)',opacity:Math.min(1,t*6,(1-t)*6)}
 })
 g.style.transform=frames[20].transform
 if(once&&!reduced)g.style.opacity=0
 if(!reduced)g.animate(frames,{duration:once?1100:3800,iterations:once?1:Infinity,delay:once?delay*350:-1650-delay*1000})
}
