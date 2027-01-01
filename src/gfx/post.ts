import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'

export type Pixel = 'off' | 'fine' | 'medium' | 'coarse'
/** Bildzeilen je Stufe des Pixel-Looks. */
const ROWS: Record<Pixel, number> = { off: 0, fine: 432, medium: 320, coarse: 216 }
// 32 Farben der Herbst-Dämmerung: kühle Blau- und Grüntöne, warme Orange-Akzente.
const PALETTE = [
  0x0b0f1a, 0x141b2b, 0x1d2a3f, 0x2a3c55, 0x3b5470, 0x56748c, 0x7d98a8, 0xaebfc4, 0xdfe6e2,
  0x16261f, 0x223a2c, 0x33523a, 0x4c6e45, 0x74904f, 0xa3ad62,
  0x2a1a18, 0x4a2a20, 0x703a22, 0x9a4e24, 0xc86a26, 0xe8902e, 0xf6bc4e, 0xfbe08a, 0xfff4cf,
  0x5a1c22, 0x8e2a28, 0xc2402e, 0xe26a4a,
  0x2c2440, 0x4a3a5e, 0x7a5a7a, 0xb08a96,
]
const pixelShader = {
  uniforms: {
    tColor: { value: null as T.Texture | null },
    tDepth: { value: null as T.Texture | null },
    uTexel: { value: new T.Vector2() },
    uNear: { value: 1 },
    uFar: { value: 700 },
    uExposure: { value: 1 },
    uPalette: { value: PALETTE.map((hex) => new T.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255)) },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `
    uniform sampler2D tColor, tDepth; uniform vec2 uTexel; uniform float uNear, uFar, uExposure;
    uniform vec3 uPalette[32]; varying vec2 vUv;
    float depthAt(vec2 uv){ float d = texture2D(tDepth, uv).x * 2. - 1.; return 2. * uNear * uFar / (uFar + uNear - d * (uFar - uNear)); }
    void main(){
      vec3 c = texture2D(tColor, vUv).rgb * uExposure;
      c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
      c = pow(c, vec3(1. / 2.2));
      // Umrisslinie: Wo ein Nachbarpixel deutlich weiter hinten liegt, endet ein Gegenstand.
      float d = depthAt(vUv);
      float far = max(max(depthAt(vUv + vec2(uTexel.x, 0.)), depthAt(vUv - vec2(uTexel.x, 0.))), max(depthAt(vUv + vec2(0., uTexel.y)), depthAt(vUv - vec2(0., uTexel.y))));
      float edge = smoothstep(.55, 1.1, (far - d) / (1. + d * .03));
      c = mix(c, vec3(.03, .04, .08), edge * .85);
      // Leichtes Raster, damit Nebel und Lichtkegel nicht in Streifen zerfallen.
      vec2 p = floor(gl_FragCoord.xy);
      float bayer = fract(dot(mod(p, 4.), vec2(.25, .5)) * .5 + mod(p.x + p.y * 2., 4.) * .0625);
      c += (bayer - .5) * .075;
      vec3 best = uPalette[0]; float bd = 9.;
      for (int i = 0; i < 32; i++) { vec3 q = c - uPalette[i]; float e = dot(q * q, vec3(.3, .5, .2)); if (e < bd) { bd = e; best = uPalette[i]; } }
      gl_FragColor = vec4(best, 1.);
    }`,
}
const blitShader = {
  uniforms: { tColor: { value: null as T.Texture | null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: 'uniform sampler2D tColor; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tColor, vUv); }',
}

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
  // Pixel-Look: Die Szene wird klein gezeichnet, auf die Palette gebracht und hart vergrößert.
  let small: T.WebGLRenderTarget | undefined, flat: T.WebGLRenderTarget | undefined
  const toPalette = new FullScreenQuad(new T.ShaderMaterial({ ...pixelShader, depthTest: false, depthWrite: false, toneMapped: false }))
  const toScreen = new FullScreenQuad(new T.ShaderMaterial({ ...blitShader, depthTest: false, depthWrite: false, toneMapped: false }))
  let rows = 0
  function resize(w: number, h: number, quality: Quality, pixel: Pixel = 'off') {
    composer?.dispose()
    small?.dispose()
    flat?.dispose()
    composer = bokeh = bloom = small = flat = undefined
    rows = ROWS[pixel]
    if (rows) {
      const cols = Math.round((rows * w) / h)
      small = new T.WebGLRenderTarget(cols, rows, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(cols, rows) })
      flat = new T.WebGLRenderTarget(cols, rows, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false })
      const u = (toPalette.material as T.ShaderMaterial).uniforms
      u.tColor.value = small.texture
      u.tDepth.value = small.depthTexture
      u.uTexel.value.set(1 / cols, 1 / rows)
      u.uNear.value = camera.near
      u.uFar.value = camera.far
      ;(toScreen.material as T.ShaderMaterial).uniforms.tColor.value = flat.texture
      return
    }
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
    if (small && flat) {
      renderer.setRenderTarget(small)
      renderer.render(scene, camera)
      ;(toPalette.material as T.ShaderMaterial).uniforms.uExposure.value = renderer.toneMappingExposure * (0.72 + night * 0.18)
      renderer.setRenderTarget(flat)
      toPalette.render(renderer)
      renderer.setRenderTarget(null)
      toScreen.render(renderer)
      return
    }
    if (!composer) return renderer.render(scene, camera)
    if (bokeh) (bokeh.uniforms as Record<string, T.IUniform>).focus.value = focus
    if (bloom) bloom.strength = (0.3 + night * 0.3) * (1 - drueben * 0.6)
    grade.uniforms.uTint.value.set(1.05 + night * 0.04, 1, 0.94 - night * 0.08).lerp(new T.Vector3(0.94, 1, 1.04), drueben)
    grade.uniforms.uLift.value.set(0, 0.008 + night * 0.02, 0.02 + night * 0.03)
    grade.uniforms.uContrast.value = 1.05 + night * 0.07
    composer.render()
  }
  return {
    resize,
    render,
    /** Bildzeilen im Pixel-Look, sonst 0. */
    get rows() {
      return rows
    },
  }
}
