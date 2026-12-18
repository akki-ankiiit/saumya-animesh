// Captures the opening sequence as timed frames. Usage: node qa/frames.mjs W H outPrefix [engine] [count] [interval_ms]
import { chromium, webkit } from '@playwright/test'
const [w = 390, h = 844, prefix = 'qa/screenshots/frame', engine = 'chromium', count = 16, step = 250] = process.argv.slice(2)
const base = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const b = await (engine === 'webkit' ? webkit : chromium).launch()
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, hasTouch: +w < 800 })
const p = await ctx.newPage()
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('console:', m.text()))
p.on('pageerror', (e) => console.log('pageerror:', e.message))
await p.goto(base + '/'); await p.waitForSelector('.seal-btn'); await p.waitForTimeout(900)
await p.screenshot({ path: `${prefix}-00.png` })
await p.click('.seal-btn')
const t0 = Date.now()
for (let i = 1; i <= +count; i++) {
  const due = t0 + i * +step; const wait = due - Date.now(); if (wait > 0) await p.waitForTimeout(wait)
  await p.screenshot({ path: `${prefix}-${String(i).padStart(2, '0')}.png` })
}
console.log(engine, w + 'x' + h, 'phase', await p.getAttribute('#home', 'data-phase'))
await b.close()
