/** Fila de una tabla dBase (.DAT de MapInfo), con cada campo como texto. */
export type Fila = Readonly<Record<string, string>>;

interface Campo {
  readonly nombre: string;
  readonly largo: number;
}

interface Cabecera {
  readonly filas: number;
  /** Byte donde empieza la primera fila. */
  readonly inicio: number;
  /** Bytes de cada fila. */
  readonly largo: number;
  readonly campos: readonly Campo[];
}

const latin1 = new TextDecoder('latin1');
const texto = (b: Uint8Array): string => latin1.decode(b).replace(/\0/g, '').trim();

const leerCampos = (b: Uint8Array): Campo[] => {
  const campos: Campo[] = [];
  for (let pos = 32; b[pos] !== 0x0d; pos += 32) {
    campos.push({ nombre: texto(b.subarray(pos, pos + 11)), largo: Number(b[pos + 16]) });
  }
  return campos;
};

const vista = (b: Uint8Array): DataView => new DataView(b.buffer, b.byteOffset, b.byteLength);

const leerCabecera = (b: Uint8Array): Cabecera => {
  const v = vista(b);
  return { filas: v.getUint32(4, true), inicio: v.getUint16(8, true), largo: v.getUint16(10, true), campos: leerCampos(b) };
};

/** La fila que empieza en `pos` (el primer byte es la marca de borrada). */
const leerFila = (b: Uint8Array, pos: number, campos: readonly Campo[]): Fila => {
  let p = pos + 1;
  return Object.fromEntries(
    campos.map(({ nombre, largo }) => {
      const valor = texto(b.subarray(p, p + largo));
      p += largo;
      return [nombre, valor];
    }),
  );
};

/** Lee todas las filas; los campos numéricos de MapInfo no hacen falta y salen como texto. */
export const leerDbf = (b: Uint8Array): Fila[] => {
  const c = leerCabecera(b);
  return Array.from({ length: c.filas }, (_, f) => leerFila(b, c.inicio + f * c.largo, c.campos));
};

const unir = (a: Uint8Array, b: Uint8Array): Uint8Array => {
  const r = new Uint8Array(a.length + b.length);
  r.set(a);
  r.set(b, a.length);
  return r;
};

/** La cabecera, cuando ya han llegado todos sus bytes. */
const cabeceraCompleta = (b: Uint8Array): Cabecera | null =>
  b.length >= 12 && b.length >= vista(b).getUint16(8, true) ? leerCabecera(b) : null;

interface Lectura {
  cabecera: Cabecera | null;
  pendiente: Uint8Array;
  quedan: number;
}

/** Saca las filas completas que haya en lo pendiente y deja el resto para el siguiente trozo. */
const vaciar = (l: Lectura, c: Cabecera, alLeer: (fila: Fila) => void): void => {
  let pos = 0;
  for (; l.quedan > 0 && l.pendiente.length - pos >= c.largo; pos += c.largo, l.quedan -= 1) {
    alLeer(leerFila(l.pendiente, pos, c.campos));
  }
  l.pendiente = l.pendiente.subarray(pos);
};

const trozo = (l: Lectura, bytes: Uint8Array, alLeer: (fila: Fila) => void): void => {
  l.pendiente = unir(l.pendiente, bytes);
  if (l.cabecera === null) {
    l.cabecera = cabeceraCompleta(l.pendiente);
    if (l.cabecera === null) return;
    l.quedan = l.cabecera.filas;
    l.pendiente = l.pendiente.subarray(l.cabecera.inicio);
  }
  vaciar(l, l.cabecera, alLeer);
};

/**
 * Lee la tabla a trozos según llega (p. ej. descomprimiendo del .zip): la de edificios de una
 * provincia pasa de 100 MB y en el móvil no conviene tenerla entera en memoria.
 */
export const filasDbf = async (flujo: ReadableStream<Uint8Array>, alLeer: (fila: Fila) => void): Promise<void> => {
  const lector = flujo.getReader();
  const l: Lectura = { cabecera: null, pendiente: new Uint8Array(0), quedan: 0 };
  for (let r = await lector.read(); !r.done; r = await lector.read()) {
    trozo(l, r.value, alLeer);
  }
};
