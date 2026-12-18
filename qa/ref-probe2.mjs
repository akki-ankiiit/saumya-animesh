// Motion probes on the reference: (a) direct load of /our-story, (b) nav click Details -> Our Story, (c) scroll reveal.
import { chromium } from '@playwright/test'
const BASE = 'https://paperlovedigitalco.my.canva.site/template-work-space-digital-wendding-invatationa-love-letter/'
const [w, h] = (process.argv[2] ?? '390x844').split('x').map(Number)
const b = await chromium.launch({ headless: true })
const SAMPLER = (DUR) => `
  (() => { const series = {}, meta = {}, last = {}; let n = 0, t0 = null
    const eff = (el) => { let o = 1; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const v = parseFloat(getComputedStyle(e).opacity); if (!Number.isNaN(v)) o *= v } return o }
    const scr = () => [...document.querySelectorAll('*')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 20).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]
    const tick = (now) => { if (t0 === null) t0 = now; const t = Math.round(now - t0); const s = scr(); const base = s ? s.getBoundingClientRect().top : 0; const st = s ? s.scrollTop : 0
      document.querySelectorAll('img, p, span, h1, h2, section').forEach((el) => { const r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 6) return
        const own = el.tagName === 'IMG' || [...el.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim().length > 3); if (!own) return
        let id = el.__q; if (id === undefined) { id = el.__q = n++; meta[id] = { tag: el.tagName, t: (el.tagName === 'IMG' ? el.currentSrc.split('/').pop().slice(0, 8) : el.textContent.trim().slice(0, 22)) } }
        const key = Math.round(r.top - base + st) + '|' + Math.round(r.left) + '|' + eff(el).toFixed(2); if (last[id] !== key) { last[id] = key; (series[id] ||= []).push([t, Math.round(r.top - base + st), +eff(el).toFixed(3)]) } })
      if (t < ${DUR}) requestAnimationFrame(tick); else window.__q = { meta, series } }
    window.__go = () => { t0 = null; requestAnimationFrame(tick) } })()`
const report = (name, q, minPts = 3) => {
  console.log('==', name)
  const rows = Object.entries(q.series).filter(([k, s]) => s.length >= minPts && (Math.abs(s[s.length-1][2]-s[0][2])>0.05 || Math.abs(s[s.length-1][1]-s[0][1])>4)).map(([k, s]) => ({ k, m: q.meta[k], s }))
  rows.sort((a, b) => a.s[0][0] - b.s[0][0])
  const seen = new Set(); for (const r of rows.filter((r) => { const k = r.m.t + r.s.length; if (seen.has(k)) return false; seen.add(k); return true }).slice(0, 40)) { const s = r.s; const op = s.map((p) => p[2]); console.log(`  ${r.m.tag} "${r.m.t}" pts=${s.length} t=${s[0][0]}..${s[s.length - 1][0]}ms op ${op[0]}->${op[op.length - 1]} y ${s[0][1]}->${s[s.length - 1][1]} | mid: ${[s[Math.floor(s.length / 3)], s[Math.floor(2 * s.length / 3)]].map((p) => `t${p[0]} op${p[2]} y${p[1]}`).join(' ; ')}`) }
}
// (a) direct load
{ const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800 }); const p = await ctx.newPage()
  await p.addInitScript(SAMPLER(6000)); await p.addInitScript(() => addEventListener('DOMContentLoaded', () => setTimeout(() => window.__go?.(), 0)))
  await p.goto(BASE + 'our-story', { waitUntil: 'commit' }); await p.waitForFunction(() => window.__q, null, { timeout: 30000 })
  report('direct load /our-story', await p.evaluate(() => window.__q)); await ctx.close() }
if (false) // (b) nav click Details -> Our Story (warm)
{ const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800 }); const p = await ctx.newPage()
  await p.goto(BASE + 'details', { waitUntil: 'networkidle' }); await p.waitForTimeout(3000)
  await p.evaluate(SAMPLER(5000)); await p.evaluate(() => window.__go())
  await p.waitForTimeout(300); await p.locator('a:visible', { hasText: /^Our Story$/ }).first().click()
  await p.waitForFunction(() => window.__q, null, { timeout: 30000 }); report('nav click Details -> Our Story', await p.evaluate(() => window.__q)); await ctx.close() }
// (c) scroll reveal on Our Story
{ const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800 }); const p = await ctx.newPage()
  await p.goto(BASE + 'our-story', { waitUntil: 'networkidle' }); await p.waitForTimeout(5500)
  await p.evaluate(SAMPLER(3500)); await p.evaluate(() => window.__go()); await p.waitForTimeout(300)
  await p.evaluate(() => { const s = [...document.querySelectorAll('*')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 20).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]; s.scrollTop = 1500 })
  await p.waitForFunction(() => window.__q, null, { timeout: 30000 }); report('scroll reveal (scrollTop 0 -> 1500)', await p.evaluate(() => window.__q), 3); await ctx.close() }
await b.close()
