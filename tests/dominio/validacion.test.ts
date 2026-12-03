import { describe, expect, it } from 'vitest';
import { avisosCodigo, avisosObra, avisosTramo } from '../../src/dominio/validacion.js';
import { cto, tramo } from './fabricas.js';

describe('avisosCodigo', () => {
  it.each(['115033', '114469A', '114803B', '01E2289', '02E5537'])('acepta %s', (codigo) => {
    expect(avisosCodigo(codigo)).toEqual([]);
  });

  it('recuerda que las cajas "nueva" esperan su número del coordinador', () => {
    expect(avisosCodigo('NUEVA 2')).toEqual(['"NUEVA 2" está pendiente de número: pónselo en Datos cuando lo dé el coordinador']);
  });

  it('avisa de una O en lugar de un cero', () => {
    expect(avisosCodigo('O2E2283')).toEqual(['"O2E2283" lleva la letra O; ¿querías poner un cero?']);
  });

  it.each(['01E504', '155433x', '1150333', ''])('avisa de un formato raro en "%s"', (codigo) => {
    expect(avisosCodigo(codigo)).toEqual([`"${codigo}" no parece un código de CTO (115033) ni de cámara (01E2289)`]);
  });
});

describe('avisosTramo', () => {
  it('no avisa de un tramo correcto', () => {
    expect(avisosTramo(tramo({ can: 81, fach: 9, malla: { metros: 19, codigo: 'X' } }))).toEqual([]);
  });

  it('avisa si no tiene metros', () => {
    expect(avisosTramo(tramo())).toEqual(['No tiene metros']);
  });

  it('avisa si la malla supera el canalizado', () => {
    expect(avisosTramo(tramo({ can: 10, malla: { metros: 12, codigo: 'B' } }))).toEqual([
      'La malla (12 m) no puede superar el canalizado (10 m)',
    ]);
  });

  it('avisa si está embridado sin metros de fachada', () => {
    expect(avisosTramo(tramo({ can: 10, embridado: true }))).toEqual(['Marcado como embridado pero no tiene fachada']);
  });

  it('avisa si origen y destino son iguales', () => {
    expect(avisosTramo(tramo({ can: 5, destino: '115033' }))).toEqual(['El origen y el destino son el mismo']);
  });

  it('incluye los avisos de los códigos', () => {
    expect(avisosTramo(tramo({ can: 5, origen: 'O2E2283' }))).toHaveLength(1);
  });
});

describe('avisosObra', () => {
  it('numera los avisos de cada tramo', () => {
    expect(avisosObra([tramo({ can: 5 }), tramo()], [])).toEqual(['T2: No tiene metros']);
  });

  it('avisa si hay más de 10 tramos (no caben en la tabla)', () => {
    const tramos = Array.from({ length: 11 }, () => tramo({ can: 5 }));
    expect(avisosObra(tramos, [])).toEqual(['Hay 11 tramos y la tabla tiene 10: del T11 en adelante van en modificaciones']);
  });

  it('avisa de CTOs repetidas y de códigos raros', () => {
    expect(avisosObra([], [cto('115033', 4), cto('115033', 5), cto('1150', 2)])).toEqual([
      'La CTO 115033 está repetida',
      'CTO: "1150" no parece un código de CTO (115033) ni de cámara (01E2289)',
    ]);
  });
});
