/** Arranque del programa de escritorio (Electron): la misma app del móvil, en su ventana y sin conexión. */
import { app, BrowserWindow, Menu, net, protocol, shell } from 'electron';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ESQUEMA, navegar, ORIGEN, vigilarNavegacion } from '../rutas.js';
import { atender, type Disco } from '../servidor.js';

const abrirFuera = (url: string): void => {
  void shell.openExternal(url);
};

/** Escribe la versión descargada aparte y luego la cambia por la anterior, para no dejarla a medias. */
const guardarEn =
  (carpeta: string) =>
  (html: string, version: string): void => {
    const nueva = `${carpeta}-nueva`;
    rmSync(nueva, { recursive: true, force: true });
    mkdirSync(nueva, { recursive: true });
    writeFileSync(join(nueva, 'index.html'), html);
    writeFileSync(join(nueva, 'version.txt'), version);
    rmSync(carpeta, { recursive: true, force: true });
    renameSync(nueva, carpeta);
  };

const disco = (): Disco => {
  const actualizada = join(app.getPath('userData'), 'app-actualizada');
  return {
    web: join(app.getAppPath(), 'web'),
    actualizada,
    versionPrograma: app.getVersion(),
    existe: existsSync,
    leerTexto: (ruta) => readFileSync(ruta, 'utf8'),
    leerArchivo: (ruta) => net.fetch(pathToFileURL(ruta).toString()),
    descargar: (url) => net.fetch(url),
    guardar: guardarEn(actualizada),
  };
};

// La app se sirve como un origen propio y seguro: así guarda sus datos (IndexedDB) como en el móvil.
protocol.registerSchemesAsPrivileged([
  { scheme: ESQUEMA, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

const crearVentana = (): BrowserWindow => {
  const ventana = new BrowserWindow({
    width: 1280,
    height: 860,
    title: 'Planos DIGI',
    icon: join(app.getAppPath(), 'web', 'icono-512.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  ventana.webContents.setWindowOpenHandler(({ url }) => {
    navegar(url, abrirFuera);
    return { action: 'deny' };
  });
  ventana.webContents.on('will-navigate', vigilarNavegacion(abrirFuera));
  ventana.maximize();
  void ventana.loadURL(ORIGEN);
  return ventana;
};

let ventana: BrowserWindow | null = null;

const arrancar = (): void => {
  protocol.handle(ESQUEMA, atender(disco()));
  Menu.setApplicationMenu(null);
  ventana = crearVentana();
};

// Una sola ventana: dos a la vez se pelearían por la base de datos.
const unica = app.requestSingleInstanceLock();
app.on('second-instance', () => {
  ventana?.restore();
  ventana?.focus();
});
app.on('window-all-closed', () => {
  app.quit();
});
if (unica) void app.whenReady().then(arrancar);
else app.quit();
