import type { JSX } from 'preact';

/** Trazos de 24×24: iconos de línea de un solo color (toman el color del texto). */
export const ICONOS = {
  datos: ['M9 4h6v3H9z', 'M7 5H5v16h14V5h-2', 'M8 11h8', 'M8 15h5'],
  medidas: ['M4 4h16v12H10l-5 4v-4H4z', 'M8 8h8', 'M8 12h5'],
  tramos: ['M3 15l12-12 6 6-12 12z', 'M7 11l2 2', 'M10 8l2 2', 'M13 5l2 2'],
  plano: ['M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z', 'M9 3v15', 'M15 6v15'],
  din: ['M5 21V3h10v18', 'M15 9h4v12', 'M3 21h18', 'M8 7h4', 'M8 11h4', 'M8 15h4'],
  entregar: ['M12 15V3', 'M7 8l5-5 5 5', 'M4 14v6h16v-6'],
} as const;

export type NombreIcono = keyof typeof ICONOS;

export const Icono = ({ nombre }: { readonly nombre: NombreIcono }): JSX.Element => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    {ICONOS[nombre].map((d) => (
      <path key={d} d={d} />
    ))}
  </svg>
);
