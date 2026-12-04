#!/usr/bin/env bash
# Mide el arranque en frío de vision-service: espera a que quede en 0 réplicas y cronometra una foto (sintética, de
# ruido) y, ya caliente, un texto. Cada vuelta tarda unos 6 min en escalar a cero.
#
#   infra/azure/medir_frio.sh [vueltas]     # por defecto 5
set -euo pipefail
cd "$(dirname "$0")"
GRUPO=${GRUPO:-forja}
APP=forja-vision
VUELTAS=${1:-5}
set -a; . ./.env.azure; set +a
URL="https://$(az containerapp show -g "$GRUPO" -n "$APP" --query properties.configuration.ingress.fqdn -o tsv)"
FOTO=$(mktemp --suffix=.jpg)
trap 'rm -f "$FOTO"' EXIT
(cd ../../vision-service && uv run python -c '
import sys, cv2, numpy as np
cv2.imwrite(sys.argv[1], np.random.default_rng(1).integers(40, 210, (1600, 1200, 3), dtype=np.uint8))' "$FOTO")

pedir() { # ruta tipo cuerpo
	curl -s -o /dev/null -m 200 -w "%{http_code} %{time_total}s" -H "Authorization: Bearer $FORJA_VISION_TOKEN" \
		-H "Content-Type: $2" --data-binary "$3" "$URL$1"
}

for i in $(seq 1 "$VUELTAS"); do
	for _ in $(seq 1 80); do
		[ "$(az containerapp replica list -g "$GRUPO" -n "$APP" --query 'length(@)' -o tsv)" = 0 ] && break
		timeout 15 tail -f /dev/null || true
	done
	replicas=$(az containerapp replica list -g "$GRUPO" -n "$APP" --query 'length(@)' -o tsv)
	foto=$(pedir /v1/pose/analizar application/octet-stream "@$FOTO")
	texto=$(pedir /v1/limitaciones/banderas application/json '{"texto":"me duele la rodilla"}')
	echo "vuelta $i (réplicas antes: $replicas): foto en frío $foto · texto en caliente $texto"
done
