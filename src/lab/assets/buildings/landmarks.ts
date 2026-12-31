import type { BuildingRecipe } from '../../core/contracts'
import type { Forms } from './forms'

const cream = 0xffefcd,
  timber = 0x77523c,
  dark = 0x333739,
  brass = 0xe39c42
const signs = [-1, 1]

/** A pair of framed, hinged doors. High transoms light the boat shed. */
export function dockDoors(
  wood: Forms,
  glass: Forms,
  kind: BuildingRecipe['archetype'],
  width: number,
  color: number,
  simple: boolean,
) {
  const b = wood.box.bind(wood)
  const widthDoor = kind === 'boathouse' ? 4 : 3.3
  const baseColor = kind === 'barn' ? color : timber
  b(0, 1.39, 0.079, widthDoor, 2.78, 0.169, baseColor)
  if (simple) return
  b(0, 2.85, 0.13, widthDoor + 0.44, 0.2, 0.29, cream)
  b(0, 1.4, 0.175, 0.1, 2.8, 0.11, cream)
  for (const s of signs) {
    const x = (s * widthDoor) / 4
    b(x * 2, 1.4, 0.117, 0.17, 2.8, 0.26, cream)
    for (let i = 1; i < 6; i++) b((x * i) / 3, 1.38, 0.165, 0.021, 2.74, 0.01, dark)
    if (kind === 'boathouse') {
      b(x, 2.22, 0.19, 1.73, 0.69, 0.07, cream)
      glass.pane(x, 2.22, 0.234, 1.57, 0.54, 0x98c5c6)
      for (const offset of signs) b(x + offset * 0.26, 2.22, 0.243, 0.058, 0.58, 0.04, cream)
      for (const y of [0.29, 1.62]) b(x, y, 0.19, 1.87, 0.11, 0.08, cream)
    } else {
      const angle = Math.atan2(2.57, widthDoor / 2 - 0.16)
      const length = Math.hypot(2.57, widthDoor / 2 - 0.16)
      b(x, 1.38, 0.195, length, 0.115, 0.08, cream, angle * s)
      if (kind === 'barn') b(x, 1.38, 0.209, length, 0.115, 0.08, cream, -angle * s)
    }
    for (const y of [0.52, 1.54]) b(s * (widthDoor / 2 - 0.2), y, 0.265, 0.54, 0.11, 0.04, dark)
    b(s * 0.14, 1.19, 0.25, 0.085, 0.29, 0.12, brass)
  }
  if (width > 6.49)
    for (const s of signs) b(s * (widthDoor / 2 + 0.39), 2.28, 0.19, 0.23, 0.43, 0.38, dark)
}

export function warehouseHoist(wood: Forms, top: number) {
  const b = wood.box.bind(wood)
  b(0, top + 0.41, 0.48, 0.21, 0.23, 1.23, timber)
  b(0, top + 0.41, 1.037, 0.23, 0.27, 0.11, dark)
  b(0, top - 0.14, 0.968, 0.05, 1.06, 0.05, dark)
  b(0, top - 0.67, 0.965, 0.35, 0.37, 0.22, timber, Math.PI / 4)
  b(0, top - 0.67, 1.09, 0.12, 0.12, 0.031, brass)
}

export function oars(wood: Forms, y: number, scale: number) {
  const b = wood.box.bind(wood)
  for (const s of signs) {
    b(0, y, 0.17 + s * 0.04, 2.2 * scale, 0.087, 0.07, cream, 0.36 * s)
    b(
      0.83 * s * scale,
      y + 0.31 * scale,
      0.17 + s * 0.04,
      0.56 * scale,
      0.27 * scale,
      0.079,
      brass,
      0.36 * s,
    )
  }
}

/** Lantern room, wraparound viewing deck, hipped cap and signal pennant. */
export function lookout(
  wood: Forms,
  glass: Forms,
  r: BuildingRecipe,
  eaves: number,
  roof: number,
  simple: boolean,
) {
  const b = wood.box.bind(wood)
  const { width: w, depth: d } = r
  b(0, eaves, 0, w + 0.94, 0.33, d + 0.94, timber)
  glass.box(0, eaves + 1.23, 0, w - 0.91, 2.16, d - 0.91, 0xf5c679)
  b(0, eaves + 0.41, 0, w - 0.84, 0.51, d - 0.84, cream)
  b(0, eaves + 2.35, 0, w + 0.16, 0.28, d + 0.16, roof)
  // Pitch is measured across the width, as for the gabled roofs.
  const rise = ((w + 0.16) / 2) * Math.tan((r.roofPitch * Math.PI) / 180)
  const apex = eaves + 2.49 + rise
  wood.pyramid(eaves + 2.49, w + 0.16, rise, d + 0.16, roof)
  b(0, apex + 0.27, 0, 0.117, 1.26, 0.117, brass)
  if (simple) return
  b(0.5, apex + 0.65, 0, 1, 0.43, 0.062, 0xe3492c)
  for (let i = 0; i < 4; i++) {
    const span = i % 2 ? d : w
    const radius = (i % 2 ? w : d) / 2
    wood.frame((i * Math.PI) / 2)
    b(0, eaves + 1.16, radius + 0.36, span + 0.83, 0.09, 0.095, cream)
    const rails = Math.ceil(span / 0.51)
    for (let n = 0; n < rails; n++)
      b((n / rails - 0.5) * (span + 0.72), eaves + 0.63, radius + 0.36, 0.079, 1, 0.079, cream)
    for (let k = 0; k <= 4; k++)
      b((k / 4 - 0.5) * (span - 0.91), eaves + 1.41, radius - 0.452, 0.118, 1.66, 0.125, timber)
    b(0, eaves + 1.84, radius - 0.44, span - 0.84, 0.081, 0.14, timber)
  }
  wood.frame()
}

export function kiln(wood: Forms, w: number, d: number, peak: number, simple: boolean) {
  const b = wood.box.bind(wood)
  const top = peak + 2.27,
    x = -w * 0.33,
    z = -d * 0.19
  b(x, (top + 1) / 2, z, 1.04, top - 1, 1.13, 0x934c36)
  b(x, top, z, 1.25, 0.25, 1.38, 0xc6734e)
  if (simple) return
  b(x, top + 0.129, z, 0.88, 0.03, 0.96, dark)
  for (let i = 0; i < 4; i++) b(x, top - 0.39 - i * 0.57, z, 1.12, 0.123, 1.21, dark)
}

/** A louvered hayloft vent and weather vane. */
export function cupola(wood: Forms, peak: number, wall: number, roof: number, simple: boolean) {
  const b = wood.box.bind(wood)
  b(0, peak + 0.35, 0, 1.12, 1.62, 1.12, wall)
  b(0, peak + 1.21, 0, 1.58, 0.11, 1.58, roof)
  wood.pyramid(peak + 1.26, 1.58, 0.89, 1.58, roof)
  if (simple) return
  for (let i = 0; i < 3; i++) b(0, peak + 0.5 + i * 0.22, 0, 1.21, 0.084, 1.21, dark)
  b(0, peak + 2.32, 0, 0.065, 0.63, 0.065, brass)
  b(0, peak + 2.54, 0, 0.86, 0.07, 0.07, brass)
  b(-0.4, peak + 2.54, 0, 0.225, 0.225, 0.07, brass, Math.PI / 4)
}

export function cog(wood: Forms, y: number) {
  const b = wood.box.bind(wood)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    b(Math.cos(a) * 0.317, y + Math.sin(a) * 0.317, 0.112, 0.14, 0.196, 0.137, brass, a)
    if (i % 2 === 0)
      b(Math.cos(a) * 0.408, y + Math.sin(a) * 0.408, 0.114, 0.14, 0.118, 0.123, brass, a)
  }
  for (let i = 0; i < 3; i++)
    b(0, y, 0.072 + i * 0.012, 0.639, 0.069, 0.081, brass, (i * Math.PI) / 3)
  b(0, y, 0.152, 0.19, 0.19, 0.129, brass, Math.PI / 4)
}
