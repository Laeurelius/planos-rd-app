import type { JSX } from 'preact';
import { useLayoutEffect, useRef, useState, type StateUpdater, type Dispatch } from 'preact/hooks';
import type { Punto } from '../../dominio/tipos.js';
import { AZUL_RECORRIDO, type Primitiva } from '../../pdf/primitivas.js';
import { colorCss, PrimitivasSvg } from '../Svg.js';
import { aPuntoPdf } from './capas.js';
import { empezarPellizco, seguirPellizco, type Ampliacion, type Dedo, type InicioPellizco } from './pellizco.js';

/** La página del PDF ya convertida en imagen, con su tamaño en puntos. */
export interface ImagenPlano {
  readonly url: string;
  readonly ancho: number;
  readonly alto: number;
  /** Iconos de CTO (turquesa) encontrados en el plano, en puntos de la página. */
  readonly iconos: readonly Punto[];
}

const ZOOM_MAX = 6;
const PASO = 1.5;
/** Temblor del dedo que se ignora al enderezar, en píxeles de pantalla. */
const TEMBLOR_PX = 6;

export type AlTrazar = (puntos: readonly Punto[], tolerancia: number) => void;

interface Props {
  readonly imagen: ImagenPlano;
  readonly prims: readonly Primitiva[];
  readonly alTocar: (p: Punto) => void;
  /** Con la herramienta de recorrido, arrastrar el dedo dibuja en vez de mover el plano. */
  readonly dibujar: boolean;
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
      if (dibujar) poner([punto(e)]);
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

const TrazoEnCurso = ({ puntos }: { readonly puntos: readonly Punto[] | null }): JSX.Element | null =>
  puntos === null ? null : (
    <polyline
      points={puntos.map((p) => `${String(p.x)},${String(p.y)}`).join(' ')}
      fill="none"
      stroke={colorCss(AZUL_RECORRIDO)}
      stroke-width={2.5}
    />
  );

interface Pellizco {
  readonly marco: { current: HTMLDivElement | null };
  readonly empezar: (e: TouchEvent) => void;
  readonly seguir: (e: TouchEvent) => void;
  readonly acabar: () => void;
}

/** Los dos primeros dedos sobre el plano, si hay dos. */
const pareja = (e: TouchEvent): readonly [Dedo, Dedo] | null => {
  const [a, b] = Array.from(e.touches, (t) => ({ x: t.clientX, y: t.clientY }));
  return a === undefined || b === undefined ? null : [a, b];
};

const marcoDe = (el: HTMLDivElement): Ampliacion & { left: number; top: number } => {
  const { left, top } = el.getBoundingClientRect();
  return { left, top, scrollLeft: el.scrollLeft, scrollTop: el.scrollTop, zoom: 1 };
};

/** Dos dedos sobre el plano lo amplían; el desplazamiento se aplica cuando la hoja ya tiene el tamaño nuevo. */
const usePellizco = (zoom: number, setZoom: Dispatch<StateUpdater<number>>): Pellizco => {
  const marco = useRef<HTMLDivElement | null>(null);
  const inicio = useRef<InicioPellizco | null>(null);
  const pendiente = useRef<Ampliacion | null>(null);
  useLayoutEffect(() => {
    const p = pendiente.current;
    if (p === null || marco.current === null) return;
    marco.current.scrollLeft = p.scrollLeft;
    marco.current.scrollTop = p.scrollTop;
  }, [zoom]);
  return {
    marco,
    empezar: (e): void => {
      const p = pareja(e);
      inicio.current = p === null || marco.current === null ? null : empezarPellizco(...p, zoom, marcoDe(marco.current));
    },
    seguir: (e): void => {
      const p = pareja(e);
      if (p === null || inicio.current === null || marco.current === null) return;
      e.preventDefault();
      pendiente.current = seguirPellizco(inicio.current, ...p, marcoDe(marco.current), ZOOM_MAX);
      setZoom(pendiente.current.zoom);
    },
    acabar: (): void => {
      inicio.current = null;
    },
  };
};

export const Lienzo = (props: Props): JSX.Element => {
  const { imagen, prims, alTocar, dibujar } = props;
  const [zoom, setZoom] = useState(1);
  const trazo = useTrazo(props);
  const pellizco = usePellizco(zoom, setZoom);
  const tocar = (e: MouseEvent): void => {
    const svg = e.currentTarget as SVGSVGElement;
    alTocar(aPuntoPdf({ x: e.clientX, y: e.clientY }, svg.getBoundingClientRect(), imagen));
  };
  return (
    <div class="lienzo">
      <div class="zoom">
        <button type="button" aria-label="Alejar" onClick={() => { setZoom((z) => Math.max(1, z / PASO)); }}>
          −
        </button>
        <span>{`${String(Math.round(zoom * 100))} %`}</span>
        <button type="button" aria-label="Acercar" onClick={() => { setZoom((z) => Math.min(ZOOM_MAX, z * PASO)); }}>
          +
        </button>
      </div>
      <div
        class="marco-plano"
        ref={pellizco.marco}
        onTouchStart={pellizco.empezar}
        onTouchMove={pellizco.seguir}
        onTouchEnd={pellizco.acabar}
        onTouchCancel={pellizco.acabar}
      >
        <div class="hoja-plano" style={{ width: `${String(zoom * 100)}%` }}>
          <img src={imagen.url} alt="Plano" />
          <svg
            viewBox={`0 0 ${String(imagen.ancho)} ${String(imagen.alto)}`}
            role="img"
            aria-label="Marcas del plano"
            class={dibujar ? 'dibujando' : ''}
            onClick={tocar}
            onPointerDown={trazo.empezar}
            onPointerMove={trazo.seguir}
            onPointerUp={trazo.acabar}
            onPointerLeave={trazo.acabar}
          >
            <PrimitivasSvg prims={prims} />
            <TrazoEnCurso puntos={trazo.puntos} />
          </svg>
        </div>
      </div>
    </div>
  );
};
