// The start of a game: a character that walks on the real ground, stops at the walls and knocks chairs over. Replace the capsule with your own model.
import * as THREE from 'three'
import { Barcelona } from 'barcelona-3d'
const start = { x: 158, z: 509 }, city = await Barcelona.create(document.body, { base: '../../', at: start, hour: 18.6 })
const hero = new THREE.Mesh(new THREE.CapsuleGeometry(.3, 1.1, 8, 20).translate(0, .85, 0), city.lit(new THREE.MeshStandardMaterial({ color: 0xd8432b, roughness: .5 }))); hero.castShadow = true; city.scene.add(hero)
const pos = new THREE.Vector3(start.x, city.height(start.x, start.z), start.z), vel = new THREE.Vector3(), eye = new THREE.Vector3(), keys = new Set<string>(); let yaw = .56, chairs = 0
addEventListener('keydown', e => keys.add(e.code)); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear())
city.events.on('propHit', () => { hint.textContent = `W S to run, A D to turn. Knocked over: ${++chairs}` })
const hint = document.getElementById('hint')!; hint.textContent = 'W S to run, A D to turn'
const step = (dt: number) => {
  const on = (a: string, b: string) => keys.has(a) || keys.has(b) ? 1 : 0; yaw += (on('KeyA', 'ArrowLeft') - on('KeyD', 'ArrowRight')) * 2.4 * dt; const run = (on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') * .5) * 7
  vel.set(Math.sin(yaw) * run, 0, Math.cos(yaw) * run)
  const free = city.collide(pos.x + vel.x * dt, pos.z + vel.z * dt, .35); if (city.map.kind(free.x, free.z) !== 'water') { pos.x = free.x; pos.z = free.z } // walls, trunks and posts push back
  pos.y += (city.height(pos.x, pos.z) - pos.y) * Math.min(1, dt * 14); city.streetscape?.props?.hit(pos.x, pos.z, .45, vel) // loose objects fly
  hero.position.copy(pos); hero.rotation.y = yaw
  // camera behind the hero, closer when a wall is in the way
  const bx = pos.x - Math.sin(yaw) * 5, bz = pos.z - Math.cos(yaw) * 5, k = Math.max(.15, city.map.colliders.ray(pos.x, pos.z, bx, bz, pos.y + 1.5) - .06)
  eye.set(pos.x + (bx - pos.x) * k, pos.y + 2.4, pos.z + (bz - pos.z) * k); city.camera.position.lerp(eye, 1 - Math.exp(-dt * 8)); city.camera.lookAt(pos.x, pos.y + 1.5, pos.z)
}
step(.016); city.camera.position.copy(eye); city.onUpdate(step); city.start(); Object.assign(window, { city, hero, keys, __ready: true })
