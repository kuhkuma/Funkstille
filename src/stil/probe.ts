import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import * as X from './tex'

// Stilproben: dieselbe Szene in drei Macharten. Aufruf: stil.html?stil=a|b|c
type Style = 'a' | 'b' | 'c'
const style = (new URLSearchParams(location.search).get('stil') ?? 'a') as Style
const toon = style === 'b'
const canvas = document.getElementById('c') as HTMLCanvasElement
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(36, 1, 0.5, 200)
camera.position.set(3.5, 13.5, 17)
const target = new T.Vector3(0.6, 1.4, -0.6)
camera.lookAt(target)

// ---------- Materialien ----------
const steps = new T.DataTexture(new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 255, 255, 255, 255]), 3, 1)
steps.minFilter = steps.magFilter = T.NearestFilter
steps.needsUpdate = true
function mat(color: number, o: { map?: T.Texture; rough?: number; metal?: number; bump?: number; roughMap?: T.Texture } = {}): T.Material {
  if (toon) return new T.MeshToonMaterial({ color, gradientMap: steps })
  return new T.MeshStandardMaterial({
    color: o.map ? 0xffffff : color,
    map: o.map,
    bumpMap: o.map,
    bumpScale: o.bump ?? 1.2,
    roughness: o.rough ?? 0.85,
    metalness: o.metal ?? 0,
    roughnessMap: o.roughMap,
  })
}
const glowPower = style === 'c' ? 1.15 : style === 'a' ? 0.95 : 1
function glow(color: number, map?: T.Texture, power = 1): T.Material {
  if (toon) return new T.MeshBasicMaterial({ color: map ? 0xffffff : color, map })
  return new T.MeshStandardMaterial({ color: 0x111111, emissive: map ? 0xffffff : color, emissiveMap: map, emissiveIntensity: glowPower * power, roughness: 0.4 })
}
const M = {
  brick: mat(0x7a4234, { map: X.brick(0x8a4a38, 0x3a3230) }),
  stone: mat(0x6a6862, { map: X.cobble(0x7a7870, 21), bump: 2 }),
  roof: mat(0x3a3f4a, { map: X.tiles(0x4a5262), bump: 2.5, rough: 0.6 }),
  cobble: mat(0x66625a, { map: X.cobble(0x7d786c), bump: 3, rough: style === 'c' ? 0.45 : 0.8 }),
  street: mat(0x2c2f36, { map: X.asphalt(0x30333a), rough: style === 'c' ? 1 : 0.9, roughMap: style === 'c' ? X.puddles() : undefined, bump: 0.6 }),
  grass: mat(0x2f4a30, { map: X.grass(), bump: 2, rough: 1 }),
  white: mat(0xd8d2c2, { rough: 0.6 }),
  shutter: mat(0x24443c, { map: X.planks(0x2a5046), rough: 0.7 }),
  door: mat(0x5a2a24, { map: X.planks(0x6a3028), rough: 0.5 }),
  wood: mat(0x5a4636, { map: X.planks(0x6a5240) }),
  iron: mat(0x1c1f24, { rough: 0.45, metal: 0.8 }),
  bark: mat(0x3a2e26, { map: X.bark(), bump: 3 }),
  brass: mat(0xb8923a, { rough: 0.3, metal: 0.9 }),
  rubber: mat(0x15161a, { rough: 0.9 }),
  skin: mat(0xe0b090, { rough: 0.7 }),
}
const leafs = [0x24452e, 0x2c5236, 0x1d3a2a, 0x36603c].map((c) => mat(c, { rough: 0.9 }))

// ---------- Bauhelfer ----------
/** Texturkoordinaten nach Flächenrichtung in Metern, damit Muster überall gleich groß sind. */
function meter(g: T.BufferGeometry, size = 2) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)),
      ay = Math.abs(n.getY(i)),
      az = Math.abs(n.getZ(i))
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) / size, p.getZ(i) / size)
    else if (ax >= az) uv.setXY(i, p.getZ(i) / size, p.getY(i) / size)
    else uv.setXY(i, p.getX(i) / size, p.getY(i) / size)
  }
  return g
}
function add<G extends T.Object3D>(o: G, parent: T.Object3D = scene) {
  o.traverse((m) => {
    if ((m as T.Mesh).isMesh) m.castShadow = m.receiveShadow = true
  })
  parent.add(o)
  return o
}
function box(m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number, parent: T.Object3D = scene, r = 0.03, size = 2) {
  const mesh = new T.Mesh(meter(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), size), m)
  mesh.position.set(x, y, z)
  return add(mesh, parent)
}
const up = new T.Vector3(0, 1, 0)
function tube(m: T.Material, a: number[], b: number[], r: number, parent: T.Object3D = scene, r2 = r) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b)
  const d = B.clone().sub(A)
  const mesh = new T.Mesh(meter(new T.CylinderGeometry(r2, r, d.length(), 12), 1), m)
  mesh.position.copy(A).addScaledVector(d, 0.5)
  mesh.quaternion.setFromUnitVectors(up, d.normalize())
  return add(mesh, parent)
}
function ball(m: T.Material, r: number, x: number, y: number, z: number, parent: T.Object3D = scene, sx = 1, sy = 1, sz = 1) {
  const mesh = new T.Mesh(new T.SphereGeometry(r, 20, 14), m)
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  return add(mesh, parent)
}

// ---------- Boden ----------
function ground(m: T.Material, w: number, d: number, x: number, z: number, y = 0, size = 2) {
  const g = new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2)
  meter(g, size)
  const mesh = new T.Mesh(g, m)
  mesh.position.set(x, y, z)
  mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}
ground(M.grass, 80, 50, 0, -26.5)
ground(M.cobble, 80, 3.6, 0, 0.3, 0.14, 2.4)
box(M.stone, 80, 0.3, 0.3, 0, 0, 2.15, scene, 0.05)
const street = ground(M.street, 80, 30, 0, 17.1, 0, 5)
if (style === 'c') {
  // Nasse Straße: ein Spiegel liegt knapp unter dem halb durchsichtigen Asphalt.
  const mirror = new Reflector(new T.PlaneGeometry(80, 30), { textureWidth: 1024, textureHeight: 1024, color: 0x777777 })
  mirror.rotation.x = -Math.PI / 2
  mirror.position.set(0, -0.02, 17.1)
  scene.add(mirror)
  const sm = street.material as T.MeshStandardMaterial
  sm.transparent = true
  sm.opacity = 0.72
}

// ---------- Haus ----------
const house = new T.Group()
house.position.set(-2.6, 0, -6.6)
scene.add(house)
const W = 7.2,
  D = 7,
  H = 5.6,
  RISE = 3.5
box(M.stone, W + 0.3, 0.6, D + 0.3, 0, 0.3, 0, house, 0.06, 1.6)
box(M.brick, W, H, D, 0, H / 2 + 0.3, 0, house, 0.02, 2.2)
box(M.white, W + 0.12, 0.18, D + 0.12, 0, 3.25, 0, house)
{
  // Giebel und Dach.
  const tri = new T.Shape([new T.Vector2(-W / 2, 0), new T.Vector2(W / 2, 0), new T.Vector2(0, RISE)])
  for (const s of [-1, 1]) {
    const g = new T.ShapeGeometry(tri)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.2, uv.getY(i) / 2.2)
    const gable = new T.Mesh(g, M.brick)
    gable.position.set(0, H + 0.3, (s * D) / 2)
    if (s < 0) gable.rotation.y = Math.PI
    add(gable, house)
  }
  const ang = Math.atan2(RISE, W / 2),
    run = Math.hypot(W / 2, RISE) + 0.55
  for (const s of [-1, 1]) {
    const slab = box(M.roof, run, 0.16, D + 0.9, 0, 0, 0, house, 0.04, 1.5)
    slab.position.set(s * (W / 4 + 0.2 * Math.cos(ang)), H + 0.3 + RISE / 2 - 0.1 * Math.sin(ang) + 0.1, 0)
    slab.rotation.z = -s * ang
    tube(M.iron, [s * (W / 2 + 0.42), H + 0.12, -D / 2 - 0.45], [s * (W / 2 + 0.42), H + 0.12, D / 2 + 0.45], 0.09, house)
    tube(M.iron, [s * (W / 2 + 0.36), H + 0.1, D / 2 - 0.3], [s * (W / 2 + 0.08), 0.5, D / 2 - 0.3], 0.06, house)
  }
  tube(M.roof, [0, H + 0.42 + RISE, -D / 2 - 0.45], [0, H + 0.42 + RISE, D / 2 + 0.45], 0.14, house)
  box(M.brick, 0.8, 2.4, 0.8, 1.7, H + 2.2, -1.2, house, 0.02, 1.4)
  box(M.stone, 0.95, 0.14, 0.95, 1.7, H + 3.45, -1.2, house)
  for (const x of [1.52, 1.88]) tube(M.door, [x, H + 3.5, -1.2], [x, H + 3.9, -1.2], 0.12, house, 0.1)
}
function win(x: number, y: number, seed: number, lit = true, w = 1.1, h = 1.5) {
  const z = D / 2
  box(M.white, w + 0.22, h + 0.22, 0.14, x, y, z, house, 0.03)
  const pane = new T.Mesh(new T.PlaneGeometry(w, h), lit ? glow(0xffc070, X.windowLit(seed, seed % 5 !== 0)) : mat(0x0c1218, { rough: 0.15 }))
  pane.position.set(x, y, z + 0.075)
  house.add(pane)
  box(M.stone, w + 0.4, 0.1, 0.26, x, y - h / 2 - 0.14, z + 0.08, house)
  for (const s of [-1, 1]) {
    const sh = box(M.shutter, w / 2, h + 0.1, 0.06, x + s * (w * 0.78 + 0.1), y, z + 0.05, house, 0.015, 0.7)
    sh.rotation.y = -s * 0.18
  }
}
win(-2.1, 2.0, 1)
win(2.1, 2.0, 2, false)
win(-2.1, 4.6, 3, false)
win(0, 4.6, 4)
win(2.1, 4.6, 5)
win(0, H + 1.5, 6, true, 0.8, 1)
{
  // Haustür mit Vordach, Stufen und Lampe.
  const z = D / 2
  box(M.white, 1.5, 2.6, 0.16, 0, 1.6, z, house, 0.04)
  box(M.door, 1.2, 2.3, 0.1, 0, 1.5, z + 0.06, house, 0.02, 0.8)
  const top = new T.Mesh(new T.PlaneGeometry(1.1, 0.4), glow(0xffc070, undefined, 0.7))
  top.position.set(0, 2.45, z + 0.12)
  house.add(top)
  ball(M.brass, 0.06, 0.42, 1.45, z + 0.14, house)
  box(M.stone, 2, 0.16, 1, 0, 0.38, z + 0.5, house, 0.04, 1.4)
  box(M.stone, 2.4, 0.16, 1.4, 0, 0.22, z + 0.7, house, 0.04, 1.4)
  const roof = box(M.roof, 2.1, 0.1, 1.1, 0, 3.15, z + 0.5, house, 0.03, 1.2)
  roof.rotation.x = 0.35
  for (const s of [-1, 1]) tube(M.iron, [s * 0.95, 2.6, z], [s * 0.95, 3.0, z + 0.9], 0.03, house)
  tube(M.iron, [1.1, 2.5, z], [1.1, 2.5, z + 0.3], 0.025, house)
  ball(glow(0xffb860, undefined, 3), 0.12, 1.1, 2.38, z + 0.3, house)
  // Efeu an der Hausecke und Büsche davor.
  for (let i = 0; i < 26; i++) {
    const t = i / 26
    ball(leafs[i % 4], 0.22 + (i % 3) * 0.08, -W / 2 + 0.2 + Math.sin(i * 2.1) * 0.5 * (1 - t) + 0.3, 0.6 + t * 4.4, z + 0.06, house, 1, 1, 0.45)
  }
  for (const [x, s] of [[-2.6, 0.7], [-1.7, 0.55], [2, 0.65], [2.8, 0.5]]) {
    ball(leafs[1], s, x, s * 0.85 + 0.25, z + 0.75, house, 1, 0.85, 1)
    ball(leafs[3], s * 0.6, x + 0.35, s * 1.3 + 0.25, z + 0.9, house)
  }
}

// ---------- Zaun, Laterne, Bank, Briefkasten ----------
for (let x = 2.2; x < 16; x += 0.34) {
  const h = 1.05 + Math.sin(x * 3.1) * 0.04
  box(M.white, 0.16, h, 0.05, x, h / 2 + 0.14, -1.9, scene, 0.02).rotation.z = Math.sin(x * 7) * 0.03
}
for (const y of [0.5, 0.95]) box(M.white, 14, 0.09, 0.05, 9.1, y, -1.96)
function lamp(x: number, z: number) {
  tube(M.iron, [x, 0.14, z], [x, 0.6, z], 0.16, scene, 0.09)
  tube(M.iron, [x, 0.6, z], [x, 4.6, z], 0.075, scene, 0.055)
  const arc = new T.Mesh(new T.TorusGeometry(0.6, 0.045, 8, 16, Math.PI / 2), M.iron)
  arc.position.set(x - 0.6, 4.6, z)
  add(arc)
  tube(M.iron, [x - 0.6, 5.22, z], [x - 0.6, 4.95, z], 0.05, scene, 0.34)
  ball(glow(0xffb45a, undefined, 4), 0.17, x - 0.6, 4.86, z)
  const l = new T.PointLight(0xffa850, style === 'c' ? 90 : style === 'a' ? 55 : 30, 26, 1.8)
  l.position.set(x - 0.6, 4.7, z)
  l.castShadow = true
  l.shadow.mapSize.setScalar(1024)
  l.shadow.bias = -0.003
  scene.add(l)
  if (style === 'c') {
    // Sichtbarer Lichtkegel im Regen.
    const c = document.createElement('canvas')
    c.width = 4
    c.height = 128
    const g = c.getContext('2d')!
    const grd = g.createLinearGradient(0, 0, 0, 128)
    grd.addColorStop(0, 'rgba(255,190,110,.5)')
    grd.addColorStop(0.5, 'rgba(255,190,110,.12)')
    grd.addColorStop(1, 'rgba(255,190,110,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, 4, 128)
    const cone = new T.Mesh(
      new T.CylinderGeometry(0.25, 4.4, 4.9, 48, 1, true),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: 0.32 }),
    )
    cone.position.set(x - 0.6, 2.42, z)
    scene.add(cone)
  }
}
lamp(5.2, 1.0)
{
  // Bank.
  const b = new T.Group()
  b.position.set(-7.2, 0.14, 0.2)
  scene.add(b)
  for (const z of [-0.18, 0, 0.18]) box(M.wood, 1.9, 0.06, 0.15, 0, 0.5, z, b, 0.02, 0.8)
  for (const y of [0.78, 0.98]) box(M.wood, 1.9, 0.15, 0.05, 0, y, -0.3, b, 0.02, 0.8)
  for (const s of [-1, 1]) {
    tube(M.iron, [s * 0.8, 0, 0.2], [s * 0.8, 0.48, 0.2], 0.04, b)
    tube(M.iron, [s * 0.8, 0, -0.26], [s * 0.8, 1.08, -0.34], 0.04, b)
  }
  // Briefkasten am Zaun.
  tube(M.wood, [2.75, 0.14, -1.6], [2.75, 1.2, -1.6], 0.06)
  box(mat(0x9a8a2e, { rough: 0.4, metal: 0.4 }), 0.5, 0.34, 0.3, 2.75, 1.36, -1.6, scene, 0.08)
}

// ---------- Baum ----------
{
  const t = new T.Group()
  t.position.set(8.6, 0, -6)
  scene.add(t)
  tube(M.bark, [0, 0, 0], [0.3, 2.6, 0.1], 0.48, t, 0.34)
  tube(M.bark, [0.3, 2.6, 0.1], [1.4, 5.2, 0.4], 0.32, t, 0.18)
  tube(M.bark, [0.3, 2.6, 0.1], [-1.4, 4.6, -0.6], 0.26, t, 0.14)
  tube(M.bark, [0.9, 4, 0.3], [0.2, 6, 1.6], 0.16, t, 0.08)
  let s = 7
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 34; i++) {
    const a = r() * 6.28,
      rad = 0.4 + r() * 2.5,
      y = 5 + r() * 2.6 - rad * 0.3
    const g = new T.SphereGeometry(0.8 + r() * 0.75, 12, 9)
    const p = g.attributes.position
    for (let k = 0; k < p.count; k++) {
      const n = 1 + Math.sin(p.getX(k) * 5 + i) * 0.12 + Math.cos(p.getY(k) * 6 + i) * 0.1 + Math.sin(p.getZ(k) * 7) * 0.08
      p.setXYZ(k, p.getX(k) * n, p.getY(k) * n * 0.8, p.getZ(k) * n)
    }
    g.computeVertexNormals()
    const m = new T.Mesh(g, leafs[i % 4])
    m.position.set(0.7 + Math.cos(a) * rad, y, Math.sin(a) * rad)
    add(m, t)
  }
}

// ---------- Kinder und Rad ----------
function kid(x: number, z: number, yaw: number, coat: number, hair: number, riding = false) {
  const k = new T.Group()
  k.position.set(x, riding ? 0.42 : z > 2.2 ? 0 : 0.14, z)
  k.rotation.y = yaw
  k.scale.setScalar(0.82)
  scene.add(k)
  const jacket = mat(coat, { rough: 0.55 }),
    jeans = mat(0x2b3a58, { rough: 0.8 }),
    hairM = mat(hair, { rough: 0.9 }),
    shoe = mat(0xd8d4c8, { rough: 0.6 })
  const cap = (m: T.Material, r: number, len: number, px: number, py: number, pz: number, rx = 0, rz = 0) => {
    const mesh = new T.Mesh(new T.CapsuleGeometry(r, len, 6, 14), m)
    mesh.position.set(px, py, pz)
    mesh.rotation.set(rx, 0, rz)
    return add(mesh, k)
  }
  cap(jacket, 0.2, 0.3, 0, 0.92, 0, riding ? 0.35 : 0)
  box(jacket, 0.44, 0.1, 0.36, 0, 0.66, 0, k, 0.05)
  const hy = riding ? 1.36 : 1.4,
    hz = riding ? 0.16 : 0
  ball(M.skin, 0.2, 0, hy, hz, k)
  ball(hairM, 0.215, 0, hy + 0.05, hz - 0.035, k, 1, 0.92, 1)
  ball(jacket, 0.2, 0, hy - 0.2, hz - 0.12, k, 1.05, 0.6, 0.9)
  for (const s of [-1, 1]) {
    ball(mat(0x15161a), 0.028, s * 0.075, hy, hz + 0.185, k)
    if (riding) {
      cap(jeans, 0.075, 0.34, s * 0.11, 0.42, 0.14, -1.0 + s * 0.35)
      cap(jeans, 0.065, 0.3, s * 0.11, 0.16, 0.2 + s * 0.1, 0.15)
      cap(jacket, 0.065, 0.36, s * 0.24, 0.95, 0.3, -1.15)
    } else {
      cap(jeans, 0.08, 0.42, s * 0.11, 0.33, 0)
      cap(jacket, 0.065, 0.36, s * 0.27, 0.9, s > 0 ? 0.12 : 0, s > 0 ? -0.9 : 0, s * 0.12)
    }
    box(shoe, 0.13, 0.09, 0.26, s * 0.11, riding ? -0.02 : 0.045, (riding ? 0.24 + s * 0.1 : 0) + 0.05, k, 0.04)
  }
  if (!riding) {
    // Funkgerät in der Hand.
    box(M.iron, 0.09, 0.2, 0.06, 0.27, 1.02, 0.36, k, 0.02)
    tube(M.iron, [0.3, 1.1, 0.36], [0.3, 1.42, 0.36], 0.012, k)
    ball(glow(0xff5a3a), 0.018, 0.25, 1.09, 0.39, k)
  }
  box(mat(0x4a5058, { rough: 0.8 }), 0.34, 0.4, 0.18, 0, 0.98, -0.24, k, 0.07)
  return k
}
function bike(x: number, z: number, yaw: number, paint: number) {
  const b = new T.Group()
  b.position.set(x, 0, z)
  b.rotation.y = yaw
  scene.add(b)
  const frame = mat(paint, { rough: 0.3, metal: 0.6 })
  for (const wz of [0.55, -0.52]) {
    const tyre = new T.Mesh(new T.TorusGeometry(0.3, 0.04, 10, 28), M.rubber)
    tyre.position.set(0, 0.34, wz)
    tyre.rotation.y = Math.PI / 2
    add(tyre, b)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI
      tube(M.iron, [0, 0.34 + Math.sin(a) * 0.29, wz + Math.cos(a) * 0.29], [0, 0.34 - Math.sin(a) * 0.29, wz - Math.cos(a) * 0.29], 0.006, b)
    }
  }
  const P = { rear: [0, 0.34, -0.52], seat: [0, 0.78, -0.2], crank: [0, 0.34, 0.02], head: [0, 0.86, 0.38], front: [0, 0.34, 0.55] }
  tube(frame, P.rear, P.seat, 0.025, b)
  tube(frame, P.seat, P.head, 0.03, b)
  tube(frame, P.crank, P.seat, 0.028, b)
  tube(frame, P.crank, P.head, 0.032, b)
  tube(frame, P.rear, P.crank, 0.022, b)
  tube(M.iron, P.front, [0, 1.05, 0.34], 0.022, b)
  tube(M.iron, [-0.3, 1.06, 0.33], [0.3, 1.06, 0.33], 0.018, b)
  for (const s of [-1, 1]) tube(M.rubber, [s * 0.2, 1.06, 0.33], [s * 0.32, 1.06, 0.33], 0.026, b)
  box(M.rubber, 0.16, 0.06, 0.3, 0, 0.86, -0.22, b, 0.03)
  tube(M.iron, [0, 0.78, -0.2], [0, 0.84, -0.21], 0.018, b)
  ball(glow(0xfff0c0, undefined, 5), 0.06, 0, 0.92, 0.46, b)
  if (!toon) {
    const head = new T.SpotLight(0xfff0d0, style === 'c' ? 120 : 50, 16, 0.5, 0.6, 1.4)
    head.position.set(0, 0.92, 0.46)
    head.target.position.set(0, 0, 6)
    b.add(head, head.target)
  }
  return b
}
bike(0.6, 5.2, 1.25, 0x9a3a2e)
kid(0.6, 5.2, 1.25, 0xb03a2e, 0x5a3a22, true)
kid(-1.4, 0.9, 0.5, 0x2f7a5a, 0x2a2018)
kid(-2.3, 1.5, 1.4, 0xd89a2e, 0x8a5a2a)

// ---------- Licht und Bildaufbereitung je Stil ----------
const sun = new T.DirectionalLight()
sun.castShadow = true
sun.shadow.mapSize.setScalar(2048)
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 })
sun.shadow.bias = -0.0004
sun.shadow.normalBias = 0.04
const hemi = new T.HemisphereLight()
scene.add(sun, hemi)
let composer: EffectComposer | undefined
let ink: { rt: T.WebGLRenderTarget; quad: T.Mesh; cam: T.OrthographicCamera; sc: T.Scene } | undefined
const grade = (o: { tint: number[]; lift: number[]; vig: number; grain: number; contrast: number }) =>
  new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTint: { value: new T.Vector3(...o.tint) }, uLift: { value: new T.Vector3(...o.lift) }, uVig: { value: o.vig }, uGrain: { value: o.grain }, uContrast: { value: o.contrast } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uTint,uLift; uniform float uVig,uGrain,uContrast; varying vec2 vUv;
      void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float l=dot(c,vec3(.3,.59,.11));
        c=mix(c+uLift*(1.-l), c*uTint, smoothstep(.0,.7,l));
        c=mix(vec3(.5*l+.02), c, 1.12); c=(c-.5)*uContrast+.5;
        vec2 q=vUv-.5; c*=1.-uVig*dot(q,q)*2.2;
        float n=fract(sin(dot(vUv*vec2(1920.,1080.),vec2(12.9898,78.233)))*43758.5453); c+=(n-.5)*uGrain;
        gl_FragColor=vec4(max(c,0.),1.); }`,
  })

if (style === 'a') {
  // A – Modellbau in der Abenddämmerung.
  scene.background = new T.Color(0x2a2a40)
  scene.fog = new T.Fog(0x3a3348, 30, 90)
  sun.color.set(0xff9a58)
  sun.intensity = 7
  sun.position.set(-18, 8, 14)
  hemi.color.set(0x7088c8)
  hemi.groundColor.set(0x3a3028)
  hemi.intensity = 2.6
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.55
} else if (style === 'c') {
  // C – Regennacht wie im Kino.
  scene.background = new T.Color(0x060b14)
  scene.fog = new T.FogExp2(0x0a1420, 0.03)
  sun.color.set(0x6a8ad0)
  sun.intensity = 2.2
  sun.position.set(12, 18, 6)
  hemi.color.set(0x3a5a98)
  hemi.groundColor.set(0x141820)
  hemi.intensity = 1.9
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.5
  const far = new T.PointLight(0x4fb0c0, 120, 34, 1.6)
  far.position.set(-12, 4, 6)
  scene.add(far)
  // Regen.
  const N = 2600
  const p = new Float32Array(N * 6)
  for (let i = 0; i < N; i++) {
    const x = (Math.random() - 0.5) * 44,
      y = Math.random() * 16,
      z = (Math.random() - 0.5) * 40 + 2
    p.set([x, y, z, x + 0.06, y - 0.55, z + 0.03], i * 6)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xaac4e0, transparent: true, opacity: 0.22 })))
} else {
  // B – Tuschezeichnung.
  scene.background = new T.Color(0x9a9aa0)
  sun.color.set(0xffffff)
  sun.intensity = 2.4
  sun.position.set(-12, 12, 14)
  hemi.intensity = 1.3
}

function setup(w: number, h: number) {
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  const px = renderer.getPixelRatio()
  if (toon) {
    const rt = new T.WebGLRenderTarget(w * px, h * px, { depthTexture: new T.DepthTexture(w * px, h * px), samples: 4 })
    const quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: { tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, uPx: { value: new T.Vector2(1 / (w * px), 1 / (h * px)) }, uNear: { value: camera.near }, uFar: { value: camera.far } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: `#include <packing>
          uniform sampler2D tColor,tDepth; uniform vec2 uPx; uniform float uNear,uFar; varying vec2 vUv;
          float dep(vec2 o){ return -perspectiveDepthToViewZ(texture2D(tDepth,vUv+o*uPx).x,uNear,uFar); }
          vec3 col(vec2 o){ return pow(texture2D(tColor,vUv+o*uPx).rgb,vec3(.4545)); }
          float lum(vec2 o){ return dot(col(o),vec3(.3,.59,.11)); }
          void main(){
            vec3 c=col(vec2(0.)); float l=dot(c,vec3(.3,.59,.11)); float d=dep(vec2(0.));
            float w=1.6;
            float ed=abs(dep(vec2(w,0.))-dep(vec2(-w,0.)))+abs(dep(vec2(0.,w))-dep(vec2(0.,-w)));
            float el=abs(lum(vec2(w,0.))-lum(vec2(-w,0.)))+abs(lum(vec2(0.,w))-lum(vec2(0.,-w)));
            float edge=max(smoothstep(.02,.05,ed/d), smoothstep(.22,.4,el));
            // Drei Tonwerte plus warmes Licht als einzige Farbe.
            vec3 ink=vec3(.05,.07,.12), mid=vec3(.2,.34,.4), paper=vec3(.9,.86,.76), warm=vec3(.96,.62,.2);
            float warmth=smoothstep(.12,.34,c.r-c.b)*smoothstep(.45,.7,l);
            vec3 o=mix(ink,mid,smoothstep(.2,.3,l)); o=mix(o,paper,smoothstep(.52,.62,l)); o=mix(o,warm,warmth);
            // Schraffur in den Schatten.
            vec2 px=gl_FragCoord.xy; float h1=step(.5,fract((px.x+px.y)/7.)), h2=step(.5,fract((px.x-px.y)/7.));
            float sh=smoothstep(.5,.34,l); o=mix(o,ink,sh*h1*.5); o=mix(o,ink,smoothstep(.3,.18,l)*h2*.5);
            o=mix(o,ink,edge);
            float n=fract(sin(dot(floor(px/2.),vec2(12.9898,78.233)))*43758.5453); o+=(n-.5)*.05;
            vec2 q=vUv-.5; o*=1.-dot(q,q)*.5;
            gl_FragColor=vec4(o,1.);
            #include <colorspace_fragment>
          }`,
      }),
    )
    const sc = new T.Scene()
    sc.add(quad)
    ink = { rt, quad, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc }
    return
  }
  const rt = new T.WebGLRenderTarget(w * px, h * px, { type: T.HalfFloatType, samples: 4 })
  composer = new EffectComposer(renderer, rt)
  composer.addPass(new RenderPass(scene, camera))
  if (style === 'a') {
    // Geringe Schärfentiefe lässt die Stadt wie ein Modell wirken.
    composer.addPass(new BokehPass(scene, camera, { focus: camera.position.distanceTo(target), aperture: 0.0006, maxblur: 0.007 }))
    composer.addPass(new UnrealBloomPass(new T.Vector2(w, h), 0.35, 0.6, 0.9))
    composer.addPass(grade({ tint: [1.06, 1.0, 0.92], lift: [0.0, 0.012, 0.035], vig: 0.9, grain: 0.02, contrast: 1.06 }))
  } else {
    composer.addPass(new UnrealBloomPass(new T.Vector2(w, h), 0.55, 0.7, 0.85))
    composer.addPass(grade({ tint: [1.1, 0.98, 0.84], lift: [0.0, 0.03, 0.05], vig: 1.3, grain: 0.045, contrast: 1.12 }))
  }
  composer.addPass(new OutputPass())
}
setup(innerWidth, innerHeight)
addEventListener('resize', () => setup(innerWidth, innerHeight))
function frame() {
  if (ink) {
    renderer.setRenderTarget(ink.rt)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(ink.sc, ink.cam)
  } else composer!.render()
  requestAnimationFrame(frame)
}
frame()
;(window as never as { ready: boolean }).ready = true
