// Activates the seal automatically and records, against actual elapsed time, screenshots plus bounding boxes of the
// card, photo, lettering, pocket and seal; also the rects of overflow/clip ancestors of the card and photo.
// Usage: node qa/opening-track.mjs <orig|local> <W> <H> <outDir> [engine]
import { chromium, webkit } from '@playwright/test'
import fs from 'node:fs'
const [which, W, H, out, engine = 'chromium'] = process.argv.slice(2)
const URL = which === 'orig' ? 'https://paperlovedigitalco.my.canva.site/template-work-space-digital-wendding-invatationa-love-letter/' : (process.env.BASE_URL ?? 'http://127.0.0.1:5173') + '/'
fs.mkdirSync(out, { recursive: true })
const b = await (engine === 'webkit' ? webkit : chromium).launch()
const ctx = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: +W < 800, deviceScaleFactor: 1 })
const p = await ctx.newPage()
if (which === 'orig') { await p.goto(URL + 'our-story', { waitUntil: 'networkidle' }); await p.waitForTimeout(2000) }  // warm cache
await p.goto(URL, { waitUntil: 'networkidle' }); await p.waitForTimeout(4500); await p.evaluate(() => document.fonts.ready)
await p.evaluate(() => {
  const HASH = { card: '55f30d36', photo: ['63ea8840', '435402e5'], pocket: '3c1d77b9', back: 'faa518f1', seal: 'e59c40ea' }
  window.__probe = () => {
    const scr = [...document.querySelectorAll('*')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 20).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]
    const sy = scr ? scr.scrollTop : scrollY, base = scr ? scr.getBoundingClientRect().top : 0
    const box = (el) => { const r = el.getBoundingClientRect(); return [+r.left.toFixed(1), +(r.top - base + sy).toFixed(1), +r.width.toFixed(1), +r.height.toFixed(1)] }
    const eff = (el) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const v = parseFloat(getComputedStyle(e).opacity); if (!Number.isNaN(v)) o *= v } return +o.toFixed(3) }
    const imgs = [...document.querySelectorAll('img')]
    const find = (h) => imgs.filter((i) => (Array.isArray(h) ? h : [h]).some((x) => i.currentSrc.includes(x)))
    const o = {}
    for (const [k, h] of Object.entries(HASH)) { const l = find(h); if (l.length) { const el = k === 'seal' ? l[l.length - 1] : l[0]; o[k] = { box: box(el), op: eff(el) } } }
    const letters = (re) => [...document.querySelectorAll('span')].filter((s) => s.children.length === 0 && re.test(s.textContent.trim()) && s.getBoundingClientRect().left > -500)
    const sd = letters(/^[SDa-z]$/).filter((s) => { const t = getComputedStyle(s); return t.fontSize === '16.934px' || true }).slice(0, 11)
    const first = (arr) => arr.find((s) => s.textContent.trim() === 'S')
    const S = first(letters(/^S$/)); if (S) o.saveS = { box: box(S), op: eff(S) }
    const D = letters(/^[27]$/).find((s) => s.textContent === '2'); if (D) o.date2 = { box: box(D), op: eff(D) }
    const clips = (el) => { const r = []; for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (/(hidden|clip)/.test(cs.overflowX + cs.overflowY)) r.push(box(e)) } return r.slice(0, 3) }
    const c = find(HASH.card)[0]; if (c) o.cardClips = clips(c)
    const ph = find(HASH.photo)[0]; if (ph) o.photoClips = clips(ph)
    o.path = location.pathname.split('/').pop()
    return o
  }
})
let seal
if (which === 'orig') seal = await p.evaluate(() => { const a = [...document.querySelectorAll('a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 60 && r.width < 400 && r.height > 60 && r.top > 80 && r.top < innerHeight && e.textContent.trim() === '' })[0]; const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
else seal = await p.evaluate(() => { const a = [...document.querySelectorAll('a')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 60 && r.width < 400 && r.height > 60 && r.top > 80 && r.top < innerHeight })[0]; const r = a.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
const times = [...Array(14).keys()].map((i) => 100 + i * 150).concat([2300, 2600, 3000, 3400, 3900, 4500, 5200, 6000])   // ~100-150 ms to 2.2 s, wider after
const frames = []
const t0 = Date.now(); await p.mouse.click(seal.x, seal.y)
for (let i = 0; i < times.length; i++) {
  const wait = t0 + times[i] - Date.now(); if (wait > 0) await p.waitForTimeout(wait)
  const t = Date.now() - t0; const data = await p.evaluate(() => window.__probe())
  const f = `${out}/${which}-${W}-${String(i).padStart(2, '0')}.png`; await p.screenshot({ path: f })
  frames.push({ i, t, file: f, ...data })
}
fs.writeFileSync(`${out}/${which}-${W}.json`, JSON.stringify(frames)); console.log(which, W, 'frames', frames.length, 'final path', frames.at(-1).path)
await b.close()
