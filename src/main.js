import * as T from 'three'
import {Run,CHARGE,FLIGHT,STEP,areas,clamp,specials,DISTRICT} from './run.js'
import {doll} from './doll.js'
import {Stage} from './stage.js'
import {Highway} from './world.js'
import {crew} from './crew.js'
import {Radio} from './audio.js'
const $=id=>document.getElementById(id)
const text=(id,s)=>{const o=$(id);if(o.textContent!==String(s))o.textContent=s}
const save=(k,v)=>{try{localStorage.setItem('starwave-v1-'+k,String(v))}catch{}}
const read=k=>{try{return localStorage.getItem('starwave-v1-'+k)}catch{return null}}
const format=n=>n.toLocaleString('en-US')
const b=document.body
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const touch=matchMedia('(pointer:coarse)')
const radio=new Radio(read('sound')!=='off')
const sky=Array.from(document.querySelectorAll('.sky'))
const direct=new URLSearchParams(location.search).get('start')
let origin=clamp((direct?Number.parseInt(direct,10)-1:parseInt(read('origin'),10))||0,0,areas.length-1)
let pending=origin
const backs=new Map(),models=new Map()
let selected=clamp(parseInt(read('cast'))||0,0,4),best=Number(read('best'))||0
let renderer,stage,track,current,run,modal='',mode='home',w=1,h=1
let detail=1,slowFrames=0,fastFrames=0,dirty=true
let time=0,prev=0,acc=0,dead=0,toast=0,record=false,drag=null,alive=true,stamp=0
const putSky=i=>sky.forEach((el,n)=>el.style.opacity=i===n?'1':'0')
function highlightRoute(i){
  pending=i
  Array.from($('districts').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))
}
function routeMenu(){
  areas.forEach((name,i)=>{
    const btn=document.createElement('button')
    btn.type='button'
    btn.className='stationTile'
    btn.dataset.station=i+1
    btn.setAttribute('aria-label',name)
    btn.innerHTML='<span style="background-image:url(./assets/sky'+i+'.webp)"><em>0'+(i+1)+'</em></span><b>'+name+'</b><small>'+specials[i].name+'</small>'
    btn.onclick=()=>{highlightRoute(i);radio.fx('select')}
    $('districts').append(btn)
  })
  text('origin',areas[origin])
  putSky(origin)
  $('routes').onclick=()=>{highlightRoute(origin);openPanel('routes')}
}
function soundUI(){
  $('audio').querySelector('use').setAttribute('href',radio.enabled?'#sound':'#mute')
  $('audio').setAttribute('aria-label',radio.enabled?'关闭声音':'打开声音')
  $('audio').setAttribute('aria-pressed',String(radio.enabled))
}
function sound(){
  radio.toggle()
  save('sound',radio.enabled?'on':'off')
  soundUI()
}
function setMode(next){
  mode=next
  b.dataset.screen=next
  $('home').hidden=next!=='home'
  $('hud').hidden=next==='home'
  $('guide').hidden=next!=='home'
  $('hold').hidden=next==='home'||next==='over'
  if(next==='home'||next==='run')resize()
}
function fetchDoll(i){
  if(!backs.has(i))backs.set(i,doll(i).then(d=>{models.set(i,d);return d}).catch(e=>{backs.delete(i);throw e}))
  return backs.get(i)
}
function loading(v){
  $('start').disabled=v
  text('startText',v?'正在载入':'开始跑酷')
}
async function pick(i,quiet=false){
  if(mode!=='home')return
  const token=++stamp
  if(!quiet){radio.unlock();radio.fx('select')}
  selected=(i+5)%5
  save('cast',selected)
  const c=crew[selected]
  b.style.setProperty('--accent',c.tone)
  b.style.setProperty('--accent-dark',c.color)
  text('en',c.key);text('cn',c.cn)
  Array.from($('faces').children).forEach((el,k)=>el.setAttribute('aria-pressed',k===selected))
  if(!models.has(selected))loading(true)
  try{
    const d=await fetchDoll(selected)
    if(token!==stamp||mode!=='home')return
    current=d
    stage.show(d,selected)
    dirty=true
    loading(false)
  }catch(e){
    if(token!==stamp)return
    console.warn('Character unavailable',e)
    openPanel('asset')
  }
}
function setupCast(){
  crew.forEach((m,k)=>{
    const el=document.createElement('button')
    el.className='face'
    el.style.setProperty('--tint',m.tint)
    el.style.setProperty('--tone',m.tone)
    el.setAttribute('aria-label','选择'+m.cn+' '+m.key)
    const img=new Image()
    img.alt='';img.src='./assets/'+m.key+'.webp';img.draggable=false
    el.append(img)
    el.onclick=()=>pick(k)
    $('faces').append(el)
  })
}
function resize(){
  if(!renderer)return
  const rect=$('scene').getBoundingClientRect()
  w=Math.floor(rect.width)||1;h=Math.floor(rect.height)||1
  const cap=Math.max(.75,Math.sqrt(2320000/(w*h)))
  const ratio=Math.min(devicePixelRatio||1,1.8,cap)*(mode==='home'?1:detail)
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio)
  dirty=true
  renderer.setSize(w,h,false)
  if(mode==='home')stage?.layout(w,h,$('cast').getBoundingClientRect())
}
function showToast(s,seconds=1.32){
  text('cue',s);toast=seconds
}
function notify(event,o){
  if(['disc','over','fever','break','shield','magnet','star','step'].includes(event))track.spark(event,o,run)
  radio.fx(event,run.streak)
  if(event==='area'){
    showToast(areas[o]+'  ✦')
    putSky(o)
  }
  if(event==='feature'){
    const f=specials.find(v=>v.key===o.special)
    const note=f.action==='wall'?'留意黄线':f.action==='low'?'准备跳跃':'准备滑铲'
    showToast(f.name+' · '+note,1.04)
  }
  if(event==='warning'&&!run.boost)showToast('列车驶来 · '+['走左道','走中道','走右道'][o.route+1],1.63)
  if(event==='magnet')showToast('磁力吸附  +9s')
  if(event==='shield')showToast('护盾就绪')
  if(event==='break')showToast('护盾抵挡了一次撞击')
  if(event==='star')showToast('幸运星  +500')
  if(event==='fever'){b.classList.add('fever');showToast('星光冲刺  ×3',1.51)}
  if(event==='land')b.classList.remove('fever')
  if(event==='over'){
    radio.stop()
    record=run.score>best
    if(record){
      best=run.score
      save('best',best)
      text('best',format(best))
    }
    dead=0
    setMode('over')
  }
}
function hud(){
  text('score',format(run.score))
  text('distance',Math.floor(run.d)+' m')
  text('collected',run.discs)
  text('zoneName',areas[run.area])
  const toNext=Math.ceil(DISTRICT-run.d%DISTRICT)
  text('distanceNext',toNext<63?'→ '+areas[(run.area+1)%areas.length]+' '+toNext+' m':'剩 '+toNext+' m')
  $('zoneBar').style.transform='scaleX('+((run.d%DISTRICT)/DISTRICT).toFixed(3)+')'
  const fill=run.boost?run.boost/FLIGHT:run.charge/CHARGE
  $('bar').style.width=(fill*100).toFixed(1)+'%'
  text('powerLabel',run.boost?'冲刺 '+Math.ceil(run.boost)+'s':run.charge>=CHARGE?'登顶冲刺':'电台充能')
  $('magnet').hidden=!run.magnet
  $('shield').hidden=!run.shield
  $('streak').hidden=run.streak<6
  if(run.magnet)text('magnet','磁铁 '+Math.ceil(run.magnet)+'s')
  if(run.streak>=6)text('streak',run.streak+' 连击')
  let hint=''
  if(mode==='run'&&run.d<168){
    const row=run.rows.find(o=>o.d>run.d)
    const seconds=row?(row.d-run.d)/run.speed:Infinity
    if(row&&seconds<1.67){
      const hints=touch.matches?['↑  现在上滑','↓  现在下滑','←  左滑变道','双层坡道 · 沿星碟上行']:['↑  现在跳跃','↓  现在滑铲','←  向左变道','双层坡道 · 沿星碟上行']
      if(row.id===3||row.id===2&&run.lane!==-1)hint=hints[row.id]
      if(row.id<2&&run.lane===0){
        const cueAt=row.id===0?.59:.67-((row.feature?.span||.52)+.2)/run.speed
        hint=seconds<cueAt?hints[row.id]:row.id===0?(row.feature?.type==='low'?specials[row.area].name:'前方路栏')+' · 准备跳跃':(row.feature?.type==='gate'?specials[row.area].name:'前方闸门')+' · 准备滑铲'
        if(row.id===0&&!run.onGround||row.id===1&&run.slide>0)hint=''
      }
    }
  }
  if(mode==='run'&&!run.boost&&run.d>148){
    const upcoming=run.rows.find(row=>row.d>run.d)
    const feature=upcoming?.feature
    if(feature&&!feature.used&&Math.abs(run.x-feature.x)<1.14){
      const eta=(feature.d-run.d)/run.speed
      const f=specials[upcoming.area]
      if(f.action==='wall'&&eta<1.25)hint=upcoming.route>feature.lane?'→  向右变道':'←  向左变道'
      if(f.action==='low'&&eta<.57&&run.onGround)hint=touch.matches?'↑  现在上滑':'↑  现在跳跃'
      if(f.action==='gate'&&eta<.65-(feature.span+.2)/run.speed&&!run.slide)hint=touch.matches?'↓  现在下滑':'↓  现在滑铲'
    }
  }
  $('hint').classList.toggle('now',hint.includes('现在'))
  text('hint',run.charge>=CHARGE?'登顶后自动冲刺':hint)
}
function begin(){
  if(!current||$('start').disabled)return
  closePanel()
  track??=new Highway(motion.matches)
  track.reset()
  track.scene.add(current)
  setMode('run')
  run=new Run(Math.floor(Math.random()*0xffffffff),notify,origin)
  run.start()
  acc=0;dead=0;drag=null;prev=performance.now()
  slowFrames=fastFrames=0
  b.classList.remove('fever')
  putSky(origin)
  hud()
  showToast(areas[origin]+'  ✦',1.08)
  radio.play()
  radio.fx('play')
  document.activeElement?.blur()
}
function home(){
  closePanel()
  run=null
  b.classList.remove('fever')
  setMode('home')
  putSky(origin);radio.stop()
  pick(selected,true)
}
function pause(){
  if(mode!=='run')return
  run.pause()
  radio.stop()
  setMode('pause')
  openPanel('pause')
}
function resume(){
  if(mode!=='pause')return
  closePanel()
  run.resume()
  prev=performance.now()
  radio.play(false)
  setMode('run')
}
function openPanel(kind){
  modal=kind
  const [name,button,msg]={
    pause:['跑酷暂停','继续跑酷',areas[run?.area]+' · '+Math.floor(run?.d||0)+' m'],
    help:['怎么玩','知道了',''],
    routes:['选择起点','确定起点',''],
    over:['本次播送结束','再跑一次',''],
    asset:['角色载入失败','重新加载','检查网络后再试，也可以关闭弹窗换一位信使。'],
    gpu:['画面暂时不可用','重新加载','请用支持 WebGL 2 的浏览器打开游戏，并开启硬件加速。']
  }[kind]
  text('headline',name);text('primary',button)
  text('notice',msg);$('notice').hidden=!msg
  $('network').hidden=kind!=='routes'
  $('panel').classList.toggle('mapOpen',kind==='routes')
  $('manual').hidden=kind!=='help'
  $('result').hidden=kind!=='over'
  $('secondary').hidden=kind!=='pause'&&kind!=='over'
  $('dismiss').hidden=kind==='over'||kind==='gpu'
  $('veil').hidden=false
  $('panel').scrollTop=0
  drag=null
  $('home').inert=true
  $('utilities').inert=true
  if(kind==='over'){
    text('record',record?'刷新最高分！':'本局得分')
    text('finalScore',format(run.score))
    text('meters',Math.floor(run.d)+' m')
    text('discs',run.discs)
    text('combo',run.bestStreak)
    const f=specials.find(v=>v.key===run.cause)
    text('advice',f?'遇到'+f.name+'时，'+f.move+'。':{low:'碰到了路栏，试试在靠近橙色箭头时跳起。',gate:'遇到粉色下箭头时，向下滑过闸门。',wall:'红叉封住了前路，看准空隙左右变道。',deck:'从斜坡的蓝色坡脚跑上高台。',train:'列车会迎面驶来，看到警示灯后提前变道。'}[run.cause])
  }
  $('primary').focus({preventScroll:true})
}
function closePanel(){
  modal=''
  $('veil').hidden=true
  $('home').inert=false
  $('utilities').inert=false
  document.activeElement?.blur()
}
function confirm(){
  if(modal==='routes'){
    origin=pending
    save('origin',origin)
    putSky(origin)
    text('origin',areas[origin])
    if(direct)history.replaceState(null,'',location.pathname+'?v=5&start='+(origin+1))
    return closePanel()
  }
  if(modal==='help')return closePanel()
  if(modal==='pause')return resume()
  if(modal==='asset'){closePanel();return pick(selected)}
  if(modal==='gpu')return location.reload()
  if(modal==='over')return begin()
}
function cancel(){
  if(modal==='pause')return resume()
  if(modal==='over')return home()
  if(modal!=='gpu')closePanel()
}
function inputs(){
  $('prev').onclick=()=>pick(selected-1)
  $('next').onclick=()=>pick(selected+1)
  $('audio').onclick=sound
  $('hold').onclick=pause
  $('start').onclick=begin
  const showHelp=()=>{if(!modal&&mode==='home')openPanel('help')}
  $('guide').onclick=showHelp
  $('guide').onpointerup=e=>{
    if(e.pointerType==='touch'&&e.isPrimary){
      const box=e.currentTarget.getBoundingClientRect()
      if(e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom)showHelp()
    }
  }
  $('dismiss').onclick=cancel
  $('primary').onclick=confirm
  $('secondary').onclick=home
  $('veil').onpointerdown=e=>{if(e.target===$('veil')&&['help','routes'].includes(modal))closePanel()}
  const keyMap={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'slide',KeyA:'left',KeyD:'right',KeyW:'jump',KeyS:'slide',Space:'jump'}
  addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const key=e.code
    if(e.repeat){if(keyMap[key])e.preventDefault();return}
    if(key==='KeyM')return sound()
    if(modal){
      if(key==='Escape')cancel()
      if(key==='KeyP'&&modal==='pause')resume()
      if(key==='Space'){e.preventDefault();confirm()}
      return
    }
    if(key==='Enter'&&e.target.closest?.('button'))return
    if(!keyMap[key]&&!['Escape','Enter','KeyP'].includes(key))return
    e.preventDefault()
    if(mode==='run'){
      if(key==='Escape'||key==='KeyP')return pause()
      if(keyMap[key])run.act(keyMap[key])
    }else if(mode==='home'){
      if(keyMap[key]==='left')pick(selected-1)
      if(keyMap[key]==='right')pick(selected+1)
      if(key==='Enter'||key==='Space')begin()
    }
  })
  addEventListener('pointerdown',e=>{
    if(modal||e.target.closest('button')||!e.isPrimary||e.button!==0)return
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,mode}
  })
  const swipe=(e,up=false)=>{
    if(!drag||drag.id!==e.pointerId||modal||mode!==drag.mode)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.max(Math.abs(dx),Math.abs(dy))>clamp(Math.min(w,h)*.052,18,36)){
      const vertical=Math.abs(dx)<Math.abs(dy)
      if(mode==='home'&&!vertical)pick(selected+(dx>0?-1:1))
      if(mode==='run')run.act(vertical?dy>0?'slide':'jump':dx>0?'right':'left')
      drag=null
    }else if(up)drag=null
  }
  addEventListener('pointermove',e=>swipe(e))
  addEventListener('pointerup',e=>swipe(e,true))
  addEventListener('pointercancel',()=>drag=null)
  addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  addEventListener('blur',pause)
  addEventListener('resize',()=>{drag=null;resize()})
  addEventListener('contextmenu',e=>e.preventDefault())
  $('scene').addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    pause()
    alive=false
    openPanel('gpu')
  })
}
// A sustained drop in rate sheds GPU load. Restore detail after a longer stable interval.
function budget(dt){
  if(run.time<.5||dt<=0)return
  if(dt>.032){slowFrames+=1;fastFrames=0}
  else{slowFrames=Math.max(0,slowFrames-1);fastFrames=dt<.019?fastFrames+1:0}
  let next=detail
  if(slowFrames>=13)next=Math.max(.66,detail-.17)
  if(fastFrames>228)next=Math.min(1,detail+.17)
  if(next!==detail){detail=next;slowFrames=fastFrames=0;resize()}
}
function frame(now){
  if(!alive)return
  const dt=clamp((now-prev)/1000,0,.106)
  prev=now
  time+=dt
  if((document.hidden||modal||mode==='home'&&motion.matches)&&!dirty){requestAnimationFrame(frame);return}
  dirty=false
  if(mode==='home'){
    stage.draw(renderer,time,dt,motion.matches)
  }else{
    if(mode==='run'){
      budget(dt)
      acc+=dt
      while(acc>=STEP&&run.state==='run'){run.step();acc-=STEP}
      if((toast-=dt)<=0)text('cue','')
      radio.update(run.boost>0,run.area)
      hud()
    }
    if(mode==='over'){
      dead+=dt
      if(dead>.49&&!modal)openPanel('over')
    }
    track.draw(renderer,run,current,w/h,mode==='pause'||modal?0:dt)
  }
  requestAnimationFrame(frame)
}
async function init(){
  setupCast()
  routeMenu()
  inputs();soundUI();text('best',format(best))
  try{
    renderer=new T.WebGLRenderer({canvas:$('scene'),alpha:true,antialias:true,powerPreference:'high-performance'})
    stage=new Stage()
    resize()
    requestAnimationFrame(frame)
    await pick(selected,true)
    if(!navigator.connection?.saveData){
      for(const n of [1,2,3,4,0]){
        if(n!==selected)await fetchDoll(n).catch(()=>null)
      }
    }
  }catch(e){
    console.error(e)
    alive=false
    openPanel('gpu')
  }
}
init()
