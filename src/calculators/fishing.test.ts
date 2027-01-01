import { describe, expect, it } from 'vitest';
import {
  computeFishCards, computeFishingStats, enhancementCost, gildSpend, isUpgradeLocked,
  type FarmOptions, type FishingBonuses, type FishingLevels,
} from './fishing';
import { fishingCalc } from './fishing';

const bonuses = (over: Partial<FishingBonuses> = {}): FishingBonuses => ({
  obeliskLevel: 37, activeDock: 0, elixir3x: false, relic5xCount: 0,
  fishBundle: false, polyPotencyBundle: false, legendaryHaulerBundle: false, halfwayPackage: false,
  barDroneBase: 0, workshopDronePower: 0, workshopSushiTicks: 0, challengeShinyMulti: false,
  nibblesLevel: 0, drCoolSkin: false, nibblesQuest: 0, gildedCraft: false, platinumCraft: false,
  cetusLevel: 0, superStarFishLevel: 0, blackHoleT2: false,
  astraeusLevel: 0, poseidonLevel: 0, tethysLevel: 0, aresLevel: 0, pikeOwned: false,
  infernalAngler: 0, infernalNibbles: 0, infernalRod: 0, infernalSushi: 0, infernalTapTap: 0,
  forbiddenSushiUsed: 0, gemsPerHour: 0, fishingRodCard: 0, sushiCard: 0, tapTapCard: 0,
  regularCards: Array(44).fill(0), legendaryCards: Array(11).fill(0), legendaryTributes: Array(11).fill(0),
  ...over,
});

const levels = (over: Partial<FishingLevels> = {}): FishingLevels => ({
  upg: Array(18).fill(0),
  enh: Array(15).fill(0),
  skills: { fwf: 0, lpu: 0, friendship: 0, wtf: 0, motley: 0, completionist: 0 },
  ...over,
});

const farm = (over: Partial<FarmOptions> = {}): FarmOptions => ({
  gameSpeed: 1, lootbugSpawnRate: 1, lootbugTriplePct: 1, lootbugLootMulti: 1, activeHours: 24,
  anglerActive: false, anglerLevel: 0, anglerFuelGrade: 0, ...over,
});

describe('fishing engine', () => {
  it('matches the sheet base values with all levels at zero', () => {
    const s = computeFishingStats(levels(), bonuses());
    expect(s.rodPower).toBe(10);
    expect(s.droneBasePower).toBe(3);
    expect(s.droneCapacity).toBe(0);
    expect(s.fishMultiplier).toBe(1);
    expect(s.tickSpeed).toBe(60);
    expect(s.tickMult).toBe(1);
    expect(s.fishPerSecondIndex).toBeCloseTo(10 / 300, 12);
    expect(s.fishPerHourIndex).toBeCloseTo(120, 9);
  });

  it('matches the sheet growth values for Fishing Rod, Fishing Drone and enhancements', () => {
    const base = computeFishingStats(levels(), bonuses());
    const next = (i: number) => computeFishingStats(levels({ upg: Object.assign(Array(18).fill(0), { [i]: 1 }) }), bonuses());
    expect(next(0).fishPerSecondIndex / base.fishPerSecondIndex - 1).toBeCloseTo(0.2, 10);
    expect(next(1).fishPerSecondIndex / base.fishPerSecondIndex - 1).toBeCloseTo(0.3, 10);
    for (const [i, growth] of [[0, 0.05], [1, 0.3], [2, 0.05]] as const) {
      const e = computeFishingStats(levels({ enh: Object.assign(Array(15).fill(0), { [i]: 1 }) }), bonuses());
      expect(e.fishPerSecondIndex / base.fishPerSecondIndex - 1).toBeCloseTo(growth, 10);
      expect(enhancementCost(i, 0)).toBe([500, 750, 850][i]);
    }
  });

  it('matches the sheet skill growth for Fishing With Friends and Pick Up The Pace', () => {
    const base = computeFishingStats(levels(), bonuses());
    const fwf = computeFishingStats(levels({ skills: { ...levels().skills, fwf: 1 } }), bonuses());
    expect(fwf.fishPerSecondIndex / base.fishPerSecondIndex - 1).toBeCloseTo(1.7295, 10);
    const lpu = computeFishingStats(levels({ skills: { ...levels().skills, lpu: 1 } }), bonuses());
    expect(lpu.fishPerSecondIndex / base.fishPerSecondIndex - 1).toBeCloseTo(0.07627586207, 10);
  });

  it('gates upgrades behind the Boat and Tier 2 Boat upgrades', () => {
    const u = Array(18).fill(0);
    expect(isUpgradeLocked(u, 3)).toBe(true); // Tick Speed needs Boat 1
    expect(isUpgradeLocked(u, 2)).toBe(false);
    u[2] = 1;
    expect(isUpgradeLocked(u, 3)).toBe(false);
    expect(isUpgradeLocked(u, 5)).toBe(true);
    u[2] = 5;
    expect(isUpgradeLocked(u, 12)).toBe(false);
    expect(isUpgradeLocked(u, 13)).toBe(true); // Shiny Multiplier needs T2 Boat 1
    u[12] = 5;
    expect(isUpgradeLocked(u, 17)).toBe(false);
  });

  it('matches the sheet base fish farming cards (Guppy, Lake, auto assignment)', () => {
    const s = computeFishingStats(levels(), bonuses());
    const c = computeFishCards(s, bonuses(), farm());
    const lake = c.docks[0];
    expect(lake.successesPerHour).toBeCloseTo(12.01697143, 6);
    const guppy = lake.fish[0];
    expect(guppy.dropChancePerSuccess).toBeCloseTo(0.1, 10);
    expect(guppy.fishPerSuccess).toBeCloseTo(0.1, 10);
    expect(guppy.fishPerHour).toBeCloseTo(1.201697143, 8);
    expect(guppy.cardChancePerSuccess).toBeCloseTo(0.1 / 1500, 12);
    expect(guppy.cardPerHour).toBeCloseTo(0.0008008372926, 10);
    expect(guppy.avgHours).toBeCloseTo(1 / (guppy.cardChancePerSuccess! * lake.successesPerHour), 8);
    expect(guppy.sushiPerCard).toBeCloseTo(833.8056553, 3);
  });

  it('adds Poseidon base drone power only with a Polychrome Guppy card and Pike', () => {
    const b1 = bonuses({ poseidonLevel: 5 });
    expect(computeFishingStats(levels(), b1).droneBasePower).toBe(3);
    const b2 = bonuses({ poseidonLevel: 5, pikeOwned: true });
    expect(computeFishingStats(levels(), b2).droneBasePower).toBe(3);
    const cards = Array(44).fill(0); cards[0] = 3;
    const b3 = bonuses({ poseidonLevel: 5, pikeOwned: true, regularCards: cards });
    expect(computeFishingStats(levels(), b3).droneBasePower).toBeCloseTo(3 + 1.25, 10);
  });

  it('reports gild/tribute gem spend per dock', () => {
    const g = gildSpend(bonuses(), false);
    expect(g[0].total).toBe(185500);
    expect(g[0].spent).toBe(0);
    const cards = Array(44).fill(0); cards[0] = 2; cards[1] = 2;
    const trib = Array(11).fill(0); trib[0] = 3;
    const lc = Array(11).fill(0); lc[0] = 2;
    const g2 = gildSpend(bonuses({ regularCards: cards, legendaryTributes: trib, legendaryCards: lc }), true);
    expect(g2[0].spent).toBe(1000 + 1250 + 30000 + 25000 + 125000);
    expect(g2[0].amount).toBe(185500 - g2[0].spent);
  });

  it('computes a full result without throwing and includes all tables', () => {
    const r = fishingCalc.compute({
      obeliskLevel: 37, activeDock: '0', gameSpeed: 1, lootbugSpawnRate: 1, lootbugTriplePct: 1,
      lootbugLootMulti: 1, activeHours: 24, upg0: 0, upg1: 0, upg2: 0, gemsPerHour: 1000,
    });
    expect(r.tables?.map((t) => t.title)).toEqual([
      'Fishing upgrades (Tier 1)',
      'Fishing enhancements & skill tree (gems)',
      'Card farming by dock',
      'Fish card rates (11 docks × 4 fish)',
      'Gild & tribute gem spend',
      'Legendary fishing reference (costs, tributes & cards)',
    ]);
    expect(r.tables?.[1].rows[0][4]).toBe('500');
    expect(r.tables?.[3].rows).toHaveLength(44);
  });
});
