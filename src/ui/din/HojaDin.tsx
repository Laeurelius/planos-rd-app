/** La hoja del DIN: la plantilla de fondo, lo rellenado y los textos libres, que se tocan y se arrastran. */
import type { JSX } from 'preact';
import { useRef, useState } from 'preact/hooks';
import { datosEnHoja } from '../../din/hoja.js';
import { HOJA } from '../../din/plantillas.js';
import { cajaDeTexto, textoEn, textosAPrimitivas, type TextoDin } from '../../din/textos.js';
import type { Din } from '../../din/tipos.js';
import type { Punto } from '../../dominio/tipos.js';
import type { Medidor } from '../../pdf/primitivas.js';
import { Ampliable } from '../Ampliable.js';
import { aPuntoPdf } from '../plano/capas.js';
import { PrimitivasSvg } from '../Svg.js';
import type { Fondo } from './fondo.js';

export interface PropsHoja {
  readonly din: Din;
  readonly medidor: Medidor;
  /** La plantilla como imagen, con su tamaño en puntos; null mientras se abre. */
  readonly fondo: Fondo | null;
  readonly seleccion: string | null;
  readonly alTocar: (p: Punto) => void;
  readonly alMover: (id: string, pos: Punto) => void;
}

interface Arrastre {
  readonly id: string;
  readonly desde: Punto;
  readonly origen: Punto;
  readonly pos: Punto;
}

type Tamano = Pick<Fondo, 'ancho' | 'alto'>;

const punto = (e: MouseEvent, hoja: Tamano): Punto =>
  aPuntoPdf({ x: e.clientX, y: e.clientY }, (e.currentTarget as SVGSVGElement).getBoundingClientRect(), hoja);

/** Décimas de punto: de sobra para colocar un texto, y sin restos de las cuentas. */
const redondo = (v: number): number => Math.round(v * 10) / 10;

const movido = (a: Arrastre): boolean => a.pos.x !== a.origen.x || a.pos.y !== a.origen.y;

/** Arrastrar un texto lo mueve; al soltarlo se guarda (una sola vez, para deshacerlo de golpe). */
interface UsoArrastre {
  readonly textos: readonly TextoDin[];
  readonly empezar: (e: PointerEvent) => void;
  readonly seguir: (e: PointerEvent) => void;
  readonly acabar: () => void;
  /** Mientras se arrastra un texto, el dedo no desplaza la hoja. */
  readonly frenar: (e: TouchEvent) => void;
}

const useArrastre = ({ din, medidor, alMover }: PropsHoja, hoja: Tamano): UsoArrastre => {
  /** También fuera del estado: los eventos del dedo llegan antes que el repintado. */
  const actual = useRef<Arrastre | null>(null);
  const [arrastre, setArrastre] = useState<Arrastre | null>(null);
  const poner = (a: Arrastre | null): void => {
    actual.current = a;
    setArrastre(a);
  };
  return {
    textos: din.textos.map((t) => (t.id === arrastre?.id ? { ...t, pos: arrastre.pos } : t)),
    empezar: (e): void => {
      const p = punto(e, hoja);
      const t = textoEn(p, din.textos, medidor);
      poner(t === null ? null : { id: t.id, desde: p, origen: t.pos, pos: t.pos });
    },
    seguir: (e): void => {
      const a = actual.current;
      if (a === null) return;
      const p = punto(e, hoja);
      poner({ ...a, pos: { x: redondo(a.origen.x + p.x - a.desde.x), y: redondo(a.origen.y + p.y - a.desde.y) } });
    },
    acabar: (): void => {
      const a = actual.current;
      if (a !== null && movido(a)) alMover(a.id, a.pos);
      poner(null);
    },
    frenar: (e): void => {
      if (actual.current !== null) e.preventDefault();
    },
  };
};

const Seleccion = ({ texto, medidor }: { readonly texto: TextoDin | undefined; readonly medidor: Medidor }): JSX.Element | null => {
  if (texto === undefined) return null;
  const c = cajaDeTexto(texto, medidor);
  return <rect class="seleccion" x={c.x - 3} y={c.y - 3} width={c.ancho + 6} height={c.alto + 6} />;
};

export const HojaDin = (props: PropsHoja): JSX.Element => {
  const { din, medidor, fondo, seleccion, alTocar } = props;
  const hoja: Tamano = fondo ?? HOJA;
  const arrastre = useArrastre(props, hoja);
  return (
    <Ampliable>
      <svg
        class="hoja-din"
        viewBox={`0 0 ${String(hoja.ancho)} ${String(hoja.alto)}`}
        role="img"
        aria-label="Vista previa del DIN"
        onClick={(e) => {
          alTocar(punto(e, hoja));
        }}
        onPointerDown={arrastre.empezar}
        onPointerMove={arrastre.seguir}
        onPointerUp={arrastre.acabar}
        onPointerLeave={arrastre.acabar}
        onPointerCancel={arrastre.acabar}
        onTouchMove={arrastre.frenar}
      >
        <rect x={0} y={0} width={hoja.ancho} height={hoja.alto} fill="white" />
        {fondo !== null && <image href={fondo.url} x={0} y={0} width={hoja.ancho} height={hoja.alto} />}
        <PrimitivasSvg prims={datosEnHoja(din, medidor)} />
        <g class="textos-libres">
          {arrastre.textos.map((t) => {
            const c = cajaDeTexto(t, medidor);
            return <rect key={t.id} class="asa" x={c.x} y={c.y} width={c.ancho} height={c.alto} />;
          })}
          <PrimitivasSvg prims={textosAPrimitivas(arrastre.textos)} />
        </g>
        <Seleccion texto={arrastre.textos.find((t) => t.id === seleccion)} medidor={medidor} />
      </svg>
    </Ampliable>
  );
};
