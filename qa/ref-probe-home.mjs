import { chromium } from '@playwright/test'
const BASE = 'https://paperlovedigitalco.my.canva.site/template-work-space-digital-wendding-invatationa-love-letter/'
const [w, h] = (process.argv[2] ?? '390x844').split('x').map(Number)
const b = await chromium.launch({ headless: true })
const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800 }); const p = await ctx.newPage()
await p.addInitScript(() => { window.__s = {}; let t0 = null; const eff = (el) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const v = parseFloat(getComputedStyle(e).opacity); if (!Number.isNaN(v)) o *= v } return o }
  const tick = (now) => { if (t0 === null) t0 = now; const t = Math.round(now - t0); document.querySelectorAll('span').forEach((el) => { const tx = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(''); if (!tx.trim()) return; const r = el.getBoundingClientRect(); if (r.left < -500) return; el.__i ??= Object.keys(window.__s).length; const id = el.__i; const o = +eff(el).toFixed(2); const cs = getComputedStyle(el); const key = o + '|' + Math.round(r.top) + '|' + Math.round(r.left); const rec = (window.__s[id] ??= { t: tx.trim().slice(0, 18), fs: cs.fontSize, pts: [], k: '' }); if (rec.k !== key) { rec.k = key; rec.pts.push([t, o, Math.round(r.top), Math.round(r.left)]) } }); if (t < 5200) requestAnimationFrame(tick) }
  requestAnimationFrame(tick) })
await p.goto(BASE, { waitUntil: 'commit' }); await p.waitForTimeout(6000)
const s = await p.evaluate(() => window.__s)
const rows = Object.values(s).filter((r) => r.pts.length > 1)
console.log('animated text spans:', rows.length)
const L = rows.filter((r) => r.t.length === 1); console.log('letters', L.length); for (const r of L.slice(42)) { const p0 = r.pts[0], pn = r.pts[r.pts.length - 1]; const full = r.pts.find((q) => q[1] >= 0.98); console.log(JSON.stringify(r.t).padEnd(22), 'start', String(p0[0]).padStart(4), 'op', p0[1], '-> reach1 at', full ? full[0] : '-', 'last', pn[0], 'pts', r.pts.length, r.fs) }
await b.close()
