import type { SaveFile } from './saveFile';
import { load, remove, save } from './storage';

const KEY = 'savefile';

let current: SaveFile | null = load<SaveFile | null>(KEY, null);
let derived: Record<string, unknown> | null = null;
const listeners = new Set<() => void>();

export function getSaveFile() {
  return current;
}

export function subscribeSaveFile(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function emit() {
  listeners.forEach((fn) => fn());
}

export function setSaveFile(file: SaveFile) {
  current = file;
  derived = null;
  save(KEY, current);
  emit();
}

export function clearSaveFile() {
  current = null;
  derived = null;
  remove(KEY);
  emit();
}

function section(file: SaveFile, name: string) {
  return file.sections[name] ?? {};
}

function numberIn(file: SaveFile, sectionName: string, key: string): number | undefined {
  const value = section(file, sectionName)[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/** Read `prefix0..` from a save section as a contiguous array, up to `max` entries. */
export function saveSeries(file: SaveFile, sectionName: string, prefix: string, max = 200): number[] {
  const values = section(file, sectionName);
  const out: number[] = [];
  for (let i = 0; i < max; i++) {
    const value = values[`${prefix}${i}`];
    if (typeof value !== 'number') break;
    out.push(value);
  }
  return out;
}

function sumSeries(file: SaveFile, sectionName: string, prefix: string, max: number) {
  return saveSeries(file, sectionName, prefix, max).reduce((a, b) => a + b, 0);
}

function countCards(file: SaveFile) {
  return Object.entries(section(file, 'cards')).filter(
    ([key, value]) => key.startsWith('cards') && typeof value === 'number' && value > 0,
  ).length;
}

/**
 * The subset of EXPORTSTATS keys that the save stores directly.
 *
 * EXPORTSTATS holds computed multipliers (which the save does not), while the
 * save holds raw build levels and locations (which EXPORTSTATS omits). Keeping
 * this mapping small and explicit means EXPORTSTATS still wins for any key it
 * provides. Add new direct mappings here as they are verified.
 */
export function saveDerivedStats(file: SaveFile): Record<string, unknown> {
  const stats: Record<string, unknown> = {};
  const setNumber = (key: string, value: number | undefined) => {
    if (value !== undefined) stats[key] = value;
  };

  // EXPORTSTATS exposes this as `current_floor`; it is the save's `screen`.
  setNumber('current_floor', numberIn(file, 'single_vars', 'screen'));
  setNumber('obelisk_level', numberIn(file, 'single_vars', 'obeliskLvl'));
  setNumber('world_4_quest_progress', numberIn(file, 'single_vars', 'quests_complete_w4'));

  const world = numberIn(file, 'single_vars', 'lvlWorld');
  if (world !== undefined) stats.worlds_unlocked = Math.max(1, Math.min(4, Math.trunc(world)));

  // EXPORTSTATS uses 1-based array lookups; these arrays keep the game's order.
  const contracts = saveSeries(file, 'contract_levels', 'contractLvl_', 40);
  if (contracts.length) {
    stats.contracts_array = contracts;
    setNumber('save_w2_unlocked', contracts.slice(10, 20).some((v) => v > 0) ? 1 : 0);
    setNumber('save_w3_unlocked', contracts.slice(20, 26).some((v) => v > 0) ? 1 : 0);
    setNumber('save_w4_unlocked', contracts.slice(26, 33).some((v) => v > 0) ? 1 : 0);
  }

  const suits = saveSeries(file, 'drone_suits', 'droneSuitUpgrade_', 16);
  if (suits.length) stats.drones_suit_level_array = suits;

  // Skill-tree node order matches the game's tree; these are the nodes the pickaxe calculator cares about.
  const skills = saveSeries(file, 'skilltree_levels', 'skilltreeLvl_', 70);
  if (skills.length) {
    const unlocked = (i: number) => ((skills[i] ?? 0) > 0 ? 1 : 0);
    setNumber('save_skill_nodes', skills.filter((v) => v > 0).length);
    setNumber('save_skill_swing_harder', unlocked(3));
    setNumber('save_skill_super_damage', unlocked(11));
    setNumber('save_skill_relic_rampage', unlocked(14));
    setNumber('save_skill_ultra_crits', unlocked(25));
    setNumber('save_skill_tons_of_damage', unlocked(35));
    setNumber('save_skill_poly_power', unlocked(39));
    setNumber('save_skill_mincer', unlocked(58));
  }

  // Challenge upgrade levels: per-contract, per-skill-node, and per-obelisk-level damage.
  const challenges = saveSeries(file, 'challenge_levels', 'challengeLvl_', 52);
  if (challenges.length) {
    setNumber('save_chal_per_complete', challenges[6] ?? 0);
    setNumber('save_chal_per_node', challenges[11] ?? 0);
    setNumber('save_chal_per_obelisk', challenges[17] ?? 0);
  }

  const relics = saveSeries(file, 'relics', 'relic_', 40);
  if (relics.length) setNumber('save_total_relics', relics.reduce((a, b) => a + b, 0));

  const cards = countCards(file);
  setNumber('save_total_cards', cards);

  const pets = saveSeries(file, 'pets', 'pet_', 16);
  if (pets.length) {
    setNumber('save_dwarf_level', pets[1] ?? 0);
    setNumber('save_whale_level', pets[6] ?? 0);
    setNumber('save_dino_level', pets[11] ?? 0);
  }

  const statues =
    sumSeries(file, 'statues', 'statue_', 9) +
    sumSeries(file, 'statues_2', 'statue2_', 9) +
    sumSeries(file, 'statues_3', 'statue3_', 9);
  setNumber('save_total_statues', statues);
  setNumber('save_w4_statues', sumSeries(file, 'statues_3', 'statue3_', 9));

  setNumber('save_challenges_completed', numberIn(file, 'single_vars', 'challengeID'));
  setNumber('save_contracts_completed', numberIn(file, 'single_vars', 'contractsCompletedThisPrestige'));
  setNumber('save_skill_points', numberIn(file, 'single_vars', 'skillpoints'));
  setNumber('save_level', numberIn(file, 'single_vars', 'lvl'));
  setNumber('save_founder', numberIn(file, 'single_vars', 'isFounder'));

  const contractPoints = numberIn(file, 'single_vars', 'contractPoints') ?? 0;
  const contractSpent = numberIn(file, 'single_vars', 'contract_points_spent_this_prestige') ?? 0;
  setNumber('save_contract_points_earned', contractPoints + contractSpent);

  const quests = numberIn(file, 'single_vars', 'quests_complete_w4');
  if (quests !== undefined) {
    const penalty = quests >= 23 ? 0.2 : quests >= 15 ? 0.3 : quests >= 12 ? 0.4 : quests >= 7 ? 0.5 : quests >= 4 ? 0.6 : quests >= 1 ? 0.7 : 0.8;
    setNumber('save_w4_debuff', Math.round((1 - penalty) * 100));
  }

  return stats;
}

/** Cached view of `saveDerivedStats` for the currently loaded save. */
export function getSaveDerivedStats(): Record<string, unknown> | undefined {
  if (!current) return undefined;
  derived ??= saveDerivedStats(current);
  return derived;
}
