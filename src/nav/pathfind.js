// ---------------------------------------------------------------------------
// Grid path-finding (A*, 8-neighbour) over the walkable floor, with
// line-of-sight smoothing. Doors are treated as passable (the walker opens
// them automatically on the way).
// ---------------------------------------------------------------------------
import { BOUNDS, ROOMS, WALLS, DOORS } from '../scene/plan.js';

const CELL = 0.1;

export class NavGrid {
  constructor(colliders, radius = 0.2) {
    // walkable strips through every door / open passage (except the front door)
    this.thresholds = [];
    for (const w of WALLS) for (const o of w.openings || []) {
      if (!(o.kind === 'door' || o.kind === 'open') || o.id === 'entry') continue;
      if (w.axis === 'x') this.thresholds.push([o.from, w.at - w.t / 2 - 0.06, o.to, w.at + w.t / 2 + 0.06]);
      else this.thresholds.push([w.at - w.t / 2 - 0.06, o.from, w.at + w.t / 2 + 0.06, o.to]);
    }
    const sl = DOORS.find((d) => d.slide);
    this.thresholds.push([sl.at - 0.12, sl.from, sl.at + 0.12, sl.to]);
    this.thresholds.push([8.4, 2.2, 8.52, 4.0]);   // living ↔ kitchen opening
    this.x0 = BOUNDS.x0; this.z0 = BOUNDS.z0;
    this.w = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / CELL);
    this.h = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / CELL);
    this.colliders = colliders; this.radius = radius;
    this.rebuild();
  }

  rebuild() {
    const { w, h } = this;
    const g = new Uint8Array(w * h);    // 0 = blocked, 1 = walkable
    // walkable = inside a room rect (plus door thresholds)
    for (const r of ROOMS) for (const [a, b, c, d] of r.rects) this.fill(g, a, b, c, d, 1);
    for (const t of this.thresholds || []) this.fill(g, ...t, 1);
    const r = this.radius;
    // open door leaves stand perpendicular to the wall at the hinge: keep paths clear of them
    for (const d of DOORS) {
      if (d.slide || d.id === 'entry') continue;
      const len = d.to - d.from, h = d.hinge === 'from' ? d.from : d.to;
      if (d.wall === 'z') this.fill(g, Math.min(d.at, d.at + d.swing * len) - r, h - 0.03 - r, Math.max(d.at, d.at + d.swing * len) + r, h + 0.03 + r, 0);
      else this.fill(g, h - 0.03 - r, Math.min(d.at, d.at + d.swing * len) - r, h + 0.03 + r, Math.max(d.at, d.at + d.swing * len) + r, 0);
    }
    for (const col of this.colliders) {
      if (col.door) continue;
      this.fill(g, col.x0 - r, col.z0 - r, col.x1 + r, col.z1 + r, 0);
    }
    this.grid = g;
  }

  fill(g, x0, z0, x1, z1, v) {
    const i0 = Math.max(0, Math.floor((x0 - this.x0) / CELL)), i1 = Math.min(this.w - 1, Math.ceil((x1 - this.x0) / CELL) - 1);
    const j0 = Math.max(0, Math.floor((z0 - this.z0) / CELL)), j1 = Math.min(this.h - 1, Math.ceil((z1 - this.z0) / CELL) - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) g[j * this.w + i] = v;
  }

  cellOf(x, z) { return [Math.floor((x - this.x0) / CELL), Math.floor((z - this.z0) / CELL)]; }
  center(i, j) { return [this.x0 + (i + 0.5) * CELL, this.z0 + (j + 0.5) * CELL]; }
  ok(i, j) { return i >= 0 && j >= 0 && i < this.w && j < this.h && this.grid[j * this.w + i] === 1; }

  nearestFree(i, j, maxR = 12) {
    if (this.ok(i, j)) return [i, j];
    for (let r = 1; r <= maxR; r++)
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++)
        if ((Math.abs(di) === r || Math.abs(dj) === r) && this.ok(i + di, j + dj)) return [i + di, j + dj];
    return null;
  }

  // Bresenham-ish walkability test between two world points
  los(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (CELL * 0.5));
    for (let k = 0; k <= n; k++) {
      const t = k / Math.max(1, n);
      const [i, j] = this.cellOf(ax + (bx - ax) * t, az + (bz - az) * t);
      if (!this.ok(i, j)) return false;
    }
    return true;
  }

  find(ax, az, bx, bz) {
    const s = this.nearestFree(...this.cellOf(ax, az));
    const e = this.nearestFree(...this.cellOf(bx, bz));
    if (!s || !e) return null;
    const { w, h } = this, N = w * h;
    const gS = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const si = s[1] * w + s[0], ei = e[1] * w + e[0];
    gS[si] = 0;
    const heap = new MinHeap();
    const H = (i) => { const x = i % w, y = (i / w) | 0; const dx = Math.abs(x - e[0]), dy = Math.abs(y - e[1]); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    heap.push(si, H(si));
    const nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    while (heap.size) {
      const cur = heap.pop();
      if (cur === ei) break;
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % w, cy = (cur / w) | 0;
      for (const [dx, dy, c] of nb) {
        const nx = cx + dx, ny = cy + dy;
        if (!this.ok(nx, ny)) continue;
        if (dx && dy && (!this.ok(cx + dx, cy) || !this.ok(cx, cy + dy))) continue;
        const ni = ny * w + nx, ng = gS[cur] + c;
        if (ng < gS[ni]) { gS[ni] = ng; from[ni] = cur; heap.push(ni, ng + H(ni)); }
      }
    }
    if (from[ei] === -1 && ei !== si) return null;
    const cells = [];
    for (let c = ei; c !== -1; c = from[c]) cells.push(c);
    cells.reverse();
    const pts = cells.map((c) => this.center(c % w, (c / w) | 0));
    pts[0] = [ax, az];
    pts[pts.length - 1] = this.ok(...this.cellOf(bx, bz)) ? [bx, bz] : pts[pts.length - 1];
    // string pulling
    const out = [pts[0]];
    let k = 0;
    while (k < pts.length - 1) {
      let m = pts.length - 1;
      while (m > k + 1 && !this.los(pts[k][0], pts[k][1], pts[m][0], pts[m][1])) m--;
      out.push(pts[m]); k = m;
    }
    return out;
  }
}

class MinHeap {
  constructor() { this.a = []; this.p = []; }
  get size() { return this.a.length; }
  push(v, pr) {
    const a = this.a, p = this.p; a.push(v); p.push(pr);
    let i = a.length - 1;
    while (i > 0) { const q = (i - 1) >> 1; if (p[q] <= p[i]) break; [a[q], a[i]] = [a[i], a[q]]; [p[q], p[i]] = [p[i], p[q]]; i = q; }
  }
  pop() {
    const a = this.a, p = this.p, top = a[0], lv = a.pop(), lp = p.pop();
    if (a.length) {
      a[0] = lv; p[0] = lp; let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1; let m = i;
        if (l < a.length && p[l] < p[m]) m = l;
        if (r < a.length && p[r] < p[m]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; [p[m], p[i]] = [p[i], p[m]]; i = m;
      }
    }
    return top;
  }
}
