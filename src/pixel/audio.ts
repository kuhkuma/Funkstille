// Geräusche, komplett im Browser erzeugt: Wind, Wasser, Möwen, Fahrrad, Funk, Drüben. Keine Musik, keine Dateien.
const KEY = 'funkstille-ton'
let ctx: AudioContext | null = null
let master: GainNode
let on = true
try { on = localStorage.getItem(KEY) !== 'aus' } catch { /* egal */ }
const g: Record<string, GainNode> = {}
let windFilter: BiquadFilterNode
let gullAt = 5, beatAt = 0, clickAt = 0, creakAt = 9

function noise(c: AudioContext) {
  const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s
}
function bed(name: string, src: AudioNode, type: BiquadFilterType, freq: number, q = 0.7) {
  const f = ctx!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
  const v = g[name] = ctx!.createGain(); v.gain.value = 0
  src.connect(f).connect(v).connect(master); return f
}
/** Browser erlauben Ton erst nach der ersten Berührung. */
export function wake() {
  if (!ctx) {
    try { ctx = new AudioContext() } catch { return }
    master = ctx.createGain(); master.gain.value = on ? 0.8 : 0; master.connect(ctx.destination)
    const n = noise(ctx)
    windFilter = bed('wind', n, 'bandpass', 420, 0.8)
    bed('sea', n, 'lowpass', 480)
    bed('static', n, 'bandpass', 2300, 1.1)
    bed('reed', n, 'highpass', 3800)
    for (const [f, d] of [[55, 0], [82.6, 5]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = d; o.start()
      if (g.drone) o.connect(g.drone); else { g.drone = ctx.createGain(); g.drone.gain.value = 0; o.connect(g.drone).connect(master) }
    }
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume()
}
export const sleep = () => void ctx?.suspend()
export const isOn = () => on
export function toggle() {
  on = !on
  try { localStorage.setItem(KEY, on ? 'an' : 'aus') } catch { /* egal */ }
  wake(); if (ctx) master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.05)
  return on
}
function tone(from: number, to: number, len: number, vol: number, type: OscillatorType = 'sine', delay = 0) {
  if (!ctx || !on || ctx.state !== 'running') return
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), v = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len)
  v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, len / 4)); v.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(v).connect(master); o.start(t); o.stop(t + len + 0.05)
}
export const fx = {
  next: () => tone(520, 470, 0.05, 0.05, 'triangle'),
  found: () => [392, 523, 659].forEach((f, i) => tone(f, f, 0.35, 0.07, 'triangle', i * 0.11)),
  door: () => { tone(150, 92, 0.5, 0.07, 'sawtooth'); tone(210, 120, 0.35, 0.04, 'sawtooth', 0.3) },
  cross: () => { tone(70, 260, 1.5, 0.12); tone(900, 180, 1.6, 0.03) },
  lamp: () => tone(1400, 900, 0.03, 0.05, 'square'),
  seen: () => { tone(190, 120, 0.9, 0.12, 'triangle'); tone(203, 126, 0.9, 0.09, 'triangle') },
  caught: () => tone(160, 38, 1.3, 0.2),
}
export interface Mood { there: number; sea: number; wild: number; signal: number; speed: number; reeds: number; danger: number; gulls: boolean; quiet: boolean }
export function update(t: number, dt: number, m: Mood) {
  if (!ctx || ctx.state !== 'running') return
  const now = ctx.currentTime, set = (n: string, v: number) => g[n].gain.setTargetAtTime(v, now, 0.25)
  const gust = 0.6 + 0.4 * Math.sin(t * 0.37) * Math.sin(t * 0.13 + 1)
  set('wind', (0.05 + m.wild * 0.07) * gust * (1 - m.there * 0.35)); windFilter.frequency.setTargetAtTime(300 + gust * 320 - m.there * 130, now, 0.5)
  set('sea', m.sea * (1 - m.there) * (0.05 + 0.05 * Math.max(0, Math.sin(t * 0.8))))
  set('static', m.quiet ? 0 : 0.006 + 0.03 * Math.max(0, Math.sin(m.signal * Math.PI)) * (0.6 + 0.4 * Math.random()))
  set('reed', m.reeds * 0.05)
  set('drone', m.there * 0.055)
  clickAt -= dt * m.speed * 0.05
  if (m.speed > 20 && clickAt <= 0) { clickAt = 1; tone(2100, 1700, 0.012, 0.012, 'square') }
  if (m.gulls && (gullAt -= dt) < 0) { gullAt = 7 + Math.random() * 14; for (let i = 0; i < 2 + Math.random() * 2; i++) tone(1250 + Math.random() * 120, 760, 0.28, 0.022, 'triangle', i * 0.36) }
  if (m.there > 0.8 && (creakAt -= dt) < 0) { creakAt = 11 + Math.random() * 12; tone(96, 70, 1.1, 0.03, 'sawtooth') }
  if (m.danger > 0.08 && (beatAt -= dt) < 0) { beatAt = 1.05 - m.danger * 0.6; tone(62, 44, 0.16, 0.25 * m.danger); tone(56, 40, 0.16, 0.18 * m.danger, 'sine', 0.19) }
}
