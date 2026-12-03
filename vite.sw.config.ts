import { defineConfig } from 'vite';

/** Compila el service worker en dist/sw.js (sin borrar el index.html ya compilado). */
export default defineConfig({
  build: {
    target: 'es2020',
    outDir: 'dist',
    emptyOutDir: false,
    copyPublicDir: false,
    lib: {
      entry: 'src/sw/sw.ts',
      formats: ['iife'],
      name: 'servicio',
      fileName: () => 'sw.js',
    },
  },
});
