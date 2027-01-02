import { formatBig, formatDuration, formatInt, formatNum, formatPct } from '../lib/format';
import { bool, num, type CalculatorDef, type Field, type Values } from '../lib/types';
import { obeliskFight, type PickStats } from './obeliskFight';
import { pickaxeCalc, pickaxeGroups } from './pickaxe';

/** Wiki formulas for the base obelisk stats (before armor reduction). */
export function obeliskBaseArmor(level: number): number {
  const l = Math.max(1, Math.round(level));
  if (l === 1) return 5; // OB1 is half its expected value.
  if (l <= 60) return Math.round(10 * 2.8 ** (l - 1));
  return Math.round(10 * 2.8 ** 60 * 9.5 ** (l - 60));
}

export function obeliskBaseHealth(level: number): number {
  const l = Math.max(1, Math.round(level));
  if (l <= 60) return Math.round(100_000 * 2.8 ** (l - 1));
  return Math.round(100_000 * 2.8 ** 60 * 30 ** (l - 60));
}

const OBELISK_UNLOCKS: Record<number, string> = {
  10: 'Challenges (Regular tier)',
  15: 'Cards',
  17: 'Pets',
  19: 'Construct (veins & statues)',
  30: 'Archaeology',
  35: 'Platinized statues (World 1)',
  37: 'Fishing',
  42: 'World 3 Monument',
  64: 'World 4 Monument',
  66: 'Archaeology Ascension',
};

const stat = (id: string, label: string, key: string, def: number, extra: Partial<Field> = {}): Field =>
  ({ kind: 'number', id, label, default: def, min: 0, step: 0.01, stat: key, ...extra }) as Field;

const pickFields: Field[] = [
  stat('damage', 'Pickaxe damage', 'pickaxe_damage', 0, { big: true }),
  stat('attackSpeed', 'Attacks per second', 'pickaxe_attack_speed_per_second', 1),
  stat('critChance', 'Crit chance', 'pickaxe_crit_chance', 0, { suffix: '%' }),
  stat('critDamage', 'Crit damage', 'pickaxe_crit_damage', 1, { suffix: '×' }),
  stat('superChance', 'Super crit chance', 'pickaxe_super_crit_chance', 0, { suffix: '%' }),
  stat('superDamage', 'Super crit damage', 'pickaxe_super_crit_damage', 1, { suffix: '×' }),
  stat('ultraChance', 'Ultra crit chance', 'pickaxe_ultra_crit_chance', 0, { suffix: '%' }),
  stat('ultraDamage', 'Ultra crit damage', 'pickaxe_ultra_crit_damage', 1, { suffix: '×' }),
  stat('omegaChance', 'Omega crit chance', 'pickaxe_omega_crit_chance', 0, { suffix: '%' }),
  stat('omegaDamage', 'Omega crit damage', 'pickaxe_omega_crit_damage', 1, { suffix: '×' }),
  stat('gameSpeed', 'Game speed', 'game_speed_multi', 1),
  stat('timerAdd', 'Obelisk timer add', 'obelisk_timer_add', 1),
  stat('cooldownMulti', 'Obelisk cooldown multi', 'obelisk_cooldown_multi', 1),
];

const itemFields: Field[] = [
  { kind: 'bool', id: 'rockCake', label: 'Use Rock Cake (+30% pickaxe damage)', default: false, stat: 'save_rock_cake' },
  { kind: 'bool', id: 'primalMeat', label: 'Use Primal Meat (+100% pickaxe damage)', default: false, stat: 'save_primal_meat' },
  { kind: 'bool', id: 'goldenPrimalMeat', label: 'Use Golden Primal Meat (Primal Meat gives +200% instead)', default: false },
  { kind: 'bool', id: 'hamburger', label: 'Use Hamburger (3× base pickaxe damage)', default: false, stat: 'save_hamburger' },
  { kind: 'bool', id: 'goldenHamburger', label: 'Use Golden Hamburger (doubles Hamburger)', default: false },
  { kind: 'number', id: 'hamburgerWorkshop', label: 'Hamburger workshop upgrade level', default: 0, min: 0, step: 1, help: 'Each level adds +0.12× to Hamburger (base 3×; max 8.64×); check the item tooltip.' },
  { kind: 'number', id: 'extraDamageMultiplier', label: 'Extra pickaxe damage multiplier (what-if)', default: 1, min: 1, step: 0.1, suffix: '×', help: 'Test a future upgrade: 1.2 = +20% damage.' },
  { kind: 'number', id: 'skillPoints', label: 'Unspent skill points', default: 0, min: 0, step: 1, stat: 'save_skill_points', hidden: true },
];

const contractFields: Field[] = [
  { kind: 'number', id: 'contracts', label: 'Contracts completed', default: 0, min: 0, step: 1, big: true, stat: 'save_contracts_completed' },
  { kind: 'number', id: 'con1', label: 'W1: Pick damage per contract +1% (level)', default: 0, min: 0, step: 1, statArray: ['contracts_array', 1] },
  { kind: 'number', id: 'con15', label: 'W1: Pick damage +15% (level)', default: 0, min: 0, step: 1, statArray: ['contracts_array', 7] },
  { kind: 'number', id: 'con008', label: 'W3: Pick damage 1.08× (level)', default: 0, min: 0, step: 1, statArray: ['contracts_array', 24] },
  { kind: 'number', id: 'extraContracts', label: 'What-if: extra contracts completed', default: 0, min: 0, step: 1, big: true, help: 'Scales damage using your current contract upgrade levels.' },
];

const hiddenPickaxeFields: Field[] = (() => {
  const own = new Set([
    'obeliskLevel', 'damageDone', 'armorReduction',
    ...pickFields.map((f) => f.id),
    ...itemFields.map((f) => f.id),
    ...contractFields.map((f) => f.id),
  ]);
  const source = typeof pickaxeCalc.sections === 'function' ? pickaxeCalc.sections({}) : pickaxeCalc.sections;
  return source
    .flatMap((s) => s.fields)
    .filter((f) => !own.has(f.id) && f.id !== 'currentTotal' && f.id !== 'calibration')
    .map((f) => ({ ...f, hidden: true }));
})();

function pickStats(v: Values, damage: number): PickStats {
  return {
    damage,
    attackSpeed: num(v, 'attackSpeed'),
    critChance: num(v, 'critChance'), critDamage: num(v, 'critDamage'),
    superChance: num(v, 'superChance'), superDamage: num(v, 'superDamage'),
    ultraChance: num(v, 'ultraChance'), ultraDamage: num(v, 'ultraDamage'),
    omegaChance: num(v, 'omegaChance'), omegaDamage: num(v, 'omegaDamage'),
    gameSpeed: num(v, 'gameSpeed'), timerAdd: num(v, 'timerAdd'), cooldownMulti: num(v, 'cooldownMulti'),
  };
}

function contractFactorAt(v: Values, completed: number) {
  const con1 = Math.max(0, num(v, 'con1'));
  const con15 = Math.max(0, num(v, 'con15'));
  const con008 = Math.max(0, num(v, 'con008'));
  return (1 + con1 * completed * 0.01 + con15 * 0.15) * (1 + con008 * 0.08);
}

const SOURCE_LABELS: Record<string, string> = {
  artifacts: 'Artifacts', items: 'Items', relics: 'Relics', store: 'Store', workshop: 'Workshop', skills: 'Skills',
  challenges: 'Challenges', cards: 'Cards', pets: 'Pets', construct: 'Construct', stars: 'Stargazing',
  fishing: 'Fishing', upgrades: 'Upgrades', contracts: 'Contracts',
};

export const nextObeliskCalc: CalculatorDef = {
  id: 'next-obelisk',
  icon: 'obelisk-base-icon.png',
  title: 'Can I Beat the Next Obelisk?',
  category: 'Decisions',
  summary: 'Checks the next obelisk\'s HP and armor against your pickaxe damage: can you hurt it, how many fights, and every damage source you can improve.',
  source: { name: 'Obelisk wiki (HP/armor formulas) + Obelisk Fight Calculator', author: 'Idle Obelisk Miner Wiki / ZanyT', url: 'https://shminer.miraheze.org/wiki/Obelisk' },
  keywords: ['next obelisk', 'can i beat', 'armor', 'blocked', 'damage', 'progression', 'what to do', 'hamburger', 'contracts'],
  sections: [
    {
      title: 'Next obelisk',
      note: 'Auto-filled from your save/EXPORTSTATS. The next target is one level above the obelisk level in the save.',
      fields: [
        { kind: 'number', id: 'obeliskLevel', label: 'Obelisk level already beaten', default: 0, min: 0, step: 1, stat: 'obelisk_level', help: 'Next target is this + 1.' },
        { kind: 'number', id: 'damageDone', label: 'Damage already done to next obelisk', default: 0, min: 0, step: 1, big: true, stat: 'save_obelisk_damage_done' },
        { kind: 'number', id: 'armorReduction', label: 'Obelisk armor multiplier', default: 1, min: 0, step: 0.01, stat: 'obelisk_armor_reduction', help: 'From EXPORTSTATS. 0.28 means armor is 28% of base (72% reduction), not 28% reduction.' },
      ],
    },
    {
      title: 'Pickaxe stats',
      fields: [...pickFields, ...hiddenPickaxeFields],
    },
    {
      title: 'Items & what-if',
      collapsed: true,
      note: 'Rock Cake (+30%) and Primal Meat (+100%, +200% with Golden) add together; Hamburger multiplies the result (base 3×, up to 8.64× with workshop levels; Golden doubles it).',
      fields: itemFields,
    },
    {
      title: 'Contracts',
      collapsed: true,
      note: 'Contract damage upgrades are auto-filled from the save. Use the what-if field to test extra completed contracts.',
      fields: contractFields,
    },
  ],
  compute(v) {
    const beaten = Math.max(0, Math.round(num(v, 'obeliskLevel')));
    const nextLevel = beaten + 1;
    const baseHp = obeliskBaseHealth(nextLevel);
    const baseArmor = obeliskBaseArmor(nextLevel);
    const armorMult = Math.max(0, num(v, 'armorReduction'));
    const effectiveArmor = baseArmor * armorMult;
    const damageDone = Math.min(baseHp, Math.max(0, num(v, 'damageDone')));
    const remainingHp = Math.max(0, baseHp - damageDone);

    const contracts = Math.max(0, num(v, 'contracts'));
    const con1 = Math.max(0, num(v, 'con1'));
    const con15 = Math.max(0, num(v, 'con15'));
    const con008 = Math.max(0, num(v, 'con008'));
    const extraContracts = Math.max(0, num(v, 'extraContracts'));
    const currentContractFactor = contractFactorAt(v, contracts);
    const extraContractFactor = currentContractFactor > 0
      ? contractFactorAt(v, contracts + extraContracts) / currentContractFactor
      : 1;

    const rawDamage = Math.max(0, num(v, 'damage'));
    const extraMultiplier = Math.max(1, num(v, 'extraDamageMultiplier'));
    const baseDamage = rawDamage * extraMultiplier * extraContractFactor;

    const rockCake = bool(v, 'rockCake');
    const primalMeat = bool(v, 'primalMeat');
    const goldenPrimalMeat = bool(v, 'goldenPrimalMeat');
    const hamburger = bool(v, 'hamburger');
    const goldenHamburger = bool(v, 'goldenHamburger');
    const hamburgerWorkshop = Math.max(0, num(v, 'hamburgerWorkshop'));
    const primalBonus = primalMeat ? 1 + (goldenPrimalMeat ? 1 : 0) : 0;
    const additiveItems = 1 + (rockCake ? 0.3 : 0) + primalBonus;
    const burgerMultiplier = hamburger ? (3 + 0.12 * hamburgerWorkshop) * (goldenHamburger ? 2 : 1) : 1;
    const itemMultiplier = additiveItems * burgerMultiplier;
    const itemDamage = baseDamage * itemMultiplier;
    const itemLabels: string[] = [];
    if (rockCake) itemLabels.push('Rock Cake');
    if (primalMeat) itemLabels.push(goldenPrimalMeat ? 'Golden Primal Meat' : 'Primal Meat');
    if (hamburger) itemLabels.push(goldenHamburger ? 'Golden Hamburger' : 'Hamburger');

    const fight = (damage: number) => {
      if (damage <= 0) return { blocked: true, result: null as ReturnType<typeof obeliskFight> | null };
      if (damage <= effectiveArmor) return { blocked: true, result: null };
      return { blocked: false, result: obeliskFight(pickStats(v, damage), remainingHp, effectiveArmor) };
    };
    const noItems = fight(baseDamage);
    const withItems = fight(itemDamage);
    const useItems = itemMultiplier > 1;
    const selected = useItems ? withItems : noItems;
    const selectedDamage = useItems ? itemDamage : baseDamage;
    const selectedLabel = useItems ? itemLabels.join(' + ') : 'No items';
    const other = useItems ? noItems : null;

    const ready = rawDamage > 0;
    const completed = remainingHp <= 0;
    const unlocked = OBELISK_UNLOCKS[nextLevel];
    const nextMilestone = Object.entries(OBELISK_UNLOCKS)
      .map(([lvl, text]) => ({ lvl: Number(lvl), text }))
      .filter((m) => m.lvl > nextLevel)
      .sort((a, b) => a.lvl - b.lvl)[0];
    const unlockText = unlocked ? `Unlocks ${unlocked}.` : nextMilestone ? `Next unlock: ${nextMilestone.text} at Obelisk ${nextMilestone.lvl}.` : '';

    if (!ready) {
      return {
        outputs: [
          { label: 'Verdict', value: 'Enter pickaxe damage to check', tone: 'muted' as const, primary: true },
          { label: 'Next obelisk', value: `Obelisk ${nextLevel}`, help: unlockText },
          { label: 'Base HP / remaining HP', value: `${formatBig(baseHp, 3)} / ${formatBig(remainingHp, 3)}` },
          { label: 'Effective armor', value: formatBig(effectiveArmor, 3), help: `Base armor ${formatBig(baseArmor, 3)} × ${formatNum(armorMult, 3)}` },
        ],
        notes: ['Import EXPORTSTATS or enter pickaxe damage and crit stats to get a verdict.'],
      };
    }

    const fmtFight = (f: typeof selected) => {
      if (f.blocked) return 'Blocked by armor';
      return `${formatInt(f.result!.attacks)} fight${f.result!.attacks === 1 ? '' : 's'} · ${formatDuration(f.result!.totalTime)}`;
    };

    let verdict: string;
    let tone: 'good' | 'bad' | 'muted' = 'good';
    if (completed) {
      verdict = `Already defeated — Obelisk ${nextLevel} has 0 HP remaining`;
    } else if (selected.blocked) {
      verdict = useItems ? `No — even with ${selectedLabel}, armor blocks all damage` : 'No — armor blocks all damage';
      tone = 'bad';
    } else {
      const r = selected.result!;
      verdict = `Yes — ${formatInt(r.attacks)} fight${r.attacks === 1 ? '' : 's'} (~${formatDuration(r.totalTime)})${useItems ? ` with ${selectedLabel}` : ''}`;
    }

    const damageNeeded = selected.blocked ? `> ${formatBig(effectiveArmor, 3)}` : 'Already above armor';
    const damageNeededHelp = selected.blocked && selectedDamage > 0
      ? `${formatNum(effectiveArmor / selectedDamage, 2)}× your pickaxe damage with ${selectedLabel.toLowerCase()}. Crits do not help until base damage exceeds armor.`
      : 'Armor is subtracted before critical multipliers.';
    const armorNeeded = selectedDamage > 0 && selectedDamage < baseArmor ? `Below ${formatNum(selectedDamage / baseArmor, 4)}` : 'None (damage already exceeds base armor)';
    const armorNeededHelp = selectedDamage > 0 && selectedDamage < baseArmor
      ? `Current multiplier ${formatNum(armorMult, 3)} (${formatPct(armorMult, 1)} of base armor).`
      : 'Current multiplier is not the limiting factor.';

    const outputs = [
      { label: 'Verdict', value: verdict, tone, primary: true, help: completed ? 'The save already has enough damage recorded.' : `${selectedLabel} · pickaxe damage ${formatBig(selectedDamage, 3)} vs effective armor ${formatBig(effectiveArmor, 3)}.` },
      { label: 'Next obelisk', value: `Obelisk ${nextLevel}`, help: unlockText },
      { label: 'Effective armor', value: formatBig(effectiveArmor, 3), help: `Base armor ${formatBig(baseArmor, 3)} × ${formatNum(armorMult, 3)} multiplier` },
      { label: 'HP remaining', value: formatBig(remainingHp, 3), help: `Base HP ${formatBig(baseHp, 3)} − damage done ${formatBig(damageDone, 3)}` },
      { label: 'Pickaxe damage', value: formatBig(baseDamage, 3), help: `With selected items: ${formatBig(itemDamage, 3)} (×${formatNum(itemMultiplier, 2)})` },
      { label: 'Pickaxe damage needed', value: damageNeeded, help: damageNeededHelp },
      { label: 'Armor multiplier needed', value: armorNeeded, help: armorNeededHelp },
      { label: `Fight estimate (${selectedLabel})`, value: completed ? 'Already defeated' : fmtFight(selected), tone: selected.blocked ? 'bad' as const : 'primary' as const },
    ];

    const scenarioRows: (string | number)[][] = [];
    const addScenario = (label: string, damage: number, f: typeof selected) => {
      const r = f.result;
      scenarioRows.push([
        label,
        formatBig(damage, 3),
        f.blocked ? 'No — armor blocks all damage' : 'Yes',
        completed ? '—' : f.blocked ? '—' : formatInt(r!.attacks),
        completed ? '—' : f.blocked ? '—' : formatDuration(r!.totalTime),
        completed || f.blocked ? '—' : formatBig(r!.perFight, 3),
        completed || f.blocked ? '—' : formatDuration(r!.fightLength),
        completed || f.blocked ? '—' : formatDuration(r!.cooldown),
      ]);
    };
    addScenario('No items', baseDamage, noItems);
    addScenario(itemLabels.length ? itemLabels.join(' + ') : 'Selected items', itemDamage, withItems);
    if (extraContracts > 0) addScenario('No items + extra contracts', rawDamage * extraMultiplier * contractFactorAt(v, contracts + extraContracts) / Math.max(currentContractFactor, 1e-12), fight(rawDamage * extraMultiplier * contractFactorAt(v, contracts + extraContracts) / Math.max(currentContractFactor, 1e-12)));

    const g = pickaxeGroups(v);
    const artCap = 25 + Math.max(0, num(v, 'artifactCap'));
    const t4Cap = artCap + Math.max(0, num(v, 't4ArtifactCap'));
    const maxStore = 10 + Math.max(0, num(v, 'gemUpgradeCap'));
    const petCap = 10 + Math.max(0, num(v, 'petLevelCap'));
    const ownedSkills = [
      bool(v, 'swingHarder') ? 'Swing Harder' : null,
      bool(v, 'superDamage') ? 'Super Damage' : null,
      bool(v, 'relicRampage') ? 'Relic Rampage' : null,
      bool(v, 'ultraCrits') ? 'What My Ultra Crits Can Crit?' : null,
      bool(v, 'tonsOfDamage') ? 'Tons of Damage' : null,
      bool(v, 'polyPower') ? 'Polychrome Power' : null,
      bool(v, 'mincer') ? 'Idle Obelisk Mincer' : null,
    ].filter(Boolean) as string[];

    const sourceDetails: Record<string, string> = {
      artifacts: `+10% lv ${num(v, 'art10')}/${artCap} · +25% lv ${num(v, 'art25')}/${artCap} · +60% lv ${num(v, 'art60')}/${artCap} · per statue lv ${num(v, 'artStatue')}/${t4Cap}`,
      items: itemLabels.length ? itemLabels.join(' + ') + ` (×${formatNum(itemMultiplier, 2)})` : 'None selected',
      relics: `+3% relics: ${formatInt(num(v, 'relic3'))} · +10% relics: ${formatInt(num(v, 'relic10'))}`,
      store: `Pickaxe Damage upgrade lv ${num(v, 'store020')}/${maxStore} · founder ${bool(v, 'founder') ? 'yes' : 'no'}`,
      workshop: `+3% lv ${num(v, 'ws3')} · +0.08× lv ${num(v, 'ws008')} · +0.10× lv ${num(v, 'ws010')}`,
      skills: `${ownedSkills.length ? ownedSkills.join(', ') : 'None owned'}${Math.round(num(v, 'skillPoints')) > 0 ? ` · ${formatInt(num(v, 'skillPoints'))} unspent SP` : ''}`,
      challenges: `${formatInt(num(v, 'challenges'))} completed · per challenge lv ${num(v, 'chal1')} · per node lv ${num(v, 'chalNode')} · per obelisk lv ${num(v, 'chalOb')}`,
      cards: `Total cards ${formatInt(num(v, 'totalCards'))} — see Pickaxe Damage calculator for card bonuses`,
      pets: `Dwarf lv ${num(v, 'dwarf')}/${petCap} · Whale lv ${num(v, 'whale')}/${petCap} · Dino lv ${num(v, 'dino')}`,
      construct: `Rhythm ${num(v, 'rhythm') ? 'built' : 'none'} · Craftmanship ${num(v, 'craftmanship') ? 'built' : 'none'} · W4 statues ${num(v, 'w4Statues')}`,
      stars: `Taurus lv ${num(v, 'taurus')} · Scorpio lv ${num(v, 'scorpio')}`,
      fishing: `Pickaxe & bomb notice lv ${num(v, 'fish015')}`,
      upgrades: `Base damage lv ${num(v, 'baseDamage')} · ore upgrades from save`,
      contracts: `${formatInt(contracts)} completed · per-contract +1% lv ${con1} · +15% lv ${con15} · 1.08× lv ${con008}`,
    };

    const tables: NonNullable<ReturnType<CalculatorDef['compute']>['tables']> = [{
      title: 'Fight scenarios',
      columns: ['Scenario', 'Pickaxe damage', 'Can damage?', 'Fights remaining', 'Time remaining', 'Damage / fight', 'Fight length', 'Cooldown'],
      rows: scenarioRows,
      highlight: useItems ? 1 : 0,
    }];

    tables.push({
      title: 'Damage sources (Pickaxe Damage model)',
      note: 'Current source multipliers from the auto-filled save/EXPORTSTATS. Open the Pickaxe Damage calculator to model individual upgrades.',
      columns: ['Source', 'Multiplier', 'Details / where to improve'],
      rows: Object.entries(g).map(([key, value]) => [SOURCE_LABELS[key] ?? key, `×${formatNum(value, 3)}`, sourceDetails[key] ?? '']),
    });

    const chosen = selected.blocked ? null : selected.result;
    if (chosen && !completed) {
      tables.push({
        title: `Crit tiers (${selectedLabel})`,
        columns: ['Tier', 'Chance', 'Damage after armor', 'Share of expected hit'],
        rows: chosen.tiers.map((t) => [t.name, formatPct(t.chance), formatBig(t.dmg, 3), formatPct(chosen.perHit > 0 ? (t.chance * t.dmg) / chosen.perHit : 0)]),
      });
    }

    const notes: string[] = [];
    if (completed) {
      notes.push(`Obelisk ${nextLevel} has no HP left in this save. Claim the reward in the Obelisk menu and check the next target.`);
    } else if (selected.blocked) {
      notes.push(`Armor is the blocker: your pickaxe damage (${formatBig(selectedDamage, 3)}) must be strictly higher than effective armor (${formatBig(effectiveArmor, 3)}) before crits can apply.`);
      if (selectedDamage > 0) notes.push(`You need about ${formatBig(effectiveArmor, 3)} pickaxe damage (${formatNum(effectiveArmor / selectedDamage, 2)}× your damage with ${selectedLabel.toLowerCase()}) to start dealing damage.`);
      if (useItems) {
        notes.push(`Items: ×${formatNum(itemMultiplier, 2)} total = (1 + Rock Cake/Primal additive ×${formatNum(additiveItems, 2)}) × Hamburger ×${formatNum(burgerMultiplier, 2)}.`);
        if (withItems.blocked) notes.push(`Even with ${selectedLabel} you are short. Rock Cake (+30%), Primal Meat (+100%, +200% Golden), and Hamburger (3× base, +0.12× per workshop level, doubled by Golden) can be combined for the fight.`);
      } else {
        notes.push('Rock Cake (+30%), Primal Meat (+100%, +200% Golden) and Hamburger (3× base, up to 8.64× from workshop, doubled by Golden) can multiply your damage for the fight. Enable them above to check.');
      }
      if (baseDamage > 0 && baseDamage < effectiveArmor && selectedDamage > 0) {
        // Contract gap estimate at current contract upgrade levels.
        const neededFactor = (effectiveArmor * 1.0000001) / Math.max(rawDamage * extraMultiplier * itemMultiplier, 1e-300);
        if (con1 > 0) {
          const requiredContractFactor = currentContractFactor * neededFactor;
          const denom = 1 + con008 * 0.08;
          const neededContracts = Math.ceil((requiredContractFactor / denom - 1 - con15 * 0.15) / (con1 * 0.01) - 1e-9);
          const more = Math.max(0, neededContracts - contracts);
          if (more > 0) notes.push(`Contracts: at your current per-contract level (lv ${con1}), about ${formatInt(more)} more completed contracts would close the armor gap. Current contract multiplier: ×${formatNum(currentContractFactor, 3)}.`);
        } else {
          notes.push(`Contracts: level up the W1 "Pick damage per contract +1%" upgrade — it is currently level 0, so your ${formatInt(contracts)} completed contracts give no damage yet.`);
        }
      }
      if (selectedDamage > 0 && selectedDamage < baseArmor) {
        notes.push(`Or reduce the armor multiplier below ${formatNum(selectedDamage / baseArmor, 4)} (currently ${formatNum(armorMult, 3)}). Your armor multiplier makes obelisks keep ${formatPct(armorMult, 1)} of their base armor.`);
      }
    } else if (selected.result) {
      const r = selected.result;
      notes.push(`You can damage Obelisk ${nextLevel}. ${useItems ? `With ${selectedLabel}, ` : ''}you need ${formatInt(r.attacks)} fight${r.attacks === 1 ? '' : 's'} (~${formatDuration(r.totalTime)}), dealing ${formatBig(r.perFight, 3)} per fight.`);
      if (other && !other.blocked) notes.push(`Without items: ${formatInt(other.result!.attacks)} fights (~${formatDuration(other.result!.totalTime)}). You can make it faster with Rock Cake, Primal Meat and Hamburger.`);
      else if (other?.blocked) notes.push('Without the selected items, armor blocks all damage. Keep using Rock Cake, Primal Meat and Hamburger for the fight.');
      notes.push('To finish faster: raise pickaxe damage/crit stats, attack speed, game speed, obelisk timer length, or lower obelisk cooldown. Damage persists between attempts.');
      notes.push(`Each fight lasts ${formatDuration(r.fightLength)} and the full cooldown is ${formatDuration(r.cooldown)}.`);
    }

    // Concrete sources with room to improve, based on the auto-filled save.
    const roomNotes: string[] = [];
    if (num(v, 'art10') < artCap || num(v, 'art25') < artCap || num(v, 'art60') < artCap || num(v, 'artStatue') < t4Cap) {
      roomNotes.push(`Artifacts: T1 +10% lv ${num(v, 'art10')}/${artCap}, T2 +25% lv ${num(v, 'art25')}/${artCap}, T3 +60% lv ${num(v, 'art60')}/${artCap}, T4 per statue lv ${num(v, 'artStatue')}/${t4Cap} — some are below cap; upgrade with Prestige Points.`);
    }
    if (num(v, 'store020') < maxStore) {
      roomNotes.push(`Store: Pickaxe Damage gem upgrade is lv ${num(v, 'store020')}/${maxStore} (×${formatNum(1 + 0.2 * num(v, 'store020'), 2)} now) — buy more levels for +20% each.`);
    }
    if (num(v, 'dwarf') < petCap || num(v, 'whale') < petCap) {
      roomNotes.push(`Pets: Dwarf lv ${num(v, 'dwarf')}/${petCap} (+20% per level), Whale lv ${num(v, 'whale')}/${petCap} (+10% per level). Level them up if you can.`);
    }
    if (num(v, 'chal1') < 3 || num(v, 'chalNode') < 3 || num(v, 'chalOb') < 3) {
      roomNotes.push(`Challenges: damage upgrades per challenge lv ${num(v, 'chal1')}/3, per skill node lv ${num(v, 'chalNode')}/3, per obelisk lv ${num(v, 'chalOb')}/3 — finish the challenge upgrade levels you are missing.`);
    }
    if (Math.round(num(v, 'skillPoints')) > 0) {
      roomNotes.push(`Skill Tree: you have ${formatInt(num(v, 'skillPoints'))} unspent skill points. Damage nodes include Swing Harder (+20%), Super Damage (+40%), What My Ultra Crits Can Crit? and Tons of Damage.`);
    }
    if (ownedSkills.length === 0 && Math.round(num(v, 'skillPoints')) === 0) {
      roomNotes.push('Skill Tree: no pickaxe damage nodes detected — check Swing Harder, Super Damage, What My Ultra Crits Can Crit? and Tons of Damage.');
    }
    if (num(v, 'relicRampage') === 0) {
      // no need to spam a missing optional skill; covered by skills row
    }
    if (roomNotes.length) notes.push(...roomNotes);
    notes.push('Full source multipliers are in the Damage sources table. For individual upgrade costs (artifacts, store, contracts, upgrades, badges), open the Pickaxe Damage calculator.');
    if (unlockText) notes.push(unlockText);

    return { outputs, tables, notes };
  },
};
