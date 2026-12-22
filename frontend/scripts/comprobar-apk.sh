#!/usr/bin/env bash
# Falla si el APK lleva ML Kit (propietario, envía diagnósticos a Google) o pide permisos que Forja no usa.
# La release va ofuscada por R8: se miran sobre todo cosas que no renombra (manifiesto y nombres de archivo).
# La prueba firme de que no está la biblioteca es el árbol de Gradle.
#
#   scripts/comprobar-apk.sh app.apk
set -euo pipefail
APK=${1:?Falta el APK}
AAPT=${AAPT:-$(ls "${ANDROID_HOME:-$HOME/Android/Sdk}"/build-tools/*/aapt2 2>/dev/null | sort -V | tail -1)}
[ -n "$AAPT" ] || { echo "No encuentro aapt2 en el SDK de Android" >&2; exit 2; }
DEXDUMP=${DEXDUMP:-$(dirname "$AAPT")/dexdump}

fallos=0
falla() {
	echo "$*" >&2
	fallos=1
}
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT

# com.google.mlkit.vision.DEPENDENCIES es un meta-data del propio expo-camera y sí puede salir.
manifiesto=$("$AAPT" dump xmltree --file AndroidManifest.xml "$APK")
for marca in MlKitInitProvider MlKitComponentDiscoveryService com.google.android.datatransport com.google.android.gms.common; do
	if grep -qF "$marca" <<< "$manifiesto"; then falla "El manifiesto del APK declara $marca"; fi
done

archivos=$(unzip -l "$APK")
if grep -E 'libbarhopper|mlkit|play-services-[^/]*\.properties' <<< "$archivos" >&2; then
	falla "El APK lleva archivos de ML Kit o Play Services"
fi

# Solo las clases definidas: expo-camera, compilado sin ML Kit, conserva referencias a ella.
unzip -q "$APK" 'classes*.dex' -d "$dir"
for dex in "$dir"/classes*.dex; do
	"$DEXDUMP" "$dex" > "$dir/volcado.txt" || { echo "dexdump ha fallado con $dex" >&2; exit 2; }
	grep "Class descriptor" "$dir/volcado.txt" >> "$dir/clases.txt" || true
done
[ -s "$dir/clases.txt" ] || { echo "dexdump no ha dado ninguna clase" >&2; exit 2; }
if grep -E "'Lcom/google/(mlkit|android/gms/mlkit)/" "$dir/clases.txt" > "$dir/mlkit.txt"; then
	head -5 "$dir/mlkit.txt" >&2
	falla "El APK define clases de ML Kit"
fi

permisos=$("$AAPT" dump permissions "$APK")
for p in SYSTEM_ALERT_WINDOW READ_EXTERNAL_STORAGE WRITE_EXTERNAL_STORAGE RECORD_AUDIO; do
	if grep -q "android.permission.$p'" <<< "$permisos"; then falla "El APK pide el permiso $p"; fi
done
exit $fallos
