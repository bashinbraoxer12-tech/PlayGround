#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-/home/runner/work/PlayGround/PlayGround}"
PROJECT_DIR="$(cd "$PROJECT_DIR" && pwd)"
PORT="${PORT:-3000}"
OPENCODE_WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

cd "$PROJECT_DIR"
run() { /usr/bin/time -p "$@"; }

if [[ -f package-lock.json ]]; then
  run npm ci --no-audit --no-fund
else
  run npm install --no-audit --no-fund
fi

needs_build=false
if [[ ! -f "$PROJECT_DIR/dist/index.html" ]]; then
  needs_build=true
elif [[ -n "$(run find index.html styles.css src vite.config.js package.json package-lock.json -type f -newer dist/index.html -print -quit)" ]]; then
  needs_build=true
fi
if [[ "$needs_build" == true ]]; then
  run npm run build
fi

run mkdir -p "$OPENCODE_WEB_DIR"
run env PROJECT_DIR="$PROJECT_DIR" OPENCODE_WEB_DIR="$OPENCODE_WEB_DIR" node --input-type=module -e 'import {writeFileSync} from "node:fs"; const project=process.env.PROJECT_DIR; const output={project,directory:`${project}/dist`}; writeFileSync(`${process.env.OPENCODE_WEB_DIR}/deployment-output.json`, JSON.stringify(output));'

export PORT
exec /usr/bin/time -p npm run preview -- --host 0.0.0.0 --port "$PORT" --strictPort
