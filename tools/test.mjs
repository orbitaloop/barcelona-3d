/** Checks without a browser: coordinates, city files, exports. node tools/test.mjs */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fromLonLat, toLonLat } from '../src/core/geo.mjs'
import { buildings, geojson, glb, terrain } from './export.mjs'
import { plain } from './pack.mjs'
const D = new URL('../public/', import.meta.url), json = f => JSON.parse(readFileSync(new URL(f, D), 'utf8')), ok = s => console.log('ok', s)
{ // values computed with PROJ
  for (const [lon, lat, x, n] of [[2.1744, 41.4036, 376.746, 1839.9], [2.2, 41.37, 2482.149, -1910.394], [2.145, 41.415, -2068.235, 3129.354]]) { const p = fromLonLat(lon, lat), q = toLonLat(p.x, p.z); assert.ok(Math.hypot(p.x - x, -p.z - n) < .01); assert.ok(Math.abs(q.lon - lon) + Math.abs(q.lat - lat) < 1e-8) } ok('longitude and latitude')
}
{ for (const [n, m] of [['ground', 'data/ground.json'], ['buildings', 'data/buildings.json']]) { const b = plain(n), I = json(m).index, end = Math.max(...I.map(i => i[2] + i[3])); assert.equal(end, b.length, n) } assert.equal(plain('marks').length % 16, 0); assert.equal(readFileSync(new URL('data/trees.bin', D)).length % 6, 0); ok('packed files') }
{ const g = json('data/graph.json'); for (const e of g.edges) assert.ok(g.nodes[e[0]] && g.nodes[e[1]] && e[6].length >= 4 && g.names[e[5]] !== undefined); for (const e of g.walk.edges) assert.ok(g.walk.nodes[e[0]] && g.walk.nodes[e[1]]); ok(`graph: ${g.edges.length} streets`) }
{ for (const l of json('assets/landmarks/landmarks.json').landmarks) assert.ok(existsSync(new URL('assets/landmarks/' + l.file, D)), l.file); ok('monuments') }
{ const all = buildings(0, 0, 1e9); assert.ok(all.length > 5e4); for (const b of all) assert.ok(b.top > b.base && b.style < 10 && b.rings[0].length >= 3); ok(`${all.length} building parts`) }
{ const h = terrain(); assert.ok(h(0, 0) > 10 && h(0, 0) < 30); const g = geojson(376, -1700, 200); assert.ok(g.features.length > 50); for (const f of g.features) { const r = f.geometry.coordinates[0]; assert.deepEqual(r[0], r.at(-1)); assert.ok(f.properties.height > 0) } const e = await glb(376, -1840, 150, { split: true }); assert.equal(Buffer.from(e.bytes.slice(0, 4)).toString(), 'glTF'); assert.ok(e.stats.landmarks === 1 && e.stats.trees > 50); ok('exports') }
