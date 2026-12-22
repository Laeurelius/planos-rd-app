import type { JSX } from 'preact';
import { useEffect, useMemo, useReducer, useState } from 'preact/hooks';
import { aplicar, type Accion } from '../app/acciones.js';
import type { Almacen } from '../app/almacen.js';
import { nuevoId } from '../app/id.js';
import type { Proyecto } from '../app/proyecto.js';
import type { CapasMunicipio } from '../capas/tipos.js';
import type { Medidor } from '../pdf/primitivas.js';
import { Datos } from './Datos.js';
import type { BytesPlantilla } from '../din/plantillas.js';
import { Dins } from './din/Dins.js';
import { leerPlantilla } from './din/plantilla.js';
import type { Archivo } from './entregar/archivos.js';
import { Entregar, type Compartir } from './entregar/Entregar.js';
import { Plano, type Renderizar } from './plano/Plano.js';
import { AvisoGuardado, useGuardado } from './guardado.js';
import { Icono } from './iconos.js';
import { Medidas } from './medidas/Medidas.js';
import { Tramos } from './Tramos.js';

export interface Servicios {
  readonly almacen: Almacen;
  readonly medidor: Medidor;
  readonly renderizar: Renderizar;
  readonly guardar: (archivo: Archivo) => void;
  readonly compartir: Compartir | null;
  readonly capas: readonly CapasMunicipio[];
  readonly plantillaDin: BytesPlantilla;
}

type Pestana = 'datos' | 'medidas' | 'tramos' | 'plano' | 'din' | 'entregar';

const PESTANAS: readonly (readonly [Pestana, string])[] = [
  ['datos', 'Datos'],
  ['medidas', 'Medidas'],
  ['tramos', 'Tramos'],
  ['plano', 'Plano'],
  ['din', 'DIN'],
  ['entregar', 'Entregar'],
];

/** Cada cambio marca la hora, para ordenar la lista de PON. */
const reductor = (p: Proyecto, accion: Accion): Proyecto => ({ ...aplicar(p, accion), actualizado: Date.now() });

const usePlano = (almacen: Almacen, inicial: Proyecto): [Uint8Array | null, (b: Uint8Array) => void] => {
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const id = inicial.plano?.id;
  useEffect(() => {
    if (id !== undefined) void almacen.leerPlano(id).then(setBytes);
  }, [almacen, id]);
  return [bytes, setBytes];
};

interface Props {
  readonly inicial: Proyecto;
  readonly servicios: Servicios;
  readonly alVolver: () => void;
}

export const Editor = ({ inicial, servicios, alVolver }: Props): JSX.Element => {
  const { almacen } = servicios;
  const [proyecto, enviar] = useReducer(reductor, inicial);
  const [pestana, setPestana] = useState<Pestana>('datos');
  const [bytes, setBytes] = usePlano(almacen, inicial);
  const plantillaDin = useMemo(() => leerPlantilla(almacen, servicios.plantillaDin), [almacen, servicios.plantillaDin]);
  const guardado = useGuardado(proyecto, almacen.guardar);
  const alCargarPlano = (nuevos: Uint8Array, nombre: string): void => {
    const id = proyecto.plano?.id ?? nuevoId();
    setBytes(nuevos);
    void almacen.guardarPlano(id, nuevos);
    enviar({ tipo: 'plano', plano: { id, nombre } });
  };
  const comun = { proyecto, enviar };
  const contenido: Readonly<Record<Pestana, () => JSX.Element>> = {
    datos: () => <Datos {...comun} />,
    medidas: () => <Medidas {...comun} />,
    tramos: () => <Tramos {...comun} />,
    plano: () => (
      <Plano {...comun} bytes={bytes} medidor={servicios.medidor} renderizar={servicios.renderizar} alCargarPlano={alCargarPlano} capas={servicios.capas} />
    ),
    din: () => (
      <Dins
        {...comun}
        medidor={servicios.medidor}
        renderizar={servicios.renderizar}
        plantillaDin={plantillaDin}
        guardarPlantilla={almacen.guardarPlano}
        capas={servicios.capas}
      />
    ),
    entregar: () => (
      <Entregar {...comun} plano={bytes} guardar={servicios.guardar} compartir={servicios.compartir} plantillaDin={plantillaDin} />
    ),
  };
  return (
    <div class="editor">
      <header class="cabecera">
        <button type="button" class="volver" onClick={alVolver}>
          ← PONs
        </button>
        <div class="titulo">
          <h1>{proyecto.ficha.pon === '' ? 'PON sin nombre' : proyecto.ficha.pon}</h1>
          <AvisoGuardado estado={guardado} />
        </div>
      </header>
      <main key={pestana} class={`vista-${pestana}`}>{contenido[pestana]()}</main>
      <nav class="pestanas">
        {PESTANAS.map(([clave, rotulo]) => (
          <button key={clave} type="button" aria-pressed={pestana === clave} onClick={() => { setPestana(clave); }}>
            <Icono nombre={clave} />
            {rotulo}
          </button>
        ))}
      </nav>
    </div>
  );
};
