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
const at = () => page.evaluate('[Math.round(pixelTest.s.x), Math.round(pixelTest.s.y), pixelTest.s.signal.toFixed(2), pixelTest.s.target]')
const go = async (key, until, ms = 15000) => { await page.keyboard.down(key); await page.waitForFunction(until, null, { timeout: ms }); await page.keyboard.up(key); await page.waitForTimeout(500) }
await page.waitForTimeout(500); await shot('1-start')
await go('ArrowRight', 'pixelTest.s.x > 860'); console.log('Kreuzung', await at())
await page.evaluate('pixelTest.save.vars.tide = 0.6')
await go('ArrowUp', 'pixelTest.s.y < 436'); console.log('Deichtor', await at()); await shot('2-deichtor-flut')
await page.keyboard.press('Space'); await page.waitForTimeout(300); console.log('Funken bei Flut, Ziel', (await at())[3])
await page.click('#tide'); await page.keyboard.press('Escape'); await page.evaluate('document.activeElement.blur()')
await page.click('#talk'); await page.waitForTimeout(900); await shot('3-uebergang')
await page.waitForTimeout(1800); console.log('Funken bei Ebbe, Ziel', (await at())[3]); await shot('4-drueben')
await go('ArrowDown', 'pixelTest.s.y > 760'); await shot('5-drueben-strasse')
await page.evaluate('pixelTest.save.vars.tide = 0.2179'); await page.waitForTimeout(3500); console.log('Flut im Drüben, Ziel', (await at())[3])
await go('ArrowDown', 'pixelTest.s.y > 830'); await go('ArrowLeft', 'pixelTest.s.x < 400'); await shot('6-hinter-hecke')
await page.evaluate('Object.assign(pixelTest.s, { x: 1085, y: 663 })'); await page.waitForTimeout(1200); await shot('7-laterne')
const x0 = (await at())[0]
await page.mouse.move(150, 280); await page.mouse.down(); await page.mouse.move(210, 282, { steps: 4 }); await page.waitForTimeout(1500); await page.mouse.up()
console.log('Stick: von', x0, 'nach', (await at())[0])
await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(1500); await shot('8-hochformat')
await page.setViewportSize({ width: 844, height: 390 })
// Wildes Herumfahren: Mia darf die Fahrfläche nie verlassen.
console.log('Außerhalb:', await page.evaluate(`(() => { let bad = 0; const k = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
  for (let i = 0; i < 4000; i++) { if (i % 25 === 0) { k.forEach((c) => dispatchEvent(new KeyboardEvent('keyup', { code: c }))); dispatchEvent(new KeyboardEvent('keydown', { code: k[Math.random() * 4 | 0] })); dispatchEvent(new KeyboardEvent('keydown', { code: k[Math.random() * 4 | 0] })) }
    pixelTest.step(0.033); if (!pixelTest.inside(pixelTest.s.x, pixelTest.s.y)) bad++ } return bad })()`))
console.log('ms je Bild (nur Rechenzeit):', await page.evaluate(`(() => { const t = performance.now(); for (let i = 0; i < 100; i++) pixelTest.step(0.016); return ((performance.now() - t) / 100).toFixed(2) })()`))
console.log('Fehler:', errors.length ? errors : 'keine')
await browser.close(); await server.close()
