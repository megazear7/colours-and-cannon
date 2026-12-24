import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ARMIES, LEADERS, UNITS, YEARS, armiesForYear, displayTen, leadersFor,
  migrateSession, resolveSideColors, unitsFor,
} from '../../src/engine/index.js'
import { contrastRatio, STATUS_COLORS, armyPalette } from '../../src/engine/colors.js'
import { inspect } from '../../src/engine/inspect.js'
import { sampleBattle } from './helpers.js'

test('every listed year has at least two armies, units and two leaders', () => {
  for (const year of YEARS) {
    const armies = armiesForYear(year)
    assert.ok(armies.length >= 2, String(year))
    for (const army of armies) {
      assert.ok(unitsFor(army.id, year).length >= 4, army.id + year)
      assert.ok(leadersFor(army.id, year).length >= 2, army.id + ' leaders ' + year)
    }
  }
})

test('roster ids are unique and stats stay on the 0–1 scale', () => {
  const ids = [...ARMIES, ...UNITS, ...LEADERS].map(item => item.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const unit of UNITS) {
    for (const key of ['bravery', 'training', 'intensity', 'ranged', 'melee']) {
      assert.ok(unit[key] >= 0 && unit[key] <= 1, unit.id + key)
    }
    assert.ok(unit.costHundredths > 0)
  }
  for (const leader of LEADERS) {
    for (const key of ['leadership', 'strategy', 'courage']) {
      assert.ok(leader[key] >= 0 && leader[key] <= 1, leader.id + key)
    }
  }
})

test('army colours stay distinct from status red and keep contrast', () => {
  for (const army of ARMIES) {
    const palette = armyPalette(army.id)
    assert.notEqual(palette.primary.toLowerCase(), STATUS_COLORS.red)
    assert.ok(contrastRatio(palette.primary, palette.ink) >= 4.5, army.id)
  }
  const clash = resolveSideColors('portugal', 'russia')
  assert.ok(clash.blue.color)
  assert.ok(clash.red.color)
})

test('displayTen maps the stored scale onto 1–10', () => {
  assert.equal(displayTen(0), 1)
  assert.equal(displayTen(1), 10)
  assert.equal(displayTen(0.62), 7)
})

test('schema 1 saves migrate entrance letters and unknown cover', () => {
  const migrated = migrateSession({
    schema: 1,
    year: 1815,
    armies: {
      blue: { armyId: 'france', units: [{ entrance: 'A', cover: 'unknown' }] },
      red: { armyId: 'britain', units: [{ entrance: 'D', cover: 'light' }] },
    },
  })
  assert.equal(migrated.schema, 3)
  assert.equal(migrated.armies.blue.units[0].entrance, '1')
  assert.equal(migrated.armies.blue.units[0].cover, 'none')
  assert.equal(migrated.armies.red.units[0].entrance, '4')
})

test('developer inspect includes the seed and hidden roll fields the player view omits', () => {
  const session = sampleBattle(99)
  const data = inspect(session)
  assert.equal(data.seed, 99)
  assert.equal(data.schema, 3)
  assert.equal(data.modelVersion, 'playable-3')
  assert.ok(data.armies.blue.units[0].morale <= 1)
  assert.ok(data.armies.blue.units[0].allowances.marchMove >= 2)
  assert.ok(data.armies.blue.units[0].allowanceBreakdown.typeBase > 0)
  assert.ok('events' in data)
  assert.ok('clock' in data)
})
