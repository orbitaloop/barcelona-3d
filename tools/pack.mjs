/** Compresses the three biggest files of the city: public/data/*.bin -> *.binz, the only form that is in the repository. Run it after the pipeline.
 *  node tools/pack.mjs          pack, then remove the .bin files
 *  node tools/pack.mjs --undo   write the plain .bin files again (docs/DATA.md), to read them with another program or to run a part of the pipeline */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { order } from '../src/world/ground-order.mjs'
const D = fileURLToPath(new URL('../public/data/', import.meta.url)), FILES = ['ground', 'buildings', 'marks']
/** the pieces of ground.bin in the order of src/world/ground-order.mjs, or back */
export function reorder(a, back) {
  const o = Buffer.from(a)
  for (const [, , at, n] of JSON.parse(readFileSync(D + 'ground.json', 'utf8')).index) { const cut = b => new Uint8Array(b.subarray(at, at + n)).buffer, q = order(cut(a), back); o.set(new Uint8Array(q), at); if (!back && !Buffer.from(order(cut(o), true)).equals(a.subarray(at, at + n))) throw new Error('ground.bin: a piece does not come back the same') }
  return o
}
/** plain content of a packed file */
export const plain = n => { const b = gunzipSync(readFileSync(`${D}${n}.binz`)); return n === 'ground' ? reorder(b, true) : b }
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const n of FILES) {
  const f = D + n + '.bin'
  if (process.argv.includes('--undo')) { writeFileSync(f, plain(n)); console.log(f) }
  else if (existsSync(f)) { const b = readFileSync(f), z = gzipSync(n === 'ground' ? reorder(b, false) : b, { level: 9 }); writeFileSync(f + 'z', z); rmSync(f); console.log(n, (b.length / 1e6).toFixed(1), '->', (z.length / 1e6).toFixed(1), 'MB') } else console.log(n, 'nothing to do')
}
