export type LatLng = [number, number];

const R = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;

/** Khoảng cách đường chim bay (m). */
export function haversine(a: LatLng, b: LatLng) {
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const s =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Đường phố/hẻm thực tế dài hơn đường chim bay ~30%. */
export const DETOUR = 1.3;
export const streetDistance = (a: LatLng, b: LatLng) => haversine(a, b) * DETOUR;

/** Làm mờ vị trí: dịch ngẫu nhiên có định (theo seed) trong bán kính ~radius m để bảo vệ riêng tư. */
export function fuzz(p: LatLng, seed: string, radius = 140): LatLng {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const r1 = ((h >>> 0) % 1000) / 1000;
  const r2 = (((h >>> 10) >>> 0) % 1000) / 1000;
  const d = radius * (0.5 + r1 * 0.5);
  const ang = r2 * Math.PI * 2;
  const dLat = (d * Math.cos(ang)) / 111320;
  const dLng = (d * Math.sin(ang)) / (111320 * Math.cos(rad(p[0])));
  return [p[0] + dLat, p[1] + dLng];
}

export function pointInPolygon(p: LatLng, poly: LatLng[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    if (yi > p[0] !== yj > p[0] && p[1] < ((xj - xi) * (p[0] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function centroid(pts: LatLng[]): LatLng {
  const s = pts.reduce((a, p) => [a[0] + p[0], a[1] + p[1]] as LatLng, [0, 0] as LatLng);
  return [s[0] / pts.length, s[1] / pts.length];
}

export const gmapsDir = (p: LatLng) =>
  `https://www.google.com/maps/dir/?api=1&destination=${p[0].toFixed(6)},${p[1].toFixed(6)}`;
