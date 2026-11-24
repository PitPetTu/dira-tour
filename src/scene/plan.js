// ---------------------------------------------------------------------------
// FLOOR PLAN — single source of truth for architecture, collision, minimap.
// Units: meters. Axes: +x = east, +z = south, +y = up. Floor at y = 0.
// Derived from the walkthrough video (see docs/FLOORPLAN.md).
// Interior faces are listed for rooms; walls are axis-aligned boxes.
// ---------------------------------------------------------------------------

export const CEILING = 2.6;       // typical Israeli apartment ceiling
export const SOFFIT = 2.36;       // gypsum bulkhead (AC ducts) height
export const EYE = 1.6;           // visitor eye height
export const EXT = 0.25;          // exterior wall thickness
export const INT = 0.12;          // interior partition thickness
export const MAMAD = 0.3;         // reinforced safe-room wall thickness

// Rooms: interior rectangles [x0, z0, x1, z1]. A room may have several rects.
// `floor` / `ceiling` select materials; ids must match public/tour.json.
export const ROOMS = [
  { id: 'living',  rects: [[0, 0, 8.4, 4.8]],            floor: 'porcelain', ceiling: true },
  { id: 'kitchen', rects: [[8.52, 2.2, 11.0, 5.6]],      floor: 'porcelain', ceiling: true },
  { id: 'balcony', rects: [[-2.2, 0, -0.12, 4.8]],       floor: 'balconyTile', ceiling: false },
  { id: 'hallway', rects: [[4.8, 4.92, 5.9, 12.0]],      floor: 'porcelain', ceiling: true },
  { id: 'bedroom', rects: [[1.2, 4.92, 4.68, 8.4]],      floor: 'porcelainWarm', ceiling: true },
  { id: 'mamad',   rects: [[1.25, 8.7, 4.5, 11.4]],      floor: 'porcelainWarm', ceiling: true },
  { id: 'bathroom',rects: [[6.02, 4.92, 8.4, 7.3]],      floor: 'encaustic', ceiling: true },
  { id: 'wc',      rects: [[6.02, 7.42, 7.8, 9.4]],      floor: 'encaustic', ceiling: true },
  { id: 'terrace', rects: [[1.2, 12.25, 8.4, 16.5]],     floor: 'grass', ceiling: false },
];

// Openings in a wall run, measured along the run axis.
//   y0 = sill height, y1 = head height. kind: door | window | open | glazing
// Walls: axis 'x' runs along x at z = `at`; axis 'z' runs along z at x = `at`.
export const WALLS = [
  // ---- great room (living + dining) ----
  { axis: 'x', at: -EXT / 2, from: -2.45, to: 8.65, t: EXT, ext: true },                       // north facade
  { axis: 'z', at: 8.4 + EXT / 2, from: -EXT, to: 2.2, t: EXT, ext: true,                   // east (entry + accent wall)
    openings: [{ from: 0.15, to: 1.05, y0: 0, y1: 2.1, kind: 'door', id: 'entry' }] },
  { axis: 'x', at: 4.8 + INT / 2, from: -0.12, to: 8.4, t: INT,                             // south wall of great room
    openings: [{ from: 4.8, to: 5.9, y0: 0, y1: SOFFIT, kind: 'open' }] },
  // balcony glazing line (frames/glass handled by the glazing builder)
  { axis: 'z', at: -0.06, from: -0.0, to: 4.8, t: INT,
    openings: [{ from: 0.05, to: 4.75, y0: 0, y1: 2.3, kind: 'glazing', id: 'balconyGlazing' }] },

  // ---- balcony (enclosed "sukkah" balcony) ----
  { axis: 'x', at: 4.8 + EXT / 2, from: -2.45, to: -0.0, t: EXT, ext: true },               // south end wall
  { axis: 'z', at: -2.2 - EXT / 2, from: -EXT, to: 4.8 + EXT, t: EXT, ext: true, h: 1.0 },  // parapet

  // ---- kitchen ----
  { axis: 'x', at: 2.2 - EXT / 2, from: 8.4, to: 11.25, t: EXT, ext: true },                // north
  { axis: 'z', at: 11.0 + EXT / 2, from: 1.95, to: 5.85, t: EXT, ext: true },               // east
  { axis: 'x', at: 5.6 + EXT / 2, from: 8.4, to: 11.25, t: EXT, ext: true,                  // south (window)
    openings: [{ from: 9.35, to: 10.85, y0: 1.08, y1: 2.15, kind: 'window', id: 'kitchenWin' }] },
  { axis: 'z', at: 8.46, from: 4.0, to: 7.42, t: INT },                                      // kitchen west / bath east

  // ---- hallway ----
  { axis: 'z', at: 4.74, from: 4.92, to: 8.4, t: INT,                                        // west (bedroom)
    openings: [{ from: 5.15, to: 5.95, y0: 0, y1: 2.1, kind: 'door', id: 'bedroom' }] },
  { axis: 'z', at: 4.65, from: 8.4, to: 11.7, t: MAMAD,                                      // west (safe room)
    openings: [{ from: 8.85, to: 9.65, y0: 0, y1: 2.05, kind: 'door', id: 'mamad' }] },
  { axis: 'z', at: 4.74, from: 11.7, to: 12.0, t: INT },
  { axis: 'z', at: 5.96, from: 4.92, to: 12.0, t: INT,                                       // east side
    openings: [
      { from: 5.55, to: 6.35, y0: 0, y1: 2.1, kind: 'door', id: 'bathroom' },
      { from: 7.6, to: 8.3, y0: 0, y1: 2.1, kind: 'door', id: 'wc' },
    ] },
  { axis: 'x', at: 12.0 + EXT / 2, from: 0.95, to: 8.65, t: EXT, ext: true,                  // terrace facade
    openings: [{ from: 4.85, to: 5.85, y0: 0, y1: 2.2, kind: 'door', id: 'terrace' }] },

  // ---- bedroom ----
  { axis: 'z', at: 1.2 - EXT / 2, from: 4.8, to: 8.4, t: EXT, ext: true,                    // west (window)
    openings: [{ from: 5.75, to: 7.55, y0: 0.45, y1: 2.25, kind: 'window', id: 'bedWin' }] },
  { axis: 'x', at: 8.55, from: 0.95, to: 4.8, t: MAMAD },                                     // bedroom / mamad

  // ---- mamad (safe room) ----
  { axis: 'z', at: 1.1, from: 8.4, to: 11.7, t: MAMAD, ext: true,                            // west (small window)
    openings: [{ from: 9.6, to: 10.5, y0: 1.0, y1: 2.0, kind: 'window', id: 'mamadWin' }] },
  { axis: 'x', at: 11.55, from: 0.95, to: 4.8, t: MAMAD },                                    // south

  // ---- main bathroom / guest wc ----
  { axis: 'x', at: 7.36, from: 5.9, to: 8.52, t: INT },                                       // bath south / wc north
  { axis: 'x', at: 9.46, from: 5.9, to: 7.92, t: INT },                                       // wc south
  { axis: 'z', at: 7.86, from: 7.3, to: 9.52, t: INT },                                       // wc east

  // ---- terrace (open-air, pergola) ----
  { axis: 'z', at: 1.2 - EXT / 2, from: 12.0, to: 16.75, t: EXT, ext: true, h: 1.1 },        // west parapet (view)
  { axis: 'x', at: 16.5 + EXT / 2, from: 0.95, to: 8.65, t: EXT, ext: true, h: 2.0 },        // south wall
  { axis: 'z', at: 8.4 + EXT / 2, from: 12.0, to: 16.75, t: EXT, ext: true, h: 2.4 },       // east (neighbour) wall
];

// Doors: hinge side ('from' | 'to' end of the opening), swing sign along the
// wall normal (+1 = toward +x/+z), style for the leaf.
export const DOORS = [
  { id: 'entry',    wall: 'z', at: 8.4 + EXT / 2, from: 0.15, to: 1.05, h: 2.1, hinge: 'from', swing: -1, style: 'entry',  t: 0.06 },
  { id: 'bedroom',  wall: 'z', at: 4.74, from: 5.15, to: 5.95, h: 2.1, hinge: 'from', swing: -1, style: 'oak' },
  { id: 'bathroom', wall: 'z', at: 5.96, from: 5.55, to: 6.35, h: 2.1, hinge: 'from', swing: +1, style: 'oak' },
  { id: 'mamad',    wall: 'z', at: 4.65, from: 8.85, to: 9.65, h: 2.05, hinge: 'from', swing: -1, style: 'steel', t: 0.07 },
  { id: 'wc',       wall: 'z', at: 5.96, from: 7.6, to: 8.3, h: 2.1, hinge: 'from', swing: +1, style: 'frosted' },
  { id: 'terrace',  wall: 'x', at: 12.0 + EXT / 2, from: 4.85, to: 5.85, h: 2.2, hinge: 'to', swing: +1, style: 'aluGlass' },
  // sliding glass door to the balcony (slides north behind the fixed pane)
  { id: 'balcony',  wall: 'z', at: -0.06, from: 3.55, to: 4.72, h: 2.3, slide: -1.12, style: 'slider' },
];

// Gypsum bulkheads (soffits) seen in the video with AC grilles: [x0,z0,x1,z1]
export const SOFFITS = [
  [3.2, 3.95, 8.4, 4.8],      // along the TV / hallway wall
  [7.55, 2.2, 8.4, 4.8],      // framing the kitchen opening
  [4.8, 4.92, 5.9, 6.3],      // hallway entrance
  [8.52, 2.2, 11.0, 2.75],    // kitchen, over the counter return
];

// Overall bounds (used by the path-finding grid and the minimap)
export const BOUNDS = { x0: -2.6, z0: -0.6, x1: 11.6, z1: 17.0 };

export function roomAt(x, z) {
  for (const r of ROOMS) for (const [a, b, c, d] of r.rects)
    if (x >= a - 0.05 && x <= c + 0.05 && z >= b - 0.05 && z <= d + 0.05) return r.id;
  return null;
}

export function roomArea(id) {
  const r = ROOMS.find((q) => q.id === id);
  return r ? r.rects.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b), 0) : 0;
}

export function roomCenter(id) {
  const r = ROOMS.find((q) => q.id === id);
  let sx = 0, sz = 0, sa = 0;
  for (const [a, b, c, d] of r.rects) { const ar = (c - a) * (d - b); sx += (a + c) / 2 * ar; sz += (b + d) / 2 * ar; sa += ar; }
  return { x: sx / sa, z: sz / sa };
}
