import { expect, test, type Page } from '@playwright/test'

async function mockSupabase(page: Page) {
  const state = { admin: true, reads: 0, checks: 0, invalid: false, offline: false, deletes: [] as string[], allowDelete: false }
  const rows = Array.from({ length: 12 }, (_, i) => ({
    id: `mock-${i}`, full_name: `Party ${i + 1}`, phone: '2025550100', created_at: '2026-12-18T12:00:00Z',
    guest_count: i === 0 ? 3 : 1, attending_23_jan: i !== 11, attending_24_jan: i === 0,
    haldi_pool_party: i !== 11, sangeet_after_party: false, pheras: i === 0, reception: false,
    accommodation_required: i === 0, accommodation_guests: i === 0 ? 2 : 0,
    dietary_requirements: i === 0 ? 'No peanuts' : null, message: i === 0 ? '=SUM(1,2)\nBest wishes! ' + 'x'.repeat(320) : null,
  }))
  rows.push({ ...rows[0], id: 'test-submission', full_name: 'RSVP Integration Test - Please Ignore', phone: '2025550147' })
  await page.routeWebSocket('**/realtime/v1/**', () => {})
  await page.route('**/auth/v1/**', route => {
    if (route.request().url().includes('/logout')) return route.fulfill({ status: 204 })
    if (state.invalid) return route.fulfill({ status: 400, json: { message: 'Invalid login credentials' } })
    return route.fulfill({ json: { access_token: 'mock-access', refresh_token: 'mock-refresh', expires_in: 3600,
      token_type: 'bearer', user: { id: 'test-user', email: 'admin@example.test' } } })
  })
  await page.route('**/rest/v1/rpc/is_wedding_admin*', route => {
    state.checks++
    return route.fulfill({ json: state.admin })
  })
  await page.route('**/rest/v1/wedding_rsvps**', route => {
    if (route.request().method() === 'DELETE') {
      const id = new URL(route.request().url()).searchParams.get('id')
      state.deletes.push(id ?? '')
      const index = rows.findIndex(row => `eq.${row.id}` === id)
      if (!state.allowDelete || index < 0) return route.fulfill({ status: 406, json: { code: 'PGRST116' } })
      return route.fulfill({ json: { id: rows.splice(index, 1)[0].id } })
    }
    state.reads++
    if (state.offline) return route.fulfill({ status: 403, json: { code: '42501' } })
    const filter = new URL(route.request().url()).searchParams.get('id')
    if (filter) return route.fulfill({ json: rows.filter(row => `eq.${row.id}` === filter).map(({id}) => ({id})) })
    const start = Number(new URL(route.request().url()).searchParams.get('offset'))
    // Simulate a server-side row limit smaller than the requested range.
    const batch = rows.slice(start, start + 7)
    return route.fulfill({ json: batch, headers: { 'Content-Range': `${start}-${start + batch.length - 1}/${rows.length}`,
      'Access-Control-Expose-Headers': 'Content-Range' } })
  })
  return state
}

async function login(page: Page) {
  await page.getByLabel('Email address').fill('admin@example.test')
  await page.getByLabel('Password').fill(crypto.randomUUID())
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('response deletion requires confirmation and updates totals only after a verified delete', async ({ page }) => {
  const state = await mockSupabase(page)
  await page.goto('/admin/login')
  await login(page)
  await expect(page.locator('tbody .both-days')).toHaveText('Both days')
  await page.getByRole('button', { name: 'Party 1', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('.both-days')).toHaveText('Both days')
  await dialog.getByText('Delete response').click()
  await dialog.getByText('Cancel').click()
  expect(state.deletes).toEqual([])
  await dialog.getByText('Delete response').click()
  await dialog.getByText('Delete permanently').click()
  await expect(dialog.getByRole('alert')).toContainText('DELETE policy')
  await expect(page.locator('.metrics strong')).toHaveText(['12', '13', '2', '1'])
  state.allowDelete = true
  await dialog.getByText('Delete permanently').click()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('.metrics strong')).toHaveText(['11', '10', '0', '0'])
  await expect(page.getByRole('button', { name: 'Party 1', exact: true })).toHaveCount(0)
  expect(state.deletes).toEqual(['eq.mock-0', 'eq.mock-0'])
})

test('anonymous, invalid and non-admin sessions never query responses', async ({ page }) => {
  const state = await mockSupabase(page)
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/login$/)
  state.invalid = true
  await login(page)
  await expect(page.getByRole('alert')).toContainText('Could not sign in')
  state.invalid = false
  state.admin = false
  await login(page)
  await expect(page.getByRole('alert')).toContainText('Administrator access')
  expect(state.reads).toBe(0)
  expect(state.checks).toBe(1)
})

test('authorized dashboard totals, details, filters, export, session recovery and logout', async ({ page }) => {
  const state = await mockSupabase(page)
  await page.goto('/admin/login')
  await login(page)
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.locator('.metrics strong')).toHaveText(['12', '13', '2', '1'])
  await expect(page.locator('.event b')).toHaveText(['13', '0', '3', '0'])
  await page.getByLabel('Next page').click()
  await expect(page.getByRole('button', { name: 'Party 12' })).toBeVisible()
  await expect(page.getByText('RSVP Integration Test - Please Ignore')).toHaveCount(0)
  await page.getByLabel('Requests and notes').selectOption('stay')
  await page.getByLabel('Event', { exact: true }).selectOption('pheras')
  await page.getByRole('searchbox').fill('peanuts')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.getByRole('button', { name: 'Party 1' }).click()
  await expect(page.getByRole('dialog')).toContainText('No peanuts')
  await expect(page.getByRole('dialog').locator('blockquote')).toContainText('Best wishes!')
  await page.keyboard.press('Escape')
  const download = page.waitForEvent('download')
  await page.getByText('Export PDF').click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^wedding-rsvps-.*\.pdf$/)
  const pdf = Buffer.concat(await (await file.createReadStream()).toArray())
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  await page.reload()
  await expect(page.locator('tbody tr')).toHaveCount(10)
  expect(state.checks).toBeGreaterThanOrEqual(2)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/admin\/login$/)
  await page.goto('/admin')
  await expect(page.getByLabel('Password')).toBeVisible()
})

test('mobile layout and loss of table access', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  const state = await mockSupabase(page)
  await page.goto('/admin/login')
  await login(page)
  await expect(page.locator('tbody tr')).toHaveCount(10)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.getByRole('button', { name: 'Filters' }).click()
  await page.getByLabel('Event', { exact: true }).selectOption('sangeet_after_party')
  await expect(page.getByText('No responses match your filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Reset' }).click()
  await page.getByRole('button', { name: /Messages/ }).click()
  await expect(page.locator('blockquote')).toHaveText('=SUM(1,2)\nBest wishes! ' + 'x'.repeat(320))
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.getByRole('button', { name: 'Party 1', exact: true }).click()
  const detail = page.getByRole('dialog')
  await expect(detail.getByText('Best wishes!', { exact: false })).toBeVisible()
  await detail.getByText('No peanuts').scrollIntoViewIfNeeded()
  await expect(detail.getByText('No peanuts')).toBeInViewport()
  await expect(detail.getByLabel('Close details')).toBeInViewport()
  expect(await detail.locator('.detail-body').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await detail.getByLabel('Close details').click()
  state.offline = true
  await page.getByRole('button', { name: /Updated/ }).click()
  await expect(page.getByRole('alert')).toContainText('Administrator access')
  await expect(page.locator('tbody')).toHaveCount(0)
})
