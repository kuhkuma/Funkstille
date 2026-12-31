import * as T from 'three'

export const BOUNDS = { x0: -176, x1: 176, z0: -196, z1: 146 }
export const DIKE_Z = -70
export const WATT_Z = -84

const smooth = (t: number) => {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
function hash(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}
export function noise(x: number, z: number) {
  const xi = Math.floor(x),
    zi = Math.floor(z)
  const u = smooth(x - xi),
    v = smooth(z - zi)
  const a = hash(xi, zi),
    b = hash(xi + 1, zi),
    c = hash(xi, zi + 1),
    d = hash(xi + 1, zi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const plateau = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, m = 3) =>
  smooth(Math.min(x - x0, x1 - x, z - z0, z1 - z) / m + 1)

export const QUAY = { x0: -150, x1: -92, z0: -116, z1: -80 }
export const MOUND = { x: 130, z: -112, r: 27 }

/** Geländehöhe in Metern. Stadt = 0, Deich bis 4,2 m, Watt bis −1,6 m. */
export function heightAt(x: number, z: number) {
  const dz = (z - DIKE_Z) / 14
  const dike = 4.2 * Math.max(0, 1 - dz * dz)
  const quay = plateau(x, z, QUAY.x0, QUAY.x1, QUAY.z0, QUAY.z1)
  const mound = smooth((MOUND.r - Math.hypot(x - MOUND.x, z - MOUND.z)) / 6)
  let h = 0
  if (z < WATT_Z) {
    const out = smooth((WATT_Z - z) / 60)
    h = -1.6 * out + 0.22 * out * (noise(x * 0.07, z * 0.07) - 0.5)
  } else if (z > 48) h = 1.5 * noise(x * 0.035, z * 0.035) * smooth((z - 48) / 30)
  // Kai und Stationshügel heben das Watt an, der Deich liegt obenauf.
  h += (1.6 - h) * quay
  h += (1.9 - h) * mound
  return dike > 0 ? Math.max(dike, h) : h
}

export const waterLevel = (tide: number, spring: boolean) => -1.1 + tide * 1.5 + (spring ? 0.5 : 0)

const C = (h: number) => new T.Color(h)
const col = {
  grass: C(0x5f8a4a),
  grass2: C(0x4f7a44),
  dike: C(0x668958),
  crest: C(0xa19475),
  sand: C(0xbeb18d),
  mud: C(0x6d665b),
  wet: C(0x494f51),
  stone: C(0x83827c),
  gravel: C(0x777977),
  plaza: C(0x837e74),
  forest: C(0x3b5e44),
  forest2: C(0x2e4d3a),
  dirt: C(0x786753),
  yard: C(0x797469),
}
const inRect = (x: number, z: number, r: number[]) => x > r[0] && x < r[1] && z > r[2] && z < r[3]
export const AREAS = {
  plaza: [-17, 17, -15, 15],
  scrap: [104, 152, 68, 112],
  yard: [80, 122, -14, 4],
}
export function groundColor(x: number, z: number, out: T.Color) {
  const n = noise(x * 0.11, z * 0.11)
  const h = heightAt(x, z)
  if (inRect(x, z, [QUAY.x0, QUAY.x1, QUAY.z0, QUAY.z1])) return out.copy(col.stone).multiplyScalar(0.94 + n * 0.1)
  if (Math.hypot(x - MOUND.x, z - MOUND.z) < MOUND.r - 2) return out.copy(col.gravel).multiplyScalar(0.92 + n * 0.12)
  if (z < WATT_Z) {
    if (z > WATT_Z - 7) return out.copy(col.sand).multiplyScalar(0.95 + n * 0.08)
    return out.copy(col.mud).lerp(col.wet, smooth((-0.3 - h) / 1.1 + (n - 0.5) * 0.7))
  }
  if (Math.abs(z - DIKE_Z) < 14) {
    return out.copy(col.dike).lerp(col.grass2, n * 0.6)
  }
  if (inRect(x, z, AREAS.scrap)) return out.copy(col.dirt).multiplyScalar(0.9 + n * 0.16)
  if (z > 48) return out.copy(col.forest).lerp(col.forest2, smooth((z - 48) / 25) * (0.4 + n * 0.6))
  return out.copy(col.grass).lerp(col.grass2, n)
}

/** Flach schattierte Bodenfläche im 3-m-Raster. */
export function buildGround(material: T.Material) {
  const step = 3,
    pad = 60
  const pos: number[] = [],
    colors: number[] = [],
    uvs: number[] = []
  const c = new T.Color()
  // Farbe je Eckpunkt: weiche Übergänge statt harter Dreiecke.
  const tri = (a: number[], b: number[], d: number[]) => {
    for (const p of [a, b, d]) {
      groundColor(p[0], p[2], c)
      pos.push(p[0], p[1], p[2])
      colors.push(c.r, c.g, c.b)
      uvs.push(p[0], p[2])
    }
  }
  const P = (x: number, z: number) => [x, heightAt(x, z), z]
  for (let x = BOUNDS.x0 - pad; x < BOUNDS.x1 + pad; x += step)
    for (let z = BOUNDS.z0 - pad; z < BOUNDS.z1 + pad; z += step) {
      const a = P(x, z),
        b = P(x + step, z),
        d = P(x + step, z + step),
        e = P(x, z + step)
      tri(a, e, d)
      tri(a, d, b)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, material)
  mesh.receiveShadow = true
  return mesh
}

export type Road = { pts: [number, number][]; w: number; color: number; dash?: boolean }
/** Straßen als Bänder. `layer` hebt spätere Bänder minimal an, damit nichts flimmert. */
export function buildRoads(roads: Road[], material: T.Material, layer = 0) {
  const pos: number[] = [],
    colors: number[] = [],
    uvs: number[] = []
  const c = new T.Color()
  for (const [index, road] of roads.entries()) {
    c.set(road.color)
    const lift = 0.05 + layer * 0.03 + index * 0.004
    for (let i = 1; i < road.pts.length; i++) {
      const [ax, az] = road.pts[i - 1],
        [bx, bz] = road.pts[i]
      const len = Math.hypot(bx - ax, bz - az),
        n = Math.ceil(len / 1.5)
      const nx = (-(bz - az) / len) * road.w * 0.5,
        nz = ((bx - ax) / len) * road.w * 0.5
      // Etwas überlappen, damit Knicke geschlossen bleiben.
      for (let k = road.w > 10 || road.dash ? 0 : -1; k < (road.w > 10 || road.dash ? n : n + 1); k++) {
        if (road.dash && k % 4 > 1) continue
        const t0 = k / n,
          t1 = (k + 1) / n
        const q = [t0, t1].flatMap((t) => {
          const x = ax + (bx - ax) * t,
            z = az + (bz - az) * t
          return [
            [x - nx, heightAt(x - nx, z - nz) + lift, z - nz],
            [x + nx, heightAt(x + nx, z + nz) + lift, z + nz],
          ]
        })
        const shade = 0.96 + 0.07 * hash(k, i)
        for (const p of [q[0], q[1], q[3], q[0], q[3], q[2]]) {
          pos.push(p[0], p[1], p[2])
          colors.push(c.r * shade, c.g * shade, c.b * shade)
          uvs.push(p[0], p[2])
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, material)
  mesh.receiveShadow = true
  return mesh
}
