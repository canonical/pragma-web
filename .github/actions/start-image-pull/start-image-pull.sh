#!/bin/bash
set -euo pipefail

# Starts `podman pull` of the Playwright image in the background, then one
# empty run of it, and returns at
# once, so the pull runs while setup-env installs the toolchain and the
# dependencies. The pull writes "<exit code> <seconds>" to a status file when
# it ends; bun run test:browser waits for that file (or for the process to
# disappear) before it starts the container. A failed pull is not an error
# here: the container run then pulls the image itself.
#
# INPUTS:
# $1: image_file (required) - JSON file whose `image` field is the image reference.
# OUTPUTS:
# $GITHUB_ENV: PLAYWRIGHT_IMAGE_PULL_PID and PLAYWRIGHT_IMAGE_PULL_STATUS.

image_file="${1:?image_file argument is required}"
image=$(jq -r '.image' "$image_file")
status="${RUNNER_TEMP:-/tmp}/playwright-image-pull.status"
log="${RUNNER_TEMP:-/tmp}/playwright-image-pull.log"
rm -f "$status"

(
  started=$(date +%s)
  # After the pull, one empty run with the same user mapping as
  # test:browser's: rootless Podman copies the image's layers for a new
  # mapping on its first run (about 20 s on a hosted runner), so that copy
  # also happens here, during setup.
  if podman pull --quiet "$image" > "$log" 2>&1 &&
    podman run --rm --userns=keep-id "$image" true >> "$log" 2>&1; then
    code=0
  else
    code=$?
  fi
  echo "$code $(( $(date +%s) - started ))" > "$status"
) > /dev/null 2>&1 &

echo "Pulling $image in the background (pid $!)."
echo "PLAYWRIGHT_IMAGE_PULL_PID=$!" >> "${GITHUB_ENV:-/dev/stdout}"
echo "PLAYWRIGHT_IMAGE_PULL_STATUS=$status" >> "${GITHUB_ENV:-/dev/stdout}"
