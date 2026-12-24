import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function ready(page) {
  await page.getByRole('button', { name: 'I’m ready' }).click()
}

test('battles page can resume, rename and delete a saved battle', async ({ page }) => {
  await page.goto('/#battle')
  await page.getByRole('button', { name: 'New battle' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await ready(page)
  await page.getByRole('button', { name: /Napoleon Bonaparte/ }).click()
  await page.getByRole('button', { name: /Michel Ney/ }).click()
  const line = page.locator('.roster-card').filter({ hasText: 'Line Infantry' })
  await line.getByRole('button', { name: '+' }).click()
  await line.getByRole('button', { name: '+' }).click()
  await page.getByRole('button', { name: 'Review army' }).click()
  await page.getByRole('button', { name: 'Lock army' }).click()
  await ready(page)
  await page.getByRole('button', { name: /Duke of Wellington/ }).click()
  await page.getByRole('button', { name: /Thomas Picton/ }).click()
  const british = page.locator('.roster-card').filter({ hasText: 'Line Infantry' })
  await british.getByRole('button', { name: '+' }).click()
  await british.getByRole('button', { name: '+' }).click()
  await page.getByRole('button', { name: 'Review army' }).click()
  await page.getByRole('button', { name: 'Lock army' }).click()

  await page.goto('/#battles')
  await expect(page.getByRole('heading', { name: 'Your battles' })).toBeVisible()
  await expect(page.getByText(/h \d+ min/)).toBeVisible()
  await page.getByRole('button', { name: 'Rename' }).click()
  await page.locator('[data-rename-field]').fill('Ridge rehearsal')
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(page.getByText('Ridge rehearsal')).toBeVisible()
  await page.getByRole('button', { name: /Ridge rehearsal/ }).click()
  await expect(page.getByRole('button', { name: 'I’m ready' })).toBeVisible()
  await page.goto('/#battles')
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('button', { name: 'Delete battle' }).click()
  await expect(page.getByText('No saved battles yet.')).toBeVisible()
})

test('year and army choices use toggle buttons', async ({ page }) => {
  await page.goto('/#battle')
  await page.getByRole('button', { name: 'New battle' }).click()
  await expect(page.getByRole('radio', { name: '1815' })).toBeVisible()
  await page.getByRole('radio', { name: '1809' }).click()
  await expect(page.getByRole('radio', { name: 'Austria' }).first()).toBeVisible()
  await expect(page.locator('input[type="radio"]')).toHaveCount(0)
})

test('player pages have no axe violations and limited layout shift', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const home = await new AxeBuilder({ page }).analyze()
  expect(home.violations).toEqual([])

  const cls = await page.evaluate(() => new Promise(resolve => {
    let total = 0
    const observer = new PerformanceObserver(list => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) total += entry.value
    })
    observer.observe({ type: 'layout-shift', buffered: true })
    setTimeout(() => { observer.disconnect(); resolve(total) }, 800)
  }))
  expect(cls).toBeLessThan(0.1)

  await page.goto('/#battle')
  await expect(page.getByRole('heading', { name: 'Start a battle' })).toBeVisible()
  const battle = await new AxeBuilder({ page }).analyze()
  expect(battle.violations).toEqual([])
})
