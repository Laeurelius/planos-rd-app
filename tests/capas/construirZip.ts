import { deflateRawSync } from 'node:zlib';

export interface Entrada {
  readonly nombre: string;
  readonly datos: Uint8Array;
  readonly metodo?: 0 | 8 | 12;
}

export const texto = (s: string): Uint8Array => new TextEncoder().encode(s);

/** Zip mínimo como el de "Enviar a carpeta comprimida" de Windows. */
export const zip = (entradas: readonly Entrada[], comentario = ''): Blob => {
  const locales: Uint8Array[] = [];
  const centrales: Uint8Array[] = [];
  let desplazamiento = 0;
  for (const e of entradas) {
    const metodo = e.metodo ?? 8;
    const comprimido = metodo === 8 ? new Uint8Array(deflateRawSync(e.datos)) : e.datos;
    const nombre = texto(e.nombre);
    const local = new Uint8Array(30 + nombre.length + 4 + comprimido.length);
    const l = new DataView(local.buffer);
    l.setUint32(0, 0x04034b50, true);
    l.setUint16(8, metodo, true);
    l.setUint32(18, comprimido.length, true);
    l.setUint32(22, e.datos.length, true);
    l.setUint16(26, nombre.length, true);
    l.setUint16(28, 4, true);
    local.set(nombre, 30);
    local.set(comprimido, 30 + nombre.length + 4);
    const central = new Uint8Array(46 + nombre.length);
    const c = new DataView(central.buffer);
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(10, metodo, true);
    c.setUint32(20, comprimido.length, true);
    c.setUint32(24, e.datos.length, true);
    c.setUint16(28, nombre.length, true);
    c.setUint32(42, desplazamiento, true);
    central.set(nombre, 46);
    locales.push(local);
    centrales.push(central);
    desplazamiento += local.length;
  }
  const tamCentral = centrales.reduce((s, x) => s + x.length, 0);
  const notas = texto(comentario);
  const fin = new Uint8Array(22 + notas.length);
  const f = new DataView(fin.buffer);
  f.setUint32(0, 0x06054b50, true);
  f.setUint16(10, entradas.length, true);
  f.setUint32(12, tamCentral, true);
  f.setUint32(16, desplazamiento, true);
  f.setUint16(20, notas.length, true);
  fin.set(notas, 22);
  return new Blob([...locales, ...centrales, fin].map((x) => x.slice().buffer));
};
