import type { BufferGeometry } from 'three'
import { Mesh, pitch, random, yaw } from '../gfx/mesh'

// Küstenbewuchs: vom Westwind gebeugte Kiefern, knorrige Eichen, fahle Birken.
export const FLORA = ['pine', 'birch', 'oak', 'apple', 'willow', 'shrub', 'reed', 'flower', 'lavender', 'rock', 'outcrop', 'logs'] as const
export type FloraKind = (typeof FLORA)[number]
export const isFlora = (k: string): k is FloraKind => (FLORA as readonly string[]).includes(k)
/** Bäume neigen sich alle in dieselbe Richtung und werden deshalb nicht frei gedreht. */
export const leans = (k: string) => k === 'pine' || k === 'birch' || k === 'oak' || k === 'willow' || k === 'apple'

const BARK = 0x2a2420,
  NEEDLE = [0x1b3a2e, 0x21453a, 0x17302a],
  LEAF = [0x2a4a34, 0x24402f, 0x33543a],
  PALE = 0xb9b7a8

export function flora(kind: FloraKind): BufferGeometry {
  const j = new Mesh(0.1, kind.length * 31)
  const rng = random(kind.length * 977 + kind.charCodeAt(0))
  switch (kind) {
    case 'pine': {
      // Windflüchter: Stamm in drei Knicken nach Osten, flache Schirme im Lee.
      const pts: [number, number, number][] = [[0, 0, 0], [0.25, 2.6, 0], [1.0, 5, 0.1], [2.2, 6.9, 0.2]]
      for (let i = 1; i < pts.length; i++) j.beam(BARK, pts[i - 1], pts[i], 0.42 - i * 0.08)
      j.beam(BARK, pts[2], [2.6, 5.6, -0.9], 0.14)
      j.beam(BARK, pts[1], [-0.5, 3.6, 0.5], 0.1)
      for (const [x, y, z, r] of [[2.7, 7.3, 0.2, 2.1], [1.4, 6.6, -0.5, 1.5], [3.6, 6.3, -0.8, 1.5], [3.9, 7.1, 0.8, 1.3], [2.9, 5.5, -1.1, 1.0]])
        j.facet(NEEDLE[Math.floor(rng() * 3)], [x, y, z], [r, r * 0.34, r * 0.8], yaw(rng()))
      break
    }
    case 'oak': {
      j.round(BARK, [0, 1.5, 0], 3, 0.48, 0.34, 6)
      j.beam(BARK, [0, 2.6, 0], [1.5, 4.6, 0.3], 0.26)
      j.beam(BARK, [0, 2.4, 0], [-1.2, 4.3, -0.5], 0.24)
      j.beam(BARK, [0, 2.8, 0], [0.2, 5, 1.1], 0.2)
      for (const [x, y, z, r] of [[0.3, 5.6, 0.1, 2.2], [1.9, 5, 0.4, 1.6], [-1.6, 4.8, -0.6, 1.6], [0.3, 5, 1.6, 1.4], [0.9, 6.4, -0.6, 1.4]])
        j.facet(LEAF[Math.floor(rng() * 3)], [x, y, z], [r, r * 0.72, r], yaw(rng()))
      break
    }
    case 'birch': {
      j.beam(PALE, [0, 0, 0], [0.3, 3, 0], 0.2)
      j.beam(PALE, [0.3, 3, 0], [0.9, 6.2, 0.1], 0.14)
      for (const y of [0.9, 1.9, 3.3, 4.4]) j.block(0x23211f, [0.1 + y * 0.12, y, 0.08], [0.16, 0.08, 0.1])
      j.beam(PALE, [0.5, 3.8, 0], [-0.4, 5, 0.4], 0.07)
      for (const [x, y, z, r] of [[1.0, 6.3, 0.1, 1.2], [0.3, 5.3, 0.5, 0.9], [1.5, 5.4, -0.4, 0.9]]) j.facet(0x3e5a3a, [x, y, z], [r, r * 0.9, r * 0.8], yaw(rng()))
      break
    }
    case 'apple': {
      j.beam(BARK, [0, 0, 0], [0.3, 1.7, 0], 0.28)
      j.beam(BARK, [0.3, 1.7, 0], [1.1, 2.6, 0.3], 0.16)
      j.beam(BARK, [0.3, 1.7, 0], [-0.5, 2.7, -0.3], 0.16)
      for (const [x, y, z, r] of [[0.4, 3.2, 0, 1.5], [1.4, 2.9, 0.4, 1.0], [-0.7, 3, -0.4, 1.0]]) j.facet(LEAF[2], [x, y, z], [r, r * 0.7, r], yaw(rng()))
      break
    }
    case 'willow': {
      j.round(BARK, [0, 1.4, 0], 2.8, 0.6, 0.45, 6)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9,
          r = 2.3
        j.beam(BARK, [0, 2.7, 0], [Math.cos(a) * r * 0.6, 4.2, Math.sin(a) * r * 0.6], 0.14)
        j.facet(0x35503a, [Math.cos(a) * r, 2.7, Math.sin(a) * r], [0.9, 2.1, 0.9], yaw(a))
      }
      j.facet(0x2f4a36, [0, 4.6, 0], [2.3, 1, 2.3])
      break
    }
    case 'shrub':
      for (const [x, y, z, r] of [[0, 0.5, 0, 0.8], [0.6, 0.4, 0.3, 0.6], [-0.5, 0.35, -0.3, 0.55]]) j.facet(LEAF[Math.floor(rng() * 3)], [x, y, z], [r, r * 0.75, r], yaw(rng()))
      break
    case 'reed':
      for (let i = 0; i < 9; i++) {
        const x = (rng() - 0.5) * 0.9,
          z = (rng() - 0.5) * 0.9,
          h = 0.9 + rng() * 0.9
        j.beam(i % 3 ? 0x5d6a45 : 0x7a7350, [x, 0, z], [x + 0.25 + rng() * 0.2, h, z], 0.05)
        if (i % 3 === 0) j.block(0x3a2d24, [x + 0.3, h, z], [0.07, 0.26, 0.07])
      }
      break
    case 'flower':
    case 'lavender':
      for (let i = 0; i < 7; i++) {
        const x = (rng() - 0.5) * 1.1,
          z = (rng() - 0.5) * 1.1
        j.beam(0x3a4f38, [x, 0, z], [x + 0.08, 0.34, z], 0.04)
        j.facet(kind === 'lavender' ? 0x6a4a78 : i % 2 ? 0x9a8f6a : 0x8a5a6a, [x + 0.08, 0.4, z], [0.09, 0.09, 0.09])
      }
      break
    case 'rock':
      j.facet(0x4f4f4c, [0, 0.25, 0], [0.6, 0.42, 0.5], yaw(0.4))
      j.facet(0x454846, [0.4, 0.14, 0.3], [0.3, 0.22, 0.3])
      break
    case 'outcrop':
      j.facet(0x4a4c4a, [0, 0.4, 0], [1, 0.7, 0.8], yaw(0.7))
      j.facet(0x555650, [0.7, 0.3, 0.4], [0.6, 0.5, 0.5], yaw(1.9))
      j.facet(0x3f4442, [-0.6, 0.2, -0.3], [0.5, 0.36, 0.5])
      break
    case 'logs':
      for (const [x, y] of [[-0.4, 0.26], [0.4, 0.26], [0, 0.72]]) {
        j.round(0x3a2d24, [x, y, 0], 2.6, 0.26, 0.26, 7, pitch(Math.PI / 2))
        j.round(0x8a7350, [x, y, 1.31], 0.02, 0.2, 0.2, 7, pitch(Math.PI / 2))
      }
      break
  }
  return j.finish({ ground: kind === 'pine' || kind === 'oak' || kind === 'birch' ? 4 : 0, floor: 0.6 })
}
