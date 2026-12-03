// ---------------------------------------------------------------------------
// Architectural floor plan sheet (A2 landscape, 1:50), generated from the same
// plan data as the 3D tour.   node tools/arch-plan.mjs   (npm run plan:pdf)
// v2: measured dimensions in colour, still-estimated ones in grey with "~".
// ---------------------------------------------------------------------------
import { writeFileSync, readFileSync } from 'node:fs';
import { ROOMS, WALLS, DOORS, SOFFITS, roomArea, P, INT, EXT, MAMAD, CEILING, SOFFIT, SOFFIT_LOW } from '../src/scene/plan.js';

const tour = JSON.parse(readFileSync(new URL('../public/tour.json', import.meta.url)));
const nameHe = (id) => tour.rooms.find((r) => r.id === id)?.name.he ?? id;
const { ZVN, ZN0, ZN1, XN1, ZNS, XNE } = P;
const { L2, XE, ZD, XH0, XH1, XT, XS, ZKN, ZKS, ZB0, ZB1, XB0, ZM0, ZM1, XM0, XM1, ZBA0, ZBA1, XBA0, XBA1, ZW0, ZW1, XW1, ZF, ZT0, ZT1, XT0, XT1 } = P;

// ---- sheet geometry (mm): 1 m = 20 mm → 1:50
const S = 20, W = 360, H = 400;
const X = (x) => +(14 + (x + 3.7) * S).toFixed(2);
const Z = (z) => +(10 + (z + 1.75) * S).toFixed(2);
const cm = (m) => { const v = Math.round(m * 1000) / 10; return Number.isInteger(v) ? v : v.toFixed(1); };

let o = '';
const add = (s) => { o += s + '\n'; };
const rect = (x0, z0, x1, z1, cls) => add(`<rect class="${cls}" x="${X(Math.min(x0, x1))}" y="${Z(Math.min(z0, z1))}" width="${(Math.abs(x1 - x0) * S).toFixed(2)}" height="${(Math.abs(z1 - z0) * S).toFixed(2)}"/>`);
const line = (x0, z0, x1, z1, cls) => add(`<line class="${cls}" x1="${X(x0)}" y1="${Z(z0)}" x2="${X(x1)}" y2="${Z(z1)}"/>`);
const circ = (x, z, r, cls) => add(`<circle class="${cls}" cx="${X(x)}" cy="${Z(z)}" r="${(r * S).toFixed(2)}"/>`);
const ell = (x, z, rx, rz, cls) => add(`<ellipse class="${cls}" cx="${X(x)}" cy="${Z(z)}" rx="${(rx * S).toFixed(2)}" ry="${(rz * S).toFixed(2)}"/>`);
const text = (x, z, s, cls = 't', rot = 0) => add(`<text class="${cls}" x="${X(x)}" y="${Z(z)}"${rot ? ` transform="rotate(${rot} ${X(x)} ${Z(z)})"` : ''}>${s}</text>`);

// ---------------------------------------------------------------- floors
const FLOOR = { porcelain: 'f-por', porcelainWarm: 'f-por', balconyTile: 'f-bal', encaustic: 'f-wet', grass: 'f-ter' };
for (const r of ROOMS) for (const [a, b, c, d] of r.rects) rect(a, b, c, d, FLOOR[r.floor]);
for (const w of WALLS) for (const op of w.openings || []) if (op.kind === 'door' || op.kind === 'open') {
  if (w.axis === 'x') rect(op.from, w.at - w.t / 2, op.to, w.at + w.t / 2, 'f-por');
  else rect(w.at - w.t / 2, op.from, w.at + w.t / 2, op.to, 'f-por');
}

// ---------------------------------------------------------------- furniture (light grey, for scale only)
const furn = (x0, z0, x1, z1) => rect(x0, z0, x1, z1, 'furn');
furn(0.15, L2 - 0.47, 1.75, L2 - 0.01);                                       // TV console
furn(XH0, 4.245, XH0 + 0.44, 5.395);                                         // hutch (faces east)
furn(1.2, 0.005, 3.5, 0.955); furn(1.4, 0.005, 3.3, 0.25); furn(1.2, 0.955, 2.05, 1.75);   // L-sectional
circ(0.55, 1.4, 0.4, 'furn'); ell(2.6, 1.85, 0.5, 0.3, 'furn');               // tub chair, coffee table
add(`<rect class="furn" x="${X(4.05 - 0.46)}" y="${Z(1.55 - 0.475)}" width="${0.92 * S}" height="${0.95 * S}" transform="rotate(${-0.93 * -57.3} ${X(4.05)} ${Z(1.55)})"/>`);
furn(4.55, 0.03, 5.65, 0.55);                                                 // armoire
furn(XE - 1.2, 1.85, XE, 2.65);                                               // dining table
for (const [x, z] of [[XE - 0.65, 1.57], [XE - 0.65, 2.93], [XE - 1.42, 2.25]]) furn(x - 0.22, z - 0.21, x + 0.22, z + 0.21);
furn(4.075, ZD - 0.5, 5.125, ZD);                                             // cherry side table
furn(-0.05, ZB0, 1.55, ZB0 + 2.08); furn(0.0, ZB0 + 0.06, 1.5, ZB0 + 0.45);   // bed
furn(-0.675, ZB0 + 0.04, -0.225, ZB0 + 0.4);                                  // nightstand
furn(XM0 + 0.05, ZM1 - 0.82, XM0 + 2.0, ZM1); furn(XM0 + 0.05, ZM0, XM0 + 1.65, ZM0 + 0.82);  // sofa-beds
furn(-1.875, 0.375, -1.425, 0.825); circ(-1.1, 0.55, 0.17, 'furn'); circ(-0.62, 0.7, 0.3, 'furn');
furn(XT1 - 1.98, ZT1 - 1.5, XT1 - 0.82, ZT1 - 0.7);                          // drying rack
rect(XH1 + 0.15, ZT0 + 0.02, XH1 + 1.65, ZT0 + 0.65, 'fix'); text(XH1 + 0.9, ZT0 + 0.4, 'מחסן', 'tx');

// ---------------------------------------------------------------- built-in wardrobes (solid outline)
const ward = (x0, z0, x1, z1, n) => { rect(x0, z0, x1, z1, 'fix'); line(x0, z0, x1, z1, 'fix thin'); for (let i = 1; i < n; i++) { const z = z0 + (z1 - z0) * i / n; line(x0, z, x1, z, 'fix thin'); } };
ward(XH0 - INT - 0.6, ZB0, XH0 - INT, ZB0 + 1.6, 2);
ward(XM1, ZN0, XN1, ZN1, 4);
text(XH0 - INT - 0.3, ZB0 + 0.85, 'ארון הזזה', 'tx', -90);
text(XM1 + 0.265, (ZN0 + ZN1) / 2, 'ארון בנישה', 'tx', -90);

// ---------------------------------------------------------------- overhead (dash-dot): soffits, pergola, awning
for (const [a, b, c, d] of SOFFITS) rect(a, b, c, d, 'over');
rect(XT0, ZT0, XT1, ZT1 - 0.05, 'over');
for (let x = XT0 + 0.05; x <= XT1; x += 0.6) line(x, ZT0, x, ZT1 - 0.05, 'over thin');
rect(-2.12, 0, -0.13, L2, 'over');

// ---------------------------------------------------------------- kitchen & sanitary fixtures
const fx = (x0, z0, x1, z1) => rect(x0, z0, x1, z1, 'fix');
const D = 0.63;
fx(XS - D, ZKN, XS, ZKS); fx(XE + 0.03, ZKN, XS - D, ZKN + D); rect(XE, ZKN, XE + 0.03, ZKN + D + 0.03, 'fix');
rect(XS - 0.33, ZKN, XS, ZKN + 1.995, 'upper');
const SZ = ZKN + 1.39, HZ = ZKN + 3.87;
fx(XS - 0.55, SZ - 0.28, XS - 0.1, SZ + 0.28); fx(XS - 0.51, SZ - 0.255, XS - 0.14, SZ + 0.255); circ(XS - 0.32, SZ, 0.025, 'fix');
fx(XS - 0.57, HZ - 0.375, XS - 0.07, HZ + 0.375); for (const [dx, dz] of [[-0.12, -0.2], [0.12, -0.2], [-0.12, 0.2], [0.12, 0.2], [0, 0]]) circ(XS - 0.32 + dx, HZ + dz, 0.06, 'fix');
fx(XT, ZD, XT + 0.67, ZD + 0.6); line(XT, ZD, XT + 0.67, ZD + 0.6, 'fix'); line(XT + 0.67, ZD, XT, ZD + 0.6, 'fix');
fx(XT, ZD + 0.715, XT + 0.7, ZD + 1.615); line(XT, ZD + 0.715, XT + 0.7, ZD + 1.615, 'fix'); line(XT + 0.7, ZD + 0.715, XT, ZD + 1.615, 'fix');
text(XT + 0.335, ZD + 0.36, 'תנור', 'tx'); text(XT + 0.35, ZD + 1.2, 'מקרר', 'tx');
text(XS - 0.32, ZKN + 2.6, 'משטח 63', 'tx', -90); text(XS - 0.32, SZ + 0.05, 'כיור', 'tx', -90); text(XS - 0.32, HZ + 0.05, 'כיריים', 'tx', -90);
text((XE + XS - D) / 2, ZKN + 0.36, 'משטח פינתי', 'tx');
// main bathroom
fx(XBA0 + 0.08, ZBA0, XBA0 + 0.92, ZBA0 + 0.52); ell(XBA0 + 0.38, ZBA0 + 0.27, 0.24, 0.16, 'fix');
fx(XBA1 - 0.06, ZBA0 + 0.55, XBA1, ZBA0 + 0.85); ell(XBA1 - 0.27, ZBA0 + 0.7, 0.27, 0.19, 'fix');
const zg = ZBA1 - 1.12, xg0 = XBA1 - 0.82, xd = XBA1 - 0.42;
rect(xd, zg - 0.02, XBA1, zg + 0.02, 'glass');
rect(xg0, zg - 0.015, xd, zg + 0.015, 'glass');
add(`<path class="arc" d="M${X(xg0)} ${Z(zg)} A${(xd - xg0) * S} ${(xd - xg0) * S} 0 0 0 ${X(xd)} ${Z(zg - (xd - xg0))}"/>`);
line(xg0, zg, XBA1, ZBA1, 'fix thin'); line(XBA1, zg, xg0, ZBA1, 'fix thin');
fx(XBA1 - 0.7, ZBA1 - 0.1, XBA1 - 0.1, ZBA1 - 0.05); circ(XBA1 - 0.4, ZBA1 - 0.5, 0.15, 'fix thin');
text((xg0 + XBA1) / 2, ZBA1 - 0.25, 'מקלחת', 'tx'); text(XBA0 + 0.5, ZBA0 + 0.68, 'ארון כיור', 'tx'); text(XBA1 - 0.3, ZBA0 + 1.1, 'אסלה תלויה', 'tx');
// guest WC
fx(XW1 - 0.21, ZW0 + 0.79, XW1, ZW0 + 1.21); ell(XW1 - 0.45, ZW0 + 1.0, 0.24, 0.18, 'fix');
fx(XBA0 + 0.45, ZW1 - 0.46, XBA0 + 1.21, ZW1); ell(XBA0 + 0.83, ZW1 - 0.24, 0.19, 0.13, 'fix');

// ---------------------------------------------------------------- walls
const pieces = (w) => {
  const ops = (w.openings || []).slice().sort((p, q) => p.from - q.from);
  const out = []; let cur = w.from;
  for (const op of ops) { out.push([cur, op.from]); cur = op.to; }
  out.push([cur, w.to]);
  return out.filter(([a, c]) => c - a > 1e-3);
};
for (const w of WALLS) {
  const cls = w.h ? 'wall-low' : w.t >= MAMAD - 0.001 && !w.ext ? 'wall-rc' : (w.t >= MAMAD - 0.001 && w.t < EXT) ? 'wall-rc' : w.ext ? 'wall-ext' : 'wall-int';
  for (const [a, c] of pieces(w)) {
    if (w.axis === 'x') rect(a, w.at - w.t / 2, c, w.at + w.t / 2, cls);
    else rect(w.at - w.t / 2, a, w.at + w.t / 2, c, cls);
  }
}
for (const [a, b, c, d] of [[XM0 - MAMAD, ZM1 + MAMAD, XH0 - INT, ZF]]) rect(a, b, c, d, 'void');

// ---------------------------------------------------------------- windows & glazing
for (const w of WALLS) for (const op of w.openings || []) {
  if (op.kind !== 'window' && op.kind !== 'glazing') continue;
  const t = w.t;
  if (w.axis === 'x') { rect(op.from, w.at - t / 2, op.to, w.at + t / 2, 'win'); line(op.from, w.at - 0.025, op.to, w.at - 0.025, 'winl'); line(op.from, w.at + 0.025, op.to, w.at + 0.025, 'winl'); }
  else { rect(w.at - t / 2, op.from, w.at + t / 2, op.to, 'win'); line(w.at - 0.025, op.from, w.at - 0.025, op.to, 'winl'); line(w.at + 0.025, op.from, w.at + 0.025, op.to, 'winl'); }
}
for (const z of [1.319, 2.639]) line(-0.13, z, 0, z, 'winl');
add(`<path class="door" d="M${X(-0.035)} ${Z(3.3)} L${X(-0.035)} ${Z(1.9)} m-1.2 2 l1.2 -2 l1.2 2"/>`);
rect(XBA1 - 0.6, ZBA0, XBA1 - 0.13, ZBA0 + 0.03, 'win');
const tag = (x, z, s, rot = 0, est = false) => text(x, z, s, est ? 'tw est' : 'tw', rot);
tag((XT + XS) / 2, ZKS + EXT + 0.25, 'ח1 · 258/105 · ס.ח 110.5');
tag(XB0 - EXT - 0.22, ZB0 + 1.73, 'ח2 · ~180/180 · ס.ח ~45', -90, true);
tag(XM0 - MAMAD - 0.22, ZM0 + 1.35, 'ח3 · ~90/100 · ס.ח ~100 (ממ"ד)', -90, true);
tag(XBA1 - 0.37, ZBA0 + 0.18, 'ח4 · ~47/95', 0, true);
tag(XBA0 + 0.85, ZF + EXT + 0.25, 'ח5 · ~60/65', 0, true);
tag(-0.36, 1.98, 'ק1 · ויטרינה 395.8/220 · 3 כנפי הזזה · פתח 255', -90);

// ---------------------------------------------------------------- doors (leaf at 90° + swing arc)
const DTAG = { entry: ['ד1 · 77/200', false], bedroom: ['ד2 · ~80/200', true], bathroom: ['ד3 · ~80/200', true], mamad: ['ד4 · ~80/205 · פלדה', true], wc: ['ד5 · ~70/200 · זכוכית', true], terrace: ['ד6 · ~85/205', true] };
for (const d of DOORS) {
  if (d.slide) continue;
  const len = d.to - d.from, h = d.hinge === 'from' ? d.from : d.to, dir = d.hinge === 'from' ? 1 : -1;
  let hx, hz, lx, lz, cx, cz;
  if (d.wall === 'z') { hx = d.at; hz = h; lx = d.at + d.swing * len; lz = h; cx = d.at; cz = h + dir * len; }
  else { hx = h; hz = d.at; lx = h; lz = d.at + d.swing * len; cx = h + dir * len; cz = d.at; }
  if (d.wall === 'z') rect(Math.min(hx, lx), hz - 0.02, Math.max(hx, lx), hz + 0.02, 'leaf');
  else rect(hx - 0.02, Math.min(hz, lz), hx + 0.02, Math.max(hz, lz), 'leaf');
  const a0 = Math.atan2(lz - hz, lx - hx), a1 = Math.atan2(cz - hz, cx - hx);
  let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  add(`<path class="arc" d="M${X(lx)} ${Z(lz)} A${len * S} ${len * S} 0 0 ${da > 0 ? 1 : 0} ${X(cx)} ${Z(cz)}"/>`);
  const [label, est] = DTAG[d.id];
  const mx = d.wall === 'z' ? d.at - d.swing * 0.3 : (d.from + d.to) / 2, mz = d.wall === 'z' ? (d.from + d.to) / 2 : d.at - d.swing * 0.3;
  text(mx, mz, label, est ? 'td est' : 'td', d.wall === 'z' ? -90 : 0);
}
text((XH0 + XH1) / 2, ZD - 0.12, 'מעבר 95.2 · h=218', 'td');
text(XE + 0.12, (ZKN + ZD) / 2, 'פתח למטבח 242', 'td', -90);
text(1.3, L2 - 0.6, `תקרה מונמכת h=${cm(SOFFIT)}`, 'tx');
text((XH0 + XH1) / 2 + 0.07, ZF - 1.2, `h=${cm(SOFFIT_LOW)}`, 'tx', -90);

// ---------------------------------------------------------------- dimensions
function chain(ticks, axis, at, est = false, cls = 'dim') {
  // ticks: numbers, or [value, isEstimated] pairs; a segment is estimated if either end is
  const tv = ticks.map((t) => (Array.isArray(t) ? t[0] : t)), te = ticks.map((t) => (Array.isArray(t) ? t[1] : est));
  const c = est ? `${cls} est` : cls;
  if (axis === 'h') line(tv[0], at, tv[tv.length - 1], at, c); else line(at, tv[0], at, tv[tv.length - 1], c);
  tv.forEach((t) => {
    if (axis === 'h') { line(t, at - 0.12, t, at + 0.12, c); add(`<line class="${c}" x1="${X(t) - 1.2}" y1="${Z(at) + 1.2}" x2="${X(t) + 1.2}" y2="${Z(at) - 1.2}" stroke-width="0.45"/>`); }
    else { line(at - 0.12, t, at + 0.12, t, c); add(`<line class="${c}" x1="${X(at) - 1.2}" y1="${Z(t) + 1.2}" x2="${X(at) + 1.2}" y2="${Z(t) - 1.2}" stroke-width="0.45"/>`); }
  });
  for (let i = 0; i < tv.length - 1; i++) {
    const p = tv[i], q = tv[i + 1], m = (p + q) / 2, e = est || te[i] || te[i + 1];
    const v = `${e ? '~' : ''}${cm(q - p)}`, k = `tdim${q - p < 0.5 ? ' s' : ''}${e ? ' est' : ''}${cls.includes('in') ? ' in' : ''}`;
    if (axis === 'h') text(m, at - 0.08, v, k); else text(at - 0.08, m, v, k, -90);
  }
}
const E = (v) => [v, true];
// exterior chains
chain([E(-2.35), E(-2.08), E(-0.13), 0, XE, XE + EXT], 'h', -0.95);
chain([E(-2.35), XE + EXT], 'h', -1.55, true);
chain([XE, XS, XS + EXT], 'h', ZKN - EXT - 0.55);
chain([0, 0.25, 1.022, ZKN], 'v', XE + EXT + 0.55);
chain([ZKN, ZKS], 'v', XS + EXT + 0.55);
chain([XT, XS], 'h', ZKS + EXT + 0.6);
chain([-0.27, 0, 3.958, L2], 'v', -2.85);
chain([L2, ZB0 + 0.83, ZB0 + 2.63, ZB1, ZB1 + MAMAD, ZM0 + 0.9, ZM0 + 1.8, ZM1].map((v, i) => (i >= 1 && i <= 2) || (i >= 5 && i <= 6) ? E(v) : v), 'v', XB0 - EXT - 0.6);
chain([-0.27, ZT1 + EXT], 'v', -3.45, true);
chain([XT0 - EXT, XT0, XT1, XNE, XNE + EXT], 'h', ZT1 + EXT + 0.6, true);
chain([ZF, ZT0, ZNS, ZT1, ZT1 + EXT], 'v', XNE + EXT + 0.6, true);
// along the TV wall and the dining back wall (L6 / L7 / L8)
chain([0, XH0], 'h', L2 - 0.85, false, 'dim in');
chain([XH0, XH1, XT, XT + 0.67], 'h', ZD - 0.45, false, 'dim in');   // L7 95.2, L8 257 = 190 + oven tower 67
// internal room dimensions
const IN = (ticks, axis, at, est = false) => chain(ticks, axis, at, est, 'dim in');
IN([0, XE], 'h', 3.3); IN([0, L2], 'v', 4.4);
IN([L2, ZD], 'v', 5.75);
IN([XE, XS], 'h', 4.75); IN([XT, XT + 0.67, XS], 'h', ZD + 1.85); IN([ZKN, ZKS], 'v', XS - 0.9); IN([ZKN, ZKN + 1.39, ZKN + 3.87], 'v', XS - 1.25);
IN([-2.08, -0.13], 'h', 3.4, true); IN([0, L2], 'v', -0.5, true);
IN([ZD, ZF], 'v', (XH0 + XH1) / 2 + 0.25, true); IN([XH0, XH1], 'h', ZF - 0.35);
IN([XB0, XH0 - INT], 'h', ZB1 - 0.1); IN([ZB0, ZB1], 'v', XB0 + 0.35); IN([ZB0, ZB0 + 1.87], 'v', XH0 - INT - 0.75);
IN([XM0, XM1], 'h', ZM0 + 1.0); IN([ZM0, ZM1], 'v', XM0 + 0.35);
IN([ZN0, ZN1], 'v', XM1 - 0.25); IN([XM1, XN1], 'h', ZN1 + 0.0);
IN([XM1 + MAMAD, XH0 - INT], 'h', ZM0 + 0.45, true);
IN([XT1, XNE], 'h', ZNS + 0.4, true); IN([ZNS, ZT1], 'v', XNE - 0.4, true);
IN([XBA0, XBA1], 'h', ZBA0 + 1.95, true); IN([ZBA0, ZBA1], 'v', XBA0 + 0.2, true);
IN([XBA0, XW1], 'h', ZW0 + 0.45, true); IN([ZW0, ZW1], 'v', XBA0 + 0.2, true);
IN([XT0, XT1], 'h', ZT1 - 0.4, true); IN([ZT0, ZT1], 'v', XT0 + 0.5, true);

// ---------------------------------------------------------------- room labels
const LBL = {
  living: [2.3, 2.75], kitchen: [7.45, 5.25], balcony: [-1.1, 2.35], hallway: [3.0, 8.8, -90], bedroom: [-0.65, ZB0 + 1.7],
  mamad: [0.9, ZM0 + 1.55], bathroom: [XBA0 + 0.55, ZBA0 + 1.05], wc: [XBA0 + 0.6, ZW0 + 0.95], terrace: [2.6, 13.0],
};
for (const r of ROOMS) {
  const [x, z, rot = 0] = LBL[r.id];
  const nm = nameHe(r.id).split(' / ')[0];
  const area = `${r.est ? '~' : ''}${roomArea(r.id).toFixed(1)} מ"ר`;
  if (rot) { text(x, z, `${nm} · ${area}`, 'tr s', rot); continue; }
  text(x, z, nm, r.id === 'wc' || r.id === 'bathroom' ? 'tr s' : 'tr');
  text(x, z + 0.33, area, r.est ? 'ta est' : 'ta');
}
text(XE - 0.6, 3.2, 'פינת אוכל', 'tx');
text(2.6, 13.55, 'פרגולה (מקווקו)', 'tx');
text((XT1 + XNE) / 2, (ZNS + ZT1) / 2, 'נישה (משוערת)', 'tx');
text((XM1 + MAMAD + XH0 - INT) / 2, ZM0 + 0.7, 'מבואה', 'tx');
text(-1.1, 2.75, 'גג בד (מקווקו)', 'tx');

// ---------------------------------------------------------------- north arrow (measured: glazing faces west) + scale bar
add(`<g transform="translate(${X(8.4)} ${Z(-0.9)})"><circle r="6" class="na"/><path d="M0 -5 L2.2 3 L0 1.6 L-2.2 3 Z" class="nafill"/><text y="-7.5" class="tna">N</text></g>`);
add(`<g transform="translate(${X(-3.5)} ${Z(ZT1 + 1.45)})">${[0, 1, 2, 3, 4].map((i) => `<rect x="${i * S}" y="0" width="${S}" height="1.6" class="${i % 2 ? 'sb1' : 'sb0'}"/><text x="${i * S}" y="4.8" class="tsb">${i}</text>`).join('')}<text x="${5 * S}" y="4.8" class="tsb">5 מ'</text><text x="${5.9 * S}" y="1.8" class="tsb">קנ"מ 1:50</text></g>`);

const drawing = o;
const css = `
.f-por{fill:#f6f1e7}.f-bal{fill:#ecebe7}.f-wet{fill:#e6eef2}.f-ter{fill:#e3efd9}
.wall-ext{fill:#2b2b2b}.wall-int{fill:#4a4a4a}.wall-rc{fill:url(#hatch);stroke:#111;stroke-width:.35}.wall-low{fill:#9a9a96;stroke:#555;stroke-width:.2}
.void{fill:url(#voidh);stroke:#888;stroke-width:.2}.tvoid{font:2.2px Arial;fill:#888;text-anchor:middle}
.win{fill:#fff;stroke:#111;stroke-width:.3}.winl{stroke:#2a6fa8;stroke-width:.3}.glass{fill:#bcd8ea;stroke:#2a6fa8;stroke-width:.25}
.leaf{fill:#fff;stroke:#111;stroke-width:.35}.arc{fill:none;stroke:#111;stroke-width:.2;stroke-dasharray:1 .8}.door{fill:none;stroke:#2a6fa8;stroke-width:.35}
.fix{fill:#fff;stroke:#111;stroke-width:.3}.fix.thin{stroke-width:.15;fill:none}.upper{fill:none;stroke:#666;stroke-width:.25;stroke-dasharray:1.2 .8}
.furn{fill:none;stroke:#b5b0a6;stroke-width:.25}
.over{fill:none;stroke:#8a8a8a;stroke-width:.25;stroke-dasharray:3 1 .6 1}.over.thin{stroke-width:.12}
.dim{stroke:#c0392b;stroke-width:.18;fill:none}.dim.in{stroke:#d35400}.dim.est{stroke:#9a9a9a;stroke-dasharray:1 .6}
.tdim{font:2.3px Arial;fill:#c0392b;text-anchor:middle}.tdim.in{fill:#d35400}.tdim.s{font-size:1.8px}.tdim.est{fill:#8a8a8a;font-style:italic}
.tr{font:bold 3.4px Arial;fill:#111;text-anchor:middle;direction:rtl}.tr.s{font-size:2.6px}
.ta{font:2.5px Arial;fill:#333;text-anchor:middle;direction:rtl}.ta.est{fill:#8a8a8a;font-style:italic}
.tx{font:1.8px Arial;fill:#555;text-anchor:middle;direction:rtl}.td{font:1.9px Arial;fill:#2a6fa8;text-anchor:middle;direction:rtl}.td.est,.tw.est{fill:#8a8a8a;font-style:italic}
.tw{font:1.9px Arial;fill:#2a6fa8;text-anchor:middle;direction:rtl}
.na{fill:#fff;stroke:#111;stroke-width:.3}.nafill{fill:#111}.tna{font:bold 3px Arial;text-anchor:middle}
.sb0{fill:#111}.sb1{fill:#fff;stroke:#111;stroke-width:.2}.tsb{font:2.2px Arial;text-anchor:middle}`;
const defs = `<defs>
<pattern id="hatch" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.6" height="1.6" fill="#555"/><line x1="0" y1="0" x2="0" y2="1.6" stroke="#ddd" stroke-width=".35"/></pattern>
<pattern id="voidh" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="2" height="2" fill="#f3f3f3"/><line x1="0" y1="0" x2="0" y2="2" stroke="#ccc" stroke-width=".25"/></pattern>
</defs>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}"><style>${css}</style>${defs}${drawing}</svg>`;
writeFileSync(new URL('../docs/architectural-plan.svg', import.meta.url), svg);

// ---------------------------------------------------------------- schedules
const ROOM_FLOOR = { porcelain: 'פורצלן 60×60 מבריק', porcelainWarm: 'פורצלן 60×60', balconyTile: 'אריחי חוץ 33×33', encaustic: 'אריחים מעוטרים 20×20', grass: 'דשא סינתטי' };
const order = ['living', 'kitchen', 'balcony', 'hallway', 'bedroom', 'mamad', 'bathroom', 'wc', 'terrace'];
const dims = (id) => {
  const r = ROOMS.find((q) => q.id === id), [a, b, c, d] = r.rects[0], t = r.est ? '~' : '';
  if (id === 'living') return `${cm(c - a)}×${cm(d - b)} + ${cm(XE - XH0)}×${cm(ZD - L2)}`;
  if (id === 'kitchen') return `${cm(XS - XE)}×${cm(ZD - ZKN)} + ${cm(XS - XT)}×${cm(ZKS - ZD)}`;
  return `${t}${cm(c - a)}×${t}${cm(d - b)}`;
};
const roomRows = order.map((id) => { const r = ROOMS.find((q) => q.id === id); return `<tr${r.est ? ' class="est"' : ''}><td>${nameHe(id)}</td><td>${dims(id)}</td><td>${r.est ? '~' : ''}${roomArea(id).toFixed(1)}</td><td>${ROOM_FLOOR[r.floor]}</td><td>${r.est ? 'משוער' : 'נמדד'}</td></tr>`; }).join('');
const totIn = ['living', 'kitchen', 'hallway', 'bedroom', 'mamad', 'bathroom', 'wc'].reduce((s, id) => s + roomArea(id), 0);
const totOut = roomArea('balcony') + roomArea('terrace');
const ltr = (h) => h.replace(/(~?\d+(?:\.\d+)?)×(~?\d+(?:\.\d+)?)/g, '<bdi dir="ltr">$1×$2</bdi>');
const sheet = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>תכנית אדריכלית – ${tour.apartment.name.he}</title>
<style>
@page{size:594mm 420mm;margin:0}
*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#111;background:#888}
.sheet{width:594mm;height:420mm;background:#fff;margin:0 auto;display:grid;grid-template-columns:${W}mm 1fr;gap:6mm;padding:10mm}
.draw{border:.4mm solid #111;height:${H}mm;overflow:hidden}
.panel{display:flex;flex-direction:column;gap:2.6mm;font-size:2.8mm;height:${H}mm}
h1{font-size:5.6mm;margin:0}h2{font-size:3.4mm;margin:0 0 1mm;border-bottom:.3mm solid #111;padding-bottom:.5mm}
table{width:100%;border-collapse:collapse;font-size:2.45mm}td,th{border:.15mm solid #999;padding:.5mm 1mm;text-align:right}th{background:#eee}tr.est td{color:#777;font-style:italic}
.legend{display:grid;grid-template-columns:9mm 1fr 9mm 1fr;gap:1mm 2mm;align-items:center;font-size:2.4mm}.sw{height:3.2mm;border:.15mm solid #555}
.note{font-size:2.35mm;color:#333;line-height:1.35}.warn{border:.4mm solid #c0392b;color:#c0392b;padding:1.3mm;font-size:2.5mm;font-weight:bold}
.tb{margin-top:auto;border:.4mm solid #111;display:grid;grid-template-columns:1fr 1fr;font-size:2.6mm}.tb div{border:.15mm solid #999;padding:1.1mm}.tb .full{grid-column:1/3;font-size:4mm;font-weight:bold}
@media print{body{background:#fff}}
</style></head><body><div class="sheet">
<div class="draw">${svg.replace(/width="\d+mm" height="\d+mm"/, 'width="100%" height="100%"')}</div>
<div class="panel">${ltr(`
<h1>תכנית דירה – גרסה 2 (לפי מדידות 2.12.26)</h1>
<div class="warn">מידות בצבע = נמדדו בשטח (2.12.26). מידות באפור עם ~ = הערכה שטרם נמדדה (מסדרון, חדרי רחצה, מרפסות, חלונות החדרים). יש לאמת לפני ביצוע.</div>
<div><h2>טבלת חדרים (מידות פנים, ס"מ)</h2><table><tr><th>חלל</th><th>מידות</th><th>מ"ר</th><th>ריצוף</th><th>מקור</th></tr>${roomRows}
<tr><th>סה"כ פנים</th><th></th><th>~${totIn.toFixed(1)}</th><th>ברוטו כולל קירות ≈ ${Math.round(totIn * 1.1)}</th><th></th></tr><tr><th>מרפסות</th><th></th><th>~${totOut.toFixed(1)}</th><th></th><th></th></tr></table></div>
<div><h2>פתחים (רוחב/גובה, ס"מ)</h2><table><tr><th>סימון</th><th>מיקום</th><th>מידה</th><th>הערה</th></tr>
<tr><td>ד1</td><td>כניסה</td><td>77.2/200</td><td>דלת לבנה, 25 ס"מ מהפינה</td></tr>
<tr class="est"><td>ד2</td><td>חדר שינה</td><td>~80/200</td><td>187 ס"מ מקיר ראש המיטה (נמדד)</td></tr>
<tr class="est"><td>ד3</td><td>חדר רחצה</td><td>~80/200</td><td>עץ אלון</td></tr>
<tr class="est"><td>ד4</td><td>ממ"ד</td><td>~80/205</td><td>דלת פלדה הדף</td></tr>
<tr class="est"><td>ד5</td><td>שירותי אורחים</td><td>~70/200</td><td>אלומיניום + זכוכית חלבית</td></tr>
<tr class="est"><td>ד6</td><td>מרפסת גג</td><td>~85/205</td><td>דלת לבנה, נפתחת החוצה</td></tr>
<tr><td>ק1</td><td>סלון ← מרפסת סוכה</td><td>395.8/220</td><td>3 כנפי הזזה, פתח 255; 11 ס"מ עד קיר הטלוויזיה</td></tr>
<tr><td>—</td><td>מעבר למסדרון</td><td>95.2/218</td><td>תקרה מונמכת</td></tr>
<tr><td>—</td><td>פתח למטבח</td><td>242</td><td>מקצה קיר הטיח עד עמודת התנור</td></tr>
<tr><td>ח1</td><td>מטבח</td><td>258/105</td><td>ס.ח 110.5, צמוד לקיר הכיור</td></tr>
<tr class="est"><td>ח2</td><td>חדר שינה</td><td>~180/180</td><td>ס.ח ~45</td></tr>
<tr class="est"><td>ח3</td><td>ממ"ד</td><td>~90/100</td><td>ס.ח ~100</td></tr>
<tr class="est"><td>ח4</td><td>חדר רחצה</td><td>~47/95</td><td>נטוי, לפיר</td></tr>
<tr class="est"><td>ח5</td><td>שירותי אורחים</td><td>~60/65</td><td>חלבי, מעל הכיור</td></tr></table></div>
<div><h2>מטבח וכלים סניטריים</h2><table><tr><th>פריט</th><th>מידה (ס"מ)</th></tr>
<tr><td>משטח עבודה לאורך קיר הכיור</td><td>445×63, גובה 92</td></tr><tr><td>משטח פינתי (עד הפאנל)</td><td>160</td></tr>
<tr><td>כיור: מרכז מהקיר הצפוני</td><td>139; פנים 51, עומק 19</td></tr><tr><td>כיריים: מרכז מהקיר הצפוני</td><td>387; רוחב 75</td></tr>
<tr><td>עמודת תנור / נישת מקרר</td><td>67 / 113</td></tr><tr><td>מעבר: קיר הכיור ← דופן עמודת התנור</td><td>191.5</td></tr>
<tr><td>ארונות עליונים</td><td>199.5×33, תחתית 142.5</td></tr>
<tr class="est"><td>ארון כיור + כיור מונח / אסלה תלויה</td><td>~80×50 / ~52</td></tr>
<tr class="est"><td>מקלחון: קבוע + דלת זכוכית</td><td>~82×110</td></tr>
<tr class="est"><td>שירותי אורחים: אסלה + ארון כיור</td><td>~60 / ~76×44</td></tr></table></div>
<div class="legend"><div class="sw" style="background:#2b2b2b"></div><div>קיר חוץ 27</div><div class="sw" style="background:#4a4a4a"></div><div>מחיצה 13</div>
<div class="sw" style="background:repeating-linear-gradient(45deg,#555 0 1mm,#ddd 1mm 1.3mm)"></div><div>קיר ממ"ד 25</div><div class="sw" style="background:#9a9a96"></div><div>מעקה / קיר נמוך</div>
<div class="sw" style="border-color:#c0392b;background:none"></div><div>מידה שנמדדה</div><div class="sw" style="border-color:#9a9a9a;border-style:dashed;background:none"></div><div>~ מידה משוערת</div></div>
<div class="note">גובה תקרה 265 · תקרה מונמכת 218, ובהמשך המסדרון 206.5 · קומה 2 · הויטרינה פונה מערבה (נמדד במצפן). ריהוט באפור בהיר – להמחשה בלבד.</div>
<div class="tb"><div class="full">${tour.apartment.name.he}</div><div>תכנית: קומה – תנוחה (גרסה 2)</div><div>קנ"מ 1:50 (גיליון A2)</div><div>מקור: מדידות 2.12.26 + וידאו</div><div>תאריך: ${new Date().toLocaleDateString('he-IL')}</div></div>
`)}</div></div></body></html>`;
writeFileSync(new URL('../docs/architectural-plan.html', import.meta.url), sheet);
console.log('docs/architectural-plan.html + .svg written');
void CEILING;
