import * as T from 'three'

export const technologies = [
  {id:'html5',label:'HTML',level:'Intermediate',mass:1.28,radius:.78,spin:.83},
  {id:'css3',label:'CSS',level:'Intermediate',mass:1.07,radius:.76,spin:.91},
  {id:'javascript',label:'JavaScript',level:'Intermediate',mass:1.77,radius:.87,spin:.62},
  {id:'react',label:'React',level:'Beginner',mass:.83,radius:.93,spin:1.20},
  {id:'nodejs',label:'Node.js',level:'Beginner',mass:1.35,radius:.83,spin:.75},
  {id:'express',label:'Express',level:'Beginner',mass:.96,radius:.84,spin:.94},
  {id:'mongodb',label:'MongoDB',level:'Beginner',mass:.68,radius:.80,spin:1.13},
  {id:'git',label:'Git',level:'Beginner',mass:1.07,radius:.77,spin:1.04},
] as const

type Technology = typeof technologies[number]['id']
const enamel = (color:number,roughness=.32) => new T.MeshPhysicalMaterial({
  color,roughness,metalness:.14,clearcoat:.26,clearcoatRoughness:.28,
})

function plaque(shape:T.Shape, depth:number,color:number,bevel=.075){
  const geometry=new T.ExtrudeGeometry(shape,{steps:1,depth,bevelEnabled:true,
    bevelSegments:5,bevelSize:bevel,bevelThickness:bevel,curveSegments:20})
  geometry.translate(0,0,-depth/2)
  return new T.Mesh(geometry,enamel(color))
}

function polygon(vertices:readonly (readonly [number,number])[]){
  const shape=new T.Shape()
  vertices.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y))
  shape.closePath()
  return shape
}

function pill(w:number,h:number){
  const x=w/2,y=h/2,r=Math.min(x,y)*.84
  const s=new T.Shape()
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r)
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y)
  s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);s.closePath()
  return s
}

function front(group:T.Group,id:Technology,width:number,height:number,z:number,mask=false){
  const surface=document.createElement('canvas')
  surface.width=192;surface.height=192
  const paint=surface.getContext('2d')!
  const shape=new T.PlaneGeometry(width,height)
  const map=new T.CanvasTexture(surface)
  map.colorSpace=T.SRGBColorSpace
  const badge=new T.Mesh(shape,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
  badge.position.z=z
  group.add(badge)
  const img=new Image()
  const ready=new Promise<void>(resolve=>{
    img.onload=()=>{
      if(id==='nodejs')paint.drawImage(img,17,47,158,98)
      else paint.drawImage(img,12,12,168,168)
      if(mask){paint.globalCompositeOperation='source-in';paint.fillStyle='#f2f4eb';paint.fillRect(0,0,192,192)}
      map.needsUpdate=true
      resolve()
    }
    img.onerror=()=>resolve()
  })
  img.src=id==='nodejs'?new URL('./nodejs-stacked-white.svg',import.meta.url).href:'/icons/skills/'+id+'.svg'
  return ready
}

function ring(angle:number){
  const path=new T.CatmullRomCurve3(Array.from({length:40},(_,i)=>{
    const turn=i/40*2*Math.PI
    return new T.Vector3(.83*Math.cos(turn),.295*Math.sin(turn),.08*Math.sin(turn)).applyAxisAngle(new T.Vector3(0,0,1),angle)
  }),true)
  return new T.TubeGeometry(path,52,.058,8,true)
}

export async function technologyMeshes(){
  const loading:Promise<void>[]=[]
  const pieces=technologies.map(({id})=>{
    const form=new T.Group()
    form.name=id
    form.userData.technology=id
    if(id==='html5'||id==='css3'){
      form.add(plaque(polygon([[-.63,.69],[.63,.69],[.53,-.47],[0,-.68],[-.53,-.47]]),.24,
        id==='html5'?0xc75b3c:0x456ead,.06))
      loading.push(front(form,id,1.57,1.59,.185))
    }else if(id==='javascript'){
      form.add(plaque(polygon([[-.68,-.68],[.68,-.68],[.68,.68],[-.68,.68]]),.39,0xc99436,.115))
      loading.push(front(form,id,1.60,1.60,.316))
    }else if(id==='react'){
      const material=enamel(0x7ec5da,.18)
      for(const angle of [0,Math.PI/3,2*Math.PI/3])form.add(new T.Mesh(ring(angle),material))
      form.add(new T.Mesh(new T.IcosahedronGeometry(.144,2),enamel(0xbeeff5,.20)))
    }else if(id==='nodejs'){
      const vertices=Array.from({length:6},(_,i)=>[Math.sin(i*Math.PI/3)*.78,Math.cos(i*Math.PI/3)*.78] as [number,number])
      form.add(plaque(polygon(vertices),.29,0x326343,.095))
      loading.push(front(form,id,1.59,1.66,.244))
    }else if(id==='express'){
      form.add(plaque(pill(1.58,.89),.33,0x464e56,.11))
      loading.push(front(form,id,1.29,.96,.277,true))
    }else if(id==='mongodb'){
      const leaf=new T.Shape()
      leaf.moveTo(0,-.91)
      leaf.bezierCurveTo(-.07,-.68,-.47,-.30,-.45,.02)
      leaf.bezierCurveTo(-.44,.33,-.14,.59,0,.91)
      leaf.bezierCurveTo(.13,.61,.46,.32,.45,.03)
      leaf.bezierCurveTo(.46,-.25,.19,-.56,.035,-.70)
      leaf.lineTo(.015,-.93);leaf.closePath()
      form.add(plaque(leaf,.19,0x47a970,.095))
      const rib=new T.CatmullRomCurve3([new T.Vector3(.014,-.68,.20),new T.Vector3(0,-.18,.202),new T.Vector3(-.036,.57,.176)])
      form.add(new T.Mesh(new T.TubeGeometry(rib,12,.014,6,false),enamel(0xa4d6a7)))
    }else{
      form.add(plaque(polygon([[0,.75],[.75,0],[0,-.75],[-.75,0]]),.26,0xc95740,.085))
      const inlay=enamel(0xffefe0,.32)
      const nodes=[[-.46,.37],[-.13,.06],[.25,-.25],[-.13,-.43]].map(([x,y])=>new T.Vector3(x,y,.226))
      for(const [from,to] of [[0,1],[1,2],[1,3]]){
        form.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(nodes[from],nodes[to]),1,.029,8,false),inlay))
      }
      for(const node of nodes.slice(1)){
        const stud=new T.Mesh(new T.SphereGeometry(.075,12,8),inlay)
        stud.position.copy(node)
        stud.scale.z=.42
        form.add(stud)
      }
    }
    return form
  })
  await Promise.all(loading)
  return pieces
}
