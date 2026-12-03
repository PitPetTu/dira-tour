// ---------------------------------------------------------------------------
// FLOOR PLAN — single source of truth for architecture, collision, minimap and
// the architectural drawing. Units: metres. +x = east, +z = south, +y = up.
// Origin: inner face of the living-room glazing (x = 0) / sofa wall (z = 0).
//
// v2 (2.12.2026): rebuilt from on-site measurements (codes like L1, K2 refer
// to public/measure.html) plus the new photos/videos. Values marked "est" are
// still estimates and are listed in public/measure.html for the next visit.
// ---------------------------------------------------------------------------

export const CEILING = 2.65;      // G1 measured
export const SOFFIT = 2.18;       // G2 measured (lowered ceiling near the living room)
export const SOFFIT_LOW = 2.065;  // note: 11.5 cm lower deeper in the hallway
export const EYE = 1.6;
export const EXT = 0.27;          // G3 measured exterior wall
export const INT = 0.13;          // G4 measured partition
export const MAMAD = 0.25;        // G5 measured safe-room wall

// Key lines (metres) derived from measurements --------------------------------
const L2 = 4.068;                 // living depth: sofa wall → TV wall (L2 406.8)
const XE = 5.89;                  // front-door wall (L1 589)
const ZD = 5.917;                 // back of the deeper dining part (L9+L10+L12+L13 = 591.7)
const XH0 = 2.63, XH1 = 3.582;    // hallway opening (L6 263, L7 95.2)
// L8 (257) reaches the FAR (east) side of the oven tower; the L-counter ends on the front-door wall line (XE)
const XTE = XH1 + 2.57;           // oven-tower east side (L6+L7+L8 = 615.2)
const XT = XTE - 0.67;            // oven-tower west side = kitchen south-west wall (K16 67)
const XS = XTE + 1.915;           // sink wall: K2 191.5 from the tower side (window K12 258 = XT..XS ✓, K6 160 + K4 63 = XE..XS ✓)
const ZKN = 3.497;                // kitchen north wall = end of plaster wall (25+77.2+247.5)
const ZKS = ZKN + 4.45;           // kitchen window wall (K1 445)
const ZB0 = L2 + INT;             // bedroom north face (TV-wall line)
const ZB1 = ZB0 + 2.78;           // bedroom depth R2 278
const XB0 = XH0 - INT - 3.78;     // bedroom width R1 378 (window wall → door wall)
const ZM0 = ZB1 + MAMAD, ZM1 = ZM0 + 2.75;      // mamad depth M2 275
const XM0 = XB0, XM1 = XM0 + 2.94;              // mamad: window wall continues the bedroom's (site note), width M1 294
const ZVN = ZM0 + 0.85;                          // entry nook in front of the mamad door (z ZM0..ZVN)
const ZN0 = ZVN + 0.12, ZN1 = ZN0 + 1.63;        // wardrobe niche 163 wide (site note)
const XN1 = XM1 + 0.53;                          // ... and 53 deep (site note)
const ZBA0 = ZD + INT, ZBA1 = ZBA0 + 2.38;      // bathroom depth (est T2 238)
const XBA0 = XH1 + INT, XBA1 = XT - INT;        // bathroom width (fits between hallway and kitchen)
const ZW0 = ZBA1 + INT, ZW1 = ZW0 + 1.98;       // guest WC depth (est W2 198)
const XW1 = XBA1;                               // guest WC width (est, same line as the bathroom)
const ZF = ZW1;                                 // terrace facade (inner face)
const ZT0 = ZF + EXT, ZT1 = ZT0 + 4.25;         // terrace depth (est P2 425)
const XTN = XW1 + INT;                          // terrace niche west side (east of the guest WC)
const XT0 = XB0, XT1 = XTN + 1.6;               // terrace: west parapet in line with the facade; east end after the niche (est)
const ZNS = ZT0 + 1.5, XNE = XT1 + 1.9;          // terrace niche on the east side, from ~1.5 m past the facade to the south wall (sketch, est)

export const P = { L2, XE, ZD, XH0, XH1, XT, XS, ZKN, ZKS, ZB0, ZB1, XB0, ZM0, ZM1, XM0, XM1, ZVN, ZN0, ZN1, XN1, ZBA0, ZBA1, XBA0, XBA1, ZW0, ZW1, XW1, ZF, ZT0, ZT1, XT0, XT1, XTN, ZNS, XNE };

// Rooms: interior rectangles [x0, z0, x1, z1]; est = dimensions not yet measured
export const ROOMS = [
  { id: 'living',  rects: [[0, 0, XE, L2], [XH0, L2, XE, ZD]], floor: 'porcelain', ceiling: true },
  { id: 'kitchen', rects: [[XE, ZKN, XS, ZD], [XT, ZD, XS, ZKS]], floor: 'porcelain', ceiling: true },
  { id: 'balcony', rects: [[-2.08, 0, -0.13, L2]], floor: 'balconyTile', ceiling: false, est: true },
  { id: 'hallway', rects: [[XH0, ZD, XH1, ZF], [XM1 + MAMAD, ZM0, XH0 - INT, ZVN]], floor: 'porcelain', ceiling: true, est: true },
  { id: 'bedroom', rects: [[XB0, ZB0, XH0 - INT, ZB1]], floor: 'porcelainWarm', ceiling: true },
  { id: 'mamad',   rects: [[XM0, ZM0, XM1, ZM1], [XM1, ZN0, XN1, ZN1]], floor: 'porcelainWarm', ceiling: true },
  { id: 'bathroom',rects: [[XBA0, ZBA0, XBA1, ZBA1]], floor: 'encaustic', ceiling: true, est: true },
  { id: 'wc',      rects: [[XBA0, ZW0, XW1, ZW1]], floor: 'encaustic', ceiling: true, est: true },
  { id: 'terrace', rects: [[XT0, ZT0, XT1, ZT1], [XT1, ZNS, XNE, ZT1]], floor: 'grass', ceiling: false, est: true },
];

// Walls: axis 'x' runs along x at z = at; axis 'z' runs along z at x = at.
// openings: y0 = sill, y1 = head; kind door | window | open | glazing; est = not measured yet
export const WALLS = [
  // ---- north facade (sofa wall + balcony end)
  { axis: 'x', at: -EXT / 2, from: -2.35, to: XE + EXT, t: EXT, ext: true },
  // ---- front-door wall (door L9/L10/L11, plaster wall L12) — stair landing beyond
  { axis: 'z', at: XE + EXT / 2, from: -EXT, to: ZKN, t: EXT, ext: true,
    openings: [{ from: 0.25, to: 1.022, y0: 0, y1: 2.0, kind: 'door', id: 'entry' }] },
  // ---- TV wall (living south) — continues west as the balcony end / bedroom north wall
  { axis: 'z', at: -0.065, from: 0, to: L2, t: INT,                               // glazing line (L3, 11 cm return)
    openings: [{ from: 0, to: 3.958, y0: 0, y1: 2.2, kind: 'glazing', id: 'balconyGlazing' }] },
  { axis: 'x', at: L2 + INT / 2, from: -2.35, to: XH0, t: INT },
  // ---- step wall behind the hutch = bedroom east wall = hallway west wall
  { axis: 'z', at: XH0 - INT / 2, from: L2, to: ZB1, t: INT,
    openings: [{ from: ZB0 + 1.87, to: ZB0 + 2.67, y0: 0, y1: 2.0, kind: 'door', id: 'bedroom', est: true }] },
  { axis: 'z', at: XH0 - INT / 2, from: ZB1, to: ZM1 + MAMAD, t: INT,                    // hallway wall: opening to the mamad entry nook
    openings: [{ from: ZM0, to: ZVN, y0: 0, y1: 2.05, kind: 'open', id: 'mamadNook', est: true }] },
  // ---- mamad east side: steel door, entry nook, wardrobe niche 163×53
  { axis: 'z', at: XM1 + MAMAD / 2, from: ZB1, to: ZN0, t: MAMAD,
    openings: [{ from: ZM0 + 0.025, to: ZVN - 0.025, y0: 0, y1: 2.05, kind: 'door', id: 'mamad', est: true }] },
  { axis: 'x', at: ZVN + 0.06, from: XM1, to: XH0 - INT, t: 0.12 },                         // nook / niche separation
  { axis: 'z', at: (XN1 + XH0 - INT) / 2, from: ZN0, to: ZM1 + MAMAD, t: XH0 - INT - XN1 }, // niche back
  { axis: 'z', at: XM1 + MAMAD / 2, from: ZN1, to: ZM1, t: MAMAD },                         // short return south of the niche
  { axis: 'x', at: (ZN1 + ZM1) / 2, from: XM1, to: XN1, t: ZM1 - ZN1 },
  { axis: 'z', at: XH0 - INT / 2, from: ZM1 + MAMAD, to: ZF, t: INT },
  // ---- back wall of the dining part (orange table) with the hallway opening
  { axis: 'x', at: ZD + INT / 2, from: XH0 - INT, to: XT, t: INT,
    openings: [{ from: XH0, to: XH1, y0: 0, y1: SOFFIT, kind: 'open' }] },
  // ---- hallway east wall (bathroom / WC doors)
  { axis: 'z', at: XH1 + INT / 2, from: ZD + INT, to: ZF, t: INT,
    openings: [
      { from: ZBA0 + 0.63, to: ZBA0 + 1.43, y0: 0, y1: 2.0, kind: 'door', id: 'bathroom', est: true },
      { from: ZW0 + 0.18, to: ZW0 + 0.88, y0: 0, y1: 2.0, kind: 'door', id: 'wc', est: true },
    ] },
  // ---- kitchen
  { axis: 'x', at: ZKN - EXT / 2, from: XE, to: XS + EXT, t: EXT, ext: true },        // north
  { axis: 'z', at: XS + EXT / 2, from: ZKN - EXT, to: ZKS + EXT, t: EXT, ext: true }, // sink wall
  { axis: 'x', at: ZKS + EXT / 2, from: XT - INT, to: XS + EXT, t: EXT, ext: true,    // window wall (K12-K15)
    openings: [{ from: XT, to: XS, y0: 1.105, y1: 2.155, kind: 'window', id: 'kitchenWin' }] },
  { axis: 'z', at: XT - INT / 2, from: ZD, to: ZKS + EXT, t: INT },                   // tower/fridge wall = bath east wall
  // ---- bathroom / WC
  { axis: 'x', at: ZBA1 + INT / 2, from: XH1, to: XT, t: INT },
  { axis: 'z', at: XW1 + INT / 2, from: ZBA1, to: ZF, t: INT },
  // ---- bedroom (window R3–R6 still estimated)
  { axis: 'z', at: XB0 - EXT / 2, from: L2, to: ZB1 + MAMAD, t: EXT, ext: true,
    openings: [{ from: ZB0 + 0.83, to: ZB0 + 2.63, y0: 0.45, y1: 2.25, kind: 'window', id: 'bedWin', est: true }] },
  { axis: 'x', at: ZB1 + MAMAD / 2, from: XB0 - EXT, to: XH0, t: MAMAD },          // bedroom / mamad
  // ---- mamad (window M3–M6 still estimated)
  { axis: 'z', at: XM0 - MAMAD / 2, from: ZB1 + MAMAD, to: ZM1 + MAMAD, t: MAMAD, ext: true,
    openings: [{ from: ZM0 + 0.9, to: ZM0 + 1.8, y0: 1.0, y1: 2.0, kind: 'window', id: 'mamadWin', est: true }] },
  { axis: 'x', at: ZM1 + MAMAD / 2, from: XM0 - MAMAD, to: XH0, t: MAMAD },
  // ---- terrace facade (door + WC window) and terrace walls (all estimated)
  { axis: 'x', at: ZF + EXT / 2, from: XT0 - EXT, to: XT1 + EXT, t: EXT, ext: true,
    openings: [
      { from: XH0 + 0.05, to: XH1 - 0.05, y0: 0, y1: 2.05, kind: 'door', id: 'terrace', est: true },
      { from: XBA0 + 0.55, to: XBA0 + 1.15, y0: 1.3, y1: 1.95, kind: 'window', id: 'wcWin', est: true },
    ] },
  { axis: 'z', at: XT0 - EXT / 2, from: ZF, to: ZT1 + EXT, t: EXT, ext: true, h: 1.1 },   // parapet with the view
  { axis: 'x', at: ZT1 + EXT / 2, from: XT0 - EXT, to: XNE + EXT, t: EXT, ext: true, h: 2.0 },
  { axis: 'z', at: XT1 + EXT / 2, from: ZF, to: ZNS, t: EXT, ext: true, h: 2.4 },
  // ---- terrace niche on the east side (from the site sketch; size estimated)
  { axis: 'x', at: ZNS - EXT / 2, from: XT1, to: XNE + EXT, t: EXT, ext: true, h: 1.1 },
  { axis: 'z', at: XNE + EXT / 2, from: ZNS - EXT, to: ZT1 + EXT, t: EXT, ext: true, h: 1.1 },
  // ---- balcony (estimated)
  { axis: 'z', at: -2.08 - EXT / 2, from: -EXT, to: L2 + INT, t: EXT, ext: true, h: 1.0 },
];

// Doors: hinge 'from' | 'to' end of the opening, swing sign along the wall normal
export const DOORS = [
  { id: 'entry',    wall: 'z', at: XE + EXT / 2, from: 0.25, to: 1.022, h: 2.0, hinge: 'from', swing: -1, style: 'entryWhite', t: 0.06 },
  { id: 'bedroom',  wall: 'z', at: XH0 - INT / 2, from: ZB0 + 1.87, to: ZB0 + 2.67, h: 2.0, hinge: 'to', swing: -1, style: 'oak' },
  { id: 'mamad',    wall: 'z', at: XM1 + MAMAD / 2, from: ZM0 + 0.025, to: ZVN - 0.025, h: 2.05, hinge: 'from', swing: -1, style: 'steel', t: 0.07 },
  { id: 'bathroom', wall: 'z', at: XH1 + INT / 2, from: ZBA0 + 0.63, to: ZBA0 + 1.43, h: 2.0, hinge: 'from', swing: +1, style: 'oak' },
  { id: 'wc',       wall: 'z', at: XH1 + INT / 2, from: ZW0 + 0.18, to: ZW0 + 0.88, h: 2.0, hinge: 'from', swing: +1, style: 'frosted' },
  { id: 'terrace',  wall: 'x', at: ZF + EXT / 2, from: XH0 + 0.05, to: XH1 - 0.05, h: 2.05, hinge: 'to', swing: +1, style: 'white' },
  // glazing: 3 sliding panels (L5: 255 cm clear when open) — two panels slide behind the first
  { id: 'balcony',  wall: 'z', at: -0.065, from: 2.639, to: 3.958, h: 2.2, slide: -2.62, style: 'slider' },
  { id: 'balcony2', wall: 'z', at: -0.065, from: 1.319, to: 2.639, h: 2.2, slide: -1.30, style: 'slider', track: 1 },
];

// Lowered ceilings [x0, z0, x1, z1, height]
export const SOFFITS = [
  [0, L2 - 0.51, XH0, L2, SOFFIT],              // along the TV wall (L14 51 cm)
  [XH0, ZD - 0.75, XT, ZD, SOFFIT],             // hallway entrance / orange-table wall, ends at the oven tower (est depth)
  [XH0, ZD, XH1, ZBA0 + 0.5, SOFFIT],           // first part of the hallway
  [XH0, ZBA0 + 0.5, XH1, ZF, SOFFIT_LOW],       // rest of the hallway (11.5 cm lower)
  [XT, ZKS - 0.35, XS, ZKS, SOFFIT],            // window niche in the kitchen (est)
];

export const BOUNDS = { x0: -2.7, z0: -0.6, x1: 9.3, z1: ZT1 + 0.6 };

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
