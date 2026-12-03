import * as THREE from 'three'
import { createEntranceParticles } from '../src/entranceParticles'
import { ease, mix } from '../src/path'
import { createSculpture, exhibitBox, phase, projection } from './sculpture'

export const stops = {intro:0, journey:.302, approach:.442, clipme:.658, skills:.827, contact:.973} as const
type Stop = keyof typeof stops

export function initialize(stage: HTMLElement, track: HTMLElement, canvas: HTMLCanvasElement, stopEntrance: HTMLButtonElement) {
  const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.setClearColor(0x08080d,0)
  const scene = new THREE.Scene()
  const camera = projection()
  const asset = createSculpture()
  const particles = createEntranceParticles()
  scene.add(...asset.surfaces.map(surface=>surface.mesh),particles.object)
  camera.position.z=asset.cameraZ
  camera.updateMatrixWorld()
  const tokens = Array.from(stage.querySelectorAll<HTMLElement>('.rp-token'))
  const panels = Array.from(stage.querySelectorAll<HTMLElement>('[data-panel]'))
  const intro = document.querySelector<HTMLElement>('.rp-intro')!
  const projected = new THREE.Vector3()
  let width = 0
  let height = 0
  let frame = 0
  let last = -1
  let start: number | undefined
  let alive = true
  let prepared = false
  let done = Boolean(location.hash)
  const key = 'refPortfolioY'
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const watchdog = window.setTimeout(() => { if(!prepared)fail() },14000)

  function set(name:string,value:number) { stage.style.setProperty('--'+name,String(value)) }
  function progress() { return THREE.MathUtils.clamp(scrollY/Math.max(1,track.offsetHeight-height),0,1) }

  function applyProgress(value:number) {
    const {skills,sweep,closing} = phase(value)
    const current = value < .142 ? 'intro' : value < .342 ? 'journey' : value < .51 ? 'approach'
      : value < .708 ? 'clipme' : value < .882 ? 'skills' : 'contact'
    stage.dataset.active = current
    panels.forEach(panel=> { panel.inert=panel.dataset.panel!==current })
    set('hero',1-ease(.107,.145,value))
    set('journey',ease(.140,.195,value)*(1-ease(.318,.350,value)))
    set('first',ease(.167,.222,value))
    set('next',ease(.222,.285,value))
    set('approach',ease(.337,.378,value)*(1-ease(.483,.521,value)))
    for(let i=0;i<3;i++) set('step-'+i,ease(.353+i*.022,.402+i*.018,value))
    set('project',ease(.504,.546,value)*(1-ease(.683,.719,value)))
    set('sweep',sweep)
    set('technology',ease(.706,.755,value)*(1-ease(.860,.884,value)))
    set('contact',ease(.878,.932,value))
    const bounds=stage.getBoundingClientRect()
    const boxes=value>=.7 && value<.885 ? tokens.map(el=>el.parentElement!.getBoundingClientRect()) : []
    boxes.forEach((box,i) => {
      const token=tokens[i]
      const group=Number(token.dataset.group)
      const order=Number(token.dataset.order)
      const delay=order*.012+group*.035
      const progress=ease(.09+delay,.75+delay,skills)
      const settle=ease(.25+delay,.75+delay,skills)*(1-ease(0,.21,closing))
      asset.locate(group,mix(.36,.16+(.147*order)% .69,progress),projected).project(camera)
      const orbit=Math.sin(progress*Math.PI)
      const x=bounds.left+(projected.x+1)*width/2-box.left+Math.cos(i*2.17)*orbit*45
      const y=bounds.top+(1-projected.y)*height/2-box.top+Math.sin(i*2.17)*orbit*29
      token.style.setProperty('--tx',mix(x,0,settle)+'px')
      token.style.setProperty('--ty',mix(y,0,settle)+'px')
      token.style.setProperty('--visible',String(ease(.02+delay,.20+delay,skills)))
      token.style.setProperty('--label',String(settle))
    })
  }

  function tick(now:number) {
    frame=0
    if(!alive || !prepared) return
    const begin=performance.now()
    const value=progress()
    if(done){
      if(value===last) return
      last=value
      const timing=phase(value)
      const shoulder=Math.sin(Math.PI*timing.journey)+Math.sin(Math.PI*timing.approach)+Math.sin(Math.PI*timing.closing)
      camera.position.set(.12*shoulder, .06*shoulder, asset.cameraZ-.37*shoulder)
      camera.updateMatrixWorld()
      asset.update(value,width,height)
      asset.material.uniforms.formation.value=1
      particles.object.visible=false
      applyProgress(value)
    } else {
      start ??= now
      const time=Math.min(1,(now-start)/4800)
      asset.update(0,width,height,time)
      asset.material.uniforms.formation.value=ease(.62,.98,time)
      particles.update(time,renderer.getPixelRatio())
      intro.style.opacity=String(ease(.74,.96,time))
      if(time===1) finish()
      else request()
    }
    renderer.render(scene,camera)
    stage.dataset.submitMs=(performance.now()-begin).toFixed(2)
  }

  function request() {
    if(!frame && alive) frame=requestAnimationFrame(tick)
  }

  function finish() {
    done=true
    intro.style.removeProperty('opacity')
    stage.removeAttribute('data-entering')
    if(prepared) stage.dataset.ready=''
    stopEntrance.hidden=true
    request()
  }

  function resize() {
    const changed=width!==stage.clientWidth||height!==stage.clientHeight
    if(!changed)return
    width=stage.clientWidth
    height=stage.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.55))
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    const box=exhibitBox(width,height)
    stage.style.setProperty('--ex-width',box.w+'px')
    stage.style.setProperty('--ex-left',box.left+'px')
    stage.style.setProperty('--ex-top',box.top+'px')
    last=-1
    if(start!==undefined&&!done)finish()
    request()
  }

  function navigate() {
    const id=location.hash.replace(/^#rp-/,'') as Stop
    if(!Object.hasOwn(stops,id))return
    scrollTo({top:stops[id]*(track.offsetHeight-height),behavior:'instant'})
    finish()
    request()
  }

  function save() {
    history.replaceState({...history.state,[key]:progress()},'')
  }

  function fail(event?:Event) {
    event?.preventDefault()
    cleanup()
    stage.dataset.static=''
    const id=location.hash.slice(1)
    document.getElementById(id)?.scrollIntoView()
  }

  function cleanup() {
    if(!alive)return
    alive=false
    clearTimeout(watchdog)
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('scroll',request)
    window.removeEventListener('scrollend',save)
    window.removeEventListener('pagehide',save)
    window.removeEventListener('hashchange',navigate)
    canvas.removeEventListener('webglcontextlost',fail)
    stopEntrance.removeEventListener('click',finish)
    panels.forEach(panel=> { panel.inert=false })
    stopEntrance.hidden=true
    intro.style.removeProperty('opacity')
    stage.removeAttribute('data-entering')
    stage.removeAttribute('data-animated')
    stage.removeAttribute('data-ready')
    delete track.dataset.animated
    asset.dispose()
    particles.dispose()
    renderer.dispose()
  }

  const observer=new ResizeObserver(resize)
  stage.dataset.animated=''
  track.dataset.animated=''
  stage.dataset.active='intro'
  panels.forEach(panel=> {panel.inert=panel.dataset.panel!=='intro'})
  stopEntrance.hidden=done
  resize()
  observer.observe(stage)
  window.addEventListener('scroll',request,{passive:true})
  window.addEventListener('scrollend',save)
  window.addEventListener('pagehide',save)
  window.addEventListener('hashchange',navigate)
  canvas.addEventListener('webglcontextlost',fail)
  stopEntrance.addEventListener('click',finish)
  if(location.hash)navigate()
  else if(navigation?.type==='back_forward' && history.state?.[key]>0) {
    scrollTo({top:history.state[key]*(track.offsetHeight-height),behavior:'instant'})
    finish()
  }
  void Promise.all([document.fonts.load('800 110px "Manrope Variable"'),document.fonts.ready]).then(async()=>{
    if(!alive)return
    asset.update(progress(),width,height)
    if(!done){
      intro.style.opacity='0'
      particles.initialize(stage,camera,[asset.surfaces[0].geometry,asset.surfaces[1].geometry])
      particles.update(0,renderer.getPixelRatio())
    }
    await renderer.compileAsync(scene,camera)
    if(!alive)return
    renderer.render(scene,camera)
    clearTimeout(watchdog)
    prepared=true
    if(done) finish()
    else stage.dataset.entering=''
    request()
  }).catch(()=>{if(alive)fail()})
  return cleanup
}
