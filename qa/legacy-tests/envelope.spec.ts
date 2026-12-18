import { expect, test } from '@playwright/test'
import { openInvitation } from './helpers'

test.describe('envelope', () => {
  test('starts closed, locked, with navigation unavailable', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.seal-btn')).toBeVisible()
    await expect(page.locator('.paper__script')).toBeVisible()
    await expect(page.locator('.nav')).toBeHidden()
    await expect(page.locator('html')).toHaveClass(/is-locked/)
    await expect(page.locator('.below')).toHaveAttribute('inert', '')
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden')
  })

  test('opens through every phase and unlocks the page', async ({ page }) => {
    await page.goto('/')
    await page.locator('.seal-btn').click()
    await expect(page.locator('#home')).toHaveAttribute('data-phase', 'opening')
    await expect(page.locator('#home')).toHaveAttribute('data-seal-swap', '1', { timeout: 6000 })
    await expect(page.locator('.env__flap.is-behind')).toHaveCount(1, { timeout: 6000 })
    await expect(page.locator('#home')).toHaveAttribute('data-phase', 'open', { timeout: 12_000 })
    await expect(page.locator('.nav')).toBeVisible()
    await expect(page.locator('html')).not.toHaveClass(/is-locked/)
    await expect(page.locator('.stage__names')).toBeFocused()
    const card = await page.locator('.env__card').evaluate((el) => getComputedStyle(el).transform)
    expect(card).not.toBe('none')
    expect(await page.evaluate(() => sessionStorage.getItem('wedding:opened'))).toBe('1')
  })

  test('repeated clicks and taps do not break or replay the sequence', async ({ page }) => {
    await page.goto('/')
    const seal = page.locator('.seal-btn')
    await seal.click()
    for (let i = 0; i < 6; i++) await page.locator('.paper').dispatchEvent('click')
    for (let i = 0; i < 4; i++) await seal.dispatchEvent('click').catch(() => undefined)
    await expect(page.locator('#home')).toHaveAttribute('data-phase', 'open', { timeout: 12_000 })
    await expect(page.locator('.env__card')).toHaveCount(1)
    const flap = await page.locator('.env__flap').evaluate((el) => (el as HTMLElement).style.transform)
    expect(flap).toContain('rotateX(180deg)')
  })

  test('keyboard: Enter on the focused seal opens it', async ({ page, browserName }) => {
    await page.goto('/')
    if (browserName === 'webkit') {
      // Safari does not Tab to buttons unless "Press Tab to highlight each item" is enabled
      await page.locator('.seal-btn').focus()
    } else {
      await page.keyboard.press('Tab') // skip link
      await page.keyboard.press('Tab')
    }
    await expect(page.locator('.seal-btn')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#home')).toHaveAttribute('data-phase', 'open', { timeout: 12_000 })
  })

  test('keyboard: Space also opens it', async ({ page }) => {
    await page.goto('/')
    await page.locator('.seal-btn').focus()
    await page.keyboard.press('Space')
    await expect(page.locator('#home')).toHaveAttribute('data-phase', 'open', { timeout: 12_000 })
  })

  test('is not replayed after opening (reload and internal navigation)', async ({ page }) => {
    await openInvitation(page)
    await page.locator('.nav a', { hasText: 'Details' }).click()
    await page.locator('.nav a', { hasText: 'Home' }).click()
    await expect(page.locator('.paper')).toBeHidden()
    await expect(page.locator('.env-wrap')).toHaveCSS('opacity', '1')
    await page.reload()
    await expect(page.locator('#home')).toHaveAttribute('data-phase', 'open')
    await expect(page.locator('.seal-float')).toBeHidden()
    await expect(page.locator('.nav')).toBeVisible()
  })

  test('reduced motion opens immediately without the animated sequence', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.goto('/')
    await page.locator('.seal-btn').click()
    await expect(page.locator('#home')).toHaveAttribute('data-phase', 'open', { timeout: 1500 })
    await expect(page.locator('.nav')).toBeVisible()
    await expect(page.locator('.env__flap')).toHaveCSS('transform', /matrix3d|matrix/)
    await ctx.close()
  })

  test('mobile touch: tapping the seal opens the envelope', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const page = await ctx.newPage()
    await page.goto('/')
    await expect(page.locator('.hint--touch')).toBeVisible()
    await page.locator('.seal-btn').tap()
    await expect(page.locator('#home')).toHaveAttribute('data-phase', 'open', { timeout: 12_000 })
    await ctx.close()
  })

  test('captures the opened state', async ({ page }) => {
    await openInvitation(page)
    await expect(page.locator('.stage__copy')).toHaveCSS('opacity', '1')
    await page.screenshot({ path: 'qa/screenshots/opened-desktop.png' })
  })
})
