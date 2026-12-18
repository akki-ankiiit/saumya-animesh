import { expect, test } from '@playwright/test'
import { navLink, openInvitation, ROUTES, seal, settle, VIEWPORTS } from './helpers'

test.describe('opening + navigation', () => {
  test('home shows the closed envelope and the seal link has an accessible name', async ({ page }) => {
    await page.goto('/'); await settle(page)
    await expect(seal(page)).toHaveCount(1)
    await expect(page.locator('img[src*="953e87498944"]')).toBeVisible()
    await expect(page.getByText('SAUMYA & ANIMESH')).toBeVisible()
    await expect(page.getByText('CLICK TO OPEN')).toBeVisible()
  })
  test('clicking the seal opens Our Story (path, history, card rises, no replay on return)', async ({ page }) => {
    await openInvitation(page)
    await expect(page.locator('img[src*="55f30d36"]')).toBeVisible()
    await page.goBack(); await expect(page).toHaveURL(/\/$/); await expect(seal(page)).toHaveCount(1)
    await page.goForward(); await expect(page).toHaveURL(/\/our-story$/)
  })
  test('repeated clicks do not break navigation', async ({ page }) => {
    await page.goto('/')
    // Keep clicking the same spot after navigation removes the seal.
    const box = await seal(page).boundingBox()
    if (!box) throw new Error('Invitation is not visible')
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { clickCount: 5 })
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

test.describe('content + rsvp', () => {
  test('countdown reaches the Pheras at 11 AM in Bilaspur', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-24T05:29:56Z'))
    await page.goto('/our-story'); await settle(page)
    await expect(page.locator('[data-unit="seconds"]')).toHaveText('04')
    await page.clock.setFixedTime(new Date('2027-01-24T05:30:00Z'))
    await expect(page.getByRole('timer')).toHaveCount(0)
    await expect(page.getByText('It’s our wedding day!')).toBeVisible()
  })
  test('all four events, both dates and the venue are exact; no sample content remains', async ({ page }) => {
    await page.goto('/our-story'); await settle(page)
    const story = await page.locator('main').innerText()
    for (const t of ['Haldi & Pool Party', 'Sangeet & After Party', 'Pheras', 'Reception', 'Grand Lotus, Bilaspur']) expect(story).toContain(t)
    await page.goto('/details'); await settle(page)
    const details = await page.locator('main').innerText()
    for (const t of ['Haldi', 'Sangeet', 'Pheras', 'Reception', 'Grand Lotus', '23rd & 24th']) expect(details).toContain(t)
    const maps = await page.locator('a[href*="maps.app.goo.gl"]').evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).href))
    expect(maps.length).toBeGreaterThan(0); for (const m of maps) expect(m).toBe('https://maps.app.goo.gl/gKgmH5heS2ksLBst8')
    for (const r of ROUTES) { await page.goto(r); await settle(page); const html = await page.content(); expect(html).not.toMatch(/Sophy|Lucas|Plaza|Central Park|example\.com|Avery|Jordan/) }
  })
  test('rsvp validates dates and accommodation, locks pending fields and confirms an insert', async ({ page }) => {
    const posts: unknown[] = []
    let finish!: () => void
    const pending = new Promise<void>((resolve) => { finish = resolve })
    await page.route('**/rest/v1/wedding_rsvps**', async route => {
      posts.push(route.request().postDataJSON())
      await pending
      await route.fulfill({ status: 201 })
    })
    await page.goto('/rsvp'); await settle(page)
    await page.getByRole('button', { name: 'Submit RSVP' }).click()
    await expect(page.locator('#rsvp-summary')).toHaveAttribute('role', 'alert')
    await expect(page.locator('#rsvp-name')).toHaveAttribute('aria-invalid', 'true'); await expect(page.locator('#rsvp-name')).toBeFocused()
    await expect(page.locator('#rsvp-summary')).toContainText('23rd January'); await expect(page.locator('#rsvp-summary')).toContainText('24th January')
    await page.fill('#rsvp-name', 'Sample Guest'); await page.fill('#rsvp-guests', '2')
    await page.locator('input[name="day23"]').first().check({ force: true }); await page.locator('input[name="day24"]').nth(1).check({ force: true })
    await expect(page.locator('input[type=checkbox]')).toHaveCount(2)
    await page.fill('#rsvp-phone', '123')
    await page.locator('input[name="accommodation"]').first().check({ force: true })
    await page.fill('#rsvp-accommodationGuests', '3')
    await page.locator('.rf__btn').click()
    await expect(page.locator('#rsvp-summary')).toContainText('phone number')
    await expect(page.locator('#rsvp-summary')).toContainText('at least one event')
    await expect(page.locator('#rsvp-summary')).toContainText('total guest count')
    expect(posts).toHaveLength(0)
    await page.fill('#rsvp-phone', '+91 98765 43210')
    await page.locator('[value="sangeet-after-party"]').check({ force: true })
    await page.fill('#rsvp-accommodationGuests', '1')
    await page.locator('.rf__btn').click()
    await expect(page.getByRole('button', { name: 'Sending…' })).toBeDisabled()
    await expect(page.locator('#rsvp-name')).toBeDisabled()
    finish()
    await expect(page.locator('.rf--done')).toContainText('Your RSVP has been received')
    expect(posts).toEqual([expect.objectContaining({ full_name: 'Sample Guest', phone: '+919876543210', guest_count: 2,
      attending_23_jan: true, attending_24_jan: false, haldi_pool_party: false, sangeet_after_party: true,
      pheras: false, reception: false, accommodation_required: true, accommodation_guests: 1 })])
  })
  test('decline clears hidden answers and allows retry after an error on mobile', async ({ page }) => {
    const posts: unknown[] = []
    await page.route('**/rest/v1/wedding_rsvps**', async route => {
      posts.push(route.request().postDataJSON())
      await route.fulfill(posts.length === 1 ? { status: 403, json: { message: 'private diagnostic' } } : { status: 201 })
    })
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/rsvp')
    await page.fill('#rsvp-name', 'Sample Guest')
    await page.fill('#rsvp-phone', '2025550190')
    for (const name of ['day24', 'events24', 'accommodation']) {
      await page.locator(`input[name=${name}]`).first().check({ force: true })
    }
    await page.fill('#rsvp-accommodationGuests', '1')
    await page.fill('#rsvp-dietary', 'Vegetarian')
    for (const day of [23, 24]) await page.locator(`[name=day${day}][value=no]`).check({ force: true })
    await expect(page.locator('#rsvp-guests, #rsvp-dietary, input[type=checkbox], input[name=accommodation]')).toHaveCount(0)
    await page.locator('.rf__btn').click()
    await expect(page.getByRole('alert')).toContainText('could not save')
    await expect(page.getByRole('alert')).not.toContainText('private diagnostic')
    await expect(page.locator('#rsvp-name')).toHaveValue('Sample Guest')
    await page.locator('.rf__btn').click()
    await expect(page.locator('.rf--done')).toContainText('We will miss you')
    expect(posts).toHaveLength(2)
    expect(posts[1]).toMatchObject({ guest_count: 0, accommodation_required: false, accommodation_guests: 0,
      pheras: false, reception: false, dietary_requirements: null })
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
      if (r === '/our-story') {
        await page.locator('.gallery').scrollIntoViewIfNeeded()
        await expect(page.locator('.gallery img[src]')).toHaveCount(4)
      }
      await page.evaluate(() => Promise.all([...document.images].map(image => image.decode()))) }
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
