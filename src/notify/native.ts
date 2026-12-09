import type { PlannedNotification } from '../domain/reminders';

/*
 * Local notifications through Capacitor, in the Android app only. The website
 * can't schedule a notification for later without a server, so there these
 * functions report "unsupported" and do nothing. The plugin is loaded lazily,
 * so the web bundle doesn't carry it.
 */
type CapWindow = { Capacitor?: { isNativePlatform?: () => boolean } };

export function remindersSupported(): boolean {
  return typeof window !== 'undefined' && Boolean((window as CapWindow).Capacitor?.isNativePlatform?.());
}

const plugin = async () => (await import('@capacitor/local-notifications')).LocalNotifications;

export type Permission = 'granted' | 'denied' | 'prompt';

export async function notificationPermission(): Promise<Permission> {
  if (!remindersSupported()) return 'denied';
  const { display } = await (await plugin()).checkPermissions();
  return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';
}

export async function askNotificationPermission(): Promise<boolean> {
  if (!remindersSupported()) return false;
  return (await (await plugin()).requestPermissions()).display === 'granted';
}

/** Cancels everything StreakOnn scheduled and schedules `list` instead. */
export async function replaceScheduled(list: PlannedNotification[]): Promise<void> {
  if (!remindersSupported()) return;
  const ln = await plugin();
  const { notifications } = await ln.getPending();
  if (notifications.length) await ln.cancel({ notifications: notifications.map((n) => ({ id: n.id })) });
  if (!list.length) return;
  await ln.schedule({
    notifications: list.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      schedule: { at: n.at, allowWhileIdle: true },
      extra: { route: n.route },
    })),
  });
}

/** Calls `open` with the route of a tapped notification. */
export async function onNotificationTap(open: (route: string) => void): Promise<() => void> {
  if (!remindersSupported()) return () => undefined;
  const handle = await (await plugin()).addListener('localNotificationActionPerformed', (a) => {
    const route = (a.notification.extra as { route?: string } | undefined)?.route;
    if (route) open(route);
  });
  return () => void handle.remove();
}
