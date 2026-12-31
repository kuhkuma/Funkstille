// Hilfsskript: rendert die Stilproben (stil.html?stil=a|b|c) als Bilder.
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright')
import { createServer } from 'vite'
const out = process.argv[2] ?? 'docs/stile'
const server = await createServer({ server: { port: 4180 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 600)))
for (const s of (process.argv[3] ?? 'abc').split('')) {
  await page.goto(`http://localhost:4180/stil.html?stil=${s}`)
  await page.waitForFunction('window.ready === true', null, { timeout: 60000 })
  await page.waitForTimeout(6000)
  await page.screenshot({ path: `${out}/stil-${s}.jpg`, quality: 88 })
}
console.log('Fehler:', errors.length ? errors : 'keine')
await browser.close()
await server.close()
