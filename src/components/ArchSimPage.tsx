import { useState } from 'preact/hooks';
import { buildArchPlayerState } from '../lib/archExport';
import { useSaveFile } from './hooks';
import { Icon } from './Icon';

const ARCH_URL = 'https://iom-arch-optimizer-web.pages.dev/#/welcome';

export function ArchSimPage() {
  const save = useSaveFile();
  const [message, setMessage] = useState('');
  const arch = save?.sections.arch ?? {};
  const archLevel = typeof arch.arch_lvl === 'number' ? arch.arch_lvl : undefined;
  const floor = typeof arch.arch_highest_stage_ever === 'number' ? arch.arch_highest_stage_ever : undefined;

  const download = () => {
    if (!save) return;
    const data = buildArchPlayerState(save);
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'arch_player_state.json';
    a.click();
    URL.revokeObjectURL(url);
    setMessage('Downloaded arch_player_state.json — drag it into the optimizer’s Import Data box below.');
  };

  return (
    <div class="calc-page">
      <header class="calc-head">
        <a href="#/" class="back">‹ All calculators</a>
        <h1 class="title-with-icon"><Icon file="arch-icon.png" size={36} />Arch Simulator &amp; Optimizer</h1>
        <p class="muted">
          Embedded archaeology simulator: floor pushing, EXP farming, fragment farming and card farming.
          It runs 100% client-side in its own frame.
        </p>
        <p class="credit">
          Original: <a href={ARCH_URL} target="_blank" rel="noopener noreferrer">IOM Arch Optimizer</a> by lobogrande (MIT).
        </p>
      </header>

      <section class="card">
        <div class="card-head">
          <h2>Send your save data</h2>
          <span class="pill">player_state.json</span>
        </div>
        <p class="muted">
          The optimizer imports its own JSON format, not EXPORTSTATS. Generate that file from the save you already loaded,
          then drag it into the optimizer’s <strong>Import Data</strong> box below or in a new tab.
        </p>
        {save ? (
          <>
            <p class="muted">
              Save loaded: Archaeology level <strong>{archLevel ?? '—'}</strong> · highest floor <strong>{floor ?? '—'}</strong>
            </p>
            <div class="row">
              <button class="btn" onClick={download}>Download optimizer data</button>
              <a class="btn ghost" href={ARCH_URL} target="_blank" rel="noopener noreferrer">Open optimizer in new tab ↗</a>
            </div>
            {message && <p class="note">{message}</p>}
          </>
        ) : (
          <>
            <p class="muted">No save loaded yet. Import save.dat on the Stats page first, then come back here.</p>
            <a class="btn" href="#/stats">Import save.dat</a>
          </>
        )}
      </section>

      <div class="arch-frame-wrap">
        <iframe
          class="arch-frame"
          src={ARCH_URL}
          title="IOM Arch Simulator & Optimizer"
          allow="clipboard-read; clipboard-write; fullscreen"
        />
      </div>
      <p class="muted small">
        Frame not loading? <a href={ARCH_URL} target="_blank" rel="noopener noreferrer">Open the optimizer in a new tab</a>.
      </p>
    </div>
  );
}
