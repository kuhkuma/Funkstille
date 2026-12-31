import { random } from '../gfx/mesh'
import type { HouseKind as Kind } from './houses'
import type { CharId, WorldId } from '../core/types'
import { AREAS, BOUNDS, MOUND, QUAY, WATT_Z, type Road } from './terrain'

const H = Math.PI / 2
export interface Lot {
  id: string
  kind: Kind
  x: number
  z: number
  yaw: number
  variant?: number
}
export const LOTS: Lot[] = [
  { id: 'rathaus', kind: 'townhall', x: -15, z: -27, yaw: 0 },
  { id: 'feuerwache', kind: 'firehouse', x: 15, z: -27, yaw: 0 },
  { id: 'cafe', kind: 'cafe', x: -27, z: -9, yaw: H },
  { id: 'baeckerei', kind: 'bakery', x: -27, z: 9, yaw: H },
  { id: 'post', kind: 'post', x: 27, z: -9, yaw: -H },
  { id: 'buchladen', kind: 'bookshop', x: 27, z: 9, yaw: -H },
  { id: 'apotheke', kind: 'apothecary', x: 14, z: 26, yaw: Math.PI },
  { id: 'blumen', kind: 'florist', x: -14, z: 26, yaw: Math.PI },
  { id: 'w1', kind: 'cottage', x: -46, z: -12.5, yaw: -0.07, variant: 3 },
  { id: 'zuhause', kind: 'cottage', x: -60, z: -12, yaw: 0 },
  { id: 'w3', kind: 'cottage', x: -74, z: -13, yaw: 0.09, variant: 5 },
  { id: 'w4', kind: 'cottage', x: -88, z: -12, yaw: -0.05, variant: 2 },
  { id: 'w5', kind: 'cottage', x: -44, z: 13, yaw: Math.PI + 0.06, variant: 4 },
  { id: 'w6', kind: 'cottage', x: -58, z: 12.5, yaw: Math.PI - 0.08, variant: 1 },
  { id: 'w7', kind: 'cottage', x: -72, z: 13.5, yaw: Math.PI + 0.1, variant: 6 },
  { id: 'w8', kind: 'fisher', x: -86, z: 12.5, yaw: Math.PI - 0.06, variant: 1 },
  { id: 'kapelle', kind: 'chapel', x: -42, z: -35, yaw: 0 },
  { id: 'gasthaus', kind: 'inn', x: 44, z: -12, yaw: 0 },
  { id: 'e2', kind: 'cottage', x: 58, z: -12, yaw: 0, variant: 1 },
  { id: 'e3', kind: 'cottage', x: 72, z: -12, yaw: 0, variant: 2 },
  { id: 'e4', kind: 'cottage', x: 44, z: 12, yaw: Math.PI },
  { id: 'e5', kind: 'fisher', x: 58, z: 12, yaw: Math.PI, variant: 2 },
  { id: 'e6', kind: 'workshop', x: 73, z: 13, yaw: Math.PI },
  { id: 'schule', kind: 'school', x: 100, z: -19, yaw: 0 },
  { id: 'schuppen', kind: 'boathouse', x: 116, z: -19, yaw: 0, variant: 1 },
  { id: 'lager', kind: 'warehouse', x: -128, z: -36, yaw: H },
  { id: 'fischer', kind: 'fisher', x: -95, z: -36, yaw: -H, variant: 1 },
  { id: 'bootshaus', kind: 'boathouse', x: -140, z: -100, yaw: H },
  { id: 'hafenmeister', kind: 'fisher', x: -100, z: -104, yaw: -H },
  { id: 'ausguck', kind: 'tower', x: -162, z: -70, yaw: 0 },
  { id: 'hof', kind: 'barn', x: -92, z: 60, yaw: Math.PI },
  { id: 'muehle', kind: 'mill', x: 62, z: 44, yaw: Math.PI },
  { id: 'schrotthuette', kind: 'workshop', x: 143, z: 101, yaw: -H, variant: 2 },
]

const ASPHALT = 0x3d4149,
  PATH = 0x8b7c63,
  CONCRETE = 0x85857c
export const ROADS: Road[] = [
  { pts: [[-17, 0], [17, 0]], w: 30, color: 0x7c766d },
  { pts: [[80, -5], [122, -5]], w: 18, color: 0x726d63 },
  { pts: [[-150, 0], [-128, 0.6], [-108, 1.4], [-92, 1.1], [-76, 0.2], [-62, -0.2], [-48, 0.6], [-34, 0.5], [-18, 0]], w: 6, color: ASPHALT },
  { pts: [[18, 0], [150, 0]], w: 6, color: ASPHALT },
  { pts: [[0, -52], [0, -16.5]], w: 6, color: ASPHALT },
  { pts: [[0, 16.5], [0, 48]], w: 6, color: ASPHALT },
  { pts: [[-150, -52], [150, -52]], w: 5, color: ASPHALT },
  { pts: [[-110, 0], [-110, -52], [-112, -86]], w: 5, color: ASPHALT },
  { pts: [[120, 0], [120, 40], [98, 62], [98, 89], [104, 89]], w: 4, color: PATH },
  { pts: [[0, 48], [-6, 70], [-18, 92], [-26, 101], [-33, 102.5]], w: 3, color: PATH },
  { pts: [[0, -52], [0, -70], [8, -90], [20, -128]], w: 2.6, color: 0x867c65 },
  { pts: [[130, -52], [130, -90]], w: 3.5, color: CONCRETE },
  { pts: [[-172, -70], [172, -70]], w: 2.6, color: 0x988b6e },
  { pts: [[100, 0], [100, -10]], w: 3, color: PATH },
  { pts: [[-60, -3], [-60, -7.5]], w: 2, color: PATH },
]

/** Wichtige Punkte der Handlung. */
export const P = {
  start: [-60, -5.5],
  zuhause: [-60, -7],
  baumhaus: [-34, 97],
  pinnwand: [-30.3, 100.3],
  pfahlkreis: [20, -134],
  station: [130, -112],
  stationTor: [130, -93],
  schrottTor: [104, 89],
  schulTuer: [100, -14],
  hafen: [-108, -100],
  deichRad: [-4, -66],
  lichtung: [72, 118],
  nische: [146, 74],
  sieltor: [-93, -92],
  markt: [0, 0],
} satisfies Record<string, [number, number]>

export interface Solid {
  x: number
  z: number
  w: number
  d: number
  yaw?: number
  pass?: CharId
  off?: string
  world?: WorldId
}
export interface Fence {
  pts: [number, number][]
  kind: 'wire' | 'wood' | 'brush' | 'junk'
  pass?: CharId
  off?: string
  gate?: boolean
}
const S = AREAS.scrap
const ST = [108, 152, -134, -93]
export const FENCES: Fence[] = [
  // Schrottplatz: Karla klettert, das Tor geht von innen auf.
  { kind: 'wire', pass: 'karla', pts: [[S[0], 92], [S[0], S[3]], [S[1], S[3]], [S[1], S[2]], [S[0], S[2]], [S[0], 86]] },
  { kind: 'wire', gate: true, off: 'schrott_tor', pts: [[S[0], 86], [S[0], 92]] },
  // Nische im Schrott: nur Mia passt durch das Rohr.
  { kind: 'junk', pts: [[140, 68], [140, 72]] },
  { kind: 'junk', gate: true, pass: 'mia', pts: [[140, 72], [140, 75.5]] },
  { kind: 'junk', pts: [[140, 75.5], [140, 79], [152, 79]] },
  // Horchstation.
  { kind: 'wire', pass: 'karla', pts: [[127, ST[3]], [ST[0], ST[3]], [ST[0], ST[2]], [ST[1], ST[2]], [ST[1], ST[3]], [133, ST[3]]] },
  { kind: 'wire', gate: true, off: 'station_tor', pts: [[127, ST[3]], [133, ST[3]]] },
  // Schulhof.
  { kind: 'wood', pts: [[97, 4], [80, 4], [80, -14]] },
  { kind: 'wood', pts: [[103, 4], [122, 4], [122, -14]] },
  // Versteckte Lichtung im Wald: Ole findet den Durchschlupf.
  { kind: 'brush', pts: ring(P.lichtung[0], P.lichtung[1], 9, 14, 1, 13) },
  { kind: 'brush', gate: true, pass: 'ole', pts: ring(P.lichtung[0], P.lichtung[1], 9, 14, 13, 15) },
  // Zuhause: Gartenzaun.
  { kind: 'wood', pts: [[-53, -6], [-53, -19], [-67, -19], [-67, -6]] },
]
function ring(cx: number, cz: number, r: number, n: number, from: number, to: number) {
  const pts: [number, number][] = []
  for (let i = from; i <= to; i++) {
    const a = (i / n) * Math.PI * 2
    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r])
  }
  return pts
}

export interface Zone {
  id: string
  rect: number[]
}
export const ZONES: Zone[] = [
  { id: 'stadtkern', rect: [-36, 36, -44, 36] },
  { id: 'west', rect: [-98, -36, -44, 36] },
  { id: 'ost', rect: [36, 80, -44, 36] },
  { id: 'schule', rect: [80, 126, -44, 12] },
  { id: 'hafen', rect: [-176, -88, -120, -24] },
  { id: 'deich', rect: [-88, 176, -84, -44] },
  { id: 'watt', rect: [-88, 104, -196, -84] },
  { id: 'horchstation', rect: [104, 176, -140, -84] },
  { id: 'schrottplatz', rect: [92, 160, 56, 120] },
  { id: 'wald', rect: [-80, 92, 44, 146] },
  { id: 'hof', rect: [-176, -80, 36, 146] },
]
export const zoneAt = (x: number, z: number) =>
  ZONES.find((q) => x >= q.rect[0] && x < q.rect[1] && z >= q.rect[2] && z < q.rect[3])?.id

export function roadDistance(x: number, z: number) {
  let best = 99
  for (const road of ROADS)
    for (let i = 1; i < road.pts.length; i++) {
      const [ax, az] = road.pts[i - 1],
        [bx, bz] = road.pts[i]
      const dx = bx - ax,
        dz = bz - az
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - road.w / 2)
    }
  return best
}
const inRect = (x: number, z: number, r: number[], m = 0) =>
  x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m
/** Fahrbahn, Wiese, Waldboden oder Schlick: bestimmt das Radtempo. */
export function surfaceAt(x: number, z: number): 'road' | 'grass' | 'forest' | 'mud' {
  if (roadDistance(x, z) < 0.6 || inRect(x, z, AREAS.plaza) || inRect(x, z, AREAS.yard)) return 'road'
  if (inRect(x, z, [QUAY.x0, QUAY.x1, QUAY.z0, QUAY.z1])) return 'road'
  if (Math.hypot(x - MOUND.x, z - MOUND.z) < MOUND.r) return 'road'
  if (z < WATT_Z - 4) return 'mud'
  if (z > 50) return 'forest'
  return 'grass'
}

export type Placement = [x: number, z: number, yaw: number, scale: number]
export type ScatterKind =
  | 'pine' | 'birch' | 'oak' | 'shrub' | 'reed' | 'flower' | 'rock' | 'apple' | 'willow' | 'lavender' | 'outcrop' | 'logs'
  | 'bench' | 'lamp' | 'fountain' | 'fence' | 'dock' | 'barrel' | 'sign' | 'market' | 'cart'

/** Verteilt Pflanzen und Requisiten reproduzierbar über die Karte. */
export function scatter() {
  const rng = random(1987)
  const items = new Map<ScatterKind, Placement[]>()
  const trunks: Solid[] = []
  const put = (kind: ScatterKind, x: number, z: number, yaw = rng() * 6.28, scale = 1) => {
    if (!items.has(kind)) items.set(kind, [])
    items.get(kind)!.push([x, z, yaw, scale])
  }
  const clear = (x: number, z: number, m: number) => {
    if (roadDistance(x, z) < m) return false
    for (const l of LOTS) if (Math.abs(x - l.x) < 6 + m && Math.abs(z - l.z) < 6 + m) return false
    if (inRect(x, z, AREAS.scrap, 2) || inRect(x, z, AREAS.yard, 1) || inRect(x, z, AREAS.plaza, 1)) return false
    if (Math.hypot(x - P.baumhaus[0], z - P.baumhaus[1] - 3) < 12) return false
    if (Math.hypot(x - P.lichtung[0], z - P.lichtung[1]) < 10.5) return false
    for (const h of HIDES) if (Math.hypot(x - h.x, z - h.z) < 3) return false
    return true
  }
  const tree = (kind: ScatterKind, x: number, z: number, scale: number) => {
    put(kind, x, z, rng() * 6.28, scale)
    trunks.push({ x, z, w: 0.8, d: 0.8 })
  }
  // Krähenholz im Süden.
  for (let i = 0; i < 520; i++) {
    const x = BOUNDS.x0 - 20 + rng() * (BOUNDS.x1 - BOUNDS.x0 + 40),
      z = 50 + rng() * 120
    const r = rng()
    if (z < 60 && rng() < 0.5) continue
    if (!clear(x, z, 2.5)) continue
    tree(r < 0.55 ? 'pine' : r < 0.75 ? 'birch' : 'oak', x, z, 0.85 + rng() * 0.5)
  }
  for (let i = 0; i < 200; i++) {
    const x = BOUNDS.x0 + rng() * (BOUNDS.x1 - BOUNDS.x0),
      z = 46 + rng() * 100
    if (clear(x, z, 1.5)) put(rng() < 0.7 ? 'shrub' : rng() < 0.5 ? 'rock' : 'logs', x, z, undefined, 0.8 + rng() * 0.6)
  }
  // Gärten und Straßenbäume.
  for (let i = 0; i < 90; i++) {
    const x = -150 + rng() * 300,
      z = -46 + rng() * 88
    if (!clear(x, z, 3.2)) continue
    const r = rng()
    if (r < 0.35) tree(r < 0.12 ? 'apple' : r < 0.24 ? 'birch' : 'oak', x, z, 0.8 + rng() * 0.3)
    else put(r < 0.6 ? 'shrub' : r < 0.8 ? 'flower' : 'lavender', x, z)
  }
  // Seitenränder der Karte dicht bepflanzen.
  for (let i = 0; i < 110; i++) {
    const side = rng() < 0.5 ? -1 : 1
    const x = side * (158 + rng() * 40),
      z = -44 + rng() * 96
    if (clear(x, z, 3)) tree(rng() < 0.6 ? 'pine' : 'oak', x, z, 1 + rng() * 0.5)
  }
  // Deichfuß und Watt.
  for (let i = 0; i < 120; i++) {
    const x = -88 + rng() * 190,
      z = WATT_Z - 1 - rng() * 7
    if (roadDistance(x, z) > 2) put('reed', x, z)
  }
  for (let i = 0; i < 46; i++) {
    const x = -80 + rng() * 180,
      z = -96 - rng() * 90
    if (roadDistance(x, z) > 3 && Math.hypot(x - P.pfahlkreis[0], z - P.pfahlkreis[1]) > 9) put(rng() < 0.7 ? 'rock' : 'outcrop', x, z, undefined, 0.6 + rng())
  }
  for (let i = 0; i < 40; i++) {
    const x = -150 + rng() * 300
    put('flower', x, -57 - rng() * 6)
  }
  put('willow', -70, -44, 0, 1.1)
  put('willow', 70, -44, 0, 1.1)
  // Stadtmöbel.
  put('fountain', 0, 0, 0)
  for (let x = -140; x <= 140; x += 20) if (Math.abs(x) > 18) put('lamp', x + 4, x % 40 ? 4.2 : -4.2, 0)
  for (const [x, z] of [[-15, -13], [15, -13], [-15, 13], [15, 13], [4.2, -40], [-4.2, 36], [-106, -40], [126, -60], [-4, -56]])
    put('lamp', x, z, 0)
  for (const [x, z] of [[-140, -88], [-118, -112], [-96, -88]]) put('lamp', x, z, 0)
  for (const [x, z, a] of [[-8, -11, 0], [8, -11, 0], [-8, 11, 3.14], [10, -66, 0], [-40, -67, 0], [60, -67, 0], [90, 1, 3.14]])
    put('bench', x, z, a)
  put('market', -9, 5, 0.2)
  put('market', 9, -5, 3.3)
  put('cart', 11, 7, 1)
  put('sign', 3.6, -49, 0)
  put('sign', -3, 47, 2)
  put('sign', -106, -4, 1)
  for (const [x, z] of [[-146, -84], [-131, -110], [-118, -84], [-98, -112], [-124, -100], [-125, -98]]) put('barrel', x, z)
  put('logs', -84, 68, 0.4, 1.3)
  put('cart', -98, 52, 2)
  return { items, trunks }
}

/** Verstecke: im Drüben kann man sich hier vor Schatten verbergen. */
export const HIDES: { x: number; z: number; kind: 'booth' | 'crates' }[] = [
  { x: 7, z: -18, kind: 'booth' },
  { x: -104, z: -47, kind: 'booth' },
  { x: 125, z: -47, kind: 'booth' },
  { x: 36, z: 4.5, kind: 'booth' },
  { x: -121, z: -91, kind: 'crates' },
  { x: 91, z: -7, kind: 'crates' },
  { x: 12, z: -60, kind: 'crates' },
  { x: 121, z: -99, kind: 'crates' },
  { x: 62, z: -47, kind: 'crates' },
  { x: -60, z: -47, kind: 'crates' },
  { x: 30, z: -100, kind: 'crates' },
  { x: 141, z: -122, kind: 'crates' },
]
export const BEACONS: [number, number][] = [
  [40, -70],
  [85, -70],
  [124, -80],
]
export const DISHES: [number, number][] = [
  [116, -104],
  [118, -122],
  [142, -126],
]
