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
  relics[16] = 7;
  const pets = Array<number>(16).fill(0);
  pets[1] = 10;
  pets[6] = 9;
  pets[11] = 2;
  const statues = Array<number>(9).fill(0);
  statues[0] = 2;
  statues[1] = 3;
  const core = Array<number>(93).fill(0);
  core[0] = 10;
  core[4] = 3;
  core[6] = 4;
  core[9] = 5;
  core[15] = 6;
  core[19] = 7;
  core[25] = 8;
  core[29] = 9;
  core[36] = 10;
  core[38] = 11;
  core[43] = 12;
  core[46] = 13;
  core[54] = 14;
  core[66] = 15;
  core[74] = 16;
  const artifacts = Array<number>(10).fill(0);
  artifacts[0] = 5;
  artifacts[9] = 2;
  const artifacts2 = Array<number>(5).fill(0);
  artifacts2[4] = 3;
  const artifacts3 = Array<number>(5).fill(0);
  artifacts3[3] = 4;
  const workshop = Array<number>(37).fill(0);
  workshop[2] = 5;
  workshop[13] = 6;
  const stars = Array<number>(23).fill(0);
  stars[1] = 7;
  stars[6] = 8;
  const idols = Array<number>(36).fill(0);
  idols[18] = 2;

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
      core_upgrades: indexed('coreUpg_', core),
      artifacts: indexed('artifact_', artifacts),
      artifacts2: indexed('artifact2_', artifacts2),
      artifacts3: indexed('artifact3_', artifacts3),
      items: { item_2: 1, item_9: 1, item_18: 0 },
      workshop_upgrades: indexed('workshopUpg_', workshop),
      gem_upgrades: indexed('gemUpgrade_', [12, 7, 0, 0, 0, 0]),
      stars: indexed('lvlStars_', stars),
      arch: indexed('idols_', idols),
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
      save_total_relics: 22,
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
      save_base_damage: 10,
      save_up_runite: 3,
      save_up_amethyst: 4,
      save_up_demonite: 5,
      save_up_earth: 6,
      save_up_blasph: 7,
      save_up_cranium: 8,
      save_up_twinkle: 9,
      save_up_icebloom: 10,
      save_up_macaw: 11,
      save_up_blood_onyx: 12,
      save_up_omelet: 13,
      save_up_cognite: 14,
      save_up_chronite: 15,
      save_up_carpet: 16,
      save_art25: 2,
      save_art60: 3,
      save_art_statue: 4,
      save_art10: 5,
      save_statue_rhythm: 2,
      save_statue_craftmanship: 0,
      save_statue_comfort: 0,
      save_statue_rodentia: 0,
      save_rock_cake: 1,
      save_hamburger: 1,
      save_primal_meat: 0,
      save_workshop_cap: 5,
      save_pet_level_cap: 6,
      save_taurus: 7,
      save_scorpio: 8,
      save_xanthe: 2,
      save_relic3: 10,
      save_relic10: 7,
      save_store020: 7,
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
      totalRelics: 22,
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
      baseDamage: 10,
      upRunite: 3,
      art25: 2,
      art60: 3,
      artStatue: 4,
      art10: 5,
      rhythm: 'Gilded',
      craftmanship: 'None',
      rockCake: true,
      primalMeat: false,
      hamburger: true,
      workshopCap: 5,
      petLevelCap: 6,
      taurus: 7,
      scorpio: 8,
      xanthe: 2,
      relic3: 10,
      relic10: 7,
      store020: 7,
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

  it('fills the fishing calculator from save arrays', () => {
    const f = file();
    f.sections.fish = {
      ...indexed('lvlFishUpg_', [3, 2, 1, 4, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ...indexed('lvlFishEnh_', [4, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ...indexed('lvlCardLegoFish_', Array.from({ length: 11 }, (_, i) => (i === 0 ? 3 : 0))),
      ...indexed('lego_fish_lvl_', Array.from({ length: 11 }, (_, i) => (i === 0 ? 2 : 0))),
    };
    f.sections.cards = { ...f.sections.cards, ...indexed('cardsFish_', Array.from({ length: 44 }, (_, i) => (i === 0 ? 3 : 0))) };
    f.sections.single_vars.forbidden_sushi_eaten = 5;
    f.sections.pets = { ...f.sections.pets, pet_12: 7, pets_quest_lvl_12: 2, is_pet_skin_a_owned_12: 1 };
    f.sections.skilltree_levels = { ...f.sections.skilltree_levels, skilltreeLvl_42: 1, skilltreeLvl_44: 2, skilltreeLvl_43: 1, skilltreeLvl_45: 1, skilltreeLvl_51: 2, skilltreeLvl_52: 1 };

    setSaveFile(f);
    const { next } = fillValues(byId.get('fishing')!, {});
    expect(next).toMatchObject({
      upg0: 3, upg1: 2, upg2: 1, upg3: 4,
      enh0: 4, enh1: 1, enh2: 2,
      card0: 3,
      legCard0: 3,
      legTrib0: 2,
      skillFwf: 1, skillLpu: 2, skillFriendship: 1, skillWtf: 1, skillMotley: 2, skillComplet: 1,
      nibblesLevel: 7, nibblesQuest: 2, drCoolSkin: true, forbiddenSushiUsed: 5,
    });
    expect(statArrayItem('fishing_upgrades_array', 1)).toBe(3);
    expect(statArrayItem('fishing_regular_card_array', 1)).toBe(3);
    expect(statArrayItem('fishing_legendary_card_levels_array', 1)).toBe(3);
    expect(statArrayItem('fishing_legendary_tribute_levels_array', 1)).toBe(2);
  });

  it('fills the next-obelisk advisor from save and EXPORTSTATS', () => {
    const f = file();
    f.sections.single_vars.obeliskDamageDoneToCurrent = 1234;
    f.sections.single_vars.skillpoints = 29;
    setSaveFile(f);
    setExportStats({
      stats: {
        pickaxe_damage: 5000,
        pickaxe_attack_speed_per_second: 2,
        obelisk_armor_reduction: 0.28,
        game_speed_multi: 2,
        obelisk_timer_add: 1.5,
        obelisk_cooldown_multi: 0.58,
      },
    });
    const { next } = fillValues(byId.get('next-obelisk')!, {});
    expect(next).toMatchObject({
      obeliskLevel: 12,
      damageDone: 1234,
      armorReduction: 0.28,
      damage: 5000,
      attackSpeed: 2,
      gameSpeed: 2,
      timerAdd: 1.5,
      cooldownMulti: 0.58,
      rockCake: true,
      primalMeat: false,
      hamburger: true,
      skillPoints: 29,
    });
  });
});
