import type { CharId, WorldId } from '../core/types'
import type { Solid } from './layout'

const CELL = 12
/** Gedrehte Rechtecke in einem groben Raster. Kreis wird hinausgeschoben. */
export class Colliders {
  private grid = new Map<number, Solid[]>()
  private key = (cx: number, cz: number) => cx * 4096 + cz
  add(s: Solid) {
    const r = Math.hypot(s.w, s.d) / 2
    for (let cx = Math.floor((s.x - r) / CELL); cx <= Math.floor((s.x + r) / CELL); cx++)
      for (let cz = Math.floor((s.z - r) / CELL); cz <= Math.floor((s.z + r) / CELL); cz++) {
        const k = this.key(cx, cz)
        if (!this.grid.has(k)) this.grid.set(k, [])
        this.grid.get(k)!.push(s)
      }
  }
  /** Liefert die korrigierte Position. `blocked` nennt die Sonderfähigkeit, die hier fehlte. */
  resolve(
    x: number,
    z: number,
    r: number,
    who: { char: CharId; foot: boolean; flags: Record<string, 1>; world: WorldId },
  ) {
    let blocked: CharId | 'gate' | undefined
    for (let pass = 0; pass < 2; pass++) {
      const list = this.grid.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL)))
      if (!list) break
      for (const s of list) {
        if (s.off && who.flags[s.off]) continue
        if (s.world && s.world !== who.world) continue
        if (s.pass && s.pass === who.char && who.foot) continue
        const c = Math.cos(s.yaw ?? 0),
          n = Math.sin(s.yaw ?? 0)
        const dx = x - s.x,
          dz = z - s.z
        // In das Koordinatensystem des Rechtecks drehen.
        const lx = c * dx - n * dz,
          lz = n * dx + c * dz
        const hx = s.w / 2 + r,
          hz = s.d / 2 + r
        if (Math.abs(lx) >= hx || Math.abs(lz) >= hz) continue
        const px = hx - Math.abs(lx),
          pz = hz - Math.abs(lz)
        let ox = 0,
          oz = 0
        if (px < pz) ox = Math.sign(lx || 1) * px
        else oz = Math.sign(lz || 1) * pz
        x += c * ox + n * oz
        z += -n * ox + c * oz
        if (s.pass) blocked = s.pass
        else if (s.off) blocked = 'gate'
      }
    }
    return { x, z, blocked }
  }
}
