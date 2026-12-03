import { esPendiente } from '../dominio/validacion.js';
import type { Proyecto } from './proyecto.js';

export { esPendiente };

/** Mismo código aunque cambien los espacios o las mayúsculas ("Nueva1" es "NUEVA 1"). */
const clave = (codigo: string): string => codigo.replace(/\s+/g, '').toUpperCase();

/** Cajas "nueva" del PON (en Datos o en los tramos) que aún esperan su número de CTO. */
export const pendientesDeNumero = (p: Proyecto): string[] => {
  const codigos = [...p.ctos.map((c) => c.codigo), ...p.tramos.flatMap((t) => [t.origen, t.destino])].filter(esPendiente);
  return [...new Map(codigos.map((c) => [clave(c), c.trim().toUpperCase()])).values()];
};

const ESPECIALES = /[.*+?^${}()|[\]\\]/g;

/** "NUEVA 1" escrito de cualquier forma en el chat ("nueva1", "Nueva 1"), pero no "nueva 10". */
const enTexto = (codigo: string): RegExp =>
  new RegExp(`\\b${codigo.trim().replace(ESPECIALES, '\\$&').replace(/\s+/g, '\\s*')}(?!\\w)`, 'gi');

/** Pone su número de CTO a una caja en todo el PON: Datos, tramos, DIN y el chat de medidas. */
export const renombrar = (p: Proyecto, de: string, a: string): Proyecto => {
  const nuevo = a.trim().toUpperCase();
  if (nuevo === '') return p;
  const cambiar = (codigo: string): string => (clave(codigo) === clave(de) ? nuevo : codigo);
  return {
    ...p,
    ctos: p.ctos.map((c) => ({ ...c, codigo: cambiar(c.codigo) })),
    tramos: p.tramos.map((t) => ({ ...t, origen: cambiar(t.origen), destino: cambiar(t.destino) })),
    dins: p.dins.map((d) => ({ ...d, cto: cambiar(d.cto) })),
    medidas: p.medidas.map((m) => ({ ...m, texto: m.texto.replace(enTexto(de), nuevo) })),
  };
};
