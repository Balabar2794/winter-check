const gate='https://script.google.com/macros/s/AKfycbzmy7hd94oNu6ghAyyohvMrO3GX3gTs_BvATAq4L54GyHRjeRm9zxNkeW4P0YzDoxPHpQ/exec'
async function callGate(signal,params){
 const options={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal}
 if(params)Object.assign(options,{method:'POST',body:new URLSearchParams(params)})
 const response=await fetch(gate,options)
 if(!response.ok)throw Error()
 return response.json()
}
async function enterGift(){
 const form=document.querySelector('form'),notice=document.querySelector('#notice')
 const button=form.querySelector('button')
 if(button.disabled)return
 button.disabled=true
 notice.textContent='Открываем подарок…'
 try{
  if(!navigator.serviceWorker||!crypto.subtle)throw Error()
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),22000)
  let answer
  try{answer=await callGate(abort.signal,{pin:form.elements.pin.value})}catch{
   notice.textContent='Сервер входа не отвечает. Проверь подключение или попробуй другую сеть.'
   return
  }finally{clearTimeout(timer)}
  form.reset()
  if(!answer.key){
   notice.textContent=answer.wait?'Повтори через '+Math.ceil(answer.wait/60)+' мин.':answer.invalid?'Проверь обе даты и их порядок.':'Замок пока закрыт.'
   return
  }
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(answer.key),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt'])
  const buf=new Uint8Array(await (await fetch('./data/catalog')).arrayBuffer())
  const files=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:new TextEncoder().encode('catalog-0')},key,buf.slice(12))))
  await navigator.serviceWorker.register('./sw.js',{scope:'./'})
  await navigator.serviceWorker.ready
  if(!navigator.serviceWorker.controller)await new Promise((res,rej)=>{
   navigator.serviceWorker.addEventListener('controllerchange',res,{once:true});setTimeout(rej,8000)
  })
  const until=performance.now()+86400000
  const respond=e=>{if(e.data==='request-key'&&e.source===navigator.serviceWorker.controller)e.ports[0].postMessage(performance.now()<until?{key,files}:null)}
  navigator.serviceWorker.addEventListener('message',respond)
  const page=await fetch('./home')
  if(!page.ok)throw Error()
  const html=await page.text()
  document.body.classList.add('leaving')
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(r=>setTimeout(r,400))
  history.replaceState(null,'','./')
  document.open()
  navigator.serviceWorker.addEventListener('message',respond)
  document.addEventListener('submit',e=>{if(e.target.getAttribute('action')==='/logout'){e.preventDefault();location.replace('./')}})
  document.write(html);document.close()
 }catch{notice.textContent='Не удалось открыть подарок. Проверь интернет и попробуй ещё раз в обычной вкладке.'}
 finally{button.disabled=false}
}
