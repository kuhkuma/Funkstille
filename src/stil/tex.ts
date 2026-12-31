import * as T from 'three'

// Prozedurale Texturen: alles wird beim Start gemalt, es gibt keine Bilddateien.
type Draw = (g: CanvasRenderingContext2D, n: number, rnd: () => number) => void
function rng(seed: number) {
  let s = seed >>> 0
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}
export function tex(draw: Draw, seed = 1, n = 256, srgb = true) {
  const c = document.createElement('canvas')
  c.width = c.height = n
  draw(c.getContext('2d')!, n, rng(seed))
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  if (srgb) t.colorSpace = T.SRGBColorSpace
  return t
}
const shade = (hex: number, f: number) => '#' + new T.Color(hex).multiplyScalar(f).getHexString()
const speckle = (g: CanvasRenderingContext2D, n: number, r: () => number, count: number, alpha: number) => {
  for (let i = 0; i < count; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * alpha})`
    g.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2)
  }
}
export const brick = (base: number, mortar: number, seed = 3) =>
  tex((g, n, r) => {
    g.fillStyle = shade(mortar, 1)
    g.fillRect(0, 0, n, n)
    const h = n / 12,
      w = n / 5
    for (let row = 0; row < 12; row++)
      for (let i = -1; i < 6; i++) {
        const x = i * w + (row % 2 ? w / 2 : 0)
        g.fillStyle = shade(base, 0.72 + r() * 0.5)
        g.fillRect(x + 1.5, row * h + 1.5, w - 3, h - 3)
        g.fillStyle = 'rgba(255,255,255,.07)'
        g.fillRect(x + 1.5, row * h + 1.5, w - 3, 2)
        g.fillStyle = 'rgba(0,0,0,.18)'
        g.fillRect(x + 1.5, row * h + h - 4, w - 3, 2.5)
      }
    speckle(g, n, r, 2500, 0.1)
  }, seed)
export const tiles = (base: number, seed = 5) =>
  tex((g, n, r) => {
    g.fillStyle = shade(base, 0.35)
    g.fillRect(0, 0, n, n)
    const h = n / 8,
      w = n / 8
    for (let row = 0; row < 8; row++)
      for (let i = -1; i < 9; i++) {
        const x = i * w + (row % 2 ? w / 2 : 0),
          y = n - (row + 1) * h
        const grd = g.createLinearGradient(0, y, 0, y + h)
        const f = 0.7 + r() * 0.5
        grd.addColorStop(0, shade(base, f * 0.6))
        grd.addColorStop(1, shade(base, f * 1.15))
        g.fillStyle = grd
        g.beginPath()
        g.roundRect(x + 1, y, w - 2, h + 3, [0, 0, w / 2.4, w / 2.4])
        g.fill()
      }
    speckle(g, n, r, 1500, 0.1)
  }, seed)
export const cobble = (base: number, seed = 7) =>
  tex((g, n, r) => {
    g.fillStyle = shade(base, 0.3)
    g.fillRect(0, 0, n, n)
    const s = n / 8
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 9; i++) {
        const x = i * s + (j % 2 ? s / 2 : 0) + r() * 3,
          y = j * s + r() * 3
        const f = 0.7 + r() * 0.55
        const grd = g.createRadialGradient(x + s * 0.4, y + s * 0.35, 1, x + s / 2, y + s / 2, s * 0.7)
        grd.addColorStop(0, shade(base, f * 1.25))
        grd.addColorStop(1, shade(base, f * 0.7))
        g.fillStyle = grd
        g.beginPath()
        g.roundRect(x + 2, y + 2, s - 4 - r() * 3, s - 4 - r() * 3, 7)
        g.fill()
      }
  }, seed)
export const asphalt = (base: number, seed = 9) =>
  tex((g, n, r) => {
    g.fillStyle = shade(base, 1)
    g.fillRect(0, 0, n, n)
    speckle(g, n, r, 9000, 0.16)
    g.strokeStyle = 'rgba(0,0,0,.35)'
    for (let i = 0; i < 5; i++) {
      g.beginPath()
      let x = r() * n,
        y = r() * n
      g.moveTo(x, y)
      for (let k = 0; k < 8; k++) g.lineTo((x += (r() - 0.5) * 50), (y += (r() - 0.3) * 40))
      g.stroke()
    }
  }, seed)
/** Rauheit: dunkle Flecken sind Pfützen. */
export const puddles = (seed = 11) =>
  tex(
    (g, n, r) => {
      g.fillStyle = '#b0b0b0'
      g.fillRect(0, 0, n, n)
      for (let i = 0; i < 14; i++) {
        const x = r() * n,
          y = r() * n,
          s = 14 + r() * 46
        for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
          const grd = g.createRadialGradient(x + ox, y + oy, s * 0.3, x + ox, y + oy, s)
          grd.addColorStop(0, 'rgba(8,8,8,1)')
          grd.addColorStop(1, 'rgba(8,8,8,0)')
          g.fillStyle = grd
          g.beginPath()
          g.ellipse(x + ox, y + oy, s, s * (0.5 + r() * 0.4), r() * 3, 0, 7)
          g.fill()
        }
      }
    },
    seed,
    256,
    false,
  )
export const planks = (base: number, seed = 13) =>
  tex((g, n, r) => {
    const w = n / 6
    for (let i = 0; i < 6; i++) {
      g.fillStyle = shade(base, 0.75 + r() * 0.45)
      g.fillRect(i * w, 0, w, n)
      g.strokeStyle = 'rgba(0,0,0,.22)'
      for (let k = 0; k < 7; k++) {
        const x = i * w + r() * w
        g.beginPath()
        g.moveTo(x, 0)
        g.bezierCurveTo(x + r() * 6 - 3, n / 3, x + r() * 6 - 3, (n * 2) / 3, x, n)
        g.stroke()
      }
      g.fillStyle = 'rgba(0,0,0,.5)'
      g.fillRect(i * w, 0, 2, n)
    }
  }, seed)
export const grass = (seed = 15) =>
  tex((g, n, r) => {
    g.fillStyle = '#2f4a30'
    g.fillRect(0, 0, n, n)
    for (let i = 0; i < 5000; i++) {
      const x = r() * n,
        y = r() * n
      g.strokeStyle = `hsla(${95 + r() * 40},${25 + r() * 25}%,${14 + r() * 22}%,.8)`
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + (r() - 0.5) * 5, y - 3 - r() * 7)
      g.stroke()
    }
  }, seed)
export const bark = (seed = 17) =>
  tex((g, n, r) => {
    g.fillStyle = '#3a2e26'
    g.fillRect(0, 0, n, n)
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '120,100,80'},${0.15 + r() * 0.3})`
      g.lineWidth = 1 + r() * 3
      const x = r() * n
      g.beginPath()
      g.moveTo(x, r() * n)
      g.lineTo(x + (r() - 0.5) * 8, r() * n)
      g.stroke()
    }
  }, seed)
/** Erleuchtetes Fenster mit Gardine und Sprossen. */
export const windowLit = (seed = 19, warm = true) =>
  tex(
    (g, n, r) => {
      const grd = g.createRadialGradient(n / 2, n * 0.55, 5, n / 2, n / 2, n * 0.8)
      grd.addColorStop(0, warm ? '#ffe2a0' : '#bfd8ff')
      grd.addColorStop(1, warm ? '#c8742a' : '#4a6a9a')
      g.fillStyle = grd
      g.fillRect(0, 0, n, n)
      g.fillStyle = 'rgba(255,245,220,.5)'
      for (const s of [0, 1]) {
        g.beginPath()
        g.moveTo(s ? n : 0, 0)
        g.quadraticCurveTo(s ? n * 0.55 : n * 0.45, n * 0.25, s ? n * 0.86 : n * 0.14, n)
        g.lineTo(s ? n : 0, n)
        g.fill()
      }
      g.fillStyle = 'rgba(40,20,10,.55)'
      if (r() < 0.6) g.fillRect(n * 0.38, n * 0.72, n * 0.14, n * 0.28) // Blumentopf oder Gestalt
      g.fillStyle = '#e9e4d6'
      g.fillRect(n / 2 - 4, 0, 8, n)
      g.fillRect(0, n * 0.4 - 4, n, 8)
    },
    seed,
    128,
  )
