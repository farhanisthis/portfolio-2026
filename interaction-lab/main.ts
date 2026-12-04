import { clamp, ease } from './physics'
import type { Hand } from './physics'
import type { createField } from './scene'
import { clipmeEnd, clipmeTech, collegeEnd, collegeProgress, fieldVisibility, finaleProgress, playgroundEnd, playgroundProgress, projectProgress, projectTitle, usesClipMeTechnology } from '../curiosity-in-motion/timeline'
import { collegeBranchPose, collegeCategories, collegeRepository, collegeRevision } from '../curiosity-in-motion/college-layout'
import { toolEvidence } from '../curiosity-in-motion/capabilities'

const started = performance.now()
const journey = document.querySelector<HTMLElement>('#journey')!
const stage = document.querySelector<HTMLElement>('#field')!
const playground = document.body.hasAttribute('data-playground')
const identity = document.querySelector<HTMLElement>('#identity')!
const technologyHeading = document.querySelector<HTMLElement>('#playground-title')
const technologyIndex = document.querySelector<HTMLDetailsElement>('.technology-index')
const exhibit = document.querySelector<HTMLElement>('#clipme')
const exhibitHeading = document.querySelector<HTMLElement>('#clipme-title')
const actions = document.querySelector<HTMLElement>('.project-actions')
const replayButton = document.querySelector<HTMLButtonElement>('.project-replay')
const deviceReplay = document.querySelector<HTMLButtonElement>('.device-replay')
const relationship = document.querySelector<HTMLElement>('.project-relationship')
const status = document.querySelector<HTMLElement>('.project-status')
const collegeExhibit = document.querySelector<HTMLElement>('#smartcollege')
const collegeHeading = document.querySelector<HTMLElement>('#college-title')
const collegeActions = collegeExhibit?.querySelector<HTMLElement>('.college-actions')
const collegeBranches = collegeExhibit?.querySelector<HTMLElement>('.college-branches')
const collegeBranchButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-college-branch]')]
const closing = document.querySelector<HTMLElement>('.recruiter-close')
const workNavigator = document.querySelector<HTMLDetailsElement>('.work-navigator')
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
let replayAnnouncement=0
let lastContentProgress=-1, lastContentWidth=-1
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
  const visibility=playground?fieldVisibility(progress):1
  const hidden=visibility===0
  const leavingFocusedField=playground&&hidden&&!controls.inert&&controls.contains(document.activeElement)
  if(playground){
    if(hidden&&!controls.inert){
      armed=undefined
      pointer.active=false
      pointer.held=null
      stage.removeAttribute('data-dragging')
      world.reset()
    }
    controls.inert=hidden
  }
  const rendered=world.render(progress,entrance,dt,pointer,time)
  if(playground&&(rendered||progress!==lastContentProgress||bounds.width!==lastContentWidth)){
    lastContentProgress=progress
    lastContentWidth=bounds.width
    const skill=playgroundProgress(progress), project=projectProgress(progress), college=collegeProgress(progress), finale=finaleProgress(progress)
    const phase=finale>.33?'finale':college>.22?'college':project>0?'project':skill<.28?'identity':skill<.48?'gathering':skill<.86?'discovery':'playground'
    if(phase!==lastPhase){
      lastPhase=phase
      stage.dataset.phase=phase
      if(technologyIndex){
        if(phase!=='playground')technologyIndex.open=false
        technologyIndex.hidden=phase!=='playground'
      }
      if(scrollLink){
        scrollLink.href=phase==='college'?'#profile':phase==='project'?'#smartcollege':phase==='playground'?'#clipme':'#unfold'
        scrollLink.firstChild!.textContent=phase==='college'?'Profile and independent work':phase==='project'?'Continue to SmartCollege':phase==='playground'?'See what I built':phase==='discovery'?'Explore technologies':'Scroll to unfold'
      }
    }
    const away=skill>=.70
    if(away&&!identity.inert&&identity.contains(document.activeElement)){
      (phase==='project'?exhibitHeading:technologyHeading)?.focus({preventScroll:true})
    }
    identity.inert=away
    const departing=1-ease(college/.245)
    stage.style.setProperty('--project-title',String(projectTitle(project)*departing))
    stage.style.setProperty('--project-detail',String(ease((project-.20)/.20)))
    stage.style.setProperty('--device-labels',String(ease((project-.33)/.19)*departing))
    stage.style.setProperty('--clipme-departure',String(1-departing))
    const leavingCollege=1-ease(finale/.39)
    stage.style.setProperty('--college-title',String(ease((college-.175)/.23)*leavingCollege))
    stage.style.setProperty('--college-join',String(ease((college-.50)/.35)*leavingCollege))
    stage.style.setProperty('--college-branches',String(ease((college-.25)/.28)*leavingCollege))
    stage.style.setProperty('--finale-open',String(ease((finale-.28)/.62)))
    stage.toggleAttribute('data-project-arrived',project>=.87&&college<.12)
    stage.toggleAttribute('data-college-ready',college>=.88)
    stage.toggleAttribute('data-next-project',project>=.94&&college<.11)
    if(exhibit)exhibit.inert=project<.12||college>=.14
    if(leavingFocusedField)workNavigator?.querySelector('summary')?.focus({preventScroll:true})
    if(actions)actions.hidden=project<.87||college>=.14
    if(collegeExhibit)collegeExhibit.inert=college<.26||finale>.12
    if(collegeActions)collegeActions.hidden=college<.88||finale>.12
    if(collegeBranches)collegeBranches.inert=college<.71||finale>.12
    if(closing)closing.inert=finale<.59
    if(college>.22){
      collegeBranchButtons.forEach((button,index)=>{
        const [x,y]=collegeBranchPose(index,bounds.width<=680,college)
        button.style.setProperty('--branch-x',`${x*100}%`)
        button.style.setProperty('--branch-y',`${y*100}%`)
      })
    }
    const canReplay=project>=.94&&college<.11&&stage.hasAttribute('data-clipme-3d')
    if(replayButton)replayButton.hidden=!canReplay
    if(deviceReplay)deviceReplay.hidden=!canReplay
    if(project<.87||college>=.14){
      const overview=exhibit?.querySelector<HTMLDetailsElement>('details')
      if(overview)overview.open=false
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
  if(exhibit)exhibit.inert=false
  if(collegeExhibit)collegeExhibit.inert=false
  if(collegeActions)collegeActions.hidden=false
  if(collegeBranches)collegeBranches.inert=false
  if(closing)closing.inert=false
  if(actions)actions.hidden=false
  if(technologyIndex)technologyIndex.hidden=true
  if(replayButton)replayButton.hidden=true
  if(deviceReplay)deviceReplay.hidden=true
  window.clearTimeout(replayAnnouncement)
  lastPhase=''
  lastContentProgress=-1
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
    button.setAttribute('aria-label',`Nudge ${label}`)
    button.dataset.piece=String(i)
    if('id' in entry){
      button.dataset.technology=entry.id
      const name=document.createElement('span')
      name.className='technology-label'
      name.textContent=label
      name.id=`tool-evidence-${entry.id}`
      const detail=document.createElement('small')
      detail.textContent=toolEvidence[entry.id]
      name.append(detail)
      button.setAttribute('aria-describedby',name.id)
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
    else if(playground&&location.hash==='#clipme')jump(clipmeEnd)
    else if(playground&&location.hash==='#smartcollege')jump(collegeEnd)
    else if(playground&&(location.hash==='#independent'||location.hash==='#profile'))jump(1)
    else if(location.hash==='#unfold'||(playground&&location.hash==='#capabilities'))jump(playground?playgroundEnd:1)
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
  const hash=link?.getAttribute('href')
  if(hash==='#unfold'||hash==='#start'||(playground&&(hash==='#capabilities'||hash==='#clipme'||hash==='#smartcollege'||hash==='#independent'||hash==='#profile'))){
    event.preventDefault()
    history.replaceState(null,'',hash)
    const id=link?.dataset.association
    if(relationship&&hash==='#clipme'){
      if(id&&usesClipMeTechnology(id)){
        stage.dataset.selectedTech=id
        relationship.textContent=clipmeTech[id]
        relationship.hidden=false
      }else{
        delete stage.dataset.selectedTech
        relationship.hidden=true
      }
    }
    navigate(hash)
    if(workNavigator)workNavigator.open=false
  }
})
function navigate(hash:string){
  if(hash==='#clipme'&&playground)jump(clipmeEnd)
  else if(hash==='#smartcollege'&&playground)jump(collegeEnd)
  else if((hash==='#independent'||hash==='#profile')&&playground)jump(1)
  else if(hash==='#unfold'||(hash==='#capabilities'&&playground))jump(playground?playgroundEnd:1)
  else if(hash==='#start')jump(0)
  else return
  draw(performance.now(),0)
  const heading=hash==='#clipme'?exhibitHeading:hash==='#smartcollege'?collegeHeading:hash==='#independent'?document.querySelector<HTMLElement>('#independent-title'):hash==='#profile'?document.querySelector<HTMLElement>('#profile-title'):(hash==='#unfold'||hash==='#capabilities')&&playground?technologyHeading:identity.querySelector('h1')
  heading?.focus({preventScroll:true})
}
if(playground){
  const lanes=[...document.querySelectorAll<HTMLButtonElement>('[data-tool-lane]')]
  lanes.forEach(button=>button.addEventListener('click',()=>{
    const lane=button.dataset.toolLane
    if(stage.dataset.toolLane===lane)delete stage.dataset.toolLane
    else stage.dataset.toolLane=lane
    lanes.forEach(entry=>entry.setAttribute('aria-pressed',String(entry.dataset.toolLane===stage.dataset.toolLane)))
    world?.refresh()
  }))
  window.addEventListener('hashchange',()=>{if(journey.dataset.mode==='live')navigate(location.hash)})
  const replayTransfer=()=>{
    if(!world||projectProgress(progress)<.94)return
    world.replay(performance.now())
    window.clearTimeout(replayAnnouncement)
    if(status)status.textContent='Clipboard transfer illustration playing.'
    replayAnnouncement=window.setTimeout(()=>{
      if(status&&projectProgress(progress)>=.94)status.textContent='The clipboard reached the destination. The ClipMe interface is visible.'
    },1690)
  }
  replayButton?.addEventListener('click',replayTransfer)
  deviceReplay?.addEventListener('click',replayTransfer)
  const evidence=collegeExhibit?.querySelector('.college-evidence')
  const screenshot=collegeExhibit?.querySelector<HTMLImageElement>('.college-interface img')
  const caption=collegeExhibit?.querySelector('.college-interface figcaption')
  const fullSize=collegeExhibit?.querySelector<HTMLAnchorElement>('.college-fullsize')
  if(evidence&&screenshot&&caption&&fullSize){
    const heading=evidence.querySelector('h3')!
    const body=evidence.querySelector('p')!
    const link=evidence.querySelector('a')!
    const initialHeading=heading.textContent, initialBody=body.textContent
    const initialCaption=caption.textContent
    const show=(selection:number)=>{
        const category=collegeCategories[selection]
        if(category)stage.dataset.collegeSelection=String(selection)
        else delete stage.dataset.collegeSelection
        collegeBranchButtons.forEach((entry,i)=>entry.setAttribute('aria-pressed',String(i===selection)))
        heading.textContent=category?.title??initialHeading
        body.textContent=category?.detail??initialBody
        caption.textContent=category?.caption??initialCaption
        const asset=`/projects/smartcollege-${category?.id??'dashboard'}.webp`
        screenshot.src=asset
        screenshot.alt=category?category.caption:'SmartCollege student dashboard with synthetic course updates'
        fullSize.href=asset
        if(category)link.href=`${collegeRepository}/blob/${collegeRevision}/${category.file}`
        link.hidden=!category
        world?.refresh()
    }
    collegeBranchButtons.forEach((button,index)=>{
      button.addEventListener('click',()=>show(stage.dataset.collegeSelection===String(index)?-1:index))
    })
    collegeExhibit?.querySelector('.college-dashboard')?.addEventListener('click',()=>show(-1))
  }
}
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
      frames:[...frames],inputLatencyMs:[...(world?.inputLatency??[])],gpuMs:[...(world?.gpu??[])],contacts:world?.contacts,penetration:world?.penetration,positions:world?.positions,offsets:world?.offsets,visibleForms:world?.visibleForms,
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
