async function getSummer(html,pin){
 const index=html.indexOf("function juneDay()")
 const chunks=await Promise.all([0,1,2,3].map(i=>requestFile('./release-816/july-'+i,[3000000,3000000,3000000,17176][i])))
 const b=new Uint8Array(await new Blob(chunks).arrayBuffer())
 const c=crypto.subtle
 const k=await c.importKey('raw',new TextEncoder().encode(pin+html.slice(index,index+500)),'PBKDF2',false,['deriveKey'])
 const s=await c.deriveKey({name:'PBKDF2',iterations:600000,hash:'SHA-256',salt:b.slice(0,16)},k,{name:'AES-GCM',length:256},false,['decrypt'])
 return JSON.parse(new TextDecoder().decode(await c.decrypt({name:'AES-GCM',iv:b.slice(16,28)},s,b.slice(28))))
}
function summerUrls(data){return Object.fromEntries(Object.entries(data).map(([k,b])=>[k,URL.createObjectURL(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:k.endsWith('mp4')?'video/mp4':'image/jpeg'}))]))}
function applySummer(html,[files,edits]){
 window.milaSummer=summerUrls(files)
 for(const [a,b] of edits)html=html.replace(a,()=>b)
 return html
}

const gate='https://script.google.com/macros/s/AKfycbzmy7hd94oNu6ghAyyohvMrO3GX3gTs_BvATAq4L54GyHRjeRm9zxNkeW4P0YzDoxPHpQ/exec'
let directPIN=false,gateKnown=false
async function callGate(signal,params){
 const options={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal}
 if(params)Object.assign(options,{method:'POST',body:new URLSearchParams(params)})
 const response=await fetch(gate,options)
 if(!response.ok)throw Error()
 const answer=await response.json()
 if(!params&&Number.isSafeInteger(answer.now)){gateKnown=true;directPIN=answer.pinVersion===2}
 return answer
}
const utf8=new TextEncoder()
const bytes64=t=>Uint8Array.from(atob(t),x=>x.charCodeAt(0))
async function requestFile(path,expected){
 for(let attempt=0;attempt<3;attempt++){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),60000)
  try{
   const res=await fetch(path,{credentials:'omit',signal:abort.signal,cache:attempt?'reload':'default'})
   if(!res.ok)throw Error('network')
   const b=new Uint8Array(await res.arrayBuffer())
   if(expected&&b.length!==expected)throw Error('incomplete')
   return b
  }catch(e){if(attempt===2)throw e}finally{clearTimeout(timer)}
 }
}
function decrypt815(key,data,tag){
 return crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12),additionalData:utf8.encode(tag)},key,data.subarray(12))
}
async function load815(key,pin,notice){
 const dir='./release-816/'
 const {wrap,assets,sizes}=JSON.parse(new TextDecoder().decode(await requestFile(dir+'release.json')))
 const material=await crypto.subtle.importKey('raw',utf8.encode(pin),'PBKDF2',false,['deriveKey'])
 let contentKey
 for(const [salt,refs,wrapped] of wrap){
  try{
   const hashes=await Promise.all(refs.map(async([id,n])=>{
    const block=await requestFile('./data/'+id,n)
    const plain=await decrypt815(key,block,id+'-0')
    return new Uint8Array(await crypto.subtle.digest('SHA-256',plain))
   }))
   const combined=await new Blob([bytes64(salt),...hashes]).arrayBuffer()
   const wrapping=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:combined},material,{name:'AES-GCM',length:256},false,['decrypt'])
   contentKey=await crypto.subtle.importKey('raw',await decrypt815(wrapping,bytes64(wrapped),'winter-815'),'AES-GCM',false,['decrypt'])
   break
  }catch{}
 }
 if(!contentKey)throw Error('version')
 const data=new Uint8Array(sizes.reduce((s,n)=>s+n,0))
 let next=0,loaded=0
 async function read(){
  while(next<sizes.length){
   const i=next++,part=await requestFile(dir+'part-'+i,sizes[i])
   data.set(part,i*3145728)
   loaded+=part.length
   notice.textContent='Открываю подарок… '+Math.round(loaded*100/data.length)+' %'
  }
 }
 await Promise.all([read(),read(),read()])
 const pool=Object.create(null)
 let page
 try{
  for(const [id,mime,offset,size] of assets){
   const plain=await decrypt815(contentKey,data.subarray(offset,offset+size),id)
   if(id==='home')page=new TextDecoder().decode(plain)
   else pool[id]=URL.createObjectURL(new Blob([plain],{type:mime}))
  }
  return page.replace(/\/media\/([acgpr]\d+)\b/g,(url,id)=>pool[id]||url)
 }catch(err){Object.values(pool).forEach(x=>URL.revokeObjectURL(x));throw err}
}
async function connect815(){
 const sw=navigator.serviceWorker
 await sw.register('./sw.js',{scope:'./'})
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error("worker")),15000)
  sw.ready.then(r=>{clearTimeout(timer);resolve(r)},e=>{clearTimeout(timer);reject(e)})
 })
 if(sw.controller)return
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{sw.removeEventListener('controllerchange',check);reject(Error('worker'))},12000)
  function check(){
   if(sw.controller){
    clearTimeout(timer);sw.removeEventListener('controllerchange',check);resolve()
   }
  }
  sw.addEventListener('controllerchange',check);check()
 })
}
// Keep the existing remote gate protocol separate from the current gift encryption PIN.
function gateCode(value){
 const day=Number(value.slice(0,2))
 if(!/^[0-9]{12}$/.test(value)||day<1||day>31)throw Error('date')
 if(directPIN)return value
 return String(day===1?31:day-1).padStart(2,'0')+value.slice(2)
}
async function enterGift(){
 const form=document.querySelector('form'),notice=document.querySelector('#notice')
 const button=form.querySelector('button')
 if(button.disabled)return
 button.disabled=true
 notice.textContent='Открываем подарок…'
 try{
  if(!navigator.serviceWorker||!crypto.subtle){notice.textContent='Открой ссылку в обычной вкладке Chrome или Safari.';return}
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),35000)
  const pin=form.elements.pin.value
  if(!/^[0-9]{12}$/.test(pin)||+pin.slice(0,2)<1||+pin.slice(0,2)>31){
   clearTimeout(timer);notice.textContent="Проверь обе даты и их порядок.";return
  }
  let answer
  try{
   if(!gateKnown)await callGate(abort.signal)
   answer=await callGate(abort.signal,{pin:gateCode(pin)})
  }catch{
   notice.textContent='Сервер входа не отвечает. Проверь подключение или попробуй другую сеть.'
   return
  }finally{clearTimeout(timer)}
  form.reset()
  if(!answer.key){
   notice.textContent=answer.wait?'Повтори через '+Math.ceil(answer.wait/60)+' мин.':answer.invalid?'Проверь обе даты и их порядок.':'Замок пока закрыт.'
   return
  }
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(answer.key),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt'])
  const buf=await requestFile('./data/catalog')
  const files=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:new TextEncoder().encode('catalog-0')},key,buf.slice(12))))
  const [html]=await Promise.all([load815(key,pin,notice),connect815()])
  let summer=null;try{summer=await getSummer(html,pin)}catch{console.warn("Ошибка загрузки истории")}
  const until=performance.now()+86400000
  const respond=e=>{if(e.data==='request-key'&&e.source===navigator.serviceWorker.controller)e.ports[0].postMessage(performance.now()<until?{key,files}:null)}
  document.body.classList.add('leaving')
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(r=>setTimeout(r,400))
  history.replaceState(null,'','./gift.html')
  document.open()
  navigator.serviceWorker.addEventListener('message',respond)
  document.addEventListener('submit',e=>{if(e.target.getAttribute('action')==='/logout'){e.preventDefault();location.replace('./gift.html')}})
  document.write((summer?applySummer(html,summer):html).replaceAll('Моя музыка','Музыка, которую я посвятил тебе'));document.close()
 }catch{notice.textContent='Не удалось открыть подарок. Проверь интернет и попробуй ещё раз в обычной вкладке.'}
 finally{button.disabled=false}
}


