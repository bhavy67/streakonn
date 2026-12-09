/*
 * App lock. The PIN is never stored: only a salted PBKDF2 hash, in
 * localStorage so the lock screen can show before IndexedDB opens.
 * This keeps the app closed to someone holding the phone. It does not
 * encrypt the data, and the settings screen says so.
 */
const KEY = 'streakonn.lock';
const ATTEMPTS_KEY = 'streakonn.lock.attempts';
const ITERATIONS = 200_000;
export const PIN_LENGTH = 4;
const MAX_TRIES = 5;
const COOLDOWN_MS = 30_000;

export interface LockConfig {
  v: 1;
  salt: string;
  hash: string;
  iterations: number;
  /** Lock again after the app has been in the background this long (ms). */
  after: number;
}

const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export function readLock(): LockConfig | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as LockConfig | null;
    return c && c.v === 1 && c.salt && c.hash ? c : null;
  } catch {
    return null;
  }
}

async function derive(pin: string, salt: Uint8Array, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, key, 256);
  return b64(bits);
}

export async function setPin(pin: string): Promise<void> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const config: LockConfig = { v: 1, salt: b64(salt), hash: await derive(pin, salt, ITERATIONS), iterations: ITERATIONS, after: readLock()?.after ?? 0 };
  localStorage.setItem(KEY, JSON.stringify(config));
  localStorage.removeItem(ATTEMPTS_KEY);
}

export function clearPin(): void {
  localStorage.removeItem(KEY);
  localStorage.removeItem(ATTEMPTS_KEY);
}

export function setLockAfter(ms: number): void {
  const c = readLock();
  if (c) localStorage.setItem(KEY, JSON.stringify({ ...c, after: ms }));
}

interface Attempts { count: number; until: number }
function readAttempts(): Attempts {
  try {
    return { count: 0, until: 0, ...JSON.parse(localStorage.getItem(ATTEMPTS_KEY) ?? '{}') };
  } catch {
    return { count: 0, until: 0 };
  }
}

/** ms left before another try is allowed, after too many wrong PINs. */
export function cooldownLeft(now = Date.now()): number {
  return Math.max(0, readAttempts().until - now);
}

/** Checks a PIN, counting wrong tries. Five wrong tries in a row wait 30 seconds. */
export async function checkPin(pin: string): Promise<boolean> {
  const c = readLock();
  if (!c || cooldownLeft() > 0) return false;
  const ok = (await derive(pin, unb64(c.salt), c.iterations)) === c.hash;
  if (ok) {
    localStorage.removeItem(ATTEMPTS_KEY);
    return true;
  }
  const count = readAttempts().count + 1;
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(count >= MAX_TRIES ? { count: 0, until: Date.now() + COOLDOWN_MS } : { count, until: 0 }));
  return false;
}
