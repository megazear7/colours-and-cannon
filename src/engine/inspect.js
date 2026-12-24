/** Developer-only projection. Never pass this object to a player renderer. */

import { displayPercent } from './numbers.js'
import { armyById } from './roster.js'
import { MODEL, actionMinutes, meleePower, moveAllowance, routChance, shootingPower, willingness } from './model.js'

export function inspect(state) {
  if (!state) return null
  return {
    battleId: state.battleId,
    name: state.name,
    schema: state.schema,
    rulesVersion: state.rulesVersion,
    rosterVersion: state.rosterVersion,
    modelVersion: state.modelVersion,
    seed: state.seed,
    rngState: state.rngState,
    revision: state.revision,
    minute: state.minute,
    phase: state.phase,
    viewer: state.viewer,
    passTo: state.passTo,
    winner: state.winner,
    endReason: state.endReason,
    prompt: state.prompt,
    nextPrompt: state.nextPrompt || null,
    pending: state.pending || null,
    lastRoll: state.lastRoll || null,
    receipts: Object.keys(state.receipts || {}).length,
    createdAt: state.createdAt,
    updatedAt: state.updatedAt,
    events: state.events || [],
    history: state.history || [],
    strategize: state.strategize,
    clock: clockMath(state),
    armies: {
      blue: inspectArmy(state, state.armies.blue),
      red: inspectArmy(state, state.armies.red),
    },
  }
}

function clockMath(state) {
  const actorId = state.prompt?.actor || state.pending?.actor
  const actor = findActor(state, actorId)
  if (!actor) return { minute: state.minute, nextMinute: null }
  const action = state.pending?.action || state.prompt?.action
  const distance = state.pending?.facts?.distanceInches
  return {
    minute: state.minute,
    actor: actor.id,
    nextMinute: actor.nextMinute,
    action: action || null,
    distance: distance ?? null,
    actionMinutes: action ? actionMinutes(action, distance, actor.kind === 'unit' ? actor : { training: 0.7, energy: 1 }) : null,
  }
}

function inspectArmy(state, army) {
  const profile = armyById(army.armyId)
  return {
    side: army.side,
    armyId: army.armyId,
    armyName: profile?.name || army.armyId,
    hundredths: army.hundredths,
    reserves: army.reserves,
    startingUnits: army.startingUnits,
    conditions: army.conditions,
    units: army.units.map(unit => inspectUnit(state, unit)),
    leaders: army.leaders.map(inspectLeader),
  }
}

function inspectUnit(state, unit) {
  const allowances = {
    marchMove: moveAllowance(unit, 'marchMove'),
    standardMove: moveAllowance(unit, 'standardMove'),
    fastMove: moveAllowance(unit, 'fastMove'),
    charge: moveAllowance(unit, 'charge'),
  }
  return {
    ...unit,
    percents: {
      bravery: displayPercent(unit.bravery),
      training: displayPercent(unit.training),
      intensity: displayPercent(unit.intensity),
      ranged: displayPercent(unit.ranged),
      melee: displayPercent(unit.melee),
      morale: displayPercent(unit.morale),
      energy: displayPercent(unit.energy),
      casualties: displayPercent(unit.casualties),
    },
    allowances,
    allowanceBreakdown: {
      typeBase: MODEL.typeBaseInches[unit.type] || MODEL.typeBaseInches.foot,
      marchPace: MODEL.actionPace.marchMove,
      trainingFactor: Number((0.82 + 0.36 * unit.training).toFixed(3)),
      energyFactor: Number((0.45 + 0.55 * unit.energy).toFixed(3)),
      casualtyFactor: Number((1 - 0.25 * unit.casualties).toFixed(3)),
    },
    shootingPower: shootingPower(unit),
    meleePower: meleePower(unit),
    willingness: willingness(unit, { suggested: allowances.standardMove }),
    routChance: routChance(unit),
    marchWait: MODEL.marchWaitMinutes(unit.training),
    marchReady: unit.lastFiredUpon == null || state.minute - unit.lastFiredUpon >= MODEL.marchWaitMinutes(unit.training),
  }
}

function inspectLeader(leader) {
  return {
    ...leader,
    percents: {
      leadership: displayPercent(leader.leadership),
      strategy: displayPercent(leader.strategy),
      courage: displayPercent(leader.courage),
    },
  }
}

function findActor(state, id) {
  if (!id || !state.armies) return null
  for (const side of ['blue', 'red']) {
    const unit = state.armies[side].units.find(item => item.id === id)
    if (unit) return unit
    const leader = state.armies[side].leaders.find(item => item.id === id)
    if (leader) return leader
  }
  return null
}
