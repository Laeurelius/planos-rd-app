import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { dibujarAlzado } from '../../din/alzado.js';
import { modulosNecesarios, nombreArchivoDin, numerarCds, uuiiDin } from '../../din/calculos.js';
import { HOJA, type BytesPlantilla, type ModeloDin } from '../../din/plantillas.js';
import { rellenarHoja } from '../../din/relleno.js';
import type { CapasMunicipio } from '../../capas/tipos.js';
import type { Din } from '../../din/tipos.js';
import type { Medidor } from '../../pdf/primitivas.js';
import type { PropsPestana } from '../Datos.js';
import type { Renderizar } from '../plano/Plano.js';
import { PrimitivasSvg } from '../Svg.js';
import { DinEditor } from './DinEditor.js';

const PROVINCIA = 'Badajoz';

const resumen = (din: Din): string => {
  const uuii = uuiiDin(din);
  const cds = numerarCds(din).flat().length;
  return `UUIIs: ${String(uuii)} · Módulos de 48: ${String(modulosNecesarios(uuii))} · CDs: ${String(cds)}`;
};

interface Fondo {
  readonly modelo: ModeloDin;
  readonly url: string;
}

/** La plantilla original como imagen, para ver el DIN tal como saldrá (si no se puede, se ve sin ella). */
const useFondo = (modelo: ModeloDin, plantillaDin: BytesPlantilla, renderizar: Renderizar): string | null => {
  const [fondo, setFondo] = useState<Fondo | null>(null);
  useEffect(() => {
    let vivo = true;
    plantillaDin(modelo)
      .then(renderizar)
      .then(
        ({ url }) => {
          if (vivo) setFondo({ modelo, url });
        },
        () => undefined,
      );
    return (): void => {
      vivo = false;
    };
  }, [modelo, plantillaDin, renderizar]);
  return fondo?.modelo === modelo ? fondo.url : null;
};

interface PropsVista {
  readonly din: Din;
  readonly medidor: Medidor;
  readonly fondo: string | null;
}

const Vista = ({ din, medidor, fondo }: PropsVista): JSX.Element => (
  <svg class="vista-din" viewBox={`0 0 ${String(HOJA.ancho)} ${String(HOJA.alto)}`} role="img" aria-label="Vista previa del DIN">
    <rect x={0} y={0} width={HOJA.ancho} height={HOJA.alto} fill="white" />
    {fondo !== null && <image href={fondo} x={0} y={0} width={HOJA.ancho} height={HOJA.alto} />}
    <PrimitivasSvg prims={[...rellenarHoja(din, medidor), ...dibujarAlzado(din, medidor)]} />
  </svg>
);

const VistaPrevia = ({ din, medidor, plantillaDin, renderizar }: Omit<PropsVista, 'fondo'> & Servicios): JSX.Element => (
  <Vista din={din} medidor={medidor} fondo={useFondo(din.modelo, plantillaDin, renderizar)} />
);

interface Servicios {
  readonly renderizar: Renderizar;
  readonly plantillaDin: BytesPlantilla;
}

interface PropsDins extends PropsPestana, Servicios {
  readonly medidor: Medidor;
  readonly capas: readonly CapasMunicipio[];
}

export const Dins = ({ proyecto, enviar, medidor, capas, ...servicios }: PropsDins): JSX.Element => {
  const { dins } = proyecto;
  const [elegido, setElegido] = useState<string | null>(null);
  const actual = dins.find((d) => d.id === elegido) ?? dins.at(-1);
  return (
    <section class="pestana">
      <h2>DIN de los edificios</h2>
      <div class="lista-din">
        {dins.map((d) => (
          <button key={d.id} type="button" aria-pressed={d === actual} onClick={() => { setElegido(d.id); }}>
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
        <>
          <p class="resumen">{resumen(actual)}</p>
          <DinEditor din={actual} enviar={enviar} capas={capas} />
          <VistaPrevia din={actual} medidor={medidor} {...servicios} />
        </>
      )}
    </section>
  );
};
