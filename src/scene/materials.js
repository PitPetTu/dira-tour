// ---------------------------------------------------------------------------
// MATERIALS — procedural PBR textures (albedo / normal / roughness) painted on
// canvases at load time. Zero image downloads, ~0 KB on the wire; resolution
// adapts to the device tier. All world-space UVs are in meters, so `size`
// below is the real-world size (m) one texture tile covers.
// ---------------------------------------------------------------------------
import * as THREE from 'three';

let RES = 1024;
let maxAniso = 8;
let seed = 1337;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Smooth value noise by upscaling a small random grid (GPU-accelerated drawImage)
function noiseLayer(size, cells, alpha, ctx, tint = null) {
  const s = canvas(cells);
  const g = s.getContext('2d');
  const img = g.createImageData(cells, cells);
  for (let i = 0; i < cells * cells; i++) {
    const v = Math.floor(rnd() * 255);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // draw with wrap so the texture tiles seamlessly
  const big = canvas(cells + 1);
  const bg = big.getContext('2d');
  bg.drawImage(s, 0, 0); bg.drawImage(s, cells, 0); bg.drawImage(s, 0, cells); bg.drawImage(s, cells, cells);
  ctx.drawImage(big, 0, 0, cells, cells, 0, 0, size, size);
  ctx.restore();
}

function fbm(ctx, size, octaves = [[4, 0.5], [16, 0.25], [64, 0.12], [256, 0.06]]) {
  for (const [cells, a] of octaves) noiseLayer(size, cells, a, ctx);
}

// Height canvas (grayscale) -> tangent-space normal map canvas
function normalFromHeight(src, strength = 2) {
  const w = src.width, h = src.height;
  const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
  const out = canvas(w, h);
  const og = out.getContext('2d');
  const img = og.createImageData(w, h);
  const H = (x, y) => sd[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * strength;
    const dy = (H(x, y - 1) - H(x, y + 1)) * strength;
    const l = Math.hypot(dx, dy, 1);
    const i = (y * w + x) * 4;
    img.data[i] = (dx / l * 0.5 + 0.5) * 255;
    img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255;
    img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    img.data[i + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  return out;
}

function tex(c, size, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / size[0], 1 / (size[1] ?? size[0]));
  t.anisotropy = maxAniso;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

const hsl = (h, s, l) => `hsl(${h},${s}%,${l}%)`;
const jitter = (base, amt) => base + (rnd() - 0.5) * amt;

// ---------------------------------------------------------------------------
// Texture painters. Each returns { map, normalMap?, roughnessMap?, size }
// ---------------------------------------------------------------------------

// Large-format polished porcelain (2×2 tiles of 60 cm per texture = 1.2 m)
function porcelain(hue = 38, sat = 22, light = 85, tiles = 2, tileSize = 0.6) {
  const S = RES, n = tiles, px = S / n;
  const c = canvas(S); const g = c.getContext('2d');
  const h = canvas(S); const hg = h.getContext('2d');
  hg.fillStyle = '#fff'; hg.fillRect(0, 0, S, S);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    g.fillStyle = hsl(jitter(hue, 3), jitter(sat, 4), jitter(light, 1.6));
    g.fillRect(i * px, j * px, px, px);
  }
  // marble-ish soft clouds + speckle
  g.globalCompositeOperation = 'overlay';
  fbm(g, S, [[3, 0.18], [12, 0.12], [48, 0.06], [512, 0.05]]);
  g.globalCompositeOperation = 'source-over';
  // grout
  const gw = Math.max(1.5, S / 600);
  g.fillStyle = hsl(hue, 12, light - 14);
  hg.fillStyle = '#333';
  for (let k = 0; k <= n; k++) {
    g.fillRect(k * px - gw / 2, 0, gw, S); g.fillRect(0, k * px - gw / 2, S, gw);
    hg.fillRect(k * px - gw, 0, gw * 2, S); hg.fillRect(0, k * px - gw, S, gw * 2);
  }
  const r = canvas(S / 4); const rg = r.getContext('2d');
  rg.fillStyle = '#2a2a2a'; rg.fillRect(0, 0, S / 4, S / 4);   // polished = low roughness
  rg.globalAlpha = 0.5; fbm(rg, S / 4, [[8, 0.15], [32, 0.1]]);
  rg.globalAlpha = 1; rg.fillStyle = '#bbb';
  for (let k = 0; k <= n; k++) { rg.fillRect(k * px / 4 - 1, 0, 2, S / 4); rg.fillRect(0, k * px / 4 - 1, S / 4, 2); }
  return { map: tex(c, [tiles * tileSize]), normalMap: tex(normalFromHeight(h, 3), [tiles * tileSize], false), roughnessMap: tex(r, [tiles * tileSize], false) };
}

// Matte balcony tile 33×33
function balconyTile() {
  const S = RES / 2, n = 3;
  const c = canvas(S); const g = c.getContext('2d');
  const px = S / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = hsl(35, 8, jitter(80, 3)); g.fillRect(i * px, j * px, px, px); }
  g.globalCompositeOperation = 'multiply'; fbm(g, S, [[16, 0.15], [128, 0.15], [512, 0.12]]); g.globalCompositeOperation = 'source-over';
  g.fillStyle = hsl(30, 6, 62);
  for (let k = 0; k <= n; k++) { g.fillRect(k * px - 1.5, 0, 3, S); g.fillRect(0, k * px - 1.5, S, 3); }
  const h = canvas(S); const hg = h.getContext('2d'); hg.fillStyle = '#ddd'; hg.fillRect(0, 0, S, S); fbm(hg, S, [[256, 0.3]]);
  hg.fillStyle = '#222'; for (let k = 0; k <= n; k++) { hg.fillRect(k * px - 2, 0, 4, S); hg.fillRect(0, k * px - 2, S, 4); }
  return { map: tex(c, [0.99]), normalMap: tex(normalFromHeight(h, 2), [0.99], false) };
}

// Encaustic-look patterned floor tile 20×20 (grey star & circle motif, from video)
function encaustic() {
  const S = RES, n = 4, px = S / n;
  const c = canvas(S); const g = c.getContext('2d');
  g.fillStyle = '#e9e9e6'; g.fillRect(0, 0, S, S);
  const ink = '#8f9599', ink2 = '#b8bdc0';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * px, y = j * px, m = px / 2;
    g.save(); g.translate(x, y);
    g.strokeStyle = ink2; g.lineWidth = px * 0.03;
    // quarter circles at each corner -> big rings across tiles
    for (const [cx, cy] of [[0, 0], [px, 0], [0, px], [px, px]]) { g.beginPath(); g.arc(cx, cy, px * 0.5, 0, Math.PI * 2); g.stroke(); }
    // central 8-point star
    g.fillStyle = ink; g.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, rr = k % 2 ? px * 0.08 : px * 0.2;
      g.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
    g.fillStyle = '#e9e9e6'; g.beginPath(); g.arc(m, m, px * 0.045, 0, 7); g.fill();
    // corner petals
    g.fillStyle = ink2;
    for (const [cx, cy] of [[0, 0], [px, 0], [0, px], [px, px]]) {
      g.beginPath();
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.ellipse(cx + Math.cos(a) * px * 0.09, cy + Math.sin(a) * px * 0.09, px * 0.06, px * 0.025, a, 0, 7); }
      g.fill();
    }
    g.restore();
  }
  g.globalCompositeOperation = 'multiply'; fbm(g, S, [[8, 0.08], [256, 0.08]]); g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#c9c9c4';
  for (let k = 0; k <= n; k++) { g.fillRect(k * px - 1.5, 0, 3, S); g.fillRect(0, k * px - 1.5, S, 3); }
  const h = canvas(S / 2); const hg = h.getContext('2d'); hg.fillStyle = '#fff'; hg.fillRect(0, 0, S / 2, S / 2);
  hg.fillStyle = '#000'; for (let k = 0; k <= n; k++) { hg.fillRect(k * px / 2 - 1.5, 0, 3, S / 2); hg.fillRect(0, k * px / 2 - 1.5, S / 2, 3); }
  return { map: tex(c, [0.8]), normalMap: tex(normalFromHeight(h, 2), [0.8], false) };
}

// Grey stone-look wall tile 60×120 (bathrooms)
function stoneWall(light = 72) {
  const S = RES; const c = canvas(S); const g = c.getContext('2d');
  g.fillStyle = hsl(200, 3, light); g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'overlay'; fbm(g, S, [[3, 0.12], [12, 0.07], [128, 0.05], [512, 0.06]]); g.globalCompositeOperation = 'source-over';
  // tile grid: 2 columns × 1 row of 60×120 in a 1.2 m square
  g.fillStyle = hsl(200, 3, light - 12);
  g.fillRect(S / 2 - 1, 0, 2, S); g.fillRect(0, 0, S, 2);
  const h = canvas(S / 2); const hg = h.getContext('2d'); hg.fillStyle = '#bbb'; hg.fillRect(0, 0, S / 2, S / 2);
  fbm(hg, S / 2, [[64, 0.3], [256, 0.3]]); hg.fillStyle = '#000'; hg.fillRect(S / 4 - 1.5, 0, 3, S / 2); hg.fillRect(0, 0, S / 2, 3);
  return { map: tex(c, [1.2]), normalMap: tex(normalFromHeight(h, 2.5), [1.2], false) };
}

// Wood-look ribbed strip tile (bathroom feature wall)
function woodStrip() {
  const S = RES; const c = canvas(S); const g = c.getContext('2d');
  const h = canvas(S); const hg = h.getContext('2d');
  g.fillStyle = hsl(32, 28, 66); g.fillRect(0, 0, S, S);
  hg.fillStyle = '#888'; hg.fillRect(0, 0, S, S);
  // fine horizontal grooves (tile runs horizontally in the video)
  for (let y = 0; y < S; y += 3) {
    const l = jitter(62, 14);
    g.fillStyle = hsl(jitter(30, 4), 26, l); g.fillRect(0, y, S, rnd() * 3 + 1);
    hg.fillStyle = `rgb(${l * 3},${l * 3},${l * 3})`; hg.fillRect(0, y, S, 2);
  }
  g.globalCompositeOperation = 'overlay'; fbm(g, S, [[4, 0.2], [32, 0.1]]); g.globalCompositeOperation = 'source-over';
  g.fillStyle = hsl(30, 20, 45); g.fillRect(0, 0, S, 2); g.fillRect(0, S / 2, S, 2);
  return { map: tex(c, [1.2, 1.2]), normalMap: tex(normalFromHeight(h, 2), [1.2, 1.2], false) };
}

// Linear glass/stone mosaic backsplash (grey, white, black stripes)
function mosaic() {
  const S = RES; const c = canvas(S); const g = c.getContext('2d');
  const h = canvas(S); const hg = h.getContext('2d');
  g.fillStyle = '#ddd'; g.fillRect(0, 0, S, S); hg.fillStyle = '#000'; hg.fillRect(0, 0, S, S);
  const rowH = S / 40;
  for (let r = 0; r < 40; r++) {
    let x = -rnd() * 60;
    while (x < S) {
      const w = 30 + rnd() * 140;
      const t = rnd();
      g.fillStyle = t < 0.18 ? hsl(0, 0, jitter(18, 10)) : t < 0.55 ? hsl(30, 4, jitter(55, 18)) : hsl(35, 6, jitter(86, 10));
      g.fillRect(x + 1, r * rowH + 1, w - 2, rowH - 2);
      hg.fillStyle = '#fff'; hg.fillRect(x + 2, r * rowH + 2, w - 4, rowH - 4);
      x += w;
    }
  }
  const rough = canvas(64); const rg = rough.getContext('2d'); rg.fillStyle = '#555'; rg.fillRect(0, 0, 64, 64);
  return { map: tex(c, [0.6]), normalMap: tex(normalFromHeight(h, 3), [0.6], false) };
}

// Venetian plaster in warm beige/gold (dining feature wall)
function plaster() {
  const S = RES / 2; const c = canvas(S); const g = c.getContext('2d');
  g.fillStyle = hsl(36, 38, 70); g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'overlay'; fbm(g, S, [[3, 0.35], [9, 0.3], [30, 0.2], [120, 0.1]]); g.globalCompositeOperation = 'source-over';
  const h = canvas(S); const hg = h.getContext('2d'); hg.fillStyle = '#888'; hg.fillRect(0, 0, S, S); fbm(hg, S, [[9, 0.3], [40, 0.3]]);
  const r = canvas(S / 2); const rg = r.getContext('2d'); rg.fillStyle = '#777'; rg.fillRect(0, 0, S / 2, S / 2); fbm(rg, S / 2, [[6, 0.5], [24, 0.3]]);
  return { map: tex(c, [1.6]), normalMap: tex(normalFromHeight(h, 1), [1.6], false), roughnessMap: tex(r, [1.6], false) };
}

// Off-white wall paint with very fine roller texture
function paint() {
  const S = RES / 4; const c = canvas(S); const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  const h = canvas(S); const hg = h.getContext('2d'); hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S); fbm(hg, S, [[64, 0.4], [S, 0.4]]);
  return { normalMap: tex(normalFromHeight(h, 0.6), [0.5], false) };
}

// Wood grain (generic): hue/sat/light, grain contrast, plank width in px fraction
function wood(hue, sat, light, contrast = 10, size = 1.0, planks = 1, vertical = false) {
  const S = RES / 2; const c = canvas(S); const g = c.getContext('2d');
  const h = canvas(S); const hg = h.getContext('2d');
  g.fillStyle = hsl(hue, sat, light); g.fillRect(0, 0, S, S);
  hg.fillStyle = '#888'; hg.fillRect(0, 0, S, S);
  const pw = S / planks;
  for (let p = 0; p < planks; p++) {
    const pl = jitter(light, 4);
    for (let i = 0; i < 160; i++) {
      const y = rnd() * S, th = 0.5 + rnd() * 2.5, l = jitter(pl, contrast);
      g.strokeStyle = hsl(jitter(hue, 3), sat, l); g.lineWidth = th; g.globalAlpha = 0.55;
      g.beginPath();
      const amp = 2 + rnd() * 6, f = 0.004 + rnd() * 0.01, ph = rnd() * 6;
      for (let x = p * pw; x <= (p + 1) * pw; x += 8) g.lineTo(x, y + Math.sin(x * f + ph) * amp);
      g.stroke();
      hg.strokeStyle = l > pl ? '#999' : '#777'; hg.lineWidth = th; hg.beginPath();
      for (let x = p * pw; x <= (p + 1) * pw; x += 8) hg.lineTo(x, y + Math.sin(x * f + ph) * amp);
      hg.stroke();
    }
    g.globalAlpha = 1;
    if (planks > 1) { g.fillStyle = hsl(hue, sat, light - 18); g.fillRect(p * pw, 0, 2, S); }
  }
  let out = c, hout = h;
  if (vertical) {   // rotate 90° so grain runs along v
    out = canvas(S); const og = out.getContext('2d'); og.translate(S, 0); og.rotate(Math.PI / 2); og.drawImage(c, 0, 0);
    hout = canvas(S); const hg2 = hout.getContext('2d'); hg2.translate(S, 0); hg2.rotate(Math.PI / 2); hg2.drawImage(h, 0, 0);
  }
  return { map: tex(out, [size]), normalMap: tex(normalFromHeight(hout, 1.2), [size], false) };
}

// Woven upholstery fabric
function fabric(hue, sat, light, size = 0.25) {
  const S = 256; const c = canvas(S); const g = c.getContext('2d');
  const h = canvas(S); const hg = h.getContext('2d');
  g.fillStyle = hsl(hue, sat, light); g.fillRect(0, 0, S, S);
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 4) for (let x = 0; x < S; x += 4) {
    const on = ((x + y) / 4) % 2 === 0;
    g.fillStyle = hsl(hue, sat, light + (on ? 3 : -3) + (rnd() - 0.5) * 4); g.fillRect(x, y, 4, 4);
    hg.fillStyle = on ? '#aaa' : '#555'; hg.fillRect(x, y, 4, 4);
  }
  g.globalCompositeOperation = 'overlay'; fbm(g, S, [[8, 0.12], [32, 0.08]]); g.globalCompositeOperation = 'source-over';
  return { map: tex(c, [size]), normalMap: tex(normalFromHeight(h, 1.5), [size], false) };
}

// Artificial grass
function grass() {
  const S = RES / 2; const c = canvas(S); const g = c.getContext('2d');
  g.fillStyle = '#2f6b2a'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < S * 40; i++) {
    const x = rnd() * S, y = rnd() * S, l = 18 + rnd() * 26;
    g.strokeStyle = hsl(95 + rnd() * 25, 45 + rnd() * 20, l); g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y - 2 - rnd() * 6); g.stroke();
  }
  const h = canvas(S); const hg = h.getContext('2d'); hg.drawImage(c, 0, 0);
  return { map: tex(c, [0.5]), normalMap: tex(normalFromHeight(h, 4), [0.5], false) };
}

// Small white square tiles (terrace & balcony walls)
function whiteTile(size = 0.6, n = 4) {
  const S = RES / 2, px = S / n; const c = canvas(S); const g = c.getContext('2d');
  const h = canvas(S); const hg = h.getContext('2d');
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = hsl(40, 10, jitter(93, 2)); g.fillRect(i * px, j * px, px, px); }
  g.fillStyle = '#c9c5bd'; hg.fillStyle = '#fff'; hg.fillRect(0, 0, S, S); hg.fillStyle = '#000';
  for (let k = 0; k <= n; k++) { g.fillRect(k * px - 1.5, 0, 3, S); g.fillRect(0, k * px - 1.5, S, 3); hg.fillRect(k * px - 2, 0, 4, S); hg.fillRect(0, k * px - 2, S, 4); }
  return { map: tex(c, [size]), normalMap: tex(normalFromHeight(h, 2), [size], false) };
}

// Building facade (outside view): rows of windows
function facade(hue = 40, light = 82) {
  const S = RES / 2; const c = canvas(S); const g = c.getContext('2d');
  g.fillStyle = hsl(hue, 12, light); g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'multiply'; fbm(g, S, [[8, 0.1], [64, 0.08]]); g.globalCompositeOperation = 'source-over';
  const cols = 4, rows = 4, cw = S / cols, rh = S / rows;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    g.fillStyle = hsl(205, 18, jitter(36, 14)); g.fillRect(k * cw + cw * 0.22, r * rh + rh * 0.3, cw * 0.56, rh * 0.45);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(k * cw + cw * 0.22, r * rh + rh * 0.3, cw * 0.56, rh * 0.08);
    g.fillStyle = hsl(hue, 8, light - 15); g.fillRect(k * cw + cw * 0.18, r * rh + rh * 0.75, cw * 0.64, rh * 0.04);
  }
  return { map: tex(c, [12, 12]) };
}

// Sky dome gradient (equirect-ish vertical gradient + soft clouds)
export function skyTexture() {
  const c = canvas(1024, 512); const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#5f97d6'); gr.addColorStop(0.42, '#a9cbec'); gr.addColorStop(0.5, '#e9eef0'); gr.addColorStop(0.52, '#c9ccc4'); gr.addColorStop(1, '#8f8f86');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.globalAlpha = 0.5;
  for (let i = 0; i < 40; i++) {
    const x = rnd() * 1024, y = 60 + rnd() * 150, w = 60 + rnd() * 160;
    const rg = g.createRadialGradient(x, y, 0, x, y, w);
    rg.addColorStop(0, 'rgba(255,255,255,.65)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.beginPath(); g.ellipse(x, y, w, w * 0.3, 0, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

// Painting canvases (impressions of the art seen in the video)
export function paintingTexture(kind) {
  const W = 512, H = kind === 'harbor' ? 320 : 384;
  const c = canvas(W, H); const g = c.getContext('2d');
  g.filter = kind === 'lute' ? 'blur(2px)' : 'blur(4px)';
  if (kind === 'flowers') {          // pastel still-life of roses in a vase (dining wall)
    const bg = g.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H * 0.45, W * 0.6); bg.addColorStop(0, '#f7efe8'); bg.addColorStop(1, '#d9c9bd');
    g.fillStyle = bg; g.fillRect(-20, -20, W + 40, H + 40);
    g.fillStyle = '#b9c8c0'; g.fillRect(W * 0.38, H * 0.62, W * 0.24, H * 0.3);           // vase
    for (let i = 0; i < 26; i++) {
      const x = W * 0.3 + rnd() * W * 0.4, y = H * 0.18 + rnd() * H * 0.42, r = 18 + rnd() * 30;
      const rg = g.createRadialGradient(x, y, 2, x, y, r);
      const hue = 330 + rnd() * 30;
      rg.addColorStop(0, hsl(hue, 55, 88)); rg.addColorStop(0.6, hsl(hue, 45, 74)); rg.addColorStop(1, hsl(hue, 35, 62));
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(120,150,110,.6)';
    for (let i = 0; i < 10; i++) { g.beginPath(); g.ellipse(W * 0.3 + rnd() * W * 0.4, H * 0.3 + rnd() * H * 0.35, 22, 8, rnd() * 3, 0, 7); g.fill(); }
  } else if (kind === 'lute') {      // classical scene: lute player on deep green (bedroom)
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#173d33'); gr.addColorStop(1, '#2c5a49');
    g.fillStyle = gr; g.fillRect(-20, -20, W + 40, H + 40);
    const blob = (x, y, rx, ry, c0, c1, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); const rg = g.createRadialGradient(0, -ry * 0.3, 2, 0, 0, Math.max(rx, ry)); rg.addColorStop(0, c0); rg.addColorStop(1, c1); g.fillStyle = rg; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill(); g.restore(); };
    blob(W * 0.45, H * 0.78, 170, 110, '#b23a4a', '#5e1622', -0.2);        // red dress
    blob(W * 0.36, H * 0.52, 70, 90, '#efe2c8', '#b8a382', 0.15);         // white blouse
    blob(W * 0.4, H * 0.27, 42, 50, '#e9c3a4', '#a87660');                // face
    blob(W * 0.38, H * 0.18, 52, 30, '#7a4a28', '#3d2412');               // hair
    blob(W * 0.63, H * 0.56, 78, 52, '#d8a75c', '#7d5520', 0.55);         // lute body
    g.strokeStyle = '#5a3a18'; g.lineWidth = 10; g.beginPath(); g.moveTo(W * 0.7, H * 0.5); g.lineTo(W * 0.92, H * 0.28); g.stroke();
  } else {                            // turquoise harbour canvas (hallway)
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#62b8e2'); gr.addColorStop(0.5, '#cfe9f2'); gr.addColorStop(0.53, '#22a3bb'); gr.addColorStop(1, '#0d6684');
    g.fillStyle = gr; g.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 0; i < 16; i++) { g.fillStyle = hsl(28 + rnd() * 25, 40, 58 + rnd() * 28); g.fillRect(10 + i * 32, H * 0.22 - rnd() * 40, 28, H * 0.3 + rnd() * 40); }
    for (let i = 0; i < 8; i++) { g.fillStyle = '#fbfbfb'; g.fillRect(40 + i * 55, H * 0.64, 36, 10); g.fillRect(56 + i * 55, H * 0.55, 3, 32); }
  }
  g.filter = 'none';
  g.globalAlpha = 0.07;              // fine canvas weave
  for (let y = 0; y < H; y += 2) { g.fillStyle = y % 4 ? '#000' : '#fff'; g.fillRect(0, y, W, 1); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Soft radial blob for baked contact shadows / ambient occlusion
export function blobTexture() {
  const c = canvas(128); const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128);   // alphaMap reads the green channel
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgb(150,150,150)'); rg.addColorStop(0.55, 'rgb(80,80,80)'); rg.addColorStop(1, 'rgb(0,0,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return t;
}
// Linear gradient for wall/floor corner occlusion strips
export function edgeAOTexture() {
  const c = canvas(4, 64); const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, 64);
  lg.addColorStop(0, 'rgb(100,100,100)'); lg.addColorStop(0.35, 'rgb(32,32,32)'); lg.addColorStop(1, 'rgb(0,0,0)');
  g.fillStyle = lg; g.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
}

// ---------------------------------------------------------------------------
export function createMaterials(tier, renderer) {
  RES = tier >= 2 ? 1024 : 512;
  maxAniso = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() ?? 4);
  const M = {};
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const phys = (o) => new THREE.MeshPhysicalMaterial(o);

  const pt = paint();
  M.paint = std({ color: 0xf4f1ea, roughness: 0.92, normalMap: pt.normalMap, normalScale: new THREE.Vector2(0.4, 0.4) });
  M.ceiling = std({ color: 0xf7f5f0, roughness: 0.95 });
  M.exterior = std({ color: 0xe8e1d3, roughness: 0.95 });

  const pc = porcelain(36, 30, 82);
  // polished porcelain: low base roughness instead of a clearcoat layer (same look, far cheaper per light)
  M.porcelain = std({ ...pc, color: 0xffffff, roughness: 0.85, metalness: 0, normalScale: new THREE.Vector2(0.5, 0.5) });
  const pw = porcelain(34, 22, 78);
  M.porcelainWarm = std({ ...pw, roughness: 1.3, normalScale: new THREE.Vector2(0.5, 0.5) });
  M.balconyTile = std({ ...balconyTile(), roughness: 0.75 });
  M.encaustic = std({ ...encaustic(), roughness: 0.45 });
  M.stoneWall = std({ ...stoneWall(), roughness: 0.55, normalScale: new THREE.Vector2(0.6, 0.6) });
  M.woodStrip = std({ ...woodStrip(), roughness: 0.6 });
  M.mosaic = std({ ...mosaic(), roughness: 0.16 });
  M.plaster = std({ ...plaster(), roughness: 1.0 });
  M.grass = std({ ...grass(), roughness: 0.95 });
  M.whiteTile = std({ ...whiteTile(), roughness: 0.35 });
  M.facade = std({ ...facade(), roughness: 0.9 });
  M.facade2 = std({ ...facade(28, 74), roughness: 0.9 });

  M.walnut = std({ ...wood(22, 42, 24, 9, 0.8, 1), roughness: 0.42 });          // TV console & armoire
  M.cherry = std({ ...wood(20, 55, 40, 10, 0.9, 1), roughness: 0.38 });
  M.entryWood = std({ ...wood(26, 45, 42, 8, 1.2, 1, true), roughness: 0.45 });         // dining & side tables
  M.oak = std({ ...wood(34, 46, 66, 8, 1.2, 1, true), roughness: 0.5 });       // interior doors, frames
  M.lightWood = std({ ...wood(36, 40, 72, 7, 0.8, 1), roughness: 0.5 });       // vanity tops, stools
  M.darkWood = std({ ...wood(20, 25, 14, 6, 0.8, 1), roughness: 0.55 });        // bed frames
  M.cream = std({ color: 0xece3cf, roughness: 0.5 });                            // hutch, peninsula panel

  M.sofa = std({ ...fabric(35, 8, 66), roughness: 0.95, color: 0xffffff });       // light taupe-grey
  M.sofaDark = std({ ...fabric(30, 6, 56), roughness: 0.95 });
  M.greenVelvet = phys({ ...fabric(105, 22, 38), roughness: 0.85, sheen: 1, sheenColor: new THREE.Color(0x7d9a73), sheenRoughness: 0.4 });
  M.mattress = std({ ...fabric(40, 10, 93, 0.3), roughness: 0.95 });
  M.charcoalFabric = std({ ...fabric(220, 6, 22, 0.3), roughness: 0.95 });
  M.linen = std({ ...fabric(40, 10, 88, 0.2), roughness: 0.95 });
  M.pillowYellow = std({ ...fabric(45, 80, 55), roughness: 0.9 });
  M.pillowGreen = std({ ...fabric(150, 25, 55), roughness: 0.9 });
  M.pillowPink = std({ ...fabric(320, 30, 70), roughness: 0.9 });
  M.curtain = new THREE.MeshBasicMaterial({ color: 0xfbf8f2, vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }); // sheer, evenly backlit by daylight
  M.awning = std({ color: 0xf2efe8, roughness: 1, side: THREE.DoubleSide, emissive: 0xfff6e6, emissiveIntensity: 0.55 }); // sunlit translucent fabric
  M.awningBlue = std({ color: 0x1f3a7a, roughness: 0.9, side: THREE.DoubleSide });

  M.whiteGloss = std({ color: 0xf7f7f5, roughness: 0.16 });
  M.whiteMatte = std({ color: 0xf2f1ee, roughness: 0.45 });
  M.quartz = std({ color: 0xd9d4cd, roughness: 0.26 });
  M.steel = std({ color: 0xc8cacc, roughness: 0.28, metalness: 1 });
  M.darkSteel = std({ color: 0x55585c, roughness: 0.35, metalness: 0.9 });
  M.chrome = std({ color: 0xffffff, roughness: 0.06, metalness: 1 });
  M.blackMetal = std({ color: 0x151515, roughness: 0.35, metalness: 0.6 });
  M.brass = std({ color: 0xc89a55, roughness: 0.3, metalness: 1 });
  M.aluminium = std({ color: 0xe5e5e3, roughness: 0.35, metalness: 0.6 });
  M.aluDark = std({ color: 0x8d949a, roughness: 0.35, metalness: 0.8 });
  M.blackGlass = std({ color: 0x050607, roughness: 0.06, metalness: 0.2 });
  M.ceramic = std({ color: 0xffffff, roughness: 0.08 });
  M.mirror = std({ color: 0xdfe6ea, roughness: 0.02, metalness: 1 });
  M.mirrorHall = M.mirror.clone(); M.mirrorBath = M.mirror.clone(); M.mirrorWC = M.mirror.clone();
  M.plasticWhite = std({ color: 0xf0f0ee, roughness: 0.5 });
  M.plant = std({ color: 0x4f7a3a, roughness: 0.8, side: THREE.DoubleSide });
  M.pot = std({ color: 0x222222, roughness: 0.6 });
  M.redHeater = std({ color: 0xa3151c, roughness: 0.35, metalness: 0.2 });

  M.glass = phys({ color: 0xeef6f8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.2, side: THREE.DoubleSide, depthWrite: false });
  M.frosted = phys({ color: 0xf2f5f6, roughness: 0.55, transparent: true, opacity: 0.82, emissive: 0xffffff, emissiveIntensity: 0.18, side: THREE.DoubleSide });
  M.patternedGlass = phys({ color: 0xdfe9ea, roughness: 0.4, transparent: true, opacity: 0.75, emissive: 0xcfe0e4, emissiveIntensity: 0.35, side: THREE.DoubleSide });
  M.showerGlass = phys({ color: 0xf2f8f8, roughness: 0.02, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });

  M.ledPanel = std({ color: 0xffffff, emissive: 0xfff6e8, emissiveIntensity: 1.6, roughness: 0.4 });
  M.bulb = std({ color: 0xffd9a0, emissive: 0xffa040, emissiveIntensity: 6, roughness: 0.2 });
  M.edisonGlass = phys({ color: 0xffcf8a, emissive: 0xff9a3a, emissiveIntensity: 0.55, roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false });
  M.spot = std({ color: 0xffffff, emissive: 0xfff3e0, emissiveIntensity: 2.2 });
  M.grille = std({ color: 0xe9e6df, roughness: 0.7 });
  M.screenOff = std({ color: 0x030405, roughness: 0.42, metalness: 0.0, envMapIntensity: 0.25 });

  const blob = blobTexture();
  M.contact = new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, color: 0x000000, opacity: 1, polygonOffset: true, polygonOffsetFactor: -2 });
  M.contact.map = null; M.contact.alphaMap = blob; M.contact.color.set(0x2a2218);
  const edge = edgeAOTexture();
  M.edgeAO = new THREE.MeshBasicMaterial({ color: 0x2a2218, alphaMap: edge, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

  M.painting = {
    flowers: std({ map: paintingTexture('flowers'), roughness: 0.6 }),
    lute: std({ map: paintingTexture('lute'), roughness: 0.6 }),
    harbor: std({ map: paintingTexture('harbor'), roughness: 0.35 }),
  };
  M.goldFrame = std({ color: 0xb08a4a, roughness: 0.35, metalness: 0.8 });
  M.sky = new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, depthWrite: false, fog: false });
  return M;
}
