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

  const screen = numberIn(file, 'single_vars', 'screen');
  // The game stores the screen 0-based; the calculators use 1-based floors (0 = none).
  if (screen !== undefined) stats.current_floor = screen + 1;
  setNumber('obelisk_level', numberIn(file, 'single_vars', 'obeliskLvl'));
  setNumber('world_4_quest_progress', numberIn(file, 'single_vars', 'quests_complete_w4'));

  const world = numberIn(file, 'single_vars', 'lvlWorld');
  if (world !== undefined) stats.worlds_unlocked = Math.max(1, Math.min(4, Math.trunc(world)));

  // EXPORTSTATS uses 1-based array lookups; these arrays keep the game's order.
  const contracts = saveSeries(file, 'contract_levels', 'contractLvl_', 40);
  if (contracts.length) stats.contracts_array = contracts;

  const suits = saveSeries(file, 'drone_suits', 'droneSuitUpgrade_', 16);
  if (suits.length) stats.drones_suit_level_array = suits;

  return stats;
}

/** Cached view of `saveDerivedStats` for the currently loaded save. */
export function getSaveDerivedStats(): Record<string, unknown> | undefined {
  if (!current) return undefined;
  derived ??= saveDerivedStats(current);
  return derived;
}
