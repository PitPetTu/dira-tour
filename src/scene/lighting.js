// ---------------------------------------------------------------------------
// LIGHTING — afternoon daylight.
//  • Sun: one directional light whose shadow map is rendered ONCE (static,
//    "baked" at load) and refreshed only when a door moves → zero per-frame
//    shadow cost.
//  • Window daylight: RectAreaLights sized to each real opening (sky light).
//  • Interior: warm fills where fixtures are switched on (real-estate look).
//  • Image-based lighting (PMREM RoomEnvironment) for soft reflections on the
//    polished floor, glass, steel and worktops.
// Quality tiers trim the light list / shadow resolution on weaker devices.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

// [x, y, z, width, height, lookAt[x,y,z], intensity, minTier]
const WINDOW_LIGHTS = [
  [0.2, 1.2, 2.4, 4.6, 2.2, [6, 1.0, 2.4], 5.5, 1],         // balcony glazing → living room
  [10.1, 1.6, 5.45, 1.5, 1.05, [10.1, 1.2, 2.5], 6.0, 2],    // kitchen window
  [1.45, 1.35, 6.65, 1.8, 1.8, [4.5, 1.0, 6.65], 4.5, 2],     // bedroom window
  [1.45, 1.5, 10.05, 0.9, 1.0, [4.0, 1.0, 10.05], 4.0, 3],   // mamad window
  [5.35, 1.15, 11.85, 1.0, 2.1, [5.35, 1.0, 6.0], 5.0, 2],   // terrace door → hallway
  [7.68, 1.67, 5.0, 0.47, 0.95, [7.68, 1.2, 7.0], 2.5, 3],   // bathroom light-well window
  [-1.1, 2.3, 2.4, 1.8, 4.6, [-1.1, 0, 2.4], 3.0, 2],        // balcony: daylight through the awning
];
// warm interior fills [x,y,z, intensity(cd), distance, minTier]
const FILLS = [
  [2.4, 2.35, 2.2, 7, 8, 2], [5.9, 2.35, 2.0, 6, 8, 3], [7.8, 1.75, 1.6, 4, 4.5, 2],
  [9.75, 2.35, 4.0, 6, 5.5, 2], [5.35, 2.35, 8.0, 4, 6, 3], [2.95, 2.35, 6.65, 5, 5.5, 3],
  [2.85, 2.35, 10.0, 4, 5, 3], [7.2, 2.3, 6.1, 4, 4, 3], [6.9, 2.3, 8.4, 3, 3.5, 3],
];

export function setupLighting(scene, renderer, PMREM = THREE.PMREMGenerator) {
  RectAreaLightUniformsLib.init();
  const pmrem = new PMREM(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.34;

  const hemi = new THREE.HemisphereLight(0xe8f0ff, 0xc9b79c, 0.4);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe6c4, 3.6);
  sun.position.set(-27, 14, 15);
  sun.target.position.set(4.5, 0, 8.5);
  sun.castShadow = true;
  const sc = sun.shadow.camera;
  sc.left = -13; sc.right = 13; sc.top = 13; sc.bottom = -13; sc.near = 5; sc.far = 70;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const windows = WINDOW_LIGHTS.map(([x, y, z, w, h, look, I, minTier]) => {
    const l = new THREE.RectAreaLight(0xf3f7ff, I, w, h);
    l.position.set(x, y, z); l.lookAt(...look);
    l.userData.minTier = minTier; l.userData.I = I;
    scene.add(l);
    return l;
  });
  const fills = FILLS.map(([x, y, z, I, d, minTier]) => {
    const l = new THREE.PointLight(0xffe2bd, I, d, 2);
    l.position.set(x, y, z); l.userData.minTier = minTier; l.userData.I = I;
    scene.add(l);
    return l;
  });

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;   // soft via shadow.radius
  renderer.shadowMap.autoUpdate = false;

  const api = {
    sun, hemi, windows, fills,
    refreshShadows() { renderer.shadowMap.needsUpdate = true; },
    applyTier(tier) {
      for (const l of windows) l.visible = tier >= l.userData.minTier;
      for (const l of fills) l.visible = tier >= l.userData.minTier;
      // compensate the removed lights with more ambient on low tiers
      hemi.intensity = [1.25, 0.95, 0.52, 0.4][tier];
      scene.environmentIntensity = [0.7, 0.55, 0.4, 0.34][tier];
      const size = tier >= 2 ? 2048 : 1024;
      sun.castShadow = tier >= 1;
      if (sun.shadow.mapSize.x !== size) {
        sun.shadow.mapSize.set(size, size);
        sun.shadow.map?.dispose(); sun.shadow.map = null;
      }
      renderer.shadowMap.needsUpdate = true;
    },
  };
  return api;
}
