import '@fontsource-variable/manrope'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import './style.css'

const canvas = document.querySelector<HTMLCanvasElement>('#sculpture')!
const caption = document.querySelector<HTMLElement>('#pose')!
const orbit = document.querySelector<HTMLButtonElement>('#orbit')!
const params = new URLSearchParams(location.search)
document.body.classList.toggle('capture', params.has('capture'))

const views = {
  front: {azimuth: 0, elevation: 0, distance: 6.55, label: 'Front'},
  side: {azimuth: Math.PI / 2, elevation: 0, distance: 6.55, label: 'Side'},
  rear: {azimuth: Math.PI, elevation: 0, distance: 6.55, label: 'Rear'},
  quarter: {azimuth: .54, elevation: .26, distance: 6.55, label: 'Three-quarter'},
  close: {azimuth: -.30, elevation: .10, distance: 4.45, label: 'Lower return close-up'},
  upper: {azimuth: .46, elevation: .12, distance: 3.8, label: 'Upper shoulder close-up'},
} as const
type View = keyof typeof views
type Mode = 'optical' | 'clay' | 'wire' | 'normals'
type Studio = 'neutral' | 'split'
const names: Record<Mode, string> = {optical:'Optical', clay:'Neutral clay', wire:'Sampled quad lattice', normals:'View-space normals'}

function panel(scene: THREE.Scene, position: THREE.Vector3Tuple, size: [number,number], color: string, intensity:number) {
  const geometry = new THREE.PlaneGeometry(...size)
  const material = new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity), side:THREE.DoubleSide})
  const mesh = new THREE.Mesh(geometry,material)
  mesh.position.set(...position)
  mesh.lookAt(0,0,0)
  scene.add(mesh)
}

function lighting(generator: THREE.PMREMGenerator, split: boolean) {
  const studio = new THREE.Scene()
  studio.background = new THREE.Color('#15151c')
  panel(studio,[-4,5,4],[4.5,2.6],split?'#bdccff':'#fff8ef',4.2)
  panel(studio,[4,.6,2.1],[.68,5.4],split?'#ffc897':'#ffffff',4.0)
  panel(studio,[-3,1.5,-4],[.8,4.9],split?'#ab91ff':'#ecf2ff',3.6)
  panel(studio,[1,-2.3,-2.6],[3.2,.45],split?'#d4ceff':'#f6fafc',2.4)
  const environment = generator.fromScene(studio,.028,.1,20)
  studio.traverse(object=>{ if(object instanceof THREE.Mesh){ object.geometry.dispose(); object.material.dispose() } })
  return environment
}

function backdrop() {
  const image = document.createElement('canvas')
  image.width = 384
  image.height = 256
  const context = image.getContext('2d')!
  const tone = context.createRadialGradient(193,110,15,193,110,236)
  tone.addColorStop(0,'#626877')
  tone.addColorStop(.55,'#383944')
  tone.addColorStop(1,'#1b1a22')
  context.fillStyle = tone
  context.fillRect(0,0,image.width,image.height)
  const texture = new THREE.CanvasTexture(image)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function wireframe(geometry:THREE.BufferGeometry) {
  const positions=geometry.getAttribute('position')
  const lines:number[]=[]
  const rings=224, sides=64
  function edge(a:number,b:number) {
    for(const x of [a,b])lines.push(positions.getX(x),positions.getY(x),positions.getZ(x))
  }
  for(let r=0;r<rings;r++)for(let s=0;s<sides;s++){
    const a=r*sides+s
    if(r%4===0)edge(a,r*sides+(s+1)%sides)
    if(s%4===0)edge(a,((r+1)%rings)*sides+s)
  }
  const lattice=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(lines,3))
  const strokes=new THREE.LineSegments(lattice,new THREE.LineBasicMaterial({color:'#c1b4fa'}))
  strokes.renderOrder=1
  return strokes
}

async function review() {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'})
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.transmissionResolutionScale = .85
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42,1,.1,35)
  const pmrem = new THREE.PMREMGenerator(renderer)
  const neutral = lighting(pmrem,false)
  const split = lighting(pmrem,true)
  const background = backdrop()
  const geometry = (await new GLTFLoader().loadAsync(new URL('./peel.glb',import.meta.url).href)).scene.children[0]
  if(!(geometry instanceof THREE.Mesh))throw Error('Expected a baked mesh')
  const sculpture = geometry
  const clay = new THREE.MeshStandardMaterial({color:'#c6c4be',roughness:.43,metalness:0,envMapIntensity:.80})
  const optical = new THREE.MeshPhysicalMaterial({
    color:'#f3f0fa',roughness:.115,metalness:.04,
    transmission:.75,ior:1.48,thickness:.72,attenuationColor:'#bbcaf6',attenuationDistance:3.8,
    clearcoat:.60,clearcoatRoughness:.13,iridescence:.90,iridescenceIOR:1.42,iridescenceThicknessRange:[208,382],
    envMapIntensity:1.34,
  })
  const normal = new THREE.MeshNormalMaterial()
  const wire = new THREE.MeshBasicMaterial({color:'#14131d',polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})
  const lattice = wireframe(sculpture.geometry)
  scene.add(sculpture,lattice)
  const key = new THREE.DirectionalLight('#fffaff',1.30)
  key.position.set(-3,5,4)
  scene.add(key)
  const rim = new THREE.DirectionalLight('#dee8ff',.55)
  rim.position.set(3,-1,-4)
  scene.add(rim)
  let mode:Mode = params.has('mode') && Object.hasOwn(names,params.get('mode')!) ? params.get('mode') as Mode : 'optical'
  let view:View = params.has('view') && Object.hasOwn(views,params.get('view')!) ? params.get('view') as View : 'quarter'
  let studio:Studio = params.get('studio')==='neutral' ? 'neutral' : 'split'
  let playing = false
  let start = 0
  let azimuth = 0
  let frame = 0
  let held: { angle: number; elevation: number } | undefined
  let lastAngle = views[view].azimuth as number
  let lastElevation = views[view].elevation as number

  function draw(now=0) {
    const preset = views[view]
    const angle = playing ? azimuth+(now-start)/19000*Math.PI*2 : held?.angle ?? preset.azimuth
    const elevation = playing ? .18 + .10*Math.sin((now-start)/19000*2*Math.PI) : held?.elevation ?? preset.elevation
    lastAngle=angle
    lastElevation=elevation
    const portraitFit = Math.max(1,1.24/camera.aspect)
    const distance = preset.distance*portraitFit
    camera.position.set(distance*Math.cos(elevation)*Math.sin(angle),
      distance*Math.sin(elevation),distance*Math.cos(elevation)*Math.cos(angle))
    if(view==='upper')camera.lookAt(-.46,.72,0)
    else camera.lookAt(0,view==='close'?-.65:0,0)
    renderer.render(scene,camera)
    if(playing)frame = requestAnimationFrame(draw)
  }

  function state() {
    const diagnostic = mode!=='optical'
    scene.environment = diagnostic||studio==='neutral' ? neutral.texture : split.texture
    scene.background = mode==='wire'||mode==='normals' ? new THREE.Color('#25242d') : background
    sculpture.material = {optical,clay,wire,normals:normal}[mode]
    lattice.visible = mode==='wire'
    key.intensity = diagnostic ? 1.30 : .13
    rim.intensity = diagnostic ? .55 : .09
    caption.textContent = `${names[mode]} · ${playing?'360° inspection':views[view].label}`
    for(const button of document.querySelectorAll<HTMLButtonElement>('button[data-mode],button[data-view],button[data-studio]')){
      button.setAttribute('aria-pressed',String(button.dataset.mode===mode||button.dataset.view===view||button.dataset.studio===studio))
    }
    orbit.setAttribute('aria-pressed',String(playing))
    orbit.textContent = playing ? 'Pause inspection' : 'Play 360° inspection'
    canvas.dataset.mode=mode
    canvas.dataset.view=view
    canvas.dataset.studio=studio
    cancelAnimationFrame(frame)
    draw(performance.now())
  }

  for(const button of document.querySelectorAll<HTMLButtonElement>('button[data-mode],button[data-view],button[data-studio]')){
    button.addEventListener('click',()=>{
      if(button.dataset.mode)mode=button.dataset.mode as Mode
      if(button.dataset.studio)studio=button.dataset.studio as Studio
      if(button.dataset.view){view=button.dataset.view as View;playing=false;held=undefined}
      state()
    })
  }
  orbit.addEventListener('click',()=>{
    playing = !playing
    if(playing){
      if(view==='close'||view==='upper')view='quarter'
      azimuth=held?.angle ?? views[view].azimuth
      start=performance.now()
    }else held={angle:lastAngle,elevation:lastElevation}
    state()
  })
  const resize = () => {
    const width=canvas.clientWidth, height=canvas.clientHeight
    if(!width||!height)return
    camera.aspect=width/height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
    renderer.setSize(width,height,false)
    cancelAnimationFrame(frame)
    draw(performance.now())
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  state()
  canvas.dataset.ready=''
  window.addEventListener('pagehide',()=>{
    cancelAnimationFrame(frame)
    neutral.dispose()
    split.dispose()
    pmrem.dispose()
    background.dispose()
    sculpture.geometry.dispose()
    for(const material of [clay,normal,wire,optical,lattice.material])material.dispose()
    lattice.geometry.dispose()
    renderer.dispose()
  },{once:true})
}
void review().catch(error=>{
  console.error(error)
  document.querySelector<HTMLElement>('#failure')!.hidden=false
})
