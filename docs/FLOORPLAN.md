# Stage 1 — Video analysis & floor plan

Source: `WhatsApp Video 2026-11-12 at 13.38.04.mp4` (74 s, 24 fps, portrait phone video, filmed at night).
Frames were extracted at 1 fps with ffmpeg and inspected one by one. The rendered plan is in
[floorplan.svg](floorplan.svg) (regenerate it with `npm run plan`). The plan data that drives the
3D model, collisions and minimap is [`src/scene/plan.js`](../src/scene/plan.js).

## Walk-through order in the video

| Time | What is seen | Used for |
|---|---|---|
| 0:00–0:07 | Living room looking west: TV console + 75" TV on the south wall, grey 3-seat sofa with yellow/green cushions, recliner, green tub chair, sheer curtains, glass slider to the balcony; walnut armoire; stepped AC bulkhead with grilles; cream hutch with open shelves next to the hallway opening | Living layout, bulkheads, glazing wall |
| 0:08–0:14 | Enclosed "sukkah" balcony: sloped white fabric awning on ribs, blue valance, parapet, tiled end wall, wooden stool, green pouf, plastic chair, red heater; glazing seen from outside | Balcony |
| 0:15–0:17 | Looking back east: plaster feature wall with flower painting, 3-bulb Edison pendant, dining table + white chairs, front door to the left of the plaster wall, kitchen to the right | Dining, entry |
| 0:18–0:27 | Kitchen: cream end panel, white handle-less base units with aluminium groove, white gloss wall units with plants on top, grey linear mosaic backsplash, black pull-down faucet, inset sink, 4-burner gas hob, reeded-glass window, stainless French-door fridge, white oven tower, pedal bin | Kitchen |
| 0:28–0:31 | Cherry side table + plant, hutch, hallway doors (light-oak veneer with 3 vertical grooves) | Hallway entrance |
| 0:32–0:38 | Bedroom: dark-wood double bed, white mattress, pink pillow, white nightstand by the window, floor-to-ceiling sheers, classical painting above the bed | Bedroom |
| 0:39–0:48 | Safe room (mamad): white steel door, narrow room, small window with blind box, wall TV with hanging cable, two dark sofa-beds in an L, round wall light | Mamad |
| 0:49–0:58 | End of hallway → aluminium glass door → terrace: white pergola, artificial grass, tiled parapets/high walls, outdoor storage unit, drying rack, city view to the west | Terrace |
| 0:59–1:04 | Guest WC: frosted-glass door, grey stone tiles to ~2 m, patterned floor, floor-standing toilet, vanity with oak top, round black mirror, hook rail | WC |
| 1:05–1:11 | Main bathroom: grooved oak door, floating vanity with oak top + vessel basin, round oak mirror, cream-framed frosted tilt window, wood-strip feature wall, wall-hung toilet with black flush plate, glass shower screen with black profile, niche, rain shower | Bathroom |
| 1:12–1:13 | Back in the living room facing the dining corner and kitchen | Confirms loop |

## Room schedule (interior dimensions)

Scale references: interior doors 80 cm wide / 210 cm high, ceiling 260 cm, floor tiles 60×60 cm,
kitchen base units 60 cm deep / 90 cm high, double bed 150×205 cm, toilet ≈ 55 cm deep.

| Room | Size (m) | Area (m²) | Connections |
|---|---|---|---|
| Living & dining | 8.40 × 4.80 | 40.3 | Balcony (glass slider), kitchen (open), hallway (open), front door |
| Kitchen | 2.48 × 3.40 | 8.4 | Open to living/dining |
| Sukkah balcony | 2.08 × 4.80 | 10.0 | Living (slider) |
| Hallway | 1.10 × 7.08 | 7.8 | Living, bedroom, safe room, bathroom, WC, terrace |
| Bedroom | 3.48 × 3.48 | 12.1 | Hallway |
| Safe room (mamad) | 3.25 × 2.70 | 8.8 | Hallway (steel door) |
| Bathroom | 2.38 × 2.38 | 5.7 | Hallway |
| Guest WC | 1.78 × 1.98 | 3.5 | Hallway |
| Pergola terrace | 7.20 × 4.25 | 30.6 | Hallway (glass door) |

Built interior ≈ 87 m² (+ walls ≈ 95 m² gross); balconies ≈ 40 m².

## Openings

| Opening | Wall | Width × height |
|---|---|---|
| Front door | Living, east wall | 0.90 × 2.10 |
| Balcony glazing (3 fixed panes + slider) | Living, west wall | 4.70 × 2.30 (slider 1.17) |
| Kitchen window (3-pane, reeded glass) | Kitchen, south wall | 1.50 × 1.07, sill 1.08 |
| Bedroom window | Bedroom, west wall | 1.80 × 1.80, sill 0.45 |
| Mamad window (with blind box) | Mamad, west wall | 0.90 × 1.00, sill 1.00 |
| Bathroom tilt window (light shaft) | Bathroom, north wall | 0.47 × 0.95, sill 1.20 |
| Interior doors | Hallway | 0.80 × 2.10 (WC 0.70) |
| Terrace door | Hallway end | 1.00 × 2.20 |
