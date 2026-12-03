// ---------------------------------------------------------------------------
// FURNITURE, FIXTURES & DECOR — as filmed (personal clutter omitted).
// Local convention for every item: width along local x, depth along local z,
// FRONT faces local +z. `ry` rotates the item: 0 → faces south, π → north,
// -π/2 → faces west, +π/2 → faces east.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { CEILING, SOFFIT, SOFFIT_LOW, INT, EXT, P } from './plan.js';

let b, M;

// placement helper: returns functions that work in the item's local frame
function at(cx, cz, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const P = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
  return {
    box(w, h, d, mat, lx, y, lz, o = {}) { const [x, z] = P(lx, lz); return b.box(w, h, d, mat, x, y, z, { ...o, ry: ry + (o.ry || 0) }); },
    cyl(rt, rb, h, mat, lx, y, lz, o = {}) { const [x, z] = P(lx, lz); return b.cyl(rt, rb, h, mat, x, y, z, { ...o, ry: ry + (o.ry || 0) }); },
    geo(g, mat, lx, y, lz, o = {}) { const [x, z] = P(lx, lz); return b.add(g, mat, x, y, z, { ...o, ry: ry + (o.ry || 0) }); },
    shadow(w, d, lx = 0, lz = 0, k = 1.35) { const [x, z] = P(lx, lz); contact(x, z, w * k, d * k, ry); },
    collide(w, d, lx = 0, lz = 0, h = 0.9) {
      const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, q]) => P(lx + a, lz + q));
      const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
      b.collider(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), { y1: h });
    },
  };
}

const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function contact(x, z, w, d, ry = 0) {
  const g = plane.clone(); g.scale(w, 1, d);
  b.add(g, M.contact, x, 0.004, z, { ry, keepUV: true, cast: false, layer: 'fx' });
}

// ============================================================ generic pieces
function sofa(cx, cz, ry, { seats = 3, w = 2.3, d = 0.95, mat = M.sofa, pillows = [] } = {}) {
  const f = at(cx, cz, ry), armW = 0.2, seatH = 0.44, backT = 0.24;
  f.box(w - 0.06, 0.18, d - 0.06, mat, 0, 0.12, 0, { r: 0.04 });                         // base
  f.box(armW, 0.62, d, mat, -w / 2 + armW / 2, 0.31, 0, { r: 0.07, seg: 3 });           // arms
  f.box(armW, 0.62, d, mat, w / 2 - armW / 2, 0.31, 0, { r: 0.07, seg: 3 });
  f.box(w - armW * 2, 0.8, backT, mat, 0, 0.42, -d / 2 + backT / 2, { r: 0.06, seg: 3 });   // back frame
  const sw = (w - armW * 2) / seats;
  for (let i = 0; i < seats; i++) {
    const x = -w / 2 + armW + sw * (i + 0.5);
    f.box(sw - 0.015, 0.2, d - backT - 0.02, mat, x, seatH - 0.1 + 0.05, backT / 2, { r: 0.07, seg: 3 });             // seat cushion
    f.box(sw - 0.03, 0.46, 0.2, mat, x, 0.66, -d / 2 + backT + 0.04, { r: 0.09, seg: 3, rx: -0.12 });                  // back cushion
  }
  pillows.forEach((pm, i) => f.box(0.42, 0.4, 0.13, pm, -w / 2 + armW + 0.28 + i * 0.36, 0.66, -d / 2 + backT + 0.2, { r: 0.07, seg: 3, rx: -0.3, ry: (i % 2 ? 0.25 : -0.2) }));
  f.shadow(w, d); f.collide(w, d);
}

function recliner(cx, cz, ry, mat = M.sofa) {
  const f = at(cx, cz, ry), w = 0.92, d = 0.95;
  f.box(w - 0.04, 0.2, d - 0.08, mat, 0, 0.12, 0, { r: 0.04 });
  f.box(0.2, 0.62, d, mat, -w / 2 + 0.1, 0.31, 0, { r: 0.08, seg: 3 });
  f.box(0.2, 0.62, d, mat, w / 2 - 0.1, 0.31, 0, { r: 0.08, seg: 3 });
  f.box(w - 0.4, 0.22, d - 0.25, mat, 0, 0.36, 0.1, { r: 0.08, seg: 3 });
  f.box(w - 0.36, 0.85, 0.28, mat, 0, 0.6, -d / 2 + 0.14, { r: 0.1, seg: 3, rx: -0.1 });
  f.box(w - 0.42, 0.26, 0.22, mat, 0, 0.8, -d / 2 + 0.3, { r: 0.09, seg: 3 });           // pillow-top headrest roll
  f.shadow(w, d); f.collide(w, d);
}

function tubChair(cx, cz, ry) {
  const f = at(cx, cz, ry), mat = M.greenVelvet;
  // open shell: the 90° gap faces the front (+z)
  f.geo(new THREE.CylinderGeometry(0.4, 0.36, 0.5, 32, 1, true, Math.PI * 0.25, Math.PI * 1.5), mat, 0, 0.55, 0, { keepUV: true });
  f.geo(new THREE.CylinderGeometry(0.37, 0.33, 0.5, 32, 1, true, Math.PI * 0.25, Math.PI * 1.5), mat, 0, 0.55, 0, { keepUV: true });
  const rim = new THREE.TorusGeometry(0.385, 0.045, 10, 40, Math.PI * 1.5); rim.rotateZ(-Math.PI * 1.25); rim.rotateX(Math.PI / 2);
  f.geo(rim, mat, 0, 0.8, 0, { keepUV: true });
  f.cyl(0.36, 0.36, 0.14, mat, 0, 0.42, 0.02, { seg: 32 });
  for (const [x, z] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) f.cyl(0.018, 0.012, 0.32, M.lightWood, x, 0.16, z, { seg: 8 });
  f.shadow(0.8, 0.8); f.collide(0.8, 0.8);
}

function plasticChair(cx, cz, ry) {
  const f = at(cx, cz, ry), m = M.plasticWhite;
  f.box(0.44, 0.035, 0.42, m, 0, 0.45, 0, { r: 0.015 });
  for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) f.box(0.04, 0.45, 0.04, m, x, 0.225, z, { r: 0.012, rx: z > 0 ? 0.06 : -0.06 });
  f.box(0.42, 0.44, 0.03, m, 0, 0.7, -0.21, { r: 0.012, rx: -0.12 });
  for (let i = 0; i < 4; i++) f.box(0.36, 0.02, 0.035, M.paint, 0, 0.6 + i * 0.08, -0.226 + i * 0.01, { rx: -0.12, cast: false });
  f.shadow(0.46, 0.46, 0, 0, 1.2); f.collide(0.46, 0.46);
}

function table(cx, cz, ry, w, d, h, top, legMat = top, { legs = 'square', oval = false } = {}) {
  const f = at(cx, cz, ry);
  if (oval) {
    const g = new THREE.CylinderGeometry(0.5, 0.5, 0.035, 48); g.scale(w, 1, d);
    f.geo(g, top, 0, h - 0.018, 0);
    for (const [x, z] of [[-w * 0.3, -d * 0.25], [w * 0.3, -d * 0.25], [-w * 0.3, d * 0.25], [w * 0.3, d * 0.25]]) f.cyl(0.018, 0.012, h - 0.035, legMat, x, (h - 0.035) / 2, z, { seg: 8, rz: x > 0 ? -0.12 : 0.12 });
  } else {
    f.box(w, 0.035, d, top, 0, h - 0.018, 0, { r: 0.006 });
    f.box(w - 0.1, 0.08, d - 0.1, top, 0, h - 0.075, 0);
    const lx = w / 2 - 0.05, lz = d / 2 - 0.05;
    for (const [x, z] of [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]]) f.box(0.05, h - 0.035, 0.05, legMat, x, (h - 0.035) / 2, z);
  }
  f.shadow(w, d, 0, 0, 1.15); f.collide(w, d);
}

function plant(x, z, h = 0.9, flowers = false, potR = 0.13) {
  b.cyl(potR, potR * 0.8, potR * 1.7, M.pot, x, potR * 0.85, z, { seg: 20 });
  const leaf = new THREE.PlaneGeometry(0.03, 1).translate(0, 0.5, 0);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + i, tilt = 0.12 + (i % 5) * 0.08, L = h * (0.6 + ((i * 7) % 10) / 25);
    const g = leaf.clone().scale(1, L, 1);
    b.add(g, M.plant, x, potR * 1.6, z, { ry: a, rx: tilt, keepUV: true, cast: false });
  }
  if (flowers) for (let i = 0; i < 8; i++) {
    const a = i * 0.8, r = 0.08 + (i % 3) * 0.05;
    b.add(new THREE.IcosahedronGeometry(0.025, 0), M.plasticWhite, x + Math.cos(a) * r, potR * 1.6 + h * (0.75 + (i % 3) * 0.1), z + Math.sin(a) * r, { cast: false });
  }
  contact(x, z, potR * 3.2, potR * 3.2);
  b.collider(x - potR, z - potR, x + potR, z + potR);
}

function painting(x, y, z, w, h, mat, ry, frame = M.goldFrame) {
  const f = at(x, z, ry);
  f.box(w + 0.06, h + 0.06, 0.03, frame, 0, y, 0.015);
  f.box(w, h, 0.005, mat, 0, y, 0.032, { cast: false, keepUV: true });   // artwork uses the canvas' own 0..1 UVs
}

function ceilingLED(x, z, r = 0.24, y = CEILING) {
  b.cyl(r, r, 0.05, M.whiteMatte, x, y - 0.025, z, { seg: 40, layer: 'ceiling', cast: false });
  b.cyl(r - 0.015, r - 0.015, 0.006, M.ledPanel, x, y - 0.053, z, { seg: 40, layer: 'ceiling', cast: false });
}
function spot(x, z, y = CEILING) {
  b.cyl(0.045, 0.045, 0.01, M.spot, x, y - 0.004, z, { seg: 16, layer: 'ceiling', cast: false });
  b.add(new THREE.TorusGeometry(0.048, 0.008, 6, 20).rotateX(Math.PI / 2), M.whiteMatte, x, y - 0.006, z, { layer: 'ceiling', cast: false });
}
function grille(x0, z0, x1, z1, y0, y1) { // AC linear grille on a soffit face
  b.aabb(x0, y0, z0, x1, y1, z1, M.grille, { layer: 'ceiling', cast: false });
  const n = 9, along = x1 - x0 > z1 - z0;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (along) b.aabb(x0 + 0.01, y0 + (y1 - y0) * t - 0.004, z0 - 0.003, x1 - 0.01, y0 + (y1 - y0) * t + 0.004, z1 + 0.003, M.darkSteel, { layer: 'ceiling', cast: false });
    else b.aabb(x0 - 0.003, y0 + (y1 - y0) * t - 0.004, z0 + 0.01, x1 + 0.003, y0 + (y1 - y0) * t + 0.004, z1 - 0.01, M.darkSteel, { layer: 'ceiling', cast: false });
  }
}
function switchPlate(x, z, face) { // face: normal direction 'n','s','e','w'
  const y = 1.1, t = 0.012;
  if (face === 'n' || face === 's') b.aabb(x - 0.045, y - 0.045, z - (face === 'n' ? t : 0), x + 0.045, y + 0.045, z + (face === 's' ? t : 0), M.plasticWhite, { cast: false });
  else b.aabb(x - (face === 'w' ? t : 0), y - 0.045, z - 0.045, x + (face === 'e' ? t : 0), y + 0.045, z + 0.045, M.plasticWhite, { cast: false });
}
function curtain(x0, z0, x1, z1, y0, y1, folds = 14, axis = 'z') {
  const len = axis === 'z' ? z1 - z0 : x1 - x0;
  const g = new THREE.PlaneGeometry(len, y1 - y0, folds * 6, 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const ph = (p.getX(i) / len) * folds * Math.PI * 2;
    p.setZ(i, Math.sin(ph) * 0.035);
    const v = 0.86 + 0.14 * Math.cos(ph);          // baked fold shading (sheer, backlit by daylight)
    col[i * 3] = v; col[i * 3 + 1] = v * 0.985; col[i * 3 + 2] = v * 0.96;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, cy = (y0 + y1) / 2;
  b.add(g, M.curtain, cx, cy, cz, { ry: axis === 'z' ? Math.PI / 2 : 0, keepUV: true, cast: false });
  // ceiling track
  if (axis === 'z') b.aabb(cx - 0.02, y1, z0, cx + 0.02, y1 + 0.03, z1, M.aluminium, { cast: false });
  else b.aabb(x0, y1, cz - 0.02, x1, y1 + 0.03, cz + 0.02, M.aluminium, { cast: false });
}

// ============================================================ rooms (v2 — measured 2.12.2026)
// All positions derive from plan.js key lines (P). Codes like L12 / K10 refer to the measurement form.
function wardrobe(x0, z0, x1, z1, face, doors = 2, slider = false) {
  // white wardrobe; face = side the doors are on: 'w' | 'e' | 'n' | 's'
  const h = 2.2;
  b.aabb(x0, 0.06, z0, x1, h, z1, M.whiteMatte, { collide: true });
  b.aabb(x0 + 0.02, 0, z0 + 0.02, x1 - 0.02, 0.06, z1 - 0.02, M.darkSteel, { cast: false });
  const alongZ = face === 'w' || face === 'e';
  const [a, c] = alongZ ? [z0, z1] : [x0, x1];
  const fx = face === 'w' ? x0 : face === 'e' ? x1 : null, fz = face === 'n' ? z0 : face === 's' ? z1 : null;
  for (let i = 1; i < doors; i++) {
    const p = a + (c - a) * i / doors;
    if (alongZ) b.aabb(fx - 0.004, 0.08, p - 0.003, fx + 0.004, h - 0.02, p + 0.003, M.darkSteel, { cast: false });
    else b.aabb(p - 0.003, 0.08, fz - 0.004, p + 0.003, h - 0.02, fz + 0.004, M.darkSteel, { cast: false });
  }
  if (slider) {   // sliding doors: aluminium frame lines + horizontal bands (as filmed in the bedroom)
    for (const y of [0.75, 1.5]) {
      if (alongZ) b.aabb(fx - 0.005, y - 0.004, a, fx + 0.005, y + 0.004, c, M.aluminium, { cast: false });
      else b.aabb(a, y - 0.004, fz - 0.005, c, y + 0.004, fz + 0.005, M.aluminium, { cast: false });
    }
  } else {        // hinged doors: pairs of vertical bar handles
    for (let i = 0; i < doors; i++) {
      const p = a + (c - a) * (i + (i % 2 ? 0.12 : 0.88)) / doors;
      if (alongZ) b.box(0.02, 0.14, 0.012, M.chrome, fx + (face === 'w' ? -0.012 : 0.012), 1.1, p, { cast: false });
      else b.box(0.012, 0.14, 0.02, M.chrome, p, 1.1, fz + (face === 'n' ? -0.012 : 0.012), { cast: false });
    }
  }
  contact((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) * 1.15, (z1 - z0) * 1.15);
}

function living() {
  const { L2, XE, ZD, XH0, ZKN } = P;
  // TV console (dark walnut) + TV on the TV wall, right next to the glazing corner
  { const f = at(0.95, L2 - 0.24, Math.PI), w = 1.6, d = 0.46, h = 0.62;
    f.box(w, h - 0.08, d, M.walnut, 0, 0.08 + (h - 0.08) / 2, 0, { r: 0.008 });
    f.box(w + 0.03, 0.035, d + 0.03, M.walnut, 0, h + 0.017, 0, { r: 0.006 });
    for (let i = 0; i < 3; i++) {
      const x = -w / 2 + 0.27 + i * 0.53;
      f.box(0.48, 0.2, 0.02, M.walnut, x, 0.47, d / 2 + 0.01, { r: 0.004 });
      f.box(0.44, 0.24, 0.02, M.walnut, x, 0.2, d / 2 + 0.01, { r: 0.004 });
      f.box(0.12, 0.016, 0.02, M.darkSteel, x, 0.47, d / 2 + 0.03); f.box(0.12, 0.016, 0.02, M.darkSteel, x, 0.24, d / 2 + 0.03);
    }
    f.shadow(w, d, 0, 0, 1.12); f.collide(w, d);
    f.box(1.45, 0.84, 0.035, M.blackMetal, 0, 0.72 + 0.42, -0.02, { r: 0.006 });
    f.box(1.43, 0.82, 0.004, M.screenOff, 0, 0.72 + 0.42, 0.0);
    f.box(0.3, 0.03, 0.2, M.blackMetal, 0, 0.665, -0.02);
  }
  // Cream hutch against the step wall beside the hallway opening, facing east
  { const f = at(XH0 + 0.22, 4.82, Math.PI / 2), w = 1.15, d = 0.44;
    f.box(w, 0.82, d, M.cream, 0, 0.45, 0, { r: 0.006 });
    f.box(w + 0.03, 0.03, d + 0.03, M.cream, 0, 0.875, 0);
    f.box(w - 0.04, 0.04, d - 0.04, M.darkWood, 0, 0.02, 0);
    for (const x of [-0.31, -0.03]) { f.box(0.27, 0.62, 0.02, M.cream, x, 0.42, d / 2 + 0.01, { r: 0.006 }); f.box(0.014, 0.12, 0.014, M.chrome, x + 0.1, 0.5, d / 2 + 0.03); }
    for (let i = 0; i < 3; i++) { f.box(0.4, 0.17, 0.02, M.cream, 0.33, 0.2 + i * 0.21, d / 2 + 0.01, { r: 0.006 }); f.box(0.1, 0.014, 0.014, M.chrome, 0.33, 0.24 + i * 0.21, d / 2 + 0.03); }
    const ud = 0.3, z = -d / 2 + ud / 2;
    f.box(w, 0.025, ud, M.cream, 0, 2.05, z); f.box(0.025, 1.17, ud, M.cream, -w / 2 + 0.012, 1.475, z); f.box(0.025, 1.17, ud, M.cream, w / 2 - 0.012, 1.475, z);
    f.box(0.025, 1.17, ud, M.cream, 0, 1.475, z); f.box(w, 1.17, 0.012, M.cream, 0, 1.475, -d / 2 + 0.006);
    for (const y of [1.25, 1.65]) f.box(w - 0.05, 0.025, ud - 0.01, M.cream, 0, y, z);
    const bowl = new THREE.SphereGeometry(0.17, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bowl.scale(1, 0.35, 1);
    f.geo(bowl, M.blackGlass, -0.3, 1.33, z, { rx: Math.PI });
    f.cyl(0.05, 0.05, 0.18, M.redHeater, 0.15, 0.97, 0.02, { seg: 16 });
    f.shadow(w, d, 0, 0, 1.12); f.collide(w, d, 0, 0, 2.05);
  }
  // Grey L-shaped sectional along the sofa wall (chaise toward the glazing), green chair by the glazing
  sofa(2.35, 0.48, 0, { w: 2.3, pillows: [M.pillowGreen, M.pillowYellow] });
  { const f = at(1.62, 1.35, 0), w = 0.85, d = 0.8;         // chaise leg of the L
    f.box(w, 0.18, d, M.sofa, 0, 0.12, 0, { r: 0.04 });
    f.box(w - 0.04, 0.2, d - 0.04, M.sofa, 0, 0.39, 0, { r: 0.07, seg: 3 });
    f.box(0.2, 0.62, d, M.sofa, -w / 2 + 0.1, 0.31, 0, { r: 0.07, seg: 3 });
    f.shadow(w, d); f.collide(w, d);
  }
  tubChair(0.55, 1.4, 1.25);
  table(2.6, 1.85, 0.2, 1.0, 0.6, 0.42, M.whiteGloss, M.lightWood, { oval: true });
  recliner(4.05, 1.55, -0.93, M.sofaDark);
  // Walnut display armoire on the sofa wall near the front-door corner
  { const f = at(5.1, 0.29, 0), w = 1.1, d = 0.52, h = 2.0;
    f.box(w, h - 0.1, d, M.walnut, 0, 0.1 + (h - 0.1) / 2, 0);
    f.box(w + 0.08, 0.08, d + 0.05, M.walnut, 0, h + 0.03, 0.01, { r: 0.01 });
    for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) f.box(0.07, 0.1, 0.07, M.walnut, x, 0.05, d / 2 - 0.04);
    for (const x of [-0.27, 0.27]) {
      f.box(0.5, 0.82, 0.025, M.walnut, x, 0.55, d / 2 + 0.012, { r: 0.006 });
      f.box(0.5, 0.95, 0.025, M.walnut, x, 1.45, d / 2 + 0.012);
      f.box(0.38, 0.8, 0.01, M.glass, x, 1.45, d / 2 + 0.03, { cast: false });
    }
    f.shadow(w, d, 0, 0, 1.15); f.collide(w, d, 0, 0, 2.05);
  }
  // Dining: table against the plaster wall, white chairs, 3-bulb Edison pendant, flower painting
  const DZ = 2.25;
  table(XE - 0.6, DZ, 0, 1.2, 0.8, 0.75, M.cherry);
  plasticChair(XE - 0.65, DZ - 0.68, 0);
  plasticChair(XE - 0.65, DZ + 0.68, Math.PI);
  plasticChair(XE - 1.42, DZ, Math.PI / 2);
  b.aabb(XE - 1.05, CEILING - 0.035, DZ - 0.03, XE - 0.15, CEILING, DZ + 0.03, M.blackMetal, { layer: 'ceiling', cast: false });
  for (const [i, x] of [XE - 0.9, XE - 0.6, XE - 0.3].entries()) {
    const drop = 0.8 + i * 0.12;
    b.cyl(0.003, 0.003, drop, M.blackMetal, x, CEILING - drop / 2, DZ, { seg: 4, layer: 'ceiling', cast: false });
    b.cyl(0.018, 0.018, 0.05, M.brass, x, CEILING - drop - 0.02, DZ, { seg: 12, layer: 'ceiling', cast: false });
    const bulb = new THREE.SphereGeometry(0.05, 20, 14); bulb.scale(1, 1.35, 1);
    b.add(bulb, M.edisonGlass, x, CEILING - drop - 0.1, DZ, { layer: 'ceiling', cast: false });
    b.add(new THREE.TorusGeometry(0.014, 0.0025, 4, 16), M.bulb, x, CEILING - drop - 0.1, DZ, { layer: 'ceiling', cast: false, keepUV: true });
  }
  painting(XE - 0.02, 1.6, DZ, 0.78, 0.56, M.painting.flowers, -Math.PI / 2);
  // cherry side table + plant on the orange-table wall, next to the oven tower
  table(4.6, ZD - 0.25, Math.PI, 1.05, 0.5, 0.75, M.cherry);
  b.box(0.16, 0.24, 0.16, M.blackMetal, 4.3, 0.87, ZD - 0.2, { r: 0.03 });
  b.cyl(0.035, 0.035, 0.26, M.aluDark, 4.85, 0.88, ZD - 0.22, { seg: 12 });
  plant(5.55, ZD - 0.2, 0.75, true);
  // sheers gathered at the sofa end of the glazing (as filmed)
  curtain(0.13, 0.05, 0.16, 1.3, 0.02, 2.55, 9);
  // ceiling: LED discs, bulkhead downlights, AC grilles
  ceilingLED(2.2, 1.9); ceilingLED(4.6, 3.1); ceilingLED(7.4, 4.7, 0.22);
  for (const x of [0.7, 1.9]) spot(x, L2 - 0.25, SOFFIT);
  for (const x of [3.1, 4.3, 5.5]) spot(x, ZD - 0.38, SOFFIT);
  grille(0.9, L2 - 0.522, 1.6, L2 - 0.51, 2.25, 2.37);
  grille(4.0, ZD - 0.762, 4.7, ZD - 0.75, 2.25, 2.37);
  switchPlate(XE - 0.005, 1.15, 'w'); b.aabb(XE - 0.015, 1.3, 1.12, XE, 1.5, 1.24, M.plasticWhite, { cast: false });
  switchPlate(XH0 + 1.4, ZD - 0.005, 'n'); switchPlate(XH0 + 1.55, ZD - 0.005, 'n');
  void ZKN;
}

function balcony() {
  table(-1.65, 0.6, 0, 0.45, 0.45, 0.55, M.lightWood);
  { b.cyl(0.17, 0.17, 0.035, M.lightWood, -1.1, 0.6, 0.55, { seg: 24 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; b.cyl(0.018, 0.022, 0.6, M.lightWood, -1.1 + Math.cos(a) * 0.12, 0.3, 0.55 + Math.sin(a) * 0.12, { seg: 8, rx: Math.sin(a) * 0.08, rz: -Math.cos(a) * 0.08 }); }
    contact(-1.1, 0.55, 0.5, 0.5); b.collider(-1.28, 0.37, -0.92, 0.73); }
  b.cyl(0.3, 0.3, 0.4, M.greenVelvet, -0.62, 0.2, 0.7, { seg: 32 }); contact(-0.62, 0.7, 0.8, 0.8); b.collider(-0.92, 0.4, -0.32, 1.0);
  plasticChair(-0.55, 1.55, -2.2);
  b.box(0.2, 0.75, 0.2, M.redHeater, -1.85, 0.4, 3.6, { r: 0.05 }); b.cyl(0.13, 0.13, 0.03, M.blackMetal, -1.85, 0.015, 3.6); contact(-1.85, 3.6, 0.4, 0.4);
}

function kitchen() {
  const { XE, XT, XS, ZKN, ZKS, ZD } = P;
  const H = 0.89, top = 0.03, kick = 0.1, D = 0.63;           // K5 92 cm high, K4 63 cm deep
  const run = (x0, z0, x1, z1, frontDir, units) => {
    b.aabb(x0, kick, z0, x1, H, z1, M.whiteGloss, { collide: true });
    b.aabb(x0 + 0.02, 0, z0 + 0.02, x1 - 0.02, kick, z1 - 0.02, M.darkSteel, { cast: false });
    const along = frontDir === 'w' ? [z0, z1] : [x0, x1];
    const L = along[1] - along[0];
    const n = units ?? Math.round(L / 0.6);
    for (let i = 0; i <= n; i++) {
      const p = along[0] + (L / n) * i;
      if (frontDir === 'w') b.aabb(x0 - 0.004, kick + 0.01, p - 0.002, x0 + 0.002, H - 0.01, p + 0.002, M.darkSteel, { cast: false });
      else b.aabb(p - 0.002, kick + 0.01, z1 - 0.002, p + 0.002, H - 0.01, z1 + 0.004, M.darkSteel, { cast: false });
    }
    for (const y of [H - 0.05, 0.5]) {
      if (frontDir === 'w') b.aabb(x0 - 0.006, y - 0.012, z0, x0 + 0.002, y + 0.012, z1, M.aluminium, { cast: false });
      else b.aabb(x0, y - 0.012, z1 - 0.002, x1, y + 0.012, z1 + 0.006, M.aluminium, { cast: false });
    }
    if (frontDir === 'w') b.aabb(x0 - 0.025, H, z0, x1, H + top, z1, M.quartz);
    else b.aabb(x0, H, z0, x1, H + top, z1 + 0.025, M.quartz);
  };
  run(XS - D, ZKN, XS, ZKS, 'w', 7);                   // main run along the sink wall (K3 445)
  run(XE + 0.03, ZKN, XS - D, ZKN + D, 's', 3);        // corner return up to the front-door wall line (K6)
  b.aabb(XE, 0, ZKN, XE + 0.03, H + top, ZKN + D + 0.03, M.cream);         // cream end panel
  contact(XS - D / 2, (ZKN + ZKS) / 2, 0.9, 4.6); contact((XE + XS - D) / 2, ZKN + 0.3, XS - D - XE, 0.8);
  // inset sink (K7 139 to centre, K8 51 wide) + black pull-down faucet
  const SZ = ZKN + 1.39;
  b.aabb(XS - 0.55, H + top - 0.004, SZ - 0.28, XS - 0.1, H + top + 0.003, SZ + 0.28, M.ceramic, { cast: false });
  b.aabb(XS - 0.51, H + top - 0.004, SZ - 0.255, XS - 0.14, H + top + 0.005, SZ + 0.255, M.cream, { cast: false });
  { const x = XS - 0.06, z = SZ;
    b.cyl(0.022, 0.026, 0.06, M.blackMetal, x, H + top + 0.03, z, { seg: 16 });
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.32, 0), new THREE.Vector3(-0.04, 0.42, 0), new THREE.Vector3(-0.17, 0.38, 0), new THREE.Vector3(-0.2, 0.3, 0)]);
    b.add(new THREE.TubeGeometry(path, 30, 0.014, 10), M.blackMetal, x, H + top + 0.05, z, { keepUV: true });
    for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(0.018, 0.005, 6, 14).rotateX(Math.PI / 2), M.blackMetal, x, H + top + 0.12 + i * 0.03, z, { keepUV: true, cast: false });
  }
  // gas hob (K10 387 to centre, K11 75 wide)
  { const x = XS - 0.32, z = ZKN + 3.87;
    b.aabb(x - 0.25, H + top, z - 0.375, x + 0.25, H + top + 0.008, z + 0.375, M.blackGlass, { cast: false });
    for (const [dx, dz] of [[-0.12, -0.2], [0.12, -0.2], [-0.12, 0.2], [0.12, 0.2], [0, 0]]) {
      b.cyl(0.045, 0.05, 0.025, M.blackMetal, x + dx, H + top + 0.02, z + dz, { seg: 16 });
    }
    for (const dz of [-0.2, 0.2]) b.aabb(x - 0.24, H + top + 0.035, z + dz - 0.006, x + 0.24, H + top + 0.045, z + dz + 0.006, M.blackMetal);
    for (let i = 0; i < 5; i++) b.cyl(0.018, 0.018, 0.02, M.chrome, XS - D - 0.01, H - 0.06, z - 0.24 + i * 0.12, { rz: Math.PI / 2, seg: 12 });
  }
  // wall units over the sink (K18 bottom 142.5, K19 33 deep, 199.5 wide) + wood shelf over the corner
  b.aabb(XS - 0.33, 1.425, ZKN, XS, 2.05, ZKN + 1.995, M.whiteGloss);
  b.aabb(XS - 0.335, 1.425, ZKN + 0.995, XS - 0.33, 2.05, ZKN + 1.0, M.darkSteel, { cast: false });
  b.aabb(XE + 0.03, 1.42, ZKN, XS - 0.33, 1.45, ZKN + 0.22, M.lightWood);
  for (const [x, z] of [[XS - 0.16, ZKN + 0.5], [XS - 0.16, ZKN + 1.5]]) { b.cyl(0.05, 0.04, 0.08, M.plasticWhite, x, 2.09, z, { seg: 12 }); for (let i = 0; i < 7; i++) b.add(new THREE.PlaneGeometry(0.06, 0.12).translate(0, 0.06, 0), M.plant, x, 2.12, z, { ry: i * 0.9, rx: 0.5, keepUV: true, cast: false }); }
  // worktop accessories (as filmed)
  b.box(0.36, 0.22, 0.32, M.blackMetal, XS - 0.3, H + top + 0.11, ZKN + 3.2, { r: 0.03 });        // air fryer
  b.box(0.022, 0.34, 0.26, M.lightWood, XS - 0.04, H + top + 0.17, SZ - 0.55, { r: 0.008, rz: 0.1 });
  b.cyl(0.075, 0.09, 0.2, M.whiteGloss, XS - 1.3, H + top + 0.1, ZKN + 0.3, { seg: 24 });         // kettle / jug
  b.box(0.1, 0.24, 0.06, M.pillowYellow, XS - 0.1, H + top + 0.12, ZKN + 2.95);
  b.cyl(0.03, 0.03, 0.26, M.redHeater, XS - 0.1, H + top + 0.13, ZKN + 2.6, { seg: 12 });
  // oven tower (K16 67 wide) in the corner, facing the dining area
  { const f = at(XT + 0.335, ZD + 0.3, Math.PI), w = 0.67, d = 0.6, h = 2.2;
    f.box(w, h, d, M.whiteGloss, 0, h / 2, 0);
    f.box(0.6, 0.58, 0.02, M.blackGlass, 0, 1.13, d / 2 + 0.01);
    f.box(0.5, 0.02, 0.03, M.steel, 0, 1.36, d / 2 + 0.03);
    f.box(0.6, 0.07, 0.02, M.blackMetal, 0, 1.465, d / 2 + 0.01);
    f.box(0.5, 0.012, 0.025, M.steel, 0, 1.92, d / 2 + 0.015);
    f.box(0.67, 0.004, 0.02, M.darkSteel, 0, 0.8, d / 2 + 0.001);
    f.collide(w, d, 0, 0, 2.2); f.shadow(w, d, 0, 0, 1.1);
  }
  // stainless French-door fridge in the niche beside the window (K17 113 niche), facing the sink run
  { const f = at(XT + 0.35, ZD + 0.6 + 0.565, Math.PI / 2), w = 0.9, d = 0.7, h = 1.82;
    f.box(w, h, d, M.steel, 0, h / 2 + 0.02, 0, { r: 0.015 });
    f.box(0.004, 1.05, 0.02, M.darkSteel, 0, 1.3, d / 2);
    for (const y of [0.32, 0.62]) f.box(w - 0.02, 0.006, 0.02, M.darkSteel, 0, y + 0.1, d / 2);
    for (const x of [-0.05, 0.05]) f.box(0.02, 0.62, 0.035, M.chrome, x, 1.3, d / 2 + 0.03, { r: 0.008 });
    for (const y of [0.3, 0.6]) f.box(0.5, 0.02, 0.035, M.chrome, 0, y + 0.16, d / 2 + 0.03, { r: 0.008 });
    f.collide(w, d, 0, 0, 1.84); f.shadow(w, d, 0, 0, 1.1);
  }
  b.cyl(0.13, 0.13, 0.45, M.steel, XT + 0.85, 0.24, ZD + 0.2, { seg: 24 }); b.cyl(0.135, 0.135, 0.04, M.blackMetal, XT + 0.85, 0.48, ZD + 0.2, { seg: 24 });
  contact(XT + 0.85, ZD + 0.2, 0.4, 0.4); b.collider(XT + 0.72, ZD + 0.07, XT + 0.98, ZD + 0.33);
  spot(XT + 0.5, ZKS - 0.17, SOFFIT); spot(XT + 1.4, ZKS - 0.17, SOFFIT); spot(XS - 0.5, ZKS - 0.17, SOFFIT);
  void XE;
}

function hallway() {
  const { XH0, XH1, ZD, ZF, ZBA0 } = P;
  painting(XH0 + 0.005, 1.55, ZF - 0.6, 0.9, 0.56, M.painting.harbor, Math.PI / 2, M.whiteMatte);
  // tall wall mirror on the east wall between the bathroom and WC doors
  b.aabb(XH1 - 0.01, 0.35, 7.72, XH1, 1.95, 8.32, M.lightWood); b.aabb(XH1 - 0.018, 0.38, 7.75, XH1 - 0.01, 1.92, 8.29, M.mirrorHall, { cast: false });
  spot((XH0 + XH1) / 2, ZD + 0.3, SOFFIT);
  for (const z of [ZBA0 + 1.2, 8.6, 9.9]) spot((XH0 + XH1) / 2, z, SOFFIT_LOW);
  switchPlate(XH0 + 0.005, ZD + 0.12, 'e'); switchPlate(XH1 - 0.005, ZD + 0.12, 'w');
}

function bedroom() {
  const { XB0, XH0, ZB0, ZB1 } = P;
  const XI = XH0 - INT;                         // inner face of the door wall
  // white sliding wardrobe on the door wall, by the headboard corner (seen in the new video)
  wardrobe(XI - 0.6, ZB0, XI, ZB0 + 1.6, 'w', 2, true);
  // dark-wood double bed, headboard on the north wall
  { const f = at(0.75, ZB0 + 1.05, 0), w = 1.66, d = 2.08;
    f.box(w, 0.28, d, M.darkWood, 0, 0.24, 0.02, { r: 0.01 });
    f.box(w + 0.06, 1.0, 0.06, M.darkWood, 0, 0.5, -d / 2 + 0.03, { r: 0.01 });
    f.box(w - 0.06, 0.22, d - 0.12, M.mattress, 0, 0.49, 0.06, { r: 0.04, seg: 3 });
    f.box(0.6, 0.12, 0.38, M.pillowPink, -0.35, 0.65, -d / 2 + 0.3, { r: 0.05, seg: 3, ry: 0.1 });
    f.box(0.6, 0.12, 0.38, M.linen, 0.35, 0.65, -d / 2 + 0.3, { r: 0.05, seg: 3, ry: -0.08 });
    f.shadow(w, d, 0, 0.02, 1.1); f.collide(w, d, 0, 0.02);
  }
  table(-0.45, ZB0 + 0.22, 0, 0.45, 0.36, 0.5, M.whiteMatte, M.whiteMatte);
  painting(0.75, 1.62, ZB0 + 0.005, 0.72, 0.52, M.painting.lute, 0);
  curtain(XB0 + 0.12, ZB0 + 0.72, XB0 + 0.15, ZB0 + 2.75, 0.02, 2.55, 16);
  ceilingLED(0.6, (ZB0 + ZB1) / 2 + 0.2, 0.2);
}

function mamad() {
  const { XM0, XM1, ZM0, ZM1, ZN0, ZN1, XN1 } = P;
  const sofaBed = (cx, cz, ry, len) => {
    const f = at(cx, cz, ry), d = 0.82;
    f.box(len, 0.2, d, M.darkWood, 0, 0.18, 0, { r: 0.01 });
    f.box(len - 0.05, 0.16, d - 0.05, M.charcoalFabric, 0, 0.36, 0.01, { r: 0.04, seg: 3 });
    f.box(len - 0.1, 0.2, 0.12, M.charcoalFabric, 0, 0.55, -d / 2 + 0.06, { r: 0.05, seg: 3 });
    f.box(len - 0.06, 0.05, 0.05, M.lightWood, 0, 0.75, -d / 2 + 0.03, { r: 0.02 });
    for (const x of [-len / 2 + 0.04, len / 2 - 0.04]) f.box(0.05, 0.65, 0.05, M.lightWood, x, 0.4, -d / 2 + 0.03, { r: 0.015 });
    f.shadow(len, d, 0, 0, 1.08); f.collide(len, d);
  };
  sofaBed(XM0 + 1.03, ZM1 - 0.41, Math.PI, 1.95);
  sofaBed(XM0 + 0.85, ZM0 + 0.41, 0, 1.6);
  // white 4-door wardrobe in its 163×53 niche beside the door (site note)
  wardrobe(XM1 + 0.01, ZN0 + 0.01, XN1 - 0.01, ZN1 - 0.01, 'w', 4);
  // wall TV above the north sofa-bed, round wall light, NBC filter vent above the door
  b.aabb(XM0 + 0.5, 1.3, ZM0, XM0 + 1.5, 1.9, ZM0 + 0.04, M.blackMetal); b.aabb(XM0 + 0.52, 1.32, ZM0 + 0.04, XM0 + 1.48, 1.88, ZM0 + 0.042, M.screenOff, { cast: false });
  b.cyl(0.13, 0.13, 0.05, M.ledPanel, XM0 + 0.5, 2.2, ZM1 - 0.03, { rx: Math.PI / 2, seg: 24, cast: false });
  b.cyl(0.15, 0.15, 0.04, M.whiteMatte, XM1 - 0.02, 2.3, ZM0 + 0.55, { rz: Math.PI / 2, seg: 24 });
  ceilingLED((XM0 + XM1) / 2, (ZM0 + ZM1) / 2, 0.18);
}

function bathroom() {
  const { XBA0, XBA1, ZBA0, ZBA1 } = P;
  // floating vanity (oak top + vessel basin) and round oak mirror on the window wall
  { const x = XBA0 + 0.5, z0 = ZBA0;
    b.aabb(x - 0.4, 0.3, z0, x + 0.4, 0.82, z0 + 0.49, M.whiteMatte);
    for (const y of [0.43, 0.68]) {
      b.aabb(x - 0.38, y - 0.11, z0 + 0.49, x + 0.38, y + 0.11, z0 + 0.51, M.whiteMatte);
      b.box(0.12, 0.012, 0.012, M.chrome, x, y + 0.03, z0 + 0.54);
    }
    b.aabb(x - 0.42, 0.82, z0, x + 0.42, 0.86, z0 + 0.52, M.lightWood);
    b.box(0.48, 0.12, 0.34, M.ceramic, x - 0.12, 0.92, z0 + 0.27, { r: 0.04, seg: 3 });
    b.aabb(x - 0.34, 0.95, z0 + 0.13, x + 0.1, 0.981, z0 + 0.41, M.whiteGloss, { cast: false });
    b.cyl(0.015, 0.018, 0.34, M.blackMetal, x + 0.18, 1.03, z0 + 0.08, { seg: 12 });
    b.box(0.16, 0.015, 0.02, M.blackMetal, x + 0.12, 1.19, z0 + 0.08);
    contact(x, z0 + 0.25, 0.9, 0.6); b.collider(x - 0.42, z0, x + 0.42, z0 + 0.52);
    b.add(new THREE.TorusGeometry(0.38, 0.022, 10, 64), M.lightWood, x, 1.62, z0 + 0.03, { keepUV: true });
    b.add(new THREE.CircleGeometry(0.37, 64), M.mirrorBath, x, 1.62, z0 + 0.025, { keepUV: true, cast: false });
  }
  b.aabb(XBA1 - 0.62, 0.93, ZBA0, XBA1 - 0.12, 0.955, ZBA0 + 0.04, M.blackMetal);       // grab rail under the window
  // wall-hung toilet on the wood-strip wall + black flush plate
  { const z = ZBA0 + 0.7, xw = XBA1;
    const bowl = new THREE.SphereGeometry(0.2, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.6); bowl.scale(1.45, 0.9, 1);
    b.add(bowl, M.ceramic, xw - 0.26, 0.48, z, { rx: Math.PI });
    b.box(0.5, 0.06, 0.37, M.ceramic, xw - 0.24, 0.49, z, { r: 0.03, seg: 3 });
    b.box(0.12, 0.3, 0.3, M.ceramic, xw - 0.06, 0.42, z, { r: 0.04 });
    b.aabb(xw - 0.015, 0.98, z - 0.13, xw - 0.005, 1.13, z + 0.13, M.blackMetal);
    contact(xw - 0.25, z, 0.6, 0.5); b.collider(xw - 0.52, z - 0.2, xw, z + 0.2);
  }
  // walk-in shower in the far corner: fixed glass + hinged glass door (black profiles), rain head, niche, drain
  { const zg = ZBA1 - 1.12, xg0 = XBA1 - 0.82, xd = XBA1 - 0.42;
    b.aabb(xd, 0.0, zg - 0.004, XBA1, 2.0, zg + 0.004, M.showerGlass, { cast: false });       // fixed panel
    b.aabb(xg0, 0.0, zg - 0.004, xd - 0.01, 2.0, zg + 0.004, M.showerGlass, { cast: false }); // door leaf (closed)
    for (const x of [xg0, xd - 0.015, xd]) b.aabb(x - 0.012, 0, zg - 0.012, x + 0.012, 2.0, zg + 0.012, M.blackMetal);
    b.aabb(xg0, 1.98, zg - 0.012, XBA1, 2.0, zg + 0.012, M.blackMetal);
    b.box(0.02, 0.2, 0.02, M.blackMetal, xg0 + 0.06, 1.05, zg - 0.03, { r: 0.008 });
    b.collider(xg0, zg - 0.03, XBA1, zg + 0.03, { glass: true });
    const hx = XBA1 - 0.4, hz = ZBA1 - 0.5;
    b.cyl(0.012, 0.012, 0.3, M.blackMetal, hx, CEILING - 0.15, hz, { seg: 8 });
    b.cyl(0.15, 0.15, 0.015, M.blackMetal, hx, CEILING - 0.3, hz, { seg: 32 });
    b.aabb(XBA1 - 0.01, 1.08, zg + 0.2, XBA1, 1.48, zg + 0.95, M.stoneWall);
    b.aabb(XBA1 - 0.1, 1.08, zg + 0.2, XBA1, 1.1, zg + 0.95, M.quartz);
    for (const [i, c] of [M.awningBlue, M.plasticWhite, M.pillowGreen, M.whiteGloss].entries()) b.cyl(0.03, 0.03, 0.2, c, XBA1 - 0.06, 1.2, zg + 0.32 + i * 0.12, { seg: 12 });
    b.aabb(XBA1 - 0.7, 0.001, ZBA1 - 0.1, XBA1 - 0.1, 0.004, ZBA1 - 0.05, M.steel, { cast: false });
    b.aabb(XBA0 + 1.6, 0.85, ZBA1 - 0.02, XBA0 + 1.62, 1.35, ZBA1, M.blackMetal);         // grab bar in the shower
  }
  spot(XBA0 + 0.8, ZBA0 + 1.2); spot(XBA1 - 0.4, ZBA0 + 0.6); spot(XBA1 - 0.4, ZBA1 - 0.5);
}

function wc() {
  const { XBA0, XW1, ZW0, ZW1 } = P;
  // floor-standing toilet with cistern on the east wall, facing west
  { const z = ZW0 + 1.0, x = XW1 - 0.32;
    const bowl = new THREE.CylinderGeometry(0.19, 0.13, 0.4, 24); bowl.scale(1.3, 1, 1);
    b.add(bowl, M.ceramic, x, 0.2, z, {});
    b.box(0.5, 0.05, 0.38, M.ceramic, x - 0.02, 0.42, z, { r: 0.025, seg: 3 });
    b.box(0.2, 0.38, 0.42, M.ceramic, XW1 - 0.11, 0.64, z, { r: 0.03, seg: 3 });
    b.cyl(0.03, 0.03, 0.015, M.chrome, XW1 - 0.11, 0.84, z, { seg: 16 });
    contact(x, z, 0.65, 0.55); b.collider(XW1 - 0.6, z - 0.22, XW1, z + 0.22);
  }
  // vanity with integrated basin under the frosted window (facade wall); round black mirror beside the window
  { const x = XBA0 + 0.83, z1 = ZW1;
    b.aabb(x - 0.38, 0.35, z1 - 0.44, x + 0.38, 0.85, z1, M.whiteGloss);
    b.aabb(x - 0.4, 0.85, z1 - 0.46, x + 0.4, 0.88, z1, M.lightWood);
    b.aabb(x - 0.2, 0.88, z1 - 0.43, x + 0.2, 0.95, z1 - 0.06, M.ceramic);
    b.aabb(x - 0.16, 0.9, z1 - 0.39, x + 0.16, 0.951, z1 - 0.1, M.whiteGloss, { cast: false });
    b.cyl(0.012, 0.014, 0.2, M.chrome, x, 1.05, z1 - 0.05, { seg: 10 });
    b.aabb(x - 0.4, 1.2, z1 - 0.12, x + 0.75, 1.22, z1, M.lightWood);                          // wood shelf
    b.add(new THREE.TorusGeometry(0.25, 0.015, 8, 48), M.blackMetal, x + 0.62, 1.55, z1 - 0.015, { keepUV: true });
    b.add(new THREE.CircleGeometry(0.24, 48), M.mirrorWC, x + 0.62, 1.55, z1 - 0.01, { ry: Math.PI, keepUV: true, cast: false });
    contact(x, z1 - 0.22, 0.85, 0.5); b.collider(x - 0.4, z1 - 0.46, x + 0.4, z1);
  }
  // hook rail on the wall opposite the vanity
  b.aabb(XBA0 + 0.3, 1.72, ZW0, XBA0 + 1.0, 1.75, ZW0 + 0.02, M.darkSteel);
  for (let i = 0; i < 6; i++) b.box(0.012, 0.012, 0.06, M.darkSteel, XBA0 + 0.35 + i * 0.12, 1.75, ZW0 + 0.05, { rx: -0.6 });
  b.cyl(0.18, 0.18, 0.04, M.ledPanel, XBA0 + 0.9, 2.3, ZW1 - 0.02, { rx: Math.PI / 2, seg: 24, cast: false });
}

function terrace() {
  const { XH1, ZF, ZT0, ZT1, XT1 } = P;
  // outdoor storage unit east of the door (grey wood-look)
  b.aabb(XH1 + 0.15, 0, ZT0 + 0.02, XH1 + 1.65, 0.95, ZT0 + 0.65, M.facade2, { collide: true });
  b.aabb(XH1 + 0.1, 0.95, ZT0, XH1 + 1.7, 1.0, ZT0 + 0.7, M.balconyTile);
  for (let i = 1; i < 4; i++) b.aabb(XH1 + 0.15 + i * 0.375 - 0.004, 0.05, ZT0 + 0.65, XH1 + 0.15 + i * 0.375 + 0.004, 0.9, ZT0 + 0.655, M.darkSteel, { cast: false });
  contact(XH1 + 0.9, ZT0 + 0.35, 1.8, 0.9);
  // white folding laundry rack
  { const f = at(XT1 - 1.4, ZT1 - 1.1, 0.35);
    for (const s of [-1, 1]) for (const x of [-0.55, 0.55]) f.box(0.025, 1.0, 0.025, M.plasticWhite, x, 0.5, s * 0.25, { rx: s * 0.4 });
    for (let i = 0; i < 9; i++) f.box(1.15, 0.012, 0.012, M.plasticWhite, 0, 0.95, -0.4 + i * 0.1);
    f.shadow(1.2, 0.8); f.collide(1.15, 0.8);
  }
  // fluorescent lamp above the door (seen in the new video)
  b.aabb(P.XH0 - 0.1, 2.3, ZF + EXT, P.XH1 + 0.1, 2.36, ZF + EXT + 0.08, M.ledPanel, { cast: false });
}

export function buildFurniture(builder, materials) {
  b = builder; M = materials;
  living(); balcony(); kitchen(); hallway(); bedroom(); mamad(); bathroom(); wc(); terrace();
}
