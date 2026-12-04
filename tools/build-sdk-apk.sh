#!/usr/bin/env bash
set -euo pipefail
# Official Android platform tools only. No Gradle or Maven dependencies.
sdk="${ANDROID_HOME:?ANDROID_HOME is required}"
bt="$sdk/build-tools/36.0.0"
jar="$sdk/platforms/android-36/android.jar"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" "$work/dex" android-checkpoint
"$bt/aapt2" compile --dir android/app/src/main/res -o "$work/resources.zip"
"$bt/aapt2" link -I "$jar" --manifest android/sdk-only/AndroidManifest.xml \
 --min-sdk-version 26 --target-sdk-version 36 --version-code 1 --version-name 0.1.0-debug-preview \
 --debug-mode -A dist -o "$work/unsigned.apk" "$work/resources.zip"
javac -source 8 -target 8 -encoding UTF-8 -classpath "$jar" -d "$work/classes" android/sdk-only/MainActivity.java
find "$work/classes" -name '*.class' -print > "$work/classes.txt"
"$bt/d8" --lib "$jar" --min-api 26 --output "$work/dex" @"$work/classes.txt"
(cd "$work/dex" && zip -q -j "$work/unsigned.apk" classes.dex)
"$bt/zipalign" -P 16 -f 4 "$work/unsigned.apk" "$work/aligned.apk"
# Ephemeral debug key only; never export signing secrets.
keytool -genkeypair -keystore "$work/debug.jks" -storepass android -keypass android -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null
"$bt/apksigner" sign --ks "$work/debug.jks" --ks-pass pass:android --key-pass pass:android --ks-key-alias androiddebugkey --out android-checkpoint/INFINITY-First-Adventure.apk "$work/aligned.apk"
APK=android-checkpoint/INFINITY-First-Adventure.apk
"$bt/zipalign" -c -P 16 4 "$APK"
python3 tools/verify-apk.py "$APK" > android-checkpoint/APK_VERIFICATION.json
"$bt/apksigner" verify --verbose --print-certs "$APK" > android-checkpoint/SIGNATURE.txt
"$bt/aapt2" dump badging "$APK" > android-checkpoint/BADGING.txt
"$ANDROID_HOME/cmdline-tools/latest/bin/apkanalyzer" manifest permissions "$APK" > android-checkpoint/PERMISSIONS.txt
if grep -q 'android.permission.INTERNET' android-checkpoint/PERMISSIONS.txt; then echo "Unexpected network permission"; exit 1; fi
git rev-parse HEAD > android-checkpoint/COMMIT.txt
(cd android-checkpoint && sha256sum * > SHA256SUMS.txt && sha256sum -c SHA256SUMS.txt)
