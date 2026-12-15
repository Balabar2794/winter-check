const scope=self.registration.scope,root=new URL(scope).pathname
self.oninstall=e=>e.waitUntil(self.skipWaiting())
self.onactivate=e=>e.waitUntil(clients.claim())
const unit=1048576, stride=unit+28,enc=new TextEncoder()
const valid=c=>c&&c.url.startsWith(scope)
async function session(id){
 const client=await clients.get(id)
 if(!valid(client))return
 const channel=new MessageChannel()
 return new Promise(resolve=>{
  const t=setTimeout(()=>resolve(null),4500)
  channel.port1.onmessage=e=>{clearTimeout(t);channel.port1.close();resolve(e.data)}
  client.postMessage('request-key',[channel.port2])
 })
}
const types={css:'text/css',js:'text/javascript',woff:'font/woff',woff2:'font/woff2',webp:'image/webp'}
const denied=()=>new Response(null,{status:401})
async function deliver(request,id,path){
 const s=await session(id)
 if(!s)return denied()
 if(path==='session')return new Response(null,{status:204})
 const file=s.files[path]
 if(!Array.isArray(file))return new Response(null,{status:404})
 const [name,n]=file
 const type=path==='home'?'text/plain':path.startsWith('media/')?({a:'audio/mpeg',r:'video/mp4',l:'video/mp4',v:'video/mp4'}[path[6]]||'image/webp'):types[path.split('.').pop()]
 let start=0,end=n-1
 const range=request.headers.get('range')
 if(range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(range)
  if(m&&m[1]){start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
  else if(m&&m[2])start=Math.max(0,n-Number(m[2]))
  else start=n
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}})
 }
 const headers={'Cache-Control':'private,no-store','Content-Type':type,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'}
 if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+n
 let i=Math.floor(start/unit),whole
 const stream=new ReadableStream({async pull(controller){
   const split=n+28*Math.ceil(n/unit)>4500000
   if(split&&i%4===0)whole=null
   const off=(split?i%4:i)*stride,sz=Math.min(unit,n-i*unit)+28
   if(!whole){
    const res=await fetch(new URL('data/'+name+(split?'-'+Math.floor(i/4):''),scope),{headers:{Range:'bytes='+off+'-'+(off+sz-1)},signal:request.signal})
    if(!res.ok)throw Error('media')
    const data=new Uint8Array(await res.arrayBuffer())
    if(res.status===200)whole=data
    else if(data.length!==sz)throw Error('length')
    else await send(data)
   }
   if(whole)await send(whole.subarray(off,off+sz))
   async function send(buf){
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:enc.encode(name+'-'+i)},s.key,buf.slice(12))
    controller.enqueue(new Uint8Array(bytes).subarray(Math.max(0,start-i*unit),end+1-i*unit))
    if(++i*unit>end)controller.close()
   }
 }})
 return new Response(stream,{headers,status:range?206:200})
}
self.onfetch=e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin||!e.clientId)return
 const path=url.pathname.startsWith(root)?url.pathname.slice(root.length):url.pathname.slice(1)
 if(/^(home$|session$|assets\/|art\/|media\/)/.test(path))e.respondWith(deliver(e.request,e.clientId,path).catch(denied))
}
