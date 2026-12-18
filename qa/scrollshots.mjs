// Viewport-sized screenshots down the whole page, scrolled like a visitor. Usage: node qa/scrollshots.mjs W H prefix
import { chromium } from '@playwright/test'
const [w, h, prefix] = [Number(process.argv[2] ?? 390), Number(process.argv[3] ?? 844), process.argv[4] ?? 'scroll']
const b = await chromium.launch()
const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800 })).newPage()
await p.goto((process.env.BASE_URL ?? 'http://127.0.0.1:5173') + '/our-story')
await p.waitForTimeout(800)
await p.evaluate(() => window.scrollTo(0, 0))
const total = await p.evaluate(() => document.documentElement.scrollHeight)
let i = 0
for (let y = 0; y < total; y += Math.floor(h * 0.9)) {
  for (let s = 0; s < 3; s++) { await p.evaluate((t) => window.scrollTo(0, t), y - 60 + s * 30); await p.waitForTimeout(80) }
  await p.waitForTimeout(1500)
  await p.screenshot({ path: `qa/screenshots/${prefix}-${String(i++).padStart(2, '0')}.png` })
}
console.log(i, 'shots of', total)
await b.close()
