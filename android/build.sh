#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
ANDROID_JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
AAPT="${AAPT:-$(command -v aapt)}"
APKSIGNER="${APKSIGNER:-$(command -v apksigner)}"
ZIPALIGN="${ZIPALIGN:-$(command -v zipalign)}"
DX="${DX:-$(command -v dalvik-exchange)}"

KEYSTORE="${KEYSTORE:-$ROOT/keystore/release.jks}"
KEY_ALIAS="${KEY_ALIAS:-mathlab}"
OUTPUT_NAME="${OUTPUT_NAME:-FnLog-v3.0.0-beta.2-android-universal.apk}"

: "${STORE_PASS:?Set STORE_PASS in the environment}"
: "${KEY_PASS:?Set KEY_PASS in the environment}"
if [ ! -f "$KEYSTORE" ]; then
  echo "Keystore not found: $KEYSTORE" >&2
  echo "Point KEYSTORE to your own signing key. Do not commit it." >&2
  exit 1
fi

for tool in javac "$AAPT" "$APKSIGNER" "$ZIPALIGN" "$DX" zip; do
  if ! command -v "$tool" >/dev/null 2>&1 && [ ! -x "$tool" ]; then
    echo "Missing build tool: $tool" >&2
    exit 1
  fi
done
if [ ! -f "$ANDROID_JAR" ]; then
  echo "Android platform jar not found: $ANDROID_JAR" >&2
  exit 1
fi

cd "$ROOT"
rm -rf build
mkdir -p build/classes build/signed output

echo "[1/5] Compiling Java..."
find src -name '*.java' > build/sources.txt
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options \
  -bootclasspath "$ANDROID_JAR" \
  -d build/classes \
  @build/sources.txt

echo "[2/5] Converting to DEX..."
"$DX" --dex --min-sdk-version=23 --output=build/classes.dex build/classes

echo "[3/5] Packaging resources and assets..."
"$AAPT" package -f \
  -M AndroidManifest.xml \
  -S res \
  -A assets \
  -I "$ANDROID_JAR" \
  -F build/unsigned.apk
zip -q -j build/unsigned.apk build/classes.dex

echo "[4/5] Aligning..."
"$ZIPALIGN" -f -p 4 build/unsigned.apk build/aligned.apk

echo "[5/5] Signing..."
"$APKSIGNER" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass env:STORE_PASS \
  --key-pass env:KEY_PASS \
  --out "output/$OUTPUT_NAME" \
  build/aligned.apk

"$APKSIGNER" verify --verbose --print-certs "output/$OUTPUT_NAME" | sed -n '1,20p'
echo "APK: $ROOT/output/$OUTPUT_NAME"
