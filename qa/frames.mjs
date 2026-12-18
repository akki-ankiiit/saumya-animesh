// Captures the opening sequence as frames. Usage: node qa/frames.mjs [width height]
import { chromium } from '@playwright/test'
const [w = 390, h = 844] = process.argv.slice(2).map(Number)
const base = process.env.BASE ?? 'http://127.0.0.1:5173'
const b = await chromium.launch()
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 800 })
const p = await ctx.newPage()
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('console:', m.text()))
p.on('pageerror', (e) => console.log('pageerror:', e.message))
await p.goto(base + '/')
await p.waitForSelector('.seal-btn')
await p.waitForTimeout(600)
await p.screenshot({ path: `qa/screenshots/frame-${w}-00.png` })
await p.click('.seal-btn')
const t0 = Date.now()
for (let i = 1; i <= 16; i++) {
  await p.waitForTimeout(220)
  await p.screenshot({ path: `qa/screenshots/frame-${w}-${String(i).padStart(2, '0')}.png` })
}
console.log('frames done', Date.now() - t0, 'ms', await p.getAttribute('#home', 'data-phase'))
await b.close()
