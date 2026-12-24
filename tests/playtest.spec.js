import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function ready(page) {
  await page.getByRole('button', { name: 'I’m ready' }).click()
}

async function buildSide(page, leaders, units) {
  for (const name of leaders) await page.getByRole('button', { name: new RegExp(name) }).click()
  for (const [name, count] of units) {
    const card = page.locator('.roster-card').filter({ hasText: name })
    for (let i = 0; i < count; i++) await card.getByRole('button', { name: '+' }).click()
  }
  await page.getByRole('button', { name: 'Review army' }).click()
  await page.getByRole('button', { name: 'Lock army' }).click()
}

test.use({ reducedMotion: 'no-preference' })

test('in-page choices do not slide, and playtest removals stay gone', async ({ page }) => {
  test.setTimeout(60000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#battle')
  await expect(page.getByRole('link', { name: /Back to top/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'New battle' }).click()
  await expect(page.getByRole('heading', { name: 'Year and sides' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('button', { name: 'I’m ready' })).toBeVisible()
  await ready(page)
  await expect(page.getByRole('heading', { name: 'Build the army' })).toBeVisible()

  await page.getByRole('button', { name: /Napoleon Bonaparte/ }).click()
  await expect(page.locator('#battle-root')).not.toHaveAttribute('data-sliding', 'true')
  await expect(page.locator('.slide-in, .slide-out')).toHaveCount(0)
  await page.getByRole('button', { name: /Michel Ney/ }).click()
  const line = page.locator('.roster-card').filter({ hasText: 'Line Infantry' })
  await line.getByRole('button', { name: '+' }).click()
  await line.getByRole('button', { name: '+' }).click()
  await page.getByRole('radio', { name: 'Marched' }).click()
  await expect(page.locator('.slide-in, .slide-out')).toHaveCount(0)

  const cards = page.locator('.roster-card')
  const first = await cards.nth(0).boundingBox()
  const second = await cards.nth(1).boundingBox()
  expect(second.y).toBeGreaterThan(first.y + first.height + 4)

  await page.getByRole('button', { name: 'Review army' }).click()
  await page.getByRole('button', { name: 'Lock army' }).click()
  await ready(page)
  await buildSide(page, ['Duke of Wellington', 'Thomas Picton'], [['Line Infantry', 2]])

  await expect(page.getByText('Pass the phone')).toBeVisible()
  const kicker = page.locator('.pass-screen .kicker')
  await expect(kicker).toHaveCSS('justify-content', 'center')
  await expect(kicker).toHaveCSS('text-align', 'center')

  const passAxe = await new AxeBuilder({ page }).analyze()
  expect(passAxe.violations).toEqual([])

  await ready(page)
  await expect(page.getByRole('heading', { name: 'Secret entrances' })).toBeVisible()
  for (let i = 0, n = await page.locator('.entrance-row').count(); i < n; i++) {
    const choice = page.locator('.entrance-row').nth(i).getByRole('radio', { name: '1', exact: true })
    await choice.click()
    await expect(choice).toHaveAttribute('aria-checked', 'true')
    await expect(page.locator('.slide-in, .slide-out')).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'Lock entrances' }).click()
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()
  await ready(page)
  await expect(page.getByRole('heading', { name: 'Secret entrances' })).toBeVisible()
  for (let i = 0, n = await page.locator('.entrance-row').count(); i < n; i++) {
    const choice = page.locator('.entrance-row').nth(i).getByRole('radio', { name: '2', exact: true })
    await choice.click()
    await expect(choice).toHaveAttribute('aria-checked', 'true')
  }
  await page.getByRole('button', { name: 'Lock entrances' }).click()
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()

  await ready(page)
  await expect(page.getByRole('button', { name: 'Complete entry' })).toBeVisible()
  await expect(page.getByText(/Can move \d+ inches/)).toBeVisible()
  await expect(page.getByRole('button', { name: /obstructed/i })).toHaveCount(0)
  await expect(page.getByText(/enter with a march move/i)).toHaveCount(0)
  await page.getByRole('button', { name: '+1' }).click()
  await expect(page.locator('.slide-in, .slide-out')).toHaveCount(0)
  await page.getByRole('button', { name: 'Complete entry' }).click()
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible()
  await expect(page.getByText(/entered at entrance/i)).toHaveCount(0)
  await page.getByRole('button', { name: 'Done' }).click()

  for (let i = 0; i < 5; i++) {
    await ready(page)
    const enter = page.getByRole('button', { name: 'Complete entry' })
    const begin = page.getByRole('button', { name: 'Begin activation' })
    await expect(enter.or(begin).first()).toBeVisible()
    if (await begin.count()) break
    await enter.click()
    await expect(page.getByRole('button', { name: 'Done' })).toBeVisible()
    await page.getByRole('button', { name: 'Done' }).click()
  }

  if (await page.getByRole('button', { name: 'I’m ready' }).count()) await ready(page)
  await expect(page.getByRole('button', { name: 'Pause' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Begin activation' })).toBeVisible()
  await expect(page.getByText(/Resolve routing before any order/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Begin activation' }).click()
  await expect(page.getByRole('button', { name: /Supply/ })).toHaveCount(0)
  const activationAxe = await new AxeBuilder({ page }).analyze()
  expect(activationAxe.violations).toEqual([])
})
