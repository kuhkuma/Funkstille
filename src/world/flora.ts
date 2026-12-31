import { Mesh, pitch, random, yaw, type Parts } from '../gfx/mesh'

// Küstenbewuchs: vom Westwind gebeugte Kiefern, knorrige Eichen, fahle Birken.
export const FLORA = ['pine', 'birch', 'oak', 'apple', 'willow', 'shrub', 'reed', 'flower', 'lavender', 'rock', 'outcrop', 'logs'] as const
export type FloraKind = (typeof FLORA)[number]
export const isFlora = (k: string): k is FloraKind => (FLORA as readonly string[]).includes(k)
/** Bäume neigen sich alle in dieselbe Richtung und werden deshalb nicht frei gedreht. */
export const leans = (_k: string) => false

const BARK = 0x4a3a30,
  NEEDLE = [0x21453a, 0x285040, 0x1d3a32],
  LEAF = [0x2f5a38, 0x284c32, 0x3a6a3e, 0x4a6a34],
  PALE = 0xb9b7a8

export function flora(kind: FloraKind): Parts {
  const j = new Mesh(0.1, kind.length * 31)
  const rng = random(kind.length * 977 + kind.charCodeAt(0))
  const crown = (list: number[][], colors: number[], squash = 0.8) => {
    j.on('leaf')
    for (const [x, y, z, r] of list) j.ball(colors[Math.floor(rng() * colors.length)], [x, y, z], [r, r * squash, r], yaw(rng() * 3))
  }
  switch (kind) {
    case 'pine': {
      // Hohe Kiefer: gerader Stamm, gestufte Nadelkegel.
      j.on('bark').round(BARK, [0, 2.2, 0], 4.4, 0.26, 0.16, 7)
      j.on('leaf')
      for (const [y, r, h] of [[3.2, 2.1, 2.6], [4.9, 1.65, 2.4], [6.4, 1.2, 2.2], [7.7, 0.7, 1.9]]) j.round(NEEDLE[Math.floor(rng() * 3)], [0, y, 0], h, r, 0.05, 9)
      break
    }
    case 'oak': {
      // Ausladender Ahorn, wie er in jedem Vorgarten steht.
      j.on('bark').round(BARK, [0, 1.5, 0], 3, 0.42, 0.3, 8)
      j.tube(BARK, [0, 2.6, 0], [1.5, 4.4, 0.3], 0.2, 0.1, 6)
      j.tube(BARK, [0, 2.4, 0], [-1.3, 4.2, -0.5], 0.2, 0.1, 6)
      j.tube(BARK, [0, 2.8, 0], [0.2, 4.8, 1.1], 0.16, 0.08, 6)
      crown([[0.2, 5.6, 0.1, 2.3], [1.9, 5, 0.4, 1.7], [-1.7, 4.9, -0.6, 1.7], [0.3, 5, 1.7, 1.5], [0.6, 6.6, -0.6, 1.5], [-0.6, 5.2, -1.6, 1.4]], LEAF)
      break
    }
    case 'birch': {
      j.on('bark').tube(PALE, [0, 0, 0], [0.2, 3, 0], 0.16, 0.12, 7)
      j.tube(PALE, [0.2, 3, 0], [0.5, 6, 0.1], 0.12, 0.06, 7)
      j.on('plain')
      for (const y of [0.9, 1.9, 3.3, 4.4]) j.block(0x23211f, [0.08 + y * 0.07, y, 0.1], [0.14, 0.07, 0.08])
      crown([[0.6, 6.2, 0.1, 1.3], [0, 5.2, 0.5, 1.0], [1.1, 5.2, -0.4, 1.0], [0.3, 4.4, -0.5, 0.8]], [0x4a6a3a, 0x58783e, 0x3e5a34], 0.95)
      break
    }
    case 'apple': {
      j.on('bark').tube(BARK, [0, 0, 0], [0.2, 1.7, 0], 0.22, 0.16, 7)
      crown([[0.3, 3, 0, 1.5], [1.2, 2.7, 0.4, 1.0], [-0.7, 2.8, -0.4, 1.0]], [0x2c5236, 0x36603c])
      j.on('plain')
      for (let i = 0; i < 7; i++) j.ball(0xa03a2e, [0.3 + Math.cos(i * 2.2) * 1.3, 2.8 + Math.sin(i * 3.1) * 0.7, Math.sin(i * 2.2) * 1.2], [0.08, 0.08, 0.08])
      break
    }
    case 'willow': {
      j.on('bark').round(BARK, [0, 1.4, 0], 2.8, 0.55, 0.4, 8)
      j.on('leaf')
      for (let i = 0; i < 8; i++) {
        const a = i * 0.8
        j.ball(0x35583a, [Math.cos(a) * 2.2, 2.6, Math.sin(a) * 2.2], [0.9, 2.1, 0.9], yaw(a))
      }
      j.ball(0x2f4a36, [0, 4.6, 0], [2.4, 1.1, 2.4])
      break
    }
    case 'shrub':
      crown([[0, 0.5, 0, 0.8], [0.6, 0.4, 0.3, 0.6], [-0.5, 0.35, -0.3, 0.55]], LEAF, 0.75)
      break
    case 'reed':
      for (let i = 0; i < 9; i++) {
        const x = (rng() - 0.5) * 0.9,
          z = (rng() - 0.5) * 0.9,
          h = 0.9 + rng() * 0.9
        j.beam(i % 3 ? 0x6a7a4a : 0x8a8258, [x, 0, z], [x + 0.25 + rng() * 0.2, h, z], 0.05)
        if (i % 3 === 0) j.block(0x3a2d24, [x + 0.3, h, z], [0.07, 0.26, 0.07])
      }
      break
    case 'flower':
    case 'lavender':
      for (let i = 0; i < 7; i++) {
        const x = (rng() - 0.5) * 1.1,
          z = (rng() - 0.5) * 1.1
        j.beam(0x3a5a38, [x, 0, z], [x + 0.08, 0.34, z], 0.04)
        j.ball(kind === 'lavender' ? 0x8a5a98 : i % 2 ? 0xd8c070 : 0xc86a7a, [x + 0.08, 0.4, z], [0.09, 0.09, 0.09])
      }
      break
    case 'rock':
      j.on('concrete').facet(0x6a6a66, [0, 0.25, 0], [0.6, 0.42, 0.5], yaw(0.4))
      j.facet(0x5a5d5a, [0.4, 0.14, 0.3], [0.3, 0.22, 0.3])
      break
    case 'outcrop':
      j.on('concrete').facet(0x62645f, [0, 0.4, 0], [1, 0.7, 0.8], yaw(0.7))
      j.facet(0x6f706a, [0.7, 0.3, 0.4], [0.6, 0.5, 0.5], yaw(1.9))
      j.facet(0x555a57, [-0.6, 0.2, -0.3], [0.5, 0.36, 0.5])
      break
    case 'logs':
      j.on('bark')
      for (const [x, y] of [[-0.4, 0.26], [0.4, 0.26], [0, 0.72]]) j.round(0x4a3a2e, [x, y, 0], 2.6, 0.26, 0.26, 8, pitch(Math.PI / 2))
      break
  }
  return j.parts({ ground: kind === 'pine' || kind === 'oak' || kind === 'birch' ? 5 : 0, floor: 0.7 })
}
