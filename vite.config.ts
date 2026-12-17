import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { versionDeGradle } from './tools/escritorio/paquete.js';

export default defineConfig({
  plugins: [preact(), viteSingleFile()],
  base: './',
  // La versión de la app es la del APK (android/app/build.gradle): así el aviso de versión nueva cuadra.
  define: { __VERSION__: JSON.stringify(versionDeGradle(readFileSync('android/app/build.gradle', 'utf8'))) },
  build: { target: 'es2022', chunkSizeWarningLimit: 10_000 },
});
