/** Typed event bus shared by all systems. Add your own events by declaration merging:
 *  declare module 'barcelona-3d' { interface CityEvents { score: { add: number } } } */
export interface CityEvents {
  /** a loose street object (chair, cone, crate...) was knocked over, see Props.hit */
  propHit: { kind: string; speed: number; x: number; y: number; z: number }
  /** the hour of the day changed */
  timeOfDay: { hour: number }
}
type H<K extends keyof CityEvents> = (p: CityEvents[K]) => void
export class EventBus {
  private m = new Map<string, Set<Function>>()
  /** returns a function that unsubscribes */
  on<K extends keyof CityEvents>(k: K, f: H<K>) { (this.m.get(k) ?? this.m.set(k, new Set()).get(k)!).add(f); return () => { this.m.get(k)?.delete(f) } }
  emit<K extends keyof CityEvents>(k: K, p: CityEvents[K]) { this.m.get(k)?.forEach(f => { try { f(p) } catch (e) { console.error(`event ${k}`, e) } }) }
}
