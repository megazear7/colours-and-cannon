import {
  ARMY_BUDGET_HUNDREDTHS, MODEL, YEARS, applyCommand, armiesForYear, armyById, armyHundredths,
  createSession, displayCost, emptyArmyDraft, leadersFor, project,
  resolveSideColors, unitsFor, validateArmy,
} from '../engine/index.js'
import { deleteBattle, listBattles, loadBattle, renameBattle, saveSession } from './session.js'
import { replaceInPlace, routBar, skeleton, slideReplace, statRing, statusCircle, toggleGroup } from '../ui/widgets.js'

const ACTION_LABEL = {
  marchMove: 'March Move', standardMove: 'Standard Move', fastMove: 'Fast Move', rest: 'Rest',
  lightFire: 'Light Fire', volleyFire: 'Volley Fire', charge: 'Charge',
  leaderMove: 'Move 18 inches', rally: 'Rally', strategize: 'Strategize',
  reinforce: 'Reinforce', lead: 'Lead a Unit', leave: 'Leave a Unit',
}

const CONDITION_LABEL = {
  wellRested: 'Well rested', marched: 'Marched', tired: 'Tired',
  minor: 'Minor', significant: 'Significant', major: 'Major',
}

export function createBattleApp({ root, notify, onExit, onDevInspect }) {
  let setup = freshSetup()
  let session = null
  let draft = {}
  let error = ''
  let submission = 0
  let battles = []
  let renameId = null
  let confirmDelete = null
  let direction = 'forward'
  let lastPageKey = ''
  let painting = Promise.resolve()
  let loading = false

  function freshSetup() {
    return {
      step: 'home',
      year: 1815,
      blueArmyId: 'france',
      redArmyId: 'britain',
      owner: 'blue',
      blue: emptyArmyDraft('blue'),
      red: emptyArmyDraft('red'),
    }
  }

  function nextId() {
    submission += 1
    return 'ui-' + Date.now() + '-' + submission
  }

  function colorsForSetup() {
    return resolveSideColors(setup.blueArmyId, setup.redArmyId)
  }

  function sideName(side) {
    const id = session?.armies?.[side]?.armyId || (side === 'blue' ? setup.blueArmyId : setup.redArmyId)
    return armyById(id)?.name || (side === 'blue' ? 'First army' : 'Second army')
  }

  async function startFromSave(saved) {
    session = saved
    setup.step = 'play'
    draft = {}
    error = ''
    await paint()
  }

  async function showHome() {
    session = null
    setup = freshSetup()
    setup.step = 'home'
    loading = true
    await paint()
    battles = await listBattles()
    loading = false
    await paint()
  }

  async function showBattles() {
    session = null
    setup.step = 'battles'
    loading = true
    await paint()
    battles = await listBattles()
    loading = false
    renameId = null
    confirmDelete = null
    await paint()
  }

  function pageKey() {
    if (session) {
      return ['play', session.prompt?.kind, session.prompt?.id, session.viewer, session.winner || ''].join(':')
    }
    return ['setup', setup.step, setup.owner].join(':')
  }

  async function paint() {
    painting = painting.then(() => paintNow(), () => paintNow())
    return painting
  }

  async function paintNow() {
    if (!root) return
    const html = viewHtml()
    const key = pageKey()
    const slide = Boolean(lastPageKey) && lastPageKey !== key
    lastPageKey = key
    const ready = () => {
      bind()
      onDevInspect?.(session)
    }
    if (slide) await slideReplace(root, html, direction, ready)
    else {
      replaceInPlace(root, html)
      ready()
    }
  }

  function viewHtml() {
    if (loading) {
      return `<section class="battle-shell wrap"><h1>${setup.step === 'battles' ? 'Your battles' : 'Start a battle'}</h1>${skeleton({ rows: 3 })}</section>`
    }
    if (setup.step === 'home') return homeView()
    if (setup.step === 'battles') return battlesView()
    if (setup.step === 'year') return yearView()
    if (setup.step === 'pass-army') return passView(setup.owner, 'Build this army in private.')
    if (setup.step === 'army') return armyView()
    if (setup.step === 'review') return reviewView()
    if (session) return playView()
    return homeView()
  }

  function homeView() {
    const open = battles.filter(item => !item.winner)
    return `
      <section class="battle-shell wrap">
        <h1>Start a battle</h1>
        ${open.length ? `<p class="note">${open.length} unfinished</p>` : ''}
        <div class="stack">
          <button class="primary" data-setup="new">New battle</button>
          <button class="secondary" data-setup="battles">Your battles</button>
          <button class="secondary" data-setup="rules">Read the rules</button>
        </div>
      </section>`
  }

  function battlesView() {
    return `
      <section class="battle-shell wrap">
        <h1>Your battles</h1>
        ${battles.length ? `<div class="list battle-list">${battles.map(battleCard).join('')}</div>` : '<p class="note">No saved battles yet.</p>'}
        <div class="stack">
          <button class="primary" data-setup="new">New battle</button>
          <button class="secondary" data-setup="home">Back</button>
        </div>
      </section>`
  }

  function battleCard(battle) {
    const hours = Math.floor((battle.minute || 0) / 60)
    const minutes = String((battle.minute || 0) % 60).padStart(2, '0')
    const blue = armyById(battle.armies?.blue?.armyId)?.name || 'First army'
    const red = armyById(battle.armies?.red?.armyId)?.name || 'Second army'
    const status = battle.winner ? (battle.winner === 'draw' ? 'Draw' : `${armyById(battle.armies?.[battle.winner]?.armyId)?.name || 'Winner'} won`) : battle.phase
    const when = battle.updatedAt ? new Date(battle.updatedAt).toLocaleString() : 'Unknown'
    const title = escapeHtml(battle.name || `${battle.year} ${blue} vs ${red}`)
    return `<article class="list-row saved-battle" data-battle="${battle.battleId}">
      <button class="list-row-main" data-resume="${battle.battleId}">
        <strong>${title}</strong>
        <span>${hours} h ${minutes} min · ${status}</span>
      </button>
      ${renameId === battle.battleId ? `<label class="field">Name
        <input data-rename-field="${battle.battleId}" maxlength="48" value="${escapeHtml(battle.name || '')}">
      </label>
      <button class="primary" data-rename-save="${battle.battleId}">Save name</button>` : ''}
      ${confirmDelete === battle.battleId ? `<p class="warn">Delete this battle?</p>
        <button class="primary" data-delete-confirm="${battle.battleId}">Delete battle</button>
        <button class="secondary" data-setup="battles">Keep</button>` : `
        <div class="list-row-actions">
          <button class="secondary" data-rename="${battle.battleId}">Rename</button>
          <button class="secondary" data-delete="${battle.battleId}">Delete</button>
        </div>`}
    </article>`
  }

  function yearView() {
    const armies = armiesForYear(setup.year)
    if (!armies.some(army => army.id === setup.blueArmyId)) setup.blueArmyId = armies[0]?.id
    if (!armies.some(army => army.id === setup.redArmyId)) setup.redArmyId = armies[1]?.id || armies[0]?.id
    return `
      <section class="battle-shell wrap">
        <h1>Year and sides</h1>
        ${toggleGroup({
          name: 'year',
          legend: 'Year',
          selected: setup.year,
          options: YEARS.map(year => ({ value: year, label: String(year) })),
        })}
        <div class="pair">
          ${sidePick('blue', setup.blueArmyId, armies)}
          ${sidePick('red', setup.redArmyId, armies)}
        </div>
        ${armies.length < 2 ? '<p class="warn">Choose a year with two available armies.</p>' : ''}
        <div class="stack">
          <button class="primary" data-setup="to-blue" ${armies.length < 2 ? 'disabled' : ''}>Continue</button>
          <button class="secondary" data-setup="home">Back</button>
        </div>
      </section>`
  }

  function sidePick(side, selected, armies) {
    const colors = colorsForSetup()
    const color = colors[side]?.color
    return `<div class="side-pick">
      <h2>${sideName(side)}</h2>
      <div class="list" role="radiogroup" aria-label="${sideName(side)} army">
        ${armies.map(army => `<button type="button" class="list-row ${army.id === selected ? 'on' : ''}" role="radio"
          aria-checked="${army.id === selected}" data-toggle="${side}-army" data-value="${army.id}">${army.name}</button>`).join('')}
      </div>
    </div>`
  }

  function passView(side, reason) {
    return `
      <section class="battle-shell wrap pass-screen">
        <p class="kicker">Pass the phone</p>
        <h1>Pass to ${sideName(side)}</h1>
        <div class="stack">
          <button class="primary" data-setup="ready-army">I’m ready</button>
        </div>
      </section>`
  }

  function armyView() {
    const draftArmy = setup[setup.owner]
    const year = setup.year
    const armyId = setup.owner === 'blue' ? setup.blueArmyId : setup.redArmyId
    draftArmy.armyId = armyId
    const leaders = leadersFor(armyId, year)
    const units = unitsFor(armyId, year)
    const hundredths = armyHundredths(draftArmy)
    const check = validateArmy(draftArmy, year)
    const color = colorsForSetup()[setup.owner]?.color
    return `
      <section class="battle-shell wrap">
        <h1>Build the army</h1>
        <p class="budget ${hundredths > ARMY_BUDGET_HUNDREDTHS ? 'over' : ''}">${displayCost(hundredths)} of 100</p>
        <h2>Leaders</h2>
        <div class="list">
          ${leaders.map(leader => `
            <button class="list-row choice ${draftArmy.leaders.includes(leader.id) ? 'on' : ''}" data-leader="${leader.id}" aria-pressed="${draftArmy.leaders.includes(leader.id)}">
              <span class="list-row-main">
                <strong>${leader.name}</strong>
                <span>${displayCost(leader.costHundredths)} pts</span>
              </span>
              <span class="rings">
                ${statRing('Lead', leader.leadership, color)}
                ${statRing('Strat', leader.strategy, color)}
                ${statRing('Courage', leader.courage, color)}
              </span>
            </button>`).join('')}
        </div>
        <h2>Starting conditions</h2>
        <div class="pair">
          ${toggleGroup({ name: 'energy', legend: 'Energy', selected: draftArmy.conditions.energy, options: ['wellRested', 'marched', 'tired'].map(value => ({ value, label: CONDITION_LABEL[value] })) })}
          ${toggleGroup({ name: 'casualties', legend: 'Casualties', selected: draftArmy.conditions.casualties, options: ['minor', 'significant', 'major'].map(value => ({ value, label: CONDITION_LABEL[value] })) })}
        </div>
        <h2>Units</h2>
        <div class="roster-list">
        ${units.map(unit => {
          const count = draftArmy.units[unit.id] || 0
          return `<article class="list-row roster-card">
            <button class="list-row-main" data-unit="${unit.id}" data-delta="1" ${count >= unit.limit ? 'disabled' : ''}>
              <strong>${unit.name}</strong>
              <span class="type-label">${displayCost(unit.costHundredths)} pts · ${count} of ${unit.limit}</span>
            </button>
            <div class="stepper">
              <button data-unit="${unit.id}" data-delta="-1" ${count <= 0 ? 'disabled' : ''}>−</button>
              <span>${count}</span>
              <button data-unit="${unit.id}" data-delta="1" ${count >= unit.limit ? 'disabled' : ''}>+</button>
            </div>
          </article>`
        }).join('')}
        </div>
        ${check.errors.length ? `<ul class="warn">${check.errors.map(item => `<li>${item}</li>`).join('')}</ul>` : ''}
        <div class="stack">
          <button class="primary" data-setup="confirm-army" ${check.ok ? '' : 'disabled'}>Review army</button>
        </div>
      </section>`
  }

  function reviewView() {
    const draftArmy = setup[setup.owner]
    const check = validateArmy(draftArmy, setup.year)
    return `
      <section class="battle-shell wrap">
        <h1>Confirm the army</h1>
        <p>${displayCost(check.hundredths)} points</p>
        <ul>${draftArmy.leaders.map(id => `<li>${leadersFor(draftArmy.armyId, setup.year).find(l => l.id === id)?.name}</li>`).join('')}</ul>
        <ul>${Object.entries(draftArmy.units).filter(([, n]) => n).map(([id, n]) => `<li>${n} × ${unitsFor(draftArmy.armyId, setup.year).find(u => u.id === id)?.name}</li>`).join('')}</ul>
        <div class="stack">
          <button class="primary" data-setup="lock-army">Lock army</button>
          <button class="secondary" data-setup="edit-army">Edit</button>
        </div>
      </section>`
  }

  function playView() {
    if (session.prompt?.kind === 'pass') {
      const view = project(session, 'pass')
      return `
        ${session.phase === 'battle' || session.phase === 'entry' ? routHeader(project(session, session.passTo)) : ''}
        <section class="battle-shell wrap pass-screen">
          <p class="kicker">Pass the phone</p>
          <h1>${view.title}</h1>
          <div class="stack">
            <button class="primary" data-play="ready">I’m ready</button>
          </div>
        </section>`
    }
    const view = project(session, session.viewer === 'pass' ? session.passTo : session.viewer)
    if (session.winner || view.prompt?.kind === 'result') return resultView(view)
    return `
      ${routHeader(view)}
      <section class="battle-shell wrap">
        ${clockBar(view)}
        ${error ? `<p class="warn" role="alert">${error}</p>` : ''}
        ${promptView(view)}
        ${view.own && view.prompt?.kind !== 'order' && view.prompt?.kind !== 'activation' ? ownCards(view) : ''}
      </section>`
  }

  function routHeader(view) {
    if (!view?.rout) return ''
    return `<div class="rout-banner">${routBar(view)}</div>`
  }

  function clockBar(view) {
    return `<header class="clock-bar">
      <div><strong>${view.clock.hours} h ${String(view.clock.minutes).padStart(2, '0')} min</strong><span>Battle time</span></div>
    </header>`
  }

  function promptView(view) {
    const prompt = view.prompt
    if (!prompt) return '<p>Waiting.</p>'
    if (prompt.kind === 'entrances') {
      return `<h1>Secret entrances</h1>
        <p>Choose an entrance for every unit.</p>
        ${prompt.units.map(unit => `<div class="entrance-row">
          <strong>${unit.label}</strong>
          ${toggleGroup({
            name: `entrance-${unit.id}`,
            legend: 'Entrance',
            selected: draft[unit.id] || '',
            options: ['1', '2', '3', '4'].map(n => ({ value: n, label: n })),
          })}
        </div>`).join('')}
        <div class="stack">
          <button class="primary" data-play="lock-entrances">Lock entrances</button>
        </div>`
    }
    if (prompt.kind === 'entry') {
      const allowance = prompt.allowance ?? prompt.suggested
      return `<h1>${prompt.title}</h1>
        <p class="allowance">Entrance ${prompt.entrance}. Can move ${allowance} inches.</p>
        ${measureField('distanceInches', Math.min(prompt.suggested ?? allowance, allowance), 'inches', 1, allowance)}
        <div class="stack">
          <button class="primary" data-play="enter">Complete entry</button>
        </div>`
    }
    if (prompt.kind === 'activation') {
      return `<h1>${prompt.title}</h1>
        <div class="stack">
          <button class="primary" data-play="begin">Begin activation</button>
        </div>`
    }
    if (prompt.kind === 'order') {
      const actor = prompt.actorView
      return `<h1>${prompt.title}</h1>
        ${actor?.morale != null ? unitCard(actor, view, true) : leaderPanel(actor, view)}
        <div class="choice-grid">
          ${prompt.actions.map(action => `
            <button class="choice ${action.available ? '' : 'off'}" data-order="${action.id}" ${action.available ? '' : 'disabled'}>
              <strong>${ACTION_LABEL[action.id]}</strong>
              <span>${action.available ? (action.risky ? '<span class="badge">Risky</span>' : '') : action.reason}</span>
            </button>`).join('')}
        </div>`
    }
    if (prompt.kind === 'facts') return factsView(prompt)
    if (prompt.kind === 'dice') {
      return `<h1>Dice</h1>
        <p>Enter 2d6 or roll.</p>
        ${measureField('playerTotal', 7, '2d6 total', 2, 12, 1)}
        <div class="stack">
          <button class="primary" data-play="dice-physical">Use this total</button>
          <button class="secondary" data-play="dice-device">Roll on the phone</button>
        </div>`
    }
    if (prompt.kind === 'defend') {
      return `<h1>Defensive fire</h1>
        <p>${prompt.charger} charges from ${prompt.distance} inches.</p>
        <div class="stack">
          <button class="primary" data-defend="lightFire">Light Fire</button>
          <button class="primary" data-defend="volleyFire">Volley Fire</button>
          <button class="secondary" data-defend="decline">Decline</button>
        </div>`
    }
    if (prompt.kind === 'ack') {
      const line = prompt.instruction || prompt.publicText || ''
      return `<h1>${line}</h1>
        <div class="stack">
          <button class="primary" data-play="ack">Done</button>
        </div>`
    }
    return `<h1>${prompt.title || 'Battle'}</h1>`
  }

  function factsView(prompt) {
    const action = prompt.action
    if (['marchMove', 'standardMove', 'fastMove'].includes(action)) {
      const allowance = prompt.allowance ?? prompt.suggested
      return `<h1>${ACTION_LABEL[action]}</h1>
        <p class="allowance">Can move ${allowance} inches.</p>
        ${measureField('distanceInches', Math.min(prompt.suggested ?? allowance, allowance), 'inches', 0, allowance)}
        ${action === 'marchMove' ? `<button type="button" class="toggle ${draft.pathClear === false ? '' : 'on'}" data-flag="pathClear" aria-pressed="${draft.pathClear !== false}">The whole path is clear of obstruction</button>` : ''}
        <div class="stack">
          <button class="primary" data-play="facts">Resolve move</button>
        </div>`
    }
    if (action === 'lightFire' || action === 'volleyFire') {
      if (!draft.cover) draft.cover = 'none'
      return `<h1>${ACTION_LABEL[action]}</h1>
        ${targetPick(prompt.enemies, 'targetId')}
        ${measureField('rangeInches', 12, 'inches')}
        ${toggleGroup({ name: 'cover', legend: 'Cover', selected: draft.cover, options: [
          { value: 'none', label: 'None' }, { value: 'light', label: 'Light' },
          { value: 'medium', label: 'Medium' }, { value: 'heavy', label: 'Heavy' },
        ] })}
        <div class="stack">
          <button class="primary" data-play="facts">Continue to dice</button>
        </div>`
    }
    if (action === 'charge') {
      if (!draft.facing) draft.facing = 'frontal'
      const allowance = prompt.allowance ?? prompt.suggested
      return `<h1>Charge</h1>
        <p class="allowance">Can move ${allowance} inches.</p>
        ${targetPick(prompt.enemies, 'targetId')}
        ${measureField('distanceInches', Math.min(prompt.suggested ?? allowance, allowance), 'inches', 1, allowance)}
        ${toggleGroup({ name: 'facing', legend: 'Facing', selected: draft.facing, options: [
          { value: 'frontal', label: 'Frontal' }, { value: 'flank', label: 'Flank' }, { value: 'rear', label: 'Rear' },
        ] })}
        <div class="stack">
          <button class="primary" data-play="facts">Begin charge</button>
        </div>`
    }
    if (['rally', 'reinforce', 'lead'].includes(action)) {
      if (draft.enemyCloser == null) draft.enemyCloser = 'no'
      return `<h1>${ACTION_LABEL[action]}</h1>
        ${targetPick(prompt.friends, 'targetId')}
        ${action === 'reinforce' ? toggleGroup({
          name: 'enemyCloser',
          legend: 'Is any enemy closer to this unit’s own board edge than this unit is?',
          selected: draft.enemyCloser,
          options: [{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }],
        }) : ''}
        <div class="stack">
          <button class="primary" data-play="facts">Confirm</button>
        </div>`
    }
    return `<div class="stack"><button class="primary" data-play="facts">Continue</button></div>`
  }

  function targetPick(list, name) {
    if (!draft[name] && list?.[0]) draft[name] = list[0].id
    return toggleGroup({
      name,
      legend: 'Target',
      selected: draft[name],
      options: (list || []).map(item => ({ value: item.id, label: item.label })),
    })
  }

  function measureField(name, suggested, unit, min = 0, max = 48) {
    if (draft[name] == null) draft[name] = suggested
    return `<div class="measure">
      <span>${draft[name]} ${unit}</span>
      <div class="stepper">
        <button data-adjust="${name}" data-delta="-5" data-min="${min}" data-max="${max}">−5</button>
        <button data-adjust="${name}" data-delta="-1" data-min="${min}" data-max="${max}">−1</button>
        <button data-adjust="${name}" data-delta="1" data-min="${min}" data-max="${max}">+1</button>
        <button data-adjust="${name}" data-delta="5" data-min="${min}" data-max="${max}">+5</button>
      </div>
    </div>`
  }

  function ownCards(view) {
    const army = view.own
    return `<section class="unit-list" aria-label="Your units">
      <h2>Your force</h2>
      ${army.units.filter(unit => unit.status !== 'routed').map(unit => unitCard(unit, view)).join('')}
      ${army.leaders.map(leader => leaderPanel(leader, view)).join('')}
    </section>`
  }

  function unitCard(unit, view, detail = false) {
    const color = view.colors?.[view.viewer]?.color || view.colors?.blue?.color || '#1d4e89'
    return `<article class="unit-card" data-unit-card="${unit.id}">
      <header>
        <strong>${unit.label}</strong>
        <span class="type-label">${unit.type === 'skirmisher' ? 'Skirmishers' : unit.type === 'foot' ? 'Foot' : unit.type}</span>
      </header>
      <div class="circles">
        ${statusCircle('Morale', unit.morale, false)}
        ${statusCircle('Energy', unit.energy, false)}
        ${statusCircle('Casualties', unit.casualties, true)}
      </div>
      ${detail ? `<div class="rings">
        ${statRing('Bravery', unit.bravery, color)}
        ${statRing('Training', unit.training, color)}
        ${statRing('Intensity', unit.intensity, color)}
        ${statRing('Ranged', unit.ranged, color)}
        ${statRing('Melee', unit.melee, color)}
      </div>
      <p>Cover ${unit.cover === 'none' ? 'none' : unit.cover}</p>` : ''}
    </article>`
  }

  function leaderPanel(leader, view) {
    if (!leader) return ''
    const color = view?.colors?.[view.viewer]?.color || '#1d4e89'
    return `<article class="leader-card">
      <strong>${leader.label}</strong>
      <span>${leader.health || ''}</span>
      ${leader.leadership != null ? `<div class="rings">
        ${statRing('Lead', leader.leadership, color)}
        ${statRing('Strat', leader.strategy, color)}
        ${statRing('Courage', leader.courage, color)}
      </div>` : ''}
    </article>`
  }

  function resultView(view) {
    const winner = view.winner === 'draw' ? 'The battle is a draw' : `${armyById(session.armies[view.winner]?.armyId)?.name || 'One army'} wins`
    return `${routHeader(view)}
    <section class="battle-shell wrap">
      <h1>${winner}</h1>
      <p>${view.endReason}</p>
      <p>${view.clock.hours} h ${view.clock.minutes} min</p>
      <div class="stack">
        <button class="primary" data-play="exit">Return to the rulebook</button>
        <button class="secondary" data-setup="battles">Your battles</button>
        <button class="secondary" data-setup="new">New battle</button>
      </div>
    </section>`
  }

  function bind() {
    root.querySelectorAll('[data-setup]').forEach(button => button.addEventListener('click', () => onSetup(button.dataset.setup)))
    root.querySelectorAll('[data-toggle]').forEach(button => button.addEventListener('click', () => onToggle(button)))
    root.querySelectorAll('[data-leader]').forEach(button => button.addEventListener('click', () => toggleLeader(button.dataset.leader)))
    root.querySelectorAll('[data-unit]').forEach(button => button.addEventListener('click', () => changeUnit(button.dataset.unit, Number(button.dataset.delta))))
    root.querySelectorAll('[data-adjust]').forEach(button => button.addEventListener('click', () => {
      const name = button.dataset.adjust
      const next = Number(draft[name] ?? 0) + Number(button.dataset.delta)
      draft[name] = Math.min(Number(button.dataset.max), Math.max(Number(button.dataset.min), next))
      paint()
    }))
    root.querySelectorAll('[data-flag]').forEach(button => button.addEventListener('click', () => {
      const flag = button.dataset.flag
      if (flag === 'pathClear') draft.pathClear = draft.pathClear === false
      else draft[flag] = !draft[flag]
      paint()
    }))
    root.querySelectorAll('[data-order]').forEach(button => button.addEventListener('click', () => play({ action: button.dataset.order })))
    root.querySelectorAll('[data-defend]').forEach(button => button.addEventListener('click', () => play({ action: button.dataset.defend })))
    root.querySelectorAll('[data-play]').forEach(button => button.addEventListener('click', () => onPlay(button.dataset.play)))
    root.querySelectorAll('[data-resume]').forEach(button => button.addEventListener('click', async () => {
      const saved = await loadBattle(button.dataset.resume)
      if (saved) startFromSave(saved)
    }))
    root.querySelectorAll('[data-rename]').forEach(button => button.addEventListener('click', () => {
      renameId = button.dataset.rename
      paint()
    }))
    root.querySelectorAll('[data-rename-save]').forEach(button => button.addEventListener('click', async () => {
      const field = root.querySelector(`[data-rename-field="${button.dataset.renameSave}"]`)
      await renameBattle(button.dataset.renameSave, field?.value)
      renameId = null
      battles = await listBattles()
      paint()
    }))
    root.querySelectorAll('[data-delete]').forEach(button => button.addEventListener('click', () => {
      confirmDelete = button.dataset.delete
      paint()
    }))
    root.querySelectorAll('[data-delete-confirm]').forEach(button => button.addEventListener('click', async () => {
      await deleteBattle(button.dataset.deleteConfirm)
      confirmDelete = null
      battles = await listBattles()
      notify('Battle deleted.')
      paint()
    }))
  }

  function onToggle(button) {
    const name = button.dataset.toggle
    const value = button.dataset.value
    if (name === 'year') {
      setup.year = Number(value)
      const armies = armiesForYear(setup.year)
      setup.blueArmyId = armies[0]?.id
      setup.redArmyId = armies[1]?.id || armies[0]?.id
    } else if (name === 'blue-army') setup.blueArmyId = value
    else if (name === 'red-army') setup.redArmyId = value
    else if (name === 'energy') setup[setup.owner].conditions.energy = value
    else if (name === 'casualties') setup[setup.owner].conditions.casualties = value
    else if (name.startsWith('entrance-')) draft[name.slice(9)] = value
    else draft[name] = value
    paint()
  }

  function toggleLeader(id) {
    const leaders = setup[setup.owner].leaders
    if (leaders.includes(id)) setup[setup.owner].leaders = leaders.filter(item => item !== id)
    else if (leaders.length < 3) setup[setup.owner].leaders = [...leaders, id]
    paint()
  }

  function changeUnit(id, delta) {
    const units = setup[setup.owner].units
    units[id] = Math.max(0, (units[id] || 0) + delta)
    paint()
  }

  async function onSetup(action) {
    error = ''
    direction = action === 'home' || action === 'edit-army' || action === 'battles' ? 'back' : 'forward'
    if (action === 'rules') return onExit()
    if (action === 'home') { await showHome(); return }
    if (action === 'battles') { await showBattles(); return }
    if (action === 'new') {
      setup = freshSetup()
      setup.step = 'year'
      session = null
      await paint()
      return
    }
    if (action === 'to-blue') {
      setup.blue = emptyArmyDraft('blue')
      setup.red = emptyArmyDraft('red')
      setup.owner = 'blue'
      setup.step = 'pass-army'
      await paint()
      return
    }
    if (action === 'ready-army') { setup.step = 'army'; await paint(); return }
    if (action === 'confirm-army') { setup.step = 'review'; await paint(); return }
    if (action === 'edit-army') { setup.step = 'army'; await paint(); return }
    if (action === 'lock-army') {
      setup[setup.owner].confirmed = true
      if (setup.owner === 'blue') {
        setup.owner = 'red'
        setup.step = 'pass-army'
        await paint()
        return
      }
      session = createSession({ year: setup.year, blue: setup.blue, red: setup.red })
      setup.step = 'play'
      draft = {}
      await persist()
      await paint()
    }
  }

  async function onPlay(action) {
    direction = 'forward'
    if (action === 'exit') {
      await persist()
      onExit()
      return
    }
    if (action === 'ready') { await play({ action: 'ready' }); return }
    if (action === 'lock-entrances') {
      const entrances = {}
      const units = session.prompt.units || []
      for (const unit of units) entrances[unit.id] = draft[unit.id]
      await play({ action: 'lockEntrances', facts: { entrances } })
      return
    }
    if (action === 'enter') {
      await play({
        action: 'marchMove',
        facts: { distanceInches: draft.distanceInches ?? session.prompt.allowance ?? MODEL.suggested.marchMove },
      })
      return
    }
    if (action === 'begin') { await play({ action: 'begin' }); return }
    if (action === 'ack') { await play({ action: 'ack' }); return }
    if (action === 'dice-physical') { await play({ action: 'roll', facts: { playerTotal: draft.playerTotal ?? 7 } }); return }
    if (action === 'dice-device') { await play({ action: 'roll', facts: {} }); return }
    if (action === 'facts') {
      const facts = {
        distanceInches: draft.distanceInches,
        rangeInches: draft.rangeInches,
        targetId: draft.targetId,
        cover: draft.cover || 'none',
        facing: draft.facing || 'frontal',
        pathClear: draft.pathClear !== false,
        enemyCloser: draft.enemyCloser === 'yes',
      }
      await play({ action: session.prompt.action, facts })
    }
  }

  async function play(partial) {
    error = ''
    const command = {
      submissionId: nextId(),
      expectedRevision: session.revision,
      promptId: session.prompt?.id,
      side: session.prompt?.side,
      actor: session.prompt?.actor,
      ...partial,
    }
    const result = applyCommand(session, command)
    if (result.error) {
      error = result.error
      await paint()
      return
    }
    session = result.session
    draft = {}
    await persist()
    await paint()
  }

  async function persist() {
    if (!session) return
    try { await saveSession(session) }
    catch (err) { notify(err.message) }
  }

  return { render: paint, showHome, startFromSave, showBattles, getSession: () => session }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]))
}
