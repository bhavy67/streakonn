import type { CapacitorConfig } from '@capacitor/cli';

// The package id cannot change once the app is on Google Play.
const config: CapacitorConfig = {
  appId: 'app.streakonn',
  appName: 'StreakOnn',
  webDir: 'dist',
  android: { backgroundColor: '#0D0D0C' },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_streakonn', iconColor: '#0D0D0C' },
  },
};

export default config;
