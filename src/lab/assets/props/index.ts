import type { Model } from '../../core/contracts'
import { Joinery, pitch, yaw } from './joinery'

const fir = 0x875338,
  oak = 0xb47646,
  birch = 0xd49d62,
  walnut = 0x56372d
const teal = 0x27615d,
  iron = 0x263e43,
  brass = 0xe6a953,
  ivory = 0xffedc2
const zinc = 0x678884,
  slate = 0x686967,
  granite = 0xa69b88,
  limestone = 0xdac6a4
const boards = [0xb67e54, 0xc38958, 0xb87c49, 0xc38d63, 0xc58a55]
const sides = [-1, 1]

function bridge(j: Joinery) {
  // Keep the entire mid-channel free for the boat route. Only the railings arch.
  j.block(walnut, [0, -0.135, 0], [3.96, 0.09, 14])
  for (let i = 0; i < 56; i++) {
    j.block(boards[(i * 3) % 5], [0, -0.045, (i - 27.5) * 0.25], [4, 0.09, 0.241])
  }
  const height = (z: number) => 1.38 - 0.49 * (z / 6.8) ** 2
  for (const sign of sides) {
    const x = sign * 1.86
    j.block(fir, [x, 0.07, 0], [0.25, 0.14, 13.95])
    j.block(teal, [sign * 1.988, -0.062, 0], [0.07, 0.2, 13.96])
    for (const z of [-5.45, 5.45]) {
      j.round(slate, [x, -0.74, z], 1.22, 0.42, 0.3)
      j.round(granite, [x, -0.24, z], 0.16, 0.33, 0.36)
    }
    for (let i = 0; i <= 8; i++) {
      const z = (i - 4) * 1.7
      const rail = height(z)
      j.block(fir, [x, rail / 2, z], [0.2, rail, 0.2])
      j.block(iron, [x, 0.22, z], [0.22, 0.12, 0.22])
      j.block(brass, [x, rail - 0.125, z], [0.212, 0.055, 0.212])
      j.block(teal, [x, rail + 0.055, z], [0.28, 0.11, 0.28])
      j.round(brass, [x, rail + 0.17, z], 0.12, 0.19, 0.037, 4, yaw(Math.PI / 4))
      if (i === 8) break
      const end = z + 1.7
      const next = height(end)
      j.beam(teal, [x, 0.32, z], [x, 0.32, end], 0.095)
      j.beam(teal, [x, rail - 0.05, z], [x, next - 0.05, end], 0.16, 0.12)
      j.beam(birch, [x, rail + 0.024, z], [x, next + 0.024, end], 0.17, 0.04)
      j.beam(oak, [x + 0.041, 0.32, z], [x + 0.041, next - 0.08, end], 0.08)
      j.beam(oak, [x - 0.041, rail - 0.08, z], [x - 0.041, 0.32, end], 0.08)
    }
  }
}

function bench(j: Joinery) {
  for (const x of [-0.7, 0.7]) {
    for (const z of [-0.195, 0.19]) {
      j.block(iron, [x, 0.2, z], [0.078, 0.4, 0.075])
      j.block(teal, [x, 0.025, z], [0.144, 0.05, 0.12])
    }
    j.block(teal, [x, 0.39, 0], [0.102, 0.07, 0.53])
    j.beam(iron, [x, 0.36, -0.21], [x, 0.982, -0.365], 0.062)
    j.block(iron, [x, 0.531, 0.166], [0.055, 0.25, 0.055])
    j.block(teal, [x, 0.66, -0.023], [0.082, 0.055, 0.49])
  }
  for (let i = 0; i < 3; i++) {
    j.block(boards[i], [0, 0.46, (i - 1) * 0.168], [1.84, 0.07, 0.157])
    j.block(
      boards[i + 2],
      [0, 0.619 + 0.155 * i, -0.229 - 0.039 * i],
      [1.84, 0.136, 0.06],
      pitch(-0.245),
    )
  }
}

function lamp(j: Joinery) {
  j.round(slate, [0, 0.09, 0], 0.18, 0.285, 0.246)
  j.round(iron, [0, 0.29, 0], 0.22, 0.185, 0.15)
  j.round(teal, [0, 0.52, 0], 0.25, 0.15, 0.083)
  j.round(iron, [0, 1.67, 0], 2.08, 0.078, 0.057)
  j.round(brass, [0, 0.65, 0], 0.067, 0.105)
  j.round(brass, [0, 2.52, 0], 0.067, 0.092)
  j.round(teal, [0, 2.72, 0], 0.16, 0.073, 0.245)
  j.round(iron, [0, 2.82, 0], 0.058, 0.267)
  const glazing = new Joinery()
  glazing.round(ivory, [0, 3.1, 0], 0.5, 0.2, 0.267, 6)
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3
    const x = Math.sin(angle),
      z = Math.cos(angle)
    j.beam(iron, [x * 0.2, 2.83, z * 0.2], [x * 0.267, 3.36, z * 0.267], 0.035)
  }
  j.round(iron, [0, 3.38, 0], 0.06, 0.36)
  j.round(teal, [0, 3.52, 0], 0.22, 0.36, 0.069)
  j.facet(brass, [0, 3.68, 0], [0.087, 0.125, 0.087])
  return glazing.finish()
}

function fountain(j: Joinery) {
  const water = 0x49b6bd
  j.round(slate, [0, 0.07, 0], 0.14, 1.65, 1.63, 16)
  j.round(granite, [0, 0.24, 0], 0.22, 1.57, 1.54, 16)
  j.round(slate, [0, 0.403, 0], 0.11, 1.598, 1.598, 16, yaw(Math.PI / 16))
  j.round(water, [0, 0.46, 0], 0.026, 1.395, 1.395, 24)
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8
    const x = Math.sin(angle),
      z = Math.cos(angle)
    j.block(
      [limestone, 0xd1bb99, 0xe5d1b3][i % 3],
      [1.48 * x, 0.41, 1.48 * z],
      [0.527, 0.215, 0.266],
      yaw(angle),
    )
  }
  j.round(slate, [0, 0.46, 0], 0.1, 0.52, 0.52)
  j.round(granite, [0, 0.91, 0], 0.8, 0.426, 0.214)
  j.round(limestone, [0, 1.31, 0], 0.12, 0.32)
  j.round(zinc, [0, 1.49, 0], 0.26, 0.25, 0.78, 12)
  j.round(teal, [0, 1.645, 0], 0.05, 0.785, 0.785, 12)
  j.round(water, [0, 1.69, 0], 0.04, 0.71, 0.71, 12)
  j.round(brass, [0, 1.79, 0], 0.16, 0.18, 0.12)
  // Four little streams fall from the verdigris bowl.
  for (let i = 0; i < 4; i++) {
    const x = Math.sin((i * Math.PI) / 2),
      z = Math.cos((i * Math.PI) / 2)
    j.beam(water, [0.68 * x, 1.7, 0.68 * z], [0.86 * x, 1.68, 0.86 * z], 0.07)
    j.beam(water, [0.86 * x, 1.68, 0.86 * z], [0.97 * x, 1.47, 0.97 * z], 0.07)
    j.beam(water, [0.97 * x, 1.47, 0.97 * z], [1.03 * x, 0.47, 1.03 * z], 0.07)
    j.facet(0xa6e8df, [x * 1.03, 0.489, z * 1.03], [0.15, 0.07, 0.15])
  }
  // A copper gull crowns the basin.
  j.facet(brass, [0, 2, 0], [0.18, 0.21, 0.45])
  j.facet(brass, [0, 2.14, 0.28], [0.15, 0.15, 0.17])
  j.facet(oak, [0, 2.133, 0.432], [0.075, 0.066, 0.136])
  for (const sign of sides) {
    j.beam(brass, [0, 2, 0], [0.44 * sign, 2.285, -0.058], 0.139, 0.208)
    j.beam(brass, [0.44 * sign, 2.285, -0.058], [0.69 * sign, 2.34, -0.228], 0.087, 0.112)
  }
}

function fence(j: Joinery) {
  for (const y of [0.29, 0.702]) {
    j.block(oak, [0, y, 0], [3, 0.108, 0.073])
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) / 3
    const outer = i === 0 || i === 8
    const w = outer ? 0.156 : 0.124,
      h = outer ? 0.986 : 0.862
    const tint = [0xd5a36d, birch, 0xc68a54][i % 3]
    j.block(tint, [x, h / 2, 0.081], [w, h, 0.097])
    j.round(tint, [x, h + 0.044, 0.081], 0.088, w * 0.71, 0.016, 4, yaw(Math.PI / 4))
  }
}

function dock(j: Joinery) {
  for (const x of [-1.288, 1.288]) {
    j.block(walnut, [x, -0.185, 1.5], [0.23, 0.2, 3])
    for (const z of [0.2, 2.788]) {
      j.round(fir, [x, -0.542, z], 1.9, 0.127, 0.146)
      j.round(birch, [x, 0.42, z], 0.05, 0.145)
      j.round(iron, [x, 0.278, z], 0.077, 0.155)
      for (let i = 0; i < 3; i++) {
        j.round(0xcbac7b, [x, 0.086 + 0.034 * i, z], 0.03, 0.153)
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    j.block(boards[(i * 2) % 5], [0, -0.049, (i + 0.5) * 0.25], [3, 0.098, 0.242])
  }
  // Rungs facing the moorings
  for (let r = 0; r < 3; r++) j.block(iron, [0, -0.203 - 0.31 * r, 3.054], [0.54, 0.04, 0.055])
  for (const x of [-0.26, 0.26]) {
    j.block(zinc, [x, -0.273, 3.046], [0.059, 1.21, 0.06])
    j.block(zinc, [x, 0.312, 2.87], [0.059, 0.058, 0.355])
    j.block(zinc, [x, 0.155, 2.7], [0.059, 0.32, 0.058])
  }
}

function barrel(j: Joinery) {
  const barrelOak = 0x9d6138
  j.round(barrelOak, [0, 0.236, 0], 0.472, 0.304, 0.392, 12)
  j.round(barrelOak, [0, 0.708, 0], 0.472, 0.392, 0.304, 12)
  j.round(iron, [0, 0.062, 0], 0.065, 0.317, 0.329, 12)
  j.round(iron, [0, 0.472, 0], 0.069, 0.397, 0.397, 12)
  j.round(iron, [0, 0.884, 0], 0.065, 0.329, 0.317, 12)
  j.round(birch, [0, 0.949, 0], 0.01, 0.28, 0.28, 12)
  j.round(walnut, [0.147, 0.96, 0.08], 0.013, 0.044)
}

function sign(j: Joinery) {
  j.block(fir, [0, 1.037, 0], [0.132, 2.074, 0.146])
  j.block(iron, [0, 0.124, 0], [0.16, 0.248, 0.18])
  j.round(brass, [0, 2.144, 0], 0.166, 0.149, 0.023, 4, yaw(Math.PI / 4))
  for (const sign of sides) {
    const y = 1.57 + 0.181 * sign
    j.block(sign === 1 ? teal : oak, [sign * 0.065, y, 0.134], [1.18, 0.282, 0.127])
    for (const slope of sides) {
      j.beam(ivory, [sign * 0.38, y + slope * 0.085, 0.201], [sign * 0.495, y, 0.201], 0.04)
      j.block(brass, [sign * 0.03, y + slope * 0.063, 0.201], [0.039, 0.042, 0.016])
    }
    j.block(ivory, [sign * 0.32, y, 0.201], [0.336, 0.04, 0.015])
  }
}

const red = 0xc33f31,
  leaf = 0x80a445,
  pear = 0xf7b733
function produce(j: Joinery, x: number, y: number, z: number, fruit: number) {
  j.block(fir, [x, y + 0.048, z], [0.62, 0.096, 0.61])
  for (const sign of sides) {
    j.block(oak, [x + 0.282 * sign, y + 0.135, z], [0.054, 0.133, 0.609])
    j.block(birch, [x, y + 0.135, z + 0.273 * sign], [0.516, 0.134, 0.061])
  }
  for (let i = 0; i < 9; i++) {
    j.facet(
      fruit,
      [x + ((i % 3) - 1) * 0.164, y + 0.18, z + (Math.floor(i / 3) - 1) * 0.159],
      [0.102, 0.115, 0.096],
    )
  }
  for (const sign of sides) {
    j.facet(fruit, [x + sign * 0.086, y + 0.28, z + 0.074], [0.101, 0.11, 0.095])
    j.facet(leaf, [x + sign * 0.128, y + 0.37, z + 0.075], [0.07, 0.04, 0.04])
  }
}

function market(j: Joinery) {
  for (const x of [-1.274, 1.274]) {
    for (const sign of sides) {
      const z = 0.759 * sign
      j.block(fir, [x, 1.136, z], [0.11, 2.272, 0.11])
      j.block(teal, [x, 0.139, z], [0.139, 0.278, 0.139])
      j.beam(oak, [x, 1.822, z], [x, 2.25, z * 0.58], 0.079)
    }
    j.block(oak, [x, 2.218, 0], [0.116, 0.114, 1.786])
    j.block(birch, [x, 2.385, 0], [0.122, 0.346, 0.134])
  }
  j.block(fir, [0, 2.539, 0], [2.852, 0.144, 0.134])
  // Striped pitched canopy with a scalloped valance on each side.
  for (let i = 0; i < 11; i++) {
    const stripe = i % 2 === 0 ? red : ivory
    const x = (i - 5) * 0.27
    for (const sign of sides) {
      j.beam(stripe, [x, 2.63, 0], [x, 2.208, sign * 0.969], 0.27, 0.048)
      j.block(stripe, [x, 2.145, sign * 0.965], [0.27, 0.139, 0.046])
      j.round(stripe, [x, 2.088, sign * 0.965], 0.048, 0.136, 0.136, 8, pitch(Math.PI / 2))
    }
  }
  j.block(walnut, [0, 0.443, 0.431], [2.423, 0.886, 0.617])
  for (let i = 0; i < 12; i++) {
    j.block(boards[i % 5], [(i - 5.5) * 0.199, 0.46, 0.753], [0.19, 0.836, 0.047])
  }
  j.block(teal, [0, 0.119, 0.786], [2.41, 0.138, 0.059])
  j.block(birch, [0, 0.893, 0.431], [2.423, 0.071, 0.746])
  for (let i = 0; i < 3; i++) produce(j, (i - 1) * 0.737, 0.928, 0.446, [red, leaf, pear][i])
}

function cart(j: Joinery) {
  j.block(iron, [0, 0.448, 0], [1.663, 0.097, 0.097])
  for (const sign of sides) {
    const x = 0.733 * sign
    // Twelve sections to the iron rim, with the hub carried by wooden spokes.
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        b = a + Math.PI / 6
      const y = 0.446 + 0.413 * Math.cos(a),
        z = 0.413 * Math.sin(a)
      j.beam(iron, [x, y, z], [x, 0.446 + 0.413 * Math.cos(b), 0.413 * Math.sin(b)], 0.102, 0.066)
      j.beam(oak, [x, 0.446, 0], [x, y, z], 0.039)
    }
    j.block(brass, [x * 1.126, 0.446, 0], [0.084, 0.146, 0.146])
    j.beam(fir, [sign * 0.401, 0.514, -0.691], [sign * 0.401, 0.15, 1.58], 0.078)
    j.block(fir, [sign * 0.401, 0.076, 1.454], [0.076, 0.152, 0.1])
    for (let i = 0; i < 3; i++) {
      j.block(boards[i], [sign * 0.559, 0.69 + 0.13 * i, 0], [0.068, 0.112, 1.447])
      j.block(boards[4 - i], [0, 0.69 + 0.13 * i, sign * 0.701], [1.053, 0.112, 0.056])
    }
    for (const z of [-0.655, 0.655]) {
      j.block(teal, [sign * 0.615, 0.784, z], [0.079, 0.484, 0.087])
    }
  }
  j.block(walnut, [0, 0.561, 0], [1.173, 0.13, 1.459])
  for (const z of [-0.341, 0.341]) {
    j.facet(0xd89336, [0, 0.906, z], [0.501, 0.358, 0.395])
    j.facet(leaf, [0, 1.201, z], [0.104, 0.088, 0.09])
  }
}

const makers = { bridge, bench, lamp, fountain, fence, dock, barrel, sign, market, cart }
export type PropKind = keyof typeof makers

export function prop(kind: PropKind): Model {
  const j = new Joinery()
  const glass = makers[kind](j)
  return glass ? { solid: j.finish(), glass } : { solid: j.finish() }
}
