import { format } from '../domain/format-date';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { eraseAll } from '../data/actions';
import { exportBackup, type Backup } from '../data/backup';
import { parseBackup, restoreBackup } from '../data/backup-import';
import { MetaKey, setMeta } from '../data/meta';
import { useMeta } from '../hooks/useData';
import { useTheme, type ThemePref } from '../hooks/useTheme';
import { readLock, setLockAfter } from '../lock/pin';
import { PinSetupSheet, type PinMode } from './PinSetupSheet';
import { RemindersGroup } from './RemindersGroup';
import { ConfirmSheet } from '../ui/ConfirmSheet';
import { Icon } from '../ui/Icon';
import { showToast } from '../ui/toast';

const themes: { value: ThemePref; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const lockAfterOptions = [
  { ms: 0, label: 'At once' },
  { ms: 60_000, label: '1 min' },
  { ms: 300_000, label: '5 min' },
];

export function Settings() {
  const [theme, setTheme] = useTheme();
  const lastExport = useMeta<string>(MetaKey.lastExportAt);
  const gentle = useMeta<boolean>(MetaKey.gentlePets) === true;
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Backup | null>(null);
  const [erasing, setErasing] = useState(false);
  const [pinMode, setPinMode] = useState<PinMode | null>(null);
  // The lock lives in localStorage; reading it on every render picks up changes from the PIN sheet.
  const lock = readLock();
  const [after, setAfter] = useState(() => readLock()?.after ?? 0);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const result = parseBackup(await file.text());
    if (result.ok) setPending(result.backup);
    else showToast({ title: "Couldn't import", body: result.error }, 7000);
  };

  return (
    <main className="page page-narrow settings">
      <header className="topbar"><Link to="/" className="back-link"><Icon name="back" size={18} />Streaks</Link></header>
      <h1>Settings</h1>

      <section className="group">
        <span className="label">Appearance</span>
        <div className="seg" role="group" aria-label="Theme">
          {themes.map((t) => <button key={t.value} aria-pressed={theme === t.value} onClick={() => setTheme(t.value)}>{t.label}</button>)}
        </div>
      </section>

      <section className="group">
        <span className="label">Pets</span>
        <div className="seg" role="group" aria-label="When you slip">
          <button aria-pressed={!gentle} onClick={() => setMeta(MetaKey.gentlePets, false)}>Pet is lost</button>
          <button aria-pressed={gentle} onClick={() => setMeta(MetaKey.gentlePets, true)}>Gentle</button>
        </div>
        <p className="group-note">
          {gentle
            ? 'A slip never costs you a pet. It sleeps, then carries on from the day it reached. Your streak still starts again.'
            : 'A slip before day 21 loses that pet. Pets you already set free are always safe.'}
        </p>
      </section>

      <section className="group">
        <span className="label">Privacy</span>
        <div className="rows">
          {lock ? (
            <>
              <button className="row" onClick={() => setPinMode('change')}>Change PIN</button>
              <div className="row row-seg">
                <span>Lock after</span>
                <div className="seg" role="group" aria-label="Lock after">
                  {lockAfterOptions.map((o) => (
                    <button key={o.ms} aria-pressed={after === o.ms} onClick={() => { setLockAfter(o.ms); setAfter(o.ms); }}>{o.label}</button>
                  ))}
                </div>
              </div>
              <button className="row" onClick={() => setPinMode('off')}>Turn off app lock</button>
            </>
          ) : (
            <button className="row" onClick={() => setPinMode('set')}>
              <span>App lock<small>Ask for a PIN when StreakOnn opens</small></span>
              <span className="label">Off</span>
            </button>
          )}
        </div>
        <p className="group-note">
          The lock keeps the app closed to anyone holding your phone. It doesn't encrypt your data. To hide a streak's name on the home screen, turn on "Private name" when you edit it.
        </p>
      </section>

      <RemindersGroup />

      <section className="group">
        <span className="label">Your data</span>
        <div className="rows">
          <button className="row" onClick={exportBackup}>
            <span>Export a backup<small>{lastExport ? `Last export ${format(new Date(lastExport), 'd MMM yyyy')}` : 'Never exported'}</small></span>
            <span className="label">JSON</span>
          </button>
          <button className="row" onClick={() => fileRef.current?.click()}>
            <span>Import a backup<small>Replaces everything on this device</small></span>
          </button>
          <button className="row danger" onClick={() => setErasing(true)}>Erase all data</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
      </section>

      <section className="group about">
        <span className="label">About</span>
        <p>Your streaks never leave this device. StreakOnn has no account, no server and no analytics, so a backup file is the only copy outside this browser or phone.</p>
        <p><a href="/privacy/index.html">Privacy policy</a></p>
        <p className="mono">Version {__APP_VERSION__}</p>
      </section>

      <PinSetupSheet mode={pinMode} onClose={() => setPinMode(null)} />

      <ConfirmSheet
        open={pending !== null} onClose={() => setPending(null)}
        title="Replace your data?" confirmLabel="Import backup"
        onConfirm={async () => {
          if (!pending) return;
          await restoreBackup(pending);
          showToast({ title: 'Backup imported.' });
          navigate('/');
        }}
      >
        {pending && <>The file has {pending.habits.length} streak{pending.habits.length === 1 ? '' : 's'} and {pending.checkIns.length} check-ins, exported {format(new Date(pending.exportedAt), 'd MMM yyyy')}. Everything currently on this device is replaced.</>}
      </ConfirmSheet>

      <ConfirmSheet
        open={erasing} onClose={() => setErasing(false)} danger
        title="Erase all data?" confirmLabel="Erase everything"
        onConfirm={async () => { await eraseAll(); navigate('/'); }}
      >
        Every streak, check-in and note is deleted from this device. Export a backup first if you might want them back.
      </ConfirmSheet>
    </main>
  );
}
