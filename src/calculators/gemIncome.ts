import { formatBig, formatNum } from '../lib/format';
import { statNumber } from '../lib/exportStats';
import { bool, num, type CalculatorDef } from '../lib/types';
import { froggerRates } from './frogger';
import { lootbugGems } from './wiki';

/**
 * Gem income v1: the three sources that are fully modelled in the app today.
 * Gifts, chests, fishing and the Arcanist engine can be added as further rows.
 */
export interface GemIncomeInputs {
  freebieGems: number;
  freebieCooldown: number;
  jackpotChance: number; // 0-100
  refreshChance: number; // 0-100
  lootMulti: number;
  lootbugsPerHour: number;
  stonks: boolean;
  stonksMulti: number;
  fuelDurationMulti: number;
  fuelSave: number; // 0-1
  freeBomb: number; // 0-1
  d20Charges: number;
  cherryTriple: number; // 0-1
  gemBombChance: number; // 0-1
  cherryBattery: boolean;
  froggerLevel: number;
  gameSpeed: number;
  otherGemsPerHour: number;
}

export function gemIncomeRates(i: GemIncomeInputs) {
  const freebieGemsPerHour =
    (3600 / Math.max(i.freebieCooldown, 1)) *
    i.freebieGems *
    (1 + 4 * (i.jackpotChance / 100)) *
    (1 / (1 - i.refreshChance / 100));

  const perLootbug = lootbugGems({
    gems: i.freebieGems,
    cooldown: i.freebieCooldown,
    lootMulti: i.lootMulti,
    jackpot: i.jackpotChance,
    refresh: i.refreshChance,
    stonks: i.stonks,
    stonksMulti: i.stonksMulti,
  });
  const lootbugGemsPerHour = i.lootbugsPerHour * perLootbug;

  const frogger = froggerRates(
    {
      fuelDurationMulti: i.fuelDurationMulti,
      fuelSaveChance: i.fuelSave,
      freeBombChance: i.freeBomb,
      d20Charges: i.d20Charges,
      cherryTripleChance: i.cherryTriple,
      gemBombChance: i.gemBombChance,
      cherryBattery: i.cherryBattery,
      froggerLevel: i.froggerLevel,
      gameSpeed: i.gameSpeed,
    },
    Math.max(1, i.froggerLevel + 1),
  );
  const froggerGemsPerHour = frogger[Math.min(i.froggerLevel, frogger.length - 1)]?.netPerHour ?? 0;

  const total = freebieGemsPerHour + lootbugGemsPerHour + froggerGemsPerHour + i.otherGemsPerHour;
  return { freebieGemsPerHour, lootbugGemsPerHour, perLootbug, froggerGemsPerHour, otherGemsPerHour: i.otherGemsPerHour, total };
}

export const gemIncomeCalc: CalculatorDef = {
  id: 'gem-income',
  icon: 'gem.png',
  title: 'Gem Income',
  category: 'Gems',
  summary: 'Net gems per hour from freebies, lootbugs and the Frogger suit, with a source breakdown.',
  source: { name: 'Ultimate Gem Calculator 2.2', author: 'Aizenmyo', url: 'https://docs.google.com/spreadsheets/d/1XscDMDkk59Btu1fQld09GQGmGpWxxNIszSFR1ujj_wE/edit?usp=sharing' },
  keywords: ['gem', 'freebie', 'lootbug', 'frogger', 'income', 'hour'],
  sections: [
    {
      title: 'Freebies',
      fields: [
        { kind: 'number', id: 'freebieGems', label: 'Gems per freebie', default: 5, min: 0, step: 1, stat: 'freebie_gems_bonus' },
        { kind: 'number', id: 'freebieCooldown', label: 'Freebie cooldown', default: 600, min: 1, step: 1, suffix: 's', stat: 'freebie_cooldown_seconds' },
        { kind: 'number', id: 'jackpotChance', label: '5x jackpot chance', default: 0, min: 0, max: 99, step: 0.1, suffix: '%', stat: 'freebie_5x_chance' },
        { kind: 'number', id: 'refreshChance', label: 'Instant refresh chance', default: 0, min: 0, max: 99, step: 0.1, suffix: '%', stat: 'freebie_refresh_chance' },
      ],
    },
    {
      title: 'Lootbugs',
      note: 'Lootbugs per hour 0 = auto: 3 × game speed × exported lootbug spawn rate, matching the sheet’s bug timer.',
      fields: [
        { kind: 'number', id: 'lootMulti', label: 'Lootbug loot multi', default: 1, min: 1, step: 0.01, stat: 'lootbug_loot_multi' },
        { kind: 'number', id: 'lootbugsPerHour', label: 'Lootbugs per hour (0 = auto)', default: 0, min: 0, step: 1 },
        { kind: 'bool', id: 'stonks', label: 'Stonks unlocked', default: false, stat: 'stonks_chance' },
        { kind: 'number', id: 'stonksMulti', label: 'Stonks multi', default: 1, min: 1, max: 3, step: 0.1, stat: 'stonks_multi' },
      ],
    },
    {
      title: 'Frogger',
      collapsed: true,
      fields: [
        { kind: 'number', id: 'fuelDurationMulti', label: 'Fuel duration multiplier', default: 1, min: 0.01, step: 0.01, stat: 'coal_fuel_duration_multi' },
        { kind: 'number', id: 'fuelSave', label: 'Fuel save chance', default: 0, min: 0, max: 99, step: 0.1, suffix: '%', stat: 'coal_fuel_save_chance' },
        { kind: 'number', id: 'freeBomb', label: 'Free bomb chance', default: 0, min: 0, max: 99, step: 0.1, suffix: '%', stat: 'bomb_free_chance' },
        { kind: 'number', id: 'd20Charges', label: 'D20 charges refilled', default: 20, min: 0, step: 1 },
        { kind: 'number', id: 'cherryTriple', label: 'Cherry bomb triple chance', default: 0, min: 0, max: 100, step: 0.1, suffix: '%', stat: 'bomb_cherry3x_chance' },
        { kind: 'number', id: 'gemChance', label: 'Gem bomb gem chance', default: 3.5, min: 0, max: 100, step: 0.1, suffix: '%' },
        { kind: 'bool', id: 'cherryBattery', label: 'Use cherry charges on battery bombs', default: true, help: 'Off = cherry charges go to gem bombs.' },
        { kind: 'number', id: 'froggerLevel', label: 'Frogger suit level', default: 0, min: 0, max: 19, step: 1, statArray: ['drones_suit_level_array', 4] },
        { kind: 'number', id: 'gameSpeed', label: 'Game speed', default: 1, min: 0.01, step: 0.01, stat: 'game_speed_multi' },
      ],
    },
    {
      title: 'Other sources',
      collapsed: true,
      fields: [
        { kind: 'number', id: 'otherGemsPerHour', label: 'Manual other gems / hour', default: 0, min: 0, step: 1, big: true, help: 'Gifts, chests, fishing, Arcanist, events — enter anything not covered above.' },
      ],
    },
  ],
  compute(v) {
    const gameSpeed = num(v, 'gameSpeed');
    const autoLootbugs = 3 * gameSpeed * (statNumber('lootbug_spawn_rate') ?? 0);
    const lootbugsPerHour = num(v, 'lootbugsPerHour') || autoLootbugs;
    const r = gemIncomeRates({
      freebieGems: num(v, 'freebieGems'),
      freebieCooldown: num(v, 'freebieCooldown'),
      jackpotChance: num(v, 'jackpotChance'),
      refreshChance: num(v, 'refreshChance'),
      lootMulti: num(v, 'lootMulti'),
      lootbugsPerHour,
      stonks: bool(v, 'stonks'),
      stonksMulti: num(v, 'stonksMulti'),
      fuelDurationMulti: num(v, 'fuelDurationMulti'),
      fuelSave: num(v, 'fuelSave') / 100,
      freeBomb: num(v, 'freeBomb') / 100,
      d20Charges: num(v, 'd20Charges'),
      cherryTriple: num(v, 'cherryTriple') / 100,
      gemBombChance: num(v, 'gemChance') / 100,
      cherryBattery: bool(v, 'cherryBattery'),
      froggerLevel: num(v, 'froggerLevel'),
      gameSpeed,
      otherGemsPerHour: num(v, 'otherGemsPerHour'),
    });
    const share = (x: number) => (r.total > 0 ? `${formatNum((x / r.total) * 100, 1)}%` : '—');
    return {
      outputs: [
        { label: 'Net gems per hour', value: formatBig(r.total), tone: 'primary' },
        { label: 'Gems per day', value: formatBig(r.total * 24) },
        { label: 'Freebies', value: formatBig(r.freebieGemsPerHour), help: share(r.freebieGemsPerHour) },
        { label: 'Lootbugs', value: formatBig(r.lootbugGemsPerHour), help: `≈${formatNum(r.perLootbug, 2)} per lootbug · ${share(r.lootbugGemsPerHour)}` },
        { label: 'Frogger (net of fuel)', value: formatBig(r.froggerGemsPerHour), help: share(r.froggerGemsPerHour) },
        { label: 'Other', value: formatBig(r.otherGemsPerHour), help: share(r.otherGemsPerHour) },
      ],
      tables: [{
        title: 'Income by source',
        columns: ['Source', 'Gems / hour', 'Gems / day', 'Share'],
        rows: [
          ['Freebies', formatBig(r.freebieGemsPerHour), formatBig(r.freebieGemsPerHour * 24), share(r.freebieGemsPerHour)],
          ['Lootbugs', formatBig(r.lootbugGemsPerHour), formatBig(r.lootbugGemsPerHour * 24), share(r.lootbugGemsPerHour)],
          ['Frogger (net)', formatBig(r.froggerGemsPerHour), formatBig(r.froggerGemsPerHour * 24), share(r.froggerGemsPerHour)],
          ['Other', formatBig(r.otherGemsPerHour), formatBig(r.otherGemsPerHour * 24), share(r.otherGemsPerHour)],
          ['Total', formatBig(r.total), formatBig(r.total * 24), '100%'],
        ],
      }],
      notes: [
        'V1 covers freebies, lootbugs and the Frogger suit. Gifts, chests, fishing and the Arcanist engine are the next rows to port from Ultimate Gem 2.2.',
        'Lootbugs per hour auto-uses 3 × game speed × exported spawn rate. Enter a value to override it with your observed rate.',
      ],
    };
  },
};
