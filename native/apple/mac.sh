#!/bin/bash
set -eu
node scripts/pack.mjs
app="build/Infinite Canvas.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources"
cp build/assets/index.html "$app/Resources"
cat >"$app/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>org.infinitecanvas.studio</string>
<key>CFBundleName</key><string>Infinite Canvas</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleExecutable</key><string>Studio</string>
<key>CFBundleShortVersionString</key><string>0.3.0</string>
<key>CFBundleVersion</key><string>3</string>
<key>NSCameraUsageDescription</key><string>Include your camera when you choose to record a presentation.</string>
<key>NSMicrophoneUsageDescription</key><string>Record spoken feedback with your drawing.</string>
</dict></plist>
PLIST
swiftc -parse-as-library -O native/apple/Studio.swift -o "$app/MacOS/Studio"
codesign --force --sign - "build/Infinite Canvas.app"
codesign --verify --strict "build/Infinite Canvas.app"
