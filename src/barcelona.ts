/** The whole city behind one class: loads the data, builds what is around the camera, draws it. Every part can also be used alone, see src/index.ts */
import * as THREE from 'three'
import { Engine } from './core/engine'
import { EventBus } from './core/events'
import { fromLonLat } from './core/geo.mjs'
import { LITE, type Ctx, type Quality } from './core/ctx'
import { Buildings } from './world/buildings'
import { CityMap } from './world/city'
import { Landmarks } from './world/landmarks'
import { Streetscape } from './world/streetscape'
export type Part = 'buildings' | 'landmarks' | 'trees' | 'furniture' | 'props' | 'marks' | 'sea' | 'horizon'
export const PARTS: readonly Part[] = ['buildings', 'landmarks', 'trees', 'furniture', 'props', 'marks', 'sea', 'horizon']
export interface BarcelonaOptions {
  /** default 'high', 'low' on a phone */ quality?: Quality
  /** where the camera starts: metres from the Plaça de Catalunya (x east, z south) or longitude and latitude. The city around it is ready when create() resolves */ at?: { x: number; z: number } | { lon: number; lat: number }
  /** local time of a 21 June, 0..24. Default 18.6 */ hour?: number
  /** folder that holds data/ and assets/, default: the address of the page */ base?: string
  /** what to build, default everything. The ground is always there */ parts?: readonly Part[]
  /** 0..1 */ onProgress?: (done: number, what: string) => void
}
/** what stands in the way of a walker, see Barcelona.collide */
export interface Contact { x: number; z: number; /** something was touched */ hit: boolean }
export class Barcelona {
  readonly scene: THREE.Scene; readonly camera: THREE.PerspectiveCamera; readonly renderer: THREE.WebGLRenderer; readonly events: EventBus
  /** ground, walls, street names, routes, collisions */ map!: CityMap
  landmarks?: Landmarks; buildings?: Buildings; streetscape?: Streetscape
  private hr: number; private subs = new Set<(dt: number) => void>(); private last = 0; private con: Contact = { x: 0, z: 0, hit: false }
  private constructor(readonly engine: Engine, readonly ctx: Ctx, hour: number) { this.scene = engine.scene; this.camera = engine.camera; this.renderer = engine.renderer; this.events = ctx.events; this.hr = hour }

  static async create(parent: HTMLElement, o: BarcelonaOptions = {}): Promise<Barcelona> {
    const base = new URL(o.base ?? './', document.baseURI).href.replace(/\/?$/, '/'), P = o.onProgress ?? (() => { }), on = (p: Part) => !o.parts || o.parts.includes(p), q = o.at ?? { x: 158, z: 509 }, at = 'lon' in q ? fromLonLat(q.lon, q.lat) : q
    const E = new Engine(parent, o.quality ?? (LITE ? 'low' : 'high'))
    const ctx: Ctx = { scene: E.scene, camera: E.camera, renderer: E.renderer, t: 0, dt: 0, frame: 0, lite: LITE, get quality() { return E.quality }, sun: { dir: E.sky.sunDir, get night() { return E.sky.night } }, get ground() { return c.map.ground }, events: new EventBus(), lit: m => E.lit(m) }
    const c = new Barcelona(E, ctx, o.hour ?? 18.6); P(.02, 'map')
    const map = c.map = await CityMap.load(base + 'data/', f => P(.02 + f * .3, 'map')), G = map.ground; E.scene.add(G.group); await G.inflate(f => P(.32 + f * .08, 'ground'))
    // the coast is corrected before monuments and buildings copy the terrain, otherwise a concrete floor covers the beaches
    if (on('sea')) await Streetscape.prepare(ctx, G, { data: base + 'data/' })
    if (on('landmarks')) { const L = c.landmarks = await Landmarks.load(ctx, { base }); map.setExclusions(L.excludePolygons); for (const l of L.list) for (const p of l.collide) map.colliders.addPolygon(p) } P(.55, 'landmarks')
    E.camera.position.set(at.x, G.height(at.x, at.z) + 1.7, at.z); E.setHour(c.hr)
    if (on('buildings')) c.buildings = await Buildings.load(ctx, map.data, G, { exclude: map.exclude, shops: map.street.shops, graph: map.graph, base }); P(.7, 'buildings')
    const parts = PARTS.filter(p => p !== 'buildings' && p !== 'landmarks' && on(p)); if (parts.includes('props') && !parts.includes('furniture')) parts.push('furniture')
    if (parts.length) { const S = c.streetscape = await Streetscape.load(ctx, G, { data: base + 'data/', assets: base + 'assets/', parts, street: map.street }), l = S.lampMap(); if (l) { E.globals.uLampMap.value = l.texture; E.globals.uLampBox.value.copy(l.box) } } P(.82, 'streets')
    await c.ready(at.x, at.z, f => P(.82 + f * .17, 'streets')); c.update(.016); E.warm(); P(1, 'ready'); return c
  }

  /** local time of a 21 June, 0..24: moves the sun, lights the lamps and the windows */
  get hour() { return this.hr }
  set hour(h: number) { this.hr = (h % 24 + 24) % 24; this.engine.setHour(this.hr); this.events.emit('timeOfDay', { hour: this.hr }) }
  /** makes a material receive the shadows, the haze and the street lights of the city. Call it once on every lit material that you add to the scene */
  lit<T extends THREE.Material>(m: T): T { return this.ctx.lit(m) }

  /** builds the surroundings of a place and resolves when they are there: call it before moving the camera far away. Gives up waiting after 25 s */
  async ready(x: number, z: number, onProgress?: (f: number) => void) {
    const p = this.camera.position; p.set(x, Math.max(p.y, this.map.height(x, z) + 1.7), z); for (let n = 0; n < 80 && this.map.streamGround(this.ctx, 900, 3); n++) if (n % 6 === 5) await new Promise(r => setTimeout(r))
    for (let k = 0; k < 40; k++) this.map.stream(x, z, 420, 4)
    let done = false, f = 0; const wait = Promise.all([this.buildings?.ready(x, z, 350), this.streetscape?.ready(x, z, 250)]).then(() => { done = true }), t0 = performance.now()
    while (!done && performance.now() - t0 < 25000) { this.buildings?.update(.016); this.streetscape?.update(.016); onProgress?.(f += (1 - f) * .02); await Promise.race([wait, new Promise(r => setTimeout(r, 4))]) }
    if (!done) console.warn('barcelona-3d: the surroundings are not complete after 25 s')
  }

  /** height of the ground above the sea, kerbs included */
  height(x: number, z: number) { return this.map.height(x, z) }
  /** Pushes a circle out of walls, monuments, trunks, posts and benches. Give the place where your character wants to go, use the x and z that come back (the object is reused). What is lower than `step` metres is ignored */
  collide(x: number, z: number, r = .35, step = .3): Contact {
    const o = this.con; o.x = x; o.z = z; o.hit = false; for (let k = 0; k < 3; k++) { const h = this.map.colliders.circle(o.x, o.z, r); if (!h) break; o.x += h.nx * h.depth; o.z += h.nz * h.depth; o.hit = true }
    this.streetscape?.solids(o.x, o.z, r + 1.5, (a, b, q, _kind, h) => { if (h <= step) return; const dx = o.x - a, dz = o.z - b, d = Math.hypot(dx, dz) || 1e-3, w = q + r - d; if (w > 0) { o.x += dx / d * w; o.z += dz / d * w; o.hit = true } }); return o
  }

  /** your code for each frame, before the picture is drawn. dt in seconds, at most 0.05. Returns a function that removes it */
  onUpdate(f: (dt: number) => void) { this.subs.add(f); return () => { this.subs.delete(f) } }
  /** builds and animates what is around the camera. start() calls it, call it yourself only if you have your own loop */
  update(dt: number) {
    const x = this.ctx; x.frame++; x.dt = dt; x.t += dt; for (const f of this.subs) f(dt); const p = this.camera.position; this.camera.updateMatrixWorld()
    this.map.stream(p.x, p.z, 420, 1); this.buildings?.update(dt); this.streetscape?.update(dt); this.landmarks?.update(dt); this.map.streamGround(x, this.engine.q.view, 1)
  }
  render(dt: number) { this.engine.render(dt, this.ctx.t) }
  start() { this.last = performance.now(); this.renderer.setAnimationLoop(() => { const n = performance.now(), d = (n - this.last) / 1000; this.last = n; this.update(Math.min(.05, d)); this.render(d) }) }
  stop() { this.renderer.setAnimationLoop(null) }
}
