/**
 * Edificios de la capa EDIFICIOS de QField: calle, número, UUII, tipo de instalación y PON de cada
 * edificio, y la CTO a la que va. Sirven para rellenar el DIN al poner la CTO.
 */
import { filasDbf, type Fila } from './mapinfo/dbf.js';
import type { CapasMunicipio, EdificioCapa } from './tipos.js';

const campo = (f: Fila, nombre: string): string => f[nombre] ?? '';

/** QField rellena los huecos con "--", "---" o "0". */
const limpio = (valor: string): string => (/^[-0\s]*$/.test(valor) ? '' : valor);

/** "233-06-114680" → "114680". */
const codigoCto = (cto: string): string => /([0-9A-Z]+)$/.exec(cto.toUpperCase())?.[1] ?? '';

const numeroDe = (f: Fila): string => {
  const bloque = limpio(campo(f, 'NR_BLOQUE'));
  const portal = limpio(campo(f, 'NR_PORTAL'));
  return [limpio(campo(f, 'NR_VIA')), bloque === '' ? '' : `BL ${bloque}`, portal === '' ? '' : `PORTAL ${portal}`]
    .filter((p) => p !== '')
    .join(' ');
};

export const edificioDe = (f: Fila, ctos: ReadonlySet<string>): EdificioCapa | null => {
  const cto = codigoCto(campo(f, 'CTO'));
  if (!ctos.has(cto)) return null;
  return {
    cto,
    via: [campo(f, 'TIPO_VIA'), campo(f, 'NOMBRE_VIA')].filter((p) => p !== '').join(' '),
    numero: numeroDe(f),
    uuii: Number.parseInt(campo(f, 'HOGARES_CO'), 10) || 0,
    tipo: limpio(campo(f, 'TIPO_INSTA')),
    pon: campo(f, 'AREA_DE_RE'),
  };
};

/** Lee a trozos la tabla EDIFICIOS y se queda con los edificios de las CTO de estas capas. */
export const conEdificios = async (capas: CapasMunicipio, tabla: ReadableStream<Uint8Array>): Promise<CapasMunicipio> => {
  const ctos = new Set(capas.ctos.map((c) => c.codigo));
  const edificios: EdificioCapa[] = [];
  await filasDbf(tabla, (f) => {
    const e = edificioDe(f, ctos);
    if (e !== null) edificios.push(e);
  });
  return { ...capas, edificios };
};

/** Edificios de una CTO, de las primeras capas que la tengan (puede haber capas repetidas). */
export const edificiosDeCto = (capas: readonly CapasMunicipio[], cto: string): EdificioCapa[] => {
  const codigo = cto.trim().toUpperCase();
  for (const c of capas) {
    const suyos = (c.edificios ?? []).filter((e) => e.cto === codigo);
    if (suyos.length > 0) return suyos;
  }
  return [];
};
