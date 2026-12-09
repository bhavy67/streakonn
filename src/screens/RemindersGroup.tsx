import { useEffect, useState } from 'react';
import { MetaKey, setMeta } from '../data/meta';
import { DEFAULT_REMINDERS, type ReminderSettings } from '../domain/reminders';
import { useMeta } from '../hooks/useData';
import { askNotificationPermission, notificationPermission, remindersSupported, type Permission } from '../notify/native';
import { showToast } from '../ui/toast';

/** Reminder settings in the Android app; on the web, a note on why not. */
export function RemindersGroup() {
  const saved = useMeta<ReminderSettings>(MetaKey.reminders);
  const supported = remindersSupported();
  const [permission, setPermission] = useState<Permission | null>(null);

  useEffect(() => {
    if (supported) void notificationPermission().then(setPermission);
  }, [supported]);

  if (!supported) {
    return (
      <section className="group">
        <span className="label">Reminders</span>
        <p className="group-note group-note-solo">
          Daily check-in and milestone reminders come with the Android app. A website can't send them at a set time without a server, and StreakOnn has none.
        </p>
      </section>
    );
  }
  if (saved === undefined) return null;
  const s = saved ?? DEFAULT_REMINDERS;

  const update = async (patch: Partial<ReminderSettings>) => {
    const next = { ...s, ...patch };
    // Ask for permission the first time something is switched on.
    if ((patch.checkIn || patch.milestones) && permission !== 'granted') {
      const ok = await askNotificationPermission();
      setPermission(ok ? 'granted' : 'denied');
      if (!ok) {
        showToast({ title: 'Notifications are off', body: "Allow them for StreakOnn in your phone's settings." }, 7000);
        return;
      }
    }
    await setMeta(MetaKey.reminders, next);
  };

  return (
    <section className="group">
      <span className="label">Reminders</span>
      <div className="rows">
        <label className="row switch-row-in">
          <span>Daily check-in<small>Only when a streak still needs today's answer. Never names a streak.</small></span>
          <input type="checkbox" className="switch" checked={s.checkIn} onChange={(e) => update({ checkIn: e.target.checked })} />
        </label>
        {s.checkIn && (
          <label className="row">
            <span>At</span>
            <input type="time" className="time-input" value={s.time} onChange={(e) => e.target.value && update({ time: e.target.value })} />
          </label>
        )}
        <label className="row switch-row-in">
          <span>Milestones<small>The moment a streak reaches 7 days, 30 days and so on</small></span>
          <input type="checkbox" className="switch" checked={s.milestones} onChange={(e) => update({ milestones: e.target.checked })} />
        </label>
      </div>
      <p className="group-note">
        {permission === 'denied'
          ? "Notifications are blocked for StreakOnn. Allow them in your phone's settings."
          : 'Reminders are scheduled on this phone. Nothing is sent from a server.'}
      </p>
    </section>
  );
}
