import { describe, expect, it } from 'vitest';
import { parseSaveFile, parseIni, saveFloor, summariseSave, SaveParseError } from './saveFile';

function container(ini: string): Uint8Array {
  const payload = new TextEncoder().encode(ini);
  const key = new TextEncoder().encode('save');
  const out = new Uint8Array(8 + 4 + 4 + key.length + 4 + 4 + payload.length);
  const view = new DataView(out.buffer);
  view.setInt32(0, 403, true); // tag
  view.setInt32(4, 1, true); // version
  let off = 8;
  view.setInt32(off, 1, true); // entry type
  off += 4;
  view.setInt32(off, key.length, true);
  off += 4;
  out.set(key, off);
  off += key.length;
  view.setInt32(off, 1, true); // value type
  off += 4;
  view.setInt32(off, payload.length, true);
  off += 4;
  out.set(payload, off);
  return out;
}

const INI = [
  '[currencies]',
  'ore_0="126.000000"',
  'ore_1="0.000000"',
  '[single_vars]',
  'lvl="11.000000"',
  'screen="1.000000"',
  'minername="Yhfaau"',
  'PLAYER_ID="abc123"',
  '[contract_levels]',
  'contractLvl_0="4.000000"',
  'contractLvl_1="2.000000"',
].join('\r\n');

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

describe('save.dat parser', () => {
  it('reads hex-wrapped containers', () => {
    const save = parseSaveFile(hex(container(INI)), 'save.dat');
    expect(save.meta.tag).toBe(403);
    expect(save.meta.version).toBe(1);
    expect(save.meta.fileName).toBe('save.dat');
    expect(save.sections.single_vars.lvl).toBe(11);
    expect(save.sections.currencies.ore_0).toBe(126);
    expect(save.sections.single_vars.minername).toBe('Yhfaau');
    expect(save.sections.single_vars.PLAYER_ID).toBe('abc123');
  });

  it('accepts raw binary bytes too', () => {
    const save = parseSaveFile(container(INI));
    expect(save.sections.contract_levels.contractLvl_0).toBe(4);
  });

  it('rejects unrelated files with a clear error', () => {
    expect(() => parseSaveFile('not a save')).toThrow(SaveParseError);
  });

  it('parses INI sections and keeps non-numeric strings', () => {
    const sections = parseIni('[a]\nx="1.5"\ny="hello"\nz="0.000000"');
    expect(sections.a).toEqual({ x: 1.5, y: 'hello', z: 0 });
  });

  it('summarises the player-facing fields', () => {
    const summary = summariseSave(parseSaveFile(container(INI)));
    expect(summary).toMatchObject({ level: 11, floor: 2, name: 'Yhfaau', sections: 3, values: 8 });
    expect(summary.currencies).toEqual([{ key: 'ore_0', value: 126 }]);
  });

  it('converts a per-world screen to a global floor', () => {
    expect(saveFloor({ screen: 0, lvlWorld: 1 })).toBe(1);
    expect(saveFloor({ screen: 7, lvlWorld: 2 })).toBe(50);
    expect(saveFloor({ screen: 0, lvlWorld: 3 })).toBe(73);
    expect(saveFloor({ screen: 0, lvlWorld: 4 })).toBe(103);
  });
});
