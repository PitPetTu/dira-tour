// ---------------------------------------------------------------------------
// ARCHITECTURE — floors, ceilings, walls with openings, bulkheads, cladding,
// skirting, thresholds, windows, balcony glazing, doors, and the surroundings.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { ROOMS, WALLS, DOORS, SOFFITS, CEILING, SOFFIT, EXT } from './plan.js';

const CL = 0.008; // cladding thickness

export function buildArchitecture(b, M) {
  floorsAndCeilings(b, M);
  walls(b, M);
  soffits(b, M);
  cladding(b, M);
  skirtingAndAO(b, M);
  windows(b, M);
  balconyGlazing(b, M);
  const doors = buildDoors(b, M);
  balconyAwning(b, M);
  pergola(b, M);
  surroundings(b, M);
  return { doors };
}

// ---------------------------------------------------------------- floors
function floorsAndCeilings(b, M) {
  for (const r of ROOMS) {
    for (const [x0, z0, x1, z1] of r.rects) {
      b.aabb(x0, -0.04, z0, x1, 0, z1, M[r.floor], { cast: false });
      if (r.ceiling) b.aabb(x0, CEILING, z0, x1, CEILING + 0.04, z1, M.ceiling, { layer: 'ceiling' });
    }
  }
  // structural slab + roof slab (closes the volume; roof hidden in dollhouse view)
  // (slabs follow the real building footprint so they don't shade windows)
  for (const [x0, z0, x1, z1] of [[-2.45, -0.25, 11.25, 5.05], [0.95, 5.05, 8.65, 16.75], [8.4, 5.05, 11.25, 5.85]])
    b.aabb(x0, -0.34, z0, x1, -0.04, z1, M.exterior, { cast: false });
  for (const [x0, z0, x1, z1] of [[-0.12, -0.25, 11.25, 4.92], [0.95, 4.92, 8.65, 12.25], [8.4, 4.92, 11.25, 5.85]])
    b.aabb(x0, CEILING + 0.04, z0, x1, CEILING + 0.32, z1, M.exterior, { layer: 'ceiling' });
  // thresholds under door openings (light stone, as in Israeli apartments)
  for (const w of WALLS) for (const o of w.openings || []) {
    if (o.kind !== 'door' && o.kind !== 'open') continue;
    const mat = o.kind === 'open' ? M.porcelain : M.quartz;
    if (w.axis === 'x') b.aabb(o.from, -0.04, w.at - w.t / 2 - 0.005, o.to, 0.004, w.at + w.t / 2 + 0.005, mat, { cast: false });
    else b.aabb(w.at - w.t / 2 - 0.005, -0.04, o.from, w.at + w.t / 2 + 0.005, 0.004, o.to, mat, { cast: false });
  }
  // spaces never seen in the video (neighbour / shafts): closed, solid volumes
  b.aabb(6.02, -0.04, 9.52, 8.65, CEILING + 0.32, 12.0, M.exterior);
  b.aabb(7.92, -0.04, 7.42, 8.65, CEILING + 0.32, 9.52, M.exterior);
  b.aabb(0.95, -0.04, 11.7, 4.68, CEILING + 0.32, 12.0, M.exterior);
  // balcony glazing sill
  b.aabb(-0.12, -0.04, 0, 0.0, 0.01, 4.8, M.aluminium, { cast: false });
}

// ---------------------------------------------------------------- walls
export function wallRun(b, w, mat, o = {}) {
  const top = o.y1 ?? w.h ?? (w.ext ? CEILING + 0.32 : CEILING);
  const y0 = o.y0 ?? 0;
  const ops = (w.openings || []).slice().sort((p, q) => p.from - q.from);
  const pieces = []; let cur = w.from;
  for (const op of ops) { pieces.push([cur, op.from]); cur = op.to; }
  pieces.push([cur, w.to]);
  const put = (a, c, ya, yb) => {
    if (c - a < 1e-3 || yb - ya < 1e-3) return;
    const lay = { layer: o.layer, collide: o.collide && ya < 1.0 };
    if (w.axis === 'x') b.aabb(a, ya, w.at - w.t / 2, c, yb, w.at + w.t / 2, mat, lay);
    else b.aabb(w.at - w.t / 2, ya, a, w.at + w.t / 2, yb, c, mat, lay);
  };
  for (const [a, c] of pieces) put(a, c, y0, top);
  for (const op of ops) {
    if (op.y0 > y0) put(op.from, op.to, y0, Math.min(op.y0, top));
    if (op.y1 < top) put(op.from, op.to, Math.max(op.y1, y0), top);
    // collision for openings that are not walk-through
    if (o.collide && (op.kind === 'window' || op.kind === 'glazing') && op.y0 < 1.0) {
      if (w.axis === 'x') b.collider(op.from, w.at - w.t / 2, op.to, w.at + w.t / 2, { glass: true });
      else b.collider(w.at - w.t / 2, op.from, w.at + w.t / 2, op.to, { glass: true });
    }
  }
}

function walls(b, M) {
  for (const w of WALLS) {
    // glazing line is handled separately except its lintel
    if (w.openings?.some((o) => o.kind === 'glazing')) { wallRun(b, w, M.paint, { collide: false }); continue; }
    wallRun(b, w, w.ext && w.h ? M.exterior : M.paint, { collide: true });
    if (w.h) b.aabb(...(w.axis === 'x' ? [w.from, w.h, w.at - w.t / 2 - 0.02, w.to, w.h + 0.04, w.at + w.t / 2 + 0.02] : [w.at - w.t / 2 - 0.02, w.h, w.from, w.at + w.t / 2 + 0.02, w.h + 0.04, w.to]), M.quartz);
  }
  // balcony glazing collision except the sliding door (door adds its own)
  b.collider(-0.12, 0, 0.0, 3.55, { glass: true });
}

// ---------------------------------------------------------------- soffits
function soffits(b, M) {
  for (const [x0, z0, x1, z1] of SOFFITS) b.aabb(x0, SOFFIT, z0, x1, CEILING, z1, M.paint, { layer: 'ceiling' });
  // shadow-gap reveal line (a typical detail) along the living-room bulkhead edge
  b.aabb(3.2, SOFFIT - 0.012, 3.94, 7.55, SOFFIT, 3.955, M.blackMetal, { layer: 'ceiling', cast: false });
}

// ---------------------------------------------------------------- cladding
// face: 'x' => plane z = at (normal sign s), spans along x; 'z' => plane x = at.
function clad(b, face, at, s, from, to, y0, y1, mat, holes = []) {
  const w = { axis: face, at: at + s * CL / 2, t: CL, from, to, openings: holes.map((h) => ({ ...h })) };
  wallRun(b, w, mat, { y0, y1, collide: false });
}

function cladding(b, M) {
  // Main bathroom: grey stone tiles, wood-strip feature wall at the toilet/shower
  clad(b, 'x', 4.92, +1, 6.02, 8.4, 0, CEILING, M.stoneWall);
  clad(b, 'x', 7.3, -1, 6.02, 8.4, 0, CEILING, M.stoneWall);
  clad(b, 'z', 6.02, +1, 4.92, 7.3, 0, CEILING, M.stoneWall, [{ from: 5.55, to: 6.35, y0: 0, y1: 2.1 }]);
  clad(b, 'z', 8.4, -1, 4.92, 7.3, 0, CEILING, M.woodStrip);
  // Guest WC: grey stone to 2.05 m, paint above (as in the video)
  clad(b, 'x', 7.42, +1, 6.02, 7.8, 0, 2.05, M.stoneWall);
  clad(b, 'x', 9.4, -1, 6.02, 7.8, 0, 2.05, M.stoneWall);
  clad(b, 'z', 6.02, +1, 7.42, 9.4, 0, 2.05, M.stoneWall, [{ from: 7.6, to: 8.3, y0: 0, y1: 2.1 }]);
  clad(b, 'z', 7.8, -1, 7.42, 9.4, 0, 2.05, M.stoneWall);
  // Kitchen mosaic backsplash (between worktop and wall cabinets)
  clad(b, 'z', 11.0, -1, 2.2, 5.6, 0.92, 1.52, M.mosaic);
  clad(b, 'x', 2.2, +1, 9.3, 11.0, 0.92, 1.52, M.mosaic);
  // Dining feature wall: Venetian plaster
  clad(b, 'z', 8.4, -1, 1.05, 2.2, 0, CEILING, M.plaster);
  // Balcony end walls: white tiles full height
  clad(b, 'x', 0, +1, -2.2, -0.12, 0, CEILING, M.whiteTile);
  clad(b, 'x', 4.8, -1, -2.2, -0.12, 0, CEILING, M.whiteTile);
  // Terrace: white tiles on the lower part of the walls
  clad(b, 'x', 16.5, -1, 1.2, 8.4, 0, 1.25, M.whiteTile);
  clad(b, 'z', 8.4, -1, 12.25, 16.5, 0, 1.25, M.whiteTile);
  clad(b, 'z', 1.2, +1, 12.25, 16.5, 0, 1.1, M.whiteTile);
}

// ---------------------------------------------------------------- skirting + baked AO strips
function roomEdges(rect) {
  const [x0, z0, x1, z1] = rect;
  return [
    { face: 'x', at: z0, s: +1, from: x0, to: x1, ry: 0 },             // north edge
    { face: 'x', at: z1, s: -1, from: x0, to: x1, ry: Math.PI },       // south edge
    { face: 'z', at: x0, s: +1, from: z0, to: z1, ry: Math.PI / 2 },   // west edge
    { face: 'z', at: x1, s: -1, from: z0, to: z1, ry: -Math.PI / 2 },  // east edge
  ];
}
function gapsOn(e) {
  const gaps = [];
  for (const w of WALLS) {
    if (w.axis !== e.face || Math.abs(w.at - e.at) > w.t / 2 + 0.05) continue;
    for (const o of w.openings || []) if (o.kind === 'door' || o.kind === 'open' || o.kind === 'glazing') gaps.push([o.from, o.to]);
  }
  // open connection between living room and kitchen
  if (e.face === 'z' && Math.abs(e.at - 8.4) < 0.05) gaps.push([2.2, 4.0]);
  if (e.face === 'z' && Math.abs(e.at - 8.52) < 0.05) gaps.push([2.2, 4.0]);
  return gaps;
}
function segments(from, to, gaps) {
  const out = []; let cur = from;
  for (const [a, c] of gaps.sort((p, q) => p[0] - q[0])) { if (a > cur) out.push([cur, Math.min(a, to)]); cur = Math.max(cur, c); }
  if (cur < to) out.push([cur, to]);
  return out.filter(([a, c]) => c - a > 0.02);
}

function skirtingAndAO(b, M) {
  const W = 0.24;
  const strip = new THREE.PlaneGeometry(1, W); strip.rotateX(-Math.PI / 2);
  for (const r of ROOMS) {
    for (const rect of r.rects) {
      for (const e of roomEdges(rect)) {
        for (const [a, c] of segments(e.from, e.to, gapsOn(e))) {
          const L = c - a, mid = (a + c) / 2;
          // skirting: matches the floor tile (porcelain rooms only)
          if (r.floor.startsWith('porcelain')) {
            if (e.face === 'x') b.aabb(a, 0, e.s > 0 ? e.at : e.at - 0.012, c, 0.075, e.s > 0 ? e.at + 0.012 : e.at, M[r.floor], { cast: false });
            else b.aabb(e.s > 0 ? e.at : e.at - 0.012, 0, a, e.s > 0 ? e.at + 0.012 : e.at, 0.075, c, M[r.floor], { cast: false });
          }
          // floor contact AO
          const g = strip.clone(); g.scale(L, 1, 1);
          const [px, pz] = e.face === 'x' ? [mid, e.at + e.s * W / 2] : [e.at + e.s * W / 2, mid];
          b.add(g, M.edgeAO, px, 0.003, pz, { ry: e.ry, keepUV: true, cast: false, layer: 'fx' });
          // ceiling AO
          if (r.ceiling) {
            const gc = strip.clone(); gc.rotateX(Math.PI); gc.scale(L, 1, 1);
            b.add(gc, M.edgeAO, px, CEILING - 0.003, pz, { ry: e.ry + Math.PI, keepUV: true, cast: false, layer: 'ceiling' });
          }
        }
      }
    }
  }
}

// ---------------------------------------------------------------- windows
function windowFrame(b, M, w, o, panes = 2, glass = M.glass, opts = {}) {
  const fw = 0.05, depth = 0.07;
  const H = o.y1 - o.y0;
  const center = w.at + (opts.offset ?? 0);
  const put = (a, c, ya, yb, mat, d = depth, off = 0) => {
    if (w.axis === 'x') b.aabb(a, ya, center - d / 2 + off, c, yb, center + d / 2 + off, mat, { cast: mat !== glass });
    else b.aabb(center - d / 2 + off, ya, a, center + d / 2 + off, yb, c, mat, { cast: mat !== glass });
  };
  const frame = opts.frame || M.aluminium;
  put(o.from, o.to, o.y0, o.y0 + fw, frame); put(o.from, o.to, o.y1 - fw, o.y1, frame);
  put(o.from, o.from + fw, o.y0, o.y1, frame); put(o.to - fw, o.to, o.y0, o.y1, frame);
  const pw = (o.to - o.from - fw * 2) / panes;
  for (let i = 0; i < panes; i++) {
    const a = o.from + fw + i * pw, off = (i % 2 ? 0.018 : -0.018);
    put(a, a + pw, o.y0 + fw, o.y1 - fw, glass, 0.008, off);
    if (i > 0) put(a - 0.02, a + 0.02, o.y0 + fw, o.y1 - fw, frame, 0.05);
  }
  // inside stone sill
  if (opts.sill !== false && o.y0 > 0.2) {
    const inSide = opts.inside ?? 1;
    if (w.axis === 'x') b.aabb(o.from - 0.03, o.y0 - 0.02, w.at, o.to + 0.03, o.y0, w.at + inSide * (w.t / 2 + 0.04), M.quartz);
    else b.aabb(w.at, o.y0 - 0.02, o.from - 0.03, w.at + inSide * (w.t / 2 + 0.04), o.y0, o.to + 0.03, M.quartz);
  }
  void H;
}

function windows(b, M) {
  const find = (id) => { for (const w of WALLS) for (const o of w.openings || []) if (o.id === id) return [w, o]; };
  // kitchen: 3-pane slider with patterned (reeded) glass, as filmed
  { const [w, o] = find('kitchenWin'); windowFrame(b, M, w, o, 3, M.patternedGlass, { inside: -1 }); }
  // bedroom: large window behind sheers
  { const [w, o] = find('bedWin'); windowFrame(b, M, w, o, 2, M.glass); }
  // mamad: small window, steel frame + zebra blind box (seen in video)
  { const [w, o] = find('mamadWin'); windowFrame(b, M, w, o, 2, M.glass, { frame: M.aluminium });
    b.aabb(w.at + w.t / 2, o.y1, o.from - 0.15, w.at + w.t / 2 + 0.11, o.y1 + 0.16, o.to + 0.15, M.whiteMatte);
    for (let i = 0; i < 6; i++) b.aabb(w.at + w.t / 2 + 0.02, o.y1 - 0.02 - i * 0.07, o.from - 0.13, w.at + w.t / 2 + 0.035, o.y1 - 0.06 - i * 0.07, o.to + 0.13, i % 2 ? M.curtain : M.whiteMatte, { cast: false });
  }
  // main bathroom: frosted tilt window into the building's light shaft (cream frame)
  {
    const z = 4.92 + CL, x0 = 7.45, x1 = 7.92, y0 = 1.2, y1 = 2.15;
    b.aabb(x0, y0, z, x1, y1, z + 0.015, M.frosted, { cast: false });
    const f = M.cream;
    b.aabb(x0 - 0.05, y0 - 0.05, z, x1 + 0.05, y0, z + 0.05, f); b.aabb(x0 - 0.05, y1, z, x1 + 0.05, y1 + 0.05, z + 0.05, f);
    b.aabb(x0 - 0.05, y0, z, x0, y1, z + 0.05, f); b.aabb(x1, y0, z, x1 + 0.05, y1, z + 0.05, f);
    for (const [x, y] of [[x0 - 0.03, y1 + 0.02], [x1 + 0.03, y1 + 0.02], [x0 - 0.03, y0 - 0.02], [x1 + 0.03, y0 - 0.02]]) b.aabb(x - 0.012, y - 0.012, z + 0.05, x + 0.012, y + 0.012, z + 0.06, M.blackMetal);
  }
}

// ---------------------------------------------------------------- balcony glazing (fixed panes)
function balconyGlazing(b, M) {
  const x = -0.06, fw = 0.05;
  const panes = [[0.05, 1.25], [1.25, 2.43], [2.43, 3.6]];
  b.aabb(x - 0.05, 2.25, 0.0, x + 0.05, 2.3, 4.8, M.aluminium);          // head track
  b.aabb(x - 0.05, 0, 0.0, x + 0.05, 0.04, 4.8, M.aluminium);           // bottom track
  for (const [a, c] of panes) {
    b.aabb(x - 0.025 - 0.02, 0.04, a, x + 0.025 - 0.02, 2.25, a + fw, M.aluminium);
    b.aabb(x - 0.025 - 0.02, 0.04, c - fw, x + 0.025 - 0.02, 2.25, c, M.aluminium);
    b.aabb(x - 0.025 - 0.02, 0.04, a, x + 0.025 - 0.02, 0.1, c, M.aluminium);
    b.aabb(x - 0.025 - 0.02, 2.19, a, x + 0.025 - 0.02, 2.25, c, M.aluminium);
    b.aabb(x - 0.024, 0.1, a + fw, x - 0.016, 2.19, c - fw, M.glass, { cast: false });
  }
}

// ---------------------------------------------------------------- doors
function doorLeaf(b, M, d, len, pivot) {
  const t = d.t || 0.045, h = d.h - 0.01;
  const g = new THREE.Group();
  const meshes = [];
  const box = (w, hh, dd, mat, x, y, z, o = {}) => { const m = b.box(w, hh, dd, mat, x, y, z, { ...o, parent: g, dynamic: true }); meshes.push(m); return m; };
  // leaf is built along +x (local), hinge at x = 0, thickness along z
  if (d.style === 'oak' || d.style === 'entry') {
    const mat = d.style === 'entry' ? M.entryWood : M.oak;
    box(len - 0.01, h, t, mat, len / 2, h / 2, 0);
    // three vertical decorative grooves near the lock side (as in the video)
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) box(0.006, h - 0.25, 0.004, M.darkWood, len - 0.19 + i * 0.035, h / 2, s * (t / 2 + 0.001), { cast: false });
  } else if (d.style === 'steel') {
    box(len - 0.01, h, t, M.whiteMatte, len / 2, h / 2, 0);
    for (const s of [-1, 1]) box(len - 0.14, h - 0.16, 0.006, M.whiteMatte, len / 2, h / 2, s * (t / 2 + 0.002), { r: 0.004 });
  } else {                    // aluminium frame + glass (frosted / clear)
    const glass = d.style === 'frosted' ? M.frosted : M.glass;
    const fr = M.aluminium, f = 0.06;
    box(len - 0.01, f, t, fr, len / 2, f / 2, 0); box(len - 0.01, f, t, fr, len / 2, h - f / 2, 0);
    box(f, h, t, fr, f / 2, h / 2, 0); box(f, h, t, fr, len - 0.01 - f / 2, h / 2, 0);
    if (d.style !== 'frosted') box(len - 0.01, 0.12, t, fr, len / 2, 1.0, 0);
    const gm = box(len - 0.01 - f * 2, h - f * 2, 0.008, glass, len / 2, h / 2, 0, { cast: d.style === 'frosted' });
    gm.castShadow = d.style === 'frosted';
  }
  // lever handles both sides (+ rose)
  const hx = len - 0.08, hy = 1.0;
  const handleMat = d.style === 'entry' ? M.brass : M.chrome;
  for (const s of [-1, 1]) {
    box(0.05, 0.05, 0.012, handleMat, hx, hy, s * (t / 2 + 0.006), { cast: false });
    box(0.12, 0.018, 0.018, handleMat, hx - 0.06, hy, s * (t / 2 + 0.05), { r: 0.008, cast: false });
    box(0.016, 0.016, 0.045, handleMat, hx, hy, s * (t / 2 + 0.03), { cast: false });
  }
  pivot.add(g);
  return { group: g, meshes };
}

function frameCasing(b, M, d) {
  // oak door frame + architraves on both sides
  const w = WALLS.find((q) => q.axis === d.wall && Math.abs(q.at - d.at) < 1e-6 && (q.openings || []).some((o) => o.id === d.id));
  const t = (w?.t ?? 0.12) + 0.02, cw = 0.07, mat = d.style === 'steel' ? M.whiteMatte : d.style.startsWith('alu') || d.style === 'frosted' || d.style === 'slider' ? M.aluminium : M.oak;
  if (d.slide) return;
  const parts = [
    [d.from - cw, 0, d.from, d.h + cw], [d.to, 0, d.to + cw, d.h + cw], [d.from - cw, d.h, d.to + cw, d.h + cw],
  ];
  for (const [a, y0, c, y1] of parts) {
    if (d.wall === 'z') b.aabb(d.at - t / 2, y0, a, d.at + t / 2, y1, c, mat);
    else b.aabb(a, y0, d.at - t / 2, c, y1, d.at + t / 2, mat);
  }
}

function buildDoors(b, M) {
  const doors = [];
  for (const d of DOORS) {
    frameCasing(b, M, d);
    const len = d.to - d.from;
    const pivot = new THREE.Group();
    b.root.add(pivot);
    let leaf;
    if (d.slide) {
      // sliding glass door of the balcony: inner track, slides toward -z
      pivot.position.set(d.at + 0.02, 0, d.from);
      const g = new THREE.Group(); pivot.add(g);
      const meshes = []; const f = 0.05;
      const put = (w, h, dd, mat, x, y, z) => { const m = b.box(w, h, dd, mat, x, y, z, { parent: g, dynamic: true, cast: mat !== M.glass }); meshes.push(m); };
      put(0.05, 2.15, f, M.aluminium, 0, 0.04 + 2.15 / 2, f / 2); put(0.05, 2.15, f, M.aluminium, 0, 0.04 + 2.15 / 2, len - f / 2);
      put(0.05, 0.06, len, M.aluminium, 0, 0.07, len / 2); put(0.05, 0.06, len, M.aluminium, 0, 2.16, len / 2);
      put(0.008, 2.05, len - 2 * f, M.glass, 0, 1.12, len / 2);
      put(0.02, 0.3, 0.02, M.blackMetal, 0.03, 1.05, f + 0.03); put(0.02, 0.3, 0.02, M.blackMetal, -0.03, 1.05, f + 0.03);
      leaf = { group: g, meshes };
    } else {
      const dir = d.hinge === 'from' ? 1 : -1;
      const hingeAt = d.hinge === 'from' ? d.from : d.to;
      if (d.wall === 'z') { pivot.position.set(d.at, 0, hingeAt); }
      else { pivot.position.set(hingeAt, 0, d.at); }
      leaf = doorLeaf(b, M, d, len, pivot);
      // orient leaf: local +x -> along the opening toward the other jamb
      if (d.wall === 'z') leaf.group.rotation.y = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      else leaf.group.rotation.y = dir > 0 ? 0 : Math.PI;
      // open angle so that the leaf swings toward `swing`
      const sign = d.wall === 'z' ? d.swing * dir : -d.swing * dir;
      d._openAngle = sign * THREE.MathUtils.degToRad(88);
    }
    const door = { def: d, pivot, leaf, open: false, t: 0, collider: b.collider(0, 0, 0, 0, { door: d.id }) };
    for (const m of leaf.meshes) { m.userData.door = door; b.clickables.push(m); }
    updateDoorCollider(door);
    doors.push(door);
  }
  return doors;
}

const _box = new THREE.Box3();
export function updateDoorCollider(door) {
  const d = door.def;
  if (door.t < 0.5) {
    // closed (or mostly): block the opening
    const t = 0.1;
    if (d.wall === 'z') Object.assign(door.collider, { x0: d.at - t, x1: d.at + t, z0: d.from, z1: d.to });
    else Object.assign(door.collider, { x0: d.from, x1: d.to, z0: d.at - t, z1: d.at + t });
  } else {
    door.pivot.updateMatrixWorld(true);
    _box.setFromObject(door.leaf.group);
    Object.assign(door.collider, { x0: _box.min.x, x1: _box.max.x, z0: _box.min.z, z1: _box.max.z });
  }
}

export function animateDoors(doors, dt) {
  let moving = false;
  for (const door of doors) {
    const target = door.open ? 1 : 0;
    if (Math.abs(door.t - target) < 1e-3) continue;
    moving = true;
    door.t += Math.sign(target - door.t) * Math.min(Math.abs(target - door.t), dt / 0.9);
    const e = door.t < 0.5 ? 2 * door.t * door.t : 1 - Math.pow(-2 * door.t + 2, 2) / 2; // ease in-out
    if (door.def.slide) door.leaf.group.position.z = door.def.slide * e;
    else door.pivot.rotation.y = door.def._openAngle * e;
    updateDoorCollider(door);
  }
  return moving;
}

// ---------------------------------------------------------------- balcony awning (sukkah roof)
function balconyAwning(b, M) {
  const xHigh = -0.12, yHigh = 2.55, xLow = -2.25, yLow = 1.55;
  const len = Math.hypot(xHigh - xLow, yHigh - yLow);
  const ang = Math.atan2(yHigh - yLow, xHigh - xLow);
  const cx = (xHigh + xLow) / 2, cy = (yHigh + yLow) / 2;
  const fabric = new THREE.PlaneGeometry(len, 4.8, 24, 12);
  // gentle sag between the ribs
  const p = fabric.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = p.getY(i); p.setZ(i, -Math.abs(Math.sin((v + 2.4) / 0.96 * Math.PI)) * 0.04); }
  fabric.computeVertexNormals(); fabric.rotateX(-Math.PI / 2);
  b.add(fabric, M.awning, cx, cy, 2.4, { rz: ang, keepUV: true, layer: 'ceiling' });
  for (let i = 0; i <= 5; i++) b.box(len, 0.025, 0.025, M.whiteMatte, cx, cy + 0.01, 0.02 + i * 0.952, { rz: ang, layer: 'ceiling' });
  // blue scalloped valance along the low edge
  b.aabb(xLow - 0.02, yLow - 0.14, 0, xLow, yLow, 4.8, M.awningBlue, { layer: 'ceiling' });
  // wall-mounted cassette
  b.aabb(-0.32, 2.5, 0, -0.12, 2.62, 4.8, M.whiteMatte, { layer: 'ceiling' });
}

// ---------------------------------------------------------------- pergola (terrace)
function pergola(b, M) {
  const y = 2.55, x0 = 1.2, x1 = 8.4, z0 = 12.25, z1 = 16.5;
  const wood = M.whiteMatte, L = { layer: 'ceiling' };
  for (const [x, z] of [[1.32, 16.38], [4.8, 16.38], [8.28, 16.38]]) b.aabb(x - 0.07, 0, z - 0.07, x + 0.07, y, z + 0.07, wood, { collide: true });
  b.aabb(x0, y - 0.2, 16.31, x1, y, 16.45, wood, L);                              // front beam
  b.aabb(x0, y - 0.2, z0, x1, y, z0 + 0.12, wood, L);                            // wall ledger
  for (let x = x0 + 0.05; x <= x1; x += 0.6) b.aabb(x - 0.03, y - 0.16, z0, x + 0.03, y, 16.45, wood, L);     // rafters
  for (let z = z0 + 0.15; z < 16.4; z += 0.14) b.aabb(x0, y, z, x1, y + 0.025, z + 0.06, wood, L);           // slats
}

// ---------------------------------------------------------------- surroundings
function surroundings(b, M) {
  const Y = -9.0; // apartment is on the 3rd floor
  // building below and around the apartment
  for (const [x0, z0, x1, z1] of [[-2.6, -0.4, 11.4, 5.2], [0.8, 5.2, 8.8, 16.9], [8.4, 5.2, 11.4, 6.0]]) b.aabb(x0, Y, z0, x1, -0.34, z1, M.facade);
  b.aabb(9.9, -0.34, -0.4, 16, 12, 2.0, M.facade2, { layer: 'context' });           // stairwell/core block north-east
  // stair landing behind the entry door
  b.aabb(8.65, -0.04, -0.25, 9.9, 0, 1.95, M.balconyTile, { cast: false });
  b.aabb(8.65, CEILING, -0.25, 9.9, CEILING + 0.3, 1.95, M.exterior, { layer: 'ceiling' });
  b.aabb(8.65, 0, -0.4, 9.9, CEILING, -0.25, M.paint, { layer: 'context' });
  b.aabb(11.25, -0.34, 2.0, 16, 9.5, 16.9, M.facade, { layer: 'context' });           // neighbouring wing east (seen from terrace)
  // ground
  const ground = new THREE.PlaneGeometry(400, 400); ground.rotateX(-Math.PI / 2);
  const gm = new THREE.MeshStandardMaterial({ color: 0x8c9a74, roughness: 1 });
  const g = new THREE.Mesh(ground, gm); g.position.y = Y; g.receiveShadow = true; b.root.add(g);
  const road = new THREE.PlaneGeometry(14, 400); road.rotateX(-Math.PI / 2);
  const r = new THREE.Mesh(road, new THREE.MeshStandardMaterial({ color: 0x6d6d6a, roughness: 0.95 })); r.position.set(-24, Y + 0.02, 0); b.root.add(r);
  // surrounding residential blocks (west & south views are the open ones in the video)
  const blocks = [
    [-60, -30, 18, 22, 36], [-62, 8, 20, 18, 30], [-58, 40, 16, 20, 42], [-30, 60, 24, 16, 27], [10, 64, 22, 16, 33],
    [40, 52, 18, 18, 24], [-40, -60, 26, 16, 21], [30, -50, 24, 18, 30], [55, 10, 16, 24, 39], [-95, -10, 30, 22, 48],
  ];
  let i = 0;
  for (const [x, z, w, d, h] of blocks) b.aabb(x - w / 2, Y, z - d / 2, x + w / 2, Y + h, z + d / 2, i++ % 2 ? M.facade : M.facade2, { cast: false });
  // trees along the street
  const crown = new THREE.IcosahedronGeometry(1, 1);
  const tm = new THREE.MeshStandardMaterial({ color: 0x4d6e35, roughness: 1, flatShading: true });
  const trunk = new THREE.MeshStandardMaterial({ color: 0x5a4632, roughness: 1 });
  for (let k = 0; k < 16; k++) {
    const x = -17 - (k % 2) * 13, z = -40 + k * 6.5, s = 2.2 + ((k * 37) % 10) / 8;
    b.cyl(0.18, 0.25, 3, trunk, x, Y + 1.5, z, { cast: false });
    b.add(crown.clone().scale(s, s * 1.15, s), tm, x, Y + 3 + s, z, { cast: false });
  }
  // sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(320, 32, 16), M.sky);
  sky.position.set(5, Y + 20, 8); sky.name = 'sky';
  b.root.add(sky);
}
