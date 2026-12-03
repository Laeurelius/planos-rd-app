# Planos RD

App para las brigadas de RD (fibra) que hace los dos entregables de cada PON desde el móvil, también sin cobertura:

- **Plano AS-BUILT**: sobre el plano vacío del encargado (apaisado o vertical) pone las etiquetas de los tramos y rellena la tabla (semana, proyecto, brigada, PON, estado, UUII, metros por tramo en CAN / FACH / INT / POS / MALL y total).
- **Plano DIN**: sobre las dos plantillas originales de DIGI (2 o 4 verticales), sin modificarlas. Al poner la CTO rellena calle, números, dirección, PON, UUII y portales con la capa de edificios; todo se puede cambiar, porque replanteo a veces se equivoca.

Se usa como app de Android (APK). El APK no está en el repositorio: se genera con los pasos de "Desarrollo".

## Usarla en otra ciudad o provincia

La app no trae datos de ningún sitio: cada brigada carga las capas de su zona.

1. Exporta de QField las capas MapInfo de tu provincia y mételas en un `.zip`:
   - `SPLITER_PROYECTO_<Provincia>` (`.DAT`, `.MAP`, `.ID`): las cajas.
   - `FO_PROYECTO_<Provincia>`: el cable.
   - `ZONA_PON_PROIECT_<Provincia>`: las zonas de PON.
   - `EDIFICIOS_<Provincia>.DAT` (opcional): sin ella el DIN no se rellena solo.
2. En la app, pestaña **Capas** → cargar el `.zip`. La provincia sale del nombre de los archivos (`SPLITER_PROYECTO_Pontevedra.DAT` → Pontevedra).

Si el zip es muy grande para el móvil, en el PC se puede recortar antes a un `.json`:

```
npm run capas -- [municipio] [carpeta de capas] [provincia]
```

## Qué hace

- **Plano**: carga el plano vacío (PDF o foto), dibujo de recorridos, etiquetas y flechas, zoom con dos dedos.
- **Medidas**: se pega el chat de metrajes de bobina ("24648 punta en ... - 24392 punta en ...") y saca los tramos; la malla sale solo de sus propias lecturas, aparte del canalizado.
- **DIN**: elección de plantilla, plantas, viviendas, CD (8 puertos), RITI, Riser y CTO a demanda, con vista previa.
- **Entregar**: genera los PDF listos para subir y avisa de lo que falte.
- Dictado por voz en todos los campos.

## Desarrollo

Preact + Vite (un solo HTML), pdf-lib, pdf.js, TypeScript estricto, Vitest y Capacitor para el APK.

```
npm install
npm run dev        # servidor local
npm run quality    # tipos, lint, tests con cobertura > 98 %, CRAP < 6, duplicación < 0,5 %, ficheros < 300 líneas, build
```

Un hook de pre-commit (`.githooks/pre-commit`) pasa `npm run quality` y bloquea el commit si algo falla.

APK: `npm run build`, `npx cap sync android` y `cd android && ./gradlew assembleRelease`. La firma (`android/firma/`) no está en el repositorio: cada uno usa la suya.

## Datos

En el repositorio no hay datos de obra: ni planos, ni capas, ni PDF entregados (`datos/`, `entregas/` y `*.pdf` están en `.gitignore`). Lo único en PDF son las dos plantillas DIN en blanco de `src/din/plantillas/`.
