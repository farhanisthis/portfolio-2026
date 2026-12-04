import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ease } from '../interaction-lab/physics'
import { projectArrival } from './timeline'

const image = '/projects/clipme.webp'
const dimensions = { width: 2.50, height: 2.50*482/1008 }
const edge = (color: number, metalness: number) => new T.MeshPhysicalMaterial({
  color,metalness,roughness:.32,clearcoat:.26,clearcoatRoughness:.28,
})
const lerp = T.MathUtils.lerp
type Place = (out: T.Vector3, x: number, y: number, z: number) => T.Vector3

export function createClipMe(scene: T.Scene) {
  const assembly = new T.Group()
  assembly.visible = false
  scene.add(assembly)
  const housing = edge(0x8d849b, .73)
  const graphite = edge(0x202032, .38)
  const porcelain = edge(0xddd1f0, .30)
  const lavender = edge(0x775caa, .40)
  const trace = new T.MeshBasicMaterial({color:0xc3aeed, transparent:true, opacity:0, depthWrite:false})
  const panel = new T.MeshBasicMaterial({color:0x182442})
  const preview = new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,transparent:true,depthWrite:false})
  const line = new T.Mesh(new T.BufferGeometry(),trace)
  assembly.add(line)
  const source = new T.Group(), destination = new T.Group(), clipboard = new T.Group()
  assembly.add(source,destination,clipboard)

  function box(parent: T.Group, w: number, h: number, d: number, radius: number, material: T.Material, x=0, y=0, z=0) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w,h,d,3,radius),material)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }

  box(source,.78,1.46,.145,.09,housing)
  box(source,.713,1.392,.04,.02,graphite,0,0,.075)
  box(source,.656,1.28,.026,.013,panel,0,0,.098)
  box(source,.153,.025,.010,.005,housing,0,.585,.117)
  box(source,.162,.019,.010,.005,porcelain,0,-.575,.117)
  for(const [i,width] of [.36,.29,.31].entries()){
    box(source,width,.026,.018,.009,lavender,0,.14-i*.105,.121)
  }
  box(destination,2.67,1.46,.166,.115,housing)
  box(destination,2.595,1.38,.05,.026,graphite,0,0,.088)
  box(destination,.11,.019,.012,.006,housing,0,.662,.122)
  const screen = new T.Mesh(new T.PlaneGeometry(dimensions.width,dimensions.height), preview)
  screen.position.z=.118
  destination.add(screen)
  const curtain = new T.Mesh(new T.PlaneGeometry(dimensions.width,dimensions.height),panel)
  curtain.position.z=.12
  destination.add(curtain)
  const wake=new T.Mesh(new T.PlaneGeometry(.014,dimensions.height),new T.MeshBasicMaterial({color:0xad91ed}))
  wake.position.z=.122
  destination.add(wake)

  box(clipboard,.38,.46,.073,.033,lavender)
  box(clipboard,.307,.35,.034,.016,porcelain,0,-.022,.048)
  box(clipboard,.18,.084,.055,.022,housing,0,.188,.064)
  for(const [i,width] of [.17,.14,.168].entries()) {
    box(clipboard,width,.014,.012,.006,lavender,0,.052-i*.071,.071)
  }

  let recording: T.Texture | undefined, disposed=false
  async function prepare() {
    try{
      const texture=await new T.TextureLoader().loadAsync(image)
      if(disposed){texture.dispose();return false}
      texture.colorSpace=T.SRGBColorSpace
      texture.anisotropy=4
      recording=texture
      preview.map=texture
      preview.needsUpdate=true
      return true
    }catch{
      return false
    }
  }

  const start=new T.Vector3(), end=new T.Vector3(), middle=new T.Vector3()
  const point=new T.Vector3(), ahead=new T.Vector3()
  const curve=new T.QuadraticBezierCurve3(start,middle,end)
  const nodes=40
  let lastAspect=0,lastWidth=0,lastHeight=0
  const reference=new T.Vector3()

  function render(progress: number, transfer: number, camera: T.PerspectiveCamera, place: Place, mobile: boolean, width: number, height: number, departure=0) {
    assembly.visible=progress>.085&&departure<.998
    if(!assembly.visible)return
    assembly.position.set((mobile?.65:1.25)*departure,.61*departure,-4.2*departure)
    assembly.rotation.set(.14*departure,-.67*departure,-.13*departure)
    assembly.scale.setScalar(1-.82*departure)
    const seat=ease((progress-.085)/.40)
    const straight=ease((progress-.50)/.43)
    const sourceX=mobile?.215:.238, sourceY=mobile?.482:.498
    const destinationX=mobile?.638:.642, destinationY=mobile?.495:.508
    const destWidth=mobile?.615:Math.min(.359,1.05*height/width)
    place(source.position,sourceX,sourceY+(.17*(1-seat)),-1.5+2.28*seat)
    place(destination.position,destinationX,destinationY+(.15*(1-seat)),-2.5+4.12*seat)
    place(reference,destinationX+destWidth/2,destinationY,destination.position.z)
    const destinationScale=2*destination.position.distanceTo(reference)/2.67
    const sourceScale=destinationScale*(mobile?.63:.80)
    source.scale.setScalar(sourceScale*lerp(.45,1,seat))
    destination.scale.setScalar(destinationScale*lerp(.38,1,seat))
    source.rotation.set(lerp(-.28,-.044,seat),lerp(.88,.30,seat),lerp(-.26,-.08,seat))
    destination.rotation.set(lerp(-.21,.025,straight),lerp(-.57,-.126,straight),lerp(.075,.012,straight))
    start.copy(source.position);start.x+=sourceScale*.29;start.z+=sourceScale*.21;start.y+=sourceScale*.08
    end.copy(destination.position);end.x-=destinationScale*1.19;end.z+=destinationScale*.19;end.y+=destinationScale*.19
    middle.copy(start).lerp(end,.47)
    middle.y+=mobile?.50:.96
    middle.z+=mobile?.76:1.58

    // Reserve the line geometry for the final device alignment. During assembly its
    // changing endpoints follow the housings instead of drawing a second connection.
    const updateLine=progress<.51||lastAspect!==camera.aspect||width!==lastWidth||height!==lastHeight||line.userData.progress!==progress
    if(updateLine){
      lastAspect=camera.aspect;lastWidth=width;lastHeight=height;line.userData.progress=progress
      line.geometry.dispose()
      line.geometry=new T.TubeGeometry(curve,nodes,mobile?.010:.017,5,false)
    }
    const traceProgress=ease((progress-.19)/.33)
    line.geometry.setDrawRange(0,Math.floor(traceProgress*nodes)*5*6)
    trace.opacity=.72*seat

    const t=ease((transfer-.40)/.37)
    curve.getPoint(t,clipboard.position)
    curve.getPoint(Math.min(1,t+.032),ahead)
    ahead.sub(clipboard.position)
    clipboard.rotation.set(.1,-.22,lerp(.25,-.15,t)+Math.atan2(ahead.y,ahead.x)*.12)
    const lift=ease((transfer-.34)/.095)
    const dock=ease((transfer-.704)/.111)
    clipboard.scale.setScalar(Math.max(.001,sourceScale*lift*(1-dock)*1.19))
    clipboard.visible=lift>.004 && dock<.998

    const reveal=recording?projectArrival(transfer):0
    curtain.scale.x=Math.max(.001,1-reveal)
    curtain.position.x=dimensions.width*reveal/2
    screen.visible=Boolean(recording)
    curtain.visible=reveal<.999
    wake.visible=reveal>.015&&reveal<.985
    wake.position.x=-dimensions.width/2+dimensions.width*reveal
  }

  function dispose(){
    disposed=true
    assembly.traverse(object=>{
      if(object instanceof T.Mesh){
        object.geometry.dispose()
        ;(object.material as T.Material).dispose()
      }
    })
    recording?.dispose()
    scene.remove(assembly)
  }

  return {assembly,prepare,render,dispose,get imageReady(){return Boolean(recording)}}
}
