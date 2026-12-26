# Rebuilding the city

You do not need this to use the city: the results are in `public/`. Python 3.13, about 5 GB of disk, and a few hours, because the public servers are slow.

```bash
python3.13 -m venv .venv
.venv/bin/pip install -r pipeline/requirements.txt
cd pipeline
for what in cadastre cadastre_b dtm trees; do ../.venv/bin/python fetch.py $what; done
mkdir -p ../raw/osmfr && curl -L -o ../raw/osmfr/barcelona.osm.pbf https://download.openstreetmap.fr/extracts/europe/spain/catalunya/barcelona-latest.osm.pbf
../.venv/bin/python osm_pbf.py
./rebuild.sh
../.venv/bin/python furniture_zones.py
../.venv/bin/python horizon_osm.py && ../.venv/bin/python horizon.py
../.venv/bin/python places.py
cd .. && npm run pack
```

`fetch.py` keeps what it already has: run it again if a server refused some tiles. The steps write pictures in `shots/` to check them by eye. `npm run unpack` gives the plain `.bin` files back when you only want to run one of the later steps.

| Step | Reads | Writes |
| --- | --- | --- |
| `terrain.py` | elevation model of the IGN | the height of the ground every 25 m |
| `parse_cadastre.py`, `buildings.py` | cadastre | `buildings.*`: footprints, floors, years, walls, styles |
| `ground.py` | OpenStreetMap | `ground.*`, `terrain.bin`: surfaces, kerbs, map of the kinds of ground |
| `street.py`, `settle.py` | OpenStreetMap, tree inventory | `graph.json`, `street.json`, `marks.bin`, `trees.bin` |
| `horizon_osm.py`, `horizon.py` | OpenStreetMap, IGN | `horizon*`: what surrounds the city, and the shore |
| `landmarks_build.sh` | outlines from OpenStreetMap | `public/assets/landmarks/`: the monuments, modelled by code |
| `facades_cut.py` | open fonts | `public/assets/facades/`: railings, signs, letters |
| `nature.mjs` | nothing (development server running) | `public/assets/nature/`: bark and leaves |

## Tried

`rebuild.sh` was run on its own in an empty folder with the downloads already there, in about 6 minutes: every file came out identical to the published city, byte for byte once unpacked. The other steps were run one by one while the city was made, never in one go on a clean computer: expect a few stones on the road.

## Larger area or another city

The limits, the origin and the projection are at the top of `pipeline/common.py` (`LAT0`, `LAT1`, `LON0`, `LON1`). If you move the origin, change it in `src/core/geo.mjs` too. In Spain, the cadastre and the elevation model are the same everywhere (UTM zone 30 or 31). What you have to adapt:

- the coordinates of the elevation tiles in `fetch.py`;
- the outline of the old town in `buildings.py`, which decides the styles, and the names of the streets with classic lamps in `furniture_zones.py`;
- the tree inventory, whose columns belong to Barcelona (without it, the trees of OpenStreetMap are used);
- the monuments, in `landmarks_list.py`.

Outside Spain, the buildings need another source: `buildings.py` expects footprints with a number of floors and a year.
