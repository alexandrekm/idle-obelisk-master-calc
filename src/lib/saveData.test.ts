import { afterEach, describe, expect, it } from 'vitest';
import { clearExportStats, setExportStats, statArrayItem, statNumber } from './exportStats';
import { clearSaveFile, saveDerivedStats, saveSeries, setSaveFile } from './saveData';
import type { SaveFile } from './saveFile';

function file(): SaveFile {
  return {
    meta: { tag: 403, version: 1, payloadBytes: 0, importedAt: 123 },
    sections: {
      single_vars: { screen: 7, lvlWorld: 3, obeliskLvl: 12, quests_complete_w4: 4 },
      contract_levels: Object.fromEntries(Array.from({ length: 33 }, (_, i) => [`contractLvl_${i}`, i])),
      drone_suits: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`droneSuitUpgrade_${i}`, 10 + i])),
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
      current_floor: 80,
      worlds_unlocked: 3,
      obelisk_level: 12,
      world_4_quest_progress: 4,
    });
  });

  it('turns indexed keys into contiguous arrays', () => {
    expect(saveSeries(file(), 'drone_suits', 'droneSuitUpgrade_')).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(saveDerivedStats(file()).contracts_array).toHaveLength(33);
  });

  it('fills calculator lookups and lets EXPORTSTATS win on overlap', () => {
    setSaveFile(file());
    expect(statNumber('current_floor')).toBe(80);
    expect(statArrayItem('contracts_array', 4)).toBe(3);
    expect(statNumber('obelisk_level')).toBe(12);

    setExportStats({ stats: { current_floor: 99, obelisk_level: 50 } });
    expect(statNumber('current_floor')).toBe(99);
    expect(statNumber('obelisk_level')).toBe(50);
  });

  it('clamps worlds to the four-game-world range', () => {
    const f = file();
    f.sections.single_vars.lvlWorld = 9;
    expect(saveDerivedStats(f).worlds_unlocked).toBe(4);
  });
});
