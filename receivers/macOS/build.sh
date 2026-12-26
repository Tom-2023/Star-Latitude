#!/bin/sh
# Local Xcode build only. Developer ID and notarization are release tasks.
set -eu
cd "$(dirname "$0")"
mode="swift"
case "$#" in
  0) ;;
  1) [ "$1" = "--objc" ] || { printf '%s\n' 'usage: sh build.sh [--objc]' >&2; exit 2; }
     mode="objc" ;;
  *) printf '%s\n' 'usage: sh build.sh [--objc]' >&2; exit 2 ;;
esac
dest="../../out/macOS"
if [ "$mode" = "objc" ]; then dest="$dest/objc"; fi
app="$dest/Star Latitude Display.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
plutil -lint Info.plist
cp Info.plist "$app/Contents/"
cp Display.icns "$app/Contents/Resources/"
for cpu in arm64 x86_64
do
  if [ "$mode" = "objc" ]; then
    xcrun --sdk macosx clang -fobjc-arc -fblocks -target "$cpu-apple-macos12.0" -O2 \
      -framework Foundation -framework AppKit -framework WebKit Display.m -o "$dest/Display-$cpu"
  else
    xcrun --sdk macosx swiftc -swift-version 5 -target "$cpu-apple-macos12.0" -O \
      -framework AppKit -framework WebKit Display.swift -o "$dest/Display-$cpu"
  fi
done
xcrun lipo -create "$dest/Display-arm64" "$dest/Display-x86_64" -output "$app/Contents/MacOS/Display"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
printf '%s\n' "$app"
