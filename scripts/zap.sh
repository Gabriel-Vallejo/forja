#!/usr/bin/env bash
# Escaneo de la API con OWASP ZAP contra un backend LOCAL y de usar y tirar (es activo: nunca contra producción).
# Antes: el backend en el 8080 con FORJA_CUENTA_EXIGIR_VERIFICACION=false y
# FORJA_LIMITE_PETICIONES_POR_MINUTO=1000000 (con el tope de serie casi todo serían 429 y no probaría nada). Crea una cuenta de prueba y escanea con su sesión.
set -euo pipefail
raiz="$(cd "$(dirname "$0")/.." && pwd)"
api=http://localhost:8080/api/v1
correo="zap-$(openssl rand -hex 4)@forja.test"
contrasena="$(openssl rand -hex 12)"
curl -sf -X POST "$api/auth/registro" -H 'Content-Type: application/json' \
  -d "{\"correo\":\"$correo\",\"contrasena\":\"$contrasena\",\"fechaNacimiento\":\"2000-01-01\"}" > /dev/null
token="$(curl -sf -X POST "$api/auth/login" -H 'Content-Type: application/json' \
  -d "{\"correo\":\"$correo\",\"contrasena\":\"$contrasena\",\"nombreDispositivo\":\"zap\",\"plataforma\":\"movil\"}" | jq -r .tokenAcceso)"

trabajo="$(mktemp -d)"
trap 'rm -rf "$trabajo"' EXIT
chmod 777 "$trabajo"
# La especificación versionada, apuntando al backend local. Sin las rutas que borran o cierran la cuenta de la prueba.
jq '.servers = [{"url": "http://localhost:8080"}]
  | .paths |= with_entries(select(.key | test("cerrar-sesion|/cuenta$|/cuenta/borrar") | not))' \
  "$raiz/docs/api/openapi.json" > "$trabajo/openapi.json"

# -I: los avisos no rompen el CI; un FAIL sí.
docker run --rm --network host -v "$trabajo":/zap/wrk zaproxy/zap-stable:2.16.1 zap-api-scan.py \
  -t openapi.json -f openapi -I \
  -z "-config replacer.full_list(0).description=auth -config replacer.full_list(0).enabled=true -config replacer.full_list(0).matchtype=REQ_HEADER -config replacer.full_list(0).matchstr=Authorization -config replacer.full_list(0).replacement=Bearer\ $token"
