import type { SaveFile } from './saveFile';

const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const int = (v: number) => Math.max(0, Math.trunc(v));

const BASE_STATS = ['Str', 'Agi', 'Per', 'Int', 'Luck', 'Div', 'Corr'];
const CARD_KEYS = [
  'dirt1', 'dirt2', 'dirt3', 'dirt4',
  'com1', 'com2', 'com3', 'com4',
  'rare1', 'rare2', 'rare3', 'rare4',
  'epic1', 'epic2', 'epic3', 'epic4',
  'leg1', 'leg2', 'leg3', 'leg4',
  'myth1', 'myth2', 'myth3', 'myth4',
  'div1', 'div2', 'div3', 'div4',
];

/**
 * Converts the game save's Archaeology state into the `player_state.json`
 * format understood by the IOM Arch Optimizer.
 *
 * The optimizer only accepts its own Export Data format, not the game's
 * JSON export. The core fields (arch level, floor, stat allocation, internal
 * upgrades, block cards) map directly; a few external idol/pet fields are
 * best-effort because the optimizer groups several game values under one name.
 */
export function buildArchPlayerState(save: SaveFile): Record<string, unknown> {
  const arch = save.sections.arch ?? {};
  const cards = save.sections.cards ?? {};
  const getIdol = (i: number) => num(arch[`idols_${i}`]);

  const baseStats = Object.fromEntries(
    BASE_STATS.map((name, i) => [name, int(num(arch[`arch_stat_point_allocation_${i}`]))]),
  );

  const internalUpgrades: Record<string, number> = {};
  for (let id = 3; id <= 55; id++) {
    internalUpgrades[`${id} - Arch Upgrade ${id}`] = int(num(arch[`lvl_arch_upg_${id}`]));
  }

  const blockCards: Record<string, number> = {};
  CARD_KEYS.forEach((key, i) => {
    blockCards[key] = int(num(cards[`cardsArch_${i}`]));
  });

  const ascension = int(num(arch.arch_ascension_lvl));
  const infernalCards = Object.values(blockCards).filter((v) => v >= 4).length;
  const max = (...values: number[]) => Math.max(0, ...values);

  const externalUpgrades: Record<string, unknown> = {
    'Hestia Idol': getIdol(4),
    'Hades Idol': getIdol(21),
    'Axolotl Pet Quest Rank': getIdol(5),
    'Dino Pet Quest Rank': max(getIdol(6), getIdol(7)),
    'Geoduck Tribute': getIdol(8),
    'Avada Keda- Skill': max(getIdol(9), getIdol(10), getIdol(11)),
    'Block Bonker Skill': max(getIdol(12), getIdol(13), getIdol(14)),
    'Lynx Star': getIdol(22),
    'Kromak Statue': getIdol(23),
    'W4 Statues Gilded': getIdol(24),
    'World Quest 22': getIdol(25),
    'Divine Challenge 14': getIdol(26),
    'Divine Challenge 17': getIdol(27),
    'Archaeology Bundle': getIdol(15),
    'Ascension Bundle': max(getIdol(16), getIdol(17), getIdol(18), getIdol(19)),
    'Arch Ability Card': getIdol(20),
    'Geoduck Unlocked': getIdol(8) > 0,
    'Hades Unlocked': getIdol(21) > 0,
  };

  return {
    settings: {
      asc1_unlocked: ascension >= 1,
      asc2_unlocked: ascension >= 2,
      arch_level: int(num(arch.arch_lvl)),
      current_max_floor: int(num(arch.arch_highest_stage_ever)),
      starting_speed_pool: int(num(arch.arch_double_atk_speed_stacks)),
      total_infernal_cards: infernalCards,
    },
    base_stats: baseStats,
    internal_upgrades: internalUpgrades,
    external_upgrades: externalUpgrades,
    cards: blockCards,
    profiles: [],
    activeProfileId: null,
  };
}
