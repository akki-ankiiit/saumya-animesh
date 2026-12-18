// quick screenshot helper: node qa/snap.mjs <path> <WxH> <out.png> [scrollY] [waitMs] [click selector]
import { chromium } from '@playwright/test'
const [path = '/', vp = '390x844', out = 'qa/screenshots/snap.png', sy = '0', wait = '2500'] = process.argv.slice(2)
const [w, h] = vp.split('x').map(Number)
const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800 })).newPage()
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('console:', m.text().slice(0, 160)))
p.on('pageerror', (e) => console.log('pageerror:', e.message.slice(0, 160)))
await p.goto((process.env.BASE_URL ?? 'http://127.0.0.1:5173') + path); await p.waitForTimeout(+wait)
await p.evaluate((y) => window.scrollTo(0, y), +sy); await p.waitForTimeout(400)
await p.screenshot({ path: out }); await b.close(); console.log('saved', out)
