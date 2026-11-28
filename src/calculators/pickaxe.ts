import { formatBig, formatNum } from '../lib/format';
import { bool, num, str, type CalculatorDef, type Field, type Output, type Section, type Values } from '../lib/types';

const n = (id: string, label: string, max?: number, extra: Partial<Field> = {}): Field =>
  ({ kind: 'number', id, label, default: 0, min: 0, step: 1, max, ...extra }) as Field;
const b = (id: string, label: string, help?: string, extra: Partial<Field> = {}): Field =>
  ({ kind: 'bool', id, label, default: false, help, ...extra }) as Field;

const STATUE_TIERS = ['None', 'Built', 'Gilded', 'Platinised'].map((s) => ({ value: s, label: s }));
const STATUE_TIER_VALUES = STATUE_TIERS.map((s) => s.value);

/** Group multipliers, in the same structure as the original sheet. */
export function pickaxeGroups(v: Values) {
  const B = (id: string) => num(v, id);
  const F = (id: string) => num(v, id);
  const T = (id: string) => (bool(v, id) ? 1 : 0);
  const poly = B('polyBonus');

  const artifacts = 1 + F('art10') * 0.1 + F('art25') * 0.25 + F('art60') * 0.6 + F('artStatue') * 0.1 * B('totalStatues');
  const primal = T('primalMeat') * (1 + T('goldenPrimalMeat'));
  const burger = T('hamburger') ? (3 + 0.12 * B('hamburgerWorkshop')) * (1 + T('goldenHamburger')) : 1;
  const items = (1 + T('rockCake') * 0.3 + primal) * burger;
  const relics = 1 + F('relic3') * 0.03 + F('relic10') * 0.1;
  const store = (1 + F('store020') * 0.2) * (1 + T('founder') * 0.25);
  const workshop = (1 + F('ws3') * 0.03) * (1 + F('ws008') * 0.08) * (1 + F('ws010') * 0.1);
  const skills =
    (1 + T('swingHarder') * 0.2 + T('superDamage') * 0.4 + T('relicRampage') * 0.001 * B('totalRelics') + T('ultraCrits') * 2) *
    (1 + T('tonsOfDamage')) * (1 + T('polyPower') * (poly - 1)) * (1 + T('mincer') * 1.5);
  const challenges = 1 + F('chal1') * 0.01 * B('challenges') + F('chalNode') * 0.01 * B('skillNodes') + F('chalOb') * 0.02 * B('obeliskLevel');
  const cards = (1 + F('cardAlex')) * (1 + F('cardDwarf')) * (1 + F('cardBear'));
  const pets = (1 + F('dwarf') * 0.2 + F('whale') * 0.1 + T('dwarfSkin') * 0.5) * (1 + F('dino') * 0.2);
  const tier = (id: string, vals: number[]) => vals[Math.max(0, ['None', 'Built', 'Gilded', 'Platinised'].indexOf(str(v, id)))];
  const construct =
    (1 + (str(v, 'comfort') === 'Built' ? 0.5 * B('w4Statues') : 0) + (str(v, 'rodentia') === 'Built' ? 0.6 * B('w4Statues') : 0)) *
    tier('rhythm', [1, 3, 5, 8]) * tier('craftmanship', [1, 4, 25, 125]);
  const stars = 1 + F('taurus') * 0.12 + F('scorpio') * 0.15;
  const fishing = 1 + 0.15 * F('fish015');
  const base = ((F('baseDamage') + 1) * (F('baseDamage') + 2)) / 2;
  const upgrades =
    base *
    (1 + F('upRunite') * 0.1 + F('upAmethyst') * 0.15 + F('upDemonite') * 0.2 + F('upEarth') * 0.28 + F('upBlasph') * 0.35 +
      F('upCranium') * 0.01 * B('totalCards') + F('upTwinkle') * 0.05 * B('totalStatues') + F('upIcebloom') * 0.08 * B('totalStatues') +
      (F('upBloodOnyx') * 0.02 * (poly - 1)) / 0.03) *
    (1 + F('upMacaw') * 0.02) * (1 + F('upOmelet') * 0.04) * (1 + F('upCognite') * 0.06) * (1 + F('upChronite') * 0.1) * (1 + F('upCarpet') * 0.08);
  const contracts = (1 + F('con1') * 0.01 * B('contracts') + F('con15') * 0.15) * (1 + F('con008') * 0.08);

  return { artifacts, items, relics, store, workshop, skills, challenges, cards, pets, construct, stars, fishing, upgrades, contracts };
}

export function pickaxeDamage(v: Values) {
  const g = pickaxeGroups(v);
  return Math.round(Object.values(g).reduce((a, x) => a * x, 1));
}

function sections(v: Values): Section[] {
  const B = (id: string) => num(v, id);
  const upCap = (extra: number) => B('upLunarium') + B('upPinguinus') + extra;
  const conCap = (extra: number) => B('contractCap') + extra;
  return [
    {
      title: 'In-game baseline',
      note: 'Auto-filled from EXPORTSTATS. The model calibrates to this total, so changing an input shows projected damage even while some groups are still manual.',
      fields: [
        n('currentTotal', 'In-game pickaxe damage', undefined, { big: true, stat: 'pickaxe_damage' }),
        n('calibration', 'Calibration factor', undefined, { hidden: true, default: 1, step: 0.000001 }),
      ],
    },
    {
      title: 'Your progress',
      note: 'These feed the "per statue / per card / per contract" bonuses and the upgrade caps below.',
      fields: [
        n('artifactCap', 'Artifact cap upgrades', 7, { stat: 'artifact_cap_increase' }),
        n('t4ArtifactCap', 'T4 artifact cap upgrades', 20, { stat: 'artifact_tier4_cap_increase' }),
        n('totalStatues', 'Total statues', 63, { stat: 'save_total_statues' }),
        n('workshopCap', 'Workshop cap upgrades', 22, { stat: 'save_workshop_cap' }),
        n('gemUpgradeCap', 'Gem upgrade cap', 12, { stat: 'gem_upgrade_cap_increase' }),
        n('totalRelics', 'Total relics', undefined, { big: true, stat: 'save_total_relics' }),
        { kind: 'number', id: 'polyBonus', label: 'Polychrome power bonus', default: 1, min: 1, step: 0.01, help: 'The multiplier shown for Polychrome Power, e.g. 1.6.' },
        n('challenges', 'Challenges completed', 90, { stat: 'save_challenges_completed' }),
        n('skillNodes', 'Skill-tree nodes unlocked', 64, { stat: 'save_skill_nodes' }),
        n('obeliskLevel', 'Obelisk level', 70, { stat: 'obelisk_level' }),
        n('petLevelCap', 'Pet level cap upgrades', 10, { stat: 'save_pet_level_cap' }),
        n('xanthe', 'Xanthe', 5, { stat: 'save_xanthe' }),
        n('w4Statues', 'W4 statues', 9, { stat: 'save_w4_statues' }),
        n('t1NoticeCap', 'Tier 1 notice cap', 15),
        n('totalCards', 'Total cards', 1412 + (bool(v, 'founder') ? 3 : 0), { stat: 'save_total_cards' }),
        n('contractCap', 'Contract cap upgrades', 14, { stat: 'contract_cap_increase' }),
        n('contracts', 'Contracts completed', undefined, { big: true, stat: 'save_contracts_completed' }),
      ],
    },
    {
      title: 'Artifacts',
      fields: [
        n('art10', 'Pickaxe damage +10%', 25 + B('artifactCap'), { stat: 'save_art10' }),
        n('art25', 'Pickaxe damage +25%', 25 + B('artifactCap'), { stat: 'save_art25' }),
        n('art60', 'Pickaxe damage +60%', 25 + B('artifactCap'), { stat: 'save_art60' }),
        n('artStatue', 'Pickaxe damage per statue +10%', 25 + B('artifactCap') + B('t4ArtifactCap'), { stat: 'save_art_statue' }),
      ],
    },
    {
      title: 'Items',
      fields: [
        b('rockCake', 'Rock Cake', undefined, { stat: 'save_rock_cake' }),
        b('primalMeat', 'Primal Meat', undefined, { stat: 'save_primal_meat' }),
        b('goldenPrimalMeat', 'Golden Primal Meat'),
        b('hamburger', 'Hamburger', undefined, { stat: 'save_hamburger' }),
        b('goldenHamburger', 'Golden Hamburger'),
        n('hamburgerWorkshop', 'Hamburger workshop upgrade', 25 + B('workshopCap')),
      ],
    },
    { title: 'Relics', fields: [n('relic3', 'Pickaxe damage +3% relics', undefined, { big: true, stat: 'save_relic3' }), n('relic10', 'Pickaxe damage +10% relics', undefined, { big: true, stat: 'save_relic10' })] },
    {
      title: 'Store',
      fields: [n('store020', 'Pickaxe damage +0.20x', 10 + B('gemUpgradeCap'), { stat: 'save_store020' }), b('founder', 'Founder bundle', undefined, { stat: 'save_founder' })],
    },
    {
      title: 'Workshop',
      fields: [
        n('ws3', 'Pickaxe damage +3%', 20 + B('workshopCap')),
        n('ws008', 'Pickaxe damage +0.08x', 25 + B('workshopCap')),
        n('ws010', 'Pickaxe & bomb damage +0.10x', 30 + B('workshopCap')),
      ],
    },
    {
      title: 'Skills',
      fields: [
        b('swingHarder', 'Swing Harder', undefined, { stat: 'save_skill_swing_harder' }),
        b('superDamage', 'Super Damage', undefined, { stat: 'save_skill_super_damage' }),
        b('relicRampage', 'Relic Rampage', undefined, { stat: 'save_skill_relic_rampage' }),
        b('ultraCrits', 'Wait My Ultra Crits Can Crit?', undefined, { stat: 'save_skill_ultra_crits' }),
        b('tonsOfDamage', 'Tons of Damage', undefined, { stat: 'save_skill_tons_of_damage' }),
        b('polyPower', 'Polychrome Power', undefined, { stat: 'save_skill_poly_power' }),
        b('mincer', 'Idle Obelisk Mincer', undefined, { stat: 'save_skill_mincer' }),
      ],
    },
    {
      title: 'Challenges',
      fields: [
        n('chal1', 'Per challenge complete +1%', 3, { stat: 'save_chal_per_complete' }),
        n('chalNode', 'Per skill-tree node +1%', 3, { stat: 'save_chal_per_node' }),
        n('chalOb', 'Per obelisk level +2%', 3, { stat: 'save_chal_per_obelisk' }),
      ],
    },
    {
      title: 'Cards',
      note: 'Enter each card bonus as a fraction, e.g. 0.5 for +50%.',
      fields: [
        n('cardAlex', 'Alex misc card', undefined, { step: 0.01 }),
        n('cardDwarf', 'Infernal Dwarf pet card', undefined, { step: 0.01 }),
        n('cardBear', 'Infernal Bear drone card', undefined, { step: 0.01 }),
      ],
    },
    {
      title: 'Pets',
      fields: [
        n('dwarf', 'Dwarf level', 10 + B('petLevelCap'), { stat: 'save_dwarf_level' }),
        n('whale', 'Whale level', 10 + B('petLevelCap'), { stat: 'save_whale_level' }),
        n('dino', 'Dino level', 10 + B('petLevelCap') + B('xanthe'), { stat: 'save_dino_level' }),
        b('dwarfSkin', 'Dwarf skin'),
      ],
    },
    {
      title: 'Construct',
      fields: [
        { kind: 'select', id: 'rhythm', label: 'Statue of Rhythm', default: 'None', options: STATUE_TIERS, stat: 'save_statue_rhythm', statMap: STATUE_TIER_VALUES },
        { kind: 'select', id: 'craftmanship', label: 'Statue of Craftmanship', default: 'None', options: STATUE_TIERS, stat: 'save_statue_craftmanship', statMap: STATUE_TIER_VALUES },
        { kind: 'select', id: 'comfort', label: 'Statue of Comfort', default: 'None', options: STATUE_TIERS.slice(0, 2), stat: 'save_statue_comfort', statMap: STATUE_TIER_VALUES },
        { kind: 'select', id: 'rodentia', label: 'Statue of Rodentia', default: 'None', options: STATUE_TIERS.slice(0, 2), stat: 'save_statue_rodentia', statMap: STATUE_TIER_VALUES },
      ],
    },
    { title: 'Stargazing', fields: [n('taurus', 'Taurus level', 22, { stat: 'save_taurus' }), n('scorpio', 'Scorpio level', 117, { stat: 'save_scorpio' })] },
    { title: 'Fishing', fields: [n('fish015', 'Pickaxe & bomb damage +0.15x', 25 + B('t1NoticeCap'))] },
    {
      title: 'Upgrades',
      fields: [
        n('baseDamage', 'Base damage', 155, { stat: 'save_base_damage' }),
        n('upLunarium', 'Increase upgrade caps +1 (Lunarium)', 3),
        n('upPinguinus', 'Increase upgrade caps +1 (Pinguinus)', 3),
        n('upRunite', '+10% (Runite)', upCap(10), { stat: 'save_up_runite' }),
        n('upAmethyst', '+15% (Amethyst)', upCap(10), { stat: 'save_up_amethyst' }),
        n('upDemonite', '+20% (Demonite)', upCap(10), { stat: 'save_up_demonite' }),
        n('upEarth', '+28% (Earth-C-137)', upCap(10), { stat: 'save_up_earth' }),
        n('upBlasph', '+35% (Blasphemite)', upCap(15), { stat: 'save_up_blasph' }),
        n('upCranium', 'Per card owned +1% (Cranium)', upCap(10), { stat: 'save_up_cranium' }),
        n('upTwinkle', 'Per statue +5% (Twinklestone)', upCap(94), { stat: 'save_up_twinkle' }),
        n('upIcebloom', 'Per statue +8% (Icebloom)', upCap(94), { stat: 'save_up_icebloom' }),
        n('upMacaw', '+0.02x (Macawrock)', upCap(44), { stat: 'save_up_macaw' }),
        n('upBloodOnyx', 'Per poly card +2% (Blood Onyx)', upCap(44), { stat: 'save_up_blood_onyx' }),
        n('upOmelet', '+0.04x (Omeletite)', upCap(44), { stat: 'save_up_omelet' }),
        n('upCognite', 'Pickaxe & bomb +0.06x (Cognite)', upCap(44), { stat: 'save_up_cognite' }),
        n('upChronite', '+0.1x (Chronite)', upCap(44), { stat: 'save_up_chronite' }),
        n('upCarpet', 'Pickaxe & bomb +0.08x (Carpetite)', upCap(44), { stat: 'save_up_carpet' }),
      ],
    },
    {
      title: 'Contracts',
      fields: [
        n('con1', 'Per contract complete +1%', conCap(1), { statArray: ['contracts_array', 1] }),
        n('con15', 'Pickaxe damage +15%', conCap(3), { statArray: ['contracts_array', 7] }),
        n('con008', 'Pickaxe damage +0.08x', conCap(5), { statArray: ['contracts_array', 24] }),
      ],
    },
  ];
}

const LABELS: Record<string, string> = {
  artifacts: 'Artifacts', items: 'Items', relics: 'Relics', store: 'Store', workshop: 'Workshop', skills: 'Skills',
  challenges: 'Challenges', cards: 'Cards', pets: 'Pets', construct: 'Construct', stars: 'Stargazing', fishing: 'Fishing',
  upgrades: 'Upgrades (incl. base)', contracts: 'Contracts',
};

export function pickaxeCalibrate(v: Values): Values {
  const raw = pickaxeDamage(v);
  const current = num(v, 'currentTotal');
  return { ...v, calibration: raw > 0 && current > 0 ? current / raw : 1 };
}

export const pickaxeCalc: CalculatorDef = {
  id: 'pickaxe-damage',
  icon: 'pickaxe-damage.png',
  title: 'Pickaxe Damage',
  category: 'Costs & Gains',
  summary: 'Adds up every source of pickaxe damage so you can see what an upgrade is worth.',
  source: { name: "Pickaxe Damage Calculator (Minnie's Version)", author: 'Minnie', url: 'https://docs.google.com/spreadsheets/d/1IHgJtGmvgRwF7UzIqPF9aM2S4dzNOREdHF_XyhXS39M/edit?usp=sharing' },
  sections,
  calibrate: pickaxeCalibrate,
  compute(v) {
    const g = pickaxeGroups(v);
    const raw = pickaxeDamage(v);
    const calibration = num(v, 'calibration') || 1;
    const total = raw * calibration;
    const current = num(v, 'currentTotal');
    const outputs: Output[] = [
      {
        label: 'Projected pickaxe damage',
        value: formatBig(total),
        tone: 'primary',
        help: total < 1e15 ? Math.round(total).toLocaleString('en-US') : total.toExponential(3),
      },
    ];
    if (current > 0) outputs.push({ label: 'In-game pickaxe damage', value: formatBig(current), tone: 'muted', help: 'From EXPORTSTATS' });
    if (calibration !== 1) outputs.push({ label: 'Model total (before calibration)', value: formatBig(raw), tone: 'muted', help: `×${formatNum(calibration, 3)} calibration` });
    return {
      outputs,
      tables: [{
        title: 'Multiplier by source',
        columns: ['Source', 'Multiplier'],
        rows: Object.entries(g).map(([k, x]) => [LABELS[k], '×' + formatNum(x, 3)]),
      }],
      notes: [
        'Max values on each field come from the original sheet (game version 2.0.x) and may lag behind the game.',
        'The total is calibrated to the EXPORTSTATS in-game value, so changing one input scales it correctly even while some groups are still manual.',
      ],
    };
  },
};
