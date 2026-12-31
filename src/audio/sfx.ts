/** Kleine Soundeffekte ohne Dateien. Abschaltbar. */
let ctx: AudioContext | undefined
let noiseGain: GainNode | undefined
let droneGain: GainNode | undefined
let enabled = true

function ensure() {
  if (ctx || !enabled) return ctx
  try {
    ctx = new AudioContext()
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 2400
    noiseGain = ctx.createGain()
    noiseGain.gain.value = 0
    src.connect(band).connect(noiseGain).connect(ctx.destination)
    src.start()
    const osc = ctx.createOscillator()
    osc.frequency.value = 52
    droneGain = ctx.createGain()
    droneGain.gain.value = 0
    osc.connect(droneGain).connect(ctx.destination)
    osc.start()
  } catch {
    ctx = undefined
  }
  return ctx
}
function tone(freq: number, len: number, type: OscillatorType = 'triangle', vol = 0.08, slide = 0) {
  const c = ensure()
  if (!c || !enabled) return
  const o = c.createOscillator(),
    g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, c.currentTime)
  if (slide) o.frequency.linearRampToValueAtTime(freq + slide, c.currentTime + len)
  g.gain.setValueAtTime(vol, c.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + len)
  o.connect(g).connect(c.destination)
  o.start()
  o.stop(c.currentTime + len)
}
export const sfx = {
  setEnabled(on: boolean) {
    enabled = on
    if (!on) {
      if (noiseGain) noiseGain.gain.value = 0
      if (droneGain) droneGain.gain.value = 0
    }
  },
  unlock() {
    ensure()?.resume()
  },
  blip: () => tone(660, 0.07, 'square', 0.03),
  pick: () => (tone(880, 0.09), setTimeout(() => tone(1320, 0.14), 80)),
  note: () => (tone(520, 0.12), setTimeout(() => tone(780, 0.2), 110)),
  bell: () => (tone(1900, 0.25, 'sine', 0.06), setTimeout(() => tone(1900, 0.3, 'sine', 0.05), 140)),
  cross: () => tone(180, 1.2, 'sawtooth', 0.06, 500),
  caught: () => tone(140, 0.9, 'sawtooth', 0.08, -90),
  decode: () => (tone(440, 0.1), setTimeout(() => tone(660, 0.1), 100), setTimeout(() => tone(990, 0.25), 200)),
  /** Rauschen des Funkgeräts (0…1) und Brummen des Drüben (0…1). */
  ambience(noise: number, drone: number) {
    if (!ctx || !enabled || !noiseGain || !droneGain) return
    noiseGain.gain.value += (noise * 0.05 - noiseGain.gain.value) * 0.1
    droneGain.gain.value += (drone * 0.05 - droneGain.gain.value) * 0.05
  },
}
