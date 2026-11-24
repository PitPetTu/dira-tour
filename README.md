# 3D Virtual Tour — The Pergola Terrace Apartment

An interactive, browser-based 3D walkthrough of the apartment, reconstructed from a phone video.
It's a fully static site: open the link on a phone or laptop and walk around, with no install, no
plugins and no gaming experience needed.

- **Easy mode (default):** tap or click the floor to walk there, drag to look around, tap a door to open it.
- **Free-walk mode:** WASD / arrow keys plus mouse look on desktop (click the view to capture the mouse,
  Esc to release); an on-screen joystick on phones. Walking into a closed door opens it.
- Collision with walls and furniture at 1.6 m eye height, with no jumping.
- **Rooms menu**, **minimap / floor plan** with "you are here" (tap a room to go there),
  **info hotspots** (room name, m², highlights), **guided tour** with captions,
  **dollhouse overview**, **share link** to the exact current view, **fullscreen**,
  **Hebrew (RTL) and English**, and an automatic **quality** setting.

## Run it locally

```bash
npm install
```

```bash
npm run dev
```

Then open the printed URL (it listens on your LAN too, so you can open it on your phone).

To build and test the production site:

```bash
npm run build
```

```bash
npm run preview
```

The `dist/` folder is the complete static site.

## Edit the texts (no code)

All visitor-facing text is in **`public/tour.json`**:

- `apartment.name / subtitle / totalArea`: the start screen.
- `rooms[]`: per room: `name` (he/en), `area` (`null` = computed from the floor plan),
  `features` (he/en bullet lists), `view` (where "go to room" places the visitor: x/z in metres,
  yaw in degrees: 0 = north, 90 = west, 180 = south, -90 = east) and `hotspot` (x, y, z of the info dot).
- `tour[]`: the guided-tour order and how many seconds to pause at each stop.

After editing, reload the page (dev), or run `npm run build` again for the static site.
Interface strings (buttons, help) are in `src/ui/i18n.js`.

## Deploy (free)

The build output is plain HTML/JS/JSON with relative paths, so it works from any sub-folder.

### Netlify
1. Run `npm run build`.
2. Drag the `dist` folder onto <https://app.netlify.com/drop>, and you get a public link at once.
   Or connect the Git repo: `netlify.toml` already sets the build command and the `dist` folder.

### Vercel
1. Push this folder to a GitHub repo.
2. In Vercel, choose **Add New → Project**, import the repo. `vercel.json` sets the build to `npm run build` and output to `dist`.

### GitHub Pages
1. Push this folder to a GitHub repo (default branch `main`).
2. In the repo, open **Settings → Pages → Source** and select **GitHub Actions**.
3. The included workflow `.github/workflows/deploy.yml` builds and publishes on every push.
   The site appears at `https://<user>.github.io/<repo>/`.

Share links include the room and the exact view, e.g. `…/#r=kitchen&p=7.90,2.40,-128,-10&l=he`.

## How it's built

| Module | What it does |
|---|---|
| `src/scene/plan.js` | Floor plan: rooms, walls, openings, doors, bulkheads (metres). Single source for the 3D model, collision, path-finding and minimap. |
| `src/scene/architecture.js` | Floors, ceilings, walls with openings, tiling, skirting, thresholds, windows, glazing, doors, awning, pergola, surroundings. |
| `src/scene/furniture.js` | Furniture, fixtures and decor as filmed. |
| `src/scene/materials.js` | Procedural PBR materials (albedo, normal and roughness maps painted on canvases at load). |
| `src/scene/lighting.js` | Daylight: static sun shadow map, window area lights, warm fills, image-based reflections. |
| `src/scene/geo.js` | World-space UVs, static batching (merges meshes per material), collider registration. |
| `src/nav/controls.js` | First-person navigation (easy / free-walk), collision, joystick, pinch zoom. |
| `src/nav/pathfind.js` | A* path-finding on a 10 cm grid, so tap-to-walk and room jumps route through doors. |
| `src/ui/*` | Minimap, translations, styles. |
| `src/tour/guided.js` | Guided tour. |
| `src/perf/adaptive.js` | Adaptive quality tiers. |
| `src/main.js` | Wiring: loading screen, start screen, HUD, dollhouse, hotspots, share, render loop. |

### Performance choices
- **No asset downloads at all.** Geometry is generated from the floor-plan data and textures are painted
  procedurally on the device. The whole site is ≈330 KB gzipped (mostly three.js) and loads in about
  2–3 s. Because there are no meshes or images to fetch, Draco/Meshopt geometry compression and KTX2 textures
  aren't needed. If you later replace pieces with scanned or photographed assets (GLB + KTX2), three.js's
  `GLTFLoader` + `DRACOLoader`/`KTX2Loader` can be dropped in.
- **Precomputed / baked lighting:** the sun's shadow map is rendered once and refreshed only when a door
  moves. Contact shadows and corner ambient occlusion are baked into soft decals. Mirror reflections are
  captured once at load into cube maps, and curtain shading is baked into vertex colours.
- **Static batching:** ~2,000 pieces are merged into ~90 draw calls.
- **Render on demand:** nothing is drawn while the view is still, which saves battery on phones.
- **Adaptive quality:** the frame rate is measured while moving. The tier steps down (resolution,
  shadows, number of lights, clearcoat) when it drops and back up when there is headroom. Phones start
  on *Low*, laptops on *Medium*, and *High* adds ambient occlusion (GTAO). Users can pin a level in
  **Rooms → Quality**.
- **WebGPU** is optional: add `?renderer=webgpu` to the URL on a WebGPU-capable browser. WebGL 2 is
  the default because it's the fully tested path (WebGPU skips the baked mirrors and AO).

### Tested
- Desktop Chrome/Edge (WebGL 2 and WebGPU), plus a 375×812 touch-phone emulation: start screen,
  tap-to-walk, drag-look, joystick free-walk, keyboard free-walk, door open/close, pathing into every room,
  guided tour (10 stops), dollhouse enter/exit, room menu, info hotspots, minimap and floor plan, share links,
  and Hebrew/English switching.
- Not yet tested on physical iOS/Android devices. Please try it on your own phone after deploying.

## Floor plan & assumptions
- Architectural plan sheet (A2, 1:50, Hebrew): [`docs/architectural-plan.pdf`](docs/architectural-plan.pdf) (also `.html` / `.svg`). Regenerate it with `npm run plan:pdf` after editing `plan.js` or `tools/arch-plan.mjs`.
- Stage 1 analysis and room dimensions: [`docs/FLOORPLAN.md`](docs/FLOORPLAN.md) and [`docs/floorplan.svg`](docs/floorplan.svg).
- What was assumed where the video didn't show enough: [`ASSUMPTIONS.md`](ASSUMPTIONS.md).
- Regenerate the plan drawing after editing `plan.js` with `npm run plan`.
