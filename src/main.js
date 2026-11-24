// ---------------------------------------------------------------------------
// App bootstrap: renderer, staged scene build with progress, navigation,
// UI wiring (menu, minimap, hotspots, dollhouse, guided tour, share,
// fullscreen, i18n) and the adaptive, render-on-demand loop.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Builder } from './scene/geo.js';
import { createMaterials } from './scene/materials.js';
import { buildArchitecture, animateDoors } from './scene/architecture.js';
import { buildFurniture } from './scene/furniture.js';
import { setupLighting } from './scene/lighting.js';
import { ROOMS, CEILING, EYE, roomAt, roomArea, roomCenter } from './scene/plan.js';
import { NavGrid } from './nav/pathfind.js';
import { Navigator, Joystick } from './nav/controls.js';
import { Minimap } from './ui/minimap.js';
import { STR } from './ui/i18n.js';
import { GuidedTour } from './tour/guided.js';
import { AdaptiveQuality, TIER_PIXEL_RATIO } from './perf/adaptive.js';

const $ = (s) => document.querySelector(s);
const deg = Math.PI / 180;
const params = new URLSearchParams(location.search);
const hashParams = new URLSearchParams(location.hash.slice(1));
const isTouch = matchMedia('(pointer: coarse)').matches;
// yield so the progress bar can paint (timeout fallback: rAF is paused in background tabs)
const nextFrame = () => new Promise((r) => { const id = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(id); r(); }); });

let lang = hashParams.get('l') || params.get('lang') || localStorage.getItem('tour.lang') ||
  ((navigator.languages || [navigator.language]).some((l) => l?.startsWith('he')) ? 'he' : 'en');
const t = (k) => STR[lang][k] ?? STR.en[k] ?? k;

const app = {};   // shared state, also exposed on window for debugging

// ============================================================ i18n
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  localStorage.setItem('tour.lang', lang);
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-title]')) { el.title = t(el.dataset.title); el.setAttribute('aria-label', t(el.dataset.title)); }
  for (const el of document.querySelectorAll('[data-action="lang"]')) { el.textContent = el.id === 'hud-lang' ? (lang === 'he' ? 'EN' : 'עב') : t('lang'); el.title = t('lang'); }
  const C = app.config;
  if (C) {
    const A = C.apartment;
    $('#ld-title').textContent = A.name[lang];
    $('#st-title').textContent = A.name[lang]; $('#st-sub').textContent = A.subtitle[lang]; $('#st-area').textContent = A.totalArea?.[lang] ?? '';
    $('#hud-title').textContent = A.name[lang];
    document.title = `${A.name[lang]} · 3D`;
  }
  const ctl = isTouch ? t('ctlTouch') : t('ctlMouse');
  for (const id of ['#st-controls', '#help-controls']) $(id).innerHTML = ctl.map((s) => `<li>${s}</li>`).join('');
  $('#st-free').textContent = $('#help-free').textContent = isTouch ? t('ctlFreeTouch') : t('ctlFreeMouse');
  $('#mode-label').textContent = app.nav?.mode === 'free' ? t('modeFree') : t('modeEasy');
  const q = $('#quality');
  q.innerHTML = [['auto', t('qAuto')], ['3', t('qHigh')], ['2', t('qMed')], ['1', t('qLow')]].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  q.value = localStorage.getItem('tour.quality') || 'auto';
  app.minimap && (app.minimap.last = '');
  app.refreshUI?.();
}

// ============================================================ loading
function progress(p, stageKey) {
  $('#ld-bar').style.width = `${Math.round(p * 100)}%`;
  if (stageKey) $('#ld-stage').textContent = `${t(stageKey)} · ${Math.round(p * 100)}%`;
}

async function createRenderer(canvas) {
  if (params.get('renderer') === 'webgpu' && navigator.gpu) {
    try {
      const W = await import('three/webgpu');
      const { RectAreaLightTexturesLib } = await import('three/examples/jsm/lights/RectAreaLightTexturesLib.js');
      W.RectAreaLightNode.setLTC(RectAreaLightTexturesLib.init());
      const r = new W.WebGPURenderer({ canvas, antialias: true });
      await r.init();
      app.webgpu = true; app.PMREM = W.PMREMGenerator;
      return r;
    } catch (e) { console.warn('WebGPU unavailable, falling back to WebGL', e); }
  }
  app.webgpu = false; app.PMREM = THREE.PMREMGenerator;
  return new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
}

// ============================================================ main
async function main() {
  applyLang();
  progress(0.02, 'stage_textures');
  const config = await fetch('./tour.json', { cache: 'no-cache' }).then((r) => r.json());
  app.config = config;
  applyLang();

  const canvas = $('#c');
  const renderer = await createRenderer(canvas);
  app.renderer = renderer;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // quality tier
  const saved = localStorage.getItem('tour.quality') || 'auto';
  const cores = navigator.hardwareConcurrency || 4;
  const maxTier = isTouch ? 2 : 3;
  // phones start conservative and upgrade if the frame rate allows; laptops start high and step down
  const autoTier = isTouch ? 1 : 2;
  const tier0 = saved === 'auto' ? autoTier : Math.min(maxTier, +saved);

  let needs = 2;   // render-on-demand counter (frames left to draw)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe7ee);
  app.scene = scene;
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 900);
  app.camera = camera;

  await nextFrame();
  const M = createMaterials(tier0, renderer);
  progress(0.3, 'stage_arch'); await nextFrame();

  const root = new THREE.Group(); scene.add(root);
  const b = new Builder(root);
  const { doors } = buildArchitecture(b, M);
  progress(0.5, 'stage_furn'); await nextFrame();
  buildFurniture(b, M);
  const layers = b.finalize();
  app.layers = layers; app.doors = doors;
  // sheer curtains are lit by transmitted daylight, not by shadow-mapped sun
  root.traverse((o) => { if (o.material === M.curtain || o.material === M.awning) o.receiveShadow = false; });
  progress(0.65, 'stage_light'); await nextFrame();

  const lights = setupLighting(scene, renderer, app.PMREM);
  app.lights = lights;

  // ---------- picking helpers: invisible floor planes + simplified collision proxy
  const pickMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  const floors = new THREE.Group(); floors.name = 'pick-floors';
  for (const r of ROOMS) for (const [x0, z0, x1, z1] of r.rects) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), pickMat);
    m.position.set((x0 + x1) / 2, 0.002, (z0 + z1) / 2); m.userData.floor = r.id; floors.add(m);
  }
  scene.add(floors);
  const proxyGeos = [];
  for (const c of b.colliders) {
    if (c.door || c.glass) continue;
    const h = c.y1 ?? 0.9;   // un-sized colliders are low furniture
    const g = new THREE.BoxGeometry(c.x1 - c.x0, h, c.z1 - c.z0); g.translate((c.x0 + c.x1) / 2, h / 2, (c.z0 + c.z1) / 2);
    proxyGeos.push(g);
  }
  const { mergeGeometries } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');
  const proxy = new THREE.Mesh(mergeGeometries(proxyGeos), pickMat); proxy.name = 'pick-proxy';
  scene.add(proxy);
  const doorMeshes = b.clickables;
  scene.updateMatrixWorld(true);

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(cx, cy, { dollhouse = false } = {}) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(dollhouse ? [floors] : [floors, proxy, ...doorMeshes], true);
    const h = hits[0];
    if (!h) return null;
    if (h.object.userData.door) return h.distance < 6 ? { type: 'door', door: h.object.userData.door } : null;
    if (h.object.userData.floor) return { type: 'floor', x: h.point.x, z: h.point.z, room: h.object.userData.floor };
    // hit furniture or a wall: walk to the floor just in front of it
    const dir = raycaster.ray.direction.clone(); dir.y = 0; dir.normalize();
    const x = h.point.x - dir.x * 0.4, z = h.point.z - dir.z * 0.4;
    const room = roomAt(x, z);
    return room ? { type: 'floor', x, z, room } : null;
  }
  app.pick = pick;

  // ---------- navigation
  const grid = new NavGrid(b.colliders);
  const nav = new Navigator({
    camera, dom: canvas, colliders: b.colliders, doors, grid, isTouch,
    pick: (x, y) => pick(x, y),
    toggleDoor: (door, open) => { door.open = open ?? !door.open; invalidate(); },
  });
  app.nav = nav; app.grid = grid;
  new Joystick($('#joystick'), nav);

  // hover ring (desktop, easy mode)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.22, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.17, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false }));
  ring.add(disc); ring.visible = false; ring.renderOrder = 5; scene.add(ring);
  let hoverEvt = null;
  nav.on('hover', (e) => { hoverEvt = e; });
  nav.on('interact', () => { if (tour.active && !tour.paused) tour.pause(); hideInfo(); });
  nav.on('walk', (x, z) => { ring.visible = true; ring.position.set(x, 0.01, z); ring.userData.walkTarget = true; });
  nav.on('arrive', () => { ring.userData.walkTarget = false; });

  // ---------- post-processing (tier 3): ambient occlusion
  let composer = null;
  async function ensureComposer() {
    if (composer || app.webgpu) return;
    const [{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }] = await Promise.all([
      import('three/examples/jsm/postprocessing/EffectComposer.js'), import('three/examples/jsm/postprocessing/RenderPass.js'),
      import('three/examples/jsm/postprocessing/GTAOPass.js'), import('three/examples/jsm/postprocessing/OutputPass.js'),
    ]);
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    const ao = new GTAOPass(scene, camera, innerWidth, innerHeight);
    ao.output = GTAOPass.OUTPUT.Default;
    ao.blendIntensity = 0.9;
    ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1.2, scale: 1.0, samples: 8 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 8 });
    composer.addPass(ao);
    composer.addPass(new OutputPass());
    app.ao = ao;
    resize();
  }

  // ---------- quality tiers
  const quality = new AdaptiveQuality({ initial: tier0, max: maxTier, isTouch, onChange: (tier) => applyTier(tier) });
  quality.auto = saved === 'auto';
  app.quality = quality;
  async function applyTier(tier) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, TIER_PIXEL_RATIO[tier]));
    renderer.shadowMap.enabled = tier >= 1;
    lights.applyTier(tier);
    // clearcoat / sheen layers are the most expensive PBR features: only on medium+ tiers
    scene.traverse((o) => {
      if (!o.material) return;
      for (const m of [].concat(o.material)) {
        if (m.isMeshPhysicalMaterial) {
          m.userData.cc ??= m.clearcoat; m.userData.sh ??= m.sheen;
          m.clearcoat = tier >= 2 ? m.userData.cc : 0; m.sheen = tier >= 2 ? m.userData.sh : 0;
        }
        m.needsUpdate = true;   // shadows / light count changed
      }
    });
    if (tier >= 3) await ensureComposer();
    resize(); invalidate();
  }
  $('#quality').addEventListener('change', (e) => {
    const v = e.target.value; localStorage.setItem('tour.quality', v);
    if (v === 'auto') { quality.failed.clear(); quality.set(autoTier, true); }
    else quality.set(+v, false);
  });

  // ---------- resize
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    invalidate();
  }
  addEventListener('resize', resize);

  progress(0.8, 'stage_compile'); await nextFrame();
  await applyTier(tier0);

  // ---------- start pose (shared link → room → default)
  const startPose = () => {
    const p = hashParams.get('p');
    if (p) { const [x, z, yw, pt] = p.split(',').map(Number); if (roomAt(x, z)) return { x, z, yaw: yw * deg, pitch: (pt || 0) * deg }; }
    const room = config.rooms.find((r) => r.id === (hashParams.get('r') || config.start?.room)) || config.rooms[0];
    return { x: room.view.x, z: room.view.z, yaw: room.view.yaw * deg, pitch: (room.view.pitch ?? 0) * deg };
  };
  const sp = startPose();
  nav.setPose(sp.x, sp.z, sp.yaw, sp.pitch);
  if (renderer.compileAsync) { try { await renderer.compileAsync(scene, camera); } catch { /* optional */ } }
  bakeMirrors();
  progress(1, 'stage_ready');
  renderFrame();
  await nextFrame();

  // ---------- baked mirror reflections: one cube capture per mirror at load (no per-frame cost)
  function bakeMirrors() {
    if (app.webgpu) return;
    renderer.render(scene, camera);                  // make sure the static shadow map exists
    const probes = [[M.mirrorHall, 5.3, 1.5, 6.9], [M.mirrorBath, 6.85, 1.55, 6.1], [M.mirrorWC, 6.9, 1.5, 8.4]];
    ring.visible = false;
    for (const [mat, x, y, z] of probes) {
      const rt = new THREE.WebGLCubeRenderTarget(tier0 >= 2 ? 256 : 128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      const cc = new THREE.CubeCamera(0.05, 60, rt);
      cc.position.set(x, y, z);
      const vis = mat.visible; mat.visible = false;
      cc.update(renderer, scene);
      mat.visible = vis;
      mat.envMap = rt.texture; mat.envMapIntensity = 1; mat.color.set(0xeef2f4); mat.needsUpdate = true;
    }
  }

  // ---------- minimap
  const nameOf = (id) => config.rooms.find((r) => r.id === id)?.name[lang];
  app.minimap = new Minimap($('#mm'), { names: nameOf, onPick: (room) => goToRoom(room) });

  // ---------- dollhouse
  const orbit = new OrbitControls(camera, canvas);
  orbit.enabled = false; orbit.enableDamping = true; orbit.dampingFactor = 0.08;
  orbit.minDistance = 7; orbit.maxDistance = 38; orbit.maxPolarAngle = 1.3; orbit.target.set(4.6, 0, 8.2);
  orbit.addEventListener('change', invalidate);
  const doll = { on: false, saved: null, anim: null };
  app.doll = doll;
  function setCeilingsVisible(v) {
    if (layers.ceiling) layers.ceiling.visible = v;
    if (layers.context) layers.context.visible = v;      // neighbouring blocks would hide the model
    lights.refreshShadows();
  }
  function animateCamera(toPos, toQuat, toFov, dur, done) {
    doll.anim = { fromPos: camera.position.clone(), fromQuat: camera.quaternion.clone(), fromFov: camera.fov, toPos, toQuat, toFov, t: 0, dur, done };
  }
  function enterDollhouse() {
    if (doll.on) return;
    tour.stop(); hideInfo();
    doll.on = true; doll.saved = { x: nav.x, z: nav.z, yaw: nav.yaw, pitch: nav.pitch };
    nav.enabled = false; nav.stop(); ring.visible = false;
    setCeilingsVisible(false);
    const pos = new THREE.Vector3(orbit.target.x - 9.5, 19, orbit.target.z + 13.5);
    const m = new THREE.Matrix4().lookAt(pos, orbit.target, new THREE.Vector3(0, 1, 0));
    animateCamera(pos, new THREE.Quaternion().setFromRotationMatrix(m), 50, 1.4, () => { orbit.enabled = true; orbit.update(); });
    $('#btn-doll').classList.add('on'); $('#btn-doll span').textContent = t('exitDollhouse');
    $('#doll-hint').hidden = false; $('#minimap').hidden = true;
    buildHotspots();
  }
  function exitDollhouse(target) {
    if (!doll.on) return;
    orbit.enabled = false;
    const s = target || doll.saved;
    const pos = new THREE.Vector3(s.x, EYE, s.z);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(s.pitch, s.yaw, 0, 'YXZ'));
    animateCamera(pos, q, 70, 1.3, () => {
      doll.on = false; setCeilingsVisible(true);
      nav.enabled = true; nav.fov = nav.fovTarget = 70; nav.setPose(s.x, s.z, s.yaw, s.pitch);
      buildHotspots();
    });
    $('#btn-doll').classList.remove('on'); $('#btn-doll span').textContent = t('dollhouse');
    $('#doll-hint').hidden = true; $('#minimap').hidden = false;
  }
  canvas.addEventListener('click', (e) => {
    if (!doll.on || !orbit.enabled) return;
    if (doll.downAt && Math.hypot(e.clientX - doll.downAt[0], e.clientY - doll.downAt[1]) > 6) return;
    const hit = pick(e.clientX, e.clientY, { dollhouse: true });
    if (hit?.room) {
      const entry = config.rooms.find((r) => r.id === hit.room);
      exitDollhouse(entry ? { x: entry.view.x, z: entry.view.z, yaw: entry.view.yaw * deg, pitch: (entry.view.pitch ?? 0) * deg } : { x: hit.x, z: hit.z, yaw: nav.yaw, pitch: 0 });
    }
  });
  canvas.addEventListener('pointerdown', (e) => { doll.downAt = [e.clientX, e.clientY]; });

  // ---------- room jumps (menu, minimap, info card)
  function teleport(v, done) {
    $('#fade').classList.add('on');
    setTimeout(() => {
      nav.setPose(v.x, v.z, v.yaw * deg, (v.pitch ?? 0) * deg);
      invalidate();
      requestAnimationFrame(() => { $('#fade').classList.remove('on'); done?.(); });
    }, 360);
  }
  function goToRoom(id, { walk = false } = {}) {
    const entry = config.rooms.find((r) => r.id === id) || config.rooms.find((r) => r.room === id);
    if (!entry) return;
    closeSheets(); hideInfo(); tour.stop();
    if (doll.on) { exitDollhouse({ x: entry.view.x, z: entry.view.z, yaw: entry.view.yaw * deg, pitch: (entry.view.pitch ?? 0) * deg }); return; }
    const v = entry.view;
    const dist = Math.hypot(v.x - nav.x, v.z - nav.z);
    if (walk || dist < 4) {
      if (!nav.walkTo(v.x, v.z, { yaw: v.yaw * deg, pitch: (v.pitch ?? 0) * deg, faceTravel: dist > 1.5 })) teleport(v);
    } else teleport(v);
  }
  app.goToRoom = goToRoom;

  // ---------- guided tour
  const tour = new GuidedTour({
    nav, config, teleport,
    onCaption: (i, stop) => {
      $('#tour-bar').hidden = false; hideInfo();
      $('#tb-room').textContent = stop.room.name[lang];
      $('#tb-text').textContent = stop.room.features[lang].slice(0, 2).join(' · ');
      $('#tb-dots').innerHTML = tour.stops.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('');
    },
    onState: (s) => {
      $('#btn-tour').classList.toggle('on', s === 'playing' || s === 'paused');
      if (s === 'stopped') $('#tour-bar').hidden = true;
      if (s === 'done') { $('#tour-bar').hidden = true; toast(t('tourDone')); }
      updateTourPauseIcon();
    },
  });
  app.tour = tour;
  function updateTourPauseIcon() {
    const el = $('#tb-pause'); if (!el) return;
    const paused = app.tour?.paused;
    el.innerHTML = paused ? '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>';
    el.title = paused ? t('tourPlay') : t('tourPause');
  }
  $('#tb-pause').addEventListener('click', () => { tour.paused ? tour.resume() : tour.pause(); updateTourPauseIcon(); });
  $('#tb-stop').addEventListener('click', () => tour.stop());

  // ---------- hotspots (info dots in first person, room labels in dollhouse)
  const hsLayer = $('#hotspots');
  let hotspots = [];
  function buildHotspots() {
    if (!app.nav) return;
    hsLayer.innerHTML = '';
    hotspots = [];
    if (doll?.on) {
      for (const r of ROOMS) {
        const entry = config.rooms.find((q) => q.id === r.id); if (!entry) continue;
        const c = roomCenter(r.id);
        const el = document.createElement('div'); el.className = 'hs room';
        el.innerHTML = `<span class="lbl">${entry.name[lang]}</span>`;
        el.addEventListener('click', () => goToRoom(r.id));
        hsLayer.appendChild(el);
        hotspots.push({ el, pos: new THREE.Vector3(c.x, 0.4, c.z), always: true });
      }
    } else {
      for (const entry of config.rooms) {
        if (!entry.hotspot) continue;
        const el = document.createElement('div'); el.className = 'hs';
        el.innerHTML = `<span class="dot">i</span><span class="lbl">${entry.name[lang]}</span>`;
        el.addEventListener('click', (e) => { e.stopPropagation(); showInfo(entry); });
        hsLayer.appendChild(el);
        hotspots.push({ el, pos: new THREE.Vector3(...entry.hotspot), entry, visible: false });
      }
    }
    app.minimap && (app.minimap.last = '');
  }
  const _v = new THREE.Vector3(), _dir = new THREE.Vector3();
  let occlT = 0;
  function updateHotspots(dt) {
    const w = innerWidth, h = innerHeight;
    occlT -= dt;
    const doOccl = occlT <= 0; if (doOccl) occlT = 0.2;
    for (const hs of hotspots) {
      _v.copy(hs.pos).project(camera);
      const onScreen = _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1;
      let vis = onScreen;
      if (!hs.always && vis) {
        const dist = camera.position.distanceTo(hs.pos);
        const here = roomAt(camera.position.x, camera.position.z);
        vis = (hs.entry.room || hs.entry.id) === here ? dist < 9 : dist < 4.5;   // other rooms' dots only when close
        if (vis && doOccl) {
          _dir.copy(hs.pos).sub(camera.position).normalize();
          raycaster.set(camera.position, _dir); raycaster.far = dist - 0.1;
          hs.visible = raycaster.intersectObject(proxy, false).length === 0;
          raycaster.far = Infinity;
        }
        vis = vis && hs.visible;
      }
      hs.el.classList.toggle('hide', !vis);
      if (onScreen) hs.el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * w}px, ${(-_v.y * 0.5 + 0.5) * h}px) translate(-50%, -50%)`;
    }
  }

  // ---------- info card
  let infoEntry = null;
  function showInfo(entry) {
    infoEntry = entry;
    $('#ic-name').textContent = entry.name[lang];
    const area = entry.area ?? (entry.room ? null : roomArea(entry.id));
    $('#ic-area').textContent = area ? `${t('approx')}${Math.round(area * 10) / 10} ${t('sqm')}` : '';
    $('#ic-features').innerHTML = entry.features[lang].map((f) => `<li>${f}</li>`).join('');
    $('#info-card').hidden = false;
  }
  function hideInfo() { $('#info-card').hidden = true; infoEntry = null; }
  $('#ic-go').addEventListener('click', () => { if (infoEntry) goToRoom(infoEntry.id, { walk: true }); });

  // ---------- room menu
  function buildRoomList() {
    const here = app.nav ? roomAt(app.nav.x, app.nav.z) : null;
    $('#room-list').innerHTML = config.rooms.map((r) => {
      const area = r.area ?? (r.room ? null : roomArea(r.id));
      return `<li><button data-room="${r.id}" class="${r.id === here ? 'here' : ''}"><span>${r.name[lang]}</span><small>${area ? `${t('approx')}${Math.round(area)} ${t('sqm')}` : ''}</small></button></li>`;
    }).join('');
  }
  $('#room-list').addEventListener('click', (e) => { const btn = e.target.closest('button[data-room]'); if (btn) goToRoom(btn.dataset.room); });
  function closeSheets() { $('#room-menu').hidden = true; }

  // ---------- current room label
  let lastRoom = null;
  function updateRoomLabel(force) {
    if (!app.nav) return;
    const id = roomAt(app.nav.x, app.nav.z);
    if (id === lastRoom && !force) return;
    lastRoom = id;
    const entry = config.rooms.find((r) => r.id === id);
    $('#hud-room').textContent = entry ? entry.name[lang] : '';
    if (!$('#room-menu').hidden) buildRoomList();
  }

  // ---------- toolbar & misc actions
  document.body.addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]')?.dataset.action;
    if (!a) return;
    switch (a) {
      case 'lang': lang = lang === 'he' ? 'en' : 'he'; applyLang(); break;
      case 'help': $('#help').hidden = false; break;
      case 'close-help': $('#help').hidden = true; break;
      case 'rooms': { const m = $('#room-menu'); m.hidden = !m.hidden; if (!m.hidden) buildRoomList(); break; }
      case 'close-sheet': closeSheets(); break;
      case 'close-info': hideInfo(); break;
      case 'tour': if (doll.on) exitDollhouse(); if (tour.active) tour.stop(); else { closeSheets(); tour.start(); } break;
      case 'dollhouse': doll.on ? exitDollhouse() : enterDollhouse(); break;
      case 'mode': setMode(nav.mode === 'easy' ? 'free' : 'easy'); break;
      case 'share': share(); break;
      case 'fullscreen': toggleFullscreen(); break;
      case 'map-expand': { const mm = $('#minimap'); mm.classList.toggle('big'); app.minimap.big = mm.classList.contains('big'); app.minimap.last = ''; break; }
    }
  });
  function setMode(m) {
    nav.setMode(m);
    $('#btn-mode').classList.toggle('on', m === 'free');
    $('#mode-label').textContent = m === 'free' ? t('modeFree') : t('modeEasy');
    $('#joystick').hidden = !(m === 'free' && isTouch);
    toast(m === 'free' ? (isTouch ? t('ctlFreeTouch') : t('ctlFreeMouse')) : t('modeEasyLong'));
  }
  const fsOK = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  if (!fsOK) $('#btn-fs').hidden = true;
  function toggleFullscreen() {
    const d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen).call(d.documentElement);
  }
  function shareURL() {
    const room = roomAt(nav.x, nav.z) || '';
    const p = `${nav.x.toFixed(2)},${nav.z.toFixed(2)},${Math.round(((nav.yaw / deg) % 360 + 540) % 360 - 180)},${Math.round(nav.pitch / deg)}`;
    return `${location.origin}${location.pathname}${location.search}#r=${room}&p=${p}&l=${lang}`;
  }
  async function share() {
    const url = shareURL();
    history.replaceState(null, '', url);
    if (isTouch && navigator.share) {
      try { await navigator.share({ title: config.apartment.name[lang], url }); return; } catch { /* cancelled */ }
    }
    try { await navigator.clipboard.writeText(url); toast(t('copied')); return; } catch { /* fall back below */ }
    const ta = Object.assign(document.createElement('textarea'), { value: url });
    ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
    const ok = document.execCommand?.('copy'); ta.remove();
    toast(ok ? t('copied') : t('shareFail'));
  }
  let toastTimer;
  function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.hidden = true), 2600); }

  // pointer lock (desktop free-walk)
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    $('#crosshair').hidden = !locked; $('#lock-hint').hidden = !locked;
  });
  canvas.addEventListener('mousedown', () => { if (document.pointerLockElement === canvas) nav.clickCenter(); });

  app.refreshUI = () => { buildRoomList(); buildHotspots(); updateTourPauseIcon(); updateRoomLabel(true); };
  app.refreshUI();

  // ---------- start screen
  $('#loading').hidden = true;
  $('#start').hidden = false;
  const enter = (withTour) => {
    $('#start').hidden = true; $('#hud').hidden = false;
    buildHotspots(); updateRoomLabel(true);
    if (withTour) tour.start();
    invalidate();
  };
  $('#btn-enter').addEventListener('click', () => enter(false));
  $('#btn-enter-tour').addEventListener('click', () => enter(true));
  if (hashParams.get('p') || hashParams.get('r')) enter(false);   // shared links open straight into the view

  // ============================================================ loop
  function invalidate() { needs = Math.max(needs, 2); }
  app.invalidate = invalidate;
  const lastCam = new THREE.Matrix4(); let lastFov = 0;
  let lastT = performance.now();
  function renderFrame() {
    if (composer && quality.tier >= 3 && !app.webgpu) composer.render(); else renderer.render(scene, camera);
  }
  function loop() {
    const now = performance.now(), dt = Math.min((now - lastT) / 1000, 0.1); lastT = now;
    tick(dt);
    requestAnimationFrame(loop);
  }
  // one simulation + render step (exposed for automated testing as tourApp.tick)
  function tick(dt) {
    if (doll.anim) {
      const a = doll.anim; a.t += dt / a.dur;
      const k = a.t >= 1 ? 1 : 1 - Math.pow(1 - a.t, 3);
      camera.position.lerpVectors(a.fromPos, a.toPos, k);
      camera.quaternion.slerpQuaternions(a.fromQuat, a.toQuat, k);
      camera.fov = a.fromFov + (a.toFov - a.fromFov) * k; camera.updateProjectionMatrix();
      if (a.t >= 1) { doll.anim = null; a.done?.(); }
    } else if (doll.on) orbit.update();
    else { nav.update(dt); tour.update(dt); }

    if (animateDoors(doors, dt)) { lights.refreshShadows(); needs = Math.max(needs, 1); }

    // hover ring
    if (!doll.on && nav.mode === 'easy' && !isTouch && hoverEvt && !ring.userData.walkTarget) {
      const hit = pick(hoverEvt.clientX, hoverEvt.clientY);
      canvas.classList.toggle('pointing', hit?.type === 'door');
      ring.visible = hit?.type === 'floor';
      if (ring.visible) ring.position.set(hit.x, 0.01, hit.z);
      hoverEvt = null; invalidate();
    } else if (ring.userData.walkTarget === false && !nav.path) { ring.visible = false; ring.userData.walkTarget = undefined; }

    camera.updateMatrixWorld();
    const moved = !lastCam.equals(camera.matrixWorld) || lastFov !== camera.fov;
    if (moved) { lastCam.copy(camera.matrixWorld); lastFov = camera.fov; needs = Math.max(needs, 1); }

    if (needs > 0) {
      renderFrame();
      if (moved) quality.sample(dt);
      needs--;
    }
    if (!$('#hud').hidden) {
      updateHotspots(dt);
      updateRoomLabel();
      if (!doll.on) app.minimap.draw(nav.x, nav.z, nav.yaw, lang, doors);
    }
  }
  app.tick = tick;
  requestAnimationFrame(loop);
  window.tourApp = app;
}

main().catch((e) => {
  console.error(e);
  $('#ld-stage').textContent = `Error: ${e.message}`;
});
