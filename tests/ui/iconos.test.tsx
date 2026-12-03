// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { Icono, ICONOS } from '../../src/ui/iconos.js';

afterEach(cleanup);

describe('Icono', () => {
  it('dibuja cada icono en un solo color y oculto para el lector de pantalla', () => {
    for (const nombre of Object.keys(ICONOS) as (keyof typeof ICONOS)[]) {
      const { container } = render(<Icono nombre={nombre} />);
      const svg = container.querySelector('svg');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      expect(svg?.getAttribute('stroke')).toBe('currentColor');
      expect(container.querySelectorAll('path').length).toBeGreaterThan(0);
      cleanup();
    }
  });
});
