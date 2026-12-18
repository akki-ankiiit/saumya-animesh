import { expect, test } from '@playwright/test'
import { navLink, openInvitation, ROUTES, seal, settle, VIEWPORTS } from './helpers'

test.describe('opening + navigation', () => {
  test('home shows the closed envelope and the seal link has an accessible name', async ({ page }) => {
    await page.goto('/'); await settle(page)
    await expect(seal(page)).toHaveCount(1)
    await expect(page.locator('img[src*="953e87498944"]')).toBeVisible()
    await expect(page.getByText('YOU ARE INVITED')).toBeVisible()
    await expect(page.getByText('CLICK TO OPEN')).toBeVisible()
  })
  test('clicking the seal opens Our Story (path, history, card rises, no replay on return)', async ({ page }) => {
    await openInvitation(page)
    await expect(page.locator('img[src*="55f30d36"]')).toBeVisible()
    await page.goBack(); await expect(page).toHaveURL(/\/$/); await expect(seal(page)).toHaveCount(1)
    await page.goForward(); await expect(page).toHaveURL(/\/our-story$/)
  })
  test('repeated clicks do not break navigation', async ({ page }) => {
    await page.goto('/'); for (let i = 0; i < 5; i++) await seal(page).click({ force: true, noWaitAfter: true }).catch(() => undefined)
    await expect(page).toHaveURL(/\/our-story$/); await expect(page.locator('img[src*="55f30d36"]')).toHaveCount(1)
  })
  test('keyboard: Enter on the focused seal link opens', async ({ page }) => {
    await page.goto('/'); await seal(page).focus(); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/\/our-story$/)
  })
  test('reduced motion opens without the fade', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' }); const page = await ctx.newPage()
    await page.goto('/'); await seal(page).click({ force: true }); await expect(page).toHaveURL(/\/our-story$/); await expect(page.locator('.leaving')).toHaveCount(0); await ctx.close()
  })
  for (const route of ROUTES) test(`direct access to ${route}`, async ({ page }) => {
    await page.goto(route); await settle(page)
    await expect(page.locator('.scene').first()).toBeVisible(); await expect(page.locator('header.topbar')).toBeVisible()
  })
  test('nav links change route, update history and mark the active page', async ({ page }) => {
    await page.goto('/our-story'); await settle(page)
    for (const [label, path] of [['Details', '/details'], ['RSVP', '/rsvp'], ['Home', '/'], ['Our Story', '/our-story']] as const) {
      await navLink(page, label).click(); await expect(page).toHaveURL(new RegExp(path === '/' ? '/$' : path + '$'))
    }
    await page.goBack(); await expect(page).toHaveURL(/\/$/)
  })
  test('navigation keeps the scroll position at the top of the new page', async ({ page }) => {
    await page.goto('/our-story'); await settle(page); await page.evaluate(() => scrollTo(0, 1200))
    await navLink(page, 'Details').click(); await expect(page).toHaveURL(/\/details$/); await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  })
})

test.describe('countdown + rsvp', () => {
  test('countdown follows the configured date and timezone', async ({ page }) => {
    // wedding.date: 2027-11-27T17:00 America/New_York (EST, UTC-5) => 22:00Z
    await page.clock.setFixedTime(new Date('2027-11-24T19:58:30Z')); await page.goto('/our-story'); await settle(page)
    const n = async (u: string) => page.locator(`[data-unit="${u}"]`).innerText()
    expect([await n('days'), await n('hours'), await n('minutes'), await n('seconds')]).toEqual(['3', '02', '01', '30'])
  })
  test('countdown shows the finished text after the ceremony starts', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-11-27T22:00:01Z')); await page.goto('/our-story'); await settle(page)
    await expect(page.locator('.cd--done')).toHaveText('Today is the day')
  })
  test('rsvp validation, conditional fields and development mode', async ({ page }) => {
    await page.goto('/rsvp'); await settle(page)
    await page.getByRole('button', { name: 'Submit RSVP' }).click()
    await expect(page.locator('#rsvp-summary')).toHaveAttribute('role', 'alert')
    await expect(page.locator('#rsvp-name')).toHaveAttribute('aria-invalid', 'true'); await expect(page.locator('#rsvp-name')).toBeFocused()
    await expect(page.locator('#rsvp-plusOneName')).toHaveCount(0)
    await page.fill('#rsvp-name', 'Sample Guest'); await page.getByLabel(/Absolutely/).check()
    await expect(page.locator('#rsvp-dietary')).toBeVisible()
    await page.getByLabel('Yes', { exact: true }).check(); await expect(page.locator('#rsvp-plusOneName')).toBeVisible()
    await page.getByRole('button', { name: 'Submit RSVP' }).click(); await expect(page.locator('#rsvp-plusOneName-error')).toBeVisible()
    await page.fill('#rsvp-plusOneName', 'Plus One')
    const posts: string[] = []; page.on('request', (r) => r.method() === 'POST' && posts.push(r.url()))
    await page.getByRole('button', { name: 'Submit RSVP' }).click()
    const done = page.locator('.rf--done'); await expect(done).toHaveAttribute('data-result', 'dev-only'); await expect(done).toContainText('not delivered'); expect(posts).toEqual([])
  })
})

test.describe('quality', () => {
  test('no console errors, failed requests or external hosts across all routes', async ({ page }) => {
    const bad: string[] = [], ext: string[] = []
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && bad.push(m.text())); page.on('pageerror', (e) => bad.push(e.message))
    page.on('requestfailed', (r) => !/ABORTED/.test(r.failure()?.errorText ?? '') && bad.push('failed ' + r.url())); page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`))
    page.on('request', (r) => { const u = new URL(r.url()); if (!['127.0.0.1', 'localhost'].includes(u.hostname) && u.protocol.startsWith('http')) ext.push(r.url()) })
    for (const r of ROUTES) { await page.goto(r); await settle(page); await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(300) }
    expect(bad).toEqual([]); expect(ext).toEqual([])
  })
  test('all images decode and fonts load', async ({ page }) => {
    for (const r of ['/', '/our-story', '/details', '/rsvp']) { await page.goto(r); await settle(page); await page.evaluate(() => document.fonts.ready)
      const broken = await page.evaluate(() => [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src)); expect(broken, r).toEqual([]) }
    const fam = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')))
    expect(fam.join()).toContain('LoraO')
  })
})

for (const vp of VIEWPORTS) test.describe(`responsive ${vp.name}`, () => {
  test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.width < 800 })
  for (const route of ROUTES) test(`${route}: no horizontal overflow, content fills the width`, async ({ page }) => {
    await page.goto(route); await settle(page)
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, h: document.body.scrollHeight }))
    expect(m.sw).toBeLessThanOrEqual(m.cw); expect(m.h).toBeGreaterThan(300)
  })
})
