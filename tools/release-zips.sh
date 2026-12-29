#!/usr/bin/env bash
# Regenerate the 6 downloadable GLB release zips, update sizes in docs/pages,
# and optionally upload them to the latest GitHub release.
# Usage:
#   tools/release-zips.sh [--upload]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/exports/rel"
UPLOAD=0

for arg in "$@"; do
  case "$arg" in
    --upload) UPLOAD=1 ;;
    -h|--help)
      echo "Usage: tools/release-zips.sh [--upload]"
      exit 0
      ;;
  esac
done

mkdir -p "$OUT"
cd "$ROOT"

export_one() {
  local name="$1"
  shift
  local glb="$OUT/$name.glb"
  local zipf="$glb.zip"
  echo "Exporting $name..."
  node tools/export.mjs "$@" --out "$glb"
  rm -f "$zipf"
  zip -9 -j -q "$zipf" "$glb"
}

export_one barcelona-sagrada-familia --lon 2.1744 --lat 41.4036 --radius 500
export_one barcelona-eixample        --lon 2.1640 --lat 41.3930 --radius 500
export_one barcelona-old-town        --lon 2.1765 --lat 41.3835 --radius 500
export_one barcelona-gracia          --lon 2.1570 --lat 41.4025 --radius 500
export_one barcelona-barceloneta     --lon 2.1893 --lat 41.3795 --radius 500
export_one barcelona-whole-city-buildings --x 0 --z 0 --radius 5000 --no ground,trees

# Update displayed file sizes in README.md and download pages (EN/ES/CA)
node -e "
  const fs = require('node:fs');
  const out = '$OUT';
  const names = [
    'barcelona-sagrada-familia',
    'barcelona-eixample',
    'barcelona-old-town',
    'barcelona-gracia',
    'barcelona-barceloneta',
    'barcelona-whole-city-buildings',
  ];
  const fmt = (bytes, comma) => {
    const mb = bytes / 1e6;
    const s = mb >= 10 ? String(Math.round(mb)) : mb.toFixed(1);
    return comma ? s.replace('.', ',') : s;
  };
  const sizes = Object.fromEntries(names.map(n => [
    n,
    {
      zip: fs.statSync(out + '/' + n + '.glb.zip').size,
      glb: fs.statSync(out + '/' + n + '.glb').size,
    },
  ]));

  // README.md
  let readme = fs.readFileSync('$ROOT/README.md', 'utf8');
  for (const n of names) {
    const re = new RegExp('\\\\[[0-9.,]+ MB\\\\]\\\\((https://github\\\\.com/orbitaloop/barcelona-3d/releases/latest/download/' + n + '\\\\.glb\\\\.zip)\\\\)');
    readme = readme.replace(re, '[' + fmt(sizes[n].zip, false) + ' MB](\$1)');
  }
  fs.writeFileSync('$ROOT/README.md', readme);

  // download/index.html, es/index.html, ca/index.html
  const pages = [
    ['$ROOT/download/index.html', false, 'zipped', 'open'],
    ['$ROOT/es/index.html', true, 'comprimido', 'abierto'],
    ['$ROOT/ca/index.html', true, 'comprimit', 'obert'],
  ];
  for (const [file, comma, wZip, wOpen] of pages) {
    let html = fs.readFileSync(file, 'utf8');
    for (const n of names) {
      const re = new RegExp('<p class=\"size\">GLB, [0-9.,]+ MB ' + wZip + ', [0-9.,]+ MB ' + wOpen + '</p>(<a class=\"get\" href=\"https://github\\\\.com/orbitaloop/barcelona-3d/releases/latest/download/' + n + '\\\\.glb\\\\.zip\")');
      html = html.replace(re, '<p class=\"size\">GLB, ' + fmt(sizes[n].zip, comma) + ' MB ' + wZip + ', ' + fmt(sizes[n].glb, comma) + ' MB ' + wOpen + '</p>\$1');
    }
    fs.writeFileSync(file, html);
  }
  for (const n of names) {
    console.log(n + ': ' + fmt(sizes[n].zip, false) + ' MB zipped, ' + fmt(sizes[n].glb, false) + ' MB open');
  }
"

if [ "$UPLOAD" -eq 1 ]; then
  TAG="$(gh release view --json tagName --jq .tagName)"
  echo "Uploading 6 GLB zips to GitHub release $TAG..."
  gh release upload "$TAG" \
    "$OUT/barcelona-sagrada-familia.glb.zip" \
    "$OUT/barcelona-eixample.glb.zip" \
    "$OUT/barcelona-old-town.glb.zip" \
    "$OUT/barcelona-gracia.glb.zip" \
    "$OUT/barcelona-barceloneta.glb.zip" \
    "$OUT/barcelona-whole-city-buildings.glb.zip" \
    --clobber
  echo "Uploaded to release $TAG."
fi
