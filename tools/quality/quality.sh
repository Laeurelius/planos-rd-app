#!/usr/bin/env bash
# Control de calidad: si falla un paso, se bloquea el commit.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

step() { printf '\n\033[1;34m▶ %s\033[0m\n' "$1"; }

step "Tipos en modo estricto (tsc)"
npx tsc --noEmit

step "Lint (0 errores, 0 warnings)"
npx eslint . --max-warnings 0

step "Tests + cobertura (>= 98%)"
npx vitest run --coverage

step "CRAP (< 6 por función)"
npx tsx tools/quality/bin/crap.ts

step "Duplicación / DRY (< 0,5%)"
# jscpd 4 (JavaScript puro): la 5 trae un .exe que el Control de aplicaciones de Windows bloquea.
# Las opciones van aquí porque la 4 no aplica "path" ni "format" del .jscpd.json.
DRY=(src tests tools --format "typescript,tsx" --threshold 0.5 --min-tokens 40 --min-lines 4)
npx jscpd "${DRY[@]}" --silent || { npx jscpd "${DRY[@]}"; exit 1; }
npx jscpd "${DRY[@]}" | grep -E "Found|Total:"

step "Longitud de ficheros (< 300 líneas)"
npx tsx tools/quality/bin/file-lines.ts

step "Build de la app (un solo HTML)"
npx vite build --logLevel warn
npx vite build -c vite.sw.config.ts --logLevel warn

printf '\n\033[1;32m✔ Control de calidad superado\033[0m\n'
