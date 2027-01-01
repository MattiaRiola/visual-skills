// Prima del disegno, per non lampeggiare: vale la scelta del lettore, altrimenti il tema del dispositivo.
(()=>{let t;try{t=localStorage.getItem('pagine-tema')}catch{}
document.documentElement.dataset.theme=['light','dark','pastello','pastello-scuro','tecnico'].includes(t)?t:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'})()
