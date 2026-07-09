import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pryvantis.ai',
  appName: 'Pryvantis AI',
  webDir: 'dist',
  // Bundled web assets for desktop/mobile — do not point at a remote dev URL in production.
  server: {
    cleartext: true,
    androidScheme: 'https',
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
      spinnerColor: '#818cf8'
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#050508'
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true
    }
  },
  ios: {
    contentInset: 'automatic',
    preferredContentMode: 'mobile',
    scheme: 'pryvantis'
  },
  android: {
    backgroundColor: '#050508',
    allowMixedContent: true
  }
};

export default config;
