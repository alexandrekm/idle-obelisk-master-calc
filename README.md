# Obelisk Calc

The Idle Obelisk Miner community calculators from the wiki's
[External Resources](https://shminer.miraheze.org/wiki/External_Resources) page, in one
mobile-friendly web app. Each calculator credits and links its original author.

- Inputs save on your device (localStorage).
- Paste your in-game `EXPORTSTATS` once on the **Stats** page; calculators with a
  "Fill from EXPORTSTATS" button read it from there.
- Import `save.dat` on the **Stats** page too. The save has the raw build the export
  omits (contract levels, drone suits, current floor, worlds, obelisk level); the two
  sources merge, and EXPORTSTATS wins when both provide a value.
- Number fields accept game notation (`1.5sxdc`, `326oc`) or scientific (`3.2e45`).

Game icons in `public/icons/` are Idle Obelisk Miner art by Checkbox Team, taken from the
[Idle Obelisk Miner Wiki](https://shminer.miraheze.org/) and credited in the app footer.
Interface icons for things with no game sprite (time, chance, floors) are
[Tabler Icons](https://tabler.io/icons) (MIT License), bundled via Iconify in `src/components/uiIcons.ts`.

## Develop

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # formula checks against the original sheets' values
npm run build   # outputs dist/
```

## Save file

`save.dat` is ASCII hex wrapping a binary container; its `save` entry is UTF-8 INI
text. `src/lib/saveFile.ts` parses it in the browser, and `src/lib/saveData.ts` maps
the fields that overlap EXPORTSTATS. Keep that mapping explicit: EXPORTSTATS supplies
computed multipliers, the save supplies raw levels. The macOS path is
`~/Library/Containers/com.checkbox.idleobeliskminer/Data/Documents/save.dat`.

The **Stats** page's **Backup & transfer** card exports all browser state (calculator
inputs, imported EXPORTSTATS and save.dat) to one JSON file and imports it on another
device. An optional passphrase encrypts the file with AES-GCM; nothing is uploaded.

## Deploy (GitHub Pages)

Push to `main` on GitHub, then in the repo's **Settings → Pages** set **Source** to
**GitHub Actions**. `.github/workflows/deploy.yml` tests, builds and publishes `dist/`.
The build uses relative paths and hash routing, so any repo name works.

## Adding a calculator

Each calculator is a `CalculatorDef` in `src/calculators/` with:

- `sections`: the inputs
- `compute(values)`: returns the outputs, tables and notes

Register it in `src/calculators/index.ts`. Keep the formulas as exported pure functions,
and add a test in `calculators.test.ts` using values the original sheet computed.

## Status

**Ported:** Pickaxe Damage, Skill Points, Obelisk Fight, Contracts & Damage,
Best Floor to Farm (ores and veins), Can I Beat the Next Obelisk? (armor check, fight estimate and blockers), Transmuter vs BoP, Cherry Gem vs D20, Frogger Gem Rate, Gem Income v1 (freebies, lootbugs, Frogger), Bomb Rotation v1, Let's Go Fishing (upgrades, gem enhancements, fishing skill
tree, fish/legendary card farming, gild/tribute spend and legendary reference), Drone
Cards & Shards, Relic Expectations, Late World 3 Checklist, and the five wiki calculators (Drone Grade, Drone
Points, Level Exp, Lootbug Speed, Prestige Points). The **Arch Simulator & Optimizer**
is embedded on its own page (`#/arch-sim`); the page also converts the loaded save into
the optimizer’s `player_state.json` for drag-and-drop into its Import Data box.

**Linked, not ported yet** (shown under "Not ported yet" in the app): Total Resources,
Ore & Bar, Ultimate Gem (remaining tabs: gifts, chests, fishing, Arcanist), Star Gain
Calc & Checklist, Archaeology Calculator, Relic Calculator, Damage Ledger, Event Upgrade Planner. Tools that run on their own
server or as desktop programs (Relic Solver, Event Simulator) stay as links.

### Where the ports differ from the originals

- **Relic Expectations:** the original Data tab skips some rows in its stage sums
  (`SUM(K3:K7)` leaves out row 8; rare totals leave out column M), which double-counts
  some relics and loses others. This port gives out every relic exactly once. The
  sheet's own divine odds came from an Apps Script that isn't in the export; divine
  reroll odds come from Ultimate Gem 2.2's DivineChest Calc and Rody's Relic DLC tabs
  instead, counting divine chests as guaranteed divines.
- **Skill Points:** the freebie count no longer subtracts your shards twice.
- **Contracts:** the last two World 4 upgrades used the wrong cost column in the
  sheet; they now use their own.
- **Let's Go Fishing:** card farming uses the sheet's automatic assignment (every dock
  gets the fisher and all drones) rather than per-dock overrides. The
  "Growth/Million Gems" toggle is not exposed, so enhancement/skill ratings use the
  default Cost/Benefit mode. Account bonuses the save doesn't expose (bundles, bar
  upgrade, statues, stars, idol levels, infernal bonuses) are manual inputs.
- **Can I Beat the Next Obelisk?:** uses the wiki's base HP/armor formulas for the
  next level, the save's current obelisk damage progress, and EXPORTSTATS'
  `obelisk_armor_reduction` as a multiplier (0.28 = 28% of base armor). It includes
  Rock Cake, Primal Meat/Golden Primal Meat, Hamburger/Golden Hamburger and
  workshop levels, contract tiers and a what-if for extra contracts, plus a
  Pickaxe Damage source breakdown and save-based "room to improve" notes. The
  advice is still rule-based; it does not simulate every upgrade path.
