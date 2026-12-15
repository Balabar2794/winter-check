(()=>{
'use strict'
const $=s=>document.querySelector(s), body=document.body, start=body.dataset.start, local=start==='offline'
const target=Date.parse(body.dataset.open), reduced=matchMedia('(prefers-reduced-motion: reduce)')
let trusted=false,primary=false,base=Date.now(), anchor=performance.now(), done=false, leaving=false, checking, wake, sync, generation=0,previous=-1
const notice=$('#notice'),present=$('#present'),last=$('#last'),digits=[...document.querySelectorAll('b')]
const now=()=>local?Date.now():base+performance.now()-anchor
const pad=n=>String(n).padStart(2,'0')
function stars(id,n,star){
 for(let i=0;i<n;i++){
 const el=document.createElement('i'),rnd=Math.random
 el.style.cssText='left:'+rnd()*100+'%;--s:'+(star?4+rnd()*9:1+rnd()*3)+'px;--t:'+(star?3+5*rnd():10+16*rnd())+'s;--d:-'+30*rnd()+'s;'+(star?'top:'+rnd()*85+'%':'opacity:'+(rnd()*.5+.25))
 $(id).append(el)
 }
}
if(!reduced.matches){stars('#stars',27,true);stars('#snow',innerWidth<700?43:82,false)}
function open(){
 if(done)return
 document.querySelector("input").disabled=false;done=true; clearTimeout(wake);clearTimeout(sync);checking?.abort()
 $('#waiting').hidden=true;present.hidden=false
 body.style.setProperty('--glow',1);body.classList.add('open')
 notice.textContent=body.dataset.error||''
 if(previous>=0)present.querySelector('h2').focus({preventScroll:true})
}
function draw(){
 clearTimeout(wake)
 if(done||document.hidden)return
 if(!Number.isFinite(base))return;const delta=target-now(),n=Math.max(0,Math.ceil(delta/1000))
 if(!n && trusted)return open()
 if(!n){digits.forEach(x=>x.textContent='00');notice.textContent='Сверяем время открытия с сервером…';return}
 if(n!==previous){
  previous=n
  $('#counter').hidden=n<=10;last.hidden=n>10
  if(n<=10){
   last.textContent=n||'✧'
   body.style.setProperty('--glow',String((11-n)/11))
   if(!reduced.matches&&n)last.animate([{transform:'scale(.89)',opacity:.64},{transform:'scale(1)',opacity:1}],{duration:370})
  }else{
   body.style.setProperty('--glow',0)
   ;[Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].forEach((v,i)=>digits[i].textContent=pad(v))
  }
 }
 
 wake=setTimeout(draw,Math.max(10,delta-(n-1)*1000+2))
}
async function githubClock(id){
 const c=new AbortController(),limit=setTimeout(()=>c.abort(),8000)
 try{
  const r=await fetch('./index.html?clock='+Math.random().toString(36).slice(2),{method:'HEAD',cache:'no-store',signal:c.signal})
  const time=Date.parse(r.headers.get('Date'))
  if(!r.ok||primary||done||generation!==id||!Number.isFinite(time))return
  base=time;anchor=performance.now();trusted=true;notice.textContent='';draw()
 }catch{}finally{clearTimeout(limit)}
}
async function check(){
 if(local||done||document.hidden||checking)return
 clearTimeout(sync)
 const id=++generation,t=performance.now(),c=checking=new AbortController()
 if(!primary)githubClock(id)
 const near=target-now()<=12000, abort=setTimeout(()=>c.abort(),near?19000:9000)
 let delay=2500
 try{
  const data=await callGate(c.signal)
  if(id!==generation||done)return
  if(!Number.isSafeInteger(data.now))throw Error()
  trusted=primary=true;anchor=performance.now();base=data.now+(near?0:Math.min(1000,(anchor-t)/2))
  notice.textContent=''
  if(data.now>=target)return open()
  // Recheck two minutes before the event, allowing for a sleeping host.
  const left=target-now()
  delay=left<=15000?20000:Math.min(3600000,left-12000)
  draw()
 }catch{
  delay=trusted?60000:5000
  if(id===generation && !done && !trusted)notice.textContent='Сверяем время с замком… Проверь подключение к интернету.'
 }finally{
  clearTimeout(abort)
  if(id===generation){checking=null;if(!done)sync=setTimeout(check,delay)}
 }
}
function refresh(){
 if(done)return
 generation++;checking?.abort();checking=null;clearTimeout(sync)
 if(document.hidden){clearTimeout(wake);return}
 if(!trusted){base=Date.now();anchor=performance.now()}
 draw();check()
}
document.addEventListener('visibilitychange',refresh)
window.addEventListener('online',refresh)
window.addEventListener('pageshow',e=>{if(e.persisted){leaving=false;body.classList.remove('leaving');refresh()}})
const form=$('form')
form.addEventListener('submit',e=>{e.preventDefault();if(done)enterGift()})
refresh()
})()
