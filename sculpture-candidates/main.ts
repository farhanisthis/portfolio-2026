import '@fontsource-variable/manrope'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import '../sculpture-review/style.css'
import './style.css'

const candidates = { a: 'Mantle', b: 'Crest', c: 'Tandem' } as const
const angles = {
  front: [0,.08,7.4], side: [Math.PI/2,.06,7.4], quarter: [.53,.2,7.4], detail: [-.34,.2,4.65],
} as const
type Candidate = keyof typeof candidates
type View = keyof typeof angles
interface Sculpture { mesh: THREE.Mesh; samples?: Promise<THREE.BufferGeometry[]> }
const canvas = document.querySelector<HTMLCanvasElement>('#sculpture')!
const caption = document.querySelector<HTMLElement>('#pose')!
const heading = document.querySelector<HTMLElement>('#name')!
const failure = document.querySelector<HTMLElement>('#failure')!
const scrub = document.querySelector<HTMLInputElement>('#scrub')!
const orbit = document.querySelector<HTMLButtonElement>('#orbit')!
const play = document.querySelector<HTMLButtonElement>('#play')!
const reverse = document.querySelector<HTMLButtonElement>('#reverse')!
const params = new URLSearchParams(location.search)
document.body.classList.toggle('capture',params.has('capture'))

const eased = (t: number) => THREE.MathUtils.smoothstep(t,0,1)
const modelUrl = (candidate: Candidate, suffix: string) => new URL(`./models/${candidate}${suffix}`,import.meta.url)

function lightbox(studio: THREE.Scene, x: number, y: number, z: number, width: number, height: number, color: string, power: number) {
  const box = new THREE.Mesh(new THREE.PlaneGeometry(width,height),
    new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power),side:THREE.DoubleSide}))
  box.position.set(x,y,z)
  box.lookAt(0,0,0)
  studio.add(box)
}

function studioMap(renderer: THREE.WebGLRenderer, neutral: boolean) {
  const studio = new THREE.Scene()
  studio.background = new THREE.Color(neutral ? '#26252d' : '#100e17')
  lightbox(studio,-3.9,4.2,3.25,3.1,1.75,neutral?'#fff6ed':'#bfcfff',4.95)
  lightbox(studio,4.4,.6,2.1,.65,4.6,neutral?'#ffffff':'#ffd0a6',5.6)
  lightbox(studio,-2.4,1.55,-3.6,.58,4.4,neutral?'#e8edff':'#b099ff',5.2)
  lightbox(studio,1,-2.05,-2.8,3.2,.42,neutral?'#dce6fa':'#bcd6ff',2.0)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(studio,.02,.1,20)
  studio.traverse(node=>{
    if(node instanceof THREE.Mesh) {
      node.geometry.dispose()
      node.material.dispose()
    }
  })
  pmrem.dispose()
  return environment
}

function background() {
  const base = document.createElement('canvas')
  base.width=640
  base.height=420
  const context=base.getContext('2d')!
  const tone=context.createRadialGradient(310,155,12,305,205,360)
  tone.addColorStop(0,'#49475d')
  tone.addColorStop(.58,'#242330')
  tone.addColorStop(1,'#13131b')
  context.fillStyle=tone
  context.fillRect(0,0,640,420)
  const image=new THREE.CanvasTexture(base)
  image.colorSpace=THREE.SRGBColorSpace
  return image
}

async function releaseFrames(id: Candidate) {
  const response = await fetch(modelUrl(id,'-fusion.json'))
  if(!response.ok)throw Error('Release samples unavailable')
  const source = atob(await response.json())
  const compressed = Uint8Array.from(source,character=>character.charCodeAt(0))
  const decoded = new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip')))
  const bytes = new DataView(await decoded.arrayBuffer())
  const frames: THREE.BufferGeometry[] = []
  let offset = 4
  const count = bytes.getUint32(0,true)
  for(let frame=0;frame<count;frame++){
    const countVertices = bytes.getUint32(offset,true)
    const countIndices = bytes.getUint32(offset+4,true)
    offset+=8
    const xyz = new Float32Array(countVertices*3)
    const normals = new Float32Array(countVertices*3)
    const indices = new Uint16Array(countIndices)
    for(let i=0;i<xyz.length;i++,offset+=2)xyz[i]=bytes.getInt16(offset,true)/8192
    for(let i=0;i<normals.length;i++,offset++)normals[i]=bytes.getInt8(offset)/127
    for(let i=0;i<indices.length;i++,offset+=2)indices[i]=bytes.getUint16(offset,true)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(xyz,3))
    geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3))
    geometry.setIndex(new THREE.BufferAttribute(indices,1))
    frames.push(geometry)
  }
  if(offset!==bytes.byteLength)throw Error('Unexpected release data length')
  return frames
}

function parameter<T extends Record<string, unknown>>(table: T, key: string, fallback: keyof T) {
  const value = params.get(key)
  return value && Object.hasOwn(table,value) ? value as keyof T : fallback
}

async function inspect() {
  const renderer = new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.16
  renderer.transmissionResolutionScale=.8
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(39,1,.1,30)
  const split = studioMap(renderer,false)
  const neutral = studioMap(renderer,true)
  const opticalBackground=background()
  const clayBackground=new THREE.Color('#292933')
  const materials = {
    glass: new THREE.MeshPhysicalMaterial({color:'#e9e4f7',roughness:.14,metalness:.07,
      transmission:.48,ior:1.49,thickness:.92,attenuationColor:'#a4acd5',attenuationDistance:2.7,
      iridescence:.94,iridescenceIOR:1.41,iridescenceThicknessMinimum:240,iridescenceThicknessMaximum:399,clearcoat:.7,clearcoatRoughness:.11,envMapIntensity:1.32}),
    metal: new THREE.MeshPhysicalMaterial({color:'#c9bfd7',roughness:.18,metalness:.95,clearcoat:.52,
      iridescence:.45,iridescenceThicknessMinimum:210,iridescenceThicknessMaximum:345,envMapIntensity:1.15}),
    pearl: new THREE.MeshPhysicalMaterial({color:'#d9d1c9',roughness:.26,metalness:.54,clearcoat:.58,
      sheen:.30,sheenColor:'#c8bbea',iridescence:.60,iridescenceThicknessMinimum:185,iridescenceThicknessMaximum:310,envMapIntensity:1.14}),
    clay: new THREE.MeshStandardMaterial({color:'#cec8bf',roughness:.48,metalness:0,envMapIntensity:.46}),
    wire: new THREE.MeshBasicMaterial({color:'#c6b9f6',wireframe:true}),
    normals: new THREE.MeshNormalMaterial(),
  }
  const key = new THREE.DirectionalLight('#fff7ea',2.05)
  key.position.set(-3,4,4)
  scene.add(key)
  const fill = new THREE.DirectionalLight('#e6ecff',.8)
  fill.position.set(3,1,-4)
  scene.add(fill)
  const loader = new GLTFLoader()
  const cache = new Map<Candidate,Sculpture>()
  const released = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(undefined,materials.glass)
  released.visible=false
  scene.add(released)
  let material = parameter(materials,'mode','glass')
  let view = parameter(angles,'view','quarter')
  let id = parameter(candidates,'candidate','a')
  let active: Sculpture | undefined
  let samples: THREE.BufferGeometry[] | undefined
  let progress = 0
  let running: 'orbit' | 'forward' | 'reverse' | undefined
  let scheduled = 0
  let started = 0
  let clockFrom = 0
  let held = 0
  let version = 0
  const phases = ['Rest','Stretch','Compression','Volume transfer','Secondary lobe','Settle','Release'] as const
  const boundaries = [0,.15,.29,.43,.58,.72,1]

  function applyStudy() {
    if(!active)return
    let index=0
    while(index<boundaries.length-2 && progress>=boundaries[index+1])index++
    const phase = eased((progress-boundaries[index])/(boundaries[index+1]-boundaries[index]))
    const morphs = active.mesh.morphTargetInfluences!
    morphs.fill(0)
    if(index>0 && index<=4)morphs[index-1]=1-phase
    if(index<4)morphs[index]=phase
    const release = index===5 && phase>.015 && samples
    active.mesh.visible=!release
    released.visible=Boolean(release)
    if(release)released.geometry=release[Math.round(phase*(release.length-1))]
    scrub.value=String(Math.round(progress*1000))
    const label = progress===0 ? phases[0] : phases[index+1]
    const message = candidates[id]+' · '+label
    if(caption.textContent!==message)caption.textContent=message
    canvas.dataset.phase=label
  }

  function configure() {
    const diagnostic=material==='clay'||material==='wire'||material==='normals'
    scene.environment=diagnostic?neutral.texture:split.texture
    scene.background=diagnostic?clayBackground:opticalBackground
    key.intensity=diagnostic?2.05:.18
    fill.intensity=diagnostic?.8:.1
    if(active)active.mesh.material=materials[material]
    released.material=materials[material]
    for(const button of document.querySelectorAll<HTMLButtonElement>('button[data-select],button[data-mode],button[data-view]')){
      button.setAttribute('aria-pressed',String(button.dataset.select===id||button.dataset.mode===material||button.dataset.view===view))
    }
    orbit.setAttribute('aria-pressed',String(running==='orbit'))
    play.setAttribute('aria-pressed',String(running==='forward'))
    reverse.setAttribute('aria-pressed',String(running==='reverse'))
    canvas.dataset.candidate=id
    canvas.dataset.mode=material
    canvas.dataset.view=view
  }

  async function models(key: Candidate) {
    const token=++version
    running=undefined
    canvas.removeAttribute('data-ready')
    failure.hidden=true
    let asset=cache.get(key)
    if(!asset){
      const result=await loader.loadAsync(modelUrl(key,'.glb').href)
      let mesh: THREE.Mesh|undefined
      result.scene.traverse(node=>{if(!mesh&&node instanceof THREE.Mesh) mesh=node})
      if(!mesh?.morphTargetInfluences || mesh.morphTargetInfluences.length !== 4)throw Error('Expected the authored shapes')
      asset={mesh}
      cache.set(key,asset)
    }
    if(token!==version)return
    if(active)scene.remove(active.mesh)
    id=key
    active=asset
    progress=0
    held=0
    samples=undefined
    scene.add(asset.mesh)
    heading.textContent=candidates[id]
    configure()
    queue()
    canvas.dataset.ready=''
    asset.samples ??= releaseFrames(key)
    try {
      const frames=await asset.samples
      if(token===version){samples=frames;canvas.dataset.release='';queue()}
    }catch{
      if(token===version){failure.textContent='Release samples are unavailable. The morph targets are still available.';failure.hidden=false}
    }
  }

  function frame(now:number) {
    scheduled=0
    const begin=performance.now()
    const [base,elevation,distance] = angles[view]
    if(running==='orbit')held=clockFrom+(now-started)/18000*2*Math.PI
    if(running==='forward'||running==='reverse'){
      progress=THREE.MathUtils.clamp(clockFrom+(now-started)/7300*(running==='forward'?1:-1),0,1)
      if(progress===(running==='forward'?1:0)){running=undefined;configure()}
    }
    const radius=distance*Math.max(1,1.18/camera.aspect)
    const azimuth=base+held
    camera.position.set(radius*Math.sin(azimuth)*Math.cos(elevation),radius*Math.sin(elevation),radius*Math.cos(azimuth)*Math.cos(elevation))
    camera.lookAt(0,view==='detail'?.44:0,0)
    applyStudy()
    renderer.render(scene,camera)
    canvas.dataset.submitMs=(performance.now()-begin).toFixed(2)
    if(running)queue()
  }

  function queue(){if(!scheduled)scheduled=requestAnimationFrame(frame)}
  function error(reason:unknown){console.error(reason);failure.hidden=false}
  function animate(mode: typeof running) {
    if(running===mode){running=undefined;configure();return}
    running=mode
    if(mode==='orbit'){
      if(view==='detail')view='quarter'
      clockFrom=held
    }else{
      if(mode==='forward'&&progress===1)progress=0
      if(mode==='reverse'&&progress===0)progress=1
      clockFrom=progress
    }
    started=performance.now()
    configure()
    queue()
  }

  for(const button of document.querySelectorAll<HTMLButtonElement>('button[data-select],button[data-mode],button[data-view]')){
    button.addEventListener('click',()=>{
      if(button.dataset.select){delete canvas.dataset.release;void models(button.dataset.select as Candidate).catch(error);return}
      if(button.dataset.mode)material=button.dataset.mode as keyof typeof materials
      if(button.dataset.view){view=button.dataset.view as View;held=0;running=undefined}
      configure()
      queue()
    })
  }
  scrub.addEventListener('input',()=>{running=undefined;progress=+scrub.value/1000;configure();queue()})
  orbit.addEventListener('click',()=>animate('orbit'))
  play.addEventListener('click',()=>{if(samples||progress<.7)animate('forward')})
  reverse.addEventListener('click',()=>{if(samples)animate('reverse')})
  function resize(){
    const {clientWidth:width,clientHeight:height}=canvas
    if(!width||!height)return
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
    renderer.setSize(width,height,false)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    queue()
  }
  new ResizeObserver(resize).observe(canvas)
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();running=undefined;failure.hidden=false})
  resize()
  await models(id)
}
void inspect().catch(error=>{console.error(error);failure.hidden=false})
