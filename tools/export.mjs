/** Cuts a piece of the city out for another program.
 *  node tools/export.mjs --lon 2.1744 --lat 41.4036 --radius 300 --out exports/sagrada.glb       Blender, Unity, Godot, Unreal...
 *  node tools/export.mjs --lon 2.1744 --lat 41.4036 --radius 300 --out exports/sagrada.geojson   QGIS, Mapbox, deck.gl...
 *  Instead of --lon --lat: --x --z in city metres. Options for GLB: --split (one object per building, with its year, floors and style in the custom properties), --no trees,ground,landmarks,buildings
 *  GLB: metres, y up, the origin is the centre of the piece at the altitude of its ground. Plain coloured volumes: the facades of the browser version are made by shaders and do not travel. */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import earcut from 'earcut'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dequantize } from '@gltf-transform/functions'
import { MeshoptDecoder } from 'meshoptimizer'
import { fromLonLat, toLonLat } from '../src/core/geo.mjs'
import { plain } from './pack.mjs'
const PUB = fileURLToPath(new URL('../public/', import.meta.url)), json = f => JSON.parse(readFileSync(PUB + f, 'utf8')), CH = 250, CURB = .13
export const STYLES = ['Eixample before 1937', 'old town', '1937-1959', '1960-1980', '1981-2003', 'contemporary', 'offices', 'industrial', 'courtyard extension', 'public building']
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c } return c }
const lin = h => [16, 8, 0].map(s => ((h >> s & 255) / 255) ** 2.2)
const aligned = b => new Uint8Array(b).buffer, copy = (T, buf, at, n) => new T(buf.slice(at, at + n * T.BYTES_PER_ELEMENT))

/** every building part whose first corner is within r metres: { rings: [[[x, z]...]...], base, top, under, floors, year, style, walls: [[x0, z0, x1, z1, foot or null]...] } */
export function buildings(x, z, r) {
  const { index } = json('data/buildings.json'), B = aligned(plain('buildings')), out = []
  for (const [i, j, off] of index) {
    const ox = (i + .5) * CH, oz = -(j + .5) * CH; if (Math.hypot(ox - x, oz - z) > r + 260) continue
    const [n, nr, nv, nw] = copy(Uint32Array, B, off, 4); let p = off + 16; const P = copy(Int16Array, B, p, n * 8); p += n * 16; const rl = copy(Uint16Array, B, p, nr); p += nr * 2; const V = copy(Int16Array, B, p, nv * 2); p += nv * 4; const W = copy(Int16Array, B, p, nw * 4); p += nw * 8; const T = copy(Int16Array, B, p, nw * 2)
    let ring = 0, v = 0; const parts = []
    for (let k = 0; k < n; k++) { const q = P.subarray(k * 8, k * 8 + 8), rings = []; for (let a = 0; a < q[6]; a++) { const o = []; for (let b = 0; b < rl[ring]; b++, v++) o.push([ox + V[2 * v] / 50, oz - V[2 * v + 1] / 50]); rings.push(o); ring++ } parts.push({ rings, base: q[0] / 50, top: q[1] / 50, floors: q[2], style: q[3], year: q[4], parcel: `${i}_${j}_${q[5] & 65535}`, under: q[7] / 50, walls: [] }) }
    for (let k = 0; k < nw; k++) parts[T[2 * k]].walls.push([ox + W[4 * k] / 50, oz - W[4 * k + 1] / 50, ox + W[4 * k + 2] / 50, oz - W[4 * k + 3] / 50, T[2 * k + 1] === -32768 ? null : T[2 * k + 1] / 50])
    out.push(...parts.filter(q => Math.hypot(q.rings[0][0][0] - x, q.rings[0][0][1] - z) <= r))
  }
  return out
}
/** height of the ground above the sea, without kerbs (same triangles as src/world/ground.ts) */
export function terrain() {
  const T = json('data/ground.json').terrain, H = new Uint16Array(aligned(readFileSync(PUB + 'data/terrain.bin')))
  return (x, z) => { const a = (x - T.x0) / T.cell, b = (-z - T.y0) / T.cell, i = Math.max(0, Math.min(T.nx - 2, Math.floor(a))), j = Math.max(0, Math.min(T.ny - 2, Math.floor(b))), u = a - i, v = b - j, k = j * T.nx + i, A = H[k], B = H[k + 1], C = H[k + T.nx], D = H[k + T.nx + 1]; return ((u >= v ? A + (B - A) * u + (D - B) * v : A + (D - C) * u + (C - A) * v) - T.zero) / T.scale }
}
export function geojson(x, z, r) {
  const ll = ([a, b]) => { const g = toLonLat(a, b); return [+g.lon.toFixed(7), +g.lat.toFixed(7)] }
  return { type: 'FeatureCollection', attribution: 'Derived from data of the Dirección General del Catastro, not official cadastral information', features: buildings(x, z, r).map(b => ({ type: 'Feature', properties: { height: +(b.top - b.base).toFixed(2), base_altitude: +b.base.toFixed(2), min_height: b.under ? +(b.under - b.base).toFixed(2) : 0, floors: b.floors, year: b.year || null, style: STYLES[b.style] }, geometry: { type: 'Polygon', coordinates: b.rings.map((q, i) => { const c = q.map(ll); let s = 0; c.forEach((p, k) => { const n = c[(k + 1) % c.length]; s += p[0] * n[1] - n[0] * p[1] }); if (s > 0 !== (i === 0)) c.reverse(); return [...c, c[0]] }) } })) }
}
/** triangles with flat normals and a colour per vertex */
class Mesh3 {
  p = []; n = []; c = []
  tri(a, b, c, col) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-9) return; for (const q of [a, b, c]) { this.p.push(...q); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(...col) } }
  /** the same, turned so that the normal looks along d */
  face(a, b, c, d, col) { const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]; if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) this.tri(a, c, b, col); else this.tri(a, b, c, col) }
}
const WALL = [0xd3bd97, 0xc9ab8c, 0xbfb39d, 0xb0806a, 0xc0beb6, 0xd0d3d5, 0x98aab6, 0xa8a499, 0xc0b9ac, 0xcaac8e].map(lin), ROOF = lin(0xa5705a), GROUND = [0x4a4a4c, 0xa9a59c, 0xa39f98, 0xb3aea4, 0xb0aaa0, 0xc4a77d, 0x6f8a4a, 0xdcc79a, 0x9c9a95, 0x8a4a3c, 0xb5b2ab, 0x6e6a66, 0, 0xa08c7a, 0x6d7a55, 0x4d9fb8].map(lin), LOW = new Set([0, 9, 12, 14, 15]), UP = [0, 1, 0]
export async function glb(x, z, r, { split = false, no = [] } = {}) {
  const h = terrain(), y0 = h(x, z), at = (a, y, b) => [a - x, y - y0, b - z], doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('Barcelona'), mat = doc.createMaterial('city').setRoughnessFactor(.9).setMetallicFactor(0)
  doc.getRoot().getAsset().copyright = '© OpenStreetMap contributors (ODbL), Dirección General del Catastro, Ajuntament de Barcelona (CC BY 4.0), CC BY 4.0 scne.es'
  const add = (name, m, extras) => { if (!m.p.length) return; const A = (t, a) => doc.createAccessor().setType(t).setArray(new Float32Array(a)).setBuffer(buf), node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(doc.createPrimitive().setAttribute('POSITION', A('VEC3', m.p)).setAttribute('NORMAL', A('VEC3', m.n)).setAttribute('COLOR_0', A('VEC3', m.c)).setMaterial(mat))); if (extras) node.setExtras(extras); scene.addChild(node) }
  const L = json('assets/landmarks/landmarks.json').landmarks, holes = no.includes('landmarks') ? [] : L.flatMap(l => l.exclude), stats = {}
  if (!no.includes('buildings')) {
    const all = new Mesh3(), by = new Map(); let count = 0
    for (const b of buildings(x, z, r)) {
      const [fx, fz] = b.rings[0][0]; if (holes.some(q => inside(q, fx, fz))) continue; count++; let m = all; if (split) { m = by.get(b.parcel)?.m; if (!m) by.set(b.parcel, { m: m = new Mesh3(), b }) ; else if (b.top > by.get(b.parcel).b.top) by.get(b.parcel).b = b }
      const t = .82 + (parseInt(b.parcel.split('_')[2]) % 97) / 97 * .3, col = WALL[b.style].map(c => c * t)
      for (const [a, c, d, e, foot] of b.walls) { const lo = foot ?? b.base - 2, o = [c - e, 0, d - a]; m.face(at(a, lo, c), at(d, lo, e), at(d, b.top, e), o, col); m.face(at(a, lo, c), at(d, b.top, e), at(a, b.top, c), o, col) }
      const v = [], hs = []; b.rings.forEach((q, i) => { if (i) hs.push(v.length / 2); for (const p of q) v.push(...p) }); const t3 = earcut(v, hs), P = (k, y) => at(v[2 * k], y, v[2 * k + 1]); for (let k = 0; k < t3.length; k += 3) { m.face(P(t3[k], b.top), P(t3[k + 1], b.top), P(t3[k + 2], b.top), UP, ROOF); if (b.under) m.face(P(t3[k], b.under), P(t3[k + 1], b.under), P(t3[k + 2], b.under), [0, -1, 0], col) }
    }
    if (split) for (const [k, { m, b }] of by) add('building_' + k, m, { year: b.year, floors: b.floors, style: STYLES[b.style], height: +(b.top - b.base).toFixed(2) }); else add('buildings', all); stats.buildings = split ? by.size : count
  }
  if (!no.includes('ground')) {
    const m = new Mesh3(), G = aligned(plain('ground')), near = (a, b) => Math.hypot(a - x, b - z) <= r + 12
    for (const [i, j, off] of json('data/ground.json').index) {
      const ox = (i + .5) * CH, oz = -(j + .5) * CH; if (Math.hypot(ox - x, oz - z) > r + 260) continue; const [nv, ni, nk, , fl] = copy(Uint32Array, G, off, 5); let p = 20
      const I = copy(fl & 1 ? Uint32Array : Uint16Array, G, off + p, ni); p = Math.ceil((p + ni * (fl & 1 ? 4 : 2)) / 4) * 4; const V = copy(Int16Array, G, off + p, nv * 2); p += nv * 4; const K = copy(Int16Array, G, off + p, nk * 4); p += nk * 8; const mt = new Uint8Array(G, off + p, nv), X = k => ox + V[2 * k] / 100, Z = k => oz - V[2 * k + 1] / 100, Y = k => (mt[k] & 15) === 12 ? (h(X(k), Z(k)) < 4 ? 0 : h(X(k), Z(k)) - .05) : h(X(k), Z(k)) + (LOW.has(mt[k]) ? 0 : CURB)
      for (let k = 0; k < ni; k += 3) { const [a, b, c] = [I[k], I[k + 1], I[k + 2]]; if (near((X(a) + X(b) + X(c)) / 3, (Z(a) + Z(b) + Z(c)) / 3)) m.face(at(X(a), Y(a), Z(a)), at(X(b), Y(b), Z(b)), at(X(c), Y(c), Z(c)), UP, (mt[a] & 15) === 12 ? lin(0x2f6f8c) : GROUND[mt[a] & 15]) }
      for (let k = 0; k < nk - (fl >> 1); k++) { const a = ox + K[4 * k] / 100, b = oz - K[4 * k + 1] / 100, c = ox + K[4 * k + 2] / 100, d = oz - K[4 * k + 3] / 100; if (!near(a, b)) continue; const e = h(a, b), f = h(c, d), o = [d - b, 0, a - c]; m.face(at(a, e, b), at(c, f, d), at(c, f + CURB, d), o, GROUND[10]); m.face(at(a, e, b), at(c, f + CURB, d), at(a, e + CURB, b), o, GROUND[10]) }
    }
    // a dark floor closes the courtyards and light shafts that the map leaves open. Near the shore it stays under the water, which is at 0
    for (let a = -r; a < r; a += 25) for (let b = -r; b < r; b += 25) { if (Math.hypot(a + 12, b + 12) > r) continue; const q = (u, v) => { const t = h(x + u, z + v); return at(x + u, t < 1 ? -6 : t < 4 ? -.4 : t - .35, z + v) }; m.face(q(a, b), q(a + 25, b), q(a + 25, b + 25), UP, lin(0x5b544c)); m.face(q(a, b), q(a + 25, b + 25), q(a, b + 25), UP, lin(0x5b544c)) }
    add('ground', m); stats.groundTriangles = m.p.length / 9
  }
  if (!no.includes('trees')) {
    const m = new Mesh3(), T = readFileSync(PUB + 'data/trees.bin'), bark = lin(0x7a6a55), SH = [[.36, .42], [.34, .4], [.3, .16], [.34, .14], [.42, .2], [.14, .46], [.38, .34], [.42, .34], [.34, .36]], LEAF = [0x6f8f3e, 0x5f8440, 0x6d8a45, 0x6d8a45, 0x4f7440, 0x3f5f38, 0x7a8f5a, 0x74934a, 0x3f6f35].map(lin); let n = 0
    const lathe = (cx, cz, prof, col) => { const N = 7; for (let k = 0; k + 1 < prof.length; k++) for (let i = 0; i < N; i++) { const q = ([ra, y], a) => [cx + Math.cos(a) * ra, y, cz + Math.sin(a) * ra], a = i / N * 6.2832, b = (i + 1) / N * 6.2832, o = [Math.cos((a + b) / 2), (prof[k][0] - prof[k + 1][0]) / (prof[k + 1][1] - prof[k][1] || 1), Math.sin((a + b) / 2)], [A, B, C, D] = [q(prof[k], a), q(prof[k], b), q(prof[k + 1], b), q(prof[k + 1], a)]; m.face(A, B, C, o, col); m.face(A, C, D, o, col) } }
    for (let k = 0; k < T.length; k += 6) { const a = T.readInt16LE(k) / 10, b = T.readInt16LE(k + 2) / 10; if (Math.hypot(a - x, b - z) > r || holes.some(q => inside(q, a, b))) continue; n++; const s = T[k + 4], H = [0, 5.5, 9, 13, 18][T[k + 5]] ?? 9, y = h(a, b) + CURB - y0, [w, d] = SH[s] ?? SH[0], R = H * w, c = H * (1 - d); lathe(a - x, b - z, [[H * .022, y], [H * .014, y + c]], bark); lathe(a - x, b - z, [[0, y + c - H * d], [R * .75, y + c - H * d * .6], [R, y + c], [R * .7, y + c + H * d * .65], [0, y + H]], LEAF[s] ?? LEAF[0]) }
    add('trees', m); stats.trees = n
  }
  if (!no.includes('landmarks')) {
    const near = L.filter(l => [[l.x, l.z], ...(l.copies ?? [])].some(q => Math.hypot(q[0] - x, q[1] - z) <= r + l.radius) && l.id !== 'cabin'); if (near.length) {
      await MeshoptDecoder.ready; const far = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(PUB + 'assets/landmarks/far.glb'); await far.transform(dequantize()); const nodes = new Map(far.getRoot().listNodes().filter(n => n.getMesh()).map(n => [n.getName() || n.getMesh().getName(), n]))
      for (const l of near) for (const [px, pz, ry] of [[l.x, l.z, l.rotY], ...(l.copies ?? [])]) {
        if (Math.hypot(px - x, pz - z) > r + l.radius) continue; const n = nodes.get(l.id + '_L1') ?? nodes.get(l.id + '_L2'); if (!n) continue; const M = n.getWorldMatrix(), m = new Mesh3(), by = l.baseY === 'ground' ? h(px, pz) + CURB : l.baseY, c = Math.cos(ry), s = Math.sin(ry)
        for (const p of n.getMesh().listPrimitives()) { const A = p.getAttribute('POSITION'), C = p.getAttribute('COLOR_0'), I = p.getIndices(), e = [], q = [], V = k => { A.getElement(k, e); const a = M[0] * e[0] + M[4] * e[1] + M[8] * e[2] + M[12], b = M[1] * e[0] + M[5] * e[1] + M[9] * e[2] + M[13], d = M[2] * e[0] + M[6] * e[1] + M[10] * e[2] + M[14]; return at(px + c * a + s * d, by + b, pz - s * a + c * d) }; for (let k = 0; k < I.getCount(); k += 3) { const [a, b, d] = [0, 1, 2].map(o => I.getScalar(k + o)); C?.getElement(a, q); m.tri(V(a), V(b), V(d), C ? q.slice(0, 3).map(v => Math.min(1, Math.max(0, v))) : [.6, .55, .45]) } }
        add('landmark_' + l.id, m, { name: l.name.en }); stats.landmarks = (stats.landmarks ?? 0) + 1
      }
    }
  }
  return { bytes: await new NodeIO().writeBinary(doc), stats }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1] }, num = (k, d) => { const v = +opt(k, d); if (!Number.isFinite(v)) throw new Error(`--${k} must be a number`); return v }
  const { x, z } = opt('lon') ? fromLonLat(num('lon'), num('lat')) : { x: num('x', 0), z: num('z', 0) }, r = num('radius', 250), out = opt('out', 'exports/barcelona.glb'); mkdirSync(dirname(out), { recursive: true })
  if (/\.(geo)?json$/.test(out)) { const g = geojson(x, z, r); writeFileSync(out, JSON.stringify(g)); console.log(out, g.features.length, 'building parts') } else { const { bytes, stats } = await glb(x, z, r, { split: a.includes('--split'), no: opt('no', '').split(',') }); writeFileSync(out, bytes); console.log(out, (bytes.length / 1e6).toFixed(1), 'MB', JSON.stringify(stats)) }
}
