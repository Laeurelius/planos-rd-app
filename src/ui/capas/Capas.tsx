import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import type { CapasMunicipio } from '../../capas/tipos.js';
import { ElegirArchivo } from '../ElegirArchivo.js';

interface Props {
  readonly capas: readonly CapasMunicipio[];
  readonly cargar: (archivo: File) => Promise<void>;
}

const resumen = (c: CapasMunicipio): string =>
  `${c.municipio} · ${String(c.zonas.length)} PON · ${String(c.ctos.length)} cajas · del ${c.generado}`;

/** Capas de replanteo del municipio: con ellas la app sitúa sola las etiquetas de los tramos en el plano. */
export const Capas = ({ capas, cargar }: Props): JSX.Element => {
  const [error, setError] = useState('');
  const [leyendo, setLeyendo] = useState(false);
  const leer = (archivo: File): void => {
    setError('');
    setLeyendo(true);
    void cargar(archivo)
      .catch((e: unknown) => {
        setError(String(e).replace(/^\w*Error: /, ''));
      })
      .finally(() => {
        setLeyendo(false);
      });
  };
  return (
    <section class="capas">
      <h2>Capas de QField</h2>
      {capas.length === 0 ? (
        <p class="pista">Sin capas la app no puede situar solas las etiquetas de los tramos en el plano.</p>
      ) : (
        <ul>
          {capas.map((c) => (
            <li key={c.municipio}>{resumen(c)}</li>
          ))}
        </ul>
      )}
      <p class="pista">Vale el archivo de capas del PC (.json), o un .zip con él o con las capas de QField tal cual.</p>
      <ElegirArchivo texto="Cargar capas de QField" alElegir={leer} />
      {leyendo && <p class="aviso">Leyendo las capas… con un .zip de toda la provincia puede tardar un poco.</p>}
      {error !== '' && (
        <p class="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
};
