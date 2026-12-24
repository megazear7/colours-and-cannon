# Developer playtest tools

[Gameplay plan](gameplay.md) · [Tasks](../TASKS.md)

Developer tools stay out of the production player build and the offline cache.

## Desktop playtest UI

```sh
npm run dev
```

Open `/dev.html`. The left panel shows exact 0–1 values, percentages, schema and model versions, seed and RNG state, pending facts, move-allowance math, clock math, hidden dice, history and the engine log. The right pane is the normal player view. The layout is desktop-only.

`?dev=1` on the player site does not enable this panel. Production `dist/` contains only `index.html`.

## Command-line trials

Scenario format (`SIM-001`):

```json
{
  "id": "illustrative-1815",
  "year": 1815,
  "seed": 7,
  "runs": 1,
  "sideSwap": false,
  "blue": { "armyId": "france", "leaders": ["napoleon", "ney"], "units": { "fr-line": 2, "fr-voltigeur": 1 } },
  "red": { "armyId": "britain", "leaders": ["wellington", "picton"], "units": { "br-line": 2, "br-rifle": 1 } },
  "policy": "rest-or-move"
}
```

Illustrative values are test data. The runner uses the same engine as the player app.

```sh
npm run simulate -- --scenario fixtures/scenario.json --seed 7 --runs 1
```

Unfinished runs are reported separately from completed victories.
