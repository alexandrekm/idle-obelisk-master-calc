import { afterEach, describe, expect, it } from 'vitest';
import { fillValues } from '../components/CalculatorPage';
import { byId } from '../calculators';
import { clearExportStats, setExportStats, statArrayItem, statNumber } from './exportStats';
import { clearSaveFile, saveDerivedStats, saveSeries, setSaveFile } from './saveData';
import type { SaveFile } from './saveFile';

function indexed(prefix: string, values: number[]) {
  return Object.fromEntries(values.map((value, i) => [`${prefix}${i}`, value]));
}

function file(): SaveFile {
  const skills = Array<number>(70).fill(0);
  for (const i of [3, 11, 14, 25, 35, 39]) skills[i] = 1;
  const challenges = Array<number>(52).fill(0);
  challenges[6] = 3;
  challenges[11] = 3;
  challenges[17] = 1;
  const relics = Array<number>(31).fill(0);
  relics[0] = 10;
  relics[1] = 5;
  const pets = Array<number>(16).fill(0);
  pets[1] = 10;
  pets[6] = 9;
  pets[11] = 2;
  const statues = Array<number>(9).fill(0);
  statues[0] = 2;
  statues[1] = 3;

  return {
    meta: { tag: 403, version: 1, payloadBytes: 0, importedAt: 123 },
    sections: {
      single_vars: {
        screen: 7,
        lvlWorld: 3,
        obeliskLvl: 12,
        quests_complete_w4: 4,
        challengeID: 56,
        contractsCompletedThisPrestige: 714,
        skillpoints: 29,
        lvl: 187,
        isFounder: 1,
        contractPoints: 39,
        contract_points_spent_this_prestige: 11050,
      },
      contract_levels: indexed('contractLvl_', Array.from({ length: 33 }, (_, i) => (i < 10 ? 1 : i < 20 ? 2 : 0))),
      drone_suits: indexed('droneSuitUpgrade_', Array.from({ length: 11 }, (_, i) => 10 + i)),
      skilltree_levels: indexed('skilltreeLvl_', skills),
      challenge_levels: indexed('challengeLvl_', challenges),
      relics: indexed('relic_', relics),
      pets: indexed('pet_', pets),
      statues: indexed('statue_', statues),
      cards: { cardsOre_0: 1, cardsOre_1: 0, cardsBar_0: 2, polyShardsOre_0: 99 },
    },
  };
}

afterEach(() => {
  clearExportStats();
  clearSaveFile();
});

describe('save-derived stats', () => {
  it('maps the fields the save stores directly', () => {
    expect(saveDerivedStats(file())).toMatchObject({
      current_floor: 7,
      worlds_unlocked: 3,
      obelisk_level: 12,
      world_4_quest_progress: 4,
    });
  });

  it('derives the pickaxe aggregates from raw arrays', () => {
    expect(saveDerivedStats(file())).toMatchObject({
      save_skill_nodes: 6,
      save_skill_swing_harder: 1,
      save_skill_mincer: 0,
      save_chal_per_complete: 3,
      save_chal_per_node: 3,
      save_chal_per_obelisk: 1,
      save_total_relics: 15,
      save_total_cards: 2,
      save_dwarf_level: 10,
      save_whale_level: 9,
      save_dino_level: 2,
      save_total_statues: 5,
      save_w4_statues: 0,
      save_challenges_completed: 56,
      save_contracts_completed: 714,
      save_skill_points: 29,
      save_level: 187,
      save_founder: 1,
      save_contract_points_earned: 11089,
      save_w2_unlocked: 1,
      save_w3_unlocked: 0,
      save_w4_unlocked: 0,
      save_w4_debuff: 40,
    });
  });

  it('turns indexed keys into contiguous arrays', () => {
    expect(saveSeries(file(), 'drone_suits', 'droneSuitUpgrade_')).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(saveDerivedStats(file()).contracts_array).toHaveLength(33);
  });

  it('fills calculator lookups and lets EXPORTSTATS win on overlap', () => {
    setSaveFile(file());
    expect(statNumber('current_floor')).toBe(7);
    expect(statArrayItem('contracts_array', 4)).toBe(1);
    expect(statNumber('obelisk_level')).toBe(12);

    setExportStats({ stats: { current_floor: 99, obelisk_level: 50 } });
    expect(statNumber('current_floor')).toBe(99);
    expect(statNumber('obelisk_level')).toBe(50);
  });

  it('fills the pickaxe calculator from the save', () => {
    setSaveFile(file());
    const { next, filled } = fillValues(byId.get('pickaxe-damage')!, {});
    expect(filled).toBeGreaterThanOrEqual(20);
    expect(next).toMatchObject({
      totalStatues: 5,
      totalRelics: 15,
      totalCards: 2,
      skillNodes: 6,
      challenges: 56,
      w4Statues: 0,
      contracts: 714,
      chal1: 3,
      chalNode: 3,
      chalOb: 1,
      dwarf: 10,
      whale: 9,
      dino: 2,
      swingHarder: true,
      superDamage: true,
      relicRampage: true,
      ultraCrits: true,
      tonsOfDamage: true,
      polyPower: true,
      mincer: false,
    });
  });

  it('fills the other calculators current-state fields', () => {
    setSaveFile(file());
    setExportStats({ stats: { pickaxe_damage: 12345 } });

    expect(fillValues(byId.get('contracts')!, {}).next).toMatchObject({
      completed: 714,
      earned: 11089,
      w2: true,
      w3: false,
      w4: false,
      pickDamage: 12345,
    });
    expect(fillValues(byId.get('obelisk-fight')!, {}).next).toMatchObject({ contracts: 714 });
    expect(fillValues(byId.get('skill-points')!, {}).next).toMatchObject({ points: 29 });
    expect(fillValues(byId.get('prestige-points')!, {}).next).toMatchObject({ level: 187 });
    expect(fillValues(byId.get('cherry-vs-d20')!, {}).next).toMatchObject({ founder: true });
    expect(fillValues(byId.get('drone-cards')!, {}).next).toMatchObject({ founder: true, w4Debuff: 40 });
  });

  it('clamps worlds to the four-game-world range', () => {
    const f = file();
    f.sections.single_vars.lvlWorld = 9;
    expect(saveDerivedStats(f).worlds_unlocked).toBe(4);
  });
});
