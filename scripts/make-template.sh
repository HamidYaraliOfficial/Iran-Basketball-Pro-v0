#!/usr/bin/env bash
# Regenerates android/apktool-template (decoded WebView shell) from android/app sources.
# Needs: JDK 11+, Android platform jar (API 23+), dx or d8, aapt2, zip, and tools/apktool_2.11.1.jar
# (all installable on Ubuntu: openjdk-21-jdk-headless libandroid-23-java dalvik-exchange aapt zip).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
APKTOOL="${APKTOOL:-$ROOT/tools/apktool_2.11.1.jar}"
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
SRC="$ROOT/android/app/src/main"
mkdir -p "$W/classes" "$W/dex" "$W/res"
javac --release 8 -Xlint:-options -cp "$ANDROID_JAR" -d "$W/classes" $(find "$SRC/java" -name '*.java')
DX="${DX:-/usr/lib/android-sdk/build-tools/debian/dx}"; if [ -x "$DX" ] || command -v dx >/dev/null; then ${DX} --dex --min-sdk-version=24 --output="$W/dex/classes.dex" "$W/classes"; else d8 --min-api 24 --output "$W/dex" $(find "$W/classes" -name '*.class'); fi
# a base manifest without attributes newer than the API-23 jar (the real manifest is restored below)
sed -e '/roundIcon/d' -e '/android:exported/d' -e 's/|density//' "$SRC/AndroidManifest.xml" > "$W/AndroidManifest.xml"
aapt2 compile --dir "$SRC/res" -o "$W/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest "$W/AndroidManifest.xml" --min-sdk-version 24 --target-sdk-version 34 --version-code 10000 --version-name 1.0.0 -o "$W/base.apk" "$W/res.zip"
(cd "$W/dex" && zip -q -j "$W/base.apk" classes.dex)
rm -rf "$ROOT/android/apktool-template"
java -jar "$APKTOOL" d -f -o "$ROOT/android/apktool-template" "$W/base.apk" >/dev/null
cp "$SRC/AndroidManifest.xml" "$ROOT/android/apktool-template/AndroidManifest.xml"
rm -rf "$ROOT/android/apktool-template/assets" "$ROOT/android/apktool-template/original"
echo "template ready: $(find "$ROOT/android/apktool-template/smali" -name '*.smali' | wc -l) smali files"
