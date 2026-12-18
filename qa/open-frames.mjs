// Opening sequence on the reconstruction: click the seal link at t=0, capture timed frames. node qa/open-frames.mjs W H prefix engine
import { chromium, webkit } from '@playwright/test'
const [w, h, prefix, engine = 'chromium'] = process.argv.slice(2)
const b = await (engine === 'webkit' ? webkit : chromium).launch()
const p = await (await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: +w < 800 })).newPage()
await p.goto((process.env.BASE_URL ?? 'http://127.0.0.1:5173') + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(3500)
await p.screenshot({ path: `${prefix}-00.png` })
const seal = p.getByRole('link', { name: 'Open the invitation' })
const t0 = Date.now(); await seal.click({ force: true })
const T = [120, 250, 400, 650, 1000, 1500, 2200, 3000, 4000, 5500, 7000]
for (let i = 0; i < T.length; i++) { const wait = t0 + T[i] - Date.now(); if (wait > 0) await p.waitForTimeout(wait); await p.screenshot({ path: `${prefix}-${String(i + 1).padStart(2, '0')}.png` }) }
console.log(engine, w, h, 'url', new URL(p.url()).pathname); await b.close()
