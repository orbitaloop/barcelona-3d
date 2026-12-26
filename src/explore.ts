/** Walk or fly through the city: keyboard (physical positions, so WASD and ZQSD both work), mouse, wheel, touch. Replace it with your own character or vehicle. */
import type { Barcelona } from './barcelona'
export type ExploreMode = 'walk' | 'fly'
const EYE = 1.68, WALK = 1.8, RUN = 6.5, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export class ExploreControls {
  /** radians. yaw 0 looks south (+z), 90 degrees looks east (+x) */ yaw = 0; pitch = 0
  /** factor of the flying speed, changed by the wheel */ speed = 1
  enabled = true
  private m: ExploreMode = 'walk'; private down = new Set<string>(); private vx = 0; private vy = 0; private vz = 0; private eye = 0; private bob = 0; private pointers = new Map<number, { x: number; y: number; x0: number; y0: number; move: boolean }>(); private off: (() => void)[] = []
  constructor(private city: Barcelona, private el: HTMLElement = city.renderer.domElement) {
    const on = (t: EventTarget, k: string, f: (e: any) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f, o); this.off.push(() => t.removeEventListener(k, f, o)) }
    on(window, 'keydown', (e: KeyboardEvent) => { if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName) && (e.target as HTMLInputElement).type !== 'range' || e.metaKey || e.ctrlKey || e.altKey) return; if (/^(Space|Arrow)/.test(e.code) && (e.target as HTMLElement)?.tagName !== 'BUTTON') e.preventDefault(); this.down.add(e.code) })
    on(window, 'keyup', (e: KeyboardEvent) => this.down.delete(e.code)); on(window, 'blur', () => { this.down.clear(); this.pointers.clear() })
    el.style.touchAction = 'none'
    // a finger on the left third of the picture moves, anywhere else it looks around, as the mouse does
    on(el, 'pointerdown', (e: PointerEvent) => { el.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, move: e.pointerType === 'touch' && e.clientX < innerWidth / 3 }) })
    on(el, 'pointermove', (e: PointerEvent) => { const p = this.pointers.get(e.pointerId); if (!p || !this.enabled) return; if (!p.move) { const k = .0032 * this.city.camera.fov / 62; this.yaw += (e.clientX - p.x) * k; this.pitch = clamp(this.pitch + (e.clientY - p.y) * k, -1.5, 1.5) } p.x = e.clientX; p.y = e.clientY })
    for (const k of ['pointerup', 'pointercancel']) on(el, k, (e: PointerEvent) => this.pointers.delete(e.pointerId))
    on(el, 'wheel', (e: WheelEvent) => { e.preventDefault(); this.speed = clamp(this.speed * Math.exp(-e.deltaY * .0015), .1, 8) }, { passive: false })
    this.off.push(city.onUpdate(dt => this.update(dt)))
  }
  get mode() { return this.m }
  set mode(m: ExploreMode) { this.m = m; this.eye = this.city.camera.position.y; this.vx = this.vy = this.vz = 0 }
  /** puts the camera somewhere. up = metres above the ground, ignored when walking */
  place(x: number, z: number, yaw = this.yaw, pitch = 0, up = EYE) { this.yaw = yaw; this.pitch = pitch; const y = this.city.height(x, z) + (this.m === 'walk' ? EYE : up); this.eye = y; this.vx = this.vy = this.vz = 0; this.city.camera.position.set(x, y, z); this.turn() }
  private turn() { this.city.camera.rotation.set(this.pitch, this.yaw + Math.PI, 0, 'YXZ') }
  private update(dt: number) {
    const k = this.down, h = (...c: string[]) => this.enabled && c.some(q => k.has(q)) ? 1 : 0, p = this.city.camera.position, fast = h('ShiftLeft', 'ShiftRight'); let f = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown'), r = h('KeyD') - h('KeyA'), u = h('KeyE', 'Space') - h('KeyQ', 'KeyC')
    this.yaw -= (h('ArrowRight') - h('ArrowLeft')) * dt * 1.6; for (const t of this.pointers.values()) if (t.move && this.enabled) { f += clamp((t.y0 - t.y) / 60, -1, 1); r += clamp((t.x - t.x0) / 60, -1, 1) }
    const n = Math.max(1, Math.hypot(f, r)), s = Math.sin(this.yaw), c = Math.cos(this.yaw), walk = this.m === 'walk'; f /= n; r /= n // right of the look direction (s, c) is (-c, s)
    const up = p.y - this.city.height(p.x, p.z), v = walk ? fast ? RUN : WALK : (6 + clamp(up, 0, 400) * .5) * this.speed * (fast ? 3 : 1), cp = walk ? 1 : Math.cos(this.pitch), a = 1 - Math.exp(-dt * (walk ? 12 : 5))
    this.vx += ((s * cp * f - c * r) * v - this.vx) * a; this.vz += ((c * cp * f + s * r) * v - this.vz) * a; this.vy += ((walk ? 0 : Math.sin(this.pitch) * f + u) * v - this.vy) * a
    let x = p.x + this.vx * dt, z = p.z + this.vz * dt
    if (walk) {
      const o = this.city.collide(x, z); x = o.x; z = o.z; if (this.city.map.kind(x, z) === 'water') { x = p.x; z = p.z }
      const g = this.city.height(x, z) + EYE, sp = Math.hypot(this.vx, this.vz); this.eye += (g - this.eye) * (1 - Math.exp(-dt * 14)); this.bob += sp * dt * 2.1 / (1 + sp * .12); p.set(x, this.eye + Math.sin(this.bob * 2) * .018 * Math.min(1, sp), z)
    } else p.set(x, Math.min(2500, Math.max(this.city.height(x, z) + .6, p.y + this.vy * dt)), z)
    this.turn()
  }
  dispose() { this.off.forEach(f => f()) }
}
