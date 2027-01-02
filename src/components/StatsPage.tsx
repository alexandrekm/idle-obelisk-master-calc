import { useRef, useState } from 'preact/hooks';
import { applyBackupState, backupFileName, buildBackupText, parseBackupText, snapshotState } from '../lib/backup';
import { clearExportStats, countStats, parseExportStats, setExportStats } from '../lib/exportStats';
import { formatBig } from '../lib/format';
import { clearSaveFile, setSaveFile } from '../lib/saveData';
import { parseSaveFile, summariseSave } from '../lib/saveFile';
import { useRawExportStats, useSaveFile } from './hooks';

function errorText(e: unknown) {
  return e instanceof Error ? e.message : 'Could not read that.';
}

const SAVE_FOLDER = '~/Library/Containers/com.checkbox.idleobeliskminer/Data/Documents';

type SavePicker = (options: {
  id?: string;
  multiple?: boolean;
  startIn?: string;
  types?: { description: string; accept: Record<string, string[]> }[];
}) => Promise<{ getFile: () => Promise<File> }[]>;

export function StatsPage() {
  const exported = useRawExportStats();
  const save = useSaveFile();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [pickerNote, setPickerNote] = useState('');
  const [backupPass, setBackupPass] = useState('');
  const [backupMessage, setBackupMessage] = useState('');
  const [backupError, setBackupError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const apply = (t: string) => {
    try {
      setExportStats(parseExportStats(t));
      setText('');
      setError('');
    } catch (e) {
      setError(errorText(e));
    }
  };

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      setText(t);
      apply(t);
    } catch {
      setError('Clipboard access was blocked. Long-press the box below and paste instead.');
    }
  };

  const importSave = async (file: File) => {
    try {
      const parsed = parseSaveFile(await file.arrayBuffer(), file.name);
      setSaveFile(parsed);
      setSaveError('');
    } catch (e) {
      setSaveError(errorText(e));
    }
  };

  const pickSave = async () => {
    const picker = (window as unknown as { showOpenFilePicker?: SavePicker }).showOpenFilePicker;
    if (!picker) {
      fileInput.current?.click();
      return;
    }
    try {
      const [handle] = await picker.call(window, {
        id: 'iom-save',
        multiple: false,
        startIn: 'documents',
        types: [{ description: 'Idle Obelisk Miner save', accept: { 'application/octet-stream': ['.dat', '.txt'] } }],
      });
      await importSave(await handle.getFile());
    } catch (e) {
      if ((e as DOMException | undefined)?.name === 'AbortError') return;
      setSaveError(errorText(e));
    }
  };

  const copySaveFolder = async () => {
    try {
      await navigator.clipboard.writeText(SAVE_FOLDER);
      setPickerNote('Folder path copied. In the file dialog press ⇧⌘G, paste it, then choose save.dat.');
    } catch {
      setPickerNote(`Copy this folder path: ${SAVE_FOLDER}`);
    }
  };

  const download = () => {
    if (!save) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'save.parsed.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportBackup = async () => {
    setBackupMessage('');
    setBackupError('');
    try {
      const encrypted = backupPass.trim().length > 0;
      const text = await buildBackupText(snapshotState(), backupPass);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName(encrypted);
      a.click();
      URL.revokeObjectURL(url);
      setBackupMessage(encrypted
        ? 'Encrypted backup downloaded. Keep the passphrase — it is required to import this file.'
        : 'Backup downloaded. It is not encrypted.');
    } catch (e) {
      setBackupError(errorText(e));
    }
  };

  const importBackup = async (file: File) => {
    setBackupMessage('');
    setBackupError('');
    try {
      const contents = await parseBackupText(await file.text(), backupPass);
      if (!window.confirm('Replace all calculator inputs, imported EXPORTSTATS and save.dat on this device with this backup?')) return;
      applyBackupState(contents.state, true);
      setBackupMessage('Backup imported. Reloading…');
      setTimeout(() => window.location.reload(), 400);
    } catch (e) {
      setBackupError(errorText(e));
    }
  };

  const summary = save ? summariseSave(save) : null;
  const saveFacts: [string, string][] = [];
  if (summary) {
    if (summary.level !== undefined) saveFacts.push(['Level', String(summary.level)]);
    if (summary.world !== undefined) saveFacts.push(['World', String(summary.world)]);
    if (summary.floor !== undefined) saveFacts.push(['Export floor', String(summary.floor)]);
    if (summary.playtime !== undefined) saveFacts.push(['Playtime', `${Math.round(summary.playtime)}s`]);
    if (summary.currencies.length) {
      const top = [...summary.currencies].sort((a, b) => b.value - a.value).slice(0, 4);
      const extra = summary.currencies.length - top.length;
      saveFacts.push([
        'Ore',
        top.map((c) => `${c.key.replace('ore_', 'ore ')}: ${formatBig(c.value)}`).join(', ') +
          (extra > 0 ? ` +${extra} more` : ''),
      ]);
    }
  }

  return (
    <div class="calc-page">
      <header class="calc-head">
        <a href="#/" class="back">‹ All calculators</a>
        <h1>Your stats</h1>
        <p class="muted">
          Import both sources for the best auto-fill. <code>EXPORTSTATS</code> has the game's computed multipliers; the{' '}
          <code>save.dat</code> file has the raw build (upgrade levels, contracts, drone suits, floor) that the export leaves out.
        </p>
      </header>

      <section class="card">
        <div class="card-head">
          <h2>Save file</h2>
          {save && <span class="pill">{summary?.sections} sections</span>}
        </div>
        <p class="muted">
          Everything stays in your browser. On macOS the file is at{' '}
          <code>~/Library/Containers/com.checkbox.idleobeliskminer/Data/Documents/save.dat</code>.
        </p>

        {save && summary ? (
          <>
            <p class="muted">
              {save.meta.fileName ?? 'save.dat'} · {summary.values.toLocaleString()} values · imported{' '}
              {new Date(save.meta.importedAt).toLocaleString()}
            </p>
            <div class="save-facts">
              {saveFacts.map(([label, value]) => (
                <div class="save-fact" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <p class="muted">
              The save fills contract upgrade levels, drone suit levels, current floor, worlds unlocked, obelisk level and
              World 4 quest progress. EXPORTSTATS still supplies the computed multipliers.
            </p>
            <div class="row">
              <button class="btn ghost" onClick={clearSaveFile}>Delete save data</button>
              <button class="btn ghost" onClick={download}>Download parsed JSON</button>
            </div>
          </>
        ) : (
          <>
            <div
              class={`dropzone${dragging ? ' over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer?.files?.[0];
                if (file) void importSave(file);
              }}
            >
              <p>Drop <code>save.dat</code> here</p>
              <div class="row">
                <button type="button" class="btn" onClick={() => void pickSave()}>Find save.dat</button>
                <button type="button" class="btn ghost" onClick={() => void copySaveFolder()}>Copy save folder path</button>
              </div>
              <input
                ref={fileInput}
                type="file"
                accept=".dat,.txt,text/plain,application/octet-stream"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) void importSave(file);
                }}
              />
              <p class="muted small">
                Browsers can’t open a folder directly. Use <strong>Copy save folder path</strong>, then press ⇧⌘G in
                the file dialog and paste it. The picker remembers the last folder after the first pick.
              </p>
              {pickerNote && <p class="note">{pickerNote}</p>}
            </div>
            {saveError && <p class="error">{saveError}</p>}
          </>
        )}
      </section>

      <section class="card">
        <div class="card-head">
          <h2>Backup &amp; transfer</h2>
          <span class="pill">export / import</span>
        </div>
        <p class="muted">
          Download one file containing all calculator inputs, imported EXPORTSTATS and save.dat, then import it on another
          device. Nothing is uploaded to a server.
        </p>
        <div class="field">
          <label for="backup-pass">Passphrase (optional)</label>
          <input
            id="backup-pass"
            type="password"
            autoComplete="new-password"
            placeholder="Leave blank for an unencrypted file"
            value={backupPass}
            onInput={(e) => setBackupPass((e.target as HTMLInputElement).value)}
          />
          <small class="hint">If set, the file is encrypted with AES-GCM. Use the same passphrase when importing.</small>
        </div>
        <div class="row">
          <button class="btn" onClick={() => void exportBackup()}>Export state file</button>
          <label class="btn ghost">
            Import state file
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const input = e.target as HTMLInputElement;
                const file = input.files?.[0];
                input.value = '';
                if (file) void importBackup(file);
              }}
            />
          </label>
        </div>
        {backupMessage && <p class="note">{backupMessage}</p>}
        {backupError && <p class="error">{backupError}</p>}
        <p class="muted small">
          Importing replaces calculator inputs, EXPORTSTATS and the imported save on this device. Export a backup first if you
          want to keep the current state.
        </p>
      </section>

      <section class="card">
        <div class="card-head">
          <h2>EXPORTSTATS</h2>
          {exported && <span class="pill">{countStats()} stats</span>}
        </div>
        <p class="muted">
          In the game, open the code menu and enter <code>EXPORTSTATS</code> — it copies your computed stats to the clipboard.
        </p>
        {exported && (
          <>
            <p class="muted">Updated {new Date(exported.updatedAt).toLocaleString()}.</p>
            <p class="muted">Re-export after big upgrades or when you change floors (game speed changes per floor).</p>
            <button class="btn ghost" onClick={clearExportStats}>Delete saved EXPORTSTATS</button>
          </>
        )}
      </section>

      <section class="card">
        <h2>{exported ? 'Replace EXPORTSTATS' : 'Add EXPORTSTATS'}</h2>
        <button class="btn" onClick={paste}>Paste from clipboard</button>
        <textarea
          rows={8}
          placeholder='{"stats": { "pickaxe_damage": ... } }'
          value={text}
          onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
        />
        {error && <p class="error">{error}</p>}
        <button class="btn" disabled={!text.trim()} onClick={() => apply(text)}>Save stats</button>
      </section>
    </div>
  );
}
