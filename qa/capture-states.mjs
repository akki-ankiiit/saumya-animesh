// Headed-Chromium capture of the key states at all six viewports.
// Usage: node qa/capture-states.mjs <outDir> [engine=chromium|webkit] [headless=0|1]
import { chromium, webkit } from '@playwright/test'
const [out, engine = 'chromium', headless = '0'] = process.argv.slice(2)
const base = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const VPS = [['1920x1080', 1920, 1080], ['1440x900', 1440, 900], ['1280x800', 1280, 800], ['768x1024', 768, 1024], ['390x844', 390, 844], ['320x568', 320, 568]]
const browser = await (engine === 'webkit' ? webkit : chromium).launch({ headless: headless === '1' })
const ONLY = process.env.ONLY
for (const [name, w, h] of VPS) {
  if (ONLY && name !== ONLY) continue
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, deviceScaleFactor: 1 })
  const p = await ctx.newPage()
  const errs = []
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text()))
  p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto(base + '/')
  await p.waitForSelector('.seal-btn')
  await p.waitForTimeout(900)
  await p.screenshot({ path: `${out}/${name}-1-closed.png` })
  await p.locator('.seal-btn').click()
  await p.waitForFunction(() => document.querySelector('#home')?.dataset.phase === 'open', null, { timeout: 15000 })
  await p.waitForTimeout(900)
  const y0 = await p.evaluate(() => Math.round(scrollY))
  if (y0 !== 0) { console.log(name, 'opened state was scrolled by', y0, '- resetting'); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300) }
  await p.screenshot({ path: `${out}/${name}-2-opened.png` })
  const at = async (id, off, tag) => {
    await p.evaluate(([id, off]) => { const e = document.getElementById(id); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 56 + off) }, [id, off])
    await p.waitForTimeout(1700)
    await p.screenshot({ path: `${out}/${name}-${tag}.png` })
  }
  await at('our-story', 0, '3-story-top'); await at('our-story', h * 1.6, '4-story-mid')
  await at('details', 0, '5-details-top'); await at('details', h * 1.8, '6-details-mid')
  await at('rsvp', 0, '7-rsvp-top'); await at('rsvp', h * 0.55, '8-rsvp-form')
  if (errs.length) console.log(name, 'console:', errs.slice(0, 3))
  await ctx.close()
}
await browser.close(); console.log('captured', out, engine)
