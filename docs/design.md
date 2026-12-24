# What the game and apps need to do

[Project status and task IDs](../TASKS.md) · [Full rules](../src/rules.js) · [Quick reference](../src/reference.js)

Colours & Cannon is a phone-assisted tabletop game for Civil War and Napoleonic battles with 15 mm miniatures at regiment scale. Players move models, measure on the table and make decisions. The app teaches the rules and can run a complete shared-phone battle. A desktop developer playtest view and a seeded command-line runner now sit beside the player companion.

## Purpose and direction

Keep the players’ attention on the table. A commander decides whether to risk a long move, measures it and moves the figures. The phone remembers previous fire, resolves willingness, reports where to stop and schedules the next activation. Success means two people can finish a battle using the phone and the published rules without external bookkeeping or a referee.

The first playable target is a shared phone, two historically compatible forces and a complete offline battle. The developer tools exist to test whether the same decisions give reproducible outcomes and whether unit prices reflect battlefield performance. Prefer a complete, independently tested battle over additional periods or speculative features. Keep the illustrated manual usable on its own.

The seven authorised revisions of 23 December 2026 introduced regiment-scale skirmishers, two fire types, 0–1 stats, status circles, no shot tracking, and Rest that recovers energy as well as morale. They supersede the earlier three-fire-order and magazine rules.

A later authorised pass the same day numbered entrances 1–4, treated unknown cover as none, showed card stats as 1–10 figures, coloured the rout bar from the chosen armies, halved unit prices, and added more Napoleonic armies. Stored stats remain exact 0–1 decimals.

A playtest pass the same day restored a march and move allowance: a unit cannot travel unlimited inches. The companion states how many inches the unit can move toward the destination, from unit type, training, energy and casualties. The Supply leader action is retired. Blocked-entry placement is no longer a separate button.

A later interface pass kept the player screens plain: no accent left borders, less copy, full-row list targets, one loading skeleton, and badges only for exceptions such as a risky order. The developer view shows the internal values the player never sees.

The [gameplay plan](gameplay.md) describes screens, contracts and release evidence. [TASKS.md](../TASKS.md) records what has actually shipped. Review both and this purpose on every change. Record approved changes of direction and their reasons here.

## Established rulings

Use the full chapters for exceptions. Preserve these distinctions in player examples, mechanics tests and simulations.

| Situation | Required behaviour |
| --- | --- |
| Building an army | A standard battle gives each side 100 points. Units and leaders cost points. Choose 2–3 leaders per army. The year limits armies, units and historical leaders. Foot troops fight as regiments. Skirmishers are an independent unit type. Starting energy and casualties affect cost and the number of affected units. Every stat is stored from 0 to 1 and shown as a whole number from 1 to 10. |
| Arrival | Each side has entrances 1–4, preferably on roads. Each unit secretly receives an entrance and enters by March Move. Unknown cover is treated as no cover. |
| Clock and victory | Activations use minutes from the start of battle. The intended 6–12 hours are in-game time. Victory comes from routing 50% of opposing units. |
| Morale | A unit may rout at activation before orders. It may refuse after an order, including partway through a longer move. Leaders never refuse an available order. Rest restores morale and energy. |
| Movement | The companion states a maximum distance in inches from unit type, training, energy and casualties. A March Move has no minimum distance from the enemy. After fire, wait 1–2 hours of battle time. Better-trained units can march sooner. |
| Dice and combat | Attacks and Rally use two player dice and one hidden die. The only fire types are Light Fire and Volley Fire. Charge is a separate action. Defensive fire is optional, improves with charge distance and is unavailable against flank or rear charges. Energy and intensity affect the attacker’s melee bonus. |
| Resources | Reinforce replaces casualties without restoring morale. Rally raises morale. Units do not track remaining shots. Supply is no longer an action. |
| Reinforcement position | Players check that no enemy is closer to the receiving unit’s own board edge than the receiving unit is. Do not automate this tabletop judgement. |
| Leaders | A leader can move 18 inches when not leading a unit. While attached, the only action is Leave a Unit. Light wounds prevent leading. Heavy wounds prevent leading and rallying. Death removes the leader. |

## Player app requirements

- Keep the rulebook available on a phone and offline. Retain the network-first service worker and single-page navigation. Keep secret information out of the opponent’s view, including during device handoffs.
- Filter historical rosters by year and constrain composition. Unit costs have up to two decimal places. Round **up** only when displaying the unit or army total. Avoid text entry. Offer a suggested number and adjustments of −5, −1, +1 and +5.
- Track stats, announce the next activation, and distinguish permitted actions from likely willingness. Show movement guidance in inches. On the unit card, show morale, energy and casualties as coloured circles with a 1–10 figure: green, yellow, red or dark red from the stored 0–1 bands. Casualties invert the scale so a fresh unit is green. Core stats use a ring in the army colour. Army colours stay distinct from the status reds.
- Accept physical 2d6 results or roll in the app. Keep the third die hidden. Prompt for flank or rear charges and explain the reasons for available actions with discreet help.
- Stop activating routed units. The rout bar spans the top of the battle view, starts half and half in the two army colours, and shrinks a side’s colour as that army routs. After each rout the owner is told how many more units can rout before defeat. The initial display does not mean either side has won.

## Mechanics and developer tools

The rules specify relationships, including exponential range falloff, linear degradation of shooting with casualties and polynomial degradation of melee with casualties. The working coefficients are recorded in [model.md](model.md) as `playable-3`. Later balance review can revise those numbers. The desktop developer view and CLI runner are documented in [developer.md](developer.md). Track outstanding work in [TASKS.md](../TASKS.md).

Plan one shared engine so a developer can reproduce a player outcome with the same inputs. Separate random draws from the screen, keep test data identifiable and preserve a replayable record of simulation inputs. A developer-only UI and CLI should compare unit types, stat profiles and point costs. Change one variable at a time, use paired scenarios with sides exchanged, and report uncertainty and unfinished battles. A simulation finding is a reason to review a rule or price. It does not automatically change the game.
