// ---------------------------------------------------------------------------
// NAVIGATOR — first-person movement at eye height 1.6 m, no jumping.
//  Easy mode (default): tap/click the floor or a door; drag to look around.
//  Free-walk mode: WASD / arrows + mouse look (desktop) or joystick (touch).
// Collision: circle (r = 0.2 m) against wall/furniture/door AABBs.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { EYE } from '../scene/plan.js';

const R = 0.2;
const WALK = 1.35, RUN = 2.3, TURN = 1.9;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Navigator {
  constructor({ camera, dom, colliders, doors, grid, pick, isTouch, toggleDoor }) {
    Object.assign(this, { camera, dom, colliders, doors, grid, pick, isTouch, toggleDoor });
    this.x = 0; this.z = 0; this.yaw = 0; this.pitch = 0;
    this.fov = 70; this.fovTarget = 70;
    this.mode = 'easy';
    this.enabled = true;
    this.path = null;
    this.keys = new Set();
    this.joy = { x: 0, y: 0 };
    this.vel = { yaw: 0, pitch: 0 };
    this.listeners = {};
    this.pushTime = 0;
    camera.rotation.order = 'YXZ';
    this.bind();
  }

  on(ev, fn) { (this.listeners[ev] ||= []).push(fn); }
  emit(ev, ...a) { for (const f of this.listeners[ev] || []) f(...a); }

  setPose(x, z, yaw = this.yaw, pitch = this.pitch) {
    this.x = x; this.z = z; this.yaw = yaw; this.pitch = pitch; this.path = null;
    this.vel.yaw = this.vel.pitch = 0;
    this.apply();
  }

  setMode(mode) {
    this.mode = mode;
    this.path = null;
    if (mode !== 'free' && document.pointerLockElement) document.exitPointerLock();
    this.emit('mode', mode);
  }

  // ---------------------------------------------------------------- input
  bind() {
    const el = this.dom;
    let down = null, pinch = null;
    const pointers = new Map();
    el.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      try { el.setPointerCapture(e.pointerId); } catch { /* synthetic / already released */ }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), fov: this.fovTarget };
        down = null; return;
      }
      down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: 0, type: e.pointerType, last: performance.now() };
      this.dragging = true;
      this.vel.yaw = this.vel.pitch = 0;
      this.emit('interact');
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.enabled) return;
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.fovTarget = clamp(pinch.fov * (pinch.d / d), 35, 80);
        return;
      }
      if (document.pointerLockElement === el) {
        this.yaw -= e.movementX * 0.0024; this.pitch = clamp(this.pitch - e.movementY * 0.0024, -1.25, 1.25);
        return;
      }
      if (!down) { this.emit('hover', e); return; }
      const dx = e.clientX - down.lx, dy = e.clientY - down.ly;
      down.lx = e.clientX; down.ly = e.clientY;
      down.moved += Math.abs(dx) + Math.abs(dy);
      if (down.moved < 4) return;
      // "grab the world" drag, scaled to the field of view so it feels 1:1
      const k = (this.camera.fov * Math.PI / 180) / el.clientHeight;
      this.yaw += dx * k; this.pitch = clamp(this.pitch + dy * k, -1.25, 1.25);
      const now = performance.now(), ddt = Math.max(8, now - down.last) / 1000; down.last = now;
      this.vel.yaw = dx * k / ddt * 0.5; this.vel.pitch = dy * k / ddt * 0.5;
      if (this.path && down.moved > 20) this.path = null;
    });
    const up = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (!down) return;
      const click = down.moved < 8 && performance.now() - down.t < 450;
      // keep a little inertia after a flick, none after a slow drag / pause
      if (click || performance.now() - down.last > 70 || Math.hypot(this.vel.yaw, this.vel.pitch) < 0.3) this.vel.yaw = this.vel.pitch = 0;
      this.vel.yaw = clamp(this.vel.yaw, -4, 4); this.vel.pitch = clamp(this.vel.pitch, -3, 3);
      down = null; this.dragging = false;
      if (click) this.handleClick(e);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { if (!this.enabled) return; e.preventDefault(); this.fovTarget = clamp(this.fovTarget + Math.sign(e.deltaY) * 4, 35, 80); }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());

    addEventListener('keydown', (e) => {
      if (!this.enabled || e.target.closest?.('input,textarea')) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        this.keys.add(k); this.path = null;
        if (k.startsWith('arrow')) e.preventDefault();
        this.emit('interact');
      }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());
  }

  handleClick(e) {
    const hit = this.pick(e.clientX, e.clientY);
    if (!hit) {
      if (this.mode === 'free' && !this.isTouch && !document.pointerLockElement) this.dom.requestPointerLock?.();
      return;
    }
    if (hit.type === 'door') { this.toggleDoor(hit.door); return; }
    if (hit.type === 'floor' && this.mode === 'easy') this.walkTo(hit.x, hit.z);
    else if (this.mode === 'free' && !this.isTouch && !document.pointerLockElement) this.dom.requestPointerLock?.();
  }

  // center-of-screen interaction while pointer-locked
  clickCenter() {
    const r = this.dom.getBoundingClientRect();
    const hit = this.pick(r.left + r.width / 2, r.top + r.height / 2);
    if (hit?.type === 'door') this.toggleDoor(hit.door);
  }

  // ---------------------------------------------------------------- path following
  walkTo(x, z, opts = {}) {
    const pts = this.grid.find(this.x, this.z, x, z);
    if (!pts || pts.length < 2) { if (opts.yaw !== undefined) this.path = { pts: [[this.x, this.z]], i: 1, ...opts }; return false; }
    this.path = { pts, i: 1, v: 0, ...opts };
    this.emit('walk', x, z);
    return true;
  }

  stop() { this.path = null; }

  // ---------------------------------------------------------------- update
  update(dt) {
    dt = Math.min(dt, 0.05);
    let mx = 0, mz = 0;           // desired displacement this frame
    const k = this.keys;
    // turning keys
    let turn = 0;
    if (k.has('arrowleft') || k.has('q')) turn += 1;
    if (k.has('arrowright') || k.has('e')) turn -= 1;
    this.yaw += turn * TURN * dt;
    // walking keys / joystick (camera-relative)
    let f = 0, s = 0;
    if (k.has('w') || k.has('arrowup')) f += 1;
    if (k.has('s') || k.has('arrowdown')) f -= 1;
    if (k.has('d')) s += 1;
    if (k.has('a')) s -= 1;
    f += -this.joy.y; s += this.joy.x;
    const mag = Math.hypot(f, s);
    if (mag > 0.05) {
      const sp = (k.has('shift') ? RUN : WALK) * Math.min(1, mag) / Math.max(1, mag);
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      // forward = (-sin yaw, -cos yaw), right = (cos yaw, -sin yaw)
      mx += (-sy * f + cy * s) * sp * dt;
      mz += (-cy * f - sy * s) * sp * dt;
      this.path = null;
    }

    // path following (easy mode clicks, room jumps, guided tour)
    const p = this.path;
    if (p) {
      if (p.i < p.pts.length) {
        const [tx, tz] = p.pts[p.i];
        const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
        let remaining = d;
        for (let j = p.i; j < p.pts.length - 1; j++) remaining += Math.hypot(p.pts[j + 1][0] - p.pts[j][0], p.pts[j + 1][1] - p.pts[j][1]);
        const vmax = p.speed ?? 1.5;
        p.v = Math.min(vmax, p.v + dt * 2.2, Math.max(0.25, remaining * 1.8));
        const step = Math.min(d, p.v * dt);
        if (d > 1e-4) { mx += dx / d * step; mz += dz / d * step; }
        if (d < 0.06) p.i++;
        // look where we are going on multi-segment paths (turning corners)
        if ((p.faceTravel || p.pts.length > 2) && d > 0.3) {
          const want = Math.atan2(-dx, -dz);
          this.yaw += wrap(want - this.yaw) * Math.min(1, dt * 2.6);
        }
        this.autoOpenDoors(p);
      } else {
        // arrived: settle into the requested view direction
        if (p.yaw !== undefined) {
          const dyaw = wrap(p.yaw - this.yaw), dp = (p.pitch ?? this.pitch) - this.pitch;
          this.yaw += dyaw * Math.min(1, dt * 3); this.pitch += dp * Math.min(1, dt * 3);
          if (Math.abs(dyaw) < 0.01 && Math.abs(dp) < 0.01) this.finishPath();
        } else this.finishPath();
      }
    }

    if (mx || mz) this.move(mx, mz, dt);

    // drag inertia
    if (!this.dragging && Math.abs(this.vel.yaw) + Math.abs(this.vel.pitch) > 1e-3) {
      this.yaw += this.vel.yaw * dt; this.pitch = clamp(this.pitch + this.vel.pitch * dt, -1.25, 1.25);
      const damp = Math.exp(-dt * 7); this.vel.yaw *= damp; this.vel.pitch *= damp;
    }
    this.fov += (this.fovTarget - this.fov) * Math.min(1, dt * 8);
    this.apply();
  }

  finishPath() { const p = this.path; this.path = null; p?.onArrive?.(); this.emit('arrive'); }

  autoOpenDoors(p) {
    for (const door of this.doors) {
      if (door.open) continue;
      const d = door.def;
      const cx = d.wall === 'z' ? d.at : (d.from + d.to) / 2, cz = d.wall === 'z' ? (d.from + d.to) / 2 : d.at;
      if (Math.hypot(cx - this.x, cz - this.z) > 1.6) continue;
      // does the remaining path pass through this door?
      for (let j = p.i - 1; j < p.pts.length - 1; j++) {
        const a = j < p.i ? [this.x, this.z] : p.pts[j], b = p.pts[j + 1];
        if (segDist(cx, cz, a[0], a[1], b[0], b[1]) < 0.45) { this.toggleDoor(door, true); break; }
      }
    }
  }

  move(mx, mz, dt) {
    const n = Math.ceil(Math.hypot(mx, mz) / 0.08) || 1;
    const before = [this.x, this.z];
    for (let i = 0; i < n; i++) { this.x += mx / n; this.z += mz / n; this.resolve(); }
    // free walking into a closed door for a moment opens it (friendly for non-gamers)
    const moved = Math.hypot(this.x - before[0], this.z - before[1]);
    if (!this.path && moved < Math.hypot(mx, mz) * 0.3) {
      this.pushTime += dt;
      if (this.pushTime > 0.35) {
        this.pushTime = 0;
        const fx = this.x + mx / Math.hypot(mx, mz) * 0.4, fz = this.z + mz / Math.hypot(mx, mz) * 0.4;
        for (const door of this.doors) {
          const c = door.collider;
          if (!door.open && fx > c.x0 - 0.1 && fx < c.x1 + 0.1 && fz > c.z0 - 0.1 && fz < c.z1 + 0.1) this.toggleDoor(door, true);
        }
      }
    } else this.pushTime = 0;
  }

  resolve() {
    for (let it = 0; it < 3; it++) {
      let any = false;
      for (const c of this.colliders) {
        const qx = clamp(this.x, c.x0, c.x1), qz = clamp(this.z, c.z0, c.z1);
        let dx = this.x - qx, dz = this.z - qz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= R * R) continue;
        any = true;
        if (d2 > 1e-10) {
          const d = Math.sqrt(d2), push = (R - d) / d;
          this.x += dx * push; this.z += dz * push;
        } else {
          // center inside the box: exit along the shallowest side
          const opts = [[c.x0 - R - this.x, 0], [c.x1 + R - this.x, 0], [0, c.z0 - R - this.z], [0, c.z1 + R - this.z]];
          opts.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
          this.x += opts[0][0]; this.z += opts[0][1];
        }
      }
      if (!any) break;
    }
  }

  apply() {
    const c = this.camera;
    c.position.set(this.x, EYE, this.z);
    c.rotation.set(this.pitch, this.yaw, 0);
    if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); }
  }

  get moving() { return !!this.path || this.keys.size > 0 || Math.hypot(this.joy.x, this.joy.y) > 0.05; }
}

function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz;
  const t = l2 ? clamp(((px - ax) * vx + (pz - az) * vz) / l2, 0, 1) : 0;
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

// Virtual joystick for touch free-walk mode
export class Joystick {
  constructor(el, nav) {
    const knob = el.querySelector('.knob');
    let id = null, cx = 0, cy = 0;
    const R = 46;
    const set = (x, y) => {
      const d = Math.hypot(x, y), k = d > R ? R / d : 1;
      knob.style.transform = `translate(${x * k}px, ${y * k}px)`;
      nav.joy.x = (x * k) / R; nav.joy.y = (y * k) / R;
    };
    el.addEventListener('pointerdown', (e) => {
      id = e.pointerId; try { el.setPointerCapture(id); } catch { /* ignore */ }
      const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      set(e.clientX - cx, e.clientY - cy); nav.emit('interact'); e.stopPropagation();
    });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e.clientX - cx, e.clientY - cy); });
    const end = (e) => { if (e.pointerId !== id) return; id = null; set(0, 0); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
}

export { THREE };
