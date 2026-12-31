import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, Quaternion, Vector3 } from 'three'

export type XYZ = [number, number, number]
/** Oberflächen: jede bekommt ein eigenes Material mit gemalter Struktur. */
export const SURFACES = ['plain', 'siding', 'brick', 'shingle', 'wood', 'concrete', 'bark', 'leaf', 'glow', 'window'] as const
export type Surface = (typeof SURFACES)[number]
export type Parts = Partial<Record<Surface, BufferGeometry>>

const up = new Vector3(0, 1, 0)
const box = new BoxGeometry().toNonIndexed()
const rock = new IcosahedronGeometry(1)
rock.computeVertexNormals()
// Weiche Kugel: Normalen zeigen vom Mittelpunkt weg.
const sphere = new IcosahedronGeometry(1, 1)
sphere.setAttribute('normal', sphere.getAttribute('position').clone())
const lathes = new Map<number, BufferGeometry>()
// Keil: Dreiecksprisma, First entlang z, Grundfläche bei y = 0.
const wedge = new BufferGeometry()
{
  const A = [-0.5, 0, -0.5], B = [0.5, 0, -0.5], C = [0, 1, -0.5], D = [-0.5, 0, 0.5], E = [0.5, 0, 0.5], F = [0, 1, 0.5]
  wedge.setAttribute('position', new Float32BufferAttribute([A, C, B, D, E, F, A, D, F, A, F, C, B, C, F, B, F, E].flat(), 3))
  wedge.computeVertexNormals()
}

export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

type Bucket = { p: number[]; n: number[]; c: number[]; u: number[] }

/** Sammelt Bauteile je Oberfläche zu wenigen großen Geometrien. */
export class Mesh {
  private readonly buckets = new Map<Surface, Bucket>()
  private surface: Surface = 'plain'
  private rng: () => number
  /** `jitter`: zufällige Helligkeitsschwankung je Teil. */
  constructor(public jitter = 0, seed = 7) {
    this.rng = random(seed)
  }
  /** Wählt die Oberfläche für die folgenden Teile. */
  on(surface: Surface) {
    this.surface = surface
    return this
  }
  private bucket() {
    let b = this.buckets.get(this.surface)
    if (!b) this.buckets.set(this.surface, (b = { p: [], n: [], c: [], u: [] }))
    return b
  }
  private stamp(source: BufferGeometry, paint: number, at: XYZ, scale: XYZ, turn?: Quaternion, topScale = 1) {
    const b = this.bucket()
    const v = new Vector3(),
      n = new Vector3()
    const tint = new Color(paint)
    if (this.jitter) tint.multiplyScalar(1 + (this.rng() - 0.5) * 2 * this.jitter)
    const src = source.getAttribute('position'),
      nor = source.getAttribute('normal')
    for (let i = 0; i < src.count; i++) {
      v.fromBufferAttribute(src, i)
      v.set(v.x * scale[0], v.y * scale[1], v.z * scale[2])
      if (v.y > 0) {
        v.x *= topScale
        v.z *= topScale
      }
      n.fromBufferAttribute(nor, i)
      n.set(n.x / scale[0], n.y / scale[1], n.z / scale[2]).normalize()
      // Musterkoordinaten in Metern, je nach Flächenrichtung.
      const ax = Math.abs(n.x),
        ay = Math.abs(n.y),
        az = Math.abs(n.z)
      if (ay >= ax && ay >= az) b.u.push(v.x, v.z)
      else if (ax >= az) b.u.push(v.z, v.y)
      else b.u.push(v.x, v.y)
      if (turn) {
        v.applyQuaternion(turn)
        n.applyQuaternion(turn)
      }
      b.p.push(v.x + at[0], v.y + at[1], v.z + at[2])
      b.n.push(n.x, n.y, n.z)
      b.c.push(tint.r, tint.g, tint.b)
    }
  }
  block(paint: number, at: XYZ, size: XYZ, turn?: Quaternion) {
    this.stamp(box, paint, at, size, turn)
  }
  /** Balken von a nach b. */
  beam(paint: number, a: XYZ, b: XYZ, width: number, thickness = width) {
    const delta = new Vector3(...b).sub(new Vector3(...a))
    const length = delta.length()
    const mid = new Vector3(...a).addScaledVector(delta, 0.5)
    this.block(paint, mid.toArray(), [width, length, thickness], new Quaternion().setFromUnitVectors(up, delta.normalize()))
  }
  private lathe(sides: number) {
    let l = lathes.get(sides)
    if (!l) lathes.set(sides, (l = new CylinderGeometry(1, 1, 1, sides).toNonIndexed()))
    return l
  }
  round(paint: number, at: XYZ, h: number, base: number, top = base, sides = 8, turn?: Quaternion) {
    this.stamp(this.lathe(sides), paint, at, [base, h, base], turn, top / base)
  }
  /** Rundes Rohr von a nach b. */
  tube(paint: number, a: XYZ, b: XYZ, r: number, r2 = r, sides = 8) {
    const delta = new Vector3(...b).sub(new Vector3(...a))
    const length = delta.length()
    const mid = new Vector3(...a).addScaledVector(delta, 0.5)
    this.stamp(this.lathe(sides), paint, mid.toArray(), [r, length, r], new Quaternion().setFromUnitVectors(up, delta.normalize()), r2 / r)
  }
  /** Kantiger Brocken (Steine, Schrott). */
  facet(paint: number, at: XYZ, radii: XYZ, turn?: Quaternion) {
    this.stamp(rock, paint, at, radii, turn)
  }
  /** Weich schattierte Kugel (Laub, Köpfe, Büsche). */
  ball(paint: number, at: XYZ, radii: XYZ, turn?: Quaternion) {
    this.stamp(sphere, paint, at, radii, turn)
  }
  /** Giebelkeil: `at` ist die Mitte der Grundfläche, der First läuft entlang z. */
  wedge(paint: number, at: XYZ, size: XYZ, turn?: Quaternion) {
    this.stamp(wedge, paint, at, size, turn)
  }
  /** Fensterscheibe mit eigenem Bildausschnitt. `face`: 0 vorn, 1 rechts, 2 hinten, 3 links. */
  pane(paint: number, at: XYZ, w: number, h: number, face: number, uv: [number, number, number, number] = [0, 0, 1, 1]) {
    const prev = this.surface
    this.surface = 'window'
    const b = this.bucket()
    const c = new Color(paint)
    const right: XYZ = face === 0 ? [1, 0, 0] : face === 1 ? [0, 0, -1] : face === 2 ? [-1, 0, 0] : [0, 0, 1]
    const out: XYZ = face === 0 ? [0, 0, 1] : face === 1 ? [1, 0, 0] : face === 2 ? [0, 0, -1] : [-1, 0, 0]
    const corner = (sx: number, sy: number) => {
      b.p.push(at[0] + (right[0] * sx * w) / 2, at[1] + (sy * h) / 2, at[2] + (right[2] * sx * w) / 2)
      b.n.push(...out)
      b.c.push(c.r, c.g, c.b)
      b.u.push(sx < 0 ? uv[0] : uv[2], sy < 0 ? uv[1] : uv[3])
    }
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) corner(sx, sy)
    this.surface = prev
  }
  /** Alle Oberflächen. `ground` dunkelt zum Boden hin ab (Höhe des Verlaufs in Metern). */
  parts(opts: { ground?: number; floor?: number } = {}): Parts {
    const out: Parts = {}
    for (const [surface, b] of this.buckets) {
      if (opts.ground && surface !== 'window' && surface !== 'glow')
        for (let i = 0; i < b.p.length; i += 3) {
          const t = Math.min(1, Math.max(0, b.p[i + 1] / opts.ground))
          const f = (opts.floor ?? 0.6) + (1 - (opts.floor ?? 0.6)) * t * t * (3 - 2 * t)
          b.c[i] *= f
          b.c[i + 1] *= f
          b.c[i + 2] *= f
        }
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(b.p, 3))
      g.setAttribute('normal', new Float32BufferAttribute(b.n, 3))
      g.setAttribute('color', new Float32BufferAttribute(b.c, 3))
      g.setAttribute('uv', new Float32BufferAttribute(b.u, 2))
      g.computeBoundingBox()
      g.computeBoundingSphere()
      out[surface] = g
    }
    return out
  }
  /** Für einfache Modelle aus nur einer Oberfläche. */
  finish(opts: { ground?: number; floor?: number } = {}) {
    const all = this.parts(opts)
    return all[this.surface] ?? Object.values(all)[0] ?? new BufferGeometry()
  }
}

export const yaw = (rad: number) => new Quaternion().setFromAxisAngle(up, rad)
export const pitch = (rad: number) => new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), rad)
export const roll = (rad: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rad)
