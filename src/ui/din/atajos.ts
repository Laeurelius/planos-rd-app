import { useEffect } from 'preact/hooks';

/** Lo que se hace con el teclado en el editor del DIN, como en cualquier editor. */
export interface Atajos {
  readonly deshacer: () => void;
  readonly rehacer: () => void;
  readonly borrar: () => void;
  readonly soltar: () => void;
}

const TECLAS: Readonly<Record<string, keyof Atajos>> = {
  'ctrl+z': 'deshacer',
  'ctrl+y': 'rehacer',
  'ctrl+shift+z': 'rehacer',
  delete: 'borrar',
  escape: 'soltar',
};

const combinacion = (e: KeyboardEvent): string => `${e.ctrlKey ? 'ctrl+' : ''}${e.ctrlKey && e.shiftKey ? 'shift+' : ''}${e.key.toLowerCase()}`;

/** Escribiendo en un campo, las teclas son del campo. */
const escribiendo = (e: KeyboardEvent): boolean => (e.target as Element).matches('input, textarea, select');

export const useAtajos = (atajos: Atajos): void => {
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent): void => {
      const cual = TECLAS[combinacion(e)];
      if (cual === undefined || escribiendo(e)) return;
      e.preventDefault();
      atajos[cual]();
    };
    document.addEventListener('keydown', alPulsar);
    return (): void => {
      document.removeEventListener('keydown', alPulsar);
    };
  }, [atajos]);
};
