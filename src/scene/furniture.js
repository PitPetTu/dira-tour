// ---------------------------------------------------------------------------
// FURNITURE, FIXTURES & DECOR — as filmed (personal clutter omitted).
// Local convention for every item: width along local x, depth along local z,
// FRONT faces local +z. `ry` rotates the item: 0 → faces south, π → north,
// -π/2 → faces west, +π/2 → faces east.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { CEILING, SOFFIT } from './plan.js';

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

// ============================================================ rooms
function living() {
  // TV console (dark walnut, 4 drawers + 2 doors), against the south wall
  { const f = at(1.65, 4.55, Math.PI), w = 2.2, d = 0.48, h = 0.62;
    f.box(w, h - 0.08, d, M.walnut, 0, 0.08 + (h - 0.08) / 2, 0, { r: 0.008 });
    f.box(w + 0.03, 0.035, d + 0.03, M.walnut, 0, h + 0.017, 0, { r: 0.006 });
    for (let i = 0; i < 4; i++) {
      const x = -w / 2 + 0.28 + i * 0.55;
      f.box(0.5, 0.2, 0.02, M.walnut, x, 0.47, d / 2 + 0.01, { r: 0.004 });
      f.box(0.44, 0.24, 0.02, M.walnut, x, 0.2, d / 2 + 0.01, { r: 0.004 });
      f.box(0.12, 0.016, 0.02, M.darkSteel, x, 0.47, d / 2 + 0.03); f.box(0.12, 0.016, 0.02, M.darkSteel, x, 0.24, d / 2 + 0.03);
    }
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) f.box(0.05, 0.08, 0.05, M.walnut, x, 0.04, z);
    f.shadow(w, d, 0, 0, 1.12); f.collide(w, d);
    // 75" TV on its stand
    f.box(1.68, 0.97, 0.035, M.blackMetal, 0, 0.66 + 0.06 + 0.485, -0.02, { r: 0.006 });
    f.box(1.66, 0.95, 0.004, M.screenOff, 0, 0.66 + 0.06 + 0.485, 0.0);
    f.box(0.32, 0.03, 0.22, M.blackMetal, 0, 0.665, -0.02); f.box(0.06, 0.08, 0.04, M.blackMetal, 0, 0.71, -0.04);
    f.box(0.18, 0.02, 0.05, M.blackMetal, 0.55, 0.66, 0.12);   // remotes
  }
  // Cream hutch with open shelves, next to the hallway opening
  { const f = at(3.9, 4.58, Math.PI), w = 1.15, d = 0.44;
    f.box(w, 0.82, d, M.cream, 0, 0.45, 0, { r: 0.006 });
    f.box(w + 0.03, 0.03, d + 0.03, M.cream, 0, 0.875, 0);
    f.box(w - 0.04, 0.04, d - 0.04, M.darkWood, 0, 0.02, 0);
    for (const x of [-0.31, -0.03]) { f.box(0.27, 0.62, 0.02, M.cream, x, 0.42, d / 2 + 0.01, { r: 0.006 }); f.box(0.014, 0.12, 0.014, M.chrome, x + 0.1, 0.5, d / 2 + 0.03); }
    for (let i = 0; i < 3; i++) { f.box(0.4, 0.17, 0.02, M.cream, 0.33, 0.2 + i * 0.21, d / 2 + 0.01, { r: 0.006 }); f.box(0.1, 0.014, 0.014, M.chrome, 0.33, 0.24 + i * 0.21, d / 2 + 0.03); }
    // upper open shelving (two bays)
    const ud = 0.3, z = -d / 2 + ud / 2;
    f.box(w, 0.025, ud, M.cream, 0, 2.05, z); f.box(0.025, 1.17, ud, M.cream, -w / 2 + 0.012, 1.475, z); f.box(0.025, 1.17, ud, M.cream, w / 2 - 0.012, 1.475, z);
    f.box(0.025, 1.17, ud, M.cream, 0, 1.475, z); f.box(w, 1.17, 0.012, M.cream, 0, 1.475, -d / 2 + 0.006);
    for (const y of [1.25, 1.65]) f.box(w - 0.05, 0.025, ud - 0.01, M.cream, 0, y, z);
    const bowl = new THREE.SphereGeometry(0.17, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bowl.scale(1, 0.35, 1);
    f.geo(bowl, M.blackGlass, -0.3, 1.33, z, { rx: Math.PI });
    f.cyl(0.05, 0.05, 0.18, M.redHeater, 0.15, 0.97, 0.02, { seg: 16 });
    f.box(0.25, 0.04, 0.2, M.plasticWhite, 0.35, 0.91, 0.05);
    f.shadow(w, d, 0, 0, 1.12); f.collide(w, d, 0, 0, 2.05);
  }
  // Seating: 3-seat sofa facing the TV, recliner, green tub chair, oval coffee table
  sofa(2.45, 0.62, 0, { pillows: [M.pillowYellow, M.pillowGreen, M.pillowYellow] });
  recliner(4.45, 2.25, -0.88);
  tubChair(0.62, 0.72, 0.75);
  table(2.45, 2.35, 0, 1.05, 0.58, 0.42, M.whiteGloss, M.lightWood, { oval: true });
  // Walnut display armoire on the north wall (glazed upper doors)
  { const f = at(5.6, 0.29, 0), w = 1.1, d = 0.52, h = 2.0;
    f.box(w, h - 0.1, d, M.walnut, 0, 0.1 + (h - 0.1) / 2, 0);
    f.box(w + 0.08, 0.08, d + 0.05, M.walnut, 0, h + 0.03, 0.01, { r: 0.01 });
    for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) f.box(0.07, 0.1, 0.07, M.walnut, x, 0.05, d / 2 - 0.04);
    for (const x of [-0.27, 0.27]) {
      f.box(0.5, 0.82, 0.025, M.walnut, x, 0.55, d / 2 + 0.012, { r: 0.006 });
      f.box(0.36, 0.62, 0.03, M.walnut, x, 0.55, d / 2 + 0.02, { r: 0.02 });
      f.box(0.5, 0.95, 0.025, M.walnut, x, 1.45, d / 2 + 0.012);
      f.box(0.38, 0.8, 0.01, M.glass, x, 1.45, d / 2 + 0.03, { cast: false });
      f.box(0.012, 0.1, 0.02, M.brass, x + (x < 0 ? 0.22 : -0.22), 1.02, d / 2 + 0.04);
    }
    f.shadow(w, d, 0, 0, 1.15); f.collide(w, d, 0, 0, 2.05);
  }
  // Dining: cherry table against the plaster wall, white chairs, 3-bulb Edison pendant
  table(7.8, 1.6, 0, 1.2, 0.8, 0.75, M.cherry);
  plasticChair(7.75, 0.93, 0);
  plasticChair(7.75, 2.27, Math.PI);
  plasticChair(6.95, 1.6, Math.PI / 2);
  b.aabb(7.35, CEILING - 0.035, 1.57, 8.25, CEILING, 1.63, M.blackMetal, { layer: 'ceiling', cast: false });
  for (const [i, x] of [7.5, 7.8, 8.1].entries()) {
    const drop = 0.75 + i * 0.12;
    b.cyl(0.003, 0.003, drop, M.blackMetal, x, CEILING - drop / 2, 1.6, { seg: 4, layer: 'ceiling', cast: false });
    b.cyl(0.018, 0.018, 0.05, M.brass, x, CEILING - drop - 0.02, 1.6, { seg: 12, layer: 'ceiling', cast: false });
    // Edison bulb: amber glass envelope + glowing filament
    const bulb = new THREE.SphereGeometry(0.05, 20, 14); bulb.scale(1, 1.35, 1);
    b.add(bulb, M.edisonGlass, x, CEILING - drop - 0.1, 1.6, { layer: 'ceiling', cast: false });
    b.add(new THREE.TorusGeometry(0.014, 0.0025, 4, 16), M.bulb, x, CEILING - drop - 0.1, 1.6, { layer: 'ceiling', cast: false, keepUV: true });
    b.cyl(0.0015, 0.0015, 0.05, M.bulb, x, CEILING - drop - 0.07, 1.6, { seg: 4, layer: 'ceiling', cast: false });
  }
  painting(8.38, 1.6, 1.62, 0.78, 0.56, M.painting.flowers, -Math.PI / 2);
  // cherry side table with speaker, and the potted plant, by the kitchen
  table(6.95, 4.5, Math.PI, 1.05, 0.5, 0.75, M.cherry);
  b.box(0.16, 0.24, 0.16, M.blackMetal, 6.7, 0.87, 4.55, { r: 0.03 });
  b.cyl(0.035, 0.035, 0.26, M.aluDark, 7.15, 0.88, 4.5, { seg: 12 });
  b.cyl(0.035, 0.035, 0.26, M.aluDark, 7.25, 0.88, 4.52, { seg: 12 });
  plant(7.75, 4.5, 0.75, true);
  // Sheer curtains along the balcony glazing (door bay left uncovered, as filmed)
  curtain(0.13, 0.08, 0.16, 3.45, 0.02, 2.5, 22);
  // Ceiling: flush LED discs, soffit downlights, AC grilles
  ceilingLED(2.4, 2.2); ceilingLED(5.9, 2.0); ceilingLED(9.75, 4.0, 0.22);
  for (const x of [3.7, 4.4, 6.4, 7.2]) spot(x, 4.4, SOFFIT);
  spot(7.98, 3.0, SOFFIT); spot(5.35, 5.6, SOFFIT);
  grille(4.0, 3.94, 4.7, 3.952, 2.41, 2.53); grille(6.4, 3.94, 7.1, 3.952, 2.41, 2.53);
  grille(7.538, 2.6, 7.55, 3.4, 2.41, 2.53);
  // switches & intercom
  switchPlate(8.39, 1.15, 'w'); b.aabb(8.385, 1.3, 1.12, 8.4, 1.5, 1.24, M.plasticWhite, { cast: false });
  switchPlate(4.7, 4.79, 'n'); switchPlate(6.0, 4.79, 'n');
}

function balcony() {
  table(-1.7, 0.75, 0, 0.45, 0.45, 0.55, M.lightWood);
  { b.cyl(0.17, 0.17, 0.035, M.lightWood, -1.15, 0.6, 0.65, { seg: 24 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; b.cyl(0.018, 0.022, 0.6, M.lightWood, -1.15 + Math.cos(a) * 0.12, 0.3, 0.65 + Math.sin(a) * 0.12, { seg: 8, rx: Math.sin(a) * 0.08, rz: -Math.cos(a) * 0.08 }); }
    contact(-1.15, 0.65, 0.5, 0.5); b.collider(-1.33, 0.47, -0.97, 0.83); }
  b.cyl(0.3, 0.3, 0.4, M.greenVelvet, -0.62, 0.2, 0.75, { seg: 32 }); contact(-0.62, 0.75, 0.8, 0.8); b.collider(-0.92, 0.45, -0.32, 1.05);
  plasticChair(-0.55, 1.6, -2.2);
  b.box(0.2, 0.75, 0.2, M.redHeater, -2.0, 0.4, 4.1, { r: 0.05 }); b.cyl(0.13, 0.13, 0.03, M.blackMetal, -2.0, 0.015, 4.1); contact(-2.0, 4.1, 0.4, 0.4);
}

function kitchen() {
  const H = 0.88, top = 0.03, kick = 0.1;
  const run = (x0, z0, x1, z1, frontDir, units) => {
    // base cabinets with handle-less groove (aluminium J-profile)
    b.aabb(x0, kick, z0, x1, H, z1, M.whiteGloss, { collide: true });
    b.aabb(x0 + 0.02, 0, z0 + 0.02, x1 - 0.02, kick, z1 - 0.02, M.darkSteel, { cast: false });
    const along = frontDir === 'w' ? [z0, z1] : [x0, x1];
    const L = along[1] - along[0];
    const n = units ?? Math.round(L / 0.6);
    for (let i = 0; i <= n; i++) {           // vertical seams between fronts
      const p = along[0] + (L / n) * i;
      if (frontDir === 'w') b.aabb(x0 - 0.004, kick + 0.01, p - 0.002, x0 + 0.002, H - 0.01, p + 0.002, M.darkSteel, { cast: false });
      else b.aabb(p - 0.002, kick + 0.01, z1 - 0.002, p + 0.002, H - 0.01, z1 + 0.004, M.darkSteel, { cast: false });
    }
    for (const y of [H - 0.05, 0.5]) {       // horizontal handle grooves
      if (frontDir === 'w') b.aabb(x0 - 0.006, y - 0.012, z0, x0 + 0.002, y + 0.012, z1, M.aluminium, { cast: false });
      else b.aabb(x0, y - 0.012, z1 - 0.002, x1, y + 0.012, z1 + 0.006, M.aluminium, { cast: false });
    }
    // worktop with front overhang
    if (frontDir === 'w') b.aabb(x0 - 0.025, H, z0, x1, H + top, z1, M.quartz);
    else b.aabb(x0, H, z0, x1, H + top, z1 + 0.025, M.quartz);
  };
  run(10.4, 2.2, 11.0, 5.6, 'w', 6);            // main run on the east wall
  run(9.33, 2.2, 10.4, 2.8, 's', 2);            // return under the plants
  b.aabb(9.3, 0, 2.2, 9.33, H + top, 2.83, M.cream);   // cream end panel (seen from the living room)
  contact(10.7, 3.9, 0.9, 3.6); contact(9.85, 2.5, 1.2, 0.8);
  // inset sink + black pull-down faucet
  b.aabb(10.5, H + top - 0.004, 2.82, 10.92, H + top + 0.003, 3.36, M.ceramic, { cast: false });
  b.aabb(10.54, H + top - 0.004, 2.86, 10.88, H + top + 0.005, 3.32, M.cream, { cast: false });
  { const x = 10.93, z = 3.09;
    b.cyl(0.022, 0.026, 0.06, M.blackMetal, x, H + top + 0.03, z, { seg: 16 });
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.32, 0), new THREE.Vector3(-0.04, 0.42, 0), new THREE.Vector3(-0.17, 0.38, 0), new THREE.Vector3(-0.2, 0.3, 0)]);
    b.add(new THREE.TubeGeometry(path, 30, 0.014, 10), M.blackMetal, x, H + top + 0.05, z, { keepUV: true });
    for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(0.018, 0.005, 6, 14).rotateX(Math.PI / 2), M.blackMetal, x, H + top + 0.12 + i * 0.03, z, { keepUV: true, cast: false });
  }
  // gas hob, black glass with cast-iron grates
  { const x = 10.68, z = 4.7;
    b.aabb(x - 0.25, H + top, z - 0.3, x + 0.25, H + top + 0.008, z + 0.3, M.blackGlass, { cast: false });
    for (const [dx, dz] of [[-0.12, -0.15], [0.12, -0.15], [-0.12, 0.15], [0.12, 0.15]]) {
      b.cyl(0.045, 0.05, 0.025, M.blackMetal, x + dx, H + top + 0.02, z + dz, { seg: 16 });
      b.aabb(x + dx - 0.11, H + top + 0.035, z + dz - 0.006, x + dx + 0.11, H + top + 0.045, z + dz + 0.006, M.blackMetal);
      b.aabb(x + dx - 0.006, H + top + 0.035, z + dz - 0.11, x + dx + 0.006, H + top + 0.045, z + dz + 0.11, M.blackMetal);
    }
    for (let i = 0; i < 4; i++) b.cyl(0.018, 0.018, 0.02, M.chrome, 10.42, H - 0.06, z - 0.18 + i * 0.12, { rz: Math.PI / 2, seg: 12 });
  }
  // wall cabinets (white gloss, flip-up) + small potted plants on top
  b.aabb(10.66, 1.52, 2.2, 11.0, 2.16, 4.0, M.whiteGloss, { collide: false });
  b.aabb(9.33, 1.52, 2.2, 10.66, 2.16, 2.54, M.whiteGloss);
  b.aabb(10.655, 1.52, 3.1, 10.66, 2.16, 3.104, M.darkSteel, { cast: false });
  b.aabb(9.99, 1.52, 2.54, 9.994, 2.16, 2.545, M.darkSteel, { cast: false });
  for (const [x, z] of [[9.7, 2.37], [10.83, 2.9], [10.83, 3.7]]) { b.cyl(0.05, 0.04, 0.08, M.plasticWhite, x, 2.2, z, { seg: 12 }); for (let i = 0; i < 7; i++) b.add(new THREE.PlaneGeometry(0.06, 0.12).translate(0, 0.06, 0), M.plant, x, 2.23, z, { ry: i * 0.9, rx: 0.5, keepUV: true, cast: false }); }
  // worktop accessories
  b.box(0.36, 0.22, 0.32, M.blackMetal, 10.75, H + top + 0.11, 4.15, { r: 0.03 });               // air fryer oven
  b.box(0.022, 0.34, 0.26, M.lightWood, 10.95, H + top + 0.17, 2.6, { r: 0.008, rz: 0.1 });       // cutting boards
  b.box(0.02, 0.4, 0.3, M.cherry, 10.97, H + top + 0.2, 2.78, { r: 0.008, rz: 0.08 });
  b.cyl(0.075, 0.09, 0.2, M.steel, 9.62, H + top + 0.1, 2.5, { seg: 24 });                         // kettle
  b.cyl(0.03, 0.03, 0.02, M.blackMetal, 9.62, H + top + 0.21, 2.5, { seg: 12 });
  b.box(0.03, 0.16, 0.02, M.blackMetal, 9.72, H + top + 0.12, 2.5, { r: 0.008 });
  b.box(0.1, 0.24, 0.06, M.pillowYellow, 10.85, H + top + 0.12, 3.75);                            // cereal box
  b.cyl(0.03, 0.03, 0.26, M.redHeater, 10.86, H + top + 0.13, 3.55, { seg: 12 });                 // bottle
  // oven tower (white gloss, built-in black oven) at the kitchen entrance, facing the living room
  { const f = at(8.82, 4.3, Math.PI), w = 0.6, d = 0.6, h = 2.16;
    f.box(w, h, d, M.whiteGloss, 0, h / 2, 0);
    f.box(0.58, 0.58, 0.02, M.blackGlass, 0, 1.13, d / 2 + 0.01);
    f.box(0.5, 0.02, 0.03, M.steel, 0, 1.36, d / 2 + 0.03);
    f.box(0.58, 0.07, 0.02, M.blackMetal, 0, 1.465, d / 2 + 0.01);
    f.box(0.002, 0.6, 0.02, M.darkSteel, 0, 1.82, d / 2 + 0.001);
    f.box(0.6, 0.004, 0.02, M.darkSteel, 0, 0.8, d / 2 + 0.001);
    f.collide(w, d, 0, 0, 2.16); f.shadow(w, d, 0, 0, 1.1);
  }
  // stainless French-door fridge with freezer drawers, facing east
  { const f = at(8.9, 5.1, Math.PI / 2), w = 0.9, d = 0.7, h = 1.82;
    f.box(w, h, d, M.steel, 0, h / 2 + 0.02, 0, { r: 0.015 });
    f.box(0.004, 1.05, 0.02, M.darkSteel, 0, 1.3, d / 2);
    for (const y of [0.32, 0.62]) f.box(w - 0.02, 0.006, 0.02, M.darkSteel, 0, y + 0.1, d / 2);
    for (const x of [-0.05, 0.05]) f.box(0.02, 0.62, 0.035, M.chrome, x, 1.3, d / 2 + 0.03, { r: 0.008 });
    for (const y of [0.3, 0.6]) f.box(0.5, 0.02, 0.035, M.chrome, 0, y + 0.16, d / 2 + 0.03, { r: 0.008 });
    f.box(0.12, 0.18, 0.004, M.blackGlass, -0.22, 1.45, d / 2 + 0.002);
    f.collide(w, d, 0, 0, 1.84); f.shadow(w, d, 0, 0, 1.1);
  }
  // pedal bin
  b.cyl(0.13, 0.13, 0.45, M.steel, 9.45, 0.24, 4.35, { seg: 24 }); b.cyl(0.135, 0.135, 0.04, M.blackMetal, 9.45, 0.48, 4.35, { seg: 24 }); contact(9.45, 4.35, 0.4, 0.4);
  b.collider(9.32, 4.22, 9.58, 4.48);
  spot(9.4, 3.3); spot(9.4, 4.9); spot(10.2, 4.9);
}

function hallway() {
  painting(4.8, 1.55, 11.0, 1.0, 0.62, M.painting.harbor, Math.PI / 2, M.whiteMatte);
  // tall wall mirror next to the bathroom door (seen at 1:05)
  b.aabb(5.89, 0.35, 6.6, 5.9, 1.95, 7.15, M.lightWood); b.aabb(5.882, 0.38, 6.63, 5.89, 1.92, 7.12, M.mirrorHall, { cast: false });
  for (const z of [7.0, 8.9, 10.6]) spot(5.35, z);
  b.aabb(5.32, CEILING - 0.002, 11.6, 5.38, CEILING, 11.7, M.plasticWhite, { cast: false }); // smoke detector-ish
  switchPlate(4.8, 5.05, 'e'); switchPlate(5.9, 5.45, 'w'); switchPlate(5.9, 8.4, 'w'); switchPlate(4.5, 8.75, 'e');
}

function bedroom() {
  // dark-wood bed with panel headboard
  { const f = at(2.9, 5.98, 0), w = 1.5, d = 2.05;
    f.box(w, 0.28, d, M.darkWood, 0, 0.24, 0.04, { r: 0.01 });
    f.box(w + 0.06, 1.0, 0.06, M.darkWood, 0, 0.5, -d / 2 + 0.03, { r: 0.01 });
    f.box(w - 0.18, 0.5, 0.02, M.darkWood, 0, 0.62, -d / 2 + 0.065, { r: 0.004 });
    f.box(w - 0.06, 0.22, d - 0.12, M.mattress, 0, 0.49, 0.06, { r: 0.04, seg: 3 });
    f.box(w - 0.055, 0.08, d - 0.115, M.charcoalFabric, 0, 0.42, 0.06, { r: 0.02 });
    f.box(0.6, 0.12, 0.38, M.pillowPink, 0.25, 0.65, -d / 2 + 0.3, { r: 0.05, seg: 3, ry: 0.1 });
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) f.box(0.06, 0.12, 0.06, M.darkWood, x, 0.06, d / 2 - 0.03);
    f.shadow(w, d, 0, 0.04, 1.1); f.collide(w, d, 0, 0.04);
  }
  // single white nightstand on the window side (as filmed)
  table(1.8, 5.15, 0, 0.45, 0.36, 0.5, M.whiteMatte, M.whiteMatte);
  b.box(0.44, 0.02, 0.35, M.whiteGloss, 1.8, 0.51, 5.15);
  painting(2.9, 1.62, 4.93, 0.72, 0.52, M.painting.lute, 0);
  curtain(1.33, 5.55, 1.36, 7.75, 0.02, 2.55, 18);
  ceilingLED(2.95, 6.65, 0.2);
}

function mamad() {
  const sofaBed = (cx, cz, ry, len) => {
    const f = at(cx, cz, ry), d = 0.82;
    f.box(len, 0.2, d, M.darkWood, 0, 0.18, 0, { r: 0.01 });
    f.box(len - 0.05, 0.16, d - 0.05, M.charcoalFabric, 0, 0.36, 0.01, { r: 0.04, seg: 3 });
    f.box(len - 0.1, 0.2, 0.12, M.charcoalFabric, 0, 0.55, -d / 2 + 0.06, { r: 0.05, seg: 3 });
    f.box(len - 0.06, 0.05, 0.05, M.lightWood, 0, 0.75, -d / 2 + 0.03, { r: 0.02 });
    for (const x of [-len / 2 + 0.04, len / 2 - 0.04]) f.box(0.05, 0.65, 0.05, M.lightWood, x, 0.4, -d / 2 + 0.03, { r: 0.015 });
    f.box(0.5, 0.1, 0.32, M.linen, -len / 2 + 0.35, 0.5, -d / 2 + 0.25, { r: 0.04, seg: 3 });
    f.shadow(len, d, 0, 0, 1.08); f.collide(len, d);
  };
  sofaBed(2.6, 10.97, Math.PI, 1.95);
  sofaBed(4.07, 10.52, -Math.PI / 2, 1.55);
  // wall TV
  b.aabb(2.15, 1.25, 8.7, 3.25, 1.88, 8.74, M.blackMetal); b.aabb(2.17, 1.27, 8.74, 3.23, 1.86, 8.742, M.screenOff, { cast: false });
  b.aabb(2.69, 0.3, 8.7, 2.7, 1.25, 8.71, M.blackMetal, { cast: false });
  // round wall light & ceiling light
  b.cyl(0.13, 0.13, 0.05, M.ledPanel, 1.75, 2.2, 11.37, { rx: Math.PI / 2, seg: 24, cast: false });
  ceilingLED(2.85, 10.0, 0.18);
  // blast-door hardware detail and air filter port typical of a mamad
  b.cyl(0.09, 0.09, 0.03, M.darkSteel, 3.6, 2.3, 8.72, { rx: Math.PI / 2, seg: 20 });
}

function bathroom() {
  // floating vanity: white shaker drawers + oak top, vessel basin, tall black faucet
  { const x = 6.85, z = 5.17;
    b.aabb(x - 0.4, 0.3, 4.93, x + 0.4, 0.82, 5.42, M.whiteMatte);
    for (const y of [0.43, 0.68]) {
      b.aabb(x - 0.38, y - 0.11, 5.42, x + 0.38, y + 0.11, 5.44, M.whiteMatte);
      b.aabb(x - 0.33, y - 0.08, 5.44, x + 0.33, y + 0.08, 5.445, M.plasticWhite, { cast: false });
      b.box(0.12, 0.012, 0.012, M.chrome, x, y + 0.03, 5.47, { rz: Math.PI / 2 * 0 });
    }
    b.aabb(x - 0.42, 0.82, 4.93, x + 0.42, 0.86, 5.45, M.lightWood);
    const basin = new THREE.BoxGeometry(0.48, 0.12, 0.34); b.box(0.48, 0.12, 0.34, M.ceramic, x - 0.12, 0.92, 5.22, { r: 0.04, seg: 3 }); void basin;
    b.aabb(x - 0.34, 0.95, 5.08, x + 0.1, 0.981, 5.36, M.whiteGloss, { cast: false });
    b.cyl(0.015, 0.018, 0.34, M.blackMetal, x + 0.18, 1.03, 5.03, { seg: 12 });
    b.box(0.16, 0.015, 0.02, M.blackMetal, x + 0.12, 1.19, 5.03);
    b.cyl(0.03, 0.03, 0.12, M.pillowPink, x + 0.3, 0.92, 5.12, { seg: 12 }); b.cyl(0.025, 0.025, 0.16, M.awningBlue, x + 0.36, 0.94, 5.2, { seg: 12 });
    b.cyl(0.055, 0.055, 0.1, M.plasticWhite, x + 0.33, 0.91, 5.33, { seg: 16 });
    contact(x, 5.17, 0.9, 0.6);
    b.collider(x - 0.42, 4.93, x + 0.42, 5.45);
    // round oak-framed mirror
    b.add(new THREE.TorusGeometry(0.38, 0.022, 10, 64), M.lightWood, x, 1.62, 4.95, { keepUV: true });
    b.add(new THREE.CircleGeometry(0.37, 64), M.mirrorBath, x, 1.62, 4.945, { keepUV: true, cast: false });
  }
  // black grab rail under the window
  b.aabb(7.4, 0.93, 4.93, 7.95, 0.955, 4.97, M.blackMetal);
  // wall-hung toilet on the wood-strip wall + black flush plate
  { const z = 5.58;
    const bowl = new THREE.SphereGeometry(0.2, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.6); bowl.scale(1.45, 0.9, 1);
    b.add(bowl, M.ceramic, 8.14, 0.48, z, { rx: Math.PI });
    b.box(0.5, 0.06, 0.37, M.ceramic, 8.16, 0.49, z, { r: 0.03, seg: 3 });
    b.box(0.12, 0.3, 0.3, M.ceramic, 8.34, 0.42, z, { r: 0.04 });
    b.aabb(8.385, 0.98, z - 0.13, 8.395, 1.13, z + 0.13, M.blackMetal);
    contact(8.15, z, 0.6, 0.5); b.collider(7.88, z - 0.2, 8.4, z + 0.2);
  }
  // glass shower screen with black profile, rain head, niche, linear drain
  { const z = 6.18;
    b.aabb(7.58, 0.0, z - 0.004, 8.4, 2.02, z + 0.004, M.showerGlass, { cast: false });
    b.aabb(7.565, 0.0, z - 0.01, 7.585, 2.02, z + 0.01, M.blackMetal);
    b.aabb(7.565, 2.0, z - 0.01, 8.4, 2.02, z + 0.01, M.blackMetal);
    b.collider(7.56, z - 0.03, 8.4, z + 0.03, { glass: true });
    b.cyl(0.012, 0.012, 0.3, M.blackMetal, 7.98, CEILING - 0.15, 6.78, { seg: 8 });
    b.cyl(0.15, 0.15, 0.015, M.blackMetal, 7.98, CEILING - 0.3, 6.78, { seg: 32 });
    b.aabb(8.39, 1.08, 6.38, 8.4, 1.48, 7.15, M.stoneWall);
    b.aabb(8.3, 1.08, 6.38, 8.4, 1.1, 7.15, M.quartz);
    for (const [i, c] of [M.awningBlue, M.plasticWhite, M.pillowGreen, M.whiteGloss].entries()) b.cyl(0.03, 0.03, 0.2, c, 8.34, 1.2, 6.5 + i * 0.12, { seg: 12 });
    b.aabb(7.75, 0.001, 7.2, 8.35, 0.004, 7.25, M.steel, { cast: false });
    b.aabb(8.395, 0.9, 6.95, 8.4, 1.0, 7.0, M.blackMetal);
    b.box(0.03, 0.22, 0.03, M.blackMetal, 8.37, 1.25, 6.97, { r: 0.01 });
  }
  spot(6.8, 6.2); spot(7.6, 5.6); spot(7.95, 6.8);
}

function wc() {
  // floor-standing toilet against the east wall, facing west
  { const z = 8.2, x = 7.48;
    const bowl = new THREE.CylinderGeometry(0.19, 0.13, 0.4, 24); bowl.scale(1.3, 1, 1);
    b.add(bowl, M.ceramic, x, 0.2, z, {});
    b.box(0.5, 0.05, 0.38, M.ceramic, x - 0.02, 0.42, z, { r: 0.025, seg: 3 });
    b.box(0.2, 0.38, 0.42, M.ceramic, 7.69, 0.64, z, { r: 0.03, seg: 3 });
    b.cyl(0.03, 0.03, 0.015, M.chrome, 7.69, 0.84, z, { seg: 16 });
    b.cyl(0.008, 0.008, 0.25, M.chrome, 7.79, 0.4, z - 0.25, { seg: 6, rz: Math.PI / 2 });
    contact(x, z, 0.65, 0.55); b.collider(7.2, z - 0.22, 7.8, z + 0.22);
  }
  // vanity with oak top and integrated basin, round black mirror above
  { const x = 6.9;
    b.aabb(x - 0.38, 0.35, 8.96, x + 0.38, 0.85, 9.4, M.whiteGloss);
    b.aabb(x - 0.4, 0.85, 8.94, x + 0.4, 0.88, 9.4, M.lightWood);
    b.aabb(x - 0.18, 0.88, 9.04, x + 0.38, 0.95, 9.38, M.ceramic);
    b.aabb(x - 0.14, 0.9, 9.08, x + 0.34, 0.951, 9.33, M.whiteGloss, { cast: false });
    b.cyl(0.012, 0.014, 0.2, M.chrome, x + 0.1, 1.05, 9.36, { seg: 10 });
    b.aabb(x - 0.38, 0.6, 8.955, x + 0.38, 0.605, 8.96, M.darkSteel, { cast: false });
    b.add(new THREE.TorusGeometry(0.28, 0.015, 8, 48), M.blackMetal, x, 1.55, 9.385, { keepUV: true });
    b.add(new THREE.CircleGeometry(0.27, 48), M.mirrorWC, x, 1.55, 9.39, { ry: Math.PI, keepUV: true, cast: false });
    b.aabb(x + 0.3, 1.18, 9.22, x + 0.6, 1.2, 9.4, M.lightWood);
    b.cyl(0.03, 0.03, 0.14, M.pillowPink, x + 0.45, 1.27, 9.3, { seg: 12 });
    contact(x, 9.18, 0.85, 0.5); b.collider(x - 0.4, 8.94, x + 0.4, 9.4);
  }
  // hook rail on the north wall
  b.aabb(6.25, 1.72, 7.42, 6.95, 1.75, 7.44, M.darkSteel);
  for (let i = 0; i < 6; i++) b.box(0.012, 0.012, 0.06, M.darkSteel, 6.3 + i * 0.12, 1.75, 7.47, { rx: -0.6 });
  spot(6.9, 8.4);
}

function terrace() {
  // outdoor storage cabinet with a large top (grey wood-look)
  b.aabb(3.25, 0, 12.27, 4.75, 0.95, 12.9, M.facade2, { collide: true });
  b.aabb(3.2, 0.95, 12.25, 4.8, 1.0, 12.95, M.balconyTile);
  for (let i = 1; i < 4; i++) b.aabb(3.25 + i * 0.375 - 0.004, 0.05, 12.9, 3.25 + i * 0.375 + 0.004, 0.9, 12.905, M.darkSteel, { cast: false });
  contact(4.0, 12.6, 1.8, 0.9);
  // white folding laundry rack
  { const f = at(6.6, 15.3, 0.35);
    for (const s of [-1, 1]) for (const x of [-0.55, 0.55]) f.box(0.025, 1.0, 0.025, M.plasticWhite, x, 0.5, s * 0.25, { rx: s * 0.4 });
    for (let i = 0; i < 9; i++) f.box(1.15, 0.012, 0.012, M.plasticWhite, 0, 0.95, -0.4 + i * 0.1);
    f.shadow(1.2, 0.8); f.collide(1.15, 0.8);
  }
  // outdoor wall lamp by the door
  b.box(0.12, 0.2, 0.1, M.blackMetal, 6.1, 2.05, 12.3, { r: 0.02 });
  b.box(0.09, 0.12, 0.02, M.ledPanel, 6.1, 2.03, 12.36);
}

export function buildFurniture(builder, materials) {
  b = builder; M = materials;
  living(); balcony(); kitchen(); hallway(); bedroom(); mamad(); bathroom(); wc(); terrace();
}
