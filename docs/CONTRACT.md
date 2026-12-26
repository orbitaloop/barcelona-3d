# Conventions

## Conventions
- Metres. three.js axes: **x = east, y = up, z = south (z = -north)**. Origin = Plaça de Catalunya, sea level y = 0.
- Heading `yaw` in radians: forward = (sin yaw, 0, cos yaw), so yaw 0 looks along +Z and every model FACES +Z. Its right-hand side is -X. `object.rotation.y = yaw`.
- Model origin on the ground, at the centre of the footprint (between the wheels for vehicles).
- Eixample streets are rotated about 45 degrees: "sea side" is roughly +x +z.

## The shared context
Every part receives a `ctx` (`src/core/ctx.ts`). `Barcelona.create` makes it and keeps it in `city.ctx`:
```ts
ctx.scene, ctx.camera, ctx.renderer
ctx.t, ctx.dt, ctx.frame                       // seconds, clamped dt, frame counter
ctx.quality: 'low'|'medium'|'high'|'ultra'
ctx.sun: { dir: Vector3 (towards the sun), night: number 0..1 }
ctx.lit(material)                               // call it once on every lit material: shadows, haze, street lights. Keeps an existing onBeforeCompile
ctx.ground.height(x, z): number                 // surface height, kerbs included
ctx.ground.kind(x, z): GroundKind               // 'road'|'sidewalk'|'cycle'|'plaza'|'park'|'sand'|'water'|'building'|'tram'
ctx.events.on(name, fn) / .emit(name, payload)  // typed, see src/core/events.ts
```
`ctx.lit` adds these names to the shaders, never declare them yourself: uSkyLut, uLampMap, uLampBox, uFogK, uFogSun, uMpNight, uMpTime, vMpW, and everything that starts with uMp or mp.

## Order of the start
`Barcelona.create` in `src/barcelona.ts` is the reference. The order matters: ground, then `Streetscape.prepare` (it corrects the coast), then monuments, then buildings (they leave a hole for the monuments), then trees and furniture. `engine.warm()` compiles the shaders before the first picture: call it again after adding new kinds of materials, or they cause a stutter.

## Rules for good pictures at 60 fps
- Budget on an Apple M3 at 1728x1080: 16 ms per frame, with your own project inside. Instancing everywhere, merged geometry, few draw calls (whole frame under 900 including shadows), frustum culling by 250 m chunks, LODs.
- MAX_TEXTURE_IMAGE_UNITS is 16 and shadows + environment already use 5. At most 6 textures per material: use atlases and `DataArrayTexture`.
- PBR materials (`MeshStandardMaterial`, `MeshPhysicalMaterial` only for car paint and hero glass), sRGB colour textures, linear data textures. Physically plausible albedo (nothing under 0.03 or above 0.85). Emissive parts read `ctx.sun.night`.
- Look: June in Barcelona, warm Mediterranean light, slightly filmic. No cartoon look, no flat primary colours, no plastic. Edges need bevels, surfaces need dirt, wear, small variation.
- Everything random must be seeded (`src/core/rng.ts`) so that the city is the same on each run.
- No allocation in per-frame code (reuse vectors).
- GLB files: meshopt compression, textures WebP, sized for their size on screen. Every megabyte is downloaded by every visitor.

## Lessons that cost time
- A `flat` varying must have the same value on the three corners of a triangle: WebGL reads the last corner, Metal the first.
- A varying used as light or colour must be clamped in the fragment shader: with multisampling it is read outside thin triangles and becomes negative.
- Anything that divides in a shader can give an invalid pixel, and the bloom spreads it into a black square. `mpFinite` in `src/core/engine.ts` contains it, but fix the source too.
- `src/world/pictures.ts` frees arrays and pictures once they are on the graphics card: geometry cannot be read back afterwards. Safari closes a page above about 1 GB on a phone.
- The resolution goes down by itself when the pictures are slow (`src/core/pace.ts`). Set `city.engine.dynamic = false` to compare two pictures.
