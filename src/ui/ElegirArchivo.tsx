import type { JSX } from 'preact';

interface Props {
  readonly texto: string;
  /** Tipos que se dejan elegir; sin él, cualquiera. */
  readonly aceptar?: string;
  readonly alElegir: (archivo: File) => void;
}

/** Botón que abre el selector de archivos del móvil. */
export const ElegirArchivo = ({ texto, aceptar, alElegir }: Props): JSX.Element => (
  <label class="boton">
    {texto}
    <input
      type="file"
      accept={aceptar}
      aria-label={texto}
      onChange={(e) => {
        const archivo = e.currentTarget.files?.[0];
        if (archivo) alElegir(archivo);
      }}
    />
  </label>
);
