#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
BUILT_DIR="$PROJECT_DIR/dist"
DEPLOYMENT_FILE="/home/runner/work/_temp/omgithub-web/deployment-output.json"

[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "PORT must be numeric: $PORT" >&2; exit 1; }
/usr/bin/time -p test -f "$PROJECT_DIR/public/index.html"
/usr/bin/time -p mkdir -p "$BUILT_DIR"
/usr/bin/time -p cp -a "$PROJECT_DIR/public/." "$BUILT_DIR/"
/usr/bin/time -p mkdir -p "$(dirname "$DEPLOYMENT_FILE")"
/usr/bin/time -p node -e 'const fs=require("node:fs"); const path=require("node:path"); const out=process.argv[1]; const project=process.argv[2]; const directory=process.argv[3]; fs.writeFileSync(out, JSON.stringify({project,directory:path.resolve(directory)}))' "$DEPLOYMENT_FILE" "$PROJECT_DIR" "$BUILT_DIR"

# This project is dependency-free static HTML/ES modules; copying public/ is its build.
cd "$BUILT_DIR"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILT_DIR"
