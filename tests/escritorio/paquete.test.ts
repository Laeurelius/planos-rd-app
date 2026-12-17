import { describe, expect, it } from 'vitest';
import { NOMBRE_EXE, nombreZip, paqueteApp, versionDeGradle } from '../../tools/escritorio/paquete.js';

describe('paquete del programa de escritorio', () => {
  it('usa la misma versión que el APK', () => {
    expect(versionDeGradle('        versionCode 10\n        versionName "1.9"\n')).toBe('1.9');
    expect(() => versionDeGradle('sin versión')).toThrow('No encuentro versionName');
  });

  it('describe la app para Electron y nombra el programa y el zip', () => {
    expect(paqueteApp('1.9')).toEqual({ name: 'planos-digi', productName: 'Planos DIGI', version: '1.9.0', type: 'module', main: 'tools/escritorio/bin/main.js' });
    expect(paqueteApp('2.0.1').version).toBe('2.0.1');
    expect(NOMBRE_EXE).toBe('Planos DIGI.exe');
    expect(nombreZip('1.9')).toBe('PlanosDIGI-escritorio-1.9.zip');
  });
});
