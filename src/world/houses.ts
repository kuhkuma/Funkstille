import { Mesh, pitch, random, roll, yaw, type Parts, type Surface } from '../gfx/mesh'

// Deichhaven sieht aus wie eine amerikanische Kleinstadt der 80er: Holzhäuser mit
// Veranda und Garage, flache Ladenzeilen aus Backstein, Diner, Wasserturm.
// Alle Bauten sind für dieses Spiel entworfen. Vorderseite zeigt nach +z.
export const HOUSE_KINDS = [
  'townhall', 'firehouse', 'cafe', 'bakery', 'post', 'bookshop', 'apothecary', 'florist', 'cottage', 'fisher',
  'chapel', 'inn', 'workshop', 'school', 'boathouse', 'warehouse', 'tower', 'barn', 'mill',
] as const
export type HouseKind = (typeof HOUSE_KINDS)[number]
export interface House {
  parts: Parts
  w: number
  d: number
  /** Lichtpunkt vor der Tür (lokal x, y, z, Reichweite), falls das Haus nachts nach außen leuchtet. */
  glow?: [number, number, number, number]
}

const SIDING = [0xd8cfae, 0x9fb0b4, 0xb9a06a, 0x7d8f6a, 0xa8785a, 0xc9c4b8, 0x8a5a48, 0x6f8898]
const SHINGLE = [0x5a4e44, 0x474a52, 0x64564a, 0x6a463e]
const BRICK = [0x9a5240, 0x8a4c3a, 0xa87a58, 0x7a4438]
const TRIM = 0xe6e2d6
const DOOR = [0x7a2a24, 0x2a4a5a, 0x3a5a3a, 0x5a4226, 0x24303a]
const CONCRETE = 0xa9a79f
const LEAF = [0x2c5236, 0x24452e, 0x3a5a34]
const PUMPKIN = 0xd8701c
const DARK = 0x10151c
const IRON = 0x24272c

class Site {
  j: Mesh
  rng: () => number
  constructor(seed: number) {
    this.rng = random(seed)
    this.j = new Mesh(0.05, seed)
  }
  pick<T>(list: readonly T[]) {
    return list[Math.floor(this.rng() * list.length)]
  }
  /** Fenster. `face`: 0 vorn, 1 rechts, 2 hinten, 3 links. */
  win(x: number, y: number, z: number, w: number, h: number, face = 0, chance = 0.5, shutters = 0) {
    const j = this.j
    const lit = this.rng() < chance
    const k = Math.floor(this.rng() * 4)
    const uv: [number, number, number, number] = [(k % 2) / 2, 0.5 - Math.floor(k / 2) / 2, (k % 2) / 2 + 0.5, 1 - Math.floor(k / 2) / 2]
    const s = face === 0 || face === 1 ? 1 : -1
    j.on('plain')
    if (face % 2 === 0) {
      j.block(TRIM, [x, y, z + s * 0.03], [w + 0.2, h + 0.2, 0.08])
      j.block(TRIM, [x, y - h / 2 - 0.12, z + s * 0.08], [w + 0.34, 0.08, 0.2])
      j.pane(lit ? 0xffffff : DARK, [x, y, z + s * 0.075], w, h, face, uv)
      if (shutters) for (const q of [-1, 1]) j.block(shutters, [x + q * (w * 0.75 + 0.12), y, z + s * 0.04], [w * 0.46, h + 0.1, 0.05])
    } else {
      j.block(TRIM, [x + s * 0.03, y, z], [0.08, h + 0.2, w + 0.2])
      j.pane(lit ? 0xffffff : DARK, [x + s * 0.075, y, z], w, h, face, uv)
    }
  }
  door(x: number, z: number, color = this.pick(DOOR), w = 1, h = 2.1, y = 0) {
    const j = this.j.on('plain')
    j.block(TRIM, [x, y + h / 2 + 0.03, z + 0.02], [w + 0.24, h + 0.16, 0.08])
    j.block(color, [x, y + h / 2, z + 0.07], [w, h, 0.06])
    j.block(0xb8923a, [x + w * 0.34, y + h * 0.47, z + 0.12], [0.07, 0.07, 0.05])
  }
  /** Satteldach. `axis` z: Giebel zur Straße, x: Traufe zur Straße. */
  roof(wall: [Surface, number], cover: number, w: number, d: number, y: number, rise: number, axis: 'x' | 'z' = 'z', over = 0.4, cx = 0, cz = 0) {
    const j = this.j
    const span = axis === 'x' ? d : w,
      len = axis === 'x' ? w : d
    j.on(wall[0]).wedge(wall[1], [cx, y, cz], [span, rise, len], axis === 'x' ? yaw(Math.PI / 2) : undefined)
    const ang = Math.atan2(rise, span / 2),
      run = Math.hypot(span / 2, rise) + over,
      thick = 0.14
    j.on('shingle')
    for (const s of [-1, 1]) {
      const m = s * ((span / 2 + over * Math.cos(ang)) * 0.5 + Math.sin(ang) * thick * 0.5),
        my = y + (rise - over * Math.sin(ang)) / 2 + Math.cos(ang) * thick * 0.5
      if (axis === 'x') j.block(cover, [cx, my, cz - m], [run, thick, len + over * 2], yaw(Math.PI / 2).multiply(roll(-s * ang)))
      else j.block(cover, [cx + m, my, cz], [run, thick, len + over * 2], roll(-s * ang))
    }
    j.on('plain')
    // Ortgang und Dachrinne in Weiß.
    for (const s of [-1, 1]) {
      if (axis === 'x') j.block(TRIM, [cx, y + 0.02, cz + s * (d / 2 + over * Math.cos(ang) - 0.02)], [len + over * 2, 0.12, 0.1])
      else j.block(TRIM, [cx + s * (w / 2 + over * Math.cos(ang) - 0.02), y + 0.02, cz], [0.1, 0.12, len + over * 2])
    }
  }
  chimney(x: number, z: number, top: number, base = 0) {
    const j = this.j.on('brick')
    j.block(BRICK[0], [x, (top + base) / 2, z], [0.8, top - base, 0.6])
    j.on('plain').block(CONCRETE, [x, top + 0.05, z], [0.94, 0.1, 0.74])
  }
  bushes(z: number, xs: number[]) {
    const j = this.j.on('leaf')
    for (const x of xs) {
      const s = 0.45 + this.rng() * 0.3
      j.ball(this.pick(LEAF), [x, s * 0.8, z], [s * 1.1, s, s])
      j.ball(this.pick(LEAF), [x + 0.4, s * 1.2, z + 0.15], [s * 0.6, s * 0.6, s * 0.6])
    }
  }
  /** Gehweg zur Straße und Briefkasten am Bordstein. */
  frontYard(x: number, z: number, len = 3.4, box = true) {
    const j = this.j
    j.on('concrete').block(CONCRETE, [x, 0.04, z + len / 2], [1.1, 0.08, len])
    if (!box) return
    j.on('wood').block(0x6a5240, [x + 1.3, 0.55, z + len], [0.1, 1.1, 0.1])
    j.on('plain').round(0x3a4a5a, [x + 1.3, 1.2, z + len], 0.5, 0.15, 0.15, 8, pitch(Math.PI / 2))
    j.block(0xb03a2e, [x + 1.47, 1.3, z + len + 0.1], [0.03, 0.2, 0.08])
  }
  porch(x: number, z: number, w: number, depth: number, y: number, cover: number) {
    const j = this.j
    j.on('wood').block(0x8a8478, [x, 0.2, z + depth / 2], [w, 0.4, depth])
    j.on('concrete').block(CONCRETE, [x, 0.1, z + depth + 0.25], [1.6, 0.2, 0.5])
    j.on('plain')
    const n = Math.max(2, Math.round(w / 2.2))
    for (let i = 0; i <= n; i++) {
      const px = x - w / 2 + 0.12 + ((w - 0.24) * i) / n
      j.block(TRIM, [px, y / 2 + 0.2, z + depth - 0.12], [0.14, y - 0.4, 0.14])
      if (i < n && Math.abs(px + (w - 0.24) / n / 2 - x) > 0.9) {
        const mid = px + (w - 0.24) / n / 2
        j.block(TRIM, [mid, 1.1, z + depth - 0.12], [(w - 0.24) / n, 0.07, 0.07])
        for (let k = 1; k < 6; k++) j.block(TRIM, [px + ((w - 0.24) / n) * (k / 6), 0.75, z + depth - 0.12], [0.05, 0.7, 0.05])
      }
    }
    j.on('shingle').block(cover, [x, y + 0.22, z + depth / 2 + 0.1], [w + 0.4, 0.12, depth + 0.5], pitch(0.2))
    j.on('plain').block(TRIM, [x, y - 0.02, z + depth - 0.1], [w + 0.1, 0.2, 0.12])
    this.lantern(x + 0.85, 2.2, z)
    if (this.rng() < 0.75) this.pumpkins(x - w / 2 + 0.5, 0.4, z + depth - 0.5, 1 + Math.floor(this.rng() * 2))
  }
  /** Lampe neben der Tür: leuchtet nachts warm. */
  lantern(x: number, y: number, z: number) {
    const j = this.j
    j.on('plain').block(IRON, [x, y + 0.16, z + 0.06], [0.16, 0.05, 0.16])
    j.on('glow').block(0xffc070, [x, y, z + 0.08], [0.13, 0.24, 0.13])
  }
  pumpkins(x: number, y: number, z: number, n = 2) {
    const j = this.j.on('plain')
    for (let i = 0; i < n; i++) {
      const r = 0.2 - i * 0.05,
        px = x + i * 0.42
      j.ball(PUMPKIN, [px, y + r * 0.8, z + i * 0.1], [r, r * 0.8, r])
      j.block(0x4a5a2a, [px, y + r * 1.65, z + i * 0.1], [0.04, 0.1, 0.04])
    }
  }
  /** Kleinkram rund ums Haus: Mülltonnen, Gartenschlauch, Schaukel, Laubhaufen. */
  clutter(w: number, d: number) {
    const j = this.j
    const side = this.rng() < 0.5 ? -1 : 1
    j.on('plain')
    for (let i = 0; i < 2; i++) {
      const x = side * (w / 2 + 0.55),
        z = -0.6 + i * 0.8
      j.round(i ? 0x6f777a : 0x5f676a, [x, 0.48, z], 0.96, 0.3, 0.34, 10)
      j.round(0x4a5154, [x, 1.0, z], 0.08, 0.37, 0.37, 10)
      j.block(0x3a4144, [x, 1.07, z], [0.2, 0.05, 0.05])
    }
    // Aufgerollter Schlauch an der Wand.
    j.round(0x3a7a4a, [-side * (w / 2 + 0.07), 0.9, 0.8], 0.12, 0.3, 0.3, 12, roll(Math.PI / 2))
    j.round(0x2a2c30, [-side * (w / 2 + 0.1), 0.9, 0.8], 0.14, 0.12, 0.12, 8, roll(Math.PI / 2))
    if (this.rng() < 0.6) {
      // Schaukel im Garten hinter dem Haus.
      const x = -side * (w / 2 - 1.6),
        z = -d / 2 - 3
      for (const q of [-1, 1]) for (const f of [-1, 1]) j.tube(0x8a3a30, [x + q * 1.3, 2.3, z], [x + q * 1.5, 0, z + f * 0.9], 0.05, 0.05, 6)
      j.tube(0x8a3a30, [x - 1.3, 2.3, z], [x + 1.3, 2.3, z], 0.05, 0.05, 6)
      for (const sx of [-0.55, 0.55]) {
        for (const q of [-0.2, 0.2]) j.tube(0x9aa0a4, [x + sx + q, 2.3, z], [x + sx + q, 0.6, z], 0.015, 0.015, 4)
        j.block(0xd8c070, [x + sx, 0.58, z], [0.5, 0.05, 0.2])
      }
    }
    // Zusammengerechtes Herbstlaub.
    j.on('leaf')
    const lx = side * (1.5 + this.rng() * 2),
      lz = d / 2 + 2.2 + this.rng() * 1.5
    j.ball(0xb8641e, [lx, 0.12, lz], [0.9, 0.34, 0.8])
    j.ball(0xc88a2a, [lx + 0.4, 0.1, lz + 0.3], [0.6, 0.26, 0.55])
  }
  /** Dachgaube auf der vorderen Dachfläche. */
  dormer(wall: [Surface, number], cover: number, x: number, y: number, z: number) {
    const j = this.j
    j.on(wall[0]).block(wall[1], [x, y + 0.55, z - 0.7], [1.3, 1.1, 1.6])
    this.roof(wall, cover, 1.3, 1.6, y + 1.1, 0.6, 'z', 0.15, x, z - 0.7)
    this.win(x, y + 0.6, z + 0.1, 0.75, 0.8, 0, 0.55)
  }
  /** Erker mit drei Fenstern. */
  bay(wall: [Surface, number], cover: number, x: number, z: number, y = 0.5) {
    const j = this.j
    j.on(wall[0]).block(wall[1], [x, y + 1.1, z + 0.3], [2.2, 2.2, 0.6])
    j.on('shingle').block(cover, [x, y + 2.3, z + 0.34], [2.5, 0.1, 0.85], pitch(0.3))
    for (const q of [-0.68, 0, 0.68]) this.win(x + q, y + 1.25, z + 0.6, 0.5, 1.25, 0, 0.7)
  }
  /** Mansarddach mit Giebel zur Straße. */
  gambrel(wall: [Surface, number], cover: number, w: number, d: number, y: number, h1: number, h2: number) {
    const j = this.j
    const k = 0.3 * w
    j.on(wall[0]).block(wall[1], [0, y + h1 / 2, 0], [k * 2, h1, d])
    for (const q of [-1, 1]) j.wedge(wall[1], [q * k, y, 0], [(w / 2 - k) * 2, h1, d])
    j.wedge(wall[1], [0, y + h1, 0], [k * 2, h2, d])
    j.on('shingle')
    for (const q of [-1, 1]) {
      j.beam(cover, [q * (w / 2 + 0.3), y - 0.3, 0], [q * (k + 0.06), y + h1 + 0.06, 0], 0.14, d + 0.8)
      j.beam(cover, [q * (k + 0.14), y + h1, 0], [0, y + h1 + h2 + 0.08, 0], 0.14, d + 0.8)
    }
  }

  antenna(x: number, y: number, z: number) {
    const j = this.j.on('plain')
    j.block(IRON, [x, y + 0.9, z], [0.04, 1.8, 0.04])
    for (const [h, w] of [[1.7, 0.9], [1.45, 0.7], [1.2, 0.5]]) j.block(IRON, [x, y + h, z], [w, 0.03, 0.03])
    j.block(IRON, [x, y + 1.45, z], [0.03, 0.03, 0.7])
  }
  finish(w: number, d: number, glow?: House['glow']): House {
    return { parts: this.j.parts({ ground: 2.6, floor: 0.72 }), w, d, glow }
  }
}

// ---------- Wohnhäuser ----------
function twoStorey(s: Site): House {
  const w = 7,
    d = 6.2,
    h = 5.3
  const wall = s.pick(SIDING),
    cover = s.pick(SHINGLE),
    shut = s.pick([0x24443c, 0x3a2a24, 0x2a3a52, 0x5a2a24])
  const j = s.j
  j.on('concrete').block(CONCRETE, [0, 0.2, 0], [w + 0.1, 0.4, d + 0.1])
  j.on('siding').block(wall, [0, h / 2 + 0.2, 0], [w, h, d])
  s.roof(['siding', wall], cover, w, d, h + 0.2, 2.3, 'x')
  s.porch(0, d / 2, 4.2, 1.5, 2.9, cover)
  s.door(0, d / 2, undefined, 1, 2.1, 0.4)
  for (const x of [-2.4, 2.4]) s.win(x, 1.9, d / 2, 1, 1.4, 0, 0.6, shut)
  for (const x of [-2.4, 0, 2.4]) s.win(x, 4.3, d / 2, 0.95, 1.3, 0, 0.45, shut)
  for (const z of [-1.4, 1.4]) {
    s.win(w / 2, 4.3, z, 0.9, 1.3, 1, 0.4)
    s.win(-w / 2, 1.9, z, 0.9, 1.3, 3, 0.4)
  }
  s.win(-1.8, 4.3, -d / 2, 0.9, 1.3, 2)
  s.chimney(w / 2 + 0.3, -0.6, h + 3.2)
  s.bushes(d / 2 + 0.5, [-3, 2.9])
  s.frontYard(0, d / 2 + 1.7, 2.4)
  s.antenna(-2, h + 2.2, 0)
  s.clutter(w, d)
  return s.finish(w, d, [0, 2.4, d / 2 + 1.6, 8])
}
function ranch(s: Site): House {
  // Flacher Bungalow mit angebauter Garage: Wohnteil links, Garage rechts.
  const bw = 6.2,
    gw = 3.4,
    d = 6,
    h = 2.9
  const w = bw + gw
  const wall = s.pick(SIDING),
    cover = s.pick(SHINGLE),
    brick = s.pick(BRICK)
  const j = s.j
  const bx = -gw / 2,
    gx = bw / 2
  j.on('siding').block(wall, [0, h / 2, 0], [w, h, d])
  j.on('brick').block(brick, [bx, 0.6, d / 2 + 0.06], [bw, 1.2, 0.16])
  s.roof(['siding', wall], cover, w, d, h, 1.5, 'x', 0.6)
  s.door(bx + 1.9, d / 2 + 0.1)
  j.on('concrete').block(CONCRETE, [bx + 1.9, 0.08, d / 2 + 0.6], [1.6, 0.16, 0.9])
  // Großes Wohnzimmerfenster.
  s.win(bx - 0.9, 1.75, d / 2 + 0.1, 2.4, 1.3, 0, 0.75)
  // Garagentor mit Kassetten.
  j.on('plain').block(TRIM, [gx, 1.2, d / 2 + 0.03], [2.9, 2.4, 0.08])
  j.block(0xcfc9ba, [gx, 1.15, d / 2 + 0.08], [2.6, 2.2, 0.06])
  for (const y of [0.6, 1.15, 1.7]) j.block(0x8f8a7e, [gx, y, d / 2 + 0.12], [2.6, 0.03, 0.02])
  for (const x of [-0.65, 0, 0.65]) j.block(0x8f8a7e, [gx + x, 1.15, d / 2 + 0.12], [0.03, 2.2, 0.02])
  j.on('concrete').block(0x8f8d86, [gx, 0.035, d / 2 + 2.4], [3, 0.07, 4.8])
  // Basketballkorb über dem Tor.
  j.on('plain').block(TRIM, [gx, 3.3, d / 2 + 0.5], [1.1, 0.75, 0.05])
  j.block(0xc8502a, [gx, 3.05, d / 2 + 0.72], [0.4, 0.03, 0.4])
  j.block(IRON, [gx, 3.2, d / 2 + 0.28], [0.06, 0.06, 0.5])
  for (const z of [-1.5, 1.2]) {
    s.win(-w / 2, 1.8, z, 1, 1.1, 3, 0.4)
    s.win(w / 2, 1.8, z, 0.9, 0.9, 1, 0.2)
  }
  s.win(bx, 1.8, -d / 2, 1.2, 1.1, 2)
  s.chimney(bx - 1, -0.8, h + 2.2, h)
  s.bushes(d / 2 + 0.55, [bx - 2.4, bx - 0.4])
  s.frontYard(bx + 1.9, d / 2 + 1, 3.2)
  s.antenna(bx + 2, h + 1.3, 0)
  s.lantern(bx + 2.75, 2.1, d / 2 + 0.1)
  s.pumpkins(bx + 1.2, 0.16, d / 2 + 0.7, 1)
  s.clutter(w, d)
  return s.finish(w, d, [bx + 1.9, 2.2, d / 2 + 1.6, 7])
}
function splitLevel(s: Site): House {
  const d = 6,
    lw = 3.6,
    rw = 3.8
  const wall = s.pick(SIDING),
    cover = s.pick(SHINGLE),
    brick = s.pick(BRICK)
  const j = s.j
  const lx = -rw / 2,
    rx = lw / 2
  j.on('siding').block(wall, [lx, 1.5, 0], [lw, 3, d])
  j.on('brick').block(brick, [rx, 1.3, 0.25], [rw, 2.6, d + 0.5])
  j.on('siding').block(wall, [rx, 3.9, 0.25], [rw, 2.6, d + 0.5])
  s.roof(['siding', wall], cover, lw + 0.4, d, 3, 1.5, 'x', 0.5, lx - 0.2)
  s.roof(['siding', wall], cover, rw, d + 0.5, 5.2, 1.9, 'z', 0.45, rx, 0.25)
  s.door(lx + 0.9, d / 2)
  s.win(lx - 0.7, 1.8, d / 2, 1.2, 1.2, 0, 0.6)
  s.win(rx, 4, d / 2 + 0.5, 2, 1.2, 0, 0.6)
  s.win(rx, 1.5, d / 2 + 0.5, 1.6, 0.9, 0, 0.3)
  s.win(rx + rw / 2, 4, 0, 0.9, 1.1, 1)
  s.win(lx - lw / 2, 1.8, 0, 0.9, 1.1, 3)
  s.win(rx, 4, -d / 2 + 0.0, 1, 1.1, 2)
  s.chimney(lx - lw / 2 - 0.3, -1, 5.2)
  s.bushes(d / 2 + 0.5, [lx - 1.3, rx - 1.2, rx + 1])
  s.frontYard(lx + 0.9, d / 2 + 0.1, 4)
  s.lantern(lx + 1.75, 2.1, d / 2)
  s.pumpkins(lx + 0.2, 0.08, d / 2 + 0.5)
  s.clutter(lw + rw, d)
  return s.finish(lw + rw, d + 0.5, [lx + 0.9, 2.2, d / 2 + 1.6, 7])
}
function bungalow(s: Site): House {
  // Kleines Holzhaus am Hafen mit Veranda über die ganze Breite.
  const w = 5.8,
    d = 5.4,
    h = 2.8
  const wall = s.pick([0x8f9a9a, 0xa89a80, 0x7a8a80, 0xb0a890]),
    cover = s.pick(SHINGLE)
  const j = s.j
  j.on('siding').block(wall, [0, h / 2 + 0.3, 0], [w, h, d])
  j.on('concrete').block(CONCRETE, [0, 0.15, 0], [w + 0.1, 0.3, d + 0.1])
  s.roof(['siding', wall], cover, w, d, h + 0.3, 2.2, 'z', 0.45)
  s.porch(0, d / 2, w, 1.4, 2.7, cover)
  s.door(-1.2, d / 2, undefined, 0.95, 2.05, 0.4)
  s.win(1.2, 1.9, d / 2, 1.1, 1.2, 0, 0.6)
  s.win(0, h + 1.2, d / 2, 0.7, 0.7, 0, 0.3)
  s.win(w / 2, 1.9, 0, 1, 1.1, 1)
  s.win(-w / 2, 1.9, 0.4, 1, 1.1, 3)
  s.chimney(1.6, -1.2, h + 2.6, h)
  // Krabbenkörbe und Bojen neben der Veranda.
  j.on('wood')
  for (const [x, y] of [[w / 2 + 0.6, 0.3], [w / 2 + 0.6, 0.9], [w / 2 + 1.3, 0.3]]) j.block(0x7a6a50, [x, y, 1], [0.6, 0.55, 0.8])
  j.on('plain').ball(0xb04a2e, [w / 2 + 1.3, 0.85, 1], [0.26, 0.3, 0.26])
  s.frontYard(-1.2, d / 2 + 1.7, 1.6, false)
  return s.finish(w, d, [0, 2.3, d / 2 + 1.6, 7])
}

function capeCod(s: Site): House {
  // Anderthalb Geschosse, steiles Dach, zwei Gauben.
  const w = 7.2,
    d = 6,
    h = 2.9
  const wall = s.pick(SIDING),
    cover = s.pick(SHINGLE),
    shut = s.pick([0x24443c, 0x2a3a52, 0x5a2a24])
  const j = s.j
  j.on('concrete').block(CONCRETE, [0, 0.15, 0], [w + 0.1, 0.3, d + 0.1])
  j.on('siding').block(wall, [0, h / 2 + 0.2, 0], [w, h, d])
  s.roof(['siding', wall], cover, w, d, h + 0.2, 3.1, 'x', 0.35)
  for (const x of [-2, 2]) s.dormer(['siding', wall], cover, x, h + 1.0, d / 2 - 0.6)
  s.door(0, d / 2, undefined, 1, 2.1, 0.3)
  j.on('plain').wedge(TRIM, [0, 2.6, d / 2 + 0.5], [2, 0.6, 1.1])
  for (const x of [-0.8, 0.8]) j.block(TRIM, [x, 1.45, d / 2 + 0.9], [0.12, 2.3, 0.12])
  j.on('concrete').block(CONCRETE, [0, 0.15, d / 2 + 0.6], [2, 0.3, 1.2])
  j.block(CONCRETE, [0, 0.08, d / 2 + 1.4], [1.6, 0.16, 0.4])
  for (const x of [-2.3, 2.3]) s.win(x, 1.8, d / 2, 1, 1.3, 0, 0.6, shut)
  s.win(w / 2, 1.8, 0, 0.9, 1.2, 1)
  s.win(w / 2, 4.3, 0, 0.8, 1, 1, 0.5)
  s.win(-w / 2, 1.8, 0.5, 0.9, 1.2, 3)
  s.win(-w / 2, 4.3, 0, 0.8, 1, 3, 0.5)
  s.chimney(0.6, -0.4, h + 3.9, h + 2)
  s.lantern(0.85, 2.3, d / 2)
  s.pumpkins(-0.8, 0.3, d / 2 + 0.9)
  s.bushes(d / 2 + 0.5, [-3, -1.6, 1.7, 3])
  s.frontYard(0, d / 2 + 1.5, 2.6)
  s.clutter(w, d)
  return s.finish(w, d, [0, 2.4, d / 2 + 1.8, 7])
}
function gambrelHouse(s: Site): House {
  // Holzhaus mit Mansarddach, Giebel zur Straße.
  const w = 6.6,
    d = 6.4,
    h = 2.9
  const wall = s.pick([0x7a3a30, 0x5a6a78, 0x6a7a5a, 0xb8a878]),
    cover = s.pick(SHINGLE)
  const j = s.j
  j.on('concrete').block(CONCRETE, [0, 0.2, 0], [w + 0.1, 0.4, d + 0.1])
  j.on('siding').block(wall, [0, h / 2 + 0.3, 0], [w, h, d])
  s.gambrel(['siding', wall], cover, w, d, h + 0.3, 2.3, 1.2)
  s.porch(0, d / 2, w - 0.4, 1.5, 2.9, cover)
  s.door(-1.5, d / 2, undefined, 1, 2.1, 0.4)
  s.win(1.3, 1.95, d / 2, 1.6, 1.3, 0, 0.7)
  for (const x of [-1, 1]) s.win(x, h + 1.4, d / 2, 0.85, 1.2, 0, 0.5)
  s.win(0, h + 3.0, d / 2, 0.6, 0.5, 0, 0.3)
  for (const z of [-1.5, 1.5]) {
    s.win(w / 2, 1.9, z, 0.9, 1.2, 1)
    s.win(-w / 2, 1.9, z, 0.9, 1.2, 3)
  }
  s.chimney(w / 2 + 0.3, -1, h + 4.4)
  s.bushes(d / 2 + 1.9, [-3.2, 3])
  s.frontYard(-1.5, d / 2 + 1.7, 2.4)
  s.clutter(w, d)
  return s.finish(w, d, [0, 2.4, d / 2 + 1.8, 8])
}
function gableFront(s: Site): House {
  // Schmales, hohes Haus mit Giebel zur Straße und Erker.
  const w = 5.8,
    d = 6.8,
    h = 5.4
  const wall = s.pick([0xc8b070, 0x8a9aa8, 0xb07a68, 0x9aa890, 0xd0c8b8]),
    cover = s.pick(SHINGLE)
  const j = s.j
  j.on('brick').block(BRICK[3], [0, 0.25, 0], [w + 0.1, 0.5, d + 0.1])
  j.on('siding').block(wall, [0, h / 2 + 0.5, 0], [w, h, d])
  s.roof(['siding', wall], cover, w, d, h + 0.5, 2.6, 'z', 0.45)
  j.on('plain').block(TRIM, [0, h + 0.5, d / 2 + 0.03], [w + 0.2, 0.16, 0.1])
  s.bay(['siding', wall], cover, 1.3, d / 2)
  s.door(-1.7, d / 2, undefined, 0.95, 2.1, 0.5)
  j.on('wood').block(0x8a8478, [-1.7, 0.25, d / 2 + 0.7], [2, 0.5, 1.4])
  j.on('concrete').block(CONCRETE, [-1.7, 0.12, d / 2 + 1.6], [1.4, 0.24, 0.5])
  j.on('shingle').block(cover, [-1.7, 2.95, d / 2 + 0.7], [2.2, 0.1, 1.6], pitch(0.2))
  j.on('plain')
  for (const x of [-2.6, -0.8]) j.block(TRIM, [x, 1.65, d / 2 + 1.3], [0.12, 2.4, 0.12])
  for (const x of [-1.5, 1.5]) s.win(x, 4.3, d / 2, 0.9, 1.4, 0, 0.5)
  s.win(0, h + 1.5, d / 2, 0.7, 0.9, 0, 0.4)
  for (const z of [-2, 0.5]) {
    s.win(w / 2, 2.1, z, 0.9, 1.3, 1)
    s.win(w / 2, 4.3, z, 0.9, 1.3, 1, 0.4)
    s.win(-w / 2, 4.3, z, 0.9, 1.3, 3, 0.4)
  }
  s.chimney(-1.2, -1.8, h + 3.6, h + 1)
  s.lantern(-0.95, 2.4, d / 2)
  s.pumpkins(-2.3, 0.5, d / 2 + 1.1)
  s.bushes(d / 2 + 0.9, [0.4, 2.4])
  s.frontYard(-1.7, d / 2 + 1.8, 2.4)
  s.clutter(w, d)
  return s.finish(w, d, [-1.7, 2.6, d / 2 + 2, 8])
}
function lHouse(s: Site): House {
  // Winkelhaus: Querflügel mit Giebel zur Straße, daneben ein offener Carport.
  const w = 9,
    d = 6,
    h = 3
  const wall = s.pick(SIDING),
    cover = s.pick(SHINGLE),
    brick = s.pick(BRICK)
  const j = s.j
  j.on('siding').block(wall, [-1.2, h / 2, -0.6], [6.6, h, 4.8])
  s.roof(['siding', wall], cover, 6.6, 4.8, h, 1.5, 'x', 0.5, -1.2, -0.6)
  j.on('brick').block(brick, [-2.9, h / 2, 1.2], [3.2, h, 3.6])
  s.roof(['brick', brick], cover, 3.2, 3.6, h, 1.4, 'z', 0.4, -2.9, 1.2)
  s.win(-2.9, 1.7, 3, 1.8, 1.2, 0, 0.7)
  s.win(-2.9, h + 0.6, 3, 0.5, 0.4, 0, 0.2)
  s.door(-0.5, 1.8)
  s.win(1, 1.8, 1.8, 1, 1.1, 0, 0.5)
  j.on('concrete').block(CONCRETE, [-0.3, 0.08, 2.4], [2, 0.16, 1.2])
  // Carport.
  j.on('shingle').block(cover, [3.3, h - 0.1, 0], [2.6, 0.14, 5.6])
  j.on('plain')
  for (const z of [-2.6, 2.6]) j.block(TRIM, [4.45, (h - 0.2) / 2, z], [0.14, h - 0.2, 0.14])
  j.on('concrete').block(0x8f8d86, [3.3, 0.035, 2.2], [2.6, 0.07, 9])
  s.win(-4.5, 1.8, -1, 1, 1.1, 3)
  s.win(-1, 1.8, -3, 1.2, 1.1, 2)
  s.chimney(0.6, -1, h + 2.2, h)
  s.lantern(0.25, 2.1, 1.8)
  s.pumpkins(0.2, 0.16, 2.6, 2)
  s.bushes(3.5, [-4, -1.9])
  s.frontYard(-0.3, 3, 4)
  s.clutter(6.6, d)
  return s.finish(w, d, [-0.3, 2.2, 3.4, 7])
}

// ---------- Hauptstraße ----------
function storefront(s: Site, kind: HouseKind): House {
  const w = 6.8,
    d = 6.6,
    h = 5.8 + s.rng() * 0.8
  const brick = s.pick(BRICK)
  const sign = { cafe: 0x7a2c26, bakery: 0xb08a3a, post: 0x2a4a7a, bookshop: 0x2a5a52, apothecary: 0x3a6a44, florist: 0x8a4a78 }[kind as string] ?? 0x6a4a3a
  const j = s.j
  const z = d / 2
  j.on('brick').block(brick, [0, h / 2, 0], [w, h, d])
  // Gesims und Attika.
  j.on('plain').block(TRIM, [0, h + 0.1, 0], [w + 0.3, 0.26, d + 0.3])
  j.on('concrete').block(0x6a6c6e, [0, h + 0.2, 0], [w - 0.4, 0.1, d - 0.4])
  j.on('plain').block(0x8a8d90, [-w / 4, h + 0.45, -d / 4], [1.2, 0.5, 0.9])
  j.block(0x3a3c40, [w / 5, h + 0.3, d / 5], [0.9, 0.12, 0.9])
  j.block(TRIM, [0, 3.25, z + 0.06], [w + 0.1, 0.2, 0.16])
  // Schaufenster mit zurückgesetzter Tür.
  j.block(0x2a2c30, [0, 1.5, z + 0.03], [w - 0.4, 3, 0.08])
  for (const x of [-2.05, 2.05]) {
    j.pane(0xffffff, [x, 1.7, z + 0.09], 2.2, 2, 0, [0, 0.5, 0.5, 1])
    j.block(0x2a2c30, [x, 0.45, z + 0.1], [2.3, 0.5, 0.06])
    j.block(TRIM, [x, 1.7, z + 0.1], [0.05, 2, 0.03])
  }
  s.door(0, z + 0.03, sign, 1.1, 2.2)
  j.pane(0xffffff, [0, 2.6, z + 0.1], 1.1, 0.5, 0, [0.1, 0.6, 0.4, 0.75])
  // Ladenschild und Markise.
  j.on('plain').block(sign, [0, 3.72, z + 0.16], [w - 0.8, 0.7, 0.12])
  j.block(0xe6dcc0, [0, 3.72, z + 0.23], [w * 0.4 + s.rng() * 1.2, 0.2, 0.02])
  const stripes = 9
  for (let i = 0; i < stripes; i++)
    j.block(i % 2 ? sign : 0xe0d8c4, [-(w - 0.6) / 2 + ((i + 0.5) * (w - 0.6)) / stripes, 3.0, z + 0.7], [(w - 0.6) / stripes, 0.05, 1.3], pitch(0.32))
  if (kind === 'cafe' || kind === 'bookshop') j.on('glow').block(kind === 'cafe' ? 0xff4a6a : 0x4ad0e0, [w / 2 - 0.9, 2.2, z + 0.13], [0.9, 0.36, 0.04])
  // Obergeschoss.
  for (const x of [-2.2, 0, 2.2]) {
    s.win(x, 4.6, z, 1, 1.5, 0, 0.45)
    j.on('concrete').block(CONCRETE, [x, 5.5, z + 0.05], [1.3, 0.2, 0.1])
  }
  for (const q of [-1.6, 1.6]) {
    s.win(w / 2, 4.6, q, 0.9, 1.4, 1, 0.3)
    s.win(-w / 2, 4.6, q, 0.9, 1.4, 3, 0.3)
  }
  // Dachaufbauten.
  j.on('plain').block(0x7f8286, [1.4, h + 0.6, -1], [1.3, 0.8, 1])
  j.round(0x5a5d60, [-1.6, h + 0.6, 1], 0.8, 0.16, 0.16, 8)
  return s.finish(w, d, [0, 2, z + 2.2, 9])
}
function diner(s: Site): House {
  const w = 7.2,
    d = 5.4,
    h = 3.1
  const j = s.j
  const z = d / 2
  j.on('plain').block(0xd8d4c8, [0, h / 2, 0], [w - 1, h, d])
  for (const q of [-1, 1]) j.round(0xd8d4c8, [q * (w / 2 - 0.5), h / 2, 0], h, d / 2, d / 2, 14)
  for (const y of [0.5, 0.72]) j.block(0xb03a3a, [0, y, z + 0.03], [w - 1, 0.1, 0.06])
  j.block(0x9aa0a4, [0, h + 0.12, 0], [w - 0.6, 0.24, d + 0.3])
  j.block(0x8a9094, [0, h + 0.4, 0], [w - 1.6, 0.4, d - 0.8])
  // Fensterband.
  for (let i = 0; i < 5; i++) {
    const x = -2.4 + i * 1.2
    if (i === 2) continue
    j.pane(0xffffff, [x, 1.75, z + 0.04], 1.05, 1.2, 0, [0, 0, 0.5, 0.5])
    j.block(0x9aa0a4, [x + 0.6, 1.75, z + 0.05], [0.08, 1.3, 0.05])
  }
  s.door(0, z + 0.02, 0xb03a3a, 1, 2.1)
  j.on('concrete').block(CONCRETE, [0, 0.1, z + 0.6], [2, 0.2, 1.2])
  // Neon: Band an der Dachkante und Schild auf dem Dach.
  j.on('glow').block(0xff3a7a, [0, h + 0.03, z + 0.17], [w - 0.8, 0.07, 0.05])
  j.block(0x3ae0d8, [0, 2.6, z + 0.05], [w - 1.2, 0.06, 0.04])
  j.on('plain').block(IRON, [-1, h + 1, 0.6], [0.1, 1.2, 0.1])
  j.block(IRON, [1, h + 1, 0.6], [0.1, 1.2, 0.1])
  j.block(0x2a2c30, [0, h + 1.9, 0.6], [3.4, 1, 0.2])
  j.on('glow').block(0xff3a7a, [0, h + 1.9, 0.72], [2.8, 0.14, 0.04])
  j.block(0x3ae0d8, [0, h + 2.2, 0.72], [1.6, 0.1, 0.04])
  j.block(0x3ae0d8, [0, h + 1.6, 0.72], [1.6, 0.1, 0.04])
  return s.finish(w, d, [0, 2.2, z + 2.4, 8])
}
function townhall(s: Site): House {
  const w = 7.2,
    d = 6.4,
    h = 5.6
  const j = s.j
  const z = d / 2
  j.on('brick').block(BRICK[1], [0, h / 2, -0.4], [w, h, d - 0.8])
  s.roof(['brick', BRICK[1]], SHINGLE[1], w, d - 0.8, h, 1.8, 'x', 0.4, 0, -0.4)
  // Säulenvorbau mit Giebel.
  j.on('concrete').block(CONCRETE, [0, 0.15, z - 0.2], [5.4, 0.3, 1.6])
  j.block(CONCRETE, [0, 0.08, z + 0.7], [4.4, 0.16, 0.5])
  j.on('plain')
  for (const x of [-2.2, -0.75, 0.75, 2.2]) {
    j.round(TRIM, [x, 2.6, z + 0.3], 4.6, 0.2, 0.17, 10)
    j.block(TRIM, [x, 0.4, z + 0.3], [0.5, 0.2, 0.5])
  }
  j.block(TRIM, [0, 5.05, z - 0.1], [5.4, 0.3, 1.2])
  j.wedge(TRIM, [0, 5.2, z - 0.1], [5.4, 1.2, 1.2])
  s.door(0, z - 0.78, 0x3a2a24, 1.4, 2.4, 0.3)
  for (const x of [-2.6, 2.6]) {
    s.win(x, 1.8, z - 0.8, 0.9, 1.6, 0, 0.6)
    s.win(x, 4.2, z - 0.8, 0.9, 1.3, 0, 0.6)
  }
  s.win(0, 4.1, z - 0.8, 1, 1.2, 0, 0.8)
  for (const q of [-1.8, 0.4]) {
    s.win(w / 2, 3.6, q, 0.9, 1.6, 1)
    s.win(-w / 2, 3.6, q, 0.9, 1.6, 3)
  }
  // Uhrtürmchen.
  const ty = h + 1.5
  j.on('plain').block(TRIM, [0, ty + 0.8, -0.4], [1.6, 2, 1.6])
  j.on('glow').round(0xffe9b0, [0, ty + 1, 0.42], 0.04, 0.5, 0.5, 14, pitch(Math.PI / 2))
  j.on('plain').block(IRON, [0, ty + 1.12, 0.45], [0.05, 0.32, 0.02])
  j.ball(0x4a8a78, [0, ty + 1.8, -0.4], [0.85, 0.75, 0.85])
  j.block(0xb8923a, [0, ty + 2.9, -0.4], [0.05, 0.8, 0.05])
  return s.finish(w, d, [0, 2.4, z + 2, 10])
}
function firehouse(s: Site): House {
  const w = 7,
    d = 6.8,
    h = 4.6
  const j = s.j
  const z = d / 2
  j.on('brick').block(BRICK[0], [0, h / 2, 0], [w, h, d])
  j.on('plain').block(TRIM, [0, h + 0.1, 0], [w + 0.3, 0.26, d + 0.3])
  j.on('concrete').block(0x6a6c6e, [0, h + 0.2, 0], [w - 0.4, 0.1, d - 0.4])
  j.on('plain').block(0x8a8d90, [-w / 4, h + 0.45, -d / 4], [1.2, 0.5, 0.9])
  j.block(0x3a3c40, [w / 5, h + 0.3, d / 5], [0.9, 0.12, 0.9])
  j.block(TRIM, [0, 3.5, z + 0.05], [w + 0.1, 0.24, 0.14])
  for (const x of [-1.65, 1.65]) {
    j.block(TRIM, [x, 1.6, z + 0.03], [2.9, 3.2, 0.08])
    j.block(0xa02a24, [x, 1.5, z + 0.08], [2.6, 3, 0.06])
    for (const y of [0.5, 1.1, 1.7]) j.block(0x6a1c18, [x, y, z + 0.12], [2.6, 0.04, 0.02])
    j.pane(0xffffff, [x, 2.4, z + 0.12], 2.2, 0.6, 0, [0.05, 0.55, 0.45, 0.7])
  }
  j.on('glow').block(0xff5030, [0, 3.95, z + 0.08], [0.4, 0.3, 0.1])
  for (const x of [-2.2, 2.2]) s.win(x, 4.0, z, 0.9, 0.5, 0, 0.5)
  s.win(w / 2, 2.4, 0, 1, 1.3, 1)
  s.win(-w / 2, 2.4, 1, 1, 1.3, 3)
  // Schlauchturm.
  j.on('brick').block(BRICK[0], [-w / 2 + 1.1, 4.8, -z + 1.1], [2.2, 9.6, 2.2])
  j.on('plain').block(TRIM, [-w / 2 + 1.1, 9.7, -z + 1.1], [2.5, 0.24, 2.5])
  for (const y of [7.6, 8.4]) j.block(IRON, [-w / 2 + 1.1, y, -z + 2.22], [1.3, 0.16, 0.05])
  return s.finish(w, d, [0, 2.4, z + 2.4, 10])
}
function church(s: Site): House {
  // Weiße Holzkirche mit Spitzturm.
  const w = 4.8,
    d = 6,
    h = 3.8
  const j = s.j
  const z = d / 2
  const white = 0xdedad0
  j.on('siding').block(white, [0, h / 2 + 0.2, -0.3], [w, h, d - 0.6])
  j.on('concrete').block(CONCRETE, [0, 0.12, -0.3], [w + 0.2, 0.24, d - 0.4])
  s.roof(['siding', white], SHINGLE[1], w, d - 0.6, h + 0.2, 3, 'z', 0.4, 0, -0.3)
  for (const q of [-1.8, 0.2]) {
    s.win(w / 2, 2.2, q, 0.6, 1.9, 1, 0.9)
    s.win(-w / 2, 2.2, q, 0.6, 1.9, 3, 0.9)
  }
  const tz = z - 1.0
  j.on('siding').block(white, [0, 4, tz], [2.3, 8, 2.3])
  j.on('plain').block(TRIM, [0, 8.1, tz], [2.6, 0.2, 2.6])
  for (const [x, zz, sx, sz] of [[0, tz + 1.16, 0.9, 0.05], [1.16, tz, 0.05, 0.9], [-1.16, tz, 0.05, 0.9]]) j.block(0x2a2c30, [x, 6.9, zz], [sx, 1.2, sz])
  j.on('shingle').round(SHINGLE[1], [0, 10.6, tz], 5, 1.5, 0.02, 4, yaw(Math.PI / 4))
  j.on('plain').block(0xb8923a, [0, 13.5, tz], [0.06, 0.9, 0.06])
  j.block(0xb8923a, [0, 13.6, tz], [0.4, 0.06, 0.06])
  s.door(-0.48, tz + 1.16, 0x7a2a24, 0.9, 2.3, 0.25)
  s.door(0.48, tz + 1.16, 0x7a2a24, 0.9, 2.3, 0.25)
  s.win(0, 4.4, tz + 1.15, 0.7, 1.3, 0, 0.9)
  j.on('concrete').block(CONCRETE, [0, 0.12, tz + 1.6], [2.6, 0.24, 0.9])
  return s.finish(w + 0.2, d)
}
function school(s: Site): House {
  const w = 9.4,
    d = 6.2,
    h = 4.8
  const j = s.j
  const z = d / 2
  j.on('brick').block(BRICK[2], [0, h / 2, 0], [w, h, d])
  j.on('plain').block(TRIM, [0, h + 0.1, 0], [w + 0.3, 0.24, d + 0.3])
  j.on('concrete').block(0x6a6c6e, [0, h + 0.2, 0], [w - 0.4, 0.1, d - 0.4])
  j.on('plain').block(0x8a8d90, [-w / 4, h + 0.45, -d / 4], [1.2, 0.5, 0.9])
  j.block(0x3a3c40, [w / 5, h + 0.3, d / 5], [0.9, 0.12, 0.9])
  j.on('concrete').block(CONCRETE, [0, 2.75, z + 0.9], [3.2, 0.2, 1.8])
  j.on('plain')
  for (const x of [-1.4, 1.4]) j.round(IRON, [x, 1.35, z + 1.6], 2.7, 0.07, 0.07, 6)
  s.door(-0.55, z, 0x2a4a5a, 1, 2.2)
  s.door(0.55, z, 0x2a4a5a, 1, 2.2)
  j.on('plain').block(0xb8923a, [0, 3.6, z + 0.06], [2, 0.3, 0.05])
  for (const y of [1.7, 3.7]) for (const x of [-3.7, -2.4, 2.4, 3.7]) s.win(x, y, z, 1.1, 1.1, 0, 0.25)
  for (const y of [1.7, 3.7]) {
    s.win(w / 2, y, 0, 1.6, 1.1, 1, 0.25)
    s.win(-w / 2, y, 0, 1.6, 1.1, 3, 0.25)
  }
  j.on('concrete').block(CONCRETE, [0, 0.05, z + 1.4], [3.4, 0.1, 2.8])
  // Fahnenmast auf dem Vorplatz.
  j.on('plain').round(0x9aa0a4, [3.4, 3.2, z + 2.2], 6.4, 0.05, 0.04, 6)
  j.ball(0xb8923a, [3.4, 6.45, z + 2.2], [0.09, 0.09, 0.09])
  return s.finish(w, d, [0, 2.2, z + 3, 9])
}
function garage(s: Site, variant: number): House {
  // Autowerkstatt mit Rolltor.
  const w = 7,
    d = 6.2,
    h = 3.7
  const j = s.j
  const z = d / 2
  j.on('concrete').block([0xb0aa98, 0x9aa4a8, 0xa89a8a][variant % 3], [0, h / 2, 0], [w, h, d])
  j.on('plain').block(0x3a5a7a, [0, h - 0.35, z + 0.03], [w + 0.1, 0.6, 0.1])
  j.block(0x2a2c30, [0, h + 0.06, 0], [w + 0.2, 0.14, d + 0.2])
  j.block(0x8f9498, [-1.4, 1.5, z + 0.06], [3.2, 3, 0.08])
  for (let y = 0.3; y < 3; y += 0.3) j.block(0x6f7478, [-1.4, y, z + 0.11], [3.2, 0.03, 0.02])
  s.door(1.3, z, 0x3a5a7a, 0.9, 2.1)
  s.win(2.5, 1.7, z, 1, 1.1, 0, 0.7)
  j.on('glow').block(0xffd060, [0.2, h - 0.35, z + 0.1], [2.4, 0.2, 0.03])
  s.win(w / 2, 2.2, 0, 1.4, 0.8, 1, 0.3)
  // Reifenstapel und Ölfass.
  j.on('plain')
  for (let i = 0; i < 4; i++) j.round(0x15161a, [w / 2 + 0.7, 0.14 + i * 0.27, 1.5], 0.26, 0.42, 0.42, 10)
  j.round(0x3a6a8a, [w / 2 + 0.6, 0.5, 0.3], 1, 0.32, 0.32, 10)
  j.round(IRON, [-2.6, h + 0.9, -1.5], 1.6, 0.14, 0.14, 8)
  return s.finish(w, d, [1.2, 2.4, z + 2, 8])
}
function shed(s: Site, kind: HouseKind, variant: number): House {
  const barn = kind === 'barn'
  const w = barn ? 6.8 : 6.6,
    d = 6.2,
    h = barn ? 3.8 : 3.6
  const wall = barn ? 0x8a2e28 : [0x6f8088, 0x8a7a64, 0x5f7068][variant % 3]
  const j = s.j
  const z = d / 2
  j.on('siding').block(wall, [0, h / 2, 0], [w, h, d])
  s.roof(['siding', wall], barn ? SHINGLE[0] : 0x6a6e70, w, d, h, barn ? 3.2 : 1.6, 'z', 0.45)
  // Großes Tor mit weißem Kreuzband.
  j.on('wood').block(barn ? 0x7a2a24 : 0x5a6a70, [0, 1.5, z + 0.05], [3.2, 3, 0.08])
  j.on('plain')
  for (const x of [-1.6, 0, 1.6]) j.block(TRIM, [x, 1.5, z + 0.1], [0.1, 3, 0.04])
  for (const y of [0.05, 3]) j.block(TRIM, [0, y, z + 0.1], [3.3, 0.1, 0.04])
  if (barn) {
    for (const q of [-1, 1]) {
      j.beam(TRIM, [q * 0.1, 0.1, z + 0.1], [q * 1.5, 2.95, z + 0.1], 0.09, 0.03)
      j.beam(TRIM, [q * 1.5, 0.1, z + 0.1], [q * 0.1, 2.95, z + 0.1], 0.09, 0.03)
    }
    j.on('wood').block(0x5a1e1a, [0, h + 1.3, z + 0.05], [1.1, 1.2, 0.08])
    j.on('plain').block(TRIM, [0, h + 1.95, z + 0.08], [1.3, 0.1, 0.06])
  } else j.on('glow').block(0xffd9a0, [w / 2 - 0.9, 3.1, z + 0.12], [0.3, 0.2, 0.12])
  s.win(w / 2, 2.2, 0, 1, 0.8, 1, 0.3)
  s.win(-w / 2, 2.2, 0, 1, 0.8, 3, 0.3)
  if (kind === 'boathouse') {
    j.on('plain').ball(0xb04a2e, [w / 2 + 0.4, 0.3, 1.6], [0.28, 0.3, 0.28])
    j.on('wood').beam(0x6a5240, [w / 2 + 0.3, 0, -1], [w / 2 + 0.3, 4, -1], 0.1)
  }
  return s.finish(w, d)
}
function lookout(s: Site): House {
  // Alter Ausguck am Hafen: weißer Holzturm mit Laterne.
  const j = s.j
  j.on('concrete').round(CONCRETE, [0, 0.4, 0], 0.8, 2.5, 2.4, 10)
  j.on('siding')
  for (let i = 0; i < 4; i++) j.round(i % 2 ? 0xb03a2e : 0xdedad0, [0, 2.1 + i * 2.6, 0], 2.6, 2.2 - i * 0.22, 1.98 - i * 0.22, 12)
  j.on('plain').round(IRON, [0, 11.3, 0], 0.24, 2, 2, 12)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    j.block(IRON, [Math.cos(a) * 1.9, 11.9, Math.sin(a) * 1.9], [0.05, 1, 0.05])
  }
  j.round(IRON, [0, 12.4, 0], 0.07, 1.95, 1.95, 12)
  j.on('glow').round(0xffe2a0, [0, 12.4, 0], 1.6, 0.9, 0.9, 10)
  j.on('plain').round(0x6a2a24, [0, 13.8, 0], 1.2, 1.3, 0.05, 12)
  j.block(IRON, [0, 14.7, 0], [0.06, 0.8, 0.06])
  s.door(0, 2.36, 0x7a2a24, 0.9, 2)
  s.win(0, 5.6, 1.92, 0.5, 0.9, 0, 0.6)
  return s.finish(5, 5)
}
function waterTower(s: Site): House {
  // Wasserturm: das Wahrzeichen jeder Kleinstadt.
  const j = s.j.on('plain')
  const top = 9
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    j.tube(0x8a9498, [sx * 2.6, 0, sz * 2.6], [sx * 1.7, top, sz * 1.7], 0.14, 0.12, 6)
    j.on('concrete').block(CONCRETE, [sx * 2.6, 0.15, sz * 2.6], [0.7, 0.3, 0.7])
    j.on('plain')
    for (const y of [3, 6]) {
      const r0 = 2.6 - (y / top) * 0.9,
        r1 = 2.6 - ((y - 3) / top) * 0.9
      j.tube(0x6f787c, [sx * r1, y - 3, sz * r1], [-sz * r0, y, sx * r0], 0.04, 0.04, 5)
      j.tube(0x6f787c, [sx * r0, y, sz * r0], [-sz * r0, y, sx * r0], 0.05, 0.05, 5)
    }
  }
  j.tube(0x8a9498, [0, 0, 0], [0, top, 0], 0.22, 0.22, 8)
  j.round(0xc8ccc4, [0, top + 1.6, 0], 3.2, 2.7, 2.7, 16)
  j.round(0x4a7a8a, [0, top + 1.9, 0], 0.7, 2.72, 2.72, 16)
  j.round(0xb0b4ac, [0, top - 0.25, 0], 0.5, 1.6, 2.7, 16)
  j.round(0x8a9498, [0, top + 3.8, 0], 1.2, 2.75, 0.1, 16)
  j.round(0x6f787c, [0, top + 0.1, 0], 0.08, 3.1, 3.1, 16)
  j.on('glow').ball(0xff4030, [0, top + 4.6, 0], [0.14, 0.14, 0.14])
  j.on('plain').tube(0x6f787c, [2.9, 0, 0.6], [2.9, top + 0.2, 0.6], 0.04, 0.04, 5)
  return s.finish(6, 6)
}

export function house(kind: HouseKind, seed: number, variant = 0): House {
  const s = new Site(seed)
  switch (kind) {
    case 'cottage':
      return [twoStorey, ranch, splitLevel, capeCod, gambrelHouse, gableFront, lHouse][variant % 7](s)
    case 'fisher':
      return bungalow(s)
    case 'townhall':
      return townhall(s)
    case 'firehouse':
      return firehouse(s)
    case 'chapel':
      return church(s)
    case 'school':
      return school(s)
    case 'tower':
      return lookout(s)
    case 'mill':
      return waterTower(s)
    case 'inn':
      return diner(s)
    case 'workshop':
      return garage(s, variant)
    case 'boathouse':
    case 'warehouse':
    case 'barn':
      return shed(s, kind, variant)
    default:
      return storefront(s, kind)
  }
}
