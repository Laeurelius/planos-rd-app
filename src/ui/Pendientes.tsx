import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { Accion } from '../app/acciones.js';
import type { Proyecto } from '../app/proyecto.js';
import { pendientesDeNumero } from '../app/renombrar.js';
import { Texto } from './campos.js';

interface Props {
  readonly proyecto: Proyecto;
  readonly enviar: (accion: Accion) => void;
}

const Pendiente = ({ codigo, enviar }: { readonly codigo: string } & Pick<Props, 'enviar'>): JSX.Element => {
  const [numero, setNumero] = useState('');
  const poner = (): void => {
    if (numero.trim() !== '') enviar({ tipo: 'renombrarCto', de: codigo, a: numero });
  };
  return (
    <div class="fila">
      <Texto etiqueta={`Número de ${codigo}`} valor={numero} pista="115999" alCambiar={setNumero} />
      <button type="button" aria-label={`Poner número a ${codigo}`} onClick={poner}>
        Poner
      </button>
    </div>
  );
};

/** Cajas "nueva" a la espera del número del coordinador: al ponérselo cambia en todo el PON. */
export const Pendientes = ({ proyecto, enviar }: Props): JSX.Element | null => {
  const lista = pendientesDeNumero(proyecto);
  if (lista.length === 0) return null;
  return (
    <>
      <h2>Cajas pendientes de número</h2>
      <p class="pista">Cuando el coordinador os dé el número, se cambia en Datos, tramos, DIN y en el chat de medidas.</p>
      {lista.map((codigo) => (
        <Pendiente key={codigo} codigo={codigo} enviar={enviar} />
      ))}
    </>
  );
};
