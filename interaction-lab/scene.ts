import * as T from 'three'
import { ConvexHull } from 'three/addons/math/ConvexHull.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clamp, contactAxes, ease, makeBody, makeSolver } from './physics'
import type { Hand } from './physics'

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
const broad: View[] = [[.176,.276,.32,1.14],[.786,.259,.10,1.2],[.222,.747,.39,.99],[.837,.737,.11,1.2],[.960,.450,.66,.76],[.091,.534,-.10,.86],[.625,.805,-.94,.59],[.549,.136,-1.65,.55]]
const narrow: View[] = [[.21,.19,.22,.54],[.792,.163,.09,.53],[.160,.797,.22,.465],[.783,.775,.08,.56],[.979,.442,.45,.37],[.115,.336,.09,.32],[.384,.885,-.27,.325],[.564,.112,-.65,.29]]
const sweptBroad: View[] = [[.232,.778,.77,.98],[.715,.620,-.05,1.19],[.390,.635,1.05,.98],[.602,.777,.18,.99],[.871,.558,-.83,.67],[.090,.868,.37,.68],[.771,.802,.75,.60],[.899,.704,-1,.48]]
const sweptNarrow: View[] = [[.252,.660,.5,.49],[.718,.589,-.36,.47],[.435,.770,.88,.48],[.764,.758,.42,.47],[.932,.537,-.56,.34],[.07,.751,.37,.33],[.537,.875,.7,.39],[.881,.864,-.51,.33]]
const tilts: Angles[] = [[.34,-.54,-.37],[-.24,-.5,.28],[.55,.29,-.36],[.45,-.22,.27],[-.32,-.47,-.37],[-.5,.48,-.18],[.39,.42,.19],[.40,.15,.73]]
const sweepTilts: Angles[] = [[.74,.26,-.39],[.8,-.15,.28],[.35,-.49,.02],[.72,-.54,-.65],[.47,.28,-.35],[.54,-.54,.2],[.65,-.37,.65],[-.58,.10,.72]]
const fov=35, cameraZ=12.5, tangent=Math.tan(fov*Math.PI/360)
const blend=T.MathUtils.lerp

function fieldBackground(cool=false){
  const surface=document.createElement('canvas')
  surface.width=512;surface.height=384
  const ctx=surface.getContext('2d')!
  const base=ctx.createLinearGradient(0,0,378,384)
  base.addColorStop(0,cool?'#0e2534':'#211728');base.addColorStop(.53,cool?'#1b404c':'#33243c');base.addColorStop(1,cool?'#12202e':'#181320')
  ctx.fillStyle=base;ctx.fillRect(0,0,512,384)
  const soft=(x:number,y:number,r:number,rgba:string)=>{
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,rgba);gradient.addColorStop(1,'#00000000')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,512,384)
  }
  soft(398,98,236,cool?'#51929885':'#78618c85');soft(125,339,235,cool?'#486d905a':'#8a55405a');soft(258,192,214,'#110d2088')
  const texture=new T.CanvasTexture(surface)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

function studioEnvironment(renderer:T.WebGLRenderer){
  const dome=new T.Scene()
  dome.background=new T.Color(.27,.21,.31)
  const panels=[
    {position:[-3.2,5.5,5.8],size:[4.6,3.2],color:[4.8,3.17,2.35]},
    {position:[5.1,3.7,-3.9],size:[3.1,5.8],color:[2.8,3.15,5.9]},
    {position:[-5.1,-.7,3.9],size:[1.65,5.5],color:[4.4,2.07,1.42]},
    {position:[2.8,-2.0,6.1],size:[2.0,2.35],color:[1.30,1.15,1.5]},
    {position:[0,6.6,-1.2],size:[5,1.4],color:[3.2,2.65,4.04]},
  ]
  for(const {position,size,color} of panels){
    const mesh=new T.Mesh(new T.PlaneGeometry(...size as [number,number]),new T.MeshBasicMaterial({color:new T.Color(...color as [number,number,number])}))
    mesh.position.set(...position as [number,number,number])
    mesh.lookAt(0,0,0)
    dome.add(mesh)
  }
  const pmrem=new T.PMREMGenerator(renderer)
  const baked=pmrem.fromScene(dome,.075,.1,30,{size:128})
  for(const mesh of dome.children as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]){mesh.geometry.dispose();mesh.material.dispose()}
  pmrem.dispose()
  return baked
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
  const coolBackground=playground?fieldBackground(true):null
  const warmTint=new T.Color(0xffded2), coolTint=new T.Color(0xd6f4f8)
  const warmRim=new T.Color(0xe0cbff), coolRim=new T.Color(0x96e4e7)
  const mixScene=playground?new T.Scene():null
  const mixCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const mixGeometry=mixScene?new T.PlaneGeometry(2,2):null
  const mixMaterial=mixScene?new T.ShaderMaterial({
    uniforms:{warm:{value:background},cool:{value:coolBackground},amount:{value:0}},
    vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,.999,1.0);}',
    fragmentShader:`varying vec2 tex;uniform sampler2D warm,cool;uniform float amount;
      void main(){gl_FragColor=mix(texture2D(warm,tex),texture2D(cool,tex),amount);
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
  const env=studioEnvironment(renderer)
  startupStage('Studio environment')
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

  const timer=profile?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null
  const queries:WebGLQuery[]=[]
  const gpu:number[]=[]
  let counter=0
  let colorProgress=-1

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

  function render(scroll:number, entrance:number, dt:number, pointer:Hand, now:number){
    if (!dirty&&!moving&&scroll===lastScroll&&entrance===lastEntrance&&pointer.time===lastTime&&pointer.active===lastActive&&pointer.held===lastHeld) return false
    dirty=false;lastScroll=scroll;lastEntrance=entrance;lastTime=pointer.time;lastActive=pointer.active;lastHeld=pointer.held
    const gatherScroll=playground?clamp(scroll/.43):scroll
    const unfold=ease(gatherScroll)
    const discover=playground?ease((scroll-.39)/.46):0
    const cool=playground?ease((scroll-.42)/.54):0
    if(backgroundTarget&&mixScene&&mixMaterial&&cool!==colorProgress){
      colorProgress=cool
      mixMaterial.uniforms.amount.value=cool
      renderer.setRenderTarget(backgroundTarget)
      renderer.render(mixScene,mixCamera)
      renderer.setRenderTarget(null)
      scene.background=backgroundTarget.texture
      key.color.copy(warmTint).lerp(coolTint,cool)
      rim.color.copy(warmRim).lerp(coolRim,cool)
    }
    camera.position.set(-.49*unfold,.075+.38*unfold,cameraZ+.52*unfold)
    camera.lookAt(keyTarget.set(.13*unfold,-.28*unfold,0))
    camera.updateMatrixWorld()
    viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const start=mobile?narrow:broad
    const end=mobile?sweptNarrow:sweptBroad
    const support=mobile?mobileGuideEnd:guideEnd
    const techSeats=mobile?technologyMobile:technologyEnd
    forms.forEach((piece,i)=>{
      const technology=i>=objects.length
      const key=technology?i-objects.length:i
      const [x,y,z,s]=technology?end[key]:start[i]
      const [gx,gy,gz,gs]=technology?techSeats[key]:support[i]
      const [ex,ey,ez,es]=end[key]
      const group=ease((gatherScroll-.035*(i%3))/(.87+.025*(i%4)))
      const emerge=ease((scroll-.447-.020*(key%4))/.395)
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
      const size=technology?gs*emerge:blend(blend(s,es,group),gs,discover)
      piece.visible=!technology||emerge>.017
      if(playground){
        body.enabled=!technology||emerge>.42
        if(technology&&!body.enabled){body.offset.setScalar(0);body.velocity.setScalar(0);body.tilt.setScalar(0);body.spin.setScalar(0)}
      }
      piece.scale.setScalar(size)
      body.radius=specs[i].radius*size
      body.limit=mobile?1.00:1.63
    })

    const cursorScale=(cameraZ-.16)*tangent
    hand.x=pointer.x*cursorScale*aspect+camera.position.x*.22
    hand.y=pointer.y*cursorScale+camera.position.y*.12
    hand.vx=pointer.vx;hand.vy=pointer.vy;hand.time=pointer.time;hand.held=pointer.held;hand.active=pointer.active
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
      const reveal=technology?ease((scroll-.447-.020*(j%4))/.40):0
      piece.rotation.set((technology?blend(.67,.05,reveal):blend(rest[0],next[0],unfold))+body.tilt.x+delay*.31,
        (technology?blend(j%2?.75:-.69,.08,reveal):blend(rest[1],next[1],unfold))+body.tilt.y-delay*.27,
        (technology?blend(j%2?.40:-.40,j%2?.08:-.08,reveal):blend(rest[2],next[2],unfold))+body.tilt.z+delay*(i%2?.24:-.27))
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
    if(playground)moving=advance()
    solver.separate(now)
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
    stage.toggleAttribute('data-settled',scroll>.92)
    if(playground){
      stage.style.setProperty('--departure',ease((scroll-.315)/.30).toFixed(4))
      stage.style.setProperty('--discovered',ease((scroll-.62)/.22).toFixed(4))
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
  function dispose(){
    for(const geometry of modelGeometries)geometry.dispose()
    for(const material of Object.values(palette))material.dispose()
    for(const query of queries)gl.deleteQuery(query)
    for(const material of techMaterials)material.dispose()
    for(const map of techMaps)map.dispose()
    floorGeometry.dispose();floorMaterial.dispose();background.dispose();env.dispose();renderer.dispose()
    coolBackground?.dispose();mixGeometry?.dispose();mixMaterial?.dispose();backgroundTarget?.dispose()
  }

  return {resize,render,reset,nudge,grab,release,dispose,adapter,gpu,startup,inputLatency:solver.inputSamples,get density(){return density},get contacts(){return solver.contacts},get penetration(){return solver.penetration},
    get positions(){return forms.map(piece=>piece.position.toArray())},
    get offsets(){return solver.bodies.map(body=>[body.offset.length(),body.tilt.length()])}}
}
