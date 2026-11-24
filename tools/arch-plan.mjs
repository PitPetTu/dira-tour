// ---------------------------------------------------------------------------
// Architectural floor plan sheet (A2 landscape, scale 1:50), generated from
// the same plan data as the 3D tour.   node tools/arch-plan.mjs
// Outputs docs/architectural-plan.html (print sheet) and docs/architectural-plan.svg
// ---------------------------------------------------------------------------
import { writeFileSync, readFileSync } from 'node:fs';
import { ROOMS, WALLS, DOORS, SOFFITS, roomArea } from '../src/scene/plan.js';

const tour = JSON.parse(readFileSync(new URL('../public/tour.json', import.meta.url)));
const nameHe = (id) => tour.rooms.find((r) => r.id === id)?.name.he ?? id;

// ---- sheet geometry (mm). 1 m = 20 mm  →  1:50
const S = 20, OX = 38, OZ = 32;
const X = (x) => +(OX + (x + 2.45) * S).toFixed(2);
const Z = (z) => +(OZ + (z + 0.25) * S).toFixed(2);
const cm = (m) => Math.round(m * 100);
const W = 360, H = 400;  // drawing area (mm) inside the A2 sheet

let o = '';
const add = (s) => { o += s + '\n'; };
const rect = (x0, z0, x1, z1, cls) => add(`<rect class="${cls}" x="${X(Math.min(x0, x1))}" y="${Z(Math.min(z0, z1))}" width="${(Math.abs(x1 - x0) * S).toFixed(2)}" height="${(Math.abs(z1 - z0) * S).toFixed(2)}"/>`);
const line = (x0, z0, x1, z1, cls) => add(`<line class="${cls}" x1="${X(x0)}" y1="${Z(z0)}" x2="${X(x1)}" y2="${Z(z1)}"/>`);
const circ = (x, z, r, cls) => add(`<circle class="${cls}" cx="${X(x)}" cy="${Z(z)}" r="${(r * S).toFixed(2)}"/>`);
const ell = (x, z, rx, rz, cls) => add(`<ellipse class="${cls}" cx="${X(x)}" cy="${Z(z)}" rx="${(rx * S).toFixed(2)}" ry="${(rz * S).toFixed(2)}"/>`);
const text = (x, z, s, cls = 't', rot = 0) => add(`<text class="${cls}" x="${X(x)}" y="${Z(z)}"${rot ? ` transform="rotate(${rot} ${X(x)} ${Z(z)})"` : ''}>${s}</text>`);

// ---------------------------------------------------------------- floor fills
const FLOOR = { porcelain: 'f-por', porcelainWarm: 'f-por', balconyTile: 'f-bal', encaustic: 'f-wet', grass: 'f-ter' };
for (const r of ROOMS) for (const [a, b, c, d] of r.rects) rect(a, b, c, d, FLOOR[r.floor]);
// thresholds
for (const w of WALLS) for (const op of w.openings || []) if (op.kind === 'door' || op.kind === 'open') {
  if (w.axis === 'x') rect(op.from, w.at - w.t / 2, op.to, w.at + w.t / 2, 'f-por');
  else rect(w.at - w.t / 2, op.from, w.at + w.t / 2, op.to, 'f-por');
}
rect(8.4, 2.2, 8.52, 4.0, 'f-por');

// ---------------------------------------------------------------- furniture (light, for scale)
const furn = (x0, z0, x1, z1) => rect(x0, z0, x1, z1, 'furn');
furn(0.55, 4.31, 2.75, 4.79);                    // TV console
furn(3.325, 4.36, 4.475, 4.8);                   // hutch
furn(1.3, 0.145, 3.6, 1.095); furn(1.5, 0.145, 3.4, 0.38);   // sofa + back
ell(2.45, 2.35, 0.525, 0.29, 'furn');             // coffee table
add(`<rect class="furn" x="${X(4.45 - 0.46)}" y="${Z(2.25 - 0.475)}" width="${0.92 * S}" height="${0.95 * S}" transform="rotate(${0.88 * 57.3} ${X(4.45)} ${Z(2.25)})"/>`); // recliner
circ(0.62, 0.72, 0.4, 'furn');                    // tub chair
furn(5.05, 0.03, 6.15, 0.55);                    // armoire
furn(7.2, 1.2, 8.4, 2.0);                        // dining table
for (const [x, z] of [[7.75, 0.93], [7.75, 2.27], [6.95, 1.6]]) furn(x - 0.22, z - 0.21, x + 0.22, z + 0.21);
furn(6.425, 4.25, 7.475, 4.75);                  // side table
furn(2.15, 4.955, 3.65, 7.005); furn(2.2, 5.05, 3.6, 5.45);  // bed + pillows zone
furn(1.575, 4.97, 2.025, 5.33);                  // nightstand
furn(1.625, 10.56, 3.575, 11.38); furn(3.66, 9.745, 4.48, 11.295);   // mamad sofa-beds
furn(-1.925, 0.525, -1.475, 0.975); circ(-1.15, 0.65, 0.17, 'furn'); circ(-0.62, 0.75, 0.3, 'furn');  // balcony
furn(3.25, 12.27, 4.75, 12.9);                   // terrace storage
furn(6.05, 14.95, 7.15, 15.65);                  // drying rack (approx)

// ---------------------------------------------------------------- bulkheads / overhead (dash-dot)
for (const [a, b, c, d] of SOFFITS) rect(a, b, c, d, 'over');
// pergola outline & balcony awning
rect(1.2, 12.25, 8.4, 16.45, 'over');
for (let x = 1.25; x <= 8.4; x += 0.6) line(x, 12.25, x, 16.45, 'over thin');
rect(-2.25, 0, -0.12, 4.8, 'over');

// ---------------------------------------------------------------- sanitary & kitchen fixtures
const fx = (x0, z0, x1, z1) => rect(x0, z0, x1, z1, 'fix');
// kitchen: worktops (60 cm), sink, hob, wall units (dashed), oven tower, fridge
fx(10.4, 2.2, 11.0, 5.6); fx(9.33, 2.2, 10.4, 2.8);
rect(10.66, 2.2, 11.0, 4.0, 'upper'); rect(9.33, 2.2, 10.66, 2.54, 'upper');
fx(10.5, 2.82, 10.92, 3.36); fx(10.54, 2.86, 10.88, 3.32); circ(10.71, 3.09, 0.025, 'fix');
fx(10.43, 4.4, 10.93, 5.0); for (const [dx, dz] of [[-0.12, -0.15], [0.12, -0.15], [-0.12, 0.15], [0.12, 0.15]]) circ(10.68 + dx, 4.7 + dz, 0.07, 'fix');
fx(8.52, 4.0, 9.12, 4.6); line(8.52, 4.0, 9.12, 4.6, 'fix'); line(9.12, 4.0, 8.52, 4.6, 'fix');
fx(8.55, 4.65, 9.25, 5.55); line(8.55, 4.65, 9.25, 5.55, 'fix'); line(9.25, 4.65, 8.55, 5.55, 'fix');
text(8.82, 4.36, 'תנור', 'tx'); text(8.9, 5.16, 'מקרר', 'tx');
text(10.7, 3.98, 'משטח 60', 'tx', -90); text(10.71, 3.15, 'כיור', 'tx', -90); text(10.68, 4.74, 'כיריים', 'tx', -90);
// main bathroom: floating vanity + vessel basin, wall-hung toilet, shower with glass screen
fx(6.45, 4.93, 7.25, 5.42); ell(6.73, 5.17, 0.24, 0.16, 'fix');
fx(8.34, 5.43, 8.4, 5.73); ell(8.12, 5.58, 0.27, 0.19, 'fix');           // carrier + bowl
rect(7.56, 6.16, 8.4, 6.2, 'glass');                                         // fixed glass screen
line(7.58, 6.2, 8.4, 7.3, 'fix thin'); line(8.4, 6.2, 7.58, 7.3, 'fix thin'); // shower tray symbol
fx(7.75, 7.2, 8.35, 7.25); circ(7.98, 6.78, 0.15, 'fix thin');               // linear drain, rain head
text(7.99, 7.1, 'מקלחת', 'tx'); text(6.85, 5.62, 'ארון כיור', 'tx'); text(8.05, 5.95, 'אסלה תלויה', 'tx');
// guest WC: floor-standing toilet with cistern, vanity with basin
fx(7.59, 7.99, 7.79, 8.41); ell(7.4, 8.2, 0.24, 0.18, 'fix');
fx(6.52, 8.96, 7.28, 9.4); ell(7.0, 9.2, 0.2, 0.13, 'fix');

// ---------------------------------------------------------------- walls
const pieces = (w) => {
  const ops = (w.openings || []).slice().sort((p, q) => p.from - q.from);
  const out = []; let cur = w.from;
  for (const op of ops) { out.push([cur, op.from]); cur = op.to; }
  out.push([cur, w.to]);
  return out.filter(([a, c]) => c - a > 1e-3);
};
for (const w of WALLS) {
  const cls = w.h ? 'wall-low' : w.t >= 0.29 ? 'wall-rc' : w.ext ? 'wall-ext' : 'wall-int';
  for (const [a, c] of pieces(w)) {
    if (w.axis === 'x') rect(a, w.at - w.t / 2, c, w.at + w.t / 2, cls);
    else rect(w.at - w.t / 2, a, w.at + w.t / 2, c, cls);
  }
}
// unknown / unfilmed spaces
for (const [a, b, c, d] of [[6.02, 9.52, 8.65, 12.0], [7.92, 7.42, 8.65, 9.52], [0.95, 11.7, 4.68, 12.0]]) rect(a, b, c, d, 'void');
text(7.33, 10.85, 'לא צולם', 'tvoid');

// ---------------------------------------------------------------- windows & glazing
const winLabels = [];
for (const w of WALLS) for (const op of w.openings || []) {
  if (op.kind !== 'window' && op.kind !== 'glazing') continue;
  const t = w.t;
  if (w.axis === 'x') {
    rect(op.from, w.at - t / 2, op.to, w.at + t / 2, 'win');
    line(op.from, w.at - 0.025, op.to, w.at - 0.025, 'winl'); line(op.from, w.at + 0.025, op.to, w.at + 0.025, 'winl');
  } else {
    rect(w.at - t / 2, op.from, w.at + t / 2, op.to, 'win');
    line(w.at - 0.025, op.from, w.at - 0.025, op.to, 'winl'); line(w.at + 0.025, op.from, w.at + 0.025, op.to, 'winl');
  }
  winLabels.push({ w, op });
}
// balcony slider marks + mullions
for (const z of [1.25, 2.43, 3.6]) line(-0.12, z, 0, z, 'winl');
line(-0.03, 3.55, -0.03, 4.72, 'door'); add(`<path class="door" d="M${X(-0.03)} ${Z(3.9)} l0 -${0.35 * S} m-1.2 2 l1.2 -2 l1.2 2"/>`);
// bathroom tilt window onto the light shaft (on the wall face)
rect(7.45, 4.92, 7.92, 4.95, 'win');
// window tags
const tag = (x, z, s, rot = 0) => text(x, z, s, 'tw', rot);
tag(10.1, 6.12, 'ח1 · 150/107 · ס.ח 108');
tag(0.72, 6.65, 'ח2 · 180/180 · ס.ח 45', -90);
tag(0.72, 10.05, 'ח3 · 90/100 · ס.ח 100 (ממ"ד)', -90);
tag(7.68, 4.86, 'ח4 · 47/95 · לפיר');
tag(-0.33, 2.4, 'ק1 · ויטרינה 470/230 · דלת הזזה 117', -90);

// ---------------------------------------------------------------- doors (leaf at 90° + swing arc)
const DTAG = { entry: 'ד1 · 90/210 · כניסה', bedroom: 'ד2 · 80/210', bathroom: 'ד3 · 80/210', mamad: 'ד4 · 80/205 · פלדה', wc: 'ד5 · 70/210 · זכוכית', terrace: 'ד6 · 100/220 · אלומיניום' };
for (const d of DOORS) {
  if (d.slide) continue;
  const len = d.to - d.from, h = d.hinge === 'from' ? d.from : d.to, dir = d.hinge === 'from' ? 1 : -1;
  let hx, hz, lx, lz, cx, cz;
  if (d.wall === 'z') { hx = d.at; hz = h; lx = d.at + d.swing * len; lz = h; cx = d.at; cz = h + dir * len; }
  else { hx = h; hz = d.at; lx = h; lz = d.at + d.swing * len; cx = h + dir * len; cz = d.at; }
  // leaf as a thin rectangle
  if (d.wall === 'z') rect(Math.min(hx, lx), hz - 0.02, Math.max(hx, lx), hz + 0.02, 'leaf');
  else rect(hx - 0.02, Math.min(hz, lz), hx + 0.02, Math.max(hz, lz), 'leaf');
  const a0 = Math.atan2(lz - hz, lx - hx), a1 = Math.atan2(cz - hz, cx - hx);
  let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  add(`<path class="arc" d="M${X(lx)} ${Z(lz)} A${len * S} ${len * S} 0 0 ${da > 0 ? 1 : 0} ${X(cx)} ${Z(cz)}"/>`);
  // tag on the swing side
  const mx = d.wall === 'z' ? d.at + d.swing * 0.42 : (d.from + d.to) / 2, mz = d.wall === 'z' ? (d.from + d.to) / 2 : d.at + d.swing * 0.42;
  text(mx + (d.wall === 'z' ? d.swing * 0.12 : 0), mz + (d.wall === 'x' ? 0.25 : 0), DTAG[d.id], 'td', d.wall === 'z' ? -90 : 0);
}
// open passages: overhead header (dashed)
line(4.8, 4.8, 4.8, 4.92, 'over'); line(5.9, 4.8, 5.9, 4.92, 'over');
text(5.35, 4.72, 'מעבר 110 · h=236', 'td');
text(8.33, 3.1, 'פתח 180', 'td', -90);

// ---------------------------------------------------------------- dimensions
function chain(ticks, axis, at, cls = 'dim') {
  // axis 'h': ticks are x values, line at z = at ; axis 'v': ticks are z values, line at x = at
  const a = ticks[0], b = ticks[ticks.length - 1];
  if (axis === 'h') line(a, at, b, at, cls); else line(at, a, at, b, cls);
  ticks.forEach((t) => {
    if (axis === 'h') { line(t, at - 0.12, t, at + 0.12, cls); add(`<line class="${cls}" x1="${X(t) - 1.2}" y1="${Z(at) + 1.2}" x2="${X(t) + 1.2}" y2="${Z(at) - 1.2}" stroke-width="0.45"/>`); }
    else { line(at - 0.12, t, at + 0.12, t, cls); add(`<line class="${cls}" x1="${X(at) - 1.2}" y1="${Z(t) + 1.2}" x2="${X(at) + 1.2}" y2="${Z(t) - 1.2}" stroke-width="0.45"/>`); }
  });
  for (let i = 0; i < ticks.length - 1; i++) {
    const p = ticks[i], q = ticks[i + 1], m = (p + q) / 2, v = cm(q - p);
    if (axis === 'h') text(m, at - 0.08, v, q - p < 0.5 ? 'tdim s' : 'tdim');
    else text(at - 0.08, m, v, q - p < 0.5 ? 'tdim s' : 'tdim', -90);
  }
}
// exterior chains
chain([-2.45, -2.2, -0.12, 0, 8.4, 8.65], 'h', -0.95);
chain([-2.45, 8.65], 'h', -1.6);
chain([8.4, 8.52, 11.0, 11.25], 'h', 6.55);
chain([0.95, 1.2, 4.85, 5.85, 8.4, 8.65], 'h', 17.35);
chain([-0.25, 0, 4.8, 5.05], 'v', -3.15);
chain([-0.25, 16.75], 'v', -3.8);
chain([4.92, 8.4, 8.7, 11.4, 11.7, 12.0, 12.25, 16.5, 16.75], 'v', 0.3);
chain([5.75, 7.55], 'v', -0.3);
chain([1.95, 2.2, 5.6, 5.85], 'v', 12.0);
chain([12.0, 12.25, 16.5, 16.75], 'v', 9.4);
chain([0, 0.15, 1.05, 2.2, 4.0], 'v', 9.25);
// internal room dimensions (interior, wall to wall)
const INNER = {
  living: { hz: 3.55, vx: 6.45 }, kitchen: { hz: 5.3, vx: 10.25 }, balcony: { hz: 3.3, vx: -0.45 },
  hallway: { hz: 11.6, vx: 5.35 }, bedroom: { hz: 7.6, vx: 4.25 }, mamad: { hz: 9.25, vx: 1.45 },
  bathroom: { hz: 6.4, vx: 7.45 }, wc: { hz: 7.8, vx: 6.85 }, terrace: { hz: 15.6, vx: 2.0 },
};
for (const r of ROOMS) {
  const [a, b, c, d] = r.rects[0], p = INNER[r.id];
  chain([a, c], 'h', p.hz, 'dim in');
  chain([b, d], 'v', p.vx, 'dim in');
}
// fixture dimensions
chain([2.2, 2.8], 'v', 9.15, 'dim in');      // return worktop depth
chain([9.33, 10.4, 11.0], 'h', 2.05, 'dim in');
chain([4.93, 5.42], 'v', 6.35, 'dim in');    // vanity depth
chain([6.45, 7.25], 'h', 5.52, 'dim in');    // vanity width
chain([6.2, 7.3], 'v', 8.3, 'dim in');       // shower depth
chain([7.58, 8.4], 'h', 7.38, 'dim in');     // shower width

// ---------------------------------------------------------------- room labels
const LBL = {
  living: [5.6, 2.55], kitchen: [9.78, 3.95], balcony: [-1.2, 2.8], hallway: [5.35, 9.6, -90], bedroom: [2.9, 7.95],
  mamad: [2.6, 9.95], bathroom: [6.72, 6.72], wc: [6.55, 8.45], terrace: [4.9, 14.3],
};
for (const r of ROOMS) {
  const [a, b, c, d] = r.rects[0], [x, z, rot = 0] = LBL[r.id];
  const nm = nameHe(r.id).split(' / ')[0];
  if (rot) { text(x - 0.05, z, `${nm} · ${roomArea(r.id).toFixed(1)} מ"ר`, 'tr s', rot); continue; }
  text(x, z, nm, r.id === 'wc' ? 'tr s' : 'tr');
  text(x, z + 0.33, `${roomArea(r.id).toFixed(1)} מ"ר`, 'ta');
  if (!['bathroom', 'wc'].includes(r.id)) text(x, z + 0.6, `${cm(c - a)}×${cm(d - b)}`, 'ta s ltr');   // width × depth
}
text(7.6, 2.65, 'פינת אוכל', 'tx');
text(4.9, 15.05, 'פרגולה (קווי מקווקו)', 'tx');
text(-1.2, 3.45, 'גג בד נפתח (מקווקו)', 'tx');

// ---------------------------------------------------------------- north arrow (assumed) + scale bar
const NX = 2.6, NZ = -1.3;
add(`<g transform="translate(${X(9.8)} ${Z(-0.6)})"><circle r="6" class="na"/><path d="M0 -5 L2.2 3 L0 1.6 L-2.2 3 Z" class="nafill"/><text y="-7.5" class="tna">N</text><text y="11" class="tx">צפון משוער</text></g>`);
void NX; void NZ;
add(`<g transform="translate(${X(-2.45)} ${Z(17.75)})">${[0, 1, 2, 3, 4].map((i) => `<rect x="${i * S}" y="0" width="${S}" height="1.6" class="${i % 2 ? 'sb1' : 'sb0'}"/><text x="${i * S}" y="4.8" class="tsb">${i}</text>`).join('')}<text x="${5 * S}" y="4.8" class="tsb">5 מ'</text><text x="${5.9 * S}" y="1.8" class="tsb">קנ"מ 1:50</text></g>`);

const drawing = o;

// ---------------------------------------------------------------- styles
const css = `
.f-por{fill:#f6f1e7}.f-bal{fill:#ecebe7}.f-wet{fill:#e6eef2}.f-ter{fill:#e3efd9}
.wall-ext{fill:#2b2b2b}.wall-int{fill:#4a4a4a}.wall-rc{fill:url(#hatch);stroke:#111;stroke-width:.35}.wall-low{fill:#9a9a96;stroke:#555;stroke-width:.2}
.void{fill:url(#voidh);stroke:#888;stroke-width:.2}.tvoid{font:2.2px Arial;fill:#888;text-anchor:middle}
.win{fill:#fff;stroke:#111;stroke-width:.3}.winl{stroke:#2a6fa8;stroke-width:.3}.glass{fill:#bcd8ea;stroke:#2a6fa8;stroke-width:.25}
.leaf{fill:#fff;stroke:#111;stroke-width:.35}.arc{fill:none;stroke:#111;stroke-width:.2;stroke-dasharray:1 .8}.door{fill:none;stroke:#2a6fa8;stroke-width:.35}
.fix{fill:#fff;stroke:#111;stroke-width:.3}.fix.thin{stroke-width:.15}.upper{fill:none;stroke:#666;stroke-width:.25;stroke-dasharray:1.2 .8}
.furn{fill:none;stroke:#b5b0a6;stroke-width:.25}
.over{fill:none;stroke:#8a8a8a;stroke-width:.25;stroke-dasharray:3 1 .6 1}.over.thin{stroke-width:.12}
.dim{stroke:#c0392b;stroke-width:.18;fill:none}.dim.in{stroke:#d35400}
.tdim{font:2.3px Arial;fill:#c0392b;text-anchor:middle}.tdim.s{font-size:1.8px}
.tr{font:bold 3.4px Arial;fill:#111;text-anchor:middle;direction:rtl}.tr.s{font-size:2.6px}
.ta{font:2.5px Arial;fill:#333;text-anchor:middle;direction:rtl}.ta.s{font-size:2.2px;fill:#666}.ltr{direction:ltr}
.tx{font:1.8px Arial;fill:#555;text-anchor:middle;direction:rtl}.td{font:1.9px Arial;fill:#2a6fa8;text-anchor:middle;direction:rtl}
.tw{font:1.9px Arial;fill:#2a6fa8;text-anchor:middle;direction:rtl}
.na{fill:#fff;stroke:#111;stroke-width:.3}.nafill{fill:#111}.tna{font:bold 3px Arial;text-anchor:middle}
.sb0{fill:#111}.sb1{fill:#fff;stroke:#111;stroke-width:.2}.tsb{font:2.2px Arial;text-anchor:middle}`;
const defs = `<defs>
<pattern id="hatch" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.6" height="1.6" fill="#555"/><line x1="0" y1="0" x2="0" y2="1.6" stroke="#ddd" stroke-width=".35"/></pattern>
<pattern id="voidh" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="2" height="2" fill="#f3f3f3"/><line x1="0" y1="0" x2="0" y2="2" stroke="#ccc" stroke-width=".25"/></pattern>
</defs>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}"><style>${css}</style>${defs}${drawing}</svg>`;
writeFileSync(new URL('../docs/architectural-plan.svg', import.meta.url), svg);

// ---------------------------------------------------------------- schedules (HTML panel)
const ROOM_FLOOR = { porcelain: 'פורצלן 60×60 מבריק', porcelainWarm: 'פורצלן 60×60', balconyTile: 'אריחי חוץ 33×33', encaustic: 'אריחים מעוטרים 20×20', grass: 'דשא סינתטי' };
const order = ['living', 'kitchen', 'balcony', 'hallway', 'bedroom', 'mamad', 'bathroom', 'wc', 'terrace'];
const roomRows = order.map((id) => { const r = ROOMS.find((q) => q.id === id), [a, b, c, d] = r.rects[0]; return `<tr><td>${nameHe(id)}</td><td>${cm(c - a)}×${cm(d - b)}</td><td>${roomArea(id).toFixed(1)}</td><td>${ROOM_FLOOR[r.floor]}</td></tr>`; }).join('');
const totIn = ['living', 'kitchen', 'hallway', 'bedroom', 'mamad', 'bathroom', 'wc'].reduce((s, id) => s + roomArea(id), 0);
const totOut = roomArea('balcony') + roomArea('terrace');
const ltr = (h) => h.replace(/(\d+(?:\.\d+)?)×(\d+(?:\.\d+)?)/g, '<bdi dir="ltr">$1×$2</bdi>');   // keep W×D order in RTL text
const sheet = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>תכנית אדריכלית – ${tour.apartment.name.he}</title>
<style>
@page{size:594mm 420mm;margin:0}
*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#111;background:#888}
.sheet{width:594mm;height:420mm;background:#fff;margin:0 auto;display:grid;grid-template-columns:${W}mm 1fr;gap:6mm;padding:10mm;border:0}
.draw{border:.4mm solid #111;padding:0;height:${H}mm;overflow:hidden}
.panel{display:flex;flex-direction:column;gap:3.2mm;font-size:2.9mm;height:${H}mm}
h1{font-size:6mm;margin:0}h2{font-size:3.6mm;margin:0 0 1.2mm;border-bottom:.3mm solid #111;padding-bottom:.6mm}
table{width:100%;border-collapse:collapse;font-size:2.55mm}td,th{border:.15mm solid #999;padding:.6mm 1mm;text-align:right}th{background:#eee}
.legend{display:grid;grid-template-columns:9mm 1fr;gap:1mm 2mm;align-items:center;font-size:2.5mm}.sw{height:3.2mm;border:.15mm solid #555}
.note{font-size:2.4mm;color:#333;line-height:1.35}.warn{border:.4mm solid #c0392b;color:#c0392b;padding:1.5mm;font-size:2.6mm;font-weight:bold}
.tb{margin-top:auto;border:.4mm solid #111;display:grid;grid-template-columns:1fr 1fr;font-size:2.6mm}.tb div{border:.15mm solid #999;padding:1.2mm}.tb .full{grid-column:1/3;font-size:4mm;font-weight:bold}
@media print{body{background:#fff}}
</style></head><body><div class="sheet">
<div class="draw">${svg.replace(/width="\d+mm" height="\d+mm"/, 'width="100%" height="100%"')}</div>
<div class="panel">${ltr(`
<h1>תכנית דירה – קומה טיפוסית</h1>
<div class="warn">מידות משוערות מתוך סרטון הליכה (±10–15 ס"מ). אינה תכנית מדידה – יש לאמת במדידה בשטח לפני תכנון/ביצוע.</div>
<div><h2>טבלת חדרים (מידות פנים, ס"מ)</h2><table><tr><th>חלל</th><th>מידות</th><th>מ"ר</th><th>ריצוף</th></tr>${roomRows}
<tr><th>סה"כ פנים</th><th></th><th>${totIn.toFixed(1)}</th><th>ברוטו כולל קירות ≈ 95</th></tr><tr><th>מרפסות</th><th></th><th>${totOut.toFixed(1)}</th><th></th></tr></table></div>
<div><h2>פתחים (רוחב/גובה, ס"מ)</h2><table><tr><th>סימון</th><th>מיקום</th><th>מידה</th><th>הערה</th></tr>
<tr><td>ד1</td><td>כניסה</td><td>90/210</td><td>דלת עץ</td></tr><tr><td>ד2</td><td>חדר שינה</td><td>80/210</td><td>עץ אלון, פתיחה פנימה</td></tr>
<tr><td>ד3</td><td>חדר רחצה</td><td>80/210</td><td>עץ אלון</td></tr><tr><td>ד4</td><td>ממ"ד</td><td>80/205</td><td>דלת פלדה הדף</td></tr>
<tr><td>ד5</td><td>שירותי אורחים</td><td>70/210</td><td>אלומיניום + זכוכית חלבית</td></tr><tr><td>ד6</td><td>יציאה למרפסת גג</td><td>100/220</td><td>אלומיניום + זכוכית</td></tr>
<tr><td>ק1</td><td>סלון ← מרפסת סוכה</td><td>470/230</td><td>ויטרינה, דלת הזזה 117</td></tr>
<tr><td>ח1</td><td>מטבח</td><td>150/107</td><td>ס.ח 108, זכוכית מחורצת, 3 כנפיים</td></tr><tr><td>ח2</td><td>חדר שינה</td><td>180/180</td><td>ס.ח 45</td></tr>
<tr><td>ח3</td><td>ממ"ד</td><td>90/100</td><td>ס.ח 100, חלון הדף</td></tr><tr><td>ח4</td><td>חדר רחצה</td><td>47/95</td><td>ס.ח 120, נטוי, לפיר אוורור</td></tr></table></div>
<div><h2>כלים סניטריים ומטבח</h2><table><tr><th>פריט</th><th>מיקום</th><th>מידה (ס"מ)</th></tr>
<tr><td>משטח עבודה ראשי</td><td>מטבח, קיר מזרחי</td><td>340×60, גובה 91</td></tr><tr><td>משטח פינתי</td><td>מטבח, קיר צפוני</td><td>107×60</td></tr>
<tr><td>כיור שקוע</td><td>מטבח</td><td>54×42</td></tr><tr><td>כיריים גז 4 להבות</td><td>מטבח</td><td>60×50</td></tr>
<tr><td>עמודת תנור</td><td>מטבח</td><td>60×60, גובה 216</td></tr><tr><td>מקרר דו-דלתי</td><td>מטבח</td><td>90×70</td></tr>
<tr><td>ארונות עליונים</td><td>מטבח</td><td>עומק 34 (מקווקו)</td></tr>
<tr><td>ארון כיור תלוי + כיור מונח</td><td>חדר רחצה</td><td>80×50; כיור 48×34</td></tr><tr><td>אסלה תלויה</td><td>חדר רחצה</td><td>52×37</td></tr>
<tr><td>מקלחון + מחיצת זכוכית</td><td>חדר רחצה</td><td>82×110, ניקוז קווי 60</td></tr>
<tr><td>אסלה עם מיכל</td><td>שירותי אורחים</td><td>60×42</td></tr><tr><td>ארון כיור</td><td>שירותי אורחים</td><td>76×44</td></tr></table></div>
<div class="legend"><div class="sw" style="background:#2b2b2b"></div><div>קיר חוץ 25</div><div class="sw" style="background:#4a4a4a"></div><div>מחיצה פנימית 12</div>
<div class="sw" style="background:repeating-linear-gradient(45deg,#555 0 1mm,#ddd 1mm 1.3mm)"></div><div>קיר בטון ממ"ד 30</div><div class="sw" style="background:#9a9a96"></div><div>מעקה / קיר נמוך</div>
<div class="sw" style="border-style:dashed;background:none"></div><div>תקרה מונמכת, פרגולה, גג בד (מעל)</div><div class="sw" style="border-color:#c0392b;background:none"></div><div>מידות (ס"מ): אדום – חוץ, כתום – פנים</div></div>
<div class="note">גובה תקרה 260 · תקרות מונמכות (מיזוג) 236 · קומה 3 משוערת. כיוון הצפון אינו ידוע מהסרטון ומוצג כהנחה. ריהוט באפור בהיר – להמחשה בלבד. אזורים מקווקווים "לא צולם" לא הופיעו בסרטון.</div>
<div class="tb"><div class="full">${tour.apartment.name.he}</div><div>תכנית: קומה – תנוחה</div><div>קנ"מ 1:50 (גיליון A2)</div><div>מקור: סרטון הליכה</div><div>תאריך: ${new Date().toLocaleDateString('he-IL')}</div></div>
</div>`)}</div></body></html>`;
writeFileSync(new URL('../docs/architectural-plan.html', import.meta.url), sheet);
console.log('docs/architectural-plan.html + .svg written');
