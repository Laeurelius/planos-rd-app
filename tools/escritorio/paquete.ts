/** Lo que lleva el programa de escritorio: la app, su descripción para Electron y sus nombres. */

export const NOMBRE_EXE = 'Planos DIGI.exe';

export interface PaqueteApp {
  readonly name: string;
  readonly productName: string;
  readonly version: string;
  readonly type: 'module';
  readonly main: string;
}

/** La versión del APK (versionName de android/app/build.gradle), para que las dos vayan a la par. */
export const versionDeGradle = (gradle: string): string => {
  const encontrada = /versionName\s+"([^"]+)"/.exec(gradle)?.[1];
  if (encontrada === undefined) throw new Error('No encuentro versionName en build.gradle');
  return encontrada;
};

/** Electron quiere versiones de tres números (1.9 → 1.9.0). */
const tresNumeros = (version: string): string => [...version.split('.'), '0', '0'].slice(0, 3).join('.');

export const paqueteApp = (version: string): PaqueteApp => ({
  name: 'planos-digi',
  productName: 'Planos DIGI',
  version: tresNumeros(version),
  type: 'module',
  main: 'tools/escritorio/bin/main.js',
});

export const nombreZip = (version: string): string => `PlanosDIGI-escritorio-${version}.zip`;
