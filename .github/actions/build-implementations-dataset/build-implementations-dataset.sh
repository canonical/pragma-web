#!/bin/bash
set -euo pipefail

# Concatenates the implementation graph's Turtle files into one dataset file,
# for knowledge-graph ingestion, in sorted order so the output is
# deterministic. Each file is preceded by a comment naming it.
#
# INPUTS:
# $1: source (required) - The folder whose .ttl files make up the dataset.
# $2: file (required) - The dataset file to write.

source="${1:?source argument is required}"
artifact="${2:?file argument is required}"

: > "$artifact"
find "$source" -name '*.ttl' | LC_ALL=C sort | while read -r ttl; do
  {
    echo "# --- ${ttl}"
    cat "$ttl"
    echo
  } >> "$artifact"
done

if [ ! -s "$artifact" ]; then
  echo "Error: no .ttl files found under ${source}/; refusing to create an empty dataset."
  exit 1
fi
echo "Wrote $artifact from $(find "$source" -name '*.ttl' | wc -l) Turtle files."
