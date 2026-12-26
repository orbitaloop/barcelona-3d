/** The explorer. Address parameters: x= z= (metres) or lon= lat=, y= (metres above the ground), yaw= pitch= (degrees), hour=, q=low|medium|high|ultra, mode=walk|fly, ui=0, parts=buildings,trees... */
import { Barcelona, ExploreControls, LITE, PARTS, fromLonLat, toLonLat, type ExploreMode, type Part, type Quality } from 'barcelona-3d'
const P = new URLSearchParams(location.search), num = (k: string, d: number) => P.has(k) && Number.isFinite(+P.get(k)!) ? +P.get(k)! : d, $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, RAD = Math.PI / 180
interface View { name: string; x: number; z: number; yaw: number; pitch?: number; y?: number; mode: ExploreMode; hour?: number }
/** places at eye level and views from the air. y = metres above the ground */
const VIEWS: View[] = [
  { name: 'The Rambla', x: 158.3, z: 509.1, yaw: 32, mode: 'walk' },
  { name: 'Eixample from the air', x: -330, z: -120, y: 330, yaw: 180, pitch: -34, mode: 'fly' },
  { name: 'Passeig de Gràcia', x: -197, z: -324, yaw: 223, mode: 'walk' },
  { name: 'Barceloneta beach', x: 1900, z: 760, y: 22, yaw: 150, pitch: -6, mode: 'fly', hour: 19.5 },
  { name: 'Old town, Carrer d’Avinyó', x: 659.3, z: 716.3, yaw: 69, mode: 'walk', hour: 13 },
  { name: 'Harbour and Columbus', x: 905, z: 1560, y: 62, yaw: 221, pitch: -4, mode: 'fly' },
  { name: 'Montjuïc to Plaça d’Espanya', x: -1395, z: 2010, y: 40, yaw: 207, pitch: -3, mode: 'fly' },
]
const fail = (t: string) => { $('step').textContent = t; $('bar').parentElement!.hidden = true; $('boot').querySelector('small')!.hidden = true }
if (!document.createElement('canvas').getContext('webgl2')) { fail('This page needs WebGL 2, which this browser does not offer.'); throw new Error('no WebGL 2') }
const first = P.has('lon') && P.has('lat') ? fromLonLat(+P.get('lon')!, +P.get('lat')!) : { x: num('x', VIEWS[0].x), z: num('z', VIEWS[0].z) }, WHAT: Record<string, string> = { map: 'Loading the map', ground: 'Unrolling the streets', landmarks: 'Placing the monuments', buildings: 'Raising the buildings', streets: 'Planting the trees', ready: 'Ready' }
const city = await Barcelona.create($('app'), { at: first, hour: num('hour', 18.6), quality: (['low', 'medium', 'high', 'ultra'].includes(P.get('q')!) ? P.get('q') : undefined) as Quality | undefined, parts: P.has('parts') ? P.get('parts')!.split(',').filter((p): p is Part => PARTS.includes(p as Part)) : undefined, onProgress: (f, w) => { $('bar').style.transform = `scaleX(${f})`; $('step').textContent = WHAT[w] } }).catch(e => { fail('The city could not be loaded. Reload the page to try again.'); throw e })
const c = new ExploreControls(city); Object.assign(window, { city, controls: c })
const help = () => { $('help').textContent = matchMedia('(pointer:coarse)').matches ? 'Left side of the picture: move. Right side: look around.' : c.mode === 'walk' ? 'W A S D to walk, Shift to run, drag to look around, F to fly' : 'W A S D to fly, E and Q for up and down, Shift for faster, wheel for speed, F to land' }
function setMode(m: ExploreMode) { if (m === c.mode) return help(); c.mode = m; if (m === 'walk') { const p = city.camera.position, o = city.map.safe(p.x, p.z); if (o.found && (city.map.kind(p.x, p.z) === 'building' || city.map.kind(p.x, p.z) === 'water')) c.place(o.x, o.z, c.yaw, 0); else c.place(p.x, p.z, c.yaw, 0) } mark() }
function mark() { for (const k of ['walk', 'fly'] as const) $(k).setAttribute('aria-pressed', String(c.mode === k)); help() }
let going = false, came = { name: '', x: 0, z: 0 }
async function go(v: View) { if (going) return; going = true; $('where').textContent = 'On the way to ' + v.name; c.enabled = false; c.mode = 'fly'; await city.ready(v.x, v.z); c.mode = v.mode; c.place(v.x, v.z, v.yaw * RAD, (v.pitch ?? 0) * RAD, v.y); if (v.hour !== undefined) setHour(v.hour); c.enabled = true; going = false; came = { name: v.name, x: v.x, z: v.z }; mark(); tick() }
/** a monument, seen from the side of the sea at a distance that suits its size */
const views = [...VIEWS, ...(city.landmarks?.list ?? []).filter(l => !l.minor && Math.hypot(l.x, l.z) < 3300).map((l): View => { const d = Math.max(70, l.radius * 2.1, l.height * 1.25), y = Math.max(28, l.height * .55); return { name: l.name.en, x: l.x + d * .62, z: l.z + d * .78, y, yaw: 180 + Math.atan2(.62, .78) / RAD, pitch: -Math.atan2(y - l.height * .45, d) / RAD, mode: 'fly' } })]
const sel = $<HTMLSelectElement>('place'); sel.append(new Option('Choose a place', '')); for (const [t, a, b] of [['Views', 0, VIEWS.length], ['Monuments', VIEWS.length, views.length]] as const) { const g = document.createElement('optgroup'); g.label = t; for (let i = a; i < b; i++) g.append(new Option(views[i].name, String(i))); sel.append(g) }
sel.onchange = () => { const v = views[+sel.value]; if (sel.value && v) void go(v); sel.value = ''; sel.blur() }
const hour = $<HTMLInputElement>('hour'), clock = () => { const h = city.hour, m = Math.round(h * 60) % 1440; $('clock').textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }, setHour = (h: number) => { city.hour = h; hour.value = String(h); clock() }
let asked = 0; hour.oninput = () => { cancelAnimationFrame(asked); asked = requestAnimationFrame(() => { city.hour = +hour.value; clock() }) }
const q = $<HTMLSelectElement>('quality'); q.value = city.engine.quality; q.onchange = () => { city.engine.setQuality(q.value as Quality); q.blur() }
$('walk').onclick = () => setMode('walk'); $('fly').onclick = () => setMode('fly'); addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.metaKey && !e.ctrlKey && !going) setMode(c.mode === 'walk' ? 'fly' : 'walk') })
$('share').onclick = async e => { const p = city.camera.position, g = toLonLat(p.x, p.z), u = new URL(location.pathname, location.origin), b = e.currentTarget as HTMLButtonElement; u.search = new URLSearchParams({ lon: g.lon.toFixed(6), lat: g.lat.toFixed(6), y: (p.y - city.height(p.x, p.z)).toFixed(1), yaw: (c.yaw / RAD).toFixed(0), pitch: (c.pitch / RAD).toFixed(0), hour: city.hour.toFixed(1), mode: c.mode }).toString(); try { await navigator.clipboard.writeText(u.href); b.textContent = 'Copied' } catch { history.replaceState(null, '', u); b.textContent = 'In the address bar' } setTimeout(() => { b.textContent = 'Copy link' }, 1600) }
/** the monument in front of us, else the street */
function tick() { if (going) return; const p = city.camera.position, up = p.y - city.height(p.x, p.z), l = city.landmarks?.near(p.x, p.z, up > 20 ? 140 : 15), s = city.map.streetAt(p.x, p.z); $('where').textContent = Math.hypot(p.x - came.x, p.z - came.z) < 60 && came.name ? came.name : up > 160 ? 'Above Barcelona' : l?.name.en || s && s[0].toUpperCase() + s.slice(1) || (city.map.kind(p.x, p.z) === 'water' ? 'Mediterranean Sea' : 'Barcelona') }
const mode: ExploreMode = P.get('mode') === 'fly' || P.has('y') && num('y', 0) > 3 && P.get('mode') !== 'walk' ? 'fly' : 'walk'; c.mode = mode; c.place(first.x, first.z, num('yaw', VIEWS[0].yaw) * RAD, num('pitch', 0) * RAD, num('y', 1.7)); mark(); setHour(city.hour); tick(); setInterval(tick, 400)
if (P.get('ui') === '0') for (const e of document.querySelectorAll<HTMLElement>('header,nav,#panel,footer')) e.hidden = true
if (LITE) q.parentElement!.hidden = true
city.start(); $('boot').classList.add('gone'); setTimeout(() => $('boot').remove(), 600); (window as any).__ready = true
