import '@fontsource-variable/manrope'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import './style.css'

const canvas = document.querySelector<HTMLCanvasElement>('canvas')!
const status = document.querySelector<HTMLElement>('#status')!
const params = new URLSearchParams(location.search)
document.body.classList.toggle('capture', params.has('capture'))
const modes = {clay:0,base:1,rim:2,optical:3} as const
type Mode = keyof typeof modes

const vertex = `
  varying vec3 surface;
  varying vec3 normalWorld;
  void main() {
    surface=(modelMatrix*vec4(position,1.)).xyz;
    normalWorld=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
  }
`
const fragment = `
  varying vec3 surface;
  varying vec3 normalWorld;
  uniform float mode;

  // Axis-aligned strip in reflection space, with distinct width and length.
  float strip(vec3 r, vec3 direction, vec3 across, float width, float length) {
    vec3 axis=normalize(direction);
    vec3 x=normalize(cross(across,axis));
    vec3 y=cross(axis,x);
    float cutoff=smoothstep(.39,.93,dot(r,axis));
    float v=dot(r,y)/width;
    float u=dot(r,x)/length;
    return cutoff*exp(-v*v-u*u);
  }

  void main() {
    vec3 n=normalize(normalWorld);
    vec3 v=vec3(0.,0.,1.);
    vec3 r=reflect(-v,n);
    float facing=max(0.,dot(n,v));
    float edge=pow(1.-facing,1.23);
    float fine=pow(1.-facing,6.);
    float y=surface.y;
    float x=surface.x;

    vec3 violet=vec3(.235,.186,.88);
    vec3 rose=vec3(.83,.065,.39);
    vec3 amber=vec3(1.,.43,.21);
    vec3 glow=mix(rose,violet,smoothstep(-.18,1.43,y));
    glow=mix(glow,violet,.82*(1.-smoothstep(-1.05,-.47,x))*smoothstep(-.39,.29,y));
    glow=mix(glow,amber,.98*(1.-smoothstep(-1.39,-.79,y)));

    float broad=strip(r,vec3(-.82,.37,.44),vec3(.3,1.,0.),.69,.93);
    float side=strip(r,vec3(.82,.20,-.1),vec3(-.4,.8,0.),.69,.81);
    float upper=strip(r,vec3(.77,.60,.48),vec3(.8,-.65,.0),.063,.62);
    float inner=strip(r,vec3(.39,.31,.91),vec3(.65,-.28,.1),.045,.48);
    float innerWindow=smoothstep(-.3,.6,y)+.32*(1.-smoothstep(-1.13,-.3,y));
    float cool=strip(r,vec3(-.75,.68,.45),vec3(0.,.6,.2),.19,.61);
    vec3 dark=vec3(.005,.0017,.013)+glow*(.020+.033*broad);
    dark*=1.-.44*smoothstep(-.01,.28, dot(n,normalize(vec3(.54,.15,-.52))));
    vec3 result=dark;
    if(mode<.5){
      float key=max(0.,dot(n,normalize(vec3(-.33,.61,.77))));
      float bounce=max(0.,dot(n,normalize(vec3(.87,-.42,.08))));
      result=vec3(.55,.51,.47)*(.14+.73*key+.19*bounce)+.07*pow(facing,5.);
    }else if(mode>1.5){
      float support=.78+ .24*side+.10*broad;
      result+=glow*(1.05*edge*support+.17*fine);
      result+=vec3(.32,.25,.44)*fine*.13;
      float shoulder=smoothstep(.24,.78,n.x);
      result+=mix(glow,vec3(.79,.61,.90),.29)*shoulder*.38;
      result+=vec3(.18,.15,.49)*pow(max(0.,-n.x),4.)*edge*.36;
      result+=vec3(.22,.16,.34)*cool*.41;
      if(mode>2.5){
        result+=vec3(.96,.93,1.)*upper*.79;
        result+=vec3(.84,.82,.95)*inner*min(1.,innerWindow)*.28;
        result+=glow*(.07*side+.035*broad);
      }
    }
    gl_FragColor=vec4(result,1.);
    #include <colorspace_fragment>
  }
`

function backing() {
  const image = document.createElement('canvas')
  image.width=1200
  image.height=750
  const paint=image.getContext('2d')!
  paint.fillStyle='#020103'
  paint.fillRect(0,0,1200,750)
  paint.save()
  paint.translate(897,770)
  paint.scale(1,.77)
  const echo=paint.createRadialGradient(0,0,10,0,0,116)
  echo.addColorStop(0,'rgba(28,7,4,0.42)')
  echo.addColorStop(.53,'rgba(104,36,16,0.35)')
  echo.addColorStop(.72,'rgba(119,39,16,0.23)')
  echo.addColorStop(1,'rgba(52,14,10,0)')
  paint.fillStyle=echo
  paint.fillRect(-120,-120,240,240)
  paint.restore()
  const map=new THREE.CanvasTexture(image)
  map.colorSpace=THREE.SRGBColorSpace
  return map
}

async function start() {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true})
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
  const scene=new THREE.Scene()
  const full=1200/140
  const tall=750/140
  const camera=new THREE.OrthographicCamera(-full/2,full/2,tall/2,-tall/2,.1,25)
  camera.position.set(-175/140,-53/140,10)
  const background=backing()
  const clayBack=new THREE.Color('#211f27')
  const material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{mode:{value:3}}})
  const gltf=await new GLTFLoader().loadAsync(new URL('./benchmark.glb',import.meta.url).href)
  const sculpture=gltf.scene
  sculpture.traverse(object=>{if(object instanceof THREE.Mesh)object.material=material})
  scene.add(sculpture)

  const selected=params.get('mode') as Mode
  let mode:Mode=Object.hasOwn(modes,selected)?selected:'optical'
  function draw(){
    material.uniforms.mode.value=modes[mode]
    scene.background=mode==='clay'?clayBack:background
    canvas.dataset.mode=mode
    renderer.render(scene,camera)
    for(const b of document.querySelectorAll<HTMLButtonElement>('button[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  }
  function resize(){
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    draw()
  }
  for(const b of document.querySelectorAll<HTMLButtonElement>('button[data-mode]')){
    b.addEventListener('click',()=>{mode=b.dataset.mode as Mode;draw()})
  }
  new ResizeObserver(resize).observe(canvas)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();status.hidden=false})
  resize()
  canvas.dataset.ready=''
}

void start().catch(error=>{console.error(error);status.hidden=false})
