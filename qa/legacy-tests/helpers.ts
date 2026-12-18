import { expect, type Page } from '@playwright/test'

export const VIEWPORTS = [
  { name: 'desktop-1920', width: 1920, height: 1080 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1280', width: 1280, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'small-320', width: 320, height: 568 },
] as const

export const ROUTES = ['/', '/our-story', '/details', '/rsvp'] as const

export async function openInvitation(page: Page, path = '/') {
  await page.goto(path)
  await page.locator('.seal-btn').click()
  await expect(page.locator('#home')).toHaveAttribute('data-phase', 'open', { timeout: 12_000 })
}

/** Scrolls the whole page in steps so every scroll-triggered reveal and lazy image fires. */
export async function scrollThrough(page: Page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight)
  const vh = await page.evaluate(() => window.innerHeight)
  for (let y = 0; y < h; y += Math.floor(vh * 0.6)) {
    await page.evaluate((top) => window.scrollTo(0, top), y)
    await page.waitForTimeout(110)
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(1600)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForLoadState('networkidle')
}
