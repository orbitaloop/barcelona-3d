#!/usr/bin/env bash
# Sync 3D landmark scripts and built assets from malparit-bcn into barcelona-3d.
# Usage:
#   tools/sync-landmarks.sh [--push] [--release] [path/to/malparit-bcn]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PUSH=0
RELEASE=0
SRC=""

for arg in "$@"; do
  case "$arg" in
    --push) PUSH=1 ;;
    --release) RELEASE=1 ;;
    -h|--help)
      echo "Usage: tools/sync-landmarks.sh [--push] [--release] [path/to/malparit-bcn]"
      exit 0
      ;;
    *) SRC="$arg" ;;
  esac
done

SRC="${SRC:-${MALPARIT_DIR:-$ROOT/../malparit-bcn}}"

if [ ! -f "$SRC/public/assets/landmarks/landmarks.json" ]; then
  echo "Error: cannot find landmarks.json in $SRC" >&2
  exit 1
fi

echo "Syncing landmarks from $SRC -> $ROOT"

# 1. Sync landmark pipeline scripts (keep other pipeline files untouched)
rsync -a --delete \
  --include='landmarks*' \
  --exclude='*' \
  "$SRC/pipeline/" "$ROOT/pipeline/"

# 2. Sync built landmark assets (exclude Malparit-only *-small.webp variants)
rsync -a --delete \
  --exclude='*-small.webp' \
  --exclude='.DS_Store' \
  "$SRC/public/assets/landmarks/" "$ROOT/public/assets/landmarks/"

# 3. Update monument counts in README.md and docs/credits/landmarks.md
COUNT="$(node -e "
  const fs = require('node:fs');
  const data = JSON.parse(fs.readFileSync('$ROOT/public/assets/landmarks/landmarks.json', 'utf8'));
  const n = data.landmarks.length;
  const glbs = fs.readdirSync('$ROOT/public/assets/landmarks').filter(f => f.endsWith('.glb') && f !== 'far.glb').length;

  const readmePath = '$ROOT/README.md';
  const readme = fs.readFileSync(readmePath, 'utf8');
  const nextReadme = readme.replace(/\b\d+ monuments\b/, n + ' monuments');
  if (nextReadme !== readme) fs.writeFileSync(readmePath, nextReadme);

  const llmsPath = '$ROOT/public/llms.txt';
  if (fs.existsSync(llmsPath)) {
    const llms = fs.readFileSync(llmsPath, 'utf8');
    const nextLlms = llms.replace(/\b\d+ monuments\b/, n + ' monuments');
    if (nextLlms !== llms) fs.writeFileSync(llmsPath, nextLlms);
  }

  const creditsPath = '$ROOT/docs/credits/landmarks.md';
  if (fs.existsSync(creditsPath)) {
    const credits = fs.readFileSync(creditsPath, 'utf8');
    const nextCredits = credits.replace(/\(\d+ files in \`public\/assets\/landmarks\/\`\)/, '(' + glbs + ' files in \`public/assets/landmarks/\`)');
    if (nextCredits !== credits) fs.writeFileSync(creditsPath, nextCredits);
  }

  console.log(n);
")"

echo "Synced $COUNT landmarks. Running typecheck and tests..."
cd "$ROOT"
npm run typecheck
npm run test

if [ "$RELEASE" -eq 1 ]; then
  if [ "$PUSH" -eq 1 ]; then
    bash "$ROOT/tools/release-zips.sh" --upload
  else
    bash "$ROOT/tools/release-zips.sh"
  fi
fi

echo ""
echo "Git status:"
git status -s

if [ "$PUSH" -eq 1 ]; then
  if [ -z "$(git status --porcelain)" ]; then
    echo "Nothing to commit: barcelona-3d is already up to date."
    exit 0
  fi
  git add pipeline/ public/assets/landmarks/ README.md public/llms.txt docs/credits/landmarks.md download/index.html es/index.html ca/index.html
  git commit -m "Sync $COUNT 3D landmarks from malparit-bcn"
  git push origin main
  echo "Pushed to origin/main."
fi
