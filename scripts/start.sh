#!/bin/bash
# Run from source without installing. Pass --no-open to skip opening the browser.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HELPER="$ROOT/build/bin/portrait"
if [ ! -x "$HELPER" ] || [ "$ROOT/macos/Portrait.swift" -nt "$HELPER" ]; then
  "$ROOT/scripts/build.sh" --helper-only
fi
# Use the ChatGPT sign-in held by Codex CLI, never an API key from the shell.
unset OPENAI_API_KEY CODEX_API_KEY CODEX_THREAD_ID CODEX_INTERNAL_ORIGINATOR_OVERRIDE
export MASKREVEAL_PORTRAIT="$HELPER"
exec node "$ROOT/src/server.mjs" "$@"
