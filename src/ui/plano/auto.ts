import { useEffect, useMemo, useRef } from 'preact/hooks';
import type { Accion } from '../../app/acciones.js';
import { nuevoId } from '../../app/id.js';
import type { Proyecto } from '../../app/proyecto.js';
import { etiquetasNuevas } from '../../capas/etiquetas.js';
import { situar, type Situacion } from '../../capas/situar.js';
import type { CapasMunicipio } from '../../capas/tipos.js';
import type { Ficha } from '../../dominio/tipos.js';
import type { Medidor } from '../../pdf/primitivas.js';
import type { ImagenPlano } from './Lienzo.js';

export type EstadoCapas =
  | { readonly tipo: 'sinCapas' }
  | { readonly tipo: 'sinEncaje' }
  | { readonly tipo: 'encajado'; readonly situacion: Situacion };

const mayus = (s: string): string => s.trim().toUpperCase();

/** Las capas del municipio donde está la zona del PON (o, si no, las del municipio de la ficha). */
export const capasDelPon = (capas: readonly CapasMunicipio[], ficha: Ficha): CapasMunicipio | null =>
  capas.find((c) => c.zonas.some((z) => z.pon === mayus(ficha.pon))) ??
  capas.find((c) => c.municipio === mayus(ficha.proyecto)) ??
  null;

/** CTO de la ficha y extremos de los tramos: las cajas que tienen que salir en el plano. */
export const codigosDelPon = (p: Proyecto): string[] =>
  [...p.ctos.map((c) => c.codigo), ...p.tramos.flatMap((t) => [t.origen, t.destino])].filter((c) => c.trim() !== '');

export const estadoCapas = (capas: readonly CapasMunicipio[], p: Proyecto, imagen: ImagenPlano): EstadoCapas => {
  const delPon = capasDelPon(capas, p.ficha);
  if (delPon === null) return { tipo: 'sinCapas' };
  const situacion = situar(delPon, codigosDelPon(p), imagen);
  return situacion === null ? { tipo: 'sinEncaje' } : { tipo: 'encajado', situacion };
};

export const textoCapas = (e: EstadoCapas): string => {
  if (e.tipo === 'sinCapas') return 'Sin capas de QField para este PON: las etiquetas se ponen a mano.';
  if (e.tipo === 'sinEncaje') {
    return 'No he podido encajar el plano con las capas: hacen falta al menos 4 CTO del PON (en Datos o en los tramos) que se vean en el plano.';
  }
  return `Plano encajado con las capas (${String(e.situacion.parejas)} CTO localizadas): las etiquetas de los tramos se ponen solas.`;
};

interface Entrada {
  readonly proyecto: Proyecto;
  readonly enviar: (a: Accion) => void;
  readonly medidor: Medidor;
  readonly imagen: ImagenPlano;
  readonly capas: readonly CapasMunicipio[];
}

/**
 * Pone la etiqueta de cada tramo nuevo en cuanto el plano está encajado con las capas.
 * Cada tramo se intenta una sola vez: si luego se borra su etiqueta, no vuelve a aparecer.
 */
export const useEtiquetasAuto = ({ proyecto, enviar, medidor, imagen, capas }: Entrada): EstadoCapas => {
  const codigos = codigosDelPon(proyecto).join('|');
  const estado = useMemo(() => estadoCapas(capas, proyecto, imagen), [capas, proyecto.ficha, codigos, imagen]);
  const intentados = useRef(new Set<string>());
  useEffect(() => {
    if (estado.tipo !== 'encajado') return;
    const nuevos = new Set(proyecto.tramos.map((t) => t.id).filter((id) => !intentados.current.has(id)));
    nuevos.forEach((id) => intentados.current.add(id));
    etiquetasNuevas({ tramos: proyecto.tramos, marcas: proyecto.marcas, situacion: estado.situacion, pagina: imagen, medidor, nuevoId })
      .filter((m) => nuevos.has(m.tramoId))
      .forEach((marca) => {
        enviar({ tipo: 'marca', marca });
      });
  }, [estado, proyecto.tramos]);
  return estado;
};
