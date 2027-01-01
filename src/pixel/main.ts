// Funkstille – Pixel-Test: eine gemalte Szene schräg von oben, unabhängig vom 3D-Spiel.
import { advance, read, waitForEbb } from '../systems/tide'
import type { Save } from '../core/types'
import { CHIMNEYS, GATE, H, LAMP, LAMP_BASE, W, WINDOWS, inside, sizeAt } from './scene'

const el = (id: string) => document.getElementById(id)!
const canvas = el('c') as HTMLCanvasElement
const g = canvas.getContext('2d', { alpha: false })!
const FW = 264, FH = 256, MIA = 0.5 // Feld im Figurenbild und Größe in der Szene
const ORDER = [[0, 1, 2, 3], [0, 3, 2, 1], [2, 0, 1, 3]] // Tretfolge: Seite, vorn, hinten
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

// Nur die Felder, die die Gezeiten des Hauptspiels brauchen. Start kurz vor Ebbe.
const save = { time: 715, world: 'deichhaven', flags: {}, vars: { tide: 0.735 } } as unknown as Save
const s = { x: 520, y: 760, vx: 0, vy: 0, look: 0, flip: 1, pedal: 0, there: 0, target: 0, signal: 0, t: 0, camX: 0, camY: 0, edge: 0, visits: 0 }
const keys = new Set<string>()
const stick = { id: -1, x0: 0, y0: 0, x: 0, y: 0 }
let vw = 0, vh = 0, px = 1, zoom = 2 // zoom = Gerätepunkte je Bildpunkt

function resize() {
  px = Math.min(devicePixelRatio || 1, 3)
  vw = canvas.width = Math.round(innerWidth * px)
  vh = canvas.height = Math.round(innerHeight * px)
  // Halbe Stufen halten die Pixel gleichmäßig; die Szene füllt immer den ganzen Schirm.
  zoom = Math.max(1, Math.round((vh / (vh > vw ? H : 560)) * 2) / 2)
  while (W * zoom < vw || H * zoom < vh) zoom += 0.5
  restPad()
}

// ---------- Eingabe ----------
const MOVE: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
}
addEventListener('keydown', (e) => {
  if (MOVE[e.code]) { keys.add(e.code); e.preventDefault() }
  if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') && !e.repeat && document.activeElement?.id !== 'tide') { e.preventDefault(); talk() }
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => { keys.clear(); endStick() })
document.addEventListener('contextmenu', (e) => e.preventDefault())
function showPad(x: number, y: number, dx = 0, dy = 0) {
  el('pad').style.left = `${x}px`; el('pad').style.top = `${y}px`
  el('knob').style.transform = `translate(${dx * 40}px, ${dy * 40}px)`
}
const restPad = () => showPad(100, innerHeight - 92)
function endStick() { stick.id = -1; stick.x = stick.y = 0; restPad() }
canvas.addEventListener('pointerdown', (e) => {
  if (stick.id >= 0 || e.clientX > innerWidth * 0.65) return
  stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY
  canvas.setPointerCapture(e.pointerId); showPad(e.clientX, e.clientY)
})
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) return
  const dx = (e.clientX - stick.x0) / 46, dy = (e.clientY - stick.y0) / 46, l = Math.max(1, Math.hypot(dx, dy))
  stick.x = dx / l; stick.y = dy / l
  showPad(stick.x0, stick.y0, stick.x, stick.y)
})
for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, (e) => e.pointerId === stick.id && endStick())
el('talk').addEventListener('click', talk)
el('tide').addEventListener('click', () => {
  if (read(save).ebbe) return say('Es ist Ebbe. Der Weg am Deich ist offen.')
  waitForEbb(save); say('Mia wartet, bis das Wasser abläuft.')
})

let sayTimer = 0
function say(text: string, seconds = 4) { el('say').textContent = text; el('say').classList.add('on'); sayTimer = seconds }

/** Funken: Nur am Deichtor und nur bei Ebbe kippt die Welt – und an derselben Stelle zurück. */
function talk() {
  if (Math.abs(s.target - s.there) > 0.02) return
  if (s.signal < 0.8) return say(s.target ? 'Nur Rauschen. Am Deichtor war die Stimme klar.' : 'Nur Rauschen. Vielleicht ist das Signal am Deich besser.')
  if (!s.target && !read(save).ebbe) return say('„… warte … das Wasser … bei Ebbe …“')
  s.target = s.target ? 0 : 1
  save.world = (s.target ? 'drueben' : 'deichhaven') as Save['world']
  if (s.target) { s.visits++; say(s.visits > 1 ? '„Mia? Du bist wieder da …“' : '„Mia? Kannst du mich hören? Ich bin noch hier …“', 6) } else say('Die Lichter sind wieder an.')
}

// ---------- Leben im Bild ----------
const leaves = Array.from({ length: 34 }, () => ({ x: rnd(0, W), y: rnd(0, H), p: rnd(0, 6), v: rnd(22, 48), c: Math.floor(rnd(0, 4)) }))
const LEAF = ['#d8701c', '#e8a02e', '#b8401e', '#c8862a']
const fog = Array.from({ length: 11 }, (_, i) => ({ x: rnd(0, W), y: i < 5 ? rnd(150, 330) : rnd(600, 880), r: rnd(200, 380), v: rnd(6, 17) * (i % 2 ? 1 : -0.7) }))
const smoke = CHIMNEYS.flatMap(([x, y]) => [0, 1, 2, 3, 4].map((i) => ({ x, y, age: i / 5 })))
const blob = (rgb: string) => {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const k = c.getContext('2d')!, r = k.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.4, `rgba(${rgb},.38)`); r.addColorStop(1, `rgba(${rgb},0)`)
  k.fillStyle = r; k.fillRect(0, 0, 128, 128); return c
}
const WARM = blob('255,168,72'), COLD = blob('150,205,255'), MIST = blob('176,196,222'), BEAM = blob('255,222,150'), DARK = blob('4,6,14')
const puff = (im: HTMLCanvasElement, x: number, y: number, rx: number, ry: number, a: number) => {
  if (a <= 0.003) return
  g.globalAlpha = Math.min(1, a); g.drawImage(im, x - rx, y - ry, rx * 2, ry * 2)
}
const noise = (t: number, k: number) => Math.sin(t * 7.1 + k) * Math.sin(t * 2.3 + k * 1.7) * Math.sin(t * 13.7 + k * 0.3)
const ease = (v: number) => v * v * (3 - 2 * v)

type Art = Record<'hier' | 'drueben' | 'vorn_hier' | 'vorn_drueben' | 'laterne_hier' | 'laterne_drueben' | 'flut' | 'mia' | 'mia_drueben', HTMLImageElement>
let art: Art

function move(dt: number) {
  let ix = stick.x, iy = stick.y
  for (const k of keys) { ix += MOVE[k][0]; iy += MOVE[k][1] }
  const l = Math.hypot(ix, iy)
  if (l > 1) { ix /= l; iy /= l }
  if (l < 0.18 || Math.abs(s.target - s.there) > 0.5) ix = iy = 0
  // Sanft anfahren, ausrollen. In die Tiefe ist der Weg perspektivisch verkürzt.
  const k = 1 - Math.exp(-dt * (ix || iy ? 4.2 : 3))
  s.vx += (ix * 250 - s.vx) * k; s.vy += (iy * 165 - s.vy) * k
  const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt
  if (inside(nx, ny)) { s.x = nx; s.y = ny }
  else if (Math.abs(s.vx) > 1 && inside(nx, s.y)) { s.x = nx; s.vy *= 0.5 }
  else if (Math.abs(s.vy) > 1 && inside(s.x, ny)) { s.y = ny; s.vx *= 0.5 }
  else { // an schrägen Kanten entlanggleiten
    const slide = ([[0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]] as const).find(([a, b]) => a * s.vx + b * s.vy > 12 && inside(s.x + a * 70 * dt, s.y + b * 70 * dt))
    if (slide) { s.x += slide[0] * 70 * dt; s.y += slide[1] * 70 * dt } else s.vx = s.vy = 0
  }
  const cx = Math.max(66, Math.min(W - 66, s.x)), cy = Math.min(926, s.y)
  if (cx !== s.x || cy !== s.y) {
    s.x = cx; s.y = cy
    if (s.edge <= 0) say('Hier geht es später zum nächsten Ort.')
    s.edge = 5
  }
  s.edge -= dt
  const speed = Math.hypot(s.vx, s.vy * 1.5)
  if (speed > 14) {
    if (Math.abs(ix) + Math.abs(iy) > 0.1) {
      // Kleine Schwelle, damit die Ansicht bei schräger Fahrt nicht hin und her springt.
      const side = Math.abs(ix) * (s.look === 0 ? 1.35 : 0.85) > Math.abs(iy)
      s.look = side ? 0 : iy > 0 ? 1 : 2
      if (side) s.flip = ix < 0 ? -1 : 1
    }
    s.pedal += speed * dt * 0.03
  }
}

function drawMia(there: number) {
  const size = sizeAt(s.y) * MIA, w = FW * size, h = FH * size
  const f = s.look * 4 + ORDER[s.look][Math.floor(s.pedal) % 4]
  const flip = s.look === 0 ? s.flip : 1
  const put = (im: HTMLImageElement, a: number, mirror: boolean) => {
    if (a <= 0.01) return
    g.save(); g.translate(s.x, s.y); g.scale(flip, mirror ? -0.8 : 1); g.globalAlpha = a
    g.drawImage(im, f * FW, 0, FW, FH, -w / 2, -h, w, h); g.restore()
  }
  put(art.mia, 0.2 * (1 - there), true) // Spiegelung auf dem nassen Pflaster
  puff(DARK, s.x, s.y - 2, s.look ? 24 * size * 2 : w * 0.5, 9, 0.75)
  put(art.mia, 1, false); put(art.mia_drueben, there, false)
  // Fahrradlampe.
  const im = there > 0.5 ? COLD : BEAM, a = 0.62 + 0.06 * noise(s.t, 2)
  g.globalCompositeOperation = 'lighter'
  if (s.look === 0) {
    puff(im, s.x + flip * w * 0.34, s.y - h * 0.5, 13, 13, 0.9)
    for (const [d, r] of [[75, 42], [118, 58], [168, 72]]) puff(im, s.x + flip * (w * 0.3 + d) * size * 2, s.y - 2, r, r * 0.3, a * 0.5)
  } else if (s.look === 1) {
    puff(im, s.x, s.y - h * 0.44, 17, 17, 0.95)
    for (const [d, r] of [[24, 30], [52, 42]]) puff(im, s.x, s.y + d, r, r * 0.62, a * 0.5)
  } else for (const [d, r] of [[46, 26], [82, 32]]) puff(im, s.x, s.y - h * 0.3 - d, r, r * 0.7, a * 0.32)
  g.globalCompositeOperation = 'source-over'
}

let last = 0
function frame(now: number) {
  step(Math.min(0.05, (now - last) / 1000 || 0)); last = now
  requestAnimationFrame(frame)
}
function step(dt: number) {
  s.t += dt
  advance(save, dt)
  const tide = read(save)
  move(dt)
  s.signal = Math.max(0, 1 - Math.hypot(s.x - GATE[0], (s.y - GATE[1]) * 1.1) / 430)
  s.there += Math.sign(s.target - s.there) * Math.min(Math.abs(s.target - s.there), dt / 1.8)
  if (s.target && !tide.ebbe) { s.target = 0; save.world = 'deichhaven' as Save['world']; say('Die Flut kommt. Das Drüben lässt Mia los.', 5) }
  const there = ease(s.there), here = 1 - there

  // Kamera folgt weich, schaut voraus und rastet auf ganze Gerätepunkte ein.
  const viewW = vw / zoom, viewH = vh / zoom
  const gx = Math.max(0, Math.min(W - viewW, s.x + s.vx * 0.3 - viewW / 2)), gy = Math.max(0, Math.min(H - viewH, s.y - 50 + s.vy * 0.3 - viewH * 0.55))
  const k = dt ? 1 - Math.exp(-dt * 3.4) : 1
  s.camX += (gx - s.camX) * k; s.camY += (gy - s.camY) * k
  g.setTransform(zoom, 0, 0, zoom, -Math.round(s.camX * zoom), -Math.round(s.camY * zoom))
  g.imageSmoothingEnabled = zoom < 1.5
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1

  if (here > 0) {
    g.drawImage(art.hier, 0, 0)
    g.globalAlpha = Math.max(0, (tide.level + 0.45) / 1.45) * 0.85 // Watt läuft voll
    g.drawImage(art.flut, Math.sin(s.t * 0.4) > 0 ? 0 : -1, 0)
  }
  if (there > 0) { g.globalAlpha = there; g.drawImage(art.drueben, 0, 0) }
  g.imageSmoothingEnabled = true
  for (const q of smoke) {
    q.age += dt / 5.5; if (q.age > 1) q.age -= 1
    puff(MIST, q.x + q.age * 26 + Math.sin(q.age * 5 + q.y) * 5, q.y - q.age * 62, 6 + q.age * 17, 6 + q.age * 13, here * 0.34 * Math.sin(q.age * Math.PI))
  }
  // Hinterer Nebel zieht über den Deich.
  const mist = (from: number, to: number) => {
    for (const f of fog.slice(from, to)) {
      f.x += f.v * dt; if (f.x > W + f.r) f.x = -f.r; if (f.x < -f.r) f.x = W + f.r
      puff(MIST, f.x, f.y, f.r, f.r * 0.2, 0.2 + there * 0.2)
    }
  }
  mist(0, 5)
  // Fenster und Laterne.
  g.globalCompositeOperation = 'lighter'
  const lights = (front: boolean) => WINDOWS.forEach(([x, y, r], i) => (y > 800) === front && puff(WARM, x, y, r, r, here * (0.3 + 0.14 * noise(s.t * 0.5, i * 3.1))))
  lights(false)
  const flick = noise(s.t * 0.7, 9) > 0.5 ? 0.35 : 0.9 + 0.1 * noise(s.t, 1)
  puff(WARM, LAMP[0], LAMP[1], 105, 105, here * 0.62 * flick)
  puff(WARM, LAMP[0], 720, 150, 58, here * 0.34 * flick)
  // Im Drüben glimmt die Laterne auf, wenn das Signal stark wird.
  puff(COLD, LAMP[0], LAMP[1], 80, 80, there * (noise(s.t * 1.8, 4) > 0.08 ? 0.5 : 0.04) * (0.25 + s.signal))
  puff(COLD, GATE[0], GATE[1] - 40, 95, 60, Math.max(0, s.signal - 0.55) * (tide.ebbe ? 0.95 : 0.2) * (0.75 + 0.25 * Math.sin(s.t * 3)))
  g.globalCompositeOperation = 'source-over'

  g.imageSmoothingEnabled = true
  const lamp = () => {
    g.imageSmoothingEnabled = zoom < 1.5
    g.globalAlpha = 1; g.drawImage(art.laterne_hier, 1080, 430)
    if (there > 0) { g.globalAlpha = there; g.drawImage(art.laterne_drueben, 1080, 430) }
    g.imageSmoothingEnabled = true
  }
  drawMia(there)
  if (s.y < LAMP_BASE && Math.abs(s.x - LAMP[0]) < 110) lamp()
  // Vordergrund: Dächer, Hecken und Mauern südlich der Straße.
  g.imageSmoothingEnabled = zoom < 1.5
  if (here > 0) { g.globalAlpha = there > 0 ? here : 1; g.drawImage(art.vorn_hier, 0, 620) }
  if (there > 0) { g.globalAlpha = there; g.drawImage(art.vorn_drueben, 0, 620) }
  g.globalCompositeOperation = 'lighter'; lights(true); g.globalCompositeOperation = 'source-over'
  mist(5, 11)

  // Blätter in ganzen Pixeln – im Drüben nur noch fahle Flocken.
  for (const q of leaves) {
    q.p += dt * 2.2; q.y += q.v * dt * (1 - there * 0.55); q.x += (26 + Math.sin(s.t * 1.2 + q.p) * 34) * dt
    if (q.y > H + 8) { q.y = -8; q.x = rnd(-60, W) } if (q.x > W + 8) q.x = -8
    const x = Math.round(q.x / 2) * 2, y = Math.round(q.y / 2) * 2
    g.globalAlpha = 0.95
    if (there > 0.5) { g.fillStyle = '#a9b9c9'; g.fillRect(x, y, 2, 2); continue }
    g.fillStyle = LEAF[q.c]
    if (Math.sin(q.p) > 0) { g.fillRect(x - 2, y, 6, 2); g.fillRect(x, y - 2, 2, 6) } else { g.fillRect(x, y, 4, 2); g.fillRect(x + 2, y + 2, 2, 2) }
  }
  // Rand abdunkeln.
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1
  const v = g.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.5, vw / 2, vh / 2, Math.max(vw, vh) * 0.68)
  v.addColorStop(0, 'rgba(4,7,18,0)'); v.addColorStop(1, 'rgba(4,7,18,.5)')
  g.fillStyle = v; g.fillRect(0, 0, vw, vh)

  if (sayTimer > 0 && (sayTimer -= dt) <= 0) el('say').classList.remove('on')
  hud(tide)
}
const shown: Record<string, string> = {}
const put = (id: string, v: string) => { if (shown[id] !== v) el(id).textContent = shown[id] = v }
function hud(tide: ReturnType<typeof read>) {
  const n = Math.max(0, Math.min(5, Math.round(s.signal * 5.4 + (s.signal < 0.8 ? Math.sin(s.t * 9) * 0.45 : 0))))
  if (shown.bars !== `${n}`) { shown.bars = `${n}`; [...el('bars').children].forEach((b, i) => b.classList.toggle('on', i < n)) }
  const ready = s.signal >= 0.8
  el('talk').classList.toggle('ready', ready && (tide.ebbe || !!s.target))
  put('note', ready ? (s.target || tide.ebbe ? 'Signal klar' : 'Stimme, noch zu schwach') : s.signal > 0.45 ? 'Da ist etwas …' : 'Rauschen')
  const sec = Math.ceil(tide.secondsToChange)
  put('tideName', tide.ebbe ? 'Ebbe' : 'Flut')
  put('tideInfo', tide.ebbe ? `noch ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : `Ebbe in ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`)
  el('water').style.transform = `scaleY(${(0.15 + ((tide.level + 1) / 2) * 0.8).toFixed(2)})`
}

const names = ['hier', 'drueben', 'vorn_hier', 'vorn_drueben', 'laterne_hier', 'laterne_drueben', 'flut', 'mia', 'mia_drueben'] as const
Promise.all(names.map((n) => new Promise<[string, HTMLImageElement]>((ok, bad) => {
  const i = new Image(); i.onload = () => ok([n, i]); i.onerror = () => bad(new Error(n)); i.src = `pixel-test/${n}.webp`
}))).then((list) => {
  art = Object.fromEntries(list) as Art
  addEventListener('resize', resize); resize(); step(0)
  Object.assign(window, { pixelTest: { s, save, step, talk, inside } })
  say('Mia hat eine Stimme im Funkgerät gehört. Folge dem Signal.', 6)
  requestAnimationFrame(frame)
}).catch(() => say('Ein Bild konnte nicht geladen werden. Bitte neu laden.', 60))
