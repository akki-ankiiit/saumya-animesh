import { expect, test, type Page } from '@playwright/test'
import { openInvitation, ROUTES, scrollThrough, VIEWPORTS } from './helpers'

function watch(page: Page) {
  const problems: string[] = []
  const external: string[] = []
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`console.${m.type()}: ${m.text()}`))
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('requestfailed', (r) => !/ABORTED/.test(r.failure()?.errorText ?? '') && problems.push(`requestfailed: ${r.url()}`))
  page.on('response', (r) => r.status() >= 400 && problems.push(`http ${r.status()}: ${r.url()}`))
  page.on('request', (r) => {
    const u = new URL(r.url())
    if (!['127.0.0.1', 'localhost'].includes(u.hostname) && u.protocol.startsWith('http')) external.push(r.url())
  })
  return { problems, external }
}

test.describe('quality', () => {
  test('no console errors, failed requests or external dependencies across the full journey', async ({ page }) => {
    const { problems, external } = watch(page)
    await openInvitation(page)
    await scrollThrough(page)
    for (const r of ROUTES.slice(1)) {
      await page.goto(r)
      await scrollThrough(page)
    }
    expect(problems).toEqual([])
    expect(external).toEqual([])
  })

  test('every image loads, including lazy ones', async ({ page }) => {
    await openInvitation(page)
    await scrollThrough(page)
    const count = await page.locator('img[loading="lazy"]').count()
    for (let i = 0; i < count; i++) {
      await page.locator('img[loading="lazy"]').nth(i).scrollIntoViewIfNeeded()
      await page.waitForTimeout(120)
    }
    const brokenNow = () => page.evaluate(() => Array.from(document.images).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src))
    await expect.poll(brokenNow, { timeout: 8000 }).toEqual([])
    expect(await page.locator('img').count()).toBeGreaterThan(10)
    const noAlt = await page.evaluate(() => Array.from(document.images).filter((i) => i.getAttribute('alt') === null).length)
    expect(noAlt).toBe(0)
  })

  test('CSS background textures resolve', async ({ page }) => {
    const urls = ['/assets/paper.webp', '/assets/emboss.webp', '/assets/wax-seal.webp']
    for (const u of urls) expect((await page.request.get(u)).status()).toBe(200)
  })

  test('fonts are local and loaded', async ({ page }) => {
    await openInvitation(page)
    await page.evaluate(() => document.fonts.ready)
    const loaded = await page.evaluate(() => Array.from(document.fonts).filter((f) => f.status === 'loaded').map((f) => f.family))
    expect(loaded.join(',')).toContain('Cormorant Garamond')
    expect(loaded.join(',')).toContain('Italiana')
    expect(loaded.join(',')).toContain('Corinthia')
  })

  test('links are well formed and external links are safe', async ({ page }) => {
    await openInvitation(page)
    const links = await page.evaluate(() => Array.from(document.querySelectorAll('a')).map((a) => ({ href: a.getAttribute('href') ?? '', target: a.target, rel: a.rel, text: (a.textContent ?? '').trim() || a.getAttribute('aria-label') || '' })))
    expect(links.length).toBeGreaterThan(12)
    for (const l of links) {
      expect(l.href, JSON.stringify(l)).not.toBe('')
      expect(l.href).not.toBe('#')
      expect(l.text, JSON.stringify(l)).not.toBe('')
      if (/^https?:/.test(l.href)) {
        expect(l.target).toBe('_blank')
        expect(l.rel).toContain('noopener')
        expect(l.href).not.toMatch(/canva/i)
      } else {
        expect(['/', '/our-story', '/details', '/rsvp', '#our-story']).toContain(l.href)
      }
    }
  })

  test('configured content is rendered from src/data/wedding.ts', async ({ page }) => {
    await openInvitation(page)
    await expect(page.locator('h1')).toContainText('Avery')
    await expect(page.locator('#details')).toContainText('Fairholme Gardens')
    await expect(page.locator('#details')).toContainText('Saturday, October 9, 2027')
    await expect(page.locator('#rsvp')).toContainText('August 28, 2027')
    await expect(page.locator('.footer__note')).toBeVisible()
  })
})

for (const vp of VIEWPORTS) {
  test.describe(`responsive ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.width < 800 })

    test('closed envelope fits, is legible and does not overflow', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('.seal-btn')).toBeVisible()
      await page.waitForTimeout(500)
      const m = await page.evaluate(() => {
        const r = (s: string) => document.querySelector(s)!.getBoundingClientRect()
        const seal = r('.seal-float'), script = r('.paper__script'), hint = r('.paper__hint'), eyebrow = r('.paper__eyebrow')
        return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.getElementById('home')!.getBoundingClientRect().height, ch: window.innerHeight,
          scriptBottom: script.bottom, sealTop: seal.top, sealBottom: seal.bottom, hintTop: hint.top, hintBottom: hint.bottom, eyebrowTop: eyebrow.top, sealW: seal.width, scriptRight: script.right, scriptLeft: script.left }
      })
      expect(m.sw).toBeLessThanOrEqual(m.cw)
      expect(m.sh).toBeLessThanOrEqual(m.ch + 1)
      expect(m.scriptRight).toBeLessThanOrEqual(m.cw)
      expect(m.scriptLeft).toBeGreaterThanOrEqual(0)
      // the seal image has ~18% transparent margin around the visible wax (shadow); measure the wax itself
      expect((m.sealTop + m.sealBottom) / 2 + (m.sealBottom - m.sealTop) * 0.63 / 2).toBeLessThanOrEqual(m.hintTop + 4)
      expect(m.hintBottom).toBeLessThanOrEqual(m.ch)
      expect(m.sealW * 0.63).toBeGreaterThanOrEqual(72)
      await page.screenshot({ path: `qa/screenshots/${vp.name}-closed.png` })
    })

    test('opened envelope composition fits the viewport', async ({ page }) => {
      await openInvitation(page)
      const m = await page.evaluate(() => {
        const r = (s: string) => document.querySelector(s)!.getBoundingClientRect()
        const env = r('.env-wrap'), flap = r('.env__flap'), copy = r('.stage__copy'), card = r('.env__card'), stage = r('#home'), nav = r('.nav')
        return { envLeft: env.left, envRight: env.right, flapTop: flap.top, cardTop: card.top, copyBottom: copy.bottom, stageH: stage.height, vh: window.innerHeight, navBottom: nav.bottom, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }
      })
      expect(m.sw).toBeLessThanOrEqual(m.cw)
      expect(m.envLeft).toBeGreaterThanOrEqual(0)
      expect(m.envRight).toBeLessThanOrEqual(m.cw)
      expect(m.cardTop).toBeGreaterThanOrEqual(m.navBottom - 1)
      expect(m.copyBottom).toBeLessThanOrEqual(m.stageH + 1)
      await page.screenshot({ path: `qa/screenshots/${vp.name}-opened.png` })
    })

    for (const route of ROUTES.slice(1)) {
      test(`${route}: no horizontal overflow, no clipped text`, async ({ page }) => {
        await page.goto(route)
        await scrollThrough(page)
        const o = await page.evaluate(() => {
          const cw = document.documentElement.clientWidth
          const offenders: string[] = []
          document.querySelectorAll('body *').forEach((el) => {
            const b = el.getBoundingClientRect()
            if (b.width === 0 || b.height === 0) return
            const cs = getComputedStyle(el)
            if (cs.position === 'fixed' || el.closest('.stage')) return
            if (b.right > cw + 1 || b.left < -1) offenders.push(`${el.tagName.toLowerCase()}.${(el as HTMLElement).className}`.slice(0, 80))
          })
          return { sw: document.documentElement.scrollWidth, cw, offenders: offenders.slice(0, 8) }
        })
        expect(o.sw).toBeLessThanOrEqual(o.cw)
        expect(o.offenders).toEqual([])
        await page.evaluate((id) => document.getElementById(id)!.scrollIntoView({ behavior: 'instant' }), route.slice(1))
        await page.waitForTimeout(250)
        await page.screenshot({ path: `qa/screenshots/${vp.name}-${route.slice(1)}-top.png` })
        await page.screenshot({ path: `qa/screenshots/${vp.name}-${route.slice(1)}-full.png`, fullPage: true })
      })
    }
  })
}
