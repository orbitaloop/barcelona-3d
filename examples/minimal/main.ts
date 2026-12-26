// The smallest program: the city, and a way to walk in it.
import { Barcelona, ExploreControls } from 'barcelona-3d'
const city = await Barcelona.create(document.body, { base: '../../', at: { lon: 2.1734, lat: 41.4025 }, hour: 10 }) // in front of the Sagrada Família
const me = new ExploreControls(city); me.place(city.camera.position.x, city.camera.position.z, 2.4, .35)
city.start(); document.getElementById('hint')!.textContent = 'W A S D to walk, drag to look around'; Object.assign(window, { city, __ready: true })
