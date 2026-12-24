import { inspect } from '../engine/inspect.js'

export function mountDevPanel(host) {
  if (!host) return { update() {} }
  host.innerHTML = `<aside class="dev-panel" aria-label="Developer inspection" tabindex="0">
    <header>
      <h1>Developer view</h1>
    </header>
    <div data-dev-body>No battle loaded.</div>
  </aside>`
  const body = host.querySelector('[data-dev-body]')
  return {
    update(session) {
      if (!session) {
        body.innerHTML = '<p>No battle loaded.</p>'
        return
      }
      const data = inspect(session)
      body.innerHTML = `
        <section>
          <h2>Session</h2>
          <dl class="dev-dl">
            ${dl('Name', data.name)}
            ${dl('Battle', data.battleId)}
            ${dl('Schema', data.schema)}
            ${dl('Rules', data.rulesVersion)}
            ${dl('Roster', data.rosterVersion)}
            ${dl('Model', data.modelVersion)}
            ${dl('Seed', data.seed)}
            ${dl('RNG', data.rngState)}
            ${dl('Revision', data.revision)}
            ${dl('Minute', data.minute)}
            ${dl('Phase', data.phase)}
            ${dl('Viewer', data.viewer)}
            ${dl('Pass to', data.passTo)}
            ${dl('Winner', data.winner || '—')}
            ${dl('Prompt', `${data.prompt?.kind || '—'} · ${data.prompt?.id || '—'}`)}
            ${dl('Receipts', data.receipts)}
            ${dl('Updated', data.updatedAt ? new Date(data.updatedAt).toISOString() : '—')}
          </dl>
        </section>
        <section>
          <h2>Clock math</h2>
          <dl class="dev-dl">
            ${dl('Minute', data.clock.minute)}
            ${dl('Actor', data.clock.actor || '—')}
            ${dl('Next', data.clock.nextMinute ?? '—')}
            ${dl('Action', data.clock.action || '—')}
            ${dl('Distance', data.clock.distance ?? '—')}
            ${dl('Action min', data.clock.actionMinutes ?? '—')}
          </dl>
        </section>
        <section>
          <h2>Pending</h2>
          <pre class="dev-log">${esc(JSON.stringify(data.pending || data.prompt, null, 2))}</pre>
        </section>
        <section>
          <h2>Last roll</h2>
          ${data.lastRoll ? `<dl class="dev-dl">
            ${dl('Action', data.lastRoll.action)}
            ${dl('Player dice', (data.lastRoll.playerDice || []).join(', '))}
            ${dl('Visible', data.lastRoll.visibleTotal)}
            ${dl('Hidden', data.lastRoll.hidden)}
            ${dl('3d6', data.lastRoll.total)}
            ${dl('Quality', format(data.lastRoll.quality))}
            ${dl('Seed', data.lastRoll.seed)}
            ${dl('RNG', data.lastRoll.rngState)}
          </dl>` : '<p>No roll yet.</p>'}
        </section>
        ${armyBlock(data.armies.blue)}
        ${armyBlock(data.armies.red)}
        <section>
          <h2>History</h2>
          <ol class="dev-log">${(data.history || []).slice().reverse().map(item =>
            `<li><span>${item.minute} min · ${esc(item.action)}</span> ${esc(item.publicText)}</li>`).join('')}</ol>
        </section>
        <section>
          <h2>Engine log</h2>
          <ol class="dev-log">${(data.events || []).slice().reverse().map(item =>
            `<li><span>${item.minute} min · ${esc(item.kind)}</span> ${esc(item.text)}</li>`).join('')}</ol>
        </section>
        <details>
          <summary>Saved state</summary>
          <pre class="dev-log">${esc(JSON.stringify({
            schema: data.schema,
            revision: data.revision,
            phase: data.phase,
            prompt: data.prompt,
            pending: data.pending,
            strategize: data.strategize,
          }, null, 2))}</pre>
        </details>`
    },
  }
}

function armyBlock(army) {
  return `<section>
    <h2>${esc(army.armyName)} · ${esc(army.side)}</h2>
    <p>${army.hundredths} hundredths · reserves ${army.reserves} · start ${army.startingUnits}</p>
    <p>${esc(army.conditions?.energy)} · ${esc(army.conditions?.casualties)}</p>
    ${army.units.map(unit => `<article class="dev-card">
      <strong>${esc(unit.label)}</strong> · ${esc(unit.status)} · entrance ${esc(unit.entrance ?? '—')}
      <table>
        <tbody>
          ${row('Morale', unit.morale, unit.percents.morale)}
          ${row('Energy', unit.energy, unit.percents.energy)}
          ${row('Casualties', unit.casualties, unit.percents.casualties)}
          ${row('Bravery', unit.bravery, unit.percents.bravery)}
          ${row('Training', unit.training, unit.percents.training)}
          ${row('Intensity', unit.intensity, unit.percents.intensity)}
          ${row('Ranged', unit.ranged, unit.percents.ranged)}
          ${row('Melee', unit.melee, unit.percents.melee)}
          <tr><th>Cover</th><td>${esc(unit.cover)}</td><td></td></tr>
          <tr><th>Next</th><td>${unit.nextMinute}</td><td></td></tr>
          <tr><th>Fired</th><td>${unit.lastFiredUpon ?? '—'}</td><td></td></tr>
          <tr><th>Led by</th><td>${esc(unit.ledBy ?? '—')}</td><td></td></tr>
          <tr><th>March</th><td>${unit.allowances.marchMove}</td><td>std ${unit.allowances.standardMove}</td></tr>
          <tr><th>Charge</th><td>${unit.allowances.charge}</td><td>fast ${unit.allowances.fastMove}</td></tr>
          <tr><th>Allow math</th><td colspan="2">base ${unit.allowanceBreakdown.typeBase} × train ${unit.allowanceBreakdown.trainingFactor} × energy ${unit.allowanceBreakdown.energyFactor} × cas ${unit.allowanceBreakdown.casualtyFactor}</td></tr>
          <tr><th>Shoot</th><td>${format(unit.shootingPower)}</td><td>melee ${format(unit.meleePower)}</td></tr>
          <tr><th>Will</th><td>${format(unit.willingness)}</td><td>rout ${format(unit.routChance)}</td></tr>
          <tr><th>March wait</th><td>${unit.marchWait} min</td><td>${unit.marchReady ? 'ready' : 'waiting'}</td></tr>
        </tbody>
      </table>
    </article>`).join('')}
    ${army.leaders.map(leader => `<article class="dev-card">
      <strong>${esc(leader.label)}</strong> · ${esc(leader.health)} · ${esc(leader.status)}
      <table>
        <tbody>
          ${row('Leadership', leader.leadership, leader.percents.leadership)}
          ${row('Strategy', leader.strategy, leader.percents.strategy)}
          ${row('Courage', leader.courage, leader.percents.courage)}
          <tr><th>Next</th><td>${leader.nextMinute}</td><td></td></tr>
          <tr><th>Leading</th><td>${esc(leader.leading ?? '—')}</td><td></td></tr>
        </tbody>
      </table>
    </article>`).join('')}
  </section>`
}

function dl(label, value) {
  return `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`
}

function row(label, exact, pct) {
  return `<tr><th>${label}</th><td>${format(exact)}</td><td>${pct}%</td></tr>`
}

function format(value) {
  return value == null ? '—' : Number(value).toFixed(2)
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]))
}
