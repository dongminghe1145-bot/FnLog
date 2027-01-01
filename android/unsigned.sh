#!/bin/bash
set -eu
cd "$(dirname "$0")"
: "${ANDROID_JAR:?Android 35 android.jar}" "${D8_JAR:?R8 9.6.3}"
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
mkdir -p "$dir/classes" "$dir/dex" output
find src -name '*.java' > "$dir/src"
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -classpath "$ANDROID_JAR" -d "$dir/classes" @"$dir/src"
(cd "$dir/classes"; zip -qr "$dir/app.jar" .)
java -cp "$D8_JAR" com.android.tools.r8.D8 --min-api 23 --lib "$ANDROID_JAR" --output "$dir/dex" "$dir/app.jar"
aapt package -f -M AndroidManifest.xml -S res -A assets -I "$ANDROID_JAR" -F "$dir/package.apk"
zip -qj "$dir/package.apk" "$dir/dex/classes.dex"
zipalign -f -p 4 "$dir/package.apk" output/FnLog-2.0-Beta2-unsigned.apk
zipalign -c 4 output/FnLog-2.0-Beta2-unsigned.apk
aapt dump badging output/FnLog-2.0-Beta2-unsigned.apk |head -5
