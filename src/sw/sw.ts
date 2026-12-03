/**
 * Service worker: se compila aparte (vite.sw.config.ts) en dist/sw.js.
 * Solo conecta los eventos del navegador con la lógica probada de estrategia.ts.
 */
import { alMensaje, alPedir, instalar, limpiarViejas, type EventoMensaje, type EventoPeticion, type Ventanas } from './estrategia.js';

interface EventoEspera extends Event {
  waitUntil: (tarea: Promise<unknown>) => void;
}

interface Servicio {
  readonly location: Location;
  readonly clients: Ventanas & { claim: () => Promise<void> };
  skipWaiting: () => Promise<void>;
  addEventListener: ((tipo: 'install' | 'activate', f: (e: EventoEspera) => void) => void) &
    ((tipo: 'fetch', f: (e: EventoPeticion) => void) => void) &
    ((tipo: 'message', f: (e: EventoMensaje) => void) => void);
}

const sw = self as unknown as Servicio;

sw.addEventListener('install', (e) => {
  e.waitUntil(instalar(caches).then(() => sw.skipWaiting()));
});

sw.addEventListener('activate', (e) => {
  e.waitUntil(limpiarViejas(caches).then(() => sw.clients.claim()));
});

sw.addEventListener('fetch', (e) => {
  alPedir(e, sw.location.origin, caches, fetch);
});

/** Una ventana no puede abrir la base porque otra (quizá escondida) la tiene cogida: se recargan las demás. */
sw.addEventListener('message', (e) => {
  alMensaje(e, sw.clients);
});
