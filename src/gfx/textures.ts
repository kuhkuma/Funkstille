import * as T from 'three'
import { random } from './mesh'

// Gemalte Oberflächen: helle Strukturbilder, die das Material mit der Bauteilfarbe einfärbt.
// Alles entsteht beim Start auf einer Zeichenfläche, es gibt keine Bilddateien.
type Draw = (g: CanvasRenderingContext2D, n: number, r: () => number) => void
function tex(draw: Draw, seed: number, meters: number, n = 256) {
  const c = document.createElement('canvas')
  c.width = c.height = n
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, n, n)
  draw(g, n, random(seed))
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.setScalar(1 / meters)
  t.anisotropy = 4
  t.colorSpace = T.SRGBColorSpace
  return t
}
const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`
const speckle = (g: CanvasRenderingContext2D, n: number, r: () => number, count: number, alpha: number, size = 2) => {
  for (let i = 0; i < count; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * alpha})`
    g.fillRect(r() * n, r() * n, 1 + r() * size, 1 + r() * size)
  }
}
const blotch = (g: CanvasRenderingContext2D, n: number, r: () => number, count: number, alpha: number, lo = 20, hi = 60) => {
  for (let i = 0; i < count; i++) {
    const x = r() * n,
      y = r() * n,
      s = lo + r() * (hi - lo)
    const dark = r() < 0.5
    for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
      const grd = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s)
      grd.addColorStop(0, dark ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`)
      grd.addColorStop(1, dark ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0)')
      g.fillStyle = grd
      g.fillRect(x + ox - s, y + oy - s, s * 2, s * 2)
    }
  }
}

export function textures() {
  return {
    plain: tex((g, n, r) => {
      g.fillStyle = grey(236)
      g.fillRect(0, 0, n, n)
      blotch(g, n, r, 14, 0.1)
      speckle(g, n, r, 1800, 0.07)
    }, 1, 2),
    /** Holzverschalung: waagerechte Bretter mit Schattenfuge. */
    siding: tex((g, n, r) => {
      const h = n / 6
      for (let i = 0; i < 6; i++) {
        const grd = g.createLinearGradient(0, i * h, 0, i * h + h)
        const f = 225 + r() * 25
        grd.addColorStop(0, grey(f))
        grd.addColorStop(0.8, grey(f - 22))
        grd.addColorStop(0.86, grey(90))
        grd.addColorStop(1, grey(120))
        g.fillStyle = grd
        g.fillRect(0, i * h, n, h)
      }
      speckle(g, n, r, 900, 0.07)
      g.fillStyle = grey(0, 0.12)
      for (let i = 0; i < 5; i++) g.fillRect(r() * n, Math.floor(r() * 6) * h, 1.5, h)
    }, 3, 1.1),
    brick: tex((g, n, r) => {
      g.fillStyle = grey(150)
      g.fillRect(0, 0, n, n)
      const h = n / 12,
        w = n / 5
      for (let row = 0; row < 12; row++)
        for (let i = -1; i < 6; i++) {
          const x = i * w + (row % 2 ? w / 2 : 0)
          g.fillStyle = grey(185 + r() * 70)
          g.fillRect(x + 1.5, row * h + 1.5, w - 3, h - 3)
          g.fillStyle = grey(0, 0.16)
          g.fillRect(x + 1.5, row * h + h - 4, w - 3, 2.5)
        }
      speckle(g, n, r, 2200, 0.1)
    }, 5, 1.5),
    /** Dachschindeln aus Bitumen. */
    shingle: tex((g, n, r) => {
      g.fillStyle = grey(110)
      g.fillRect(0, 0, n, n)
      const h = n / 8,
        w = n / 6
      for (let row = 0; row < 8; row++)
        for (let i = -1; i < 7; i++) {
          const x = i * w + (row % 2 ? w / 2 : 0),
            y = row * h
          const f = 170 + r() * 80
          const grd = g.createLinearGradient(0, y, 0, y + h)
          grd.addColorStop(0, grey(f * 0.7))
          grd.addColorStop(1, grey(f))
          g.fillStyle = grd
          g.fillRect(x + 1, y, w - 2, h - 1.5)
        }
      speckle(g, n, r, 3500, 0.14)
    }, 7, 1.6),
    wood: tex((g, n, r) => {
      const w = n / 5
      for (let i = 0; i < 5; i++) {
        g.fillStyle = grey(200 + r() * 50)
        g.fillRect(i * w, 0, w, n)
        g.strokeStyle = grey(0, 0.14)
        for (let k = 0; k < 6; k++) {
          const x = i * w + r() * w
          g.beginPath()
          g.moveTo(x, 0)
          g.bezierCurveTo(x + r() * 6 - 3, n / 3, x + r() * 6 - 3, (n * 2) / 3, x, n)
          g.stroke()
        }
        g.fillStyle = grey(0, 0.4)
        g.fillRect(i * w, 0, 2, n)
      }
    }, 9, 0.9),
    /** Gehwegplatten mit Fugen. */
    concrete: tex((g, n, r) => {
      g.fillStyle = grey(228)
      g.fillRect(0, 0, n, n)
      blotch(g, n, r, 10, 0.1)
      speckle(g, n, r, 4000, 0.1)
      g.fillStyle = grey(70, 0.8)
      g.fillRect(0, 0, n, 3)
      g.fillRect(0, 0, 3, n)
    }, 11, 1.5),
    asphalt: tex((g, n, r) => {
      g.fillStyle = grey(215)
      g.fillRect(0, 0, n, n)
      blotch(g, n, r, 16, 0.14)
      speckle(g, n, r, 9000, 0.2)
      g.strokeStyle = grey(0, 0.3)
      for (let i = 0; i < 4; i++) {
        g.beginPath()
        let x = r() * n,
          y = r() * n
        g.moveTo(x, y)
        for (let k = 0; k < 8; k++) g.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.3) * 40))
        g.stroke()
      }
    }, 13, 5),
    /** Rasen und Erde: fleckig, mit kurzen Halmen. */
    ground: tex((g, n, r) => {
      g.fillStyle = grey(214)
      g.fillRect(0, 0, n, n)
      blotch(g, n, r, 26, 0.16, 16, 50)
      for (let i = 0; i < 4200; i++) {
        const x = r() * n,
          y = r() * n
        g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.08 + r() * 0.18})`
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + (r() - 0.5) * 4, y - 2 - r() * 5)
        g.stroke()
      }
    }, 15, 4),
    bark: tex((g, n, r) => {
      g.fillStyle = grey(200)
      g.fillRect(0, 0, n, n)
      for (let i = 0; i < 240; i++) {
        g.strokeStyle = `rgba(${r() < 0.6 ? '0,0,0' : '255,255,255'},${0.12 + r() * 0.25})`
        g.lineWidth = 1 + r() * 3
        const x = r() * n,
          y = r() * n
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + (r() - 0.5) * 8, y + 20 + r() * 60)
        g.stroke()
      }
    }, 17, 1.2),
    leaf: tex((g, n, r) => {
      g.fillStyle = grey(205)
      g.fillRect(0, 0, n, n)
      for (let i = 0; i < 700; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.06 + r() * 0.16})`
        g.beginPath()
        g.ellipse(r() * n, r() * n, 3 + r() * 6, 2 + r() * 3, r() * 3, 0, 7)
        g.fill()
      }
    }, 19, 1.4),
    /** Vier Fenster in einem Bild: Gardinen, Sprossen, mal warm, mal kalt wie ein Fernseher. */
    window: (() => {
      const t = tex((g, n, r) => {
        const s = n / 2
        for (let k = 0; k < 4; k++) {
          const ox = (k % 2) * s,
            oy = Math.floor(k / 2) * s
          const cold = k === 3
          const grd = g.createRadialGradient(ox + s / 2, oy + s * 0.55, 4, ox + s / 2, oy + s / 2, s * 0.8)
          grd.addColorStop(0, cold ? '#cfe2ff' : '#fff0c0')
          grd.addColorStop(1, cold ? '#5878b0' : k === 1 ? '#d8782a' : '#e0963a')
          g.fillStyle = grd
          g.fillRect(ox, oy, s, s)
          g.fillStyle = 'rgba(255,248,230,.55)'
          for (const q of [0, 1]) {
            g.beginPath()
            g.moveTo(ox + (q ? s : 0), oy)
            g.quadraticCurveTo(ox + (q ? s * 0.55 : s * 0.45), oy + s * 0.25, ox + (q ? s * 0.84 : s * 0.16), oy + s)
            g.lineTo(ox + (q ? s : 0), oy + s)
            g.fill()
          }
          g.fillStyle = 'rgba(50,25,10,.55)'
          if (k === 0) g.fillRect(ox + s * 0.4, oy + s * 0.7, s * 0.12, s * 0.3)
          if (k === 2) g.fillRect(ox + s * 0.56, oy + s * 0.5, s * 0.16, s * 0.5)
          g.fillStyle = '#f4f0e4'
          g.fillRect(ox + s / 2 - 3, oy, 6, s)
          g.fillRect(ox, oy + s * 0.42 - 3, s, 6)
          void r
        }
      }, 21, 1)
      t.wrapS = t.wrapT = T.ClampToEdgeWrapping
      t.repeat.setScalar(1)
      return t
    })(),
  }
}
