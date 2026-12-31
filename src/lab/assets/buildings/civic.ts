import type { Kind } from '../../core/contracts'
import type { Detail } from './details'

const ivory = 0xffefcf,
  iron = 0x293d42,
  brass = 0xf1ad42,
  timber = 0x754630,
  red = 0xca3629,
  copper = 0x39857d,
  sides = [-1, 1],
  quarter = Math.PI / 2

// Square ridge plinth. Sink the skirt into even a 48° roof, clear the ridge cap above.
function plinth({ wood, peak }: Detail, z: number, span: number, color: number) {
  wood.frame(0, 0, z)
  const b = wood.box.bind(wood)
  const slab = span + 0.21
  b(0, peak - 0.36, 0, span, 1.34, span, color)
  b(0, peak + 0.32, 0, slab, 0.16, slab, ivory)
  b(0, peak + 0.43, 0, slab + 0.05, 0.075, slab + 0.05, iron)
}

// Overlapping mitres close the octagonal surrounds of the rose window and clocks.
function bezel({ wood }: Detail, y: number, z: number, radius: number, color: number) {
  const b = wood.box.bind(wood)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    b(-Math.sin(a) * radius, y + Math.cos(a) * radius, z, radius * 0.99, 0.125, 0.1, color, a)
  }
}

function bell({ wood }: Detail, y: number) {
  const b = wood.box.bind(wood)
  b(0, y + 0.31, 0, 0.1, 0.44, 0.1, iron)
  b(0, y + 0.13, 0, 0.28, 0.19, 0.28, brass)
  b(0, y, 0, 0.38, 0.25, 0.38, 0xcf7627)
  b(0, y - 0.14, 0, 0.52, 0.09, 0.52, brass)
  b(0, y - 0.235, 0, 0.115, 0.12, 0.115, iron)
}

function chapel(ctx: Detail) {
  const { wood, glass, peak, recipe } = ctx
  const b = wood.box.bind(wood)
  const z = recipe.depth / 2 - 0.87
  plinth(ctx, z, 1.46, ivory)
  const floor = peak + 0.47
  for (const x of sides)
    for (const side of sides) b(x * 0.605, floor + 0.6, side * 0.605, 0.18, 1.23, 0.18, ivory)
  bell(ctx, floor + 0.725)
  for (let i = 0; i < 4; i++) {
    wood.frame(i * quarter, 0, z)
    for (const s of sides) b(s * 0.428, floor + 0.977, 0.605, 0.56, 0.13, 0.134, ivory, -s * 0.79)
  }
  wood.frame(0, 0, z)
  b(0, floor + 1.22, 0, 1.62, 0.145, 1.62, ivory)
  b(0, floor + 1.31, 0, 1.88, 0.09, 1.88, iron)
  wood.pyramid(floor + 1.35, 1.88, 0.43, 1.88, copper)
  wood.pyramid(floor + 1.52, 1.1, 1.28, 1.1, 0x245860)
  b(0, floor + 2.92, 0, 0.09, 0.97, 0.09, brass)
  b(0, floor + 3.17, 0, 0.59, 0.102, 0.105, brass)

  const y = gable(ctx)
  b(0, y, 0.09, 0.742, 0.742, 0.21, iron)
  for (let i = 0; i < 2; i++)
    glass.box(0, y, 0.2 + i * 0.01, 0.74, 0.74, 0.025, i ? 0x4595bf : 0xe3894a, (i * quarter) / 2)
  bezel(ctx, y, 0.25, 0.45, copper)
  for (let i = 0; i < 4; i++) b(0, y, 0.24, 0.88, 0.055, 0.05, iron, (i * quarter) / 2)
  b(0, y, 0.273, 0.21, 0.21, 0.06, brass, quarter / 2)
}

function station(ctx: Detail) {
  const { wood, glass, recipe, peak } = ctx
  const b = wood.box.bind(wood)
  const { width, depth } = recipe
  // Raised strip of skylights, with glazing recessed between the sill and overhanging cap.
  const length = depth - 1.4
  b(0, peak - 0.21, 0, 1.13, 0.99, length, iron)
  glass.box(0, peak + 0.5, 0, 1.01, 0.44, length - 0.09, 0x85beb9)
  const bays = Math.ceil(length / 0.82)
  for (let i = 0; i <= bays; i++)
    b(0, peak + 0.49, (i / bays - 0.5) * (length - 0.09), 1.096, 0.45, 0.088, ivory)
  b(0, peak + 0.74, 0, 1.41, 0.12, length + 0.2, copper)

  const y = gable(ctx)
  // Winged wheel above the platform.
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      b(
        s * (0.55 + i * 0.06),
        y - 0.219 + i * 0.119,
        0.072,
        0.47 + i * 0.12,
        0.087,
        0.16,
        brass,
        s * 0.18,
      )
  bezel(ctx, y, 0.18, 0.37, iron)
  for (let i = 0; i < 3; i++) b(0, y, 0.153, 0.71, 0.06, 0.06, ivory, (i * Math.PI) / 3)
  b(0, y, 0.129, 0.215, 0.215, 0.28, brass, quarter / 2)
  wood.frame(0, 0, depth / 2)
  b(0, 2.88, 0.52, width + 0.65, 0.14, 1.08, copper)
  b(0, 2.772, 1.016, width + 0.65, 0.105, 0.114, ivory)
  for (const s of sides) {
    const x = s * (width / 2 + 0.192)
    b(x, 1.4, 0.912, 0.129, 2.8, 0.13, iron)
    b(x, 0.174, 0.912, 0.23, 0.348, 0.23, iron)
    b(x - s * 0.26, 2.49, 0.912, 0.81, 0.088, 0.104, iron, -s * 0.805)
  }
  // Semaphore beside the canopy.
  const x = width / 2 + 0.766
  b(x, 2.135, 0.716, 0.148, 4.27, 0.148, ivory)
  b(x, 0.35, 0.716, 0.29, 0.7, 0.29, iron)
  b(x - 0.44, 4.175, 0.84, 1.27, 0.205, 0.122, red, -0.39)
  b(x - 0.79, 4.32, 0.911, 0.15, 0.208, 0.031, ivory, -0.39)
  b(x, 3.905, 0.91, 0.406, 0.746, 0.235, iron)
  for (const s of sides) glass.pane(x, 3.91 + s * 0.165, 1.03, 0.224, 0.224, s > 0 ? red : 0x50c396)
}

function mill(ctx: Detail) {
  const { wood, recipe } = ctx
  const b = wood.box.bind(wood)
  // A low roof needs a raised bearing to clear the entrance. Support it from
  // the gable and allow for the chord at the outer corner of each sail.
  const support = gable(ctx)
  const y = Math.max(5.28, support)
  const radius = Math.min(y - 2.76, recipe.width / 2 + 0.58)
  if (y > support) {
    b(0, (support + y) / 2, 0, 1.03, y - support + 0.42, 0.63, ctx.seam)
    b(0, y + 0.33, 0, 1.28, 0.15, 0.81, ctx.roof)
  }
  b(0, y, 0.2, 0.767, 0.767, 0.46, ivory, quarter / 2)
  b(0, y, 0.47, 0.36, 0.36, 0.76, iron)
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.34 + recipe.variant * 0.09) * quarter
    const blade = (
      r: number,
      t: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
    ) =>
      b(
        r * Math.cos(a) - t * Math.sin(a),
        y + r * Math.sin(a) + t * Math.cos(a),
        z,
        w,
        h,
        d,
        color,
        a,
      )
    const span = radius * 0.63
    const chord = Math.min(radius * 0.214, 0.69)
    blade(radius * 0.5, 0, 0.794, radius, 0.117, 0.156, timber)
    blade(radius - span / 2, chord, 0.812, span, 0.062, 0.078, timber)
    blade(radius - span * 0.41, chord / 2, 0.78, span * 0.78, chord, 0.043, ivory)
    blade(radius - 0.136, chord / 2, 0.817, 0.128, chord, 0.033, red)
    for (let j = 0; j <= 5; j++)
      blade(radius - 0.025 - (j * (span - 0.05)) / 5, chord / 2, 0.835, 0.047, chord, 0.052, timber)
  }
  b(0, y, 0.89, 0.418, 0.418, 0.19, iron, quarter / 2)
  b(0, y, 1.001, 0.213, 0.213, 0.092, brass)
}

function school(ctx: Detail) {
  const { wood, peak, roof, recipe } = ctx
  const b = wood.box.bind(wood)
  plinth(ctx, recipe.depth * 0.255, 1.02, ctx.wall)
  // Open bellcote, pitched like the main roof, with a pennant at the ridge.
  for (const s of sides) {
    b(s * 0.42, peak + 0.94, 0, 0.144, 0.96, 0.77, ivory)
    b(s * 0.35, peak + 1.56, 0, 0.828, 0.14, 1.39, roof, -s * 0.555)
    b(s * 0.35, peak + 1.56, 0.716, 0.828, 0.14, 0.068, ivory, -s * 0.555)
  }
  bell(ctx, peak + 1.024)
  b(0, peak + 2.178, 0, 0.067, 1.49, 0.067, brass)
  b(0, peak + 2.94, 0, 0.14, 0.14, 0.14, brass, quarter / 2)
  b(0.52, peak + 2.511, 0, 1.05, 0.555, 0.06, 0x227fa3)
  b(0.512, peak + 2.51, 0, 1.06, 0.107, 0.079, brass)
  b(0.346, peak + 2.509, 0, 0.108, 0.562, 0.08, brass)

  // Chalk strokes are quads, so no font atlas or extra material is needed.
  const y = gable(ctx, 0.347)
  b(0, y, 0.097, 1.34, 0.635, 0.217, timber)
  wood.pane(0, y, 0.21, 1.205, 0.54, 0x1c5148)
  for (const s of sides) b(-0.41 + s * 0.076, y, 0.218, 0.056, 0.44, 0.025, ivory, s * 0.36)
  wood.pane(-0.41, y - 0.06, 0.232, 0.195, 0.05, ivory)
  for (const x of [-0.124, 0.288]) wood.pane(x, y, 0.218, 0.059, 0.432, ivory)
  for (const s of sides) {
    wood.pane(0, y + s * 0.185, 0.219, 0.221, 0.056, ivory)
    wood.pane(0.415, y + s * 0.186, 0.219, 0.247, 0.058, ivory)
    wood.pane(0.121, y + s * 0.093, 0.219, 0.06, 0.15, ivory)
  }
  wood.pane(0, y, 0.221, 0.222, 0.055, ivory)
}

function firehouse(ctx: Detail) {
  const { wood, glass, peak, recipe } = ctx
  const b = wood.box.bind(wood)
  // Rear lookout with wraparound glazing, roof ladder and warning light.
  const z = -recipe.depth * 0.249
  plinth(ctx, z, 1.54, ctx.wall)
  b(0, peak + 1.025, 0, 1.514, 1.121, 1.514, red)
  b(0, peak + 1.611, 0, 1.931, 0.141, 1.931, ivory)
  glass.box(0, peak + 2.035, z, 1.63, 0.73, 1.63, 0x729faa)
  for (const x of sides)
    for (const side of sides) b(x * 0.805, peak + 2.035, side * 0.805, 0.132, 0.741, 0.132, iron)
  for (const x of sides) {
    b(x * 0.245, peak + 1.022, 0.939, 0.074, 1.591, 0.089, iron)
    b(x * 0.245, peak + 1.379, 0.826, 0.073, 0.076, 0.225, iron)
    b(x * 0.245, peak + 0.585, 0.826, 0.073, 0.076, 0.225, iron)
  }
  for (let i = 0; i < 5; i++) b(0, peak + 0.484 + 0.264 * i, 0.946, 0.49, 0.06, 0.065, iron)
  b(0, peak + 2.413, 0, 2.15, 0.144, 2.15, iron)
  b(0, peak + 2.526, 0, 2.168, 0.091, 2.168, red)
  b(0, peak + 2.683, 0, 0.552, 0.222, 0.552, iron)
  glass.box(0, peak + 2.965, z, 0.415, 0.393, 0.415, 0xff4029)
  b(0, peak + 3.183, 0, 0.47, 0.083, 0.47, red)
  b(-0.79, peak + 3.04, -0.74, 0.055, 0.995, 0.055, iron)
  const y = gable(ctx)
  b(0, y, 0.085, 0.806, 0.806, 0.189, ivory, quarter / 2)
  b(0, y, 0.182, 0.734, 0.734, 0.042, red, quarter / 2)
  for (const s of sides) {
    b(0, y, 0.236 + s * 0.012, 1.156, 0.082, 0.062, brass, s * 0.698)
    b(0.374 * s, y + 0.282, 0.265, 0.173, 0.38, 0.087, iron, s * 0.698)
    b(0.469 * s, y + 0.183, 0.272, 0.245, 0.104, 0.104, ivory, s * 0.698)
  }
}

function townhall(ctx: Detail) {
  const { wood, peak, paint, doorX } = ctx
  const b = wood.box.bind(wood)
  plinth(ctx, 0, 1.892, ctx.wall)
  b(0, peak + 1.137, 0, 1.775, 1.38, 1.775, iron)
  const y = peak + 1.141
  for (let i = 0; i < 4; i++) {
    wood.frame(i * quarter)
    b(0.824, y, 0.822, 0.166, 1.39, 0.17, ivory)
    // Octagonal dial assembled from two squares trimmed by the gilt rim.
    wood.pane(0, y, 0.897, 0.922, 0.922, ivory)
    b(0, y, 0.896, 0.922, 0.922, 0.031, ivory, quarter / 2)
    bezel(ctx, y, 0.934, 0.556, brass)
    for (const s of sides) {
      wood.pane(0, y + s * 0.418, 0.93, 0.051, 0.11, iron)
      wood.pane(s * 0.418, y, 0.93, 0.11, 0.051, iron)
    }
    b(-0.119, y + 0.082, 0.943, 0.324, 0.062, 0.041, iron, -0.617)
    b(0.166, y + 0.098, 0.951, 0.43, 0.055, 0.04, iron, 0.525)
    b(0, y, 0.975, 0.11, 0.11, 0.055, brass, quarter / 2)
  }
  b(0, peak + 1.857, 0, 2.081, 0.158, 2.081, ivory)
  b(0, peak + 1.965, 0, 2.22, 0.089, 2.22, copper)
  wood.pyramid(peak + 2.009, 2.22, 1.18, 2.22, copper)
  b(0, peak + 3.13, 0, 0.081, 0.726, 0.081, brass)
  b(0, peak + 3.509, 0, 0.228, 0.228, 0.228, brass, quarter / 2)

  const crest = gable(ctx)
  // Gilt three-tower emblem and an entrance portico following the door bay.
  b(0, crest, 0.077, 0.81, 0.81, 0.175, paint, quarter / 2)
  b(0, crest - 0.115, 0.179, 0.624, 0.114, 0.074, brass)
  for (const i of [-1, 0, 1]) b(i * 0.233, crest, 0.174, 0.134, i ? 0.315 : 0.467, 0.073, brass)
  wood.frame(0, 0, ctx.recipe.depth / 2)
  for (const s of sides) {
    const x = doorX + s * 1.016
    b(x, 1.403, 0.854, 0.187, 2.638, 0.201, ivory)
    b(x, 0.156, 0.854, 0.312, 0.312, 0.317, 0x968777)
    b(x, 2.584, 0.854, 0.294, 0.158, 0.301, ivory)
  }
  b(doorX, 2.761, 0.55, 2.297, 0.226, 1.081, ivory)
  b(doorX, 2.912, 0.55, 2.422, 0.124, 1.132, copper)
}

function gable({ wood, glass, recipe, peak, eaves }: Detail, height = 0.451) {
  const rise = peak - eaves
  const centre = eaves + rise * height
  // Leave clearance under the bargeboards on narrow, shallow roofs.
  // Limit the motif in the facade plane, keeping relief and sail bearings intact.
  const scale = recipe.archetype === 'mill' ? 1 : Math.min(1, rise / 2.05)
  wood.frame(0, 0, recipe.depth / 2, scale, centre)
  glass.frame(0, 0, recipe.depth / 2, scale, centre)
  return centre
}

const landmarks: Partial<Record<Kind, (ctx: Detail) => void>> = {
  chapel,
  station,
  mill,
  school,
  firehouse,
  townhall,
}
export function civic(ctx: Detail): void {
  const draw = landmarks[ctx.recipe.archetype]
  if (!draw) return
  draw(ctx)
  ctx.wood.frame()
  ctx.glass.frame()
}
