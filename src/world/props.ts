import { Quaternion, Vector3, type BufferGeometry } from 'three'
import { Joinery, pitch, yaw } from '../lab/assets/props/joinery'

// Eigene Modelle im Stil des 3D-Labs: bemalte Klötze, flach schattiert.
const roll = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
const tire = 0x2b2d33,
  steel = 0x8d9499,
  rust = 0x9a5a38,
  rust2 = 0x7b4630,
  concrete = 0xb7b4aa,
  dark = 0x3a3d44,
  wood = 0x7a5a40,
  wood2 = 0x94704c,
  cream = 0xfff1cf
type G = BufferGeometry

function wheel(j: Joinery, x: number, y: number, z: number, r: number, w = 0.07) {
  j.round(tire, [x, y, z], w, r, r, 10, roll)
  j.round(steel, [x, y, z], w + 0.02, r * 0.45, r * 0.45, 6, roll)
}

/** BMX-Rad, Fahrtrichtung +z, Ursprung am Boden unter dem Sattel. */
export function bike(paint: number): G {
  const j = new Joinery()
  wheel(j, 0, 0.3, 0.52, 0.3)
  wheel(j, 0, 0.3, -0.5, 0.3)
  j.beam(paint, [0, 0.3, -0.5], [0, 0.68, -0.14], 0.055)
  j.beam(paint, [0, 0.68, -0.14], [0, 0.72, 0.36], 0.06)
  j.beam(paint, [0, 0.34, 0.02], [0, 0.68, -0.14], 0.055)
  j.beam(paint, [0, 0.34, 0.02], [0, 0.72, 0.36], 0.06)
  j.beam(paint, [0, 0.3, -0.5], [0, 0.34, 0.02], 0.05)
  j.beam(steel, [0, 0.3, 0.52], [0, 0.98, 0.33], 0.05)
  j.block(dark, [0, 0.98, 0.33], [0.56, 0.05, 0.05])
  for (const s of [-1, 1]) j.block(0xd9483a, [s * 0.27, 0.98, 0.33], [0.1, 0.07, 0.07])
  j.block(dark, [0, 0.8, -0.16], [0.16, 0.06, 0.3])
  j.block(steel, [0, 0.72, -0.14], [0.04, 0.12, 0.04])
  j.block(0xffd76a, [0, 0.84, 0.44], [0.1, 0.1, 0.08])
  j.block(dark, [0, 0.34, 0.02], [0.3, 0.05, 0.05])
  return j.finish()
}

/** Kleiner, kantiger 80er-Dreitürer ohne Markenzeichen. */
export function car(paint = 0xd9a441): { solid: G; glass: G } {
  const j = new Joinery(),
    g = new Joinery()
  j.block(paint, [0, 0.62, 0], [1.56, 0.56, 3.5])
  j.block(paint, [0, 1.15, -0.25], [1.44, 0.52, 1.9])
  j.block(dark, [0, 0.36, 0], [1.5, 0.12, 3.4])
  j.block(dark, [0, 0.5, 1.78], [1.6, 0.16, 0.1])
  j.block(dark, [0, 0.5, -1.78], [1.6, 0.16, 0.1])
  for (const s of [-1, 1]) {
    for (const z of [1.12, -1.1]) wheel(j, s * 0.76, 0.3, z, 0.3, 0.2)
    j.block(0xfff3b8, [s * 0.52, 0.72, 1.76], [0.3, 0.2, 0.05])
    j.block(0xc7352b, [s * 0.56, 0.72, -1.76], [0.26, 0.16, 0.05])
    g.block(0x9fd0d6, [s * 0.725, 1.16, -0.25], [0.02, 0.36, 1.6])
  }
  g.block(0x9fd0d6, [0, 1.16, 0.705], [1.26, 0.38, 0.02])
  g.block(0x9fd0d6, [0, 1.16, -1.205], [1.26, 0.36, 0.02])
  j.block(steel, [0, 1.43, -0.3], [1.1, 0.04, 0.9])
  j.block(dark, [0.45, 1.5, -1], [0.02, 0.5, 0.02])
  return { solid: j.finish(), glass: g.finish() }
}

export function treehouse(): G {
  const j = new Joinery()
  j.round(0x6b4a35, [0, 2.6, 0], 5.2, 0.75, 0.5, 8)
  j.beam(0x6b4a35, [0, 5, -0.6], [0.2, 7.6, -3], 0.4)
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26
    j.beam(0x6b4a35, [0, 2.2, 0], [Math.cos(a) * 2.2, 3.3, Math.sin(a) * 2.2], 0.22)
  }
  j.block(wood2, [0, 3.45, 0], [4.6, 0.16, 4.2])
  for (let i = -3; i <= 3; i++) j.block(i % 2 ? wood : wood2, [i * 0.62, 3.55, 0], [0.56, 0.05, 4.2])
  // Hütte auf der hinteren Hälfte.
  j.block(0xa8754b, [0, 4.55, -1.05], [3.6, 2, 0.12])
  j.block(0xa8754b, [-1.8, 4.55, -0.2], [0.12, 2, 1.8])
  j.block(0xa8754b, [1.8, 4.55, -0.2], [0.12, 2, 1.8])
  j.block(0x8a4a3a, [0, 5.75, -0.1], [4.3, 0.14, 2.7], pitch(0.22))
  j.block(0x3f5f7a, [0, 4.7, -0.97], [0.9, 0.7, 0.06])
  // Geländer, Leiter, Wimpel.
  for (const s of [-1, 1]) {
    j.block(wood, [s * 2.2, 4.05, 1.1], [0.1, 1.1, 0.1])
    j.block(wood, [s * 2.2, 4.5, 0.2], [0.08, 0.08, 1.9])
    j.beam(wood, [s * 0.3 + 0.9, 0, 2.5], [s * 0.3 + 0.9, 3.6, 2.05], 0.08)
  }
  j.block(wood, [-0.5, 4.5, 2.05], [3.4, 0.08, 0.08])
  for (let i = 1; i < 9; i++) j.block(wood2, [0.9, i * 0.4, 2.5 - i * 0.05], [0.66, 0.06, 0.06])
  j.block(wood, [1.75, 6.4, -1], [0.05, 1.4, 0.05])
  j.block(0xd9483a, [2.05, 6.9, -1], [0.6, 0.34, 0.03])
  // Laub: nur wenig und weit hinten, damit die Sicht von vorn frei bleibt.
  for (const [x, y, z, r] of [[0.4, 8.2, -3.2, 1.9], [-2.4, 7.4, -3, 1.5], [2.6, 7.5, -3.2, 1.6]])
    j.facet(y > 8 ? 0x4f8a48 : 0x5f9a4f, [x, y, z], [r, r * 0.7, r])
  // Werkbank und Lagerplatz davor.
  j.block(wood2, [-3.6, 0.85, 3.4], [2, 0.1, 0.9])
  for (const [x, z] of [[-4.5, 3], [-2.7, 3], [-4.5, 3.8], [-2.7, 3.8]]) j.block(wood, [x, 0.42, z], [0.1, 0.84, 0.1])
  j.block(0xc7352b, [-4.1, 1, 3.4], [0.4, 0.22, 0.3])
  j.block(0x69707a, [-3.2, 0.96, 3.3], [0.3, 0.14, 0.2])
  for (let i = 0; i < 7; i++) j.block(0x8d9499, [Math.cos(i * 0.9) * 0.6, 0.1, 5.6 + Math.sin(i * 0.9) * 0.6], [0.3, 0.2, 0.3])
  j.block(0x3d6fb5, [1.5, 0.1, 5.4], [0.7, 0.16, 1.7], yaw(0.4))
  j.block(0x4f9a5a, [-1.5, 0.1, 5.6], [0.7, 0.16, 1.7], yaw(-0.5))
  // Pinnwand am Stamm unten.
  j.block(wood, [2.9, 0.8, 1.9], [0.08, 1.6, 0.08])
  j.block(wood, [4.5, 0.8, 1.9], [0.08, 1.6, 0.08])
  j.block(0xc79a62, [3.7, 1.35, 1.9], [1.8, 1.1, 0.06])
  for (const [x, y, c] of [[3.2, 1.6, 0xfff1cf], [3.8, 1.5, 0xffe08a], [4.2, 1.15, 0xfff1cf], [3.4, 1.1, 0xbfe0e8]])
    j.block(c, [x, y, 1.94], [0.32, 0.26, 0.02])
  return j.finish()
}

/** Bunker der Horchstation mit Gittermast. Ursprung in der Bunkermitte. */
export function station(): G {
  const j = new Joinery()
  j.block(concrete, [0, 1.7, 0], [14, 3.4, 8])
  j.block(0xa29f96, [0, 3.5, 0], [14.6, 0.3, 8.6])
  j.block(0x9c998f, [-3, 4.2, 0], [5, 1.2, 4])
  j.block(dark, [2.5, 1.15, 4.02], [1.5, 2.3, 0.08])
  j.block(0x5c6b55, [2.5, 1.15, 4.06], [1.3, 2.1, 0.06])
  for (const x of [-4.5, -1.5]) j.block(0x2c3440, [x, 2.2, 4.02], [1.6, 0.5, 0.06])
  j.block(0xd9c24a, [5.6, 2.3, 4.03], [0.8, 0.8, 0.05])
  // Mast.
  const mx = -9.5,
    mz = -1.5,
    top = 24
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    for (let i = 0; i < 6; i++) {
      const y0 = i * 4,
        y1 = y0 + 4
      const w0 = 1.3 - (y0 / top) * 1.1,
        w1 = 1.3 - (y1 / top) * 1.1
      j.beam(i % 2 ? 0xe9e4d8 : 0xc7352b, [mx + sx * w0, y0, mz + sz * w0], [mx + sx * w1, y1, mz + sz * w1], 0.14)
      j.beam(steel, [mx + sx * w0, y0, mz + sz * w0], [mx - sz * w1, y1, mz + sx * w1], 0.07)
    }
  }
  j.block(dark, [mx, top + 0.9, mz], [0.1, 2, 0.1])
  j.block(0xc7352b, [mx, top + 2, mz], [0.3, 0.3, 0.3])
  for (const y of [14, 18.5]) j.block(steel, [mx, y, mz], [3.2, 0.08, 0.08])
  return j.finish()
}

/** Drehbare Schüssel. Blickrichtung +z. */
export function dish(): G {
  const j = new Joinery()
  j.round(concrete, [0, 0.3, 0], 0.6, 1, 0.8, 8)
  j.round(steel, [0, 1.5, 0], 2.2, 0.16, 0.16, 6)
  const tilt = pitch(Math.PI / 2 - 0.5)
  j.round(0xe9e4d8, [0, 2.9, 0.25], 0.25, 0.5, 2.1, 10, tilt)
  j.round(0xd0cabb, [0, 2.86, 0.18], 0.1, 0.5, 2.15, 10, tilt)
  j.beam(steel, [0, 2.95, 0.3], [0, 3.75, 1.75], 0.07)
  j.block(0xc7352b, [0, 3.78, 1.8], [0.2, 0.2, 0.2])
  return j.finish()
}

/** Zaunfelder, je 3 m entlang x. */
export function fence(kind: 'wire' | 'wood' | 'junk'): G {
  const j = new Joinery()
  if (kind === 'wire') {
    for (const x of [-1.5, 1.5]) j.block(steel, [x, 1.1, 0], [0.09, 2.2, 0.09])
    for (const y of [0.25, 2.05]) j.block(steel, [0, y, 0], [3, 0.05, 0.05])
    for (let i = 0; i < 6; i++) {
      j.beam(0x9aa3a8, [-1.5 + i * 0.5, 0.25, 0], [-1 + i * 0.5, 2.05, 0], 0.025)
      j.beam(0x9aa3a8, [-1 + i * 0.5, 0.25, 0], [-1.5 + i * 0.5, 2.05, 0], 0.025)
    }
    j.block(0x9aa3a8, [0, 2.2, 0.08], [3, 0.03, 0.03])
  } else if (kind === 'wood') {
    for (const x of [-1.5, 0, 1.5]) j.block(wood, [x, 0.55, 0], [0.12, 1.1, 0.12])
    for (const y of [0.4, 0.85]) j.block(cream, [0, y, 0], [3, 0.12, 0.05])
  } else {
    const c = [rust, rust2, 0x5c6b70, 0x86663f, 0x44525c]
    for (let i = 0; i < 7; i++) {
      const x = -1.3 + i * 0.44
      j.block(c[i % 5], [x, 0.4 + (i % 3) * 0.3, ((i * 7) % 5) * 0.2 - 0.4], [0.7, 0.8 + (i % 4) * 0.3, 0.9], yaw(i * 0.9))
    }
    j.round(tire, [0.6, 1.5, 0.1], 0.3, 0.5, 0.5, 8, roll)
    j.round(0x8c9296, [-0.6, 0.55, 0.3], 3, 0.55, 0.55, 8, roll)
  }
  return j.finish()
}

export function pole(): G {
  const j = new Joinery()
  j.round(0x4f4238, [0, 1.1, 0], 3.2, 0.24, 0.17, 6)
  j.round(0x3e352e, [0, 0.1, 0], 0.5, 0.3, 0.26, 6)
  j.block(0x7f9a7a, [0.1, 0.5, 0.12], [0.2, 0.3, 0.12])
  return j.finish()
}

export function wreck(paint = rust): G {
  const j = new Joinery()
  j.block(paint, [0, 0.5, 0], [1.6, 0.6, 3.6], yaw(0.05))
  j.block(rust2, [0, 1.05, -0.2], [1.45, 0.5, 1.8])
  j.block(dark, [0, 1.08, 0.72], [1.2, 0.34, 0.04])
  j.block(dark, [0.74, 1.08, -0.2], [0.04, 0.34, 1.4])
  j.block(dark, [-0.74, 1.08, -0.2], [0.04, 0.34, 1.4])
  j.round(tire, [0.8, 0.22, 1.1], 0.2, 0.3, 0.3, 8, roll)
  return j.finish()
}
export function tyres(): G {
  const j = new Joinery()
  for (let i = 0; i < 4; i++) j.round(tire, [0, 0.14 + i * 0.27, 0], 0.26, 0.5, 0.5, 9)
  j.round(tire, [0.95, 0.5, 0.1], 0.26, 0.5, 0.5, 9, roll)
  for (let i = 0; i < 2; i++) j.round(tire, [-0.2, 0.14 + i * 0.27, 1.05], 0.26, 0.5, 0.5, 9)
  return j.finish()
}
export function scrap(): G {
  const j = new Joinery()
  const c = [rust, rust2, 0x5c6b70, 0x86663f, 0x9aa3a8, 0x44525c]
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      r = 0.4 + (i % 4) * 0.45
    j.block(c[i % 6], [Math.cos(a) * r, 0.3 + ((i * 5) % 7) * 0.16, Math.sin(a) * r], [0.5 + (i % 3) * 0.4, 0.4 + (i % 2) * 0.4, 0.6 + (i % 5) * 0.2], yaw(a))
  }
  j.block(0xe9e4d8, [0.3, 1.1, -0.2], [0.7, 1.3, 0.65], yaw(0.4))
  j.beam(steel, [-0.8, 0.2, 0.5], [-1.3, 2.1, 0.9], 0.06)
  return j.finish()
}

/** Gelbe Telefonzelle: eines der Verstecke. */
export function booth(): { solid: G; glass: G } {
  const j = new Joinery(),
    g = new Joinery()
  j.block(dark, [0, 0.06, 0], [1.1, 0.12, 1.1])
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) j.block(0xe8b923, [x * 0.5, 1.2, z * 0.5], [0.1, 2.3, 0.1])
  j.block(0xe8b923, [0, 2.4, 0], [1.16, 0.22, 1.16])
  j.block(0xe8b923, [0, 0.45, -0.5], [0.95, 0.7, 0.05])
  j.block(dark, [0, 1.4, -0.4], [0.4, 0.5, 0.16])
  for (const [x, z, w, d] of [[-0.5, 0, 0.03, 0.9], [0.5, 0, 0.03, 0.9], [0, -0.5, 0.9, 0.03]])
    g.block(0xb5dbe0, [x, 1.5, z], [w, 1.4, d])
  return { solid: j.finish(), glass: g.finish() }
}
export function crates(): G {
  const j = new Joinery()
  for (const [x, y, z, s, a] of [[0, 0.5, 0, 1, 0.1], [1.1, 0.45, 0.2, 0.9, -0.2], [0.4, 1.4, 0.1, 0.8, 0.5], [-0.9, 0.35, 0.6, 0.7, 0.9]]) {
    j.block(wood2, [x, y, z], [s, s, s], yaw(a))
    j.block(wood, [x, y, z], [s + 0.04, 0.1, s + 0.04], yaw(a))
  }
  j.block(0x4f6b5a, [0.2, 0.9, 1.1], [2.4, 1.8, 0.06], pitch(-0.35))
  return j.finish()
}
/** Sieltor mit Kurbel am Hafen. */
export function sluice(): G {
  const j = new Joinery()
  for (const x of [-2, 2]) j.block(concrete, [x, 1.4, 0], [0.8, 2.8, 1.6])
  j.block(concrete, [0, 2.9, 0], [4.8, 0.4, 1.8])
  j.block(0x4f6b5a, [0, 1.3, 0], [3.2, 2.4, 0.2])
  j.round(steel, [2.6, 2, 0.9], 0.1, 0.5, 0.5, 8, pitch(Math.PI / 2))
  j.block(0xc7352b, [2.6, 2.5, 1], [0.1, 0.1, 0.2])
  return j.finish()
}
export function beacon(): G {
  const j = new Joinery()
  for (let i = 0; i < 3; i++) j.beam(steel, [Math.cos(i * 2.1) * 0.7, 0, Math.sin(i * 2.1) * 0.7], [0, 2.4, 0], 0.08)
  j.block(dark, [0, 2.5, 0], [0.5, 0.2, 0.5])
  j.block(dark, [0, 3.2, 0], [0.56, 0.1, 0.56])
  return j.finish()
}
export function console_(): G {
  const j = new Joinery()
  j.block(0x69707a, [0, 0.55, 0], [1.2, 1.1, 0.6])
  j.block(0x2c3440, [0, 1.18, 0.05], [1.1, 0.2, 0.5], pitch(0.4))
  j.block(0xc7352b, [-0.3, 1.32, 0.1], [0.12, 0.1, 0.12])
  j.block(0x52c27a, [0.05, 1.32, 0.1], [0.12, 0.1, 0.12])
  j.beam(steel, [0.4, 1.2, 0.05], [0.5, 1.6, 0.2], 0.06)
  return j.finish()
}
/** Kleines Fundstück-Zeichen, dreht sich über dem Boden. */
export function gem(color: number): G {
  const j = new Joinery()
  j.facet(color, [0, 0, 0], [0.22, 0.34, 0.22])
  return j.finish()
}
