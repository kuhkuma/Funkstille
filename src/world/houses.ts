import type { BufferGeometry, Vector3 } from 'three'
import { Mesh, pitch, random, roll, yaw } from '../gfx/mesh'

// Deichhaven: schiefe, hohe Backsteinhäuser, geteerte Schuppen, Reetdächer.
// Alles hier ist für dieses Spiel entworfen. Vorderseite zeigt nach +z.
export const HOUSE_KINDS = [
  'townhall', 'firehouse', 'cafe', 'bakery', 'post', 'bookshop', 'apothecary', 'florist', 'cottage', 'fisher',
  'chapel', 'inn', 'workshop', 'school', 'boathouse', 'warehouse', 'tower', 'barn', 'mill',
] as const
export type HouseKind = (typeof HOUSE_KINDS)[number]
export interface House {
  solid: BufferGeometry
  glass: BufferGeometry
  w: number
  d: number
  /** Lichtpunkt vor der Tür (lokal), falls das Haus nachts nach außen leuchtet. */
  glow?: [number, number, number, number]
}

const BRICK = [0x6b3a31, 0x744236, 0x5e352f, 0x7d4a38, 0x633f3a]
const TAR = [0x25282e, 0x2c2a2b, 0x1f262b]
const WHITE = [0x9c998d, 0x8f9390, 0xa39c8a]
const FRAME = 0xbdb9aa
const SLATE = [0x23262d, 0x2b2f38, 0x30292b]
const TILE = [0x5a2f2a, 0x4c2b2b, 0x653629]
const THATCH = [0x4b4733, 0x3f4030, 0x554c34]
const STONE = 0x62615c
const DOOR = [0x1f3a3a, 0x4a2622, 0x2a3348, 0x33302a, 0x24402f]
const LIT = [0xffb45a, 0xffc878, 0xff9a4a, 0xffd9a0]
const COLD = 0x8fb8ff
const DARK = 0x0e151e
const RUSTY = [0x4d5a55, 0x5f4636, 0x3f4a50]

class Site {
  j: Mesh
  g = new Mesh()
  rng: () => number
  constructor(seed: number) {
    this.rng = random(seed)
    this.j = new Mesh(0.07, seed)
  }
  pick<T>(list: readonly T[]) {
    return list[Math.floor(this.rng() * list.length)]
  }
  /** Fenster. `face`: 0 vorn, 1 rechts, 2 hinten, 3 links. */
  win(x: number, y: number, z: number, w: number, h: number, face = 0, chance = 0.55, bars = true) {
    const lit = this.rng() < chance
    const col = lit ? (this.rng() < 0.08 ? COLD : this.pick(LIT)) : DARK
    const s = face === 0 || face === 1 ? 1 : -1
    if (face % 2 === 0) {
      this.j.block(FRAME, [x, y, z + s * 0.03], [w + 0.16, h + 0.16, 0.06])
      this.g.block(col, [x, y, z + s * 0.07], [w, h, 0.04])
      if (bars) {
        this.j.block(FRAME, [x, y, z + s * 0.1], [0.05, h, 0.03])
        this.j.block(FRAME, [x, y + h * 0.12, z + s * 0.1], [w, 0.05, 0.03])
      }
    } else {
      this.j.block(FRAME, [x + s * 0.03, y, z], [0.06, h + 0.16, w + 0.16])
      this.g.block(col, [x + s * 0.07, y, z], [0.04, h, w])
      if (bars) this.j.block(FRAME, [x + s * 0.1, y, z], [0.03, h, 0.05])
    }
  }
  door(x: number, z: number, w = 1, h = 2.05, color = this.pick(DOOR)) {
    this.j.block(FRAME, [x, h / 2, z + 0.02], [w + 0.2, h + 0.1, 0.06])
    this.j.block(color, [x, h / 2 - 0.03, z + 0.06], [w, h - 0.06, 0.06])
    this.j.block(0xb99a4a, [x + w * 0.32, h * 0.48, z + 0.1], [0.07, 0.07, 0.04])
    this.j.block(STONE, [x, 0.07, z + 0.3], [w + 0.5, 0.14, 0.6])
  }
  walls(wall: number, w: number, h: number, d: number, y = 0) {
    this.j.block(wall, [0, y + h / 2, 0], [w, h, d])
    if (!y) this.j.block(STONE, [0, 0.18, 0], [w + 0.14, 0.36, d + 0.14])
  }
  /** Satteldach. `axis` z: Giebel zur Straße, x: Traufe zur Straße. */
  roof(wall: number, cover: number, w: number, d: number, y: number, rise: number, axis: 'x' | 'z' = 'z', over = 0.32, thick = 0.16) {
    const turn = axis === 'x' ? yaw(Math.PI / 2) : undefined
    const span = axis === 'x' ? d : w,
      len = axis === 'x' ? w : d
    this.j.wedge(wall, [0, y, 0], [span, rise, len], turn)
    const ang = Math.atan2(rise, span / 2)
    const run = Math.hypot(span / 2, rise) + over
    for (const s of [-1, 1]) {
      const mx = s * (span / 2 + over * Math.cos(ang)) * 0.5 + s * Math.sin(ang) * thick * 0.5,
        my = y + (rise - over * Math.sin(ang)) / 2 + Math.cos(ang) * thick * 0.5
      const q = roll(-s * ang)
      if (axis === 'x') this.j.block(cover, [0, my, -mx], [run, thick, len + over * 2], yaw(Math.PI / 2).multiply(q))
      else this.j.block(cover, [mx, my, 0], [run, thick, len + over * 2], q)
    }
    // Firstkappe.
    if (axis === 'x') this.j.block(cover, [0, y + rise + thick * 0.6, 0], [len + over * 2, thick * 0.8, 0.34])
    else this.j.block(cover, [0, y + rise + thick * 0.6, 0], [0.34, thick * 0.8, len + over * 2])
  }
  /** Treppengiebel an Vorder- und Rückseite. */
  steps(wall: number, w: number, d: number, y: number, rise: number, n = 4) {
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const ww = w * (1 - i / n) + 0.1
        this.j.block(wall, [0, y + (rise + 0.5) * ((i + 0.5) / n), s * (d / 2 - 0.12)], [ww, (rise + 0.5) / n, 0.32])
      }
  }
  chimney(x: number, z: number, top: number, wall = this.pick(BRICK)) {
    this.j.block(wall, [x, top - 0.9, z], [0.56, 1.8, 0.56])
    this.j.block(STONE, [x, top + 0.05, z], [0.7, 0.12, 0.7])
  }
  finish(w: number, d: number, glow?: House['glow'], lean = 1): House {
    const a = (this.rng() - 0.5) * 0.07 * lean,
      b = (this.rng() - 0.5) * 0.05 * lean,
      t = (this.rng() - 0.5) * 0.012 * lean
    // Kein Haus steht hier ganz gerade.
    const warp = (v: Vector3) => {
      const k = v.y * v.y * 0.035 + v.y * 0.6
      const c = Math.cos(t * v.y),
        s = Math.sin(t * v.y)
      const x = v.x * c - v.z * s,
        z = v.x * s + v.z * c
      v.x = x + a * k
      v.z = z + b * k
    }
    return { solid: this.j.finish({ warp, ground: 3.2, floor: 0.5 }), glass: this.g.finish({ warp }), w, d, glow }
  }
}

function shopfront(s: Site, w: number, d: number, awning: number) {
  const z = d / 2
  s.j.block(TAR[0], [0, 1.35, z + 0.02], [w - 0.3, 2.7, 0.08])
  s.g.block(s.pick(LIT), [-w * 0.2, 1.45, z + 0.09], [w * 0.46, 1.5, 0.04])
  s.j.block(TAR[0], [-w * 0.2, 1.45, z + 0.12], [0.06, 1.5, 0.04])
  s.door(w * 0.27, z + 0.04, 1)
  s.g.block(LIT[1], [w * 0.27, 2.35, z + 0.09], [1, 0.3, 0.04])
  // Markise.
  s.j.block(awning, [-w * 0.2, 2.52, z + 0.62], [w * 0.54, 0.06, 1.2], pitch(0.3))
  s.j.block(awning, [-w * 0.2, 2.27, z + 1.18], [w * 0.54, 0.22, 0.04])
  // Ausleger mit Ladenschild.
  s.j.beam(TAR[0], [w * 0.42, 3.5, z], [w * 0.42, 3.5, z + 0.9], 0.06)
  s.j.block(awning, [w * 0.42, 3.15, z + 0.62], [0.06, 0.5, 0.5])
}

function townhouse(s: Site, kind: HouseKind): House {
  const w = 5.6 + s.rng() * 0.8,
    d = 6.2 + s.rng() * 0.6
  const tall = kind === 'inn' ? 5.2 : 5.4 + s.rng() * 1.1
  const wall = s.pick(BRICK),
    cover = s.pick(SLATE)
  const rise = 3.1 + s.rng() * 0.8
  s.walls(wall, w, tall, d)
  s.roof(wall, cover, w, d, tall, rise)
  if (kind === 'apothecary' || kind === 'post') s.steps(wall, w, d, tall, rise)
  const awning = { cafe: 0x7a2c26, bakery: 0x8a6a2c, post: 0x8a7a2a, bookshop: 0x2a4a48, apothecary: 0x3a5a3c, florist: 0x6a3a58, inn: 0x34405a }[kind as string] ?? 0x5a3a2a
  shopfront(s, w, d, awning)
  // Obergeschoss und Giebelfenster.
  for (const x of [-w * 0.25, w * 0.25]) s.win(x, 3.9, d / 2, 0.9, 1.3)
  s.win(0, tall + rise * 0.36, d / 2, 0.7, 0.9, 0, 0.35)
  s.j.block(FRAME, [0, 3.0, d / 2 + 0.03], [w, 0.12, 0.08])
  for (const z of [-d * 0.22, d * 0.22]) {
    s.win(w / 2, 3.9, z, 0.8, 1.2, 1)
    s.win(-w / 2, 3.9, z, 0.8, 1.2, 3)
    s.win(w / 2, 1.5, z, 0.8, 1.2, 1, 0.4)
  }
  s.win(0, 3.9, -d / 2, 0.9, 1.3, 2)
  s.chimney(w * 0.22, -d * 0.2, tall + rise * 0.75)
  if (kind === 'inn') {
    s.j.block(TAR[0], [-w / 2 - 0.2, 2.9, d / 2 + 0.3], [0.08, 0.08, 0.7])
    s.g.block(LIT[0], [-w / 2 - 0.2, 2.6, d / 2 + 0.6], [0.26, 0.36, 0.26])
  }
  return s.finish(w, d, [0, 2, d / 2 + 2.2, 8])
}

function cottage(s: Site, variant: number): House {
  const w = 6.8,
    d = 6
  const wall = variant === 1 ? s.pick(BRICK) : s.pick(WHITE)
  const cover = s.pick(THATCH)
  const h = 2.5,
    rise = 3.3
  s.walls(wall, w, h, d)
  s.roof(wall, cover, w, d, h, rise, 'x', 0.45, 0.42)
  // Zwerchgiebel über der Tür.
  s.j.block(wall, [0, h + 0.7, d / 2 - 0.5], [2.2, 1.4, 1.4])
  s.j.wedge(wall, [0, h + 1.4, d / 2 - 0.5], [2.2, 1.2, 1.4])
  for (const q of [-1, 1]) s.j.block(cover, [q * 0.62, h + 2.02, d / 2 - 0.45], [1.6, 0.3, 1.7], roll(-q * 0.83))
  s.win(0, h + 0.95, d / 2 + 0.2, 0.7, 0.8)
  s.door(0, d / 2 + 0.02)
  for (const x of [-w * 0.3, w * 0.3]) s.win(x, 1.35, d / 2, 1, 1.1)
  s.win(w / 2, 1.35, 0, 1, 1.1, 1)
  s.win(-w / 2, 1.35, 0.6, 1, 1.1, 3)
  s.win(w / 2, h + 1.1, 0, 0.7, 0.8, 1, 0.3)
  s.win(-1.6, 1.35, -d / 2, 1, 1.1, 2)
  s.chimney(-w * 0.28, 0, h + rise + 0.5)
  // Vorgartenmauer.
  s.j.block(STONE, [-w * 0.32, 0.3, d / 2 + 1.5], [w * 0.36, 0.6, 0.3])
  s.j.block(STONE, [w * 0.32, 0.3, d / 2 + 1.5], [w * 0.36, 0.6, 0.3])
  return s.finish(w, d + 0.4)
}

function fisher(s: Site): House {
  const w = 5.6,
    d = 6
  const wall = s.pick(TAR),
    cover = s.pick(TILE)
  const h = 2.7,
    rise = 2.9
  s.walls(wall, w, h, d)
  for (let x = -w / 2 + 0.4; x < w / 2; x += 0.8) s.j.block(0x191b20, [x, h / 2 + 0.2, d / 2 + 0.01], [0.05, h - 0.4, 0.04])
  s.roof(wall, cover, w, d, h, rise)
  s.door(-w * 0.2, d / 2 + 0.02, 0.95)
  s.win(w * 0.22, 1.4, d / 2, 1, 1.1)
  s.win(0, h + rise * 0.38, d / 2, 0.7, 0.8, 0, 0.4)
  s.win(w / 2, 1.4, -0.4, 1, 1.1, 1)
  s.win(-w / 2, 1.4, 0.4, 1, 1.1, 3)
  s.chimney(w * 0.2, -d * 0.25, h + rise * 0.8)
  // Netzstangen und Bojen an der Hauswand.
  for (let i = 0; i < 3; i++) s.j.beam(0x4a3a2c, [w / 2 + 0.25 + i * 0.12, 0, d * 0.3 - i * 0.25], [w / 2 + 0.12, 3.3 + i * 0.3, d * 0.2 - i * 0.2], 0.06)
  s.j.facet(0x8a3a2a, [w / 2 + 0.3, 0.28, d * 0.42], [0.26, 0.28, 0.26])
  s.j.facet(0x9a8a3a, [w / 2 + 0.55, 0.22, d * 0.2], [0.2, 0.22, 0.2])
  return s.finish(w + 0.6, d)
}

function shed(s: Site, kind: HouseKind, variant: number): House {
  const big = kind === 'warehouse' || kind === 'barn'
  const w = big ? 6.8 : 6.4,
    d = 6.2
  const wall = kind === 'barn' ? 0x4a2a26 : kind === 'workshop' ? s.pick(BRICK) : s.pick(TAR)
  const cover = kind === 'barn' ? s.pick(THATCH) : s.pick(RUSTY)
  const h = big ? 4 : 3.2,
    rise = kind === 'barn' ? 3.4 : 1.7
  s.walls(wall, w, h, d)
  if (kind !== 'workshop') for (let x = -w / 2 + 0.35; x < w / 2; x += 0.7) s.j.block(0x191b20, [x, h / 2 + 0.2, d / 2 + 0.01], [0.05, h - 0.4, 0.04])
  s.roof(wall, cover, w, d, h, rise, kind === 'boathouse' ? 'z' : 'x', 0.4, kind === 'barn' ? 0.4 : 0.1)
  // Großes Schiebetor.
  const gate = [0x3a4a48, 0x4a3a2c, 0x5a2f2a][variant % 3]
  s.j.block(gate, [-0.6, 1.35, d / 2 + 0.07], [2.6, 2.7, 0.1])
  for (const x of [-1.5, -0.6, 0.3]) s.j.block(0x191b20, [x, 1.35, d / 2 + 0.13], [0.06, 2.7, 0.03])
  s.j.block(0x191b20, [-0.4, 2.8, d / 2 + 0.12], [3.4, 0.08, 0.06])
  s.win(w * 0.34, 1.9, d / 2, 0.8, 0.7, 0, 0.5)
  s.win(w / 2, 2.1, 0, 0.9, 0.7, 1, 0.3)
  s.win(-w / 2, 2.1, 0, 0.9, 0.7, 3, 0.3)
  if (kind === 'workshop') {
    s.j.round(0x2a2c30, [w * 0.3, h + rise + 0.6, -d * 0.2], 2.4, 0.2, 0.2, 6)
    s.j.block(0x4d5a55, [-w / 2 - 0.5, 0.5, -1], [0.8, 1, 1.4])
  }
  if (kind === 'barn') s.j.block(0x2a1a18, [0, h + 0.9, d / 2 + 0.05], [1.1, 1.2, 0.08])
  if (kind === 'boathouse') {
    s.j.beam(0x4a3a2c, [w / 2 + 0.3, 0, -1], [w / 2 + 0.3, 4.2, -1], 0.1)
    s.j.block(0x8a3a2a, [w / 2 + 0.3, 3.6, -0.6], [0.04, 0.5, 0.8])
  }
  return s.finish(w, d)
}

function townhall(s: Site): House {
  const w = 6.6,
    d = 6.4,
    h = 6,
    rise = 3.6
  const wall = BRICK[1],
    cover = SLATE[0]
  s.walls(wall, w, h, d)
  s.roof(wall, cover, w, d, h, rise)
  s.steps(wall, w, d, h, rise, 5)
  // Laubengang mit drei Bögen.
  for (const x of [-2.1, 0, 2.1]) {
    s.j.block(DARK, [x, 1.25, d / 2 + 0.04], [1.3, 2.5, 0.06])
    s.j.block(STONE, [x, 2.6, d / 2 + 0.08], [1.6, 0.2, 0.12])
  }
  s.door(0, d / 2 + 0.06, 1.1, 2.2, 0x33302a)
  for (const x of [-2.1, 0, 2.1]) s.win(x, 4.2, d / 2, 0.9, 1.6, 0, 0.75)
  s.j.block(FRAME, [0, 3.15, d / 2 + 0.03], [w, 0.14, 0.1])
  for (const z of [-1.8, 0, 1.8]) {
    s.win(w / 2, 4.2, z, 0.8, 1.5, 1)
    s.win(-w / 2, 4.2, z, 0.8, 1.5, 3)
  }
  // Uhrturm auf dem First.
  const ty = h + rise
  s.j.block(wall, [0, ty + 0.6, 0.6], [1.7, 3.2, 1.7])
  s.j.round(0xc9c2a4, [0, ty + 1.3, 1.48], 0.06, 0.55, 0.55, 10, pitch(Math.PI / 2))
  s.g.block(LIT[3], [0, ty + 1.3, 1.5], [0.5, 0.5, 0.02])
  s.j.block(0x191b20, [0, ty + 1.42, 1.53], [0.05, 0.36, 0.02])
  s.j.round(0x2f4a44, [0, ty + 3.7, 0.6], 3, 1.3, 0.02, 4, yaw(Math.PI / 4))
  s.j.block(0xb99a4a, [0, ty + 5.4, 0.6], [0.06, 0.5, 0.06])
  return s.finish(w, d, [0, 2.2, d / 2 + 2.5, 10], 0.5)
}

function firehouse(s: Site): House {
  const w = 6.6,
    d = 6.8,
    h = 4.2
  const wall = BRICK[3]
  s.walls(wall, w, h, d)
  s.roof(wall, SLATE[1], w, d, h, 2.2, 'x')
  for (const x of [-1.55, 1.55]) {
    s.j.block(0x6a2620, [x, 1.5, d / 2 + 0.06], [2.5, 3, 0.1])
    s.g.block(LIT[1], [x, 2.35, d / 2 + 0.12], [1.9, 0.5, 0.03])
    for (const k of [-0.6, 0, 0.6]) s.j.block(0x3a1512, [x + k, 1.5, d / 2 + 0.13], [0.05, 3, 0.03])
  }
  s.j.block(FRAME, [0, 3.2, d / 2 + 0.05], [w, 0.14, 0.1])
  s.win(w / 2, 2.4, 0, 1, 1.2, 1)
  s.win(-w / 2, 2.4, 1, 1, 1.2, 3)
  // Schlauchturm.
  s.j.block(wall, [-w / 2 + 1.1, 5.5, -d / 2 + 1.1], [2.2, 11, 2.2])
  for (const y of [8.6, 9.6]) s.j.block(0x191b20, [-w / 2 + 1.1, y, -d / 2 + 2.22], [1.4, 0.16, 0.06])
  s.j.round(SLATE[0], [-w / 2 + 1.1, 11.9, -d / 2 + 1.1], 1.8, 1.75, 0.02, 4, yaw(Math.PI / 4))
  s.g.block(0xff5a3a, [-w / 2 + 1.1, 10.5, -d / 2 + 2.24], [0.3, 0.3, 0.04])
  return s.finish(w, d, [0, 2.4, d / 2 + 2.4, 9], 0.5)
}

function chapel(s: Site): House {
  const w = 5,
    d = 6,
    h = 3.6,
    rise = 3.8
  const wall = 0x6f6c63
  s.walls(wall, w, h, d)
  s.roof(wall, SLATE[2], w, d, h, rise)
  for (const z of [-1.6, 0.4]) {
    for (const [x, f] of [[w / 2, 1], [-w / 2, 3]] as const) {
      s.win(x, 2, z, 0.6, 1.8, f, 0.9, false)
      s.j.block(wall, [x, 0.9, z], [0.5, 1.8, 0.5])
    }
  }
  // Turm vorn mit spitzem Helm.
  const tz = d / 2 - 0.9
  s.j.block(wall, [0, 4.4, tz], [2.5, 8.8, 2.5])
  s.door(0, tz + 1.27, 1, 2.2, 0x2a1f1a)
  s.win(0, 4.2, tz + 1.25, 0.5, 1.4, 0, 0.9, false)
  for (const [x, z, f] of [[0, tz + 1.25, 0], [1.25, tz, 1], [-1.25, tz, 3]] as const) s.j.block(0x191b20, [x, 7.4, z], f === 0 ? [0.9, 1.1, 0.06] : [0.06, 1.1, 0.9])
  s.j.round(SLATE[0], [0, 11.6, tz], 5.6, 1.95, 0.02, 4, yaw(Math.PI / 4))
  s.j.block(0xb99a4a, [0, 14.8, tz], [0.06, 0.9, 0.06])
  s.j.block(0xb99a4a, [0, 14.9, tz], [0.4, 0.06, 0.06])
  return s.finish(w + 0.4, d, undefined, 0.6)
}

function school(s: Site): House {
  const w = 9.4,
    d = 6.2,
    h = 5.4
  const wall = BRICK[0]
  s.walls(wall, w, h, d)
  s.roof(wall, TILE[1], w, d, h, 2.4, 'x', 0.4)
  s.j.block(wall, [0, 3.4, d / 2 + 0.4], [2.6, 6.8, 0.9])
  s.j.wedge(wall, [0, 6.8, d / 2 + 0.4], [2.6, 1.5, 0.9])
  s.door(0, d / 2 + 0.87, 1.5, 2.3, 0x24402f)
  s.g.block(LIT[1], [0, 4.6, d / 2 + 0.87], [1.2, 1.4, 0.04])
  s.j.round(0xb99a4a, [0, 7.2, d / 2 + 0.9], 0.3, 0.2, 0.26, 6)
  for (const y of [1.7, 4.1]) for (const x of [-3.6, -2.2, 2.2, 3.6]) s.win(x, y, d / 2, 1, 1.4, 0, 0.3)
  for (const y of [1.7, 4.1]) {
    s.win(w / 2, y, 0, 1, 1.4, 1, 0.3)
    s.win(-w / 2, y, 0, 1, 1.4, 3, 0.3)
  }
  s.j.block(FRAME, [0, 2.95, d / 2 + 0.03], [w, 0.12, 0.08])
  return s.finish(w, d + 0.6, [0, 2.2, d / 2 + 3, 8], 0.4)
}

function tower(s: Site): House {
  // Alter Ausguck am Hafen: gemauerter Turm mit Laterne.
  const j = s.j
  j.round(STONE, [0, 0.4, 0], 0.8, 2.5, 2.4, 8)
  for (let i = 0; i < 4; i++) j.round(i % 2 ? 0x9c998d : 0x5e352f, [0, 2.1 + i * 2.6, 0], 2.6, 2.2 - i * 0.22, 1.98 - i * 0.22, 8)
  j.round(0x25282e, [0, 11.3, 0], 0.24, 2, 2, 8)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    j.block(0x25282e, [Math.cos(a) * 1.9, 11.9, Math.sin(a) * 1.9], [0.06, 1, 0.06])
  }
  j.round(0x25282e, [0, 12.4, 0], 0.08, 1.95, 1.95, 8)
  s.g.round(LIT[3], [0, 12.4, 0], 1.6, 0.9, 0.9, 8)
  j.round(0x4c2b2b, [0, 13.8, 0], 1.2, 1.3, 0.05, 8)
  j.block(0x25282e, [0, 14.7, 0], [0.06, 0.8, 0.06])
  s.door(0, 2.36, 0.9, 2, 0x4a2622)
  s.win(0, 5.6, 1.92, 0.5, 0.9, 0, 0.6, false)
  s.win(0, 8.4, 1.7, 0.5, 0.9, 0, 0.3, false)
  return s.finish(5, 5, undefined, 0.3)
}

function mill(s: Site): House {
  const j = s.j
  j.round(STONE, [0, 1.2, 0], 2.4, 3.1, 2.9, 8)
  j.round(0x2c2a2b, [0, 5.9, 0], 7, 2.8, 1.7, 8)
  j.round(0x4a3a2c, [0, 2.5, 0], 0.16, 3.7, 3.7, 8)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39
    j.block(0x4a3a2c, [Math.cos(a) * 3.55, 3.05, Math.sin(a) * 3.55], [0.08, 1, 0.08])
  }
  j.facet(0x3f4030, [0, 9.7, 0], [1.9, 1.3, 2.1])
  // Flügel an der Vorderseite, einer ist abgebrochen.
  const hub: [number, number, number] = [0, 9.6, 2.3]
  j.beam(0x25282e, [0, 9.6, 1.2], hub, 0.3)
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + 0.5
    const len = i === 2 ? 3 : 6.2
    const tip: [number, number, number] = [Math.cos(a) * len, 9.6 + Math.sin(a) * len, 2.3]
    j.beam(0x25282e, hub, tip, 0.14)
    for (let k = 1; k < len; k += 0.9) {
      const px = Math.cos(a) * k,
        py = 9.6 + Math.sin(a) * k
      j.beam(0x4a3a2c, [px, py, 2.3], [px - Math.sin(a) * 1.1, py + Math.cos(a) * 1.1, 2.3], 0.06)
    }
  }
  s.door(0, 2.92, 1, 2, 0x33302a)
  s.win(0, 5, 2.42, 0.6, 0.9, 0, 0.5, false)
  s.win(0, 7.4, 1.96, 0.5, 0.7, 0, 0.3, false)
  return s.finish(6.4, 6.2, undefined, 0.3)
}

export function house(kind: HouseKind, seed: number, variant = 0): House {
  const s = new Site(seed)
  switch (kind) {
    case 'cottage':
      return cottage(s, variant)
    case 'fisher':
      return fisher(s)
    case 'townhall':
      return townhall(s)
    case 'firehouse':
      return firehouse(s)
    case 'chapel':
      return chapel(s)
    case 'school':
      return school(s)
    case 'tower':
      return tower(s)
    case 'mill':
      return mill(s)
    case 'workshop':
    case 'boathouse':
    case 'warehouse':
    case 'barn':
      return shed(s, kind, variant)
    default:
      return townhouse(s, kind)
  }
}
