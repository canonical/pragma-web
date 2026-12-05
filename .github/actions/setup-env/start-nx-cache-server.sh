#!/bin/bash
set -euo pipefail

# Starts the local Nx remote cache server in the background and points Nx at it
# for the rest of the job. The server serves /tmp/nx-remote-cache, which the
# cache step of this action restores and nx-cache-save saves.
#
# OUTPUTS:
# $GITHUB_ENV: NX_SELF_HOSTED_REMOTE_CACHE_SERVER and
#   NX_SELF_HOSTED_REMOTE_CACHE_ACCESS_TOKEN, read by every later Nx command.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

bun "$SCRIPT_DIR/nx-cache-server.ts" &
sleep 1
echo "NX_SELF_HOSTED_REMOTE_CACHE_SERVER=http://localhost:9876" >> "$GITHUB_ENV"
echo "NX_SELF_HOSTED_REMOTE_CACHE_ACCESS_TOKEN=local" >> "$GITHUB_ENV"
