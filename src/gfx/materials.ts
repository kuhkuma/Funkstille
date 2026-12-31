import * as T from 'three'

/**
 * Eigenes Lichtmodell: wenig Himmelslicht, dazu Laternen, Fenster und die
 * Taschenlampe als billige Lichtpunkte direkt im Shader. So leuchten viele
 * Lampen, ohne dass das Handy viele echte Lichtquellen rechnen muss.
 */
export const LAMPS = 8
export const light = {
  uDrueben: { value: 0 },
  uGlow: { value: 0 },
  uLamps: { value: Array.from({ length: LAMPS }, () => new T.Vector4(0, -99, 0, 1)) },
  uLampColor: { value: new T.Color(1, 0.62, 0.28) },
  uLampPower: { value: 0 },
  uTorch: { value: new T.Vector4(0, 0, 0, 20) },
  uTorchDir: { value: new T.Vector3(0, 0, 1) },
  uTorchPower: { value: 0 },
}

const vertexHead = 'varying vec3 vWPos;\nvarying vec3 vWN;\n'
const vertexBody = `
  #include <project_vertex>
  vec4 fsP = vec4(transformed, 1.);
  vec3 fsN = objectNormal;
  #ifdef USE_INSTANCING
    fsP = instanceMatrix * fsP;
    fsN = mat3(instanceMatrix) * fsN;
  #endif
  vWPos = (modelMatrix * fsP).xyz;
  vWN = mat3(modelMatrix) * fsN;`
const fragmentHead = `
  uniform float uDrueben, uGlow, uLampPower, uTorchPower;
  uniform vec4 uLamps[${LAMPS}];
  uniform vec3 uLampColor, uTorchDir;
  uniform vec4 uTorch;
  varying vec3 vWPos;
  varying vec3 vWN;
`
const lampCode = `
  vec3 fsN = normalize(vWN);
  #ifdef DOUBLE_SIDED
    if (!gl_FrontFacing) fsN = -fsN;
  #endif
  vec3 fsAdd = vec3(0.);
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 d = uLamps[i].xyz - vWPos;
    float q = length(d);
    float a = max(0., 1. - q / uLamps[i].w);
    fsAdd += uLampColor * a * a * (.4 + .6 * max(0., dot(fsN, d / q)));
  }
  fsAdd *= uLampPower;
  vec3 td = vWPos - uTorch.xyz;
  float tq = length(td) + .001;
  float cone = smoothstep(.7, .95, dot(td / tq, uTorchDir));
  float reach = max(0., 1. - tq / uTorch.w);
  float halo = max(0., 1. - tq / 4.5);
  fsAdd += vec3(1., .92, .74) * uTorchPower * (cone * reach * (.55 + .45 * max(0., dot(fsN, -td / tq))) + halo * halo * .22);
  // Ein Hauch Glanz: nasser Asphalt wirft Lampenlicht auch ohne helle Farbe zurück.
  outgoingLight += (diffuseColor.rgb + .035) * fsAdd;
`
const gradeCode = `
  float fsLum = dot(outgoingLight, vec3(.3, .59, .11));
  outgoingLight = mix(outgoingLight, vec3(fsLum * .72, fsLum * .9, fsLum * 1.04), uDrueben * .9);
`

export type Look = 'world' | 'figure' | 'window'
/** `figure` behält im Drüben die Farbe, `window` leuchtet nachts von innen. */
export function lit<M extends T.Material>(m: M, look: Look = 'world') {
  m.dithering = true
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light)
    shader.vertexShader = vertexHead + shader.vertexShader.replace('#include <project_vertex>', vertexBody)
    let f = fragmentHead + shader.fragmentShader
    if (look === 'window')
      f = f.replace('#include <color_fragment>', 'vec3 fsPane = vColor.rgb; diffuseColor.rgb *= vec3(.06, .08, .11);')
    // Flecken auf allen waagerechten Flächen: Pflaster, Pfützenränder, zertretenes Gras.
    else if (look === 'world')
      f = f.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec2 fsQ = vWPos.xz * 1.1, fsI = floor(fsQ), fsF = fract(fsQ);
         fsF = fsF * fsF * (3. - 2. * fsF);
         #define FS_H(o) fract(sin(dot(fsI + o, vec2(127.1, 311.7))) * 43758.5453)
         float fsH = mix(mix(FS_H(vec2(0., 0.)), FS_H(vec2(1., 0.)), fsF.x), mix(FS_H(vec2(0., 1.)), FS_H(vec2(1., 1.)), fsF.x), fsF.y);
         vec2 fsB = vWPos.xz * .13;
         float fsS = sin(fsB.x * 1.7 + sin(fsB.y * 2.3)) * sin(fsB.y * 1.3 + sin(fsB.x * 1.9));
         diffuseColor.rgb *= mix(1., .88 + .2 * fsH + .1 * fsS, step(.92, normalize(vWN).y));`,
      )
    f = f.replace(
      '#include <opaque_fragment>',
      lampCode + (look === 'window' ? 'outgoingLight += fsPane * uGlow;' : '') + (look === 'figure' ? '' : gradeCode) + '#include <opaque_fragment>',
    )
    shader.fragmentShader = f
  }
  m.customProgramCacheKey = () => 'funkstille-' + look
  return m
}
