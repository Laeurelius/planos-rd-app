/** La hoja del DIN: la plantilla de fondo, lo rellenado y los textos libres, que se tocan y se arrastran. */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { dibujarAlzado } from '../../din/alzado.js';
import { HOJA } from '../../din/plantillas.js';
import { rellenarHoja } from '../../din/relleno.js';
import { cajaDeTexto, textoEn, textosAPrimitivas, type TextoDin } from '../../din/textos.js';
import type { Din } from '../../din/tipos.js';
import type { Punto } from '../../dominio/tipos.js';
import type { Medidor } from '../../pdf/primitivas.js';
import { Ampliable } from '../Ampliable.js';
import { aPuntoPdf } from '../plano/capas.js';
import { PrimitivasSvg } from '../Svg.js';

export interface PropsHoja {
  readonly din: Din;
  readonly medidor: Medidor;
  readonly fondo: string | null;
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

const punto = (e: MouseEvent): Punto => aPuntoPdf({ x: e.clientX, y: e.clientY }, (e.currentTarget as SVGSVGElement).getBoundingClientRect(), HOJA);

/** Décimas de punto: de sobra para colocar un texto, y sin restos de las cuentas. */
const redondo = (v: number): number => Math.round(v * 10) / 10;

const movido = (a: Arrastre): boolean => a.pos.x !== a.origen.x || a.pos.y !== a.origen.y;

/** Arrastrar un texto lo mueve; al soltarlo se guarda (una sola vez, para deshacerlo de golpe). */
interface UsoArrastre {
  readonly textos: readonly TextoDin[];
  readonly empezar: (e: PointerEvent) => void;
  readonly seguir: (e: PointerEvent) => void;
  readonly acabar: () => void;
}

const useArrastre = ({ din, medidor, alMover }: PropsHoja): UsoArrastre => {
  const [arrastre, setArrastre] = useState<Arrastre | null>(null);
  const acabar = (): void => {
    if (arrastre !== null && movido(arrastre)) alMover(arrastre.id, arrastre.pos);
    setArrastre(null);
  };
  return {
    textos: din.textos.map((t) => (t.id === arrastre?.id ? { ...t, pos: arrastre.pos } : t)),
    empezar: (e: PointerEvent): void => {
      const p = punto(e);
      const t = textoEn(p, din.textos, medidor);
      setArrastre(t === null ? null : { id: t.id, desde: p, origen: t.pos, pos: t.pos });
    },
    seguir: (e: PointerEvent): void => {
      if (arrastre === null) return;
      const p = punto(e);
      setArrastre({
        ...arrastre,
        pos: { x: redondo(arrastre.origen.x + p.x - arrastre.desde.x), y: redondo(arrastre.origen.y + p.y - arrastre.desde.y) },
      });
    },
    acabar,
  };
};

const Seleccion = ({ texto, medidor }: { readonly texto: TextoDin | undefined; readonly medidor: Medidor }): JSX.Element | null => {
  if (texto === undefined) return null;
  const c = cajaDeTexto(texto, medidor);
  return <rect class="seleccion" x={c.x - 3} y={c.y - 3} width={c.ancho + 6} height={c.alto + 6} />;
};

export const HojaDin = (props: PropsHoja): JSX.Element => {
  const { din, medidor, fondo, seleccion, alTocar } = props;
  const arrastre = useArrastre(props);
  return (
    <Ampliable>
      <svg
        class="hoja-din"
        viewBox={`0 0 ${String(HOJA.ancho)} ${String(HOJA.alto)}`}
        role="img"
        aria-label="Vista previa del DIN"
        onClick={(e) => {
          alTocar(punto(e));
        }}
        onPointerDown={arrastre.empezar}
        onPointerMove={arrastre.seguir}
        onPointerUp={arrastre.acabar}
        onPointerLeave={arrastre.acabar}
      >
        <rect x={0} y={0} width={HOJA.ancho} height={HOJA.alto} fill="white" />
        {fondo !== null && <image href={fondo} x={0} y={0} width={HOJA.ancho} height={HOJA.alto} />}
        <PrimitivasSvg prims={[...rellenarHoja(din, medidor), ...dibujarAlzado(din, medidor)]} />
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
