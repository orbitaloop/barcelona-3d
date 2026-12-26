#!/bin/zsh
# Rebuilds the city data from what is in raw/ (about 6 minutes). Writes plain .bin files: run `npm run pack` at the end.
cd "$(dirname "$0")"; P=../.venv/bin/python; for s in terrain parse_cadastre buildings ground street; do echo "== $s $(date +%T)"; $P $s.py || exit 1; done; echo "== done $(date +%T)"
