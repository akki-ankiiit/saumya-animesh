import { expect, test } from '@playwright/test'
import { openInvitation, ROUTES } from './helpers'

const current = (page: import('@playwright/test').Page) => page.locator('.nav [aria-current="page"]')

test.describe('navigation', () => {
  for (const route of ROUTES.slice(1)) {
    test(`direct access to ${route} skips the envelope and lands on the section`, async ({ page }) => {
      await page.goto(route)
      const id = route.slice(1)
      await expect(page.locator('#home')).toHaveAttribute('data-phase', 'open')
      await expect(page.locator('.nav')).toBeVisible()
      await expect(page.locator(`#${id}`)).toBeInViewport()
      await expect(current(page)).toHaveText(/./)
      await expect(page).toHaveURL(new RegExp(`${route}$`))
    })
  }

  test('direct access to / shows the closed envelope', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#home')).toHaveAttribute('data-phase', 'closed')
  })

  test('nav links scroll to sections and mark the active route', async ({ page }) => {
    await openInvitation(page)
    await expect(current(page)).toHaveText('Home')
    for (const [label, path, id] of [['Our Story', '/our-story', 'our-story'], ['Details', '/details', 'details'], ['RSVP', '/rsvp', 'rsvp'], ['Home', '/', 'home']] as const) {
      await page.locator('.nav a', { hasText: label }).click()
      await expect(page).toHaveURL(new RegExp(`${path === '/' ? '/$' : path + '$'}`))
      await expect(current(page)).toHaveText(label)
      await expect(page.locator(`#${id}`)).toBeInViewport()
      await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeGreaterThanOrEqual(0)
    }
  })

  test('browser back and forward restore sections', async ({ page }) => {
    await openInvitation(page)
    await page.locator('.nav a', { hasText: 'Our Story' }).click()
    await page.locator('.nav a', { hasText: 'Details' }).click()
    await page.locator('.nav a', { hasText: 'RSVP' }).click()
    await expect(page).toHaveURL(/\/rsvp$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/details$/)
    await expect(current(page)).toHaveText('Details')
    await expect(page.locator('#details')).toBeInViewport()
    await page.goBack()
    await expect(page).toHaveURL(/\/our-story$/)
    await expect(page.locator('#our-story')).toBeInViewport()
    await page.goForward()
    await expect(page).toHaveURL(/\/details$/)
    await expect(current(page)).toHaveText('Details')
  })

  test('scrolling updates the active link and the URL', async ({ page }) => {
    await openInvitation(page)
    await page.evaluate(() => document.getElementById('details')!.scrollIntoView({ behavior: 'instant' }))
    await expect(current(page)).toHaveText('Details')
    await expect(page).toHaveURL(/\/details$/)
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(current(page)).toHaveText('RSVP')
  })

  test('keyboard navigation: tab to nav links and activate with Enter', async ({ page }) => {
    await openInvitation(page)
    const link = page.locator('.nav a', { hasText: 'Details' })
    await link.focus()
    await expect(link).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/details$/)
    await expect(page.locator('#details')).toBeInViewport()
  })

  test('navigation works with animations disabled', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.addInitScript(() => localStorage.clear())
    await page.goto('/')
    await page.locator('.seal-btn').click()
    await page.locator('.nav a', { hasText: 'RSVP' }).click()
    await expect(page).toHaveURL(/\/rsvp$/)
    await expect(page.locator('#rsvp')).toBeInViewport()
    await ctx.close()
  })

  test('mobile: nav targets are at least 44px tall and fit without overflow', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true })
    const page = await ctx.newPage()
    await openInvitation(page)
    const boxes = await page.locator('.nav a').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))
    for (const b of boxes) {
      expect(b.height).toBeGreaterThanOrEqual(44)
      expect(b.right).toBeLessThanOrEqual(320)
      expect(b.left).toBeGreaterThanOrEqual(0)
    }
    await page.locator('.nav a', { hasText: 'Details' }).tap()
    await expect(page).toHaveURL(/\/details$/)
    await ctx.close()
  })
})
