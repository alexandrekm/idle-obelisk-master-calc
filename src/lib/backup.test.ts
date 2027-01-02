import { describe, expect, it } from 'vitest';
import { backupFileName, buildBackupText, parseBackupText } from './backup';

const state = {
  notation: '"game"',
  'calc:fishing': '{"upg0":3,"activeDock":"0"}',
  savefile: '{"meta":{"tag":403},"sections":{}}',
  exportstats: '{"raw":{"stats":{"obelisk_level":37}}}',
};

describe('backup files', () => {
  it('round-trips multiple backup entries as plain JSON', async () => {
    const text = await buildBackupText(state);
    const envelope = JSON.parse(text);
    expect(envelope).toMatchObject({ app: 'iom-calc', kind: 'state-backup', version: 1, encrypted: false });
    const parsed = await parseBackupText(text);
    expect(parsed.encrypted).toBe(false);
    expect(parsed.state).toEqual(state);
  });

  it('round-trips encrypted backups and rejects the wrong passphrase', async () => {
    const text = await buildBackupText(state, 'correct horse battery staple');
    const envelope = JSON.parse(text);
    expect(envelope).toMatchObject({ encrypted: true });
    expect(envelope.state).toBeUndefined();
    expect(text).not.toContain('calc:fishing');
    expect(text).not.toContain('savefile');

    const parsed = await parseBackupText(text, 'correct horse battery staple');
    expect(parsed).toMatchObject({ encrypted: true, state });
    await expect(parseBackupText(text, 'wrong passphrase')).rejects.toThrow(/Could not decrypt/);
    await expect(parseBackupText(text, '')).rejects.toThrow(/encrypted/);
  });

  it('rejects files that are not Obelisk state backups', async () => {
    await expect(parseBackupText('not json')).rejects.toThrow(/valid state backup/);
    await expect(parseBackupText(JSON.stringify({ app: 'other' }))).rejects.toThrow(/not an Obelisk Calc/);
    await expect(parseBackupText(JSON.stringify({ app: 'iom-calc', kind: 'state-backup', version: 1, encrypted: false, state: {} }))).rejects.toThrow(/no saved calculator data/);
  });

  it('names files by date and encryption', () => {
    expect(backupFileName(false)).toMatch(/^obelisk-state-\d{4}-\d{2}-\d{2}\.json$/);
    expect(backupFileName(true)).toMatch(/^obelisk-state-\d{4}-\d{2}-\d{2}-encrypted\.json$/);
  });
});
