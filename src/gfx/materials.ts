import * as T from 'three'
import type { Surface } from './mesh'
import { textures } from './textures'

/**
 * Lichtmodell: Sonne oder Mond als echtes Licht mit Schatten, dazu Laternen,
 * Schaufenster und die Taschenlampe als günstige Lichtpunkte direkt im Shader.
 * So leuchten viele Lampen, ohne dass das Handy viele echte Lichtquellen rechnet.
 */
export const LAMPS = 8
export const light = {
  uDrueben: { value: 0 },
  uGlow: { value: 0 },
  uWet: { value: 0 },
  uLamps: { value: Array.from({ length: LAMPS }, () => new T.Vector4(0, -99, 0, 1)) },
  uLampColor: { value: new T.Color(1, 0.6, 0.26) },
  uLampPower: { value: 0 },
  uTorch: { value: new T.Vector4(0, 0, 0, 20) },
  uTorchDir: { value: new T.Vector3(0, 0, 1) },
  uTorchPower: { value: 0 },
  /** Standort der Spielfigur: Was zwischen ihr und der Kamera steht, wird durchsichtig gerastert. */
  uFocus: { value: new T.Vector3(0, -999, 0) },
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
  uniform float uDrueben, uGlow, uWet, uLampPower, uTorchPower;
  uniform vec4 uLamps[${LAMPS}];
  uniform vec3 uLampColor, uTorchDir;
  uniform vec4 uTorch;
  uniform vec3 uFocus;
  varying vec3 vWPos;
  varying vec3 vWN;
`
const lampCode = `
  vec3 fsN = normalize(vWN);
  #ifdef DOUBLE_SIDED
    if (!gl_FrontFacing) fsN = -fsN;
  #endif
  vec3 fsV = normalize(cameraPosition - vWPos);
  vec3 fsAdd = vec3(0.), fsShine = vec3(0.);
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 d = uLamps[i].xyz - vWPos;
    float q = length(d);
    float a = max(0., 1. - q / uLamps[i].w);
    a *= a;
    fsAdd += uLampColor * a * (.35 + .65 * max(0., dot(fsN, d / q)));
    fsShine += uLampColor * a * pow(max(0., dot(fsN, normalize(d / q + fsV))), 48.);
  }
  fsAdd *= uLampPower;
  vec3 td = vWPos - uTorch.xyz;
  float tq = length(td) + .001;
  float cone = smoothstep(.7, .95, dot(td / tq, uTorchDir));
  float reach = max(0., 1. - tq / uTorch.w);
  float halo = max(0., 1. - tq / 4.5);
  fsAdd += vec3(1., .92, .74) * uTorchPower * (cone * reach * (.55 + .45 * max(0., dot(fsN, -td / tq))) + halo * halo * .22);
  // Nasse Flächen spiegeln das Lampenlicht als Glanzpunkt.
  // Dicht an der Lampe nicht ausbrennen lassen.
  fsAdd /= 1. + dot(fsAdd, vec3(.2));
  outgoingLight += diffuseColor.rgb * fsAdd + fsShine * uLampPower * uWet * (1. - roughnessFactor) * 2.5;
`
const gradeCode = `
  float fsLum = dot(outgoingLight, vec3(.3, .59, .11));
  outgoingLight = mix(outgoingLight, vec3(fsLum * .72, fsLum * .9, fsLum * 1.04), uDrueben * .9);
`

export type Look = 'world' | 'figure' | 'window'
/** `figure` behält im Drüben die Farbe, `window` leuchtet nachts von innen. */
export function lit<M extends T.Material>(m: M, look: Look = 'world') {
  m.dithering = true
  if (look !== 'figure') m.alphaToCoverage = true
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light)
    shader.vertexShader = vertexHead + shader.vertexShader.replace('#include <project_vertex>', vertexBody)
    let f = fragmentHead + shader.fragmentShader
    if (look !== 'figure')
      f = f.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        // Sichtfenster zur Spielfigur: ein Kegel, der zur Kamera hin weiter wird. Der Rand
        // läuft über die Kantenglättung weich aus, ohne Punktraster.
        float fsCut = 0.;
        if (vWPos.y > uFocus.y - .4) {
          vec3 cf = uFocus - cameraPosition; float cl = length(cf); cf /= cl;
          vec3 cp = vWPos - cameraPosition; float ct = dot(cp, cf);
          float cr = 3. + max(0., cl - ct) * .3;
          fsCut = (1. - smoothstep(cr, cr + 1.2, length(cp - cf * ct))) * (1. - smoothstep(cl - 3.2, cl - 2., ct));
          if (fsCut > .5) discard;
        }`,
      )
    if (look === 'window')
      f = f.replace('#include <color_fragment>', 'vec3 fsPane = diffuseColor.rgb * vColor.rgb; diffuseColor.rgb = fsPane * .1;')
    f = f.replace(
      '#include <opaque_fragment>',
      lampCode + (look === 'window' ? 'outgoingLight += fsPane * uGlow;' : '') + (look === 'figure' ? '' : gradeCode) + '#include <opaque_fragment>' + (look === 'figure' ? '' : '\ngl_FragColor.a = 1. - fsCut * 2.;'),
    )
    shader.fragmentShader = f
  }
  m.customProgramCacheKey = () => 'funkstille-' + look
  return m
}

export type Materials = Record<Surface | 'ground' | 'asphalt' | 'figure', T.MeshStandardMaterial>
/** Ein Material je Oberfläche. Die Bauteilfarbe färbt das Strukturbild ein. */
export function createMaterials(): Materials {
  const t = textures()
  const make = (map: T.Texture | null, roughness: number, bump = 1, look: Look = 'world') =>
    lit(new T.MeshStandardMaterial({ vertexColors: true, map, bumpMap: look === 'window' ? null : map, bumpScale: bump, roughness, metalness: 0 }), look)
  return {
    plain: make(t.plain, 0.8, 0.4),
    siding: make(t.siding, 0.75, 1.6),
    brick: make(t.brick, 0.85, 1.4),
    shingle: make(t.shingle, 0.8, 2.2),
    wood: make(t.wood, 0.8, 1.2),
    concrete: make(t.concrete, 0.8, 0.8),
    bark: make(t.bark, 0.95, 2.5),
    leaf: make(t.leaf, 0.9, 1.5),
    glow: make(null, 0.4, 0, 'window'),
    window: make(t.window, 0.3, 0, 'window'),
    ground: make(t.ground, 0.95, 1.6),
    asphalt: make(t.asphalt, 0.85, 0.7),
    figure: make(null, 0.65, 0, 'figure'),
  }
}
