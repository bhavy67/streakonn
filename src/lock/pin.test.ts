import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});

const { checkPin, clearPin, cooldownLeft, readLock, setLockAfter, setPin } = await import('./pin');

beforeEach(() => store.clear());

describe('app lock PIN', () => {
  it('stores a salted hash, never the PIN', async () => {
    await setPin('4821');
    const raw = store.get('streakonn.lock')!;
    expect(raw).not.toContain('4821');
    expect(readLock()).toMatchObject({ v: 1, after: 0 });
  });

  it('accepts the right PIN and refuses a wrong one', async () => {
    await setPin('4821');
    expect(await checkPin('1111')).toBe(false);
    expect(await checkPin('4821')).toBe(true);
  });

  it('waits after five wrong tries, even for the right PIN', async () => {
    await setPin('4821');
    for (let i = 0; i < 5; i++) await checkPin('0000');
    expect(cooldownLeft()).toBeGreaterThan(25_000);
    expect(await checkPin('4821')).toBe(false);
    expect(cooldownLeft(Date.now() + 31_000)).toBe(0);
  });

  it('keeps the lock delay when the PIN changes, and clears fully', async () => {
    await setPin('4821');
    setLockAfter(60_000);
    await setPin('1234');
    expect(readLock()?.after).toBe(60_000);
    clearPin();
    expect(readLock()).toBeNull();
  });
});
