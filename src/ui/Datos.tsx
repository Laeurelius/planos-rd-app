import type { JSX } from 'preact';
import type { Accion } from '../app/acciones.js';
import type { Proyecto } from '../app/proyecto.js';
import { textoCtosInstaladas, uuiiInstaladas } from '../dominio/calculos.js';
import type { Cto, Estado, Ficha } from '../dominio/tipos.js';
import { avisosObra } from '../dominio/validacion.js';
import { Avisos, Casilla, Numero, Selector, Texto } from './campos.js';
import { Pendientes } from './Pendientes.js';

export interface PropsPestana {
  readonly proyecto: Proyecto;
  readonly enviar: (accion: Accion) => void;
}

const ESTADOS: readonly (readonly [Estado, string])[] = [
  ['Incompleto', 'Incompleto'],
  ['Completo', 'Completo'],
];

const CAMPOS_FICHA: readonly (readonly [keyof Omit<Ficha, 'estado' | 'modificaciones'>, string])[] = [
  ['pon', 'PON'],
  ['semana', 'Semana'],
  ['proyecto', 'Proyecto (municipio)'],
  ['brigada', 'Brigada'],
];

type PropsCto = { readonly cto: Cto; readonly indice: number } & Pick<PropsPestana, 'enviar'>;

const FilaCto = ({ cto, indice, enviar }: PropsCto): JSX.Element => {
  const cambiar = (cambios: Partial<Cto>): void => {
    enviar({ tipo: 'cto', indice, cambios });
  };
  return (
    <div class="fila">
      <Texto etiqueta="Código CTO" valor={cto.codigo} alCambiar={(codigo) => { cambiar({ codigo }); }} />
      <Numero etiqueta="UUII" valor={cto.uuii} alCambiar={(uuii) => { cambiar({ uuii }); }} />
      <Casilla etiqueta="Instalada" valor={cto.instalada} alCambiar={(instalada) => { cambiar({ instalada }); }} />
      <button type="button" class="peligro" aria-label="Quitar CTO" onClick={() => { enviar({ tipo: 'quitarCto', indice }); }}>
        ✕
      </button>
    </div>
  );
};

export const Datos = ({ proyecto, enviar }: PropsPestana): JSX.Element => {
  const { ficha, ctos } = proyecto;
  const cambiar = (cambios: Partial<Ficha>): void => {
    enviar({ tipo: 'ficha', cambios });
  };
  return (
    <section class="pestana">
      <h2>Datos del PON</h2>
      <div class="rejilla">
        {CAMPOS_FICHA.map(([clave, etiqueta]) => (
          <Texto key={clave} etiqueta={etiqueta} valor={ficha[clave]} alCambiar={(v) => { cambiar({ [clave]: v }); }} />
        ))}
        <Selector etiqueta="Estado" valor={ficha.estado} opciones={ESTADOS} alCambiar={(estado) => { cambiar({ estado }); }} />
      </div>
      <Texto
        etiqueta="Modificaciones en la instalación"
        valor={ficha.modificaciones}
        lineas={3}
        alCambiar={(modificaciones) => { cambiar({ modificaciones }); }}
      />
      <h2>CTOs</h2>
      {ctos.map((c, i) => (
        <FilaCto key={i} cto={c} indice={i} enviar={enviar} />
      ))}
      <button type="button" onClick={() => { enviar({ tipo: 'nuevaCto' }); }}>
        Añadir CTO
      </button>
      <p class="resumen">{`UUIIs: ${String(uuiiInstaladas(ctos))} · CTOS INST.: ${textoCtosInstaladas(ctos)}`}</p>
      <Avisos lista={avisosObra([], ctos)} />
      <Pendientes proyecto={proyecto} enviar={enviar} />
    </section>
  );
};
