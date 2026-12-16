import type { JSX } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { Punto } from '../../dominio/tipos.js';
import { AZUL_RECORRIDO, type Primitiva } from '../../pdf/primitivas.js';
import { colorCss, PrimitivasSvg } from '../Svg.js';
import { aPuntoPdf } from './capas.js';
import { Ampliable } from '../Ampliable.js';

/** La página del PDF ya convertida en imagen, con su tamaño en puntos. */
export interface ImagenPlano {
  readonly url: string;
  readonly ancho: number;
  readonly alto: number;
  /** Iconos de CTO (turquesa) encontrados en el plano, en puntos de la página. */
  readonly iconos: readonly Punto[];
}

/** Temblor del dedo que se ignora al enderezar, en píxeles de pantalla. */
const TEMBLOR_PX = 6;

export type AlTrazar = (puntos: readonly Punto[], tolerancia: number) => void;

interface Props {
  readonly imagen: ImagenPlano;
  readonly prims: readonly Primitiva[];
  readonly alTocar: (p: Punto) => void;
  /** Con las herramientas de línea, arrastrar el dedo dibuja (continua o discontinua) en vez de mover el plano. */
  readonly dibujar: 'continuo' | 'discontinuo' | null;
  readonly alTrazar: AlTrazar;
}

interface Trazo {
  readonly puntos: readonly Punto[] | null;
  readonly empezar: (e: PointerEvent) => void;
  readonly seguir: (e: PointerEvent) => void;
  readonly acabar: (e: PointerEvent) => void;
}

const useTrazo = ({ imagen, dibujar, alTrazar }: Props): Trazo => {
  /** Lo dibujado se guarda también fuera del estado: los eventos del dedo llegan más rápido que el repintado. */
  const actual = useRef<readonly Punto[] | null>(null);
  const [puntos, setPuntos] = useState<readonly Punto[] | null>(null);
  const poner = (nuevos: readonly Punto[] | null): void => {
    actual.current = nuevos;
    setPuntos(nuevos);
  };
  const caja = (e: PointerEvent): DOMRect => (e.currentTarget as SVGSVGElement).getBoundingClientRect();
  const punto = (e: PointerEvent): Punto => aPuntoPdf({ x: e.clientX, y: e.clientY }, caja(e), imagen);
  return {
    puntos,
    empezar: (e): void => {
      if (dibujar !== null) poner([punto(e)]);
    },
    seguir: (e): void => {
      if (actual.current !== null) poner([...actual.current, punto(e)]);
    },
    acabar: (e): void => {
      const hechos = actual.current;
      if (hechos === null) return;
      poner(null);
      alTrazar(hechos, (TEMBLOR_PX * imagen.ancho) / caja(e).width);
    },
  };
};

interface PropsTrazo {
  readonly puntos: readonly Punto[] | null;
  readonly discontinuo: boolean;
}

const TrazoEnCurso = ({ puntos, discontinuo }: PropsTrazo): JSX.Element | null =>
  puntos === null ? null : (
    <polyline
      {...(discontinuo ? { 'stroke-dasharray': '6 4' } : {})}
      points={puntos.map((p) => `${String(p.x)},${String(p.y)}`).join(' ')}
      fill="none"
      stroke={colorCss(AZUL_RECORRIDO)}
      stroke-width={2.5}
    />
  );

export const Lienzo = (props: Props): JSX.Element => {
  const { imagen, prims, alTocar, dibujar } = props;
  const trazo = useTrazo(props);
  const tocar = (e: MouseEvent): void => {
    const svg = e.currentTarget as SVGSVGElement;
    alTocar(aPuntoPdf({ x: e.clientX, y: e.clientY }, svg.getBoundingClientRect(), imagen));
  };
  return (
    <Ampliable>
      <img src={imagen.url} alt="Plano" />
      <svg
        viewBox={`0 0 ${String(imagen.ancho)} ${String(imagen.alto)}`}
        role="img"
        aria-label="Marcas del plano"
        class={dibujar === null ? '' : 'dibujando'}
        onClick={tocar}
        onPointerDown={trazo.empezar}
        onPointerMove={trazo.seguir}
        onPointerUp={trazo.acabar}
        onPointerLeave={trazo.acabar}
      >
        <PrimitivasSvg prims={prims} />
        <TrazoEnCurso puntos={trazo.puntos} discontinuo={dibujar === 'discontinuo'} />
      </svg>
    </Ampliable>
  );
};
