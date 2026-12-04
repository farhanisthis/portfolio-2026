import * as T from 'three'

const size=128, mipCount=5, channels=4
const faceDimensions=Array.from({length:mipCount},(_,mip)=>size>>mip)
const sampleCount=faceDimensions.reduce((total,dimension)=>total+dimension*dimension*6*channels,0)

export function studioEnvironment(renderer:T.WebGLRenderer){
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
  const baked=pmrem.fromScene(dome,.075,.1,30,{size})
  for(const mesh of dome.children as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]){mesh.geometry.dispose();mesh.material.dispose()}
  pmrem.dispose()
  return baked
}

export async function loadStudio(renderer:T.WebGLRenderer){
  const response=await fetch(new URL('../curiosity-in-motion/studio-cubemap.json',import.meta.url))
  if(!response.ok)throw Error('Studio cube could not be loaded')
  const {encoding,data:payload}=await response.json() as {encoding:string;data:string}
  if(encoding!=='gzip')throw Error('Studio cube has an unexpected encoding')
  const packed=Uint8Array.from(atob(payload),value=>value.charCodeAt(0))
  const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
  const data=new Uint16Array(await new Response(stream).arrayBuffer())
  if(data.length!==sampleCount)throw Error('Studio cube has an unexpected size')
  const faces=Array.from({length:6},()=>({width:size,height:size,mipmaps:[] as {width:number;height:number;data:Uint16Array}[]}))
  let offset=0
  for(const dimension of faceDimensions){
    const samples=dimension*dimension*channels
    for(const face of faces){
      face.mipmaps.push({width:dimension,height:dimension,data:data.subarray(offset,offset+samples)})
      offset+=samples
    }
  }
  // Three accepts uncompressed RGBA data in this per-face mip container.
  const rgba=T.RGBAFormat as unknown as T.CompressedPixelFormat
  const texture=new T.CompressedCubeTexture(faces,rgba,T.HalfFloatType)
  texture.name='Curiosity prefiltered studio'
  texture.colorSpace=T.LinearSRGBColorSpace
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.isPMREMTexture=true
  texture.needsUpdate=true
  renderer.initTexture(texture)
  texture.isRenderTargetTexture=true
  return {texture,dispose:()=>texture.dispose()}
}

export async function bakeStudio(){
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  const gl=renderer.getContext() as WebGL2RenderingContext
  const target=studioEnvironment(renderer)
  try {
    const data = new Uint16Array(sampleCount)
    let offset=0
    for(let mip=0;mip<mipCount;mip++){
      const dimension=size>>mip
      for(let face=0;face<6;face++){
        const values=new Float32Array(dimension*dimension*channels)
        renderer.setRenderTarget(target,face,mip)
        gl.readPixels(0,0,dimension,dimension,gl.RGBA,gl.FLOAT,values)
        if(gl.getError()!==gl.NO_ERROR)throw Error(`Could not read studio face ${face}, mip ${mip}`)
        for(const value of values)data[offset++]=T.DataUtils.toHalfFloat(value)
      }
    }
    const compressor=new Blob([data.subarray(0,offset)]).stream().pipeThrough(new CompressionStream('gzip'))
    return await new Response(compressor).arrayBuffer()
  } finally {
    renderer.setRenderTarget(null)
    target.dispose()
    renderer.dispose()
  }
}
