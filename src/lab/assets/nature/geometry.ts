import { BufferGeometry, Color, Float32BufferAttribute, Quaternion, Vector3 } from 'three'
import { random } from '../../core/contracts'

const up = new Vector3(0, 1, 0)
export const tau = Math.PI * 2
export const radial = (angle: number, radius: number, y: number) =>
  new Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle))

// Ring order is clockwise from above. Single-point rings close the ends.
export function foliage(seed: number, simple: boolean) {
  const rand = random(seed)
  const positions: number[] = []
  const colors: number[] = []
  const turn = rand() * tau
  const warmth = rand()
  const tone = (a: number, b: number) => new Color(a).lerp(new Color(b), warmth)
  function band(low: Vector3[], high: Vector3[], color: Color) {
    for (let i = 0; i < Math.max(low.length, high.length); i++) {
      const a = low[i % low.length],
        b = low[(i + 1) % low.length]
      const c = high[i % high.length],
        d = high[(i + 1) % high.length]
      const k = 0.93 + rand() * 0.13
      for (const v of low.length === 1
        ? [a, c, d]
        : high.length === 1
          ? [a, c, b]
          : [a, c, b, b, c, d]) {
        positions.push(v.x, v.y, v.z)
        colors.push(color.r * k, color.g * k, color.b * k)
      }
    }
  }

  function twig(a: Vector3, b: Vector3, base: number, tip: number, bark: Color, n = 4) {
    const align = new Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())
    const ring = (r: number, p: Vector3) =>
      Array.from({ length: n }, (_, i) =>
        radial(turn + (i * tau) / n, r, 0)
          .applyQuaternion(align)
          .add(p),
      )
    const lower = ring(base, a),
      upper = ring(tip, b)
    if (a.y === 0) lower.forEach((v) => v.setY(0))
    band(lower, upper, bark)
    band(upper, [b], bark)
  }

  // Staggering the profiles avoids the vertical ribs of a revolved sphere.
  function tuft(center: Vector3, r: number, h: number, tint: Color, n: number) {
    const phase = rand() * tau
    function ring(y: number, width: number, offset: number) {
      return Array.from({ length: n }, (_, i) =>
        radial(
          phase + ((i + offset) * tau) / n,
          r * width * (0.87 + 0.22 * rand()),
          h * (y + 0.17 * rand() - 0.085),
        ).add(center),
      )
    }
    const cap = [center.clone().add(new Vector3(0.1 * r, h, 0))]
    const root = [center.clone().add(new Vector3(0, -h, 0))]
    if (simple) {
      const lower = ring(-0.46, 1, 0),
        upper = ring(0.46, 0.93, 0.5)
      band(root, lower, tint.clone().multiplyScalar(0.64))
      band(lower, upper, tint)
      band(upper, cap, tint.clone().multiplyScalar(1.16))
      return
    }
    const mid = ring(0, 1, 0)
    const foot = ring(-0.62, 0.76, 0.35),
      top = ring(0.69, 0.7, 0.43)
    band(root, foot, tint.clone().multiplyScalar(0.57))
    band(foot, mid, tint.clone().multiplyScalar(0.78))
    band(mid, top, tint)
    band(top, cap, tint.clone().lerp(new Color(0xffe6a3), 0.12))
  }

  function finish() {
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new Float32BufferAttribute(positions, 3))
    mesh.setAttribute('color', new Float32BufferAttribute(colors, 3))
    mesh.computeVertexNormals()
    mesh.computeBoundingSphere()
    mesh.computeBoundingBox()
    return mesh
  }
  return { simple, rand, turn, warmth, tone, band, twig, tuft, finish }
}
export type Foliage = ReturnType<typeof foliage>
