#!/bin/bash
# Fail if the repository contains personal paths, addresses, secrets or media metadata.
exec node "$(dirname "$0")/check-private.mjs" "$@"
