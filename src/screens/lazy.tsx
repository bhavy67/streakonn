import { lazy } from 'react';

// Sheets and the streak screen are not needed to paint Home, so they download after it, as their own chunks.
// Each import() target is one chunk, shared by everyone who asks for it.
export const HabitSheet = lazy(() => import('./HabitSheet').then((m) => ({ default: m.HabitSheet })));
export const SlipSheet = lazy(() => import('./SlipSheet').then((m) => ({ default: m.SlipSheet })));
export const StreakDetail = lazy(() => import('./StreakDetail').then((m) => ({ default: m.StreakDetail })));
