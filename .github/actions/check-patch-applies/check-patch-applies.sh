#!/bin/bash
set -euo pipefail

# Fails unless bun.lock records the patch of a dependency. Bun silently skips a
# patch whose version no longer resolves, so a dependency bump can drop it with
# nothing in the install log.
#
# INPUTS:
# $1: dependency (required) - The patched dependency, as name@version.

dependency="${1:?dependency argument is required}"
entry="\"${dependency}\": \"patches/${dependency}.patch\""

if ! grep -qF "$entry" bun.lock; then
  echo "::error::bun.lock does not record the patch of ${dependency} (${entry}); the patch no longer applies."
  exit 1
fi
echo "bun.lock records the patch of ${dependency}."
