// The street graph: the way from one place to another, drawn on the ground, and a car that follows it.
import * as THREE from 'three'
import { Barcelona, fromLonLat } from 'barcelona-3d'
const a = fromLonLat(2.1807, 41.3967), b = fromLonLat(2.1744, 41.4036), city = await Barcelona.create(document.body, { base: '../../', at: a, hour: 20 }) // Plaça de Tetuan to the Sagrada Família
const flat = city.map.route(a.x, a.z, b.x, b.z), way: THREE.Vector3[] = []
for (let i = 0; i + 3 < flat.length; i += 2) { const [x0, z0, x1, z1] = flat.slice(i, i + 4), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 3)); for (let k = 0; k < n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; way.push(new THREE.Vector3(x, city.height(x, z) + .06, z)) } }
{ // the ribbon
  const p: number[] = [], ix: number[] = []; way.forEach((q, i) => { const n = way[Math.min(i + 1, way.length - 1)], o = way[Math.max(i - 1, 0)], dx = n.x - o.x, dz = n.z - o.z, l = Math.hypot(dx, dz) || 1; p.push(q.x - dz / l * .6, q.y, q.z + dx / l * .6, q.x + dz / l * .6, q.y, q.z - dx / l * .6); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k) } })
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)).setIndex(ix); city.scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, .12, .02), side: THREE.DoubleSide, transparent: true, opacity: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })))
}
const car = new THREE.Group(), box = (w: number, h: number, l: number, y: number, z: number, m: THREE.Material) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); q.position.set(0, y, z); q.castShadow = true; car.add(q) }, paint = city.lit(new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: .35, metalness: .2 })), dark = city.lit(new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: .3 }))
box(1.8, .7, 4.3, .75, 0, paint); box(1.6, .55, 2.2, 1.35, -.2, dark); box(1.84, .4, .7, .32, 1.35, dark); box(1.84, .4, .7, .32, -1.35, dark); city.scene.add(car)
let s = 0; const at = new THREE.Vector3(), ahead = new THREE.Vector3(), eye = new THREE.Vector3(), point = (d: number, o: THREE.Vector3) => { const k = Math.min(way.length - 1.001, Math.max(0, d / 3)), i = Math.floor(k); return o.lerpVectors(way[i], way[i + 1], k - i) }
const step = (dt: number) => { s = (s + dt * 11) % ((way.length - 1) * 3); point(s, at); point(s + 5, ahead); car.position.copy(at); car.lookAt(ahead); eye.copy(at).sub(ahead).setY(0).normalize().multiplyScalar(11).add(at); eye.y = at.y + 4.6; city.camera.position.lerp(eye, s < 1 ? 1 : 1 - Math.exp(-dt * 3)); city.camera.lookAt(at.x, at.y + 1.6, at.z) }
step(.016); city.onUpdate(step); city.start(); document.getElementById('hint')!.textContent = `${((way.length - 1) * 3 / 1000).toFixed(1)} km from the Plaça de Tetuan to the Sagrada Família`; Object.assign(window, { city, car, __ready: true })
