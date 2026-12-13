const version='wm-development'
const shell=/*PRECACHE*/[]
const images='wm-images-v1'
self.addEventListener('install', event=>{
 event.waitUntil(caches.open(version).then(cache=>cache.addAll(shell.map(path=>new Request(path,{cache:'reload'})))))
})
self.addEventListener('message',event=>{
 if(event.data?.type==='WM_APPLY_UPDATE')event.waitUntil(self.skipWaiting())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('wm-')&&key!==version&&key!==images)await caches.delete(key)
 await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request
 const url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==self.location.origin)return
 const path=req.mode==='navigate'&&/^\/(stats|harem)?\/?$/.test(url.pathname)?'/index.html':url.pathname
 if(shell.includes(path)){
 event.respondWith(caches.open(version).then(async cache=>(await cache.match(path))||fetch(req)))
 }else if(req.destination==='image'){
 event.respondWith((async()=>{
 const cache=await caches.open(images)
 const saved=await cache.match(req)
 if(saved)return saved
 const res=await fetch(req)
 if(res.ok&&res.headers.get('content-type')?.startsWith('image/'))await cache.put(req,res.clone()).catch(()=>{})
 return res
 })())
 }
})
