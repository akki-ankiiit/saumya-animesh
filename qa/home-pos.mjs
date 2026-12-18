import { chromium } from '@playwright/test'
const out = {}
for (const [w, h] of [[1920, 1080], [1440, 900], [390, 844]]) for (const which of ['orig', 'local']) {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage()
  await p.goto(which === 'orig' ? 'https://paperlovedigitalco.my.canva.site/template-work-space-digital-wendding-invatationa-love-letter/' : 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' }); await p.waitForTimeout(4500)
  out[`${w} ${which}`] = await p.evaluate(() => { const i = [...document.images].filter((x) => x.currentSrc.includes('e59c40ea')); const r = i[i.length - 1].getBoundingClientRect(); const bg = [...document.images].find((x) => x.currentSrc.includes('953e8749')).getBoundingClientRect(); return `seal(${r.left.toFixed(0)},${r.top.toFixed(0)} ${r.width.toFixed(0)}) bg(${bg.left.toFixed(0)},${bg.top.toFixed(0)} ${bg.width.toFixed(0)}x${bg.height.toFixed(0)})` })
  await b.close()
}
console.log(out)
