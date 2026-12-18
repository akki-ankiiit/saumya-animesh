import { chromium } from '@playwright/test'
const b = await chromium.launch()
for (const [name, w, h, touch] of [['mobile 390x844', 390, 844, true], ['desktop 1440x900', 1440, 900, false]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, deviceScaleFactor: touch ? 3 : 1 })
  const p = await ctx.newPage(); let bytes = 0; const files = {}
  p.on('response', async (r) => { try { const n = (await r.body()).length; bytes += n; files[r.url().split('/').slice(-2).join('/')] = n } catch {} })
  await p.goto('http://127.0.0.1:4173/'); await p.waitForSelector('.seal-btn'); await p.waitForLoadState('networkidle')
  const closed = bytes
  await p.locator('.seal-btn').click(); await p.waitForFunction(() => document.querySelector('#home')?.dataset.phase === 'open', null, { timeout: 15000 }); await p.waitForLoadState('networkidle')
  const opened = bytes
  const h2 = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < h2; y += h * 0.7) { await p.evaluate((t) => scrollTo(0, t), y); await p.waitForTimeout(120) }
  await p.waitForLoadState('networkidle')
  const kb = (n) => Math.round(n / 1024) + ' KB'
  console.log(name, '| closed state', kb(closed), '| after opening', kb(opened), '| whole page scrolled', kb(bytes))
  await ctx.close()
}
await b.close()
