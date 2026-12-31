import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Quaternion,
  Vector3,
} from 'three'

type XYZ = [number, number, number]
const up = new Vector3(0, 1, 0)

// Batch the small painted parts of one prop into a single, flat-shaded mesh.
// Only CPU-side templates live past construction (never submitted to WebGL).
const box = new BoxGeometry().toNonIndexed()
const gem = new IcosahedronGeometry(1)
const cylinders = new Map<number, BufferGeometry>()

export class Joinery {
  private readonly positions: number[] = []
  private readonly colors: number[] = []

  private stamp(
    source: BufferGeometry,
    paint: number,
    at: XYZ,
    scale: XYZ,
    turn?: Quaternion,
    topScale = 1,
  ) {
    const vertex = new Vector3()
    const center = new Vector3(...at)
    const size = new Vector3(...scale)
    const tint = new Color(paint)
    const vertices = source.getAttribute('position')
    for (let i = 0; i < vertices.count; i++) {
      vertex.fromBufferAttribute(vertices, i).multiply(size)
      if (vertex.y > 0) {
        vertex.x *= topScale
        vertex.z *= topScale
      }
      if (turn) vertex.applyQuaternion(turn)
      vertex.add(center)
      this.positions.push(vertex.x, vertex.y, vertex.z)
      this.colors.push(tint.r, tint.g, tint.b)
    }
  }

  block(paint: number, at: XYZ, size: XYZ, turn?: Quaternion) {
    this.stamp(box, paint, at, size, turn)
  }

  // Width and thickness refer to local x and z. A beam runs along local y.
  beam(paint: number, a: XYZ, b: XYZ, width: number, thickness = width) {
    const delta = new Vector3(...b).sub(new Vector3(...a))
    const length = delta.length()
    const mid = new Vector3(...a).addScaledVector(delta, 0.5)
    this.block(
      paint,
      mid.toArray(),
      [width, length, thickness],
      new Quaternion().setFromUnitVectors(up, delta.normalize()),
    )
  }

  round(paint: number, at: XYZ, h: number, base: number, top = base, sides = 8, turn?: Quaternion) {
    let lathe = cylinders.get(sides)
    if (!lathe) {
      lathe = new CylinderGeometry(1, 1, 1, sides).toNonIndexed()
      cylinders.set(sides, lathe)
    }
    this.stamp(lathe, paint, at, [base, h, base], turn, top / base)
  }

  facet(paint: number, at: XYZ, radii: XYZ, turn?: Quaternion) {
    this.stamp(gem, paint, at, radii, turn)
  }

  finish() {
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    mesh.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    mesh.computeVertexNormals()
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
    return mesh
  }
}

export function yaw(radians: number) {
  return new Quaternion().setFromAxisAngle(up, radians)
}

export function pitch(radians: number) {
  return new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), radians)
}
