/** Iconos de la barra del plano: cada uno se parece a lo que pinta la herramienta. */
import type { JSX } from 'preact';
import type { Herramienta } from './herramientas.js';

const AZUL = '#0050ff';
const NARANJA = '#ff8000';
const ROJO = '#e60000';

const caja = (relleno: string, borde: string): JSX.Element => (
  <rect x={6} y={6} width={12} height={12} rx={1.5} fill={relleno} stroke={borde} stroke-width={1.5} />
);

const letraVerde = (letra: string): JSX.Element => (
  <>
    <circle cx={12} cy={12} r={9} fill="#26b340" stroke="#00661a" stroke-width={1.5} />
    <text x={12} y={16.5} text-anchor="middle" font-size={13} font-weight="bold" fill="#fff" font-family="Helvetica, Arial, sans-serif">
      {letra}
    </text>
  </>
);

const DIBUJOS: Readonly<Record<Herramienta, JSX.Element>> = {
  etiqueta: (
    <>
      <rect x={3} y={6} width={18} height={12} rx={2} fill="#ffcc33" stroke={ROJO} stroke-width={1.5} />
      <path d="M7 10h10M7 14h6" stroke={ROJO} stroke-width={1.5} />
    </>
  ),
  nota: (
    <>
      <path d="M5 4h11l4 4v12H5z" fill="#ffbf59" stroke="#333" stroke-width={1.5} stroke-linejoin="round" />
      <path d="M8 11h8M8 15h6" stroke="#333" stroke-width={1.5} />
    </>
  ),
  flecha: <path d="M4 20 19 5m0 0h-7m7 0v7" fill="none" stroke="#333" stroke-width={2} stroke-linecap="round" />,
  recorrido: <path d="M3 18h8V7h10" fill="none" stroke={AZUL} stroke-width={3} stroke-linejoin="round" />,
  discontinuo: <path d="M3 18h8V7h10" fill="none" stroke={AZUL} stroke-width={3} stroke-dasharray="3.5 2.5" />,
  embridado: <path d="M3 17 9 9l6 6 6-9" fill="none" stroke={NARANJA} stroke-width={3} stroke-linejoin="round" />,
  noViable: <path d="M6 6l12 12M18 6 6 18" stroke={ROJO} stroke-width={3} stroke-linecap="round" />,
  salidaLateral: letraVerde('D'),
  mallaOcupado: letraVerde('A'),
  mallaVacante: letraVerde('B'),
  cajaFachada: caja(AZUL, '#002680'),
  cajaEmpalme: caja(NARANJA, '#994d00'),
  cajaArqueta: caja('#ff73bf', '#991a66'),
  mover: (
    <path
      d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3m-3 3 3 3M21 12l-3-3m3 3-3 3"
      fill="none"
      stroke="#333"
      stroke-width={1.8}
      stroke-linecap="round"
    />
  ),
  borrar: (
    <path
      d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6"
      fill="none"
      stroke={ROJO}
      stroke-width={1.8}
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  ),
};

export const Icono = ({ herramienta }: { readonly herramienta: Herramienta }): JSX.Element => (
  <svg class="icono" viewBox="0 0 24 24" aria-hidden="true">
    {DIBUJOS[herramienta]}
  </svg>
);
