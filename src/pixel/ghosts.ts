// Schatten: gehen ihre Runde, sehen schlecht, folgen Licht. Reine Spielregeln, keine Darstellung.
export interface Ghost { x: number; y: number; dir: number; leg: number; step: number; alert: number; mode: 'runde' | 'jagd' | 'suche' | 'licht'; wait: number; path: [number, number][]; tx: number; ty: number }
export interface Prey { x: number; y: number; light: boolean; reed: boolean; moving: boolean }
export interface Lure { x: number; y: number; left: number }

type Route = { path: [number, number][]; x: number; y: number }
const YARD: Route[] = [
  { path: [[832, 360], [832, 770]], x: 832, y: 740 },
  { path: [[330, 480], [1480, 480]], x: 420, y: 480 },
]
const ROUTES: Route[] = [
  { path: [[1010, 575], [1530, 575]], x: 1500, y: 575 },
  { path: [[1060, 850], [1570, 850]], x: 1420, y: 850 },
  { path: [[430, 575], [900, 575]], x: 840, y: 575 },
]
export const spawn = (place = 'deich'): Ghost[] => (place === 'schrott' ? YARD : ROUTES).map(({ path, x, y }) => ({ x, y, dir: -1, leg: 0, step: 0, alert: 0, mode: 'runde', wait: 0, path, tx: x, ty: y }))
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, (ay - by) * 1.3)

/** Wie weit ein Schatten Mia bemerkt: Licht verrät sie, Schilf verbirgt sie. */
export const range = (p: Prey) => (p.reed ? (p.light ? 130 : 0) : p.light ? 250 : p.moving ? 115 : 90)

/** Ein Zeitschritt. Liefert, was gerade passiert ist. */
export function roam(list: Ghost[], p: Prey, lure: Lure | null, dt: number) {
  let seen = false, caught = false, danger = 0
  for (const [i, q] of list.entries()) {
    const d = dist(q.x, q.y, p.x, p.y), ahead = Math.sign(p.x - q.x) === q.dir
    const r = range(p) * (ahead ? 1 : 0.7)
    const visible = d < r || (q.mode === 'jagd' && d < 95 && !p.reed) || (q.mode === 'jagd' && d < 60)
    const near = lure && dist(q.x, q.y, lure.x, lure.y)
    if (lure && near! < (q.mode === 'jagd' ? 280 : 680)) { q.mode = 'licht'; q.tx = lure.x + [-44, 40, 0][i % 3]; q.ty = lure.y; q.alert = Math.max(0, q.alert - dt) }
    else if (q.mode === 'licht') { q.mode = 'suche'; q.wait = 1.5 }
    if (q.mode !== 'licht') {
      if (visible) q.alert = Math.min(1, q.alert + dt * (0.5 + 1.5 * (1 - Math.min(1, d / Math.max(1, r)))))
      else q.alert = Math.max(0, q.alert - dt * 0.4)
      if (q.alert >= 1 && q.mode !== 'jagd') { q.mode = 'jagd'; seen = true }
      if (q.mode === 'jagd') {
        if (visible) { q.tx = p.x; q.ty = p.y; q.wait = 2 }
        else if (dist(q.x, q.y, q.tx, q.ty) < 14) { q.mode = 'suche'; q.wait = 2.2 }
      }
      if (q.mode === 'suche' && (q.wait -= dt) <= 0) q.mode = 'runde'
      if (q.mode === 'runde') {
        [q.tx, q.ty] = q.path[q.leg]
        if (dist(q.x, q.y, q.tx, q.ty) < 8) { q.leg = (q.leg + 1) % q.path.length; q.wait = 0 }
      }
      if (d < 44 && q.mode === 'jagd') caught = true
      danger = Math.max(danger, q.alert, d < 260 ? (1 - d / 260) * 0.5 : 0)
    }
    const speed = q.mode === 'jagd' ? 172 : q.mode === 'licht' ? 105 : q.mode === 'suche' ? 0 : 58
    const dx = q.tx - q.x, dy = q.ty - q.y, l = Math.hypot(dx, dy)
    if (l > 6 && speed) {
      const go = Math.min(l, speed * dt)
      q.x += (dx / l) * go; q.y += (dy / l) * go * 0.8; q.step += go * 0.022
      if (Math.abs(dx) > 12) q.dir = Math.sign(dx)
    }
  }
  return { seen, caught, danger }
}
