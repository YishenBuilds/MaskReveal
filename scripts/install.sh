#!/bin/bash
# Check this Mac, install what is missing (after asking), build and install MaskReveal.
# Safe to run again. Never uses sudo and never edits your shell settings.
#   scripts/install.sh [--dest DIR] [--yes] [--open | --no-open]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$HOME/Applications"
YES=0
OPEN=ask
ID=io.github.yishenbuilds.MaskReveal
while [ $# -gt 0 ]; do
  case "$1" in
    --dest) [ $# -ge 2 ] || { echo "--dest needs a folder" >&2; exit 2; }; DEST="$2"; shift ;;
    --yes) YES=1 ;;
    --open) OPEN=yes ;;
    --no-open) OPEN=no ;;
    -h|--help) sed -n '2,4p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done

if defaults read -g AppleLanguages 2>/dev/null | sed -n 2p | grep -q '"\{0,1\}zh'; then UI=zh; else UI=en; fi
say() { if [ "$UI" = zh ]; then echo "$1"; else echo "$2"; fi; }
ask() {
  [ "$YES" = 1 ] && return 0
  [ -t 0 ] || return 1
  local answer
  read -r -p "$(say "$1" "$2") [y/N] " answer
  [[ "$answer" =~ ^[Yy] ]]
}

[ "$(uname -s)" = Darwin ] || { say "目前只支持 macOS。" "Only macOS is supported for now."; exit 1; }
VERSION="$(sw_vers -productVersion)"
ARCH="$(uname -m)"
say "系统：macOS ${VERSION}（${ARCH}）" "System: macOS $VERSION ($ARCH)"
[ "${VERSION%%.*}" -ge 11 ] || { say "需要 macOS 11 或更高版本。" "macOS 11 or later is required."; exit 1; }
if [ "${VERSION%%.*}" != 26 ] || [ "$ARCH" != arm64 ]; then
  say "提示：目前只在 macOS 26 / Apple 芯片上测试过。" "Note: only tested on macOS 26 with Apple silicon."
fi

if ! xcode-select -p >/dev/null 2>&1 || ! command -v swiftc >/dev/null; then
  say "缺少苹果命令行工具（用于编译）。请运行 xcode-select --install，装完后再运行本脚本。" \
      "Apple's Command Line Tools are missing. Run: xcode-select --install, then run this script again."
  exit 1
fi

node_ok() { command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -ge 22 ]; }
ffmpeg_ok() { command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null; }
codex_ok() { command -v codex >/dev/null; }

need() { # name, check, brew arguments...
  local name="$1" test="$2"; shift 2
  if "$test"; then say "已就绪：$name" "Ready: $name"; return; fi
  say "缺少：$name" "Missing: $name"
  if ! command -v brew >/dev/null; then
    say "请先按 https://brew.sh 安装 Homebrew，再运行本脚本；或自行安装 ${name}。" \
        "Install Homebrew first (https://brew.sh) and run this script again, or install $name yourself."
    exit 1
  fi
  say "将运行：brew $*" "About to run: brew $*"
  ask "现在安装吗？" "Install now?" || { say "已停止，没有安装任何东西。" "Stopped. Nothing was installed for this item."; exit 1; }
  brew "$@"
  hash -r
  "$test" || { say "$name 仍不可用，请检查上面的输出。" "$name is still unavailable; check the output above."; exit 1; }
}
need "Node.js 22+" node_ok install node
need "FFmpeg" ffmpeg_ok install ffmpeg
need "Codex CLI" codex_ok install --cask codex

if codex login status >/dev/null 2>&1; then
  say "已就绪：Codex 已登录" "Ready: signed in to Codex"
else
  say "Codex 还没有登录。用你自己的账号运行 codex login。" "Codex is not signed in. Run codex login with your own account."
  if [ "$YES" = 0 ] && ask "现在登录吗（会打开浏览器）？" "Sign in now (opens a browser)?"; then
    codex login || say "登录未完成，稍后可再运行 codex login。" "Sign-in did not finish; run codex login later."
  fi
fi

"$ROOT/scripts/build.sh"

TARGET="$DEST/MaskReveal.app"
mkdir -p "$DEST"
if [ -e "$TARGET" ]; then
  current="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$TARGET/Contents/Info.plist" 2>/dev/null || true)"
  [ "$current" = "$ID" ] || { say "$TARGET 是另一个应用，没有覆盖。" "$TARGET is a different app; it was not overwritten."; exit 1; }
  rm -rf "$TARGET"
fi
ditto "$ROOT/dist/MaskReveal.app" "$TARGET"
say "已安装到 $TARGET" "Installed to $TARGET"
if [ "$OPEN" = yes ] || { [ "$OPEN" = ask ] && [ "$YES" = 0 ] && ask "现在打开吗？" "Open it now?"; }; then
  open "$TARGET"
else
  say "双击上面的应用即可使用。" "Double-click the app to use it."
fi
