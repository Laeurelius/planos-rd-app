import preact from '@preact/preset-vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [preact()],
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}', 'tools/**/*.ts'],
      // Solo arranque y el puente con el canvas del navegador (no existe en los tests).
      exclude: ['src/main.tsx', 'src/ui/pdf/render-canvas.ts', 'src/sw/sw.ts', 'tools/*/bin/**'],
      reporter: ['text-summary', 'json', 'json-summary'],
      thresholds: { lines: 98, branches: 98, functions: 98, statements: 98 },
    },
  },
});
