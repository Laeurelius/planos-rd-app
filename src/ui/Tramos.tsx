import type { JSX } from 'preact';
import { textoTotal, totales } from '../dominio/calculos.js';
import { avisosObra } from '../dominio/validacion.js';
import { Avisos } from './campos.js';
import type { PropsPestana } from './Datos.js';
import { TramoTarjeta } from './TramoTarjeta.js';

export const Tramos = ({ proyecto, enviar }: PropsPestana): JSX.Element => (
  <section class="pestana">
    <h2>Tramos</h2>
    {proyecto.tramos.map((t, i) => (
      <TramoTarjeta key={t.id} tramo={t} indice={i} enviar={enviar} />
    ))}
    <button type="button" onClick={() => { enviar({ tipo: 'nuevoTramo' }); }}>
      Añadir tramo
    </button>
    <p class="resumen">{`Total: ${textoTotal(totales(proyecto.tramos))}`}</p>
    <Avisos lista={avisosObra(proyecto.tramos, [])} />
  </section>
);
