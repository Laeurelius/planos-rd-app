import type { CapacitorConfig } from '@capacitor/cli';

/** APK de la app: lleva dentro lo compilado en dist/ (funciona sin cobertura). */
const config: CapacitorConfig = {
  appId: 'com.laeurelius.planosrd',
  appName: 'Planos DIGI',
  webDir: 'dist',
};

export default config;
