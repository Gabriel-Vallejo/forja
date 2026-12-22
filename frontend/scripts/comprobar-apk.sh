#!/usr/bin/env bash
# Falla si el APK lleva ML Kit (propietario, envía diagnósticos a Google) o pide permisos que Forja no usa.
#
#   scripts/comprobar-apk.sh app.apk
set -euo pipefail
APK=${1:?Falta el APK}
AAPT=${AAPT:-$(ls "${ANDROID_HOME:-$HOME/Android/Sdk}"/build-tools/*/aapt2 2>/dev/null | sort -V | tail -1)}
[ -n "$AAPT" ] || { echo "No encuentro aapt2 en el SDK de Android" >&2; exit 2; }

fallos=0
dex=$(mktemp)
trap 'rm -f "$dex"' EXIT
unzip -p "$APK" 'classes*.dex' > "$dex"
if grep -aqE 'com/google/mlkit/|com/google/android/gms/mlkit/' "$dex"; then
	echo "El APK lleva clases de ML Kit" >&2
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
