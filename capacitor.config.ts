import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kaosboru.ig',
  appName: 'KAOS-BÖRÜ',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
