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
await page.waitForTimeout(500); await shot('1-start')
// Normale Welt: im Hafen ist der Kutter nicht erreichbar.
await go('ArrowRight', "pixelTest.story.place === 'hafen' && !pixelTest.fade.dir"); check('Dorf → Hafen', (await at()).ort === 'hafen', JSON.stringify(await at())); await page.waitForTimeout(900); await shot('2-hafen')
await go('ArrowRight', 'pixelTest.s.x > 800'); await put(848, 700); await go('ArrowUp', 'pixelTest.s.y < 320')
check('Knopf am Kutter', (await text('talk')) === 'Umsehen'); await page.click('#talk'); await page.waitForTimeout(500); await shot('3-steg'); check('Spule noch nicht erreichbar', !(await at()).spule, await text('say'))
await page.evaluate('document.activeElement.blur()')
// Zurück ins Dorf, am Deichtor funken.
await go('ArrowDown', 'pixelTest.s.y > 740'); await go('ArrowLeft', "pixelTest.story.place === 'dorf' && !pixelTest.fade.dir"); check('Hafen → Dorf', (await at()).ort === 'dorf')
await put(906, 640); await page.evaluate('pixelTest.save.vars.tide = 0.6'); await go('ArrowUp', 'pixelTest.s.y < 436'); await shot('4-deichtor-flut')
await page.keyboard.press('Space'); await page.waitForTimeout(300); check('Bei Flut kein Übergang', !(await at()).drueben)
await page.click('#tide'); await page.waitForTimeout(200); await page.click('#talk'); await page.evaluate('document.activeElement.blur()'); await page.waitForTimeout(2600)
check('Bei Ebbe ins Drüben', (await at()).drueben === 1, await text('goal')); await shot('5-drueben')
await go('ArrowDown', 'pixelTest.s.y > 740'); await go('ArrowRight', "pixelTest.story.place === 'hafen' && !pixelTest.fade.dir"); await page.waitForTimeout(800); await shot('6-hafen-drueben')
await put(848, 640); await go('ArrowUp', 'pixelTest.s.y < 320'); await shot('7-kutter'); await page.click('#talk'); await page.evaluate('document.activeElement.blur()'); await page.waitForTimeout(2600)
check('Spule gefunden', (await at()).spule, await text('goal')); await shot('8-spule')
await page.reload(); await page.waitForFunction('window.pixelTest'); check('Spielstand nach Neuladen', (await at()).spule && (await at()).ort === 'hafen' && (await at()).drueben === 1)
await go('ArrowUp', 'pixelTest.s.y < 250'); await page.keyboard.press('Space'); await page.waitForTimeout(500); check('Jonas antwortet', (await at()).kontakt, await text('say')); await shot('9-jonas')
await page.evaluate('pixelTest.save.vars.tide = 0.2179'); await page.waitForTimeout(3500); check('Flut holt Mia zurück', !(await at()).drueben)
// Durchs Deichtor ins Vorland.
await go('ArrowDown', 'pixelTest.s.y > 740'); await put(200, 745); await go('ArrowLeft', "pixelTest.story.place === 'dorf' && !pixelTest.fade.dir"); await put(906, 640)
await go('ArrowUp', "pixelTest.story.place === 'deich' && !pixelTest.fade.dir"); await page.waitForTimeout(900); check('Dorf → Deichvorland', (await at()).ort === 'deich', await text('goal')); await shot('12-deich')
await put(545, 745); await page.waitForTimeout(1200); await shot('13-schilf'); await put(545, 830); await page.waitForTimeout(600); await shot('14-vor-schilf')
await put(1200, 575); await go('ArrowRight', 'pixelTest.s.x > 1440'); await shot('15-stationstor'); await page.click('#talk'); await page.evaluate('document.activeElement.blur()'); await page.waitForTimeout(300); check('Tobi meldet sich', await page.evaluate('pixelTest.story.tobi'), await text('goal'))
await page.evaluate('pixelTest.save.vars.tide = 0.9'); await page.keyboard.press('Space'); await page.waitForTimeout(2600); check('Am Stationstor ins Drüben', (await at()).drueben === 1); await put(1160, 745); await page.waitForTimeout(1200); await shot('16-deich-drueben')
await put(836, 860); await go('ArrowDown', "pixelTest.story.place === 'dorf' && !pixelTest.fade.dir"); check('Deichvorland → Dorf', (await at()).ort === 'dorf')
await page.evaluate('pixelTest.save.vars.tide = 0.2179'); await page.waitForTimeout(3500)
await put(1085, 668); await page.waitForTimeout(1200); await shot('10-laterne')
await put(500, 745); const x0 = (await at()).x
await page.mouse.move(150, 280); await page.mouse.down(); await page.mouse.move(210, 282, { steps: 4 }); await page.waitForTimeout(1200); await page.mouse.up()
check('Touch-Stick', (await at()).x > x0 + 80)
// Wildes Herumfahren in beiden Orten: Mia darf die Fahrfläche nie verlassen.
const wild = await page.evaluate(`(() => { let bad = 0, trips = 0, last = pixelTest.story.place; const k = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
  for (let i = 0; i < 40000; i++) { if (i % 60 === 0) { k.forEach((c) => dispatchEvent(new KeyboardEvent('keyup', { code: c }))); for (let j = 0; j < 2; j++) dispatchEvent(new KeyboardEvent('keydown', { code: k[Math.random() * 4 | 0] })) }
    pixelTest.step(0.033); if (!pixelTest.inside()) bad++; if (pixelTest.story.place !== last) { trips++; last = pixelTest.story.place } }
  k.forEach((c) => dispatchEvent(new KeyboardEvent('keyup', { code: c }))); return { bad, trips } })()`)
check('Dauerfahrt', wild.bad === 0 && wild.trips > 0, JSON.stringify(wild))
await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(1200); await shot('11-hochformat')
await page.click('#again'); await page.waitForTimeout(200); await page.click('#again'); await page.waitForTimeout(1200); check('Neu beginnen', !(await at()).spule && (await at()).ort === 'dorf')
console.log('Fehler:', errors.length ? errors : 'keine')
await browser.close(); await server.close()
