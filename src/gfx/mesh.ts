import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, Quaternion, Vector3 } from 'three'

export type XYZ = [number, number, number]
const up = new Vector3(0, 1, 0)
const box = new BoxGeometry().toNonIndexed()
const blob = new IcosahedronGeometry(1)
const lathes = new Map<number, BufferGeometry>()
// Keil: Dreiecksprisma, First entlang z, Grundfläche bei y = 0.
const wedge = new BufferGeometry()
{
  const A = [-0.5, 0, -0.5], B = [0.5, 0, -0.5], C = [0, 1, -0.5], D = [-0.5, 0, 0.5], E = [0.5, 0, 0.5], F = [0, 1, 0.5]
  wedge.setAttribute('position', new Float32BufferAttribute([A, C, B, D, E, F, A, D, F, A, F, C, B, C, F, B, F, E].flat(), 3))
}

export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** Sammelt bemalte, flach schattierte Teile zu einer einzigen Geometrie. */
export class Mesh {
  private readonly positions: number[] = []
  private readonly colors: number[] = []
  private rng: () => number
  /** Zufällige Helligkeitsschwankung je Teil, damit Flächen nicht steril wirken. */
  constructor(public jitter = 0, seed = 7) {
    this.rng = random(seed)
  }
  private stamp(source: BufferGeometry, paint: number, at: XYZ, scale: XYZ, turn?: Quaternion, topScale = 1) {
    const v = new Vector3(),
      center = new Vector3(...at),
      size = new Vector3(...scale)
    const tint = new Color(paint)
    if (this.jitter) tint.multiplyScalar(1 + (this.rng() - 0.5) * 2 * this.jitter)
    const src = source.getAttribute('position')
    for (let i = 0; i < src.count; i++) {
      v.fromBufferAttribute(src, i).multiply(size)
      if (v.y > 0) {
        v.x *= topScale
        v.z *= topScale
      }
      if (turn) v.applyQuaternion(turn)
      v.add(center)
      this.positions.push(v.x, v.y, v.z)
      this.colors.push(tint.r, tint.g, tint.b)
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
  round(paint: number, at: XYZ, h: number, base: number, top = base, sides = 8, turn?: Quaternion) {
    let lathe = lathes.get(sides)
    if (!lathe) lathes.set(sides, (lathe = new CylinderGeometry(1, 1, 1, sides).toNonIndexed()))
    this.stamp(lathe, paint, at, [base, h, base], turn, top / base)
  }
  facet(paint: number, at: XYZ, radii: XYZ, turn?: Quaternion) {
    this.stamp(blob, paint, at, radii, turn)
  }
  /** Giebelkeil: `at` ist die Mitte der Grundfläche, der First läuft entlang z. */
  wedge(paint: number, at: XYZ, size: XYZ, turn?: Quaternion) {
    this.stamp(wedge, paint, at, size, turn)
  }
  /**
   * `warp` verbiegt das fertige Modell, `ground` dunkelt es zum Boden hin ab
   * (Höhe in Metern, bis zu der der Verlauf reicht).
   */
  finish(opts: { warp?: (v: Vector3) => void; ground?: number; floor?: number } = {}) {
    const p = this.positions,
      c = this.colors
    const v = new Vector3()
    for (let i = 0; i < p.length; i += 3) {
      if (opts.ground) {
        const t = Math.min(1, Math.max(0, p[i + 1] / opts.ground))
        const f = (opts.floor ?? 0.55) + (1 - (opts.floor ?? 0.55)) * t * t * (3 - 2 * t)
        c[i] *= f
        c[i + 1] *= f
        c[i + 2] *= f
      }
      if (opts.warp) {
        opts.warp(v.set(p[i], p[i + 1], p[i + 2]))
        p[i] = v.x
        p[i + 1] = v.y
        p[i + 2] = v.z
      }
    }
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new Float32BufferAttribute(p, 3))
    mesh.setAttribute('color', new Float32BufferAttribute(c, 3))
    mesh.computeVertexNormals()
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
    return mesh
  }
}

export const yaw = (rad: number) => new Quaternion().setFromAxisAngle(up, rad)
export const pitch = (rad: number) => new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), rad)
export const roll = (rad: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), rad)
