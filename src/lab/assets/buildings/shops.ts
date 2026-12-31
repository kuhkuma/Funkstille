import { random, type Kind } from '../../core/contracts'
import type { Detail } from './details'

const ivory = 0xffefcd,
  pine = 0x254942,
  ink = 0x303841,
  brass = 0xe7a342
const cedar = 0x84543c,
  berry = 0xb33430,
  leaf = 0x508141,
  blush = 0xed7775
const sides = [-1, 1]

/** Carved trade signs. Fit only the ornament to the available gable, keeping the
 * relief deep enough to clear the battens even under a shallow roof. */
function sign({ wood, eaves, peak, recipe }: Detail) {
  const scale = Math.min(1.45, (peak - eaves) * 0.5)
  const cy = eaves + (peak - eaves) * 0.4
  function cut(x: number, y: number, w: number, h: number, color: number, z = 0.15, angle = 0) {
    wood.box(
      x * scale,
      cy + y * scale,
      z,
      w * scale,
      h * scale,
      z < 0.1 ? 2 * z + 0.01 : 0.1,
      color,
      angle,
    )
  }
  switch (recipe.archetype) {
    case 'bakery':
      // Golden pretzel on stained oak. Offset the ends at the knot.
      cut(0, 0, 1.52, 0.84, 0x623d32, 0.06)
      cut(0, -0.41, 1.63, 0.07, brass, 0.075)
      for (const s of sides) {
        const path = [
          [0, -0.3],
          [0.38, -0.25],
          [0.56, -0.09],
          [0.54, 0.15],
          [0.4, 0.28],
          [0.21, 0.27],
          [-0.31, -0.26],
        ]
        for (let i = 1; i < path.length; i++) {
          const [x, y] = path[i - 1],
            [u, v] = path[i]
          cut(
            (s * (x + u)) / 2,
            (y + v) / 2,
            Math.hypot(u - x, v - y) + 0.05,
            0.122,
            0xffbd49,
            0.15 + 0.004 * i + 0.014 * s,
            s * Math.atan2(v - y, u - x),
          )
        }
      }
      break
    case 'post':
      cut(0, 0, 1.52, 0.9, berry, 0.065)
      cut(0, 0, 1.34, 0.74, ivory)
      for (const s of sides) cut(s * 0.326, 0.12, 0.808, 0.063, berry, 0.22 + s * 0.005, s * 0.617)
      cut(0, -0.08, 0.19, 0.19, brass, 0.283, Math.PI / 4)
      break
    case 'inn':
      // A brass tankard with a frothy head.
      cut(0, 0, 1.11, 1.01, ink, 0.055)
      cut(0.315, 0, 0.32, 0.42, ivory, 0.105)
      cut(0.325, 0, 0.155, 0.226, ink, 0.135)
      cut(-0.09, -0.04, 0.56, 0.63, brass)
      cut(-0.09, -0.36, 0.655, 0.104, ivory, 0.167)
      for (const i of [-1, 0, 1]) {
        cut(i * 0.145 - 0.09, -0.04, 0.039, 0.426, 0xb96c2d, 0.173)
        cut(i * 0.21 - 0.09, 0.29, 0.25, i ? 0.21 : 0.31, ivory, 0.193 + i * 0.009)
      }
      break
    case 'florist':
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4
        cut(
          Math.cos(angle) * 0.324,
          Math.sin(angle) * 0.324,
          0.383,
          0.21,
          pine,
          0.046 + i * 0.003,
          angle,
        )
        cut(
          Math.cos(angle) * 0.307,
          Math.sin(angle) * 0.307,
          0.354,
          0.157,
          i % 2 ? ivory : blush,
          0.128 + i * 0.005,
          angle,
        )
      }
      cut(0, 0, 0.335, 0.335, brass, 0.212, Math.PI / 4)
      break
    case 'bookshop':
      for (const s of sides) {
        cut(s * 0.384, -0.04, 0.78, 0.81, pine, 0.058, 0.19 * s)
        cut(s * 0.353, 0.016, 0.679, 0.709, ivory, 0.135 + s * 0.005, 0.19 * s)
        for (let i = 0; i < 3; i++)
          cut(s * 0.357, 0.15 - i * 0.14, i === 2 ? 0.31 : 0.467, 0.038, cedar, 0.196, 0.19 * s)
      }
      cut(0, -0.12, 0.065, 0.806, berry, 0.213)
      break
    case 'apothecary':
      cut(0, 0, 1.29, 0.988, pine, 0.058)
      cut(0.231, 0.261, 0.16, 0.54, ivory, 0.128, -0.73)
      cut(0.395, 0.42, 0.198, 0.18, ivory, 0.148, -0.73)
      cut(0, -0.114, 0.616, 0.367, brass)
      for (const s of sides) cut(s * 0.302, -0.078, 0.147, 0.364, brass, 0.161, s * -0.509)
      cut(0, 0.091, 0.975, 0.115, ivory, 0.188)
      cut(0, -0.333, 0.655, 0.099, ivory, 0.187)
  }
}

/** Sloping canvas fixed to the lintel band. Work sideways so roll gives the fall. */
function awning({ wood, recipe }: Detail, x: number, width: number, color: number, stripes = 1) {
  const front = recipe.depth / 2
  for (let i = 0; i < stripes; i++) {
    const dx = x + width * ((i + 0.5) / stripes - 0.5)
    const dye = i % 2 ? ivory : color
    wood.frame(Math.PI / 2, dx, front)
    wood.box(-0.51, 2.795, 0, 1.05, 0.07, width / stripes, dye, 0.283)
    wood.box(-1.003, 2.567, 0, 0.071, 0.18, width / stripes, dye)
  }
  wood.frame(0, 0, front)
  wood.box(x, 2.476, 1.005, width + 0.031, 0.04, 0.078, brass)
}

function bakery(ctx: Detail, windows: number[]) {
  const { wood, recipe, peak, eaves } = ctx
  const b = wood.box.bind(wood)
  // Scored loaves fanned out in slatted flour bins.
  for (const x of windows) {
    awning(ctx, x, 1.43, berry, 5)
    b(x, 0.323, 0.55, 0.784, 0.646, 0.518, cedar)
    for (const y of [0.105, 0.59]) b(x, y, 0.55, 0.82, 0.079, 0.54, 0xab7247)
    for (let i = -1; i <= 1; i++) {
      const dx = x + 0.234 * i
      b(dx, 0.914, 0.533, 0.184, 0.71, 0.22, 0xe3933e, -0.25 * i)
      for (const y of [0.866, 1.017, 1.168])
        b(dx + i * (y - 0.914) * 0.25, y, 0.647, 0.135, 0.044, 0.025, 0xffda82, 0.43)
    }
  }
  const x = recipe.width * 0.158,
    z = -recipe.depth * 0.189
  wood.frame()
  b(x, (peak + eaves) / 2 + 0.21, z, 1.12, peak - eaves + 0.52, 0.77, 0xa84b35)
  b(x, peak + 0.49, z, 1.32, 0.2, 0.92, 0xd18c66)
  for (const s of sides) {
    const dx = x + s * 0.292
    b(dx, peak + 0.79, z, 0.349, 0.42, 0.375, 0x9a4631)
    b(dx, peak + 1.01, z, 0.452, 0.133, 0.473, 0xcd724c)
    b(dx, peak + 1.077, z, 0.292, 0.027, 0.309, ink)
  }
}

function post(ctx: Detail, windows: number[]) {
  const x = windows[windows.length - 1]
  const { wood, peak, recipe } = ctx
  const b = wood.box.bind(wood)
  awning(ctx, ctx.doorX, 1.66, berry)
  // Enamel pillar box with a brass mail slot.
  b(x, 0.095, 0.628, 0.783, 0.19, 0.77, ink)
  b(x, 0.784, 0.628, 0.61, 1.21, 0.578, berry)
  b(x, 0.776, 0.925, 0.32, 0.201, 0.031, ivory)
  b(x, 1.114, 0.93, 0.47, 0.14, 0.062, brass)
  b(x, 1.114, 0.966, 0.39, 0.064, 0.027, ink)
  wood.frame(0, x, recipe.depth / 2 + 0.628)
  b(0, 1.35, 0, 0.74, 0.111, 0.723, ink)
  wood.pyramid(1.405, 0.74, 0.173, 0.723, berry)
  // Two-tailed signal flag with a Nordic cross.
  wood.frame(0, 0, recipe.depth * 0.24)
  b(0, peak + 0.895, 0, 0.089, 1.79, 0.089, ivory)
  b(0, peak + 1.806, 0, 0.157, 0.157, 0.157, brass, Math.PI / 4)
  b(0.531, peak + 1.269, 0, 1.012, 0.684, 0.054, berry)
  for (const s of sides) b(1.166, peak + 1.269 + s * 0.247, 0, 0.305, 0.19, 0.05, berry)
  b(0.394, peak + 1.269, 0, 0.131, 0.678, 0.075, ivory)
  b(0.539, peak + 1.269, 0, 1.016, 0.12, 0.076, ivory)
}

function inn({ wood, glass, doorX: x, peak, roof, rib, recipe }: Detail) {
  const b = wood.box.bind(wood)
  // Covered stoop with a lantern hung on each post.
  b(x, 2.841, 0.508, 2.361, 0.22, 1.103, roof)
  b(x, 2.711, 0.506, 2.286, 0.081, 1.057, rib)
  for (const s of sides) {
    const dx = x + 0.936 * s
    b(dx, 1.35, 0.925, 0.145, 2.7, 0.146, cedar)
    b(dx, 0.197, 0.925, 0.228, 0.394, 0.224, ink)
    b(dx - 0.21 * s, 2.469, 0.915, 0.115, 0.632, 0.131, cedar, 0.763 * s)
    const lx = dx + s * 0.231
    b(lx, 2.425, 0.929, 0.052, 0.527, 0.063, ink)
    for (const k of sides) b(lx, 2.012 + k * 0.202, 0.932, 0.317, 0.083, 0.317, ink)
    glass.box(lx, 2.012, 0.932, 0.223, 0.35, 0.223, 0xffc867)
    // Paired crossed ridge boards with carved horse heads.
    wood.frame(0, 0, s * (recipe.depth / 2 + 0.53))
    for (const k of sides) {
      b(k * 0.097, peak + 0.177, k * 0.036, 1.454, 0.149, 0.094, cedar, k * 0.83)
      b(k * 0.61, peak + 0.671, k * 0.036, 0.375, 0.185, 0.114, ivory, -k * 0.296)
      b(k * 0.515, peak + 0.802, k * 0.036, 0.083, 0.173, 0.112, ivory, k * 0.372)
    }
    b(0, peak + 0.07, 0, 0.212, 0.211, 0.222, brass, Math.PI / 4)
    wood.frame(0, 0, recipe.depth / 2)
  }
}

function florist(ctx: Detail, windows: number[]) {
  const { wood, recipe, peak } = ctx
  const b = wood.box.bind(wood)
  const rng = random(recipe.seed)
  awning(ctx, 0, recipe.width - 0.46, pine, Math.round(recipe.width / 0.75) * 2 + 1)
  for (const x of windows) {
    b(x, 0.267, 0.56, 1.236, 0.534, 0.545, cedar)
    b(x, 0.526, 0.56, 1.297, 0.135, 0.611, 0xbb7249)
    b(x, 0.667, 0.56, 1.192, 0.185, 0.518, 0x355d39)
    for (let i = -2; i <= 2; i++) {
      const dx = x + i * 0.232,
        y = 0.855 + rng() * 0.393
      b(dx, (y + 0.703) / 2, 0.527, 0.058, y - 0.703, 0.064, leaf)
      b(dx, 0.781, 0.673, 0.193, 0.251, 0.139, leaf, 0.82 * i)
      b(dx, y, 0.538, 0.186, 0.215, 0.202, i % 2 ? blush : brass, rng() - 0.5)
      b(dx, 0.874 + rng() * 0.047, 0.756, 0.138, 0.136, 0.131, i % 2 ? ivory : berry, 0.57)
    }
  }
  // Glazed propagator along the ridge.
  wood.frame()
  const run = recipe.depth * 0.54
  b(0, peak - 0.216, 0, 1.151, 1.01, run, ivory)
  ctx.glass.frame()
  ctx.glass.box(0, peak + 0.539, 0, 1.084, 0.535, run - 0.06, 0x9fcbc7)
  b(0, peak + 0.845, 0, 1.345, 0.113, run + 0.221, pine)
  wood.pyramid(peak + 0.9, 1.345, 0.362, run + 0.221, pine)
  for (const s of sides)
    for (let i = 0; i <= 4; i++)
      b(s * 0.541, peak + 0.521, (i / 4 - 0.5) * run, 0.101, 0.566, 0.102, ivory)
}

function bookshop(ctx: Detail, windows: number[]) {
  const { wood, peak, recipe, paint } = ctx
  const b = wood.box.bind(wood)
  const bindings = [berry, 0x467c79, brass, 0x734056, 0x3f536b]
  const rng = random(recipe.seed)
  for (const x of windows) {
    awning(ctx, x, 1.351, paint)
    // Outdoor bookcase with mixed cloth bindings and gilt spine bands.
    b(x, 0.499, 0.529, 1.139, 0.998, 0.415, cedar)
    for (const y of [0.121, 0.539, 0.951]) b(x, y, 0.729, 1.167, 0.081, 0.331, 0xc28350)
    for (let row = 0; row < 2; row++)
      for (let i = -3; i <= 3; i++) {
        const h = 0.236 + rng() * 0.091,
          dx = x + 0.139 * i,
          y = 0.151 + row * 0.418
        b(dx, y + h / 2, 0.791, 0.134, h, 0.159, bindings[Math.floor(rng() * bindings.length)])
        wood.pane(dx, y + h - 0.051, 0.874, 0.109, 0.03, ivory)
      }
  }
  wood.frame(0, 0, -recipe.depth * 0.28)
  b(0, peak + 0.151, 0, 1.49, 1.18, 0.527, 0x8e4737)
  for (const s of sides) {
    b(s * 0.446, peak + 0.981, 0, 0.427, 0.529, 0.427, 0xc07b58)
    b(s * 0.446, peak + 1.246, 0, 0.521, 0.12, 0.521, ink)
  }
  b(0, peak + 0.728, 0, 1.636, 0.156, 0.672, ivory)
}

function apothecary(ctx: Detail, windows: number[]) {
  const { wood, peak, recipe } = ctx
  const b = wood.box.bind(wood)
  const jars = [0x235974, 0x317656, 0x9d542c]
  for (const x of windows) {
    b(x, 1.067, 0.409, 1.317, 0.137, 0.354, pine)
    for (let i = -1; i <= 1; i++) {
      const dx = x + 0.362 * i,
        y = i ? 1.412 : 1.565
      b(dx, (1.122 + y) / 2, 0.384, 0.248, y - 1.122, 0.247, jars[1 + i])
      b(dx, y + 0.042, 0.384, 0.146, 0.107, 0.151, jars[i + 1])
      b(dx, y + 0.122, 0.384, 0.172, 0.071, 0.182, brass)
      wood.pane(dx, 1.285, 0.512, 0.159, 0.106, ivory)
    }
  }
  // Patinated copper vent with a small gold finial.
  wood.frame(0, 0, recipe.depth * 0.145)
  b(0, peak + 0.151, 0, 1.011, 1.467, 1.011, pine)
  for (const y of [0.377, 0.615, 0.853]) b(0, peak + y, 0, 1.122, 0.091, 1.122, 0x61907c)
  wood.pyramid(peak + 0.89, 1.387, 1.116, 1.387, 0x37786d)
  b(0, peak + 2.031, 0, 0.177, 0.177, 0.177, brass, Math.PI / 4)
  const x = ctx.doorX + 0.93
  wood.frame(0, x, recipe.depth / 2)
  b(0, 2.948, 0.521, 0.116, 0.12, 1.042, ink)
  b(0, 2.745, 0.966, 0.057, 0.366, 0.067, ink)
  for (const angle of [0, Math.PI / 2]) {
    b(0, 2.404, 0.969, 0.646, 0.253, angle ? 0.164 : 0.153, 0x1e7248, angle)
    b(0, 2.404, 1.048, 0.502, 0.122, angle ? 0.073 : 0.066, ivory, angle)
  }
}

const storefronts: Partial<Record<Kind, (ctx: Detail, windows: number[]) => void>> = {
  bakery,
  post,
  inn,
  florist,
  bookshop,
  apothecary,
}

export function shops(ctx: Detail): void {
  const { wood, glass, recipe, count, doorX } = ctx
  const { archetype, width, depth } = recipe
  const draw = storefronts[archetype]
  if (!draw) return
  const windows = Array.from({ length: count }, (_, i) => width * ((i + 0.5) / count - 0.5)).filter(
    (x) => Math.abs(x - doorX) > 0.01,
  )
  wood.frame(0, 0, depth / 2)
  glass.frame(0, 0, depth / 2)
  sign(ctx)
  draw(ctx, windows)
  wood.frame()
  glass.frame()
}
