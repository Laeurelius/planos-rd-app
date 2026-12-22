import { Capacitor, registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { render } from 'preact';
import { buscarNovedad, instalarApk, instalarEnEscritorio, type Pedir, type Plataforma } from './app/actualizar.js';
import { abrirAlmacen } from './app/almacen.js';
import type { BytesPlantilla } from './din/plantillas.js';
import din2 from './din/plantillas/din-2-verticales.pdf?url';
import din4 from './din/plantillas/din-4-verticales.pdf?url';
import { crearMedidor } from './pdf/dibujar.js';
import type { PropsActualizacion } from './ui/Actualizacion.js';
import { App, type Arranque } from './ui/App.js';
import { compartirDelNavegador, descargar, pedirLiberar, pedirPersistencia, registrarServicio } from './ui/navegador.js';
import { compartirEnApp, guardarEnApp, type PuertosNativos } from './ui/nativo.js';
import { renderizarPagina } from './ui/pdf/render-canvas.js';
import { dictadoNativo, dictadoWeb, Voz, type PluginDictado, type VentanaVoz } from './ui/voz.js';
import './ui/estilos/base.css';
import './ui/estilos/pantallas.css';
import './ui/estilos/medidas.css';
import './ui/estilos/diseno.css';
import './ui/estilos/retoques.css';
import './ui/estilos/editor.css';
import './ui/estilos/ordenador.css';

const OTRA_VENTANA =
  'Hay otra ventana de la app abierta con la versión anterior y no deja actualizar los datos. ' +
  'Ciérrala del todo (en Recientes del móvil, desliza la app fuera) y vuelve a abrir la app.';

/** Milisegundos esperando a la base antes de pedir que se recarguen las otras ventanas. */
const LIBERAR_TRAS = 3000;

const cargar = async (avisar: (texto: string) => void, paso: (texto: string) => void): Promise<Arranque> => {
  // Sin esperar: en algunos móviles el navegador no enseña el permiso y la respuesta no llega nunca.
  void pedirPersistencia();
  // Si otra ventana escondida de la app tiene cogida la base, se le pide al service worker que la recargue.
  const reloj = setTimeout(() => {
    pedirLiberar(navigator);
  }, LIBERAR_TRAS);
  const almacen = await abrirAlmacen(indexedDB, 'planos-digi', {
    bloqueada: () => {
      avisar(OTRA_VENTANA);
    },
    nuevaVersion: () => {
      location.reload();
    },
    paso,
  });
  clearTimeout(reloj);
  paso('preparar las letras del PDF');
  return { almacen, medidor: await crearMedidor() };
};

/** Dentro del APK (Android) o en el navegador. */
const enApk = Capacitor.isNativePlatform();

const ANDROID: PuertosNativos = {
  escribir: async (nombre, data) => (await Filesystem.writeFile({ path: nombre, data, directory: Directory.Cache })).uri,
  compartir: async (files, title) => {
    await Share.share({ files, title });
  },
};

/** En el APK se dicta con el reconocimiento de voz de Google de Android; en el navegador, con el de Chrome. */
const dictar = enApk ? dictadoNativo(registerPlugin<PluginDictado>('Dictado')) : dictadoWeb(window as unknown as VentanaVoz);

/** Las plantillas DIN originales de DIGI van dentro de la app (sin conexión también). */
const URL_PLANTILLA = { 2: din2, 4: din4 } as const;
const plantillaDin: BytesPlantilla = async (modelo) => new Uint8Array(await (await fetch(URL_PLANTILLA[modelo])).arrayBuffer());

/** La versión, puesta al compilar (la del APK). */
declare const __VERSION__: string;

/** Dentro del programa de escritorio la app se sirve desde app://planos/. */
const enEscritorio = location.protocol === 'app:';
const pedir: Pedir = (url, opciones) => fetch(url, opciones);

const INSTALAR: Readonly<Record<Plataforma, PropsActualizacion['instalar']>> = {
  android: instalarApk((url) => {
    location.href = url;
  }),
  escritorio: instalarEnEscritorio(pedir, () => {
    location.reload();
  }),
};

/** En el APK y en el programa de escritorio se avisa de las versiones nuevas publicadas en GitHub. */
const actualizacionEn = (plataforma: Plataforma): PropsActualizacion => ({
  version: __VERSION__,
  buscar: () => buscarNovedad(pedir, __VERSION__, plataforma),
  instalar: INSTALAR[plataforma],
});

const plataforma: Plataforma | null = enApk ? 'android' : enEscritorio ? 'escritorio' : null;

// En el APK la app ya va dentro: el service worker sobra (y podría servir una versión vieja).
if (!enApk) registrarServicio(navigator);

const raiz = document.getElementById('app');
if (raiz !== null) {
  render(
    <Voz.Provider value={dictar}>
      <App
        cargar={cargar}
        renderizar={renderizarPagina}
        plantillaDin={plantillaDin}
        guardar={enApk ? guardarEnApp(ANDROID) : descargar}
        compartir={enApk ? compartirEnApp(ANDROID) : compartirDelNavegador()}
        {...(plataforma === null ? {} : { actualizacion: actualizacionEn(plataforma) })}
      />
    </Voz.Provider>,
    raiz,
  );
}
