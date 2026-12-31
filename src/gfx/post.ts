import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

export type Quality = 'low' | 'medium' | 'high'
/**
 * Bildaufbereitung: Leuchten um helle Lichter, Farbstimmung und – nur auf „schön“ –
 * leichte Unschärfe an den Rändern, die die Stadt wie ein Modell wirken lässt.
 * Auf „sparsam“ wird direkt gezeichnet.
 */
export function createPost(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.3
  let composer: EffectComposer | undefined
  let bokeh: BokehPass | undefined
  let bloom: UnrealBloomPass | undefined
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTint: { value: new T.Vector3(1, 1, 1) }, uLift: { value: new T.Vector3() }, uContrast: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uTint,uLift; uniform float uContrast; varying vec2 vUv;
      void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float l=dot(c,vec3(.3,.59,.11));
        c=mix(c+uLift*(1.-min(l,1.)), c*uTint, smoothstep(0.,.7,l));
        c=mix(vec3(l),c,1.1); c=(c-.18)*uContrast+.18;
        gl_FragColor=vec4(max(c,0.),1.); }`,
  })
  function resize(w: number, h: number, quality: Quality) {
    composer?.dispose()
    composer = bokeh = bloom = undefined
    if (quality === 'low') return
    const px = renderer.getPixelRatio()
    const rt = new T.WebGLRenderTarget(w * px, h * px, { type: T.HalfFloatType, samples: quality === 'high' ? 4 : 2 })
    composer = new EffectComposer(renderer, rt)
    composer.addPass(new RenderPass(scene, camera))
    if (quality === 'high') composer.addPass((bokeh = new BokehPass(scene, camera, { focus: 20, aperture: 0.0005, maxblur: 0.006 })))
    composer.addPass((bloom = new UnrealBloomPass(new T.Vector2(w / 2, h / 2), 0.4, 0.6, 0.9)))
    composer.addPass(grade)
    composer.addPass(new OutputPass())
  }
  /** `night` 0…1 verstärkt Leuchten und kühlt die Schatten, `focus` ist der Abstand zur Spielfigur. */
  function render(night: number, drueben: number, focus: number) {
    if (!composer) return renderer.render(scene, camera)
    if (bokeh) (bokeh.uniforms as Record<string, T.IUniform>).focus.value = focus
    if (bloom) bloom.strength = (0.3 + night * 0.3) * (1 - drueben * 0.6)
    grade.uniforms.uTint.value.set(1.05 + night * 0.04, 1, 0.94 - night * 0.08).lerp(new T.Vector3(0.94, 1, 1.04), drueben)
    grade.uniforms.uLift.value.set(0, 0.008 + night * 0.02, 0.02 + night * 0.03)
    grade.uniforms.uContrast.value = 1.05 + night * 0.07
    composer.render()
  }
  return { resize, render }
}
