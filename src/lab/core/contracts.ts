import type { BufferGeometry } from 'three'
export const kinds = [
  'fisher',
  'cottage',
  'cafe',
  'barn',
  'workshop',
  'warehouse',
  'tower',
  'boathouse',
  'bakery',
  'post',
  'inn',
  'florist',
  'bookshop',
  'apothecary',
  'chapel',
  'station',
  'mill',
  'school',
  'firehouse',
  'townhall',
] as const
export type Kind = (typeof kinds)[number]
export type Light = 'day' | 'gold' | 'night'
export type Quality = 'low' | 'medium' | 'high'
export type View = 'village' | 'gallery' | 'stress'
export interface BuildingRecipe {
  schemaVersion: 2
  facade: 'boards' | 'plaster' | 'timber' | 'brick'
  windows: 'cross' | 'grid' | 'plain'
  extension: 'none' | 'canopy' | 'porch'
  roof: 'gable' | 'gambrel' | 'pyramid'
  archetype: Kind
  seed: number
  width: number
  depth: number
  floors: number
  variant: 0 | 1 | 2
  palette: string
  roofPitch: number
}
export type Point = [number, number] // x,z
export type Path = { points: Point[]; water: boolean }
export type Model = { solid: BufferGeometry; glass?: BufferGeometry }
export interface Stats {
  fps: number
  p50: number
  p95: number
  p99: number
  calls: number
  triangles: number
  visible: number
  geometries: number
  textures: number
  agents: number
  ticks: number
  houses: number
  plants: number
}
export interface State {
  view: View
  light: Light
  quality: Quality
  debug: boolean
  selected: BuildingRecipe | null
  ortho: boolean
}
export interface Actions {
  view(v: View): void
  light(v: Light): void
  quality(v: Quality): void
  debug(): void
  reset(): void
  projection(): void
  zoom(factor: number): void
  select(kind: Kind | null): void
  reopen(): void
  load(recipe: BuildingRecipe): void
  edit(recipe: BuildingRecipe): void
}
export function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
