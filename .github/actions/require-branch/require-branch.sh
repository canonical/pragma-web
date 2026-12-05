#!/bin/bash
set -euo pipefail

# Fails unless the workflow runs on the expected branch.
#
# INPUTS:
# $1: ref (required) - The ref the workflow runs on.
# $2: expected (required) - The full ref the workflow may run on.

ref="${1:?ref argument is required}"
expected="${2:?expected argument is required}"

if [[ "$ref" != "$expected" ]]; then
  echo "::error::This workflow can only run on $expected; it ran on $ref."
  exit 1
fi
