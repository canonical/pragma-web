#!/bin/bash
set -euo pipefail

# Sets the identity Git records on the commits and tags the job makes.
#
# INPUTS:
# $1: name (required) - The committer name.
# $2: email (required) - The committer email.

name="${1:?name argument is required}"
email="${2:?email argument is required}"

git config --global user.email "$email"
git config --global user.name "$name"
