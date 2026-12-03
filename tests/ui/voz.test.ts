import { describe, expect, it } from 'vitest';
import { dictadoNativo, dictadoWeb, numeroDicho, unirDicho, type Reconocedor } from '../../src/ui/voz.js';

type Final = (r: Reconocedor) => void;

/** Un reconocedor de voz de mentira: al arrancar hace lo que se le diga. */
const conReconocedor = (final: Final): { creados: Reconocedor[]; Clase: new () => Reconocedor } => {
  const creados: Reconocedor[] = [];
  class Falso implements Reconocedor {
    lang = '';
    interimResults = true;
    maxAlternatives = 5;
    onresult: Reconocedor['onresult'] = null;
    onerror: Reconocedor['onerror'] = null;
    onend: Reconocedor['onend'] = null;
    constructor() {
      creados.push(this);
    }
    start(): void {
      final(this);
    }
  }
  return { creados, Clase: Falso };
};

const oye = (texto: string): Final => (r) => {
  r.onresult?.({ results: [[{ transcript: texto }]] });
  r.onend?.();
};

describe('dictadoWeb', () => {
  it('no hay dictado si el navegador no sabe reconocer la voz', () => {
    expect(dictadoWeb({})).toBeNull();
  });

  it('escucha en castellano y devuelve lo que se ha dicho', async () => {
    const { creados, Clase } = conReconocedor(oye('fachada 35 metros'));
    const dictar = dictadoWeb({ webkitSpeechRecognition: Clase });
    expect(await dictar?.()).toBe('fachada 35 metros');
    expect(creados[0]).toMatchObject({ lang: 'es-ES', interimResults: false, maxAlternatives: 1 });
    const estandar = dictadoWeb({ SpeechRecognition: conReconocedor(oye('hola')).Clase });
    expect(await estandar?.()).toBe('hola');
  });

  it('si termina sin oír nada devuelve vacío', async () => {
    const { Clase } = conReconocedor((r) => {
      r.onresult?.({ results: [] });
      r.onend?.();
    });
    expect(await dictadoWeb({ SpeechRecognition: Clase })?.()).toBe('');
  });

  it('explica los fallos y trata la cancelación como cancelación', async () => {
    const falla = (codigo: string): Promise<string> | undefined =>
      dictadoWeb({ SpeechRecognition: conReconocedor((r) => r.onerror?.({ error: codigo })).Clase })?.();
    await expect(falla('not-allowed')).rejects.toThrow('No hay permiso para usar el micrófono');
    await expect(falla('no-speech')).rejects.toThrow('No se ha oído nada');
    await expect(falla('network')).rejects.toThrow('El dictado necesita internet');
    await expect(falla('raro')).rejects.toThrow('No se pudo dictar (raro)');
    await expect(falla('aborted')).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('dictadoNativo', () => {
  it('usa el reconocimiento de voz de Android', async () => {
    expect(await dictadoNativo({ escuchar: () => Promise.resolve({ texto: 'canalizado 20' }) })()).toBe('canalizado 20');
  });

  it('cerrar la ventana de Google sin hablar cuenta como cancelado', async () => {
    await expect(dictadoNativo({ escuchar: () => Promise.reject(new Error('cancelado')) })()).rejects.toMatchObject({ name: 'AbortError' });
    await expect(dictadoNativo({ escuchar: () => Promise.reject(new Error('sin voz')) })()).rejects.toThrow('sin voz');
  });
});

describe('unirDicho y numeroDicho', () => {
  it('lo dictado se añade a lo que ya hay escrito', () => {
    expect(unirDicho('', ' Goya ')).toBe('Goya');
    expect(unirDicho('fachada 10 ', 'canalizado 20')).toBe('fachada 10 canalizado 20');
  });

  it('en los números se queda con el primero que se diga', () => {
    expect(numeroDicho('35 metros')).toBe(35);
    expect(numeroDicho('unos 12,5')).toBe(12.5);
    expect(numeroDicho('nada')).toBeNull();
  });
});
