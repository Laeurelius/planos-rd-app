import { useEffect, useState } from 'preact/hooks';
import type { PlantillaDeDin } from '../../din/plantillas.js';
import type { Din } from '../../din/tipos.js';
import type { ImagenPlano } from '../plano/Lienzo.js';
import type { Renderizar } from '../plano/Plano.js';

export type Fondo = Pick<ImagenPlano, 'url' | 'ancho' | 'alto'>;

export const ERROR_FONDO = 'No se ha podido enseñar la plantilla: vuelve a subirla o usa la de la app';

interface Estado {
  /** De qué plantilla es: al cambiarla no se enseña la anterior mientras se abre la nueva. */
  readonly clave: string;
  readonly imagen: Fondo | null;
  readonly error: string;
}

const claveDe = (din: Din): string => din.plantilla?.id ?? `app-${String(din.modelo)}`;

/** La plantilla del DIN como imagen, para verlo tal como saldrá. */
export const useFondo = (din: Din, plantillaDin: PlantillaDeDin, renderizar: Renderizar): Omit<Estado, 'clave'> => {
  const clave = claveDe(din);
  const [estado, setEstado] = useState<Estado>({ clave, imagen: null, error: '' });
  useEffect(() => {
    let vivo = true;
    const poner = (imagen: Fondo | null, error: string): void => {
      if (vivo) setEstado({ clave, imagen, error });
    };
    plantillaDin(din)
      .then(renderizar)
      .then(
        (imagen) => {
          poner(imagen, '');
        },
        () => {
          poner(null, ERROR_FONDO);
        },
      );
    return (): void => {
      vivo = false;
    };
  }, [clave, plantillaDin, renderizar]);
  return estado.clave === clave ? estado : { imagen: null, error: '' };
};
