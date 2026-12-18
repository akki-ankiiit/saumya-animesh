// v2 reference capture (owner-authorized, bounded): leaf-level scene graph + viewport screenshots.
// For every text NODE, per-line fragments with exact position and effective (transform-scaled) typography;
// images with clip/mask/rotation; solid/gradient/bordered boxes; svg markup; links/inputs.
// Usage: node qa/ref-dump2.mjs <viewports> <routes>
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const BASE = process.env.BASE ?? 'https://paperlovedigitalco.my.canva.site/template-work-space-digital-wendding-invatationa-love-letter/'
const OUT = process.env.OUT ?? 'reference/dump2'
const SHOTS = process.env.NOSHOTS ? false : true
const VPS = (process.argv[2] ?? '390x844').split(',').map((s) => s.split('x').map(Number))
const ROUTES = (process.argv[3] ?? ',our-story,details,rsvp').split(',')
const b = await chromium.launch({ headless: true })
for (const [w, h] of VPS) for (const route of ROUTES) {
  const name = `${w}x${h}-${route || 'home'}`
  if (fs.existsSync(`${OUT}/${name}.json`)) continue
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 800 })
      const p = await ctx.newPage()
      await p.goto(BASE + route, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {})
      await p.waitForTimeout(process.env.BASE ? 7000 : (route ? 4200 : 5200))   // let entrance animations finish
      const data = await p.evaluate(async () => {
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
        const all = [...document.querySelectorAll('*')]
        const scroller = all.filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 20).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]
        if (scroller) { for (let y = 0; y <= scroller.scrollHeight; y += innerHeight * 0.4) { scroller.scrollTop = y; await sleep(180) } await sleep(1500); scroller.scrollTop = 0; await sleep(900) }
        const base = scroller ? scroller.getBoundingClientRect() : { top: 0, left: 0 }
        const st = scroller ? scroller.scrollTop : 0
        const chain = (el) => { let o = 1, sc = 1, ang = 0; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); const v = parseFloat(cs.opacity); if (!Number.isNaN(v)) o *= v; if (cs.transform && cs.transform !== 'none') { const m = cs.transform.match(/matrix\(([^)]+)\)/); if (m) { const [a, bb, c, d] = m[1].split(',').map(Number); sc *= Math.sqrt(Math.abs(a * d - bb * c)); ang += Math.atan2(bb, a) * 180 / Math.PI } } } return { o: +o.toFixed(3), sc: +sc.toFixed(4), ang: +ang.toFixed(2) } }
        const clipOf = (el) => { let x0 = -1e9, y0 = -1e9, x1 = 1e9, y1 = 1e9, any = false; for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (/(hidden|clip)/.test(cs.overflowX + cs.overflowY) || (cs.clipPath && cs.clipPath !== 'none')) { const r = e.getBoundingClientRect(); x0 = Math.max(x0, r.left); y0 = Math.max(y0, r.top); x1 = Math.min(x1, r.right); y1 = Math.min(y1, r.bottom); any = true } } return any ? [x0 - base.left, y0 - base.top + st, x1 - base.left, y1 - base.top + st].map((v) => Math.round(Math.max(-9999, Math.min(9999, v)) * 10) / 10) : null }
        const cpOf = (el) => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e).clipPath; const m = c && c.match(/url\("?#([^")]+)/); if (m) { const r = e.getBoundingClientRect(); return { id: m[1], x: +(r.left - base.left).toFixed(2), y: +(r.top - base.top + st).toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2), ow: e.offsetWidth, oh: e.offsetHeight } } } return undefined }
        const rows = []
        const R = (el) => { const r = el.getBoundingClientRect(); return { x: +(r.left - base.left).toFixed(2), y: +(r.top - base.top + st).toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) } }
        const walk = (el) => {
          if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') return
          const cs = getComputedStyle(el)
          if (cs.display === 'none' || cs.visibility === 'hidden') return
          const r = el.getBoundingClientRect(); const tag = el.tagName
          const c = chain(el)
          if (r.left - base.left < -4000 || r.top - base.top + st < -4000) return
          if (tag === 'IMG') rows.push({ k: 'img', ...R(el), src: el.currentSrc.split('/').pop(), nat: [el.naturalWidth, el.naturalHeight], ow: el.offsetWidth, oh: el.offsetHeight, of: cs.objectFit, op2: cs.objectPosition, mask: cs.webkitMaskImage !== 'none' ? { img: cs.webkitMaskImage.slice(0, 600), size: cs.webkitMaskSize, pos: cs.webkitMaskPosition, rep: cs.webkitMaskRepeat } : undefined, filter: cs.filter !== 'none' ? cs.filter : undefined, rad: cs.borderRadius !== '0px' ? cs.borderRadius : undefined, clip: clipOf(el), cp: cpOf(el), ...c })
          else if (tag.toLowerCase() === 'svg') rows.push({ k: 'svg', ...R(el), html: el.outerHTML.slice(0, 7000), col: cs.color, fill: cs.fill, clip: clipOf(el), ...c })
          else if (tag === 'IFRAME') rows.push({ k: 'iframe', ...R(el), src: el.src.slice(0, 120), ...c })
          else {
            const bgc = cs.backgroundColor, bgi = cs.backgroundImage !== 'none', bd = cs.borderTopWidth !== '0px' && cs.borderTopStyle !== 'none'
            const hasBox = (bgc !== 'rgba(0, 0, 0, 0)' || bgi || bd || cs.boxShadow !== 'none') && r.width > 0 && r.height > 0
            if (hasBox) rows.push({ k: 'box', ...R(el), bgc, bgi: bgi ? cs.backgroundImage.slice(0, 300) : undefined, rad: cs.borderRadius, bd: bd ? `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}` : undefined, bs: cs.boxShadow !== 'none' ? cs.boxShadow : undefined, tag, clip: clipOf(el), cp: cpOf(el), ow: el.offsetWidth, oh: el.offsetHeight, ...c })
            if (['A', 'BUTTON', 'INPUT', 'TEXTAREA', 'SELECT'].includes(tag) && r.width > 0) rows.push({ k: 'ctl', ...R(el), tag, href: el.getAttribute('href') || undefined, type: el.type, ph: el.placeholder || undefined, name: el.name || undefined, id: el.id || undefined, aria: el.getAttribute('aria-label') || undefined, ...c })
            for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) {
              const t = n.textContent, range = document.createRange(); let cur = null
              const frags = []
              for (let i = 0; i < t.length; i++) {
                range.setStart(n, i); range.setEnd(n, i + 1); const rs = range.getClientRects(); if (!rs.length) continue; const q = rs[0]; if (q.width === 0 && /\s/.test(t[i])) continue
                if (!cur || Math.abs(q.top - cur.top) > q.height * 0.6) { cur = { top: q.top, bottom: q.bottom, left: q.left, right: q.right, text: '' }; frags.push(cur) }
                cur.text += t[i]; cur.left = Math.min(cur.left, q.left); cur.bottom = Math.max(cur.bottom, q.bottom); if (!/\s/.test(t[i])) cur.right = q.right
              }
              for (const f of frags) { const text = f.text.replace(/\s+$/, ''); if (!text) continue
                rows.push({ k: 'txt', x: +(f.left - base.left).toFixed(2), y: +(f.top - base.top + st).toFixed(2), w: +(f.right - f.left).toFixed(2), h: +(f.bottom - f.top).toFixed(2), text: cs.textTransform === 'uppercase' ? text.toUpperCase() : text,
                  ff: cs.fontFamily.split(',')[0].replace(/"/g, ''), fs: parseFloat(cs.fontSize), fw: cs.fontWeight, fst: cs.fontStyle, ls: cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing), col: cs.color, ta: cs.textAlign, td: cs.textDecorationLine !== 'none' ? cs.textDecorationLine : undefined, ts: cs.textShadow !== 'none' ? cs.textShadow : undefined, parentTag: tag, ...chain(el) }) } }
          }
          if (tag.toLowerCase() !== 'svg') for (const ch of el.children) walk(ch)
        }
        walk(document.body)
        const fonts = []
        for (const ss of document.styleSheets) { try { for (const rule of ss.cssRules) if (rule.type === CSSRule.FONT_FACE_RULE) fonts.push({ family: rule.style.getPropertyValue('font-family'), weight: rule.style.getPropertyValue('font-weight'), style: rule.style.getPropertyValue('font-style'), src: (rule.style.getPropertyValue('src').match(/\/([0-9a-f]{32}\.\w+)/) || [])[1] }) } catch {} }
        return { scroller: scroller ? { h: scroller.scrollHeight, w: scroller.clientWidth, ch: scroller.clientHeight, top: Math.round(base.top) } : null, rows, fonts }
      })
      data.viewport = [w, h]; data.route = route || 'home'
      if (!SHOTS) { data.shots = []; fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify(data)); console.log(name, data.rows.length); await ctx.close(); break }
      // viewport screenshots at fixed scroll offsets (same offsets will be used for the reconstruction)
      const sh = data.scroller ? data.scroller.h : h
      fs.mkdirSync(`reference/shots/${w}x${h}`, { recursive: true })
      const offs = []; for (let y = 0; y < Math.max(1, sh - (data.scroller?.ch ?? h) + 1) || y === 0; y += 500) { offs.push(y); if (offs.length > 14) break }
      if (data.scroller && offs[offs.length - 1] !== sh - data.scroller.ch && sh > data.scroller.ch) offs.push(sh - data.scroller.ch)
      data.shots = []
      for (const y of offs) {
        await p.evaluate((y) => { const all = [...document.querySelectorAll('*')]; const s = all.filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 20).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]; if (s) s.scrollTop = y }, y)
        await p.waitForTimeout(450)
        const f = `reference/shots/${w}x${h}/${route || 'home'}-${y}.png`; await p.screenshot({ path: f }); data.shots.push({ y, file: f })
      }
      fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify(data))
      const kinds = rows => rows.reduce((a, r) => (a[r.k] = (a[r.k] || 0) + 1, a), {})
      console.log(name, JSON.stringify(kinds(data.rows)), 'scroll', data.scroller?.h, 'shots', data.shots.length)
      await ctx.close(); break
    } catch (e) { console.log('retry', name, String(e).slice(0, 90)) }
  }
}
await b.close()
