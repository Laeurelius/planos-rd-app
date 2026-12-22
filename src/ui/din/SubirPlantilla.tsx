/** Con qué hoja se hace el DIN: la plantilla de DIGI que trae la app o el PDF vacío que pasa el encargado. */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Accion } from '../../app/acciones.js';
import { nuevoId } from '../../app/id.js';
import { errorPlantilla } from '../../din/generar.js';
import type { Din, PlantillaPropia } from '../../din/tipos.js';
import { Avisos, Casilla } from '../campos.js';
import { ElegirArchivo } from '../ElegirArchivo.js';

export type GuardarPlantilla = (id: string, bytes: Uint8Array) => Promise<void>;

interface Props {
  readonly din: Din;
  readonly enviar: (accion: Accion) => void;
  readonly guardar: GuardarPlantilla;
}

type Poner = (plantilla: PlantillaPropia | null) => void;

const Subida = ({ plantilla, poner }: { readonly plantilla: PlantillaPropia; readonly poner: Poner }): JSX.Element => (
  <>
    <Casilla
      etiqueta="Escribir encima los datos del edificio"
      valor={plantilla.relleno}
      alCambiar={(relleno) => {
        poner({ ...plantilla, relleno });
      }}
    />
    <button
      type="button"
      onClick={() => {
        poner(null);
      }}
    >
      Usar la de la app
    </button>
  </>
);

/** Comprueba y guarda el PDF; devuelve su referencia, o falla con lo que hay que decir. */
const preparar = async (archivo: File, guardar: GuardarPlantilla): Promise<PlantillaPropia> => {
  const bytes = new Uint8Array(await archivo.arrayBuffer());
  const error = await errorPlantilla(bytes);
  if (error !== '') throw new Error(error);
  const id = nuevoId();
  await guardar(id, bytes).catch((e: unknown) => {
    throw new Error(`No se ha podido guardar la plantilla: ${(e as Error).message}`);
  });
  return { id, nombre: archivo.name, relleno: false };
};

const nombreDe = (din: Din): string => din.plantilla?.nombre ?? `la de DIGI que trae la app (${String(din.modelo)} verticales)`;

export const SubirPlantilla = ({ din, enviar, guardar }: Props): JSX.Element => {
  const { plantilla } = din;
  const [error, setError] = useState('');
  const poner: Poner = (nueva) => {
    setError('');
    enviar({ tipo: 'din', id: din.id, cambios: { plantilla: nueva } });
  };
  return (
    <section class="plantilla-din" aria-label="Plantilla del DIN">
      <p>
        <span class="pista">Plantilla: </span>
        <strong>{nombreDe(din)}</strong>
      </p>
      <ElegirArchivo
        texto={plantilla === null ? 'Subir plantilla vacía (PDF)' : 'Cambiar plantilla (PDF)'}
        aceptar="application/pdf,.pdf"
        alElegir={(archivo) => {
          preparar(archivo, guardar).then(poner, (e: unknown) => {
            setError((e as Error).message);
          });
        }}
      />
      {plantilla !== null && <Subida plantilla={plantilla} poner={poner} />}
      <Avisos lista={error === '' ? [] : [error]} />
    </section>
  );
};
