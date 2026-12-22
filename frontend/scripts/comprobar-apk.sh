#!/usr/bin/env bash
# Falla si el APK lleva ML Kit (propietario, envía diagnósticos a Google) o pide permisos que Forja no usa.
#
#   scripts/comprobar-apk.sh app.apk
set -euo pipefail
APK=${1:?Falta el APK}
AAPT=${AAPT:-$(ls "${ANDROID_HOME:-$HOME/Android/Sdk}"/build-tools/*/aapt2 2>/dev/null | sort -V | tail -1)}
[ -n "$AAPT" ] || { echo "No encuentro aapt2 en el SDK de Android" >&2; exit 2; }

DEXDUMP=${DEXDUMP:-$(dirname "$AAPT")/dexdump}

fallos=0
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
unzip -q "$APK" 'classes*.dex' -d "$dir"
# Solo las clases definidas: expo-camera, compilado sin ML Kit, sigue teniendo referencias a ella.
for dex in "$dir"/classes*.dex; do
	"$DEXDUMP" "$dex" | grep -E "Class descriptor +: 'Lcom/google/(mlkit|android/gms/mlkit)/" || true
done > "$dir/mlkit.txt"
if [ -s "$dir/mlkit.txt" ]; then
	echo "El APK lleva $(wc -l < "$dir/mlkit.txt") clases de ML Kit, por ejemplo:" >&2
	head -5 "$dir/mlkit.txt" >&2
	fallos=1
fi

permisos=$("$AAPT" dump permissions "$APK")
for p in SYSTEM_ALERT_WINDOW READ_EXTERNAL_STORAGE WRITE_EXTERNAL_STORAGE RECORD_AUDIO; do
	if grep -q "android.permission.$p'" <<< "$permisos"; then
		echo "El APK pide el permiso $p" >&2
		fallos=1
	fi
done
exit $fallos
