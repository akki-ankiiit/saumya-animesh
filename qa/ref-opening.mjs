// Samples every image / text / background element on every animation frame from just before the seal click until the
// sequence settles. Output: reference/dump-h/opening-<WxH>.json  (elements + per-element change-only time series)
// Usage: node qa/ref-opening.mjs 390x844
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = 'https://paperlovedigitalco.my.canva.site/template-work-space-digital-wendding-invatationa-love-letter/'
const [w, h] = (process.argv[2] ?? '390x844').split('x').map(Number)
const DUR = +(process.argv[3] ?? 9000)
const b = await chromium.launch({ headless: true })
const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, deviceScaleFactor: 1 })
const p = await ctx.newPage()
await p.goto(BASE + 'our-story', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500)   // warm the cache so image loading does not distort timing
await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(4500)
// find the seal link: the visible <a> inside the home page whose image is the blank seal
const target = await p.evaluate(() => { const a = [...document.querySelectorAll('a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 60 && r.width < 400 && r.height > 60 && r.top > 0 && r.top < innerHeight && e.querySelector('img') === null && e.textContent.trim() === '' })[0]; const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width } })
console.log('seal link', JSON.stringify(target))
await p.evaluate((DUR) => {
  const meta = {}, series = {}, last = {}; let n = 0
  const t0 = { v: null }
  const eff = (el) => { let o = 1, e = el; while (e && e !== document.documentElement) { const v = parseFloat(getComputedStyle(e).opacity); if (!Number.isNaN(v)) o *= v; e = e.parentElement } return o }
  const tick = () => {
    const now = performance.now(); if (t0.v === null) t0.v = now
    const t = Math.round(now - t0.v)
    document.querySelectorAll('body *').forEach((el) => {
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return
      const cs = getComputedStyle(el); const isImg = el.tagName === 'IMG'
      const own = [...el.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())
      const bg = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && r.width > innerWidth * 0.6 && r.height > innerHeight * 0.4
      if (!(isImg || own || bg)) return
      let id = el.__ri; if (id === undefined) { id = el.__ri = n++; meta[id] = { tag: el.tagName, src: isImg ? el.currentSrc.split('/').pop().slice(0, 12) : undefined, text: own ? el.textContent.trim().slice(0, 24) : undefined, bgc: bg ? cs.backgroundColor : undefined } }
      const o = +eff(el).toFixed(3)
      const key = [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(',') + '|' + o + '|' + (bg ? cs.backgroundColor : '')
      if (last[id] !== key) { last[id] = key; (series[id] ||= []).push([t, ...key.split('|')[0].split(',').map(Number), o, bg ? cs.backgroundColor : 0, location.pathname.split('/').pop()]) }
    })
    if (now - t0.v < DUR) requestAnimationFrame(tick); else window.__done = { meta, series }
  }
  window.__start = () => { t0.v = null; requestAnimationFrame(tick) }
}, DUR)
await p.evaluate(() => window.__start())
await p.waitForTimeout(500)
const clickAt = Date.now()
await p.mouse.click(target.x, target.y)
await p.waitForFunction(() => window.__done, null, { timeout: DUR + 20000 })
const out = await p.evaluate(() => window.__done)
out.viewport = [w, h]; out.clickOffsetMs = 500
fs.writeFileSync(`reference/dump-h/opening-warm-${w}x${h}.json`, JSON.stringify(out))
console.log('elements', Object.keys(out.meta).length, 'series points', Object.values(out.series).reduce((a, s) => a + s.length, 0), 'path end', await p.evaluate(() => location.pathname))
await b.close()
