// Captures the reconstruction at the same viewports and scroll offsets as reference/shots (taken from reference/dump2/*.json).
// Usage: node qa/capture-impl.mjs [vp=all] [route=all]   env BASE_URL
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const base = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const only = process.argv[2], onlyRoute = process.argv[3]
const files = fs.readdirSync('reference/dump2').filter((f) => f.endsWith('.json')).sort()
const b = await chromium.launch()
for (const f of files) {
  const [vp, ...rest] = f.replace('.json', '').split('-'); const route = rest.join('-')
  if ((only && only !== 'all' && vp !== only) || (onlyRoute && onlyRoute !== 'all' && route !== onlyRoute)) continue
  const d = JSON.parse(fs.readFileSync(`reference/dump2/${f}`)); const [w, h] = vp.split('x').map(Number)
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 800 }); const p = await ctx.newPage()
  const errs = []; p.on('console', (m) => ['error'].includes(m.type()) && errs.push(m.text().slice(0, 100))); p.on('pageerror', (e) => errs.push(e.message.slice(0, 100)))
  await p.goto(base + (route === 'home' ? '/' : '/' + route), { waitUntil: 'networkidle' }); await p.waitForTimeout(route === 'home' ? 5200 : 6800)
  fs.mkdirSync(`qa/visual-comparison/final/impl/${vp}`, { recursive: true })
  for (const s of d.shots) { await p.evaluate((y) => window.scrollTo(0, y), s.y); await p.waitForTimeout(450); await p.screenshot({ path: `qa/visual-comparison/final/impl/${vp}/${route}-${s.y}.png` }) }
  console.log(vp, route, 'shots', d.shots.length, errs.length ? 'ERR ' + errs.join(' | ') : '')
  await ctx.close()
}
await b.close()
