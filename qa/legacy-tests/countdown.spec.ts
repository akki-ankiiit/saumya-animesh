import { expect, test } from '@playwright/test'

// wedding.date: 2027-10-09T16:00 America/New_York (EDT, UTC-4) => 2027-10-09T20:00:00Z
const nums = async (page: import('@playwright/test').Page) => ({
  days: await page.locator('[data-unit="days"]').innerText(),
  hours: await page.locator('[data-unit="hours"]').innerText(),
  minutes: await page.locator('[data-unit="minutes"]').innerText(),
  seconds: await page.locator('[data-unit="seconds"]').innerText(),
})

test.describe('countdown', () => {
  test('is computed from the configured date and timezone', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-10-06T17:58:30Z'))
    await page.goto('/our-story')
    expect(await nums(page)).toEqual({ days: '3', hours: '02', minutes: '01', seconds: '30' })
  })

  test('ticks every second', async ({ page, browserName }) => {
    await page.clock.install({ time: new Date('2027-10-06T17:58:30Z') })
    await page.goto('/our-story')
    await page.clock.pauseAt(new Date('2027-10-06T17:58:40Z'))
    const before = Number((await nums(page)).seconds)
    await page.clock.runFor(5000)
    const after = Number((await nums(page)).seconds)
    const diff = (before - after + 60) % 60
    // WebKit's fake clock also advances in real time between calls, so only a lower bound is stable there
    if (browserName === 'webkit') expect(diff).toBeGreaterThanOrEqual(5)
    else expect(diff).toBe(5)
  })

  test('is DST-correct: a date before the clocks change uses the right offset', async ({ page }) => {
    // 2027-10-09T20:00Z minus exactly 1 hour
    await page.clock.setFixedTime(new Date('2027-10-09T19:00:00Z'))
    await page.goto('/our-story')
    expect(await nums(page)).toEqual({ days: '0', hours: '01', minutes: '00', seconds: '00' })
  })

  test('shows the finished message after the ceremony starts', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-10-09T20:00:01Z'))
    await page.goto('/our-story')
    await expect(page.locator('.countdown__done')).toHaveText('Today is the day')
    await expect(page.locator('[data-unit="days"]')).toHaveCount(0)
  })
})
