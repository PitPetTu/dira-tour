// ---------------------------------------------------------------------------
// Geometry toolkit: box-projected world UVs (meters), a static batcher that
// merges all static meshes per material (few draw calls = fast on phones),
// and collider registration for navigation.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _v = new THREE.Vector3(), _n = new THREE.Vector3();

// Box projection: UV = the two world axes perpendicular to the dominant normal.
export function projectUV(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    _v.fromBufferAttribute(p, i); _n.fromBufferAttribute(n, i);
    const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
    let u, v;
    if (ax >= ay && ax >= az) { u = _n.x > 0 ? -_v.z : _v.z; v = _v.y; }
    else if (ay >= az) { u = _v.x; v = _n.y > 0 ? -_v.z : _v.z; }
    else { u = _n.z > 0 ? _v.x : -_v.x; v = _v.y; }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

export class Builder {
  constructor(root) {
    this.root = root;
    this.statics = new Map();     // material -> [geometry]
    this.colliders = [];          // {x0,z0,x1,z1, door?}
    this.clickables = [];
    this.tmp = new THREE.Object3D();
  }

  // Add a geometry. If `parent` is given the mesh stays dynamic (doors etc.).
  add(geo, mat, x = 0, y = 0, z = 0, o = {}) {
    const t = this.tmp;
    t.position.set(x, y, z);
    t.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    t.scale.set(1, 1, 1);
    t.updateMatrix();
    if (o.parent || o.dynamic) {
      if (!o.keepUV) projectUV(geo);
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(t.position); m.rotation.copy(t.rotation);
      m.castShadow = o.cast !== false; m.receiveShadow = true;
      (o.parent || this.root).add(m);
      if (o.collide) this.collideMesh(m);
      return m;
    }
    const g = geo.clone();
    if (o.world) { g.applyMatrix4(t.matrix); projectUV(g); }
    else { if (!o.keepUV) projectUV(g); g.applyMatrix4(t.matrix); }
    const key = o.layer ? `${o.layer}` : 'main';
    if (!this.statics.has(mat)) this.statics.set(mat, new Map());
    const byLayer = this.statics.get(mat);
    if (!byLayer.has(key)) byLayer.set(key, { geos: [], cast: o.cast !== false });
    byLayer.get(key).geos.push(g);
    if (o.collide) {
      g.computeBoundingBox();
      const b = g.boundingBox;
      this.colliders.push({ x0: b.min.x, z0: b.min.z, x1: b.max.x, z1: b.max.z, y1: b.max.y });
    }
    return g;
  }

  box(w, h, d, mat, x, y, z, o = {}) {
    const geo = o.r ? new RoundedBoxGeometry(w, h, d, o.seg || 2, Math.min(o.r, w / 2, h / 2, d / 2) * 0.999) : new THREE.BoxGeometry(w, h, d);
    return this.add(geo, mat, x, y, z, o);
  }
  // box given by min/max corners (world aligned) — handy for architecture
  aabb(x0, y0, z0, x1, y1, z1, mat, o = {}) {
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) return null;
    return this.box(x1 - x0, y1 - y0, z1 - z0, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, { ...o, world: true });
  }
  cyl(rt, rb, h, mat, x, y, z, o = {}) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 24, 1, o.open || false), mat, x, y, z, o);
  }
  collider(x0, z0, x1, z1, extra = {}) {
    const c = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), ...extra };
    this.colliders.push(c);
    return c;
  }
  collideMesh(m) {
    const b = new THREE.Box3().setFromObject(m);
    this.colliders.push({ x0: b.min.x, z0: b.min.z, x1: b.max.x, z1: b.max.z });
  }

  // Merge all static geometry per material & layer. Returns {layer: [meshes]}
  finalize() {
    const layers = {};
    for (const [mat, byLayer] of this.statics) {
      for (const [layer, { geos, cast }] of byLayer) {
        const clean = geos.map((g) => {
          let q = g.index ? g.toNonIndexed() : g;
          for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) q.deleteAttribute(k);
          return q;
        });
        const merged = mergeGeometries(clean, false);
        merged.computeBoundingSphere();
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = cast && !mat.transparent;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        mesh.name = `static:${layer}`;
        (layers[layer] ||= new THREE.Group()).add(mesh);
      }
    }
    for (const g of Object.values(layers)) this.root.add(g);
    this.statics.clear();
    return layers;
  }
}
