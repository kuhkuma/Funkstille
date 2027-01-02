// Funkstille – Pixel-Fassung: gemalte Schauplätze schräg von oben, unabhängig vom 3D-Spiel.
import { advance, read, waitForEbb } from '../systems/tide'
import type { Save } from '../core/types'
import { BEACONS, BOAT, DIKE_GATE_Y, FOLK, H, LEVER, PIER_Y, PLACES, PLANK, SHED, W, atStation, inReed, inside, onLane, sizeAt, type PlaceId } from './scene'
import { CRANE, PARTS, SECRET, SIGHTS, TAPES, TUNE, canTurn, closeness, craneStart, garble, hook } from './extras'
import { FLAGS, NAMES, TALK, fresh, goal, hints, items, notes, tapes, type Line } from './story'
import { asHero, CAMP, DIG, HEROES, MARKS, POSTS, SAY, bearing, bearingsDone, campNews, offBy, partsDone, press, tubesStart, type Hero, type Post } from './chapter2'
import { roam, spawn, type Lure } from './ghosts'
import * as audio from './audio'

const el = (id: string) => document.getElementById(id)!
const canvas = el('c') as HTMLCanvasElement
const g = canvas.getContext('2d', { alpha: false })!
const MIA = 0.5 // Größe der Figuren in der Szene
const ORDER = [[0, 1, 2, 3], [0, 3, 2, 1], [2, 0, 1, 3]] // Tretfolge: Seite, vorn, hinten
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

// Nur die Felder, die die Gezeiten des Hauptspiels brauchen. Start kurz vor Ebbe.
const save = { time: 715, world: 'deichhaven', flags: {}, vars: { tide: 0.735 } } as unknown as Save
const s = { x: 400, y: 760, vx: 0, vy: 0, look: 0, flip: 1, pedal: 0, there: 0, target: 0, signal: 0, t: 0, camX: 0, camY: 0, edge: 0, light: true }
/** Fortschritt; wird zusammen mit Ort und Gezeiten gespeichert. */
const story = { place: 'dorf' as PlaceId, hero: 'mia' as Hero, ...fresh() }
const heroName = () => HEROES.find((h) => h.id === story.hero)!.name
const haunted = () => story.place === 'deich' || story.place === 'schrott'
let ghosts = spawn()
let lure: Lure | null = null
let danger = 0
let place = PLACES.dorf
/** Abblende: wächst bis 1, führt dann `then` aus und blendet wieder auf. */
const fade = { v: 0, dir: 0, hold: 0, then: null as null | (() => void) }
function blackout(then: () => void, hold = 0) { if (!fade.dir) Object.assign(fade, { dir: 1, hold, then }) }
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
  if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') && !e.repeat && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); act() }
  if (e.code === 'KeyF' && !e.repeat) toggleLight()
  if (e.code === 'KeyQ' && !e.repeat) placeLure()
  if (e.code === 'KeyN' && !e.repeat) book(el('book').hidden)
  if (e.code === 'Escape') { book(false); for (const id of SHEETS) if (id !== 'end') el(id).hidden = true }
  if (!el('bearing').hidden && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) aim(deg + (e.code === 'ArrowLeft' ? -2 : 2))
  if (!el('tuner').hidden && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) dial(mhz + (e.code === 'ArrowLeft' ? -0.1 : 0.1))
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
// Nach dem Tippen den Fokus lösen, damit Leertaste und Enter wieder der Aktion gehören.
const tap = (id: string, run: () => void) => el(id).addEventListener('click', () => { run(); (document.activeElement as HTMLElement | null)?.blur() })
tap('talk', act); tap('lamp', toggleLight); tap('lure', placeLure); tap('bookBtn', () => book(true)); tap('close', () => book(false))
tap('sound', () => { put('sound', audio.toggle() ? 'Ton: an' : 'Ton: aus') })
el('dialog').addEventListener('click', next)
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => audio.wake())
el('tide').addEventListener('click', () => {
  if (read(save).ebbe) return say('Es ist Ebbe. Der Weg am Deich ist offen.')
  waitForEbb(save); say(`${heroName()} wartet, bis das Wasser abläuft.`)
})

let sayTimer = 0
function say(text: string, seconds = 4) { el('say').textContent = text; el('say').classList.add('on'); sayTimer = seconds }

// ---------- Gespräche ----------
let lines: readonly Line[] = [], after: null | (() => void) = null
const talking = () => lines.length > 0
const SHEETS = ['book', 'end', 'tuner', 'crane', 'team', 'tubes', 'bearing', 'chart']
const paused = () => talking() || SHEETS.some((id) => !el(id).hidden)
function speak(what: readonly Line[], then: null | (() => void) = null) {
  lines = what; after = then; sayTimer = 0; el('say').classList.remove('on'); endStick(); keys.clear(); showLine()
}
function showLine() {
  el('dialog').hidden = !talking(); document.body.classList.toggle('talk', talking())
  if (!talking()) return
  const [who, text] = lines[0], radio = who === 'jonas' || who === 'tobi' || who === 'fremd'
  const face = el('face') as HTMLImageElement
  face.hidden = radio; el('waves').hidden = !radio
  if (!face.hidden) face.src = `pixel-test/kopf_${who === 'tobias' ? 'tobi' : who}.webp`
  el('who').textContent = NAMES[who]; el('line').textContent = text
}
function next() {
  if (!talking()) return
  lines = lines.slice(1); audio.fx.next(); showLine()
  if (!talking()) { const f = after; after = null; f?.() }
}
function gain(flag: (typeof FLAGS)[number], text: string, seconds = 6) { story[flag] = true; audio.fx.found(); store(); say(text, seconds) }

// ---------- Aktionen ----------
/** Was der große Knopf gerade tut; `hot` hebt ihn hervor. */
function action(): { label: string; hot: boolean; run: () => void } {
  const near = (x: number, y: number, r: number) => Math.hypot(s.x - x, (s.y - y) * 1.2) < r
  const there = !!s.target
  if (!there) for (const f of FOLK) if ((f.who === 'mama' || f.who === 'brodersen') && f.place === story.place && near(f.x, f.y, 105)) return { label: 'Reden', hot: true, run: f.who === 'mama' ? mama : brodersen }
  const task = story.tobi ? quest(near, there) : null
  if (task) return task
  if (!there) for (const f of FOLK) if ((f.who === 'luehrs' || f.who === 'hinnerk') && f.place === story.place && near(f.x, f.y, 95)) return { label: 'Reden', hot: false, run: f.who === 'luehrs' ? luehrs : hinnerk }
  for (const t of TAPES) if (!story[t.flag] && t.place === story.place && t.drueben === there && near(t.x, t.y, 62)) return { label: 'Anhören', hot: true, run: () => listen(t) }
  if (story.contact) for (const p of PARTS) if (!story[p.flag] && p.place === story.place && p.drueben === there && near(p.x, p.y, 66)) return { label: 'Nehmen', hot: true, run: () => gain(p.flag, p.text, 6) }
  if (story.place === 'hafen') {
    if (near(LEVER[0], LEVER[1], 76) && !story.bridge) return { label: 'Kran', hot: true, run: openCrane }
    if (near(SHED[0], SHED[1], 72) && (there ? !story.shed : !story.lamp)) return { label: 'Tür', hot: true, run: shed }
    if (!story.coil && s.y < PIER_Y && s.y > 286) return { label: 'Umsehen', hot: true, run: boat }
  }
  if (story.place === 'deich' && !story.tobi && atStation(s.x, s.y)) return { label: there ? 'Rufen' : 'Umsehen', hot: true, run: station }
  const clear = s.signal >= 0.8
  if (!clear) for (const q of SIGHTS) if (q.place === story.place && near(q.x, q.y, q.r)) return { label: 'Ansehen', hot: q.flag ? !there && !story[q.flag] && story.mama : false, run: () => {
    if (q.flag && !there && !story[q.flag]) return gain(q.flag, q.hier, 8)
    say(there ? q.drueben : q.hier, 7)
  } }
  return { label: 'Funken', hot: clear && (read(save).ebbe || there || (story.coil && !story.contact)), run: radio }
}
function act() {
  if (talking()) return next()
  if (paused() || fade.dir || Math.abs(s.target - s.there) > 0.02) return
  action().run()
}
function mama() {
  if (story.hero !== 'mia') return say(`„${heroName()}! Passt bitte aufeinander auf. Und schick mir Mia zum Essen nach Hause.“`, 5)
  speak(!story.mama ? TALK.mamaFirst : story.tobi ? TALK.mamaEnd : TALK.mamaLater, () => { if (!story.mama) { story.mama = true; store(); say('Jonas’ Funkgerät eingesteckt. Was Mia herausfindet, steht im Buch.', 5) } })
}
function luehrs() { speak([['luehrs', story.artikel ? 'Das Jahr 1957 hat hier niemand vergessen. Es redet nur keiner darüber.' : 'Moin! Jonas war oft bei mir. Immer dieselbe Ecke: alte Seekarten und Funktechnik.']]) }
function hinnerk() { speak([['hinnerk', story.draht ? 'Läuft wieder wie geschmiert, das Radio. Nur das Gepfeife nachts, das bleibt.' : 'Guckt euch um, aber klettert mir nicht auf die Kühlschränke.']]) }
function brodersen() {
  if (story.hero !== 'mia') return say('„Noch mehr Kinder“, brummt Brodersen. „Geht mir bloß nicht ins Watt.“', 5)
  if (story.key) return speak(TALK.brodersenLater)
  if (story.lamp) return speak(TALK.brodersenKey, () => gain('key', 'Kutterschlüssel bekommen. Die Öllampe darf Mia behalten.'))
  if (story.asked) return speak(TALK.brodersenWait)
  if (!story.visits) return speak(TALK.brodersenFirst)
  speak(TALK.brodersenAsk, () => { story.asked = true; store() })
}
function shed() {
  if (s.target) { audio.fx.door(); return gain('shed', 'Hier hält nur ein morscher Riegel. Mia drückt ihn weg. Ganz weit entfernt knarrt eine zweite Tür …', 7) }
  if (!story.shed) return say(story.visits ? 'Die Tür klemmt fest. Ob sie im Drüben auch zu ist?' : 'Der Netzschuppen. Die Tür klemmt fest.', 5)
  gain('lamp', 'Die Tür steht offen! Drinnen hängt Brodersens alte Öllampe.')
}
function boat() {
  story.sawBoat = true
  if (!s.target) return say(story.bridge ? 'Bei dem Seegang rutscht die Laufbrücke hin und her. Viel zu gefährlich. Drüben liegt der Kutter still.' : story.visits ? 'Der blaue Kutter schwimmt zu weit draußen. Im Drüben liegt der Hafen trocken …' : 'Der blaue Kutter schaukelt im Wasser. Da kommt Mia nicht hin.', 6)
  if (!story.bridge) { story.gap = true; store(); return say('Der Schlick vor dem Kutter ist bodenlos. Ohne Brücke geht es nicht. An der Bordwand steht mit Kreide: „Stegende, 98,2“.', 9) }
  if (!story.key) { story.locked = true; store(); return say('Mia balanciert über die Laufbrücke an Bord. Das Steuerhaus ist abgeschlossen. Auf einem Schild steht: Hafenmeister.', 8) }
  blackout(() => gain('coil', 'Der Schlüssel passt! Im Steuerhaus findet Mia eine Funkspule. Das Signal reicht jetzt viel weiter.', 8), 0.9)
}
function station() {
  if (!s.target) return say('Eine schwere Kette. Drinnen brennt Licht, aber niemand antwortet. Jonas ist auf der anderen Seite.', 7)
  if (!story.batt || !story.cable) {
    story.panel = true; store()
    const miss = [story.batt ? '' : 'eine Batterie', story.cable ? '' : 'ein Stück Kabel'].filter(Boolean).join(' und ')
    return say(`Eine alte Rufanlage, völlig tot. Es fehlt noch ${miss}. Vielleicht liegt so etwas hier im Strandgut.`, 8)
  }
  speak(TALK.ending, () => {
    put('endTitle', 'Ende von Kapitel 1'); put('endText', 'Mia weiß jetzt, wo Jonas ist. Und sie ist nicht mehr allein.')
    story.tobi = true; store(); audio.fx.found()
    put('endFacts', `Spielzeit: ${Math.max(1, Math.round(story.sec / 60))} Minuten. Funkspuren: ${tapes(story)} von 6.`)
    el('end').hidden = false
  })
}
function listen(t: (typeof TAPES)[number]) {
  speak(t.text.map((x) => ['jonas', x] as const), () => {
    gain(t.flag, `Funkspur „${t.title}“ gefunden. ${tapes({ ...story, [t.flag]: true })} von 6.`, 4)
    if (tapes(story) === 6 && !story.secret) speak(SECRET, () => gain('secret', 'Alle Funkspuren gefunden. Wer funkt da aus dem Jahr 1957?', 7))
  })
}

// ---------- Kapitel 2 ----------
type Near = (x: number, y: number, r: number) => boolean
function quest(near: Near, there: boolean): ReturnType<typeof action> | null {
  const does = (label: string, run: () => void) => ({ label, hot: true, run })
  /** Nur eine bestimmte Figur kann das; die anderen sehen, was fehlt. */
  const only = (who: Hero, label: string, run: () => void, other: string) => (story.hero === who ? does(label, run) : { label: 'Ansehen', hot: true, run: () => say(other, 6) })
  if (story.place === 'wald' && !there) {
    if ((Object.keys(CAMP) as Hero[]).some((k) => k !== story.hero && near(CAMP[k].x, CAMP[k].y, 88))) return does('Reden', camp)
    if (story.oleDabei && !story.kompass && story.hero === 'ole' && near(DIG.x, DIG.y, 74)) return does('Graben', () => gain('kompass', 'Unter dem Laub liegt eine Blechdose. Darin: Jonas’ Kompass! Die Nadel zeigt aufs Watt.', 8))
  }
  if (story.place === 'markt' && !there) {
    if (story.treff && !story.karte && near(1515, 614, 62)) return only('karla', 'Klettern', () => gain('karte', 'Karla ist mit zwei Griffen oben. Oles Karte! Nur ein bisschen nass.'), 'Oben auf dem Wartehäuschen flattert ein Stück Papier. Viel zu hoch. Hier müsste jemand hochklettern.')
    if (story.treff && !story.artikel && near(330, 616, 105)) return does('Reden', () => speak(asHero(SAY.luehrs, story.hero), () => gain('artikel', 'Zeitungsausschnitt von 1957 bekommen.', 5)))
    if (story.antenne && !story.pMarkt && near(1127, 614, 80)) return only('karla', 'Peilen', () => openBearing('pMarkt'), 'Vom Kirchturm aus könnte man gut peilen. Aber die Leiter ist steil. Das traut sich nur Karla.')
  }
  if (story.place === 'schrott' && !there) {
    if (story.treff && !story.draht && near(1535, 240, 110)) return story.hero === 'tobi' ? does('Radio', openTubes) : does('Reden', () => speak(asHero(SAY.hinnerk, story.hero)))
    if (story.treff && !story.stab && near(1040, 776, 78)) return only('karla', 'Klettern', () => gain('stab', 'Karla schraubt ganz oben den besten Antennenstab ab und rutscht am Mast herunter.'), 'Der beste Antennenstab sitzt ganz oben am Mast. Da müsste jemand hochklettern.')
  }
  if (story.place === 'schrott' && there && story.treff && !story.roehre && near(1250, 420, 92)) return only('tobi', 'Ausbauen', () => gain('roehre', 'Tobi löst vier Schrauben. Die Röhre glimmt in seiner Hand weiter, ganz ohne Strom.'), 'Einer der Fernseher flimmert, ganz ohne Strom. Tobi wüsste, wie man die Röhre ausbaut.')
  if (story.antenne && !there && !story.pSteg && story.place === 'hafen' && s.y < PIER_Y) return does('Peilen', () => openBearing('pSteg'))
  if (story.antenne && !there && !story.pBoot && story.place === 'deich' && near(205, 545, 100)) return does('Peilen', () => openBearing('pBoot'))
  return null
}
/** Gespräch am Lagerplatz, je nach Stand der Dinge. */
function camp() {
  if (!story.treff) return speak(SAY.treff, () => gain('treff', 'Tobi ist dabei! Über das Bild unter dem Buch wechselst du die Figur.', 7))
  if (story.karte && !story.oleDabei) return speak(SAY.karte, () => gain('oleDabei', 'Ole ist dabei! Er findet, was andere übersehen.', 6))
  if (partsDone(story) && !story.antenne) return speak(SAY.bauen, () => gain('antenne', 'Tobis Richtantenne ist fertig.', 5))
  if (bearingsDone(story) && !story.ende2) return openChart()
  say(story.ende2 ? '„Morgen bei Ebbe gehen wir zum Pfahlkreis. Alle zusammen.“' : story.antenne ? '„Kirchturm, Stegende, Ruderboot. Dann haben wir es.“' : !story.karlaDabei ? '„Zeig es mir“, sagt Karla. „Dein komisches Dorf ohne Wasser.“' : !story.oleDabei ? '„Meine Karte“, murmelt Ole. „Irgendwo auf dem Marktplatz.“' : '„Stab, Draht, Röhre, Kompass“, zählt Tobi an den Fingern ab.', 6)
}
// Figur wechseln
tap('teamBtn', () => {
  if (paused() || fade.dir) return
  if (danger > 0.15) return say('Nicht jetzt! Ein Schatten ist in der Nähe.', 3)
  endStick(); keys.clear()
  el('crew').replaceChildren(...HEROES.filter((h) => h.free(story)).map((h) => {
    const b = document.createElement('button'), i = document.createElement('img'), n = document.createElement('b'), t = document.createElement('span')
    i.src = `pixel-test/kopf_${h.id}.webp`; i.alt = ''; n.textContent = h.name; t.textContent = h.can
    b.dataset.hero = h.id; b.className = h.id === story.hero ? 'here' : ''; b.append(i, n, t)
    b.addEventListener('click', () => { story.hero = h.id; el('team').hidden = true; audio.fx.found(); store(); say(`${h.name} übernimmt.`, 2.5); b.blur() })
    return b
  }))
  el('team').hidden = false
})
tap('teamClose', () => { el('team').hidden = true })
// Radio reparieren
let tubes = tubesStart()
function openTubes() { tubes = tubesStart(); endStick(); el('tubes').hidden = false; drawTubes('Jede Röhre schaltet ihre Nachbarn mit um. Alle fünf müssen glühen.') }
function drawTubes(text: string) {
  put('tubeText', text)
  el('tubeRow').replaceChildren(...tubes.map((on, i) => {
    const b = document.createElement('button'); b.className = on ? 'on' : ''; b.setAttribute('aria-label', `Röhre ${i + 1}, ${on ? 'glüht' : 'dunkel'}`)
    b.addEventListener('click', () => {
      tubes = press(tubes, i); audio.fx.lamp()
      if (!tubes.every(Boolean)) return drawTubes(`${tubes.filter(Boolean).length} von 5 Röhren glühen.`)
      el('tubes').hidden = true; speak(SAY.hinnerkDank, () => gain('draht', 'Eine Rolle Draht von Hinnerk bekommen.'))
    })
    return b
  }))
}
tap('tubeReset', () => { tubes = tubesStart(); drawTubes('Alles auf Anfang.') }); tap('tubeClose', () => { el('tubes').hidden = true })
// Peilen
let post: Post = 'pSteg', deg = 0
const WIND = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest']
function openBearing(p: Post) { post = p; endStick(); el('bearing').hidden = false; aim(180) }
function aim(v: number) {
  put('aimTip', 'Dreh die Antenne, bis die vier Töne am lautesten sind.')
  deg = (Math.round(v) + 360) % 360
  const c = Math.max(0, 1 - offBy(deg, bearing(post)) / 70)
  ;(el('aim') as HTMLInputElement).value = `${deg}`; put('aimDeg', `${deg}° ${WIND[Math.round(deg / 45) % 8]}`)
  el('aimBar').style.width = `${Math.round(c ** 1.6 * 100)}%`; el('needle').style.transform = `rotate(${deg}deg)`
}
el('aim').addEventListener('input', () => aim(Number((el('aim') as HTMLInputElement).value)))
tap('aimDown', () => aim(deg - 2)); tap('aimUp', () => aim(deg + 2)); tap('aimClose', () => { el('bearing').hidden = true })
tap('aimSet', () => {
  const off = offBy(deg, bearing(post))
  if (off > 4) { audio.fx.lamp(); return put('aimTip', off < 15 ? 'Fast! Die Töne sind noch nicht ganz klar.' : 'Zu schwach. Die Richtung stimmt nicht.') }
  el('bearing').hidden = true; gain(post, `Peilung vom Punkt „${POSTS[post].name}“ notiert. ${bearingsDone({ ...story, [post]: true }) ? 'Das war die dritte!' : ''}`.trim(), 5)
})
// Oles Karte
function openChart() {
  endStick(); el('chart').hidden = false; put('chartText', 'Drei Linien. Wo kommen die Töne her?')
  el('marks').replaceChildren(...MARKS.map((m) => {
    const b = document.createElement('button'); b.textContent = m.name
    b.addEventListener('click', () => {
      if (m.name !== 'Pfahlkreis') { audio.fx.lamp(); return put('chartText', `${m.name}? Da läuft nur eine Linie durch.`) }
      el('chart').hidden = true
      speak(SAY.finale, () => {
        story.ende2 = true; store(); audio.fx.found()
        put('endTitle', 'Ende von Kapitel 2'); put('endText', 'Jonas ist nicht allein. Und das Ziel liegt mitten im Watt.')
        put('endFacts', `Spielzeit Kapitel 2: ${Math.max(1, Math.round(story.sec2 / 60))} Minuten. Funkspuren: ${tapes(story)} von 6.`); el('end').hidden = false
      })
    })
    return b
  }))
}
tap('chartClose', () => { el('chart').hidden = true })

// ---------- Kran ----------
let crane = craneStart()
function openCrane() {
  if (s.target) return say('Der Kran ist festgerostet. Hier bewegt sich nichts mehr. Hier nicht …', 6)
  if (!story.gap) return say('Der alte Hafenkran. Die Hebel gehen noch, aber Mia weiß nicht, wozu sie ihn brauchen könnte.', 6)
  crane = craneStart(); el('crane').hidden = false; drawCrane('Das Getriebe ist verschlissen: Der Kran dreht nur zwei Rasten vor oder drei zurück.')
}
function drawCrane(text: string) {
  el('slots').replaceChildren(...Array.from({ length: CRANE.slots }, (_, i) => {
    const d = document.createElement('div'), top = document.createElement('b'), low = document.createElement('span')
    top.textContent = i === crane.at ? (crane.holds ? '▼ Brücke' : '▼ Haken') : ''
    low.textContent = crane.done && i === CRANE.drop ? 'Kutter mit Brücke' : i === CRANE.drop ? 'Kutter' : i === CRANE.load && !crane.holds && !crane.done ? 'Laufbrücke' : ''
    d.className = i === crane.at ? 'here' : ''; d.dataset.n = `${i + 1}`; d.append(top, low); return d
  }))
  put('craneText', text)
  ;(el('fwd') as HTMLButtonElement).disabled = !canTurn(crane, CRANE.fwd); (el('back') as HTMLButtonElement).disabled = !canTurn(crane, -CRANE.back)
}
const turn = (by: number) => { if (canTurn(crane, by)) { crane.at += by; audio.fx.door(); drawCrane(crane.holds ? 'Die Laufbrücke schwingt am Haken.' : 'Der Haken schaukelt im Wind.') } }
tap('fwd', () => turn(CRANE.fwd)); tap('back', () => turn(-CRANE.back))
tap('hook', () => {
  const got = hook(crane); audio.fx.lamp()
  if (got === 'abgesetzt') { el('crane').hidden = true; audio.fx.door(); return gain('bridge', 'Die Laufbrücke liegt am Kutter! Und irgendwo, ganz leise, schlägt ein zweites Mal Holz auf Holz.', 8) }
  drawCrane(got === 'gefasst' ? 'Der Haken fasst die Laufbrücke. Jetzt ab zum Kutter!' : got === 'leer' ? 'Hier hängt nichts am Haken.' : 'Hier abgesetzt würde die Brücke ins Wasser fallen.')
})
tap('craneClose', () => { el('crane').hidden = true })

// ---------- Frequenz einstellen ----------
let mhz = 89
function dial(v: number) {
  mhz = Math.round(Math.max(88, Math.min(108, v)) * 10) / 10
  ;(el('knobHz') as HTMLInputElement).value = `${mhz}`; put('hz', `${mhz.toFixed(1).replace('.', ',')} MHz`)
  put('tuneTip', 'Dreh, bis die Stimme klar wird. Oder such nach der richtigen Zahl.')
}
function tuning(t: number) {
  const c = closeness(mhz, tune().mhz)
  put('heard', garble(c, t)); el('clear').style.width = `${Math.round(c * 100)}%`
  return c
}
el('knobHz').addEventListener('input', () => dial(Number((el('knobHz') as HTMLInputElement).value)))
tap('hzDown', () => dial(mhz - 0.1)); tap('hzUp', () => dial(mhz + 0.1)); tap('tunerClose', () => { el('tuner').hidden = true })
tap('send', () => {
  const { mhz: right, flag } = tune()
  if (Math.abs(mhz - right) > 0.05) { audio.fx.lamp(); return put('tuneTip', closeness(mhz, right) > 0.5 ? 'Ganz nah! Noch ein kleines Stück.' : 'Nur Rauschen.') }
  el('tuner').hidden = true; story[flag] = true; store(); audio.fx.found(); transmit()
})
tap('endBtn', () => { el('end').hidden = true })
/** Funken: An den Funkorten kippt bei Ebbe die Welt – und an derselben Stelle zurück. */
function radio() {
  if (s.signal < 0.8) return say(place.silent ? 'Nur Rauschen. Hier kommt nichts an.' : story.place === 'deich' ? 'Nur Rauschen. Beim alten Ruderboot links am Weg ist es klarer.' : story.place === 'hafen' ? (story.visits ? 'Zu leise. Am Ende des Stegs ist es klarer.' : 'Nur Rauschen. Vielleicht ist das Signal am Deich besser.') : 'Nur Rauschen. Am Deichtor ist es klarer.')
  if (story[tune().flag]) return transmit()
  dial(mhz); endStick(); el('tuner').hidden = false
}
function transmit() {
  if (story.place === 'hafen' && story.coil && !story.contact) return speak(TALK.jonasClear, () => { story.contact = true; store(); say('Das Deichtor im Dorf ist jetzt offen.', 5) })
  if (!s.target && !read(save).ebbe) return say('„… warte … das Wasser … bei Ebbe …“')
  s.target = s.target ? 0 : 1; audio.fx.cross()
  save.world = (s.target ? 'drueben' : 'deichhaven') as Save['world']
  if (s.target) { story.visits++; ghosts = spawn(story.place); if (story.visits === 1) pending = TALK.jonasFirst; else if (story.treff && !story.karlaDabei) { story.karlaDabei = true; pending = SAY.beweis } else say('Das Drüben. Ganz still.') }
  else { lure = null; say('Die Lichter sind wieder an.') }
  store()
}
/** Gespräch, das erst nach der Überblendung beginnt. */
let pending: readonly Line[] | null = null

// ---------- Licht und Köder ----------
function toggleLight() { if (!paused()) { s.light = !s.light; audio.fx.lamp() } }
const canLure = () => story.key && haunted() && !!s.target
function placeLure() {
  if (paused() || fade.dir || !canLure()) return
  if (lure) return say('Die Öllampe brennt schon.', 2)
  lure = { x: s.x, y: Math.min(900, s.y + 2), left: 15 }; audio.fx.lamp(); say('Die Öllampe brennt. Jetzt schnell weg hier!', 3)
}
const hidden = () => inReed(place, s.x, s.y)
function haunt(dt: number) {
  danger = 0
  if (!haunted() || !s.target || s.there < 0.95 || fade.dir) return
  if (!story.shadow) { story.shadow = true; store(); return speak(TALK.shadows) }
  if (lure && (lure.left -= dt) <= 0) { lure = null; say('Die Öllampe ist aus und wieder eingesteckt.', 3) }
  const out = roam(ghosts, { x: s.x, y: s.y, light: s.light, reed: hidden(), moving: Math.hypot(s.vx, s.vy) > 40 }, lure, dt)
  danger = out.danger
  if (out.seen) { audio.fx.seen(); say(`Ein Schatten hat ${heroName()} bemerkt! ${place.hide ? 'Ins Schilf' : 'Hinter den Schrott'}, Licht aus!`, 3) }
  if (out.caught) {
    audio.fx.caught()
    blackout(() => {
      Object.assign(s, story.place === 'schrott' ? { x: 835, y: 80, look: 1 } : { x: 836, y: 880, look: 2 }, { vx: 0, vy: 0, light: false }); ghosts = spawn(story.place); lure = null; snapCam = true
      say(`Kalt. Still. ${heroName()} steht wieder ${story.place === 'schrott' ? 'am Eingang' : 'am Deich'}. Die Lampe ist aus.`, 5)
    }, 0.5)
  }
}

// ---------- Notizbuch ----------
let tip = 0
tap('tip', () => { put('tipText', hints(story).slice(0, ++tip).join(' ')); put('tip', tip > 1 ? 'Das war der letzte Tipp' : 'Noch ein Tipp'); tip = Math.min(tip, 2) })
function book(open: boolean) {
  if (open && paused()) return
  el('book').hidden = !open; sure = 0; tip = 0; put('tipText', ''); put('tip', 'Tipp zeigen'); put('again', 'Neu beginnen'); endStick(); keys.clear()
  if (!open) return
  const fill = (id: string, list: [string, string][]) => el(id).replaceChildren(...list.map(([a, b]) => {
    const li = document.createElement('li'), t = document.createElement('b'); t.textContent = a; li.append(t, b); return li
  }))
  fill('items', items(story)); fill('notes', notes(story).length ? notes(story) : [['Noch leer', 'Sprich mit den Leuten im Dorf.']])
  fill('tapes', TAPES.map((t, i) => story[t.flag] ? [t.title, t.text.join(' ')] : [`Aufnahme ${i + 1}`, 'Noch nicht gefunden.']))
  put('tapeCount', `Funkspuren ${tapes(story)} von 6`); put('bookGoal', goal(story)); put('sound', audio.isOn() ? 'Ton: an' : 'Ton: aus')
}
/** Durchs Deichtor ins Vorland und zurück. */
function throughGate(out: boolean) {
  blackout(() => {
    enter(out ? 'deich' : 'dorf'); ghosts = spawn(story.place); lure = null
    Object.assign(s, out ? { x: 836, y: 870, vx: 0, vy: -90, look: 2 } : { x: 908, y: 470, vx: 0, vy: 60, look: 1 })
    snapCam = true; store(); say(s.target ? `${place.name} im Drüben` : place.name, 2.5)
  })
}
/** Wechsel in den Nachbarort über den Bildrand, auf gleicher Höhe der Straße. */
const tune = () => TUNE[story.place] ?? TUNE.dorf!
/** Wechsel über einen Weg nach oben oder unten. */
function walkTo(d: NonNullable<(typeof place)['doors']>[number]) {
  blackout(() => {
    enter(d.to); ghosts = spawn(story.place); lure = null
    Object.assign(s, { x: d.at[0], y: d.at[1], vx: 0, vy: d.look === 1 ? 90 : -90, look: d.look })
    snapCam = true; store(); say(s.target ? `${place.name} im Drüben` : place.name, 2.5)
  })
}
function travel(to: PlaceId, from: 'left' | 'right') {
  blackout(() => {
    enter(to)
    s.x = from === 'left' ? 92 : W - 92
    s.y = Math.max(700, Math.min(828, s.y))
    s.vx = from === 'left' ? 120 : -120; s.vy = 0
    snapCam = true; store(); say(s.target ? `${place.name} im Drüben` : place.name, 2.5)
  })
}
function enter(to: PlaceId) {
  story.place = to; place = PLACES[to]
  smoke = place.chimneys.flatMap(([x, y]) => [0, 1, 2, 3, 4].map((i) => ({ x, y, age: i / 5 })))
}

// ---------- Spielstand ----------
const KEY = 'funkstille-pixel-v1'
function store() {
  try { localStorage.setItem(KEY, JSON.stringify({ story, x: s.x, y: s.y, drueben: !!s.target, time: save.time, tide: save.vars.tide })) } catch { /* ohne Speicher spielbar */ }
}
function restore() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (!d || !(d.story?.place in PLACES) || !inside(PLACES[d.story.place as PlaceId], d.x, d.y)) return false
    for (const k of FLAGS) story[k] = d.story[k] === true
    if (!('shadow' in d.story)) { // Spielstand aus der Fassung vor den Gesprächen
      story.tobi = false
      if (story.coil) story.locked = story.asked = story.shed = story.lamp = story.key = true
      if (story.visits || d.story.visits) story.mama = true
    }
    if (!('gap' in d.story)) { // Spielstand aus der Fassung vor dem Ausbau
      if (d.story.visits) story.zettel = story.fDorf = true
      if (story.locked || story.coil) story.gap = story.bridge = story.fSteg = true
      if (story.contact) story.fBoot = true
      if (story.tobi) story.panel = story.batt = story.cable = true
    }
    story.sec = Number(d.story.sec) || 0; story.sec2 = Number(d.story.sec2) || 0
    story.hero = HEROES.find((h) => h.id === d.story.hero && h.free(story))?.id ?? 'mia'
    story.visits = Number(d.story.visits) || 0
    enter(d.story.place); s.x = d.x; s.y = d.y
    s.target = s.there = d.drueben ? 1 : 0
    save.world = (d.drueben ? 'drueben' : 'deichhaven') as Save['world']
    save.time = Number(d.time) || save.time
    if (Number.isFinite(d.tide)) save.vars.tide = d.tide
    return true
  } catch { return false }
}
addEventListener('pagehide', store)
document.addEventListener('visibilitychange', () => { if (document.hidden) { store(); audio.sleep() } else audio.wake() })
let sure = 0
tap('again', () => {
  if (performance.now() - sure > 3000) { sure = performance.now(); return put('again', 'Wirklich? Noch einmal tippen') }
  book(false)
  blackout(() => {
    Object.assign(story, fresh(), { hero: 'mia' }); enter('dorf'); ghosts = spawn(story.place); lure = null; pending = null
    Object.assign(s, { x: 400, y: 760, vx: 0, vy: 0, there: 0, target: 0, look: 0, flip: 1, light: true })
    save.world = 'deichhaven' as Save['world']; save.time = 715; save.vars.tide = 0.735
    snapCam = true; store(); say('Deichhaven, Herbst 1987. Seit der Sturmnacht ist Mias Bruder verschwunden.', 6)
  })
})

// ---------- Leben im Bild ----------
const leaves = Array.from({ length: 34 }, () => ({ x: rnd(0, W), y: rnd(0, H), p: rnd(0, 6), v: rnd(22, 48), c: Math.floor(rnd(0, 4)) }))
const LEAF = ['#d8701c', '#e8a02e', '#b8401e', '#c8862a']
const fog = Array.from({ length: 11 }, (_, i) => ({ x: rnd(0, W), y: i < 5 ? rnd(150, 330) : rnd(600, 880), r: rnd(200, 380), v: rnd(6, 17) * (i % 2 ? 1 : -0.7) }))
let smoke: { x: number; y: number; age: number }[] = []
let snapCam = true
const blob = (rgb: string) => {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const k = c.getContext('2d')!, r = k.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.4, `rgba(${rgb},.38)`); r.addColorStop(1, `rgba(${rgb},0)`)
  k.fillStyle = r; k.fillRect(0, 0, 128, 128); return c
}
const WARM = blob('255,168,72'), COLD = blob('150,205,255'), MIST = blob('176,196,222'), RED = blob('255,70,50'), BEAM = blob('255,222,150'), DARK = blob('4,6,14')
const puff = (im: HTMLCanvasElement, x: number, y: number, rx: number, ry: number, a: number) => {
  if (a <= 0.003) return
  g.globalAlpha = Math.min(1, a); g.drawImage(im, x - rx, y - ry, rx * 2, ry * 2)
}
const noise = (t: number, k: number) => Math.sin(t * 7.1 + k) * Math.sin(t * 2.3 + k * 1.7) * Math.sin(t * 13.7 + k * 0.3)
const ease = (v: number) => v * v * (3 - 2 * v)

const art: Record<string, HTMLImageElement> = {}

function move(dt: number) {
  let ix = stick.x, iy = stick.y
  for (const k of keys) { ix += MOVE[k][0]; iy += MOVE[k][1] }
  const l = Math.hypot(ix, iy)
  if (l > 1) { ix /= l; iy /= l }
  if (l < 0.18 || paused() || fade.dir || Math.abs(s.target - s.there) > 0.5) ix = iy = 0
  // Sanft anfahren, ausrollen. In die Tiefe ist der Weg perspektivisch verkürzt.
  const k = 1 - Math.exp(-dt * (ix || iy ? 4.2 : 3))
  s.vx += (ix * 250 - s.vx) * k; s.vy += (iy * 165 - s.vy) * k
  const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt
  if (inside(place, nx, ny)) { s.x = nx; s.y = ny }
  else if (Math.abs(s.vx) > 1 && inside(place, nx, s.y)) { s.x = nx; s.vy *= 0.5 }
  else if (Math.abs(s.vy) > 1 && inside(place, s.x, ny)) { s.y = ny; s.vx *= 0.5 }
  else { // an schrägen Kanten entlanggleiten
    const slide = ([[0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]] as const).find(([a, b]) => a * s.vx + b * s.vy > 12 && inside(place, s.x + a * 70 * dt, s.y + b * 70 * dt))
    if (slide) { s.x += slide[0] * 70 * dt; s.y += slide[1] * 70 * dt } else s.vx = s.vy = 0
  }
  if (story.place === 'dorf' && s.y < DIKE_GATE_Y && iy < -0.5 && !fade.dir) {
    if (story.contact) throughGate(true)
    else if (s.edge <= 0 && s.signal > 0.8) { s.edge = 8; if (sayTimer <= 0) say('Das Deichtor ist verschlossen.', 3) }
  }
  const door = fade.dir ? undefined : place.doors?.find(({ zone: z }) => s.x > z[0] && s.x < z[2] && s.y > z[1] && s.y < z[3])
  if (door) walkTo(door)
  const cx = Math.max(66, Math.min(W - 66, s.x)), cy = door ? s.y : Math.min(926, s.y)
  if (cx !== s.x || cy !== s.y) {
    const to = s.x < cx ? place.left : s.x > cx ? place.right : undefined
    s.x = cx; s.y = cy
    if (story.place === 'deich' && s.y >= 926 && onLane(s.x)) { throughGate(false); s.edge = 5 }
    else if (story.place === 'deich' && s.x > 66) { /* Wiese endet am Bildrand */ }
    else if (to) { travel(to, to === place.left ? 'right' : 'left'); s.edge = 5 }
    else if (s.edge <= 0) say('Hier geht es später zum nächsten Ort.')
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

const pic = (layer: string) => art[`${story.place}_${layer}`]
function drawMia(there: number) {
  const im0 = art[story.hero], fw = im0.width / 12, fh = im0.height
  const size = sizeAt(place, s.y) * MIA, w = fw * size, h = fh * size
  const f = s.look * 4 + ORDER[s.look][Math.floor(s.pedal) % 4]
  const flip = s.look === 0 ? s.flip : 1
  const put = (im: HTMLImageElement, a: number, mirror: boolean) => {
    if (a <= 0.01) return
    g.save(); g.translate(s.x, s.y); g.scale(flip, mirror ? -0.8 : 1); g.globalAlpha = a
    g.drawImage(im, f * fw, 0, fw, fh, -w / 2, -h, w, h); g.restore()
  }
  if (!place.wet || place.wet(s.x, s.y)) put(im0, 0.2 * (1 - there), true) // Spiegelung auf dem nassen Pflaster
  puff(DARK, s.x, s.y - 2, s.look ? 24 * size * 2 : w * 0.5, 9, 0.75)
  put(im0, 1, false); put(art[`${story.hero}_drueben`], there, false)
  if (!s.light) return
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
  if (fade.dir > 0 && (fade.v += dt / 0.32) >= 1) { fade.v = 1; fade.dir = -1; fade.then?.(); fade.then = null }
  else if (fade.dir < 0) { if (fade.hold > 0) fade.hold -= dt; else if ((fade.v -= dt / 0.4) <= 0) fade.v = fade.dir = 0 }
  if (!paused()) { advance(save, dt); if (!story.tobi) story.sec += dt; else if (!story.ende2) story.sec2 += dt }
  const tuned = el('tuner').hidden ? -1 : tuning(s.t)
  const tide = read(save)
  move(dt); if (!paused()) haunt(dt)
  if (pending && s.there > 0.98 && !fade.dir) { const p = pending; pending = null; speak(p) }
  const d = Math.hypot(s.x - place.signal[0], (s.y - place.signal[1]) * 1.1)
  // Im Hafen ist vor dem ersten Übergang kaum etwas zu hören.
  s.signal = Math.max(0, 1 - d / 430) * (place.silent ? 0 : story.place === 'hafen' && !story.visits ? 0.35 : story.place === 'deich' && !story.contact ? 0 : 1)
  s.there += Math.sign(s.target - s.there) * Math.min(Math.abs(s.target - s.there), dt / 1.8)
  if (s.target && !tide.ebbe && !fade.dir && !paused()) { s.target = 0; lure = null; audio.fx.cross(); save.world = 'deichhaven' as Save['world']; store(); say('Die Flut kommt. Das Drüben lässt dich los.', 5) }
  const there = ease(s.there), here = 1 - there

  // Kamera folgt weich, schaut voraus und rastet auf ganze Gerätepunkte ein.
  const viewW = vw / zoom, viewH = vh / zoom
  const gx = Math.max(0, Math.min(W - viewW, s.x + s.vx * 0.3 - viewW / 2)), gy = Math.max(0, Math.min(H - viewH, s.y - 50 + s.vy * 0.3 - viewH * 0.55))
  const k = dt && !snapCam ? 1 - Math.exp(-dt * 3.4) : 1
  snapCam = false
  s.camX += (gx - s.camX) * k; s.camY += (gy - s.camY) * k
  g.setTransform(zoom, 0, 0, zoom, -Math.round(s.camX * zoom), -Math.round(s.camY * zoom))
  g.imageSmoothingEnabled = zoom < 1.5
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1

  if (here > 0) {
    g.drawImage(pic('hier'), 0, 0)
    if (place.flood) {
      g.globalAlpha = Math.max(0, (tide.level + 0.45) / 1.45) * 0.85 // Watt läuft voll
      g.drawImage(pic('flut'), Math.sin(s.t * 0.4) > 0 ? 0 : -1, 0)
    }
    g.fillStyle = '#9fc4ee'
    place.glitter.forEach(([x, y], i) => { // Glitzern auf dem Hafenwasser
      const a = Math.sin(s.t * (0.7 + (i % 7) * 0.13) + i * 2.4)
      if (a > 0.35) { g.globalAlpha = (a - 0.35) * 0.75 * here; g.fillRect(x - 4 + Math.round(a * 3), y, 8, 2) }
    })
  }
  if (there > 0) { g.globalAlpha = there; g.drawImage(pic('drueben'), 0, 0) }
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
  const lights = (front: boolean) => place.lights.forEach(([x, y, r], i) => (y > 800) === front && puff(WARM, x, y, r, r, here * (0.3 + 0.14 * noise(s.t * 0.5, i * 3.1))))
  lights(false)
  const flick = noise(s.t * 0.7, 9) > 0.5 ? 0.35 : 0.9 + 0.1 * noise(s.t, 1)
  for (const { head: [x, y], road = 720 } of place.lamps) {
    puff(WARM, x, y, 105, 105, here * 0.62 * flick); puff(WARM, x, road, 150, 58, here * 0.34 * flick)
    // Im Drüben glimmt die Laterne auf, wenn das Signal stark wird.
    puff(COLD, x, y, 80, 80, there * (noise(s.t * 1.8, 4) > 0.08 ? 0.5 : 0.04) * (0.25 + s.signal))
  }
  puff(COLD, place.signal[0], place.signal[1] - 40, 95, 60, Math.max(0, s.signal - 0.55) * (tide.ebbe || s.target ? 0.95 : 0.2) * (0.75 + 0.25 * Math.sin(s.t * 3)))
  if (story.place === 'deich') puff(COLD, 1251, 179, 70, 60, there * (0.35 + 0.25 * Math.sin(s.t * 1.7)))
  if (story.place === 'hafen') {
    for (const { at: [x, y], red } of BEACONS) {
      const on = red ? Math.max(0, Math.sin(s.t * 1.9)) : (s.t % 5 < 0.5 ? 1 : 0.15)
      puff(red ? RED : BEAM, x, y, 62, 62, here * on * 0.9); if (red) puff(RED, x, 170, 22, 34, here * on * 0.4)
    }
    if (!story.coil) puff(COLD, BOAT[0], BOAT[1], 46, 46, there * (0.35 + 0.3 * Math.sin(s.t * 2.6)))
  }
  g.globalCompositeOperation = 'source-over'

  g.imageSmoothingEnabled = true
  if (story.place === 'hafen' && story.shed) { // die Tür des Netzschuppens steht einen Spalt offen
    g.globalAlpha = 0.92; g.fillStyle = '#07080f'; g.fillRect(443, 517, 17, 118)
    if (!story.lamp) { g.globalCompositeOperation = 'lighter'; puff(WARM, 452, 575, 30, 44, here * 0.5); g.globalCompositeOperation = 'source-over' }
  }
  if (story.place === 'hafen' && story.bridge) { // Laufbrücke zwischen Steg und Kutter
    const [ax, ay] = PLANK.from, [bx, by] = PLANK.to, n = 9, sway = here * Math.sin(s.t * 1.3) * 1.5
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1), x = Math.round(ax + (bx - ax) * f), y = Math.round(ay + (by - ay) * f + Math.sin(f * Math.PI) * 4 + sway * f)
      g.globalAlpha = 1; g.fillStyle = there > 0.5 ? '#3f4652' : '#5b4634'; g.fillRect(x - 5, y, 9, 12)
      g.fillStyle = there > 0.5 ? '#6a7584' : '#8d6c4c'; g.fillRect(x - 5, y, 8, 3)
    }
  }
  // Funkeln: Aufnahmen und Fundstücke.
  const glint = (x: number, y: number, col: string, im: HTMLCanvasElement) => {
    const a = Math.max(0, Math.sin(s.t * 2.1 + x)) ** 3, on = s.target ? there : here
    if (on < 0.5) return
    g.globalAlpha = 1; g.fillStyle = '#10131c'; g.fillRect(x - 7, y - 7, 14, 9); g.fillStyle = '#59606e'; g.fillRect(x - 6, y - 6, 12, 2)
    g.globalCompositeOperation = 'lighter'; puff(im, x, y - 4, 24, 20, a * 0.8); g.globalCompositeOperation = 'source-over'
    if (a > 0.3) { g.globalAlpha = a; g.fillStyle = col; g.fillRect(x - 1, y - 13, 2, 10); g.fillRect(x - 5, y - 9, 10, 2) }
  }
  for (const t of TAPES) if (!story[t.flag] && t.place === story.place && t.drueben === !!s.target) glint(t.x, t.y, '#ffd591', WARM)
  if (story.contact) for (const p of PARTS) if (!story[p.flag] && p.place === story.place && p.drueben === !!s.target) glint(p.x, p.y, '#cfe6ff', COLD)
  if (story.place === 'wald' && story.hero === 'ole' && story.oleDabei && !story.kompass && !s.target) glint(DIG.x, DIG.y, '#ffd591', WARM)
  if (story.place === 'markt' && story.treff && !story.karte && here > 0.01) { // Oles Karte flattert auf dem Wartehäuschen
    const k = Math.round(Math.sin(s.t * 5) * 2); g.globalAlpha = here
    g.fillStyle = '#5a4a2c'; g.fillRect(1488, 463 - k, 30, 14); g.fillStyle = '#f0e2b8'; g.fillRect(1490, 461 - k, 26, 13); g.fillStyle = '#a8321e'; g.fillRect(1500, 464 - k, 8, 2); g.fillRect(1503, 462 - k, 2, 7)
  }
  // Alles, was steht oder geht, von hinten nach vorn.
  const cast: { y: number; draw: () => void }[] = [{ y: s.y, draw: () => drawMia(there) }]
  for (const f of FOLK) if (f.place === story.place && here > 0.01) cast.push({ y: f.y, draw: () => {
    const im = art[f.who], w = (im.width / im.height) * f.h, breathe = Math.sin(s.t * 1.7 + f.x) * 0.9
    puff(DARK, f.x, f.y - 1, w * 0.55, 8, 0.7 * here)
    g.globalAlpha = here; g.drawImage(im, f.x - w / 2, f.y - f.h - breathe, w, f.h + breathe)
    if ((f.who === 'mama' ? !story.mama : f.who === 'luehrs' ? story.treff && !story.artikel : f.who === 'hinnerk' ? story.treff && !story.draht : story.visits > 0 && !story.key && (story.locked || story.lamp) && (!story.asked || story.lamp))) { // hat etwas zu sagen
      g.globalAlpha = here; g.fillStyle = '#ffd591'; const y = Math.round(f.y - f.h - 20 + Math.sin(s.t * 3) * 3)
      g.fillRect(f.x - 2, y - 8, 5, 10); g.fillRect(f.x - 2, y + 5, 5, 4)
    }
  } })
  if (story.place === 'wald' && story.tobi && here > 0.01) for (const k of Object.keys(CAMP) as Hero[]) if (k !== story.hero) cast.push({ y: CAMP[k].y, draw: () => {
    const im = art[k], w = im.width / 12 * MIA, h = im.height * MIA, { x, y } = CAMP[k]
    puff(DARK, x, y - 2, w * 0.5, 9, 0.7 * here)
    g.save(); g.translate(x, y); g.scale(x > s.x ? -1 : 1, 1); g.globalAlpha = here; g.drawImage(im, 0, 0, im.width / 12, im.height, -w / 2, -h, w, h); g.restore()
    if (k === 'tobi' || (k === 'mia' && story.hero === 'tobi')) if (campNews(story)) { const t = Math.round(y - h - 10 + Math.sin(s.t * 3) * 3); g.globalAlpha = here; g.fillStyle = '#ffd591'; g.fillRect(x - 2, t - 8, 5, 10); g.fillRect(x - 2, t + 5, 5, 4) }
  } })
  if (haunted() && there > 0.01 && story.shadow) for (const q of ghosts) cast.push({ y: q.y, draw: () => {
    const im = art.schatten, fw = im.width / 4, h = 232 * sizeAt(place, q.y), w = (fw / im.height) * h
    puff(DARK, q.x, q.y - 2, w * 0.42, 9, 0.5 * there)
    g.save(); g.translate(q.x, q.y); g.scale(q.dir, 1); g.globalAlpha = there * (0.95 + 0.05 * noise(s.t * 0.6, q.x * 0.01))
    g.drawImage(im, Math.floor(q.step) % 4 * fw, 0, fw, im.height, -w / 2, -h, w, h); g.restore()
    g.globalCompositeOperation = 'lighter' // das Glimmen in der Brust wird stärker, je mehr er merkt
    puff(q.alert > 0.5 ? RED : COLD, q.x + q.dir * w * 0.19, q.y - h * 0.66, 30 + q.alert * 30, 30 + q.alert * 30, there * (0.6 + q.alert * 0.4))
    g.globalCompositeOperation = 'source-over'
  } })
  if (lure) { const l = lure; cast.push({ y: l.y, draw: () => {
    const x = Math.round(l.x), y = Math.round(l.y); g.globalAlpha = 1
    g.fillStyle = '#2a2018'; g.fillRect(x - 7, y - 4, 14, 4); g.fillRect(x - 6, y - 24, 12, 3); g.fillRect(x - 2, y - 30, 4, 6)
    g.fillStyle = '#ffcf6a'; g.fillRect(x - 5, y - 21, 10, 17); g.fillStyle = '#fff3c4'; g.fillRect(x - 2, y - 16, 4, 9)
    g.globalCompositeOperation = 'lighter'; const a = Math.min(1, l.left / 2) * (0.85 + 0.15 * noise(s.t * 1.4, 3))
    puff(WARM, x, y - 12, 95, 95, a * 0.9); puff(WARM, x, y, 170, 50, a * 0.5); g.globalCompositeOperation = 'source-over'
  } }) }
  const walkers = [{ x: s.x, y: s.y }, ...(haunted() && there > 0.01 ? ghosts : []), ...(lure ? [lure] : [])]
  const reeds = place.reeds.map((q, i) => ({ ...q, top: q.top ?? 590, i })).filter(({ x, w, base }) => walkers.some((p) => p.y < base && p.x > x - 90 && p.x < x + w + 90))
  for (const { x, base, top, i } of reeds) cast.push({ y: base, draw: () => {
    g.imageSmoothingEnabled = zoom < 1.5
    if (here > 0) { g.globalAlpha = 1; g.drawImage(pic(`schilf${i}_hier`), x, top) }
    if (there > 0) { g.globalAlpha = there; g.drawImage(pic(`schilf${i}_drueben`), x, top) }
    g.imageSmoothingEnabled = true
  } })
  cast.sort((a, b) => a.y - b.y).forEach((c) => c.draw())
  if (hidden() && there > 0.5) { // Umriss, damit man Mia im Schilf nicht verliert
    g.globalAlpha = 0.5; g.fillStyle = s.light ? '#ffcf6a' : '#cfe0f2'
    const y = Math.round(s.y - 118 + Math.sin(s.t * 3) * 2); g.fillRect(Math.round(s.x) - 5, y, 10, 2); g.fillRect(Math.round(s.x) - 3, y + 2, 6, 2); g.fillRect(Math.round(s.x) - 1, y + 4, 2, 2)
  }
  place.lamps.forEach(({ head: [x], base }, i) => {
    if (s.y >= base || Math.abs(s.x - x) > 110) return
    g.imageSmoothingEnabled = zoom < 1.5
    g.globalAlpha = 1; g.drawImage(pic(`laterne${i}_hier`), x - 22, 430)
    if (there > 0) { g.globalAlpha = there; g.drawImage(pic(`laterne${i}_drueben`), x - 22, 430) }
  })
  // Vordergrund: Dächer, Hecken und Mauern südlich der Straße.
  g.imageSmoothingEnabled = zoom < 1.5
  if (here > 0 && !place.open) { g.globalAlpha = there > 0 ? here : 1; g.drawImage(pic('vorn_hier'), 0, 620) }
  if (there > 0 && !place.open) { g.globalAlpha = there; g.drawImage(pic('vorn_drueben'), 0, 620) }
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
  if (danger > 0.05) { // kalter Rand, wenn ein Schatten aufmerksam wird
    const k = g.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.45, vw / 2, vh / 2, Math.max(vw, vh) * 0.6)
    k.addColorStop(0, 'rgba(120,170,230,0)'); k.addColorStop(1, `rgba(120,170,230,${(danger * 0.45).toFixed(2)})`); g.fillStyle = k; g.fillRect(0, 0, vw, vh)
  }
  if (fade.v > 0) { g.globalAlpha = Math.min(1, fade.v); g.fillStyle = '#060914'; g.fillRect(0, 0, vw, vh) }

  if (sayTimer > 0 && (sayTimer -= dt) <= 0) el('say').classList.remove('on')
  hud(tide)
  const speed = Math.hypot(s.vx, s.vy * 1.5)
  audio.update(s.t, dt, { there, sea: story.place === 'hafen' ? 1 : story.place === 'deich' ? 0.5 + 0.5 * Math.max(0, tide.level) : 0.25, wild: story.place === 'deich' ? 1 : 0.3, signal: !el('bearing').hidden ? 0.2 + 0.8 * Math.max(0, 1 - offBy(deg, bearing(post)) / 70) : tuned >= 0 ? 0.1 + tuned * 0.9 : s.signal, speed, reeds: place.hide && hidden() ? Math.min(1, speed / 120) : 0, danger, gulls: here > 0.9 && ['dorf', 'hafen', 'markt'].includes(story.place), quiet: talking() })
}
const shown: Record<string, string> = {}
const put = (id: string, v: string) => { if (shown[id] !== v) el(id).textContent = shown[id] = v }
function hud(tide: ReturnType<typeof read>) {
  const n = Math.max(0, Math.min(5, Math.round(s.signal * 5.4 + (s.signal < 0.8 ? Math.sin(s.t * 9) * 0.45 : 0))))
  if (shown.bars !== `${n}`) { shown.bars = `${n}`; [...el('bars').children].forEach((b, i) => b.classList.toggle('on', i < n)) }
  const ready = s.signal >= 0.8
  const now = action()
  el('talk').classList.toggle('ready', now.hot)
  el('teamBtn').hidden = !story.treff
  if (shown.team !== story.hero) { shown.team = story.hero; (el('teamFace') as HTMLImageElement).src = `pixel-test/kopf_${story.hero}.webp` }
  put('talk', now.label); put('goal', goal(story)); put('lamp', s.light ? 'Licht aus' : 'Licht an')
  el('lamp').classList.toggle('off', !s.light)
  el('lure').hidden = !canLure(); if (canLure()) put('lure', lure ? `${Math.ceil(lure.left)} s` : 'Öllampe')
  put('note', ready ? (s.target || tide.ebbe || (story.coil && !story.contact) ? 'Signal klar' : 'Stimme, noch zu schwach') : s.signal > 0.45 ? 'Da ist etwas …' : 'Rauschen')
  const sec = Math.ceil(tide.secondsToChange)
  put('tideName', tide.ebbe ? 'Ebbe' : 'Flut')
  put('tideInfo', tide.ebbe ? `noch ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : `Ebbe in ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`)
  el('water').style.transform = `scaleY(${(0.15 + ((tide.level + 1) / 2) * 0.8).toFixed(2)})`
}

const LAYERS = ['mia', 'mia_drueben', 'dorf_flut', 'deich_flut', 'mama', 'brodersen', 'luehrs', 'hinnerk', 'schatten', 'tobi', 'tobi_drueben', 'karla', 'karla_drueben', 'ole', 'ole_drueben']
for (const id of Object.keys(PLACES) as PlaceId[]) for (const world of ['hier', 'drueben']) {
  const p = PLACES[id]
  LAYERS.push(`${id}_${world}`, ...(p.open ? [] : [`${id}_vorn_${world}`]), ...p.lamps.flatMap((l, i) => (l.base ? [`${id}_laterne${i}_${world}`] : [])), ...p.reeds.map((_, i) => `${id}_schilf${i}_${world}`))
}
Promise.all(LAYERS.map((n) => new Promise<void>((ok, bad) => {
  const i = new Image(); i.onload = () => { art[n] = i; ok() }; i.onerror = () => bad(new Error(n)); i.src = `pixel-test/${n}.webp`
}))).then(() => {
  const known = restore()
  if (!known) enter('dorf')
  addEventListener('resize', () => { resize(); snapCam = true }); resize(); step(0)
  Object.assign(window, { pixelTest: { tubes: () => tubes, aim, bearing, warp: (to: PlaceId, d: number) => { enter(to); s.target = s.there = d; save.world = (d ? 'drueben' : 'deichhaven') as Save['world']; ghosts = spawn(story.place); snapCam = true }, dial, crane: () => crane, s, save, story, fade, step, act, stick, ghosts: () => ghosts, lure: () => lure, paused, next, talking, inside: () => inside(place, s.x, s.y) } })
  say(known ? 'Weiter geht es.' : 'Deichhaven, Herbst 1987. Seit der Sturmnacht ist Mias Bruder verschwunden.', known ? 3 : 6)
  requestAnimationFrame(frame)
}).catch(() => say('Ein Bild konnte nicht geladen werden. Bitte neu laden.', 60))
