import * as T from 'three'
import { LAMPS, light } from '../gfx/materials'
import type { World } from './scene'

type Key = { at: number; sun: number; power: number; sky: number; fill: number; bg: number; glow: number }
// Tageslauf: 0 = Mitternacht, 0.5 = Mittag. Auch der Tag bleibt verhangen und grau,
// die Dämmerung ist lang, nachts tragen Laternen und Fenster das Bild.
const night: Omit<Key, 'at'> = { sun: 0x7f9fdc, power: 1.25, sky: 0x4a66a0, fill: 1.5, bg: 0x0d1826, glow: 1 }
const keys: Key[] = [
  { at: 0, ...night },
  { at: 0.2, ...night },
  { at: 0.26, sun: 0xe09a78, power: 2.0, sky: 0x7c7e98, fill: 1.5, bg: 0x4a4a5a, glow: 0.7 },
  { at: 0.32, sun: 0xf0e2c4, power: 3.1, sky: 0x8ea6c0, fill: 1.55, bg: 0x7f9299, glow: 0.1 },
  { at: 0.66, sun: 0xf2dcb4, power: 3.1, sky: 0x90a4b8, fill: 1.55, bg: 0x83928f, glow: 0.1 },
  { at: 0.76, sun: 0xf0823c, power: 2.6, sky: 0x86709a, fill: 1.5, bg: 0x543a44, glow: 0.75 },
  { at: 0.85, ...night },
  { at: 1, ...night },
]
// Drüben: fahl, kalt, ohne ein einziges brennendes Licht.
const there = { sun: 0x9fb2c8, power: 0.75, sky: 0x8c9fb0, fill: 1.15, bg: 0x5f6f78 }

const soft = (color: T.IUniform, power: T.IUniform, additive: boolean) =>
  new T.ShaderMaterial({
    uniforms: { uColor: color, uPower: power },
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: additive
      ? `varying vec2 vUv; void main(){ vUv=uv; vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
         mv.xy+=position.xy*length(instanceMatrix[0].xyz); gl_Position=projectionMatrix*mv; }`
      : `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: additive
      ? `uniform vec3 uColor; uniform float uPower; varying vec2 vUv;
         void main(){ float a=pow(max(0.,1.-length(vUv-.5)*2.),2.4); gl_FragColor=vec4(uColor*a*uPower,1.); }`
      : `uniform vec3 uColor; uniform float uPower; varying vec2 vUv;
         void main(){ float a=max(0.,1.-length(vUv-.5)*2.); gl_FragColor=vec4(uColor,a*a*uPower); }`,
  })

export function createAtmosphere(world: World, renderer: T.WebGLRenderer, shadows: boolean) {
  const { scene } = world
  const sun = new T.DirectionalLight(),
    hemi = new T.HemisphereLight(0xffffff, 0x2a2620)
  scene.add(sun, sun.target, hemi)
  const fog = new T.Fog(0xffffff, 30, 200)
  scene.fog = fog
  const bg = new T.Color()
  scene.background = bg
  if (shadows) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.autoUpdate = false
    sun.castShadow = true
    sun.shadow.mapSize.setScalar(2048)
    Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 320 })
    sun.shadow.normalBias = 0.05
    sun.shadow.bias = -0.0002
    sun.shadow.intensity = 0.85
  }
  const dummy = new T.Object3D()

  // Lichthöfe um Laternen und Turmlaterne.
  const haloPower = { value: 0 }
  const halos = new T.InstancedMesh(new T.PlaneGeometry(1, 1), soft({ value: new T.Color(1, 0.58, 0.24) }, haloPower, true), world.halos.length)
  world.halos.forEach(([x, y, z, size], i) => {
    dummy.position.set(x, y, z)
    dummy.scale.setScalar(size)
    dummy.updateMatrix()
    halos.setMatrixAt(i, dummy.matrix)
  })
  halos.frustumCulled = false
  halos.renderOrder = 5
  scene.add(halos)

  // Bodennebel: flache, weiche Schwaden, die mit dem Wind ziehen.
  const W = shadows ? 26 : 12,
    box = 110
  const wispColor = { value: new T.Color() },
    wispPower = { value: 0.2 }
  const wisps = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), soft(wispColor, wispPower, false), W)
  const drift = Array.from({ length: W }, (_, i) => ({ x: Math.random() * box, z: Math.random() * box, s: 16 + (i % 5) * 5, v: 0.5 + (i % 3) * 0.35 }))
  wisps.frustumCulled = false
  wisps.renderOrder = 4
  scene.add(wisps)

  // Schwebeteilchen im Drüben.
  const N = 420,
    span = 70
  const pts = new Float32Array(N * 3)
  for (let i = 0; i < N * 3; i++) pts[i] = (Math.random() - 0.5) * span
  const flakeGeo = new T.BufferGeometry()
  flakeGeo.setAttribute('position', new T.BufferAttribute(pts, 3))
  const flakes = new T.Points(flakeGeo, new T.PointsMaterial({ color: 0xdfeaf2, size: 0.1, transparent: true, opacity: 0.75, depthWrite: false }))
  flakes.frustumCulled = false
  scene.add(flakes)

  const a = new T.Color(),
    b = new T.Color(),
    dir = new T.Vector3()
  const snap = new T.Vector3(1e9, 0, 0),
    overhead = new T.Vector3(-0.3, 1, 0.3)
  let shadowClock = 0,
    lampClock = 0,
    time = 0
  let glow = 0
  const order = world.lights.map((_, i) => i)
  function update(dt: number, day: number, drueben: number, focus: T.Vector3) {
    time += dt
    let i = 0
    while (keys[i + 1].at <= day) i++
    const k0 = keys[i],
      k1 = keys[i + 1]
    const t = (day - k0.at) / (k1.at - k0.at)
    const mix = (x: number, y: number) => x + (y - x) * t
    const blend = (h0: number, h1: number, h2: number) => a.setHex(h0).lerp(b.setHex(h1), t).lerp(b.setHex(h2), drueben)
    sun.color.copy(blend(k0.sun, k1.sun, there.sun))
    sun.intensity = mix(k0.power, k1.power) * (1 - drueben) + there.power * drueben
    hemi.color.copy(blend(k0.sky, k1.sky, there.sky))
    hemi.intensity = mix(k0.fill, k1.fill) * (1 - drueben) + there.fill * drueben
    bg.copy(blend(k0.bg, k1.bg, there.bg))
    fog.color.copy(bg)
    glow = mix(k0.glow, k1.glow) * (1 - drueben)
    fog.near = 34 - 8 * glow - 22 * drueben
    fog.far = 250 - 70 * glow - 165 * drueben
    light.uDrueben.value = drueben
    light.uGlow.value = glow * 1.25
    // Laternen flackern ganz leicht, das hält die Nacht lebendig.
    light.uLampPower.value = glow * (3.2 + Math.sin(time * 9) * 0.03 + Math.sin(time * 23) * 0.02)
    haloPower.value = glow * 0.75
    wispColor.value.copy(bg).lerp(a.setHex(0xd4dee4), 0.55 + drueben * 0.15)
    wispPower.value = 0.3 + drueben * 0.2

    // Die acht nächsten Lichtpunkte gehen an den Shader.
    lampClock -= dt
    if (lampClock < 0) {
      lampClock = 0.3
      const L = world.lights
      order.sort((p, q) => (L[p][0] - focus.x) ** 2 + (L[p][2] - focus.z) ** 2 - ((L[q][0] - focus.x) ** 2 + (L[q][2] - focus.z) ** 2))
      for (let n = 0; n < LAMPS; n++) {
        const l = L[order[n]]
        if (l) light.uLamps.value[n].set(l[0], l[1], l[2], l[3])
        else light.uLamps.value[n].set(0, -99, 0, 1)
      }
    }
    // Sonne wandert von Ost nach West, nachts steht der Mond im Norden.
    const arc = (day - 0.25) / 0.6
    if (arc > 0 && arc < 1) dir.set(Math.cos(arc * Math.PI) * 0.9, 0.28 + Math.sin(arc * Math.PI) * 0.5, 0.5)
    else dir.set(0.45, 0.8, -0.6)
    dir.lerp(overhead, drueben).normalize()
    const sx = Math.round(focus.x / 12) * 12,
      sz = Math.round(focus.z / 12) * 12
    shadowClock += dt
    if (sx !== snap.x || sz !== snap.z || shadowClock > 3) {
      snap.set(sx, 0, sz)
      shadowClock = 0
      sun.target.position.copy(snap)
      sun.position.copy(snap).addScaledVector(dir, 150)
      if (shadows) renderer.shadowMap.needsUpdate = true
    }
    halos.visible = glow > 0.03
    world.beam.visible = glow > 0.3
    world.beam.rotation.y = time * 0.45
    ;(world.beam.material as T.MeshBasicMaterial).opacity = 0.1 * glow

    for (let n = 0; n < W; n++) {
      const d = drift[n]
      d.x = (d.x + dt * d.v) % box
      const x = focus.x + d.x - box / 2,
        z = focus.z + d.z - box / 2
      dummy.position.set(x, Math.max(world.groundAt(x, z), world.waterY) + 0.7 + (n % 4) * 0.25, z)
      // Zum Rand hin schrumpfen die Schwaden, damit keine plötzlich auftaucht.
      dummy.scale.setScalar(d.s * Math.sin((d.x / box) * Math.PI))
      dummy.updateMatrix()
      wisps.setMatrixAt(n, dummy.matrix)
    }
    wisps.instanceMatrix.needsUpdate = true

    flakes.visible = drueben > 0.02
    if (flakes.visible) {
      ;(flakes.material as T.PointsMaterial).opacity = 0.75 * drueben
      for (let j = 0; j < N; j++) {
        pts[j * 3] += dt * (0.5 + (j % 7) * 0.07)
        pts[j * 3 + 1] += dt * 0.12 * Math.sin(j + pts[j * 3] * 0.3)
        if (pts[j * 3] > span / 2) pts[j * 3] -= span
      }
      flakeGeo.attributes.position.needsUpdate = true
      flakes.position.set(focus.x, focus.y + 8, focus.z)
    }
  }
  return {
    update,
    sun,
    get night() {
      return glow
    },
    redrawShadows() {
      shadowClock = 99
    },
  }
}
