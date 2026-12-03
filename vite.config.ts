import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [preact(), viteSingleFile()],
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 10_000 },
});
