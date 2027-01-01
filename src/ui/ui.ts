import './style.css'
import { de } from '../i18n/de'
import { CHARS, type CharId, type Save } from '../core/types'
import { loadSlot, deleteSlot, SLOTS, storeSettings, type Settings } from '../core/save'
import { LINKS, PARKING, RECIPES, STEPS, type Api } from '../story/story'
import type { Tide } from '../systems/tide'
import { P, ROADS, ZONES } from '../world/layout'
import { BOUNDS } from '../world/terrain'
import { sfx } from '../audio/sfx'
import { createInput } from './input'

export interface Host {
  s: Save
  api: Api
  settings: Settings
  slot: number
  lots: { x: number; z: number; w: number; d: number; yaw: number }[]
  radio: { bars: number; clarity: number; text: string }
  switchChar(c: CharId): void
  link(a: string, b: string): string | null
  craft(id: string): boolean
  travel(id: string): void
  saveNow(): void
  waitEbb(): void
  turnDish(i: number): void
  setFreq(f: number): void
  start(slot: number, fresh: boolean): void
  toTitle(): void
  applySettings(): void
}
export interface HudInfo {
  tide: Tide
  goal: string
  action: string | null
  canLure: boolean
  hidden: boolean
  endlauf: number
}

type Kid = HTMLElement | string | null | undefined | false
function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  for (const k of kids) if (k) e.append(k)
  return e
}
function btn(cls: string, label: Kid, onTap: () => void) {
  const b = h('button', cls, label)
  b.addEventListener('pointerdown', (e) => e.stopPropagation())
  b.addEventListener('click', (e) => {
    e.stopPropagation()
    sfx.unlock()
    sfx.blip()
    onTap()
  })
  return b
}
const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`

export function createUI(host: Host) {
  const root = document.getElementById('ui')!
  const touch = h('div', 'touch')
  const knob = h('div')
  const stick = h('div', 'stick', knob)
  const input = createInput(touch, stick, knob)

  // ---------- HUD ----------
  const tideCanvas = h('canvas')
  tideCanvas.width = tideCanvas.height = 112
  const tideName = h('b'),
    tideSub = h('span'),
    tideClock = h('span')
  const tideBox = h('div', 'tide box', tideCanvas, h('div', '', tideName, tideSub, tideClock))
  const goalChapter = h('i'),
    goalText = h('span')
  const goal = h('div', 'goal box', goalChapter, goalText)
  const who = btn('box who', '', () => input.fire('char'))
  const top = h('div', 'top', who, btn('box', de.hud.buch, () => input.fire('book')), btn('box', de.hud.karte, () => input.fire('map')), btn('box', '☰', () => input.fire('menu')))
  const aBtn = btn('abtn a box', de.hud.aktion, () => input.fire('act'))
  const bBtn = btn('abtn b box', de.hud.rad, () => input.fire('bike'))
  const lBtn = btn('abtn l box', de.hud.lampe, () => input.fire('lamp'))
  const kBtn = btn('abtn k box', de.hud.koeder, () => input.fire('lure'))
  const pad = h('div', 'pad', aBtn, bBtn, lBtn, kBtn)
  const radioText = h('div', 'txt mono'),
    freq = h('div', 'f mono'),
    bars = h('div', 'bars')
  for (let i = 0; i < 6; i++) bars.append(Object.assign(h('u'), { style: `height:${6 + i * 3}px` }))
  const slider = h('input')
  Object.assign(slider, { type: 'range', min: '87.5', max: '108', step: '0.1' })
  slider.className = 'hidden'
  slider.addEventListener('pointerdown', (e) => e.stopPropagation())
  slider.addEventListener('input', () => host.setFreq(+slider.value))
  const radio = h('div', 'radio box', radioText,
    h('div', 'row', btn('', '◀', () => input.fire('tuneDown')), bars, freq, btn('', '▶', () => input.fire('tuneUp')), btn('', '⌃', () => input.fire('radio'))), slider)
  const hudEl = h('div', 'hud', tideBox, goal, top, pad, radio)
  const toasts = h('div', 'toasts')
  const card = h('div', 'card', h('i'), h('b'))
  const fadeEl = h('div', 'fade')
  root.append(touch, stick, hudEl, toasts, card, fadeEl)

  let last = ''
  let tideTick = 0
  const ctx = tideCanvas.getContext('2d')!
  function drawTide(t: Tide, drueben: boolean) {
    const c = 56
    ctx.clearRect(0, 0, 112, 112)
    ctx.save()
    ctx.beginPath()
    ctx.arc(c, c, 50, 0, 7)
    ctx.clip()
    ctx.fillStyle = drueben ? '#59636f' : '#d9c58f'
    ctx.fillRect(0, 0, 112, 112)
    if (!drueben) {
      const y = c + 34 - (t.level + 1) * 34
      ctx.fillStyle = '#3f93a6'
      ctx.beginPath()
      ctx.moveTo(0, 112)
      for (let x = 0; x <= 112; x += 8) ctx.lineTo(x, y + Math.sin(x * 0.12 + performance.now() / 500) * 3)
      ctx.lineTo(112, 112)
      ctx.fill()
    }
    ctx.restore()
    // Zeiger: wie viel der Ebbe bzw. des Wartens noch bleibt.
    ctx.lineWidth = 7
    ctx.strokeStyle = 'rgba(255,255,255,.25)'
    ctx.beginPath()
    ctx.arc(c, c, 50, 0, 7)
    ctx.stroke()
    ctx.strokeStyle = t.ebbe ? '#63d6c6' : '#ffb347'
    ctx.beginPath()
    ctx.arc(c, c, 50, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, t.secondsToChange / 240))
    ctx.stroke()
  }
  function hud(info: HudInfo) {
    const s = host.s
    const drueben = s.world === 'drueben'
    if (performance.now() > tideTick) {
      tideTick = performance.now() + 200
      drawTide(info.tide, drueben)
    }
    const warn = info.endlauf > 0 || (info.tide.ebbe && drueben && info.tide.secondsToChange < 60)
    const sub = info.endlauf > 0 ? `${de.hud.endlauf} ${mmss(info.endlauf)}` : `${info.tide.ebbe ? de.hud.bisFlut : de.hud.bisEbbe} ${mmss(info.tide.secondsToChange)}`
    const key = [info.tide.ebbe, sub, info.tide.clock, info.goal, info.action, info.canLure, info.hidden, s.char, s.lamp, s.biking, s.freq, s.chapter, warn].join('|')
    if (key !== last) {
      last = key
      tideBox.classList.toggle('flut', !info.tide.ebbe)
      tideName.textContent = (info.tide.ebbe ? de.hud.ebbe : de.hud.flut) + (info.tide.rising ? ' ↑' : ' ↓')
      tideSub.textContent = sub
      tideSub.className = warn ? 'warn' : ''
      tideClock.textContent = `${info.tide.clock} ${de.hud.uhr}`
      goalChapter.textContent = `${de.toast.kapitel.toUpperCase()} ${Math.min(5, s.chapter)} · ${de.chapters[s.chapter]}`
      goalText.textContent = info.hidden ? de.hud.versteckt : info.goal
      who.textContent = de.chars[s.char].name + ' ⇄'
      who.classList.toggle('hidden', !s.flags.bande)
      aBtn.textContent = info.action ?? de.hud.aktion
      aBtn.classList.toggle('off', !info.action)
      bBtn.classList.toggle('on', s.biking)
      lBtn.classList.toggle('on', s.lamp)
      kBtn.classList.toggle('hidden', !info.canLure)
      freq.textContent = s.freq.toFixed(1) + ' ' + de.hud.mhz
      if (document.activeElement !== slider) slider.value = String(s.freq)
    }
    radioText.textContent = host.radio.text
    const lit = Math.round(host.radio.bars * 6)
    for (let i = 0; i < 6; i++) bars.children[i].classList.toggle('on', i < lit)
  }

  function toast(text: string) {
    const t = h('div', 'toast', text)
    toasts.append(t)
    while (toasts.children.length > 3) toasts.firstChild!.remove()
    setTimeout(() => t.remove(), 3800)
  }

  // ---------- Gespräche ----------
  let dialogEl: HTMLElement | null = null
  const queue: { lines: string[]; done?: () => void }[] = []
  function dialog(lines: string[], done?: () => void) {
    queue.push({ lines: [...lines], done })
    if (!dialogEl) nextLine()
  }
  function nextLine() {
    dialogEl?.remove()
    dialogEl = null
    const cur = queue[0]
    if (!cur) return
    const line = cur.lines.shift()
    if (line === undefined) {
      queue.shift()
      cur.done?.()
      if (!dialogEl) nextLine()
      return
    }
    const m = /^([^:]{1,22}): (.*)$/.exec(line)
    dialogEl = h('div', 'dialog' + (m ? '' : ' narr'), m ? h('b', '', m[1]) : null, h('p', '', m ? m[2] : line), h('small', '', '▶'))
    dialogEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation()
      sfx.unlock()
      sfx.blip()
      nextLine()
    })
    root.append(dialogEl)
  }

  // ---------- Fenster ----------
  let veil: HTMLElement | null = null
  let current = ''
  function close() {
    veil?.remove()
    veil = null
    current = ''
  }
  function frame(title: string, body: HTMLElement, paper = false) {
    close()
    const panel = h('div', 'panel' + (paper ? ' paper' : ''), h('header', '', h('h2', '', title), btn('', '✕', close)), body)
    panel.addEventListener('pointerdown', (e) => e.stopPropagation())
    veil = h('div', 'veil', panel)
    veil.addEventListener('pointerdown', close)
    root.append(veil)
  }
  const noteEl = (id: string, cls = 'note') => h('div', cls, h('b', '', de.notes[id]?.[0] ?? id), h('span', '', de.notes[id]?.[1] ?? ''))

  const panels: Record<string, (arg?: number) => void> = {
    notizbuch() {
      const s = host.s
      const body = h('div', 'body')
      let tab = 0
      const draw = () => {
        body.replaceChildren(
          h('div', 'tabs', ...[de.panels.hinweise, de.panels.fundstuecke].map((name, i) => {
            const b = btn(i === tab ? 'on' : '', name, () => ((tab = i), draw()))
            return b
          })),
        )
        if (tab === 0) {
          if (!s.notes.length) body.append(h('div', 'note', de.panels.nichts))
          for (const id of [...s.notes].reverse()) body.append(noteEl(id))
        } else {
          const owned = Object.entries(s.items).filter(([, n]) => n > 0)
          if (!owned.length) body.append(h('div', 'note', de.panels.nichts))
          for (const [id, n] of owned) body.append(h('div', 'note', h('b', '', `${n}× ${de.items[id] ?? id}`)))
          for (const r of RECIPES) if (s.flags[r.id]) body.append(h('div', 'note', h('b', '', de.craft[r.id][0]), h('span', '', de.craft[r.id][1])))
        }
      }
      draw()
      frame(de.panels.notizbuch, body, true)
    },
    karte() {
      const canvas = h('canvas', 'map')
      drawMap(canvas)
      frame(de.panels.karte, h('div', 'body', canvas), true)
    },
    pinnwand() {
      const s = host.s
      const body = h('div', 'body')
      let sel: string | null = null
      const draw = () => {
        body.replaceChildren(h('div', 'note', de.panels.pinnHilfe))
        for (const id of s.notes) {
          const used = id.startsWith('schluss')
          const el = noteEl(id, 'note pick' + (sel === id ? ' sel' : '') + (used ? ' done' : ''))
          el.addEventListener('click', () => {
            if (used) return
            if (!sel || sel === id) sel = sel === id ? null : id
            else {
              const res = host.link(sel, id)
              if (!res) toast(de.panels.pinnNein)
              sel = null
            }
            draw()
          })
          body.append(el)
        }
      }
      draw()
      frame(de.panels.pinnwand, body, true)
    },
    werkbank() {
      const s = host.s
      const body = h('div', 'body')
      const draw = () => {
        body.replaceChildren()
        if (s.char !== 'tobi') body.append(h('div', 'wide', de.craft.nurTobi))
        for (const r of RECIPES) {
          const needs = Object.entries(r.needs).map(([id, n]) => `${s.items[id] ?? 0}/${n} ${de.items[id]}`).join(' · ')
          const ok = Object.entries(r.needs).every(([id, n]) => (s.items[id] ?? 0) >= n)
          const b = btn('wide' + (ok && !s.flags[r.id] ? ' go' : ''), null, () => (host.craft(r.id), draw()))
          b.append(h('b', '', de.craft[r.id][0] + (s.flags[r.id] ? ` ✓ ${de.craft.gebaut}` : '')), h('small', '', de.craft[r.id][1]), h('small', '', needs))
          b.disabled = !!s.flags[r.id] || !ok || s.char !== 'tobi'
          body.append(b)
        }
      }
      draw()
      frame(de.craft.title, body)
    },
    lager() {
      frame(de.panels.lager, h('div', 'body',
        btn('wide go', de.panels.speichern, () => (host.saveNow(), close())),
        btn('wide', de.panels.warten, () => (host.waitEbb(), close())),
      ))
    },
    wechsel() {
      const s = host.s
      const body = h('div', 'body grid')
      for (const c of CHARS) {
        const b = btn('cell' + (c === s.char ? ' on' : ''), null, () => (host.switchChar(c), close()))
        b.append(h('b', '', de.chars[c].name), h('small', '', de.chars[c].skill))
        b.disabled = c === 'tobi' && !!s.flags.tobi_wartet && !s.flags.ende
        body.append(b)
      }
      frame(de.panels.wechsel, body)
    },
    reise() {
      const body = h('div', 'body')
      for (const p of PARKING)
        if (host.s.zones.includes(p.zone)) body.append(btn('wide', de.zones[p.zone], () => (close(), host.travel(p.id))))
      frame(de.panels.reise, body)
    },
    dish(i = 0) {
      const body = h('div', 'body')
      const draw = () => {
        body.replaceChildren(
          h('div', 'wide', `${de.panels.richtung}: `, h('b', '', de.dirs[host.s.vars['dish' + i]])),
          btn('wide go', de.panels.drehen, () => {
            host.turnDish(i)
            if (host.s.flags.schuesseln) close()
            else draw()
          }),
        )
      }
      draw()
      frame(`${de.panels.schuessel} ${i + 1}`, body)
    },
    menu() {
      const set = host.settings
      const body = h('div', 'body')
      const draw = () => {
        body.replaceChildren(
          btn('wide go', de.menu.weiter, close),
          btn('wide', `${de.panels.speichern} (${de.menu.slot} ${host.slot + 1})`, () => (host.saveNow(), close())),
          btn('wide', `${de.menu.ton}: ${set.sound ? de.menu.an : de.menu.aus}`, () => ((set.sound = !set.sound), storeSettings(set), host.applySettings(), draw())),
          btn('wide', `${de.menu.grafik}: ${de.menu.q[set.quality]}`, () => {
            set.quality = set.quality === 'low' ? 'medium' : set.quality === 'medium' ? 'high' : 'low'
            storeSettings(set)
            host.applySettings()
            draw()
          }),
          btn('wide', `${de.menu.pixel}: ${de.menu.px[set.pixel]}`, () => {
            set.pixel = ({ off: 'fine', fine: 'medium', medium: 'coarse', coarse: 'off' } as const)[set.pixel]
            storeSettings(set)
            host.applySettings()
            draw()
          }),
          h('div', 'wide', h('b', '', de.menu.hilfe), h('small', '', de.menu.hilfeText)),
          btn('wide', de.menu.titel, () => (host.saveNow(), close(), host.toTitle())),
        )
      }
      draw()
      frame(de.menu.pause, body)
    },
  }
  function open(name: string, arg?: number) {
    current = name
    panels[name]?.(arg)
    current = name
  }

  function drawMap(canvas: HTMLCanvasElement) {
    const s = host.s
    const W = 880,
      scale = W / (BOUNDS.x1 - BOUNDS.x0),
      H = Math.round((BOUNDS.z1 - BOUNDS.z0) * scale)
    canvas.width = W
    canvas.height = H
    const g = canvas.getContext('2d')!
    const X = (x: number) => (x - BOUNDS.x0) * scale,
      Z = (z: number) => (z - BOUNDS.z0) * scale
    g.fillStyle = '#efe2c2'
    g.fillRect(0, 0, W, H)
    const known = (x: number, z: number) => ZONES.some((q) => s.zones.includes(q.id) && x >= q.rect[0] && x < q.rect[1] && z >= q.rect[2] && z < q.rect[3])
    const tint: Record<string, string> = { watt: '#d8cfae', wald: '#cfdcae', hof: '#d7deb4', hafen: '#d9dccb', deich: '#dce3b4', horchstation: '#d6d4c8', schrottplatz: '#dccfb0' }
    for (const q of ZONES) {
      const [x0, x1, z0, z1] = q.rect
      if (!s.zones.includes(q.id)) {
        g.fillStyle = 'rgba(120,96,60,.12)'
        g.fillRect(X(x0), Z(z0), (x1 - x0) * scale, (z1 - z0) * scale)
        g.fillStyle = 'rgba(90,70,40,.35)'
        g.font = '28px serif'
        g.fillText('?', X((x0 + x1) / 2) - 6, Z((z0 + z1) / 2) + 8)
        continue
      }
      g.fillStyle = tint[q.id] ?? '#e6e6bf'
      g.fillRect(X(x0), Z(z0), (x1 - x0) * scale, (z1 - z0) * scale)
    }
    g.lineCap = 'round'
    g.lineJoin = 'round'
    for (const road of ROADS) {
      g.strokeStyle = '#a58f6a'
      g.lineWidth = Math.max(2, road.w * scale * 0.8)
      for (let i = 1; i < road.pts.length; i++) {
        const [ax, az] = road.pts[i - 1],
          [bx, bz] = road.pts[i]
        if (!known(ax, az) && !known(bx, bz)) continue
        g.beginPath()
        g.moveTo(X(ax), Z(az))
        g.lineTo(X(bx), Z(bz))
        g.stroke()
      }
    }
    // Deichkrone.
    g.strokeStyle = '#7c8f4e'
    g.lineWidth = 3
    g.setLineDash([8, 5])
    g.beginPath()
    g.moveTo(X(BOUNDS.x0), Z(-70))
    g.lineTo(X(BOUNDS.x1), Z(-70))
    g.stroke()
    g.setLineDash([])
    g.fillStyle = '#7a4a34'
    for (const l of host.lots) {
      if (!known(l.x, l.z)) continue
      g.save()
      g.translate(X(l.x), Z(l.z))
      g.rotate(-l.yaw)
      g.fillRect((-l.w / 2) * scale, (-l.d / 2) * scale, l.w * scale, l.d * scale)
      g.restore()
    }
    g.font = 'italic 17px Georgia,serif'
    g.textAlign = 'center'
    for (const q of ZONES) {
      if (!s.zones.includes(q.id)) continue
      g.fillStyle = '#4a3a22'
      g.fillText(de.zones[q.id], X((q.rect[0] + q.rect[1]) / 2), Z(q.rect[2]) + 20)
    }
    const mark = (x: number, z: number, label: string, color = '#4a3a22') => {
      g.fillStyle = color
      g.beginPath()
      g.arc(X(x), Z(z), 5, 0, 7)
      g.fill()
      g.fillText(label, X(x), Z(z) - 9)
    }
    if (s.flags.bande) mark(P.baumhaus[0], P.baumhaus[1], de.zones.baumhaus)
    if (s.flags.lichter) mark(P.pfahlkreis[0], P.pfahlkreis[1], de.zones.pfahlkreis, '#2b6f8a')
    const step = STEPS[s.step]
    if (step.at) {
      const [x, z] = step.at
      g.strokeStyle = '#c8321e'
      g.lineWidth = 4
      g.beginPath()
      g.moveTo(X(x) - 9, Z(z) - 9)
      g.lineTo(X(x) + 9, Z(z) + 9)
      g.moveTo(X(x) + 9, Z(z) - 9)
      g.lineTo(X(x) - 9, Z(z) + 9)
      g.stroke()
    }
    g.fillStyle = '#1e5fd0'
    g.strokeStyle = '#fff'
    g.lineWidth = 3
    g.beginPath()
    g.arc(X(s.x), Z(s.z), 8, 0, 7)
    g.fill()
    g.stroke()
    g.fillStyle = '#4a3a22'
    g.font = 'bold 18px Georgia,serif'
    g.fillText('N ↑', W - 34, 26)
    if (s.world === 'drueben') {
      g.fillStyle = 'rgba(60,80,105,.35)'
      g.fillRect(0, 0, W, H)
    }
  }

  // ---------- Titel ----------
  let titleEl: HTMLElement | null = null
  let fading = false
  function showTitle() {
    titleEl?.remove()
    const set = host.settings
    const el = (titleEl = h('div', 'title'))
    el.addEventListener('pointerdown', (e) => e.stopPropagation())
    const main = () => {
      const saves = Array.from({ length: SLOTS }, (_, i) => loadSlot(i))
      const newest = saves.map((s, i) => ({ s, i })).filter((x) => x.s).sort((a, b) => b.s!.stamp - a.s!.stamp)[0]
      el.replaceChildren(...([
        h('h1', '', de.title), h('h3', '', de.subtitle),
        newest ? btn('wide go', de.menu.weiter, () => begin(newest.i, false)) : null,
        btn('wide' + (newest ? '' : ' go'), de.menu.neu, () => slots(true)),
        newest ? btn('wide', de.menu.laden, () => slots(false)) : null,
        btn('wide', `${de.menu.ton}: ${set.sound ? de.menu.an : de.menu.aus}`, () => ((set.sound = !set.sound), storeSettings(set), host.applySettings(), main())),
        btn('wide', `${de.menu.grafik}: ${de.menu.q[set.quality]}`, () => {
          set.quality = set.quality === 'low' ? 'medium' : set.quality === 'medium' ? 'high' : 'low'
          storeSettings(set)
          host.applySettings()
          main()
        }),
        btn('wide', `${de.menu.pixel}: ${de.menu.px[set.pixel]}`, () => {
          set.pixel = ({ off: 'fine', fine: 'medium', medium: 'coarse', coarse: 'off' } as const)[set.pixel]
          storeSettings(set)
          host.applySettings()
          main()
        }),
        h('p', '', de.menu.hilfeText + '\n' + de.menu.hinweis),
      ].filter(Boolean) as HTMLElement[]))
    }
    const slots = (fresh: boolean) => {
      let armed = -1
      el.replaceChildren(h('h1', '', de.title), h('h3', '', fresh ? de.menu.neu : de.menu.laden))
      for (let i = 0; i < SLOTS; i++) {
        const s = loadSlot(i)
        const info = s ? `${de.menu.kapitel} ${Math.min(5, s.chapter)} · ${de.chapters[s.chapter]} · ${Math.round(s.played / 60)} min` : de.menu.leer
        const b = btn('wide', null, () => {
          // Zweites Tippen bestätigt das Überschreiben (kein Browser-Dialog nötig).
          if (fresh && s && armed !== i) {
            armed = i
            b.lastElementChild!.textContent = de.menu.ueberschreiben
            return
          }
          if (!fresh && !s) return
          begin(i, fresh)
        })
        b.append(h('b', '', `${de.menu.slot} ${i + 1}`), h('small', '', info))
        el.append(b)
        if (!fresh && s) el.append(btn('', de.menu.loeschen + ' ✕', () => (deleteSlot(i), slots(false))))
      }
      el.append(btn('wide', de.menu.zurueck, main))
    }
    const begin = (slot: number, fresh: boolean) => {
      el.remove()
      titleEl = null
      host.start(slot, fresh)
    }
    main()
    root.append(el)
  }

  input.on((a) => {
    if (titleEl) return true
    if (dialogEl) {
      if (a === 'act') nextLine()
      return true
    }
    const toggle = (name: string) => (current === name ? close() : open(name))
    if (a === 'book') toggle('notizbuch')
    else if (a === 'map') toggle('karte')
    else if (a === 'menu') (veil ? close() : open('menu'))
    else if (a === 'char' && host.s.flags.bande && !veil) open('wechsel')
    else if (a === 'radio') slider.classList.toggle('hidden')
  })

  return {
    input, hud, toast, dialog, open, close, showTitle,
    get busy() {
      return !!(dialogEl || veil || titleEl || fading)
    },
    get talking() {
      return !!dialogEl
    },
    get titled() {
      return !!titleEl
    },
    setHud(on: boolean) {
      hudEl.classList.toggle('hidden', !on)
    },
    card(kicker: string, title: string, then?: () => void) {
      card.children[0].textContent = kicker
      card.children[1].textContent = title
      card.classList.add('on')
      setTimeout(() => {
        card.classList.remove('on')
        then?.()
      }, 2600)
    },
    fade(mid: () => void, color = '#dff4ff') {
      fadeEl.style.background = color
      fadeEl.classList.add('on')
      fading = true
      setTimeout(() => {
        mid()
        setTimeout(() => {
          fadeEl.classList.remove('on')
          fading = false
        }, 250)
      }, 480)
    },
  }
}
export type UI = ReturnType<typeof createUI>
