import { isNativeApp } from './files';

/** Keeps the Android status bar icons readable on the page colour. The website has no status bar of its own. */
export async function syncStatusBar(dark: boolean): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    // Style.Dark means light icons, for a dark page.
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light });
  } catch {
    /* A missing or older plugin only costs the icon colour. */
  }
}
