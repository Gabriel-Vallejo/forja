#!/usr/bin/env bash
# Instaladores de la versión de PC (ADR 0006). La API va dentro del bundle y en la CSP: solo esa.
#   API=https://forja-api.….azurecontainerapps.io scripts/pc-release.sh
set -euo pipefail
: "${API:?falta API, la URL del backend sin barra final}"
cd "$(dirname "$0")/.."
csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ipc: http://ipc.localhost $API"
EXPO_PUBLIC_API_URL="$API" npx tauri build --config "{\"app\":{\"security\":{\"csp\":\"$csp\"}}}" "$@"
