import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { nuevoId } from '../../app/id.js';
import { ERROR_PLANTILLA } from '../../asbuilt/generar.js';
import { detectarPlantilla } from '../../asbuilt/plantilla.js';
import type { CapasMunicipio } from '../../capas/tipos.js';
import type { Medidor } from '../../pdf/primitivas.js';
import { Avisos } from '../campos.js';
import { ElegirArchivo } from '../ElegirArchivo.js';
import type { PropsPestana } from '../Datos.js';
import { textoCapas, useEtiquetasAuto } from './auto.js';
import { Barra } from './Barra.js';
import { capasPlano } from './capas.js';
import { ESTADO_INICIAL, terminarTrazo, tocar, tramoSinEtiqueta, trazar, trazoDe, type Resultado } from './herramientas.js';
import { Lienzo, type ImagenPlano } from './Lienzo.js';

export type Renderizar = (bytes: Uint8Array) => Promise<ImagenPlano>;

export interface PropsPlano extends PropsPestana {
  readonly bytes: Uint8Array | null;
  readonly medidor: Medidor;
  readonly renderizar: Renderizar;
  readonly alCargarPlano: (bytes: Uint8Array, nombre: string) => void;
  /** Capas de QField de todos los municipios cargados (para situar solas las etiquetas). */
  readonly capas: readonly CapasMunicipio[];
}

export const ERROR_ABRIR = 'No se pudo abrir el PDF del plano';

interface Imagen {
  readonly imagen: ImagenPlano | null;
  readonly error: string;
}

const useImagen = (bytes: Uint8Array | null, renderizar: Renderizar): Imagen => {
  const [estado, setEstado] = useState<Imagen>({ imagen: null, error: '' });
  useEffect(() => {
    let vivo = true;
    const poner = (nuevo: Imagen): void => {
      if (vivo) setEstado(nuevo);
    };
    if (bytes !== null) {
      renderizar(bytes).then(
        (imagen): void => {
          poner({ imagen, error: '' });
        },
        (): void => {
          poner({ imagen: null, error: ERROR_ABRIR });
        },
      );
    }
    return (): void => {
      vivo = false;
    };
  }, [bytes, renderizar]);
  return estado;
};

const CargarPlano = ({ texto, alCargar }: { readonly texto: string; readonly alCargar: PropsPlano['alCargarPlano'] }): JSX.Element => (
  <ElegirArchivo
    texto={texto}
    aceptar="application/pdf,.pdf"
    alElegir={(archivo) => {
      void archivo.arrayBuffer().then((b) => {
        alCargar(new Uint8Array(b), archivo.name);
      });
    }}
  />
);

const Edicion = ({ proyecto, enviar, medidor, imagen, capas: todas }: PropsPlano & { readonly imagen: ImagenPlano }): JSX.Element => {
  const [estado, setEstado] = useState(() => ({
    ...ESTADO_INICIAL,
    tramoId: tramoSinEtiqueta(proyecto.tramos, proyecto.marcas),
  }));
  const plantilla = detectarPlantilla(imagen.ancho, imagen.alto);
  const aplicar = (r: Resultado): void => {
    setEstado(r.estado);
    r.acciones.forEach((a) => {
      enviar(a);
    });
  };
  const ctx = { marcas: proyecto.marcas, tramos: proyecto.tramos, medidor, nuevoId };
  const capas = useEtiquetasAuto({ proyecto, enviar, medidor, imagen, capas: todas });
  return (
    <>
      <Avisos lista={plantilla === null ? [ERROR_PLANTILLA] : []} />
      <p class={capas.tipo === 'encajado' ? 'pista ok' : 'pista'}>{textoCapas(capas)}</p>
      <Barra
        estado={estado}
        cambiar={setEstado}
        tramos={proyecto.tramos}
        marcas={proyecto.marcas}
        terminar={() => {
          aplicar(terminarTrazo(estado, nuevoId));
        }}
      />
      <Lienzo
        imagen={imagen}
        prims={capasPlano(proyecto, estado, medidor, plantilla)}
        alTocar={(p) => {
          aplicar(tocar(estado, p, ctx));
        }}
        dibujar={trazoDe(estado.herramienta)}
        alTrazar={(puntos, tolerancia) => {
          aplicar(trazar(estado, puntos, tolerancia, ctx));
        }}
      />
    </>
  );
};

const Cabecera = ({ nombre, alCargar }: { readonly nombre: string; readonly alCargar: PropsPlano['alCargarPlano'] }): JSX.Element =>
  nombre === '' ? (
    <>
      <p>Carga el plano vacío que te pasa el encargado (PDF).</p>
      <CargarPlano texto="Cargar plano vacío" alCargar={alCargar} />
    </>
  ) : (
    <>
      <p class="pista">{nombre}</p>
      <CargarPlano texto="Cambiar plano" alCargar={alCargar} />
    </>
  );

export const Plano = (props: PropsPlano): JSX.Element => {
  const { imagen, error } = useImagen(props.bytes, props.renderizar);
  return (
    <section class="pestana">
      <h2>Plano</h2>
      <Cabecera nombre={props.proyecto.plano?.nombre ?? ''} alCargar={props.alCargarPlano} />
      <Avisos lista={error === '' ? [] : [error]} />
      {imagen !== null && <Edicion {...props} imagen={imagen} />}
    </section>
  );
};
