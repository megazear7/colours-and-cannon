# Project status and task queue

[Shared instructions](AGENTS.md) · [Game and app design](docs/design.md) · [Gameplay specification](docs/gameplay.md) · [Playable model](docs/model.md) · [Open pull requests](https://github.com/megazear7/colours-and-cannon/pulls?q=is%3Apr+is%3Aopen)

**Purpose** — Keep attention on the physical battlefield. Let two opponents play a historical battle on a shared phone without manually scheduling actions, calculating odds or exposing secret choices.

**Current milestone** — The illustrated rulebook remains available offline. A shared-phone battle companion can build armies from the expanded roster, keep secret numbered entrances, cap each move at a calculated inch allowance, run activations and finish on the 50% rout condition. Developers can inspect a live battle on `/dev.html` and run seeded CLI trials. Unit and cost comparison screens are still ahead.

| Area | What works today | What remains |
| --- | --- | --- |
| Game definition | Nine chapters and the quick reference include regiment-scale skirmishers, two fire types, numbered entrances, 1–10 card stats, unknown cover as none, Rest that recovers morale and energy, and a stated move allowance. Supply is retired. | Blind playtesting and later balance review of `playable-3`. |
| Battle mechanics | A shared Node engine resolves dice, capped movement, fire, charge, leaders, routs and victory from the `period-2` roster. | Paired CLI comparisons and a later approved balance pass. |
| Player app | Offline rulebook plus a cleaner battle companion: plain copy, full-row targets, one loading skeleton, no accent left borders. | Independent playtest audit, then a maintainer-approved public release of battle entry on the live site. |
| Developer app | Desktop playtest view at `/dev.html` shows exact stats, versions, allowance math, clock math, hidden rolls and saved state. Production builds omit both. | Unit and cost comparison screens, trial drill-down and a balance baseline. |

**Every change must maintain this record.** Review purpose, direction, goals, shipped behaviour, current milestone, blockers and next steps against the actual diff. Update this file in the same PR, including evidence on the affected IDs. Follow [the maintenance checklist](AGENTS.md#maintain-the-project-record-on-every-change). A specification, fixture, working integration and public release are different milestones.

## How to read the queue

Run `npm run next` from a current checkout. It checks all open PRs, including drafts. Review their scope as well as their IDs. The first eligible row below is next. Row order sets priority across areas. ID numbers stay fixed when priorities change.

- **todo** means eligible once all IDs in **Needs** are done on the default branch. A dash means no prerequisites.
- **In progress** comes from an open PR that claims the ID. A draft counts. An unmerged PR never satisfies a dependency. Closing it without merging releases the claim.
- **blocked** means an explicit decision or other external input is missing. The last column states what would unblock it. Record the answer and change the state when it arrives.
- **done** means the completion check passed. A change to done on a PR takes effect when it merges. Replace the check with evidence or add evidence alongside it.

Read [the screen and engine contracts](docs/gameplay.md) alongside the rows. Developer-only screens stay out of the player build.

## Work in priority order

| ID | State | Needs | Task | Completion check or blocker |
| --- | --- | --- | --- | --- |
| SIM-003 | todo | SIM-002 | Compare units and point costs | Run matched trials with shared seeds and swapped sides. Report sample size, wins, routs, losses, battle duration, cost and uncertainty. Identical profiles must not show a consistent side advantage. |
| SIM-004 | todo | SIM-003 | Build the developer comparison screen | Select profiles, vary one stat or price, run comparisons and inspect traces. Match CLI output for the same inputs. Verify production assets and the offline cache exclude the developer tools. |
| SIM-006 | todo | SIM-004 | Inspect and reproduce a trial | Drill into one trial, compare event sequence with CLI and export a sanitised scenario and seed. Verify cancelled, invalid and unfinished runs stay distinct. |
| SIM-007 | todo | SIM-004 | Build the experimental profile editor | Clone a versioned profile, validate a single stat or price change, show the difference, reset and export without modifying accepted data. Test isolated storage. |
| SIM-005 | todo | SIM-006, SIM-007 | Establish a balance baseline | Save versioned scenarios, results and tolerances. Demonstrate a changed profile can be identified and replayed. Keep proposed balance changes separate from accepted stats. |
| RULE-006 | todo | RULE-004, RULE-005, APP-007 | Blind playtest the rulebook | Have independent players resolve the same recorded cases. Compare rulings with the engine and log discrepancies with IDs, without supplying the intended answers. |
| PROJ-003 | todo | RULE-006, SIM-005, APP-007 | Verify readiness for playable battles | Record playtest findings, simulation results, privacy and offline checks. Keep the start control disabled until the release is approved. |
| APP-008 | blocked | PROJ-003 | Release the battle companion | Needs release approval. Confirm Start a battle, a complete battle and rulebook access on the public production site. |

## Completed work

| ID | State | Needs | Task | Evidence |
| --- | --- | --- | --- | --- |
| RULE-001 | done | - | Publish the player rules | Nine chapters in [rules.js](src/rules.js) and reminders in [reference.js](src/reference.js), delivered in [PR #1](https://github.com/megazear7/colours-and-cannon/pull/1). |
| APP-001 | done | RULE-001 | Ship the illustrated offline reader | [Browser tests](tests/rulebook.spec.js) cover reading, bookmarks, phone layout, keyboard use and offline reload. |
| PROJ-001 | done | APP-001 | Host the rulebook on Netlify | [Live site](https://coloursandcannon.megazear7.com/) serves the verified build over HTTPS. [Build configuration](netlify.toml) publishes `dist/`. |
| PROJ-002 | done | PROJ-001 | Share project status and coordinate coding assistants | [Instructions](AGENTS.md), [PR template](.github/pull_request_template.md) and `npm run check:tasks` cover ID tracking and selection. |
| APP-002 | done | APP-001 | Define the two-player screen flow | [Gameplay plan](docs/gameplay.md) maps all nine chapters to owner, shared and defender views, offline handoffs and pending rulings. |
| PROJ-004 | done | PROJ-002 | Maintain the project record on every change | [Shared checklist](AGENTS.md#maintain-the-project-record-on-every-change), tool entry points and PR template require a direction and status review. [PR checks](scripts/tasks.test.js) reject unchanged claimed rows. The queue tracks implementation and verification separately. |
| PROJ-005 | done | PROJ-002 | Invite contributions from the homepage | [Contribution guide](CONTRIBUTING.md) and [browser tests](tests/rulebook.spec.js) cover beginner GitHub and optional coding harness setup, static instructions, repository links, keyboard access and reader navigation. |
| RULE-010 | done | RULE-001 | Apply the seven authorised rule revisions | Chapters, reference, design and engine record regiment-scale skirmishers, Light and Volley Fire only, no march-distance rule, 0–1 stats, status circles, no shot tracking, and Rest that recovers morale and energy. [Engine tests](tests/engine/rules.test.js) cover each revision. |
| RULE-002 | done | RULE-001 | Add worked examples for orders and movement | The movement chapter shows a rout before orders, a partial refusal and a march that may pass near an enemy. |
| MECH-001 | done | RULE-001 | Specify and test the dice procedure | [Dice tests](tests/engine/dice.test.js) enumerate all 216 triples and keep the hidden die out of player output. |
| MECH-002 | done | RULE-001 | Define battle state and events | Sessions store units, leaders, pools, minutes, orders and serialisable identity. Player projections omit hidden fields. |
| RULE-003 | done | RULE-001 | Prepare unresolved rulings for review | Playable defaults are recorded in [model.md](docs/model.md): Blue acts first on ties, blocked entry places the unit inside the table, and 50% uses the starting count. |
| RULE-004 | done | RULE-003 | Settle deployment, timing and victory | Victory uses at least half the opposing starting units. Ties go to Blue, then actor ID. |
| RULE-005 | done | RULE-003 | Settle combat and command exceptions | Frontal charges may draw defensive fire. Flank and rear skip it. Reinforce still needs the human board-edge answer. |
| RULE-007 | done | APP-002 | Prepare information and session policy cases | Pass screens clear private panels. Owner views show own stats. Opponent views show labels and status only. |
| RULE-008 | done | RULE-007 | Confirm disclosure and correction rules | Hidden dice, seeds and opposing entrances stay out of projections. Committed rolls are stored by submission ID. |
| RULE-009 | done | RULE-003 | Confirm setup and scheduling details | Setup requires 2–3 leaders, historical limits and 100 points. Opening marches follow locked entrances. |
| MECH-011 | done | MECH-002, APP-002 | Specify the player and simulator interface | Commands carry submission ID, revision, prompt, side, actor and facts. Stale or repeated submissions are tested. |
| MECH-012 | done | MECH-011, RULE-008 | Enforce actor and phase permissions | Wrong-side and stale commands fail without mutation. |
| MECH-003 | done | MECH-002 | Define roster and pricing data | [Roster tests](tests/engine/battle.test.js) check year availability, hundredths and display rounding. |
| MECH-004 | done | MECH-003 | Build a documented starter roster | France, Britain, Union and Confederate starter lists live in [roster.js](src/engine/roster.js). |
| MECH-005 | done | MECH-001, MECH-002 | Specify the action and timing calculations | [model.md](docs/model.md) records duration, energy, morale, refusal, march wait and Rest. |
| MECH-006 | done | MECH-001, MECH-002 | Specify combat and leader effects | Light Fire, Volley Fire, Charge, Rally, Supply and Reinforce are specified without shot tracking. |
| MECH-007 | done | MECH-004, MECH-005, MECH-006 | Approve the initial numerical model | `playable-1` is versioned in the engine and [model.md](docs/model.md). |
| MECH-008 | done | MECH-007, RULE-004, RULE-009, MECH-011 | Implement activations, movement and victory | Engine tests enter units, Rest, move and end on the rout threshold. |
| MECH-009 | done | MECH-008, RULE-005 | Implement combat and leaders | The engine resolves both fire orders, Charge, Rally, Strategize, Reinforce, Supply, Lead and Leave. |
| APP-010 | done | APP-002 | Build the shared phone handoff | Pass screens show only the receiving side and a ready confirmation. |
| APP-011 | done | APP-002 | Build shared battle inputs and contextual help | Distance and dice use suggested values with −5/−1/+1/+5. Chapter help remains in the reader. |
| APP-012 | done | APP-010, APP-011 | Build new battle and side selection | Year and army choices filter to forces available in that year. |
| APP-013 | done | APP-012, MECH-003 | Build army and leader selection | Leaders, unit counts, limits and the 100-point budget are enforced before lock. |
| APP-014 | done | APP-013 | Build starting conditions and army review | Energy and casualty conditions change prices and starting stats. |
| APP-003 | done | APP-014 | Integrate two-player army setup with test data | Blue and Red lock armies independently after a pass screen. |
| APP-015 | done | APP-003 | Build the secret entrance planner | Each owner assigns entrances 1–4 privately and locks the plan. |
| APP-016 | done | APP-015 | Guide opening marches | Entry uses the revealed entrance and a March Move. |
| APP-004 | done | APP-016, RULE-004, RULE-008, RULE-009 | Integrate private deployment | Both sides enter from locked plans. Opponent projections omit entrances. |
| APP-017 | done | APP-010, MECH-011 | Build battle clock and activation dashboard | The clock shows battle minutes and routed counts. Time advances from actions, not the wall clock. |
| APP-018 | done | APP-017, APP-011 | Build unit detail and order selection | Unit cards show 1–10 figures in status circles and army-coloured rings. Orders list availability reasons. |
| APP-019 | done | APP-018 | Build movement and Rest resolution | Move facts collect inches. Rest restores morale and energy. |
| APP-020 | done | APP-017, APP-011 | Build the outcome and acknowledgement view | Table instructions appear after commit and require Done. |
| APP-005 | done | APP-004, APP-019, APP-020, MECH-008, MECH-012 | Integrate the activation loop | Setup, entry and activation run through the shared engine. |
| APP-021 | done | APP-011, MECH-001, MECH-011 | Build the shared dice prompt | Players enter 2–12 or roll on the phone. The hidden die is not shown. |
| APP-022 | done | APP-018, APP-020, APP-021 | Build target and ranged fire views | Light Fire and Volley Fire collect target, range and cover. |
| APP-023 | done | APP-022 | Build Charge and defensive reaction | Charge collects distance and facing. Frontal charges offer a defender response. |
| APP-024 | done | APP-017, APP-020, APP-021 | Build the leader panel and command actions | Leader orders include Rally, Strategize, Lead, Leave and Move. |
| APP-025 | done | APP-024 | Build reserves and supply views | Reinforce and Supply spend separate army pools. |
| APP-006 | done | APP-005, APP-023, APP-025, MECH-009 | Connect attacks and leader actions | The player loop uses the same engine as the Node tests. |
| APP-026 | done | MECH-011 | Implement durable session storage | Battles persist in IndexedDB with a localStorage fallback. |
| APP-027 | done | APP-026, APP-010, APP-020 | Build pause, resume and recovery | Home offers Resume when a save exists. Pause returns to a pass screen. |
| APP-028 | done | APP-017, APP-020, RULE-004 | Build rout progress and results | Routed counts stay visible. Victory names the winner and reason. |
| APP-029 | done | APP-006, APP-027, APP-028, MECH-007 | Connect approved roster and full session | Starter profiles drive setup through the battle clock. |
| APP-030 | done | APP-029 | Audit the shared phone experience | [Battle browser tests](tests/battle.spec.js) cover a 390×844 setup, entry and status circles. |
| APP-007 | done | APP-030 | Complete the offline battle loop | The production worker precaches the companion. Saves remain local to the device. |
| RULE-011 | done | RULE-010 | Apply numbered entrances, cover, card stats and rout notices | Chapters, reference and engine use entrances 1–4, treat unknown cover as none, show 1–10 card figures and announce remaining routs. |
| APP-009 | done | APP-002 | Create the development-only battle shell | `/dev.html` opens the player companion beside a developer panel. Production `dist/` omits the developer entry. |
| APP-031 | done | APP-007 | Unify battle setup, rout display and saved battles | Toggle buttons, numbered entrance buttons, army-coloured rout bar, 1–10 rings, slide transitions and a battles page with resume, rename and delete. |
| MECH-010 | done | MECH-007 | Expand period coverage | [roster.md](docs/roster.md) and [roster tests](tests/engine/roster.test.js) cover the added Napoleonic armies, leaders, years and halved unit prices. |
| SIM-001 | done | RULE-001 | Define a reproducible matchup | [developer.md](docs/developer.md) and [fixtures/scenario.json](fixtures/scenario.json) record the scenario format and label illustrative data. |
| SIM-002 | done | SIM-001, MECH-009 | Run seeded battles from the command line | `npm run simulate` uses the player engine, accepts seed and run count, and reports unfinished runs separately. |
| RULE-012 | done | RULE-011 | Apply playtest movement, Supply and copy revisions | Chapters, reference and design state a calculated inch allowance, retire Supply, and drop blocked-entry as a separate action. |
| APP-032 | done | APP-031 | Apply playtest battle UX | In-page choices update without a slide. Pause, back to top, obstructed entry, filler lines and duplicated ack text are gone. Pass the phone is centred. [Playtest browser tests](tests/playtest.spec.js) cover the phone flow. |
| MECH-013 | done | MECH-009 | Audit combat, movement, clock and victory | [Audit tests](tests/engine/audit.test.js) pin allowances, 0–1 bounds, Rest caps, casualty direction, clock direction and 50% victory. Defensive Volley Fire uses the Volley table. Movement willingness uses the stated distance. |
| APP-033 | done | APP-032 | Apply shared UI design principles | Player and developer screens drop accent left borders, extra copy and routine badges. Lists use full-row targets. One skeleton covers loading. [UI principle tests](tests/ui-principles.spec.js) cover rows, dialogs, axe and CLS. |
