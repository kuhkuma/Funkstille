import type { Save } from '../core/types'

export const CYCLE = 520 // Sekunden von Ebbe zu Ebbe
export const DAY = 1040 // ein Tag = zwei Tiden
const OPEN = 0.218 // Anteil um Niedrigwasser, in dem der Durchgang offen ist

export interface Tide {
  level: number // −1 Niedrigwasser … +1 Hochwasser
  rising: boolean
  ebbe: boolean
  secondsToChange: number // bis Flut (bei Ebbe) bzw. bis Ebbe
  day: number // 0…1, 0 = Mitternacht
  clock: string
}
const rate = (s: Save) => (s.flags.springflut && !s.flags.station_aus ? 1.4 : 1) * (s.world === 'drueben' ? 0.5 : 1)

export function advance(s: Save, dt: number) {
  if (s.vars.endlauf > 0) return // im Finale steht die Uhr
  const r = rate(s)
  s.time += dt * r
  s.vars.tide = ((s.vars.tide ?? 0.55) + (dt * r) / CYCLE) % 1
}
export function read(s: Save): Tide {
  const p = s.vars.tide ?? 0.55
  const level = -Math.cos(p * Math.PI * 2)
  const ebbe = p < OPEN || p > 1 - OPEN || s.vars.endlauf > 0
  const left = ebbe ? (p < 0.5 ? OPEN - p : 1 + OPEN - p) : 1 - OPEN - p
  const day = (s.time / DAY) % 1
  const minutes = Math.floor(day * 1440)
  return {
    level,
    rising: p < 0.5,
    ebbe,
    secondsToChange: (left * CYCLE) / rate(s),
    day,
    clock: `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(Math.floor((minutes % 60) / 10) * 10).padStart(2, '0')}`,
  }
}
/** Am Lager ausruhen, bis das Wasser weg ist. */
export function waitForEbb(s: Save) {
  const p = s.vars.tide ?? 0.55
  const target = 1 - OPEN + 0.01
  const skip = p > target || p < OPEN ? 0 : target - p
  s.vars.tide = (p + skip) % 1
  s.time += skip * CYCLE
}
