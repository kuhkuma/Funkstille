export type CharId = 'mia' | 'tobi' | 'karla' | 'ole'
export type WorldId = 'hier' | 'drueben'
export const CHARS: CharId[] = ['mia', 'tobi', 'karla', 'ole']

/** Alles, was gespeichert wird. */
export interface Save {
  v: 1
  chapter: number
  step: number
  flags: Record<string, 1>
  items: Record<string, number>
  vars: Record<string, number>
  notes: string[]
  zones: string[]
  char: CharId
  world: WorldId
  x: number
  z: number
  biking: boolean
  time: number
  freq: number
  lamp: boolean
  played: number
  stamp: number
}
