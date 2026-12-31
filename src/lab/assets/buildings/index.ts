import { random, type BuildingRecipe, type Model } from '../../core/contracts'
import { Forms } from './forms'
import { braces, cream, extension, facade, floorHeight, oak, sash } from './components'
import { shops } from './shops'
import { civic } from './civic'
import { cog, cupola, dockDoors, kiln, lookout, oars, warehouseHoist } from './landmarks'

import { originalKinds, palettes, validateBuilding } from './library'
export * from './library'
export const windowWidth = 1.04
export const bays = (span: number) => Math.floor((span - 0.22) / 1.53)
const stone = 0x81796e,
  timber = 0x795442,
  dark = 0x393434
const signs = [-1, 1]
export function buildBuilding(recipe: BuildingRecipe, simple = false): Model {
  validateBuilding(recipe)
  const { width: w, depth: d, floors, variant, archetype: kind } = recipe
  const [wall, seam, roof, rib, paint] = palettes[recipe.palette as keyof typeof palettes]
  const rng = random(recipe.seed)
  const eaves = 0.38 + floorHeight * floors
  const tower = kind === 'tower',
    barn = kind === 'barn',
    shed = kind === 'boathouse'
  const trade = barn || shed || kind === 'warehouse'
  const bespoke = !originalKinds.includes(kind)
  const gambrel = recipe.roof === 'gambrel'
  const pitch = (recipe.roofPitch * Math.PI) / 180
  // Gambrel rafters break at the knee, retaining a tall, usable loft.
  const kneeX = gambrel ? w * 0.335 : w / 2
  const lower = gambrel ? Math.PI * 0.31 : pitch
  const kneeY = eaves + Math.tan(lower) * (w / 2 - kneeX)
  const upper = gambrel ? pitch * 0.6 : pitch
  const peak = kneeY + Math.tan(upper) * kneeX
  const profile = (x: number) =>
    x < kneeX ? peak - Math.tan(upper) * x : kneeY - Math.tan(lower) * (x - kneeX)
  const wood = new Forms(),
    glass = new Forms()
  const b = wood.box.bind(wood)
  b(0, 0.19, 0, w + 0.12, 0.38, d + 0.12, stone)
  b(0, (eaves + 0.38) / 2, 0, w, eaves - 0.38, d, wall)
  if (!simple) {
    b(0, 0.405, 0, w + 0.09, 0.12, d + 0.09, seam)
    const trim = recipe.facade === 'timber' ? oak : cream
    for (let level = 1; level < floors; level++)
      b(0, 0.37 + floorHeight * level, 0, w + 0.13, 0.14, d + 0.13, trim)
    for (const x of signs)
      for (const z of signs)
        b(x * (w / 2 - 0.04), eaves / 2 + 0.18, z * (d / 2 - 0.04), 0.2, eaves - 0.34, 0.2, trim)
  }

  function windowAt(x: number, y: number, flower = false) {
    const width = windowWidth
    glass.pane(x, y, 0.082, width, 1.22, 0x96cad0)
    if (simple) return
    b(x, y, 0.017, width + 0.16, 1.38, 0.05, seam)
    for (const s of signs) {
      b(x + (s * width) / 2, y, 0.1, 0.09, 1.35, 0.105, cream)
      b(x, y + s * 0.61, 0.099, width - 0.09, 0.09, 0.11, cream)
    }
    sash(wood, recipe.windows, x, y, width)
    b(x, y - 0.706, 0.119, 1.28, 0.1, 0.254, cream)
    if (flower) {
      b(x, y - 0.65, 0.32, 1.05, 0.23, 0.22, timber)
      b(x, y - 0.5, 0.32, 0.96, 0.13, 0.2, 0x4c723a)
      for (let i = -2; i <= 2; i++)
        b(
          x + i * 0.18,
          y - 0.42 + rng() * 0.06,
          0.34,
          0.12,
          0.13,
          0.14,
          i % 2 ? 0xe55240 : 0xffc241,
          0.3 * rng(),
        )
    }
  }

  function balconyDoor(x: number) {
    const y = 4.36
    b(x, y, 0.06, 1.1, 2.1, 0.135, paint)
    for (const s of signs) b(x + s * 0.59, y, 0.1, 0.11, 2.1, 0.23, cream)
    b(x, y + 1.05, 0.14, 1.39, 0.16, 0.28, cream)
    glass.pane(x, y + 0.13, 0.176, 0.85, 1.52, 0xadced4)
    b(x, y + 0.13, 0.19, 0.05, 1.52, 0.07, cream)
    b(x, y + 0.19, 0.19, 0.85, 0.05, 0.07, cream)
    b(x + 0.47, y, 0.207, 0.09, 0.09, 0.14, 0xffbb60)
  }

  function entrance(x: number) {
    b(x, 1.42, 0.06, 1.1, 2.1, 0.135, paint)
    if (simple) return
    for (const s of signs) b(x + s * 0.59, 1.42, 0.1, 0.11, 2.1, 0.23, cream)
    b(x, 2.55, 0.14, 1.39, 0.16, 0.28, cream)
    b(x, 0.18, 0.21, 1.48, 0.36, 0.48, stone)
    b(x, 0.09, 0.65, 1.68, 0.18, 0.4, stone)
    glass.pane(x, 1.94, 0.176, 0.68, 0.62, 0xadced4)
    b(x, 1.94, 0.19, 0.05, 0.65, 0.07, cream)
    b(x, 0.96, 0.144, 0.8, 0.8, 0.044, seam)
    b(x + 0.43, 1.35, 0.207, 0.09, 0.09, 0.14, 0xffbb60)
  }

  const frontCount = tower ? 1 : bays(w)
  const door = variant === 1 ? 0 : Math.floor((frontCount - 1) / 2)
  const doorX = w * ((door + 0.5) / frontCount - 0.5)
  for (let face = 0; face < 4; face++) {
    const front = face === 0,
      end = face % 2 === 0
    const span = end ? w : d
    const yaw = (face * Math.PI) / 2
    for (const mesh of [wood, glass])
      mesh.frame(yaw, (Math.sin(yaw) * w) / 2, (Math.cos(yaw) * d) / 2)
    if (end && !tower) {
      if (gambrel) wood.gable(eaves, w, kneeY - eaves, wall, kneeX * 2)
      wood.gable(kneeY, kneeX * 2, peak - kneeY, wall)
      if (!simple) {
        b(0, eaves, 0.071, w, 0.13, 0.17, cream)
        if (!(front && bespoke)) {
          b(0, peak, 0.423, 0.204, 0.204, 0.13, cream, Math.PI / 4)
          const y = eaves + (peak - eaves) * 0.48
          if (front && shed)
            oars(wood, eaves + 0.39 * (peak - eaves), Math.min(1, (peak - eaves) / 2.54))
          else if (front && kind === 'workshop') cog(wood, y)
          else if (front && barn) {
            // A shallow gable on a narrow barn takes a smaller hayloft hatch.
            const size = profile(0.65) - eaves < 1.55 ? 0.84 : 1.25
            const hatch = Math.min(y, profile((size + 0.05) / 2) - 0.2 - size / 2)
            b(0, hatch, 0.1, size + 0.05, size, 0.21, cream)
            b(0, hatch, 0.21, size - 0.17, size - 0.22, 0.047, seam)
            for (const s of signs)
              b(
                0,
                hatch,
                0.26 + s * 0.01,
                (size - 0.22) * Math.SQRT2,
                0.1,
                0.07,
                cream,
                (s * Math.PI) / 4,
              )
          } else if (front && kind === 'warehouse') warehouseHoist(wood, eaves)
          else {
            b(0, y, 0.048, 0.8, 0.8, 0.11, cream, Math.PI / 4)
            glass.box(0, y, 0.115, 0.56, 0.56, 0.04, 0xa8cacc, Math.PI / 4)
            b(0, y, 0.15, 0.78, 0.055, 0.05, cream)
            b(0, y, 0.151, 0.055, 0.78, 0.06, cream)
          }
        }
      }
    }
    const count = tower ? 1 : bays(span)
    if (!simple) {
      const gableProfile = end && !tower && !(front && bespoke) ? profile : undefined
      facade(wood, recipe, span, count, seam, eaves, front && trade, gableProfile)
    }
    if (front && trade) dockDoors(wood, glass, kind, span, seam, simple)
    for (let i = 0; i < count; i++) {
      const x = span * ((i + 0.5) / count - 0.5)
      for (let level = 0; level < floors; level++) {
        if (!level && front && trade) continue
        if (!level && front && i === door) entrance(x)
        else if (level && front && !simple && kind === 'cottage' && i === Math.floor(count / 2))
          balconyDoor(x)
        else {
          if (!simple && recipe.facade === 'timber')
            braces(wood, x, 1.79 + level * floorHeight, span / count)
          windowAt(
            x,
            1.79 + level * floorHeight,
            !simple && !level && kind === 'cottage' && (front || rng() < 0.25),
          )
        }
      }
    }
    if (front && !simple) {
      if (kind === 'cafe') {
        const stripes = Math.floor(span / 0.39) | 1
        const stripe = (span - 0.29) / stripes
        for (let i = 0; i < stripes; i++) {
          const x = (i - (stripes - 1) / 2) * stripe
          const color = i % 2 ? cream : 0xc8412d
          b(x, 2.8, 0.53, stripe, 0.09, 1.06, color)
          b(x, 2.64, 1.025, stripe, 0.24, 0.07, color)
        }
      } else if (kind === 'fisher') {
        const x = doorX
        b(x, 2.75, 0.48, 1.95, 0.16, 0.96, roof)
        for (const s of signs) b(x + s * 0.89, 1.35, 0.895, 0.1, 2.7, 0.1, cream)
        for (let i = 0; i < 12; i++) {
          const a = (Math.PI * i) / 6
          b(
            x - 0.89 + Math.sin(a) * 0.25,
            1.54 + Math.cos(a) * 0.25,
            1.01,
            0.16,
            0.12,
            0.14,
            i % 3 ? 0xff5425 : cream,
            -a,
          )
        }
      } else if (kind === 'cottage' && floors > 1) {
        const ledge = span * (1 - 2 / count)
        b(0, 3.27, 0.53, ledge + 0.14, 0.16, 1.05, timber)
        b(0, 4.14, 0.99, ledge + 0.09, 0.09, 0.11, cream)
        const bars = Math.ceil(ledge / 0.28)
        for (let i = 0; i <= bars; i++)
          b((i / bars - 0.5) * ledge, 3.71, 0.99, 0.065, 0.79, 0.07, cream)
        for (const s of signs) {
          b((s * ledge) / 2, 4.14, 0.48, 0.1, 0.1, 0.91, cream)
          for (let j = 1; j <= 3; j++) b((s * ledge) / 2, 3.71, j * 0.24, 0.065, 0.79, 0.07, cream)
          b((s * ledge) / 2, 2.95, 0.22, 0.11, 0.52, 0.45, timber)
        }
      }
    }
  }
  wood.frame()
  glass.frame()
  extension(wood, recipe, tower ? 1 : bays(d), roof, rib, simple)
  if (tower) {
    lookout(wood, glass, recipe, eaves, roof, simple)
    return { solid: wood.mesh(), glass: glass.mesh() }
  }
  const run = w / 2 + (gambrel ? 0.23 : 0.34)
  function roofSection(start: number, end: number, sign: number) {
    const angle = Math.atan2(profile(end) - profile(start), end - start) * sign
    const slope = (end - start) / Math.cos(angle)
    const mid = (profile(start) + profile(end)) / 2
    const x = (sign * (start + end)) / 2
    b(x, mid, 0, slope, 0.24, d + 0.76, roof, angle)
    if (!simple) {
      for (const edge of signs) b(x, mid, edge * (d / 2 + 0.42), slope, 0.285, 0.12, cream, angle)
      const sections = Math.round(d / 0.62)
      for (let k = 0; k <= sections; k++)
        b(
          x,
          mid + 0.146 / Math.cos(angle),
          d * (k / sections - 0.5),
          slope,
          0.058,
          0.07,
          rib,
          angle,
        )
    }
  }
  for (const sign of signs) {
    if (gambrel) {
      roofSection(0, kneeX, sign)
      roofSection(kneeX, run, sign)
      b(sign * kneeX, kneeY, 0, 0.27, 0.25, d + 0.79, rib)
    } else roofSection(0, run, sign)
    if (!simple) b(sign * run, profile(run), 0, 0.14, 0.26, d + 0.8, rib)
  }
  b(0, peak + 0.093, 0, 0.32, 0.23, d + 0.81, rib)
  if (barn) cupola(wood, peak, wall, roof, simple)
  else if (kind === 'workshop') kiln(wood, w, d, peak, simple)
  else if (!simple && bespoke) {
    const detail = {
      wood,
      glass,
      recipe,
      eaves,
      peak,
      wall,
      seam,
      roof,
      rib,
      paint,
      doorX,
      count: frontCount,
    }
    shops(detail)
    civic(detail)
  } else if (!simple && !trade) {
    const x = (variant === 2 ? -0.21 : 0.21) * w,
      z = -d * 0.24
    const top = peak + 0.51
    b(x, top - 1.6, z, 0.62, 3.2, 0.71, 0x894637)
    b(x, top, z, 0.79, 0.18, 0.84, 0xcb8666)
    b(x, top + 0.11, z, 0.58, 0.08, 0.61, dark)
    for (let i = 0; i < 3; i++) b(x, top - 0.4 - i * 0.265, z, 0.64, 0.035, 0.73, 0xbc7657)
  }
  return { solid: wood.mesh(), glass: glass.mesh() }
}
