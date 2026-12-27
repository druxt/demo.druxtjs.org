const { test, expect } = require('@playwright/test')

/**
 * The generated front page. The demo list is read from Drupal at generate
 * time, so a page that renders a demo link proves the backend was up, the
 * content imported, and Druxt built against it.
 */
test.describe('the front page', () => {
  test('is generated and served', async ({ page }) => {
    const response = await page.goto('/')
    expect(response.status()).toBe(200)
    await expect(page).toHaveTitle(/DruxtJS/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('lists the demos', async ({ page }) => {
    await page.goto('/')
    const demo = page.locator('a[href*="umami"]').first()
    await expect(demo).toBeVisible()
    await expect(demo).toHaveAttribute('rel', /noopener/)
  })

  test('names a highlight once, and describes it', async ({ page }) => {
    await page.goto('/')
    const highlight = page.getByRole('link', { name: 'The thing to try' }).first()
    await expect(highlight.getByText('Shop together', { exact: true })).toHaveCount(1)
    await expect(highlight.getByText('Two people, one cart.')).toBeVisible()
    await expect(highlight.getByText('Open the demo')).toBeVisible()
  })

  test('runs an example in the page', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone opens StackBlitz in a tab')
    // The page is what is under test, so StackBlitz answers nothing.
    await page.route('https://stackblitz.com/**', (route) => route.fulfill({ body: '' }))
    await page.goto('/')
    expect(await page.evaluate('crossOriginIsolated')).toBe(true)
    await page.getByRole('button', { name: 'Drupal CMS Haven' }).click()
    await page.getByRole('link', { name: 'Run Drupal CMS Haven' }).click()
    await expect(page.locator('iframe')).toHaveAttribute('src', /druxt-example-haven.*corp=1/)
    // An editor beside a preview needs more room than the text does, and the
    // page still fits the window.
    const text = await page.locator('#examples').boundingBox()
    const pane = await page.locator('iframe').boundingBox()
    expect(pane.width).toBeGreaterThan(text.width + 200)
    expect(await page.evaluate('document.documentElement.scrollWidth <= innerWidth')).toBe(true)

    await page.getByRole('button', { name: 'Full window' }).click()
    const full = await page.getByRole('dialog', { name: 'Drupal CMS Haven' }).boundingBox()
    expect(full.width).toBeGreaterThan(pane.width)
    expect(full.height).toBeGreaterThan(pane.height)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByRole('button', { name: 'Stop' }).click()
    await expect(page.locator('iframe')).toHaveCount(0)
  })

  test('says what it is to a search engine', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle('Decoupled Drupal demos with Nuxt - DruxtJS')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Drupal demos')
    const description = await page.locator('meta[name="description"]').getAttribute('content')
    expect(description.length).toBeLessThanOrEqual(155)
  })

  test('names every demo link for what it opens', async ({ page }) => {
    await page.goto('/')
    const tiles = await page.getByRole('group').getByRole('link').allInnerTexts()
    expect(tiles.length).toBeGreaterThan(0)
    expect(new Set(tiles).size).toBe(tiles.length)
  })

  test('matches the committed baseline @visual', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expect(page).toHaveScreenshot('home.png', { fullPage: true })
  })
})
