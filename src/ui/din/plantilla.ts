import type { Almacen } from '../../app/almacen.js';
import type { BytesPlantilla, PlantillaDeDin } from '../../din/plantillas.js';

/** La plantilla de cada DIN: la que ha subido la brigada (guardada en el dispositivo) o la de la app. */
export const leerPlantilla =
  (almacen: Pick<Almacen, 'leerPlano'>, deLaApp: BytesPlantilla): PlantillaDeDin =>
  async ({ plantilla, modelo }) => {
    if (plantilla === null) return deLaApp(modelo);
    const bytes = await almacen.leerPlano(plantilla.id);
    if (bytes === null) throw new Error(`No encuentro la plantilla ${plantilla.nombre}: vuelve a subirla`);
    return bytes;
  };
