import { clamp } from './physics'
import type { Hand } from './physics'
import type { createField } from './scene'

const started = performance.now()
const journey = document.querySelector<HTMLElement>('#journey')!
const stage = document.querySelector<HTMLElement>('#field')!
const playground = document.body.hasAttribute('data-playground')
const identity = document.querySelector<HTMLElement>('#identity')!
const technologyHeading = document.querySelector<HTMLElement>('#playground-title')
const scrollLink = document.querySelector<HTMLAnchorElement>('.scroll-link')
const canvas = document.querySelector<HTMLCanvasElement>('#world')!
const controls = document.querySelector<HTMLElement>('.interaction-controls')!
const inspector = document.querySelector<HTMLElement>('.inspector')!
const metrics = document.querySelector<HTMLOutputElement>('#metrics')!
const scrub = document.querySelector<HTMLInputElement>('#scrub')!
const reduce = document.querySelector<HTMLInputElement>('#reduce')!
const restart = document.querySelector<HTMLButtonElement>('#restart')!
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const compactHeight = matchMedia('(max-height: 510px)')
const url = new URLSearchParams(location.search)
const inspect = import.meta.env.DEV && url.get('inspect') === '1'
const pointer: Hand = {active:false,x:0,y:0,vx:0,vy:0,time:0,held:null}
const frames: {time:number; interval:number; cpu:number; rendered:boolean; progress:number}[] = []
let world: Awaited<ReturnType<typeof createField>> | undefined
let buttons: HTMLButtonElement[] = []
let target=0,progress=0,raf=0,prior=0,entranceStart=0,firstFrame=0,lastUpdate=0
let revision=0, captured=false, unavailable=false, priorTarget:number|undefined
let armed: {index:number; id:number; x:number; y:number}|undefined
const dragSamples:{time:number;x:number;y:number}[]=[]
let lastPhase=''
let createPromise: Promise<Awaited<ReturnType<typeof createField>>> | undefined
let bounds=stage.getBoundingClientRect()

function scrollRange(){return Math.max(1,document.documentElement.scrollHeight-innerHeight)}
function syncScroll(){ target=clamp(scrollY/scrollRange()) }
function jump(value:number){
  scrollTo({top:clamp(value)*scrollRange(),behavior:'instant'})
  syncScroll()
  progress=target
  if(inspect)scrub.value=String(Math.round(target*1000))
}

function draw(time:number,dt:number,step?:number){
  if(!world)return false
  const entrance=step??clamp((time-entranceStart)/1120)
  const rendered=world.render(progress,entrance,dt,pointer,time)
  if(playground){
    const phase=progress<.28?'identity':progress<.46?'gathering':progress<.78?'discovery':'playground'
    if(phase!==lastPhase){
      lastPhase=phase
      stage.dataset.phase=phase
      const away=phase==='discovery'||phase==='playground'
      if(away&&identity.contains(document.activeElement))technologyHeading?.focus({preventScroll:true})
      identity.inert=away
      if(scrollLink)scrollLink.firstChild!.textContent=away?'Explore technologies':'Scroll to unfold'
    }
  }
  if(rendered&&!firstFrame)firstFrame=performance.now()-started
  return rendered
}

function frame(time:number){
  raf=0
  if(journey.dataset.mode!=='live'||captured)return
  const interval=prior?time-prior:16.67
  prior=time
  const dt=Math.min(.06,interval/1000)
  progress=target+(progress-target)*Math.exp(-dt*18)
  if(Math.abs(progress-target)<.00007)progress=target
  const before=performance.now()
  const rendered=draw(time,dt)
  if(inspect&&world){
    const cpu=performance.now()-before
    frames.push({time,interval,cpu,rendered,progress})
    if(frames.length>4500) frames.splice(0,600)
    if(time-lastUpdate>240){
      lastUpdate=time
      scrub.value=String(Math.round(target*1000))
      metrics.textContent=`${(progress*100).toFixed(1)}% · ${interval.toFixed(1)} ms frame\n${cpu.toFixed(2)} ms CPU · DPR ${world.density.toFixed(2)}\n${world.contacts} contacts · ${world.gpu.length} GPU samples`
    }
  }
  raf=requestAnimationFrame(frame)
}
function startLoop(){if(!raf&&!captured)raf=requestAnimationFrame(frame)}

function fallback(reason:string){
  revision++
  cancelAnimationFrame(raf)
  raf=0
  if(journey.dataset.mode==='live')priorTarget=target
  journey.dataset.mode='still'
  journey.dataset.reason=reason
  stage.removeAttribute('data-settled')
  stage.style.removeProperty('--unfold')
  stage.style.removeProperty('--departure')
  stage.style.removeProperty('--discovered')
  identity.inert=false
  lastPhase=''
  controls.inert=true
  pointer.active=false
  pointer.held=null
  if(inspect)metrics.textContent=`Still field · ${reason}`
}

async function getWorld(){
  const {createField,objects}=await import('./scene')
  const technologies=playground?(await import('../curiosity-in-motion/technologies')).technologies:[]
  buttons=[...objects,...technologies].map((entry,i)=>{
    const {label}=entry
    const button=document.createElement('button')
    button.type='button'
    button.setAttribute('aria-label','id' in entry?`Nudge ${label}, ${entry.level}`:`Nudge ${label}`)
    button.dataset.piece=String(i)
    if('id' in entry){
      button.dataset.technology=entry.id
      const name=document.createElement('span')
      name.className='technology-label'
      name.textContent=label
      name.setAttribute('aria-hidden','true')
      button.append(name)
      button.hidden=true
    }
    button.addEventListener('click',event=>{
      if(event.detail===0)world?.nudge(i,i%2?.88:-.88)
    })
    controls.append(button)
    return button
  })
  return createField(canvas,stage,buttons,inspect&&url.get('gpu')==='1',playground)
}

async function activate(){
  if(unavailable||motion.matches||compactHeight.matches||(inspect&&reduce.checked)){
    fallback(unavailable?'WebGL unavailable':compactHeight.matches?'Short viewport':'Reduced motion')
    return
  }
  const version=++revision
  try {
    if(!world){
      createPromise??=getWorld()
      world=await createPromise
    }
    if(version!==revision)return
    journey.dataset.mode='live'
    delete journey.dataset.reason
    controls.inert=false
    bounds=stage.getBoundingClientRect()
    world.resize()
    if(priorTarget!==undefined){jump(priorTarget);priorTarget=undefined}
    else if(location.hash==='#unfold')jump(1)
    else {syncScroll();progress=target}
    entranceStart=performance.now()-(progress>.1?1300:0)
    prior=0
    draw(performance.now(),0)
    startLoop()
  }catch(error){
    unavailable=true
    fallback('WebGL unavailable')
    if(import.meta.env.DEV)console.info('Curiosity Field switched to the still layout.',error)
  }
}

function point(event:PointerEvent){
  const x=(event.clientX-bounds.left)/bounds.width*2-1
  const y=1-(event.clientY-bounds.top)/bounds.height*2
  const elapsed=Math.max(.018,(event.timeStamp-pointer.time)/1000)
  pointer.vx=clamp((x-pointer.x)/elapsed,-8,8)
  pointer.vy=clamp((y-pointer.y)/elapsed,-8,8)
  pointer.x=x;pointer.y=y;pointer.time=event.timeStamp
  pointer.active=Math.abs(x)<1.15&&Math.abs(y)<1.15
  if(playground&&armed?.id===event.pointerId){
    dragSamples.push({time:event.timeStamp,x,y})
    while(dragSamples.length>1&&dragSamples[0].time<event.timeStamp-85)dragSamples.shift()
  }
}

stage.addEventListener('pointerdown',event=>{
  if(!world||journey.dataset.mode!=='live'||event.button!==0)return
  const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('button[data-piece]'):null
  if(!button)return
  const index=Number(button.dataset.piece)
  point(event)
  if(event.pointerType==='touch'&&!playground){
    world.nudge(index,pointer.x<0?-.72:.72)
    return
  }
  armed={index,id:event.pointerId,x:event.clientX,y:event.clientY}
  if(playground){
    dragSamples.length=0
    dragSamples.push({time:event.timeStamp,x:pointer.x,y:pointer.y})
    world.grab(index,pointer.x,pointer.y)
  }
  button.setPointerCapture(event.pointerId)
},{passive:true})
window.addEventListener('pointermove',event=>{
  if(journey.dataset.mode!=='live'||(event.pointerType==='touch'&&!event.buttons))return
  if(event.target instanceof Element&&event.target.closest('a,.inspector')&&!armed){
    pointer.active=false
    return
  }
  point(event)
  if(armed&&armed.id===event.pointerId&&Math.hypot(event.clientX-armed.x,event.clientY-armed.y)>7){
    pointer.held=armed.index
    stage.setAttribute('data-dragging','')
  }
},{passive:true})
function release(event:PointerEvent){
  if(armed?.id===event.pointerId){
    if(pointer.held===null)world?.nudge(armed.index,pointer.x<0?-.55:.55)
    else if(playground){
      point(event)
      const first=dragSamples[0], last=dragSamples.at(-1)
      const seconds=first&&last?(last.time-first.time)/1000:0
      const release=event.type!=='pointercancel'&&first&&last&&seconds>=.012
      world?.release(armed.index,release?(last.x-first.x)/seconds:0,release?(last.y-first.y)/seconds:0)
      dragSamples.length=0
    }
    pointer.held=null
    armed=undefined
    stage.removeAttribute('data-dragging')
  }
  if(event.pointerType==='touch'||event.type==='pointercancel')pointer.active=false
}
window.addEventListener('pointerup',release,{passive:true})
window.addEventListener('pointercancel',release,{passive:true})
document.addEventListener('pointerleave',()=>{if(!armed)pointer.active=false})
window.addEventListener('blur',()=>{pointer.active=false;pointer.held=null;armed=undefined;stage.removeAttribute('data-dragging')})
window.addEventListener('scroll',()=>{if(journey.dataset.mode==='live')syncScroll()},{passive:true})
window.addEventListener('resize',()=>{
  if(journey.dataset.mode!=='live')return
  const remembered=target
  bounds=stage.getBoundingClientRect()
  world?.resize()
  jump(remembered)
},{passive:true})
document.addEventListener('click',event=>{
  if(journey.dataset.mode!=='live'||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  const link=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a'):null
  if(link?.getAttribute('href')==='#unfold'||link?.getAttribute('href')==='#start'){
    event.preventDefault()
    const value=link.hash==='#unfold'?1:0
    history.replaceState(null,'',link.hash)
    jump(value)
    if(playground&&value===1){
      draw(performance.now(),0)
      technologyHeading?.focus({preventScroll:true})
    }else document.querySelector<HTMLElement>('#name')?.focus({preventScroll:true})
  }
})
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault()
  unavailable=true
  world?.dispose();world=undefined
  fallback('WebGL unavailable')
})
motion.addEventListener('change',activate)
compactHeight.addEventListener('change',activate)

if(inspect){
  inspector.hidden=false
  scrub.addEventListener('input',()=>jump(Number(scrub.value)/1000))
  reduce.addEventListener('change',activate)
  restart.addEventListener('click',()=>{captured=false;jump(0);entranceStart=performance.now();world?.reset();startLoop()})
  Object.assign(window,{
    fieldDiagnostics:()=>({
      mode:journey.dataset.mode,progress,target,firstFrameMs:firstFrame,adapter:world?.adapter,density:world?.density,startup:world?.startup,
      frames:[...frames],inputLatencyMs:[...(world?.inputLatency??[])],gpuMs:[...(world?.gpu??[])],contacts:world?.contacts,penetration:world?.penetration,positions:world?.positions,offsets:world?.offsets,
    }),
    fieldCapture:(value:number,entrance=1)=>{
      captured=true
      cancelAnimationFrame(raf);raf=0
      pointer.active=false
      target=progress=clamp(value)
      world?.reset()
      draw(performance.now(),1/60,entrance)
    },
  })
}
void activate()
