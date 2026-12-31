'use strict'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const svg=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
const photo=(id,size='photos')=>{
  if(size===true)size='thumbs'
  if(size===false)size='photos'
  return window.embedded?.[size]?.[id] || 'assets/'+size+'/'+id+'.webp'
}
const image=(id,small=false,lazy=false)=>'<img alt="'+photoNames[id]+'" draggable="false" decoding="async" '+(lazy?'loading="lazy" fetchpriority="low" ':'')+'src="'+photo(id,small)+'">'
const printImage=(id,eager=false)=>'<img class="prog" alt="'+photoNames[id]+'" draggable="false" decoding="async" '+(eager?'fetchpriority="high"':'fetchpriority="low"')+' src="'+photo(id,'thumbs')+'" data-src="'+photo(id,'medium')+'">'
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const main=$('#scroll'),last=chapters.length-1
const indexDialog=$('#list'),lightbox=$('#light')
const clamp=n=>Math.max(0,Math.min(1,n))

function printCard(id,label='',index=-1,tape=true,ratio=0){
  const style=ratio?' style="--ar:'+ratio+'"':''
  const caption=label?'<span class="cap'+(label.length>7?' long':'')+'">'+label+svg('heart')+'</span>':''
  return '<div class="print'+([51,53,17,'w41','w38',4].includes(id)?' wide':'')+'"'+style+'>'+
    printImage(id,index<0)+caption+(tape?'<span class="tape"></span>':'')+'</div>'
}
const cover='<section class="cover" aria-label="年末手记封面"><div class="heading"><h1 class="num">2026</h1><i lang="en">Memories</i><small>那些普通又珍贵的日子</small></div>'+
  '<div class="pile">'+printCard(27,'再看一眼夜景',-1,false)+printCard(32,'满洲里的晴天',-1,false)+printCard('w40','十二月，下雪了')+'</div>'+
  '<button class="glass launch" data-go="0">翻开这一年'+svg('down')+'</button></section>'

function chapter(c,i){
  const end=i===last
  const label=end?'回封面':i===last-1?'写在年末':i===8?'下班以后':chapters[i+1].date
  const extra=c.pair?'<div class="pair">'+c.pair.map(id=>printCard(id,'',i,false)).join('')+'</div>':
    c.extra?printCard(c.photos[1],c.extra,i,false):''
  const heading='<div class="day"><span class="num">'+c.month+'</span><span lang="en">'+c.en+'</span></div><h2 id="ch'+i+'">'+c.name+'</h2>'
  const music=end?'<div class="soundline"><button class="glass audio" aria-label="播放尾声音乐"></button></div>':''
  const body=c.text.slice(1).map((t,k)=>'<p class="reveal">'+t+'</p>'+(k===(i===10?1:0)&&extra?'<div class="reveal">'+extra+'</div>':'')).join('')
  const sign=end?'<div class="reveal"><div class="signature"><strong>新年快乐</strong><small>December 31, 2026</small></div></div>':''
  const foot='<div class="foot"><button class="glass next" data-album="'+i+'">'+svg('stack')+'相册 · '+c.photos.length+'</button><button class="glass next" data-go="'+(end?-1:i+1)+'">'+label+svg(end?'up':'down')+'</button></div>'
  return '<section class="entry'+(end?' end':'')+'" aria-labelledby="ch'+i+'"><div class="reveal">'+heading+music+'<p>'+c.text[0]+'</p></div>'+
    '<div class="reveal">'+printCard(c.photos[0],c.note,i,true,c.aspect)+'</div>'+body+sign+foot+'</section>'
}
main.innerHTML=cover+'<div class="timeline">'+chapters.map(chapter).join('')+'</div>'
const progIO=new IntersectionObserver(es=>{
  for(const e of es){
    if(!e.isIntersecting)continue
    progIO.unobserve(e.target)
    const img=e.target,full=new Image()
    full.decoding='async'
    full.onload=()=>{img.src=full.src;img.classList.add('done')}
    full.src=img.dataset.src
  }
},{root:main,rootMargin:'160% 0px'})
$$('img.prog').forEach(img=>progIO.observe(img))
yearAudio.refresh()
const entries=$$('.entry'),reveals=$$('.reveal'),coverEl=$('.cover'),scenes=$$('.scene'),headingEl=$('.heading'),pileEl=$('.pile'),meterEl=$('#meter i'),brandEl=$('#brand')
let current=-2,layer=0,queued=false,positions=[],rects=[]
function updateChapter(i){
  if(i===current)return
  current=i
  document.body.classList.toggle('inside',i>=0)
  const c=chapters[i]
  brandEl.innerHTML=i<0?svg('camera')+'年末手记':svg('up')+'<span class="date">'+(i===last?'年末手记<em>/</em>尾声':'2026<em>/</em>'+c.date)+'</span>'
  brandEl.setAttribute('aria-label',i<0?'打开年册目录':'返回封面')
  const next=1-layer,bg=new Image()
  bg.decoding='async'
  bg.onload=()=>{
    if(current!==i)return
    scenes[next].style.backgroundImage='url("'+bg.src+'")'
    layer=next
    scenes.forEach((el,k)=>el.classList.toggle('on',layer===k))
  }
  bg.src=photo(i<0?'w40':c.photos[0],true)
  const ahead=chapters[i+1]
  if(ahead)new Image().src=photo(ahead.photos[0],true)
  yearAudio.enter(i===last)
}
function layout(){
  const top=main.scrollTop-main.getBoundingClientRect().top
  positions=entries.map(el=>el.getBoundingClientRect().top+top)
  rects=reveals.map(el=>{
    const r=el.getBoundingClientRect()
    const offset=parseFloat(el.dataset.offset||0)
    return {el,top:r.top+top-offset,bottom:r.bottom+top-offset}
  })
  render()
}
function render(){
  queued=false
  const y=Math.max(0,main.scrollTop),h=main.clientHeight,fraction=y/Math.max(1,h)
  let i=-1
  while(i<last&&positions[i+1]<=y+.42*h)i++
  updateChapter(i)
  meterEl.style.transform='scaleX('+clamp(y/Math.max(1,main.scrollHeight-h))+')'
  if(reduce.matches)return
  coverEl.style.opacity=clamp(1-fraction*1.36)
  headingEl.style.translate='0 '+Math.min(125,y*.23)+'px'
  pileEl.style.translate='0 '+Math.min(175,y*.34)+'px'
  for(const r of rects){
    if(r.top>y+h+50||r.bottom<y-50)continue
    const a=clamp((y+h-r.top)/(.1*h)),b=clamp((r.bottom-y-.02*h)/(.1*h))
    const shift=(b-a)*6
    r.el.style.opacity=.45+.55*Math.min(a,b)
    r.el.style.translate='0 '+shift+'px'
    r.el.dataset.offset=shift
  }
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(render)}}
function go(i){
  const dest=i<0?0:positions[i]
  const far=Math.abs(dest-main.scrollTop)>main.clientHeight*1.75
  main.scrollTo({top:dest,behavior:far||reduce.matches?'instant':'smooth'})
  if(far&&!reduce.matches)main.animate([{opacity:.28},{opacity:1}],{duration:460})
}
main.addEventListener('scroll',schedule,{passive:true})
window.addEventListener('resize',layout)
new ResizeObserver(layout).observe($('.timeline'))
reduce.addEventListener('change',()=>{
  for(const e of [coverEl,headingEl,pileEl,...reveals]){
    e.style.opacity='';e.style.translate='';e.dataset.offset=0
  }
  layout()
})
layout()
document.fonts.ready.then(layout)

function menu(){
  $('.list').innerHTML=[{date:'封面',name:'年末手记',photos:['w40']},...chapters].map((c,j)=>
    '<button class="'+(j-1===current?'active':'')+'" data-go="'+(j-1)+'">'+image(c.photos[0],true)+'<small>'+c.date+'</small>'+c.name+'</button>').join('')
  indexDialog.showModal()
  $('.list .active')?.scrollIntoView({block:'nearest'})
}
let gallery=[],at=0
function openAlbum(i){
  gallery=chapters[i].photos
  at=0
  lightbox.dataset.index=i
  $('#thumbs').innerHTML=gallery.map((x,k)=>'<button data-thumb="'+k+'" aria-label="'+photoNames[x]+'">'+image(x,true)+'</button>').join('')
  lightbox.showModal()
  showPhoto(at)
}
function showPhoto(n){
  at=(n+gallery.length)%gallery.length
  const i=Number(lightbox.dataset.index),id=gallery[at]
  $('#light .top span').textContent=chapters[i].date+'　'+(at+1)+' / '+gallery.length
  $('#caption').textContent=photoNames[id]
  $('#big').src=photo(id)
  $('#big').alt=photoNames[id]
  $$('#thumbs button').forEach((el,k)=>el.classList.toggle('active',at===k))
  $('#thumbs .active').scrollIntoView({inline:'center',block:'nearest'})
  if(!reduce.matches)$('#big').animate([{opacity:.4},{opacity:1}],{duration:230})
  for(const d of [1,-1])new Image().src=photo(gallery[(at+d+gallery.length)%gallery.length])
}
$('#before').onclick=()=>showPhoto(at-1)
$('#after').onclick=()=>showPhoto(at+1)
$('#menu').onclick=menu
$('#brand').onclick=()=>current<0?menu():go(-1)
document.addEventListener('click',event=>{
  const el=event.target.closest('button')
  if(!el){if(event.target===indexDialog)indexDialog.close();return}
  const d=el.dataset
  if(el.classList.contains('close'))el.closest('dialog').close()
  else if(el.classList.contains('audio'))yearAudio.toggle()
  else if(d.go!==undefined){el.closest('dialog')?.close();go(+d.go)}
  else if(d.album!==undefined)openAlbum(+d.album)
  else if(d.thumb!==undefined)showPhoto(+d.thumb)
})
document.addEventListener('keydown',event=>{
  if(lightbox.open){
    if(event.key==='ArrowLeft')showPhoto(at-1)
    if(event.key==='ArrowRight')showPhoto(at+1)
    return
  }
  if(indexDialog.open)return
  if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(event.key)){
    event.preventDefault()
    const dir=event.key.endsWith('Down')?1:-1
    main.scrollBy({top:dir*main.clientHeight*.64,behavior:reduce.matches?'instant':'smooth'})
  }
  if(event.key==='Home')go(-1)
  if(event.key==='End')go(last)
})

const statusLabel=$('#cacheState')
let installation
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault()
  installation=e
  $('#install').hidden=false
})
$('#install').onclick=async()=>{
  if(!installation)return
  await installation.prompt()
  installation=null
  $('#install').hidden=true
}
window.addEventListener('appinstalled',()=>{$('#install').hidden=true})
if(window.embedded||location.protocol==='file:'){
  statusLabel.textContent=window.embedded?'离线单文件 · 2026':'本地预览 · 2026'
}else if('serviceWorker' in navigator&&window.isSecureContext){
  statusLabel.textContent='正在保存离线年册…'
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready)
    .then(()=>statusLabel.textContent='已可离线阅读')
    .catch(()=>statusLabel.textContent='在线阅读 · 暂未缓存')
}else statusLabel.textContent='在线阅读'
