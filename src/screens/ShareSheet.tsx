import { useEffect, useRef, useState } from 'react';
import { splitDuration } from '../domain/duration';
import { isNativeApp, shareFile } from '../native/files';
import { petsOfRun } from '../domain/pets';
import { PetArt } from '../pets/Pet';
import { svgToDataUrl } from '../share/svg';
import { activeRun, runDuration } from '../domain/streak';
import type { HabitData } from '../hooks/useData';
import { cardFileName, renderCard } from '../share/card';
import { Sheet } from '../ui/Sheet';
import { showToast } from '../ui/toast';

/** Preview and share a milestone card. The image is made on the device; nothing is uploaded. */
export default function ShareSheet({ data, open, onClose }: { data: HabitData; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} label="Share a card">
      <ShareForm data={data} onClose={onClose} />
    </Sheet>
  );
}

function ShareForm({ data, onClose }: { data: HabitData; onClose: () => void }) {
  const { habit, runs } = data;
  const active = activeRun(runs);
  // Taken once, so the preview doesn't redraw every second.
  const [days] = useState(() => splitDuration(active ? runDuration(active, Date.now()) : 0).totalDays);
  // Quitting is personal: the name is off by default, and always off for private streaks.
  const [showName, setShowName] = useState(habit.kind === 'build' && !habit.private);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [withPet, setWithPet] = useState(true);
  // Right after a release the new egg isn't the story: show the pet that was just set free.
  const [pet] = useState(() => {
    if (!active) return undefined;
    const pets = petsOfRun(habit, active, Date.now());
    const growing = pets.find((p) => p.state === 'growing');
    const prev = pets.filter((p) => p.state === 'released').pop();
    return growing && growing.day === 0 && prev ? prev : growing;
  });
  const art = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;
    let gone = false;
    let made: string | null = null;
    const svg = art.current?.querySelector('svg');
    const petUrl = withPet && svg ? svgToDataUrl(svg, 600) : undefined;
    void renderCard({ days, name: showName ? habit.name : undefined, since: new Date(active.startAt), theme, pet: petUrl }).then((blob) => {
      if (gone) return;
      made = URL.createObjectURL(blob);
      setFile(new File([blob], cardFileName(days), { type: 'image/png' }));
      setUrl(made);
    });
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [days, showName, theme, withPet, habit.name, active]);

  const native = isNativeApp();
  const canShare = native || Boolean(file && navigator.canShare?.({ files: [file] }));

  const share = async () => {
    if (!file) return;
    try {
      if (native) { if (await shareFile(file.name, file, 'StreakOnn')) onClose(); return; }
      await navigator.share({ files: [file], title: 'StreakOnn' });
      onClose();
    } catch (e) {
      if ((e as Error).name !== 'AbortError') showToast({ title: "Couldn't share", body: 'Save the image instead.' });
    }
  };

  const save = () => {
    if (!url || !file) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
  };

  return (
    <>
      <h2 className="sheet-title">Share a card</h2>
      <p className="sheet-text">Made on your phone. Nothing is uploaded.</p>
      {pet && <div ref={art} className="share-art" aria-hidden="true"><PetArt species={pet.species} stage={pet.stage} growth={pet.growth} still /></div>}
      <div className="share-preview">{url && <img src={url} alt={`Card: ${days} ${days === 1 ? 'day' : 'days'}. Still on.`} />}</div>
      <div className="seg" role="group" aria-label="Card colour">
        <button aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}>Dark</button>
        <button aria-pressed={theme === 'light'} onClick={() => setTheme('light')}>Light</button>
      </div>
      <label className="switch-row">
        <span>Show the name<small>{habit.private ? 'Off for private streaks' : `"${habit.name}" appears on the card`}</small></span>
        <input type="checkbox" className="switch" checked={showName} disabled={habit.private} onChange={(e) => setShowName(e.target.checked)} />
      </label>
      {pet && (
        <label className="switch-row">
          <span>Show {pet.name}<small>Your pet sits on the card</small></span>
          <input type="checkbox" className="switch" checked={withPet} onChange={(e) => setWithPet(e.target.checked)} />
        </label>
      )}
      <div className="sheet-actions">
        {canShare && <button className="btn btn-ink btn-block" disabled={!file} onClick={share}>Share</button>}
        {!native && <button className={`btn btn-block${canShare ? '' : ' btn-ink'}`} disabled={!file} onClick={save}>Save image</button>}
      </div>
    </>
  );
}
