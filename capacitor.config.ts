import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.energyforecast.ai',
  appName: 'EnergyForecast AI',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#08111F',
      androidSplashResourceName: 'splash',
      showSpinner: false
    }
  }
};

export default config;
