/**
 * Offline backup & transfer of all calculator state.
 *
 * The file contains every `iom-calc:` localStorage entry (calculator inputs,
 * imported EXPORTSTATS and save.dat). Nothing is uploaded anywhere. An optional
 * passphrase encrypts the payload with AES-GCM using a PBKDF2-derived key.
 */

const PREFIX = 'iom-calc:';
const APP = 'iom-calc';
const KIND = 'state-backup';
const VERSION = 1;
const PBKDF2_ITERATIONS = 210_000;
const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export interface BackupContents {
  state: Record<string, string>;
  exportedAt: string;
  encrypted: boolean;
}

interface Envelope {
  app: string;
  kind: string;
  version: number;
  exportedAt: string;
  encrypted: boolean;
  state?: unknown;
  salt?: string;
  iv?: string;
  data?: string;
}

export function snapshotState(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      const name = key.slice(PREFIX.length);
      if (!name || BLOCKED_KEYS.has(name)) continue;
      const value = localStorage.getItem(key);
      if (value != null) out[name] = value;
    }
  } catch {
    /* storage unavailable */
  }
  return out;
}

export function applyBackupState(state: Record<string, string>, replace = true) {
  try {
    if (replace) {
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(PREFIX)) keys.push(key);
      }
      keys.forEach((key) => localStorage.removeItem(key));
    }
    for (const [name, value] of Object.entries(state)) {
      if (!name || BLOCKED_KEYS.has(name) || typeof value !== 'string') continue;
      localStorage.setItem(PREFIX + name, value);
    }
  } catch {
    throw new Error('Could not write to browser storage.');
  }
}

function validateState(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('This backup has no valid state.');
  const out: Record<string, string> = {};
  for (const [name, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!name || BLOCKED_KEYS.has(name) || typeof raw !== 'string') continue;
    out[name] = raw;
  }
  if (Object.keys(out).length === 0) throw new Error('This backup contains no saved calculator data.');
  return out;
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToBytes(text: string) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function buildBackupText(state: Record<string, string>, passphrase = ''): Promise<string> {
  const exportedAt = new Date().toISOString();
  const cleanState = validateState(state);
  const pass = passphrase.trim();
  if (!pass) {
    const envelope: Envelope = { app: APP, kind: KIND, version: VERSION, exportedAt, encrypted: false, state: cleanState };
    return JSON.stringify(envelope, null, 2);
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(pass, salt);
  const plain = new TextEncoder().encode(JSON.stringify({ exportedAt, state: cleanState }));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  const envelope: Envelope = {
    app: APP,
    kind: KIND,
    version: VERSION,
    exportedAt,
    encrypted: true,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(cipher),
  };
  return JSON.stringify(envelope, null, 2);
}

export async function parseBackupText(text: string, passphrase = ''): Promise<BackupContents> {
  let envelope: Envelope;
  try {
    envelope = JSON.parse(text) as Envelope;
  } catch {
    throw new Error('That is not a valid state backup file.');
  }
  if (!envelope || envelope.app !== APP || envelope.kind !== KIND || envelope.version !== VERSION) {
    throw new Error('That is not an Obelisk Calc state backup file.');
  }
  const exportedAt = typeof envelope.exportedAt === 'string' ? envelope.exportedAt : '';

  if (!envelope.encrypted) {
    return { state: validateState(envelope.state), exportedAt, encrypted: false };
  }

  if (typeof envelope.salt !== 'string' || typeof envelope.iv !== 'string' || typeof envelope.data !== 'string') {
    throw new Error('This encrypted backup is incomplete.');
  }
  const pass = passphrase.trim();
  if (!pass) throw new Error('This backup is encrypted. Enter its passphrase to import it.');

  try {
    const key = await deriveKey(pass, base64ToBytes(envelope.salt));
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(envelope.iv) },
      key,
      base64ToBytes(envelope.data),
    );
    const parsed = JSON.parse(new TextDecoder().decode(plain)) as { state?: unknown };
    return { state: validateState(parsed.state), exportedAt, encrypted: true };
  } catch {
    throw new Error('Could not decrypt the backup. Check the passphrase and try again.');
  }
}

export function backupFileName(encrypted: boolean) {
  const date = new Date().toISOString().slice(0, 10);
  return `obelisk-state-${date}${encrypted ? '-encrypted' : ''}.json`;
}
