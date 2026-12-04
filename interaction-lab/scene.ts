import * as T from 'three'
import { ConvexHull } from 'three/addons/math/ConvexHull.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadStudio, studioEnvironment } from './studio'
import { clamp, contactAxes, ease, makeBody, makeSolver } from './physics'
import type { Hand } from './physics'
import { collegeProgress, finaleProgress, playgroundProgress, projectProgress, usesClipMeTechnology } from '../curiosity-in-motion/timeline'
import type { createClipMe } from '../curiosity-in-motion/clipme-scene'
import type { createCollege } from '../curiosity-in-motion/college-scene'
import { toolLanes } from '../curiosity-in-motion/capabilities'

type View = [number, number, number, number]
type Angles = [number,number,number]
export const objects = [
  { name:'Aperture', label:'Ivory porcelain aperture', mass:2.3, radius:1.16 },
  { name:'Optic', label:'Amber optical lens', mass:1.48, radius:.93 },
  { name:'Fold', label:'Folded ceramic', mass:1.80, radius:1.10 },
  { name:'Bridge', label:'Champagne anodized link', mass:1.12, radius:.88 },
  { name:'Pleat', label:'Amethyst pleated disk', mass:1.23, radius:.85 },
  { name:'Stud', label:'Small violet inlay', mass:.59, radius:.59 },
  { name:'Pleat', label:'Small satin disk', mass:.67, radius:.78 },
  { name:'Stud', label:'Small brass inlay', mass:.48, radius:.59 },
] as const
const guideEnd: View[] = [[.08,.27,-1,.42],[.91,.23,-1.3,.49],[.11,.73,-1.4,.42],[.92,.78,-1.38,.49],[.96,.43,-1.45,.35],[.067,.55,-1.34,.32],[.41,.87,-1.60,.34],[.38,.85,-1.63,.18]]
const mobileGuideEnd: View[] = [[.10,.30,-1.2,.20],[.91,.31,-1.3,.22],[.11,.79,-1.4,.20],[.91,.78,-1.38,.20],[.91,.52,-1.45,.17],[.09,.53,-1.34,.16],[.39,.91,-1.60,.18],[.58,.94,-1.63,.15]]
const technologyEnd: View[] = [[.22,.39,.50,.92],[.30,.67,.20,.88],[.45,.409,.77,1.00],[.59,.55,1.14,1.04],[.78,.391,.48,.98],[.78,.69,.46,.89],[.57,.79,.73,.92],[.905,.56,.22,.83]]
const technologyMobile: View[] = [[.28,.35,.26,.35],[.72,.345,.20,.35],[.27,.505,.43,.39],[.71,.497,.62,.41],[.28,.665,.28,.38],[.72,.645,.24,.38],[.29,.815,.40,.37],[.71,.81,.28,.37]]
const guideBridge: View[] = [[.238,.515,-.80,.71],[.458,.510,-.42,.28],[.623,.633,-.51,.52],[.357,.503,-.38,.53],[.818,.624,-.71,.25],[.286,.515,.11,.14],[.530,.606,-.68,.23],[.430,.463,.15,.14]]
const guideBridgeNarrow: View[] = [[.215,.49,-.65,.26],[.352,.50,-.79,.098],[.688,.571,-.80,.25],[.315,.517,-.36,.22],[.87,.574,-.46,.13],[.22,.543,-.21,.08],[.525,.58,-.68,.11],[.347,.482,.07,.066]]
const projectSupports: Record<string,View> = {react:[.746,.72,.43,.36],nodejs:[.474,.72,.24,.34],express:[.605,.72,.21,.33]}
const narrowSupports: Record<string,View> = {react:[.725,.702,.43,.16],nodejs:[.275,.702,.24,.16],express:[.50,.702,.21,.16]}
const collegeGuides: View[] = [[.207,.401,-.65,.38],[.802,.397,-.51,.16],[.206,.647,-.72,.28],[.800,.637,-.47,.36],[.763,.293,-1.1,.13],[.179,.633,.22,.11],[.817,.590,-.56,.11],[.182,.413,-.37,.10]]
const collegeGuidesNarrow: View[] = [[.16,.595,-.95,.13],[.84,.596,-.25,.075],[.17,.711,-.78,.08],[.84,.721,-.54,.10],[.83,.560,-1.15,.072],[.316,.738,.13,.055],[.695,.620,-.52,.071],[.303,.620,-.37,.052]]
const closeEdges: View[] = [[.105,.377,-.52,.77],[.91,.255,-.46,.53],[.132,.747,-.43,.52],[.89,.735,-.31,.68],[.95,.52,-.67,.31],[.08,.59,-.51,.24],[.788,.84,-.92,.28],[.205,.24,-.87,.22]]
const collegeTech: Record<string,View> = {react:[.497,.823,.08,.25],nodejs:[.425,.821,-.02,.22],express:[.574,.823,-.1,.26],mongodb:[.643,.818,-.1,.23]}
const collegeTechNarrow: Record<string,View> = {react:[.461,.794,.08,.095],nodejs:[.337,.793,-.02,.1],express:[.573,.793,-.1,.103],mongodb:[.676,.787,-.1,.094]}
const broad: View[] = [[.176,.276,.32,1.14],[.786,.259,.10,1.2],[.222,.747,.39,.99],[.837,.737,.11,1.2],[.960,.450,.66,.76],[.091,.534,-.10,.86],[.625,.805,-.94,.59],[.549,.136,-1.65,.55]]
const narrow: View[] = [[.21,.19,.22,.54],[.792,.163,.09,.53],[.160,.797,.22,.465],[.783,.775,.08,.56],[.979,.442,.45,.37],[.115,.336,.09,.32],[.384,.885,-.27,.325],[.564,.112,-.65,.29]]
const sweptBroad: View[] = [[.232,.778,.77,.98],[.715,.620,-.05,1.19],[.390,.635,1.05,.98],[.602,.777,.18,.99],[.871,.558,-.83,.67],[.090,.868,.37,.68],[.771,.802,.75,.60],[.899,.704,-1,.48]]
const sweptNarrow: View[] = [[.252,.660,.5,.49],[.718,.589,-.36,.47],[.435,.770,.88,.48],[.764,.758,.42,.47],[.932,.537,-.56,.34],[.07,.751,.37,.33],[.537,.875,.7,.39],[.881,.864,-.51,.33]]
const tilts: Angles[] = [[.34,-.54,-.37],[-.24,-.5,.28],[.55,.29,-.36],[.45,-.22,.27],[-.32,-.47,-.37],[-.5,.48,-.18],[.39,.42,.19],[.40,.15,.73]]
const sweepTilts: Angles[] = [[.74,.26,-.39],[.8,-.15,.28],[.35,-.49,.02],[.72,-.54,-.65],[.47,.28,-.35],[.54,-.54,.2],[.65,-.37,.65],[-.58,.10,.72]]
const fov=35, cameraZ=12.5, tangent=Math.tan(fov*Math.PI/360)
const blend=T.MathUtils.lerp

function fieldBackground(theme:'warm'|'cool'|'project'|'college'='warm'){
  const cool=theme==='cool', project=theme==='project', college=theme==='college'
  const surface=document.createElement('canvas')
  surface.width=512;surface.height=384
  const ctx=surface.getContext('2d')!
  const base=ctx.createLinearGradient(0,0,378,384)
  base.addColorStop(0,college?'#101d2a':project?'#242336':cool?'#0e2534':'#211728');base.addColorStop(.53,college?'#244643':project?'#3d334c':cool?'#1b404c':'#33243c');base.addColorStop(1,college?'#0c1e28':project?'#191828':cool?'#12202e':'#181320')
  ctx.fillStyle=base;ctx.fillRect(0,0,512,384)
  const soft=(x:number,y:number,r:number,rgba:string)=>{
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,rgba);gradient.addColorStop(1,'#00000000')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,512,384)
  }
  soft(398,98,236,college?'#79a69785':project?'#a58fbc6e':cool?'#51929885':'#78618c85');soft(125,339,235,college?'#406d6580':project?'#91735e76':cool?'#486d905a':'#8a55405a');soft(258,192,214,college?'#101d2a58':'#110d2088')
  const texture=new T.CanvasTexture(surface)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}



function studioMaterials(){
  const coat = (color:number, roughness:number, metalness=0) => new T.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:metalness?.15:.36,clearcoatRoughness:.29})
  return {
    'Ivory Porcelain':coat(0xe8c7a8,.35), 'Glazed Amethyst':coat(0x796596,.32),
    'Anodized Champagne':coat(0xc39c72,.31,.88), 'Anodized Midnight':coat(0x52446a,.27,.78),
    'Amber Optical':new T.MeshPhysicalMaterial({color:0xffe9cf,roughness:.103,transmission:.97,thickness:.30,ior:1.50,attenuationColor:0xf9a460,attenuationDistance:1.9,clearcoat:.28,clearcoatRoughness:.11,envMapIntensity:1.22}),
    'Porcelain Inlay':coat(0x694985,.34),
  }
}

function hullVertices(form: T.Object3D) {
  form.updateWorldMatrix(true,true)
  const origin = form.matrixWorld.clone().invert()
  const transform = new T.Matrix4()
  const points: T.Vector3[] = []
  form.traverse(object=>{
    if (!(object instanceof T.Mesh) || object.userData.ignoreContact) return
    transform.multiplyMatrices(origin,object.matrixWorld)
    const position = object.geometry.getAttribute('position')
    for (let i=0; i<position.count; i++) {
      points.push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(transform))
    }
  })
  const vertices = new Set<T.Vector3>()
  for (const face of new ConvexHull().setFromPoints(points).faces) {
    vertices.add(face.edge.head().point)
    vertices.add(face.edge.next.head().point)
    vertices.add(face.edge.prev.head().point)
  }
  return [...vertices]
}

const nextPaint=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))

export async function createField(canvas:HTMLCanvasElement, stage:HTMLElement, controls:HTMLButtonElement[], profile:boolean, playground=false){
  let startupTime=performance.now()
  const startup: {stage:string; milliseconds:number}[]=[]
  function startupStage(stage:string){
    if(!profile)return
    const now=performance.now()
    startup.push({stage,milliseconds:now-startupTime})
    startupTime=now
  }
  const context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance',alpha:false})
  if(!context) throw new Error('WebGL2 unavailable')
  const gl:WebGL2RenderingContext=context
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const adapter=info?String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)):'Undisclosed adapter'
  const low=/swiftshader|llvmpipe|software/i.test(adapter)
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  renderer.transmissionResolutionScale=low?.36:.63
  renderer.shadowMap.enabled=!low
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(fov,1,.1,60)
  const background=fieldBackground()
  scene.background=background
  const coolBackground=playground?fieldBackground('cool'):null
  const projectBackground=playground?fieldBackground('project'):null
  const collegeBackground=playground?fieldBackground('college'):null
  const warmTint=new T.Color(0xffded2), coolTint=new T.Color(0xd6f4f8)
  const warmRim=new T.Color(0xe0cbff), coolRim=new T.Color(0x96e4e7)
  const projectTint=new T.Color(0xf2dfd3), projectRim=new T.Color(0xcbb4fa)
  const collegeTint=new T.Color(0xe9e2cf), collegeRim=new T.Color(0xa5c4b6)
  const mixScene=playground?new T.Scene():null
  const mixCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const mixGeometry=mixScene?new T.PlaneGeometry(2,2):null
  const mixMaterial=mixScene?new T.ShaderMaterial({
    uniforms:{warm:{value:background},cool:{value:coolBackground},project:{value:projectBackground},college:{value:collegeBackground},amount:{value:0},exhibit:{value:0},connected:{value:0}},
    vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,.999,1.0);}',
    fragmentShader:`varying vec2 tex;uniform sampler2D warm,cool,project,college;uniform float amount,exhibit,connected;
      void main(){gl_FragColor=mix(mix(mix(texture2D(warm,tex),texture2D(cool,tex),amount),texture2D(project,tex),exhibit),texture2D(college,tex),connected);
      #include <colorspace_fragment>
      }`,
    depthTest:false,depthWrite:false,toneMapped:false,
  }):null
  if(mixScene&&mixGeometry&&mixMaterial){
    const plate=new T.Mesh(mixGeometry,mixMaterial)
    plate.frustumCulled=false
    mixScene.add(plate)
  }
  const backgroundTarget=mixScene?new T.WebGLRenderTarget(512,384):null
  startupStage('Renderer and backgrounds')
  if(playground)await nextPaint()
  startupStage('Paint before environment')
  const generate=()=>studioEnvironment(renderer)
  const useBakedStudio=import.meta.env.DEV&&profile&&new URLSearchParams(location.search).get('studio')==='baked'
  const env=playground&&useBakedStudio
    ? await loadStudio(renderer).catch(generate)
    : generate()
  startupStage(env.texture.name==='Curiosity prefiltered studio'?'Load baked studio':'Studio environment')
  scene.environment=env.texture
  scene.environmentIntensity=1.02
  const key=new T.DirectionalLight(0xffded2,2.08)
  key.position.set(-4.4,7.1,6.3)
  key.castShadow=renderer.shadowMap.enabled
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-10,right:10,top:9,bottom:-8,near:.5,far:28})
  key.shadow.normalBias=.039
  key.shadow.intensity=.30
  key.shadow.radius=3
  const rim=new T.DirectionalLight(0xe0cbff,1.8)
  rim.position.set(5.8,4.0,-6.2)
  const fill=new T.HemisphereLight(0xf0dbff,0x6e4c75,1.23)
  scene.add(fill,key,rim)
  const floorGeometry=new T.PlaneGeometry(85,85)
  const floorMaterial=new T.ShadowMaterial({color:0x170e21,opacity:.35})
  const floor=new T.Mesh(floorGeometry,floorMaterial)
  floor.rotation.x=-Math.PI/2
  floor.position.y=-3.30
  floor.receiveShadow=true
  scene.add(floor)

  const loader=new GLTFLoader()
  let gltf
  const techLoad=playground?import('../curiosity-in-motion/technologies').then(async module=>({records:module.technologies,pieces:await module.technologyMeshes()})):undefined
  try { gltf=await loader.loadAsync(new URL('./field.glb',import.meta.url).href) }
  catch(error){renderer.dispose();env.dispose();background.dispose();floorGeometry.dispose();floorMaterial.dispose();throw error}
  startupStage('Load original assets')
  const palette=studioMaterials()
  const oldMaterials=new Set<T.Material>()
  const modelGeometries=new Set<T.BufferGeometry>()
  const hulls = new Map<string,T.Vector3[]>()
  const pieces=objects.map(({name},i)=>{
    const source=gltf.scene.getObjectByName(name)
    if(!source) throw new Error(`Missing form: ${name}`)
    if (!hulls.has(name)) hulls.set(name,hullVertices(source))
    const mesh=source.clone(true)
    mesh.traverse(object=>{
      if(!(object instanceof T.Mesh)) return
      modelGeometries.add(object.geometry)
      const material=object.material as T.Material
      oldMaterials.add(material)
      object.material=palette[material.name as keyof typeof palette] ?? palette['Ivory Porcelain']
      object.castShadow=material.name!=='Amber Optical'
      object.receiveShadow=true
    })
    mesh.name=`${name}-${i+1}`
    scene.add(mesh)
    return mesh
  })
  for(const material of oldMaterials) material.dispose()
  const footprints = objects.map(({name})=>hulls.get(name)!)
  const forms:T.Object3D[]=[...pieces]
  const specs:{radius:number}[]=[...objects]
  const bodies=objects.map(({mass})=>makeBody(mass))
  const techMaterials=new Set<T.Material>()
  const techMaps=new Set<T.Texture>()
  const tech=await techLoad
  startupStage('Original hulls and technology assets')
  if(tech){
    for(let i=0;i<tech.pieces.length;i++){
      if(i%2===0)await nextPaint()
      const piece=tech.pieces[i], spec=tech.records[i]
      piece.traverse(node=>{
        if(!(node instanceof T.Mesh))return
        // Logo decals are optical detail and do not contribute to the contact hull.
        if(node.material instanceof T.MeshBasicMaterial&&node.material.map){
          techMaps.add(node.material.map)
          node.userData.ignoreContact=true
        }
        modelGeometries.add(node.geometry)
        techMaterials.add(node.material as T.Material)
      })
      footprints.push(hullVertices(piece))
      forms.push(piece);specs.push(spec)
      const b=makeBody(spec.mass)
      b.enabled=false;b.spinScale=spec.spin
      bodies.push(b)
      scene.add(piece)
    }
  }
  startupStage('Technology contact hulls')
  const solver=makeSolver(bodies)
  const projected=new T.Vector3()
  const viewProjection = new T.Matrix4()
  const contactProjection = new T.Matrix4()
  const keyTarget=new T.Vector3()
  const hand:Hand={x:0,y:0,vx:0,vy:0,time:0,held:null,active:false}
  const ray=new T.Vector3(), grabOffset=new T.Vector2()
  let grabIndex:number|null=null
  let width=1,height=1,aspect=1,density=1,mobile=false
  let dirty=true,moving=true, lastScroll=-1,lastEntrance=-1,lastTime=-1,lastHeld:number|null=null,lastActive=false
  let exhibit: ReturnType<typeof createClipMe> | undefined
  let exhibitRequest: Promise<void> | undefined
  let campus: ReturnType<typeof createCollege> | undefined
  let campusRequest: Promise<void> | undefined
  let replayStart=0, disposed=false

  const timer=profile?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null
  const queries:WebGLQuery[]=[]
  const gpu:number[]=[]
  let counter=0
  let colorProgress=-1
  let exhibitColor=-1
  let campusColor=-1
  const toolAlignment=Array<number>(8).fill(0)
  const toolDestinations=Array<number>(8).fill(.5)

  // Warm programs with the authored landing still covering the renderer.
  if(playground){
    camera.position.z=cameraZ
    await nextPaint()
    await renderer.compileAsync(scene,camera)
    startupStage('Paint and shader precompilation')
  }

  function resize(){
    width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight)
    aspect=width/height;mobile=width<=680
    const pixelLimit=low?540000:1760000
    density=Math.min(devicePixelRatio,low?1:1.55,Math.sqrt(pixelLimit/(width*height)))
    renderer.setPixelRatio(density)
    renderer.setSize(width,height,false)
    camera.aspect=aspect;camera.updateProjectionMatrix()
    dirty=true
  }

  function render(timeline:number, entrance:number, dt:number, pointer:Hand, now:number){
    const project=playground?projectProgress(timeline):0
    const college=playground?collegeProgress(timeline):0
    const finale=playground?finaleProgress(timeline):0
    if(replayStart&&(project<.93||college>.06))replayStart=0
    const replay=replayStart?clamp((now-replayStart)/1690):1
    const transfer=replayStart ? .36+replay*.64 : project
    if(replay>=1)replayStart=0
    if (!dirty&&!moving&&replay>=1&&timeline===lastScroll&&entrance===lastEntrance&&pointer.time===lastTime&&pointer.active===lastActive&&pointer.held===lastHeld) return false
    dirty=false;lastScroll=timeline;lastEntrance=entrance;lastTime=pointer.time;lastActive=pointer.active;lastHeld=pointer.held
    const scroll=playground?playgroundProgress(timeline):timeline
    if(playground&&timeline>.245&&!exhibitRequest){
      exhibitRequest=import('../curiosity-in-motion/clipme-scene').then(async ({createClipMe})=>{
        if(disposed)return
        exhibit=createClipMe(scene)
        const ready=await exhibit.prepare()
        if(disposed)return
        if(!ready)stage.dataset.exhibitError=''
        await renderer.compileAsync(exhibit.assembly,camera,scene)
        dirty=true
      }).catch(()=>{stage.dataset.exhibitError='';dirty=true})
    }
    if(playground&&timeline>.52&&!campusRequest){
      campusRequest=import('../curiosity-in-motion/college-scene').then(async ({createCollege})=>{
        if(disposed)return
        campus=createCollege(scene)
        await renderer.compileAsync(campus.root,camera,scene)
        dirty=true
      }).catch(()=>{dirty=true})
    }
    const gatherScroll=playground?clamp(scroll/.43):scroll
    const unfold=ease(gatherScroll)
    const discover=playground?ease((scroll-.39)/.44):0
    const cool=playground?ease((scroll-.42)/.54):0
    const projectLight=ease((project-.014)/.80)
    const campusLight=ease(college/.82)
    if(backgroundTarget&&mixScene&&mixMaterial&&(cool!==colorProgress||projectLight!==exhibitColor||campusLight!==campusColor)){
      colorProgress=cool
      exhibitColor=projectLight
      campusColor=campusLight
      mixMaterial.uniforms.amount.value=cool
      mixMaterial.uniforms.exhibit.value=projectLight
      mixMaterial.uniforms.connected.value=campusLight
      renderer.setRenderTarget(backgroundTarget)
      renderer.render(mixScene,mixCamera)
      renderer.setRenderTarget(null)
      scene.background=backgroundTarget.texture
      key.color.copy(warmTint).lerp(coolTint,cool).lerp(projectTint,projectLight).lerp(collegeTint,campusLight)
      rim.color.copy(warmRim).lerp(coolRim,cool).lerp(projectRim,projectLight).lerp(collegeRim,campusLight)
    }
    camera.position.set(-.49*unfold+.49*projectLight-.20*campusLight,.075+.38*unfold-.22*projectLight+.29*campusLight,cameraZ+.52*unfold+.28*projectLight)
    camera.lookAt(keyTarget.set(.13*(unfold-projectLight),-.28*(unfold-projectLight),0))
    camera.updateMatrixWorld()
    viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const start=mobile?narrow:broad
    const end=mobile?sweptNarrow:sweptBroad
    const support=mobile?mobileGuideEnd:guideEnd
    const techSeats=mobile?technologyMobile:technologyEnd
    const projectBridge=mobile?guideBridgeNarrow:guideBridge
    const techSupport=mobile?narrowSupports:projectSupports
    const attached=ease((project-.08)/.53)
    const selecting=ease(project/.43)
    const receding=ease((project-.025)/.52)
    const campusSeats=mobile?collegeGuidesNarrow:collegeGuides
    const campusSupports=mobile?collegeTechNarrow:collegeTech
    const conclusion=ease(finale)
    let settling=false
    forms.forEach((piece,i)=>{
      const technology=i>=objects.length
      const key=technology?i-objects.length:i
      const [x,y,z,s]=technology?end[key]:start[i]
      const [gx,gy,gz,gs]=technology?techSeats[key]:support[i]
      const [ex,ey,ez,es]=end[key]
      const group=ease((gatherScroll-.035*(i%3))/(.87+.025*(i%4)))
      const emerge=ease((scroll-.37-.017*(key%4))/.43)
      const phase=technology?emerge:discover
      const gather=.79*ease(entrance/.24)*(1-ease((entrance-.228-.028*i)/.58))
      const body=solver.bodies[i], pos=body.home
      const arriveY=(i%2?-.16:.19)*gather
      const xAnchor=blend(blend(x,ex,group),gx,phase), yAnchor=blend(blend(y,ey,group),gy,phase)
      pos.z=technology?blend(ez-2.9,gz,phase):blend(blend(z,ez,group)+gather*(i%2?.56:-.62),gz,discover)
      const scale=(cameraZ-pos.z)*tangent
      pos.x=((xAnchor*2-1)*aspect+(x-.5)*gather*.37)*scale
      pos.y=(1-yAnchor*2+arriveY)*scale
      pos.y+=Math.sin(group*Math.PI)*(i%2?-.18:.42)*(mobile?.56:1)
      pos.z+=Math.sin(group*Math.PI)*(i%2?-.98:.68)
      let size=technology?gs*emerge:blend(blend(s,es,group),gs,discover)
      const placement=technology?techSupport[piece.name]:projectBridge[i]
      if(project>0){
        if(placement){
          const [tx,ty,tz,ts]=placement
          const arrive=technology?selecting:attached
          place(projected,tx,ty,tz)
          pos.lerp(projected,arrive)
          pos.z+=(technology?.72:-.28)*Math.sin(arrive*Math.PI)
          const highlighted=technology&&usesClipMeTechnology(piece.name)&&stage.dataset.selectedTech===piece.name
          size=blend(size,ts*(highlighted?1.24:1),arrive)
        }else{
          pos.x+=Math.sign(pos.x||1)*receding*(mobile?.50:2.2)
          pos.y+=receding*(key%2?-.32:.44)
          pos.z-=5.7*receding
          size*=1-receding
        }
      }
      if(technology&&playground){
        const lane=toolLanes[stage.dataset.toolLane??'']
        const slot=lane?.indexOf(piece.name)??-1
        const regroup=slot>=0&&scroll>.82&&project===0
        if(regroup&&lane)toolDestinations[key]=lane.length===1?.5:.25+slot*.50/(lane.length-1)
        let alignment=toolAlignment[key]
        alignment+=((regroup?1:0)-alignment)*Math.min(1,dt*8)
        if(alignment<.001)alignment=0
        if(alignment>.999)alignment=1
        toolAlignment[key]=alignment
        settling ||= alignment>0&&alignment<1
        if(alignment&&project===0){
          place(projected,toolDestinations[key],mobile?.52:.55,.91)
          pos.lerp(projected,alignment)
          size=blend(size,size*.72,alignment)
        }
      }
      if(college>0){
        const destination=technology?campusSupports[piece.name]:campusSeats[i]
        const connect=ease((college-.04-(i%3)*.024)/.73)
        if(destination){
          const [tx,ty,tz,ts]=destination
          place(projected,tx,ty,tz)
          pos.lerp(projected,connect)
          pos.z-=1.3*Math.sin(Math.PI*connect)
          size=blend(size,ts,connect)
        }
      }
      if(finale>0){
        if(technology)size*=1-conclusion
        else{
          const [tx,ty,tz,ts]=closeEdges[i]
          place(projected,mobile?(tx<.5?-.055:1.055):tx,ty,tz)
          pos.lerp(projected,conclusion)
          size=blend(size,mobile?ts*.39:ts,conclusion)
        }
      }
      piece.visible=size>.012&&(!technology||emerge>.017)
      if(playground){
        body.enabled=project<.085&&(!technology||emerge>.42)
        if(!body.enabled){
          const damping=Math.exp(-dt*14)
          body.offset.multiplyScalar(damping);body.velocity.multiplyScalar(damping)
          body.tilt.multiplyScalar(damping);body.spin.multiplyScalar(damping)
          settling ||= body.offset.lengthSq()+body.tilt.lengthSq()>.000001
        }
      }
      piece.scale.setScalar(size)
      body.radius=specs[i].radius*size
      body.limit=mobile?1.00:1.63
    })

    const cursorScale=(cameraZ-.16)*tangent
    hand.x=pointer.x*cursorScale*aspect+camera.position.x*.22
    hand.y=pointer.y*cursorScale+camera.position.y*.12
    hand.vx=pointer.vx;hand.vy=pointer.vy;hand.time=pointer.time;hand.held=project<.085?pointer.held:null;hand.active=pointer.active&&project<.085
    hand.direct=playground
    hand.top=playground&&scroll>.64?cursorScale*.59:undefined
    if(playground&&hand.held!==null&&grabIndex===hand.held){
      worldPoint(pointer.x,pointer.y,forms[hand.held].position.z)
      hand.x=ray.x+grabOffset.x;hand.y=ray.y+grabOffset.y
    }
    const advance=()=>solver.advance(dt,hand,cursorScale*aspect*(mobile?.59:.38),cursorScale*.30,playground?ease(scroll/.68):unfold,now)
    if(!playground)moving=advance()
    forms.forEach((piece,i)=>{
      const body=solver.bodies[i]
      if(!piece.visible)return
      const technology=i>=objects.length, j=technology?i-objects.length:i
      const rest=tilts[j], next=sweepTilts[j]
      piece.position.copy(body.home).addScaledVector(projected.set(body.offset.x,body.offset.y,0),1)
      const delay=.81*ease(entrance/.27)*(1-ease((entrance-.24-.036*(i%4))/.62))
      const reveal=technology?ease((scroll-.37-.017*(j%4))/.43):0
      piece.rotation.set((technology?blend(.67,.05,reveal):blend(rest[0],next[0],unfold))+body.tilt.x+delay*.31,
        (technology?blend(j%2?.75:-.69,.08,reveal):blend(rest[1],next[1],unfold))+body.tilt.y-delay*.27,
        (technology?blend(j%2?.40:-.40,j%2?.08:-.08,reveal):blend(rest[2],next[2],unfold))+body.tilt.z+delay*(i%2?.24:-.27))
      if(project>0){
        const align=technology?selecting:attached
        piece.rotation.x=blend(piece.rotation.x,technology?.135:.42,align)
        piece.rotation.y=blend(piece.rotation.y,technology?-.21:(i%2?.32:-.31),align)
        piece.rotation.z=blend(piece.rotation.z,technology?0:(i===3?.28:-.19),align)
      }
      if(college>0){
        const align=ease(college/.8)
        piece.rotation.x=blend(piece.rotation.x,.14,align)
        piece.rotation.z=blend(piece.rotation.z,technology?0:(i%2?.28:-.29),align)
      }
      piece.updateMatrix()
      if(body.enabled===false)return
      contactProjection.multiplyMatrices(viewProjection,piece.matrix)
      body.contactScale = cursorScale/(-projected.copy(piece.position).applyMatrix4(camera.matrixWorldInverse).z*tangent)
      body.contactMin.fill(Infinity)
      body.contactMax.fill(-Infinity)
      for (const vertex of footprints[i]) {
        projected.copy(vertex).applyMatrix4(contactProjection)
        const x = projected.x*cursorScale*aspect, y = projected.y*cursorScale
        for (let axis=0; axis<contactAxes.length; axis++) {
          const direction = contactAxes[axis]
          const projection = x*direction.x+y*direction.y
          body.contactMin[axis] = Math.min(body.contactMin[axis],projection)
          body.contactMax[axis] = Math.max(body.contactMax[axis],projection)
        }
      }
      // Keep the visual footprints in a shared plane so depth never hides a visible collision.
      for (let axis=0; axis<contactAxes.length; axis++) {
        const shift = body.offset.dot(contactAxes[axis])*body.contactScale
        body.contactMin[axis] -= shift + .026
        body.contactMax[axis] -= shift - .026
      }
    })
    if(playground)moving=advance()||settling
    if(project<.085)solver.separate(now)
    forms.forEach((piece,i)=>{
      const body=solver.bodies[i]
      piece.position.copy(body.home).add(projected.set(body.offset.x,body.offset.y,0))
      projected.copy(piece.position).project(camera)
      const diameter=clamp(solver.bodies[i].radius*height/(piece.position.distanceTo(camera.position)*tangent)*1.02,44,width*.36)
      const x=clamp((projected.x+1)*width/2,12,width-12)
      const y=clamp((1-projected.y)*height/2,14,height-14)
      const button=controls[i]
      if(!button)return
      if(playground)button.hidden=body.enabled===false
      button.style.setProperty('--x',`${x.toFixed(1)}px`)
      button.style.setProperty('--y',`${y.toFixed(1)}px`)
      button.style.setProperty('--d',`${diameter.toFixed(1)}px`)
    })
    stage.style.setProperty('--unfold',unfold.toFixed(4))
    stage.toggleAttribute('data-settled',playground?timeline>.92:scroll>.92)
    if(playground){
      stage.style.setProperty('--departure',ease((scroll-.42)/.28).toFixed(4))
      stage.style.setProperty('--discovered',(ease((scroll-.44)/.23)*(1-ease((project-.018)/.10))).toFixed(4))
      if(exhibit?.imageReady)stage.setAttribute('data-screen-ready','')
      exhibit?.render(project,transfer,camera,place,mobile,width,height,ease(college/.43))
      campus?.render(college,place,mobile,Number(stage.dataset.collegeSelection??-1),conclusion)
    }

    if(timer){
      while(queries.length&&gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE)){
        const query=queries.shift()!
        if(!gl.getParameter(timer.GPU_DISJOINT_EXT)){
          gpu.push(Number(gl.getQueryParameter(query,gl.QUERY_RESULT))/1e6)
          if(gpu.length>1024)gpu.shift()
        }
        gl.deleteQuery(query)
      }
    }
    const query=timer&&queries.length<6&&counter++%4===0?gl.createQuery():null
    if(query&&timer)gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
    renderer.render(scene,camera)
    if(query&&timer){gl.endQuery(timer.TIME_ELAPSED_EXT);queries.push(query)}
    return true
  }

  function nudge(index:number, direction?:number){solver.nudge(index,direction);dirty=true}
  function place(out:T.Vector3,x:number,y:number,z:number){
    worldPoint(x*2-1,1-y*2,z)
    return out.copy(ray)
  }
  function worldPoint(x:number,y:number,z:number){
    ray.set(x,y,.5).unproject(camera).sub(camera.position)
    ray.multiplyScalar((z-camera.position.z)/ray.z).add(camera.position)
  }
  function grab(index:number,x:number,y:number){
    const piece=forms[index]
    if(!piece||bodies[index].enabled===false)return
    worldPoint(x,y,piece.position.z)
    grabOffset.set(piece.position.x-ray.x,piece.position.y-ray.y)
    grabIndex=index
  }
  function release(index:number,vx:number,vy:number){
    const scale=(cameraZ-forms[index].position.z)*tangent
    solver.release(index,vx*scale*aspect,vy*scale)
    grabIndex=null;dirty=true
  }
  function reset(){solver.reset();dirty=true}
  function replay(now:number){replayStart=now;dirty=true}
  function refresh(){dirty=true}
  function dispose(){
    disposed=true
    exhibit?.dispose()
    campus?.dispose()
    for(const geometry of modelGeometries)geometry.dispose()
    for(const material of Object.values(palette))material.dispose()
    for(const query of queries)gl.deleteQuery(query)
    for(const material of techMaterials)material.dispose()
    for(const map of techMaps)map.dispose()
    floorGeometry.dispose();floorMaterial.dispose();background.dispose();env.dispose();renderer.dispose()
    coolBackground?.dispose();projectBackground?.dispose();collegeBackground?.dispose();mixGeometry?.dispose();mixMaterial?.dispose();backgroundTarget?.dispose()
  }

  return {resize,render,reset,nudge,grab,release,replay,refresh,dispose,adapter,gpu,startup,inputLatency:solver.inputSamples,get density(){return density},get contacts(){return solver.contacts},get penetration(){return solver.penetration},
    get positions(){return forms.map(piece=>piece.position.toArray())},
    get offsets(){return solver.bodies.map(body=>[body.offset.length(),body.tilt.length()])}}
}
