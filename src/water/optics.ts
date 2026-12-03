import * as THREE from 'three'

const studio = `
  uniform vec3 paper, shade, glow;
  uniform float ivory;
  uniform vec2 size;
  vec3 backdrop(vec2 uv) {
    vec2 p = (uv - vec2(.58,.48)) * vec2(1.,1.36);
    float halo = exp(-dot(p,p)*3.65);
    float offset = mix(uv.x + uv.y * .41 - 1.025, uv.x - uv.y*.68 - .17, ivory);
    float reflectedPanel = exp(-pow(offset * 12., 2.)) * exp(-pow((uv.y-.47)*2.8,2.));
    float flag = exp(-pow((uv.x + .30*uv.y - .43)*7.,2.));
    return mix(shade, paper, halo) + glow * reflectedPanel - ivory * flag * vec3(.14,.16,.17);
  }
`

export function createOptics() {
  const shared = {
    size: {value: new THREE.Vector2(1, 1)}, paper: {value: new THREE.Color()},
    shade: {value: new THREE.Color()}, glow: {value: new THREE.Color()}, ivory: {value: 0},
  }
  const formation = {value: 1}
  const background = new THREE.ShaderMaterial({
    uniforms: shared, depthWrite: false,
    vertexShader: `void main() { gl_Position = vec4(position.xy,.999,1.); }`,
    fragmentShader: studio + `
      void main() {
        gl_FragColor = vec4(backdrop(gl_FragCoord.xy/size),1.);
        #include <colorspace_fragment>
      }`,
  })
  function surface(kind: number, film = false) {
    return new THREE.ShaderMaterial({
      defines: film ? { WATER_FILM: 1 } : {},
      uniforms: { ...shared, kind: {value: kind}, formation }, side: THREE.DoubleSide,
      vertexShader: `
        uniform float kind;
        #ifdef WATER_FILM
          attribute float waterDepth;
        #endif
        varying vec3 eyePosition, eyeNormal;
        varying float depth;
        void main() {
          vec4 p = vec4(position,1.);
          vec3 n = normal;
          depth = kind;
          #ifdef WATER_FILM
            depth *= waterDepth;
          #endif
          #ifdef USE_INSTANCING
            depth = 2. * length(instanceMatrix[2].xyz);
            n = mat3(instanceMatrix) * (n / vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
                dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
            p = instanceMatrix * p;
          #endif
          eyePosition = (modelViewMatrix * p).xyz;
          eyeNormal = normalize(normalMatrix * n);
          gl_Position = projectionMatrix * vec4(eyePosition,1.);
        }`,
      fragmentShader: studio + `
        uniform float kind;
        uniform float formation;
        varying vec3 eyePosition, eyeNormal;
        varying float depth;
        void main() {
          if (formation < 1.) {
            float grain = fract(sin(dot(floor(eyePosition*128.),vec3(12.9898,78.233,39.425)))*43758.5453);
            if (grain > formation) discard;
          }
          vec3 view = normalize(-eyePosition);
          vec3 n = normalize(eyeNormal);
          if (!gl_FrontFacing) n = -n;
          if (dot(n,view)<0.) n = -n;
          float facing = max(0.,dot(view,n));
          vec3 incoming = -view;
          vec3 bent = refract(incoming,n,1./1.333);
          float path = depth * mix(.42,1.14,facing);
          vec2 bend = (bent.xy - incoming.xy) * path * (3.4 / max(3.,-eyePosition.z));
          #ifndef WATER_FILM
            vec3 rearNormal = normalize(n - 2. * dot(n,bent) * bent);
            vec3 exitRay = refract(bent,-rearNormal,1.333);
            bend += (exitRay.xy - incoming.xy) * (.105 + .092*depth) * facing;
          #endif
          bend.x *= size.y / size.x;
          vec2 uv = gl_FragCoord.xy / size;
          vec3 through = backdrop(uv + bend) * exp(-path * vec3(.28,.091,.048));
          vec3 r = reflect(-view,n);
          float key = exp(-pow((r.x + r.y*mix(.52,-.37,ivory) + mix(.46,.30,ivory))*mix(4.4,2.8,ivory),2.))
            * smoothstep(-.36,.57,r.y);
          float side = exp(-pow((r.x - r.y*.30 - mix(.65,.52,ivory))*9.,2.)) * smoothstep(-.66,.08,r.y);
          float fill = exp(-pow((r.y + .57)*5.,2.)) * smoothstep(-.9,.3,-r.x);
          float fresnel = .0204 + .9796 * pow(1.-facing,5.);
          vec3 reflections = vec3(.026,.045,.057) + vec3(.78,.91,.99)*key*1.22 + vec3(.96,.91,.81)*side*.96 + vec3(.42,.62,.71)*fill*.77;
          float crest = pow(1.-facing,2.8) * (.19 + .48 * key + .36 * side);
          float internal = exp(-pow((r.y + r.x * .37 + .18)*8.,2.)) * facing * (1.-facing);
          vec3 color = mix(through, reflections, min(.96, fresnel * .92 + crest))
            + (key * .26 + side * .145 + internal * .27) * mix(vec3(.73,.89,1.),vec3(.79,.89,.84),ivory);
          gl_FragColor = vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    })
  }
  const night = ['#0d151e', '#314d60', '#506778'].map(color => new THREE.Color(color))
  const day = ['#bcc6c5', '#e9ebdf', '#5a6558'].map(color => new THREE.Color(color))
  function theme(ivory: boolean | number) {
    const mix = Number(ivory)
    shared.ivory.value = mix
    shared.shade.value.lerpColors(night[0], day[0], mix)
    shared.paper.value.lerpColors(night[1], day[1], mix)
    shared.glow.value.lerpColors(night[2], day[2], mix)
  }
  return { resize: (size: THREE.Vector2) => shared.size.value.copy(size), theme, background, surface, formation }
}
