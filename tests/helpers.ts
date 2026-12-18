import { expect, type Page } from '@playwright/test'
export const VIEWPORTS = [
  { name: 'desktop-1920', width: 1920, height: 1080 }, { name: 'desktop-1440', width: 1440, height: 900 }, { name: 'laptop-1280', width: 1280, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 }, { name: 'mobile-390', width: 390, height: 844 }, { name: 'small-320', width: 320, height: 568 },
] as const
export const ROUTES = ['/', '/our-story', '/details', '/rsvp'] as const
export const seal = (page: Page) => page.getByRole('link', { name: 'Open the invitation' })
export const navLink = (page: Page, name: string) => page.locator('header.topbar a', { hasText: name }).or(page.locator(`header.topbar a[aria-label="${name}"]`)).first()
export async function openInvitation(page: Page) {
  await page.goto('/'); await seal(page).click({ force: true })
  await expect(page).toHaveURL(/\/our-story$/)
}
export const settle = (page: Page) => page.waitForLoadState('networkidle').then(() => page.waitForTimeout(600))
