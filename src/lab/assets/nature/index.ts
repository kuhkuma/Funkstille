import { Color, Vector3 } from 'three'
import { foliage, radial, tau } from './geometry'
import { apple, willow, lavender, lily, outcrop, logs } from './cove'

export const plantKinds = [
  'pine',
  'birch',
  'oak',
  'shrub',
  'reed',
  'flower',
  'rock',
  'apple',
  'willow',
  'lavender',
  'lily',
  'outcrop',
  'logs',
] as const
export type PlantKind = (typeof plantKinds)[number]
export function isNatural(kind: string): kind is PlantKind {
  return plantKinds.some((name) => name === kind)
}

export function plant(kind: PlantKind, seed: number, simple = false) {
  const shape = foliage(seed, simple)
  const { rand, turn, warmth, tone, band, twig, tuft } = shape
  if (kind === 'pine') {
    const needle = tone(0x235955, 0x49805c)
    const wood = new Color(0x714939)
    twig(new Vector3(), new Vector3(0, 5.6, 0), 0.21, 0.06, wood, simple ? 4 : 7)
    if (!simple)
      for (let i = 0; i < 6; i++) {
        twig(
          new Vector3(0, 0.92 + i * 0.12, 0),
          radial(turn + i * 2.4, 0.93, 1.65 + i * 0.11),
          0.085,
          0.03,
          wood,
        )
      }
    // Long and short boughs alternate on each skirt. Their tips hang below the inner rim.
    const n = simple ? 8 : 16
    for (let i = 0; i < 5; i++) {
      const y = 1.53 + i * 0.88,
        r = (1.87 - 0.265 * i) * (0.94 + rand() * 0.1)
      const phase = turn + i * 2.4
      const color = needle.clone().lerp(new Color(0x9ab963), i * 0.064)
      const edge = Array.from({ length: n }, (_, j) =>
        radial(
          phase + (j * tau) / n,
          r * (j % 2 ? 0.74 : 1),
          y + (j % 2 ? 0.04 : -0.26) + rand() * 0.18,
        ),
      )
      const tip = [new Vector3(0.07, y + (i === 4 ? 1.8 : 2.28), -0.06)]
      band([new Vector3(0, y + 0.04, 0)], edge, color.clone().multiplyScalar(0.53))
      if (simple) band(edge, tip, color)
      else {
        const inner = Array.from({ length: n }, (_, j) =>
          radial(phase + (j * tau) / n, r * (j % 2 ? 0.54 : 0.64), y + 0.65),
        )
        band(edge, inner, color)
        band(inner, tip, color.clone().multiplyScalar(0.88))
      }
    }
  } else if (kind === 'oak' || kind === 'birch') {
    const birch = kind === 'birch'
    const bark = new Color(birch ? 0xe5ddd0 : 0x73503e)
    const leaf = birch ? tone(0x7ead4e, 0xb6bd49) : tone(0x427e49, 0x88a842)
    const radius = birch ? 0.135 : 0.26
    twig(new Vector3(), new Vector3(0, 5.1, 0), radius, 0.055, bark, simple ? 4 : 7)
    if (!simple && birch) {
      for (let i = 0; i < 12; i++) {
        const angle = turn + i * 2.4,
          y = 0.15 + i * 0.26
        const reach = radius - ((radius - 0.055) * y) / 5.1
        // Embedded dark knots break up the pale paper bark.
        twig(
          radial(angle, 0.04, y),
          radial(angle, reach + 0.013, y + 0.04),
          0.079,
          0.042,
          new Color(0x554841),
          3,
        )
      }
    }
    const count = simple ? 3 : 7
    for (let i = 0; i < count; i++) {
      const t = i / count
      const p = radial(
        turn + i * 2.4,
        (birch ? 0.88 : 1.16) - t * 0.41,
        (birch ? 3.55 : 3.26) + t * 2.14,
      )
      const size = (simple ? 1.16 : 1) * (0.92 + rand() * 0.14) * (1 - t * 0.1)
      twig(new Vector3(0, p.y - 1.6, 0), p, radius * 0.56, 0.045, bark, 3)
      tuft(
        p,
        (birch ? 0.86 : 1.11) * size,
        (birch ? 1.38 : 1.12) * size,
        leaf.clone().multiplyScalar(0.8 + 0.34 * t),
        simple ? 5 : 7,
      )
    }
    tuft(
      new Vector3(0, birch ? 5.59 : 5.21, 0),
      birch ? 0.9 : 1.22,
      birch ? 1.32 : 1.09,
      leaf,
      simple ? 6 : 8,
    )
  } else if (kind === 'shrub') {
    const leaf = tone(0x427957, 0x94a642)
    tuft(new Vector3(0, 0.48, 0), 0.63, 0.48, leaf, 6)
    for (let i = 0; i < 3; i++) tuft(radial(turn + (i * tau) / 3, 0.46, 0.29), 0.39, 0.29, leaf, 5)
  } else if (kind === 'rock') {
    tuft(new Vector3(0, 0.14, 0), 0.72, 0.38, tone(0x768287, 0xb3a38b), 6)
  } else if (kind === 'reed' || kind === 'flower') {
    const reeds = kind === 'reed'
    const leaf = tone(0x608644, 0xa9ad4b)
    const petals = new Color([0xffce42, 0xfffcdd, 0xf68972, 0xaa99ec][Math.floor(warmth * 4)])
    const count = simple ? 5 : 11
    for (let i = 0; i < count; i++) {
      const angle = turn + 2.4 * i
      const foot = radial(angle, Math.sqrt(i / count) * 0.37, 0)
      const tip = radial(
        angle,
        0.12 + (i % 2) * 0.079,
        (0.68 + rand() * 0.36) * (reeds ? 1 : 0.41),
      ).add(foot)
      const spike = Array.from({ length: 3 }, (_, j) =>
        radial(angle + (j * tau) / 3, 0.063, 0).add(foot),
      )
      if (i % 3 === 0 && reeds) {
        twig(foot, tip, 0.021, 0.014, leaf, 3)
        twig(tip, tip.clone().add(new Vector3(0, 0.18, 0)), 0.041, 0.035, new Color(0x865635), 4)
      } else if (!reeds && i % 2 === 0) {
        twig(foot, tip, 0.02, 0.012, leaf, 3)
        const rim = Array.from({ length: 10 }, (_, j) =>
          radial((j * tau) / 10, j % 2 ? 0.064 : 0.106, 0.028).add(tip),
        )
        band([tip], rim, petals)
        band(rim, [tip.clone().add(new Vector3(0, 0.072, 0))], petals)
      } else band(spike, [tip], leaf)
    }
  } else ({ apple, willow, lavender, lily, outcrop, logs })[kind](shape)
  return shape.finish()
}
