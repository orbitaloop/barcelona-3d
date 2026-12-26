/** the city files are always the packed ones (tools/pack.mjs), in development too. Set it to false to read the plain .bin files after `npm run unpack` */
export const PACKED = true
/** Big binary files of the city. They are stored compressed (.binz, see tools/pack.mjs), because static hosts send .bin files as they are; the browser unpacks them while they arrive. The extension is not .gz: some servers announce those as already compressed and the browser would then unpack them by itself. */
export async function binStream(url: string): Promise<ReadableStream<Uint8Array<ArrayBuffer>>> {
  const z = PACKED, r = await fetch(z ? url.replace(/\.bin$/, '.binz') : url); if (!r.ok || !r.body) throw new Error(`${url} ${r.status}`)
  return z ? r.body.pipeThrough(new DecompressionStream('gzip')) : r.body
}
export const bin = async (url: string): Promise<ArrayBuffer> => new Response(await binStream(url)).arrayBuffer()
