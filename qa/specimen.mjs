import { chromium } from '@playwright/test'
const scripts = ['Pinyon Script', 'Corinthia', 'WindSong', 'Monsieur La Doulaise', 'Ballet', 'Imperial Script', 'Mea Culpa', 'Licorice', 'Birthstone', 'Fleur De Leah', 'Ephesis', 'Passions Conflict']
const serifs = [['Cormorant Garamond', 300], ['Cormorant Garamond', 500], ['Italiana', 400], ['Bodoni Moda', 400], ['Playfair Display', 400], ['Gilda Display', 400], ['Marcellus', 400], ['Cinzel', 400], ['Cormorant Infant', 300], ['EB Garamond', 400]]
const fam = [...new Set([...scripts, ...serifs.map((s) => s[0])])].map((f) => 'family=' + f.replace(/ /g, '+') + (f === 'Cormorant Garamond' ? ':ital,wght@0,300;0,500;1,300' : '')).join('&')
const html = `<link href="https://fonts.googleapis.com/css2?${fam}&display=block" rel="stylesheet"><body style="margin:0;background:#f3ebdd;color:#4a1220;display:grid;grid-template-columns:1fr 1fr;gap:6px 40px;padding:20px;width:1500px">
${scripts.map((f) => `<div style="font:12px sans-serif;color:#777">${f}</div><div style="font-family:'${f}';font-size:58px;line-height:1.1">to celebrate our love <span style="font-size:44px">Avery &amp; Jordan</span></div>`).join('')}
${serifs.map(([f, w]) => `<div style="font:12px sans-serif;color:#777">${f} ${w}</div><div style="font-family:'${f}';font-weight:${w};font-size:46px;line-height:1.1;color:#2b1a1c">Date <i>and</i> Venue &middot; OUR LOVE &middot; October 9</div>`).join('')}</body>`
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1540, height: 1000 } })
await p.setContent(html); await p.waitForTimeout(3500)
await p.screenshot({ path: 'qa/visual-comparison/font-specimen.png', fullPage: true }); await b.close()
