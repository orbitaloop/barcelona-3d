/** Longitude and latitude <-> city metres. The city is drawn in ETRS89 / UTM zone 31N (EPSG:25831) around the Plaça de Catalunya: x = easting - OE, z = ON - northing. */
const OE = 430614, ON = 4582051 // same as pipeline/common.py
const A = 6378137, F = 1 / 298.257222101, K0 = .9996, L0 = 3 * Math.PI / 180, E2 = F * (2 - F), N = F / (2 - F), R = A / (1 + N) * (1 + N * N / 4 + N ** 4 / 64)
const AL = [N / 2 - 2 * N * N / 3 + 5 * N ** 3 / 16, 13 * N * N / 48 - 3 * N ** 3 / 5, 61 * N ** 3 / 240], BE = [N / 2 - 2 * N * N / 3 + 37 * N ** 3 / 96, N * N / 48 + N ** 3 / 15, 17 * N ** 3 / 480], DE = [2 * N - 2 * N * N / 3 - 2 * N ** 3, 7 * N * N / 3 - 8 * N ** 3 / 5, 56 * N ** 3 / 15]
/** degrees (WGS84, the difference with ETRS89 is under a metre) -> metres: x east, z south
 *  @param {number} lon @param {number} lat @returns {{ x: number, z: number }} */
export function fromLonLat(lon, lat) {
  const p = lat * Math.PI / 180, l = lon * Math.PI / 180 - L0, e = Math.sqrt(E2), s = Math.sin(p), t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)), xi = Math.atan2(t, Math.cos(l)), et = Math.atanh(Math.sin(l) / Math.hypot(1, t)); let X = xi, Y = et
  AL.forEach((a, i) => { const k = 2 * (i + 1); X += a * Math.sin(k * xi) * Math.cosh(k * et); Y += a * Math.cos(k * xi) * Math.sinh(k * et) })
  return { x: 500000 + K0 * R * Y - OE, z: ON - K0 * R * X }
}
/** metres -> degrees
 *  @param {number} x @param {number} z @returns {{ lon: number, lat: number }} */
export function toLonLat(x, z) {
  const xi = (ON - z) / (K0 * R), et = (x + OE - 500000) / (K0 * R); let X = xi, Y = et
  BE.forEach((b, i) => { const k = 2 * (i + 1); X -= b * Math.sin(k * xi) * Math.cosh(k * et); Y -= b * Math.cos(k * xi) * Math.sinh(k * et) })
  const c = Math.asin(Math.sin(X) / Math.cosh(Y)); let p = c; DE.forEach((d, i) => { p += d * Math.sin(2 * (i + 1) * c) })
  return { lon: (L0 + Math.atan2(Math.sinh(Y), Math.cos(X))) * 180 / Math.PI, lat: p * 180 / Math.PI }
}
