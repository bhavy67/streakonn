import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MetaKey, setMeta } from './data/meta';
import { useHabits, useMeta } from './hooks/useData';
import { useTheme } from './hooks/useTheme';
import { useLocked } from './lock/useLock';
import { LockScreen } from './screens/LockScreen';
import { Home } from './screens/Home';
import { MilestoneWatcher } from './screens/MilestoneWatcher';
import { StreakDetail } from './screens/lazy';
import { Welcome } from './screens/Welcome';
import { Toasts } from './ui/toast';
import { ReminderSync } from './notify/ReminderSync';
import { PetMoments } from './pets/moments';
import { PetWatcher } from './pets/PetWatcher';

// Settings carries the backup validator (zod); load it only when opened.
const Settings = lazy(() => import('./screens/Settings').then((m) => ({ default: m.Settings })));
const PetGallery = import.meta.env.DEV ? lazy(() => import('./pets/PetGallery').then((m) => ({ default: m.PetGallery }))) : null;
const Meadow = lazy(() => import('./screens/Meadow').then((m) => ({ default: m.Meadow })));
const Insights = lazy(() => import('./screens/Insights').then((m) => ({ default: m.Insights })));

export function App() {
  useTheme(); // applies the saved theme and follows the system setting
  const habits = useHabits();
  const welcomed = useMeta<boolean>(MetaKey.welcomed);
  const [startNew, setStartNew] = useState(false);
  const locked = useLocked();

  if (locked) return <LockScreen />;
  if (habits === undefined || welcomed === undefined) return null;

  if (!welcomed && habits.length === 0) {
    return (
      <Welcome
        onStart={() => { setStartNew(true); void setMeta(MetaKey.welcomed, true); }}
        onRestore={() => { history.replaceState(null, '', '/settings'); void setMeta(MetaKey.welcomed, true); }}
      />
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home startNew={startNew} onStartNewHandled={() => setStartNew(false)} />} />
        <Route path="/s/:id" element={<Suspense fallback={null}><StreakDetail /></Suspense>} />
        <Route path="/settings" element={<Suspense fallback={null}><Settings /></Suspense>} />
        <Route path="/meadow" element={<Suspense fallback={null}><Meadow /></Suspense>} />
        <Route path="/insights" element={<Suspense fallback={null}><Insights /></Suspense>} />
        {PetGallery && <Route path="/pets-preview" element={<Suspense fallback={null}><PetGallery /></Suspense>} />}
        <Route path="*" element={<Home />} />
      </Routes>
      <MilestoneWatcher />
      <ReminderSync />
      <PetWatcher />
      <PetMoments />
      <Toasts />
    </BrowserRouter>
  );
}
