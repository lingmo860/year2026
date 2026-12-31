const VERSION='578dbdabf1ef'
const PREFIX='yearbook2026-'+self.registration.scope+'-'
const CACHE=PREFIX+VERSION
const files=["./index.html", "./app.js", "./audio.js", "./stories.js", "./style.css", "./manifest.webmanifest", "./assets/grain.webp", "./assets/veil.webp", "./assets/icon-180.png", "./assets/icon-192.png", "./assets/icon-512.png", "./assets/caveat.woff2", "./assets/cormorant.woff2", "./assets/longcang.woff2", "./assets/manrope.woff2", "./assets/medium/w40.webp", "./assets/medium/27.webp", "./assets/medium/32.webp", "./assets/thumbs/1.webp", "./assets/thumbs/10.webp", "./assets/thumbs/11.webp", "./assets/thumbs/12.webp", "./assets/thumbs/13.webp", "./assets/thumbs/14.webp", "./assets/thumbs/15.webp", "./assets/thumbs/16.webp", "./assets/thumbs/17.webp", "./assets/thumbs/18.webp", "./assets/thumbs/19.webp", "./assets/thumbs/2.webp", "./assets/thumbs/20.webp", "./assets/thumbs/21.webp", "./assets/thumbs/22.webp", "./assets/thumbs/23.webp", "./assets/thumbs/24.webp", "./assets/thumbs/25.webp", "./assets/thumbs/26.webp", "./assets/thumbs/27.webp", "./assets/thumbs/28.webp", "./assets/thumbs/29.webp", "./assets/thumbs/3.webp", "./assets/thumbs/30.webp", "./assets/thumbs/31.webp", "./assets/thumbs/32.webp", "./assets/thumbs/33.webp", "./assets/thumbs/34.webp", "./assets/thumbs/35.webp", "./assets/thumbs/36.webp", "./assets/thumbs/37.webp", "./assets/thumbs/38.webp", "./assets/thumbs/39.webp", "./assets/thumbs/4.webp", "./assets/thumbs/40.webp", "./assets/thumbs/41.webp", "./assets/thumbs/42.webp", "./assets/thumbs/43.webp", "./assets/thumbs/44.webp", "./assets/thumbs/45.webp", "./assets/thumbs/46.webp", "./assets/thumbs/47.webp", "./assets/thumbs/48.webp", "./assets/thumbs/49.webp", "./assets/thumbs/5.webp", "./assets/thumbs/50.webp", "./assets/thumbs/51.webp", "./assets/thumbs/52.webp", "./assets/thumbs/53.webp", "./assets/thumbs/54.webp", "./assets/thumbs/55.webp", "./assets/thumbs/56.webp", "./assets/thumbs/57.webp", "./assets/thumbs/58.webp", "./assets/thumbs/59.webp", "./assets/thumbs/6.webp", "./assets/thumbs/60.webp", "./assets/thumbs/61.webp", "./assets/thumbs/62.webp", "./assets/thumbs/63.webp", "./assets/thumbs/64.webp", "./assets/thumbs/7.webp", "./assets/thumbs/8.webp", "./assets/thumbs/9.webp", "./assets/thumbs/w31.webp", "./assets/thumbs/w32.webp", "./assets/thumbs/w33.webp", "./assets/thumbs/w34.webp", "./assets/thumbs/w35.webp", "./assets/thumbs/w36.webp", "./assets/thumbs/w37.webp", "./assets/thumbs/w38.webp", "./assets/thumbs/w39.webp", "./assets/thumbs/w40.webp", "./assets/thumbs/w41.webp"]
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE)
  for(let i=0;i<files.length;i+=12){
    await cache.addAll(files.slice(i,i+12).map(path=>new Request(path,{cache:'reload'})))
  }
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE)
    const url=new URL(req.url)
    if(url.pathname===new URL('./',self.registration.scope).pathname)url.pathname+='index.html'
    const cached=await cache.match(url.href,{ignoreSearch:true})
    if(cached){
      const range=req.headers.get('range')
      if(!range)return cached
      const match=/^bytes=(\d+)-(\d*)$/.exec(range)
      if(!match)return cached
      const body=await cached.arrayBuffer(),start=Number(match[1])
      const end=match[2]?Math.min(Number(match[2]),body.byteLength-1):body.byteLength-1
      if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+body.byteLength}})
      return new Response(body.slice(start,end+1),{status:206,headers:{
        'Content-Type':cached.headers.get('Content-Type'),'Content-Length':String(end-start+1),
        'Content-Range':'bytes '+start+'-'+end+'/'+body.byteLength,'Accept-Ranges':'bytes'
      }})
    }
    const res=await fetch(req)
    if(res.ok&&!req.headers.get('range'))cache.put(url.href,res.clone())
    return res
  })())
})
