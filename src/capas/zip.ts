/**
 * Lector de .zip para el móvil: lee solo el índice y descomprime cada archivo cuando se pide,
 * a trozos del archivo (un zip con todas las capas de QField puede ser muy grande).
 */

export interface EntradaZip {
  readonly nombre: string;
  readonly leer: () => Promise<Uint8Array>;
  /** El archivo descomprimiéndose a trozos (para los muy grandes). */
  readonly abrir: () => Promise<ReadableStream<Uint8Array>>;
}

const FIN = 0x06054b50;
const CENTRAL = 0x02014b50;
/** El final del zip ocupa 22 bytes más un comentario de hasta 65535. */
const COLA = 22 + 0xffff;
const GUARDADO = 0;
const DEFLATE = 8;

export const NO_ES_ZIP = 'El archivo no es un .zip';

const bytes = async (b: Blob, desde: number, hasta: number): Promise<DataView> =>
  new DataView(await b.slice(desde, hasta).arrayBuffer());

/** Busca hacia atrás la marca del final del zip (antes puede ir el comentario). */
const buscarFin = (cola: DataView): number => {
  for (let i = cola.byteLength - 22; i >= 0; i--) {
    if (cola.getUint32(i, true) === FIN) return i;
  }
  throw new Error(NO_ES_ZIP);
};

const descomprimir = (datos: Blob, metodo: number): ReadableStream<Uint8Array> => {
  if (metodo === GUARDADO) return datos.stream();
  if (metodo !== DEFLATE) throw new Error('El .zip usa una compresión que la app no sabe abrir');
  return datos.stream().pipeThrough(new DecompressionStream('deflate-raw'));
};

const entrada = (zip: Blob, d: DataView, i: number, nombres: TextDecoder): { entrada: EntradaZip; siguiente: number } => {
  const metodo = d.getUint16(i + 10, true);
  const comprimido = d.getUint32(i + 20, true);
  const largoNombre = d.getUint16(i + 28, true);
  const local = d.getUint32(i + 42, true);
  const nombre = nombres.decode(new Uint8Array(d.buffer, d.byteOffset + i + 46, largoNombre));
  const abrir = async (): Promise<ReadableStream<Uint8Array>> => {
    const cabecera = await bytes(zip, local, local + 30);
    const inicio = local + 30 + cabecera.getUint16(26, true) + cabecera.getUint16(28, true);
    return descomprimir(zip.slice(inicio, inicio + comprimido), metodo);
  };
  const leer = async (): Promise<Uint8Array> => new Uint8Array(await new Response(await abrir()).arrayBuffer());
  const siguiente = i + 46 + largoNombre + d.getUint16(i + 30, true) + d.getUint16(i + 32, true);
  return { entrada: { nombre, leer, abrir }, siguiente };
};

export const leerZip = async (zip: Blob): Promise<EntradaZip[]> => {
  const desde = Math.max(0, zip.size - COLA);
  const cola = await bytes(zip, desde, zip.size);
  const fin = buscarFin(cola);
  const total = cola.getUint16(fin + 10, true);
  const tam = cola.getUint32(fin + 12, true);
  const inicio = cola.getUint32(fin + 16, true);
  const indice = await bytes(zip, inicio, inicio + tam);
  const nombres = new TextDecoder();
  const entradas: EntradaZip[] = [];
  for (let i = 0, n = 0; n < total && indice.getUint32(i, true) === CENTRAL; n++) {
    const e = entrada(zip, indice, i, nombres);
    entradas.push(e.entrada);
    i = e.siguiente;
  }
  return entradas;
};
