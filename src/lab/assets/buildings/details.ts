import type { BuildingRecipe } from '../../core/contracts'
import type { Forms } from './forms'
/** Frames reset to building centre, ground Y=0, front +Z. */
export interface Detail {
  wood: Forms
  glass: Forms
  recipe: BuildingRecipe
  eaves: number
  peak: number
  wall: number
  seam: number
  roof: number
  rib: number
  paint: number
  // Entrance centre X in metres
  doorX: number
  count: number
}
