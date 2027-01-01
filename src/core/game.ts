import * as T from 'three'
import { light } from '../gfx/materials'
import { createPost } from '../gfx/post'
import { de } from '../i18n/de'
import { sfx } from '../audio/sfx'
import { Figure, type Extra } from '../entities/figure'
import { DISH_GOAL, jonasFollows, LINKS, NPCS, PARKING, RECIPES, SHADOWS, SOURCES, SPOTS, STEPS, chapterOf, type Api, type Spot } from '../story/story'
import * as tides from '../systems/tide'
import { createUI, type Host } from '../ui/ui'
import { createAtmosphere } from '../world/atmosphere'
import { BEACONS, P, surfaceAt, zoneAt } from '../world/layout'
import * as props from '../world/props'
import { buildWorld } from '../world/scene'
import { BOUNDS, heightAt, waterLevel, WATT_Z } from '../world/terrain'
import { loadSettings, loadSlot, newSave, storeSlot } from './save'
import { CHARS, type CharId, type Save } from './types'

const LOOK: Record<CharId, { tint: number; scale: number; bike: number; extra: Extra }> = {
  mia: { tint: 0xd9483a, scale: 0.66, bike: 0xf2c230, extra: 'zoepfe' },
  tobi: { tint: 0x3d6fb5, scale: 0.7, bike: 0xd9483a, extra: 'rucksack' },
  karla: { tint: 0x4f9a5a, scale: 0.72, bike: 0x7b52ab, extra: 'seil' },
  ole: { tint: 0xe89a2e, scale: 0.62, bike: 0x2f9a9a, extra: 'karte' },
}
const FOOT = 4.5,
  BIKE = 10.5

export function startGame(canvas: HTMLCanvasElement) {
  const settings = loadSettings()
  // ?grafik=low|medium|high legt die Stufe fest und schaltet die Automatik ab.
  const forced = new URLSearchParams(location.search).get('grafik')
  if (forced === 'low' || forced === 'medium' || forced === 'high') settings.quality = forced
  const forcedPixel = new URLSearchParams(location.search).get('pixel')
  if (forcedPixel === 'off' || forcedPixel === 'fine' || forcedPixel === 'medium' || forcedPixel === 'coarse') settings.pixel = forcedPixel
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const world = buildWorld()
  const { scene } = world
  let atmo = createAtmosphere(world, renderer, settings.quality !== 'low')
  const camera = new T.PerspectiveCamera(42, 1, 1, 700)
  const focus = new T.Vector3()
  const post = createPost(renderer, scene, camera)
  const snapAxis = new T.Vector3()
  const coneMat = new T.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.05, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })
  const cone = new T.Mesh(new T.ConeGeometry(3.4, 10, 20, 1, true).translate(0, -5, 0).rotateX(-Math.PI / 2 - 0.1), coneMat)
  cone.renderOrder = 6
  cone.visible = false
  scene.add(cone)

  let s: Save = newSave()
  let slot = 0
  let running = false
  let hidden = false
  let drueben = 0 // weiche Überblendung 0…1
  let autosave = 0
  const radio = { bars: 0, clarity: 0, text: '', lock: 0, tick: 0, id: '' }

  // ---------- Figuren ----------
  const kids = Object.fromEntries(CHARS.map((c) => [c, new Figure(world, LOOK[c].tint, LOOK[c].scale, { bike: LOOK[c].bike, extra: LOOK[c].extra })])) as Record<CharId, Figure>
  const jonas = new Figure(world, 0x8a5fb0, 0.9, { bike: 0x3d6fb5 })
  const npcs = NPCS.map((def) => {
    const fig = new Figure(world, def.tint, def.scale ?? 1)
    fig.group.position.set(def.at[0], heightAt(def.at[0], def.at[1]), def.at[1])
    fig.group.rotation.y = fig.yaw = def.yaw ?? 0
    return { def, fig }
  })
  const pos = { x: s.x, z: s.z, vx: 0, vz: 0, speed: 0 }
  const trail: { x: number; z: number }[] = []
  const follow = new Map<Figure, { x: number; z: number; speed: number }>()

  const lure = { t: 0, x: 0, z: 0, mesh: new T.Mesh(new T.BoxGeometry(0.3, 0.3, 0.3), new T.MeshBasicMaterial({ color: 0xfff3b0 })) }
  scene.add(lure.mesh)
  const marker = new T.Mesh(new T.TorusGeometry(1.5, 0.12, 6, 24).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.85, depthWrite: false }))
  scene.add(marker)
  const pointer = new T.Mesh(new T.ConeGeometry(0.22, 0.42, 4).rotateX(Math.PI), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false }))
  pointer.renderOrder = 10
  scene.add(pointer)
  const carModel = props.car()
  const car = new T.Group()
  car.add(new T.Mesh(carModel.solid, world.solid), new T.Mesh(carModel.glass, world.glass))
  scene.add(car)
  const wall = new T.Mesh(new T.BoxGeometry(46, 9, 1.5), new T.MeshBasicMaterial({ color: 0x0a0f18, transparent: true, opacity: 0.7, depthWrite: false }))
  wall.position.set(130, 6, -87)
  scene.add(wall)
  world.toggles.push({ obj: wall, world: 'drueben', off: 'siel_zu' })
  world.colliders.add({ x: 130, z: -87, w: 46, d: 1.5, world: 'drueben', off: 'siel_zu' })

  // Schatten.
  const shadeMat = new T.MeshBasicMaterial({ color: 0x04070b, transparent: true, opacity: 0.9 })
  const eyeMat = new T.MeshBasicMaterial({ color: 0xcfe8ff })
  const shades = SHADOWS.map(([hx, hz, r, from]) => {
    const fig = new Figure(world, 0, 1.25, { material: shadeMat, shadow: false })
    for (const side of [-1, 1]) {
      const eye = new T.Mesh(new T.BoxGeometry(0.07, 0.05, 0.04), eyeMat)
      eye.position.set(side * 0.135, 3.84, 0.39)
      eye.scale.setScalar(1.5)
      fig.group.add(eye)
    }
    return { fig, hx, hz, r, from, x: hx, z: hz, tx: hx, tz: hz, wait: 0, chase: false }
  })

  // Fundstück-Zeichen.
  const gemGeo = new Map<number, T.BufferGeometry>()
  const gems = SPOTS.filter((sp) => sp.gem).map((sp) => {
    if (!gemGeo.has(sp.gem!)) gemGeo.set(sp.gem!, props.gem(sp.gem!))
    const mesh = new T.Mesh(gemGeo.get(sp.gem!)!, world.solid)
    mesh.position.set(sp.at[0], heightAt(sp.at[0], sp.at[1]) + 0.9, sp.at[1])
    scene.add(mesh)
    return { sp, mesh }
  })

  // ---------- Handlungs-API ----------
  const api: Api = {
    get s() {
      return s
    },
    get stepId() {
      return STEPS[s.step].id
    },
    get ebbe() {
      return tides.read(s).ebbe
    },
    has: (f) => !!s.flags[f],
    flag(f) {
      if (s.flags[f]) return
      s.flags[f] = 1
      dirty = true
    },
    count: (item) => s.items[item] ?? 0,
    give(item, n = 1) {
      s.items[item] = (s.items[item] ?? 0) + n
      ui.toast(`${de.toast.gefunden} ${de.items[item] ?? item}`)
      sfx.pick()
      dirty = true
    },
    take(item, n = 1) {
      if ((s.items[item] ?? 0) < n) return false
      s.items[item] -= n
      dirty = true
      return true
    },
    note(id) {
      if (s.notes.includes(id)) return
      s.notes.push(id)
      ui.toast(`${id.startsWith('schluss') ? de.toast.schluss : de.toast.notiz}: ${de.notes[id][0]}`)
      sfx.note()
      dirty = true
    },
    noted: (id) => s.notes.includes(id),
    say: (key, then) => ui.dialog(de.talk[key] ?? [key], then),
    toast(text) {
      const [key, extra] = text.split('|')
      ui.toast((de.toast[key] ?? key) + (extra ? ' ' + extra : ''))
    },
    open: (panel, arg) => ui.open(panel, arg),
    cross,
    hide(x, z) {
      hidden = true
      pos.x = x
      pos.z = z
      s.biking = false
    },
    setChar: (c) => switchChar(c, true),
  }
  let dirty = true

  const host: Host = {
    get s() {
      return s
    },
    api,
    settings,
    get slot() {
      return slot
    },
    lots: world.lots,
    radio,
    switchChar: (c) => switchChar(c),
    link(a, b) {
      const hit = LINKS.find((l) => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a))
      if (!hit || s.notes.includes(hit[2])) return hit ? hit[2] : null
      api.note(hit[2])
      if (hit[2] !== 'schluss_nacht') ui.close()
      return hit[2]
    },
    craft(id) {
      const r = RECIPES.find((x) => x.id === id)!
      if (s.char !== 'tobi' || s.flags[id] || !Object.entries(r.needs).every(([k, n]) => api.count(k) >= n)) return false
      for (const [k, n] of Object.entries(r.needs)) api.take(k, n)
      api.flag(id)
      ui.toast(`${de.craft[id][0]} ${de.craft.gebaut}!`)
      sfx.decode()
      return true
    },
    travel(id) {
      const p = PARKING.find((x) => x.id === id)!
      ui.fade(() => {
        teleport(p.at[0] + 2.5, p.at[1] + 1)
        s.time += 40
        placeCar(true)
      }, '#0b1626')
    },
    saveNow() {
      store()
      ui.toast(de.menu.gespeichert)
    },
    waitEbb() {
      ui.fade(() => {
        tides.waitForEbb(s)
        ui.toast(de.toast.ebbe)
      }, '#0b1626')
    },
    turnDish(i) {
      s.vars['dish' + i] = (s.vars['dish' + i] + 1) % 8
      dirty = true
      sfx.blip()
      if (DISH_GOAL.every((g, k) => s.vars['dish' + k] === g)) {
        api.flag('schuesseln')
        api.flag('springflut')
        api.note('springflut')
        api.say('schuesseln')
      }
    },
    setFreq(f) {
      s.freq = Math.round(Math.min(108, Math.max(87.5, f)) * 10) / 10
    },
    start(n, fresh) {
      slot = n
      s = (fresh ? null : loadSlot(n)) ?? newSave()
      running = true
      hidden = false
      drueben = s.world === 'drueben' ? 1 : 0
      teleport(s.x, s.z)
      dirty = true
      ui.setHud(true)
      sfx.unlock()
      if (s.step === 0 && !s.flags.mama) STEPS[0].enter?.(api)
    },
    toTitle() {
      running = false
      ui.setHud(false)
      ui.showTitle()
    },
    applySettings() {
      sfx.setEnabled(settings.sound)
      const q = settings.quality
      renderer.setPixelRatio(Math.min(devicePixelRatio, q === 'low' ? 1 : q === 'medium' ? 1.5 : 2))
      renderer.shadowMap.enabled = q !== 'low'
      atmo.sun.castShadow = q !== 'low'
      scene.traverse((o) => {
        const m = (o as T.Mesh).material as T.Material | undefined
        if (m) m.needsUpdate = true
      })
      atmo.redrawShadows()
      resize()
    },
  }
  const ui = createUI(host)

  function store() {
    s.x = pos.x
    s.z = pos.z
    storeSlot(slot, s)
  }
  function teleport(x: number, z: number) {
    pos.x = x
    pos.z = z
    pos.vx = pos.vz = 0
    trail.length = 0
    for (const f of follow.values()) {
      f.x = x - 1 + Math.random() * 2
      f.z = z + 1 + Math.random()
    }
    focus.set(x, heightAt(x, z), z)
  }
  function switchChar(c: CharId, silent = false) {
    if (c === s.char || (c === 'tobi' && s.flags.tobi_wartet && !s.flags.ende)) return
    s.char = c
    dirty = true
    if (!silent) ui.toast(`${de.chars[c].name}: ${de.chars[c].skill}`)
  }
  function cross() {
    sfx.cross()
    ui.fade(() => {
      s.world = s.world === 'hier' ? 'drueben' : 'hier'
      hidden = false
      lure.t = 0
      teleport(P.pfahlkreis[0], P.pfahlkreis[1] + 4.5)
      for (const sh of shades) (sh.x = sh.hx), (sh.z = sh.hz), (sh.chase = false)
      dirty = true
      if (s.world === 'drueben' && !s.flags.war_drueben) {
        api.flag('war_drueben')
        api.note('drueben')
        api.say('ankunft')
      }
      if (s.world === 'hier' && s.flags.station_aus && !s.flags.ende) {
        s.vars.endlauf = 0
        api.flag('ende')
        api.say('ende')
      }
      store()
    })
  }

  // ---------- Aufgaben ----------
  function refresh() {
    dirty = false
    // Schritte abhaken.
    let guard = 0
    while (STEPS[s.step].done(api) && guard++ < 10) {
      s.step++
      const chapter = chapterOf(s.step)
      const enter = STEPS[s.step].enter
      if (chapter !== s.chapter) {
        s.chapter = chapter
        if (chapter <= 5) {
          const run = () => ui.card(`${de.toast.kapitel} ${chapter}`, de.chapters[chapter], () => enter?.(api))
          // Erst das laufende Gespräch zu Ende, dann die Kapitelkarte.
          if (ui.talking) ui.dialog([], run)
          else run()
        }
      } else enter?.(api)
      if (STEPS[s.step - 1].id === 'k1_pinnwand') api.say('k1_ende')
      store()
    }
    world.refresh(s)
    for (const { def, fig } of npcs) fig.group.visible = def.world === s.world && (!def.show || def.show(api))
    for (const g of gems) g.mesh.visible = visible(g.sp)
    world.dishes.forEach((d, i) => (d.rotation.y = Math.PI - (s.vars['dish' + i] * Math.PI) / 4))
    world.beaconLights.forEach((b, i) => (b.material as T.MeshBasicMaterial).color.setHex(s.flags['feuer' + i] ? 0xfff6cf : 0x33383f))
    placeCar(false)
    atmo.redrawShadows()
  }
  const visible = (sp: Spot) => (!sp.world || sp.world === s.world) && (!sp.show || sp.show(api))
  function placeCar(force: boolean) {
    car.visible = !!s.flags.auto && s.world === 'hier'
    if (!car.visible) return
    if (!force && Math.hypot(car.position.x - pos.x, car.position.z - pos.z) < 70 && car.position.x !== 0) return
    let best = PARKING[0]
    for (const p of PARKING) if (Math.hypot(p.at[0] - pos.x, p.at[1] - pos.z) < Math.hypot(best.at[0] - pos.x, best.at[1] - pos.z)) best = p
    car.position.set(best.at[0], heightAt(best.at[0], best.at[1]), best.at[1])
    car.rotation.y = 1.2
  }

  // ---------- Eingaben ----------
  let near: Spot | null = null
  ui.input.on((a) => {
    if (!running || ui.busy) return
    if (a === 'act') {
      if (hidden) hidden = false
      else if (near) {
        sfx.blip()
        near.use(api)
      }
    } else if (a === 'bike' && !hidden) {
      s.biking = !s.biking
      if (s.biking) sfx.bell()
    } else if (a === 'lamp') s.lamp = !s.lamp
    else if (a === 'tuneUp') host.setFreq(s.freq + 0.1)
    else if (a === 'tuneDown') host.setFreq(s.freq - 0.1)
    else if (a === 'lure') {
      if (s.world !== 'drueben') return
      if (!api.count('lampe')) return api.toast('keinKoeder')
      if (lure.t > 0) {
        lure.t = 0
        return api.toast('koederZurueck')
      }
      lure.t = s.flags.up_dynamo ? 32 : 20
      lure.x = pos.x
      lure.z = pos.z
      api.toast('koeder')
    }
  })

  // ---------- Simulation ----------
  let blockedHint = 0
  function movePlayer(dt: number) {
    const mv = ui.input.read()
    const surface = surfaceAt(pos.x, pos.z)
    let top = FOOT
    if (s.biking) {
      const grip = s.flags.up_reifen ? 0.85 : surface === 'mud' ? 0.4 : surface === 'forest' ? 0.5 : 0.82
      top = BIKE * (surface === 'road' ? 1 : grip)
    }
    if (hidden) top = 0
    const k = Math.min(1, dt * (s.biking ? 3.2 : 9))
    pos.vx += (mv.x * top - pos.vx) * k
    pos.vz += (mv.y * top - pos.vz) * k
    pos.speed = Math.hypot(pos.vx, pos.vz)
    if (pos.speed < 0.02) return
    let nx = pos.x + pos.vx * dt,
      nz = pos.z + pos.vz * dt
    const hit = world.colliders.resolve(nx, nz, 0.45, { char: s.char, foot: !s.biking, flags: s.flags, world: s.world })
    nx = Math.min(BOUNDS.x1, Math.max(BOUNDS.x0, hit.x))
    nz = Math.min(BOUNDS.z1, Math.max(BOUNDS.z0, hit.z))
    if (hit.blocked && performance.now() > blockedHint && Math.hypot(mv.x, mv.y) > 0.5) {
      blockedHint = performance.now() + 4000
      api.toast(hit.blocked === 'gate' ? 'gate' : 'pass_' + hit.blocked)
    }
    // Tiefes Wasser hält auf.
    if (s.world === 'hier' && world.waterY - heightAt(nx, nz) > 0.45 && heightAt(nx, nz) < heightAt(pos.x, pos.z)) {
      if (performance.now() > blockedHint) {
        blockedHint = performance.now() + 4000
        api.toast('wasser')
      }
      pos.vx = pos.vz = 0
      return
    }
    const step = Math.hypot(nx - pos.x, nz - pos.z)
    pos.x = nx
    pos.z = nz
    const lastT = trail[0]
    if (!lastT || Math.hypot(lastT.x - nx, lastT.z - nz) > 0.5) {
      trail.unshift({ x: nx, z: nz })
      if (trail.length > 80) trail.pop()
    }
    if (step > 0.001) kids[s.char].face(Math.atan2(pos.vx, pos.vz), dt)
  }

  function updateParty(dt: number) {
    const leader = kids[s.char]
    leader.group.position.set(pos.x, heightAt(pos.x, pos.z), pos.z)
    leader.group.visible = !hidden
    leader.animate(dt, pos.speed, s.biking, radio.clarity > 0.25)
    const tobiAway = !!s.flags.tobi_wartet && !s.flags.ende
    const line: Figure[] = []
    for (const c of CHARS) {
      if (c === s.char) continue
      const fig = kids[c]
      if (!s.flags.bande) {
        // Vor dem ersten Treffen warten die Freunde am Baumhaus.
        const i = CHARS.indexOf(c)
        fig.group.position.set(P.baumhaus[0] - 1 + i * 1.4, heightAt(P.baumhaus[0], P.baumhaus[1] + 6), P.baumhaus[1] + 6.4 + (i % 2) * 0.8)
        fig.group.visible = s.world === 'hier'
        fig.group.rotation.y = 0.9
        fig.animate(dt, 0, false)
      } else if (c === 'tobi' && tobiAway) {
        fig.group.position.set(138.6, heightAt(138.6, -110.6), -110.6)
        fig.group.visible = s.world === 'hier'
        fig.animate(dt, 0, false)
      } else line.push(fig)
    }
    jonas.group.visible = jonasFollows(s)
    if (jonas.group.visible) line.push(jonas)
    line.forEach((fig, i) => {
      let f = follow.get(fig)
      if (!f) follow.set(fig, (f = { x: pos.x - 1 - i, z: pos.z + 1, speed: 0 }))
      const target = trail[Math.min(trail.length - 1, (i + 1) * (s.biking ? 5 : 3))] ?? { x: pos.x - 1 - i * 0.8, z: pos.z + 1.2 }
      const dx = target.x - f.x,
        dz = target.z - f.z
      const d = Math.hypot(dx, dz)
      const want = d > 0.25 ? Math.min((s.biking ? BIKE : FOOT) * 1.25, d * 3) : 0
      f.speed += (want - f.speed) * Math.min(1, dt * 6)
      if (d > 0.05) {
        f.x += (dx / d) * f.speed * dt
        f.z += (dz / d) * f.speed * dt
        if (f.speed > 0.3) fig.face(Math.atan2(dx, dz), dt)
      }
      if (d > 40) (f.x = pos.x), (f.z = pos.z)
      fig.group.position.set(f.x, heightAt(f.x, f.z), f.z)
      fig.group.visible = !hidden
      fig.animate(dt, f.speed, s.biking && f.speed > 0.5)
    })
  }

  function caught() {
    sfx.caught()
    api.toast('erwischt')
    ui.fade(() => {
      hidden = false
      teleport(P.pfahlkreis[0], P.pfahlkreis[1] + 5)
      for (const sh of shades) (sh.x = sh.hx), (sh.z = sh.hz), (sh.chase = false)
      if (!(s.vars.endlauf > 0)) s.vars.tide = (s.vars.tide + 0.03) % 1
    }, '#05080d')
  }
  function updateShades(dt: number, time: number) {
    const active = s.world === 'drueben'
    const slow = s.flags.station_aus ? 0.45 : 1
    const safe = (x: number, z: number) => BEACONS.some(([bx, bz], i) => s.flags['feuer' + i] && Math.hypot(bx - x, bz - z) < 20)
    const playerSafe = hidden || safe(pos.x, pos.z)
    const sight = s.lamp ? 17 : s.biking ? 12 : pos.speed > 0.5 ? 7 : 4.5
    for (const sh of shades) {
      sh.fig.group.visible = active && s.chapter >= sh.from
      if (!sh.fig.group.visible) continue
      const d = Math.hypot(pos.x - sh.x, pos.z - sh.z)
      const lured = lure.t > 0 && Math.hypot(lure.x - sh.x, lure.z - sh.z) < (s.flags.up_dynamo ? 42 : 30)
      let speed = 1.3
      if (lured) {
        sh.tx = lure.x
        sh.tz = lure.z
        sh.chase = false
        speed = 3
      } else if (!playerSafe && d < (sh.chase ? sight * 1.7 : sight)) {
        sh.chase = true
        sh.tx = pos.x
        sh.tz = pos.z
        speed = 3.5
      } else {
        sh.chase = false
        sh.wait -= dt
        if (sh.wait < 0 || Math.hypot(sh.tx - sh.hx, sh.tz - sh.hz) > sh.r + 1) {
          sh.wait = 3 + Math.random() * 5
          const a = Math.random() * 6.28
          sh.tx = sh.hx + Math.cos(a) * sh.r * Math.random()
          sh.tz = sh.hz + Math.sin(a) * sh.r * Math.random()
        }
      }
      const dx = sh.tx - sh.x,
        dz = sh.tz - sh.z
      const len = Math.hypot(dx, dz)
      let moved = 0
      if (len > (lured ? 1.6 : 0.3)) {
        moved = speed * slow
        const nx = sh.x + (dx / len) * moved * dt,
          nz = sh.z + (dz / len) * moved * dt
        if (!safe(nx, nz) || safe(sh.x, sh.z)) (sh.x = nx), (sh.z = nz)
        sh.fig.face(Math.atan2(dx, dz), dt * 0.5)
      }
      sh.fig.group.position.set(sh.x, heightAt(sh.x, sh.z) + 0.15 + Math.sin(time * 2 + sh.hx) * 0.08, sh.z)
      sh.fig.animate(dt * 0.4, moved, false)
      if (d < 1.15 && !playerSafe && !ui.busy) return caught()
    }
    if (lure.t > 0) {
      lure.t -= dt
      if (lure.t <= 0) api.toast('koederZurueck')
    }
    lure.mesh.visible = active && lure.t > 0 && Math.sin(time * 14) > -0.3
    lure.mesh.position.set(lure.x, heightAt(lure.x, lure.z) + 0.2, lure.z)
  }

  const noise = '░▒▓#*~-·:.'
  function updateRadio(dt: number) {
    const mult = s.flags.up_antenne ? 1.6 : 1
    let best: (typeof SOURCES)[number] | null = null
    let bars = 0,
      clarity = 0
    for (const src of SOURCES) {
      if (src.world !== s.world || s.flags[src.id] || !src.when(api)) continue
      const prox = Math.max(0, 1 - Math.hypot(src.at[0] - pos.x, src.at[1] - pos.z) / (src.range * mult))
      const df = Math.abs(src.freq - s.freq)
      const b = prox * Math.max(0, 1 - (df / 3) ** 2)
      if (b > bars) {
        bars = b
        best = src
        clarity = Math.min(1, prox * 1.25) * Math.max(0, 1 - (df / 0.5) ** 2)
      }
    }
    radio.bars += (bars - radio.bars) * Math.min(1, dt * 5)
    radio.clarity = clarity
    radio.tick -= dt
    if (radio.tick < 0) {
      radio.tick = 0.14
      if (!best || clarity < 0.08) radio.text = bars > 0.1 ? de.hud.rauschen : ''
      else {
        const text = de.radio[best.id]
        const lose = Math.pow(1 - clarity, 1.3)
        radio.text = [...text].map((ch) => (ch !== ' ' && Math.random() < lose ? noise[(Math.random() * noise.length) | 0] : ch)).join('')
      }
    }
    const need = s.flags.up_verstaerker ? 0.6 : 0.75
    if (best && clarity >= need) {
      if (radio.id !== best.id) (radio.id = best.id), (radio.lock = 0)
      radio.lock += dt
      if (radio.lock > 1.4) {
        radio.lock = 0
        radio.text = de.radio[best.id]
        sfx.decode()
        api.flag(best.id)
        best.on?.(api)
      }
    } else radio.lock = 0
    sfx.ambience(bars > 0.05 ? 0.3 + (1 - clarity) * 0.7 : 0, drueben)
  }

  function updateSpots() {
    near = null
    let bestD = 1e9
    for (const sp of SPOTS) {
      const d = Math.hypot(sp.at[0] - pos.x, sp.at[1] - pos.z)
      if (d > (sp.r ?? 2.6) || !visible(sp)) continue
      if (sp.auto) {
        sp.use(api)
        continue
      }
      if (d < bestD) (bestD = d), (near = sp)
    }
  }

  function tideEvents(tide: tides.Tide) {
    if (s.world === 'hier') {
      if (pos.z < WATT_Z && world.waterY - heightAt(pos.x, pos.z) > 0.6) {
        api.toast('nass')
        ui.fade(() => teleport(Math.min(110, Math.max(-80, pos.x)), -76), '#3f93a6')
      }
    } else if (!tide.ebbe && !ui.busy) {
      api.toast('flutDrueben')
      sfx.cross()
      ui.fade(() => {
        s.world = 'hier'
        hidden = false
        teleport(P.pfahlkreis[0] - 14, -76)
        dirty = true
      }, '#3f93a6')
    }
  }

  // ---------- Hauptschleife ----------
  function resize() {
    const w = innerWidth,
      hgt = innerHeight
    renderer.setSize(w, hgt, false)
    post.resize(w, hgt, settings.quality, settings.pixel)
    atmo.pointScale(post.rows ? Math.max(0.35, post.rows / (hgt * renderer.getPixelRatio())) : 1)
    camera.aspect = w / hgt
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  const clock = new T.Clock()
  let time = 0
  let titleSpin = 0,
    camSpeed = 0
  let zoneTick = 0
  const perf = { t: 0, n: 0, slow: 0 }
  function frame() {
    const raw = clock.getDelta()
    const dt = Math.min(0.05, raw)
    time += dt
    // Läuft es dauerhaft zäh, schaltet die Grafik einmalig auf „sparsam“.
    if (running && !forced && settings.quality !== 'low' && document.visibilityState === 'visible') {
      perf.t += raw
      perf.n++
      if (perf.t > 4) {
        perf.slow = perf.n / perf.t < 26 ? perf.slow + 1 : 0
        perf.t = perf.n = 0
        if (perf.slow >= 2) {
          settings.quality = settings.quality === 'high' ? 'medium' : 'low'
          perf.slow = 0
          host.applySettings()
          ui.toast(`${de.menu.grafik}: ${de.menu.q[settings.quality]}`)
        }
      }
    }
    const tide = tides.read(s)
    if (running && !ui.busy) {
      s.played += dt
      tides.advance(s, dt)
      movePlayer(dt)
      updateShades(dt, time)
      updateRadio(dt)
      updateSpots()
      tideEvents(tide)
      if (s.vars.endlauf > 0 && !s.flags.ende) {
        s.vars.endlauf -= dt
        if (s.vars.endlauf <= 0) {
          s.vars.endlauf = 90
          api.toast('endlaufNeu')
          ui.fade(() => teleport(139.6, -109.5), '#05080d')
        }
      }
      zoneTick -= dt
      if (zoneTick < 0) {
        zoneTick = 0.5
        const zone = zoneAt(pos.x, pos.z)
        if (zone && !s.zones.includes(zone)) {
          s.zones.push(zone)
          ui.toast(`${de.toast.zone} ${de.zones[zone]}`)
        }
        if (dirty || STEPS[s.step].done(api)) refresh()
      }
      autosave += dt
      if (autosave > 40 && s.world === 'hier') {
        autosave = 0
        store()
      }
    }
    if (dirty && running) refresh()
    if (running) updateParty(ui.busy ? 0 : dt)

    // Welt, Licht, Wasser.
    drueben += ((s.world === 'drueben' ? 1 : 0) - drueben) * Math.min(1, dt * 3)
    world.setWater(waterLevel(tide.level, !!s.flags.springflut && !s.flags.station_aus), s.world === 'drueben')
    const open = !!s.flags.tor_offen && (tide.ebbe || s.world === 'drueben')
    const pm = world.portal.material as T.MeshBasicMaterial
    pm.opacity += ((open ? (0.13 + Math.sin(time * 3) * 0.06) * (1 - drueben * 0.55) : 0) - pm.opacity) * 0.1
    world.portal.rotation.y = time * 0.4
    for (const g of gems) {
      g.mesh.rotation.y = time * 2
      g.mesh.position.y = heightAt(g.sp.at[0], g.sp.at[1]) + 0.9 + Math.sin(time * 3 + g.sp.at[0]) * 0.12
    }
    const step = STEPS[s.step]
    marker.visible = running && !!step.at && (step.world ?? 'hier') === s.world
    if (marker.visible) {
      marker.position.set(step.at![0], heightAt(step.at![0], step.at![1]) + 0.25, step.at![1])
      marker.scale.setScalar(1 + Math.sin(time * 4) * 0.15)
    }
    pointer.visible = running && !hidden
    pointer.position.set(pos.x, heightAt(pos.x, pos.z) + 2.75 + Math.sin(time * 4) * 0.06, pos.z)
    pointer.rotation.y = time * 2
    // Am Rad brennt bei Dunkelheit die Fahrradlampe – nur fürs Auge, die Regeln ändert das nicht.
    const bikeLamp = running && s.biking && !hidden && atmo.night + drueben > 0.3
    const lampOn = (running && s.lamp && !hidden) || bikeLamp
    const fwd = kids[s.char].yaw
    // Taschenlampe: ein Lichtkegel in Blickrichtung, gerechnet im Shader.
    light.uTorchPower.value += ((lampOn ? 1.5 + atmo.night * 1.6 + drueben * 1.2 : 0) - light.uTorchPower.value) * Math.min(1, dt * 12)
    light.uTorch.value.set(pos.x, heightAt(pos.x, pos.z) + 1.4, pos.z, 24)
    light.uFocus.value.set(pos.x, running ? heightAt(pos.x, pos.z) + 1.2 : -999, pos.z)
    // Sichtbarer Lichtkegel in Dunst und Nebel.
    cone.visible = light.uTorchPower.value > 0.05
    cone.position.set(pos.x, heightAt(pos.x, pos.z) + 1.4, pos.z)
    cone.rotation.y = fwd
    coneMat.opacity = Math.min(0.09, light.uTorchPower.value * 0.03)
    // Ist ein Schatten nah, flackern die Lichter.
    let dread = 0
    if (s.world === 'drueben' || drueben > 0.2) for (const sh of shades) if (sh.fig.group.visible) dread = Math.max(dread, 1 - Math.hypot(pos.x - sh.x, pos.z - sh.z) / 22)
    light.uTorchDir.value.set(Math.sin(fwd), -0.12, Math.cos(fwd)).normalize()

    // Kamera.
    if (running) {
      focus.x += (pos.x - focus.x) * Math.min(1, dt * 5)
      focus.z += (pos.z - focus.z) * Math.min(1, dt * 5)
      focus.y += (heightAt(pos.x, pos.z) - focus.y) * Math.min(1, dt * 4)
    } else {
      titleSpin += dt * 0.03
      focus.set(Math.sin(titleSpin) * 40, 0, -10 + Math.cos(titleSpin) * 18)
    }
    const portrait = camera.aspect < 1 ? 1.35 : 1
    camSpeed += (pos.speed - camSpeed) * Math.min(1, dt * 1.5)
    // Flacher Blick (rund 42 Grad), damit man Fassaden und Lichter sieht statt nur Dächer.
    const dist = (running ? 16 + camSpeed * 0.6 : 60) * ui.input.zoom * portrait
    camera.position.set(focus.x, focus.y + dist * 0.67, focus.z + dist * 0.74)
    camera.lookAt(focus.x, focus.y + 1.6, focus.z - 1)
    if (post.rows) {
      // Pixel-Look: Die Kamera rückt nur in ganzen Bildpunkten weiter, sonst flimmern die Kanten.
      camera.updateMatrixWorld()
      const unit = (2 * dist * Math.tan((camera.fov * Math.PI) / 360)) / post.rows
      for (const axis of [0, 1]) {
        snapAxis.setFromMatrixColumn(camera.matrixWorld, axis)
        const along = camera.position.dot(snapAxis)
        camera.position.addScaledVector(snapAxis, Math.round(along / unit) * unit - along)
      }
    }
    atmo.update(dt, running ? tide.day : 0.72, drueben, focus, running && s.flags.springflut && !s.flags.station_aus ? 1 : 0, dread)

    if (running)
      ui.hud({
        tide,
        goal: de.steps[step.id],
        action: hidden ? '↩' : near ? de.act[near.label] : null,
        canLure: s.world === 'drueben' && (s.items.lampe ?? 0) > 0,
        hidden,
        endlauf: s.flags.ende ? 0 : (s.vars.endlauf ?? 0),
      })
    post.render(atmo.night, drueben, camera.position.distanceTo(focus))
    requestAnimationFrame(frame)
  }

  host.applySettings()
  ui.setHud(false)
  ui.showTitle()
  for (const c of CHARS) kids[c].group.visible = false
  jonas.group.visible = false
  for (const sh of shades) sh.fig.group.visible = false
  world.refresh(s)
  for (const g of gems) g.mesh.visible = false
  marker.visible = car.visible = false
  frame()

  // Für automatische Tests und zum Ausprobieren in der Konsole.
  return {
    get s() {
      return s
    },
    api,
    host,
    ui,
    pos,
    teleport,
    renderer,
    world,
    get near() {
      return near
    },
    refresh: () => (dirty = true),
  }
}
