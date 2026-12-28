#!/bin/bash
set -eu
node scripts/pack.mjs
sdk="${ANDROID_HOME:?Set ANDROID_HOME to your SDK with platform 36 and build tools 36.0.0}"
bt="$sdk/build-tools/36.0.0"
jar="$sdk/platforms/android-36/android.jar"
out=build/android
mkdir -p "$out/classes"
javac --release 8 -classpath "$jar" -d "$out/classes" native/android/Studio.java
"$bt/d8" --lib "$jar" --min-api 28 --output "$out" "$out"/classes/org/infinitecanvas/studio/*.class
"$bt/aapt2" link -I "$jar" --manifest native/android/AndroidManifest.xml -A build/assets -o "$out/base.apk"
(cd "$out" && zip -q base.apk classes.dex)
"$bt/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
if [ ! -f "$out/dev.p12" ]; then
 keytool -genkeypair -keystore "$out/dev.p12" -keyalg RSA -keysize 2048 -alias local -validity 3650 -dname "CN=Infinite Canvas local test" -storepass android
fi
"$bt/apksigner" sign --ks "$out/dev.p12" --ks-pass pass:android --out build/InfiniteCanvas-debug.apk "$out/aligned.apk"
"$bt/apksigner" verify build/InfiniteCanvas-debug.apk
