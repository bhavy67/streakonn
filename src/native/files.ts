/*
 * Saving and sharing files in the Android app. The WebView ignores `<a download>` and has no Web Share
 * for files, so the file goes to the app's cache and the system share sheet opens on it ("Save to
 * Drive", "Files", WhatsApp and so on). The plugins load only when this runs, so the website
 * doesn't carry them.
 */
type CapWindow = { Capacitor?: { isNativePlatform?: () => boolean } };

export const isNativeApp = (): boolean => typeof window !== 'undefined' && Boolean((window as CapWindow).Capacitor?.isNativePlatform?.());

async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** Opens the share sheet on `blob`. Resolves false if the person closed it without choosing anything. */
export async function shareFile(name: string, blob: Blob, title: string): Promise<boolean> {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: name, data: await toBase64(blob), directory: Directory.Cache });
  try {
    await Share.share({ title, files: [uri], dialogTitle: title });
    return true;
  } catch (e) {
    if (/cancel/i.test(String((e as Error)?.message))) return false;
    throw e;
  }
}
