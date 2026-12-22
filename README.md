# Planos RD

App para las brigadas de RD (fibra) que hace los dos entregables de cada PON desde el móvil, también sin cobertura:

- **Plano AS-BUILT**: sobre el plano vacío del encargado (apaisado o vertical) pone las etiquetas de los tramos y rellena la tabla (semana, proyecto, brigada, PON, estado, UUII, metros por tramo en CAN / FACH / INT / POS / MALL y total).
- **Plano DIN**: sobre las dos plantillas originales de DIGI (2 o 4 verticales), sin modificarlas. También se puede subir la plantilla vacía en PDF que pase el encargado. Al poner la CTO rellena calle, números, dirección, PON, UUII y portales con la capa de edificios; todo se puede cambiar, porque replanteo a veces se equivoca.

Se usa como app de Android (APK) y como programa de Windows. Las dos se descargan de las [versiones publicadas](https://github.com/Laeurelius/planos-rd-app/releases/latest):

- **Móvil**: `PlanosDIGI-X.apk`. Se instala encima de la anterior sin perder los PON.
- **Ordenador (Windows)**: `PlanosDIGI-escritorio-X.zip`. Se descomprime y se abre `Planos DIGI.exe` (no hace falta instalar nada). Como no va firmado, la primera vez Windows puede avisar: "Más información" → "Ejecutar de todas formas". Los datos se guardan en `AppData\Roaming\Planos DIGI`, no en la carpeta del programa.

Al abrirse, las dos miran si hay una versión nueva publicada y la ofrecen. En el ordenador solo se descarga la app (unos 3 MB), no el programa entero.

Para generar el programa de escritorio: `npm run escritorio` (deja el `.zip` y el `.html` de la app en `entregas/`).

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
