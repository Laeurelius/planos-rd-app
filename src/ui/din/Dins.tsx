import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { modulosNecesarios, nombreArchivoDin, numerarCds, rellenaDatos, uuiiDin } from '../../din/calculos.js';
import type { PlantillaDeDin } from '../../din/plantillas.js';
import type { CapasMunicipio } from '../../capas/tipos.js';
import type { Din } from '../../din/tipos.js';
import type { Medidor } from '../../pdf/primitivas.js';
import { Avisos } from '../campos.js';
import type { PropsPestana } from '../Datos.js';
import type { Renderizar } from '../plano/Plano.js';
import { DinEditor } from './DinEditor.js';
import { EditorHoja } from './EditorHoja.js';
import { useFondo } from './fondo.js';
import { SubirPlantilla, type GuardarPlantilla } from './SubirPlantilla.js';

const PROVINCIA = 'Badajoz';

const resumen = (din: Din): string => {
  const uuii = uuiiDin(din);
  const cds = numerarCds(din).flat().length;
  return `UUIIs: ${String(uuii)} · Módulos de 48: ${String(modulosNecesarios(uuii))} · CDs: ${String(cds)}`;
};

interface Servicios {
  readonly renderizar: Renderizar;
  readonly plantillaDin: PlantillaDeDin;
}

interface PropsHoja extends Servicios {
  readonly din: Din;
  readonly enviar: PropsPestana['enviar'];
  readonly medidor: Medidor;
}

const Hoja = ({ din, plantillaDin, renderizar, ...resto }: PropsHoja): JSX.Element => {
  const { imagen, error } = useFondo(din, plantillaDin, renderizar);
  return (
    <div class="zona-hoja">
      <Avisos lista={error === '' ? [] : [error]} />
      <EditorHoja din={din} fondo={imagen} {...resto} />
    </div>
  );
};

export interface PropsDins extends PropsPestana, Servicios {
  readonly medidor: Medidor;
  readonly capas: readonly CapasMunicipio[];
  readonly guardarPlantilla: GuardarPlantilla;
}

export const Dins = ({ proyecto, enviar, medidor, capas, guardarPlantilla, ...servicios }: PropsDins): JSX.Element => {
  const { dins } = proyecto;
  const [elegido, setElegido] = useState<string | null>(null);
  const actual = dins.find((d) => d.id === elegido) ?? dins.at(-1);
  return (
    <section class="pestana">
      <h2>DIN de los edificios</h2>
      <div class="lista-din">
        {dins.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d === actual}
            onClick={() => {
              setElegido(d.id);
            }}
          >
            {nombreArchivoDin(d)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setElegido(null);
            enviar({ tipo: 'nuevoDin', provincia: dins.at(-1)?.provincia ?? PROVINCIA });
          }}
        >
          Añadir DIN
        </button>
      </div>
      {actual !== undefined && (
        <div class="din-actual">
          {rellenaDatos(actual) && <p class="resumen">{resumen(actual)}</p>}
          <SubirPlantilla key={`plantilla-${actual.id}`} din={actual} enviar={enviar} guardar={guardarPlantilla} />
          <Hoja key={actual.id} din={actual} enviar={enviar} medidor={medidor} {...servicios} />
          <details class="datos-din">
            <summary>Datos del edificio (relleno automático)</summary>
            <DinEditor din={actual} enviar={enviar} capas={capas} />
          </details>
        </div>
      )}
    </section>
  );
};
