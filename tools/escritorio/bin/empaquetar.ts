/**
 * Arma el programa de escritorio para Windows: Electron + la app ya compilada (npm run build) en una
 * carpeta "Planos DIGI" con su .exe, y la mete en un .zip para mandarlo. Uso: npm run escritorio
 */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { nombreRecurso } from '../../../src/app/actualizar.js';
import { NOMBRE_EXE, nombreZip, paqueteApp, versionDeGradle } from '../paquete.js';

const version = versionDeGradle(readFileSync(join('android', 'app', 'build.gradle'), 'utf8'));
const base = join('entregas', 'escritorio');
const carpeta = join(base, 'Planos DIGI');
const app = join(carpeta, 'resources', 'app');
const zip = join('entregas', nombreZip(version));

rmSync(base, { recursive: true, force: true });
rmSync(zip, { force: true });
cpSync(join('node_modules', 'electron', 'dist'), carpeta, { recursive: true });
renameSync(join(carpeta, 'electron.exe'), join(carpeta, NOMBRE_EXE));
rmSync(join(carpeta, 'resources', 'default_app.asar'), { force: true });
// Sin pasar por la consola: la carpeta "Planos DIGI" lleva un espacio.
const tsc = join('node_modules', 'typescript', 'bin', 'tsc');
execFileSync(process.execPath, [tsc, '-p', join('tools', 'escritorio', 'tsconfig.json'), '--outDir', app], { stdio: 'inherit' });
writeFileSync(join(app, 'package.json'), `${JSON.stringify(paqueteApp(version), null, 2)}\n`);
cpSync('dist', join(app, 'web'), { recursive: true });
// La app sola, para publicarla en GitHub: los programas ya instalados se actualizan con ella.
cpSync(join('dist', 'index.html'), join('entregas', nombreRecurso('escritorio', version)));
execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${carpeta}' -DestinationPath '${zip}' -Force`], {
  stdio: 'inherit',
});
process.stdout.write(`Listo: ${zip}\n`);
