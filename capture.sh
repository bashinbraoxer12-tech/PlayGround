#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory}"
SESSION="omgithub-capture-$$"
BROWSER_OPEN=false

cleanup() {
  if [[ "$BROWSER_OPEN" == true ]]; then
    /usr/bin/time -p playwright-cli -s="$SESSION" close >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

# Browser startup and navigation failures are temporary infrastructure failures (75).
if ! /usr/bin/time -p playwright-cli -s="$SESSION" open "$CAPTURE_URL"; then
  echo "Could not open capture URL in browser: $CAPTURE_URL" >&2
  exit 75
fi
BROWSER_OPEN=true

# Wait up to 30 seconds for the actual WebGL scene and visible HUD, not merely the document shell.
rendered=false
for attempt in $(seq 1 30); do
  if /usr/bin/time -p playwright-cli -s="$SESSION" eval '() => document.readyState === "complete" && !!document.querySelector("canvas") && !!document.querySelector("#dock") && getComputedStyle(document.querySelector("#dock")).display !== "none"' --raw 2>/dev/null | grep -qi true; then
    rendered=true
    break
  fi
  /usr/bin/time -p sleep 1
done
if [[ "$rendered" != true ]]; then
  echo "Rendering defect: expected visible game canvas and HUD at $CAPTURE_URL" >&2
  exit 1
fi

/usr/bin/time -p playwright-cli -s="$SESSION" resize 1440 900
/usr/bin/time -p sleep 2
/usr/bin/time -p playwright-cli -s="$SESSION" screenshot --filename="$CAPTURE_DIR/final-desktop.png"
/usr/bin/time -p playwright-cli -s="$SESSION" resize 390 844
/usr/bin/time -p sleep 2
/usr/bin/time -p playwright-cli -s="$SESSION" screenshot --filename="$CAPTURE_DIR/final-mobile.png"
[[ -s "$CAPTURE_DIR/final-desktop.png" && -s "$CAPTURE_DIR/final-mobile.png" ]] || { echo 'Rendering defect: screenshot output is missing or empty.' >&2; exit 1; }
