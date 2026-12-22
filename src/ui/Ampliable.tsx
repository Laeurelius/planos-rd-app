import type { ComponentChildren, JSX } from 'preact';
import { useLayoutEffect, useRef, useState, type Dispatch, type StateUpdater } from 'preact/hooks';
import { empezarPellizco, seguirPellizco, type Ampliacion, type Dedo, type InicioPellizco } from './plano/pellizco.js';

const ZOOM_MAX = 6;
const PASO = 1.5;

/** Lo que amplía la rueda del ratón en cada diente (100 de deltaY); los paneles táctiles mandan pasos más finos. */
const PASO_RUEDA = 1.25;
/** La rueda se trata como un pellizco de dos dedos a los lados del cursor, a esta distancia. */
const SEPARACION = 100;

const dedosEn = (e: WheelEvent, separacion: number): readonly [Dedo, Dedo] => [
  { x: e.clientX - separacion / 2, y: e.clientY },
  { x: e.clientX + separacion / 2, y: e.clientY },
];

interface Pellizco {
  readonly marco: { current: HTMLDivElement | null };
  readonly empezar: (e: TouchEvent) => void;
  readonly seguir: (e: TouchEvent) => void;
  readonly acabar: () => void;
  /** Ctrl y la rueda del ratón (o pellizcar en el panel táctil del portátil). */
  readonly rueda: (e: WheelEvent) => void;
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
  const ampliar = (a: Ampliacion): void => {
    pendiente.current = a;
    setZoom(a.zoom);
  };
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
      ampliar(seguirPellizco(inicio.current, ...p, marcoDe(marco.current), ZOOM_MAX));
    },
    acabar: (): void => {
      inicio.current = null;
    },
    rueda: (e): void => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const m = marcoDe(e.currentTarget as HTMLDivElement);
      const desde = empezarPellizco(...dedosEn(e, SEPARACION), zoom, m);
      ampliar(seguirPellizco(desde, ...dedosEn(e, SEPARACION * PASO_RUEDA ** (-e.deltaY / 100)), m, ZOOM_MAX));
    },
  };
};

/** Hoja que se amplía con los botones pellizcando con dos dedos o con Ctrl y la rueda del ratón (el plano y el DIN). */
export const Ampliable = ({ children }: { readonly children: ComponentChildren }): JSX.Element => {
  const [zoom, setZoom] = useState(1);
  const pellizco = usePellizco(zoom, setZoom);
  return (
    <div class="lienzo">
      <div class="zoom">
        <button
          type="button"
          aria-label="Alejar"
          onClick={() => {
            setZoom((z) => Math.max(1, z / PASO));
          }}
        >
          −
        </button>
        <span>{`${String(Math.round(zoom * 100))} %`}</span>
        <button
          type="button"
          aria-label="Acercar"
          onClick={() => {
            setZoom((z) => Math.min(ZOOM_MAX, z * PASO));
          }}
        >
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
        onWheel={pellizco.rueda}
      >
        <div class="hoja-plano" style={{ width: `${String(zoom * 100)}%` }}>
          {children}
        </div>
      </div>
    </div>
  );
};
