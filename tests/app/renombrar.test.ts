import { describe, expect, it } from 'vitest';
import { aplicar } from '../../src/app/acciones.js';
import { dinNuevo, proyectoNuevo, type Proyecto } from '../../src/app/proyecto.js';
import { esPendiente, pendientesDeNumero } from '../../src/app/renombrar.js';
import { tramo } from '../dominio/fabricas.js';

const conNuevas = (): Proyecto => {
  const p = proyectoNuevo('p1', new Date('2026-10-01T10:00:00'));
  return {
    ...p,
    ctos: [
      { codigo: 'NUEVA 1', uuii: 4, instalada: true },
      { codigo: '115329', uuii: 8, instalada: true },
    ],
    tramos: [tramo({ id: 't1', origen: 'NUEVA 1', destino: '115329' }), tramo({ id: 't2', origen: 'NUEVA 10', destino: 'NUEVA 2' })],
    dins: [{ ...dinNuevo(p.ficha, { pon: '', provincia: 'Badajoz', plantilla: null }), cto: 'nueva 1' }],
    medidas: [{ id: 'm1', hora: 1, texto: '24598 punta en nueva 1-24512tsf\n24432 punta en Nueva1\n100 punta en nueva 10' }],
  };
};

describe('cajas nuevas pendientes de número', () => {
  it('reconoce las cajas "nueva" sin número de CTO todavía', () => {
    expect(['NUEVA 1', 'nueva2', 'Nueva', '115329', 'RENUEVA 1'].map(esPendiente)).toEqual([true, true, true, false, false]);
  });

  it('lista las pendientes del PON una sola vez, de Datos y de los tramos', () => {
    expect(pendientesDeNumero(conNuevas())).toEqual(['NUEVA 1', 'NUEVA 10', 'NUEVA 2']);
  });

  it('al ponerle su número lo cambia en Datos, tramos, DIN y en el chat de medidas', () => {
    const p = aplicar(conNuevas(), { tipo: 'renombrarCto', de: 'NUEVA 1', a: ' 115999 ' });
    expect(p.ctos.map((c) => c.codigo)).toEqual(['115999', '115329']);
    expect(p.tramos.map((t) => [t.origen, t.destino])).toEqual([
      ['115999', '115329'],
      ['NUEVA 10', 'NUEVA 2'],
    ]);
    expect(p.dins[0]?.cto).toBe('115999');
    expect(p.medidas[0]?.texto).toBe('24598 punta en 115999-24512tsf\n24432 punta en 115999\n100 punta en nueva 10');
    expect(pendientesDeNumero(p)).toEqual(['NUEVA 10', 'NUEVA 2']);
  });

  it('sin número nuevo no cambia nada', () => {
    const p = conNuevas();
    expect(aplicar(p, { tipo: 'renombrarCto', de: 'NUEVA 1', a: '  ' })).toEqual(p);
  });
});
