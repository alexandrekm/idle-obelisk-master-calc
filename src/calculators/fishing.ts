import { formatBig, formatDuration, formatInt, formatNum, formatPct } from '../lib/format';
import { num, bool, type CalculatorDef, type Field, type Section, type Table, type Values } from '../lib/types';
import {
  CARD_POWER, DOCKS, ENHANCEMENTS, FISH_NAMES, GILD_COSTS, LEGENDARY_FISH, SKILL_COSTS, UPGRADES,
} from './fishingData';

/* ------------------------------------------------------------------ */
/* Sheet inputs                                                        */
/* ------------------------------------------------------------------ */

export interface FishingSkills {
  fwf: number;
  lpu: number;
  friendship: number;
  wtf: number;
  motley: number;
  completionist: number;
}

export interface FishingLevels {
  upg: number[]; // 18
  enh: number[]; // 15
  skills: FishingSkills;
}

export interface FishingBonuses {
  obeliskLevel: number;
  activeDock: number;
  elixir3x: boolean;
  relic5xCount: number;
  fishBundle: boolean;
  polyPotencyBundle: boolean;
  legendaryHaulerBundle: boolean;
  halfwayPackage: boolean;
  barDroneBase: number;
  workshopDronePower: number;
  workshopSushiTicks: number;
  challengeShinyMulti: boolean;
  nibblesLevel: number;
  drCoolSkin: boolean;
  nibblesQuest: number;
  gildedCraft: boolean;
  platinumCraft: boolean;
  cetusLevel: number;
  superStarFishLevel: number;
  blackHoleT2: boolean;
  astraeusLevel: number;
  poseidonLevel: number;
  tethysLevel: number;
  aresLevel: number;
  pikeOwned: boolean;
  infernalAngler: number;
  infernalNibbles: number;
  infernalRod: number;
  infernalSushi: number;
  infernalTapTap: number;
  forbiddenSushiUsed: number;
  gemsPerHour: number;
  fishingRodCard: number;
  sushiCard: number;
  tapTapCard: number;
  regularCards: number[];
  legendaryCards: number[];
  legendaryTributes: number[];
}

export interface FarmOptions {
  gameSpeed: number;
  lootbugSpawnRate: number;
  lootbugTriplePct: number; // 0-100
  lootbugLootMulti: number;
  activeHours: number;
  anglerActive: boolean;
  anglerLevel: number;
  anglerFuelGrade: number;
}

/* ------------------------------------------------------------------ */
/* Main engine (Calculations tab)                                      */
/* ------------------------------------------------------------------ */

export interface FishingStats {
  rodPower: number;
  droneBasePower: number;
  dronePowerMultiplier: number;
  dronePower: number;
  droneCapacity: number;
  fishMultiplier: number;
  shinyChance: number;
  shinyMultiplier: number;
  superShinyChance: number;
  superShinyMultiplier: number;
  t2DockPower: number;
  tickSpeed: number;
  doubleTickChance: number;
  tripleTickChance: number;
  fiveTickChance: number;
  tickMult: number;
  polyMultiplier: number;
  dockTicks: number[];
  fishPerSecondIndex: number;
  fishPerHourIndex: number;
  sushiTicks: number;
  abyssTribute1: boolean;
  legendaryCardCount: number;
  cardCount: number;
  droneT2Factor: number;
}

export function computeFishingStats(levels: FishingLevels, b: FishingBonuses): FishingStats {
  const u = levels.upg;
  const e = levels.enh;
  const s = levels.skills;
  const U = (i: number) => u[i] ?? 0;
  const E = (i: number) => e[i] ?? 0;

  const legendaryCardCount = b.legendaryCards.filter((v) => v > 0).length;
  const cardCount = b.regularCards.reduce((a, v) => a + v, 0) + b.legendaryCards.reduce((a, v) => a + v, 0);
  const abyssTribute1 = (b.legendaryTributes[5] ?? 0) >= 2;

  // Dock tick requirements (Calculations R38:R48, with Abyss Tribute 1 at -10%).
  const abyssFactor = abyssTribute1 ? 0.9 : 1;
  const rawDockTicks = [5, 8, 12, 16, 22, 30 - 2 * s.motley, 40 - E(10) - s.motley, 50 - E(10) - s.motley, 60 - E(10) - s.motley, 70 - E(10) - s.motley, 80 - E(10) - s.motley];
  const dockTicks = rawDockTicks.map((v) => Math.max(1, Math.floor(v * abyssFactor)));

  // Fishing Rod Power (Calculations R3).
  const rodCardFactor = (() => {
    switch (b.fishingRodCard) {
      case 1: return 1.02;
      case 2: return 1.05;
      case 3: return 1.1;
      case 4: return 1 + b.infernalRod / 100;
      default: return 1;
    }
  })();
  const rodPower = Math.round(10 * 1.16 ** U(0)) * (1 + 0.04 * U(5)) * (1 + 0.05 * E(2)) * (1 + 0.1 * s.motley) * rodCardFactor * (1 + 0.1 * (b.halfwayPackage ? 1 : 0));

  // Fishing Drone Base Power (R7).
  const poseidonBonus = (b.regularCards[0] ?? 0) > 2 && b.pikeOwned ? 0.25 * b.poseidonLevel : 0;
  const droneBasePower = 3 + 0.25 * U(10) + poseidonBonus + 0.1 * b.barDroneBase;

  // Drone Power Multiplier (R9).
  const tethysDrone = (b.legendaryCards[0] ?? 0) > 1 ? 1 + 0.0005 * b.tethysLevel : 1;
  const aresDrone = (b.legendaryCards[10] ?? 0) > 0 ? 1 + 0.0001 * b.aresLevel : 1;
  const dronePowerMultiplier =
    (1 + 0.06 * U(6)) *
    (1 + 0.08 * E(4)) *
    (1 + 0.1 * s.fwf) *
    (1 + 0.02 * b.workshopDronePower) *
    (1 + 0.02 * s.completionist * legendaryCardCount) *
    tethysDrone *
    aresDrone *
    (b.obeliskLevel >= 50 ? 1.05 : 1);
  const dronePower = droneBasePower * dronePowerMultiplier;

  // Drone Capacity (R5).
  const aresDrones = (b.legendaryCards[10] ?? 0) > 0 && b.aresLevel > 0 ? 50 : 0;
  const droneCapacity = Math.floor((U(1) + 2 * U(8) + E(1) + 3 * E(9) + 5 * s.fwf + 5 * s.motley + aresDrones) * (1 + 0.05 * U(17)));

  // Fish Multiplier (R14).
  const craftFactor = b.platinumCraft ? 1.4 : b.gildedCraft ? 1.25 : 1;
  const tapTapFactor = (() => {
    switch (b.tapTapCard) {
      case 1: return 1.01;
      case 2: return 1.02;
      case 3: return 1.04;
      case 4: return 1 + b.infernalTapTap / 100;
      default: return 1;
    }
  })();
  const fishMultiplier =
    (1 + 0.03 * U(4)) *
    (1 + 0.05 * E(0)) *
    craftFactor *
    (1 + 0.02 * b.cetusLevel) *
    (1 + 0.1 * (b.legendaryHaulerBundle ? 1 : 0)) *
    (1 + 0.03 * s.fwf + 0.01 * s.wtf * cardCount) *
    (1 + b.superStarFishLevel * 0.0125) *
    (b.obeliskLevel >= 42 ? 1.05 : 1) *
    tapTapFactor;

  // Shiny / Super Shiny (R16, R18, R20, R22).
  const shinyChance = 0.005 * U(9) + 0.001 * s.wtf * cardCount + (b.drCoolSkin ? 0.02 : 0);
  const shinyMultiplier = 5 * (1 + 0.05 * U(13)) * (1 + 0.05 * E(8)) * (1 + 0.03 * b.nibblesLevel) * (b.challengeShinyMulti ? 1.1 : 1);
  const superShinyChance = 0.01 * s.completionist * legendaryCardCount + 0.01 * U(15);
  const superShinyMultiplier = (3 + 0.15 * E(12) + (abyssTribute1 ? 3 : 0)) * ((b.legendaryCards[0] ?? 0) > 1 ? 1 + 0.0005 * b.tethysLevel : 1);

  // Tier 2 Dock Power (R11).
  const t2DockPower =
    (1 + 0.05 * U(14) + 0.05 * E(13)) *
    (1 + 0.03 * s.completionist * legendaryCardCount) *
    (1 + ((b.legendaryCards[0] ?? 0) > 1 ? 0.0005 * b.tethysLevel : 0)) *
    (1 + (b.nibblesQuest > 0 ? 0.05 * b.nibblesQuest + 0.05 : 0)) *
    (1 + (b.blackHoleT2 ? 0.25 : 0)) *
    (1 + (b.legendaryHaulerBundle ? 0.1 : 0)) *
    (1 + b.infernalAngler / 100);

  // Tick Speed & extra ticks (R25, R27, R29, R31).
  const tickSpeed = (60 - 0.5 * U(3) - 0.5 * E(3) - 2 * s.lpu) / (b.elixir3x ? 3 : 1);
  const doubleTickChance = 0.005 * U(7) + 0.005 * E(6) + 0.02 * s.lpu + 0.0003 * b.astraeusLevel + (b.obeliskLevel >= 57 ? 0.05 : 0);
  const tripleTickChance = (b.fishBundle ? 0.1 : 0) + 0.0035 * U(11) + 0.004 * E(11) + 0.01 * s.lpu + 0.01 * b.nibblesLevel;
  const fiveTickChance = 0.02 * b.relic5xCount + (b.legendaryHaulerBundle ? 0.03 : 0) + b.infernalNibbles / 100;
  const p2 = Math.min(1, Math.max(0, doubleTickChance));
  const p3 = Math.min(1, Math.max(0, tripleTickChance));
  const p5 = Math.min(1, Math.max(0, fiveTickChance));
  const q2 = 1 - p2, q3 = 1 - p3, q5 = 1 - p5;
  const tickMult =
    q2 * q3 * q5 +
    2 * p2 * q3 * q5 +
    3 * q2 * p3 * q5 +
    5 * q2 * q3 * p5 +
    6 * p2 * p3 * q5 +
    10 * p2 * q3 * p5 +
    15 * q2 * p3 * p5 +
    30 * p2 * p3 * p5;

  // Poly / Infernal card multiplier (V36).
  const polyMultiplier = (4 + 0.08 * U(16) + 0.1 * E(14)) * (b.polyPotencyBundle ? 1.15 : 1);

  // Sushi ticks (Fish Farming Cards B35).
  const sushiCardBonus = (() => {
    switch (b.sushiCard) {
      case 1: return 5;
      case 2: return 10;
      case 3: return 20;
      case 4: return b.infernalSushi;
      default: return 0;
    }
  })();
  const sushiTicks = 90 + sushiCardBonus + b.workshopSushiTicks + Math.min(10, Math.max(0, b.forbiddenSushiUsed));

  // Baseline Fish/Time index (R36).
  const droneT2Factor = b.activeDock >= 6 ? t2DockPower : 1;
  const powerIndex = (rodPower + droneCapacity * droneBasePower * dronePowerMultiplier) * droneT2Factor;
  const expectedFishValue = fishMultiplier * ((1 - shinyChance) + shinyChance * (1 - superShinyChance) * shinyMultiplier + shinyChance * superShinyChance * shinyMultiplier * superShinyMultiplier);
  const secondsPerDockCompletion = (tickSpeed / Math.max(tickMult, 1e-12)) * dockTicks[Math.min(10, Math.max(0, b.activeDock))];
  const fishPerSecondIndex = powerIndex * expectedFishValue / secondsPerDockCompletion;

  return {
    rodPower, droneBasePower, dronePowerMultiplier, dronePower, droneCapacity, fishMultiplier,
    shinyChance, shinyMultiplier, superShinyChance, superShinyMultiplier, t2DockPower,
    tickSpeed, doubleTickChance, tripleTickChance, fiveTickChance, tickMult, polyMultiplier,
    dockTicks, fishPerSecondIndex, fishPerHourIndex: fishPerSecondIndex * 3600,
    sushiTicks, abyssTribute1, legendaryCardCount, cardCount, droneT2Factor,
  };
}

/* ------------------------------------------------------------------ */
/* Fish Farming Cards tab                                              */
/* ------------------------------------------------------------------ */

export interface FishRate {
  index: number;
  dock: number;
  slot: number;
  name: string;
  cardState: number;
  dropChancePerSuccess: number;
  fishPerSuccess: number;
  fishPerHour: number;
  status: 'farm' | 'gild' | 'done';
  cardChancePerSuccess: number | null;
  cardPerHour: number | null;
  avgHours: number | null;
  sushiPerCard: number | null;
  threshold: number | null;
}

export interface LegendaryRate {
  dock: number;
  name: string;
  cardState: number;
  eligible: boolean;
  status: 'farm' | 'gild' | 'done';
  chancePerSuccess: number | null;
  cardPerHour: number | null;
  avgHours: number | null;
  sushiPerCard: number | null;
}

export interface DockRate {
  dock: number;
  name: string;
  dockTicks: number;
  successesPerHour: number;
  fish: FishRate[];
  legendary: LegendaryRate;
}

export interface CardFarmResult {
  clockTicksPerHour: number;
  lootbugTicksPerHour: number;
  anglerTicksPerHour: number;
  tickEventsPerHour: number;
  anglerBonus: number;
  docks: DockRate[];
  fishPerHour: number[];
}

export function computeFishCards(stats: FishingStats, b: FishingBonuses, farm: FarmOptions): CardFarmResult {
  const gameSpeed = Math.max(1e-9, farm.gameSpeed || 1);
  const spawnRate = farm.lootbugSpawnRate || 0;
  const triple = Math.min(1, Math.max(0, farm.lootbugTriplePct / 100));
  const lootMulti = farm.lootbugLootMulti || 0;
  const activeFrac = Math.min(1, Math.max(0, farm.activeHours / 24));

  const clockTicksPerHour = 3600 / Math.max(0.001, stats.tickSpeed);
  // Sheet B50: (1h / (20min / game speed / spawn rate)) * (3 * min(triple, 1)) * (11/140) * (12 * loot multi) * active fraction.
  const lootbugTicksPerHour = 3 * gameSpeed * spawnRate * (3 * triple) * (11 / 140) * (12 * lootMulti) * activeFrac;

  const anglerFinalSeconds = Math.max(1, (19 * 60 - 40 * farm.anglerLevel) / gameSpeed);
  const anglerTicksPerHour = farm.anglerActive ? (2 + 0.04 + 0.04 * farm.anglerFuelGrade) * (3600 / anglerFinalSeconds) : 0;
  const tickEventsPerHour = (clockTicksPerHour + lootbugTicksPerHour + anglerTicksPerHour) * stats.tickMult;

  const anglerBonus = farm.anglerActive ? 1 + (0.02 + 0.02 * farm.anglerFuelGrade) : 1;
  const sushiSuccessPerDock = (stats.sushiTicks * stats.tickMult);
  const fishPerHour: number[] = [];

  const docks: DockRate[] = DOCKS.map((dockName, dock) => {
    const dockTicks = stats.dockTicks[dock];
    const successesPerHour = tickEventsPerHour / dockTicks;
    const t2 = dock >= 6 ? stats.t2DockPower : 1;
    const fish: FishRate[] = [];
    const regularDropChances: number[] = [];

    for (let slot = 0; slot < 4; slot++) {
      const index = dock * 4 + slot;
      const cardState = Math.min(4, Math.max(0, Math.round(b.regularCards[index] ?? 0)));
      const power = CARD_POWER[index];
      const dropChance = Math.min(9.99, (stats.rodPower + stats.droneCapacity * stats.dronePower) / power * t2);
      regularDropChances.push(dropChance);
      const stateMultiplier = cardState === 0 ? 1 : cardState === 1 ? 1.5 : cardState === 2 ? 2 : stats.polyMultiplier;
      const fishBase = dropChance * stats.fishMultiplier * stateMultiplier;
      const shiny = fishBase * stats.shinyMultiplier;
      const superShiny = shiny * stats.superShinyMultiplier;
      const fishPerSuccess =
        (1 - stats.shinyChance) * fishBase +
        stats.shinyChance * (1 - stats.superShinyChance) * shiny +
        stats.shinyChance * stats.superShinyChance * superShiny;
      const fishHr = fishPerSuccess * successesPerHour;
      fishPerHour[index] = fishHr;

      let status: FishRate['status'] = 'farm';
      let threshold: number | null = null;
      if (cardState === 1) status = 'gild';
      else if (cardState === 4) status = 'done';
      else if (cardState === 0) threshold = (index < 24 ? 1500 : 150000) * 1.1 ** index;
      else if (cardState === 2) threshold = (index < 24 ? 15000 : 1500000) * 1.1 ** index;
      else if (cardState === 3) threshold = index < 24 ? 1e11 : 2e11;

      let cardChancePerSuccess: number | null = null;
      let cardPerHour: number | null = null;
      let avgHours: number | null = null;
      let sushiPerCard: number | null = null;
      if (threshold != null) {
        cardChancePerSuccess = fishPerSuccess / threshold;
        cardPerHour = 1 - (1 - cardChancePerSuccess) ** successesPerHour;
        avgHours = 1 / (cardChancePerSuccess * successesPerHour);
        const successesPerSushi = sushiSuccessPerDock / dockTicks;
        sushiPerCard = 1 / (1 - (1 - cardChancePerSuccess) ** successesPerSushi);
      }

      fish.push({
        index, dock, slot, name: FISH_NAMES[index], cardState, dropChancePerSuccess: dropChance,
        fishPerSuccess, fishPerHour: fishHr, status, cardChancePerSuccess, cardPerHour, avgHours, sushiPerCard, threshold,
      });
    }

    // Legendary fish card (H7/H19 in the sheet).
    const eligible = fish.every((f) => f.cardState >= 3);
    const baseLegendaryDrop = eligible ? Math.trunc(Math.round(regularDropChances[3] * 100) / 100) : 0;
    const legStateRaw = Math.min(4, Math.max(0, Math.round(b.legendaryCards[dock] ?? 0)));
    let legStatus: LegendaryRate['status'] = 'farm';
    let legChance: number | null = null;
    let legPerHour: number | null = null;
    let legAvg: number | null = null;
    let legSushi: number | null = null;
    if (legStateRaw === 1) legStatus = 'gild';
    else if (legStateRaw === 4) legStatus = 'done';
    else if (baseLegendaryDrop > 0) {
      legChance = baseLegendaryDrop * anglerBonus / 150000;
      if (legStateRaw === 3) legChance /= 3;
      legPerHour = 1 - (1 - legChance) ** successesPerHour;
      legAvg = 1 / (legChance * successesPerHour);
      legSushi = 1 / (1 - (1 - legChance) ** (sushiSuccessPerDock / dockTicks));
    }

    return {
      dock, name: dockName, dockTicks, successesPerHour, fish,
      legendary: {
        dock, name: LEGENDARY_FISH[dock]?.name ?? '', cardState: legStateRaw, eligible, status: legStatus,
        chancePerSuccess: legChance, cardPerHour: legPerHour, avgHours: legAvg, sushiPerCard: legSushi,
      },
    };
  });

  return { clockTicksPerHour, lootbugTicksPerHour, anglerTicksPerHour, tickEventsPerHour, anglerBonus, docks, fishPerHour };
}

/* ------------------------------------------------------------------ */
/* Costs, gild/tribute spend and rankings                              */
/* ------------------------------------------------------------------ */

export function enhancementCost(index: number, level: number): number {
  const base = [500, 750, 850, 1000, 1150, 1250, 1450, 1750, 1950, 2450, 15000, 4450, 5550, 7550, 9550][index] ?? 0;
  const step = [500, 500, 750, 750, 850, 950, 1050, 1125, 1325, 1775, 5000, 3475, 4250, 4950, 6250][index] ?? 0;
  if (index === 0) return Math.min(99999, 500 + 500 * level);
  return base + step * level;
}

export function isUpgradeLocked(upg: number[], index: number): boolean {
  const boat = upg[2] ?? 0;
  const t2 = upg[12] ?? 0;
  if (index === 12) return boat < 5;
  if (index >= 13) return t2 < index - 12;
  if (index >= 3 && index <= 4) return boat < 1;
  if (index >= 5 && index <= 6) return boat < 2;
  if (index >= 7 && index <= 8) return boat < 3;
  if (index >= 9 && index <= 11) return boat < 4;
  return false;
}

export function isEnhancementLocked(upg: number[], index: number): boolean {
  const boat = upg[2] ?? 0;
  const t2 = upg[12] ?? 0;
  if (index >= 10) return t2 < index - 9; // 10 -> T2 boat 1, 11 -> 2, 12 -> 3, 13 -> 4, 14 -> 5
  if (index >= 3 && index <= 4) return boat < 1;
  if (index === 5) return boat < 1;
  if (index === 6) return boat < 2;
  if (index === 7) return boat < 3;
  if (index === 8) return boat < 4;
  if (index === 9) return boat < 5;
  return false;
}

export function gildSpend(b: FishingBonuses, gemsLeft: boolean) {
  return DOCKS.map((dock, i) => {
    const c = GILD_COSTS[i];
    const regs = [0, 1, 2, 3].map((j) => b.regularCards[i * 4 + j] ?? 0);
    let spent = 0;
    regs.forEach((v, j) => { if (v >= 2) spent += c[j]; });
    if ((b.legendaryCards[i] ?? 0) >= 2) spent += c[4];
    const tribute = b.legendaryTributes[i] ?? 0;
    if (tribute >= 2) spent += c[5];
    if (tribute >= 3) spent += c[6];
    const total = c.reduce((a, x) => a + x, 0);
    return { dock, name: dock, spent, total, amount: gemsLeft ? Math.max(0, total - spent) : total };
  });
}

const cardStateOptions = [
  { value: '0', label: '0 — none' },
  { value: '1', label: '1 — normal' },
  { value: '2', label: '2 — gilded' },
  { value: '3', label: '3 — polychrome' },
  { value: '4', label: '4 — infernal' },
];

function readLevels(v: Values): FishingLevels {
  return {
    upg: Array.from({ length: 18 }, (_, i) => Math.max(0, Math.round(num(v, `upg${i}`)))),
    enh: Array.from({ length: 15 }, (_, i) => Math.max(0, Math.round(num(v, `enh${i}`)))),
    skills: {
      fwf: Math.max(0, Math.round(num(v, 'skillFwf'))),
      lpu: Math.max(0, Math.round(num(v, 'skillLpu'))),
      friendship: Math.max(0, Math.round(num(v, 'skillFriendship'))),
      wtf: Math.max(0, Math.round(num(v, 'skillWtf'))),
      motley: Math.max(0, Math.round(num(v, 'skillMotley'))),
      completionist: Math.max(0, Math.round(num(v, 'skillComplet'))),
    },
  };
}

function readBonuses(v: Values): FishingBonuses {
  return {
    obeliskLevel: num(v, 'obeliskLevel'),
    activeDock: Math.min(10, Math.max(0, Math.round(num(v, 'activeDock')))),
    elixir3x: bool(v, 'elixir3x'),
    relic5xCount: num(v, 'relic5xCount'),
    fishBundle: bool(v, 'fishBundle'),
    polyPotencyBundle: bool(v, 'polyPotencyBundle'),
    legendaryHaulerBundle: bool(v, 'legendaryHaulerBundle'),
    halfwayPackage: bool(v, 'halfwayPackage'),
    barDroneBase: num(v, 'barDroneBase'),
    workshopDronePower: num(v, 'workshopDronePower'),
    workshopSushiTicks: num(v, 'workshopSushiTicks'),
    challengeShinyMulti: bool(v, 'challengeShinyMulti'),
    nibblesLevel: num(v, 'nibblesLevel'),
    drCoolSkin: bool(v, 'drCoolSkin'),
    nibblesQuest: num(v, 'nibblesQuest'),
    gildedCraft: bool(v, 'gildedCraft'),
    platinumCraft: bool(v, 'platinumCraft'),
    cetusLevel: num(v, 'cetusLevel'),
    superStarFishLevel: num(v, 'superStarFishLevel'),
    blackHoleT2: bool(v, 'blackHoleT2'),
    astraeusLevel: num(v, 'astraeusLevel'),
    poseidonLevel: num(v, 'poseidonLevel'),
    tethysLevel: num(v, 'tethysLevel'),
    aresLevel: num(v, 'aresLevel'),
    pikeOwned: bool(v, 'pikeOwned'),
    infernalAngler: num(v, 'infernalAngler'),
    infernalNibbles: num(v, 'infernalNibbles'),
    infernalRod: num(v, 'infernalRod'),
    infernalSushi: num(v, 'infernalSushi'),
    infernalTapTap: num(v, 'infernalTapTap'),
    forbiddenSushiUsed: num(v, 'forbiddenSushiUsed'),
    gemsPerHour: num(v, 'gemsPerHour'),
    fishingRodCard: Math.round(num(v, 'fishingRodCard')),
    sushiCard: Math.round(num(v, 'sushiCard')),
    tapTapCard: Math.round(num(v, 'tapTapCard')),
    regularCards: Array.from({ length: 44 }, (_, i) => num(v, `card${i}`)),
    legendaryCards: Array.from({ length: 11 }, (_, i) => num(v, `legCard${i}`)),
    legendaryTributes: Array.from({ length: 11 }, (_, i) => num(v, `legTrib${i}`)),
  };
}

function readFarm(v: Values): FarmOptions {
  return {
    gameSpeed: num(v, 'gameSpeed'),
    lootbugSpawnRate: num(v, 'lootbugSpawnRate'),
    lootbugTriplePct: num(v, 'lootbugTriplePct'),
    lootbugLootMulti: num(v, 'lootbugLootMulti'),
    activeHours: num(v, 'activeHours'),
    anglerActive: bool(v, 'anglerActive'),
    anglerLevel: num(v, 'anglerLevel'),
    anglerFuelGrade: num(v, 'anglerFuelGrade'),
  };
}

/* ------------------------------------------------------------------ */
/* Calculator definition                                               */
/* ------------------------------------------------------------------ */

const upgradeFields: Field[] = UPGRADES.map((u, i) => ({
  kind: 'number', id: `upg${i}`, label: u.name, default: 0, min: 0, max: u.max, step: 1,
  statArray: ['fishing_upgrades_array', i + 1],
}));

const enhancementFields: Field[] = ENHANCEMENTS.map((e, i) => ({
  kind: 'number', id: `enh${i}`, label: e.name, default: 0, min: 0, max: e.max, step: 1,
  statArray: ['fishing_enhance_array', i + 1],
}));

const cardFields: Field[] = FISH_NAMES.map((name, i) => ({
  kind: 'number', id: `card${i}`, label: `${DOCKS[Math.floor(i / 4)]} · ${name}`, default: 0, min: 0, max: 4, step: 1,
  statArray: ['fishing_regular_card_array', i + 1],
  help: '0 none · 1 normal · 2 gilded · 3 polychrome · 4 infernal',
}));

const legendaryCardFields: Field[] = LEGENDARY_FISH.map((l, i) => ({
  kind: 'number', id: `legCard${i}`, label: `${DOCKS[i]} · ${l.name}`, default: 0, min: 0, max: 4, step: 1,
  statArray: ['fishing_legendary_card_levels_array', i + 1],
  help: 'Legendary card state: 0 none · 1 normal · 2 gilded · 3 polychrome · 4 infernal',
}));

const legendaryTributeFields: Field[] = LEGENDARY_FISH.map((l, i) => ({
  kind: 'number', id: `legTrib${i}`, label: `${DOCKS[i]} · ${l.name}`, default: 0, min: 0, max: 3, step: 1,
  statArray: ['fishing_legendary_tribute_levels_array', i + 1],
  help: '0 none · 1 unlocked · 2 tribute 1 done · 3 tribute 2 done',
}));

const sections: Section[] = [
  {
    title: 'Fishing upgrades',
    icon: 'misc-fishing-rod.png',
    note: 'Green cells in the sheet. Levels auto-fill from the save/export; tweak one to test the next purchase.',
    fields: upgradeFields,
  },
  {
    title: 'Fishing enhancements',
    icon: 'gem.png',
    collapsed: true,
    fields: enhancementFields,
  },
  {
    title: 'Fishing skill tree',
    icon: 'skill-tree-button.png',
    collapsed: true,
    fields: [
      { kind: 'number', id: 'skillFwf', label: 'Fishing With Friends', default: 0, min: 0, max: 3, step: 1, stat: 'save_skill_fwf' },
      { kind: 'number', id: 'skillLpu', label: "Let's Pick Up The Pace", default: 0, min: 0, max: 3, step: 1, stat: 'save_skill_lpu' },
      { kind: 'number', id: 'skillFriendship', label: 'Friendship Ended With Tier 1 Items', default: 0, min: 0, max: 3, step: 1, stat: 'save_skill_friendship' },
      { kind: 'number', id: 'skillWtf', label: 'With This Fish I Summon Two More Fish', default: 0, min: 0, max: 3, step: 1, stat: 'save_skill_wtf' },
      { kind: 'number', id: 'skillMotley', label: 'Motley School', default: 0, min: 0, max: 3, step: 1, stat: 'save_skill_motley' },
      { kind: 'number', id: 'skillComplet', label: 'Completionist Gatekeeper', default: 0, min: 0, max: 3, step: 1, stat: 'save_skill_completionist' },
    ],
  },
  {
    title: 'Dock & account bonuses',
    icon: 'telescope.png',
    collapsed: true,
    note: 'Blue overwrite cells from the sheet. Auto-filled where the save/export exposes them; set the rest from your account.',
    fields: [
      { kind: 'number', id: 'obeliskLevel', label: 'Obelisk level', default: 37, min: 0, step: 1, stat: 'obelisk_level' },
      { kind: 'select', id: 'activeDock', label: 'Active dock', default: '0', options: DOCKS.map((d, i) => ({ value: String(i), label: d })) },
      { kind: 'bool', id: 'elixir3x', label: 'Elixir: Fishing 3x tick rate active', default: false },
      { kind: 'number', id: 'relic5xCount', label: 'Fishing Ticks 5x Chance relics', default: 0, min: 0, max: 21, step: 1, help: 'Each adds 2% 5x tick chance.' },
      { kind: 'bool', id: 'fishBundle', label: 'Fish Bundle (store)', default: false, help: '+10% triple tick chance.' },
      { kind: 'bool', id: 'polyPotencyBundle', label: 'Polychrome Potency Bundle', default: false, help: '×1.15 Poly/Infernal card multiplier.' },
      { kind: 'bool', id: 'legendaryHaulerBundle', label: 'Legendary Hauler Bundle', default: false, help: 'Fish multi +10%, T2 dock power +10%, 5x tick chance +3%.' },
      { kind: 'bool', id: 'halfwayPackage', label: 'Halfway Package', default: false, help: 'Rod power +10%.' },
      { kind: 'number', id: 'barDroneBase', label: 'Bar upgrade: Fishing Drone Base Power level', default: 0, min: 0, step: 1, help: '+0.1 base drone power per level.' },
      { kind: 'number', id: 'workshopDronePower', label: 'Workshop: Fishing Drone Power level', default: 0, min: 0, step: 1, help: '+2% drone power per level.' },
      { kind: 'number', id: 'workshopSushiTicks', label: 'Workshop: Sushi Fishing Ticks level', default: 0, min: 0, step: 1, help: '+1 sushi tick per level.' },
      { kind: 'bool', id: 'challengeShinyMulti', label: 'Challenge reward: Shiny fish multiplier +10%', default: false },
      { kind: 'number', id: 'nibblesLevel', label: 'Mr Nibbles pet level', default: 0, min: 0, max: 25, step: 1, stat: 'save_pet_nibbles_level' },
      { kind: 'bool', id: 'drCoolSkin', label: 'Dr Cool pet skin (+2% shiny chance)', default: false, stat: 'save_pet_nibbles_drcool' },
      { kind: 'number', id: 'nibblesQuest', label: 'Mr Nibbles quest rank (0 = locked)', default: 0, min: 0, max: 20, step: 1, stat: 'save_pet_nibbles_quest' },
      { kind: 'bool', id: 'gildedCraft', label: 'Gilded Statue of Craftmanship', default: false },
      { kind: 'bool', id: 'platinumCraft', label: 'Platinum Statue of Craftmanship', default: false },
      { kind: 'number', id: 'cetusLevel', label: 'Cetus star level', default: 0, min: 0, step: 1 },
      { kind: 'number', id: 'superStarFishLevel', label: 'Super Star: Fish Income Multiplier level', default: 0, min: 0, step: 1 },
      { kind: 'bool', id: 'blackHoleT2', label: 'Black Hole ≥ 10 (T2 dock power +25%)', default: false },
      { kind: 'number', id: 'astraeusLevel', label: 'Astraeus idol level', default: 0, min: 0, step: 1 },
      { kind: 'number', id: 'poseidonLevel', label: 'Poseidon idol level', default: 0, min: 0, step: 1 },
      { kind: 'number', id: 'tethysLevel', label: 'Tethys idol level', default: 0, min: 0, step: 1 },
      { kind: 'number', id: 'aresLevel', label: 'Ares idol level', default: 0, min: 0, step: 1 },
      { kind: 'bool', id: 'pikeOwned', label: 'Pike item owned', default: false, help: 'Needed for Poseidon base drone power (also needs Polychrome Guppy card).' },
      { kind: 'number', id: 'infernalAngler', label: 'Infernal Angler bonus', default: 0, min: 0, step: 0.1, suffix: '%' },
      { kind: 'number', id: 'infernalNibbles', label: 'Infernal Mr Nibbles bonus', default: 0, min: 0, step: 0.1, suffix: '%' },
      { kind: 'number', id: 'infernalRod', label: 'Infernal Fishing Rod bonus', default: 0, min: 0, step: 0.1, suffix: '%' },
      { kind: 'number', id: 'infernalSushi', label: 'Infernal Sushi bonus', default: 0, min: 0, step: 0.1, suffix: '%' },
      { kind: 'number', id: 'infernalTapTap', label: 'Infernal Tap Tap bonus', default: 0, min: 0, step: 0.1, suffix: '%' },
      { kind: 'number', id: 'forbiddenSushiUsed', label: 'Forbidden sushi eaten (up to 10 bonus ticks)', default: 0, min: 0, max: 50, step: 1, stat: 'forbidden_sushi_eaten' },
      { kind: 'number', id: 'gemsPerHour', label: 'Gems per hour (for enhancement time)', default: 0, min: 0, big: true },
      { kind: 'select', id: 'fishingRodCard', label: 'Fishing Rod misc card', default: '0', options: cardStateOptions },
      { kind: 'select', id: 'sushiCard', label: 'Sushi misc card', default: '0', options: cardStateOptions },
      { kind: 'select', id: 'tapTapCard', label: 'Tap Tap misc card', default: '0', options: cardStateOptions },
    ],
  },
  {
    title: 'Fish cards (regular)',
    icon: 'cardicon.png',
    collapsed: true,
    note: 'Card states for the 44 regular fish. Auto-filled from the save/export.',
    fields: cardFields,
  },
  {
    title: 'Legendary cards & tributes',
    icon: 'misc-fishing-rod.png',
    collapsed: true,
    fields: [...legendaryCardFields, ...legendaryTributeFields],
  },
  {
    title: 'Card farming simulation',
    icon: 'auto-bomber.png',
    collapsed: true,
    note: 'Used by the Fish Farming Cards table. Assignment is automatic (every dock gets the fisher and all drones), matching the sheet default.',
    fields: [
      { kind: 'number', id: 'gameSpeed', label: 'Game speed', default: 1, min: 0.01, step: 0.01, stat: 'game_speed_multi' },
      { kind: 'number', id: 'lootbugSpawnRate', label: 'Lootbug spawn rate', default: 1, min: 0, step: 0.01, stat: 'lootbug_spawn_rate' },
      { kind: 'number', id: 'lootbugTriplePct', label: 'Lootbug triple chance', default: 0, min: 0, max: 100, step: 0.1, suffix: '%', stat: 'lootbug_triple_chance' },
      { kind: 'number', id: 'lootbugLootMulti', label: 'Lootbug loot multiplier', default: 1, min: 0, step: 0.01, stat: 'lootbug_loot_multi' },
      { kind: 'number', id: 'activeHours', label: 'Active playtime', default: 24, min: 0, max: 24, step: 0.5, suffix: 'h' },
      { kind: 'bool', id: 'anglerActive', label: 'Angler Drone equipped and fueled', default: false, stat: 'is_drone_angler_equipped_and_fueled' },
      { kind: 'number', id: 'anglerLevel', label: 'Angler Drone suit level', default: 0, min: 0, max: 29, step: 1 },
      { kind: 'number', id: 'anglerFuelGrade', label: 'Angler fuel grade', default: 0, min: 0, step: 1, stat: 'angler_fuel_grade' },
    ],
  },
];

const DOCK_NAMES = DOCKS;

export const fishingCalc: CalculatorDef = {
  id: 'fishing',
  icon: 'misc-fishing-rod.png',
  title: "Let's Go Fishing",
  category: 'Gems',
  summary: 'Port of the Let\'s Go Fishing sheet: ranks fishing upgrades, gem enhancements and skill nodes, and simulates fish/card farming on every dock.',
  source: {
    name: "Let's Go Fishing v3.3.3",
    url: 'https://docs.google.com/spreadsheets/d/1HcEtCtFqJp4zIG9xg-jMf1JaDdPGO6EqV0Fk2GEff_E/edit?usp=sharing',
  },
  keywords: ['fishing', 'fish', 'dock', 'cards', 'legendary', 'sushi', 'enhance', 'rod', 'drone'],
  sections,
  compute(v) {
    const levels = readLevels(v);
    const bonuses = readBonuses(v);
    const farm = readFarm(v);
    const base = computeFishingStats(levels, bonuses);
    const cards = computeFishCards(base, bonuses, farm);

    // --- Upgrades table ---
    type UpgradeCalc = {
      i: number; name: string; level: number; max: number; status: string; growth: number | null;
      cost: number | null; fishIndex: number | null; fishHr: number | null; hours: number | null; rank: number | null;
    };
    const upRows: UpgradeCalc[] = UPGRADES.map((u, i) => {
      const level = levels.upg[i];
      const locked = isUpgradeLocked(levels.upg, i);
      const max = level >= u.max;
      if (locked) return { i, name: u.name, level, max: u.max, status: 'Locked', growth: null, cost: null, fishIndex: null, fishHr: null, hours: null, rank: null };
      if (max) return { i, name: u.name, level, max: u.max, status: 'MAX', growth: null, cost: null, fishIndex: null, fishHr: null, hours: null, rank: null };
      const row = u.costs[level];
      const cost = row?.cost ?? null;
      const fishIndex = row?.fish ?? null;
      const fishHr = fishIndex != null ? cards.fishPerHour[fishIndex] ?? 0 : null;
      const hours = cost != null && fishHr != null && fishHr > 0 ? cost / fishHr : null;
      if (i === 2 || i === 12) {
        // Boat upgrades unlock docks; the sheet leaves their growth/rank blank.
        return { i, name: u.name, level, max: u.max, status: 'Unlocks docks', growth: null, cost, fishIndex, fishHr, hours, rank: null };
      }
      const next = { ...levels, upg: levels.upg.map((x, j) => (j === i ? x + 1 : x)) };
      const ns = computeFishingStats(next, bonuses);
      const growth = ns.fishPerSecondIndex / base.fishPerSecondIndex - 1;
      return { i, name: u.name, level, max: u.max, status: 'Available', growth, cost, fishIndex, fishHr, hours, rank: null };
    });
    const upRanked = upRows.filter((r) => r.growth != null).sort((a, b) => (b.growth ?? 0) - (a.growth ?? 0));
    upRanked.forEach((r, idx) => { r.rank = idx + 1; });

    // --- Enhancements & skills ---
    type EnhCalc = {
      key: string; name: string; level: number; max: number; status: string; growth: number | null;
      cost: number | null; rating: number | null; hours: number | null; rank: number | null; note?: string;
    };
    const enhRows: EnhCalc[] = ENHANCEMENTS.map((e, i) => {
      const level = levels.enh[i];
      const locked = isEnhancementLocked(levels.upg, i);
      if (locked) return { key: `enh${i}`, name: e.name, level, max: e.max, status: 'Locked', growth: null, cost: null, rating: null, hours: null, rank: null };
      if (level >= e.max) return { key: `enh${i}`, name: e.name, level, max: e.max, status: 'MAX', growth: null, cost: null, rating: null, hours: null, rank: null };
      const next = { ...levels, enh: levels.enh.map((x, j) => (j === i ? x + 1 : x)) };
      const ns = computeFishingStats(next, bonuses);
      const growth = ns.fishPerSecondIndex / base.fishPerSecondIndex - 1;
      const cost = enhancementCost(i, level);
      const rating = growth / cost;
      const hours = bonuses.gemsPerHour > 0 ? cost / bonuses.gemsPerHour : null;
      const note = i === 5 ? 'Token multiplier — not fish/time' : i === 7 ? 'Notice chance — not fish/time' : i === 14 ? 'Poly card multiplier — card drops only' : undefined;
      return { key: `enh${i}`, name: e.name, level, max: e.max, status: 'Available', growth, cost, rating, hours, rank: null, note };
    });

    const skillDefs: { key: keyof FishingSkills; name: string; prereq?: { key: keyof FishingSkills; label: string }; unlocksMotley?: boolean }[] = [
      { key: 'fwf', name: 'Fishing With Friends' },
      { key: 'lpu', name: "Let's Pick Up The Pace" },
      { key: 'friendship', name: 'Friendship Ended With Tier 1 Items', prereq: { key: 'fwf', label: 'Fishing With Friends 1' }, unlocksMotley: true },
      { key: 'wtf', name: 'With This Fish I Summon Two More Fish', prereq: { key: 'lpu', label: "Let's Pick Up The Pace 1" } },
      { key: 'motley', name: 'Motley School', prereq: { key: 'friendship', label: 'Friendship Ended With Tier 1 Items 1' } },
      { key: 'completionist', name: 'Completionist Gatekeeper', prereq: { key: 'wtf', label: 'With This Fish I Summon Two More Fish 1' } },
    ];
    const skillRows: EnhCalc[] = skillDefs.map((def) => {
      const level = levels.skills[def.key];
      const max = 3;
      const locked = def.prereq ? levels.skills[def.prereq.key] < 1 : false;
      if (locked) return { key: def.key, name: def.name, level, max, status: `Locked (need ${def.prereq?.label})`, growth: null, cost: null, rating: null, hours: null, rank: null };
      if (level >= max) return { key: def.key, name: def.name, level, max, status: 'MAX', growth: null, cost: null, rating: null, hours: null, rank: null };
      const costs = SKILL_COSTS[def.key];
      const cost = costs[level] ?? null;
      if (def.unlocksMotley) {
        // Sheet row 42: combined rating for buying Friendship + Motley together.
        const motleyLevel = levels.skills.motley;
        const next = { ...levels, skills: { ...levels.skills, friendship: level + 1, motley: Math.min(3, motleyLevel + 1) } };
        const ns = computeFishingStats(next, bonuses);
        const growth = ns.fishPerSecondIndex / base.fishPerSecondIndex - 1;
        const motleyCost = motleyLevel < 3 ? SKILL_COSTS.motley[motleyLevel] : 0;
        const combined = (cost ?? 0) + (motleyLevel < 3 ? motleyCost : 0);
        const rating = growth / combined;
        const hours = bonuses.gemsPerHour > 0 ? combined / bonuses.gemsPerHour : null;
        return { key: def.key, name: def.name, level, max, status: 'Available', growth, cost: combined, rating, hours, rank: null, note: 'Combined Friendship + Motley School cost' };
      }
      const next = { ...levels, skills: { ...levels.skills, [def.key]: level + 1 } };
      const ns = computeFishingStats(next, bonuses);
      const growth = ns.fishPerSecondIndex / base.fishPerSecondIndex - 1;
      const rating = cost && cost > 0 ? growth / cost : null;
      const hours = bonuses.gemsPerHour > 0 && cost ? cost / bonuses.gemsPerHour : null;
      const note = def.key === 'friendship' || def.key === 'completionist' && base.legendaryCardCount === 0
        ? (def.key === 'friendship' ? 'Unlocks Motley School; direct effect is items/notices' : 'Needs legendary cards owned for its fishing bonuses')
        : undefined;
      return { key: def.key, name: def.name, level, max, status: 'Available', growth, cost, rating, hours, rank: null, note };
    });

    // Combined rating rank across enhancements + skills, matching the sheet's AK24:AK45 pool.
    const ratingPool = [...enhRows, ...skillRows].filter((r) => r.rating != null && (r.rating ?? 0) > 0).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    ratingPool.forEach((r, idx) => { r.rank = idx + 1; });

    // --- Gild/tribute spend ---
    const gild = gildSpend(bonuses, false);
    const gildLeft = gildSpend(bonuses, true);
    const totalGild = gild.reduce((a, g) => a + g.total, 0);
    const totalSpent = gild.reduce((a, g) => a + g.spent, 0);

    // --- Outputs ---
    const topUpgrade = upRanked.find((r) => r.rank === 1 && r.growth != null);
    const topEnh = ratingPool[0];
    const outputs = [
      {
        label: 'Top upgrade by growth',
        value: topUpgrade ? `${topUpgrade.name} (+${formatPct(topUpgrade.growth ?? 0, 2)})` : 'None available',
        tone: 'primary' as const,
        help: 'Unlocked upgrade with the largest immediate fish/time increase, matching the sheet\'s 🏆 column.',
      },
      {
        label: 'Top enhancement / skill',
        value: topEnh ? `${topEnh.name} (${formatPct(topEnh.growth ?? 0, 2)} for ${formatBig(topEnh.cost ?? 0)} gems)` : 'None available',
        help: 'Best growth per gem across the Enhance and Skill Tree rows.',
      },
      { label: 'Fish/time index', value: formatNum(base.fishPerHourIndex, 2), help: 'Sheet R36 × 3600. Used to rank growth; it is not divided by a specific fish\'s power rating.' },
      { label: 'Fish multiplier', value: formatNum(base.fishMultiplier, 3) },
      { label: 'Fishing rod power', value: formatNum(base.rodPower, 2) },
      { label: 'Drone power (each)', value: formatNum(base.dronePower, 3), help: `${formatNum(base.droneBasePower, 2)} base × ${formatNum(base.dronePowerMultiplier, 3)} multiplier` },
      { label: 'Drone capacity', value: formatInt(base.droneCapacity) },
      { label: 'Tick speed', value: formatDuration(base.tickSpeed) },
      { label: 'Expected ticks / bar', value: formatNum(base.tickMult, 3) },
      { label: 'Shiny chance', value: formatPct(base.shinyChance, 2) },
      { label: 'Shiny multiplier', value: formatNum(base.shinyMultiplier, 2) },
      { label: 'Super shiny chance', value: formatPct(base.superShinyChance, 3) },
      { label: 'Super shiny multiplier', value: formatNum(base.superShinyMultiplier, 2) },
      { label: 'Tier 2 dock power', value: formatNum(base.t2DockPower, 4) },
      { label: 'Poly card multiplier', value: formatNum(base.polyMultiplier, 3) },
      { label: 'Gems spent on gilds/tributes', value: `${formatBig(totalSpent)} / ${formatBig(totalGild)}`, help: `Gems left: ${formatBig(gildLeft.reduce((a, g) => a + g.amount, 0))}` },
    ];

    // --- Tables ---
    const upgradeTable: Table = {
      title: 'Fishing upgrades (Tier 1)',
      note: 'Growth = increase in fish/time from buying the next level. Expected time uses the fish/hour of the required fish on that dock.',
      columns: ['#', 'Upgrade', 'Lv / Max', 'Growth', 'Next cost', 'Req. fish/hr', 'Expected time', '🏆'],
      rows: upRows.map((r) => [
        r.rank ?? '',
        r.name,
        `${r.level} / ${r.max}`,
        r.status !== 'Available' ? r.status : formatPct(r.growth ?? 0, 2),
        r.cost != null && r.fishIndex != null ? `${formatBig(r.cost)} ${FISH_NAMES[r.fishIndex]}` : '—',
        r.fishHr != null ? formatNum(r.fishHr, 2) : '—',
        r.hours != null ? formatDuration(r.hours * 3600) : '—',
        r.rank ?? '',
      ]),
    };
    // Highlight best upgrade row: table rows index +1 due to header? highlight is zero-based row index.
    const bestUpIdx = upRanked.find((r) => r.rank === 1)?.i;
    if (bestUpIdx != null) {
      // rows are in original order (UPGRADES order), and bestUpIdx maps 1:1
      upgradeTable.highlight = bestUpIdx;
    }

    const enhanceTable: Table = {
      title: 'Fishing enhancements & skill tree (gems)',
      note: 'Rating = growth per gem (sheet default Cost/Benefit mode). Expected time needs Gems per hour in the Dock & account bonuses section.',
      columns: ['#', 'Enhancement / skill', 'Lv / Max', 'Growth', 'Gem cost', 'Growth per gem', 'Expected time', '🏆'],
      rows: [...enhRows, ...skillRows].map((r) => [
        r.rank ?? '',
        r.name + (r.note ? ` — ${r.note}` : ''),
        `${r.level} / ${r.max}`,
        r.status !== 'Available' ? r.status : formatPct(r.growth ?? 0, 2),
        r.cost != null ? formatBig(r.cost) : '—',
        r.rating != null ? r.rating.toExponential(3) : '—',
        r.hours != null ? formatDuration(r.hours * 3600) : '—',
        r.rank ?? '',
      ]),
    };

    const cardSummaryTable: Table = {
      title: 'Card farming by dock',
      note: 'Automatic assignment: each dock gets the fisher and all drones. Legendary cards require all four regular cards at Polychrome (state 3).',
      columns: ['Dock', 'Ticks', 'Successes/hr', 'Total fish/hr', 'Legendary card', 'Leg. state', 'Leg. card/hr', 'Avg time / leg. card', 'Sushi / leg. card'],
      rows: cards.docks.map((d) => [
        d.name,
        formatNum(d.dockTicks, 0),
        formatNum(d.successesPerHour, 2),
        formatNum(d.fish.reduce((a, f) => a + f.fishPerHour, 0), 2),
        d.legendary.name,
        d.legendary.status === 'gild' ? 'Gild it' : d.legendary.status === 'done' ? 'Done' : d.legendary.eligible ? 'Eligible' : 'Needs 4× poly',
        d.legendary.cardPerHour != null ? formatNum(d.legendary.cardPerHour, 3) : '—',
        d.legendary.avgHours != null ? formatDuration(d.legendary.avgHours * 3600) : '—',
        d.legendary.sushiPerCard != null ? formatNum(d.legendary.sushiPerCard, 0) : '—',
      ]),
    };

    const fishRows: (string | number)[][] = [];
    for (const d of cards.docks) {
      for (const f of d.fish) {
        fishRows.push([
          d.name,
          f.name,
          f.cardState,
          formatPct(f.dropChancePerSuccess, 2),
          formatNum(f.fishPerHour, 2),
          f.status === 'gild' ? 'Gild it' : f.status === 'done' ? 'Done' : f.cardPerHour != null ? formatNum(f.cardPerHour, 3) : '—',
          f.avgHours != null ? formatDuration(f.avgHours * 3600) : '—',
          f.sushiPerCard != null ? formatNum(f.sushiPerCard, 0) : '—',
        ]);
      }
    }
    const cardTable: Table = {
      title: 'Fish card rates (11 docks × 4 fish)',
      note: 'Fish/hr and card/hr use the current stats, card states and Card farming simulation inputs. Sushi/card = expected sushi needed for one card or shard.',
      columns: ['Dock', 'Fish', 'Card state', 'Drop chance / success', 'Fish/hr', 'Card/hr', 'Avg time / card', 'Sushi / card'],
      rows: fishRows,
    };

    const gildTable: Table = {
      title: 'Gild & tribute gem spend',
      note: 'Cumulative gems needed per dock for four gilded fish cards, the legendary card, and its two tributes. "Spent" assumes state ≥ 2 means that step was paid.',
      columns: ['Dock', 'Gems spent', 'Total needed', 'Gems left'],
      rows: gild.map((g, i) => [g.name, formatBig(g.spent), formatBig(g.total), formatBig(gildLeft[i].amount)]),
    };

    const legRows = LEGENDARY_FISH.map((l, i) => [
      DOCK_NAMES[i],
      l.name,
      l.tribute1.replace(/\n+/g, ' · '),
      l.tribute2.replace(/\n+/g, ' · '),
      l.cards.join(' / '),
      l.cardCost,
      l.t1costs.join(' / '),
      l.t2costs.join(' / '),
      bonuses.legendaryTributes[i] ?? 0,
      bonuses.legendaryCards[i] ?? 0,
    ]);
    const legTable: Table = {
      title: 'Legendary fishing reference (costs, tributes & cards)',
      note: 'From the Legendary Fishing tab. Tribute 2 costs and card effects are included so you can plan without opening the sheet. Cost columns are the five components in sheet order: star · bars · veins · fish · gems.',
      columns: ['Dock', 'Legendary fish', 'Tribute 1', 'Tribute 2', 'Cards (3 tiers)', 'Card cost', 'Tribute 1 cost', 'Tribute 2 cost', 'Tribute state', 'Card state'],
      rows: legRows,
    };

    const sushiTicks = base.sushiTicks;
    const notes: string[] = [
      `Sushi ticks: ${formatNum(sushiTicks, 2)} (base 90 + Sushi card + Workshop + up to 10 forbidden sushi).`,
      'Card farming uses the sheet\'s automatic assignment; per-dock fisher/drone overrides are not reproduced. T1/T2 dock cards, legendary cards and tributes are included.',
      'The sheet\'s "Growth/Million Gems" toggle is not exposed; ratings use the default Cost/Benefit mode.',
    ];

    return {
      outputs,
      tables: [upgradeTable, enhanceTable, cardSummaryTable, cardTable, gildTable, legTable],
      notes,
    };
  },
};
