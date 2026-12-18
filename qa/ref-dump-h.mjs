// Targeted, bounded capture of the reference site (owner-authorized). Dumps geometry and computed styles of every
// meaningful element in scroll-container coordinates, plus @font-face rules, for each route and viewport.
// Usage: node qa/ref-dump.mjs [vp=390x844,...] [routes=,our-story,details,rsvp]
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = 'https://paperlovedigitalco.my.canva.site/template-work-space-digital-wendding-invatationa-love-letter/'
const VPS = (process.argv[2] ?? '390x844,1440x900').split(',').map((s) => s.split('x').map(Number))
const ROUTES = (process.argv[3] ?? ',our-story,details,rsvp').split(',')
const b = await chromium.launch({ headless: true })
for (const [w, h] of VPS) {
  for (const route of ROUTES) {
   if (fs.existsSync(`reference/dump-h/${w}x${h}-${route || 'home'}.json`)) continue
   for (let attempt = 0; attempt < 3; attempt++) { try {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 800 })
    const p = await ctx.newPage()
    await p.goto(BASE + route, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {})
    await p.waitForTimeout(3500)
    const data = await p.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
      const all = [...document.querySelectorAll('*')]
      const scroller = all.filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 20).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]
      if (scroller) { for (let y = 0; y <= scroller.scrollHeight; y += innerHeight * 0.5) { scroller.scrollTop = y; await sleep(160) } await sleep(800); scroller.scrollTop = 0; await sleep(600) }
      const base = scroller ? scroller.getBoundingClientRect() : { top: 0, left: 0 }
      const st = scroller ? scroller.scrollTop : 0
      const keep = []
      const rows = []
      document.querySelectorAll('body *').forEach((el, i) => {
        const cs = getComputedStyle(el), r = el.getBoundingClientRect()
        const ownText = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).filter(Boolean).join(' ')
        const bgi = cs.backgroundImage !== 'none'
        const interesting = ['IMG', 'VIDEO', 'svg', 'BUTTON', 'A', 'INPUT', 'TEXTAREA', 'LABEL'].includes(el.tagName) || ownText || bgi || cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.transform !== 'none' || cs.opacity !== '1'
        if (!interesting || (r.width === 0 && r.height === 0)) return
        el.setAttribute('data-ri', String(rows.length))
        let anc = el.parentElement; while (anc && !anc.hasAttribute('data-ri')) anc = anc.parentElement
        rows.push({ i: rows.length, parent: anc ? +anc.getAttribute('data-ri') : -1, tag: el.tagName, cls: (el.className && el.className.baseVal === undefined ? el.className : '').toString().slice(0, 40),
          x: +(r.left - base.left).toFixed(1), y: +(r.top - base.top + st).toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), text: ownText.slice(0, 160),
          src: el.tagName === 'IMG' ? el.currentSrc.split('/').slice(-2).join('/') : undefined, nat: el.tagName === 'IMG' ? [el.naturalWidth, el.naturalHeight] : undefined,
          s: { ff: cs.fontFamily.slice(0, 40), fs: cs.fontSize, fw: cs.fontWeight, fst: cs.fontStyle, lh: cs.lineHeight, ls: cs.letterSpacing, col: cs.color, ta: cs.textAlign, tt: cs.textTransform, bgc: cs.backgroundColor, bgi: bgi ? cs.backgroundImage.slice(0, 120) : undefined, bgs: bgi ? cs.backgroundSize : undefined, bgp: bgi ? cs.backgroundPosition : undefined,
            br: cs.borderRadius, tf: cs.transform, op: cs.opacity, clip: cs.clipPath, mask: cs.maskImage !== 'none' ? 'mask' : undefined, filter: cs.filter, of: cs.objectFit, op2: cs.objectPosition, z: cs.zIndex, pos: cs.position, bs: cs.boxShadow !== 'none' ? cs.boxShadow.slice(0, 80) : undefined, bd: cs.borderTopWidth !== '0px' ? `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}` : undefined } })
      })
      const fonts = []
      for (const ss of document.styleSheets) { try { for (const rule of ss.cssRules) if (rule.type === CSSRule.FONT_FACE_RULE) fonts.push({ family: rule.style.getPropertyValue('font-family'), weight: rule.style.getPropertyValue('font-weight'), style: rule.style.getPropertyValue('font-style'), src: rule.style.getPropertyValue('src').slice(0, 200) }) } catch {} }
      const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family}|${f.weight}|${f.style}`)
      return { scroller: scroller ? { h: scroller.scrollHeight, w: scroller.clientWidth, ch: scroller.clientHeight } : null, rows, fonts, loaded, title: document.title }
    })
    fs.writeFileSync(`reference/dump-h/${w}x${h}-${route || 'home'}.json`, JSON.stringify(data))
    console.log(`${w}x${h} ${route || 'home'}: ${data.rows.length} rows, scroll ${data.scroller?.h}, fonts ${data.fonts.length}, loaded ${data.loaded.length}`)
    await ctx.close()
    break
   } catch (e) { console.log('retry', w, h, route, String(e).slice(0, 80)) } }
  }
}
await b.close()
