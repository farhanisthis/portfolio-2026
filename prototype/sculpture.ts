import * as THREE from 'three'
import { ease, mix } from '../src/path'

type Knot = [x: number, y: number, z: number, radius: number]
type Shape = Knot[]
const hero: Shape[] = [
  [[.74,.77,-.63,.03],[.79,.73,.1,.052],[.849,.642,.68,.084],[.816,.541,1.01,.112],
    [.728,.477,1.29,.097],[.683,.389,.81,.083],[.733,.277,.45,.073],[.837,.251,.44,.049],[.884,.31,-.33,.020]],
  [[.764,.67,-1.03,.025],[.729,.665,-.89,.031],[.691,.645,-.65,.038],[.667,.605,-.34,.042],
    [.689,.552,-.13,.042],[.748,.501,-.17,.042],[.800,.458,-.23,.035],[.818,.413,-.27,.029],[.809,.388,-.32,.017]],
  [[.905,.458,-.22,.011],[.915,.470,-.04,.016],[.92,.485,.14,.022],[.922,.499,.29,.025],
    [.920,.519,.38,.026],[.915,.537,.31,.023],[.909,.552,.18,.018],[.900,.564,.10,.012],[.895,.571,-.05,.007]],
]
const journey: Shape[] = [
  [[.11,.75,-.4,.005],[.19,.70,.12,.042],[.29,.68,.36,.055],[.39,.68,.44,.045],
    [.49,.64,.18,.026],[.59,.57,-.3,.027],[.69,.54,.45,.049],[.78,.54,.75,.045],[.88,.52,-.3,.004]],
  [[.19,.73,-.4,.003],[.24,.74,-.3,.012],[.30,.73,.4,.023],[.36,.74,.3,.015],
    [.46,.73,.17,.012],[.57,.66,-.1,.011],[.66,.60,.2,.017],[.76,.58,.46,.017],[.82,.58,-.3,.004]],
  [[.67,.60,-.5,.001],[.70,.60,-.4,.006],[.73,.60,-.3,.009],[.75,.60,0,.011],[.77,.60,.1,.01],
    [.79,.60,.05,.008],[.81,.60,-.2,.007],[.83,.59,-.3,.004],[.85,.58,-.5,.001]],
]
const approach: Shape[] = [
  [[.133,.695,-.35,.011],[.150,.669,-.25,.025],[.167,.640,-.11,.043],[.185,.625,.03,.054],
    [.207,.628,.15,.050],[.228,.644,.24,.036],[.246,.659,.28,.028],[.260,.672,.31,.021],[.270,.680,.34,.012]],
  [[.389,.651,-.24,.011],[.412,.658,-.14,.022],[.437,.664,-.03,.030],[.467,.668,.07,.035],
    [.503,.673,.14,.040],[.539,.674,.15,.041],[.572,.668,.14,.034],[.598,.659,.10,.022],[.615,.650,.06,.010]],
  [[.708,.691,-.42,.010],[.728,.680,-.37,.017],[.747,.656,-.25,.026],[.765,.635,-.10,.038],
    [.787,.623,.03,.050],[.810,.629,.11,.054],[.830,.646,.12,.045],[.847,.666,.06,.026],[.859,.681,-.05,.011]],
]
const xGroups = [.205,.50,.795]
const skills: Shape[] = xGroups.map((x, i) => [
  [x-.115,.65,.1,.008],[x-.121,.69,.36,.018],[x-.105,.74,.5,.028],[x-.054,.75,.72,.026],
  [x,.75,.85,.024],[x+.062,.74,.6,.027],[x+.106,.71,.28,.023],[x+.125,.67,.11,.016],[x+.112,.633,-.5,.007],
].map(([x,y,z,r],k) => [x, y - Math.sin(k*.64+i)*.026*i, z + .21*Math.sin(k*.5+i), r]) as Shape)
const closing: Shape[] = [
  [[.135,.617,-.4,.008],[.194,.736,.1,.033],[.300,.817,.47,.056],[.405,.830,.63,.067],
    [.52,.797,.86,.06],[.64,.759,1.02,.073],[.751,.73,.64,.066],[.829,.644,.71,.063],[.878,.463,-.33,.004]],
  [[.311,.857,-.4,.004],[.408,.889,.1,.018],[.497,.892,.63,.026],[.58,.866,.81,.039],
    [.66,.824,.93,.033],[.724,.800,.82,.026],[.787,.787,.42,.023],[.826,.736,.26,.012],[.84,.695,-.14,.002]],
  [[.887,.420,-.9,.001],[.890,.409,-.6,.004],[.894,.396,-.25,.009],[.897,.383,0,.012],
    [.897,.37,.1,.012],[.894,.362,.03,.010],[.890,.356,-.1,.007],[.884,.35,-.5,.003],[.879,.345,-.7,.001]],
]

const rows = 112
const sides = 24
const focal = Math.tan(THREE.MathUtils.degToRad(35 / 2))
const cameraZ = 12

export function exhibitBox(width: number, height: number) {
  const w = Math.min(width * .643, height * 1.02, 950)
  const h = w * 482 / 1008
  return { w, h, left: width * .554 - w / 2, top: height * .577 - h / 2 }
}

function gallery(width: number, height: number, sweep: number): Shape[] {
  const box = exhibitBox(width, height)
  const left = (box.left - 5) / width
  const right = (box.left + box.w + 5) / width
  const top = (box.top - 6) / height
  const bottom = (box.top + box.h + 8) / height
  const middle = (left + right) / 2
  const gap = 16 / width
  const corner = 13 / height
  const edge = mix(top, bottom, sweep)
  return [
    [[left+.05,bottom,-.3,.007],[left+gap,bottom,.11,.009],[left,bottom-corner,.23,.010],
      [left,top+corner,.31,.009],[left+gap,top,.37,.009],[right-gap,top,.41,.010],
      [right,top+corner,.35,.009],[right,bottom-corner,.37,.011],[right-gap,bottom,.34,.007]],
    [[left-.026,edge+.005,-.55,.003],[left+.014,edge,.12,.016],[mix(left,right,.18),edge,.18,.018],
      [mix(left,right,.33),edge,.23,.014],[middle,edge,.43,.022],[mix(left,right,.66),edge,.48,.017],
      [mix(left,right,.80),edge,.47,.023],[right-.016,edge,.29,.015],[right+.035,edge+.014,-.7,.004]],
    [[middle+.02,bottom+.034,-1,.002],[middle+.05,bottom+.038,-.3,.006],[middle+.08,bottom+.039,-.2,.007],
      [middle+.12,bottom+.039,.05,.009],[middle+.16,bottom+.039,.18,.012],[right-.023,bottom+.035,.14,.01],
      [right,bottom+.027,-.2,.006],[right+.011,bottom+.012,-.5,.004],[right+.018,bottom+.003,-.8,.001]],
  ]
}

function blend(a: Shape[], b: Shape[], amount: number): Shape[] {
  return a.map((shape,i) => shape.map((knot,j) =>
    knot.map((value,k) => mix(value,b[i][j][k],amount)) as Knot))
}

export function projection() {
  return new THREE.PerspectiveCamera(35, 1, .1, 50)
}

export function phase(progress: number) {
  const exit = ease(.684,.708,progress)
  return {
    journey: ease(.095,.264,progress),
    approach: ease(.325,.451,progress),
    project: ease(.467,.573,progress),
    sweep: ease(.552,.654,progress)*(1-exit),
    skills: ease(.691,.808,progress),
    closing: ease(.862,.966,progress),
  }
}

const vertex = `
  varying vec3 normalEye, positionEye, positionWorld;
  attribute float vBody;
  varying float body;
  void main() {
    vec4 eye = modelViewMatrix * vec4(position,1.);
    positionEye = eye.xyz;
    positionWorld = position;
    normalEye = normalize(normalMatrix * normal);
    body = vBody;
    gl_Position = projectionMatrix * eye;
  }
`
const fragment = `
  varying vec3 normalEye, positionEye, positionWorld;
  varying float body;
  uniform float formation;
  void main() {
    if (formation < 1.) {
      float grain = fract(sin(dot(floor(positionWorld*170.),vec3(12.9898,78.233,39.425)))*43758.5453);
      if (grain > formation) discard;
    }
    vec3 n = normalize(normalEye);
    vec3 v = normalize(-positionEye);
    vec3 r = reflect(-v,n);
    float facing = max(0.,dot(n,v));
    float fresnel = .055 + .945 * pow(1.-facing,4.1);
    vec3 ray = refract(-v,n,1./1.44);
    float softbox = exp(-pow((r.x + .53*r.y + .32)*3.5,2.)) * smoothstep(-.43,.55,r.y);
    float strip = exp(-pow((r.x - .27*r.y - .57)*8.,2.))*smoothstep(-.49,.02,r.y);
    float diffuse = exp(-pow((r.y + .55 + .18*r.x)*3.,2.));
    vec3 blue = vec3(.12,.29,.98), violet = vec3(.38,.19,.91);
    vec3 plum = vec3(.85,.12,.47), amber = vec3(.94,.38,.12);
    float axis = clamp(.5 + .17*r.x + .15*ray.y + .033*positionWorld.x - .081*positionWorld.y,0.,1.);
    vec3 tint = mix(blue,violet,smoothstep(.10,.51,axis));
    tint = mix(tint,plum,smoothstep(.42,.67,axis));
    tint = mix(tint,amber,smoothstep(.60,.89,axis));
    float thickness = (.14 + 1.3 * body) * (.38 + .62*facing);
    float caustic = exp(-pow((dot(ray.xy,vec2(.6,1.)) + .44 + .07*sin(positionWorld.x*2.1))*6.8,2.)) * facing;
    vec3 transmitted = tint * exp(-thickness*vec3(2.8,2.9,1.9)) * (.017 + .032*caustic);
    float satin = .21*softbox + .15*strip + .040*diffuse;
    vec3 color = transmitted + tint*(.82*fresnel + satin + .21*caustic);
    color += vec3(.63,.74,.91) * softbox * (.10 + .22*fresnel);
    color += vec3(1.,.60,.34) * strip * (.06 + .19*fresnel);
    gl_FragColor = vec4(color,1.);
    #include <colorspace_fragment>
  }
`

function createMesh(material: THREE.Material) {
  const size = (rows+1)*sides
  const geometry = new THREE.BufferGeometry()
  const positions = new THREE.BufferAttribute(new Float32Array(size*3),3).setUsage(THREE.DynamicDrawUsage)
  const body = new THREE.BufferAttribute(new Float32Array(size),1).setUsage(THREE.DynamicDrawUsage)
  const indices: number[] = []
  for(let row=0; row<rows; row++) for(let side=0; side<sides; side++){
    const a=row*sides+side
    const b=row*sides+(side+1)%sides
    indices.push(a,a+sides,b,b,a+sides,b+sides)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',positions)
  geometry.setAttribute('vBody',body)
  const mesh = new THREE.Mesh(geometry,material)
  mesh.frustumCulled = false
  return { geometry, positions, body, mesh }
}

export function createSculpture() {
  const material = new THREE.ShaderMaterial({
    uniforms: { formation: {value: 0} }, vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide,
  })
  const surfaces = hero.map(() => createMesh(material))
  const point = new THREE.Vector3()
  const tangent = new THREE.Vector3()
  const previousTangent = new THREE.Vector3()
  const rotation = new THREE.Quaternion()
  const right = new THREE.Vector3()
  const up = new THREE.Vector3(0,0,1)
  const depth = new THREE.Vector3()
  let paths: THREE.CatmullRomCurve3[] = []

  function update(progress: number, width: number, height: number, entrance = 1) {
    const timing = phase(progress)
    const aspect = width / height
    let shapes = blend(hero,journey,timing.journey)
    shapes = blend(shapes,approach,timing.approach)
    shapes = blend(shapes,gallery(width,height,timing.sweep),timing.project)
    shapes = blend(shapes,skills,timing.skills)
    shapes = blend(shapes,closing,timing.closing)
    const active = Math.sin(Math.PI * timing.journey) + Math.sin(Math.PI * timing.skills) + Math.sin(Math.PI * timing.closing)
    paths = shapes.map((shape,index) => {
      const source = shape.map(([x,y,z], knot) => {
        const unit=2*(cameraZ-z)*focal
        const drift=Math.sin(knot*.81+index)*.022*active
        return new THREE.Vector3((x-.5+drift)*aspect*unit,(.5-y)*unit,z)
      })
      return new THREE.CatmullRomCurve3(source,false,'centripetal')
    })
    surfaces.forEach((surface,index) => {
      const shape=shapes[index]
      const curve=paths[index]
      for(let row=0; row<=rows; row++){
        const u=row/rows
        const segment=Math.min(shape.length-2,Math.floor(u*(shape.length-1)))
        const interior=u*(shape.length-1)-segment
        const radius=mix(shape[segment][3],shape[segment+1][3],ease(0,1,interior))
        const cap=Math.min(1,u*15,(1-u)*15)
        const tip=Math.sqrt(cap*(2-cap))
        curve.getPoint(u,point)
        curve.getTangent(u,tangent)
        if(row===0) right.crossVectors(tangent,up).normalize()
        else right.applyQuaternion(rotation.setFromUnitVectors(previousTangent,tangent))
        previousTangent.copy(tangent)
        depth.crossVectors(right,tangent).normalize()
        const base = Math.max(.001,radius*tip*7.25)
        const squeeze = 1-.57*timing.project*(1-timing.skills)+.12*Math.sin(u*15)*(.9-timing.project)
        for(let side=0; side<sides; side++){
          const angle=side*Math.PI*2/sides
          const lateral=base*Math.cos(angle)*(1+.043*Math.sin(u*26-angle*3+entrance*1.2))
          const h=base*Math.sin(angle)*squeeze
          const id=row*sides+side
          surface.positions.setXYZ(id,point.x+right.x*lateral+depth.x*h,
            point.y+right.y*lateral+depth.y*h,point.z+right.z*lateral+depth.z*h)
          surface.body.setX(id,Math.min(1,base))
        }
      }
      surface.positions.needsUpdate=true
      surface.body.needsUpdate=true
      surface.geometry.computeVertexNormals()
    })
  }

  return {
    surfaces, update, material, xGroups,
    locate(group:number, t:number, result:THREE.Vector3) { return paths[group].getPoint(t,result) },
    dispose() { surfaces.forEach(surface=>surface.geometry.dispose()); material.dispose() },
    cameraZ,
  }
}
