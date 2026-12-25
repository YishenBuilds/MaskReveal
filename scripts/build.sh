#!/bin/bash
# Build dist/MaskReveal.app from source.
#   scripts/build.sh                 the whole app
#   scripts/build.sh --helper-only   only build/bin/portrait (used by start.sh and tests)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ "$(uname -s)" = Darwin ] || { echo "MaskReveal builds on macOS only." >&2; exit 1; }
command -v swiftc >/dev/null || { echo "swiftc not found. Run: xcode-select --install" >&2; exit 1; }
TARGET="$(uname -m)-apple-macos11.0"
mkdir -p "$ROOT/build/bin"
swiftc -O -target "$TARGET" "$ROOT/macos/Portrait.swift" -o "$ROOT/build/bin/portrait"
[ "${1:-}" = --helper-only ] && exit 0

APP="$ROOT/dist/MaskReveal.app"
RES="$APP/Contents/Resources"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$RES/bin"
swiftc -O -target "$TARGET" "$ROOT/macos/Launcher.swift" -o "$APP/Contents/MacOS/MaskReveal"
cp "$ROOT/build/bin/portrait" "$RES/bin/portrait"
rm -rf "$ROOT/build/Studio.iconset"
mkdir -p "$ROOT/build/Studio.iconset"
for size in 16 32 128 256 512; do
  sips -z "$size" "$size" "$ROOT/macos/icon.png" --out "$ROOT/build/Studio.iconset/icon_${size}x${size}.png" >/dev/null
  double=$((size * 2))
  sips -z "$double" "$double" "$ROOT/macos/icon.png" --out "$ROOT/build/Studio.iconset/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$ROOT/build/Studio.iconset" -o "$RES/Studio.icns"
cp "$ROOT/macos/Info.plist" "$APP/Contents/Info.plist"
cp -R "$ROOT/macos/en.lproj" "$ROOT/macos/zh-Hans.lproj" "$RES/"
cp -R "$ROOT/src" "$ROOT/web" "$ROOT/assets" "$RES/"
cp "$ROOT/LICENSE" "$ROOT/THIRD_PARTY_NOTICES.md" "$RES/"

# Remember where this computer keeps the command line tools.
TOOL_PATH=""
for tool in node ffmpeg ffprobe codex; do
  found="$(command -v "$tool" || true)"
  [ -n "$found" ] || continue
  dir="$(dirname "$found")"
  case ":$TOOL_PATH:" in *":$dir:"*) ;; *) TOOL_PATH="${TOOL_PATH:+$TOOL_PATH:}$dir" ;; esac
done
printf '%s\n' "$TOOL_PATH" > "$RES/tool-path.txt"

# Ad-hoc signature for this computer; the app is not notarized by Apple.
codesign --force --sign - "$RES/bin/portrait"
codesign --force --sign - "$APP"
codesign --verify --strict "$APP"
echo "Built $APP"
