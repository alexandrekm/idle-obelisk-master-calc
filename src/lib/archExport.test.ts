import { describe, expect, it } from 'vitest';
import { buildArchPlayerState } from './archExport';
import type { SaveFile } from './saveFile';

const file = {
  meta: { tag: 403, version: 1, payloadBytes: 0, importedAt: 0 },
  sections: {
    arch: {
      arch_lvl: 38,
      arch_highest_stage_ever: 11,
      arch_ascension_lvl: 0,
      arch_double_atk_speed_stacks: 2,
      lvl_arch_upg_3: 5,
      lvl_arch_upg_4: 25,
      arch_stat_point_allocation_0: 25,
      arch_stat_point_allocation_1: 12,
      arch_stat_point_allocation_4: 1,
      idols_5: 19,
      idols_10: 5,
      idols_13: 2,
      idols_16: 1,
    },
    cards: { cardsArch_0: 1, cardsArch_3: 4 },
  },
} as unknown as SaveFile;

describe('arch optimizer export', () => {
  it('maps the save into the optimizer player_state format', () => {
    const out = buildArchPlayerState(file) as any;
    expect(out.settings).toEqual({
      asc1_unlocked: false,
      asc2_unlocked: false,
      arch_level: 38,
      current_max_floor: 11,
      starting_speed_pool: 2,
      total_infernal_cards: 1,
    });
    expect(out.base_stats).toMatchObject({ Str: 25, Agi: 12, Luck: 1, Per: 0, Int: 0, Div: 0, Corr: 0 });
    expect(out.internal_upgrades['3 - Arch Upgrade 3']).toBe(5);
    expect(out.cards.dirt1).toBe(1);
    expect(out.cards.dirt4).toBe(4);
    expect(out.external_upgrades).toMatchObject({
      'Axolotl Pet Quest Rank': 19,
      'Avada Keda- Skill': 5,
      'Block Bonker Skill': 2,
      'Ascension Bundle': 1,
    });
    expect(out.profiles).toEqual([]);
    expect(out.activeProfileId).toBeNull();
  });
});
