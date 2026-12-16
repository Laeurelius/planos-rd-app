import type { JSX } from 'preact';
import { trazos, type Color, type Primitiva } from '../pdf/primitivas.js';

export const colorCss = (c: Color | null): string => (c === null ? 'none' : `rgb(${c.map((v) => String(Math.round(v * 255))).join(' ')})`);

type Pintor<T extends Primitiva['tipo']> = (p: Extract<Primitiva, { tipo: T }>, clave: number) => JSX.Element;

const PINTORES: { readonly [T in Primitiva['tipo']]: Pintor<T> } = {
  texto: (p, clave) => (
    <text
      key={clave}
      x={p.x}
      y={p.y}
      font-size={p.tam}
      font-family="Helvetica, Arial, sans-serif"
      font-weight={p.negrita ? 'bold' : 'normal'}
      fill={colorCss(p.color)}
    >
      {p.texto}
    </text>
  ),
  linea: (p, clave) => (
    <line
      key={clave}
      x1={p.x1}
      y1={p.y1}
      x2={p.x2}
      y2={p.y2}
      stroke={colorCss(p.color)}
      stroke-width={p.grosor}
      {...(p.discontinua ? { 'stroke-dasharray': trazos(p.grosor).join(' ') } : {})}
    />
  ),
  circulo: (p, clave) => (
    <circle key={clave} cx={p.x} cy={p.y} r={p.radio} fill={colorCss(p.relleno)} stroke={colorCss(p.borde)} stroke-width={p.grosor} />
  ),
  rect: (p, clave) => (
    <rect key={clave} x={p.x} y={p.y} width={p.ancho} height={p.alto} fill={colorCss(p.relleno)} stroke={colorCss(p.borde)} stroke-width={p.grosor} />
  ),
};

/** Las mismas primitivas que van al PDF, pintadas en pantalla (coordenadas en puntos del PDF). */
export const PrimitivasSvg = ({ prims }: { readonly prims: readonly Primitiva[] }): JSX.Element => (
  <g>{prims.map((p, i) => (PINTORES[p.tipo] as Pintor<typeof p.tipo>)(p, i))}</g>
);
