/** Fabrica archivos MapInfo mínimos (DAT, MAP, ID) para los tests del lector. */
export const BLOQUE = 512;

export interface Escala {
  readonly xs: number;
  readonly ys: number;
  readonly xd: number;
  readonly yd: number;
}

export const ESCALA: Escala = { xs: 100, ys: 100, xd: 0, yd: 0 };

export const cabeceraMap = (e: Escala = ESCALA, bloque = BLOQUE): Uint8Array => {
  const b = new Uint8Array(BLOQUE);
  const v = new DataView(b.buffer);
  v.setInt16(0x106, bloque, true);
  [e.xs, e.ys, e.xd, e.yd].forEach((d, i) => {
    v.setFloat64(0x170 + 8 * i, d, true);
  });
  return b;
};

/** Bloque con cabecera de 20 bytes (objetos) o de 8 (coordenadas) y el contenido detrás. */
export const bloque = (tipo: 2 | 3, contenido: readonly number[], extra?: (v: DataView) => void): Uint8Array => {
  const b = new Uint8Array(BLOQUE);
  const v = new DataView(b.buffer);
  const cabecera = tipo === 2 ? 20 : 8;
  v.setInt16(0, tipo, true);
  v.setInt16(2, contenido.length, true);
  extra?.(v);
  b.set(contenido, cabecera);
  return b;
};

export const bytes = (...partes: readonly (readonly [number, 'i8' | 'i16' | 'i32'])[]): number[] =>
  partes.flatMap(([n, t]) => {
    const tam = { i8: 1, i16: 2, i32: 4 }[t];
    const b = new Uint8Array(tam);
    const v = new DataView(b.buffer);
    if (t === 'i8') v.setInt8(0, n);
    if (t === 'i16') v.setInt16(0, n, true);
    if (t === 'i32') v.setInt32(0, n, true);
    return [...b];
  });

export const unir = (...partes: readonly Uint8Array[]): Uint8Array => {
  const total = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
  partes.reduce((pos, p) => {
    total.set(p, pos);
    return pos + p.length;
  }, 0);
  return total;
};

export const ids = (...desplazamientos: readonly number[]): Uint8Array =>
  new Uint8Array(desplazamientos.flatMap((d) => bytes([d, 'i32'])));

/** Tabla dBase con campos de texto. */
export const dbf = (campos: readonly (readonly [string, number])[], filas: readonly (readonly string[])[]): Uint8Array => {
  const largoFila = 1 + campos.reduce((s, [, l]) => s + l, 0);
  const largoCab = 32 + 32 * campos.length + 1;
  const b = new Uint8Array(largoCab + largoFila * filas.length);
  const v = new DataView(b.buffer);
  v.setUint32(4, filas.length, true);
  v.setUint16(8, largoCab, true);
  v.setUint16(10, largoFila, true);
  campos.forEach(([nombre, largo], i) => {
    b.set(new TextEncoder().encode(nombre), 32 + 32 * i);
    b[32 + 32 * i + 11] = 'C'.charCodeAt(0);
    b[32 + 32 * i + 16] = largo;
  });
  b[largoCab - 1] = 0x0d;
  filas.forEach((fila, f) => {
    let pos = largoCab + f * largoFila + 1;
    fila.forEach((valor, c) => {
      b.set(Array.from({ length: valor.length }, (_, i) => valor.charCodeAt(i)), pos);
      pos += campos[c]?.[1] ?? 0;
    });
  });
  return b;
};
