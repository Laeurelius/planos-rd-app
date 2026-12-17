/**
 * Actualizaciones: cada versión se publica en GitHub (releases de planos-rd-app). Al abrirse, la app
 * mira si hay una más nueva y, si la hay, la ofrece: el APK en el móvil y la app (un HTML) en el PC.
 */
export const REPO = 'Laeurelius/planos-rd-app';
export const URL_ULTIMA = `https://api.github.com/repos/${REPO}/releases/latest`;
const DESCARGAS = `https://github.com/${REPO}/releases/download/`;

export type Plataforma = 'android' | 'escritorio';

export interface Novedad {
  readonly version: string;
  readonly url: string;
}

export type Pedir = (url: string, opciones: RequestInit) => Promise<Response>;

const numeros = (v: string): number[] => v.split('.').map(Number);

/** Positivo si a es más nueva que b (1.10 es más nueva que 1.9). */
export const comparar = (a: string, b: string): number => {
  const [x, y] = [numeros(a), numeros(b)];
  const diferente = Array.from({ length: Math.max(x.length, y.length) }, (_, i) => (x[i] ?? 0) - (y[i] ?? 0)).find((d) => d !== 0);
  return diferente ?? 0;
};

export const nombreRecurso = (plataforma: Plataforma, version: string): string =>
  plataforma === 'android' ? `PlanosDIGI-${version}.apk` : `PlanosDIGI-app-${version}.html`;

/** Solo se instala lo publicado en el repositorio de la app (y por https). */
export const esDescargaDelRepo = (url: string): boolean => url.startsWith(DESCARGAS);

interface Recurso {
  readonly name: string;
  readonly browser_download_url: string;
}

interface Release {
  readonly tag_name: string;
  readonly assets: readonly Recurso[];
}

const esRelease = (r: unknown): r is Release =>
  typeof r === 'object' && r !== null && typeof (r as Release).tag_name === 'string' && Array.isArray((r as Release).assets);

/** La versión nueva que hay que ofrecer, o null si no la hay (o la respuesta no es la esperada). */
export const novedadDe = (release: unknown, actual: string, plataforma: Plataforma): Novedad | null => {
  if (!esRelease(release)) return null;
  const version = release.tag_name.replace(/^v/, '');
  const recurso = release.assets.find((a) => a.name === nombreRecurso(plataforma, version));
  const valida = recurso !== undefined && esDescargaDelRepo(recurso.browser_download_url) && comparar(version, actual) > 0;
  return valida ? { version, url: recurso.browser_download_url } : null;
};

/** Pregunta a GitHub; sin conexión o con cualquier fallo, simplemente no avisa. */
export const buscarNovedad = async (pedir: Pedir, actual: string, plataforma: Plataforma): Promise<Novedad | null> => {
  try {
    const respuesta = await pedir(URL_ULTIMA, { headers: { Accept: 'application/vnd.github+json' } });
    return respuesta.ok ? novedadDe(await respuesta.json(), actual, plataforma) : null;
  } catch {
    return null;
  }
};

/** Dirección del programa de escritorio a la que la app pide que se descargue la versión nueva. */
export const PETICION_ACTUALIZAR = 'app://planos/__actualizar';

/** En el móvil: el navegador descarga el APK nuevo y Android lo instala encima (sin borrar los PON). */
export const instalarApk =
  (abrir: (url: string) => void) =>
  (n: Novedad): Promise<string> => {
    abrir(n.url);
    return Promise.resolve('Se está descargando en el navegador: cuando acabe, ábrelo e instálalo. Tus PON no se borran.');
  };

/** En el ordenador: el programa descarga la app nueva, la guarda junto a los datos y se recarga. */
export const instalarEnEscritorio =
  (pedir: Pedir, recargar: () => void) =>
  async (n: Novedad): Promise<string> => {
    const consulta = new URLSearchParams({ url: n.url, version: n.version });
    const respuesta = await pedir(`${PETICION_ACTUALIZAR}?${consulta.toString()}`, { method: 'POST' });
    if (!respuesta.ok) throw new Error(await respuesta.text());
    recargar();
    return 'Versión nueva instalada: abriéndola…';
  };
