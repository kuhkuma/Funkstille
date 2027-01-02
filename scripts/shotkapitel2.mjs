// Spielt Kapitel 2 über die echten Knöpfe durch: Ausgangspunkt ist ein Spielstand nach Kapitel 1.
import { createRequire } from 'node:module'
import { preview } from 'vite'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright')
const out = process.argv[2] ?? 'docs/screens'
const server = await preview({ preview: { port: 4183 } })
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
const done = Object.fromEntries('mama sawBoat locked asked shed lamp key coil contact shadow tobi zettel gap bridge panel batt cable fDorf fSteg fBoot'.split(' ').map((k) => [k, true]))
await page.addInitScript((story) => { if (!localStorage.getItem('funkstille-pixel-v1')) localStorage.setItem('funkstille-pixel-v1', JSON.stringify({ story, x: 826, y: 800, drueben: false, time: 800, tide: 0.5 })) }, { ...done, place: 'dorf', visits: 5, sec: 900 })
await page.goto('http://localhost:4183/pixel.html'); await page.waitForFunction('window.pixelTest')
const shot = (n) => page.screenshot({ path: `${out}/k2-${n}.jpg`, quality: 88 })
const text = (id) => page.locator(`#${id}`).textContent()
const wait = (ms) => page.waitForTimeout(ms)
const check = (name, ok, extra = '') => { console.log(ok ? 'ok    ' : 'FEHLER', name, extra); if (!ok) errors.push(name) }
const fact = (k) => page.evaluate(`pixelTest.story.${k}`)
const tide = (v) => page.evaluate(`pixelTest.save.vars.tide = ${v}`)
const blur = () => page.evaluate('document.activeElement?.blur()')
const press = async () => { await blur(); await page.keyboard.press('Space'); await wait(250) }
const talkAll = async () => { let n = 0; while (await page.evaluate('pixelTest.talking()') && n++ < 30) { await page.keyboard.press('Space'); await wait(40) } await wait(250) }
/** Stellt die Figur an eine Stelle und prüft, dass sie dort wirklich stehen kann. */
const stand = async (ort, d, x, y) => { await page.evaluate(`pixelTest.warp('${ort}', ${d}); Object.assign(pixelTest.s, { x: ${x}, y: ${y}, vx: 0, vy: 0 })`); await tide(d ? 0.95 : 0.9); await wait(300); if (!(await page.evaluate('pixelTest.inside()'))) check(`Stelle ${ort} ${x}/${y} betretbar`, false) }
const hero = async (id) => { await page.click('#teamBtn'); await page.click(`[data-hero=${id}]`); await wait(150); check(`Wechsel zu ${id}`, (await fact('hero')) === id) }
const label = () => text('talk')

check('Übergang aus Kapitel 1', (await text('goal')) === 'Triff Tobi am Baumhaus.' && !(await page.isVisible('#teamBtn')))
await page.keyboard.down('ArrowDown'); await page.waitForFunction("pixelTest.story.place === 'wald' && !pixelTest.fade.dir", null, { timeout: 20000 }); await page.keyboard.up('ArrowDown'); check('Dorf → Krähenholz', true)
// Der Weg vom Eingang zum Lagerplatz wird gefahren, nicht gesprungen.
await page.keyboard.down('ArrowDown'); await page.waitForFunction('pixelTest.s.y > 640', null, { timeout: 20000 }); await page.keyboard.up('ArrowDown')
await page.keyboard.down('ArrowRight'); await page.waitForFunction('pixelTest.s.x > 1060', null, { timeout: 20000 }); await page.keyboard.up('ArrowRight'); await wait(900); await shot('01-lager')
check('Freunde ansprechbar', (await label()) === 'Reden'); await press(); await wait(200); await shot('02-gespraech'); await talkAll(); check('Tobi dabei', await fact('treff'), await text('goal')); check('Wechselknopf da', await page.isVisible('#teamBtn'))
// Karla überzeugen
await stand('dorf', 0, 906, 440); await tide(0.9); check('Funkort', (await label()) === 'Funken'); await press(); await wait(2600); check('Karla staunt', await page.evaluate('pixelTest.talking()')); await shot('03-karla'); await talkAll(); check('Karla dabei', await fact('karlaDabei'), await text('goal'))
// Oles Karte: erst die Falsche, dann Karla
await stand('markt', 0, 1515, 620); check('Mia kommt nicht hoch', (await label()) === 'Ansehen'); await press(); check('… und bleibt ohne Karte', !(await fact('karte')), await text('say'))
await page.click('#teamBtn'); await wait(200); await shot('04-team'); await page.click('#teamClose')
await wait(300); await shot('04b-papier'); await hero('karla'); check('Karla klettert', (await label()) === 'Klettern'); await wait(600); await shot('05-wartehaus'); await press(); check('Karte', await fact('karte'), await text('goal'))
await stand('markt', 0, 300, 620); check('Frau Lührs', (await label()) === 'Reden'); await press(); await wait(200); check('Frau Lührs spricht Karla an', (await text('line')).includes('Karla')); await shot('06-luehrs'); await talkAll(); check('Zeitungsausschnitt', await fact('artikel')); check('Frau Lührs bleibt ansprechbar', (await label()) === 'Reden')
await stand('wald', 0, 1330, 690); await press(); await talkAll(); check('Ole dabei', await fact('oleDabei'), await text('goal'))
// Teile
await stand('wald', 0, 330, 700); check('Karla sieht hier nichts', (await label()) !== 'Graben'); await hero('ole'); await wait(500); await shot('07-ole'); check('Ole gräbt', (await label()) === 'Graben'); await press(); check('Kompass', await fact('kompass'))
await stand('schrott', 0, 1040, 780); await press(); check('Ole klettert nicht', !(await fact('stab'))); await hero('karla'); await wait(500); await shot('08-mast'); await press(); check('Stab', await fact('stab'))
await stand('schrott', 0, 1500, 240); await wait(600); await shot('08b-hinnerk-szene'); await press(); await wait(200); await shot('08c-hinnerk'); await talkAll(); check('Hinnerk will sein Radio', !(await fact('draht'))); await hero('tobi'); await press(); check('Radio offen', await page.isVisible('#tubes')); await shot('09-radio')
const flip = (t, i) => t.map((on, k) => (Math.abs(k - i) <= 1 ? !on : on)), all = (t) => t.every(Boolean)
const solve = (t) => { let best = null; for (let m = 0; m < 32; m++) { const w = [0, 1, 2, 3, 4].filter((i) => m >> i & 1); if (all(w.reduce(flip, t)) && (!best || w.length < best.length)) best = w } return best }
let dead = 0; for (let m = 0; m < 32; m++) { let t = [true, true, true, true, true]; for (let i = 0; i < 5; i++) if (m >> i & 1) t = flip(t, i); if (!solve(t)) dead++ }
check('Radio: aus jedem Zustand lösbar', dead === 0)
await page.click('#tubeRow button >> nth=2'); const way = solve(await page.evaluate('pixelTest.tubes()')); for (const i of way) await page.click(`#tubeRow button >> nth=${i}`); await talkAll(); check('Draht', await fact('draht'), `${way.length + 1} Züge`); await press(); check('Hinnerk bleibt ansprechbar', await page.evaluate('pixelTest.talking()')); await talkAll()
// Röhre im Drüben, mit Schatten
const sim = (js) => page.evaluate(`(() => { const T = pixelTest, s = T.s, tick = () => { T.step(0.04); T.save.vars.tide = 0.95 }; ${js} })()`)
await stand('schrott', 1, 450, 265); await page.evaluate('pixelTest.s.light = false')
const safe = await sim(`let m = 0; for (let i = 0; i < 1500; i++) { tick(); m = Math.max(m, ...T.ghosts().map((q) => q.alert)) } return m`); check('Hinter dem Schrott unsichtbar (60 s)', safe === 0, `${safe}`); await wait(500); await shot('10-deckung')
const caught = await sim(`Object.assign(s, { x: 832, y: 480, light: true }); let n = 0; while (n++ < 1500 && s.y > 120) tick(); return { n, y: s.y }`); check('Mit Licht auf dem Weg erwischt', caught.y < 120, JSON.stringify(caught)); await wait(1500)
// Vorsichtiger Spieler: vom Eingang hinter die rechte Insel, außen herum, warten bis der Schatten weg ist.
const sneak = await sim(`let wins = 0, times = []; for (let r = 0; r < 12; r++) {
  Object.assign(s, { x: 835, y: 90, vx: 0, vy: 0, light: false }); for (let i = 0; i < r * 45; i++) tick(); let time = 0
  const to = (x, y, ok = () => true) => { let on = false; for (let i = 0; i < 3000; i++) { on ||= ok(T.ghosts()); const dx = x - s.x, dy = y - s.y, l = Math.hypot(dx, dy); if (l < 24) { T.stick.x = T.stick.y = 0; return true } T.stick.x = on ? dx / l : 0; T.stick.y = on ? dy / l : 0; tick(); time += .04; if (T.fade.dir) { T.stick.x = T.stick.y = 0; return false } } return false }
  const ok = to(860, 240, (g) => g[0].y > 520 && g[1].x < 700) && to(1100, 262) && to(1400, 262) && to(1520, 300, (g) => g[1].x < 1150 && g[1].dir < 0) && to(1520, 425) && to(1265, 425)
  if (ok) { wins++; times.push(Math.round(time)) } for (let i = 0; i < 60; i++) tick() } return { wins, times }`)
check('Schleichweg zum Fernseher schaffbar', sneak.wins >= 9, JSON.stringify(sneak))
await stand('schrott', 1, 1250, 425); await page.evaluate('pixelTest.s.light = false'); check('Tobi baut aus', (await label()) === 'Ausbauen'); await shot('11-fernseher'); await press(); check('Röhre', await fact('roehre'), await text('goal'))
// Antenne und Peilungen
await stand('wald', 0, 1275, 690); await press(); await talkAll(); check('Antenne', await fact('antenne'), await text('goal'))
await page.reload(); await page.waitForFunction('window.pixelTest'); check('Spielstand', (await fact('antenne')) && (await fact('hero')) === 'tobi')
for (const [p, ort, x, y] of [['pSteg', 'hafen', 848, 250], ['pMarkt', 'markt', 1127, 620], ['pBoot', 'deich', 205, 560]]) {
  await stand(ort, 0, x, y)
  if (p === 'pMarkt') { await press(); check('Kirchturm nur mit Karla', !(await page.isVisible('#bearing'))); await hero('karla') }
  check(`Peilen ${ort}`, (await label()) === 'Peilen'); await press(); await page.click('#aimSet'); check('Falsche Richtung zählt nicht', !(await fact(p)), await text('aimTip'))
  await page.evaluate(`pixelTest.aim(pixelTest.bearing('${p}') + 3)`); if (p === 'pSteg') await shot('12-peilen'); await page.click('#aimSet'); check(p, await fact(p), await text('say'))
}
await page.click('#bookBtn'); await wait(200); await shot('13-buch'); check('Peilungen im Buch stimmen', /337/.test(await text('notes')) && /41/.test(await text('notes')) && /68/.test(await text('notes'))); await page.click('#close')
// Karte und Ende
await stand('wald', 0, 1180, 700); await press(); check('Karte offen', await page.isVisible('#chart')); await shot('14-karte')
await page.click('#marks button >> nth=1'); check('Falscher Ort', await page.isVisible('#chart'), await text('chartText')); await page.click('#marks button >> nth=3'); await wait(200); await talkAll()
check('Kapitel 2 geschafft', (await fact('ende2')) && (await page.isVisible('#end')), await text('goal')); await shot('15-ende'); await page.click('#endBtn'); await blur()
await page.setViewportSize({ width: 390, height: 844 }); await page.click('#teamBtn'); await wait(500); await shot('16-hochformat')
console.log('Fehler:', errors.length ? errors : 'keine')
await browser.close(); await server.close()
