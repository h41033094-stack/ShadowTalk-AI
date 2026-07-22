import type { CapacitorElectronConfig } from '@capacitor-community/electron';

const config: CapacitorElectronConfig = {
  appId: 'com.pryvantis.ai',
  appName: 'Pryvantis AI',
  webDir: 'app',
  server: {
    cleartext: true,
  },
  electron: {
    customUrlScheme: 'pryvantis',
    trayIconAndMenuEnabled: true,
    splashScreenEnabled: true,
    splashScreenImageName: 'splash.png',
    backgroundColor: '#050508',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#050508',
      showSpinner: true,
      spinnerColor: '#818cf8',
    },
  },
};

export default config;
