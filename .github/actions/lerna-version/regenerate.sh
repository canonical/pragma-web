#!/bin/bash

# Regenerates this repository's release data for a new version, before the
# version commit is made. Called by bump.sh; the one script of this action that
# differs between repositories.
#
# Here: the implementation graph data, so the tagged commit carries
# ds:version / ds:versionedLink for this release.
# INPUTS:
# $1: version (required) - The new version number, without tag prefix.

set -euo pipefail

bun scripts/collect-implementations.ts --version "${1:?version argument is required}"
