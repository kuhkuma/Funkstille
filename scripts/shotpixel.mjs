// Prüft die Pixel-Testseite im Handy-Querformat und legt Bildschirmfotos ab.
import { createRequire } from 'node:module'
import { preview } from 'vite'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright')
const out = process.argv[2] ?? 'docs/screens'
const server = await preview({ preview: { port: 4182 } })
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.goto('http://localhost:4182/pixel.html')
await page.waitForFunction('window.pixelTest')
const shot = (n) => page.screenshot({ path: `${out}/pixel-${n}.jpg`, quality: 88 })
const at = () => page.evaluate('({ ort: pixelTest.story.place, x: Math.round(pixelTest.s.x), y: Math.round(pixelTest.s.y), signal: +pixelTest.s.signal.toFixed(2), drueben: pixelTest.s.target, spule: pixelTest.story.coil, kontakt: pixelTest.story.contact })')
const text = (id) => page.locator(`#${id}`).textContent()
const go = async (key, until) => { await page.keyboard.down(key); await page.waitForFunction(until, null, { timeout: 20000 }); await page.keyboard.up(key); await page.waitForTimeout(500) }
const check = (name, ok, extra = '') => { console.log(ok ? 'ok    ' : 'FEHLER', name, extra); if (!ok) errors.push(name) }
const put = (x, y) => page.evaluate(`Object.assign(pixelTest.s, { x: ${x}, y: ${y}, vx: 0, vy: 0 })`)
const blur = () => page.evaluate('document.activeElement?.blur()')
const press = async () => { await page.keyboard.press('Space'); await page.waitForTimeout(250) }
const talkAll = async () => { let n = 0; while (await page.evaluate('pixelTest.talking()') && n++ < 20) { await page.keyboard.press('Space'); await page.waitForTimeout(40) } await page.waitForTimeout(250); return n }
const fact = (k) => page.evaluate(`pixelTest.story.${k}`)
const tide = (v) => page.evaluate(`pixelTest.save.vars.tide = ${v}`)
const label = () => text('talk')
const settle = () => page.waitForFunction('!pixelTest.fade.dir && Math.abs(pixelTest.s.target - pixelTest.s.there) < 0.02')
await page.waitForTimeout(500); await shot('01-start')
// 1. Mama
await go('ArrowRight', 'pixelTest.s.x > 545'); await put(560, 715); await page.waitForTimeout(600); check('Mama ansprechbar', (await label()) === 'Reden')
await press(); await page.waitForTimeout(400); await shot('02-mama'); await talkAll(); check('Mama', await fact('mama'), await text('goal'))
// 2. Hafen vor dem ersten Übergang
await go('ArrowRight', "pixelTest.story.place === 'hafen' && !pixelTest.fade.dir"); await put(474, 690); await page.waitForTimeout(200); await press(); check('Schuppen klemmt', !(await fact('shed')) && !(await fact('lamp')))
const tune = async (v) => { await page.evaluate(`pixelTest.dial(${v})`); await page.waitForTimeout(150) }
const tunerOpen = () => page.isVisible('#tuner')
// 3. Deichtor
await go('ArrowLeft', "pixelTest.story.place === 'dorf' && !pixelTest.fade.dir"); await put(1174, 715); await page.waitForTimeout(250); check('Telefonzelle', (await label()) === 'Ansehen'); await press(); check('Zettel', await fact('zettel'), await text('goal'))
await put(906, 640); await tide(0.6); await go('ArrowUp', 'pixelTest.s.y < 436'); await press(); check('Funkgerät offen', await tunerOpen())
await tune(91); const far = await text('heard'); await page.click('#send'); check('Falsche Frequenz', (await tunerOpen()) && !(await fact('fDorf')), far); await tune(93.6); await shot('15-funkgeraet')
await tune(94.5); check('Stimme klar lesbar', (await text('heard')).includes('hörst du mich'), await text('heard')); await page.click('#send'); await blur(); check('Frequenz gefunden', await fact('fDorf')); await page.waitForTimeout(300); check('Bei Flut kein Übergang', !(await at()).drueben)
await page.click('#tide'); await blur(); await press(); await settle(); await page.waitForTimeout(400); await shot('03-jonas'); check('Jonas meldet sich', await page.evaluate('pixelTest.talking()')); await talkAll()
// 4. Kutter verschlossen
await go('ArrowDown', 'pixelTest.s.y > 740'); await go('ArrowRight', "pixelTest.story.place === 'hafen' && !pixelTest.fade.dir"); await put(848, 320); await page.waitForTimeout(200); await press(); check('Ohne Brücke kein Weg', (await fact('gap')) && !(await fact('locked')), await text('say')); await put(150, 700); await page.waitForTimeout(250); await press(); check('Kran drüben festgerostet', !(await page.isVisible('#crane')))
const home = async () => { await put(848, 250); await page.waitForTimeout(300); await tide((await at()).drueben ? 0.95 : 0.9); check('Funkort Stegende', (await label()) === 'Funken'); await press(); if (await tunerOpen()) { await tune(98.2); await page.click('#send'); await blur() } await settle(); await page.waitForTimeout(200) }
// 4b. Kran: kürzeste Lösung suchen und über die echten Knöpfe spielen
await home(); await put(150, 700); await page.waitForTimeout(250); check('Kran bedienbar', (await label()) === 'Kran'); await press(); await page.waitForTimeout(150); await shot('16-kran')
const path = (from, to) => { const q = [[from, []]], seen = new Set([from]); while (q.length) { const [a, m] = q.shift(); if (a === to) return m; for (const [d, n] of [[2, '#fwd'], [-3, '#back']]) { const b = a + d; if (b >= 0 && b < 7 && !seen.has(b)) { seen.add(b); q.push([b, [...m, n]]) } } } return null }
const dead = []; for (let a = 0; a < 7; a++) for (const b of [5, 3]) if (!path(a, b)) dead.push([a, b]); check('Kran: keine Sackgasse', dead.length === 0, JSON.stringify(dead))
const way = [...path(0, 5), '#hook', ...path(5, 3), '#hook']; for (const b of way) await page.click(b); await blur(); check('Laufbrücke liegt', await fact('bridge'), `${way.length} Züge`)
await put(848, 320); await page.waitForTimeout(900); await shot('17-bruecke')
await home(); await put(848, 320); await page.waitForTimeout(200); await press(); check('Steuerhaus zu', await fact('locked'), await text('goal')); await page.waitForTimeout(900); await shot('04-kutter-zu')
// 5. Brodersen, Schuppen, Lampe, Schlüssel
await home(); await put(1200, 715); await page.waitForTimeout(700); await press(); await shot('05-brodersen'); await talkAll(); check('Brodersen bittet um die Lampe', await fact('asked'), await text('goal'))
await home(); await put(474, 690); await page.waitForTimeout(700); await press(); check('Schuppen im Drüben offen', await fact('shed'), await text('goal'))
await home(); await put(520, 700); await page.waitForTimeout(700); await shot('06-schuppen'); await press(); check('Öllampe', await fact('lamp'), await text('goal'))
await put(1200, 715); await page.waitForTimeout(300); await press(); await talkAll(); check('Schlüssel', await fact('key'), await text('goal'))
// 6. Spule und Jonas
await home(); await put(848, 320); await page.waitForTimeout(200); await press(); await page.waitForTimeout(2400); check('Spule', await fact('coil'), await text('goal'))
await page.reload(); await page.waitForFunction('window.pixelTest'); check('Spielstand nach Neuladen', (await fact('coil')) && (await at()).ort === 'hafen' && (await at()).drueben === 1)
await put(848, 250); await page.waitForTimeout(300); await press(); await talkAll(); check('Jonas klar', await fact('contact'), await text('goal'))
await page.click('#bookBtn'); await page.waitForTimeout(300); await shot('07-buch'); await page.click('#close'); await blur()
// 7. Vorland, normale Welt
await tide(0.2179); await page.waitForTimeout(4200); check('Flut holt Mia zurück', !(await at()).drueben)
await put(200, 745); await go('ArrowLeft', "pixelTest.story.place === 'dorf' && !pixelTest.fade.dir"); await put(906, 640); await go('ArrowUp', "pixelTest.story.place === 'deich' && !pixelTest.fade.dir"); await page.waitForTimeout(700); check('Deichvorland', (await at()).ort === 'deich')
await put(1450, 560); await page.waitForTimeout(200); await press(); check('Tor hier verschlossen', !(await fact('tobi')))
await put(205, 560); await tide(0.9); await page.waitForTimeout(700); await shot('08-ruderboot'); await press(); await tune(103.7); await page.click('#send'); await blur(); await settle(); await page.waitForTimeout(500); check('Schatten erklärt', await page.evaluate('pixelTest.talking()')); await talkAll()
await tide(0.95); await put(1000, 900); await page.waitForTimeout(900); await shot('09-schatten')
// 8. Regeln des Schleichens
const sim = (js) => page.evaluate(`(() => { const T = pixelTest, s = T.s; ${js} })()`)
check('Öllampe angeboten', await page.isVisible('#lure'))
const hide = await sim(`Object.assign(s, { x: 1115, y: 745, vx: 0, vy: 0, light: false }); let m = 0; for (let i = 0; i < 1500; i++) { T.step(0.04); T.save.vars.tide = 0.95; m = Math.max(m, ...T.ghosts().map((q) => q.alert)) } return { m, x: s.x }`)
check('Im Schilf ohne Licht unsichtbar (60 s)', hide.m === 0 && hide.x === 1115, JSON.stringify(hide)); await page.waitForTimeout(700); await shot('10-versteckt')
const caught = await sim(`Object.assign(s, { x: 1250, y: 590, light: true }); let n = 0; while (n++ < 1500 && s.x !== 836) { T.step(0.04); T.save.vars.tide = 0.95 } return { n, x: s.x, light: s.light }`)
check('Mit Licht auf dem Weg erwischt', caught.x === 836 && !caught.light, JSON.stringify(caught))
// Ein vorsichtiger Spieler: Schilf zu Schilf, dann zum Tor.
const sneak = await sim(`let wins = 0, times = []; for (let r = 0; r < 12; r++) {
  const g = T.ghosts(); Object.assign(s, { x: 836, y: 820, vx: 0, vy: 0, light: false }); for (let i = 0; i < r * 40; i++) { T.step(0.04); T.save.vars.tide = 0.95 }
  const goto = (x, y, ok) => { for (let i = 0; i < 2500; i++) { const go = ok(T.ghosts()), dx = x - s.x, dy = y - s.y, l = Math.hypot(dx, dy); if (l < 22) break; T.stick.x = go ? dx / l : 0; T.stick.y = go ? dy / l : 0; T.step(0.04); T.save.vars.tide = 0.95; time += 0.04; if (s.y > 870 && s.x < 850 && T.fade.dir) return false } T.stick.x = T.stick.y = 0; return true }
  let time = 0, started = [false, false, false]; const once = (i, f) => (g) => (started[i] ||= f(g))
  const ok = goto(1100, 720, once(0, (g) => g[1].x > 1250)) && goto(1480, 720, once(1, (g) => g[1].x < 1180 || g[1].x > 1560)) && goto(1480, 560, once(2, (g) => g[0].x < 1230 && g[0].dir < 0))
  if (ok && s.y < 585 && s.x > 1310) { wins++; times.push(Math.round(time)) }
  for (let i = 0; i < 60; i++) T.step(0.04) } return { wins, times }`)
check('Schleichweg ist schaffbar', sneak.wins >= 9, JSON.stringify(sneak))
await sim(`Object.assign(s, { x: 836, y: 820, vx: 0, vy: 0, light: false })`); await page.waitForTimeout(300); await page.click('#lure'); await blur()
const lured = await sim(`for (let i = 0; i < 200; i++) { T.save.vars.tide = 0.95; T.step(0.04) } return T.ghosts().map((q) => q.mode)`); check('Köder lockt', lured.includes('licht'), lured.join()); await page.waitForTimeout(600); await shot('11-koeder')
// 9. Teile, Tor und Ende des Kapitels
await put(1450, 560); await page.waitForTimeout(150); await press(); check('Rufanlage tot', (await fact('panel')) && !(await fact('tobi')), await text('say'))
await put(772, 560); await page.waitForTimeout(150); check('Batterie greifbar', (await label()) === 'Nehmen'); await press(); await put(1545, 880); await page.waitForTimeout(150); await press(); check('Batterie und Kabel', (await fact('batt')) && (await fact('cable')), await text('goal'))
await put(1450, 560); await page.waitForTimeout(150); await press(); await page.waitForTimeout(300); check('Gespräch am Tor', await page.evaluate('pixelTest.talking()')); await shot('12-stationstor'); await talkAll(); check('Kapitelende', (await fact('tobi')) && await page.isVisible('#end'), await text('goal')); await shot('13-ende'); await page.click('#endBtn'); await blur()
await tide(0.2179); await page.waitForTimeout(4200)
// 10. Alle sechs Funkspuren einsammeln
for (const [ort, drueben, x, y] of [['dorf', 0, 96, 806], ['dorf', 1, 1540, 742], ['hafen', 0, 1572, 704], ['hafen', 1, 796, 902], ['deich', 0, 548, 884], ['deich', 1, 128, 872]]) {
  await page.evaluate(`pixelTest.warp('${ort}', ${drueben})`); await tide(0.95); await put(x, y); await page.waitForTimeout(200)
  check(`Funkspur ${ort}${drueben ? ' drüben' : ''}`, (await label()) === 'Anhören' && (await page.evaluate('pixelTest.inside()'))); await press(); await talkAll()
}
await page.waitForTimeout(200); await talkAll(); check('Geheimnis', await fact('secret')); await page.click('#bookBtn'); await page.click('#tip'); await page.click('#tip'); await shot('18-tipp'); await page.click('#close'); await blur()
await page.evaluate("pixelTest.warp('deich', 0)")
// 11. Kapitel 2: die neuen Orte sind erreichbar und führen zurück
const hop = async (name, key, to) => { await go(key, `pixelTest.story.place === '${to}' && !pixelTest.fade.dir`); await page.waitForTimeout(500); check(name, (await at()).ort === to && (await page.evaluate('pixelTest.inside()')), JSON.stringify(await at())) }
await page.evaluate("pixelTest.warp('dorf', 0)"); await put(300, 745); await hop('Dorf → Marktplatz', 'ArrowLeft', 'markt'); await put(828, 700); await page.waitForTimeout(900); await shot('19-markt')
await put(1500, 745); await hop('Marktplatz → Dorf', 'ArrowRight', 'dorf')
await put(826, 880); await hop('Dorf → Krähenholz', 'ArrowDown', 'wald'); await put(640, 580); await page.waitForTimeout(900); await shot('20-wald'); check('Baumhaus ansehen', (await label()) === 'Ansehen')
await put(905, 120); await hop('Krähenholz → Dorf', 'ArrowUp', 'dorf')
await page.evaluate("pixelTest.warp('hafen', 0)"); await put(793, 880); await hop('Hafen → Schrottplatz', 'ArrowDown', 'schrott'); await put(450, 290); await page.waitForTimeout(900); await shot('21-schrott-hinter'); await put(1240, 440); await page.waitForTimeout(900); await shot('22-schrott-vor')
await put(835, 120); await hop('Schrottplatz → Hafen', 'ArrowUp', 'hafen')
await page.evaluate("pixelTest.warp('schrott', 1)"); await put(450, 292); await page.waitForTimeout(900); await shot('23-schrott-drueben')
await page.evaluate("pixelTest.warp('markt', 1)"); await put(828, 700); await page.waitForTimeout(900); await shot('24-markt-drueben')
await page.evaluate("pixelTest.warp('wald', 1)"); await put(1500, 742); await page.waitForTimeout(900); await shot('25-wald-drueben')
await page.evaluate("pixelTest.warp('schrott', 1)"); await page.keyboard.press('Space'); await page.waitForTimeout(200); check('Kein Funk auf dem Schrottplatz', !(await tunerOpen()), await text('say'))
await page.evaluate("pixelTest.warp('deich', 0)")
// Steuerung und Dauerfahrt
await page.evaluate("Object.assign(pixelTest.s, { light: true })"); await put(836, 870); await go('ArrowDown', "pixelTest.story.place === 'dorf' && !pixelTest.fade.dir"); await put(500, 745)
await page.mouse.move(150, 250); await page.mouse.down(); await page.mouse.move(210, 252, { steps: 4 }); await page.waitForTimeout(1200); await page.mouse.up(); check('Touch-Stick', (await at()).x > 580)
await page.click('#lamp'); await page.waitForTimeout(100); check('Lichtschalter', !(await page.evaluate('pixelTest.s.light')))
const wild = await page.evaluate(`(() => { let bad = 0, trips = 0, last = pixelTest.story.place; const k = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
  for (let i = 0; i < 40000; i++) { if (i % 60 === 0) { k.forEach((c) => dispatchEvent(new KeyboardEvent('keyup', { code: c }))); for (let j = 0; j < 2; j++) dispatchEvent(new KeyboardEvent('keydown', { code: k[Math.random() * 4 | 0] })) }
    pixelTest.step(0.033); if (!pixelTest.inside()) bad++; if (pixelTest.story.place !== last) { trips++; last = pixelTest.story.place } }
  k.forEach((c) => dispatchEvent(new KeyboardEvent('keyup', { code: c }))); return { bad, trips } })()`)
check('Dauerfahrt', wild.bad === 0 && wild.trips > 0, JSON.stringify(wild))
await page.click('#bookBtn'); await page.click('#again'); await page.click('#again'); await page.waitForTimeout(1200); check('Neu beginnen', !(await fact('coil')) && !(await fact('mama')) && (await at()).ort === 'dorf')
// Alter Spielstand ohne Gespräche
await page.addInitScript(() => localStorage.setItem('funkstille-pixel-v1', JSON.stringify({ story: { place: 'dorf', visits: 2, sawBoat: true, coil: true, contact: true, tobi: true }, x: 500, y: 760, drueben: false, time: 800, tide: 0.5 })))
await page.reload(); await page.waitForFunction('window.pixelTest'); check('Alter Spielstand wird übernommen', (await fact('key')) && (await fact('contact')) && (await fact('bridge')) && (await fact('fSteg')) && !(await fact('tobi')), await text('goal'))
await page.setViewportSize({ width: 390, height: 844 }); await put(560, 715); await page.waitForTimeout(1200); await blur(); await press(); await shot('14-hochformat')
console.log('Fehler:', errors.length ? errors : 'keine')
await browser.close(); await server.close()
