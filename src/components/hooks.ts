import { useEffect, useState } from 'preact/hooks';
import { getExportStats, subscribeExportStats, type ExportStats } from '../lib/exportStats';
import { getSaveFile, subscribeSaveFile } from '../lib/saveData';

/**
 * Combined view for auto-fill: EXPORTSTATS plus anything the save maps directly.
 * `updatedAt` is the newest of the two so importing either source re-fills calculators.
 */
function combinedStats(): ExportStats | null {
  const exported = getExportStats();
  const file = getSaveFile();
  if (!exported && !file) return null;
  return {
    raw: exported?.raw ?? {},
    updatedAt: Math.max(exported?.updatedAt ?? 0, file?.meta.importedAt ?? 0),
  };
}

export function useExportStats() {
  const [stats, setStats] = useState(combinedStats);
  useEffect(() => {
    const offExport = subscribeExportStats(() => setStats(combinedStats()));
    const offSave = subscribeSaveFile(() => setStats(combinedStats()));
    return () => {
      offExport();
      offSave();
    };
  }, []);
  return stats;
}

/** The game's EXPORTSTATS alone, for the import page's status card. */
export function useRawExportStats() {
  const [stats, setStats] = useState(getExportStats);
  useEffect(() => subscribeExportStats(() => setStats(getExportStats())), []);
  return stats;
}

export function useSaveFile() {
  const [file, setFile] = useState(getSaveFile);
  useEffect(() => subscribeSaveFile(() => setFile(getSaveFile())), []);
  return file;
}

export function useHashRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, '');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
