import { formatBig, formatNum } from '../lib/format';
import { num, str, type CalculatorDef, type Values } from '../lib/types';

type Bomb = 'gem' | 'battery' | 'cherry' | 'd20' | 'founder';

const ALIASES: Record<string, Bomb> = {
  '💎': 'gem', gem: 'gem', gems: 'gem',
  '🔋': 'battery', battery: 'battery', batteries: 'battery',
  '🍒': 'cherry', cherry: 'cherry', cherries: 'cherry',
  '🎲': 'd20', d20: 'd20', dice: 'd20',
  '⛲': 'founder', founder: 'founder', founders: 'founder', f: 'founder',
};

export function parseRotation(text: string): Bomb[] {
  const out: Bomb[] = [];
  for (const token of text.toLowerCase().split(/[\s,>|/]+/)) {
    const t = token.trim();
    if (!t) continue;
    const b = ALIASES[t] ?? ALIASES[t.replace(/[^a-z0-9💎🔋🍒🎲⛲]/g, '')];
    if (b) out.push(b);
  }
  return out;
}

export const ROTATIONS: { id: string; label: string; sequence: string }[] = [
  { id: 'gem', label: 'Default Gem', sequence: '💎 ⛲ 🍒 💎 🎲 ⛲ 🔋 ⛲ 🍒 💎 🎲 🔋 🍒 💎 ⛲ 🎲 🔋 🍒 💎 ⛲ 🎲 🔋 🍒' },
  { id: 'battery', label: 'Default Battery', sequence: '💎 ⛲ 🍒 🔋 ⛲ 🎲 💎 ⛲ 🍒 🔋 🎲 🍒 🔋 🎲 💎 ⛲ 🍒 🔋 🎲 🍒 🔋 🎲 💎' },
  { id: 'd20', label: 'Default D20', sequence: '💎 ⛲ 🍒 🎲 🔋 💎 ⛲ 🍒 🎲 🔋 💎 ⛲ 🍒 🎲 🔋 💎 ⛲ 🍒 🎲 🔋 💎 ⛲ 🍒' },
];

export interface RotationInputs {
  sequence: string;
  gemsPerGemBomb: number;
  batteryRefill: number;
  d20Chance: number; // 0-1
  d20Refill: number;
  cherryTriple: number; // 0-1
  freeBomb: number; // 0-1
  gemCharges: number;
  batteryCharges: number;
  cherryCharges: number;
  d20Charges: number;
  founderCharges: number;
  bombCap: number;
  fireInterval: number;
  gameSpeed: number;
  founderDuration: number;
  founderMultiplier: number;
  cycles: number;
}

export interface RotationResult {
  label: string;
  gems: number;
  gemsPerCycle: number;
  gemsPerHour: number;
  gemBombs: number;
  freeBombs: number;
  fired: number;
  founderUptime: number;
}

function spread(charges: Record<Bomb, number>, caps: Record<Bomb, number>, amount: number) {
  const types: Bomb[] = ['gem', 'battery', 'cherry', 'd20', 'founder'];
  const each = amount / types.length;
  for (const t of types) charges[t] = Math.min(caps[t], charges[t] + each);
}

export function simulateRotation(seq: Bomb[], i: RotationInputs, label = 'Rotation'): RotationResult {
  const cap = Math.max(1, i.bombCap);
  const caps: Record<Bomb, number> = { gem: cap, battery: cap, cherry: cap, d20: cap, founder: cap };
  const charges: Record<Bomb, number> = {
    gem: Math.min(cap, Math.max(0, i.gemCharges)),
    battery: Math.min(cap, Math.max(0, i.batteryCharges)),
    cherry: Math.min(cap, Math.max(0, i.cherryCharges)),
    d20: Math.min(cap, Math.max(0, i.d20Charges)),
    founder: Math.min(cap, Math.max(0, i.founderCharges)),
  };
  const cycles = Math.max(1, Math.round(i.cycles));
  const expected = 1 / (1 - Math.min(0.99, Math.max(0, i.freeBomb)));
  let gems = 0;
  let gemBombs = 0;
  let freeBombs = 0;
  let fired = 0;
  let founderBombs = 0;
  let free = 0;

  for (let c = 0; c < cycles; c++) {
    for (const bomb of seq) {
      if (free > 0) {
        free--;
        freeBombs++;
      } else if (charges[bomb] >= 1) {
        charges[bomb] -= 1;
      } else {
        continue;
      }
      fired += expected;
      if (bomb === 'gem') {
        gems += i.gemsPerGemBomb * expected;
        gemBombs += expected;
      } else if (bomb === 'battery') {
        spread(charges, caps, i.batteryRefill);
      } else if (bomb === 'cherry') {
        free += 1 + 2 * i.cherryTriple;
      } else if (bomb === 'd20') {
        spread(charges, caps, i.d20Chance * i.d20Refill);
      } else if (bomb === 'founder') {
        founderBombs += expected;
      }
    }
  }

  const cycleTime = (fired * i.fireInterval) / Math.max(0.01, i.gameSpeed);
  const founderUptime = founderBombs * i.founderDuration;
  const speedBonus = cycleTime > 0 ? 1 + (founderUptime / cycleTime) * (i.founderMultiplier - 1) : 1;
  const gemsPerCycle = gems / cycles;
  const gemsPerHour = cycleTime > 0 ? (gems / cycles / cycleTime) * 3600 * speedBonus : 0;
  return { label, gems, gemsPerCycle, gemsPerHour, gemBombs: gemBombs / cycles, freeBombs: freeBombs / cycles, fired: fired / cycles, founderUptime: founderUptime / cycles };
}

function inputs(v: Values): RotationInputs {
  return {
    sequence: '',
    gemsPerGemBomb: num(v, 'gemsPerGemBomb'),
    batteryRefill: num(v, 'batteryRefill'),
    d20Chance: num(v, 'd20Chance') / 100,
    d20Refill: num(v, 'd20Refill'),
    cherryTriple: num(v, 'cherryTriple') / 100,
    freeBomb: num(v, 'freeBomb') / 100,
    gemCharges: num(v, 'gemCharges'),
    batteryCharges: num(v, 'batteryCharges'),
    cherryCharges: num(v, 'cherryCharges'),
    d20Charges: num(v, 'd20Charges'),
    founderCharges: num(v, 'founderCharges'),
    bombCap: num(v, 'bombCap'),
    fireInterval: num(v, 'fireInterval'),
    gameSpeed: num(v, 'gameSpeed'),
    founderDuration: num(v, 'founderDuration'),
    founderMultiplier: num(v, 'founderMultiplier'),
    cycles: num(v, 'cycles'),
  };
}

export const bombRotationCalc: CalculatorDef = {
  id: 'bomb-rotation',
  icon: 'auto-bomber.png',
  title: 'Bomb Rotation',
  category: 'Gems',
  summary: 'Compare bomb rotations by expected gems per hour, using the sheet’s preset sequences.',
  source: { name: 'Ultimate Gem Calculator 2.2 — YourBomber', author: 'Aizenmyo', url: 'https://docs.google.com/spreadsheets/d/1XscDMDkk59Btu1fQld09GQGmGpWxxNIszSFR1ujj_wE/edit?usp=sharing' },
  keywords: ['bomb', 'rotation', 'gem', 'battery', 'd20', 'cherry'],
  sections: [
    {
      title: 'Rotation',
      fields: [
        { kind: 'select', id: 'preset', label: 'Preset', default: 'gem', options: [...ROTATIONS.map((r) => ({ value: r.id, label: r.label })), { value: 'custom', label: 'Custom sequence' }] },
        { kind: 'text', id: 'custom', label: 'Custom sequence', default: '', help: 'Use emoji or names: 💎 🔋 🍒 🎲 ⛲ / gem battery cherry d20 founder.' },
      ],
    },
    {
      title: 'Bomb values',
      fields: [
        { kind: 'number', id: 'gemsPerGemBomb', label: 'Gems per gem bomb', default: 1, min: 0, step: 0.01, big: true },
        { kind: 'number', id: 'batteryRefill', label: 'Battery refills', default: 2, min: 0, step: 1 },
        { kind: 'number', id: 'd20Chance', label: 'D20 refill chance', default: 5, min: 0, max: 100, step: 0.1, suffix: '%' },
        { kind: 'number', id: 'd20Refill', label: 'D20 refills', default: 1, min: 0, step: 1 },
        { kind: 'number', id: 'cherryTriple', label: 'Cherry triple chance', default: 0, min: 0, max: 100, step: 0.1, suffix: '%', stat: 'bomb_cherry3x_chance' },
        { kind: 'number', id: 'freeBomb', label: 'Free bomb chance', default: 0, min: 0, max: 99, step: 0.1, suffix: '%', stat: 'bomb_free_chance' },
      ],
    },
    {
      title: 'Charges & timing',
      collapsed: true,
      fields: [
        { kind: 'number', id: 'gemCharges', label: 'Gem charges', default: 20, min: 0, step: 1 },
        { kind: 'number', id: 'batteryCharges', label: 'Battery charges', default: 20, min: 0, step: 1 },
        { kind: 'number', id: 'cherryCharges', label: 'Cherry charges', default: 20, min: 0, step: 1 },
        { kind: 'number', id: 'd20Charges', label: 'D20 charges', default: 20, min: 0, step: 1 },
        { kind: 'number', id: 'founderCharges', label: 'Founder charges', default: 5, min: 0, step: 1 },
        { kind: 'number', id: 'bombCap', label: 'Max charges per type', default: 100, min: 1, step: 1 },
        { kind: 'number', id: 'fireInterval', label: 'Seconds between bombs', default: 1.5, min: 0.01, step: 0.01, suffix: 's' },
        { kind: 'number', id: 'gameSpeed', label: 'Game speed', default: 1, min: 0.01, step: 0.01, stat: 'game_speed_multi' },
        { kind: 'number', id: 'cycles', label: 'Cycles to average', default: 50, min: 1, step: 1 },
      ],
    },
  ],
  compute(v) {
    const i = inputs(v);
    const preset = str(v, 'preset');
    const custom = str(v, 'custom');
    const selectedSeq = preset === 'custom' ? parseRotation(custom) : parseRotation(ROTATIONS.find((r) => r.id === preset)?.sequence ?? '');
    if (!selectedSeq.length) {
      return { outputs: [{ label: 'Bomb rotation', value: 'Enter a sequence like 💎 🔋 🍒 🎲', tone: 'muted' }] };
    }
    const selected = simulateRotation(selectedSeq, i, preset === 'custom' ? 'Custom' : ROTATIONS.find((r) => r.id === preset)?.label ?? 'Rotation');
    const rows = ROTATIONS.map((r) => simulateRotation(parseRotation(r.sequence), i, r.label));
    if (preset === 'custom') rows.push(selected);
    rows.sort((a, b) => b.gemsPerHour - a.gemsPerHour);
    const best = rows[0];
    return {
      outputs: [
        { label: 'Gems / hour (selected)', value: formatBig(selected.gemsPerHour), tone: 'primary' },
        { label: 'Gems / cycle', value: formatBig(selected.gemsPerCycle) },
        { label: 'Gem bombs / cycle', value: formatNum(selected.gemBombs, 2) },
        { label: 'Best preset', value: best.label, help: `${formatBig(best.gemsPerHour)} gems/hour` },
      ],
      tables: [{
        title: 'Rotation comparison',
        columns: ['Rotation', 'Gems / hour', 'Gems / cycle', 'Gem bombs / cycle', 'Free bombs / cycle'],
        rows: rows.map((r) => [r.label, formatBig(r.gemsPerHour), formatBig(r.gemsPerCycle), formatNum(r.gemBombs, 2), formatNum(r.freeBombs, 2)]),
        highlight: rows.findIndex((r) => r.label === selected.label),
      }],
      notes: [
        'V1 charge-flow estimate: battery/D20 refills are spread across the five bomb types, cherry gives 1 + 2×triple free bombs, and the founder bomb adds average 2× game speed.',
        'The full Ultimate Gem rotation tab is a recursive state machine with per-column charge caps; this port is the transparent first pass.',
      ],
    };
  },
};
