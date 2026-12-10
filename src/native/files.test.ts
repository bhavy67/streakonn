import { beforeEach, describe, expect, it, vi } from 'vitest';

const writeFile = vi.fn();
const share = vi.fn();
vi.mock('@capacitor/filesystem', () => ({ Filesystem: { writeFile }, Directory: { Cache: 'CACHE' } }));
vi.mock('@capacitor/share', () => ({ Share: { share } }));

const { isNativeApp, shareFile } = await import('./files');

beforeEach(() => {
  writeFile.mockReset().mockResolvedValue({ uri: 'file:///cache/backup.json' });
  share.mockReset().mockResolvedValue({});
});

describe('shareFile', () => {
  it('writes the file to the cache as base64 and opens the share sheet on it', async () => {
    const ok = await shareFile('backup.json', new Blob(['héllo {"a":1}'], { type: 'application/json' }), 'StreakOnn backup');
    expect(ok).toBe(true);
    const arg = writeFile.mock.calls[0]![0] as { path: string; data: string; directory: string };
    expect(arg.path).toBe('backup.json');
    expect(arg.directory).toBe('CACHE');
    expect(Buffer.from(arg.data, 'base64').toString('utf8')).toBe('héllo {"a":1}');
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ files: ['file:///cache/backup.json'] }));
  });
  it('handles a file bigger than one chunk', async () => {
    const big = 'x'.repeat(100_000);
    await shareFile('big.json', new Blob([big]), 't');
    expect(Buffer.from((writeFile.mock.calls[0]![0] as { data: string }).data, 'base64').toString()).toBe(big);
  });
  it('says false when the person closes the share sheet', async () => {
    share.mockRejectedValue(new Error('Share canceled'));
    expect(await shareFile('a.json', new Blob(['{}']), 't')).toBe(false);
  });
  it('passes other errors on', async () => {
    share.mockRejectedValue(new Error('No app can handle this'));
    await expect(shareFile('a.json', new Blob(['{}']), 't')).rejects.toThrow('No app');
  });
});

describe('isNativeApp', () => {
  it('is false in a browser or in node', () => {
    expect(isNativeApp()).toBe(false);
  });
});
