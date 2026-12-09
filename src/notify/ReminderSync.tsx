import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MetaKey } from '../data/meta';
import { DEFAULT_REMINDERS, planReminders, type ReminderSettings } from '../domain/reminders';
import { useAllHabitData, useMeta } from '../hooks/useData';
import { notificationPermission, onNotificationTap, remindersSupported, replaceScheduled } from './native';

/**
 * Keeps the scheduled notifications in step with the data: every check-in,
 * slip, pause or settings change re-plans them. Android app only.
 */
export function ReminderSync() {
  const all = useAllHabitData();
  const saved = useMeta<ReminderSettings>(MetaKey.reminders);
  const navigate = useNavigate();

  useEffect(() => {
    if (!remindersSupported()) return;
    let off = () => undefined as void;
    void onNotificationTap((route) => navigate(route)).then((f) => { off = f; });
    return () => off();
  }, [navigate]);

  useEffect(() => {
    if (!remindersSupported() || !all || saved === undefined) return;
    const settings = saved ?? DEFAULT_REMINDERS;
    void notificationPermission().then((p) => replaceScheduled(p === 'granted' ? planReminders(all, settings, Date.now()) : []));
  }, [all, saved]);

  return null;
}
