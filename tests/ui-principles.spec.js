import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'

test('design rules: no left accent borders, one dialog, full-row targets', async ({ page }) => {
  const css = readFileSync('src/style.css', 'utf8')
  expect(css).not.toMatch(/border-left:\s*[^;]*solid/)
  expect(css).not.toMatch(/\.type-pill/)
  expect(css).toMatch(/\.skeleton-row/)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await page.getByRole('button', { name: 'Bookmarks' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(page.getByRole('dialog', { name: 'Bookmarks' })).toBeVisible()

  await page.goto('/#battle')
  await page.getByRole('button', { name: 'New battle' }).click()
  await expect(page.getByRole('heading', { name: 'Year and sides' })).toBeVisible()
  const army = page.getByRole('radio', { name: 'France' }).first()
  const box = await army.boundingBox()
  expect(box.width).toBeGreaterThanOrEqual(24)
  expect(box.height).toBeGreaterThanOrEqual(24)
  await army.click()

  const axe = await new AxeBuilder({ page }).analyze()
  expect(axe.violations).toEqual([])

  await page.goto('about:blank')
  await page.goto('/#battle')
  await page.getByRole('heading', { name: 'Start a battle' }).waitFor()
  const cls = await page.evaluate(() => new Promise(resolve => {
    let total = 0
    const observer = new PerformanceObserver(list => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) total += entry.value
    })
    observer.observe({ type: 'layout-shift', buffered: true })
    setTimeout(() => { observer.disconnect(); resolve(total) }, 800)
  }))
  expect(cls).toBeLessThan(0.1)
})

test('saved battle row is the resume target', async ({ page }) => {
  await page.goto('/#battle')
  await page.getByRole('button', { name: 'New battle' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'I’m ready' }).click()
  await page.getByRole('button', { name: /Napoleon Bonaparte/ }).click()
  await page.getByRole('button', { name: /Michel Ney/ }).click()
  const line = page.locator('.roster-card').filter({ hasText: 'Line Infantry' })
  await line.getByRole('button', { name: '+' }).click()
  await line.getByRole('button', { name: '+' }).click()
  await page.getByRole('button', { name: 'Review army' }).click()
  await page.getByRole('button', { name: 'Lock army' }).click()
  await page.getByRole('button', { name: 'I’m ready' }).click()
  await page.getByRole('button', { name: /Duke of Wellington/ }).click()
  await page.getByRole('button', { name: /Thomas Picton/ }).click()
  const british = page.locator('.roster-card').filter({ hasText: 'Line Infantry' })
  await british.getByRole('button', { name: '+' }).click()
  await british.getByRole('button', { name: '+' }).click()
  await page.getByRole('button', { name: 'Review army' }).click()
  await page.getByRole('button', { name: 'Lock army' }).click()

  await page.goto('/#battles')
  const row = page.locator('.saved-battle .list-row-main').first()
  const box = await row.boundingBox()
  expect(box.height).toBeGreaterThanOrEqual(24)
  await row.click()
  await expect(page.getByRole('button', { name: 'I’m ready' })).toBeVisible()
})
