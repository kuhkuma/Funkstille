import type { Save } from './types'
import { DAY } from '../systems/tide'
import { DISH_START } from '../story/story'
import { P } from '../world/layout'

const KEY = 'funkstille.slot.'
export const SLOTS = 3
export interface Settings {
  sound: boolean
  quality: 'low' | 'medium' | 'high'
  /** 3D-Pixel-Look: aus oder eine von drei Körnungen. */
  pixel: 'off' | 'fine' | 'medium' | 'coarse'
}
export function newSave(): Save {
  return {
    v: 1, chapter: 1, step: 0, flags: {}, items: {}, vars: { tide: 0.55, dish0: DISH_START[0], dish1: DISH_START[1], dish2: DISH_START[2] },
    notes: [], zones: [], char: 'mia', world: 'hier', x: P.start[0], z: P.start[1], biking: false,
    time: DAY * (8 / 24), freq: 91, lamp: false, played: 0, stamp: 0,
  }
}
export function loadSlot(i: number): Save | null {
  try {
    const raw = localStorage.getItem(KEY + i)
    const s = raw ? (JSON.parse(raw) as Save) : null
    return s && s.v === 1 ? s : null
  } catch {
    return null
  }
}
export function storeSlot(i: number, s: Save) {
  s.stamp = Date.now()
  try {
    localStorage.setItem(KEY + i, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
export const deleteSlot = (i: number) => localStorage.removeItem(KEY + i)
export function loadSettings(): Settings {
  try {
    return { sound: true, quality: 'medium', pixel: 'off', ...JSON.parse(localStorage.getItem('funkstille.settings') ?? '{}') }
  } catch {
    return { sound: true, quality: 'medium', pixel: 'off' }
  }
}
export const storeSettings = (s: Settings) => {
  try {
    localStorage.setItem('funkstille.settings', JSON.stringify(s))
  } catch {}
}
