// Renders src/scene/plan.js into docs/floorplan.svg (node tools/plan-svg.mjs)
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { ROOMS, WALLS, DOORS, BOUNDS, roomArea } from '../src/scene/plan.js';

const tour = JSON.parse(readFileSync(new URL('../public/tour.json', import.meta.url)));
const S = 50, pad = 30;
const W = (BOUNDS.x1 - BOUNDS.x0) * S + pad * 2, H = (BOUNDS.z1 - BOUNDS.z0) * S + pad * 2;
const X = (x) => (x - BOUNDS.x0) * S + pad, Z = (z) => (z - BOUNDS.z0) * S + pad;
const esc = (s) => s.replace(/&/g, '&amp;');
const name = (id) => esc(tour.rooms.find((r) => r.id === id)?.name.en ?? id);
let out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Arial" font-size="12">`;
out += `<rect width="100%" height="100%" fill="#fbfaf7"/>`;
const fills = { porcelain: '#efe7da', porcelainWarm: '#ece2d2', balconyTile: '#e2e0dc', encaustic: '#dfe3e6', grass: '#cfe3c2' };
for (const r of ROOMS) for (const [a, b, c, d] of r.rects)
  out += `<rect x="${X(a)}" y="${Z(b)}" width="${(c - a) * S}" height="${(d - b) * S}" fill="${fills[r.floor]}"/>`;
for (const w of WALLS) {
  const pieces = []; let cur = w.from;
  for (const o of (w.openings || []).slice().sort((p, q) => p.from - q.from)) { pieces.push([cur, o.from]); cur = o.to; }
  pieces.push([cur, w.to]);
  for (const [p, q] of pieces) {
    if (q <= p) continue;
    const r = w.axis === 'x' ? [X(p), Z(w.at - w.t / 2), (q - p) * S, w.t * S] : [X(w.at - w.t / 2), Z(p), w.t * S, (q - p) * S];
    out += `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" fill="${w.h ? '#8a8a8a' : '#333'}"/>`;
  }
  for (const o of w.openings || []) if (o.kind === 'window' || o.kind === 'glazing') {
    const r = w.axis === 'x' ? [X(o.from), Z(w.at) - 2, (o.to - o.from) * S, 4] : [X(w.at) - 2, Z(o.from), 4, (o.to - o.from) * S];
    out += `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" fill="#7fb2d9"/>`;
  }
}
for (const d of DOORS) {
  if (d.slide) continue;
  const w = (d.to - d.from) * S, hx = d.hinge === 'from' ? d.from : d.to, dir = d.hinge === 'from' ? 1 : -1;
  if (d.wall === 'z') {
    const cx = X(d.at), cy = Z(hx), ex = cx + d.swing * w;
    out += `<path d="M${cx},${cy} L${ex},${cy} A${w},${w} 0 0 ${d.swing * dir > 0 ? 1 : 0} ${cx},${cy + dir * w}" fill="none" stroke="#a0784a"/>`;
  } else {
    const cx = X(hx), cy = Z(d.at), ey = cy + d.swing * w;
    out += `<path d="M${cx},${cy} L${cx},${ey} A${w},${w} 0 0 ${d.swing * dir > 0 ? 0 : 1} ${cx + dir * w},${cy}" fill="none" stroke="#a0784a"/>`;
  }
}
for (const r of ROOMS) {
  const [a, b, c, d] = r.rects[0];
  const cx = X((a + c) / 2), cy = Z((b + d) / 2);
  out += `<text x="${cx}" y="${cy - 6}" text-anchor="middle" font-weight="bold">${name(r.id)}</text>`;
  out += `<text x="${cx}" y="${cy + 9}" text-anchor="middle" fill="#555">${(c - a).toFixed(2)} × ${(d - b).toFixed(2)} m · ${roomArea(r.id).toFixed(1)} m²</text>`;
}
out += `<text x="${pad}" y="${H - 8}" fill="#777">N ↑ · grid 1 m = ${S}px · dark = full-height walls, grey = parapets/low walls, blue = glazing</text></svg>`;
mkdirSync(new URL('../docs/', import.meta.url), { recursive: true });
writeFileSync(new URL('../docs/floorplan.svg', import.meta.url), out);
console.log('docs/floorplan.svg written');
