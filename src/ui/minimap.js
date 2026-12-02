// Minimap / floor plan drawn from the same plan data as the 3D model.
import { ROOMS, WALLS, DOORS, roomAt } from '../scene/plan.js';

const FILL = { porcelain: '#efe6d7', porcelainWarm: '#ebe0cd', balconyTile: '#e3e1dc', encaustic: '#dde3e7', grass: '#d3e6c4' };
// drawn extent (meters) — trims empty margins of BOUNDS
import { BOUNDS } from '../scene/plan.js';
const EXT = { x0: BOUNDS.x0 + 0.2, z0: BOUNDS.z0 + 0.2, x1: BOUNDS.x1 - 0.2, z1: BOUNDS.z1 - 0.2 };

export class Minimap {
  constructor(canvas, { names, onPick }) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.names = names; this.onPick = onPick;
    this.big = false;
    this.last = '';
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      const [x, z] = this.toWorld(e.clientX - r.left, e.clientY - r.top);
      const room = roomAt(x, z);
      if (room) onPick(room, x, z);
    });
    new ResizeObserver(() => { this.last = ''; }).observe(canvas);
  }

  layout() {
    const dpr = Math.min(devicePixelRatio, 2);
    const w = this.c.clientWidth, h = this.c.clientHeight;
    if (this.c.width !== Math.round(w * dpr) || this.c.height !== Math.round(h * dpr)) { this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr); }
    const s = Math.min(w / (EXT.x1 - EXT.x0), h / (EXT.z1 - EXT.z0));
    this.s = s; this.dpr = dpr;
    this.ox = (w - (EXT.x1 - EXT.x0) * s) / 2; this.oz = (h - (EXT.z1 - EXT.z0) * s) / 2;
  }
  X(x) { return this.ox + (x - EXT.x0) * this.s; }
  Z(z) { return this.oz + (z - EXT.z0) * this.s; }
  toWorld(px, pz) { return [(px - this.ox) / this.s + EXT.x0, (pz - this.oz) / this.s + EXT.z0]; }

  draw(x, z, yaw, lang, doors) {
    const key = `${x.toFixed(2)},${z.toFixed(2)},${yaw.toFixed(2)},${lang},${this.big},${doors.map((d) => d.open ? 1 : 0).join('')},${this.c.clientWidth}`;
    if (key === this.last) return;
    this.last = key;
    this.layout();
    const g = this.g, s = this.s;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.c.width, this.c.height);
    const here = roomAt(x, z);
    for (const r of ROOMS) for (const [a, b, c, d] of r.rects) {
      g.fillStyle = FILL[r.floor];
      g.fillRect(this.X(a), this.Z(b), (c - a) * s, (d - b) * s);
      if (r.id === here) { g.fillStyle = 'rgba(185,133,63,.22)'; g.fillRect(this.X(a), this.Z(b), (c - a) * s, (d - b) * s); }
    }
    // walls (with openings)
    for (const w of WALLS) {
      const ops = (w.openings || []).slice().sort((p, q) => p.from - q.from);
      let cur = w.from;
      const segs = [];
      for (const o of ops) { segs.push([cur, o.from]); cur = o.to; }
      segs.push([cur, w.to]);
      g.fillStyle = w.h ? '#9a9a96' : '#2c2e31';
      for (const [p, q] of segs) {
        if (q <= p) continue;
        if (w.axis === 'x') g.fillRect(this.X(p), this.Z(w.at - w.t / 2), (q - p) * s, Math.max(1.5, w.t * s));
        else g.fillRect(this.X(w.at - w.t / 2), this.Z(p), Math.max(1.5, w.t * s), (q - p) * s);
      }
      g.fillStyle = '#7fb0d6';
      for (const o of ops) if (o.kind === 'window' || o.kind === 'glazing') {
        if (w.axis === 'x') g.fillRect(this.X(o.from), this.Z(w.at) - 1.2, (o.to - o.from) * s, 2.4);
        else g.fillRect(this.X(w.at) - 1.2, this.Z(o.from), 2.4, (o.to - o.from) * s);
      }
    }
    // doors (leaf lines)
    g.strokeStyle = '#a77a43'; g.lineWidth = 1.4;
    for (const d of doors) {
      const def = d.def;
      if (def.slide) continue;
      const len = def.to - def.from, hinge = def.hinge === 'from' ? def.from : def.to, dir = def.hinge === 'from' ? 1 : -1;
      const ang = d.t * Math.PI / 2 * 0.98;
      let hx, hz, ex, ez;
      if (def.wall === 'z') { hx = def.at; hz = hinge; ex = hx + def.swing * Math.sin(ang) * len; ez = hz + dir * Math.cos(ang) * len; }
      else { hx = hinge; hz = def.at; ex = hx + dir * Math.cos(ang) * len; ez = hz + def.swing * Math.sin(ang) * len; }
      g.beginPath(); g.moveTo(this.X(hx), this.Z(hz)); g.lineTo(this.X(ex), this.Z(ez)); g.stroke();
    }
    // labels in the big floor-plan view
    if (this.big) {
      g.textAlign = 'center'; g.font = `600 ${Math.max(10, s * 0.32)}px system-ui, sans-serif`;
      for (const r of ROOMS) {
        const [a, b, c, d] = r.rects[0];
        g.fillStyle = '#2c2e31';
        g.fillText((this.names(r.id) ?? r.id).split(' / ')[0].replace(/ \(.*\)/, ''), this.X((a + c) / 2), this.Z((b + d) / 2));
      }
    }
    // you are here: view cone + dot
    const px = this.X(x), pz = this.Z(z), L = Math.max(22, s * 2.2);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), half = 0.55;
    const grd = g.createRadialGradient(px, pz, 2, px, pz, L);
    grd.addColorStop(0, 'rgba(185,133,63,.55)'); grd.addColorStop(1, 'rgba(185,133,63,0)');
    g.fillStyle = grd; g.beginPath(); g.moveTo(px, pz);
    const a0 = Math.atan2(fz, fx);
    g.arc(px, pz, L, a0 - half, a0 + half); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(px, pz, 6, 0, 7); g.fill();
    g.fillStyle = '#b9853f'; g.beginPath(); g.arc(px, pz, 4.2, 0, 7); g.fill();
    void lang;
  }
}
