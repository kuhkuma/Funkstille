// Hilfsskript: startet das gebaute Spiel und macht Bildschirmfotos.
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright')
import { preview } from 'vite'
const out = process.argv[2] ?? 'test-results'
const server = await preview({ preview: { port: 4179 } })
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.goto('http://localhost:4179/?grafik=medium' + (process.env.PIXEL ? '&pixel=' + process.env.PIXEL : ''))
await page.waitForTimeout(2500)
await page.screenshot({ path: `${out}/01-titel.png` })
await page.getByText('Neues Spiel').click()
await page.getByText('Platz 1').click()
await page.waitForTimeout(800)
for (let i = 0; i < 20; i++) {
  await page.waitForTimeout(120)
  if (await page.evaluate('funkstille.ui.talking')) await page.keyboard.press('KeyE')
}
await page.waitForTimeout(1200)
await page.screenshot({ path: `${out}/02-start.png` })
const steps = JSON.parse(process.argv[3] ?? '[]')
let n = 3
for (const [code, name] of steps) {
  await page.evaluate(code)
  await page.waitForTimeout(1600)
  await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${name}.png` })
}
console.log('Fehler:', errors.length ? errors : 'keine')
await browser.close()
await server.close()
