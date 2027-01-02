import { describe, expect, it } from 'vitest';
import { nextObeliskCalc, obeliskBaseArmor, obeliskBaseHealth } from './nextObelisk';

const rel = (a: number, b: number) => Math.abs(a - b) / Math.abs(b);

const pick = {
  damage: 5793331777766532,
  attackSpeed: 9.84,
  critChance: 101,
  critDamage: 9.30852,
  superChance: 90,
  superDamage: 5.46,
  ultraChance: 85,
  ultraDamage: 3,
  omegaChance: 42,
  omegaDamage: 3,
  gameSpeed: 2.222,
  timerAdd: 13,
  cooldownMulti: 0.58,
};

describe('next obelisk advisor', () => {
  it('uses the wiki base HP and armor formulas', () => {
    expect(obeliskBaseArmor(1)).toBe(5);
    expect(obeliskBaseArmor(2)).toBe(28);
    expect(rel(obeliskBaseArmor(36), 4.4723017385997e16)).toBeLessThan(1e-12);
    expect(rel(obeliskBaseArmor(37), 1.2522444868079e17)).toBeLessThan(1e-12);
    expect(rel(obeliskBaseArmor(61), 6.42e28)).toBeLessThan(1e-3);
    expect(rel(obeliskBaseHealth(37), 1.2522444868079e21)).toBeLessThan(1e-12);
    expect(rel(obeliskBaseHealth(61), 2.026e33)).toBeLessThan(1e-3);
  });

  it('says no for the real save: OB37 armor is higher than pickaxe damage even with Rock Cake', () => {
    const r = nextObeliskCalc.compute({
      obeliskLevel: 36,
      damageDone: 0,
      armorReduction: 0.28,
      ...pick,
      rockCake: true,
      primalMeat: false,
      goldenPrimalMeat: false,
      hamburger: true,
      goldenHamburger: false,
      hamburgerWorkshop: 0,
      contracts: 714,
      con1: 0,
      con15: 0,
      con008: 0,
      extraContracts: 0,
      extraDamageMultiplier: 1,
      skillPoints: 29,
    });
    const verdict = r.outputs[0];
    expect(verdict.value).toMatch(/^No — even with Rock Cake \+ Hamburger/);
    expect(verdict.tone).toBe('bad');
    expect(r.outputs[1].value).toBe('Obelisk 37');
    expect(r.outputs[1].help).toContain('Fishing');
    expect(r.tables?.[0].rows[0][2]).toBe('No — armor blocks all damage');
    expect(r.tables?.[0].rows[1][2]).toBe('No — armor blocks all damage');
    expect(r.notes?.join(' ')).toContain('1.55×');
    expect(r.notes?.join(' ')).toContain('0.18');
    expect(r.notes?.join(' ')).toContain('29 unspent skill points');
    expect(r.notes?.join(' ')).toContain('Hamburger');
    expect(r.notes?.join(' ')).toContain('contracts');
    expect(r.tables?.[1].title).toContain('Damage sources');
    expect(r.tables?.[1].rows.some((row) => row[0] === 'Items' && String(row[1]).includes('3.9'))).toBe(true);
  });

  it('says yes and gives fights/time when damage is above armor', () => {
    const r = nextObeliskCalc.compute({
      obeliskLevel: 1,
      damageDone: 0,
      armorReduction: 1,
      damage: 500,
      attackSpeed: 2,
      critChance: 0,
      critDamage: 1,
      superChance: 0,
      superDamage: 1,
      ultraChance: 0,
      ultraDamage: 1,
      omegaChance: 0,
      omegaDamage: 1,
      gameSpeed: 1,
      timerAdd: 1,
      cooldownMulti: 1,
      rockCake: false,
      primalMeat: false,
      goldenPrimalMeat: false,
      extraDamageMultiplier: 1,
      skillPoints: 0,
    });
    // OB2: 280,000 HP, 28 armor. Hit = 472, 2 hits/s, 30s fight => 28,320 per fight => 10 fights.
    expect(r.outputs[0].value).toMatch(/^Yes — 10 fights/);
    expect(r.outputs[0].tone).toBe('good');
    expect(r.tables?.[0].rows[0][3]).toBe('10');
    const crit = r.tables?.find((t) => t.title.includes('Crit tiers'));
    expect(crit).toBeTruthy();
  });
});
