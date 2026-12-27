import { Icon } from './Icon';

const ARCH_URL = 'https://iom-arch-optimizer-web.pages.dev/#/welcome';

export function ArchSimPage() {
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
