import { Color, Vector3 } from 'three'
import { type Foliage, radial, tau } from './geometry'

// Low forks carry broad, staggered shelves of blossom above the first leaves.
export function apple({ simple, turn, tone, rand, twig, tuft }: Foliage) {
  const bark = new Color(0x754130)
  const bloom = tone(0xf18f95, 0xffc9bc)
  const fork = radial(turn, 0.21, 1.58)
  twig(new Vector3(), fork, 0.22, 0.145, bark, simple ? 4 : 7)
  const count = simple ? 3 : 6
  for (let i = 0; i < count; i++) {
    const angle = turn + i * 2.4
    const t = i / count
    const p = radial(angle, 1.22 - 0.54 * t, 2.32 + t * 1.62)
    const joint = radial(angle, 0.86, 1.82 + t)
    if (!simple) {
      twig(fork, joint, 0.12, 0.084, bark)
      if (i % 2 === 0)
        tuft(p.clone().add(new Vector3(0, -0.28, 0)), 0.85, 0.51, tone(0x738a44, 0x93a453), 5)
    }
    twig(simple ? fork : joint, p, 0.092, 0.05, bark, 3)
    const petals = bloom.clone().lerp(new Color(0xffefd7), t * 0.55)
    tuft(p, simple ? 1.33 : 1.04 + 0.1 * rand(), simple ? 0.98 : 0.74, petals, simple ? 5 : 7)
    if (!simple && i % 2 === 1) tuft(radial(angle + 0.5, 0.66, 0.32).add(p), 0.56, 0.45, petals, 5)
  }
  tuft(new Vector3(0, 3.8, 0), 1.2, 0.8, tone(0xffb7aa, 0xffded8), simple ? 5 : 7)
}

// Weeping boughs curve over a high shoulder, then taper to chartreuse tips.
export function willow({ simple, turn, tone, rand, band, twig, tuft }: Foliage) {
  const bark = new Color(0x72583d)
  const leaf = tone(0x42794c, 0x72974a)
  const tip = new Color(0xb9c955)
  const fork = radial(turn, 0.27, 2.1)
  twig(new Vector3(), fork, 0.36, 0.23, bark, simple ? 4 : 7)
  tuft(new Vector3(0, 4.52, 0), 1.93, 1.52, leaf, simple ? 5 : 8)
  const count = simple ? 5 : 11
  for (let i = 0; i < count; i++) {
    const angle = turn + (i * tau) / count
    const y = 4.45 + rand() * 0.72
    const r = 1.55 + 0.45 * rand()
    if (!simple) twig(fork, radial(angle, 1.52, y), 0.143, 0.08, bark)
    const ring = (radius: number, height: number, width: number) =>
      Array.from({ length: simple ? 4 : 6 }, (_, j) =>
        radial(angle + (j * tau) / (simple ? 4 : 6), width, height).add(radial(angle, radius, 0)),
      )
    const shade = leaf.clone().lerp(tip, rand() * 0.42)
    const shoulder = ring(r * 0.8, y, simple ? 1.24 : 0.93)
    const skirt = ring(r, 2.74 + rand() * 0.53, simple ? 0.94 : 0.65)
    const end = 0.56 + rand() * 1.45
    band(skirt, shoulder, shade)
    band(shoulder, [radial(angle, r * 0.42, y + 0.78)], shade.clone().lerp(tip, 0.19))
    band([radial(angle, r + 0.05, end)], skirt, shade.clone().lerp(tip, 0.47))
    if (!simple) {
      const fringe = ring(r + 0.53, y - 1.09, 0.37)
      band([radial(angle, r + 0.55, end + 0.34)], fringe, shade.clone().lerp(tip, 0.53))
      band(fringe, [radial(angle, r, y + 0.08)], shade)
    }
  }
}

export function lavender({ simple, turn, tone, rand, twig, tuft, band }: Foliage) {
  const leaf = tone(0x487057, 0x769469)
  const purple = tone(0x7757c1, 0x9961ba)
  tuft(new Vector3(0, 0.21, 0), 0.55, 0.21, leaf, 6)
  const count = simple ? 5 : 13
  for (let i = 0; i < count; i++) {
    const angle = turn + i * 2.4
    const r = Math.sqrt(i / count) * 0.51
    const stem = radial(angle, r, 0.55 + 0.2 * rand() - 0.35 * r)
    twig(radial(angle, r * 0.56, 0.14), stem, 0.023, 0.015, leaf, 3)
    const rim = Array.from({ length: simple ? 4 : 5 }, (_, j) =>
      radial((j * tau) / (simple ? 4 : 5), simple ? 0.115 : 0.087, 0.08).add(stem),
    )
    band([stem], rim, purple)
    band(
      rim,
      [radial(angle, r * 0.15, 0.28 + rand() * 0.08).add(stem)],
      purple.clone().lerp(new Color(0xeccaff), 0.18 + 0.25 * rand()),
    )
  }
}

export function lily({ simple, turn, tone, rand, band }: Foliage) {
  const leaf = tone(0x438456, 0x79a751)
  const count = simple ? 3 : 5
  for (let i = 0; i < count; i++) {
    const center = radial(turn + i * 2.4, i === 0 ? 0 : 0.58 + rand() * 0.06, 0.002 * i)
    const radius = i === 0 ? 0.32 : 0.18 + rand() * 0.07
    const n = simple ? 7 : 11
    // A deep notch and raised rim distinguish floating pads from river stones.
    const edge = Array.from({ length: n }, (_, j) =>
      radial(turn + i + (j * tau) / n, j ? radius : radius * 0.21, 0.024).add(center),
    )
    band([center], edge, leaf.clone().multiplyScalar(0.52))
    band(
      edge,
      [center.clone().setY(center.y + 0.011)],
      leaf.clone().multiplyScalar(0.84 + rand() * 0.36),
    )
  }
  const petals = Array.from({ length: 16 }, (_, j) =>
    radial(turn + (j * tau) / 16, j % 2 ? 0.19 : 0.108, j % 2 ? 0.158 : 0.078),
  )
  band([new Vector3(0, 0.01, 0)], petals, new Color(0xffa4ac))
  band(petals, [new Vector3(0, 0.059, 0)], new Color(0xfffae7))
  const pollen = Array.from({ length: 6 }, (_, j) => radial((j * tau) / 6, 0.074, 0.095))
  band([new Vector3(0, 0.04, 0)], pollen, new Color(0xe98821))
  band(pollen, [new Vector3(0, 0.144, 0)], new Color(0xffcf36))
}

export function outcrop({ simple, turn, tone, rand, band }: Foliage) {
  const stone = tone(0x707b82, 0x9b8c81)
  const lichen = tone(0x8caa58, 0xb6b75f)
  const n = simple ? 5 : 8
  for (const [offset, distance, r, h] of [
    [0, 0, 1.24, 1.58],
    [0.2, 1.27, 0.86, 0.86],
    [2.28, 1.16, 0.65, 0.65],
    [-1.42, 1.01, 0.62, 0.39],
  ]) {
    const p = radial(turn + offset, distance, 0)
    const level = (w: number, y: number) =>
      Array.from({ length: n }, (_, j) =>
        radial(
          turn + offset + (j * tau) / n,
          w * r * (0.89 + 0.21 * rand()),
          y < 0 ? y : y * (0.91 + 0.16 * rand()),
        ).add(p),
      )
    const base = level(1, -0.25)
    const shoulder = level(0.91, h * 0.67)
    const top = level(0.69, h * 0.89)
    band(base, shoulder, stone.clone().multiplyScalar(0.65))
    band(shoulder, top, stone)
    band(top, [p.clone().setY(h)], offset === 2.28 ? stone : lichen)
  }
}

export function logs({ simple, tone, rand, band }: Foliage) {
  const bark = tone(0x694331, 0x965839)
  const end = new Color(0xeabd7e)
  const n = simple ? 6 : 9
  for (const [z, y] of [
    [-0.31, 0.326],
    [0.31, 0.326],
    [0, 0.86],
  ]) {
    const ring = (x: number, r: number) =>
      Array.from(
        { length: n },
        (_, i) => new Vector3(x, y - r * Math.cos((i * tau) / n), z + r * Math.sin((i * tau) / n)),
      )
    const left = ring(-1.32 + 0.15 * rand(), 0.326),
      right = ring(1.16 + 0.18 * rand(), 0.326)
    band(left, right, bark)
    for (const cut of [left.reverse(), right]) {
      const x = cut[0].x
      const wood = ring(x, 0.266)
      if (cut === left) wood.reverse()
      band(cut, wood, bark)
      let inside = wood
      if (!simple) {
        const heart = ring(x, 0.17)
        if (cut === left) heart.reverse()
        band(wood, heart, end)
        inside = heart
      }
      band(inside, [new Vector3(x, y, z)], simple ? end : new Color(0xcf8e57))
    }
  }
}
