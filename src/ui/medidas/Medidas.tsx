import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { nuevoId } from '../../app/id.js';
import type { Mensaje } from '../../app/proyecto.js';
import { piezas } from '../../medidas/lineas.js';
import { agrupar } from '../../medidas/tiradas.js';
import { Texto } from '../campos.js';
import type { PropsPestana } from '../Datos.js';
import { Tiradas } from './Tiradas.js';

const dos = (n: number): string => String(n).padStart(2, '0');
const hora = (ms: number): string => {
  const d = new Date(ms);
  return `${dos(d.getHours())}:${dos(d.getMinutes())}`;
};

const Burbuja = ({ mensaje, enviar }: { readonly mensaje: Mensaje } & Pick<PropsPestana, 'enviar'>): JSX.Element => (
  <article class="burbuja">
    <p>{mensaje.texto}</p>
    <time>{hora(mensaje.hora)}</time>
    <button
      type="button"
      aria-label="Borrar mensaje"
      onClick={() => {
        if (confirm('¿Borrar este mensaje?')) enviar({ tipo: 'quitarMensaje', id: mensaje.id });
      }}
    >
      ×
    </button>
  </article>
);

const AYUDA =
  'Escribe las medidas como en el grupo, una lectura por línea: "24648 punta en 01E4990", "24342 ict", "24512 tsf", "1155-975 malla".';

const Entrada = ({ enviar }: Pick<PropsPestana, 'enviar'>): JSX.Element => {
  const [texto, setTexto] = useState('');
  const mandar = (e: Event): void => {
    e.preventDefault();
    const limpio = texto.trim();
    if (limpio === '') return;
    enviar({ tipo: 'mensaje', mensaje: { id: nuevoId(), texto: limpio, hora: Date.now() } });
    setTexto('');
  };
  return (
    <form class="entrada-chat" onSubmit={mandar}>
      <Texto etiqueta="Mensaje" valor={texto} lineas={3} alCambiar={setTexto} />
      <button type="submit" class="principal">
        Enviar
      </button>
    </form>
  );
};

/** Chat de medidas: se escriben como en el grupo de WhatsApp y la app las junta en tiradas. */
export const Medidas = ({ proyecto, enviar }: PropsPestana): JSX.Element => {
  const { medidas } = proyecto;
  const agrupado = agrupar(medidas.flatMap((m) => piezas(m.texto)));
  return (
    <>
      <section class="chat" role="log" aria-label="Mensajes de medidas">
        {medidas.length === 0 && <p class="pista">{AYUDA}</p>}
        {medidas.map((m) => (
          <Burbuja key={m.id} mensaje={m} enviar={enviar} />
        ))}
      </section>
      <Entrada enviar={enviar} />
      {medidas.length > 0 && <Tiradas agrupado={agrupado} tramos={proyecto.tramos} enviar={enviar} />}
    </>
  );
};
