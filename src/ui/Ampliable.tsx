import type { ComponentChildren, JSX } from 'preact';
import { useLayoutEffect, useRef, useState, type Dispatch, type StateUpdater } from 'preact/hooks';
import { empezarPellizco, seguirPellizco, type Ampliacion, type Dedo, type InicioPellizco } from './plano/pellizco.js';

const ZOOM_MAX = 6;
const PASO = 1.5;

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

/** Hoja que se amplía con los botones o pellizcando con dos dedos (el plano y el DIN). */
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
      >
        <div class="hoja-plano" style={{ width: `${String(zoom * 100)}%` }}>
          {children}
        </div>
      </div>
    </div>
  );
};
