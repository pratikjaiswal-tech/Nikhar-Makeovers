import { expect, test } from '@playwright/test'

test('studio home is reachable, with no public link to administration', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main')).toBeVisible()
  await expect(page.locator('a[href^="/admin"]')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /whatsapp/i }).first()).toBeVisible()
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
  expect(overflows).toBe(false)
})

for (const route of ['/admin', '/admin/photos/new', '/admin/display-order']) {
  test(`private route ${route} requires sign-in, including on refresh`, async ({ page }) => {
    await page.goto(route)
    await expect(page.locator('input[type="password"]')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('input[type="file"]')).toHaveCount(0)
  })
}

test('login supports password visibility and password recovery navigation', async ({ page }) => {
  await page.goto('/admin/login')
  await page.getByRole('button', { name: /show password/i }).click()
  await expect(page.locator('input[type="password"]')).toHaveCount(0)
  await page.getByRole('button', { name: /hide password/i }).click()
  await expect(page.locator('input[type="password"]')).toBeVisible()
  await page.getByRole('link', { name: /forgot password/i }).click()
  await expect(page).toHaveURL(/\/admin\/forgot-password$/)
  await expect(page.locator('input[type="email"]')).toBeVisible()
})
