/**
 * Reader for Idle Obelisk Miner's `save.dat`.
 *
 * The file is ASCII hex wrapping a small binary container:
 *
 *   container = int32 tag, int32 version, entry*
 *   entry     = int32 type, int32 key_len, key,
 *               int32 value_type, int32 value_len, value
 *
 * The `save` entry is UTF-8 INI text (`[section]` + `key="value"`). The game
 * stores every subsystem there: currencies, upgrade levels, drones, cards,
 * fishing, RNG buffers, and so on. Unlike EXPORTSTATS this is raw state, not
 * computed multipliers, so the two complement each other.
 */

export type SaveValue = string | number;
export type SaveSection = Record<string, SaveValue>;

export interface SaveFile {
  meta: {
    tag: number;
    version: number;
    payloadBytes: number;
    fileName?: string;
    importedAt: number;
  };
  sections: Record<string, SaveSection>;
}

export class SaveParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SaveParseError';
  }
}

const utf8 = new TextDecoder('utf-8');
const hexRe = /^[0-9a-fA-F]+$/;

function hexToBytes(text: string): Uint8Array {
  const clean = text.replace(/\s+/g, '');
  if (!clean || clean.length % 2 !== 0 || !hexRe.test(clean)) {
    throw new SaveParseError('That does not look like a save.dat hex file.');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function looksLikeHex(text: string): boolean {
  const clean = text.replace(/\s+/g, '');
  return clean.length > 0 && clean.length % 2 === 0 && hexRe.test(clean);
}

function toBytes(input: ArrayBuffer | Uint8Array | string): Uint8Array {
  if (typeof input === 'string') {
    return looksLikeHex(input) ? hexToBytes(input) : new TextEncoder().encode(input);
  }
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  // A binary read of save.dat is still hex text on disk; normalise that here too.
  if (bytes.length > 0) {
    const head = utf8.decode(bytes.subarray(0, Math.min(bytes.length, 512)));
    if (looksLikeHex(head)) {
      const text = utf8.decode(bytes);
      if (looksLikeHex(text)) return hexToBytes(text);
    }
  }
  return bytes;
}

function parseValue(raw: string): SaveValue {
  if (/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(raw)) {
    const n = Number(raw);
    if (Number.isFinite(n)) return n;
  }
  return raw;
}

export function parseIni(text: string): Record<string, SaveSection> {
  const sections: Record<string, SaveSection> = {};
  let current: string | null = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) continue;

    if (line.startsWith('[') && line.endsWith(']')) {
      current = line.slice(1, -1).trim();
      sections[current] ??= {};
      continue;
    }

    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    if (!key) continue;
    sections[current ?? '_'] ??= {};
    sections[current ?? '_'][key] = parseValue(value);
  }

  return sections;
}

export function parseContainer(bytes: Uint8Array, fileName?: string): SaveFile {
  if (bytes.length < 16) throw new SaveParseError('The save file is too short.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = view.getInt32(0, true);
  const version = view.getInt32(4, true);

  let off = 8;
  let payload: Uint8Array | undefined;
  while (off + 8 <= bytes.length) {
    off += 4; // entry type
    const keyLen = view.getInt32(off, true);
    off += 4;
    if (keyLen < 0 || off + keyLen + 8 > bytes.length) throw new SaveParseError('The save container is truncated.');
    const key = utf8.decode(bytes.subarray(off, off + keyLen));
    off += keyLen;
    off += 4; // value type
    const valueLen = view.getInt32(off, true);
    off += 4;
    if (valueLen < 0 || off + valueLen > bytes.length) throw new SaveParseError('The save container is truncated.');
    if (key === 'save') payload = bytes.subarray(off, off + valueLen);
    off += valueLen;
  }

  if (!payload) throw new SaveParseError('No save payload found. Is this an Idle Obelisk Miner save.dat?');

  return {
    meta: { tag, version, payloadBytes: payload.length, fileName, importedAt: Date.now() },
    sections: parseIni(utf8.decode(payload)),
  };
}

/** Accepts the raw file bytes, a hex string, or an already-decoded byte array. */
export function parseSaveFile(input: ArrayBuffer | Uint8Array | string, fileName?: string): SaveFile {
  return parseContainer(toBytes(input), fileName);
}

export interface SaveSummary {
  level?: number;
  xp?: number;
  name?: string;
  world?: number;
  floor?: number;
  playtime?: number;
  offline?: number;
  sections: number;
  values: number;
  currencies: { key: string; value: number }[];
}

/** Floors before each world: W1 1-42, W2 43-72, W3 73-102, W4 103-132. */
const WORLD_START_OFFSET = [0, 42, 72, 102];

/**
 * The game stores `screen` within the current world (`lvlWorld`), 0-based.
 * The calculators use a global 1-based floor number.
 */
export function saveFloor(section: SaveSection): number | undefined {
  const screen = section.screen;
  if (typeof screen !== 'number') return undefined;
  const rawWorld = section.lvlWorld;
  const world = typeof rawWorld === 'number' ? Math.max(1, Math.min(4, Math.trunc(rawWorld))) : 1;
  return WORLD_START_OFFSET[world - 1] + screen + 1;
}

export function summariseSave(file: SaveFile): SaveSummary {
  const sv = file.sections.single_vars ?? {};
  const num = (v: SaveValue | undefined) => (typeof v === 'number' ? v : undefined);
  const currencies = Object.entries(file.sections.currencies ?? {})
    .filter(([k, v]) => k.startsWith('ore_') && !k.startsWith('ore_sell') && typeof v === 'number' && v !== 0)
    .map(([key, value]) => ({ key, value: value as number }));
  return {
    level: num(sv.lvl),
    xp: num(sv.xp),
    name: typeof sv.minername === 'string' ? sv.minername : undefined,
    world: num(sv.lvlWorld),
    floor: saveFloor(sv),
    playtime: num(sv.secondsPlayed),
    offline: num(sv.secondsOffline),
    sections: Object.keys(file.sections).length,
    values: Object.values(file.sections).reduce((n, s) => n + Object.keys(s).length, 0),
    currencies,
  };
}
