#!/usr/bin/env bash
#
# Firma la APK que ha compilado otro job y deja su latest.json al día.
#
#   scripts/firmar-apk.sh <carpeta con la APK sin firmar y latest.json> <carpeta de salida>
#
# Lo usa GitHub Actions para que la clave de firma nunca esté en la misma máquina
# en la que se ejecutan npm y Gradle. Sólo usa herramientas del SDK de Android.
#
# Variables: KS_FILE, KS_PASS, KS_ALIAS, KEY_PASS y, si se quiere exigir una clave
# concreta, CERT_SHA256 (la huella del certificado).
set -euo pipefail

entrada=$1
salida=$2
fallo () { echo "::error::$1"; exit 1; }

if [ -n "${ANDROID_HOME:-}" ] && [ -d "$ANDROID_HOME/build-tools" ]; then
  PATH="$(ls -d "$ANDROID_HOME"/build-tools/[0-9]* | sort -V | tail -1):$PATH"
fi

# Los datos vienen del job que ejecuta código de terceros: se validan antes de usarlos.
manifiesto="$entrada/latest.json"
[ -f "$manifiesto" ] || fallo "Falta latest.json"
version=$(jq -r .versionName "$manifiesto")
codigo=$(jq -r .versionCode "$manifiesto")
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fallo "versionName no válido"
[[ $codigo =~ ^[0-9]+$ ]] || fallo "versionCode no válido"
apk="Skippify-v$version-b$codigo.apk"
[ "$(jq -r .apk "$manifiesto")" = "$apk" ] || fallo "El nombre de la APK no cuadra con la versión"
[ -f "$entrada/$apk" ] || fallo "Falta $apk"

datos=$(aapt dump badging "$entrada/$apk")
paquete=$(head -1 <<<"$datos")
[[ $paquete == *"name='com.skippify.app'"* ]] || fallo "La APK no es la de Skippify"
[[ $paquete == *"versionCode='$codigo'"* && $paquete == *"versionName='$version'"* ]] || fallo "La versión de la APK no cuadra con latest.json"
if grep -q '^application-debuggable' <<<"$datos"; then fallo "La APK es de depuración"; fi

mkdir -p "$salida"
alineada=$(mktemp --suffix=.apk)
trap 'rm -f "$alineada"' EXIT
zipalign -f -p 4 "$entrada/$apk" "$alineada"

# Sólo esquema v2, igual que firmaba Gradle (minSdk 24): los móviles que ya tienen
# la app reciben una APK firmada exactamente del mismo modo.
apksigner sign --ks "$KS_FILE" --ks-key-alias "$KS_ALIAS" \
  --ks-pass env:KS_PASS --key-pass env:KEY_PASS \
  --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled false \
  --out "$salida/$apk" "$alineada"
rm -f "$salida/$apk.idsig"

huella=$(apksigner verify --min-sdk-version 24 --print-certs "$salida/$apk" |
  sed -n 's/^.*certificate SHA-256 digest: //p' | head -1 | tr 'a-f' 'A-F')
[ -n "$huella" ] || fallo "La APK no ha quedado firmada"
if [ -n "${CERT_SHA256:-}" ] && [ "$huella" != "$CERT_SHA256" ]; then
  fallo "La APK no está firmada con la clave de siempre: los móviles la rechazarían"
fi

# El tamaño cambia al firmar.
jq --argjson tam "$(stat -c %s "$salida/$apk")" '.size = $tam' "$manifiesto" > "$salida/latest.json"
echo "APK firmada: $salida/$apk ($huella)"
