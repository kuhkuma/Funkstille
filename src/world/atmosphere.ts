import * as T from 'three'
import type { World } from './scene'

type Key = { at: number; sun: number; power: number; sky: number; fill: number; bg: number; glow: number }
// Tageslauf: 0 = Mitternacht, 0.5 = Mittag.
const keys: Key[] = [
  { at: 0, sun: 0x7f9fe8, power: 0.75, sky: 0x8cacf3, fill: 0.8, bg: 0x1b2f52, glow: 1 },
  { at: 0.2, sun: 0x7f9fe8, power: 0.75, sky: 0x8cacf3, fill: 0.8, bg: 0x1b2f52, glow: 1 },
  { at: 0.27, sun: 0xffb27a, power: 2.3, sky: 0xffdccb, fill: 1.2, bg: 0xf6cfae, glow: 0.3 },
  { at: 0.36, sun: 0xffe2bd, power: 2.35, sky: 0xe6f1fb, fill: 1.6, bg: 0xcfe6ea, glow: 0 },
  { at: 0.66, sun: 0xffdcae, power: 2.45, sky: 0xe6f1fb, fill: 1.55, bg: 0xd3e6e4, glow: 0 },
  { at: 0.78, sun: 0xffa45c, power: 2.9, sky: 0xffd9c2, fill: 1.15, bg: 0xf8c79c, glow: 0.35 },
  { at: 0.86, sun: 0x7f9fe8, power: 0.8, sky: 0x8cacf3, fill: 0.82, bg: 0x21375c, glow: 1 },
  { at: 1, sun: 0x7f9fe8, power: 0.75, sky: 0x8cacf3, fill: 0.8, bg: 0x1b2f52, glow: 1 },
]
const there = { sun: 0xb4c2d6, power: 1.05, sky: 0xa9b8c9, fill: 1.3, bg: 0x7f8c9b }

export function createAtmosphere(world: World, renderer: T.WebGLRenderer, shadows: boolean) {
  const { scene } = world
  const sun = new T.DirectionalLight(),
    hemi = new T.HemisphereLight(0xffffff, 0xd9c4a8)
  scene.add(sun, sun.target, hemi)
  const fog = new T.Fog(0xffffff, 100, 400)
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
    sun.shadow.intensity = 0.8
  }
  // Treibende Flocken im Drüben.
  const N = 420,
    box = 70
  const pts = new Float32Array(N * 3)
  for (let i = 0; i < N * 3; i++) pts[i] = (Math.random() - 0.5) * box
  const flakeGeo = new T.BufferGeometry()
  flakeGeo.setAttribute('position', new T.BufferAttribute(pts, 3))
  const flakes = new T.Points(flakeGeo, new T.PointsMaterial({ color: 0xdfeaf2, size: 0.16, transparent: true, opacity: 0.75, depthWrite: false }))
  flakes.frustumCulled = false
  scene.add(flakes)

  const a = new T.Color(),
    b = new T.Color(),
    dir = new T.Vector3()
  const snap = new T.Vector3(1e9, 0, 0),
    overhead = new T.Vector3(-0.3, 1, 0.3)
  let shadowClock = 0
  let night = 0
  function update(dt: number, day: number, drueben: number, focus: T.Vector3) {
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
    fog.near = 110 - 84 * drueben
    fog.far = 420 - 325 * drueben
    night = mix(k0.glow, k1.glow) * (1 - drueben)
    world.glass.emissive.setHex(0xffb054).multiplyScalar(night * 0.9)
    world.uDrueben.value = drueben
    // Sonne wandert von Ost nach West, nachts steht der Mond im Norden.
    const arc = (day - 0.25) / 0.6
    if (arc > 0 && arc < 1) dir.set(Math.cos(arc * Math.PI) * 0.9, 0.35 + Math.sin(arc * Math.PI) * 0.9, 0.5)
    else dir.set(0.4, 0.9, -0.6)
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
    flakes.visible = drueben > 0.02
    if (flakes.visible) {
      ;(flakes.material as T.PointsMaterial).opacity = 0.75 * drueben
      for (let j = 0; j < N; j++) {
        pts[j * 3] += dt * (0.5 + (j % 7) * 0.07)
        pts[j * 3 + 1] += dt * 0.12 * Math.sin(j + pts[j * 3] * 0.3)
        if (pts[j * 3] > box / 2) pts[j * 3] -= box
      }
      flakeGeo.attributes.position.needsUpdate = true
      flakes.position.set(focus.x, focus.y + 8, focus.z)
    }
  }
  return {
    update,
    sun,
    get night() {
      return night
    },
    redrawShadows() {
      shadowClock = 99
    },
  }
}
