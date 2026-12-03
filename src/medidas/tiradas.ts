import { pares } from '../dominio/listas.js';
import type { Lectura, LecturaMalla, Pieza } from './lineas.js';

/** Un tendido de cable de punta a punta, con sus metros repartidos según los puntos de paso. */
export interface Tirada {
  readonly origen: string;
  readonly destino: string;
  readonly lecturas: readonly Lectura[];
  readonly can: number;
  readonly fach: number;
  readonly int: number;
  readonly bobina: string | null;
  readonly mallas: readonly LecturaMalla[];
}

/** Metros de malla de la tirada: solo los de sus lecturas de malla (no tienen por qué ser los del canalizado). */
export const metrosMalla = (t: Tirada): number => t.mallas.reduce((suma, m) => suma + Math.abs(m.desde - m.hasta), 0);

export interface Bobina {
  readonly bobina: string | null;
  readonly metros: number;
}

export interface Agrupado {
  readonly tiradas: readonly Tirada[];
  readonly bobinas: readonly Bobina[];
  readonly avisos: readonly string[];
}

type Tipo = 'can' | 'fach' | 'int';

/** Del ict hacia dentro es interior; del tsf hacia la punta, canalizado; hasta el tsf, fachada. */
const tipoEntre = (a: Lectura, b: Lectura): Tipo => {
  if (a.paso === 'ict') return 'int';
  if (a.paso === 'tsf') return 'can';
  return b.paso === 'tsf' ? 'fach' : 'can';
};

const repartir = (lecturas: readonly Lectura[]): Record<Tipo, number> =>
  pares(lecturas).reduce<Record<Tipo, number>>(
    (suma, [a, b]) => {
      const tipo = tipoEntre(a, b);
      return { ...suma, [tipo]: suma[tipo] + Math.abs(a.metraje - b.metraje) };
    },
    { can: 0, fach: 0, int: 0 },
  );

/** Tirada empezada en una punta y aún sin la punta final. */
interface Abierta {
  readonly origen: string;
  readonly lecturas: readonly Lectura[];
}

interface Estado {
  readonly tiradas: readonly Tirada[];
  readonly avisos: readonly string[];
  readonly abierta: Abierta | null;
  readonly bobina: string | null;
  readonly sueltas: readonly LecturaMalla[];
  readonly final: number | null;
}

const INICIAL: Estado = { tiradas: [], avisos: [], abierta: null, bobina: null, sueltas: [], final: null };

const avisar = (e: Estado, aviso: string): Estado => ({ ...e, avisos: [...e.avisos, aviso] });

const cerrar = (e: Estado, { origen, lecturas }: Abierta, fin: Lectura, destino: string): Estado => {
  const tirada: Tirada = {
    origen,
    destino,
    lecturas,
    ...repartir(lecturas),
    bobina: e.bobina,
    mallas: e.sueltas,
  };
  return { ...e, tiradas: [...e.tiradas, tirada], abierta: null, sueltas: [], final: fin.metraje };
};

const salto = (e: Estado, l: Lectura): boolean => e.final !== null && l.bobina === null && e.final !== l.metraje;

const empezar = (e: Estado, l: Lectura): Estado => {
  if (l.punta === null) return avisar(e, `La lectura ${String(l.metraje)} no tiene una punta de inicio`);
  const abierta = { ...e, abierta: { origen: l.punta, lecturas: [l] } };
  return salto(e, l)
    ? avisar(abierta, `Salto de metraje: la anterior acabó en ${String(e.final)} y esta empieza en ${String(l.metraje)}`)
    : abierta;
};

const seguir = (e: Estado, abierta: Abierta, l: Lectura): Estado => {
  const siguiente = { ...abierta, lecturas: [...abierta.lecturas, l] };
  return l.punta === null ? { ...e, abierta: siguiente } : cerrar(e, siguiente, l, l.punta);
};

const leer = (anterior: Estado, l: Lectura): Estado => {
  const e = { ...anterior, bobina: l.bobina ?? anterior.bobina };
  return e.abierta === null ? empezar(e, l) : seguir(e, e.abierta, l);
};

const conMalla = (e: Estado, m: LecturaMalla): Estado => {
  const ultima = e.tiradas.at(-1);
  if (ultima === undefined) return { ...e, sueltas: [...e.sueltas, m] };
  return { ...e, tiradas: [...e.tiradas.slice(0, -1), { ...ultima, mallas: [...ultima.mallas, m] }] };
};

const paso = (e: Estado, p: Pieza): Estado => {
  if (p.tipo === 'lectura') return leer(e, p);
  return p.tipo === 'malla' ? conMalla(e, p) : e;
};

const pendientes = (e: Estado): readonly string[] => [
  ...e.avisos,
  ...e.sueltas.map((m) => `La malla ${String(m.desde)}-${String(m.hasta)} no tiene tirada de cable`),
  ...(e.abierta === null ? [] : [`Falta la punta final de la tirada que empieza en ${e.abierta.origen}`]),
];

const metros = (t: Tirada): number => t.can + t.fach + t.int;

const porBobina = (tiradas: readonly Tirada[]): Bobina[] =>
  tiradas.reduce<Bobina[]>((suma, t) => {
    const hay = suma.find((b) => b.bobina === t.bobina);
    if (hay === undefined) return [...suma, { bobina: t.bobina, metros: metros(t) }];
    return suma.map((b) => (b === hay ? { ...b, metros: b.metros + metros(t) } : b));
  }, []);

/** Junta las lecturas en tiradas de punta a punta, en el orden en que se escribieron. */
export const agrupar = (lista: readonly Pieza[]): Agrupado => {
  const e = lista.reduce(paso, INICIAL);
  return { tiradas: e.tiradas, bobinas: porBobina(e.tiradas), avisos: pendientes(e) };
};
