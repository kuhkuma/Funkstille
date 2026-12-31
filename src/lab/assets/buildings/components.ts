import type { BuildingRecipe } from '../../core/contracts'
import type { Forms } from './forms'

export const floorHeight = 2.84
export const cream = 0xfff1cf
export const oak = 0x684437
const signs = [-1, 1]

/** Keep all window openings and jambs fixed. Only the internal sash changes. */
export function sash(
  wood: Forms,
  style: BuildingRecipe['windows'],
  x: number,
  y: number,
  width: number,
) {
  if (style === 'plain') return
  const divisions = style === 'grid' ? 3 : 2
  for (let i = 1; i < divisions; i++)
    wood.box(x + width * (i / divisions - 0.5), y, 0.101, 0.052, 1.13, 0.07, cream)
  wood.box(x, y + 0.12, 0.113, width - 0.09, 0.05, 0.06, cream)
}

/** Finish one wall in the local facade frame, below the depth of the glass.
 * The front gable of a shop or civic building is reserved for its own details. */
export function facade(
  wood: Forms,
  recipe: BuildingRecipe,
  span: number,
  count: number,
  seam: number,
  eaves: number,
  dock: boolean,
  gableProfile?: (x: number) => number,
) {
  switch (recipe.facade) {
    case 'boards': {
      const boards = Math.floor(span / 0.34)
      for (let k = 1; k < boards; k++) {
        const x = span * (k / boards - 0.5)
        const top = gableProfile ? gableProfile(Math.abs(x)) : eaves
        wood.pane(x, (top + 0.46) / 2, 0.018, 0.024, top - 0.46, seam)
      }
      break
    }
    case 'brick': {
      // Running bond. A course and its short vertical joints need only quads.
      const course = floorHeight / 10
      const length = span / Math.round(span / 0.65)
      for (let row = 0; row < recipe.floors * 10; row++) {
        const y = 0.38 + row * course
        if (row) wood.pane(0, y, 0.017, span, 0.029, seam)
        for (let x = -span / 2 + (row % 2 ? length / 2 : length); x < span / 2 - 0.1; x += length)
          wood.pane(x, y + course / 2, 0.017, 0.03, course - 0.029, seam)
      }
      break
    }
    case 'timber': {
      // Posts between openings and short braces confined to the spandrels.
      // Keep ground-floor loading doors free across the whole width.
      const start = dock ? 0.38 + floorHeight : 0.42
      if (eaves <= start) break
      for (let i = 1; i < count; i++)
        wood.box(
          span * (i / count - 0.5),
          (eaves + start) / 2,
          0.023,
          0.135,
          eaves - start,
          0.06,
          oak,
        )
      for (let level = dock ? 1 : 0; level < recipe.floors; level++) {
        const base = 0.38 + floorHeight * level
        wood.box(0, base + 0.57, 0.027, span, 0.11, 0.063, oak)
        wood.box(0, base + 2.18, 0.027, span, 0.11, 0.063, oak)
      }
      break
    }
    case 'plaster':
      // Smooth render with a stepped skirting wrapping around each corner.
      wood.box(0, 0.545, 0.016, span, 0.17, 0.052, seam)
      wood.box(0, 0.645, 0.031, span, 0.062, 0.067, cream)
  }
}

export function braces(wood: Forms, x: number, y: number, bay: number) {
  const run = Math.min(0.9, bay / 2 - 0.1)
  for (const s of signs)
    wood.box(
      x + (s * run) / 2,
      y - 1.08,
      0.02,
      Math.hypot(run, 0.43),
      0.105,
      0.052,
      oak,
      s * Math.atan2(0.43, run),
    )
}

/** A pitched hood over one bay, or a full covered veranda with an open central stair.
 * Work in building coordinates. Outward is -X, front is +Z. */
export function extension(
  wood: Forms,
  recipe: BuildingRecipe,
  count: number,
  roof: number,
  rib: number,
  simple: boolean,
) {
  if (recipe.extension === 'none') return
  const porch = recipe.extension === 'porch'
  const wall = -recipe.width / 2
  const bay = recipe.depth / count
  const z = porch || count % 2 ? 0 : bay / 2
  // Centre on one or two whole bays so porch posts never bisect the view.
  const post = porch ? Math.min(1.92, bay * (count % 2 ? 0.5 : 1)) : 0.71
  const width = 2 * post + 0.32
  const b = wood.box.bind(wood)
  // Below the steepest main roof and above the 2.465 m window head.
  b(wall - 0.54, 2.625, z, 1.11, 0.095, width, roof, 0.11)
  b(wall - 1.05, 2.535, z, 0.098, 0.115, width, rib)
  if (porch) {
    b(wall - 0.465, 0.136, z, 0.93, 0.272, width - 0.14, oak)
    b(wall - 1.02, 0.068, z, 0.22, 0.136, 1.14, 0x81796e)
  }
  for (const s of signs) {
    const end = z + s * post
    if (porch) b(wall - 0.84, 1.41, end, 0.124, 2.32, 0.124, cream)
    if (simple) continue
    b(wall - 0.51, 2.526, end, 1.02, 0.103, 0.11, cream)
    if (!porch) {
      b(wall - 0.315, 2.27, end, 0.77, 0.094, 0.096, cream, -0.65)
      continue
    }
    // Side and front rails leave the steps clear.
    b(wall - 0.42, 0.976, end, 0.84, 0.082, 0.09, cream)
    const rail = post - 0.54
    b(wall - 0.84, 0.976, z + s * (post - rail / 2), 0.09, 0.082, rail + 0.06, cream)
    const bars = Math.ceil(rail / 0.24)
    for (let i = 0; i < bars; i++)
      b(wall - 0.84, 0.61, z + s * (0.54 + (i * rail) / bars), 0.059, 0.69, 0.059, cream)
    for (let i = 0; i < 4; i++) b(wall - 0.13 - i * 0.19, 0.61, end, 0.059, 0.69, 0.059, cream)
  }
}
