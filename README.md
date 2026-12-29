# Barcelona 3D

**The real Barcelona for three.js, built from open data. Walk in it, fly over it, or build your own game, simulation or map on top of it.**

About 5 by 6 km of city, from Montjuïc to Sant Pau and Park Güell, with the old town, the Eixample, Gràcia, the harbour and the beaches. The buildings have their real footprint, height and year, the trees are where they grow, the monuments are modelled, and the ground follows the real terrain. It runs in the browser, without a server, an API key or a paid map service.

**[Try it in your browser](https://orbitaloop.github.io/barcelona-3d/)** (about 40 MB) or **[download a free 3D model](https://orbitaloop.github.io/barcelona-3d/download/)** for Blender, Unity, Godot, Unreal or QGIS ([español](https://orbitaloop.github.io/barcelona-3d/es/), [català](https://orbitaloop.github.io/barcelona-3d/ca/)).

**Two projects, one city:** this is the city alone. To see it full of people, traffic and insults, play [MALPARIT!](https://orbitaloop.github.io/malparit-bcn/), the scooter game it was made for ([code](https://github.com/orbitaloop/malparit-bcn)).

![The Sagrada Família in the evening light](docs/img/sagrada.webp)

| | |
| --- | --- |
| ![The Eixample from the air](docs/img/air.webp) | ![Passeig de Gràcia at night](docs/img/night.webp) |
| ![The beach of the Barceloneta](docs/img/beach.webp) | ![A street of the old town](docs/img/gotic.webp) |

## What you get

- **The city**: 99,831 building parts with floors, year and style, facades with balconies, shops and roofs generated on the fly, 77,698 trees of nine kinds, 24,465 street lamps, benches, bins, traffic lights, bike stations, road paint, 45 monuments, the sea and the hills on the horizon.
- **What a game needs**: ground height with kerbs, kind of surface (road, pavement, cycle lane, park, sand, water), collisions with walls, trunks and posts, street names, routes on the traffic graph, pavements and crossings for pedestrians, loose objects that can be knocked over.
- **Light**: the sun of a 21 June at any hour, shadows, sky, haze, and a night with lit windows, street lamps and wet streets.
- **Speed**: everything is streamed around the camera with levels of detail, four quality settings and a light mode for phones.
- **Exports**: any piece of the city as GLB (Blender, Unity, Godot, Unreal) or GeoJSON (QGIS, Mapbox, deck.gl).
- **The pipeline**: the Python scripts that turn the public data into the city.

There are no people and no moving traffic: that is where your project starts.

## Start

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
git clone --depth 1 https://github.com/orbitaloop/barcelona-3d.git
cd barcelona-3d
npm install
npm run dev
```

Then open http://localhost:5210. The examples are at `/examples/minimal/`, `/examples/character/` and `/examples/route/`.

The whole program of the first example:

```ts
import { Barcelona, ExploreControls } from 'barcelona-3d'

const city = await Barcelona.create(document.body, { at: { lon: 2.1734, lat: 41.4025 }, hour: 10 })
new ExploreControls(city)
city.start()
```

Add your own things to the scene. `city.lit()` gives a material the shadows, the haze and the street lights of the city:

```ts
const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), city.lit(new THREE.MeshStandardMaterial({ color: 'tomato' })))
box.position.set(158, city.height(158, 509) + .5, 509)
city.scene.add(box)
city.onUpdate(dt => { box.rotation.y += dt })
```

| You want | Use |
| --- | --- |
| the height of the ground, kerbs included | `city.height(x, z)` |
| the surface under a point | `city.map.kind(x, z)` |
| to stop a character at walls, trunks and posts | `city.collide(x, z, radius)` |
| to know if a wall hides something | `city.map.colliders.ray(ax, az, bx, bz, y)` |
| the name of the street | `city.map.streetAt(x, z)` |
| a route between two places | `city.map.route(x0, z0, x1, z1)` |
| the traffic and the pavement graphs | `city.map.graph` |
| the year, floors and style of the facade in front of you | `city.buildings.facadeAt(x, z)` |
| the monuments | `city.landmarks.list` |
| another time of day | `city.hour = 22` |
| longitude and latitude, there and back | `fromLonLat(lon, lat)`, `toLonLat(x, z)` |
| to go far away without holes in the city | `await city.ready(x, z)` |
| only some parts | `Barcelona.create(el, { parts: ['buildings', 'trees'] })` |

Coordinates are metres from the Plaça de Catalunya: **x = east, y = up, z = south**. More in [docs/CONTRACT.md](docs/CONTRACT.md).

### In a project of your own

The simplest way is to start from a copy of this repository (button "Use this template") and to replace `demo/`. To add the city to a project that exists:

1. `npm install github:orbitaloop/barcelona-3d` (it is TypeScript source: your bundler must compile it. It was made with Vite, where you add `optimizeDeps: { exclude: ['barcelona-3d'] }` and `worker: { format: 'es' }`).
2. Copy `node_modules/barcelona-3d/public/data` and `public/assets` to your public folder.
3. If they are not next to your page, give their address: `Barcelona.create(el, { base: '/barcelona/' })`.

The city comes with its own renderer (shadows, sky and post-processing work together): put your objects in `city.scene`.

## Export to Blender, Unity, Godot or a map

Ready to download, without installing anything:

| 3D model | GLB, zipped |
| --- | --- |
| Sagrada Família | [4.9 MB](https://github.com/orbitaloop/barcelona-3d/releases/latest/download/barcelona-sagrada-familia.glb.zip) |
| Eixample and Passeig de Gràcia | [4.7 MB](https://github.com/orbitaloop/barcelona-3d/releases/latest/download/barcelona-eixample.glb.zip) |
| Gothic Quarter and Born | [3.1 MB](https://github.com/orbitaloop/barcelona-3d/releases/latest/download/barcelona-old-town.glb.zip) |
| Gràcia | [3.6 MB](https://github.com/orbitaloop/barcelona-3d/releases/latest/download/barcelona-gracia.glb.zip) |
| Barceloneta | [2.7 MB](https://github.com/orbitaloop/barcelona-3d/releases/latest/download/barcelona-barceloneta.glb.zip) |
| The whole city, 99,708 building parts, no ground | [27 MB](https://github.com/orbitaloop/barcelona-3d/releases/latest/download/barcelona-whole-city-buildings.glb.zip) |
| All the buildings as GeoJSON, with height, floors and year | [5.7 MB](https://github.com/orbitaloop/barcelona-3d/releases/latest/download/barcelona-buildings.geojson.zip) |

Each district is a circle 1 km wide. To cut out another one:

```bash
npm run export -- --lon 2.1744 --lat 41.4036 --radius 300 --out exports/sagrada.glb
```

```bash
npm run export -- --lon 2.1744 --lat 41.4036 --radius 300 --out exports/sagrada.geojson
```

![The same district exported as GLB](docs/img/export.webp)

The GLB holds coloured volumes, ground, trees and monuments. The detailed facades are drawn by shaders and stay in the browser version. `--split` makes one object per building, with its year, floors and style. All options are at the top of [tools/export.mjs](tools/export.mjs).

To film the city, run `npm run dev`, then `node tools/film.mjs <address> docs/film-shots.json <folder>` (needs Chrome and ffmpeg). It renders picture by picture, so the video is smooth on any machine. [docs/film-shots.json](docs/film-shots.json) holds the eleven views of the 30-second film.

## What is real and what is not

**Real:** footprints, floors and years of the buildings; streets, crossings, lanes, bike racks, bins and drinking fountains; position and species of the street trees; terrain and hills; course of the sun.

**Invented:** the drawing of each facade (its style follows the year, the district and the height, so a house will not match window for window), the names of the shops, the boats, the terrace tables. Heights are computed from the number of floors, not measured. Do not use this for surveying, legal or safety purposes.

## How it is made

| Folder | Content |
| --- | --- |
| `src/barcelona.ts` | the class that puts everything together |
| `src/explore.ts` | walking and flying |
| `src/core` | renderer, sky, shadows, colour, coordinates |
| `src/world` | ground, facades, trees, street furniture, sea, monuments, streets, collisions |
| `public/data`, `public/assets` | the city, ready to use |
| `pipeline` | open data to city files |
| `tools` | export, packing, tests, screenshots |
| `demo`, `examples` | the explorer and three small programs |

- [docs/DATA.md](docs/DATA.md): format of the city files, to read them from another language.
- [docs/CONTRACT.md](docs/CONTRACT.md): conventions, and how to write a new part.
- [docs/PIPELINE.md](docs/PIPELINE.md): rebuild the city, change its limits, or try another city.

## What could be better

**Wanted: volunteers to make the city more real.** If you know Barcelona, 3D modelling, shaders or open data, or if you are good with AI, pick something below and send a pull request. Every improvement also goes into the game [MALPARIT!](https://github.com/orbitaloop/malparit-bcn) and is useful to all the projects built on the city. AI-written code is welcome if you tested it yourself and say which AI you used. See [CONTRIBUTING.md](CONTRIBUTING.md).

- **Truer facades**: colours, materials, balconies and corner shapes closer to the real streets.
- **More city**: Sants, Les Corts, Sarrià, Poblenou beyond the Bogatell, Sant Andreu and Horta are only a distant backdrop.
- **More monuments**: Palau de la Música, Santa Maria del Mar, Mercat de Sant Antoni, Hospital Clínic, and more of the Park Güell.
- **Changes of detail**: buildings switch level without a cross-fade.
- **Seasons and weather**: it is always 21 June, and it never rains.
- **Your own renderer**: using the parts without the engine of the project, or with WebGPU.
- **Speed** in the old town, where the buildings are the most dense.
- **Tests** on Windows, Linux and real phones: it was developed in Chrome on an Apple silicon Mac.
- **Other cities**: the pipeline knows the Spanish cadastre and OpenStreetMap, so Madrid, València or Sevilla are within reach.

## Made with it

- [MALPARIT!](https://github.com/orbitaloop/malparit-bcn), a scooter game in the streets of Barcelona. The city was made for it, then taken out to become this project.

Did you build something? Open a pull request to add it here.

**Please credit [Simple AI Studio](https://simpleaistudio.com) with a link** when you publish a project made with Barcelona 3D or a modified version of it, in your credits or on your page. Ready to copy:

```html
Based on <a href="https://github.com/orbitaloop/barcelona-3d">Barcelona 3D</a> by <a href="https://simpleaistudio.com/">Simple AI Studio</a>
```

## Who made it

Barcelona 3D was made in Barcelona with AI agents by [Simple AI Studio](https://simpleaistudio.com), which teaches small companies to put AI to work on their own tasks: [AI training in Barcelona](https://simpleaistudio.com/es/formacion-ia-barcelona/) in your office, or live online. The story of the project, and what a business can learn from it: [English](https://simpleaistudio.com/blog/what-building-a-video-game-with-ai-teaches-small-business/), [español](https://simpleaistudio.com/es/blog/videojuego-barcelona-ia-lecciones-pymes/), [français](https://simpleaistudio.com/fr/blog/jeu-video-barcelone-ia-lecons-pme/).

## Licences

The code is under the [MIT licence](LICENSE), commercial use included. Keep its copyright notice in every copy of the code: it asks for a credit with a link to [Simple AI Studio](https://simpleaistudio.com). The data keep their own open licences: most of them come from OpenStreetMap ([ODbL](https://opendatacommons.org/licenses/odbl/1-0/)), so **show the credits below in your project**, and share the data under the same licence if you publish a modified version of them. File by file: [CREDITS.md](CREDITS.md).

> © OpenStreetMap contributors (ODbL). Buildings derived from data of the Dirección General del Catastro. Trees: Ajuntament de Barcelona, CC BY 4.0. Terrain: Obra derivada de MDT05 y MDT25, CC BY 4.0 scne.es.

This project is not affiliated with the Ajuntament de Barcelona or with any of these institutions.
