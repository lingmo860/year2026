const yearAudio = (() => {
  // 《12月31日》已在导出时保留音高放慢至 0.95 倍，并与《愿与愁》做了交叉淡化。
  // 两首共用同一条时间轴，播放端保持原速，避免手机在交接时再次缓冲。
  const titleAt = 16.73
  const AudioEngine = window.AudioContext || window.webkitAudioContext
  function track(url, level, loop){
    const player = new Audio()
    player.preload = 'metadata'
    player.loop = loop
    player.src = url
    return {player, level, gain:null, timer:0}
  }
  const music = track(window.embedded?.background || 'assets/background.mp3', .47, true)
  const finale = track(window.embedded?.music || 'assets/finale.mp3', .4, false)
  const wave = '<span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
  let context, prepared=false, ending=false, enabled=false, userPaused=false
  let finished=false, pending=false, playing=false, generation=0
  let title='12 月 31 日'

  function refresh(){
    document.body.classList.toggle('playing',playing)
    for(const button of document.querySelectorAll('.audio')){
      const header=!!button.closest('header')
      const active=playing&&(header||ending)
      const name=ending||!header?'尾声音乐':'背景音乐'
      const label=finished&&(ending||!header)?'重听尾声':(active?'暂停':'播放')+name
      button.setAttribute('aria-label',label)
      button.setAttribute('aria-pressed',String(active))
      const symbol='<svg aria-hidden="true"><use href="#'+(active?'pause':'play')+'"/></svg>'
      button.innerHTML=header?(active?wave:symbol):symbol+(active?'尾声 · '+title:label)+wave
    }
  }
  function prepare(){
    if(prepared)return
    prepared=true
    if(AudioEngine&&(location.protocol!=='file:'||window.embedded)){
      try{context=new AudioEngine()}catch{}
    }
    for(const item of [music,finale]){
      if(context){
        try{
          const gain=context.createGain()
          gain.gain.value=0
          context.createMediaElementSource(item.player).connect(gain).connect(context.destination)
          item.gain=gain
        }catch{}
      }
      if(!item.gain)item.player.volume=item.level
    }
    // 同一次阅读手势解锁另一条音轨，切章时无需等待用户再次点击。
    const other=ending?music:finale
    if(other.gain){
      const unlock=other.player.play()
      other.player.pause()
      unlock?.catch(()=>{})
    }
  }
  function fade(item,level,seconds){
    const param=item.gain?.gain
    if(!param)return
    const now=context.currentTime
    const value=param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(value,now)
    if(seconds)param.linearRampToValueAtTime(level,now+seconds)
    else param.setValueAtTime(level,now)
  }
  function silence(item,seconds=0){
    clearTimeout(item.timer)
    if(!seconds||!item.gain||context.state!=='running'||item.player.paused){
      item.player.pause()
      fade(item,0,0)
      return
    }
    fade(item,0,seconds)
    item.timer=setTimeout(()=>item.player.pause(),seconds*1000+20)
  }
  function stop(){
    generation++
    silence(music)
    silence(finale)
    pending=playing=false
    refresh()
  }
  async function sync(){
    if(!enabled||document.hidden){stop();return}
    const token=++generation
    const target=ending?finale:music, previous=ending?music:finale
    if(ending&&finished){
      silence(music,.8)
      pending=playing=false
      refresh()
      return
    }
    pending=true
    prepare()
    clearTimeout(target.timer)
    try{
      const resumed=context&&context.state!=='running'?context.resume():null
      // 等接替的音乐可听后再淡出上一首，快速来回滑动时取消过期切换。
      await Promise.all([resumed,target.player.play()])
      if(token!==generation)return
      silence(previous,1.1)
      fade(target,target.level,1.25)
      playing=true
    }catch{
      if(token!==generation)return
      silence(previous,.5)
      silence(target)
      playing=false
    }finally{
      if(token===generation){pending=false;refresh()}
    }
  }
  function enter(value){
    if(ending===value)return
    ending=value
    refresh()
    sync()
  }
  function toggle(){
    if(ending&&finished){
      // 只有明确点「重听尾声」才从头开始，滑出、切后台和暂停均保留读到的位置。
      finished=false
      title='12 月 31 日'
      finale.player.currentTime=0
      userPaused=false
    }else userPaused=playing
    enabled=!userPaused
    sync()
  }
  finale.player.addEventListener('timeupdate',()=>{
    const next=finale.player.currentTime>=titleAt?'愿与愁':'12 月 31 日'
    if(title!==next){title=next;refresh()}
  })
  finale.player.addEventListener('ended',()=>{
    finished=true
    if(ending){generation++;playing=pending=false;refresh()}
  })
  function prime(event){
    if(userPaused||playing||pending||(ending&&finished)||event.target.closest?.('.audio'))return
    if(event.type==='keydown'&&!['ArrowDown','PageDown','Enter',' '].includes(event.key))return
    enabled=true
    sync()
  }
  for(const event of ['click','touchend','keydown'])document.addEventListener(event,prime,{passive:true,capture:true})
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('pagehide',stop)
  window.addEventListener('pageshow',e=>{if(e.persisted&&!document.hidden)sync()})
  return {enter,toggle,refresh}
})()
