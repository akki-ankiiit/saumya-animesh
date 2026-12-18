import { expect, test } from '@playwright/test'

test.describe('rsvp', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/rsvp')
    await expect(page.locator('#rsvp-name')).toBeVisible()
  })

  test('shows accessible validation errors and focuses the first invalid field', async ({ page }) => {
    await page.getByRole('button', { name: 'Send reply' }).click()
    await expect(page.locator('#rsvp-summary')).toBeVisible()
    await expect(page.locator('#rsvp-summary')).toHaveAttribute('role', 'alert')
    await expect(page.locator('#rsvp-name')).toHaveAttribute('aria-invalid', 'true')
    await expect(page.locator('#rsvp-name')).toHaveAttribute('aria-describedby', /rsvp-name-error/)
    await expect(page.locator('#rsvp-name-error')).toContainText('full name')
    await expect(page.locator('#rsvp-attending-error')).toBeVisible()
    await expect(page.locator('#rsvp-name')).toBeFocused()
  })

  test('conditional guest and dietary fields appear only when relevant', async ({ page }) => {
    await expect(page.locator('#rsvp-dietary')).toHaveCount(0)
    await expect(page.locator('#rsvp-plusOneName')).toHaveCount(0)
    await page.getByLabel('Joyfully accepts').check()
    await expect(page.locator('#rsvp-dietary')).toBeVisible()
    await expect(page.locator('#rsvp-plusOneName')).toHaveCount(0)
    await page.getByLabel('I will bring a guest').check()
    await expect(page.locator('#rsvp-plusOneName')).toBeVisible()
    await page.getByLabel('Regretfully declines').check()
    await expect(page.locator('#rsvp-dietary')).toHaveCount(0)
    await expect(page.locator('#rsvp-plusOneName')).toHaveCount(0)
  })

  test('requires the guest name when a plus one is selected', async ({ page }) => {
    await page.fill('#rsvp-name', 'Sample Guest')
    await page.getByLabel('Joyfully accepts').check()
    await page.getByLabel('I will bring a guest').check()
    await page.getByRole('button', { name: 'Send reply' }).click()
    await expect(page.locator('#rsvp-plusOneName-error')).toBeVisible()
    await expect(page.locator('#rsvp-plusOneName')).toBeFocused()
    await page.fill('#rsvp-plusOneName', 'Plus One')
    await page.getByRole('button', { name: 'Send reply' }).click()
    await expect(page.locator('.confirm')).toBeVisible()
  })

  test('limits the message length', async ({ page }) => {
    await page.fill('#rsvp-name', 'Sample Guest')
    await page.getByLabel('Regretfully declines').check()
    await page.fill('#rsvp-message', 'x'.repeat(501))
    await page.getByRole('button', { name: 'Send reply' }).click()
    await expect(page.locator('#rsvp-message-error')).toContainText('500')
  })

  test('development mode never claims delivery', async ({ page }) => {
    await expect(page.getByTestId('dev-note')).toContainText('not delivered')
    const requests: string[] = []
    page.on('request', (r) => r.method() === 'POST' && requests.push(r.url()))
    await page.fill('#rsvp-name', 'Sample Guest')
    await page.getByLabel('Joyfully accepts').check()
    await page.fill('#rsvp-dietary', 'Vegetarian')
    await page.fill('#rsvp-message', 'See you there')
    await page.getByRole('button', { name: 'Send reply' }).click()
    const confirm = page.locator('.confirm')
    await expect(confirm).toHaveAttribute('data-result', 'dev-only')
    await expect(confirm).toContainText('not delivered')
    await expect(confirm).not.toContainText('Thank you')
    await expect(confirm).toBeFocused()
    expect(requests).toEqual([])
    const log = await page.evaluate(() => JSON.parse(localStorage.getItem('wedding:rsvp-dev-log') ?? '[]'))
    expect(log).toHaveLength(1)
    expect(log[0]).toMatchObject({ name: 'Sample Guest', attending: true, dietary: 'Vegetarian' })
    await page.getByRole('button', { name: 'Change my reply' }).click()
    await expect(page.locator('#rsvp-name')).toHaveValue('Sample Guest')
  })

  test('FAQ items expand and collapse', async ({ page }) => {
    const first = page.locator('.faq__item').first()
    await first.locator('summary').click()
    await expect(first).toHaveAttribute('open', '')
    await first.locator('summary').click()
    await expect(first).not.toHaveAttribute('open', '')
  })

  test('form is usable at 320px (inputs are 16px+, targets 44px+)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    const size = await page.locator('#rsvp-name').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
    expect(size).toBeGreaterThanOrEqual(16)
    await page.getByLabel('Joyfully accepts').check()
    for (const sel of ['.choice__opt', '.check', '.btn']) {
      const h = await page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().height)
      expect(h).toBeGreaterThanOrEqual(44)
    }
  })
})
