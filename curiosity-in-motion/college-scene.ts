import * as T from 'three'
import { ease } from '../interaction-lab/physics'
import { collegeBranchPose, collegeSeats } from './college-layout'

type Place = (out: T.Vector3, x: number, y: number, z: number) => T.Vector3

const silhouettes = [
  [[-.53,-.13],[-.16,-.25],[.58,-.19],[.53,.24],[-.32,.28],[-.53,.08]],
  [[-.46,-.19],[-.17,-.37],[.55,-.11],[.35,.35],[-.13,.37],[-.46,.11]],
  [[-.47,-.23],[.46,-.25],[.52,-.05],[.31,.34],[-.30,.34],[-.47,.11]],
  [[-.35,-.28],[.14,-.35],[.47,-.11],[.49,.19],[.25,.34],[-.35,.21]],
]
const lerp = T.MathUtils.lerp
const calendarOutline=[[-.29,-.19],[.29,-.19],[.29,.17],[-.29,.17],[-.29,-.19]]
const featureMarks = [
  [calendarOutline,[[-.29,.061],[.29,.061]],[[-.14,.23],[-.14,.106]],[[.14,.23],[.14,.106]],
    ...[-.16,0,.16].flatMap(x=>[-.02,-.10].map(y=>[[x-.028,y],[x+.028,y]]))],
  [.13,-.01,-.15].flatMap(y=>[[[-.26,y],[-.19,y-.039],[-.112,y+.046]],[[-.027,y],[.27,y]]]),
  [[[-.25,-.16],[-.25,.18],[.22,.18],[.22,-.16],[-.25,-.16]],
    [[-.15,-.08],[.12,-.08]],[[-.15,0],[.12,0]],[[-.15,.08],[.12,.08]]],
  [[[-.22,-.102],[-.155,-.041],[-.148,.069],[-.099,.159],[0,.196],[.099,.159],[.148,.069],[.155,-.041],[.22,-.102],[-.22,-.102]],
    [[-.059,-.15],[0,-.182],[.059,-.15]]],
]

export function createCollege(scene: T.Scene) {
  const root = new T.Group()
  root.visible = false
  scene.add(root)
  const folded = silhouettes.map(vertices=>new T.ExtrudeGeometry(new T.Shape(vertices.map(([x,y])=>new T.Vector2(x,y))),
    {depth:.045,bevelEnabled:true,bevelSegments:4,bevelSize:.065,bevelThickness:.05,steps:1}))
  const glaze = new T.MeshPhysicalMaterial({color:0x91b2a3,metalness:.24,roughness:.32,clearcoat:.26,clearcoatRoughness:.28})
  const inset = new T.LineBasicMaterial({color:0x274642})
  const engravings=featureMarks.map(paths=>new T.BufferGeometry().setFromPoints(paths.flatMap(points=>
    points.slice(1).flatMap(([x,y],index)=>[
      new T.Vector3(points[index][0],points[index][1],.103),new T.Vector3(x,y,.103),
    ]),
  )))
  const wire = new T.LineBasicMaterial({color:0x8ab9ac,transparent:true,opacity:.7})
  const selectedWire = new T.LineBasicMaterial({color:0xefe4bd})
  const branches = Array.from({length:4},(_,i)=>{
    const node = new T.Group()
    const shell = new T.Mesh(folded[i],glaze)
    node.add(shell)
    node.add(new T.LineSegments(engravings[i],inset))
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(13*3),3))
    const line=new T.Line(geometry,wire)
    line.frustumCulled=false
    line.renderOrder=-1
    root.add(node,line)
    return {node,line,side:i<2?-1:1}
  })
  const anchor=new T.Vector3(), bend=new T.Vector3(), end=new T.Vector3(), temp=new T.Vector3()
  const curve=new T.QuadraticBezierCurve3(anchor,bend,end)

  function render(progress: number, place: Place, mobile: boolean, selected: number, departure=0) {
    root.visible=progress>.08&&departure<.99
    if(!root.visible)return
    root.scale.setScalar(1-.75*departure)
    root.position.z=-3*departure
    const seats=mobile?collegeSeats.mobile:collegeSeats.desktop
    branches.forEach(({node,line,side},i)=>{
      const open=ease((progress-.08-i*.020)/.32)
      const [x,y,organize]=collegeBranchPose(i,mobile,progress)
      const activate=ease((progress-.50-i*.025)/.29)
      const [sx,sy]=seats[i]
      place(node.position,x,y,lerp(-3.7,1.4,open))
      node.visible=open>.01
      node.scale.setScalar(open*(mobile?.25:.48)*(selected===i?1.16:1))
      node.rotation.set(lerp(i%2?.82:-.78,.14,organize),lerp(side*.89,side*.35,organize),lerp(side*.69,(i%2?.14:-.12),organize))
      line.visible=activate>.01&&departure<.44
      if(!line.visible)return
      line.material=selected===i?selectedWire:wire
      anchor.copy(node.position);anchor.z-=.21
      if(mobile){
        const top=i<2
        place(end,sx+(i%2?-.055:.055),top?.52:.59,-.52)
        place(bend,sx,top?.586:.665,.11)
      }else{
        const left=i<2
        place(end,left?.31:.69,i%2?.615:.401,-.27)
        place(bend,left?.18:.82,sy,.12)
      }
      const points=line.geometry.getAttribute('position')
      for(let j=0;j<points.count;j++){
        curve.getPoint(j/(points.count-1),temp)
        points.setXYZ(j,temp.x,temp.y,temp.z)
      }
      points.needsUpdate=true
      line.geometry.setDrawRange(0,Math.ceil(activate*points.count))
    })
  }

  function dispose(){
    for(const {line} of branches)line.geometry.dispose()
    for(const geometry of folded)geometry.dispose()
    for(const geometry of engravings)geometry.dispose()
    glaze.dispose();inset.dispose();wire.dispose();selectedWire.dispose()
    scene.remove(root)
  }

  return {root,render,dispose}
}
