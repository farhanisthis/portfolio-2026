import '@fontsource-variable/manrope'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import '../sculpture-review/style.css'
import './style.css'

const names = {a:'Spur', b:'Fold', c:'Interlock'} as const
const views = { front:[0,0], side:[90,0], rear:[180,0], quarter:[32,16], under:[-24,-52] } as const
type Concept = keyof typeof names
type View = keyof typeof views
const params = new URLSearchParams(location.search)
const canvas = document.querySelector<HTMLCanvasElement>('#sculpture')!
const heading = document.querySelector<HTMLElement>('#name')!
const caption = document.querySelector<HTMLElement>('#pose')!
const failure = document.querySelector<HTMLElement>('#failure')!
const turntable = document.querySelector<HTMLButtonElement>('#turntable')!
const sliders = Object.fromEntries(['horizontal','vertical','rotation','bend','stretch'].map(id=>
  [id,document.querySelector<HTMLInputElement>('#'+id)!]))
document.body.classList.toggle('capture',params.has('capture'))

function requested<T extends Record<string, unknown>>(options:T,name:string,fallback:keyof T) {
  const value=params.get(name)
  return value&&Object.hasOwn(options,value) ? value as keyof T : fallback
}

function studio(renderer:THREE.WebGLRenderer, diagnostic=false) {
  const room = new THREE.Scene()
  room.background = new THREE.Color(diagnostic?'#404047':'#0b0912')
  const sources = [
    {position:[-3.8,3.3,4.2], size:[3.7,2.30], color:'#a68fff', power:5.7},
    {position:[3.9,.92,2.45], size:[.72,4.9], color:'#ff77c9', power:5.1},
    {position:[.7,-3.7,2.4], size:[2.25,.88], color:'#ffb080', power:3.6},
    {position:[-.58,4.3,2.25], size:[2.8,.20], color:'#f2f2ff', power:5.4},
    {position:[-3.1,1.06,-3.7], size:[.82,4.15], color:'#8095ff', power:4.55},
    {position:[3.1,-.52,-3.0], size:[1.8,2.65], color:'#b69eea', power:1.7},
  ]
  for(const {position,size,color,power} of sources){
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(size[0],size[1]),new THREE.MeshBasicMaterial({
      color:new THREE.Color(diagnostic?'#fbf8f2':color).multiplyScalar(diagnostic ? power*.43 : power),
      side:THREE.DoubleSide,
    }))
    panel.position.set(position[0],position[1],position[2])
    panel.lookAt(0,0,0)
    room.add(panel)
  }
  const generator=new THREE.PMREMGenerator(renderer)
  const map=generator.fromScene(room,.022,.1,20)
  for(const node of room.children){
    if(node instanceof THREE.Mesh){node.geometry.dispose();node.material.dispose()}
  }
  generator.dispose()
  return map
}

function backdrop(){
  const surface=document.createElement('canvas')
  surface.width=512
  surface.height=384
  const p=surface.getContext('2d')!
  const shade=p.createRadialGradient(275,170,16,254,196,285)
  shade.addColorStop(0,'#3d354b')
  shade.addColorStop(.53,'#231f31')
  shade.addColorStop(1,'#111019')
  p.fillStyle=shade
  p.fillRect(0,0,surface.width,surface.height)
  const map=new THREE.CanvasTexture(surface)
  map.colorSpace=THREE.SRGBColorSpace
  return map
}

async function review(){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.13
  renderer.transmissionResolutionScale=.70
  const scene=new THREE.Scene()
  const camera=new THREE.PerspectiveCamera(39,1,.08,40)
  const turn=new THREE.Group()
  scene.add(turn)
  const opticalStudio=studio(renderer)
  const clayStudio=studio(renderer,true)
  const dark=backdrop()
  const neutral=new THREE.Color('#27262e')
  const materials={
    optical:new THREE.MeshPhysicalMaterial({
      color:'#a5a5c4', roughness:.145, metalness:.49, ior:1.49,
      transmission:.23, thickness:.54, attenuationDistance:2.9, attenuationColor:'#9e9bcc',
      clearcoat:.58, clearcoatRoughness:.125, iridescence:.48, iridescenceIOR:1.41,
      iridescenceThicknessMinimum:194, iridescenceThicknessMaximum:390, envMapIntensity:1.29,
    }),
    clay:new THREE.MeshStandardMaterial({color:'#c5bdb4', roughness:.53, envMapIntensity:.69}),
    wire:new THREE.MeshBasicMaterial({color:'#d1c1fa',wireframe:true}),
    normals:new THREE.MeshNormalMaterial(),
  }
  const loader=new GLTFLoader()
  const resources=new Map<Concept, THREE.Group>()
  let id=requested(names,'concept','a')
  let mode=requested(materials,'mode','optical')
  let view:View|undefined=requested(views,'view','quarter')
  let geometry:THREE.Group|undefined
  let serial=0
  let scheduled=0
  let playing=false
  let start=0
  let from=0
  let angle=0
  let azimuth=views[view][0] as number
  let elevation=views[view][1] as number

  function configure(){
    const optical=mode==='optical'
    scene.environment=optical?opticalStudio.texture:clayStudio.texture
    scene.background=optical?dark:neutral
    geometry?.traverse(node=>{if(node instanceof THREE.Mesh)node.material=materials[mode]})
    for(const button of document.querySelectorAll<HTMLButtonElement>('button[data-mode],button[data-concept],button[data-view]')){
      button.setAttribute('aria-pressed',String(button.dataset.mode===mode||button.dataset.concept===id||button.dataset.view===view))
    }
    turntable.setAttribute('aria-pressed',String(playing))
    turntable.textContent=playing?'Pause turntable':'360° turntable'
    const label=mode==='optical'?'Optical':mode==='clay'?'Neutral clay':mode==='wire'?'Wireframe':'View-space normals'
    const position=view==='quarter'?'Three-quarter':view==='under'?'Underside':view??'Orbit'
    caption.textContent=label+' · '+position
    canvas.dataset.mode=mode
    canvas.dataset.view=view??'orbit'
    canvas.dataset.concept=id
  }

  function degrees(value:number) { return THREE.MathUtils.degToRad(value) }
  function wrap(value:number) { return THREE.MathUtils.euclideanModulo(value+180,360)-180 }
  function draw(now:number){
    scheduled=0
    const begin=performance.now()
    if(playing){
      angle=from+Math.max(0,now-start)/18000*360
      sliders.rotation.value=String(wrap(angle))
    }
    const height=degrees(elevation)
    const orbit=degrees(azimuth)
    const distance=7.45*Math.max(1,1.17/camera.aspect)
    camera.position.set(distance*Math.sin(orbit)*Math.cos(height),distance*Math.sin(height),distance*Math.cos(orbit)*Math.cos(height))
    camera.lookAt(0,.12,0)
    turn.rotation.y=degrees(angle)
    const bending=Number(sliders.bend.value)/100
    const change=Number(sliders.stretch.value)/100
    geometry?.traverse(node=>{
      if(!(node instanceof THREE.Mesh) || !node.morphTargetInfluences || !node.morphTargetDictionary)return
      const influence=node.morphTargetInfluences
      const keys=node.morphTargetDictionary
      influence[keys.Bend]=bending
      influence[keys.Stretch]=Math.max(0,change)
      influence[keys.Compression]=Math.max(0,-change)
    })
    renderer.render(scene,camera)
    canvas.dataset.submission=(performance.now()-begin).toFixed(2)
    canvas.dataset.rotation=String(wrap(angle))
    if(playing)queue()
  }

  function queue(){if(!scheduled)scheduled=requestAnimationFrame(draw)}

  async function select(key:Concept){
    const token=++serial
    delete canvas.dataset.ready
    failure.hidden=true
    let model=resources.get(key)
    if(!model){
      const url=new URL(`./models/${key}.glb`,import.meta.url)
      model=(await loader.loadAsync(url.href)).scene
      resources.set(key,model)
    }
    if(token!==serial)return
    if(geometry)turn.remove(geometry)
    geometry=model
    turn.add(model)
    id=key
    heading.textContent=names[id]
    configure()
    queue()
    canvas.dataset.ready=''
  }

  function orbitTo(x:number,y:number){
    azimuth=wrap(x)
    elevation=THREE.MathUtils.clamp(y,-75,75)
    sliders.horizontal.value=String(azimuth)
    sliders.vertical.value=String(elevation)
  }

  for(const button of document.querySelectorAll<HTMLButtonElement>('button[data-mode],button[data-concept],button[data-view]')){
    button.addEventListener('click',()=>{
      if(button.dataset.concept){void select(button.dataset.concept as Concept).catch(fail);return}
      if(button.dataset.mode)mode=button.dataset.mode as keyof typeof materials
      if(button.dataset.view){
        view=button.dataset.view as View
        const [x,y]=views[view]
        orbitTo(x,y)
      }
      configure()
      queue()
    })
  }
  for(const name of ['horizontal','vertical']){
    sliders[name].addEventListener('input',()=>{
      view=undefined
      orbitTo(+sliders.horizontal.value,+sliders.vertical.value)
      configure()
      queue()
    })
  }
  sliders.rotation.addEventListener('input',()=>{
    playing=false
    angle=+sliders.rotation.value
    configure()
    queue()
  })
  sliders.bend.addEventListener('input',queue)
  sliders.stretch.addEventListener('input',queue)
  turntable.addEventListener('click',()=>{
    playing=!playing
    if(playing){from=angle;start=performance.now()}
    configure()
    queue()
  })
  document.querySelector('#reset')!.addEventListener('click',()=>{
    playing=false
    angle=0
    for(const name of ['rotation','bend','stretch'])sliders[name].value='0'
    configure()
    queue()
  })

  let drag:{id:number;x:number;y:number}|undefined
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0)return
    drag={id:event.pointerId,x:event.clientX,y:event.clientY}
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return
    view=undefined
    orbitTo(azimuth+(drag.x-event.clientX)*.29,elevation+(event.clientY-drag.y)*.29)
    drag.x=event.clientX
    drag.y=event.clientY
    configure()
    queue()
  })
  canvas.addEventListener('lostpointercapture',()=>{drag=undefined})
  function resize(){
    const width=canvas.clientWidth
    const height=canvas.clientHeight
    if(!width||!height)return
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    renderer.setSize(width,height,false)
    queue()
  }
  new ResizeObserver(resize).observe(canvas)
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();playing=false;failure.hidden=false})
  orbitTo(azimuth,elevation)
  resize()
  await select(id)
}

function fail(error:unknown){console.error(error);failure.hidden=false}
void review().catch(fail)
