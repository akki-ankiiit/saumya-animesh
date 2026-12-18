// How does the reference navigate? URL, history, DOM replacement and any transition (opacity/transform sampled per frame).
import { chromium } from '@playwright/test'
const BASE = 'https://paperlovedigitalco.my.canva.site/template-work-space-digital-wendding-invatationa-love-letter/'
const b = await chromium.launch({ headless: true })
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
const p = await ctx.newPage()
const reqs = []
p.on('request', (r) => ['document', 'xhr', 'fetch', 'script'].includes(r.resourceType()) && reqs.push(r.resourceType() + ' ' + r.url().split('/').slice(-2).join('/').slice(0, 60)))
await p.goto(BASE, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500)
console.log('start', await p.evaluate(() => location.pathname + location.hash + ' hist=' + history.length))
const nav = await p.evaluate(() => [...document.querySelectorAll('a')].filter((a) => /^(Home|Our Story|Details|RSVP)$/.test(a.textContent.trim())).slice(0, 8).map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href')} target=${a.target}`))
console.log(nav.join('\n'))
// sample root opacity/scroller identity across a nav click
await p.evaluate(() => {
  window.__s = []; const t0 = performance.now()
  const pick = () => [...document.querySelectorAll('*')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 20).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]
  const tick = () => { const s = pick(); window.__s.push({ t: Math.round(performance.now() - t0), h: s ? s.scrollHeight : 0, path: location.pathname, hash: location.hash, op: s ? getComputedStyle(s).opacity : '-', ops: [...document.querySelectorAll('img')].slice(0, 3).map((i) => getComputedStyle(i).opacity).join(',') }); if (performance.now() - t0 < 2500) requestAnimationFrame(tick) }
  requestAnimationFrame(tick)
})
await p.locator('a:visible', { hasText: /^Details$/ }).first().click()
await p.waitForTimeout(3000)
const s = await p.evaluate(() => window.__s)
const changes = s.filter((x, i) => i === 0 || x.h !== s[i - 1].h || x.path !== s[i - 1].path || x.op !== s[i - 1].op || x.ops !== s[i - 1].ops)
console.log('timeline (changes only):'); changes.slice(0, 14).forEach((x) => console.log(' ', JSON.stringify(x)))
console.log('end', await p.evaluate(() => location.pathname + location.hash + ' hist=' + history.length))
await p.goBack(); await p.waitForTimeout(1200)
console.log('after back', await p.evaluate(() => location.pathname + location.hash))
console.log('requests during nav:', reqs.filter((r) => !r.startsWith('script')).slice(-5))
await b.close()
