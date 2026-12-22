/**
 * Aviso de guardado: cada cambio del PON se guarda solo en el móvil, y la cabecera lo dice
 * para que nadie piense que se pierde al cerrar la app.
 */
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';

export type EstadoGuardado = { readonly tipo: 'guardando' } | { readonly tipo: 'guardado' } | { readonly tipo: 'error'; readonly motivo: string };

const motivo = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Guarda `valor` cada vez que cambia y cuenta cómo va el último guardado. */
export const useGuardado = <T,>(valor: T, guardar: (v: T) => Promise<void>): EstadoGuardado => {
  const [estado, setEstado] = useState<EstadoGuardado>({ tipo: 'guardando' });
  useEffect(() => {
    let vigente = true;
    setEstado({ tipo: 'guardando' });
    guardar(valor).then(
      () => { if (vigente) setEstado({ tipo: 'guardado' }); },
      (e: unknown) => { if (vigente) setEstado({ tipo: 'error', motivo: motivo(e) }); },
    );
    return (): void => { vigente = false; };
  }, [valor, guardar]);
  return estado;
};

const texto = (e: EstadoGuardado): string => {
  if (e.tipo === 'error') return `⚠ No se ha podido guardar: ${e.motivo}`;
  return e.tipo === 'guardado' ? '✓ Guardado en este dispositivo' : 'Guardando…';
};

export const AvisoGuardado = ({ estado }: { readonly estado: EstadoGuardado }): JSX.Element => (
  <p role="status" class={`guardado ${estado.tipo}`}>
    {texto(estado)}
  </p>
);
