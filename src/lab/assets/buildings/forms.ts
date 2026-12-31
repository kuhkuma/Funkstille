import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'

type V = [number, number, number]
/** Emit one indexed mesh in metres. Work in a local facade frame with +z outward. */
export class Forms {
  private xyz: number[] = []
  private normal: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private pigment = new Color()
  private yaw = 0
  private x = 0
  private z = 0
  private ornamentScale = 1
  private pivot = 0
  frame(yaw = 0, x = 0, z = 0, ornamentScale = 1, pivot = 0) {
    this.ornamentScale = ornamentScale
    this.pivot = pivot
    this.yaw = yaw
    this.x = x
    this.z = z
  }
  private transform([x, y, z]: V): V {
    if (this.ornamentScale !== 1) {
      x *= this.ornamentScale
      y = this.pivot + (y - this.pivot) * this.ornamentScale
    }
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw)
    return [this.x + c * x + s * z, y, this.z - s * x + c * z]
  }
  private face(color: number, a: V, b: V, c: V, d?: V) {
    const u = new Vector3().subVectors(new Vector3(...b), new Vector3(...a))
    const v = new Vector3().subVectors(new Vector3(...c), new Vector3(...a))
    const n = u.cross(v).normalize()
    const base = this.xyz.length / 3
    // Gentle local occlusion under eaves and on soffits.
    const rgb = this.pigment.setHex(color).multiplyScalar(1 + Math.min(n.y, 0) * 0.26)
    for (const p of d ? [a, b, c, d] : [a, b, c]) {
      this.xyz.push(...p)
      this.normal.push(n.x, n.y, n.z)
      this.colors.push(rgb.r, rgb.g, rgb.b)
    }
    this.indices.push(base, base + 1, base + 2)
    if (d) this.indices.push(base, base + 2, base + 3)
  }
  // Flat panes sit inside dimensional joinery. Hidden backs need no triangles.
  pane(x: number, y: number, z: number, w: number, h: number, color: number) {
    const l = x - w / 2,
      r = x + w / 2,
      b = y - h / 2,
      t = y + h / 2
    this.face(
      color,
      this.transform([l, b, z]),
      this.transform([r, b, z]),
      this.transform([r, t, z]),
      this.transform([l, t, z]),
    )
  }
  gable(y: number, w: number, h: number, color: number, topWidth = 0) {
    const l = this.transform([-w / 2, y, 0]),
      r = this.transform([w / 2, y, 0])
    this.face(
      color,
      l,
      r,
      this.transform([topWidth / 2, y + h, 0]),
      topWidth ? this.transform([-topWidth / 2, y + h, 0]) : undefined,
    )
  }
  pyramid(y: number, w: number, h: number, d: number, color: number) {
    const a = this.transform([-w / 2, y, d / 2]),
      b = this.transform([w / 2, y, d / 2])
    const c = this.transform([w / 2, y, -d / 2]),
      e = this.transform([-w / 2, y, -d / 2])
    const top = this.transform([0, y + h, 0])
    this.face(color, a, b, top)
    this.face(color, b, c, top)
    this.face(color, c, e, top)
    this.face(color, e, a, top)
  }
  /** Rotation around the local z axis is used for pitched rafters, braces and fascias. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, roll = 0) {
    const cos = Math.cos(roll),
      sin = Math.sin(roll)
    const p = (u: number, v: number, t: number) =>
      this.transform([
        x + (u * w * cos - v * h * sin) / 2,
        y + (u * w * sin + v * h * cos) / 2,
        z + (t * d) / 2,
      ])
    const a = p(-1, -1, 1),
      b = p(1, -1, 1),
      c = p(1, 1, 1),
      e = p(-1, 1, 1)
    const f = p(-1, -1, -1),
      g = p(1, -1, -1),
      i = p(1, 1, -1),
      j = p(-1, 1, -1)
    this.face(color, a, b, c, e)
    this.face(color, g, f, j, i)
    this.face(color, b, g, i, c)
    this.face(color, f, a, e, j)
    this.face(color, e, c, i, j)
    this.face(color, f, g, b, a)
  }
  mesh() {
    const geo = new BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position', new Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('normal', new Float32BufferAttribute(this.normal, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
    return geo
  }
}
